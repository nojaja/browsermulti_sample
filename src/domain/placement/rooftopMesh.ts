import { pointsBounds, signedArea } from '../math/bounds';
import { evenPositions } from '../math/cellGrid';
import { rectPolygon as rectPoly } from '../math/scalar';
import { srgbHexToLinear } from '../road/roadMarkings';
import { clipHalfPlane } from '../terrain/terrainDrape';
import type { SunState } from '../vfx/sunPath';
import type { ProceduralBuildingDescriptor } from './proceduralStructures';
import { type PipeStrip, routeRoofPipe } from './roofPipes';
import { roofTopRings, roofTopZ } from './roofRings';
import { HELIPAD_RING_SEGMENTS, helipadLetterPolygons, helipadRingQuads } from './rooftopMarks';
import {
  AC_UNIT_GAP,
  AC_UNIT_W,
  BILLBOARD_THICKNESS,
  insideDistance,
  type RooftopItem,
  type RooftopItemKind,
  type RooftopPlan,
  SOLAR_MODULE_D,
  SOLAR_MODULE_W,
  SOLAR_ROW_GAP,
  SOLAR_TILT_RAD,
  WATER_TANK_STAND,
} from './rooftopPlan';
import { turnPoint, turnShadows, turnTriangles } from './rooftopRotation';
import type { ExposedWall } from './structures/StationPieces';

/**
 * 屋上設備・パラペット・設備の影の三角形（visual_update_daytime_tokyo_spec §5.1〜§5.3）。防水面は建物メッシュの上面の色で描く（§5.0）
 * 頂点は [x, 高さ, y]、色は三角形ごとの線形 RGB。描画側はチャンクの屋根メッシュへそのまま積む。
 */

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
type Rgb = [number, number, number];

/** 三角形の出力先 */
export interface RoofTriangles {
  /** 面ごとの模様とローカル座標を求めるための三角形範囲 */
  details?: RoofDetail[];
  /** 頂点 [x, 高さ, y]（三角形ごとに 9 個） */
  positions: number[];
  /** 三角形ごとの線形 RGB（3 個） */
  colors: number[];
}

/** 1 はファン、2 は筐体、3 は配管、7 は塔屋、8 はキュービクル/水槽、9 は屋上緑化、10 はヘリポート、11 は太陽光セル、12 はパラペット笠木、13 は保守用歩行帯/点検マット、14 は排水ドレン、15 は屋上広告看板。範囲は三角形単位。 */
export interface RoofDetail {
  first: number;
  count: number;
  /** 格子にそろえない建物の向き [rad]（模様の座標をこの向きにそろえる） */
  angle?: number;
  kind: 1 | 2 | 3 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
}

/**
 * 直前に積んだ形状へ描画用の模様を割り当てる。
 * @param out 出力先
 * @param count 三角形数
 * @param kind 模様
 */
function markDetail(out: RoofTriangles, count: number, kind: RoofDetail['kind']): void {
  (out.details ??= []).push({ first: out.positions.length / 9 - count, count, kind });
}

/** 屋上の矩形（中心・半幅・向き。半幅 hx は向き (ux, uy) に沿う側。§10.6） */
export interface RoofClip {
  cx: number;
  cy: number;
  hx: number;
  hy: number;
  ux: number;
  uy: number;
}

/** 屋上の影（足元の多角形を高さ 0〜h で掃引した柱を、屋上面の上 z に落とす。§10.6） */
export interface RooftopShadow {
  poly: Vec2[];
  z: number;
  h: number;
  clip: RoofClip;
}

/** チャンクあたりの三角形の上限（§5.1） */
export const ROOFTOP_TRIANGLE_BUDGET = { low: 2000, medium: 6000, high: 12000 } as const;
/** 押さえコンクリートの伸縮目地の間隔・幅 [m]・高さ・暗さ */
const JOINT_SPACING = 3;
const JOINT_WIDTH = 0.08;
const JOINT_LIFT = 0.03;
const JOINT_DARKNESS = 0.75;
/** パラペットの高さ・厚さ [m]・天端（笠木）の色（§5.2） */
export const PARAPET_HEIGHT = 0.6;
export const PARAPET_THICKNESS = 0.3;
export const PARAPET_CAP_HEX = 0xdcdad4;
/** 屋上の影の屋上面からの高さ・不透明度（太陽の濃さ 1 のとき。§10.6） */
export const ROOFTOP_SHADOW_LIFT = 0.05;
export const ROOFTOP_SHADOW_OPACITY = 0.58;
/** 緊急救助用スペースの面・円・文字の屋上面からの高さ */
const HELIPAD_DECK_LIFT = 0.06;
const HELIPAD_RING_LIFT = 0.07;
const HELIPAD_LETTER_LIFT = 0.08;
/** 緊急救助用スペースの色（sRGB）: 青緑の面とオレンジの標示 */
export const HELIPAD_COLORS = { deck: 0x3fae9b, mark: 0xe06a3c } as const;
/** 機械置場の囲いの厚さ [m] */
const FENCE_THICKNESS = 0.1;
/** 航空障害灯の対象の高さ [m]・屋上面からの高さ・アンテナの長さ */
export const AVIATION_LIGHT_MIN_HEIGHT = 35;
const AVIATION_LIGHT_LIFT = 0.3;
const CROWN_ANTENNA_HEIGHT = 2.5;

/** 設備の色（sRGB） */
const COLORS = {
  acBody: 0xd8d5cc,
  fan: 0x3a3d42,
  tank: 0xe6dcc0,
  tankSeam: 0xb5ab90,
  steel: 0x6b7078,
  towerBody: 0xaebfca,
  towerStack: 0x8fa3b0,
  solarFrame: 0xc0c6cc,
  solarCell: 0x1f2f5c,
  green: 0x5f8a3c,
  greenRim: 0xc9c2b0,
  fence: 0xb9bec3,
  cubicle: 0xc8ccd0,
  vent: 0x5b6068,
} as const;

/**
 * 空の出力先
 * @returns 出力先
 */
export function newRoofTriangles(): RoofTriangles {
  return { positions: [], colors: [] };
}

/**
 * sRGB の色を線形にして k 倍する
 * @param hex sRGB
 * @param k 係数
 * @returns 線形 RGB
 */
function lin(hex: number, k = 1): Rgb {
  const [r, g, b] = srgbHexToLinear(hex);
  return [Math.min(1, r * k), Math.min(1, g * k), Math.min(1, b * k)];
}

/**
 * 三角形 1 つ
 * @param out 出力先
 * @param a 頂点
 * @param b 頂点
 * @param c 頂点
 * @param rgb 色
 */
function tri(out: RoofTriangles, a: Vec3, b: Vec3, c: Vec3, rgb: Rgb): void {
  out.positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  out.colors.push(rgb[0], rgb[1], rgb[2]);
}

/**
 * 平らな凸多角形（扇形）
 * @param out 出力先
 * @param poly 多角形
 * @param h 高さ
 * @param rgb 色
 */
function flat(out: RoofTriangles, poly: ReadonlyArray<Vec2>, h: number, rgb: Rgb): void {
  for (let i = 1; i + 1 < poly.length; i++) {
    tri(out, [poly[0][0], h, poly[0][1]], [poly[i][0], h, poly[i][1]], [poly[i + 1][0], h, poly[i + 1][1]], rgb);
  }
}

/** 軸平行の箱 */
interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  z0: number;
  z1: number;
}

/**
 * 軸平行の箱（側面 4 面と上面。10 三角形）
 * @param out 出力先
 * @param b 箱
 * @param side 側面の色
 * @param top 上面の色
 */
function box(out: RoofTriangles, b: Box, side: Rgb, top: Rgb = side): void {
  const p = rectPoly(b.x0, b.y0, b.x1, b.y1);
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = p[i];
    const [bx, by] = p[(i + 1) % 4];
    tri(out, [ax, b.z0, ay], [bx, b.z0, by], [bx, b.z1, by], side);
    tri(out, [ax, b.z0, ay], [bx, b.z1, by], [ax, b.z1, ay], side);
  }
  flat(out, p, b.z1, top);
}

/**
 * 正 n 角形の頂点
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param r 半径
 * @param n 角数
 * @returns 頂点
 */
function circle(cx: number, cy: number, r: number, n: number): Vec2[] {
  return Array.from({ length: n }, (_, i): Vec2 => [
    cx + r * Math.cos((i / n) * Math.PI * 2),
    cy + r * Math.sin((i / n) * Math.PI * 2),
  ]);
}

/**
 * 円板（中心からの扇。n 三角形）
 * @param out 出力先
 * @param c 中心
 * @param r 半径
 * @param h 高さ
 * @param n 角数
 * @param rgb 色
 */
function disc(out: RoofTriangles, c: Vec2, r: number, h: number, n: number, rgb: Rgb): void {
  const ring = circle(c[0], c[1], r, n);
  for (let i = 0; i < n; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % n];
    tri(out, [c[0], h, c[1]], [a[0], h, a[1]], [b[0], h, b[1]], rgb);
  }
}

/** 塔屋（10 三角形） */
const PENTHOUSE_TRIS = 10;
/** 室外機のファン（直径 0.55m の六角形 2 つ） */
const AC_FAN_HALF = 0.25;
/** 冷却塔のファン筒（直径 1.8m・高さ 0.4m） */
const TOWER_STACK_SIDES = 12;
const TOWER_STACK_RADIUS = 0.9;
const TOWER_STACK_HEIGHT = 0.4;
/** 広告塔の板の下の脚の高さ・鉄骨の太さ [m] */
const BILLBOARD_LEG = 1;
const STEEL = 0.2;

/**
 * 設備の三角形数（§5.1 の上限の見積もりに使う）
 * @param it 設備
 * @returns 三角形数
 */
export function rooftopItemTriangleCount(it: RooftopItem): number {
  switch (it.kind) {
    case 'penthouse':
      return PENTHOUSE_TRIS + (it.ventBank ? 16 : 0);
    case 'water_tank':
      return 20 + 2 * (Math.round(it.w) - 1 + Math.round(it.d) - 1);
    case 'cooling_tower':
      return 10 + TOWER_STACK_SIDES * 3;
    case 'ac_row':
      return 10 + (it.units ?? 0) * 4;
    case 'solar_array':
      return (it.rows ?? 0) * (2 + 2 * (it.modules ?? 0));
    case 'green_roof':
      return 4;
    case 'helipad':
      return 2 + HELIPAD_RING_SEGMENTS * 2 + (it.mark === 'H' ? 6 : 10);
    case 'mech_yard':
      return 40;
    case 'cubicle':
      return 14;
    default:
      return 100;
  }
}

/**
 * 防水面の色に k を掛けた線形色
 * @param plan 配置
 * @param k 係数
 * @returns 線形 RGB
 */
function surfaceColor(plan: RooftopPlan, k = 1): Rgb {
  return lin(plan.surfaceColorHex, k);
}

/**
 * 押さえコンクリートの伸縮目地（3m ごと。屋上の多角形で切り取る）
 * @param plan 配置
 * @param out 出力先
 */
export function emitRoofJoints(plan: RooftopPlan, out: RoofTriangles): void {
  if (plan.surface !== 'concrete') return;
  const rgb = surfaceColor(plan, JOINT_DARKNESS);
  const h = plan.z + JOINT_LIFT;
  for (const ring of plan.rings) {
    for (const strip of jointStrips(ring)) {
      const clipped = clipConvex(strip, ring);
      if (clipped.length > 0) flat(out, clipped, h, rgb);
    }
  }
}

/**
 * 多角形の外接矩形に 3m ごとに引いた目地の帯（切り取る前）
 * @param ring 多角形
 * @returns 帯の列
 */
function jointStrips(ring: ReadonlyArray<Vec2>): Vec2[][] {
  const { minX: x0, maxX: x1, minY: y0, maxY: y1 } = pointsBounds(ring);
  const hw = JOINT_WIDTH / 2;
  const strips: Vec2[][] = [];
  // 外接矩形の縁ちょうどには引かない
  for (const x of evenPositions(x0 + JOINT_SPACING, x1 - 1e-3, JOINT_SPACING))
    strips.push(rectPoly(x - hw, y0 - 1, x + hw, y1 + 1));
  for (const y of evenPositions(y0 + JOINT_SPACING, y1 - 1e-3, JOINT_SPACING))
    strips.push(rectPoly(x0 - 1, y - hw, x1 + 1, y + hw));
  return strips;
}

/**
 * 塔屋: 壁は設備の色（明るいコンクリートか建物の壁の色）の箱、上面は屋上と同じ色
 * @param out 出力先
 * @param it 設備
 * @param plan 配置
 */
function emitPenthouse(out: RoofTriangles, it: RooftopItem, plan: RooftopPlan): void {
  const b = itemBox(it, it.z, it.z + it.h);
  box(out, b, lin(it.colorHex ?? plan.wallColorHex), surfaceColor(plan));
  markDetail(out, 10, 7);
  if (!it.ventBank) return;
  const z = it.z + it.h + 1.25;
  box(out, itemBox({ ...it, w: 7.8, d: 2.8 }, it.z + it.h, z), lin(COLORS.towerBody));
  markDetail(out, 10, 2);
  for (const x of [it.x - 2.55, it.x, it.x + 2.55]) {
    flat(out, rectPoly(x - 1.12, it.y - 1.12, x + 1.12, it.y + 1.12), z + 0.02, lin(COLORS.fan));
    markDetail(out, 2, 1);
  }
}

/**
 * 緊急救助用スペース（R）・緊急離着陸場（H）: 青緑の面にオレンジの円と文字
 * @param out 出力先
 * @param it 設備
 */
function emitHelipad(out: RoofTriangles, it: RooftopItem): void {
  const b = itemBox(it, it.z, it.z);
  flat(out, rectPoly(b.x0, b.y0, b.x1, b.y1), it.z + HELIPAD_DECK_LIFT, lin(HELIPAD_COLORS.deck));
  markDetail(out, 2, 10);
  const mark = lin(HELIPAD_COLORS.mark);
  for (const q of helipadRingQuads(it.x, it.y, it.w)) flat(out, q, it.z + HELIPAD_RING_LIFT, mark);
  for (const p of helipadLetterPolygons(it.mark ?? 'R', it.x, it.y, it.w))
    flat(out, p, it.z + HELIPAD_LETTER_LIFT, mark);
}

/**
 * 機械置場の囲いの 4 枚の壁（矩形の内側に厚さ 0.1m）
 * @param it 設備
 * @returns 壁の箱
 */
function fenceWalls(it: RooftopItem): Box[] {
  const b = itemBox(it, it.z, it.z + it.h);
  const t = FENCE_THICKNESS;
  return [
    { ...b, y1: b.y0 + t },
    { ...b, y0: b.y1 - t },
    { ...b, y0: b.y0 + t, y1: b.y1 - t, x1: b.x0 + t },
    { ...b, y0: b.y0 + t, y1: b.y1 - t, x0: b.x1 - t },
  ];
}

/**
 * 機械置場の目隠しルーバー（高さ 2.0m・厚さ 0.1m の明るい灰色の囲い）
 * @param out 出力先
 * @param it 設備
 */
function emitMechYard(out: RoofTriangles, it: RooftopItem): void {
  const rgb = lin(COLORS.fence);
  for (const w of fenceWalls(it)) box(out, w, rgb, lin(COLORS.fence, 1.1));
}

/**
 * キュービクル: 明るい灰色の箱と、上面の長辺方向の暗い換気口 2 本
 * @param out 出力先
 * @param it 設備
 */
function emitCubicle(out: RoofTriangles, it: RooftopItem): void {
  const top = it.z + it.h;
  box(out, itemBox(it, it.z, top), lin(COLORS.cubicle));
  markDetail(out, 10, 8);
  const vent = lin(COLORS.vent);
  const alongX = it.w >= it.d;
  const half = (alongX ? it.w : it.d) / 2 - 0.2;
  for (const off of [-0.25, 0.25]) {
    const r = alongX
      ? rectPoly(it.x - half, it.y + off - 0.075, it.x + half, it.y + off + 0.075)
      : rectPoly(it.x + off - 0.075, it.y - half, it.x + off + 0.075, it.y + half);
    flat(out, r, top + 0.01, vent);
  }
}

/**
 * 設備の平面の箱
 * @param it 設備
 * @param z0 底
 * @param z1 上
 * @param inset 内側へ縮める量
 * @returns 箱
 */
function itemBox(it: RooftopItem, z0: number, z1: number, inset = 0): Box {
  return {
    x0: it.x - it.w / 2 + inset,
    y0: it.y - it.d / 2 + inset,
    x1: it.x + it.w / 2 - inset,
    y1: it.y + it.d / 2 - inset,
    z0,
    z1,
  };
}

/**
 * 高置水槽: 鋼製架台 0.6m の上に FRP パネルの箱、上面に 1m ごとの継ぎ目
 * @param out 出力先
 * @param it 設備
 */
function emitWaterTank(out: RoofTriangles, it: RooftopItem): void {
  const top = it.z + it.h;
  box(out, itemBox(it, it.z, it.z + WATER_TANK_STAND, 0.1), lin(COLORS.steel));
  box(out, itemBox(it, it.z + WATER_TANK_STAND, top), lin(COLORS.tank));
  markDetail(out, 10, 8);
  const x0 = it.x - it.w / 2;
  const y0 = it.y - it.d / 2;
  const seam = lin(COLORS.tankSeam);
  for (let i = 1; i < Math.round(it.w); i++)
    flat(out, rectPoly(x0 + i - 0.03, y0, x0 + i + 0.03, y0 + it.d), top + 0.01, seam);
  for (let j = 1; j < Math.round(it.d); j++)
    flat(out, rectPoly(x0, y0 + j - 0.03, x0 + it.w, y0 + j + 0.03), top + 0.01, seam);
}

/**
 * 冷却塔: 角箱の上にファン筒（円筒の側面と暗い内側）
 * @param out 出力先
 * @param it 設備
 */
function emitCoolingTower(out: RoofTriangles, it: RooftopItem): void {
  const zTop = it.z + it.h - TOWER_STACK_HEIGHT;
  box(out, itemBox(it, it.z, zTop), lin(COLORS.towerBody));
  markDetail(out, 10, 2);
  const ring = circle(it.x, it.y, TOWER_STACK_RADIUS, TOWER_STACK_SIDES);
  const stack = lin(COLORS.towerStack);
  for (let i = 0; i < TOWER_STACK_SIDES; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % TOWER_STACK_SIDES];
    const z1 = zTop + TOWER_STACK_HEIGHT;
    tri(out, [a[0], zTop, a[1]], [b[0], zTop, b[1]], [b[0], z1, b[1]], stack);
    tri(out, [a[0], zTop, a[1]], [b[0], z1, b[1]], [a[0], z1, a[1]], stack);
  }
  disc(
    out,
    [it.x, it.y],
    TOWER_STACK_RADIUS - 0.05,
    zTop + TOWER_STACK_HEIGHT - 0.05,
    TOWER_STACK_SIDES,
    lin(COLORS.fan),
  );
  markDetail(out, TOWER_STACK_SIDES, 1);
}

/**
 * 室外機の列: 列全体の箱と、1 台ごとに上面のファン 2 つ
 * @param out 出力先
 * @param it 設備
 */
function emitAcRow(out: RoofTriangles, it: RooftopItem): void {
  const top = it.z + it.h;
  box(out, itemBox(it, it.z, top), lin(COLORS.acBody));
  markDetail(out, 10, 2);
  const fan = lin(COLORS.fan);
  const alongX = it.axis === 'x';
  const start = (alongX ? it.x - it.w / 2 : it.y - it.d / 2) + AC_UNIT_W / 2;
  for (let u = 0; u < (it.units ?? 0); u++) {
    const c = start + u * (AC_UNIT_W + AC_UNIT_GAP);
    for (const off of [-0.3, 0.3]) {
      const p: Vec2 = alongX ? [c + off, it.y] : [it.x, c + off];
      const r = AC_FAN_HALF;
      flat(out, rectPoly(p[0] - r, p[1] - r, p[0] + r, p[1] + r), top + 0.01, fan);
      markDetail(out, 2, 1);
    }
  }
}

/**
 * 傾いた四角形（南の辺が低い）
 * @param out 出力先
 * @param r 平面の矩形 [x0, y0（北）, x1, y1（南）]
 * @param hNorth 北の辺の高さ
 * @param hSouth 南の辺の高さ
 * @param rgb 色
 */
function tilted(
  out: RoofTriangles,
  r: [number, number, number, number],
  hNorth: number,
  hSouth: number,
  rgb: Rgb,
): void {
  const [x0, y0, x1, y1] = r;
  tri(out, [x0, hSouth, y1], [x1, hSouth, y1], [x1, hNorth, y0], rgb);
  tri(out, [x0, hSouth, y1], [x1, hNorth, y0], [x0, hNorth, y0], rgb);
}

/**
 * 太陽光パネル: 南向き 10° の列。架台（銀色の枠）の上に 1 枚ずつのセル
 * @param out 出力先
 * @param it 設備
 */
function emitSolar(out: RoofTriangles, it: RooftopItem): void {
  const depth = SOLAR_MODULE_D * Math.cos(SOLAR_TILT_RAD);
  const rise = SOLAR_MODULE_D * Math.sin(SOLAR_TILT_RAD);
  const low = it.z + 0.3;
  const x0 = it.x - it.w / 2;
  const frame = lin(COLORS.solarFrame);
  const cell = lin(COLORS.solarCell);
  for (let r = 0; r < (it.rows ?? 0); r++) {
    const yn = it.y - it.d / 2 + r * (depth + SOLAR_ROW_GAP);
    const ys = yn + depth;
    tilted(out, [x0, yn, x0 + it.w, ys], low + rise, low, frame);
    for (let m = 0; m < (it.modules ?? 0); m++) {
      const mx = x0 + m * SOLAR_MODULE_W;
      tilted(out, [mx + 0.03, yn + 0.03, mx + SOLAR_MODULE_W - 0.03, ys - 0.03], low + rise + 0.01, low + 0.01, cell);
      markDetail(out, 2, 11);
    }
  }
}

/**
 * 屋上緑化: 明るい見切りの縁と、その内側の芝・セダム
 * @param out 出力先
 * @param it 設備
 */
function emitGreenRoof(out: RoofTriangles, it: RooftopItem): void {
  const b = itemBox(it, it.z, it.z);
  flat(out, rectPoly(b.x0, b.y0, b.x1, b.y1), it.z + 0.1, lin(COLORS.greenRim));
  flat(out, rectPoly(b.x0 + 0.15, b.y0 + 0.15, b.x1 - 0.15, b.y1 - 0.15), it.z + it.h, lin(COLORS.green));
  markDetail(out, 2, 9);
}

/**
 * 広告塔の局所座標（u = 板の幅方向、v = 表通りへ向かう方向）の箱を平面の箱にする
 * @param it 設備
 * @param u 幅方向の範囲
 * @param v 奥行方向の範囲（板の表 = +D/2）
 * @param z 高さの範囲
 * @returns 箱
 */
function billboardBox(it: RooftopItem, u: [number, number], v: [number, number], z: [number, number]): Box {
  const f = it.facing ?? [0, 1];
  const ux = Math.abs(f[1]);
  const uy = Math.abs(f[0]);
  const xs = [it.x + ux * u[0] + f[0] * v[0], it.x + ux * u[1] + f[0] * v[1]];
  const ys = [it.y + uy * u[0] + f[1] * v[0], it.y + uy * u[1] + f[1] * v[1]];
  return {
    x0: Math.min(...xs),
    x1: Math.max(...xs),
    y0: Math.min(...ys),
    y1: Math.max(...ys),
    z0: it.z + z[0],
    z1: it.z + z[1],
  };
}

/**
 * 屋上広告塔の向きと幅・奥行きを求める
 * @param it 広告塔（向き・幅・奥行）
 * @param it.facing 広告塔の正面向きベクトル
 * @param it.w 広告塔の幅 [m]
 * @param it.d 広告塔の奥行 [m]
 * @returns 向き・幅・奥行
 */
export function billboardSpan(it: { facing?: readonly [number, number]; w: number; d: number }): {
  facing: readonly [number, number];
  width: number;
  depth: number;
} {
  const facing = it.facing ?? [0, 1];
  const width = facing[1] !== 0 ? it.w : it.d;
  const depth = facing[1] !== 0 ? it.d : it.w;
  return { facing, width, depth };
}

/**
 * 屋上広告塔: 表通り側に板（高さ 5m、脚 1m の上）、裏 1.5m に鉄骨の柱 3 本と、柱から板への梁
 * @param out 出力先
 * @param it 設備
 */
function emitBillboard(out: RoofTriangles, it: RooftopItem): void {
  const { width, depth } = billboardSpan(it);
  const hw = width / 2;
  const front = depth / 2;
  const back = -depth / 2;
  const steel = lin(COLORS.steel);
  box(
    out,
    billboardBox(it, [-hw, hw], [front - BILLBOARD_THICKNESS, front], [BILLBOARD_LEG, it.h]),
    lin(it.colorHex ?? 0xe2e8f0),
  );
  markDetail(out, 10, 15);
  for (const s of [-1, 0, 1]) {
    const u: [number, number] = [s * (hw - STEEL) - STEEL / 2, s * (hw - STEEL) + STEEL / 2];
    box(out, billboardBox(it, u, [back, back + STEEL], [0, it.h]), steel);
    box(out, billboardBox(it, u, [back + STEEL, front - BILLBOARD_THICKNESS], [it.h - STEEL, it.h]), steel);
    box(
      out,
      billboardBox(it, u, [front - BILLBOARD_THICKNESS, front - BILLBOARD_THICKNESS + STEEL], [0, BILLBOARD_LEG]),
      steel,
    );
  }
}

/**
 * 設備 1 件の三角形
 * @param it 設備
 * @param plan 配置
 * @param out 出力先
 */
export function emitRooftopItem(it: RooftopItem, plan: RooftopPlan, out: RoofTriangles): void {
  switch (it.kind) {
    case 'penthouse':
      emitPenthouse(out, it, plan);
      break;
    case 'water_tank':
      emitWaterTank(out, it);
      break;
    case 'cooling_tower':
      emitCoolingTower(out, it);
      break;
    case 'ac_row':
      emitAcRow(out, it);
      break;
    case 'solar_array':
      emitSolar(out, it);
      break;
    case 'green_roof':
      emitGreenRoof(out, it);
      break;
    case 'helipad':
      emitHelipad(out, it);
      break;
    case 'mech_yard':
      emitMechYard(out, it);
      break;
    case 'cubicle':
      emitCubicle(out, it);
      break;
    default:
      emitBillboard(out, it);
  }
}

/**
 * 反時計回りにそろえる
 * @param poly 多角形
 * @returns 反時計回りの多角形
 */
function ccw(poly: ReadonlyArray<Vec2>): Vec2[] {
  return signedArea(poly) < 0 ? [...poly].reverse() : [...poly];
}

/**
 * 凸多角形 subject を凸多角形 clip で切り取る（Sutherland–Hodgman）
 * @param subject 切り取られる多角形
 * @param clip 切り取る凸多角形
 * @returns 重なる部分（無ければ空）
 */
export function clipConvex(subject: ReadonlyArray<Vec2>, clip: ReadonlyArray<Vec2>): Vec2[] {
  const c = ccw(clip);
  let out: Vec2[] = [...subject];
  for (let i = 0; i < c.length && out.length > 0; i++) {
    out = clipHalfPlane(out, c[i], c[(i + 1) % c.length], 1);
  }
  return out.length >= 3 ? out : [];
}

/**
 * 屋上の矩形（屋上の多角形の最も長い辺の向きの外接矩形を inset だけ内側へ縮めたもの。§10.6）
 * @param ring 屋上の多角形
 * @param inset 内側へ縮める量 [m]
 * @returns 矩形
 */
export function roofClipRect(ring: ReadonlyArray<Vec2>, inset: number): RoofClip {
  let ux = 1;
  let uy = 0;
  let best = -1;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len <= best + 1e-9) continue;
    best = len;
    ux = (b[0] - a[0]) / len;
    uy = (b[1] - a[1]) / len;
  }
  let u0 = Number.POSITIVE_INFINITY;
  let u1 = Number.NEGATIVE_INFINITY;
  let v0 = Number.POSITIVE_INFINITY;
  let v1 = Number.NEGATIVE_INFINITY;
  for (const [x, y] of ring) {
    const u = x * ux + y * uy;
    const v = -x * uy + y * ux;
    u0 = Math.min(u0, u);
    u1 = Math.max(u1, u);
    v0 = Math.min(v0, v);
    v1 = Math.max(v1, v);
  }
  const cu = (u0 + u1) / 2;
  const cv = (v0 + v1) / 2;
  return {
    cx: cu * ux - cv * uy,
    cy: cu * uy + cv * ux,
    hx: Math.max(0, (u1 - u0) / 2 - inset),
    hy: Math.max(0, (v1 - v0) / 2 - inset),
    ux,
    uy,
  };
}

/**
 * 点を屋上の矩形の中へ収める（頂点シェーダと同じ計算。§10.6）
 * @param x X
 * @param y Y
 * @param clip 屋上の矩形
 * @param out 書き込み先
 * @returns out
 */
export function clampToRoofClip(x: number, y: number, clip: Readonly<RoofClip>, out: Vec2 = [0, 0]): Vec2 {
  const dx = x - clip.cx;
  const dy = y - clip.cy;
  const u = Math.min(clip.hx, Math.max(-clip.hx, dx * clip.ux + dy * clip.uy));
  const v = Math.min(clip.hy, Math.max(-clip.hy, -dx * clip.uy + dy * clip.ux));
  out[0] = clip.cx + u * clip.ux - v * clip.uy;
  out[1] = clip.cy + u * clip.uy + v * clip.ux;
  return out;
}

/**
 * 影の頂点（足元の点・高さ）を今の太陽でずらし、屋上の矩形へ収めた位置（頂点シェーダと同じ計算。§10.6）
 * @param p 足元の点
 * @param h 高さ [m]
 * @param clip 屋上の矩形
 * @param sun 今の太陽
 * @param out 書き込み先
 * @returns out
 */
export function rooftopShadowVertex(
  p: Readonly<Vec2>,
  h: number,
  clip: Readonly<RoofClip>,
  sun: Readonly<SunState>,
  out: Vec2 = [0, 0],
): Vec2 {
  const len = h * sun.lengthPerMeter;
  return clampToRoofClip(p[0] + sun.dirX * len, p[1] + sun.dirY * len, clip, out);
}

/**
 * 設備が屋上面に落とす影（足元の矩形を高さ 0〜h で掃引した柱。機械置場は囲いの壁ごと。§10.6）
 * @param it 設備
 * @param plan 配置
 * @param out 出力先
 * @param inset 屋上の矩形を内側へ縮める量（既定はパラペットの厚さ）
 */
export function emitItemShadow(
  it: RooftopItem,
  plan: RooftopPlan,
  out: RooftopShadow[],
  inset: number = PARAPET_THICKNESS,
): void {
  if (it.z > plan.z + 1e-6 || it.kind === 'green_roof' || it.kind === 'helipad') return;
  const clip = roofClipRect(plan.rings[it.ring], inset);
  const boxes = it.kind === 'mech_yard' ? fenceWalls(it) : [itemBox(it, 0, 0)];
  for (const b of boxes) {
    out.push({ poly: rectPoly(b.x0, b.y0, b.x1, b.y1), z: plan.z + ROOFTOP_SHADOW_LIFT, h: it.h, clip });
  }
}

/**
 * 凸多角形を各辺から w だけ内側へ寄せる
 * @param ring 凸多角形
 * @param w 幅
 * @returns 内側の多角形
 */
function offsetInward(ring: ReadonlyArray<Vec2>, w: number): Vec2[] {
  const p = ccw(ring);
  const n = p.length;
  const lines = p.map((a, i) => {
    const b = p[(i + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    return { a: [a[0] + nx * w, a[1] + ny * w] as Vec2, d: [b[0] - a[0], b[1] - a[1]] as Vec2 };
  });
  return lines.map((cur, i) => {
    const prev = lines[(i - 1 + n) % n];
    const den = prev.d[0] * cur.d[1] - prev.d[1] * cur.d[0];
    if (Math.abs(den) < 1e-12) return cur.a;
    const t = ((cur.a[0] - prev.a[0]) * cur.d[1] - (cur.a[1] - prev.a[1]) * cur.d[0]) / den;
    return [prev.a[0] + prev.d[0] * t, prev.a[1] + prev.d[1] * t];
  });
}

/**
 * パラペットの天端（高さ 0.6m・厚さ 0.3m の明るい笠木。立ち上がりの面は真上から見えないので描かない。§5.2）
 * @param plan 配置
 * @param out 出力先
 */
export function emitParapets(plan: RooftopPlan, out: RoofTriangles): void {
  const cap = lin(PARAPET_CAP_HEX);
  const z1 = plan.z + PARAPET_HEIGHT;
  if (plan.edges) {
    for (const strip of plan.edges.map(parapetStrip)) {
      flat(out, strip, z1, cap);
      markDetail(out, 2, 12);
    }
    return;
  }
  for (const ring of plan.rings) {
    const outer = ccw(ring);
    const inner = offsetInward(outer, PARAPET_THICKNESS);
    for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length;
      flat(out, [outer[i], outer[j], inner[j], inner[i]], z1, cap);
      markDetail(out, 2, 12);
    }
  }
}

/**
 * 壁 1 枚の上の、パラペットの天端の帯
 * @param wall 外に面した壁
 * @returns 帯の四隅（反時計回り）
 */
function parapetStrip(wall: ExposedWall): Vec2[] {
  const { from, to, normal } = wall;
  /**
   * 壁の点を屋上の内側へずらす
   * @param p 点
   * @returns ずらした点
   */
  const inner = (p: Vec2): Vec2 => [p[0] - normal[0] * PARAPET_THICKNESS, p[1] - normal[1] * PARAPET_THICKNESS];
  return ccw([from, to, inner(to), inner(from)]);
}

/**
 * パラペットが屋上の内側へ落とす影（全辺の天端の帯を高さ 0〜0.6m で掃引した柱。太陽の向きで落ちる辺が変わる。
 * 外へ向かう辺の影は屋上の矩形の縁に潰れて見えない。§10.6）
 * @param plan 配置
 * @param out 出力先
 */
export function emitParapetShadows(plan: RooftopPlan, out: RooftopShadow[]): void {
  // 棟の一部だけを囲む縁は、影を留める屋上の範囲が 1 つの矩形にならないため、影を描かない
  if (plan.edges) return;
  for (const ring of plan.rings) {
    const outer = ccw(ring);
    const inner = offsetInward(outer, PARAPET_THICKNESS);
    const clip = roofClipRect(ring, PARAPET_THICKNESS);
    for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length;
      out.push({
        poly: [outer[i], outer[j], inner[j], inner[i]],
        z: plan.z + ROOFTOP_SHADOW_LIFT,
        h: PARAPET_HEIGHT,
        clip,
      });
    }
  }
}

/**
 * 出力先へ別の出力をつなげる
 * @param out 出力先
 * @param add 追加分
 */
function append(out: RoofTriangles, add: RoofTriangles): void {
  for (const detail of add.details ?? [])
    (out.details ??= []).push({ ...detail, first: detail.first + out.positions.length / 9 });
  for (const v of add.positions) out.positions.push(v);
  for (const v of add.colors) out.colors.push(v);
}

/**
 * 上限で残す優先度（平面の面積。囲いの中の設備は囲いの面積で、囲いのすぐ後に並ぶ）
 * @param it 設備
 * @param plan 配置
 * @returns 優先度（大きいほど先に残す）
 */
function dropPriority(it: RooftopItem, plan: RooftopPlan): number {
  if (!it.inYard) return it.w * it.d;
  const yard = plan.items.find((y) => y.kind === 'mech_yard');
  return yard ? yard.w * yard.d - 1e-6 * (1 + plan.items.indexOf(it)) : it.w * it.d;
}

/** チャンクの三角形の組み立て方 */
export interface RooftopBuildOptions {
  /** 描画時は影の掃引メッシュと配管も上限に含め、目地はシェーダで描く */
  renderDetails?: boolean;
  /** パラペットと目地を描くか（Low は描かない。既定は描く） */
  parapets?: boolean;
}

/** チャンクの屋上の組み立て結果 */
export interface RooftopBuildResult extends RoofTriangles {
  /** 上限で間引いた設備数 */
  droppedItems: number;
  /** 残した設備の種類 */
  keptKinds: Set<RooftopItemKind>;
  /** 屋上の影（パラペットと残した設備の分。描画時は上限内に収める） */
  shadows: RooftopShadow[];
}

/**
 * チャンク内の全屋上の三角形（パラペットを先に出し、設備は平面の大きい順に（囲いの中の設備は囲いと一緒に）、目地は最後に上限まで。§5.1）
 * @param plans チャンク内の配置
 * @param budget 三角形の上限
 * @param opts 組み立て方
 * @returns 三角形・間引いた設備数・残した設備の種類・屋上の影
 */
export function buildRooftopTriangles(
  plans: ReadonlyArray<RooftopPlan>,
  budget: number,
  opts: RooftopBuildOptions = {},
): RooftopBuildResult {
  const parapets = opts.parapets ?? true;
  const out = newRoofTriangles();
  const shadows: RooftopShadow[] = [];
  const limit = opts.renderDetails ? Math.floor(budget * 0.78) : budget;
  if (parapets) emitRoofEdges(plans, out, shadows, limit);
  const { used, dropped, keptKinds, kept } = emitItemsWithinBudget(plans, limit, out, shadows, parapets);
  if (opts.renderDetails) {
    if (parapets) {
      const pipeLimit = Math.floor(budget * 0.86);
      emitRoofPipes(plans, kept, out, pipeLimit);
      emitRoofWalkways(plans, kept, out, pipeLimit);
    }
    // 矩形の影は上下 4 面分の三角形と側面 8 三角形。背の高い設備を優先する。
    shadows.sort((a, b) => b.h - a.h);
    shadows.length = Math.min(shadows.length, Math.floor((budget - out.positions.length / 9) / 12));
  } else if (parapets && dropped === 0) emitJointsWithinBudget(plans, budget - used, out);
  return { ...out, droppedItems: dropped, keptKinds, shadows };
}

/**
 * パラペットと影を屋上単位で組み立て、途中で途切れる帯を避ける。
 * @param plans 屋上群
 * @param out 設備の出力
 * @param shadows 影の出力
 * @param limit 三角形上限
 */
function emitRoofEdges(
  plans: readonly RooftopPlan[],
  out: RoofTriangles,
  shadows: RooftopShadow[],
  limit: number,
): void {
  for (const p of plans) {
    if (out.positions.length / 9 + p.rings.reduce((n, r) => n + 2 * r.length, 0) > limit) continue;
    const [first, firstShadow] = [out.positions.length, shadows.length];
    emitParapets(p, out);
    emitParapetShadows(p, shadows);
    turnTriangles(p.turn, out, first);
    turnShadows(p.turn, shadows, firstShadow);
  }
}

/**
 * 設備を平面の大きい順に上限まで積み、残した設備の影を shadows へ積む（上限を超えたら以降は全て間引く）
 * @param plans チャンク内の配置
 * @param budget 三角形の上限
 * @param out 三角形の出力先
 * @param shadows 屋上の影の出力先
 * @param parapets パラペットを描くか（屋上の矩形をパラペットの厚さだけ縮める）
 * @returns 使った三角形数・間引いた設備数・残した設備の種類
 */
function emitItemsWithinBudget(
  plans: ReadonlyArray<RooftopPlan>,
  budget: number,
  out: RoofTriangles,
  shadows: RooftopShadow[],
  parapets: boolean,
): { used: number; dropped: number; keptKinds: Set<RooftopItemKind>; kept: Set<RooftopItem> } {
  const kept = new Set<RooftopItem>();
  const entries = plans.flatMap((plan) => plan.items.map((it) => ({ plan, it, key: dropPriority(it, plan) })));
  entries.sort((a, b) => b.key - a.key);
  const keptKinds = new Set<RooftopItemKind>();
  let used = out.positions.length / 9;
  let dropped = 0;
  for (const { plan, it } of entries) {
    const part = newRoofTriangles();
    emitRooftopItem(it, plan, part);
    const tris = part.positions.length / 9;
    if (dropped > 0 || used + tris > budget) {
      dropped++;
      continue;
    }
    turnTriangles(plan.turn, part, 0);
    append(out, part);
    const firstShadow = shadows.length;
    emitItemShadow(it, plan, shadows, parapets ? PARAPET_THICKNESS : 0);
    turnShadows(plan.turn, shadows, firstShadow);
    used += tris;
    keptKinds.add(it.kind);
    kept.add(it);
  }
  return { used, dropped, keptKinds, kept };
}

/** 屋上の配管の経路 */
interface PipePath {
  strips: PipeStrip[];
  plan: RooftopPlan;
}

/**
 * 単一屋上の塔屋から空調機器への配管経路を予算内で収集する
 * @param plan 屋上計画
 * @param kept 上限内に残った設備
 * @param remaining 残り三角形予算
 * @param paths 経路収集先
 * @returns 更新後の残り予算
 */
function collectPlanPipePaths(plan: RooftopPlan, kept: Set<RooftopItem>, remaining: number, paths: PipePath[]): number {
  const available = plan.items.filter((it) => kept.has(it));
  const source = available.find((it) => it.kind === 'penthouse');
  if (!source) return remaining;
  let budget = remaining;
  for (const target of available) {
    if (target.kind !== 'ac_row' && target.kind !== 'cooling_tower' && target.kind !== 'cubicle') continue;
    const strips = routeRoofPipe(plan, source, target);
    const cost = strips.length * 2;
    if (cost > budget) continue;
    budget -= cost;
    paths.push({ strips, plan });
  }
  return budget;
}

/**
 * 描画される塔屋と空調機器のみをつなぎ、経路単位で上限に収める。
 * @param plans 屋上群
 * @param kept 上限内に残った設備
 * @param out 出力先
 * @param limit 影の枠を除いた上限
 */
function emitRoofPipes(plans: readonly RooftopPlan[], kept: Set<RooftopItem>, out: RoofTriangles, limit: number): void {
  const paths: PipePath[] = [];
  let remaining = limit - out.positions.length / 9;
  for (const plan of plans) {
    remaining = collectPlanPipePaths(plan, kept, remaining, paths);
  }
  // 全経路の平面を先に確保し、余力のある場合だけ経路単位で側面と接地影を追加する。
  for (const { strips, plan } of paths) {
    const extra = strips.length * 10;
    const solid = remaining >= extra;
    if (solid) remaining -= extra;
    const first = out.positions.length;
    emitPipeStrips(strips, plan.z, out, solid);
    turnTriangles(plan.turn, out, first);
  }
}

/**
 * 防水面より上に配管を敷き、断面と接地影を描くための座標を付ける。
 * @param strips 配管経路
 * @param z 屋上の標高
 * @param out 出力先
 * @param solid 立体の配管を建てるか
 */
function emitPipeStrips(strips: PipeStrip[], z: number, out: RoofTriangles, solid: boolean): void {
  for (const r of strips) {
    const footprint = rectPoly(r.x0, r.y0, r.x1, r.y1);
    if (!solid) {
      flat(out, footprint, z + 0.045, lin(0xb4b8b9));
      markDetail(out, 2, 3);
      continue;
    }
    // 安全確認済みの幅 48 cm に影まで収める。直交部では一方の天端を少し上げる。
    const alongX = r.x1 - r.x0 > r.y1 - r.y0;
    flat(out, footprint, z + 0.04, lin(0x3a3e44));
    const duct = {
      x0: r.x0 + 0.045,
      y0: r.y0 + 0.045,
      x1: r.x1 - 0.105,
      y1: r.y1 - 0.105,
      z0: z + 0.055,
      z1: z + (alongX ? 0.34 : 0.31),
    };
    box(out, duct, lin(0x6f767d), lin(0xcbd0d0));
    markDetail(out, 10, 3);
  }
}

/**
 * 保守マットの候補矩形が他設備や屋上外周と干渉しないか判定する
 * @param rect 候補矩形 [x0, y0, x1, y1]
 * @param ring 屋上多角形
 * @param items 屋上上の設備
 * @param source 塔屋
 * @param planZ 屋上の標高
 * @returns 配置可能なら真
 */
function isWalkwayRectClear(
  rect: [number, number, number, number],
  ring: ReadonlyArray<Vec2>,
  items: ReadonlyArray<RooftopItem>,
  source: RooftopItem,
  planZ: number,
): boolean {
  const [x0, y0, x1, y1] = rect;
  if (!rectPoly(x0, y0, x1, y1).every((pt) => insideDistance(ring, pt) >= 0.4)) return false;
  return items.every(
    (it) =>
      it === source ||
      it.ring !== source.ring ||
      it.z > planZ + 0.01 ||
      x1 + 0.1 <= it.x - it.w / 2 ||
      it.x + it.w / 2 + 0.1 <= x0 ||
      y1 + 0.1 <= it.y - it.d / 2 ||
      it.y + it.d / 2 + 0.1 <= y0,
  );
}

/**
 * 塔屋の 4 辺から干渉しない位置を選んで保守用防滑マットを 1 枚置く
 * @param plan 屋上計画
 * @param items 残っている設備
 * @param out 出力先
 * @param matColor マット色
 * @returns 消費した三角形数（0 または 2）
 */
function emitPenthouseWalkwayMat(
  plan: RooftopPlan,
  items: ReadonlyArray<RooftopItem>,
  out: RoofTriangles,
  matColor: Rgb,
): number {
  const source = items.find((it) => it.kind === 'penthouse');
  const ring = source ? plan.rings[source.ring] : undefined;
  if (!source || !ring) return 0;
  const { x, y, w, d } = source;
  const candidates: Array<[number, number, number, number]> = [
    [x - w * 0.45, y + d / 2 + 0.14, x + w * 0.45, y + d / 2 + 1.04],
    [x - w * 0.45, y - d / 2 - 1.04, x + w * 0.45, y - d / 2 - 0.14],
    [x + w / 2 + 0.14, y - d * 0.45, x + w / 2 + 1.04, y + d * 0.45],
    [x - w / 2 - 1.04, y - d * 0.45, x - w / 2 - 0.14, y + d * 0.45],
  ];
  const hit = candidates.find((rect) => isWalkwayRectClear(rect, ring, items, source, plan.z));
  if (!hit) return 0;
  flat(out, rectPoly(hit[0], hit[1], hit[2], hit[3]), plan.z + 0.032, matColor);
  markDetail(out, 2, 13);
  return 2;
}

/**
 * 屋上多角形の各隅内側に排水ドレンを追加する
 * @param ring 屋上多角形
 * @param z 屋上の標高
 * @param out 出力先
 * @param remaining 残り三角形数
 * @param drainColor ドレン色
 * @returns 消費した三角形数
 */
function emitCornerDrains(
  ring: ReadonlyArray<Vec2>,
  z: number,
  out: RoofTriangles,
  remaining: number,
  drainColor: Rgb,
): number {
  if (ring.length < 4 || remaining < 2) return 0;
  const cornerCount = Math.min(4, ring.length, Math.floor(remaining / 2));
  for (let i = 0; i < cornerCount; i++) {
    const [px, py] = ring[i];
    const next = ring[(i + 1) % ring.length];
    const prev = ring[(i + ring.length - 1) % ring.length];
    const l1 = Math.hypot(next[0] - px, next[1] - py) || 1;
    const l2 = Math.hypot(prev[0] - px, prev[1] - py) || 1;
    const cx = px + ((next[0] - px) / l1 + (prev[0] - px) / l2) * 1.15;
    const cy = py + ((next[1] - py) / l1 + (prev[1] - py) / l2) * 1.15;
    flat(out, rectPoly(cx - 0.36, cy - 0.36, cx + 0.36, cy + 0.36), z + 0.028, drainColor);
    markDetail(out, 2, 14);
  }
  return cornerCount * 2;
}

/**
 * 予算に余力がある場合のみ、大型屋上の塔屋脇や空き隅へ保守用防滑マット・排水ドレンを追加する
 * @param plans 屋上群
 * @param kept 上限内に残った設備
 * @param out 出力先
 * @param limit 三角形上限
 */
function emitRoofWalkways(
  plans: readonly RooftopPlan[],
  kept: Set<RooftopItem>,
  out: RoofTriangles,
  limit: number,
): void {
  const matColor = lin(0x4b7d6b);
  const drainColor = lin(0x3a3e42);
  let remaining = limit - out.positions.length / 9;
  for (const plan of plans) {
    if (remaining < 2) return;
    const items = plan.items.filter((it) => kept.has(it));
    const first = out.positions.length;
    remaining -= emitPenthouseWalkwayMat(plan, items, out, matColor);
    if (plan.rings[0]) remaining -= emitCornerDrains(plan.rings[0], plan.z, out, remaining, drainColor);
    turnTriangles(plan.turn, out, first);
  }
}

/**
 * 目地を屋上ごとに残りの上限まで積む
 * @param plans チャンク内の配置
 * @param left 残りの三角形数
 * @param out 出力先
 */
function emitJointsWithinBudget(plans: ReadonlyArray<RooftopPlan>, left: number, out: RoofTriangles): void {
  let rest = left;
  for (const p of plans) {
    const joints = newRoofTriangles();
    emitRoofJoints(p, joints);
    const tris = joints.positions.length / 9;
    if (tris > rest) break;
    turnTriangles(p.turn, joints, 0);
    append(out, joints);
    rest -= tris;
  }
}

/**
 * ヘリポートの四角形の 4 隅の航空障害灯
 * @param plan 屋上の配置
 * @returns 位置 [x, 高さ, y] の列
 */
function helipadLightPositions(plan: RooftopPlan | null): Vec3[] {
  if (!plan) return [];
  const out: Vec3[] = [];
  for (const it of plan.items) {
    if (it.kind !== 'helipad') continue;
    const h = it.z + AVIATION_LIGHT_LIFT;
    for (const sy of [-1, 1]) {
      for (const sx of [-1, 1]) {
        const [x, y] = turnPoint(plan.turn, [it.x + (sx * it.w) / 2, it.y + (sy * it.d) / 2]);
        out.push([x, h, y]);
      }
    }
  }
  return out;
}

/**
 * 航空障害灯の位置（高さ 35m 以上またはヘリポートのある建物の屋上の 4 隅。stepped_crown は頂部アンテナの先端、
 * ヘリポートはその 4 隅にも。§5.3）
 * @param b 建物記述子
 * @param plan 屋上の配置（ヘリポートを探す。無ければ高さだけで決める）
 * @returns 位置 [x, 高さ, y] の列
 */
export function aviationLightPositions(b: ProceduralBuildingDescriptor, plan: RooftopPlan | null = null): Vec3[] {
  const top = roofTopZ(b);
  const pads = helipadLightPositions(plan);
  if (top - b.baseZ < AVIATION_LIGHT_MIN_HEIGHT && pads.length === 0) return [];
  const pts = roofTopRings(b).flat();
  if (pts.length === 0) return [];
  /**
   * 指標が最大の頂点
   * @param score 指標
   * @returns 頂点
   */
  const pick = (score: (p: Vec2) => number): Vec2 => pts.reduce((m, p) => (score(p) > score(m) ? p : m));
  const corners = [
    pick((p) => -p[0] - p[1]),
    pick((p) => p[0] - p[1]),
    pick((p) => -p[0] + p[1]),
    pick((p) => p[0] + p[1]),
  ];
  const out: Vec3[] = corners.map((p): Vec3 => [p[0], top + AVIATION_LIGHT_LIFT, p[1]]);
  if (b.roofShape === 'stepped_crown') out.push([b.x, top + b.roofHeight + CROWN_ANTENNA_HEIGHT, b.y]);
  out.push(...pads);
  return out;
}
