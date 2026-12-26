/**
 * 区画の外形とタイル（10m）の変換（エディタの区画編集と取り込みで共用。roppongi_plateau_map §7）
 */
import { pointsBounds } from '../math/bounds';
import type { GridCell } from '../math/gridClusters';
import { pointInPolygon } from '../math/scalar';
import type { Vec2 } from '../road/centerline';
import { PLACEMENT_BLOCK_METERS } from '../schema/mapSchema';

const B = PLACEMENT_BLOCK_METERS;

/**
 * 上下左右につながったタイルの外周をたどる（穴は埋める）
 * @param cells タイル
 * @returns 外周の角
 */
export function traceCells(cells: readonly GridCell[]): Vec2[] {
  const has = new Set(cells.map((c) => c.join()));
  const start = cells.reduce((a, b) => (b[1] < a[1] || (b[1] === a[1] && b[0] < a[0]) ? b : a));
  // 塊を右に見ながら、左上の角から時計回りに進む（向きは 右・下・左・上）
  const steps: ReadonlyArray<readonly [number, number]> = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  /** 角から見た、向きごとの右前・左前のタイル */
  const ahead: ReadonlyArray<readonly [readonly [number, number], readonly [number, number]]> = [
    [
      [0, 0],
      [0, -1],
    ],
    [
      [-1, 0],
      [0, 0],
    ],
    [
      [-1, -1],
      [-1, 0],
    ],
    [
      [0, -1],
      [-1, -1],
    ],
  ];
  const ring: Vec2[] = [];
  let [x, y] = start;
  let heading = 0;
  /**
   * 今の角から進む先のタイルがあるか
   * @param side 右（0）か左（1）
   * @returns あれば true
   */
  const isFilled = (side: 0 | 1): boolean => {
    const [dx, dy] = ahead[heading][side];
    return has.has(`${x + dx},${y + dy}`);
  };
  do {
    ring.push([x * B, y * B]);
    do {
      x += steps[heading][0];
      y += steps[heading][1];
    } while (isFilled(0) && !isFilled(1));
    // 右前が空なら右へ、両方あれば左へ曲がる
    heading = (heading + (isFilled(0) ? 3 : 1)) % 4;
  } while (x !== start[0] || y !== start[1]);
  return ring;
}

/**
 * 外形に中心が入るタイル（建物の生成が区画を引くときと同じ決まり）
 * @param polygon 外形
 * @returns タイル（上の行から、左から順）
 */
export function polygonCells(polygon: ReadonlyArray<readonly [number, number]>): GridCell[] {
  const { minX, minY, maxX, maxY } = pointsBounds(polygon);
  const [x0, y0, x1, y1] = [Math.floor(minX / B), Math.floor(minY / B), Math.ceil(maxX / B), Math.ceil(maxY / B)];
  const cells: GridCell[] = [];
  for (let gy = y0; gy < y1; gy++) {
    for (let gx = x0; gx < x1; gx++) {
      if (pointInPolygon((gx + 0.5) * B, (gy + 0.5) * B, polygon)) cells.push([gx, gy]);
    }
  }
  return cells;
}

/**
 * タイルを 1 つの外形にする
 * @param cells タイル（重複なし）
 * @returns 外形（空か、離れた塊や穴があって 1 つの外形で表せなければ undefined）
 */
export function cellsPolygon(cells: readonly GridCell[]): Vec2[] | undefined {
  if (cells.length === 0) return undefined;
  const ring = traceCells(cells);
  // 外周は 1 つの塊だけをたどり、穴を埋めるので、離れた塊や穴があると枚数が合わない
  return polygonCells(ring).length === cells.length ? ring : undefined;
}
