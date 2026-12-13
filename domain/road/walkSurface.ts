import { buildSurfaceKindGrid } from '../placement/proceduralStructures';
import { type MapProject, PLACEMENT_BLOCK_METERS, type RetainingWallDescriptor } from '../schema/mapSchema';
import { getProjectTerrainSurface } from './roadCorridor';
import { buildRoadNetworkGeometry } from './roadNetwork';
import type { ViaductBarrierSegment, ViaductPillarBox } from './viaductStructure';

/** 広場・公園タイルの地形からの嵩上げ高さ（歩道上面と同じ +0.12m） */
const PAD_SURFACE_ELEVATION = 0.12;

/**
 * 接地面（terrain_elevation_and_road_draping_spec §5.4）
 * 地上の車道・歩道は地形メッシュより少し上（車道 +0.05m・歩道 +0.12m）に貼られているため、
 * その上にいるエンティティの接地高さは地形ではなく描画している車道・歩道の上面にする。
 */

/** 地上の路面とみなす地形からの高さの上限 [m]（これより高い高架の床版などは接地面にしない） */
export const WALK_SURFACE_MAX_LIFT = 5.0;
/** 三角形の空間格子の一辺 [m] */
const GRID_METERS = 4;
/** 三角形の内外判定の許容誤差（隣接三角形の継ぎ目で抜けないように） */
const EDGE_EPSILON = 1e-6;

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
   * 道路ギャップ擁壁との衝突判定（低い側から高い側への進入をブロックする）
   * @param x ワールド X [m]
   * @param y ワールド Y [m]
   * @param actorZ アクターの現在 Z [m]
   * @param radius 当たり半径 [m]
   * @returns 衝突する場合 true
   */
  isRetainingWallBlocked?(x: number, y: number, actorZ: number, radius: number): boolean;
  /**
   * 指定矩形範囲に近接する道路ギャップ擁壁を取得する
   * @param minX 最小 X
   * @param maxX 最大 X
   * @param minY 最小 Y
   * @param maxY 最大 Y
   * @returns 近接する擁壁配列
   */
  getRetainingWallsNear?(minX: number, maxX: number, minY: number, maxY: number): RetainingWallDescriptor[];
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
 * 三角形 1 枚の (x, y) での高さ（三角形の外なら null）
 * @param v 頂点 (x, 高さ, y) の並び
 * @param i 三角形の先頭インデックス
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 高さ
 */
function triangleHeightAt(v: Float32Array, i: number, x: number, y: number): number | null {
  const ax = v[i];
  const ay = v[i + 2];
  const bx = v[i + 3];
  const by = v[i + 5];
  const cx = v[i + 6];
  const cy = v[i + 8];
  const dx = x - cx;
  const dy = y - cy;
  const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
  if (Math.abs(d) < 1e-12) return null;
  const invD = 1 / d;
  const l1 = ((by - cy) * dx + (cx - bx) * dy) * invD;
  if (l1 < -EDGE_EPSILON) return null;
  const l2 = ((cy - ay) * dx + (ax - cx) * dy) * invD;
  if (l2 < -EDGE_EPSILON) return null;
  const l3 = 1 - l1 - l2;
  if (l3 < -EDGE_EPSILON) return null;
  return l1 * v[i + 1] + l2 * v[i + 4] + l3 * v[i + 7];
}

/**
 * 三角形 1 枚に (x, y) が含まれるか高速判定する（高さ補間を省略）
 * @param v 頂点 (x, 高さ, y) の並び
 * @param i 三角形の先頭インデックス
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 含まれる場合 true
 */
function triangleContains(v: Float32Array, i: number, x: number, y: number): boolean {
  const ax = v[i];
  const ay = v[i + 2];
  const bx = v[i + 3];
  const by = v[i + 5];
  const cx = v[i + 6];
  const cy = v[i + 8];
  const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
  if (Math.abs(d) < 1e-12) return false;
  const invD = 1 / d;
  const dx = x - cx;
  const dy = y - cy;
  const l1 = ((by - cy) * dx + (cx - bx) * dy) * invD;
  if (l1 < -EDGE_EPSILON) return false;
  const l2 = ((cy - ay) * dx + (ax - cx) * dy) * invD;
  if (l2 < -EDGE_EPSILON) return false;
  return 1 - l1 - l2 >= -EDGE_EPSILON;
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

/**
 * 空間格子座標を単一整数キーへエンコードする（文字列アロケーション回避）
 * @param gx 格子 X インデックス
 * @param gy 格子 Y インデックス
 * @returns エンコードされた整数キー
 */
function gridKey(gx: number, gy: number): number {
  return (gx + 32768) * 65536 + (gy + 32768);
}

/** 高架障害物の空間グリッド一辺 [m] */
const VIADUCT_GRID_METERS = 16;

/**
 * 三角形1つを該当する空間格子セルへフラット形式 [layerIdx, offset] で登録する
 * @param cells 空間格子マップ
 * @param layerIdx レイヤー配列インデックス
 * @param v 頂点配列
 * @param i 三角形の開始インデックス
 */
function registerTriangleToCells(cells: Map<number, number[]>, layerIdx: number, v: Float32Array, i: number): void {
  const gx0 = Math.floor(Math.min(v[i], v[i + 3], v[i + 6]) / GRID_METERS);
  const gx1 = Math.floor(Math.max(v[i], v[i + 3], v[i + 6]) / GRID_METERS);
  const gy0 = Math.floor(Math.min(v[i + 2], v[i + 5], v[i + 8]) / GRID_METERS);
  const gy1 = Math.floor(Math.max(v[i + 2], v[i + 5], v[i + 8]) / GRID_METERS);
  for (let gy = gy0; gy <= gy1; gy++) {
    for (let gx = gx0; gx <= gx1; gx++) {
      const key = gridKey(gx, gy);
      const list = cells.get(key);
      if (list) list.push(layerIdx, i);
      else cells.set(key, [layerIdx, i]);
    }
  }
}

/** 乗り越え不能な擁壁・段差の最小高さ差 [m]（MapCollisionQuery の段差閾値 0.65m と統一） */
const RETAINING_WALL_BLOCK_HEIGHT = 0.65;

/**
 * 点 (px, py) から線分 (x0, y0)-(x1, y1) への最寄りパラメータ t と距離2乗を返す
 * @param px 点 X
 * @param py 点 Y
 * @param x0 線分始点 X
 * @param y0 線分始点 Y
 * @param x1 線分終点 X
 * @param y1 線分終点 Y
 * @returns パラメータ t (0..1) と距離2乗
 */
function closestOnSegment(
  px: number,
  py: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): { t: number; distSq: number } {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-8) {
    const ex = px - x0;
    const ey = py - y0;
    return { t: 0, distSq: ex * ex + ey * ey };
  }
  const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / lenSq));
  const rx = px - (x0 + dx * t);
  const ry = py - (y0 + dy * t);
  return { t, distSq: rx * rx + ry * ry };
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
  return closestOnSegment(px, py, x0, y0, x1, y1).distSq;
}

/**
 * 空間格子から指定座標の最大高さを検索する
 * @param layers レイヤー頂点配列リスト
 * @param cells 空間格子
 * @param x X 座標
 * @param y Y 座標
 * @param maxHeight 許容する上限高さ
 * @returns 最大高さ（該当なしなら null）
 */
function queryCellHeight(
  layers: Float32Array[],
  cells: Map<number, number[]>,
  x: number,
  y: number,
  maxHeight = Infinity,
): number | null {
  const list = cells.get(gridKey(Math.floor(x / GRID_METERS), Math.floor(y / GRID_METERS)));
  if (!list) return null;
  let best: number | null = null;
  for (let k = 0; k < list.length; k += 2) {
    const h = triangleHeightAt(layers[list[k]], list[k + 1], x, y);
    if (h !== null && h <= maxHeight && (best === null || h > best)) best = h;
  }
  return best;
}

/**
 * 矩形範囲を指定空間グリッドへインデックス登録する
 * @param grid 空間グリッド
 * @param minX 最小 X
 * @param maxX 最大 X
 * @param minY 最小 Y
 * @param maxY 最大 Y
 * @param item 登録要素
 */
function insertRectToViaductGrid<T>(
  grid: Map<number, T[]>,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  item: T,
): void {
  const gx0 = Math.floor(minX / VIADUCT_GRID_METERS);
  const gx1 = Math.floor(maxX / VIADUCT_GRID_METERS);
  const gy0 = Math.floor(minY / VIADUCT_GRID_METERS);
  const gy1 = Math.floor(maxY / VIADUCT_GRID_METERS);
  for (let gy = gy0; gy <= gy1; gy++) {
    for (let gx = gx0; gx <= gx1; gx++) {
      const key = gridKey(gx, gy);
      const list = grid.get(key);
      if (list) list.push(item);
      else grid.set(key, [item]);
    }
  }
}

/**
 * 高架橋脚の空間グリッドを構築する
 * @param pillars 高架橋脚配列
 * @returns 空間グリッド（空なら null）
 */
function buildViaductPillarGrid(pillars: ViaductPillarBox[]): Map<number, ViaductPillarBox[]> | null {
  if (pillars.length === 0) return null;
  const grid = new Map<number, ViaductPillarBox[]>();
  for (const p of pillars) {
    const hw = p.w * 0.5 + 2;
    const hd = p.d * 0.5 + 2;
    insertRectToViaductGrid(grid, p.x - hw, p.x + hw, p.y - hd, p.y + hd, p);
  }
  return grid;
}

/**
 * 線分配列の空間グリッドを構築する
 * @param items 線分要素配列
 * @returns 空間グリッド（空なら null）
 */
function buildSegmentGrid<T extends { x0: number; y0: number; x1: number; y1: number }>(
  items: T[],
): Map<number, T[]> | null {
  if (items.length === 0) return null;
  const grid = new Map<number, T[]>();
  for (const b of items) {
    const minX = Math.min(b.x0, b.x1) - 2;
    const maxX = Math.max(b.x0, b.x1) + 2;
    const minY = Math.min(b.y0, b.y1) - 2;
    const maxY = Math.max(b.y0, b.y1) + 2;
    insertRectToViaductGrid(grid, minX, maxX, minY, maxY, b);
  }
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
    if (actorZ >= b.zBottom - 0.5 && actorZ < b.zTop - 0.15 && distPointToSegmentSq(x, y, b.x0, b.y0, b.x1, b.y1) < limitSq) {
      return true;
    }
  }
  return false;
}

/**
 * セル内の道路ギャップ擁壁と衝突しているか判定する
 * @param list セル内擁壁リスト
 * @param x X 座標
 * @param y Y 座標
 * @param actorZ アクター Z
 * @param limitSq 許容距離の2乗
 * @returns 衝突する場合 true
 */
function hitsRetainingWallList(
  list: RetainingWallDescriptor[] | undefined,
  x: number,
  y: number,
  actorZ: number,
  limitSq: number,
): boolean {
  if (!list) return false;
  for (const w of list) {
    const { t, distSq } = closestOnSegment(x, y, w.x0, w.y0, w.x1, w.y1);
    if (distSq >= limitSq) continue;
    const zb = w.zBottom + ((w.zBottom1 ?? w.zBottom) - w.zBottom) * t;
    const zt = w.zTop + ((w.zTop1 ?? w.zTop) - w.zTop) * t;
    if (actorZ >= zb - 0.5 && zt > actorZ + RETAINING_WALL_BLOCK_HEIGHT) {
      return true;
    }
  }
  return false;
}

/**
 * 矩形範囲内の空間グリッドセルから重複なしで擁壁リストを収集する
 * @param grid 擁壁空間グリッド
 * @param minX 最小 X
 * @param maxX 最大 X
 * @param minY 最小 Y
 * @param maxY 最大 Y
 * @returns 重複排除された擁壁配列
 */
function collectRetainingWallsInRect(
  grid: Map<number, RetainingWallDescriptor[]> | null,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): RetainingWallDescriptor[] {
  if (!grid) return [];
  const gx0 = Math.floor(minX / VIADUCT_GRID_METERS);
  const gx1 = Math.floor(maxX / VIADUCT_GRID_METERS);
  const gy0 = Math.floor(minY / VIADUCT_GRID_METERS);
  const gy1 = Math.floor(maxY / VIADUCT_GRID_METERS);
  const seen = new Set<RetainingWallDescriptor>();
  for (let gy = gy0; gy <= gy1; gy++) {
    for (let gx = gx0; gx <= gx1; gx++) {
      const list = grid.get(gridKey(gx, gy));
      if (!list) continue;
      for (const w of list) seen.add(w);
    }
  }
  return Array.from(seen);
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
 * @returns 路面の高さ参照
 */
export function buildWalkSurfaceIndex(
  layers: Float32Array[],
  terrain: WalkSurfaceTerrain,
  barriers: ViaductBarrierSegment[] = [],
  pillars: ViaductPillarBox[] = [],
  padHeightAt?: (x: number, y: number) => number | null,
  retainingWalls: RetainingWallDescriptor[] = [],
): WalkSurfaceIndex {
  const cells = new Map<number, number[]>();
  const elevatedCells = new Map<number, number[]>();
  for (let layerIdx = 0; layerIdx < layers.length; layerIdx++) {
    const v = layers[layerIdx];
    for (let i = 0; i + 9 <= v.length; i += 9) {
      if (isGroundTriangle(v, i, terrain)) {
        registerTriangleToCells(cells, layerIdx, v, i);
      } else {
        registerTriangleToCells(elevatedCells, layerIdx, v, i);
      }
    }
  }
  const pillarGrid = buildViaductPillarGrid(pillars);
  const barrierGrid = buildSegmentGrid(barriers);
  const retainingWallGrid = buildSegmentGrid(retainingWalls);
  /**
   * 路面と広場・公園パッドの高い方の高さを返す
   * @param x X 座標
   * @param y Y 座標
   * @returns 地上接地面高さ（該当なしなら null）
   */
  const resolveGroundHeight = (x: number, y: number): number | null => {
    const roadH = queryCellHeight(layers, cells, x, y);
    const padH = padHeightAt ? padHeightAt(x, y) : null;
    if (roadH === null) return padH;
    if (padH === null) return roadH;
    return Math.max(roadH, padH);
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
     * アクターの高さに応じて地上または高架・取付道路の路面高さを返す
     * @param x X 座標
     * @param y Y 座標
     * @param actorZ アクターの現在 Z
     * @returns 路面の高さ（該当なしなら null）
     */
    heightAtForZ(x: number, y: number, actorZ: number): number | null {
      const groundH = resolveGroundHeight(x, y);
      const elevH = queryCellHeight(layers, elevatedCells, x, y, actorZ + 1.5);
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
      if (!pillarGrid && !barrierGrid) return false;
      const key = gridKey(Math.floor(x / VIADUCT_GRID_METERS), Math.floor(y / VIADUCT_GRID_METERS));
      if (pillarGrid && hitsPillarList(pillarGrid.get(key), x, y, actorZ, radius)) {
        return true;
      }
      if (barrierGrid) {
        const limit = radius + 0.18;
        if (hitsBarrierList(barrierGrid.get(key), x, y, actorZ, limit * limit)) {
          return true;
        }
      }
      return false;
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
      if (!retainingWallGrid) return false;
      const key = gridKey(Math.floor(x / VIADUCT_GRID_METERS), Math.floor(y / VIADUCT_GRID_METERS));
      const limit = radius + 0.15;
      return hitsRetainingWallList(retainingWallGrid.get(key), x, y, actorZ, limit * limit);
    },
    /**
     * 指定矩形範囲に近接する道路ギャップ擁壁を返す
     * @param minX 最小 X
     * @param maxX 最大 X
     * @param minY 最小 Y
     * @param maxY 最大 Y
     * @returns 擁壁配列
     */
    getRetainingWallsNear(minX: number, maxX: number, minY: number, maxY: number): RetainingWallDescriptor[] {
      return collectRetainingWallsInRect(retainingWallGrid, minX, maxX, minY, maxY);
    },
    /**
     * 指定座標がいずれかの路面三角形に含まれるか（早期終了版）
     * @param x X 座標
     * @param y Y 座標
     * @returns 路面内なら true
     */
    contains(x: number, y: number): boolean {
      const list = cells.get(gridKey(Math.floor(x / GRID_METERS), Math.floor(y / GRID_METERS)));
      if (!list) return false;
      for (let k = 0; k < list.length; k += 2) {
        if (triangleContains(layers[list[k]], list[k + 1], x, y)) return true;
      }
      return false;
    },
  };
}

export type WalkProject = Pick<MapProject, 'terrainCells' | 'nodes' | 'edges'> & {
  spec: Pick<MapProject['spec'], 'chunksX'> & Partial<Pick<MapProject['spec'], 'chunksY' | 'seed' | 'biomes'>>;
  tileRoles?: MapProject['tileRoles'];
};

/** 地上の車道・歩道の範囲（歩行者が車道か歩道かを見分ける。npc_vehicle_ai_spec.md §7.6） */
export interface RoadSurfaceQuery {
  /** 車道（歩道に重ならない車道・交差点舗装）か */
  isRoad(x: number, y: number): boolean;
  /** 歩道か */
  isSidewalk(x: number, y: number): boolean;
}

interface CacheEntry {
  terrainCells: MapProject['terrainCells'];
  chunksX: number;
  nodes: MapProject['nodes'];
  edges: MapProject['edges'];
  tileRoles?: MapProject['tileRoles'];
  index: WalkSurfaceIndex;
  surfaces: RoadSurfaceQuery;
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
  const road = buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, project.spec.chunksX, terrain);
  const tileRoles = project.tileRoles;
  const hasFullSpec = typeof project.spec.chunksY === 'number' && typeof project.spec.seed === 'number';
  const surfaceGrid = hasFullSpec ? buildSurfaceKindGrid(project as MapProject) : null;
  /**
   * 広場・公園タイル上の接地面高さを返す
   * @param x X 座標
   * @param y Y 座標
   * @returns 広場/公園タイルの場合は地形+0.12m、それ以外は null
   */
  const padHeightAt =
    surfaceGrid || tileRoles
      ? (x: number, y: number): number | null => {
          const bx = Math.floor(x / PLACEMENT_BLOCK_METERS);
          const by = Math.floor(y / PLACEMENT_BLOCK_METERS);
          if (surfaceGrid) {
            const kind = surfaceGrid[by]?.[bx];
            if (kind !== 'plaza' && kind !== 'park') return null;
            return terrain.meshHeightAt(x, y) + PAD_SURFACE_ELEVATION;
          }
          const role = tileRoles?.[`${bx},${by}`];
          if (role !== 'plaza' && role !== 'park') return null;
          return terrain.meshHeightAt(x, y) + PAD_SURFACE_ELEVATION;
        }
      : undefined;
  const index = buildWalkSurfaceIndex(
    [road.layer1RoadVertices, road.layer1SidewalkVertices],
    terrain,
    road.viaductBarriers,
    road.viaductPillars,
    padHeightAt,
    road.retainingWalls,
  );
  const roadOnly = buildWalkSurfaceIndex([road.layer1RoadVertices], terrain);
  const sidewalk = buildWalkSurfaceIndex([road.layer1SidewalkVertices], terrain);
  const surfaces: RoadSurfaceQuery = {
    /**
     * 指定座標が歩道に重ならない車道かどうかを判定する
     * @param x X 座標
     * @param y Y 座標
     * @returns 車道なら true
     */
    isRoad: (x, y) => (roadOnly.contains?.(x, y) ?? false) && !(sidewalk.contains?.(x, y) ?? false),
    /**
     * 指定座標が歩道かどうかを判定する
     * @param x X 座標
     * @param y Y 座標
     * @returns 歩道なら true
     */
    isSidewalk: (x, y) => sidewalk.contains?.(x, y) ?? false,
  };
  const entry = {
    terrainCells: project.terrainCells,
    chunksX: project.spec.chunksX,
    nodes: project.nodes,
    edges: project.edges,
    tileRoles: project.tileRoles,
    index,
    surfaces,
  };
  cache.set(project, entry);
  return entry;
}
