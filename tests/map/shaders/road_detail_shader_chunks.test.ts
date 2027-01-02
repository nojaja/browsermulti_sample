import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import {
  applyRoadDetail,
  generateRoadDetailData,
  getRoadDetailTexture,
  getRoadWetness,
  ROAD_DETAIL_SIZE,
  type RoadDetailOptions,
  setRoadWetness,
} from '../../../src/map/shaders/RoadDetailShader';

/** 差し込み前の最小のシェーダ */
const BASE_VERTEX = '#include <common>\n#include <project_vertex>';
const BASE_FRAGMENT = '#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>';

/**
 * 新しいマテリアルへ路面ディテールを差し込み、最小のシェーダへ適用した結果
 * @param options 差し込む要素
 * @returns 差し込み後のシェーダとマテリアル
 */
function detailed(options: RoadDetailOptions): {
  mat: THREE.MeshLambertMaterial;
  vs: string;
  fs: string;
  uniforms: Record<string, { value: unknown }>;
} {
  const mat = new THREE.MeshLambertMaterial();
  applyRoadDetail(mat, options);
  const shader = {
    vertexShader: BASE_VERTEX,
    fragmentShader: BASE_FRAGMENT,
    uniforms: {} as Record<string, { value: unknown }>,
  };
  mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  return { mat, vs: shader.vertexShader, fs: shader.fragmentShader, uniforms: shader.uniforms };
}

/**
 * FNV-1a ハッシュ
 * @param data バイト列
 * @returns 16 進表記
 */
function fnv1a(data: Uint8Array): string {
  let h = 0x811c9dc5;
  for (const b of data) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16);
}

const OFF = { grain: false, mottle: false, sparkle: false };
const GRAIN_FETCH = 'float roadGrain = texture2D(uRoadDetail, vRoadUv * 0.250000).r;';
const MOTTLE_FETCH = 'vec3 roadMottle = texture2D(uRoadDetail, vRoadUv * 0.015625).rgb;';

describe('generateRoadDetailData の内容（決定論的な値ノイズ）', () => {
  it('既定サイズの画素列は固定のハッシュ・先頭/末尾の画素になる', () => {
    const d = generateRoadDetailData();
    expect(d).toHaveLength(ROAD_DETAIL_SIZE * ROAD_DETAIL_SIZE * 4);
    expect(fnv1a(d)).toBe('4d6cacaa');
    expect(Array.from(d.slice(0, 12))).toEqual([89, 74, 140, 255, 102, 74, 142, 255, 106, 73, 147, 255]);
    expect(Array.from(d.slice(d.length - 8))).toEqual([76, 74, 149, 255, 78, 74, 142, 255]);
  });

  it('一辺 64 でも格子が周期的につながる同じ規則で生成する', () => {
    const d = generateRoadDetailData(64);
    expect(d).toHaveLength(64 * 64 * 4);
    expect(fnv1a(d)).toBe('3c43f939');
    expect(Array.from(d.slice(d.length - 8))).toEqual([188, 73, 120, 255, 147, 74, 133, 255]);
  });
});

describe('路面ディテールの共有テクスチャと湿潤度', () => {
  afterEach(() => setRoadWetness(0));

  it('共有テクスチャは既定サイズの RGBA・線形拡大で、生成データを載せてアップロードを要求する', () => {
    const tex = getRoadDetailTexture();
    expect(tex.image.width).toBe(ROAD_DETAIL_SIZE);
    expect(tex.image.height).toBe(ROAD_DETAIL_SIZE);
    expect(tex.format).toBe(THREE.RGBAFormat);
    expect(tex.magFilter).toBe(THREE.LinearFilter);
    expect(tex.version).toBeGreaterThan(0);
    expect(fnv1a(tex.image.data as Uint8Array)).toBe('4d6cacaa');
  });

  it('湿潤度は 0〜1 にクランプし、差し込んだ uniform と共有する', () => {
    setRoadWetness(2);
    expect(getRoadWetness()).toBe(1);
    setRoadWetness(-1);
    expect(getRoadWetness()).toBe(0);
    setRoadWetness(0.4);
    const { uniforms } = detailed({ grain: true, mottle: false, sparkle: false });
    expect(uniforms.uRoadWetness.value).toBe(0.4);
  });
});

describe('applyRoadDetail の差し込み内容', () => {
  it('きらめきだけでも差し込み、粒のフェッチだけを行って粒の濃淡は掛けない', () => {
    const { fs, mat } = detailed({ ...OFF, sparkle: true });
    expect(fs).toContain(`#include <color_fragment>\n${GRAIN_FETCH}\n#include <emissivemap_fragment>`);
    expect(fs).not.toContain('roadGrainGain');
    expect(
      fs.endsWith(
        '#include <emissivemap_fragment>\n// ROAD_SPARKLE: 昼の骨材反射のみに限定し、夜間の白い粒ノイズを抑える\n' +
          'float roadGlint = step(0.996, fract(roadGrain * 97.0 + dot(cameraPosition.xz, vec2(0.05, 0.03))));\n' +
          'totalEmissiveRadiance += vec3(0.08) * roadGlint * (1.0 - clamp(uRoadWetness, 0.0, 1.0));',
      ),
    ).toBe(true);
    expect(mat.customProgramCacheKey().endsWith('|road-detail:g0m0s1t0')).toBe(true);
  });

  it('ムラだけ（歩道・色付き層向け）: 補修跡・汚れの閾値を書き出し、湿潤時の自己発光を加える', () => {
    const { fs, mat } = detailed({ ...OFF, mottle: true });
    expect(fs).not.toContain('roadGrain');
    expect(fs).toContain(
      '#include <color_fragment>\n// ROAD_MOTTLE: 補修跡（新しいアスファルトの暗く青い色）と汚れ\n' +
        `${MOTTLE_FETCH}\n` +
        'float roadPatch = smoothstep(0.680, 0.710, roadMottle.g);\n' +
        'diffuseColor.rgb *= mix(vec3(1.0), vec3(0.79, 0.83, 0.94), roadPatch);\n' +
        'float roadStain = smoothstep(0.780, 0.900, roadMottle.b);\n' +
        'diffuseColor.rgb *= 1.0 - 0.17 * roadStain;\n#include <emissivemap_fragment>',
    );
    expect(fs).toContain(
      'if (uRoadWetness > 0.001) {\n  float wetMask = smoothstep(0.66, 0.92, max(roadMottle.g, roadMottle.b));',
    );
    expect(fs).toContain(
      '  totalEmissiveRadiance += diffuseColor.rgb * (0.10 * uRoadWetness) + vec3(0.004, 0.0048, 0.0068) * uRoadWetness;\n}',
    );
    expect(fs).not.toContain('ASPHALT_REPAIR_AND_WEAR');
    expect(fs).not.toContain('ROAD_SPARKLE');
    expect(mat.customProgramCacheKey().endsWith('|road-detail:g0m1s0t0')).toBe(true);
  });

  it('車道（asphalt）: 粒の濃淡は湿潤度で変え、補修パッチ・マンホール・強い汚れと艶を入れる', () => {
    const { fs, mat } = detailed({ grain: true, mottle: true, sparkle: false, asphalt: true });
    expect(fs).toContain(
      `#include <color_fragment>\n${GRAIN_FETCH}\nfloat roadGrainGain = mix(0.42, 0.22, uRoadWetness);\n` +
        'diffuseColor.rgb *= 1.0 + (roadGrain - 0.5) * roadGrainGain;\n// ROAD_MOTTLE',
    );
    expect(fs).toContain('diffuseColor.rgb *= mix(vec3(1.0), vec3(0.74, 0.78, 0.88), roadPatch);');
    expect(fs).toContain('diffuseColor.rgb *= 1.0 - 0.24 * roadStain;\n\n      // ASPHALT_REPAIR_AND_WEAR');
    expect(fs).toContain('float mhActive = step(0.32, fract(mhHash.x * 13.7 + mhHash.y * 7.3));');
    expect(fs).toContain(
      '  totalEmissiveRadiance += diffuseColor.rgb * (0.20 * uRoadWetness) + vec3(0.0032, 0.0038, 0.0056) * uRoadWetness;',
    );
    expect(mat.customProgramCacheKey().endsWith('|road-detail:g1m1s0t0:asphalt')).toBe(true);
  });

  it('車道でもムラが無効なら補修パッチを入れず、粒だけの濃淡にする', () => {
    const { fs, mat } = detailed({ grain: true, mottle: false, sparkle: false, asphalt: true });
    expect(fs).not.toContain('ASPHALT_REPAIR_AND_WEAR');
    expect(fs).not.toContain('ROAD_WETNESS');
    expect(fs).toContain('float roadGrainGain = mix(0.42, 0.22, uRoadWetness);');
    expect(mat.customProgramCacheKey().endsWith('|road-detail:g1m0s0t0')).toBe(true);
  });

  it('歩道以外は粒の濃淡を固定値にし、縁石の頂点属性は使わない', () => {
    const { vs, fs } = detailed({ grain: true, mottle: false, sparkle: false });
    expect(fs).toContain(
      `${GRAIN_FETCH}\nfloat roadGrainGain = 0.30;\ndiffuseColor.rgb *= 1.0 + (roadGrain - 0.5) * roadGrainGain;`,
    );
    expect(vs).toBe(
      'varying vec2 vRoadUv;\n#include <common>\n#include <project_vertex>\nvRoadUv = (modelMatrix * vec4(transformed, 1.0)).xz;',
    );
    expect(
      fs.startsWith(
        'uniform sampler2D uRoadDetail;\nuniform float uRoadWetness;\nvarying vec2 vRoadUv;\n#include <common>\n',
      ),
    ).toBe(true);
    expect(fs).not.toContain('vCurbEdge');
  });

  it('歩道（tileGrid）: 縁石の補間値を頂点から渡し、千鳥目地・縁石・側溝を描く', () => {
    const { vs, fs, mat } = detailed({ grain: true, mottle: false, sparkle: false, tileGrid: true });
    expect(vs).toBe(
      'attribute float curbEdge; varying float vCurbEdge;\nvarying vec2 vRoadUv;\n#include <common>\n#include <project_vertex>\n' +
        'vCurbEdge = curbEdge;\nvRoadUv = (modelMatrix * vec4(transformed, 1.0)).xz;',
    );
    expect(fs.startsWith('varying float vCurbEdge;\nuniform sampler2D uRoadDetail;')).toBe(true);
    expect(fs).toContain(
      'diffuseColor.rgb *= 1.0 + (roadGrain - 0.5) * roadGrainGain;\n// SIDEWALK_TILE_GRID: 渋谷風インターロッキング舗装（千鳥目地・タイル色むら）＋石造り縁石・側溝\n' +
        'float swAa = max(0.015, 0.45 * length(fwidth(vRoadUv)));\nvec2 swUv = vRoadUv / vec2(0.65, 0.45);',
    );
    expect(fs).toContain(
      'float drainBand = smoothstep(0.945, 0.965, vCurbEdge);\nfloat drainSlot = step(0.82, fract((vRoadUv.x + vRoadUv.y) / 5.2));',
    );
    expect(fs).toContain(
      'diffuseColor.rgb *= 1.0 - mix(0.46, 0.28, uRoadWetness) * smoothstep(0.955, 1.0, vCurbEdge);\n#include <emissivemap_fragment>',
    );
    expect(mat.customProgramCacheKey().endsWith('|road-detail:g1m0s0t1')).toBe(true);
  });

  it('同じマテリアルへ 2 度差し込んでも 1 回分だけ、テクスチャ uniform は共有テクスチャ', () => {
    const mat = new THREE.MeshLambertMaterial();
    applyRoadDetail(mat, { grain: false, mottle: true, sparkle: false });
    applyRoadDetail(mat, { grain: false, mottle: true, sparkle: false });
    expect(mat.userData.roadDetail).toBe(true);
    const shader = {
      vertexShader: BASE_VERTEX,
      fragmentShader: BASE_FRAGMENT,
      uniforms: {} as Record<string, { value: unknown }>,
    };
    mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    expect(shader.fragmentShader.split('ROAD_MOTTLE').length - 1).toBe(1);
    expect(shader.uniforms.uRoadDetail.value).toBe(getRoadDetailTexture());
  });

  it('すべて無効なら印も付けない', () => {
    const mat = new THREE.MeshLambertMaterial();
    applyRoadDetail(mat, OFF);
    expect(mat.userData.roadDetail).toBeUndefined();
  });
});

/**
 * start で始まる行から end の行までを、1 行ずつの配列で取り出す
 * @param src シェーダ
 * @param start 先頭行の書き出し
 * @param end 末尾行（この行を含む）
 * @returns 行の配列
 */
function linesBetween(src: string, start: string, end: string): string[] {
  const from = src.indexOf(start);
  const to = src.indexOf(end, from);
  expect(from).toBeGreaterThanOrEqual(0);
  expect(to).toBeGreaterThan(from);
  return src.slice(from, to + end.length).split('\n');
}

describe('路面ディテールの GLSL 断片は欠けた行を持たない', () => {
  it('歩道のタイル目地・縁石・側溝は 25 行がすべて揃う', () => {
    const { fs } = detailed({ grain: false, mottle: true, sparkle: false, tileGrid: true });
    const lines = linesBetween(fs, '// SIDEWALK_TILE_GRID', 'smoothstep(0.955, 1.0, vCurbEdge);');
    expect(lines).toHaveLength(25);
    for (const line of lines) expect(line.trim()).not.toBe('');
    expect(lines.filter((l) => l.startsWith('diffuseColor.rgb'))).toHaveLength(5);
    expect(lines.filter((l) => /^(float|vec2|vec3) sw/.test(l))).toHaveLength(12);
  });

  it('湿潤時の路面の艶は 8 行の分岐として揃う', () => {
    const { fs } = detailed({ grain: false, mottle: true, sparkle: false });
    const lines = linesBetween(fs, '// ROAD_WETNESS', '\n}');
    expect(lines).toHaveLength(8);
    for (const line of lines) expect(line.trim()).not.toBe('');
    expect(lines[0].startsWith('// ROAD_WETNESS: ')).toBe(true);
    expect(lines[3]).toBe('  vec3 wetView = normalize(cameraPosition - vec3(vRoadUv.x, 0.0, vRoadUv.y));');
    expect(lines[4]).toBe('  float wetFresnel = pow(max(0.0, 1.0 - abs(wetView.y)), 2.6);');
    expect(lines[5]).toBe(
      '  totalEmissiveRadiance += vec3(0.004, 0.005, 0.009) * (uRoadWetness * wetMask * (0.25 + 0.75 * wetFresnel));',
    );
  });
});
