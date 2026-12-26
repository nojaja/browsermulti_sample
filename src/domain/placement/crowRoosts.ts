/**
 * カラスの止まり場の候補（visual_update_daytime_tokyo_spec §9.1）
 *
 * 陸屋根の屋上（縁の少し内側）と、地上の道路の歩道の中央を候補にする。
 */

import { cellSpan, evenPositions, pushToCell } from '../math/cellGrid';
import type { CrowPerchFn, CrowRoost } from '../vfx/crows';
import type { ProceduralBuildingDescriptor } from './proceduralStructures';
import { roofTopZ } from './roofRings';
import { hasFlatRoof } from './rooftopPlan';
import { frontagePoint, type SidewalkFrontageSample } from './sidewalkFrontage';

/** 屋上の止まり場を縁からこれだけ内側に置く [m] */
export const CROW_ROOF_EDGE_INSET = 2.8;
/** 屋上の止まり場を置く屋根の最小の幅 [m] */
export const CROW_ROOF_MIN_SIZE = 8;
/** 止まり場にする屋上の、地面からの高さの上限 [m]（カメラより上や超高層の屋上は画面に映らない） */
export const CROW_ROOF_MAX_HEIGHT = 60;
/** 歩道面の高さ（地面から）[m] */
const SIDEWALK_TOP = 0.15;
/** 歩道の止まり場の、歩道面からの高さ [m]（点字ブロックの上面 0.012m より上。足元が埋もれないため） */
export const CROW_SIDEWALK_LIFT = 0.02;
/** 歩道の止まり場の、車道側の縁からの位置（歩道の幅に対する割合。中央の点字ブロックの線を避ける） */
export const CROW_SIDEWALK_OFFSET_RATIO = 0.25;

/**
 * 屋上の止まり場（陸屋根の最初の構成矩形の東の縁の内側）
 * @param b 建物
 * @returns 止まり場（置けなければ null）
 */
function roofRoost(b: ProceduralBuildingDescriptor): CrowRoost | null {
  if (!hasFlatRoof(b)) return null;
  const part = b.collisionParts[0] ?? { x: b.x, y: b.y, w: b.w, d: b.d };
  if (Math.min(part.w, part.d) < CROW_ROOF_MIN_SIZE) return null;
  if (roofTopZ(b) - b.baseZ > CROW_ROOF_MAX_HEIGHT) return null;
  const setback = b.layers.at(-1)?.setbackMeters ?? 0;
  return { x: part.x + part.w / 2 - setback - CROW_ROOF_EDGE_INSET, y: part.y, z: roofTopZ(b), groundZ: b.baseZ };
}

/** 止まり場を置ける範囲（プレイ可能範囲。境界チャンクには人も車も来ない） */
export interface CrowRoostArea {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * カラスの止まり場の候補を集める
 * @param buildings 建物
 * @param frontage 歩道沿いの点
 * @param groundAt 地面の高さ
 * @param area 置ける範囲（省略時はどこでも）
 * @returns 候補
 */
export function collectCrowRoostCandidates(
  buildings: readonly ProceduralBuildingDescriptor[],
  frontage: readonly SidewalkFrontageSample[],
  groundAt: (x: number, y: number) => number,
  area?: CrowRoostArea,
): CrowRoost[] {
  const out: CrowRoost[] = [];
  for (const b of buildings) {
    const r = roofRoost(b);
    if (r) out.push(r);
  }
  for (const s of frontage) {
    const p = frontagePoint(s, s.sidewalkWidth * CROW_SIDEWALK_OFFSET_RATIO);
    const g = groundAt(p.x, p.y);
    out.push({ x: p.x, y: p.y, z: g + SIDEWALK_TOP + CROW_SIDEWALK_LIFT, groundZ: g });
  }
  if (!area) return out;
  return out.filter((c) => c.x >= area.minX && c.x <= area.maxX && c.y >= area.minY && c.y <= area.maxY);
}

/**
 * 1 羽ずつの止まる面の高さを求める関数を作る（歩道なら歩道面 + CROW_SIDEWALK_LIFT = 点字ブロックの上、それ以外は地面 + 浮かせる高さ）
 * @param groundAt 地面（車道）の高さ
 * @param surfaces 歩道の判定
 * @param surfaces.isSidewalk 歩道か
 * @returns 止まる面の高さ
 */
export function createCrowPerchFn(
  groundAt: (x: number, y: number) => number,
  surfaces: Pick<CrowGapSurfaces, 'isSidewalk'>,
): CrowPerchFn {
  return (x, y) => groundAt(x, y) + (surfaces.isSidewalk(x, y) ? SIDEWALK_TOP + CROW_SIDEWALK_LIFT : GAP_LIFT);
}

/** ビルの間の止まり場を探す格子の間隔 [m] */
export const CROW_GAP_STEP = 6;
/** ビルの間の止まり場は建物からこれだけ離す [m]（ある程度の隙間がある所だけ） */
export const CROW_GAP_CLEARANCE = 1.5;
/** この距離以内に 2 棟以上の建物があれば「ビルの間」とみなす [m] */
export const CROW_GAP_NEIGHBOR_RADIUS = 9;
/** 地面から浮かせる高さ [m] */
const GAP_LIFT = 0.02;
/** 建物の検索格子の大きさ [m] */
const GAP_GRID = 20;

/** 車道・歩道の判定 */
export interface CrowGapSurfaces {
  isRoad(x: number, y: number): boolean;
  isSidewalk(x: number, y: number): boolean;
}

/** 検索格子に入れる建物の衝突矩形 */
interface GapPart {
  building: number;
  x: number;
  y: number;
  hw: number;
  hd: number;
}

/**
 * 建物の衝突矩形を検索格子に入れる
 * @param buildings 建物
 * @returns 格子 → 矩形
 */
function indexParts(buildings: readonly ProceduralBuildingDescriptor[]): Map<string, GapPart[]> {
  const grid = new Map<string, GapPart[]>();
  buildings.forEach((b, building) => {
    for (const p of b.collisionParts) addPartToGrid(grid, { building, x: p.x, y: p.y, hw: p.w / 2, hd: p.d / 2 });
  });
  return grid;
}

/**
 * 衝突矩形を、近くの判定に使う格子（周りの半径の分を広げる）すべてに入れる
 * @param grid 格子 → 矩形
 * @param part 衝突矩形
 */
function addPartToGrid(grid: Map<string, GapPart[]>, part: GapPart): void {
  const r = CROW_GAP_NEIGHBOR_RADIUS;
  for (const gx of cellSpan(part.x - part.hw - r, part.x + part.hw + r, GAP_GRID)) {
    for (const gy of cellSpan(part.y - part.hd - r, part.y + part.hd + r, GAP_GRID)) {
      pushToCell(grid, `${gx},${gy}`, part);
    }
  }
}

/**
 * 1 マスの中で空き地かどうかを調べる位置（1 軸分。マスの端から半間隔ずつ内側）
 * @param g マスの番号
 * @returns 位置 [m]
 */
function gapPositions(g: number): number[] {
  const inset = CROW_GAP_STEP / 2;
  return evenPositions(g * GAP_GRID + inset, (g + 1) * GAP_GRID - inset, CROW_GAP_STEP);
}

/**
 * 点がビルの間の空き地か（建物から十分離れ、近くに 2 棟以上）
 * @param x X
 * @param y Y
 * @param parts 近くの衝突矩形
 * @returns 空き地なら true
 */
function isGapPoint(x: number, y: number, parts: readonly GapPart[]): boolean {
  const near = new Set<number>();
  for (const p of parts) {
    const d = Math.hypot(Math.max(0, Math.abs(x - p.x) - p.hw), Math.max(0, Math.abs(y - p.y) - p.hd));
    if (d < CROW_GAP_CLEARANCE) return false;
    if (d <= CROW_GAP_NEIGHBOR_RADIUS) near.add(p.building);
  }
  return near.size >= 2;
}

/**
 * ビルの間のある程度隙間がある地面（路地・空き地）の止まり場の候補（Phase 7 フィードバック）
 * @param buildings 建物
 * @param surfaces 車道・歩道の判定
 * @param groundAt 地面の高さ
 * @param area 置ける範囲（省略時はどこでも）
 * @returns 候補
 */
export function collectGapRoosts(
  buildings: readonly ProceduralBuildingDescriptor[],
  surfaces: CrowGapSurfaces,
  groundAt: (x: number, y: number) => number,
  area?: CrowRoostArea,
): CrowRoost[] {
  const grid = indexParts(buildings);
  const out: CrowRoost[] = [];
  /**
   * 点が候補になるか
   * @param x X
   * @param y Y
   * @param parts 近くの衝突矩形
   * @returns 候補なら true
   */
  const accepts = (x: number, y: number, parts: readonly GapPart[]): boolean =>
    (!area || (x >= area.minX && x <= area.maxX && y >= area.minY && y <= area.maxY)) &&
    !surfaces.isRoad(x, y) &&
    !surfaces.isSidewalk(x, y) &&
    isGapPoint(x, y, parts);
  for (const [key, parts] of grid) {
    const [gx, gy] = key.split(',').map(Number);
    for (const x of gapPositions(gx)) {
      for (const y of gapPositions(gy)) {
        if (!accepts(x, y, parts)) continue;
        const g = groundAt(x, y);
        out.push({ x, y, z: g + GAP_LIFT, groundZ: g });
      }
    }
  }
  return out;
}
