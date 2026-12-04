import type { MapProject } from '../schema/mapSchema';
import { getProjectTerrainSurface } from './roadCorridor';
import { buildRoadNetworkGeometry } from './roadNetwork';
import type { ViaductBarrierSegment, ViaductPillarBox } from './viaductStructure';

/**
 * 接地面（terrain_elevation_and_road_draping_spec §5.4）
 * 地上の車道・歩道は地形メッシュより少し上（車道 +0.05m・歩道 +0.12m）に貼られているため、
 * その上にいるエンティティの接地高さは地形ではなく描画している車道・歩道の上面にする。
 */

/** 地上の路面とみなす地形からの高さの上限 [m]（これより高い高架の床版などは接地面にしない） */
export const WALK_SURFACE_MAX_LIFT = 1.0;
/** 三角形の空間格子の一辺 [m] */
const GRID_METERS = 8;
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
   * @param x ワールド X [m]
   * @param y ワールド Y [m]
   * @returns いずれかの路面三角形の内部なら true
   */
  contains?(x: number, y: number): boolean;
  viaductBarriers?: ViaductBarrierSegment[];
  viaductPillars?: ViaductPillarBox[];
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
  const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
  if (Math.abs(d) < 1e-12) return null;
  const l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d;
  const l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d;
  const l3 = 1 - l1 - l2;
  if (l1 < -EDGE_EPSILON || l2 < -EDGE_EPSILON || l3 < -EDGE_EPSILON) return null;
  return l1 * v[i + 1] + l2 * v[i + 4] + l3 * v[i + 7];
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

/**
 * 三角形1つを該当する空間格子セルに登録する
 * @param cells 空間格子マップ
 * @param v 頂点配列
 * @param i 三角形の開始インデックス
 */
function registerTriangleToCells(cells: Map<number, Array<[Float32Array, number]>>, v: Float32Array, i: number): void {
  const gx0 = Math.floor(Math.min(v[i], v[i + 3], v[i + 6]) / GRID_METERS);
  const gx1 = Math.floor(Math.max(v[i], v[i + 3], v[i + 6]) / GRID_METERS);
  const gy0 = Math.floor(Math.min(v[i + 2], v[i + 5], v[i + 8]) / GRID_METERS);
  const gy1 = Math.floor(Math.max(v[i + 2], v[i + 5], v[i + 8]) / GRID_METERS);
  for (let gy = gy0; gy <= gy1; gy++) {
    for (let gx = gx0; gx <= gx1; gx++) {
      const key = gridKey(gx, gy);
      const list = cells.get(key);
      if (list) list.push([v, i]);
      else cells.set(key, [[v, i]]);
    }
  }
}

/**
 * 点 (px, py) と線分 (x0, y0)-(x1, y1) の最短距離を返す
 * @param px 点 X
 * @param py 点 Y
 * @param x0 線分始点 X
 * @param y0 線分始点 Y
 * @param x1 線分終点 X
 * @param y1 線分終点 Y
 * @returns 最短距離
 */
function distPointToSegment(px: number, py: number, x0: number, y0: number, x1: number, y1: number): number {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-8) return Math.hypot(px - x0, py - y0);
  const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / lenSq));
  return Math.hypot(px - (x0 + dx * t), py - (y0 + dy * t));
}

/**
 * 空間格子から指定座標の最大高さを検索する
 * @param cells 空間格子
 * @param x X 座標
 * @param y Y 座標
 * @param maxHeight 許容する上限高さ
 * @returns 最大高さ（該当なしなら null）
 */
function queryCellHeight(
  cells: Map<number, Array<[Float32Array, number]>>,
  x: number,
  y: number,
  maxHeight = Infinity,
): number | null {
  const list = cells.get(gridKey(Math.floor(x / GRID_METERS), Math.floor(y / GRID_METERS)));
  if (!list) return null;
  let best: number | null = null;
  for (const [v, i] of list) {
    const h = triangleHeightAt(v, i, x, y);
    if (h !== null && h <= maxHeight && (best === null || h > best)) best = h;
  }
  return best;
}

/**
 * 描画用の三角形頂点（x, 高さ, y）から地上および高架路面の高さ参照を作る。
 * 生成時に一度だけ空間格子へ登録し、以後は読み取り専用（冪等）。
 * @param layers 三角形頂点の配列（車道・歩道）
 * @param terrain 地形
 * @param barriers 高架壁高欄セグメント
 * @param pillars 高架橋脚矩形
 * @returns 路面の高さ参照
 */
export function buildWalkSurfaceIndex(
  layers: Float32Array[],
  terrain: WalkSurfaceTerrain,
  barriers: ViaductBarrierSegment[] = [],
  pillars: ViaductPillarBox[] = [],
): WalkSurfaceIndex {
  const cells = new Map<number, Array<[Float32Array, number]>>();
  const elevatedCells = new Map<number, Array<[Float32Array, number]>>();
  for (const v of layers) {
    for (let i = 0; i + 9 <= v.length; i += 9) {
      if (isGroundTriangle(v, i, terrain)) {
        registerTriangleToCells(cells, v, i);
      } else {
        registerTriangleToCells(elevatedCells, v, i);
      }
    }
  }
  return {
    viaductBarriers: barriers,
    viaductPillars: pillars,
    /**
     * 指定座標における地上路面の高さを返す
     * @param x X 座標
     * @param y Y 座標
     * @returns 路面の高さ（該当なしなら null）
     */
    heightAt(x: number, y: number): number | null {
      return queryCellHeight(cells, x, y);
    },
    /**
     * アクターの高さに応じて地上または高架・取付道路の路面高さを返す
     * @param x X 座標
     * @param y Y 座標
     * @param actorZ アクターの現在 Z
     * @returns 路面の高さ（該当なしなら null）
     */
    heightAtForZ(x: number, y: number, actorZ: number): number | null {
      const groundH = queryCellHeight(cells, x, y);
      const elevH = queryCellHeight(elevatedCells, x, y, actorZ + 1.5);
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
      const hitPillar = pillars.some(
        (p) =>
          actorZ >= p.zBottom - 0.5 &&
          actorZ < p.zTop &&
          Math.abs(x - p.x) < p.w * 0.5 + radius &&
          Math.abs(y - p.y) < p.d * 0.5 + radius,
      );
      if (hitPillar) return true;
      return barriers.some(
        (b) =>
          actorZ >= b.zBottom - 0.5 &&
          actorZ < b.zTop - 0.15 &&
          distPointToSegment(x, y, b.x0, b.y0, b.x1, b.y1) < radius + 0.18,
      );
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
      for (const [v, i] of list) {
        if (triangleHeightAt(v, i, x, y) !== null) return true;
      }
      return false;
    },
  };
}

type WalkProject = Pick<MapProject, 'terrainCells' | 'nodes' | 'edges'> & {
  spec: Pick<MapProject['spec'], 'chunksX'>;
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
    hit.edges === project.edges
  ) {
    return hit;
  }
  const terrain = getProjectTerrainSurface(project);
  const road = buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, project.spec.chunksX, terrain);
  const index = buildWalkSurfaceIndex(
    [road.layer1RoadVertices, road.layer1SidewalkVertices],
    terrain,
    road.viaductBarriers,
    road.viaductPillars,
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
    isRoad: (x, y) => !(sidewalk.contains?.(x, y) ?? false) && (roadOnly.contains?.(x, y) ?? false),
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
    index,
    surfaces,
  };
  cache.set(project, entry);
  return entry;
}
