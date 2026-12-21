import * as THREE from 'three';

/**
 * 路面ディテール（visual_update_daytime_tokyo_spec §4.1）
 *
 * 道路・歩道・路面の色付き層の Lambert マテリアルへ、ワールド座標 UV で引くタイルテクスチャのディテールを差し込む。
 * ノイズは毎画素計算せず、起動時に 1 度だけ生成したテクスチャを最大 2 回引く（§2.1 フィルレート優先）。
 *   R: 細かい骨材の粒（4m 周期）
 *   G: 大きなムラ・補修跡のマスク（64m 周期）
 *   B: 汚れ・油染みのマスク（G と同じフェッチ）
 */

/** テクスチャの一辺 [px] */
export const ROAD_DETAIL_SIZE = 256;
/** 補修跡とみなす G の閾値（0〜1） */
export const ROAD_PATCH_THRESHOLD = 0.68;
/** 汚れとみなす B の閾値（0〜1） */
export const ROAD_STAIN_THRESHOLD = 0.78;
/** 粒の繰り返し周期 [m] */
const GRAIN_PERIOD_METERS = 4;
/** ムラ・汚れの繰り返し周期 [m] */
const MOTTLE_PERIOD_METERS = 64;

/** 差し込む要素 */
export interface RoadDetailOptions {
  /** 細かい粒（Low から） */
  grain: boolean;
  /** ムラ・補修跡・汚れ（Medium から） */
  mottle: boolean;
  /** 骨材のきらめき（High のみ） */
  sparkle: boolean;
  /** 歩道向けのタイル目地パターン（任意） */
  tileGrid?: boolean;
  /** 車道の矩形補修跡を有効にする。 */
  asphalt?: boolean;
}

/**
 * 整数格子点の決定論的な乱数（0〜1）
 * @param x 格子 X
 * @param y 格子 Y
 * @param seed 種
 * @returns 乱数
 */
function hash2(x: number, y: number, seed: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

/**
 * 一辺 size で上下左右がつながる値ノイズ（格子の大きさ cell は size の約数）
 * @param x 画素 X
 * @param y 画素 Y
 * @param cell 格子の大きさ [px]
 * @param size テクスチャの一辺
 * @param seed 種
 * @returns 0〜1
 */
function periodicValueNoise(x: number, y: number, cell: number, size: number, seed: number): number {
  const n = size / cell;
  const gx = x / cell;
  const gy = y / cell;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = gx - x0;
  const fy = gy - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const xa = x0 % n;
  const xb = (x0 + 1) % n;
  const ya = y0 % n;
  const yb = (y0 + 1) % n;
  const top = hash2(xa, ya, seed) + (hash2(xb, ya, seed) - hash2(xa, ya, seed)) * sx;
  const bottom = hash2(xa, yb, seed) + (hash2(xb, yb, seed) - hash2(xa, yb, seed)) * sx;
  return top + (bottom - top) * sy;
}

/**
 * 複数の格子の大きさを重ねた値ノイズを、平均 0.5 のまわりへ引き伸ばして 0〜255 にする
 * @param x 画素 X
 * @param y 画素 Y
 * @param cells 格子の大きさと重みの組
 * @param size テクスチャの一辺
 * @param seed 種
 * @param contrast 引き伸ばし倍率
 * @returns 0〜255
 */
function layeredNoiseByte(
  x: number,
  y: number,
  cells: ReadonlyArray<readonly [number, number]>,
  size: number,
  seed: number,
  contrast: number,
): number {
  let sum = 0;
  let wsum = 0;
  for (let i = 0; i < cells.length; i++) {
    const [cell, w] = cells[i];
    sum += periodicValueNoise(x, y, cell, size, seed + i * 7919) * w;
    wsum += w;
  }
  const v = 0.5 + (sum / wsum - 0.5) * contrast;
  return Math.max(0, Math.min(255, Math.round(v * 255)));
}

/** 粒: 1px ≈ 1.6cm。3cm〜25cm の粒を重ねる */
const GRAIN_CELLS = [
  [2, 0.35],
  [4, 0.3],
  [8, 0.2],
  [16, 0.15],
] as const;
/** 補修跡: 1px = 0.25m。8m〜16m の塊 */
const PATCH_CELLS = [
  [32, 0.6],
  [64, 0.4],
] as const;
/** 汚れ: 2m〜4m の染み */
const STAIN_CELLS = [
  [8, 0.55],
  [16, 0.45],
] as const;

/**
 * 路面ディテールのテクスチャ（RGBA）を生成する（決定論的・上下左右がつながる）
 * @param size 一辺 [px]（16 の倍数）
 * @returns RGBA の画素列
 */
export function generateRoadDetailData(size = ROAD_DETAIL_SIZE): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      out[i] = layeredNoiseByte(x, y, GRAIN_CELLS, size, 11, 2.4);
      out[i + 1] = layeredNoiseByte(x, y, PATCH_CELLS, size, 23, 2.0);
      out[i + 2] = layeredNoiseByte(x, y, STAIN_CELLS, size, 37, 2.0);
      out[i + 3] = 255;
    }
  }
  return out;
}

let sharedTexture: THREE.DataTexture | null = null;
/** 夕方・夜の路面湿潤度 uniform（0 = 乾燥、1 = 湿潤艶あり） */
const roadWetnessUniform = { value: 0 };

/**
 * 路面の湿潤度（夕方・夜の疑似光沢の強さ）を設定する
 * @param wetness 0〜1
 */
export function setRoadWetness(wetness: number): void {
  roadWetnessUniform.value = Math.max(0, Math.min(1, wetness));
}

/**
 * 現在の路面湿潤度を取得する
 * @returns 0〜1
 */
export function getRoadWetness(): number {
  return roadWetnessUniform.value;
}

/**
 * 路面ディテールの共有テクスチャ（初回呼び出し時に 1 度だけ生成）
 * @returns テクスチャ
 */
export function getRoadDetailTexture(): THREE.DataTexture {
  if (sharedTexture) return sharedTexture;
  const tex = new THREE.DataTexture(generateRoadDetailData(), ROAD_DETAIL_SIZE, ROAD_DETAIL_SIZE, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  sharedTexture = tex;
  return tex;
}

/**
 * 車道アスファルト向けの補修パッチ・タイヤ跡・クラック・マンホール GLSL 断片を返す
 * @returns GLSL
 */
function asphaltDetailChunk(): string {
  return `
      // ASPHALT_REPAIR_AND_WEAR: 矩形補修パッチ・タール目地・タイヤ走行ムラ・マンホール蓋
      float aa = max(0.035, 0.5 * length(fwidth(vRoadUv)));
      vec2 repairCell = floor(vRoadUv / 12.0);
      vec3 seed = fract(repairCell.xyx * vec3(0.1031, 0.1030, 0.0973));
      seed += dot(seed, seed.yzx + 33.33);
      vec3 jitter = fract((seed.xxy + seed.yzz) * seed.zyx);
      vec2 halfSize = mix(vec2(1.2, 2.7), vec2(2.7, 1.2), step(0.5, jitter.z));
      vec2 edgeDist = abs(mod(vRoadUv, 12.0) - 3.0 - 6.0 * jitter.xy) - halfSize;
      float rim = max(edgeDist.x, edgeDist.y);
      float repairMask = 1.0 - smoothstep(-aa, aa, rim);
      float seam = 1.0 - smoothstep(0.0, aa + 0.07, abs(rim));
      float repairActive = step(0.42, jitter.x);
      vec3 patchTint = mix(vec3(0.78, 0.80, 0.84), vec3(0.86, 0.87, 0.89), step(0.7, jitter.y));
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * patchTint, repairActive * repairMask);
      diffuseColor.rgb *= 1.0 - repairActive * 0.28 * seam;

      // タイヤ走行帯の微細な摩耗・黒ずみ（ワールド軸に沿った走行帯＋交差点内の油染み）
      float wearNoise = texture2D(uRoadDetail, vRoadUv * 0.0625 + vec2(0.17, 0.43)).b;
      float trackBand = 0.5 + 0.5 * cos(vRoadUv.x * 1.05) * cos(vRoadUv.y * 1.05);
      float tireWear = smoothstep(0.32, 0.82, wearNoise) * (0.35 + 0.65 * trackBand);
      diffuseColor.rgb *= 1.0 - 0.16 * tireWear;

      // 鋳鉄マンホール蓋（14m 格子内で決定論的に配置）＋細いタールクラック補修線
      float crackWave = abs(fract((vRoadUv.x * 0.09 + sin(vRoadUv.y * 0.35) * 0.14)) - 0.5);
      float crackLine = (1.0 - smoothstep(0.0, 0.004 + aa * 0.05, crackWave)) * step(0.58, wearNoise);
      diffuseColor.rgb *= 1.0 - 0.22 * crackLine;

      vec2 mhCell = floor(vRoadUv / 14.0);
      vec2 mhHash = fract(sin(vec2(dot(mhCell, vec2(127.1, 311.7)), dot(mhCell, vec2(269.5, 183.3)))) * 43758.5453);
      vec2 mhCenter = (mhCell + 0.22 + 0.56 * mhHash) * 14.0;
      float mhDist = length(vRoadUv - mhCenter);
      float mhActive = step(0.32, fract(mhHash.x * 13.7 + mhHash.y * 7.3));
      float mhRimOut = (1.0 - smoothstep(0.47 - aa, 0.47 + aa, mhDist)) * mhActive;
      float mhOuter = (1.0 - smoothstep(0.41 - aa, 0.41 + aa, mhDist)) * mhActive;
      float mhInner = (1.0 - smoothstep(0.34 - aa, 0.34 + aa, mhDist)) * mhActive;
      float mhMetalRim = max(0.0, mhRimOut - mhOuter);
      float mhGroove = max(0.0, mhOuter - mhInner);
      float mhPattern = 0.78 + 0.24 * step(0.48, fract((vRoadUv.x - mhCenter.x) * 9.0)) * step(0.48, fract((vRoadUv.y - mhCenter.y) * 9.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.36, 0.39), mhMetalRim * 0.85);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.09, 0.10), mhGroove * 0.92);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.25, 0.26, 0.29) * mhPattern, mhInner * 0.88);
    `;
}

/**
 * 歩道向けのインターロッキング舗装・縁石・側溝グレーチング GLSL 断片を返す
 * @returns GLSL
 */
function sidewalkTileChunk(): string {
  return [
    '// SIDEWALK_TILE_GRID: 渋谷風インターロッキング舗装（千鳥目地・タイル色むら）＋石造り縁石・側溝',
    'float swAa = max(0.015, 0.45 * length(fwidth(vRoadUv)));',
    'vec2 swUv = vRoadUv / vec2(0.65, 0.45);',
    'float swRow = floor(swUv.y);',
    'vec2 swStagger = vec2(swUv.x + mod(swRow, 2.0) * 0.5, swUv.y);',
    'vec2 swId = floor(swStagger);',
    'vec2 swF = abs(fract(swStagger) - 0.5);',
    'float swJoint = 1.0 - smoothstep(0.42 - swAa, 0.485 + swAa, max(swF.x, swF.y));',
    'vec2 swMacroF = abs(fract(vRoadUv / 3.6) - 0.5);',
    'float swMacroJoint = 1.0 - smoothstep(0.475 - swAa * 0.4, 0.496 + swAa * 0.4, max(swMacroF.x, swMacroF.y));',
    'float swTileHash = fract(sin(dot(swId, vec2(127.1, 311.7))) * 43758.5453);',
    'float swTileTone = 0.91 + 0.14 * swTileHash;',
    'vec3 swTileTint = mix(vec3(0.98, 0.97, 0.96), vec3(1.04, 1.01, 0.96), fract(swTileHash * 7.13));',
    'diffuseColor.rgb *= vec3(1.07, 1.03, 0.96) * mix(vec3(1.0), vec3(1.16, 1.12, 1.06), uRoadWetness) * swTileTint * swTileTone * mix(mix(0.76, 0.85, uRoadWetness), 1.0, swJoint) * mix(mix(0.84, 0.90, uRoadWetness), 1.0, swMacroJoint);',
    'float curbInnerLine = 1.0 - smoothstep(0.0, 0.018, abs(vCurbEdge - 0.875));',
    'diffuseColor.rgb *= 1.0 - 0.24 * curbInnerLine;',
    'float curb = smoothstep(0.875, 0.905, vCurbEdge);',
    'float curbBlock = 1.0 - smoothstep(0.44, 0.49, abs(fract((vRoadUv.x + vRoadUv.y) / 0.95) - 0.5));',
    'vec3 curbColor = vec3(0.57, 0.54, 0.49) * (0.86 + 0.14 * curbBlock);',
    'diffuseColor.rgb = mix(diffuseColor.rgb, curbColor, curb);',
    'float drainBand = smoothstep(0.945, 0.965, vCurbEdge);',
    'float drainSlot = step(0.82, fract((vRoadUv.x + vRoadUv.y) / 5.2));',
    'float drainBars = 0.38 + 0.62 * step(0.45, fract((vRoadUv.x + vRoadUv.y) * 11.0));',
    'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15, 0.16, 0.18) * drainBars, drainBand * drainSlot * 0.85);',
    'diffuseColor.rgb *= 1.0 - mix(0.46, 0.28, uRoadWetness) * smoothstep(0.955, 1.0, vCurbEdge);',
  ].join('\n');
}

/**
 * 差し込むフラグメントの色処理（color_fragment の直後）
 * @param o 差し込む要素
 * @returns GLSL
 */
function colorChunk(o: RoadDetailOptions): string {
  const lines: string[] = [];
  const patchTone = o.asphalt ? 'vec3(0.74, 0.78, 0.88)' : 'vec3(0.79, 0.83, 0.94)';
  const stainGain = o.asphalt ? '0.24' : '0.17';
  if (o.grain || o.sparkle) {
    lines.push(`float roadGrain = texture2D(uRoadDetail, vRoadUv * ${(1 / GRAIN_PERIOD_METERS).toFixed(6)}).r;`);
  }
  if (o.grain) {
    lines.push(
      `float roadGrainGain = ${o.asphalt ? 'mix(0.42, 0.22, uRoadWetness)' : '0.30'};`,
      'diffuseColor.rgb *= 1.0 + (roadGrain - 0.5) * roadGrainGain;',
    );
  }
  if (o.mottle) {
    lines.push(
      '// ROAD_MOTTLE: 補修跡（新しいアスファルトの暗く青い色）と汚れ',
      `vec3 roadMottle = texture2D(uRoadDetail, vRoadUv * ${(1 / MOTTLE_PERIOD_METERS).toFixed(6)}).rgb;`,
      `float roadPatch = smoothstep(${ROAD_PATCH_THRESHOLD.toFixed(3)}, ${(ROAD_PATCH_THRESHOLD + 0.03).toFixed(3)}, roadMottle.g);`,
      `diffuseColor.rgb *= mix(vec3(1.0), ${patchTone}, roadPatch);`,
      `float roadStain = smoothstep(${ROAD_STAIN_THRESHOLD.toFixed(3)}, ${(ROAD_STAIN_THRESHOLD + 0.12).toFixed(3)}, roadMottle.b);`,
      `diffuseColor.rgb *= 1.0 - ${stainGain} * roadStain;`,
    );
  }
  if (o.mottle && o.asphalt) lines.push(asphaltDetailChunk());
  if (o.tileGrid) lines.push(sidewalkTileChunk());
  return lines.join('\n');
}

/**
 * 差し込むフラグメントの発光処理（emissivemap_fragment の直後）
 * @param o 差し込む要素
 * @returns GLSL
 */
function emissiveChunk(o: RoadDetailOptions): string {
  const lines: string[] = [];
  if (o.mottle) {
    lines.push(
      '// ROAD_WETNESS: 天気を変えない乾いた夜路面を保ちつつ、黒つぶれを防いで補修パッチ・走行帯を視認可能にする',
      'if (uRoadWetness > 0.001) {',
      '  float wetMask = smoothstep(0.66, 0.92, max(roadMottle.g, roadMottle.b));',
      '  vec3 wetView = normalize(cameraPosition - vec3(vRoadUv.x, 0.0, vRoadUv.y));',
      '  float wetFresnel = pow(max(0.0, 1.0 - abs(wetView.y)), 2.6);',
      '  totalEmissiveRadiance += vec3(0.004, 0.005, 0.009) * (uRoadWetness * wetMask * (0.25 + 0.75 * wetFresnel));',
      o.asphalt
        ? '  totalEmissiveRadiance += diffuseColor.rgb * (0.20 * uRoadWetness) + vec3(0.0032, 0.0038, 0.0056) * uRoadWetness;'
        : '  totalEmissiveRadiance += diffuseColor.rgb * (0.10 * uRoadWetness) + vec3(0.004, 0.0048, 0.0068) * uRoadWetness;',
      '}',
    );
  }
  if (o.sparkle) {
    lines.push(
      '// ROAD_SPARKLE: 昼の骨材反射のみに限定し、夜間の白い粒ノイズを抑える',
      'float roadGlint = step(0.996, fract(roadGrain * 97.0 + dot(cameraPosition.xz, vec2(0.05, 0.03))));',
      'totalEmissiveRadiance += vec3(0.08) * roadGlint * (1.0 - clamp(uRoadWetness, 0.0, 1.0));',
    );
  }
  return lines.join('\n');
}

/**
 * Lambert マテリアルへ路面ディテールを差し込む（既存の onBeforeCompile・キャッシュキーとつなぐ）
 * すべて無効なら何もしない。マテリアルはシーン構築時に作り、試合開始前の事前コンパイルでコンパイルされる。
 * @param material 道路・歩道・色付き層の Lambert マテリアル
 * @param options 差し込む要素
 */
export function applyRoadDetail(material: THREE.Material, options: RoadDetailOptions): void {
  if (!options.grain && !options.mottle && !options.sparkle) return;
  if (material.userData.roadDetail) return;
  material.userData.roadDetail = true;
  const o = { ...options };
  const tex = getRoadDetailTexture();
  const prevOnBeforeCompile = material.onBeforeCompile.bind(material);
  const prevCacheKey = material.customProgramCacheKey.bind(material);
  const key = `road-detail:g${o.grain ? 1 : 0}m${o.mottle ? 1 : 0}s${o.sparkle ? 1 : 0}t${o.tileGrid ? 1 : 0}`;
  /**
   * 既存の差し込みの後に、路面ディテールの uniform とシェーダ断片を足す
   * @param shader コンパイル前のシェーダ
   * @param renderer レンダラ
   */
  material.onBeforeCompile = (shader, renderer) => {
    prevOnBeforeCompile(shader, renderer);
    shader.uniforms.uRoadDetail = { value: tex };
    shader.uniforms.uRoadWetness = roadWetnessUniform;
    shader.vertexShader = `varying vec2 vRoadUv;\n${shader.vertexShader}`.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvRoadUv = (modelMatrix * vec4(transformed, 1.0)).xz;',
    );
    shader.fragmentShader =
      `uniform sampler2D uRoadDetail;\nuniform float uRoadWetness;\nvarying vec2 vRoadUv;\n${shader.fragmentShader}`
        .replace('#include <color_fragment>', `#include <color_fragment>\n${colorChunk(o)}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${emissiveChunk(o)}`);
    if (o.tileGrid) {
      shader.vertexShader =
        'attribute float curbEdge; varying float vCurbEdge;\n' +
        shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvCurbEdge = curbEdge;');
      shader.fragmentShader = 'varying float vCurbEdge;\n' + shader.fragmentShader;
    }
  };
  /**
   * 組み合わせごとに共有するプログラムのキャッシュキー
   * @returns キー
   */
  material.customProgramCacheKey = () => `${prevCacheKey()}|${key}${o.asphalt && o.mottle ? ':asphalt' : ''}`;
}
