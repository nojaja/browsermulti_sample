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
 * 差し込むフラグメントの色処理（color_fragment の直後）
 * @param o 差し込む要素
 * @returns GLSL
 */
function colorChunk(o: RoadDetailOptions): string {
  const lines: string[] = [];
  if (o.grain || o.sparkle) {
    lines.push(`float roadGrain = texture2D(uRoadDetail, vRoadUv * ${(1 / GRAIN_PERIOD_METERS).toFixed(6)}).r;`);
  }
  if (o.grain) lines.push('diffuseColor.rgb *= 1.0 + (roadGrain - 0.5) * 0.2;');
  if (o.mottle) {
    lines.push(
      '// ROAD_MOTTLE: 補修跡（新しいアスファルトの暗く青い色）と汚れ',
      `vec3 roadMottle = texture2D(uRoadDetail, vRoadUv * ${(1 / MOTTLE_PERIOD_METERS).toFixed(6)}).rgb;`,
      `float roadPatch = smoothstep(${ROAD_PATCH_THRESHOLD.toFixed(3)}, ${(ROAD_PATCH_THRESHOLD + 0.03).toFixed(3)}, roadMottle.g);`,
      'diffuseColor.rgb *= mix(vec3(1.0), vec3(0.86, 0.89, 0.97), roadPatch);',
      `float roadStain = smoothstep(${ROAD_STAIN_THRESHOLD.toFixed(3)}, ${(ROAD_STAIN_THRESHOLD + 0.12).toFixed(3)}, roadMottle.b);`,
      'diffuseColor.rgb *= 1.0 - 0.1 * roadStain;',
    );
  }
  return lines.join('\n');
}

/**
 * 差し込むフラグメントの発光処理（emissivemap_fragment の直後）
 * @param o 差し込む要素
 * @returns GLSL
 */
function emissiveChunk(o: RoadDetailOptions): string {
  if (!o.sparkle) return '';
  return [
    '// ROAD_SPARKLE: 粒の値から作る擬似乱数が上位 0.4% の画素を、カメラの位置に応じて弱く光らせる（骨材の反射）',
    'float roadGlint = step(0.996, fract(roadGrain * 97.0 + dot(cameraPosition.xz, vec2(0.05, 0.03))));',
    'totalEmissiveRadiance += vec3(0.08) * roadGlint;',
  ].join('\n');
}

/**
 * Lambert マテリアルへ路面ディテールを差し込む（既存の onBeforeCompile・キャッシュキーとつなぐ）
 * すべて無効なら何もしない。マテリアルはシーン構築時に作り、試合開始前の事前コンパイルでコンパイルされる。
 * @param material 道路・歩道・色付き層の Lambert マテリアル
 * @param options 差し込む要素
 */
export function applyRoadDetail(material: THREE.Material, options: RoadDetailOptions): void {
  if (!options.grain && !options.mottle && !options.sparkle) return;
  const o = { ...options };
  const tex = getRoadDetailTexture();
  const prevOnBeforeCompile = material.onBeforeCompile.bind(material);
  const prevCacheKey = material.customProgramCacheKey.bind(material);
  const key = `road-detail:g${o.grain ? 1 : 0}m${o.mottle ? 1 : 0}s${o.sparkle ? 1 : 0}`;
  /**
   * 既存の差し込みの後に、路面ディテールの uniform とシェーダ断片を足す
   * @param shader コンパイル前のシェーダ
   * @param renderer レンダラ
   */
  material.onBeforeCompile = (shader, renderer) => {
    prevOnBeforeCompile(shader, renderer);
    shader.uniforms.uRoadDetail = { value: tex };
    shader.vertexShader = `varying vec2 vRoadUv;\n${shader.vertexShader}`.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvRoadUv = (modelMatrix * vec4(transformed, 1.0)).xz;',
    );
    shader.fragmentShader = `uniform sampler2D uRoadDetail;\nvarying vec2 vRoadUv;\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>\n${colorChunk(o)}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${emissiveChunk(o)}`);
  };
  /**
   * 組み合わせごとに共有するプログラムのキャッシュキー
   * @returns キー
   */
  material.customProgramCacheKey = () => `${prevCacheKey()}|${key}`;
}
