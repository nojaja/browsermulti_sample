export interface FourViewMasks {
  width: number;  // X
  depth: number;  // Y
  height: number; // Z
  top: boolean[][];   // [y][x]
  front: boolean[][]; // [z][x]
  side: boolean[][];  // [z][y]
}

/**
 * 4面図スライス変換
 *
 * topdown_25d_asset_procurement_spec.md 10.1節に基づき、
 * 正投影 4面図 (上面・前面・側面) の Visual-Hull 交差判定により Z 層ごとの水平スライス配列を生成する。
 * 2D テンプレート画像群から 3D ボクセル状の積層データを自動復元するため。
 * @param masks 4面図の占有マスク情報
 * @returns Z・Y・X 順の3次元真偽値配列 (slices[z][y][x])
 */
export function viewsToSlices(masks: FourViewMasks): boolean[][][] {
  const { width, depth, height, top, front, side } = masks;
  const slices: boolean[][][] = [];

  for (let z = 0; z < height; z++) {
    const layer: boolean[][] = [];
    for (let y = 0; y < depth; y++) {
      const row: boolean[] = [];
      for (let x = 0; x < width; x++) {
        const occupied =
          Boolean(top[y]?.[x]) &&
          Boolean(front[z]?.[x]) &&
          Boolean(side[z]?.[y]);
        row.push(occupied);
      }
      layer.push(row);
    }
    slices.push(layer);
  }
  return slices;
}
