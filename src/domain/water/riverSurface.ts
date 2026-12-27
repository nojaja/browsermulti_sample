/**
 * 川の水面・川底の高さと、川底を反映した接地面（river_and_bridge §4）
 */
import { densifyPolyline, offsetPolyline, type Vec2 } from '../road/centerline';
import { getProjectTerrainSurface, type TerrainProject } from '../road/roadCorridor';
import { triangleGridHeightAt } from '../road/triangleGrid';
import type { MapEdge, MapNode } from '../schema/mapSchema';
import type { TerrainSurface } from '../terrain/terrainSurface';
import { buildRiverGrid, getRiverNetwork, type RiverNetwork, type RiverReach } from './riverNetwork';

/** 岸の最低標高から水面までの深さ [m] */
const WATER_DROP = 3.5;
/** 水面から川底までの深さ [m] */
const BED_DEPTH = 0.6;
/** 岸の標高を調べる間隔 [m] */
const LEVEL_STEP = 10;
/** 水面を描く帯の 1 枚の長さ [m] */
const STRIP_LENGTH = 20;

/** 川の高さ */
export interface RiverLevels {
  network: RiverNetwork;
  /** 水面の標高 */
  waterZ(reach: RiverReach): number;
  /** 川底の標高（川の外なら null） */
  bedAt(x: number, y: number): number | null;
}

/** 水面の帯の 1 枚（左の縁 2 点、中心 2 点、右の縁 2 点） */
export interface RiverStrip {
  left: [Vec2, Vec2];
  center: [Vec2, Vec2];
  right: [Vec2, Vec2];
  waterZ: number;
}

/**
 * 川底の標高
 * @param waterZ 水面の標高
 * @returns 川底の標高
 */
export function riverBedZ(waterZ: number): number {
  return waterZ - BED_DEPTH;
}

/**
 * 川の両岸と中心線の、地形の最低標高
 * @param reach 川
 * @param surface 地形表面（無ければ平らな 0m）
 * @returns 最低標高
 */
function lowestLand(reach: RiverReach, surface: TerrainSurface | undefined): number {
  if (!surface) return 0;
  const pts = densifyPolyline(reach.line, LEVEL_STEP);
  let min = Infinity;
  for (const offset of [reach.halfWidth, 0, -reach.halfWidth]) {
    // 中心線は細分化済みの点を再利用し、3 本分の点を連結せずに調べる。
    const line = offset === 0 ? pts : offsetPolyline(pts, offset);
    for (const [x, y] of line) min = Math.min(min, surface.meshHeightAt(x, y));
  }
  return min;
}

/**
 * つながっている川ごとに水面の高さを決める
 * @param network 川
 * @param surface 地形表面
 * @returns 川の高さ
 */
function resolveLevels(network: RiverNetwork, surface: TerrainSurface | undefined): RiverLevels {
  const levels = new Map<number, number>();
  for (const reach of network.reaches) {
    const z = lowestLand(reach, surface) - WATER_DROP;
    levels.set(reach.group, Math.min(z, levels.get(reach.group) ?? Infinity));
  }
  /**
   * 水面の標高
   * @param reach 川
   * @returns 標高
   */
  const waterZ = (reach: RiverReach): number => levels.get(reach.group) ?? 0;
  const bed = buildRiverGrid(network.reaches, (reach) => riverBedZ(waterZ(reach)));
  return {
    network,
    waterZ,
    /**
     * 川底の標高
     * @param x ワールド X
     * @param y ワールド Y
     * @returns 標高（川の外なら null）
     */
    bedAt: (x, y) => triangleGridHeightAt(bed, x, y),
  };
}

const levelCache = new WeakMap<RiverNetwork, { surface: TerrainSurface | undefined; levels: RiverLevels }>();

/**
 * 川の高さをキャッシュ付きで返す
 * @param nodes ノード
 * @param edges エッジ
 * @param surface 地形表面（無ければ平らな 0m）
 * @returns 川の高さ（河川エッジが無ければ null）
 */
export function getRiverLevels(
  nodes: readonly MapNode[],
  edges: readonly MapEdge[],
  surface: TerrainSurface | undefined,
): RiverLevels | null {
  const network = getRiverNetwork(nodes, edges);
  if (!network) return null;
  const hit = levelCache.get(network);
  if (hit && hit.surface === surface) return hit.levels;
  const levels = resolveLevels(network, surface);
  levelCache.set(network, { surface, levels });
  return levels;
}

/**
 * 水面の帯を、チャンクへ振り分けられる長さに分けて返す
 * @param levels 川の高さ
 * @returns 水面の帯
 */
export function collectRiverStrips(levels: RiverLevels): RiverStrip[] {
  return levels.network.reaches.flatMap((reach) => {
    const center = densifyPolyline(reach.line, STRIP_LENGTH);
    const left = offsetPolyline(center, reach.halfWidth);
    const right = offsetPolyline(center, -reach.halfWidth);
    const waterZ = levels.waterZ(reach);
    return center.slice(1).map((_, i): RiverStrip => ({
      left: [left[i], left[i + 1]],
      center: [center[i], center[i + 1]],
      right: [right[i], right[i + 1]],
      waterZ,
    }));
  });
}

const groundCache = new WeakMap<RiverLevels, TerrainSurface>();

/**
 * アクターが立つ地面（川の帯の中は川底、ほかは地形）。橋の路面は含まない
 * @param project プロジェクト（terrainCells が空でないこと）
 * @returns 地面（河川エッジが無ければ地形表面そのもの）
 */
export function getProjectGroundSurface(project: TerrainProject): TerrainSurface {
  const surface = getProjectTerrainSurface(project);
  const levels = getRiverLevels(project.nodes, project.edges, surface);
  if (!levels) return surface;
  const hit = groundCache.get(levels);
  if (hit) return hit;
  const ground = Object.create(surface) as TerrainSurface;
  /**
   * 地面の標高（双線形）
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 標高
   */
  ground.heightAt = (x, y) => levels.bedAt(x, y) ?? surface.heightAt(x, y);
  /**
   * 地面の標高（描画メッシュ）
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 標高
   */
  ground.meshHeightAt = (x, y) => levels.bedAt(x, y) ?? surface.meshHeightAt(x, y);
  /**
   * 標高・勾配（川底は水平）
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 評価結果
   */
  ground.evaluate = (x, y) => {
    const land = surface.evaluate(x, y);
    const z = levels.bedAt(x, y);
    return z === null ? land : { ...land, z, slopeRadians: 0 };
  };
  groundCache.set(levels, ground);
  return ground;
}
