import { buildDenseCellIndex, type CellRange, type DenseCellIndex, denseCellAt } from '../math/denseCellIndex';
import { buildSurfaceKindGrid, type SurfaceKind } from '../placement/proceduralStructures';
import { type MapProject, PLACEMENT_BLOCK_METERS, type RetainingWallDescriptor } from '../schema/mapSchema';
import { getProjectTerrainSurface } from './roadCorridor';
import { buildRoadNetworkGeometry } from './roadNetwork';
import { TriangleGridBuilder, triangleGridContains, triangleGridHeightAt } from './triangleGrid';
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

/** 乗り越え不能な擁壁・段差の最小高さ差 [m]（MapCollisionQuery の段差閾値 0.65m と統一） */
const RETAINING_WALL_BLOCK_HEIGHT = 0.65;

/**
 * 点 (px, py) から線分 (x0, y0)-(x1, y1) への最寄り点のパラメータ t（0..1、退化線分は 0）を返す。
 * 毎回 { t, distSq } を生成しないよう、距離は segmentDistSqAt で別に求める。
 * @param px 点 X
 * @param py 点 Y
 * @param x0 線分始点 X
 * @param y0 線分始点 Y
 * @param x1 線分終点 X
 * @param y1 線分終点 Y
 * @returns パラメータ t
 */
function closestSegmentT(px: number, py: number, x0: number, y0: number, x1: number, y1: number): number {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-8) return 0;
  return Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / lenSq));
}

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
  return segmentDistSqAt(px, py, x0, y0, x1, y1, closestSegmentT(px, py, x0, y0, x1, y1));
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
    if (
      actorZ >= b.zBottom - 0.5 &&
      actorZ < b.zTop - 0.15 &&
      distPointToSegmentSq(x, y, b.x0, b.y0, b.x1, b.y1) < limitSq
    ) {
      return true;
    }
  }
  return false;
}

/** 擁壁の高さ範囲による早期除外の余裕 [m]（端点間の線形補間の丸め誤差より十分大きい） */
const WALL_Z_PREFILTER_MARGIN = 1e-6;
/** 擁壁 1 枚あたりの数値の数（x0, y0, x1, y1, 下端0, 下端1, 上端0, 上端1） */
const WALL_STRIDE = 8;
/** 擁壁の空間格子へ登録するときの外接範囲の余裕 [m]（buildSegmentGrid と同じ） */
const WALL_GRID_MARGIN = 2;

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
 * @returns 空間格子（擁壁なしなら null）
 */
function buildPackedWallGrid(walls: RetainingWallDescriptor[]): PackedWallGrid | null {
  if (walls.length === 0) return null;
  const data = new Float64Array(walls.length * WALL_STRIDE);
  const ranges: CellRange[] = [];
  for (let k = 0; k < walls.length; k++) {
    const w = walls[k];
    data.set([w.x0, w.y0, w.x1, w.y1, w.zBottom, w.zBottom1 ?? w.zBottom, w.zTop, w.zTop1 ?? w.zTop], k * WALL_STRIDE);
    ranges.push({
      gx0: Math.floor((Math.min(w.x0, w.x1) - WALL_GRID_MARGIN) / VIADUCT_GRID_METERS),
      gx1: Math.floor((Math.max(w.x0, w.x1) + WALL_GRID_MARGIN) / VIADUCT_GRID_METERS),
      gy0: Math.floor((Math.min(w.y0, w.y1) - WALL_GRID_MARGIN) / VIADUCT_GRID_METERS),
      gy1: Math.floor((Math.max(w.y0, w.y1) + WALL_GRID_MARGIN) / VIADUCT_GRID_METERS),
    });
  }
  return { index: buildDenseCellIndex(ranges), data };
}

/**
 * data[o..] の擁壁 1 枚に衝突しているか判定する。
 * 下端・上端は端点間の線形補間なので、端点の最小・最大で先に高さ範囲外を除外してから線分距離を求める。
 * @param d 擁壁の数値配列
 * @param o 擁壁の先頭オフセット
 * @param x X 座標
 * @param y Y 座標
 * @param actorZ アクター Z
 * @param limitSq 許容距離の2乗
 * @returns 衝突する場合 true
 */
function hitsPackedWall(d: Float64Array, o: number, x: number, y: number, actorZ: number, limitSq: number): boolean {
  const zb0 = d[o + 4];
  const zb1 = d[o + 5];
  const zt0 = d[o + 6];
  const zt1 = d[o + 7];
  if (actorZ < Math.min(zb0, zb1) - 0.5 - WALL_Z_PREFILTER_MARGIN) return false;
  if (Math.max(zt0, zt1) + WALL_Z_PREFILTER_MARGIN <= actorZ + RETAINING_WALL_BLOCK_HEIGHT) return false;
  const t = closestSegmentT(x, y, d[o], d[o + 1], d[o + 2], d[o + 3]);
  if (segmentDistSqAt(x, y, d[o], d[o + 1], d[o + 2], d[o + 3], t) >= limitSq) return false;
  const zb = zb0 + (zb1 - zb0) * t;
  const zt = zt0 + (zt1 - zt0) * t;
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
  if (cell < 0) return false;
  const end = index.cellStart[cell + 1];
  for (let k = index.cellStart[cell]; k < end; k++) {
    if (hitsPackedWall(data, index.cellItems[k] * WALL_STRIDE, x, y, actorZ, limitSq)) return true;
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
  const gy0 = Math.floor(minY / VIADUCT_GRID_METERS);
  // 走査はセル数（幅）で数える。座標が ±Infinity でも幅が NaN になって回らず、終わらないループにならない
  const spanX = Math.floor(maxX / VIADUCT_GRID_METERS) - gx0;
  const spanY = Math.floor(maxY / VIADUCT_GRID_METERS) - gy0;
  const seen = new Set<RetainingWallDescriptor>();
  for (let dy = 0; dy <= spanY; dy++) {
    for (let dx = 0; dx <= spanX; dx++) {
      const list = grid.get(gridKey(gx0 + dx, gy0 + dy));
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
  const groundBuilder = new TriangleGridBuilder();
  const elevatedBuilder = new TriangleGridBuilder();
  for (const v of layers) {
    for (let i = 0; i + 9 <= v.length; i += 9) {
      (isGroundTriangle(v, i, terrain) ? groundBuilder : elevatedBuilder).add(v, i);
    }
  }
  const cells = groundBuilder.build();
  const elevatedCells = elevatedBuilder.build();
  const pillarGrid = buildViaductPillarGrid(pillars);
  const barrierGrid = buildSegmentGrid(barriers);
  const retainingWallGrid = buildSegmentGrid(retainingWalls);
  const packedWallGrid = buildPackedWallGrid(retainingWalls);
  /**
   * 路面と広場・公園パッドの高い方の高さを返す
   * @param x X 座標
   * @param y Y 座標
   * @returns 地上接地面高さ（該当なしなら null）
   */
  const resolveGroundHeight = (x: number, y: number): number | null => {
    const roadH = triangleGridHeightAt(cells, x, y);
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
      if (!packedWallGrid) return false;
      const limit = radius + 0.15;
      return hitsRetainingWallGrid(packedWallGrid, x, y, actorZ, limit * limit);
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
      return triangleGridContains(cells, x, y);
    },
  };
}

/** 広場・公園ブロックのフラグ格子（10m ブロックの種別を文字列比較なしで引くため） */
interface PadBlockGrid {
  /** ブロックごとのフラグ（1: 広場・公園） */
  flags: Uint8Array;
  /** 横ブロック数 */
  cols: number;
  /** 縦ブロック数 */
  rows: number;
}

/**
 * 地表種別の格子から広場・公園ブロックのフラグ格子を作る
 * @param surfaceGrid 地表種別の格子（[by][bx]）
 * @returns フラグ格子
 */
function buildPadBlockGrid(surfaceGrid: SurfaceKind[][]): PadBlockGrid {
  const rows = surfaceGrid.length;
  let cols = 0;
  for (const row of surfaceGrid) cols = Math.max(cols, row?.length ?? 0);
  const flags = new Uint8Array(rows * cols);
  for (let by = 0; by < rows; by++) {
    const row = surfaceGrid[by] ?? [];
    for (let bx = 0; bx < row.length; bx++) {
      if (row[bx] === 'plaza' || row[bx] === 'park') flags[by * cols + bx] = 1;
    }
  }
  return { flags, cols, rows };
}

/**
 * ブロック (bx, by) が広場・公園か（格子の外・NaN は false）
 * @param grid フラグ格子
 * @param bx ブロック X
 * @param by ブロック Y
 * @returns 広場・公園なら true
 */
function isPadBlock(grid: PadBlockGrid, bx: number, by: number): boolean {
  if (!(bx >= 0 && bx < grid.cols && by >= 0 && by < grid.rows)) return false;
  return grid.flags[by * grid.cols + bx] === 1;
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
  const road = buildRoadNetworkGeometry(
    project.nodes,
    project.edges,
    project.terrainCells,
    project.spec.chunksX,
    terrain,
  );
  const tileRoles = project.tileRoles;
  const hasFullSpec = typeof project.spec.chunksY === 'number' && typeof project.spec.seed === 'number';
  const surfaceGrid = hasFullSpec ? buildSurfaceKindGrid(project as MapProject) : null;
  /**
   * 広場・公園タイル上の接地面高さを返す
   * @param x X 座標
   * @param y Y 座標
   * @returns 広場/公園タイルの場合は地形+0.12m、それ以外は null
   */
  const padGrid = surfaceGrid ? buildPadBlockGrid(surfaceGrid) : null;
  const padHeightAt = padGrid
    ? (x: number, y: number): number | null =>
        isPadBlock(padGrid, Math.floor(x / PLACEMENT_BLOCK_METERS), Math.floor(y / PLACEMENT_BLOCK_METERS))
          ? terrain.meshHeightAt(x, y) + PAD_SURFACE_ELEVATION
          : null
    : tileRoles
      ? (x: number, y: number): number | null => {
          const role = tileRoles[`${Math.floor(x / PLACEMENT_BLOCK_METERS)},${Math.floor(y / PLACEMENT_BLOCK_METERS)}`];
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
  };
  cache.set(project, entry);
  return entry;
}
