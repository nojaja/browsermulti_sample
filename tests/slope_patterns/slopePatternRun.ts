import { getRoadFootprint } from '../../src/domain/road/groundFootprint';
import { buildProjectTerrainSurface } from '../../src/domain/road/roadCorridor';
import { buildRoadNetworkGeometry, type ProceduralRoadMeshData } from '../../src/domain/road/roadNetwork';
import { CHUNK_METERS, type MapEdge, type MapNode, type MapProject } from '../../src/domain/schema/mapSchema';
import { buildTerrainChunkMeshVertices } from '../../src/domain/terrain/terrain';
import type { TerrainSurface } from '../../src/domain/terrain/terrainSurface';
import { pickCase } from '../road_patterns/roadPatternFixture';
import { idealEdgesWithBends } from '../road_patterns/roadPatternIdeal';
import { type Bounds, measureRoadPattern } from '../road_patterns/roadPatternMetrics';
import type { SlopePatternCase } from './slopePatternFixture';
import { measureSlopePattern } from './slopePatternMetrics';

/** 計測・SVG の範囲（チャンク中心から ±m）。チャンク端のセル（隣チャンクとの継ぎ目）は含めない */
export const SLOPE_VIEW_HALF = 75;

export interface SlopeCaseRun {
  mesh: ProceduralRoadMeshData;
  /** 描画する地形（路面・斜面より上に出る所を下げたもの） */
  terrainVerts: Float32Array;
  nodes: MapNode[];
  /** 理想形状の評価に使うエッジ（浅角度で曲げた枝は曲げ後の中心線） */
  idealEdges: MapEdge[];
  bounds: Bounds;
  /** 平面の車道欠け（m²） */
  carriagewayHolesM2: number;
  measured: ReturnType<typeof measureSlopePattern>;
}

/**
 * プロジェクト全体の地形表面（実ゲームと同じく、全ケースの道路帯で崖をスロープ化したもの）
 * @param project フィクスチャ
 * @returns 地形表面
 */
export function slopePatternSurface(project: MapProject): TerrainSurface {
  return buildProjectTerrainSurface(project);
}

/**
 * 1 ケースを生成・計測する（道路はケース単体、地形はプロジェクト全体の地形表面で生成する）
 * @param project フィクスチャ
 * @param c ケース
 * @param surface プロジェクト全体の地形表面
 * @returns 生成結果と計測値
 */
export function runSlopeCase(project: MapProject, c: SlopePatternCase, surface: TerrainSurface): SlopeCaseRun {
  const { nodes, edges } = pickCase(project, c.id);
  const mesh = buildRoadNetworkGeometry(nodes, edges, project.terrainCells, project.spec.chunksX, surface);
  const terrainVerts = buildTerrainChunkMeshVertices(project, c.cx, c.cy, surface, getRoadFootprint(mesh));
  const cx = c.cx * CHUNK_METERS + CHUNK_METERS / 2;
  const cy = c.cy * CHUNK_METERS + CHUNK_METERS / 2;
  const bounds = {
    x0: cx - SLOPE_VIEW_HALF,
    y0: cy - SLOPE_VIEW_HALF,
    x1: cx + SLOPE_VIEW_HALF,
    y1: cy + SLOPE_VIEW_HALF,
  };
  const idealEdges = idealEdgesWithBends(nodes, edges).edges;
  const carriagewayHolesM2 = measureRoadPattern(mesh, nodes, idealEdges, bounds).metrics.carriagewayHolesM2;
  const measured = measureSlopePattern({
    road: mesh,
    terrainVertices: terrainVerts,
    uncutTerrainVertices: buildTerrainChunkMeshVertices(project, c.cx, c.cy, surface),
    cells: project.terrainCells,
    chunksX: project.spec.chunksX,
    bounds,
  });
  return { mesh, terrainVerts, nodes, idealEdges, bounds, carriagewayHolesM2, measured };
}
