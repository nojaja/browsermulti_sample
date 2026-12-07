/**
 * 雲の影と木漏れ日（visual_update_daytime_tokyo_spec §7.1・§7.2）
 *
 * 雲の影の濃さを、起動時に作る 256×256 のノイズテクスチャ（R = 40m 周期の値ノイズ、G = 20m 周期の値ノイズ。上下左右がつながる）を
 * 風向きに流して 1 回だけ読む式で定義する。ワールドのシェーダ（GPU）と車両・人物の明るさ（CPU）は同じ式を使う。
 * CPU 側の標本化は WebGL の LINEAR・REPEAT と同じ双線形補間（テクセル中心 = (i + 0.5) / N）で行う。
 */

/** ノイズテクスチャの一辺のテクセル数 */
export const CLOUD_NOISE_SIZE = 256;
/** 雲のノイズテクスチャ 1 枚が覆うワールドの一辺 [m]（1 テクセル 2.5m） */
export const CLOUD_TILE_METERS = 640;
/** 雲の流れる速度 [m/秒]（南西から北東へ秒速 3m） */
export const CLOUD_WIND = { x: 2.4, y: -1.8 } as const;
/** 雲の影で拡散光を落とす最大の割合（拡散光 × (1 − 0.25 s)） */
export const CLOUD_SHADOW_DEPTH = 0.25;
/** 雲の影の濃さを 0 → 1 にするノイズ値の範囲（smoothstep の両端） */
export const CLOUD_EDGE0 = 0.52;
export const CLOUD_EDGE1 = 0.62;
/** R（大きい雲）と G（小さい雲）の混合の重み */
export const CLOUD_WEIGHT_R = 0.65;
export const CLOUD_WEIGHT_G = 0.35;

/** 木漏れ日のノイズの 1 枚が覆うワールドの一辺 [m]（R の 1 周期 = 3m の葉群、G = 1.5m） */
export const DAPPLE_TILE_METERS = 48;
/** 木漏れ日の影の不透明度の下限（50〜100% に変調する） */
export const DAPPLE_MIN_OPACITY = 0.5;
/** 葉の揺れの振幅 [m] */
export const DAPPLE_SWAY_METERS = 0.35;
/** 葉の揺れの角速度 [rad/秒]（X・Y で少しずらしてゆっくり揺らす） */
export const DAPPLE_SWAY_RATE_X = 0.9;
export const DAPPLE_SWAY_RATE_Y = 0.63;
/** 木漏れ日を明るくするノイズ値の範囲 */
export const DAPPLE_EDGE0 = 0.38;
export const DAPPLE_EDGE1 = 0.62;

/** 値ノイズの格子の大きさ [テクセル]（R・G） */
const CELL_R = 16;
const CELL_G = 8;

/**
 * 格子点の決定論的な乱数（0〜1）
 * @param x 格子 X
 * @param y 格子 Y
 * @param seed 種
 * @returns 0 以上 1 未満
 */
function latticeHash(x: number, y: number, seed: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * 0〜1 の滑らかな補間係数
 * @param t 0〜1
 * @returns 3t² − 2t³
 */
function smooth01(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * 上下左右がつながる値ノイズ（テクセル (i, j) の値）
 * @param i テクセル X
 * @param j テクセル Y
 * @param cell 格子の大きさ [テクセル]
 * @param seed 種
 * @returns 0〜1
 */
function tiledValueNoise(i: number, j: number, cell: number, seed: number): number {
  const period = CLOUD_NOISE_SIZE / cell;
  const x0 = Math.floor(i / cell);
  const y0 = Math.floor(j / cell);
  const tx = smooth01(i / cell - x0);
  const ty = smooth01(j / cell - y0);
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const a = latticeHash(x0 % period, y0 % period, seed);
  const b = latticeHash(x1, y0 % period, seed);
  const c = latticeHash(x0 % period, y1, seed);
  const d = latticeHash(x1, y1, seed);
  return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
}

let cachedNoise: Uint8Array<ArrayBuffer> | null = null;

/**
 * 雲・木漏れ日のノイズテクスチャの画素（RGBA8。R = 大きい雲、G = 小さい雲、B = 0、A = 255）
 * 決定論的で、初回だけ生成して以後は同じ配列を返す。
 * @returns 一辺 CLOUD_NOISE_SIZE の RGBA 画素列（行 = Y、列 = X）
 */
export function getCloudNoiseData(): Uint8Array<ArrayBuffer> {
  if (cachedNoise) return cachedNoise;
  const n = CLOUD_NOISE_SIZE;
  const out = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 4;
      out[k] = Math.round(tiledValueNoise(i, j, CELL_R, 11) * 255);
      out[k + 1] = Math.round(tiledValueNoise(i, j, CELL_G, 29) * 255);
      out[k + 3] = 255;
    }
  }
  cachedNoise = out;
  return out;
}

/**
 * テクセルの混合値（R・G を重みで混ぜた 0〜1。添字は上下左右につながる）
 * @param data ノイズの画素
 * @param i テクセル X
 * @param j テクセル Y
 * @returns 混合値
 */
function texelMix(data: Uint8Array, i: number, j: number): number {
  const n = CLOUD_NOISE_SIZE;
  const ii = ((i % n) + n) % n;
  const jj = ((j % n) + n) % n;
  const k = (jj * n + ii) * 4;
  return (data[k] * CLOUD_WEIGHT_R + data[k + 1] * CLOUD_WEIGHT_G) / 255;
}

/**
 * ノイズを UV で読む（WebGL の LINEAR・REPEAT と同じ双線形補間）
 * @param u テクスチャ U（1 で 1 周）
 * @param v テクスチャ V
 * @returns R・G の混合値（0〜1）
 */
export function sampleCloudNoise(u: number, v: number): number {
  const data = getCloudNoiseData();
  const x = u * CLOUD_NOISE_SIZE - 0.5;
  const y = v * CLOUD_NOISE_SIZE - 0.5;
  const i0 = Math.floor(x);
  const j0 = Math.floor(y);
  const fx = x - i0;
  const fy = y - j0;
  const a = texelMix(data, i0, j0);
  const b = texelMix(data, i0 + 1, j0);
  const c = texelMix(data, i0, j0 + 1);
  const d = texelMix(data, i0 + 1, j0 + 1);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

/**
 * GLSL の smoothstep と同じ式
 * @param e0 下端
 * @param e1 上端
 * @param x 値
 * @returns 0〜1
 */
function smoothstep(e0: number, e1: number, x: number): number {
  return smooth01(Math.min(1, Math.max(0, (x - e0) / (e1 - e0))));
}

/**
 * 時刻 t の雲の流れのずれ [m]（タイルの一辺で折り返す。シェーダの uniform にもこの値を渡す）
 * @param timeSec 時刻 [秒]
 * @param axis 'x' または 'y'
 * @returns ずれ（0 以上 CLOUD_TILE_METERS 未満）
 */
export function cloudOffsetAt(timeSec: number, axis: 'x' | 'y'): number {
  const v = CLOUD_WIND[axis] * timeSec;
  return ((v % CLOUD_TILE_METERS) + CLOUD_TILE_METERS) % CLOUD_TILE_METERS;
}

/**
 * 地点の雲の影の濃さ（0 = 日なた、1 = 雲の影の中心）
 * @param x ワールド X [m]
 * @param y ワールド Y [m]
 * @param timeSec 時刻 [秒]
 * @returns 0〜1
 */
export function cloudShadowAt(x: number, y: number, timeSec: number): number {
  const n = sampleCloudNoise(
    (x - cloudOffsetAt(timeSec, 'x')) / CLOUD_TILE_METERS,
    (y - cloudOffsetAt(timeSec, 'y')) / CLOUD_TILE_METERS,
  );
  return smoothstep(CLOUD_EDGE0, CLOUD_EDGE1, n);
}

/**
 * 地点の雲の影による明るさ係数（車両・人物の色に掛ける。ワールドは拡散光に同じ係数を掛ける）
 * @param x ワールド X [m]
 * @param y ワールド Y [m]
 * @param timeSec 時刻 [秒]
 * @param strength 雲の影の強さ（昼 1、夕方・夜 0）
 * @returns 1 − 0.25 × 強さ × 濃さ
 */
export function cloudShadeFactor(x: number, y: number, timeSec: number, strength: number): number {
  if (strength <= 0) return 1;
  return 1 - CLOUD_SHADOW_DEPTH * strength * cloudShadowAt(x, y, timeSec);
}

/**
 * 時間帯ごとの雲の影の強さ（昼のみ有効）
 * @param tod 時間帯（noon / dusk / night）
 * @returns 昼 1、それ以外 0
 */
export function cloudStrengthForTimeOfDay(tod: string): number {
  return tod === 'noon' ? 1 : 0;
}

/**
 * 葉の揺れによる木漏れ日の模様のずれ [m]
 * @param timeSec 時刻 [秒]
 * @param axis 'x' または 'y'
 * @returns ずれ
 */
export function dappleSwayAt(timeSec: number, axis: 'x' | 'y'): number {
  return axis === 'x'
    ? DAPPLE_SWAY_METERS * Math.sin(timeSec * DAPPLE_SWAY_RATE_X)
    : DAPPLE_SWAY_METERS * Math.cos(timeSec * DAPPLE_SWAY_RATE_Y);
}

/**
 * 木漏れ日で変調した植物の影の不透明度の係数（影のマテリアルの不透明度に掛ける）
 * @param x ワールド X [m]
 * @param y ワールド Y [m]
 * @param timeSec 時刻 [秒]
 * @returns DAPPLE_MIN_OPACITY〜1
 */
export function dappledOpacityAt(x: number, y: number, timeSec: number): number {
  const n = sampleCloudNoise(
    (x + dappleSwayAt(timeSec, 'x')) / DAPPLE_TILE_METERS,
    (y + dappleSwayAt(timeSec, 'y')) / DAPPLE_TILE_METERS,
  );
  return DAPPLE_MIN_OPACITY + (1 - DAPPLE_MIN_OPACITY) * smoothstep(DAPPLE_EDGE0, DAPPLE_EDGE1, n);
}
