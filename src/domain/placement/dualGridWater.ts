/**
 * Dual-Grid 方式の水域形状（env_water_grass_and_emergency_vfx.md §3）
 *
 * 論理格子（10m 配置ブロック = 地表種別を持つワールド格子）から半ブロックずらした表示格子の各セルについて、
 * 4 隅（= ワールドブロック中心）の水/陸から 16 形状を選ぶ。セル内座標は u, v ∈ [-1, 1]（半セル = 1、+v が南）。
 * 岸線は必ず辺の中点を通り辺に垂直に交わるため、隣接セルと縁が途切れず滑らかに繋がる。
 */

/** 4 隅のビット（水なら立てる） */
export const DUAL_NW = 1;
export const DUAL_NE = 2;
export const DUAL_SW = 4;
export const DUAL_SE = 8;

/** セル内座標の点 */
interface CellPoint {
  x: number;
  y: number;
}

/** 隅のセル内座標とビット */
const CORNERS: ReadonlyArray<CellPoint & { bit: number }> = [
  { x: -1, y: -1, bit: DUAL_NW },
  { x: 1, y: -1, bit: DUAL_NE },
  { x: -1, y: 1, bit: DUAL_SW },
  { x: 1, y: 1, bit: DUAL_SE },
];

/** マスク → 水の隅（点ごとに探さないための表） */
const WATER_CORNERS: ReadonlyArray<readonly CellPoint[]> = Array.from({ length: 16 }, (_, m) =>
  CORNERS.filter((c) => (m & c.bit) !== 0),
);

/** 擁壁などに使う岸線の線分（セル内座標。法線 nx, ny は水側を向く） */
export interface DualShoreSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  nx: number;
  ny: number;
}

/**
 * 4 隅の水/陸からマスク (0..15) を求める
 * @param nw 北西が水か
 * @param ne 北東が水か
 * @param sw 南西が水か
 * @param se 南東が水か
 * @returns マスク
 */
export function computeDualGridMask(nw: boolean, ne: boolean, sw: boolean, se: boolean): number {
  return (nw ? DUAL_NW : 0) | (ne ? DUAL_NE : 0) | (sw ? DUAL_SW : 0) | (se ? DUAL_SE : 0);
}

/**
 * 水の隅が 2 つのセル（直線辺またはサドル）の距離
 * @param a 水の隅 1
 * @param b 水の隅 2
 * @param u セル内 X
 * @param v セル内 Y
 * @returns 符号付き距離（クランプ前）
 */
function twoCornerSdf(a: CellPoint, b: CellPoint, u: number, v: number): number {
  if (a.x === b.x) return a.x < 0 ? u : -u;
  if (a.y === b.y) return a.y < 0 ? v : -v;
  return Math.min(Math.hypot(u - a.x, v - a.y), Math.hypot(u - b.x, v - b.y)) - 1;
}

/**
 * セル内の点の水際からの符号付き距離（負 = 水、半セル = 1、[-1, 1] にクランプ）
 * 外角は隅を中心とする半径 1 の四分円、直線辺は中線、サドルは四分円 2 つ、内角は陸の隅の四分円の外側。
 * 隣接セルの共有辺上で値が一致する（C0 連続）。GLSL 版は src/map/surfaces/WaterSurfaceBuilder.ts の DUAL_GRID_SDF_GLSL。
 * @param mask マスク (0..15)
 * @param u セル内 X (-1..1)
 * @param v セル内 Y (-1..1、+ が南)
 * @returns 符号付き距離
 */
export function dualGridWaterSdf(mask: number, u: number, v: number): number {
  const m = mask & 15;
  if (m === 0) return 1;
  if (m === 15) return -1;
  const water = WATER_CORNERS[m];
  let d: number;
  if (water.length === 1) {
    d = Math.hypot(u - water[0].x, v - water[0].y) - 1;
  } else if (water.length === 3) {
    const [land] = WATER_CORNERS[15 - m];
    d = 1 - Math.hypot(u - land.x, v - land.y);
  } else {
    d = twoCornerSdf(water[0], water[1], u, v);
  }
  return Math.max(-1, Math.min(1, d));
}

/** 直線辺のマスク → 中線と水側の法線 */
const STRAIGHT_SPECS: Record<number, DualShoreSegment> = {
  3: { x0: -1, y0: 0, x1: 1, y1: 0, nx: 0, ny: -1 },
  12: { x0: -1, y0: 0, x1: 1, y1: 0, nx: 0, ny: 1 },
  5: { x0: 0, y0: -1, x1: 0, y1: 1, nx: -1, ny: 0 },
  10: { x0: 0, y0: -1, x1: 0, y1: 1, nx: 1, ny: 0 },
};

/** 四分円: 中心の隅・角度範囲・法線の向き（-1 = 隅へ向く = 隅が水、+1 = 隅から離れる = 隅が陸） */
interface ArcSpec {
  ox: number;
  oy: number;
  a0: number;
  a1: number;
  sign: number;
}

const ARC_SPECS: Record<number, ArcSpec[]> = {
  1: [{ ox: -1, oy: -1, a0: 0, a1: Math.PI / 2, sign: -1 }],
  14: [{ ox: -1, oy: -1, a0: 0, a1: Math.PI / 2, sign: 1 }],
  2: [{ ox: 1, oy: -1, a0: Math.PI / 2, a1: Math.PI, sign: -1 }],
  13: [{ ox: 1, oy: -1, a0: Math.PI / 2, a1: Math.PI, sign: 1 }],
  4: [{ ox: -1, oy: 1, a0: -Math.PI / 2, a1: 0, sign: -1 }],
  11: [{ ox: -1, oy: 1, a0: -Math.PI / 2, a1: 0, sign: 1 }],
  8: [{ ox: 1, oy: 1, a0: Math.PI, a1: (Math.PI * 3) / 2, sign: -1 }],
  7: [{ ox: 1, oy: 1, a0: Math.PI, a1: (Math.PI * 3) / 2, sign: 1 }],
  6: [
    { ox: 1, oy: -1, a0: Math.PI / 2, a1: Math.PI, sign: -1 },
    { ox: -1, oy: 1, a0: -Math.PI / 2, a1: 0, sign: -1 },
  ],
  9: [
    { ox: -1, oy: -1, a0: 0, a1: Math.PI / 2, sign: -1 },
    { ox: 1, oy: 1, a0: Math.PI, a1: (Math.PI * 3) / 2, sign: -1 },
  ],
};

/** 四分円を折れ線にする分割数 */
const ARC_STEPS = 6;

/**
 * 岸線（距離 0 の線）の線分列を返す（擁壁の配置用）
 * @param mask マスク (1..14。0・15 は空)
 * @returns セル内座標の線分（法線は水側）
 */
export function resolveDualGridShoreSegments(mask: number): DualShoreSegment[] {
  const m = mask & 15;
  const straight = STRAIGHT_SPECS[m];
  if (straight) return [{ ...straight }];
  const out: DualShoreSegment[] = [];
  for (const a of ARC_SPECS[m] ?? []) {
    for (let i = 0; i < ARC_STEPS; i++) {
      const t0 = a.a0 + ((a.a1 - a.a0) * i) / ARC_STEPS;
      const t1 = a.a0 + ((a.a1 - a.a0) * (i + 1)) / ARC_STEPS;
      const tm = (t0 + t1) * 0.5;
      out.push({
        x0: a.ox + Math.cos(t0),
        y0: a.oy + Math.sin(t0),
        x1: a.ox + Math.cos(t1),
        y1: a.oy + Math.sin(t1),
        nx: Math.cos(tm) * a.sign,
        ny: Math.sin(tm) * a.sign,
      });
    }
  }
  return out;
}
