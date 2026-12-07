/**
 * 上下左右がつながる値ノイズ（雲の影・煙のノイズテクスチャで共有する）
 */

/**
 * 格子点の決定論的な乱数（0〜1）
 * @param x 格子 X
 * @param y 格子 Y
 * @param seed 種
 * @returns 0 以上 1 未満
 */
export function latticeHash(x: number, y: number, seed: number): number {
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
export function smooth01(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * 上下左右がつながる値ノイズ（テクセル (i, j) の値）
 * @param i テクセル X（0 〜 size − 1）
 * @param j テクセル Y（0 〜 size − 1）
 * @param cell 格子の大きさ [テクセル]（size の約数）
 * @param size テクスチャの一辺 [テクセル]
 * @param seed 種
 * @returns 0〜1
 */
export function tiledValueNoise(i: number, j: number, cell: number, size: number, seed: number): number {
  const period = size / cell;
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
