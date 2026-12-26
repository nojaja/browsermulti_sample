import { pointsBounds, signedArea } from '../math/bounds';
import { evenPositions } from '../math/cellGrid';
import { mulberry32 } from '../math/prng';
import type { ProceduralBuildingDescriptor } from './proceduralStructures';
import { buildingFloors, roofTopRings, roofTopZ } from './roofRings';
import { type RoofTurn, straighten } from './rooftopRotation';
import type { ExposedWall } from './structures/StationPieces';

/**
 * 屋上設備の配置（visual_update_daytime_tokyo_spec §5.0・§5.1）
 * 寸法はすべて実物の m。設備は軸平行の矩形（中心 x, y・幅 w（X 方向）・奥行 d（Y 方向））で置く。
 */

export type Vec2 = [number, number];

/** 屋上設備の種類 */
export type RooftopItemKind =
  | 'penthouse'
  | 'water_tank'
  | 'cooling_tower'
  | 'ac_row'
  | 'solar_array'
  | 'green_roof'
  | 'billboard'
  | 'helipad'
  | 'mech_yard'
  | 'cubicle';

/** 屋上設備 1 件 */
export interface RooftopItem {
  kind: RooftopItemKind;
  /** 平面の中心 */
  x: number;
  y: number;
  /** X 方向の幅・Y 方向の奥行 */
  w: number;
  d: number;
  /** 底面の標高（屋上面、または塔屋の上） */
  z: number;
  /** 高さ（影の長さに使う） */
  h: number;
  /** 置いた屋上の多角形の番号（影を切り取る） */
  ring: number;
  /** 室外機の列: 台数と並ぶ向き（'x' = X 方向に並ぶ） */
  units?: number;
  axis?: 'x' | 'y';
  /** 太陽光パネル: 列数と 1 列の枚数 */
  rows?: number;
  modules?: number;
  /** 広告塔: 板が向く方向（単位ベクトル。軸平行）と板の色。塔屋: 壁の色 */
  facing?: Vec2;
  colorHex?: number;
  /** 緊急救助用スペース（R）/ 緊急離着陸場（H） */
  mark?: 'R' | 'H';
  /** 機械置場の囲いの中に置いた設備（三角形の上限で囲いと一緒に残す） */
  inYard?: boolean;
  /** 大型駅で塔屋上面が空いている場合の排気ファン列。 */
  ventBank?: boolean;
}

/** 屋上の防水面の種類（東京のビルの陸屋根に多い仕上げ） */
export type RoofSurfaceKind = 'concrete' | 'urethane_gray' | 'urethane_green' | 'sheet';

/** 防水面の色（sRGB）: 押さえコンクリート・ウレタン塗膜防水（グレー / グリーン）・塩ビシート防水（実写に合わせて明るい灰色が主。§5.4） */
export const ROOF_SURFACE_COLORS: Readonly<Record<RoofSurfaceKind, number>> = {
  concrete: 0xbdbbb4,
  urethane_gray: 0xa7adb2,
  urethane_green: 0x5f8d80,
  sheet: 0xc9cdcf,
};

/** 防水面の出現の重み */
const ROOF_SURFACE_WEIGHTS: ReadonlyArray<[RoofSurfaceKind, number]> = [
  ['concrete', 0.4],
  ['urethane_gray', 0.3],
  ['urethane_green', 0.08],
  ['sheet', 0.22],
];

/** 建物ごとの防水面の明度のばらつき（経年の汚れの差） */
const ROOF_BRIGHTNESS_MIN = 0.92;
const ROOF_BRIGHTNESS_MAX = 1.06;
/** 塔屋の壁の明るいコンクリートの色と、その割合（残りは建物の壁の色） */
export const PENTHOUSE_LIGHT_HEX = 0xd2d0c9;
const PENTHOUSE_LIGHT_RATIO = 0.7;

/**
 * 防水面の種類を重みで選ぶ
 * @param r 0〜1 の乱数
 * @returns 種類
 */
export function pickRoofSurface(r: number): RoofSurfaceKind {
  let acc = 0;
  for (const [kind, w] of ROOF_SURFACE_WEIGHTS) {
    acc += w;
    if (r < acc) return kind;
  }
  return 'sheet';
}

/** 建物ごとの屋上の仕上げ（防水面と塔屋の色） */
export interface RoofFinish {
  surface: RoofSurfaceKind;
  /** 明度のばらつきを掛けた防水面の色（sRGB） */
  colorHex: number;
  /** 塔屋（stepped_crown の頂部の箱を含む）の壁の色 */
  penthouseColorHex: number;
}

/**
 * sRGB の色の各成分を k 倍する
 * @param hex 色
 * @param k 係数
 * @returns 色
 */
function scaleHex(hex: number, k: number): number {
  /**
   * 1 成分を k 倍する
   * @param shift 成分の位置
   * @returns 0〜255
   */
  const c = (shift: number): number => Math.min(255, Math.round(((hex >> shift) & 255) * k));
  return (c(16) << 16) | (c(8) << 8) | c(0);
}

/**
 * 建物の屋上の仕上げ（建物の位置の種で決まり、設備の配置の乱数とは独立。§5.0）
 * 建物メッシュの屋上面の色と屋上設備の配置の両方から使う。
 * @param b 建物記述子
 * @returns 仕上げ
 */
export function roofFinishOf(b: ProceduralBuildingDescriptor): RoofFinish {
  const rand = mulberry32((buildingSeed(b) ^ 0x2f6b1d3a) >>> 0);
  const surface = pickRoofSurface(rand());
  const k = ROOF_BRIGHTNESS_MIN + rand() * (ROOF_BRIGHTNESS_MAX - ROOF_BRIGHTNESS_MIN);
  const penthouseColorHex = rand() < PENTHOUSE_LIGHT_RATIO ? PENTHOUSE_LIGHT_HEX : b.colorHex;
  return { surface, colorHex: scaleHex(ROOF_SURFACE_COLORS[surface], k), penthouseColorHex };
}

/** 1 棟の屋上の配置 */
export interface RooftopPlan {
  /** 屋上面の多角形（turn があるときは、向きを戻した座標） */
  rings: Vec2[][];
  /** 格子にそろえない建物の回転（出力の座標を最後に回す） */
  turn?: RoofTurn;
  /** 屋上面の標高 */
  z: number;
  /** 防水面の種類と色（sRGB。明度のばらつき込み） */
  surface: RoofSurfaceKind;
  surfaceColorHex: number;
  roofColorHex: number;
  wallColorHex: number;
  items: RooftopItem[];
  /** パラペットを付ける壁（省略時は屋上面のすべての辺） */
  edges?: ExposedWall[];
}

/** 配置の追加条件 */
export interface RooftopPlanOptions {
  /** 建物のあるバイオーム ID（広告塔の地域判定） */
  biome?: string;
}

/** パラペットの内側の余白・設備どうしの間 [m] */
export const ROOF_EDGE_MARGIN = 0.6;
const ITEM_GAP = 0.6;
const PLACE_TRIES = 32;

/** 塔屋の高さ・最小の短辺 [m] */
export const PENTHOUSE_HEIGHT = 3.5;
const PENTHOUSE_MIN_SIDE = 3;
/** 高置水槽（FRP パネル 1m 角）と架台の高さ [m] */
export const WATER_TANK_STAND = 0.6;
export const WATER_TANK_HEIGHT = 2;
/** 冷却塔（角形）[m] */
export const COOLING_TOWER_SIDE = 2.4;
export const COOLING_TOWER_HEIGHT = 2.8;
/** ビル用マルチ室外機 1 台 [m] */
export const AC_UNIT_W = 1.24;
export const AC_UNIT_D = 0.76;
export const AC_UNIT_H = 1.7;
export const AC_UNIT_GAP = 0.05;
export const AC_AISLE = 1.0;
const AC_MAX_PER_ROW = 8;
const AC_FLOOR_AREA_PER_UNIT = 200;
const AC_MAX_UNITS = 48;
/** キュービクル（受変電設備）[m] */
export const CUBICLE_W = 3;
export const CUBICLE_D = 1.2;
export const CUBICLE_H = 2.2;
/** 緊急救助用スペース（R）・緊急離着陸場（H）の一辺・対象の高さ [m]・面の厚み */
export const HELIPAD_RESCUE_SIDE = 10;
export const HELIPAD_LANDING_SIDE = 20;
const HELIPAD_RESCUE_MIN_HEIGHT = 31;
const HELIPAD_LANDING_MIN_HEIGHT = 45;
const HELIPAD_RESCUE_RATIO = 0.5;
const HELIPAD_THICKNESS = 0.1;
/** 機械置場の目隠しルーバー: 高さ [m]・対象の屋上面積 [m²]・屋上に占める割合 */
export const MECH_YARD_FENCE_HEIGHT = 2;
const MECH_YARD_MIN_ROOF_AREA = 400;
const MECH_YARD_RATIO_MIN = 0.3;
const MECH_YARD_RATIO_SPAN = 0.15;
/** 置けないときに順に試す大きさの倍率（機械置場・屋上緑化） */
const MECH_YARD_SCALES = [1, 0.9, 0.8, 0.7, 0.6, 0.5];
const GREEN_ROOF_SCALES = [1, 0.85, 0.7, 0.55];
/** 太陽光パネル 1 枚（東西 1.65・南北 1.0）・傾き・列の間 [m] */
export const SOLAR_MODULE_W = 1.65;
export const SOLAR_MODULE_D = 1.0;
export const SOLAR_TILT_RAD = (10 * Math.PI) / 180;
export const SOLAR_ROW_GAP = 0.8;
/** 広告塔 [m] */
export const BILLBOARD_MAX_WIDTH = 12;
const BILLBOARD_MIN_WIDTH = 4;
export const BILLBOARD_HEIGHT = 5;
export const BILLBOARD_THICKNESS = 0.3;
export const BILLBOARD_BRACE_DEPTH = 1.5;
const BILLBOARD_EDGE_SETBACK = 1;
const BILLBOARD_BIOMES = ['shibuya', 'akihabara', 'shinjuku'];
const BILLBOARD_COLORS = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xe2e8f0, 0xec4899] as const;

/**
 * 屋上設備を置ける屋根か（陸屋根）
 * @param b 建物記述子
 * @returns 陸屋根なら真
 */
export function hasFlatRoof(b: ProceduralBuildingDescriptor): boolean {
  return b.roofShape === 'flat_parapet' || b.roofShape === 'stepped_crown';
}

/**
 * 点から凸多角形の各辺までの距離の最小値（内側なら正、外なら負）
 * @param ring 凸多角形
 * @param p 点
 * @returns 符号付き距離
 */
export function insideDistance(ring: ReadonlyArray<Vec2>, p: Vec2): number {
  const sign = signedArea(ring) >= 0 ? 1 : -1;
  let min = Number.POSITIVE_INFINITY;
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[(i + 1) % ring.length];
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 1e-9) continue;
    const cross = ((x1 - x0) * (p[1] - y0) - (y1 - y0) * (p[0] - x0)) / len;
    min = Math.min(min, cross * sign);
  }
  return min;
}

/** 配置中の文脈 */
interface PlaceContext {
  rings: Vec2[][];
  rand: () => number;
  /** 置いた矩形（設備の周りの余白・保守通路を含む） */
  taken: Array<{ ring: number; x0: number; y0: number; x1: number; y1: number }>;
}

/** 置きたい矩形の大きさ（保守通路は手前 = Y の正側または X の正側に足す） */
interface Footprint {
  w: number;
  d: number;
  aisleX?: number;
  aisleY?: number;
}

/**
 * 矩形が多角形の内側（余白付き）にあり、置いた設備と重ならないか
 * @param ctx 文脈
 * @param ring 多角形の番号
 * @param r 矩形（余白・通路を含む）
 * @param r.x0 左
 * @param r.y0 上
 * @param r.x1 右
 * @param r.y1 下
 * @returns 置けるなら真
 */
function fits(ctx: PlaceContext, ring: number, r: { x0: number; y0: number; x1: number; y1: number }): boolean {
  const corners: Vec2[] = [
    [r.x0, r.y0],
    [r.x1, r.y0],
    [r.x1, r.y1],
    [r.x0, r.y1],
  ];
  if (!corners.every((c) => insideDistance(ctx.rings[ring], c) >= ROOF_EDGE_MARGIN - 1e-9)) return false;
  return ctx.taken.every(
    (t) =>
      t.ring !== ring ||
      r.x1 + ITEM_GAP <= t.x0 ||
      t.x1 + ITEM_GAP <= r.x0 ||
      r.y1 + ITEM_GAP <= t.y0 ||
      t.y1 + ITEM_GAP <= r.y0,
  );
}

/**
 * 矩形を空き区画へ置く（種付き乱数で候補を試す）
 * @param ctx 文脈
 * @param ring 多角形の番号
 * @param f 大きさ
 * @returns 置いた中心（置けなければ null）
 */
function place(ctx: PlaceContext, ring: number, f: Footprint): Vec2 | null {
  const { minX: bx0, minY: by0, maxX: bx1, maxY: by1 } = pointsBounds(ctx.rings[ring]);
  const tw = f.w + (f.aisleX ?? 0);
  const td = f.d + (f.aisleY ?? 0);
  // 試す回数だけ同じ乱数列から引く
  for (const rand of Array.from({ length: PLACE_TRIES }, () => ctx.rand)) {
    const x0 = bx0 + rand() * Math.max(0, bx1 - bx0 - tw);
    const y0 = by0 + rand() * Math.max(0, by1 - by0 - td);
    const r = { x0, y0, x1: x0 + tw, y1: y0 + td };
    if (!fits(ctx, ring, r)) continue;
    ctx.taken.push({ ring, ...r });
    return [x0 + f.w / 2, y0 + f.d / 2];
  }
  return null;
}

/** 設備を置く範囲（屋上全体、または機械置場の囲いの中） */
interface PlaceArea {
  ctx: PlaceContext;
  /** 候補の多角形の番号（室外機の列は順に使い回す） */
  rings: number[];
  /** 設備に記録する屋上の多角形の番号（未指定なら置いた多角形） */
  itemRing?: number;
}

/**
 * 事務所・商業か
 * @param kind 建物種別
 * @returns 事務所・商業なら真
 */
function isOfficeOrCommercial(kind: ProceduralBuildingDescriptor['kind']): boolean {
  return kind === 'office_building' || kind === 'commercial_building';
}

/**
 * 最も広い屋上の多角形の番号
 * @param rings 多角形の列
 * @returns 番号
 */
function largestRing(rings: Vec2[][]): number {
  let best = 0;
  rings.forEach((r, i) => {
    if (Math.abs(signedArea(r)) > Math.abs(signedArea(rings[best]))) best = i;
  });
  return best;
}

/** 建物ごとの値 */
interface BuildingFacts {
  b: ProceduralBuildingDescriptor;
  floors: number;
  roofArea: number;
  main: number;
  z: number;
  biome: string;
  finish: RoofFinish;
}

/**
 * 塔屋（4 階以上の flat_parapet。屋上面積の 8〜15%）
 * @param ctx 文脈
 * @param f 建物の値
 * @param out 出力
 * @returns 塔屋（置けなければ null）
 */
function planPenthouse(ctx: PlaceContext, f: BuildingFacts, out: RooftopItem[]): RooftopItem | null {
  if (f.b.roofShape !== 'flat_parapet' || f.floors < 4) return null;
  const area = Math.abs(signedArea(ctx.rings[f.main])) * (0.08 + ctx.rand() * 0.07);
  const aspect = 1 + ctx.rand();
  let w = Math.max(PENTHOUSE_MIN_SIDE, Math.sqrt(area * aspect));
  let d = Math.max(PENTHOUSE_MIN_SIDE, area / w);
  if (ctx.rand() < 0.5) [w, d] = [d, w];
  const c = place(ctx, f.main, { w, d });
  if (!c) return null;
  const item: RooftopItem = {
    kind: 'penthouse',
    x: c[0],
    y: c[1],
    w,
    d,
    z: f.z,
    h: PENTHOUSE_HEIGHT,
    ring: f.main,
    colorHex: f.finish.penthouseColorHex,
  };
  out.push(item);
  return item;
}

/**
 * 高置水槽（4〜9 階の 50%。塔屋の上、載らなければ屋上）
 * @param ctx 文脈
 * @param f 建物の値
 * @param penthouse 塔屋
 * @param out 出力
 */
function planWaterTank(ctx: PlaceContext, f: BuildingFacts, penthouse: RooftopItem | null, out: RooftopItem[]): void {
  if (f.floors < 4 || f.floors > 9 || ctx.rand() >= 0.5) return;
  const w = ctx.rand() < 0.5 ? 3 : 2;
  const d = 2;
  const h = WATER_TANK_STAND + WATER_TANK_HEIGHT;
  if (penthouse && penthouse.w >= w + 0.4 && penthouse.d >= d + 0.4) {
    const z = penthouse.z + penthouse.h;
    out.push({ kind: 'water_tank', x: penthouse.x, y: penthouse.y, w, d, z, h, ring: penthouse.ring });
    return;
  }
  const c = place(ctx, f.main, { w, d });
  if (c) out.push({ kind: 'water_tank', x: c[0], y: c[1], w, d, z: f.z, h, ring: f.main });
}

/** 設備の台数を決める値 */
export interface AcCountInput {
  b: ProceduralBuildingDescriptor;
  floors: number;
  roofArea: number;
}

/**
 * 冷却塔の基数（10 階以上の事務所・商業。延床 5,000m² 超は 2 基）
 * @param f 建物・階数・屋上面積
 * @returns 基数
 */
function coolingTowerCount(f: AcCountInput): number {
  if (f.floors < 10 || !isOfficeOrCommercial(f.b.kind)) return 0;
  return f.roofArea * f.floors > 5000 ? 2 : 1;
}

/**
 * キュービクルの基数（5 階以上の事務所・商業で延床 2,000m² 以上に 1 基、6,000m² 超は 2 基）
 * @param f 建物・階数・屋上面積
 * @returns 基数
 */
export function cubicleCount(f: AcCountInput): number {
  const floorArea = f.roofArea * f.floors;
  if (f.floors < 5 || !isOfficeOrCommercial(f.b.kind) || floorArea < 2000) return 0;
  return floorArea > 6000 ? 2 : 1;
}

/**
 * 室外機の台数（延床 200m² に 1 台、2〜48 台。マンションは 1〜2 台）
 * @param f 建物・階数・屋上面積
 * @param rand 乱数
 * @returns 台数
 */
export function acUnitCount(f: AcCountInput, rand: () => number): number {
  if (f.b.kind === 'mansion_building') return 1 + Math.floor(rand() * 2);
  return Math.min(AC_MAX_UNITS, Math.max(2, Math.round((f.roofArea * f.floors) / AC_FLOOR_AREA_PER_UNIT)));
}

/**
 * 範囲の中に設備を 1 つ置く
 * @param area 範囲
 * @param ring 多角形の番号
 * @param fp 大きさ
 * @returns 置いた中心と記録する多角形の番号（置けなければ null）
 */
function placeIn(area: PlaceArea, ring: number, fp: Footprint): { c: Vec2; ring: number } | null {
  const c = place(area.ctx, ring, fp);
  return c ? { c, ring: area.itemRing ?? ring } : null;
}

/**
 * 設備を count 個置く
 * @param count 個数
 * @param out 出力
 * @param tryPlace 1 個分の置く場所を探す（置けなければ null）
 * @returns 置けなかった個数
 */
function placeEach(count: number, out: RooftopItem[], tryPlace: () => RooftopItem | null): number {
  const placed = Array.from({ length: count }, tryPlace).filter((item) => item !== null);
  out.push(...placed);
  return count - placed.length;
}

/**
 * 冷却塔を count 基置く
 * @param area 範囲
 * @param f 建物の値
 * @param out 出力
 * @param count 基数
 * @returns 置けなかった基数
 */
function placeCoolingTowers(area: PlaceArea, f: BuildingFacts, out: RooftopItem[], count: number): number {
  const size = { w: COOLING_TOWER_SIDE, d: COOLING_TOWER_SIDE };
  return placeEach(count, out, () => {
    const p = placeIn(area, area.rings[0], size);
    return p && { kind: 'cooling_tower', x: p.c[0], y: p.c[1], ...size, z: f.z, h: COOLING_TOWER_HEIGHT, ring: p.ring };
  });
}

/**
 * キュービクルを count 基置く（長辺の向きは乱数）
 * @param area 範囲
 * @param f 建物の値
 * @param out 出力
 * @param count 基数
 * @returns 置けなかった基数
 */
function placeCubicles(area: PlaceArea, f: BuildingFacts, out: RooftopItem[], count: number): number {
  return placeEach(count, out, () => {
    const size = area.ctx.rand() < 0.5 ? { w: CUBICLE_W, d: CUBICLE_D } : { w: CUBICLE_D, d: CUBICLE_W };
    const p = placeIn(area, area.rings[0], size);
    return p && { kind: 'cubicle', x: p.c[0], y: p.c[1], ...size, z: f.z, h: CUBICLE_H, ring: p.ring };
  });
}

/**
 * 室外機の列（1 列 8 台まで。列の手前に保守通路 1.0m）
 * @param area 範囲
 * @param f 建物の値
 * @param out 出力
 * @param units 台数
 * @returns 置けなかった台数
 */
function placeAcRows(area: PlaceArea, f: BuildingFacts, out: RooftopItem[], units: number): number {
  let unplaced = 0;
  const rows = Math.ceil(units / acMaxPerRow(area));
  // 台数を各列へ均等に分ける（割り切れない分は手前の列から 1 台ずつ多くする）
  const rowUnits = Array.from({ length: rows }, (_, r) => Math.ceil((units - r) / rows));
  for (const [r, n] of rowUnits.entries()) {
    const axis: 'x' | 'y' = area.ctx.rand() < 0.5 ? 'x' : 'y';
    const fp = acRowFootprint(n, axis);
    const p = placeIn(area, area.rings[r % area.rings.length], fp);
    if (!p) unplaced += n;
    else
      out.push({
        kind: 'ac_row',
        x: p.c[0],
        y: p.c[1],
        w: fp.w,
        d: fp.d,
        z: f.z,
        h: AC_UNIT_H,
        ring: p.ring,
        units: n,
        axis,
      });
  }
  return unplaced;
}

/**
 * 範囲の短辺に収まる 1 列の台数（8 台まで）
 * @param area 範囲
 * @returns 台数
 */
function acMaxPerRow(area: PlaceArea): number {
  const { minX: x0, minY: y0, maxX: x1, maxY: y1 } = pointsBounds(area.ctx.rings[area.rings[0]]);
  const span = Math.min(x1 - x0, y1 - y0) - 2 * ROOF_EDGE_MARGIN;
  return Math.max(1, Math.min(AC_MAX_PER_ROW, Math.floor((span + AC_UNIT_GAP) / (AC_UNIT_W + AC_UNIT_GAP))));
}

/** 置く設備の数（冷却塔・キュービクル・室外機） */
interface EquipmentNeed {
  towers: number;
  cubicles: number;
  acUnits: number;
}

/**
 * 緊急救助用スペース（R、31m 以上の事務所・商業の 50%）・緊急離着陸場（H、45m 以上で 20m 角が収まるとき）
 * @param ctx 文脈
 * @param f 建物の値
 * @param out 出力
 */
function planHelipad(ctx: PlaceContext, f: BuildingFacts, out: RooftopItem[]): void {
  const height = f.z - f.b.baseZ;
  if (!isOfficeOrCommercial(f.b.kind) || height < HELIPAD_RESCUE_MIN_HEIGHT) return;
  let sides: number[] = [];
  if (height >= HELIPAD_LANDING_MIN_HEIGHT) sides = [HELIPAD_LANDING_SIDE, HELIPAD_RESCUE_SIDE];
  else if (ctx.rand() < HELIPAD_RESCUE_RATIO) sides = [HELIPAD_RESCUE_SIDE];
  for (const s of sides) {
    const c = place(ctx, f.main, { w: s, d: s });
    if (!c) continue;
    const mark = s === HELIPAD_LANDING_SIDE ? 'H' : 'R';
    out.push({ kind: 'helipad', x: c[0], y: c[1], w: s, d: s, z: f.z, h: HELIPAD_THICKNESS, ring: f.main, mark });
    return;
  }
}

/**
 * 機械置場（屋上 400m² 以上の事務所・商業。屋上の 30〜45% を囲い、冷却塔・キュービクル・室外機を中に置く）
 * @param ctx 文脈
 * @param f 建物の値
 * @param out 出力
 * @param need 置く設備の数
 * @returns 囲いの中に置けなかった設備の数
 */
function planMechYard(ctx: PlaceContext, f: BuildingFacts, out: RooftopItem[], need: EquipmentNeed): EquipmentNeed {
  const mainArea = Math.abs(signedArea(ctx.rings[f.main]));
  if (!isOfficeOrCommercial(f.b.kind) || mainArea < MECH_YARD_MIN_ROOF_AREA) return need;
  const target = mainArea * (MECH_YARD_RATIO_MIN + ctx.rand() * MECH_YARD_RATIO_SPAN);
  const aspect = 1 + ctx.rand() * 0.6;
  let w = Math.sqrt(target * aspect);
  let d = target / w;
  if (ctx.rand() < 0.5) [w, d] = [d, w];
  for (const scale of MECH_YARD_SCALES) {
    const c = place(ctx, f.main, { w: w * scale, d: d * scale });
    if (!c) continue;
    const yw = w * scale;
    const yd = d * scale;
    out.push({ kind: 'mech_yard', x: c[0], y: c[1], w: yw, d: yd, z: f.z, h: MECH_YARD_FENCE_HEIGHT, ring: f.main });
    const yardRing: Vec2[] = [
      [c[0] - yw / 2, c[1] - yd / 2],
      [c[0] + yw / 2, c[1] - yd / 2],
      [c[0] + yw / 2, c[1] + yd / 2],
      [c[0] - yw / 2, c[1] + yd / 2],
    ];
    const area: PlaceArea = { ctx: { rings: [yardRing], rand: ctx.rand, taken: [] }, rings: [0], itemRing: f.main };
    // 室外機の 1 列目を先に確保し、冷却塔・キュービクルのあとに残りの列を詰める
    const start = out.length;
    const first = Math.min(need.acUnits, acMaxPerRow(area));
    const firstLeft = placeAcRows(area, f, out, first);
    const towers = placeCoolingTowers(area, f, out, need.towers);
    const cubicles = placeCubicles(area, f, out, need.cubicles);
    const acUnits = firstLeft + placeAcRows(area, f, out, need.acUnits - first);
    for (let k = start; k < out.length; k++) out[k].inYard = true;
    return { towers, cubicles, acUnits };
  }
  return need;
}

/**
 * 室外機の列の大きさ（並ぶ向きの手前に保守通路）
 * @param units 台数
 * @param axis 並ぶ向き
 * @returns 大きさ
 */
function acRowFootprint(units: number, axis: 'x' | 'y'): Footprint {
  const len = units * AC_UNIT_W + (units - 1) * AC_UNIT_GAP;
  return axis === 'x' ? { w: len, d: AC_UNIT_D, aisleY: AC_AISLE } : { w: AC_UNIT_D, d: len, aisleX: AC_AISLE };
}

/**
 * 太陽光パネルの群（事務所・商業の 25%。南向き 10°、東西に並ぶ列）
 * @param ctx 文脈
 * @param f 建物の値
 * @param out 出力
 */
function planSolar(ctx: PlaceContext, f: BuildingFacts, out: RooftopItem[]): void {
  if (!isOfficeOrCommercial(f.b.kind) || ctx.rand() >= 0.25) return;
  const groups = 1 + Math.floor(ctx.rand() * 3);
  const rowDepth = SOLAR_MODULE_D * Math.cos(SOLAR_TILT_RAD);
  placeEach(groups, out, () => {
    const rows = 2 + Math.floor(ctx.rand() * 3);
    for (const modules of evenPositions(4 + Math.floor(ctx.rand() * 7), 2, -2)) {
      const w = modules * SOLAR_MODULE_W;
      const d = rows * rowDepth + (rows - 1) * SOLAR_ROW_GAP;
      const c = place(ctx, f.main, { w, d });
      if (!c) continue;
      const h = SOLAR_MODULE_D * Math.sin(SOLAR_TILT_RAD) + 0.3;
      return { kind: 'solar_array', x: c[0], y: c[1], w, d, z: f.z, h, ring: f.main, rows, modules };
    }
    return null;
  });
}

/**
 * 屋上緑化（屋上面積 200m² 以上の商業の 20%。屋上の 20〜35%）
 * @param ctx 文脈
 * @param f 建物の値
 * @param out 出力
 */
function planGreenRoof(ctx: PlaceContext, f: BuildingFacts, out: RooftopItem[]): void {
  if (f.b.kind !== 'commercial_building' || f.roofArea < 200 || ctx.rand() >= 0.2) return;
  const target = Math.abs(signedArea(ctx.rings[f.main])) * (0.2 + ctx.rand() * 0.15);
  const aspect = 1 + ctx.rand();
  for (const scale of GREEN_ROOF_SCALES) {
    const w = Math.sqrt(target * aspect) * scale;
    const d = (target / Math.sqrt(target * aspect)) * scale;
    const c = place(ctx, f.main, { w, d });
    if (!c) continue;
    out.push({ kind: 'green_roof', x: c[0], y: c[1], w, d, z: f.z, h: 0.15, ring: f.main });
    return;
  }
}

/**
 * 建物の正面（表通り側）の向き（facingRad = 0 で +X、π/2 で +Y）を軸平行に丸めた単位ベクトル
 * @param facingRad 向き
 * @returns 単位ベクトル
 */
export function facingVector(facingRad: number): Vec2 {
  const x = Math.cos(facingRad);
  const y = Math.sin(facingRad);
  return Math.abs(x) >= Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)];
}

/**
 * 屋上広告塔（渋谷・秋葉原・新宿の 4 階以上の商業の 35%。表通り側の縁から 1m 内側に、表通りへ向けて立てる）
 * @param ctx 文脈
 * @param f 建物の値
 * @param out 出力
 */
function planBillboard(ctx: PlaceContext, f: BuildingFacts, out: RooftopItem[]): void {
  if (f.b.kind !== 'commercial_building' || f.floors < 4) return;
  if (!BILLBOARD_BIOMES.some((k) => f.biome.includes(k)) || ctx.rand() >= 0.35) return;
  const facing = facingVector(f.b.facingRad);
  const slot = billboardSlot(ctx.rings[f.main], facing);
  const colorHex = BILLBOARD_COLORS[Math.floor(ctx.rand() * BILLBOARD_COLORS.length)];
  for (const width of evenPositions(Math.min(slot.span - 2, BILLBOARD_MAX_WIDTH), BILLBOARD_MIN_WIDTH, -1)) {
    const w = slot.alongX ? width : slot.depth;
    const d = slot.alongX ? slot.depth : width;
    const r = { x0: slot.cx - w / 2, y0: slot.cy - d / 2, x1: slot.cx + w / 2, y1: slot.cy + d / 2 };
    if (!fits(ctx, f.main, r)) continue;
    ctx.taken.push({ ring: f.main, ...r });
    const h = BILLBOARD_HEIGHT + 1;
    out.push({ kind: 'billboard', x: slot.cx, y: slot.cy, w, d, z: f.z, h, ring: f.main, facing, colorHex });
    return;
  }
}

/**
 * 広告塔を置く帯（表通り側の縁から 1m 内側。板と控えを合わせた奥行）
 * @param ring 屋上の多角形
 * @param facing 表通りの向き
 * @returns 中心・幅方向が X か・置ける幅・奥行
 */
function billboardSlot(
  ring: ReadonlyArray<Vec2>,
  facing: Vec2,
): { cx: number; cy: number; alongX: boolean; span: number; depth: number } {
  const { minX: x0, minY: y0, maxX: x1, maxY: y1 } = pointsBounds(ring);
  const alongX = facing[1] !== 0;
  const sign = facing[0] + facing[1];
  const depth = BILLBOARD_THICKNESS + BILLBOARD_BRACE_DEPTH;
  const lo = alongX ? y0 : x0;
  const hi = alongX ? y1 : x1;
  const back = (sign > 0 ? hi : lo) - sign * (BILLBOARD_EDGE_SETBACK + depth / 2);
  const span = (alongX ? x1 - x0 : y1 - y0) - 2 * ROOF_EDGE_MARGIN;
  return { cx: alongX ? (x0 + x1) / 2 : back, cy: alongX ? back : (y0 + y1) / 2, alongX, span, depth };
}

/**
 * 建物の位置から乱数の種を作る
 * @param b 建物記述子
 * @returns 種
 */
function buildingSeed(b: ProceduralBuildingDescriptor): number {
  return (Math.imul(Math.round(b.x * 10), 73856093) ^ Math.imul(Math.round(b.y * 10), 19349663) ^ 0x5bd1e995) >>> 0;
}

/**
 * 1 棟の屋上設備の配置（陸屋根でなければ null）
 * @param building 建物記述子
 * @param opts 追加条件
 * @returns 配置
 */
export function planRooftop(building: ProceduralBuildingDescriptor, opts: RooftopPlanOptions = {}): RooftopPlan | null {
  const { b, turn } = straighten(building);
  if (!hasFlatRoof(b) || b.underDeck) return null;
  const rings = roofTopRings(b).filter((r) => r.length >= 3);
  if (rings.length === 0) return null;
  const z = roofTopZ(b);
  const ctx: PlaceContext = { rings, rand: mulberry32(buildingSeed(b)), taken: [] };
  if (b.roofShape === 'stepped_crown') {
    // 頂部の箱（屋上の 55% 角）は塔屋を兼ねるので、その範囲には置かない
    const hw = (b.w * 0.55) / 2;
    const hd = (b.d * 0.55) / 2;
    ctx.taken.push({ ring: 0, x0: b.x - hw, y0: b.y - hd, x1: b.x + hw, y1: b.y + hd });
  }
  const roofArea = rings.reduce((s, r) => s + Math.abs(signedArea(r)), 0);
  const finish = roofFinishOf(b);
  const floors = buildingFloors(b);
  const f: BuildingFacts = { b, floors, roofArea, main: largestRing(rings), z, biome: opts.biome ?? '', finish };
  const items: RooftopItem[] = [];
  planBillboard(ctx, f, items);
  planHelipad(ctx, f, items);
  const need: EquipmentNeed = {
    towers: coolingTowerCount(f),
    cubicles: cubicleCount(f),
    acUnits: acUnitCount(f, ctx.rand),
  };
  const penthouse = planPenthouse(ctx, f, items);
  planGreenRoof(ctx, f, items);
  const left = planMechYard(ctx, f, items, need);
  const mainArea: PlaceArea = { ctx, rings: [f.main] };
  placeCoolingTowers(mainArea, f, items, left.towers);
  placeCubicles(mainArea, f, items, left.cubicles);
  planWaterTank(ctx, f, penthouse, items);
  placeAcRows({ ctx, rings: rings.map((_, i) => i) }, f, items, left.acUnits);
  planSolar(ctx, f, items);
  // 駅の集中空調は既存の配置と乱数列を保つため、残った空地にだけ配置する。
  if (b.kind === 'station_complex' && roofArea >= 1000) {
    placeCoolingTowers(mainArea, f, items, 2);
    if (penthouse && penthouse.w >= 9 && penthouse.d >= 5 && !items.some((i) => i.z > z)) penthouse.ventBank = true;
  }
  return {
    rings,
    z,
    surface: finish.surface,
    surfaceColorHex: finish.colorHex,
    roofColorHex: b.roofColorHex,
    wallColorHex: b.colorHex,
    items,
    ...(turn ? { turn } : {}),
    ...(b.roofEdges ? { edges: b.roofEdges } : {}),
  };
}
