import { isRailEdge } from '../rail/railEdge';
import { edgeStationSpans, platformArea } from '../rail/railStations';
import type { MapEdge, MapNode, TerrainCell } from '../schema/mapSchema';
import { type TerrainSurface, buildTerrainSurface } from '../terrain/terrainSurface';
import { getRiverLevels } from '../water/riverSurface';
import type { Vec2 } from './centerline';
import { groupEdgesByNode } from './edgeIncidence';
import { buildEdgeCenterlineEntry } from './network/CenterlineProfile';
import { STEEP_CLIFF_RAMP_GRADE, isCustomLevelJunction, isElevatedJunction } from './network/EdgeElevation';
import { emitJunctionCornerGapWalls } from './network/GapWalls';
import { emitNodeDecals } from './network/JunctionDecals';
import { buildGroundNodeLevelMap, createJunctionZFn } from './network/JunctionLevel';
import { buildJunctionSurfaces } from './network/JunctionSurfaces';
import { buildEdgeMarkings, dashSetbackAt, edgeEndContext } from './network/LaneMarkings';
import {
  type Decal,
  type EdgeCenterlineEntry,
  type GroundNodeLevel,
  MEDIAN_PROFILES,
  type ProceduralRoadMeshData,
  type Sinks,
  type TerrainRef,
  createSinks,
} from './network/NetworkTypes';
import { emitRailNodeJoint, railBranchDecks } from './network/RailRibbons';
import { emitRightTurnMarkings } from './network/RightTurnMarkings';
import { emitRiverBridgesAndBanks } from './network/RiverBridges';
import { buildEdgeRibbons, pushEdgeWarnings } from './network/RoadRibbons';
import { emitStationSupports } from './network/StationSupports';
import { ROAD_WIDTH_METERS, SIDEWALK_WIDTH_METERS } from './profiles';
import { collectGroundCorridors } from './roadCorridor';
import {
  getCachedRoadLayout,
  type LayoutEdge,
  type LayoutNode,
  type RoadLayout,
  resolveRoadLayout,
} from './roadLayout';
import type { EdgeEndContext } from './roadMarkings';
import { computeViaductCrossingRaises } from './viaductHeight';
import type { GroundRoadRef, ViaductPillarBox } from './viaductStructure';

export { type ProceduralRoadMeshData, computeRailBallastHalfWidth } from './network/NetworkTypes';
export { VIADUCT_HEIGHT_OFFSET_METERS, resolveEdgeEffectiveMode } from './network/EdgeElevation';

/**
 * ノード 1 つ分の交差点舗装・隅の歩道・デカールを生成する
 * @param ln レイアウトノード
 * @param node ノード
 * @param edgeMap エッジ ID → エッジ
 * @param layoutEdges レイアウトエッジ
 * @param terrain 地形
 * @param junctionLevelZ 地上交差点路面標高マップ
 * @param edgeCenterlines エッジ中心線標高マップ
 * @param sinks メッシュ出力先
 * @returns 交差点コア・デカール
 */
function buildNodeOutputs(
  ln: LayoutNode,
  node: MapNode,
  edgeMap: Map<string, MapEdge>,
  layoutEdges: Map<string, LayoutEdge>,
  terrain: TerrainRef,
  junctionLevelZ: Map<string, GroundNodeLevel>,
  edgeCenterlines: Map<string, EdgeCenterlineEntry>,
  sinks: Sinks,
): { core: ProceduralRoadMeshData['intersectionCores'][number] | null; decals: Decal[] } {
  const armEdges = ln.arms.map((arm) => edgeMap.get(arm.edgeId)).filter((e): e is MapEdge => !!e);
  if (armEdges.length > 0 && armEdges.every((e) => isRailEdge(e))) {
    emitRailNodeJoint(ln, node, armEdges, edgeMap, layoutEdges, terrain, sinks);
    return { core: null, decals: [] };
  }
  const level = junctionLevelZ.get(node.id);
  const isViaductJunc = isElevatedJunction(armEdges);
  const isElevated = isViaductJunc || isCustomLevelJunction(armEdges);
  const jz = createJunctionZFn(ln, node, armEdges, terrain, level);
  let core: ProceduralRoadMeshData['intersectionCores'][number] | null = null;
  if (ln.carriageway.length >= 3) {
    core = { nodeId: node.id, polygon: ln.carriageway };
    const fanCenter: Vec2 | undefined = !isElevated && level === undefined ? [node.x, node.y] : undefined;
    buildJunctionSurfaces(ln, jz, sinks, isViaductJunc, fanCenter);
    if (terrain.surface && level) {
      emitJunctionCornerGapWalls(ln, terrain.surface, level, sinks);
    }
  }
  const decals = emitNodeDecals(
    ln,
    node,
    layoutEdges,
    edgeMap,
    jz,
    edgeCenterlines,
    isElevated,
    isViaductJunc,
    sinks.decals.data,
  );
  if (!isElevated) emitRightTurnMarkings(ln, node, edgeMap, jz, sinks.markings.white);
  return { core, decals };
}

/**
 * 地形表面が渡されなかったときに、地形セルとこのグラフの地上道路の道路帯から地形表面を作る
 * @param nodes ノード
 * @param edges エッジ
 * @param layout 道路レイアウト
 * @param terrainCells 地形セル
 * @param chunksX 地形の横チャンク数
 * @returns 地形表面（地形セルが無ければ undefined = 平坦・ノード標高補間）
 */
function ownSurface(
  nodes: MapNode[],
  edges: MapEdge[],
  layout: ReturnType<typeof resolveRoadLayout>,
  terrainCells?: TerrainCell[],
  chunksX?: number,
): TerrainSurface | undefined {
  if (!terrainCells?.length || !chunksX) return undefined;
  return buildTerrainSurface({ cells: terrainCells, chunksX, corridors: collectGroundCorridors(nodes, edges, layout) });
}

/**
 * 橋脚判定用の地上道路参照配列を収集する
 * @param layout 道路レイアウト
 * @param edgeMap エッジ辞書
 * @returns 地上道路参照配列
 */
function collectGroundRoadRefs(
  layout: ReturnType<typeof resolveRoadLayout>,
  edgeMap: Map<string, MapEdge>,
): GroundRoadRef[] {
  const out: GroundRoadRef[] = [];
  for (const [edgeId, le] of layout.edges) {
    const e = edgeMap.get(edgeId);
    if (!e || e.kind !== 'road' || e.elevationMode !== 'ground') continue;
    out.push({
      pts: le.centerline,
      halfWidth: ROAD_WIDTH_METERS[e.roadProfile] * 0.5,
      hasMedian: MEDIAN_PROFILES.has(e.roadProfile),
      sidewalkWidth: Math.max(SIDEWALK_WIDTH_METERS[e.sidewalkLeft], SIDEWALK_WIDTH_METERS[e.sidewalkRight]),
    });
  }
  return out;
}

/**
 * ベクター道路グラフから 4 レイヤープロシージャル道路メッシュと交差点コアを生成する
 * （road_geometry_and_junction_spec.md）
 * @param nodes 交差点ノード配列
 * @param edges 道路エッジ配列
 * @param terrainCells 地形セル（省略時は平坦＝ノード標高補間）
 * @param chunksX 地形の横チャンク数
 * @param surface 地形表面（省略時は terrainCells と、このグラフの地上道路の道路帯から構築する）
 * @returns 4レイヤーメッシュ・デカール・プロップ・交差点コア・警告一覧
 */
export function buildRoadNetworkGeometry(
  nodes: MapNode[],
  edges: MapEdge[],
  terrainCells?: TerrainCell[],
  chunksX?: number,
  surface?: TerrainSurface,
): ProceduralRoadMeshData {
  const nodeMap = new Map<string, MapNode>(nodes.map((n) => [n.id, n]));
  const edgeMap = new Map<string, MapEdge>(edges.map((e) => [e.id, e]));
  const layout = resolveRoadLayout(nodes, edges);
  const terrain: TerrainRef = {
    surface: surface ?? ownSurface(nodes, edges, layout, terrainCells, chunksX),
  };
  const river = getRiverLevels(nodes, edges, terrain.surface);
  terrain.riverBedAt = river?.bedAt;
  const warnings = roadWarnings(nodes, edges, layout, terrain.surface);
  const sinks = createSinks();
  const edgesByNode = groupEdgesByNode(edges);
  const groundRoads = collectGroundRoadRefs(layout, edgeMap);
  const crossingRaises = computeViaductCrossingRaises(nodes, edges);
  const junctionLevelZ = buildGroundNodeLevelMap(layout, nodeMap, edgeMap, terrain);
  const edgeCenterlines = new Map<string, EdgeCenterlineEntry>();
  const decals: Decal[] = [];
  const intersectionCores: ProceduralRoadMeshData['intersectionCores'] = [];

  for (const [edgeId, le] of layout.edges) {
    const edge = edgeMap.get(edgeId);
    const a = edge && nodeMap.get(edge.from);
    const b = edge && nodeMap.get(edge.to);
    if (!edge || !a || !b) continue;
    const setback: [number, number] = [
      dashSetbackAt(layout.nodes.get(edge.from), a, edgesByNode),
      dashSetbackAt(layout.nodes.get(edge.to), b, edgesByNode),
    ];
    const entry = buildEdgeCenterlineEntry(
      edge,
      [a, b],
      le,
      terrain,
      edgesByNode,
      junctionLevelZ,
      crossingRaises.get(edgeId),
    );
    const { pts, cum, centerZs, surfaceAt } = entry;
    const stations = edgeStationSpans(edge, le.centerline);
    edgeCenterlines.set(edgeId, { pts, centerZs, surfaceAt });
    buildEdgeRibbons(
      edge,
      [a, b],
      le,
      pts,
      cum,
      centerZs,
      terrain,
      sinks,
      setback,
      edgesByNode,
      groundRoads,
      junctionLevelZ,
      crossingRaises.get(edgeId),
      [edge.from, edge.to].flatMap((id) => railBranchDecks(edgesByNode.get(id) ?? [], layout.edges, edgeId)),
      stations.map(platformArea),
    );
    emitStationSupports(stations, a.z, terrain, groundRoads, { layout, edgeMap }, sinks);
    const ends: [EdgeEndContext, EdgeEndContext] = [
      edgeEndContext(layout.nodes.get(edge.from), a, setback[0], edgeMap),
      edgeEndContext(layout.nodes.get(edge.to), b, setback[1], edgeMap),
    ];
    buildEdgeMarkings(edge, pts, centerZs, ends, sinks.markings);
  }

  for (const [nodeId, ln] of layout.nodes) {
    const node = nodeMap.get(nodeId);
    if (!node) continue;
    const out = buildNodeOutputs(ln, node, edgeMap, layout.edges, terrain, junctionLevelZ, edgeCenterlines, sinks);
    if (out.core) intersectionCores.push(out.core);
    decals.push(...out.decals);
  }

  const riverBankWalls = emitRiverBridgesAndBanks(edges, layout, edgeCenterlines, river, terrain.surface, sinks);
  const pillarCapVerts = buildPillarCapVertices(sinks.viaductPillars);

  return {
    layer1RoadVertices: new Float32Array(sinks.road.data),
    layer1SidewalkVertices: new Float32Array(sinks.sidewalk.data),
    layer2LineVertices: new Float32Array(sinks.lines.data),
    layer3DecalVertices: new Float32Array(sinks.decals.data),
    layer3MarkingVertices: new Float32Array(sinks.markings.white),
    layer3TintVertices: new Float32Array(sinks.markings.tintVertices),
    layer3TintColors: new Float32Array(sinks.markings.tintColors),
    medianPlanterVertices: new Float32Array(sinks.markings.planterVertices),
    medianPlanterColors: new Float32Array(sinks.markings.planterColors),
    railSleeperVertices: new Float32Array(sinks.railSleepers.data),
    railTrackVertices: new Float32Array(sinks.railTracks.data),
    viaductPillarCapVertices: new Float32Array(pillarCapVerts),
    viaductStructureVertices: new Float32Array(sinks.viaductVerts),
    viaductBarriers: sinks.viaductBarriers,
    viaductPillars: sinks.viaductPillars,
    viaductDecks: sinks.viaductDecks,
    layer3DecalPlacements: decals,
    intersectionCores,
    junctions: [...layout.nodes.values()].map((ln) => ({
      nodeId: ln.nodeId,
      kind: ln.kind,
      arms: ln.arms.map((arm) => ({ edgeId: arm.edgeId, trim: arm.trim, angle: arm.angle, bent: arm.bent })),
    })),
    retainingWalls: sinks.retainingWalls,
    riverBankWalls,
    warnings,
  };
}

/**
 * X-Ray透過時にも橋脚位置を視認できるよう、各橋脚のプレイヤー高さ付近に断面キャップ頂点を生成する
 * @param pillars 橋脚矩形配列
 * @returns 断面キャップ三角形頂点配列
 */
function buildPillarCapVertices(pillars: ViaductPillarBox[]): number[] {
  const out: number[] = [];
  for (const p of pillars) {
    const capZ = Math.min(p.zTop - 0.15, p.zBottom + 1.85);
    const x0 = p.x - p.w * 0.5;
    const x1 = p.x + p.w * 0.5;
    const y0 = p.y - p.d * 0.5;
    const y1 = p.y + p.d * 0.5;
    out.push(x0, capZ, y0, x1, capZ, y0, x1, capZ, y1);
    out.push(x0, capZ, y0, x1, capZ, y1, x0, capZ, y1);
  }
  return out;
}

/**
 * 道路生成警告の重大度（CLIFF_RAMP は情報、それ以外は警告）
 * @param code 警告コード
 * @returns 重大度
 */
export function roadWarningSeverity(code: string): 'info' | 'warning' {
  return code === 'CLIFF_RAMP' ? 'info' : 'warning';
}

/**
 * 地形表面の崖スロープ化のうち、このグラフの道路帯が原因のものを警告にする（§5.4）
 * @param surface 地形表面
 * @param nodes ノード
 * @param edges エッジ
 * @returns 警告
 */
function cliffRampWarnings(
  surface: TerrainSurface | undefined,
  nodes: MapNode[],
  edges: MapEdge[],
): ProceduralRoadMeshData['warnings'] {
  if (!surface) return [];
  const ids = new Set<string>([...nodes.map((n) => n.id), ...edges.map((e) => e.id)]);
  const out: ProceduralRoadMeshData['warnings'] = [];
  for (const r of surface.cliffRamps) {
    if (!r.sourceIds.some((id) => ids.has(id))) continue;
    out.push({ code: 'CLIFF_RAMP', x: r.x, y: r.y });
    if (r.grade > STEEP_CLIFF_RAMP_GRADE) out.push({ code: 'STEEP_CLIFF_RAMP', x: r.x, y: r.y });
  }
  return out;
}

/**
 * 道路レイアウト・崖のスロープ化・線の形状の警告をまとめる
 * @param nodes ノード
 * @param edges エッジ
 * @param layout 道路レイアウト
 * @param surface 地形表面（平坦なら undefined）
 * @returns 警告一覧
 */
function roadWarnings(
  nodes: MapNode[],
  edges: MapEdge[],
  layout: RoadLayout,
  surface: TerrainSurface | undefined,
): ProceduralRoadMeshData['warnings'] {
  const warnings = [...layout.warnings, ...cliffRampWarnings(surface, nodes, edges)];
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const edgeMap = new Map(edges.map((e) => [e.id, e]));
  for (const edgeId of layout.edges.keys()) {
    const edge = edgeMap.get(edgeId);
    const a = edge && nodeMap.get(edge.from);
    const b = edge && nodeMap.get(edge.to);
    if (edge && a && b) pushEdgeWarnings(edge, a, b, warnings);
  }
  return warnings;
}

/**
 * 処理名: 道路警告の収集
 *
 * 処理概要:
 * 道路の形を作らずに、buildRoadNetworkGeometry と同じ警告だけを返す
 *
 * 実装理由:
 * 警告だけが要るエディタの静的検証で、路面・橋・護岸などの形を作る時間をかけないため
 * @param nodes ノード
 * @param edges エッジ
 * @param surface 地形表面（平坦なら省略）
 * @returns 警告一覧
 */
export function collectRoadWarnings(
  nodes: MapNode[],
  edges: MapEdge[],
  surface?: TerrainSurface,
): ProceduralRoadMeshData['warnings'] {
  return roadWarnings(nodes, edges, getCachedRoadLayout(nodes, edges), surface);
}
