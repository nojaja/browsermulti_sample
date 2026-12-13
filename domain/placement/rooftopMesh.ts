import { srgbHexToLinear } from '../road/roadMarkings';
import type { SunState } from '../vfx/sunPath';
import type { ProceduralBuildingDescriptor } from './proceduralStructures';
import { roofTopRings, roofTopZ } from './roofRings';
import { HELIPAD_RING_SEGMENTS, helipadLetterPolygons, helipadRingQuads } from './rooftopMarks';
import {
  AC_UNIT_GAP,
  AC_UNIT_W,
  BILLBOARD_THICKNESS,
  type RooftopItem,
  type RooftopItemKind,
  type RooftopPlan,
  SOLAR_MODULE_D,
  SOLAR_MODULE_W,
  SOLAR_ROW_GAP,
  SOLAR_TILT_RAD,
  signedArea,
  WATER_TANK_STAND,
} from './rooftopPlan';

/**
 * 屋上設備・パラペット・設備の影の三角形（visual_update_daytime_tokyo_spec §5.1〜§5.3）。防水面は建物メッシュの上面の色で描く（§5.0）
 * 頂点は [x, 高さ, y]、色は三角形ごとの線形 RGB。描画側はチャンクの屋根メッシュへそのまま積む。
 */

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
type Rgb = [number, number, number];

/** 三角形の出力先 */
export interface RoofTriangles {
  /** 頂点 [x, 高さ, y]（三角形ごとに 9 個） */
  positions: number[];
  /** 三角形ごとの線形 RGB（3 個） */
  colors: number[];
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
export const ROOFTOP_SHADOW_OPACITY = 0.5;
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

/**
 * 矩形の 4 隅
 * @param x0 左
 * @param y0 上
 * @param x1 右
 * @param y1 下
 * @returns 4 隅
 */
function rectPoly(x0: number, y0: number, x1: number, y1: number): Vec2[] {
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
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
  return Array.from({ length: n }, (_, i): Vec2 => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)]);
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
      return PENTHOUSE_TRIS;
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
  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const hw = JOINT_WIDTH / 2;
  const strips: Vec2[][] = [];
  for (let x = x0 + JOINT_SPACING; x < x1 - 1e-6; x += JOINT_SPACING) strips.push(rectPoly(x - hw, y0 - 1, x + hw, y1 + 1));
  for (let y = y0 + JOINT_SPACING; y < y1 - 1e-6; y += JOINT_SPACING) strips.push(rectPoly(x0 - 1, y - hw, x1 + 1, y + hw));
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
}

/**
 * 緊急救助用スペース（R）・緊急離着陸場（H）: 青緑の面にオレンジの円と文字
 * @param out 出力先
 * @param it 設備
 */
function emitHelipad(out: RoofTriangles, it: RooftopItem): void {
  const b = itemBox(it, it.z, it.z);
  flat(out, rectPoly(b.x0, b.y0, b.x1, b.y1), it.z + HELIPAD_DECK_LIFT, lin(HELIPAD_COLORS.deck));
  const mark = lin(HELIPAD_COLORS.mark);
  for (const q of helipadRingQuads(it.x, it.y, it.w)) flat(out, q, it.z + HELIPAD_RING_LIFT, mark);
  for (const p of helipadLetterPolygons(it.mark ?? 'R', it.x, it.y, it.w)) flat(out, p, it.z + HELIPAD_LETTER_LIFT, mark);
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
  return { x0: it.x - it.w / 2 + inset, y0: it.y - it.d / 2 + inset, x1: it.x + it.w / 2 - inset, y1: it.y + it.d / 2 - inset, z0, z1 };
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
  const x0 = it.x - it.w / 2;
  const y0 = it.y - it.d / 2;
  const seam = lin(COLORS.tankSeam);
  for (let i = 1; i < Math.round(it.w); i++) flat(out, rectPoly(x0 + i - 0.03, y0, x0 + i + 0.03, y0 + it.d), top + 0.01, seam);
  for (let j = 1; j < Math.round(it.d); j++) flat(out, rectPoly(x0, y0 + j - 0.03, x0 + it.w, y0 + j + 0.03), top + 0.01, seam);
}

/**
 * 冷却塔: 角箱の上にファン筒（円筒の側面と暗い内側）
 * @param out 出力先
 * @param it 設備
 */
function emitCoolingTower(out: RoofTriangles, it: RooftopItem): void {
  const zTop = it.z + it.h - TOWER_STACK_HEIGHT;
  box(out, itemBox(it, it.z, zTop), lin(COLORS.towerBody));
  const ring = circle(it.x, it.y, TOWER_STACK_RADIUS, TOWER_STACK_SIDES);
  const stack = lin(COLORS.towerStack);
  for (let i = 0; i < TOWER_STACK_SIDES; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % TOWER_STACK_SIDES];
    const z1 = zTop + TOWER_STACK_HEIGHT;
    tri(out, [a[0], zTop, a[1]], [b[0], zTop, b[1]], [b[0], z1, b[1]], stack);
    tri(out, [a[0], zTop, a[1]], [b[0], z1, b[1]], [a[0], z1, a[1]], stack);
  }
  disc(out, [it.x, it.y], TOWER_STACK_RADIUS - 0.05, zTop + TOWER_STACK_HEIGHT - 0.05, TOWER_STACK_SIDES, lin(COLORS.fan));
}

/**
 * 室外機の列: 列全体の箱と、1 台ごとに上面のファン 2 つ
 * @param out 出力先
 * @param it 設備
 */
function emitAcRow(out: RoofTriangles, it: RooftopItem): void {
  const top = it.z + it.h;
  box(out, itemBox(it, it.z, top), lin(COLORS.acBody));
  const fan = lin(COLORS.fan);
  const alongX = it.axis === 'x';
  const start = (alongX ? it.x - it.w / 2 : it.y - it.d / 2) + AC_UNIT_W / 2;
  for (let u = 0; u < (it.units ?? 0); u++) {
    const c = start + u * (AC_UNIT_W + AC_UNIT_GAP);
    for (const off of [-0.3, 0.3]) {
      const p: Vec2 = alongX ? [c + off, it.y] : [it.x, c + off];
      const r = AC_FAN_HALF;
      flat(out, rectPoly(p[0] - r, p[1] - r, p[0] + r, p[1] + r), top + 0.01, fan);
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
function tilted(out: RoofTriangles, r: [number, number, number, number], hNorth: number, hSouth: number, rgb: Rgb): void {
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
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), z0: it.z + z[0], z1: it.z + z[1] };
}

/**
 * 屋上広告塔: 表通り側に板（高さ 5m、脚 1m の上）、裏 1.5m に鉄骨の柱 3 本と、柱から板への梁
 * @param out 出力先
 * @param it 設備
 */
function emitBillboard(out: RoofTriangles, it: RooftopItem): void {
  const f = it.facing ?? [0, 1];
  const width = f[1] !== 0 ? it.w : it.d;
  const depth = f[1] !== 0 ? it.d : it.w;
  const hw = width / 2;
  const front = depth / 2;
  const back = -depth / 2;
  const steel = lin(COLORS.steel);
  box(out, billboardBox(it, [-hw, hw], [front - BILLBOARD_THICKNESS, front], [BILLBOARD_LEG, it.h]), lin(it.colorHex ?? 0xe2e8f0));
  for (const s of [-1, 0, 1]) {
    const u: [number, number] = [s * (hw - STEEL) - STEEL / 2, s * (hw - STEEL) + STEEL / 2];
    box(out, billboardBox(it, u, [back, back + STEEL], [0, it.h]), steel);
    box(out, billboardBox(it, u, [back + STEEL, front - BILLBOARD_THICKNESS], [it.h - STEEL, it.h]), steel);
    box(out, billboardBox(it, u, [front - BILLBOARD_THICKNESS, front - BILLBOARD_THICKNESS + STEEL], [0, BILLBOARD_LEG]), steel);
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
  for (let i = 0; i < c.length && out.length > 0; i++) out = clipByEdge(out, c[i], c[(i + 1) % c.length]);
  return out.length >= 3 ? out : [];
}

/**
 * 多角形を辺 a→b の左側（反時計回りの多角形の内側）だけに切り取る
 * @param input 多角形
 * @param a 辺の始点
 * @param b 辺の終点
 * @returns 切り取った多角形
 */
function clipByEdge(input: ReadonlyArray<Vec2>, a: Vec2, b: Vec2): Vec2[] {
  const out: Vec2[] = [];
  const side = input.map((p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
  for (let j = 0; j < input.length; j++) {
    const k = (j + 1) % input.length;
    const p = input[j];
    const q = input[k];
    if (side[j] >= 0) out.push(p);
    if (side[j] >= 0 !== side[k] >= 0) {
      const t = side[j] / (side[j] - side[k]);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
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
  for (const ring of plan.rings) {
    const outer = ccw(ring);
    const inner = offsetInward(outer, PARAPET_THICKNESS);
    for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length;
      flat(out, [outer[i], outer[j], inner[j], inner[i]], z1, cap);
    }
  }
}

/**
 * パラペットが屋上の内側へ落とす影（全辺の天端の帯を高さ 0〜0.6m で掃引した柱。太陽の向きで落ちる辺が変わる。
 * 外へ向かう辺の影は屋上の矩形の縁に潰れて見えない。§10.6）
 * @param plan 配置
 * @param out 出力先
 */
export function emitParapetShadows(plan: RooftopPlan, out: RooftopShadow[]): void {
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
  /** パラペットと目地を描くか（Low は描かない。既定は描く） */
  parapets?: boolean;
}

/** チャンクの屋上の組み立て結果 */
export interface RooftopBuildResult extends RoofTriangles {
  /** 上限で間引いた設備数 */
  droppedItems: number;
  /** 残した設備の種類 */
  keptKinds: Set<RooftopItemKind>;
  /** 屋上の影（パラペットと残した設備の分。三角形の上限には数えない。§10.6） */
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
  if (parapets) {
    for (const p of plans) {
      emitParapets(p, out);
      emitParapetShadows(p, shadows);
    }
  }
  const { used, dropped, keptKinds } = emitItemsWithinBudget(plans, budget, out, shadows, parapets);
  if (parapets && dropped === 0) emitJointsWithinBudget(plans, budget - used, out);
  return { ...out, droppedItems: dropped, keptKinds, shadows };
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
): { used: number; dropped: number; keptKinds: Set<RooftopItemKind> } {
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
    append(out, part);
    emitItemShadow(it, plan, shadows, parapets ? PARAPET_THICKNESS : 0);
    used += tris;
    keptKinds.add(it.kind);
  }
  return { used, dropped, keptKinds };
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
      for (const sx of [-1, 1]) out.push([it.x + (sx * it.w) / 2, h, it.y + (sy * it.d) / 2]);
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
