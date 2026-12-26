/**
 * マップの道路網の形状（地面の種別を反映した、道路脇の斜面つき）
 */
import { buildSurfaceKindGrid } from '../placement/proceduralStructures';
import { type MapProject, PLACEMENT_BLOCK_METERS } from '../schema/mapSchema';
import type { TerrainSurface } from '../terrain/terrainSurface';
import type { ProceduralRoadMeshData } from './network/NetworkTypes';
import type { GroundKindAt } from './network/Roadside';
import { buildRoadNetworkGeometry } from './roadNetwork';

/** 道路網の形状に要る、マップの部分 */
export type RoadProject = Pick<MapProject, 'terrainCells' | 'nodes' | 'edges'> & {
  spec: Pick<MapProject['spec'], 'chunksX'> & Partial<Pick<MapProject['spec'], 'chunksY' | 'seed' | 'biomes'>>;
  tileRoles?: MapProject['tileRoles'];
};

/**
 * マップ全体の指定がそろっているか（地面の種別は、全体の指定がないと求まらない）
 * @param project マップの部分
 * @returns そろっていれば true
 */
export function isFullProject(project: RoadProject): project is MapProject {
  return typeof project.spec.chunksY === 'number' && typeof project.spec.seed === 'number';
}

/**
 * マップの道路網の形状を作る（描画と接地で同じ形にする）
 * @param project マップ
 * @param surface 地形表面（平坦なら undefined）
 * @returns 道路網の形状
 */
export function buildProjectRoadGeometry(
  project: RoadProject,
  surface: TerrainSurface | undefined,
): ProceduralRoadMeshData {
  const kinds = surface && isFullProject(project) ? buildSurfaceKindGrid(project) : undefined;
  /**
   * 地面の種別
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 種別（公園・広場・水域でなければ undefined）
   */
  const kindAt: GroundKindAt = (x, y) =>
    kinds?.[Math.floor(y / PLACEMENT_BLOCK_METERS)]?.[Math.floor(x / PLACEMENT_BLOCK_METERS)];
  return buildRoadNetworkGeometry(
    project.nodes,
    project.edges,
    project.terrainCells,
    project.spec.chunksX,
    surface,
    kindAt,
  );
}
