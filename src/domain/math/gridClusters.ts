/**
 * 格子の区画を、隣り合う塊に分ける
 */

/** 格子の区画 [列, 行] */
export type GridCell = [number, number];

/**
 * 区画を、上下左右に隣り合うものどうしの塊に分ける
 * @param cells 区画（重複なし）
 * @returns 塊（最初の区画の順。塊の中は、最初の区画から隣へたどった順）
 */
export function groupAdjacentCells(cells: readonly GridCell[]): GridCell[][] {
  const remaining = new Map(cells.map((cell) => [cell.join(), cell]));
  const groups: GridCell[][] = [];
  // たどった区画は remaining から抜けるので、塊ごとに 1 回だけ回る
  for (const [key, cell] of remaining) {
    remaining.delete(key);
    groups.push(followAdjacent([cell], remaining));
  }
  return groups;
}

/**
 * まだたどっていない隣の区画へ、最後に見つけたものから順に進む
 * @param found 見つけたが、まだ隣を調べていない区画
 * @param remaining まだ見つけていない区画（見つけたものを取り除く）
 * @returns たどった順の区画
 */
function followAdjacent(found: readonly GridCell[], remaining: Map<string, GridCell>): GridCell[] {
  const cell = found.at(-1);
  if (!cell) return [];
  const [x, y] = cell;
  const neighbors: GridCell[] = [
    [x + 1, y],
    [x - 1, y],
    [x, y + 1],
    [x, y - 1],
  ];
  const next = neighbors.filter((n) => remaining.delete(n.join()));
  return [cell, ...followAdjacent([...found.slice(0, -1), ...next], remaining)];
}
