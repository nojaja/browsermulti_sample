import type { Bounds } from '../math/bounds';
import { insertIntoCells, packCellKey } from '../math/cellGrid';
import {
  buildDenseCellIndex,
  type CellRange,
  cellRangeOf,
  type DenseCellIndex,
  denseCellAt,
} from '../math/denseCellIndex';
import { segmentProjectionT } from '../math/scalar';
import { buildSurfaceKindGrid } from '../placement/proceduralStructures';
import { collectRetainingWalls } from '../placement/structures/RetainingWalls';
import { type MapProject, PLACEMENT_BLOCK_METERS, type RetainingWallDescriptor } from '../schema/mapSchema';
import { getRiverNetwork } from '../water/riverNetwork';
import { type GroundFootprint, getRoadFootprint } from './groundFootprint';
import type { ProceduralRoadMeshData } from './network/NetworkTypes';
import { type RoadProject, buildProjectRoadGeometry, isFullProject } from './projectRoads';
import { getProjectTerrainSurface } from './roadCorridor';
import { TriangleGridBuilder, triangleGridContains, triangleGridHeightAt } from './triangleGrid';
import type { ViaductBarrierSegment, ViaductPillarBox } from './viaductStructure';

/** 広場・公園タイルの地形からの嵩上げ高さ（歩道上面と同じ +0.12m） */
const PAD_SURFACE_ELEVATION = 0.12;

/**
 * 接地面（terrain_elevation_and_road_draping_spec §5.4）
 * 地上の車道・歩道は地形メッシュより少し上（車道 +0.05m・歩道 +0.12m）に貼られているため、
 * その上にいるエンティティの接地高さは地形ではなく描画している車道・歩道の上面にする。
 */

/** 高架・取付道路・橋の床版のうち、地上の路面とみなす地形からの高さの上限 [m]（これより高い床版は接地面にしない） */
export const WALK_SURFACE_MAX_LIFT = 5.0;

/** 地形の高さ参照 */
export interface WalkSurfaceTerrain {
  meshHeightAt(x: number, y: number): number;
}

/** 地上の路面の高さ参照 */
export interface WalkSurfaceIndex {
  /**
   * @param x ワールド X [m]
   * @param y ワールド Y [m]
   * @returns 地上の路面の最大高さ（路面の外なら null）
   */
  heightAt(x: number, y: number): number | null;
  /**
   * 地上の道路・歩道・道路脇の斜面の範囲か（描画でも地面を下げているので、地形より低くても路面の高さに立つ）
   * @param x ワールド X [m]
   * @param y ワールド Y [m]
   * @returns 範囲の中なら true
   */
  replacesTerrain?(x: number, y: number): boolean;
  /**
   * アクターの現在高さに応じた路面（地上および高架・取付道路の床版）の高さを返す
   * @param x ワールド X [m]
   * @param y ワールド Y [m]
   * @param actorZ アクターの現在 Z [m]
   * @returns 路面の高さ（該当なしなら null）
   */
  heightAtForZ?(x: number, y: number, actorZ: number): number | null;
  /**
   * 高架の壁高欄・橋脚との衝突判定（壁高欄はジャンプで上端を超えれば通過可能）
   * @param x ワールド X [m]
   * @param y ワールド Y [m]
   * @param actorZ アクターの現在 Z [m]
   * @param radius 当たり半径 [m]
   * @returns 衝突する場合 true
   */
  isViaductBlocked?(x: number, y: number, actorZ: number, radius: number): boolean;
  /**
   * ガードレールとの衝突判定（NPC のガードレールジャンプ判定に使う）
   * @param x ワールド X [m]
   * @param y ワールド Y [m]
   * @param actorZ アクターの現在 Z [m]
   * @param radius 当たり半径 [m]
   * @returns 衝突する場合 true
   */
  isGuardrailBlocked?(x: number, y: number, actorZ: number, radius: number): boolean;
  /**
   * 道路ギャップ擁壁との衝突判定（低い側から高い側への進入をブロックする）
   * @param x ワールド X [m]
   * @param y ワールド Y [m]
   * @param actorZ アクターの現在 Z [m]
   * @param radius 当たり半径 [m]
   * @returns 衝突する場合 true
   */
  isRetainingWallBlocked?(x: number, y: number, actorZ: number, radius: number): boolean;
  /**
   * 指定矩形範囲に近接する道路ギャップ擁壁を、出力先の先頭から書き出す（余った後ろの要素は前回のまま残る）
   * @param minX 最小 X
   * @param maxX 最大 X
   * @param minY 最小 Y
   * @param maxY 最大 Y
   * @param out 出力先（呼び出し側で使い回す）
   * @returns 書き出した数（空間の区切りをまたぐ擁壁は複数回含まれる）
   */
  writeRetainingWallsNear?(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    out: RetainingWallDescriptor[],
  ): number;
  /**
   * 指定矩形範囲に近接する高架の壁（壁高欄・防音壁・取付道路の側面の壁）を、出力先の先頭から書き出す
   * @param minX 最小 X
   * @param maxX 最大 X
   * @param minY 最小 Y
   * @param maxY 最大 Y
   * @param out 出力先（呼び出し側で使い回す）
   * @returns 書き出した数（空間の区切りをまたぐ壁は複数回含まれる）
   */
  writeViaductBarriersNear?(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    out: ViaductBarrierSegment[],
  ): number;
  /**
   * @param x ワールド X [m]
   * @param y ワールド Y [m]
   * @returns いずれかの路面三角形の内部なら true
   */
  contains?(x: number, y: number): boolean;
  viaductBarriers?: ViaductBarrierSegment[];
  viaductPillars?: ViaductPillarBox[];
  retainingWalls?: RetainingWallDescriptor[];
}

/**
 * 路面と地形から、実際に立つ高さを決める（道路の範囲では路面、それ以外では高い方）
 * @param walk 路面の高さ参照
 * @param x ワールド X
 * @param y ワールド Y
 * @param paved 路面の高さ（無ければ null）
 * @param ground 地形の高さ
 * @returns 立つ高さ
 */
export function standingHeight(
  walk: WalkSurfaceIndex,
  x: number,
  y: number,
  paved: number | null,
  ground: number,
): number {
  if (paved === null) return ground;
  return paved >= ground || walk.replacesTerrain?.(x, y) ? paved : ground;
}

/**
 * 三角形が地上の路面か（3 頂点とも地形から WALK_SURFACE_MAX_LIFT 以内）
 * @param v 頂点の並び
 * @param i 三角形の先頭インデックス
 * @param terrain 地形
 * @returns 地上の路面なら true
 */
function isGroundTriangle(v: Float32Array, i: number, terrain: WalkSurfaceTerrain): boolean {
  for (let k = 0; k < 9; k += 3) {
    if (v[i + k + 1] - terrain.meshHeightAt(v[i + k], v[i + k + 2]) > WALK_SURFACE_MAX_LIFT) return false;
  }
  return true;
}

/** 高架障害物の空間グリッド一辺 [m] */
const VIADUCT_GRID_METERS = 16;

/** 乗り越え不能な擁壁・段差の最小高さ差 [m]（MapCollisionQuery の段差閾値 0.65m と統一） */
const RETAINING_WALL_BLOCK_HEIGHT = 0.65;
/** 壁高欄を跳び越えられる、上端からの余裕 [m] */
const BARRIER_JUMP_CLEARANCE = 0.15;

/**
 * 点 (px, py) と線分上のパラメータ t の点との距離の2乗を返す
 * @param px 点 X
 * @param py 点 Y
 * @param x0 線分始点 X
 * @param y0 線分始点 Y
 * @param x1 線分終点 X
 * @param y1 線分終点 Y
 * @param t 線分上のパラメータ（0..1）
 * @returns 距離の2乗
 */
function segmentDistSqAt(px: number, py: number, x0: number, y0: number, x1: number, y1: number, t: number): number {
  const rx = px - (x0 + (x1 - x0) * t);
  const ry = py - (y0 + (y1 - y0) * t);
  return rx * rx + ry * ry;
}

/**
 * 点 (px, py) と線分 (x0, y0)-(x1, y1) の最短距離の2乗を返す
 * @param px 点 X
 * @param py 点 Y
 * @param x0 線分始点 X
 * @param y0 線分始点 Y
 * @param x1 線分終点 X
 * @param y1 線分終点 Y
 * @returns 最短距離の2乗
 */
function distPointToSegmentSq(px: number, py: number, x0: number, y0: number, x1: number, y1: number): number {
  return segmentDistSqAt(px, py, x0, y0, x1, y1, segmentProjectionT(px, py, x0, y0, x1, y1));
}

/**
 * 高架橋脚の空間グリッドを構築する
 * @param pillars 高架橋脚配列
 * @returns 空間グリッド
 */
function buildViaductPillarGrid(pillars: ViaductPillarBox[]): Map<number, ViaductPillarBox[]> {
  const grid = new Map<number, ViaductPillarBox[]>();
  for (const p of pillars) {
    const hw = p.w * 0.5 + 2;
    const hd = p.d * 0.5 + 2;
    const bounds = { minX: p.x - hw, minY: p.y - hd, maxX: p.x + hw, maxY: p.y + hd };
    insertIntoCells(grid, bounds, VIADUCT_GRID_METERS, p);
  }
  return grid;
}

/** 平面の線分 */
interface PlanSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** 線分を空間グリッドへ登録するときの外接範囲の余裕 [m] */
const SEGMENT_GRID_MARGIN = 2;

/**
 * 線分を空間グリッドへ登録するときの範囲（余裕込み）
 * @param s 線分
 * @returns 範囲
 */
function segmentGridBounds(s: PlanSegment): Bounds {
  return {
    minX: Math.min(s.x0, s.x1) - SEGMENT_GRID_MARGIN,
    minY: Math.min(s.y0, s.y1) - SEGMENT_GRID_MARGIN,
    maxX: Math.max(s.x0, s.x1) + SEGMENT_GRID_MARGIN,
    maxY: Math.max(s.y0, s.y1) + SEGMENT_GRID_MARGIN,
  };
}

/**
 * 線分配列の空間グリッドを構築する
 * @param items 線分要素配列
 * @returns 空間グリッド
 */
function buildSegmentGrid<T extends PlanSegment>(items: T[]): Map<number, T[]> {
  const grid = new Map<number, T[]>();
  for (const b of items) insertIntoCells(grid, segmentGridBounds(b), VIADUCT_GRID_METERS, b);
  return grid;
}

/**
 * セル内の高架橋脚と衝突しているか判定する
 * @param list セル内橋脚リスト
 * @param x X 座標
 * @param y Y 座標
 * @param actorZ アクター Z
 * @param radius 当たり半径
 * @returns 衝突する場合 true
 */
function hitsPillarList(
  list: ViaductPillarBox[] | undefined,
  x: number,
  y: number,
  actorZ: number,
  radius: number,
): boolean {
  if (!list) return false;
  for (const p of list) {
    if (
      actorZ >= p.zBottom - 0.5 &&
      actorZ < p.zTop &&
      Math.abs(x - p.x) < p.w * 0.5 + radius &&
      Math.abs(y - p.y) < p.d * 0.5 + radius
    ) {
      return true;
    }
  }
  return false;
}

/**
 * 高架の壁が、その高さにいるアクターの進路をふさぐか（壁高欄は上端の 15cm 下まで跳べば越えられる）
 * @param b 高架の壁
 * @param actorZ アクターの足元の高さ [m]
 * @returns ふさぐなら true
 */
export function isBarrierAtHeight(b: ViaductBarrierSegment, actorZ: number): boolean {
  // 路面の下をふさぐ壁は、坂の途中にいる長い車の先端が掛かっても当てない
  const clearance = b.underDeck ? RETAINING_WALL_BLOCK_HEIGHT : BARRIER_JUMP_CLEARANCE;
  return actorZ >= b.zBottom - 0.5 && actorZ < b.zTop - clearance;
}

/**
 * セル内の高架壁高欄と衝突しているか判定する
 * @param list セル内壁高欄リスト
 * @param x X 座標
 * @param y Y 座標
 * @param actorZ アクター Z
 * @param limitSq 許容距離の2乗
 * @returns 衝突する場合 true
 */
function hitsBarrierList(
  list: ViaductBarrierSegment[] | undefined,
  x: number,
  y: number,
  actorZ: number,
  limitSq: number,
): boolean {
  if (!list) return false;
  for (const b of list) {
    if (isBarrierAtHeight(b, actorZ) && distPointToSegmentSq(x, y, b.x0, b.y0, b.x1, b.y1) < limitSq) return true;
  }
  return false;
}

/** 擁壁 1 枚あたりの数値の数（x0, y0, x1, y1, 下端0, 下端1, 上端0, 上端1） */
const WALL_STRIDE = 8;

/** 擁壁の衝突判定用の空間格子（擁壁の数値を連続した Float64Array に詰めたもの） */
interface PackedWallGrid {
  /** セル → 擁壁番号の空間インデックス */
  index: DenseCellIndex;
  /** 擁壁ごとの数値（WALL_STRIDE 個ずつ） */
  data: Float64Array;
}

/**
 * 擁壁配列から衝突判定用の空間格子を作る（セル範囲は buildSegmentGrid と同じ式）
 * @param walls 擁壁配列
 * @returns 空間格子
 */
function buildPackedWallGrid(walls: RetainingWallDescriptor[]): PackedWallGrid {
  const data = walls.flatMap((w) => [
    w.x0,
    w.y0,
    w.x1,
    w.y1,
    w.zBottom,
    w.zBottom1 ?? w.zBottom,
    w.zTop,
    w.zTop1 ?? w.zTop,
  ]);
  const ranges: CellRange[] = walls.map((w) => cellRangeOf(segmentGridBounds(w), VIADUCT_GRID_METERS));
  return { index: buildDenseCellIndex(ranges), data: Float64Array.from(data) };
}

/**
 * data[o..] の擁壁 1 枚に衝突しているか判定する。
 * 下端・上端は端点間を線形補間する。大半の擁壁は高さだけで外れるので、線分との距離より先に両端の高さで大まかに除く。
 * @param d 擁壁の数値配列
 * @param o 擁壁の先頭オフセット
 * @param x X 座標
 * @param y Y 座標
 * @param actorZ アクター Z
 * @param limitSq 許容距離の2乗
 * @returns 衝突する場合 true
 */
function hitsPackedWall(d: Float64Array, o: number, x: number, y: number, actorZ: number, limitSq: number): boolean {
  if (actorZ < Math.min(d[o + 4], d[o + 5]) - 1 || actorZ >= Math.max(d[o + 6], d[o + 7])) return false;
  const t = segmentProjectionT(x, y, d[o], d[o + 1], d[o + 2], d[o + 3]);
  if (segmentDistSqAt(x, y, d[o], d[o + 1], d[o + 2], d[o + 3], t) >= limitSq) return false;
  const zb = d[o + 4] + (d[o + 5] - d[o + 4]) * t;
  const zt = d[o + 6] + (d[o + 7] - d[o + 6]) * t;
  return actorZ >= zb - 0.5 && zt > actorZ + RETAINING_WALL_BLOCK_HEIGHT;
}

/**
 * (x, y) のセルにある道路ギャップ擁壁と衝突しているか判定する
 * @param grid 擁壁の空間格子
 * @param x X 座標
 * @param y Y 座標
 * @param actorZ アクター Z
 * @param limitSq 許容距離の2乗
 * @returns 衝突する場合 true
 */
function hitsRetainingWallGrid(grid: PackedWallGrid, x: number, y: number, actorZ: number, limitSq: number): boolean {
  const { index, data } = grid;
  const cell = denseCellAt(index, Math.floor(x / VIADUCT_GRID_METERS), Math.floor(y / VIADUCT_GRID_METERS));
  const end = index.cellEnd[cell];
  for (let k = index.cellStart[cell]; k !== end; k++) {
    if (hitsPackedWall(data, index.cellItems[k] * WALL_STRIDE, x, y, actorZ, limitSq)) return true;
  }
  return false;
}

/**
 * 矩形範囲に掛かる空間グリッドのマスの壁を、出力先の先頭から順に書き出す
 * 車両ごとに毎ティック呼ばれるため、配列を作らず呼び出し側の配列を使い回す（余った後ろの要素は前回のまま残る）。
 * @param grid 壁の空間グリッド
 * @param minX 最小 X
 * @param maxX 最大 X
 * @param minY 最小 Y
 * @param maxY 最大 Y
 * @param out 出力先
 * @returns 書き出した数（マスをまたぐ壁は複数回数える）
 */
function writeSegmentsInRect<T extends PlanSegment>(
  grid: Map<number, T[]>,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  out: T[],
): number {
  const gx0 = Math.floor(minX / VIADUCT_GRID_METERS);
  const gy0 = Math.floor(minY / VIADUCT_GRID_METERS);
  // 走査はセル数（幅）で数える。座標が ±Infinity でも幅が NaN になって回らず、終わらないループにならない
  const spanX = Math.floor(maxX / VIADUCT_GRID_METERS) - gx0;
  const spanY = Math.floor(maxY / VIADUCT_GRID_METERS) - gy0;
  let count = 0;
  for (let dy = 0; dy <= spanY; dy++) {
    for (let dx = 0; dx <= spanX; dx++) {
      const list = grid.get(packCellKey(gx0 + dx, gy0 + dy));
      if (!list) continue;
      for (const wall of list) out[count++] = wall;
    }
  }
  return count;
}

/**
 * 描画用の三角形頂点（x, 高さ, y）から地上および高架路面の高さ参照を作る。
 * 生成時に一度だけ空間格子へ登録し、以後は読み取り専用（冪等）。
 * @param layers 三角形頂点の配列（車道・歩道）
 * @param terrain 地形
 * @param barriers 高架壁高欄セグメント
 * @param pillars 高架橋脚矩形
 * @param padHeightAt 広場・公園タイル等のパッド上面高さ参照関数
 * @param retainingWalls 道路ギャップ擁壁配列
 * @param onGround layers ごとの、三角形が地上の道路の路面なら 1 の並び（地形からの高さによらず接地面にする）
 * @param guardrails ガードレール専用の当たり判定壁配列（NPC のガードレールジャンプ判定に使う）
 * @returns 路面の高さ参照
 */
export function buildWalkSurfaceIndex(
  layers: Float32Array[],
  terrain: WalkSurfaceTerrain,
  barriers: ViaductBarrierSegment[] = [],
  pillars: ViaductPillarBox[] = [],
  padHeightAt?: (x: number, y: number) => number | null,
  retainingWalls: RetainingWallDescriptor[] = [],
  onGround: ReadonlyArray<Uint8Array> = [],
  guardrails: ViaductBarrierSegment[] = [],
): Required<WalkSurfaceIndex> {
  const roadBuilder = new TriangleGridBuilder();
  const groundBuilder = new TriangleGridBuilder();
  const elevatedBuilder = new TriangleGridBuilder();
  /**
   * 三角形を登録する先を選ぶ
   * @param n 層の番号
   * @param i 三角形の先頭
   * @returns 登録先（地上の道路・地面に近い床版・高架）
   */
  const builderFor = (n: number, i: number): TriangleGridBuilder => {
    if (onGround[n]?.[i / 9] === 1) return roadBuilder;
    return isGroundTriangle(layers[n], i, terrain) ? groundBuilder : elevatedBuilder;
  };
  for (const [n, v] of layers.entries()) {
    for (let i = 0; i + 9 <= v.length; i += 9) builderFor(n, i).add(v, i);
  }
  const roadCells = roadBuilder.build();
  const cells = groundBuilder.build();
  const elevatedCells = elevatedBuilder.build();
  const pillarGrid = buildViaductPillarGrid(pillars);
  const barrierGrid = buildSegmentGrid(barriers);
  const guardrailGrid = buildSegmentGrid(guardrails);
  const retainingWallGrid = buildSegmentGrid(retainingWalls);
  const packedWallGrid = buildPackedWallGrid(retainingWalls);
  /**
   * 地上の接地面の高さを返す（地上の道路の範囲では広場・公園パッドを下げて描くので、道路の面を優先する）
   * @param x X 座標
   * @param y Y 座標
   * @returns 地上接地面高さ（該当なしなら null）
   */
  const resolveGroundHeight = (x: number, y: number): number | null => {
    const base = triangleGridHeightAt(roadCells, x, y) ?? padHeightAt?.(x, y) ?? null;
    const slabH = triangleGridHeightAt(cells, x, y);
    if (slabH === null || base === null) return base ?? slabH;
    return Math.max(base, slabH);
  };
  return {
    viaductBarriers: barriers,
    viaductPillars: pillars,
    retainingWalls,
    /**
     * 指定座標における地上路面の高さを返す
     * @param x X 座標
     * @param y Y 座標
     * @returns 路面の高さ（該当なしなら null）
     */
    heightAt(x: number, y: number): number | null {
      return resolveGroundHeight(x, y);
    },
    /**
     * 地上の道路の範囲か
     * @param x X 座標
     * @param y Y 座標
     * @returns 範囲の中なら true
     */
    replacesTerrain(x: number, y: number): boolean {
      return triangleGridContains(roadCells, x, y);
    },
    /**
     * アクターの高さに応じて地上または高架・取付道路の路面高さを返す
     * @param x X 座標
     * @param y Y 座標
     * @param actorZ アクターの現在 Z
     * @returns 路面の高さ（該当なしなら null）
     */
    heightAtForZ(x: number, y: number, actorZ: number): number | null {
      const groundH = resolveGroundHeight(x, y);
      const elevH = triangleGridHeightAt(elevatedCells, x, y, actorZ + 1.5);
      if (elevH !== null && (groundH === null || elevH > groundH)) return elevH;
      return groundH;
    },
    /**
     * 高架の壁高欄・橋脚との衝突を判定する
     * @param x X 座標
     * @param y Y 座標
     * @param actorZ アクターの現在 Z
     * @param radius 当たり半径
     * @returns 衝突する場合 true
     */
    isViaductBlocked(x: number, y: number, actorZ: number, radius: number): boolean {
      const key = packCellKey(Math.floor(x / VIADUCT_GRID_METERS), Math.floor(y / VIADUCT_GRID_METERS));
      const limit = radius + 0.18;
      return (
        hitsPillarList(pillarGrid.get(key), x, y, actorZ, radius) ||
        hitsBarrierList(barrierGrid.get(key), x, y, actorZ, limit * limit)
      );
    },
    /**
     * ガードレールに衝突するか判定する（NPC のガードレールジャンプ判定用）
     * @param x X 座標
     * @param y Y 座標
     * @param actorZ アクターの現在 Z
     * @param radius 当たり半径
     * @returns 衝突する場合 true
     */
    isGuardrailBlocked(x: number, y: number, actorZ: number, radius: number): boolean {
      const key = packCellKey(Math.floor(x / VIADUCT_GRID_METERS), Math.floor(y / VIADUCT_GRID_METERS));
      const limit = radius + 0.18;
      return hitsBarrierList(guardrailGrid.get(key), x, y, actorZ, limit * limit);
    },
    /**
     * 道路ギャップ擁壁との衝突を判定する
     * @param x X 座標
     * @param y Y 座標
     * @param actorZ アクターの現在 Z
     * @param radius 当たり半径
     * @returns 衝突する場合 true
     */
    isRetainingWallBlocked(x: number, y: number, actorZ: number, radius: number): boolean {
      const limit = radius + 0.15;
      return hitsRetainingWallGrid(packedWallGrid, x, y, actorZ, limit * limit);
    },
    /**
     * 指定矩形範囲に近接する道路ギャップ擁壁を書き出す
     * @param minX 最小 X
     * @param maxX 最大 X
     * @param minY 最小 Y
     * @param maxY 最大 Y
     * @param out 出力先
     * @returns 書き出した数
     */
    writeRetainingWallsNear(
      minX: number,
      maxX: number,
      minY: number,
      maxY: number,
      out: RetainingWallDescriptor[],
    ): number {
      return writeSegmentsInRect(retainingWallGrid, minX, maxX, minY, maxY, out);
    },
    /**
     * 指定矩形範囲に近接する高架の壁を書き出す
     * @param minX 最小 X
     * @param maxX 最大 X
     * @param minY 最小 Y
     * @param maxY 最大 Y
     * @param out 出力先
     * @returns 書き出した数
     */
    writeViaductBarriersNear(
      minX: number,
      maxX: number,
      minY: number,
      maxY: number,
      out: ViaductBarrierSegment[],
    ): number {
      return writeSegmentsInRect(barrierGrid, minX, maxX, minY, maxY, out);
    },
    /**
     * 指定座標がいずれかの路面三角形に含まれるか（早期終了版）
     * @param x X 座標
     * @param y Y 座標
     * @returns 路面内なら true
     */
    contains(x: number, y: number): boolean {
      return triangleGridContains(roadCells, x, y) || triangleGridContains(cells, x, y);
    },
  };
}

/**
 * 地表の種別が、歩道と同じ高さに嵩上げする広場・公園か
 * @param role 地表の種別
 * @returns 広場・公園なら true
 */
function isPadRole(role: string | undefined): boolean {
  return role === 'plaza' || role === 'park';
}

/** 車輪が接している路面の種類 */
export type WheelSurface = 'road' | 'sidewalk' | 'park' | 'rail';

export type WalkProject = RoadProject;

/** 地上の車道・歩道の範囲（歩行者が車道か歩道かを見分ける。npc_vehicle_ai_spec.md §7.6） */
export interface RoadSurfaceQuery {
  /** 車両の接地高さで地上と高架を区別した路面。範囲外は null */
  wheelSurfaceAt?(x: number, y: number, z: number): WheelSurface | null;
  /** 車道（歩道に重ならない車道・交差点舗装）か */
  isRoad(x: number, y: number): boolean;
  /** 歩道か */
  isSidewalk(x: number, y: number): boolean;
  /**
   * 歩道メッシュの上面高さを返す（歩道外なら null）
   * @param x X 座標
   * @param y Y 座標
   * @returns 歩道上面の標高 [m] または null
   */
  sidewalkHeightAt?(x: number, y: number): number | null;
}

interface CacheEntry {
  terrainCells: MapProject['terrainCells'];
  chunksX: number;
  nodes: MapProject['nodes'];
  edges: MapProject['edges'];
  tileRoles?: MapProject['tileRoles'];
  index: WalkSurfaceIndex;
  surfaces: RoadSurfaceQuery;
  footprint: GroundFootprint;
}
const cache = new WeakMap<object, CacheEntry>();

/**
 * プロジェクトの地上の路面（描画と同じ車道・歩道の三角形）の高さ参照をキャッシュ付きで返す。
 * 同じプロジェクトオブジェクトでも、地形セル・ノード・エッジの配列が差し替わっていれば作り直す。
 * @param project プロジェクト（terrainCells が空でないこと）
 * @returns 路面の高さ参照
 */
export function getProjectWalkSurface(project: WalkProject): WalkSurfaceIndex {
  return projectSurfaces(project).index;
}

/**
 * プロジェクトの地上の車道・歩道の範囲（描画と同じ三角形。キャッシュ付き）
 * タイルマップは 4m 格子で歩道（幅 2.5m〜）を表せないため、歩行者の車道・歩道の判定はこちらを使う。
 * @param project プロジェクト（terrainCells が空でないこと）
 * @returns 車道・歩道の範囲
 */
export function getProjectRoadSurfaces(project: WalkProject): RoadSurfaceQuery {
  return projectSurfaces(project).surfaces;
}

/**
 * プロジェクトの地上の道路・歩道・道路脇の斜面が覆う範囲（キャッシュ付き）
 * @param project プロジェクト（terrainCells が空でないこと）
 * @returns 覆う範囲
 */
export function getProjectRoadFootprint(project: WalkProject): GroundFootprint {
  return projectSurfaces(project).footprint;
}

/**
 * 配置ブロックを接地高さと路面判定で共有する。川にはパッドを置かない。
 * @param project マップ
 * @returns 位置から公園・広場などの種別を引く関数
 */
function createPadKindAt(project: WalkProject) {
  const kinds = isFullProject(project) ? buildSurfaceKindGrid(project) : null;
  const river = getRiverNetwork(project.nodes, project.edges);
  return (x: number, y: number) => {
    const bx = Math.floor(x / PLACEMENT_BLOCK_METERS);
    const by = Math.floor(y / PLACEMENT_BLOCK_METERS);
    if (river?.contains(x, y)) return undefined;
    return kinds ? kinds[by]?.[bx] : project.tileRoles?.[`${bx},${by}`];
  };
}

/**
 * 道床の三角形だけを抽出し、車輪と同じ高さの描画面を調べる。
 * @param mesh 車道と道床を含む描画メッシュ
 * @param road 車道の高さ
 * @param sidewalk 歩道の高さ
 * @param pad 広場と公園の種別
 * @returns 接地面の種別を返す関数
 */
function createWheelSurfaceQuery(
  mesh: ProceduralRoadMeshData,
  road: Required<WalkSurfaceIndex>,
  sidewalk: Required<WalkSurfaceIndex>,
  pad: ReturnType<typeof createPadKindAt>,
): NonNullable<RoadSurfaceQuery['wheelSurfaceAt']> {
  const builder = new TriangleGridBuilder();
  for (const [start, end] of mesh.railBedRanges ?? []) {
    for (let i = start; i < end; i += 9) builder.add(mesh.layer1RoadVertices, i);
  }
  const rail = builder.build();
  return (x, y, z) => {
    const bed = triangleGridHeightAt(rail, x, y, z + 0.01);
    if (bed !== null && bed >= z - 0.01) return 'rail';
    const walk = sidewalk.heightAtForZ(x, y, z);
    if (walk !== null && Math.abs(walk - z) < 0.01) return 'sidewalk';
    const asphalt = road.heightAtForZ(x, y, z);
    if (asphalt !== null && Math.abs(asphalt - z) < 0.01) return 'road';
    const kind = pad(x, y);
    if (kind === 'park') return 'park';
    return kind === 'plaza' ? 'sidewalk' : null;
  };
}

/**
 * プロジェクトの接地面・車道・歩道（キャッシュ付き。地形セル・ノード・エッジが差し替わったら作り直す）
 * @param project プロジェクト
 * @returns キャッシュ
 */
function projectSurfaces(project: WalkProject): CacheEntry {
  const hit = cache.get(project);
  if (
    hit &&
    hit.terrainCells === project.terrainCells &&
    hit.chunksX === project.spec.chunksX &&
    hit.nodes === project.nodes &&
    hit.edges === project.edges &&
    hit.tileRoles === project.tileRoles
  ) {
    return hit;
  }
  const terrain = getProjectTerrainSurface(project);
  const road = buildProjectRoadGeometry(project, terrain);
  const pad = createPadKindAt(project);
  const index = buildWalkSurfaceIndex(
    [road.layer1RoadVertices, road.layer1SidewalkVertices, road.roadsideSlopeVertices],
    terrain,
    [...road.viaductBarriers, ...road.guardrailBarriers],
    road.viaductPillars,
    (x, y) => (isPadRole(pad(x, y)) ? terrain.meshHeightAt(x, y) + PAD_SURFACE_ELEVATION : null),
    [
      ...road.retainingWalls,
      ...(road.riverBankWalls ?? []),
      ...(isFullProject(project) ? collectRetainingWalls(project, terrain) : []),
    ],
    [
      road.layer1RoadOnGround,
      road.layer1SidewalkOnGround,
      new Uint8Array(road.roadsideSlopeVertices.length / 9).fill(1),
    ],
    road.guardrailBarriers,
  );
  /**
   * 1 つの層だけの範囲（壁などの当たり判定は持たない）
   * @param verts 三角形頂点
   * @param onGround 三角形が地上の道路の路面なら 1 の並び
   * @returns 路面の高さ参照
   */
  const layerIndex = (verts: Float32Array, onGround: Uint8Array): Required<WalkSurfaceIndex> =>
    buildWalkSurfaceIndex([verts], terrain, [], [], undefined, [], [onGround]);
  const roadOnly = layerIndex(road.layer1RoadVertices, road.layer1RoadOnGround);
  const sidewalk = layerIndex(road.layer1SidewalkVertices, road.layer1SidewalkOnGround);
  const surfaces: RoadSurfaceQuery = {
    wheelSurfaceAt: createWheelSurfaceQuery(road, roadOnly, sidewalk, pad),
    /**
     * 指定座標が歩道に重ならない車道かどうかを判定する
     * @param x X 座標
     * @param y Y 座標
     * @returns 車道なら true
     */
    isRoad: (x, y) => roadOnly.contains(x, y) && !sidewalk.contains(x, y),
    /**
     * 指定座標が歩道かどうかを判定する
     * @param x X 座標
     * @param y Y 座標
     * @returns 歩道なら true
     */
    isSidewalk: (x, y) => sidewalk.contains(x, y),
    /**
     * 指定座標の歩道メッシュ上面高さを返す
     * @param x X 座標
     * @param y Y 座標
     * @returns 歩道上面の標高 [m]（歩道外なら null）
     */
    sidewalkHeightAt: (x, y) => sidewalk.heightAt(x, y),
  };
  const entry = {
    terrainCells: project.terrainCells,
    chunksX: project.spec.chunksX,
    nodes: project.nodes,
    edges: project.edges,
    tileRoles: project.tileRoles,
    index,
    surfaces,
    footprint: getRoadFootprint(road),
  };
  cache.set(project, entry);
  return entry;
}
