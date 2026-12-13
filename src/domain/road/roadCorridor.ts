import type { MapEdge, MapNode, MapProject } from '../schema/mapSchema';
import { buildTerrainSurface, type RoadCorridor, type TerrainSurface } from '../terrain/terrainSurface';
import { ROAD_WIDTH_METERS, SIDEWALK_WIDTH_METERS } from './profiles';
import { type RoadLayout, resolveRoadLayout } from './roadLayout';

/**
 * 地上道路の道路帯（terrain_elevation_and_road_draping_spec §5.1）と、それを反映したプロジェクトの地形表面
 */

/** 道路帯の余白（歩道外縁から, m） */
const CORRIDOR_MARGIN = 1.0;

export type TerrainProject = Pick<MapProject, 'terrainCells' | 'nodes' | 'edges'> & {
  spec: Pick<MapProject['spec'], 'chunksX'>;
};

/**
 * 地上道路の道路帯を集める。
 * 標高モード ground のエッジはレイアウト後の中心線 ± (車道半幅 + 歩道幅の大きい方 + 1m)、
 * 全ての枝が ground の交差点は交差点舗装の多角形 + (枝の歩道幅の最大 + 1m)。
 * @param nodes ノード
 * @param edges エッジ
 * @param layout 道路レイアウト（省略時は計算する）
 * @returns 道路帯
 */
export function collectGroundCorridors(
  nodes: MapNode[],
  edges: MapEdge[],
  layout: RoadLayout = resolveRoadLayout(nodes, edges),
): RoadCorridor[] {
  const edgeMap = new Map(edges.map((e) => [e.id, e]));
  const out: RoadCorridor[] = [];
  for (const [edgeId, le] of layout.edges) {
    const e = edgeMap.get(edgeId);
    if (!e || e.elevationMode !== 'ground' || le.centerline.length < 2) continue;
    const sw = Math.max(SIDEWALK_WIDTH_METERS[e.sidewalkLeft], SIDEWALK_WIDTH_METERS[e.sidewalkRight]);
    out.push({
      kind: 'band',
      sourceId: edgeId,
      pts: le.centerline,
      halfWidth: ROAD_WIDTH_METERS[e.roadProfile] / 2 + sw + CORRIDOR_MARGIN,
    });
  }
  for (const [nodeId, ln] of layout.nodes) {
    if (ln.carriageway.length < 3) continue;
    if (!ln.arms.every((arm) => edgeMap.get(arm.edgeId)?.elevationMode === 'ground')) continue;
    const sw = Math.max(0, ...ln.arms.map((arm) => Math.max(arm.sidewalkPlus, arm.sidewalkMinus)));
    out.push({ kind: 'polygon', sourceId: nodeId, polygon: ln.carriageway, margin: sw + CORRIDOR_MARGIN });
  }
  return out;
}

/**
 * プロジェクトの地形表面（全ての地上道路の道路帯で崖をスロープ化したもの）を構築する
 * @param project プロジェクト（terrainCells が空でないこと）
 * @returns 地形表面
 */
export function buildProjectTerrainSurface(project: TerrainProject): TerrainSurface {
  return buildTerrainSurface({
    cells: project.terrainCells,
    chunksX: project.spec.chunksX,
    corridors: collectGroundCorridors(project.nodes, project.edges),
  });
}

interface CacheEntry {
  terrainCells: MapProject['terrainCells'];
  chunksX: number;
  nodes: MapNode[];
  edges: MapEdge[];
  surface: TerrainSurface;
}
const cache = new WeakMap<object, CacheEntry>();

/**
 * プロジェクトの地形表面をキャッシュ付きで返す。
 * 同じプロジェクトオブジェクトでも、地形セル・ノード・エッジの配列が差し替わっていれば作り直す。
 * @param project プロジェクト（terrainCells が空でないこと）
 * @returns 地形表面
 */
export function getProjectTerrainSurface(project: TerrainProject): TerrainSurface {
  const hit = cache.get(project);
  if (
    hit &&
    hit.terrainCells === project.terrainCells &&
    hit.chunksX === project.spec.chunksX &&
    hit.nodes === project.nodes &&
    hit.edges === project.edges
  ) {
    return hit.surface;
  }
  const surface = buildProjectTerrainSurface(project);
  cache.set(project, {
    terrainCells: project.terrainCells,
    chunksX: project.spec.chunksX,
    nodes: project.nodes,
    edges: project.edges,
    surface,
  });
  return surface;
}
