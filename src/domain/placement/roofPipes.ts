import { signedArea } from '../math/bounds';
import {
  AC_AISLE,
  insideDistance,
  ROOF_EDGE_MARGIN,
  type RooftopItem,
  type RooftopPlan,
  type Vec2,
} from './rooftopPlan';

/** 屋上配管の描画範囲。両側の接地影も含む。 */
export interface PipeStrip {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

const HALF_WIDTH = 0.24;

/**
 * 中心線の両側へ幅を付け、曲がり角も覆う矩形にする。
 * @param a 始点
 * @param b 終点
 * @returns 配管帯
 */
function strip(a: Vec2, b: Vec2): PipeStrip {
  return {
    x0: Math.min(a[0], b[0]) - HALF_WIDTH,
    x1: Math.max(a[0], b[0]) + HALF_WIDTH,
    y0: Math.min(a[1], b[1]) - HALF_WIDTH,
    y1: Math.max(a[1], b[1]) + HALF_WIDTH,
  };
}

/**
 * 接続先も含めた室外機前の保守通路と、接続先以外の設備を避ける。
 * @param r 配管帯
 * @param it 障害物候補
 * @param target 接続先
 * @returns 侵入する場合に真
 */
function blocked(r: PipeStrip, it: RooftopItem, target: RooftopItem): boolean {
  const axis = it.kind === 'ac_row' ? it.axis : undefined;
  if (it === target && !axis) return false;
  const aisleX = axis === 'y';
  const aisleY = axis === 'x';
  const x = it.x + it.w / 2;
  const y = it.y + it.d / 2;
  const left = it === target && aisleX ? x : x - it.w;
  const top = it === target && aisleY ? y : y - it.d;
  return r.x1 > left && r.y1 > top && r.x0 < x + (aisleX ? AC_AISLE : 0) && r.y0 < y + (aisleY ? AC_AISLE : 0);
}

/**
 * 大屋根では室外機の背面から進入するため、設備の両脇と背後に折れ点を作る。
 * @param a 塔屋の中心
 * @param it 接続先
 * @returns 迂回候補の折れ点列
 */
function* detours(a: Vec2, it: RooftopItem): Generator<Vec2[]> {
  const { x, y, w, d } = it;
  const dx = w / 2 + HALF_WIDTH + 0.1,
    dy = d / 2 + HALF_WIDTH + 0.1;
  for (const offset of [0, 1.5, 3, 6, 10, 15]) {
    const backX = x - dx - offset,
      backY = y - dy - offset;
    yield [
      [a[0], backY],
      [x, backY],
    ];
    yield [
      [backX, a[1]],
      [backX, y],
    ];
    for (const side of [-1, 1]) {
      const u = x + side * (dx + offset),
        v = y + side * (dy + offset);
      yield [
        [u, a[1]],
        [u, y - dy],
        [x, y - dy],
      ];
      yield [
        [a[0], v],
        [x - dx, v],
        [x - dx, y],
      ];
    }
  }
}

/**
 * 凸屋根上で直角に接続し、通路やヘリポートを横切る経路は破棄する。
 * @param plan 屋上配置
 * @param source 塔屋
 * @param target 端末設備
 * @returns 安全な配管帯の並び
 */
export function routeRoofPipe(plan: RooftopPlan, source: RooftopItem, target: RooftopItem): PipeStrip[] {
  if (source.ring !== target.ring || target.z !== plan.z || target.inYard) return [];
  const start: Vec2 = [source.x, source.y];
  const end: Vec2 = [target.x, target.y];
  const ring = plan.rings[source.ring];
  const bends: Vec2[][] = [[[target.x, source.y]], [[source.x, target.y]]];
  if (Math.abs(signedArea(ring)) >= 1000) bends.push(...detours(start, target));
  const obstacles = plan.items.filter((it) => it !== source && it.z === plan.z);
  /**
   * 直線区間が他の設備に重ならないか調べる。
   * @param r 配管帯
   * @returns 配置できる場合に真
   */
  const clear = (r: PipeStrip) => obstacles.every((it) => !blocked(r, it, target));
  for (const corners of bends) {
    if (corners.some((bend) => insideDistance(ring, bend) < ROOF_EDGE_MARGIN)) continue;
    const points = [start, ...corners, end];
    const path = points
      .slice(1)
      .map((p, i) => strip(points[i], p))
      .filter((r) => Math.max(r.x1 - r.x0, r.y1 - r.y0) > 2 * HALF_WIDTH + 0.001);
    if (path.every(clear)) return path;
  }
  return [];
}
