/**
 * 路面を地形メッシュより低くしないための、正確な持ち上げ
 *
 * 路面も地形メッシュも平らな三角形の集まりなので、路面の三角形を地形の三角形で切り分けた頂点だけを調べれば、
 * 地形が最も突き出る所を見落とさない（標本点の間にある尾根も拾う）。
 */
import { drapeTriangle } from '../../terrain/terrainDrape';
import type { TerrainSurface } from '../../terrain/terrainSurface';
import { type Vec2, offsetPolyline } from '../centerline';
import { holdBackwards } from './NetworkTypes';

/** これ以下の突き抜けは計算誤差とみなす [m] */
const MIN_POKE = 0.001;
/** 端を動かせない区間で、反対の端の効きとみなす最小の割合（口元のすぐ脇のわずかな突き抜けで、路面を大きく上げない） */
const MIN_LEVERAGE = 0.05;

/** 地形メッシュ上の点 */
export interface TerrainPoint {
  p: Vec2;
  z: number;
}

/** 路面の帯（中心線からの左右の距離 [m]） */
export type SurfaceBand = readonly [from: number, to: number];

/**
 * 三角形と地形メッシュを重ねて、切り分けた頂点の地形の高さを集める
 * @param surface 地形表面
 * @param tri 三角形
 * @param above これより高い所のあるサブ区画だけを調べる
 * @returns 地形メッシュ上の点
 */
export function terrainPointsUnder(
  surface: TerrainSurface,
  tri: readonly [Vec2, Vec2, Vec2],
  above?: number,
): TerrainPoint[] {
  const verts: number[] = [];
  drapeTriangle(surface, ...tri, 0, verts, above);
  return Array.from({ length: verts.length / 3 }, (_, i) => ({
    p: [verts[i * 3], verts[i * 3 + 2]],
    z: verts[i * 3 + 1],
  }));
}

/**
 * 三角形の 3 頂点の重み（重心座標）
 * @param tri 三角形（面積があること）
 * @param p 三角形の中の点
 * @returns 頂点ごとの重み
 */
function weightsAt(tri: readonly [Vec2, Vec2, Vec2], p: Vec2): [number, number, number] {
  const [a, b, c] = tri;
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  const wb = ((p[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (p[1] - a[1])) / area;
  const wc = ((b[0] - a[0]) * (p[1] - a[1]) - (p[0] - a[0]) * (b[1] - a[1])) / area;
  return [1 - wb - wc, wb, wc];
}

/** 持ち上げる中心線 */
export interface LiftedLine {
  pts: Vec2[];
  /** 各点の標高（書き換える） */
  zs: number[];
  /** 中心線の標高に足す、横方向の傾き */
  tiltAt: (p: Vec2, i: number) => number;
  /** 始点・終点の高さを動かさないか（交差点の口元） */
  fixed: readonly [boolean, boolean];
}

/**
 * 区間の両端を、突き抜けがなくなる最小の量だけ上げる
 * @param line 中心線
 * @param i 区間の番号
 * @param w 突き抜けた点での、終点側の効き (0..1)
 * @param poke 突き抜けた高さ [m]
 */
function liftSegmentEnds(line: LiftedLine, i: number, w: number, poke: number): void {
  const { zs, fixed } = line;
  const w0 = i === 0 && fixed[0] ? 0 : 1 - w;
  const w1 = i + 2 === zs.length && fixed[1] ? 0 : w;
  if (w0 === 0 && w1 === 0) return;
  const scale = poke / Math.max(MIN_LEVERAGE ** 2, w0 * w0 + w1 * w1);
  zs[i] += scale * w0;
  zs[i + 1] += scale * w1;
}

/** 区間を 2 つに分けた三角形の片方 */
interface RibbonHalf {
  tri: readonly [Vec2, Vec2, Vec2];
  /** 頂点ごとの、中心線の標高に足す傾き */
  tilts: readonly [number, number, number];
  /** 頂点ごとの、区間の始点側 (0) か終点側 (1) か */
  ends: readonly [number, number, number];
}

/**
 * 頂点ごとの値を重みで混ぜる
 * @param weights 頂点ごとの重み
 * @param values 頂点ごとの値
 * @returns 混ぜた値
 */
function blend(weights: readonly number[], values: readonly number[]): number {
  return weights.reduce((sum, k, n) => sum + k * values[n], 0);
}

/**
 * 区間を分けた三角形の片方が地形メッシュ以上になるまで、区間の両端を上げる
 * @param surface 地形表面
 * @param line 中心線
 * @param i 区間の番号
 * @param half 三角形
 * @param lowest 上げる前の路面の最も低い高さ（地形がこれ以下の所は調べない）
 */
function liftHalf(surface: TerrainSurface, line: LiftedLine, i: number, half: RibbonHalf, lowest: number): void {
  const { zs } = line;
  for (const { p, z } of terrainPointsUnder(surface, half.tri, lowest)) {
    const weights = weightsAt(half.tri, p);
    const w = blend(weights, half.ends);
    const poke = z - (zs[i] * (1 - w) + zs[i + 1] * w + blend(weights, half.tilts));
    if (poke > MIN_POKE) liftSegmentEnds(line, i, w, poke);
  }
}

/**
 * 帯として描く三角形（TriangleSink.ribbon と同じ分け方）のどこでも、中心線の標高が地形メッシュ以上になるまで上げる。
 * 標高は上げるだけなので、先に調べた区間が後から潜ることはない。
 * @param surface 地形表面
 * @param line 中心線
 * @param bands 路面の帯
 */
export function liftLineOverTerrain(surface: TerrainSurface, line: LiftedLine, bands: readonly SurfaceBand[]): void {
  const { pts, zs, tiltAt } = line;
  for (const band of bands) {
    const [l, r] = band.map((o) => holdBackwards(pts, offsetPolyline(pts, o)));
    for (let i = 0; i < pts.length - 1; i++) {
      const [l0, r0, l1, r1] = [l[i], r[i], l[i + 1], r[i + 1]];
      const [tl0, tr0, tl1, tr1] = [tiltAt(l0, i), tiltAt(r0, i), tiltAt(l1, i + 1), tiltAt(r1, i + 1)];
      const lowest = Math.min(zs[i] + Math.min(tl0, tr0), zs[i + 1] + Math.min(tl1, tr1));
      liftHalf(surface, line, i, { tri: [l0, r0, l1], tilts: [tl0, tr0, tl1], ends: [0, 0, 1] }, lowest);
      liftHalf(surface, line, i, { tri: [r0, r1, l1], tilts: [tr0, tr1, tl1], ends: [0, 1, 1] }, lowest);
    }
  }
}
