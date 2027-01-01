import { rectPolygon as rectPoly } from '../math/scalar';
import { srgbHexToLinear } from '../road/roadMarkings';
import { type Vec2, type RoofClip } from './roofClip';
import { HELIPAD_RING_SEGMENTS, helipadLetterPolygons, helipadRingQuads } from './rooftopMarks';
import {
  AC_UNIT_GAP,
  AC_UNIT_W,
  BILLBOARD_THICKNESS,
  type RooftopItem,
  type RooftopPlan,
  SOLAR_MODULE_D,
  SOLAR_MODULE_W,
  SOLAR_ROW_GAP,
  SOLAR_TILT_RAD,
  WATER_TANK_STAND,
} from './rooftopPlan';
/**
 * 屋上設備・パラペット・設備の影の三角形（visual_update_daytime_tokyo_spec §5.1〜§5.3）。防水面は建物メッシュの上面の色で描く（§5.0）
 * 頂点は [x, 高さ, y]、色は三角形ごとの線形 RGB。描画側はチャンクの屋根メッシュへそのまま積む。
 */

export type Vec3 = [number, number, number];

export type Rgb = [number, number, number];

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
export function markDetail(out: RoofTriangles, count: number, kind: RoofDetail['kind']): void {
  (out.details ??= []).push({ first: out.positions.length / 9 - count, count, kind });
}

/** 屋上の影（足元の多角形を高さ 0〜h で掃引した柱を、屋上面の上 z に落とす。§10.6） */
export interface RooftopShadow {
  poly: Vec2[];
  z: number;
  h: number;
  clip: RoofClip;
}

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

export const AVIATION_LIGHT_LIFT = 0.3;

export const CROWN_ANTENNA_HEIGHT = 2.5;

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
export function lin(hex: number, k = 1): Rgb {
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
export function flat(out: RoofTriangles, poly: ReadonlyArray<Vec2>, h: number, rgb: Rgb): void {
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
export function box(out: RoofTriangles, b: Box, side: Rgb, top: Rgb = side): void {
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
export function fenceWalls(it: RooftopItem): Box[] {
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
export function itemBox(it: RooftopItem, z0: number, z1: number, inset = 0): Box {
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
 * 防水面の色に k を掛けた線形色
 * @param plan 配置
 * @param k 係数
 * @returns 線形 RGB
 */
export function surfaceColor(plan: RooftopPlan, k = 1): Rgb {
  return lin(plan.surfaceColorHex, k);
}
