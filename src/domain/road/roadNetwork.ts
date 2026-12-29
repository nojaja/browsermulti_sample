import { isRailEdge } from '../rail/railEdge';
import { edgeStationSpans, platformArea } from '../rail/railStations';
import type { MapEdge, MapNode, TerrainCell } from '../schema/mapSchema';
import { type TerrainSurface, buildTerrainSurface } from '../terrain/terrainSurface';
import { getRiverLevels } from '../water/riverSurface';
import type { Vec2 } from './centerline';
import {
  type FittedDeck,
  type FittedRim,
  SOUND_WALL_HEIGHT,
  collectFittedRims,
  planDeckFittings,
} from './deckFittings';
import { groupEdgesByNode } from './edgeIncidence';
import {
  type ExpresswayEnd,
  type ExpresswaySign,
  expresswayEnd,
  isExpressway,
  planExpresswaySigns,
} from './expressway';
import { collectDeckRefs } from './expresswayPillars';
import { createGroundFootprint } from './groundFootprint';
import { buildEdgeCenterlineEntry, projectCenterlineZ } from './network/CenterlineProfile';
import { createDeckProfile } from './network/DeckProfile';
import {
  STEEP_CLIFF_RAMP_GRADE,
  computeRampOffsets,
  isCustomLevelJunction,
  isElevatedJunction,
} from './network/EdgeElevation';
import { mergeSideAt, planExpresswayForkMarkings } from './network/ExpresswayMerge';
import { emitNodeDecals } from './network/JunctionDecals';
import { buildGroundNodeLevelMap, createJunctionZFn, isStraightCrossing } from './network/JunctionLevel';
import { buildJunctionSurfaces, emitJunctionOutlines } from './network/JunctionSurfaces';
import {
  DASH_SETBACK_FROM_MOUTH,
  buildEdgeMarkings,
  buildExpresswayMarkings,
  dashSetbackAt,
  edgeEndContext,
} from './network/LaneMarkings';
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
import { emitRightTurnMarkings, pushWhiteQuad } from './network/RightTurnMarkings';
import { emitRiverBridgesAndBanks } from './network/RiverBridges';
import { buildEdgeRibbons, pushEdgeWarnings } from './network/RoadRibbons';
import { type GroundKindAt, buildRoadside } from './network/Roadside';
import { emitStationSupports } from './network/StationSupports';
import { planEdgeGuardrails, planWallGuardrails, wallGuardrailBarriers } from './network/WallGuardrails';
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
import { VIADUCT_BARRIER_HEIGHT, type GroundRoadRef, type ViaductPillarBox } from './viaductStructure';

export { type ProceduralRoadMeshData, computeRailBallastHalfWidth } from './network/NetworkTypes';
export { VIADUCT_HEIGHT_OFFSET_METERS, resolveEdgeEffectiveMode } from './network/EdgeElevation';

/**
 * 地上の交差点の舗装を、扇形に張るときの中心
 * @param ln レイアウトノード
 * @param node ノード
 * @param level 交差点の面（無ければ平坦）
 * @returns 中心（扇形に張らない交差点なら undefined）
 */
function fanCenterOf(ln: LayoutNode, node: MapNode, level: GroundNodeLevel | undefined): Vec2 | undefined {
  return level === undefined || isStraightCrossing(ln) ? [node.x, node.y] : undefined;
}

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
 * @returns 交差点コア・デカール・高架の外周の壁高欄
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
): { core: ProceduralRoadMeshData['intersectionCores'][number] | null; decals: Decal[]; rims: FittedRim[] } {
  const armEdges = ln.arms.map((arm) => edgeMap.get(arm.edgeId)).filter((e): e is MapEdge => !!e);
  if (armEdges.length > 0 && armEdges.every((e) => isRailEdge(e))) {
    emitRailNodeJoint(ln, node, armEdges, edgeMap, layoutEdges, terrain, sinks);
    return { core: null, decals: [], rims: [] };
  }
  const level = junctionLevelZ.get(node.id);
  const isViaductJunc = isElevatedJunction(armEdges);
  const isElevated = isViaductJunc || isCustomLevelJunction(armEdges);
  const jz = createJunctionZFn(node, armEdges, terrain, level);
  const hasPavement = ln.carriageway.length >= 3;
  if (hasPavement) {
    buildJunctionSurfaces(ln, jz, sinks, isViaductJunc, isElevated ? undefined : fanCenterOf(ln, node, level));
    emitJunctionOutlines(ln, terrain.surface && level, sinks);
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
  for (const quad of planExpresswayForkMarkings(ln, edgeMap)) pushWhiteQuad(quad, jz, sinks.markings.white);
  if (!isElevated) emitRightTurnMarkings(ln, node, edgeMap, jz, sinks.markings.white);
  const core = hasPavement ? { nodeId: node.id, polygon: ln.carriageway } : null;
  return { core, decals, rims: collectFittedRims(ln, edgeMap, jz) };
}

/**
 * 川の上の点か
 * @param terrain 地形
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 川の上なら true
 */
function isOverRiver(terrain: TerrainRef, x: number, y: number): boolean {
  return (terrain.riverBedAt?.(x, y) ?? null) !== null;
}

/**
 * 直前に積んだ車道・歩道の三角形が、地上の道路の路面かを記録する（川に架かる所は橋なので、地上に含めない）
 * @param sinks メッシュ出力先
 * @param terrain 地形
 * @param isGround 地上の道路・交差点か
 */
function markGroundSurfaces(sinks: Sinks, terrain: TerrainRef, isGround: boolean): void {
  for (const sink of [sinks.road, sinks.sidewalk]) {
    sink.markOnGround((x, y) => isGround && !isOverRiver(terrain, x, y));
  }
}

/**
 * 地上の道路の外縁に沿って、斜面・擁壁・ガードレールを作る（すべての路面を積んだ後に呼ぶ）
 * @param nodes ノード配列
 * @param edges エッジ配列
 * @param sinks メッシュ出力先（擁壁を足す）
 * @param terrain 地形
 * @param kindAt 地面の種別（省略時は区別しない）
 * @returns 斜面とガードレール
 */
function emitRoadside(
  nodes: readonly MapNode[],
  edges: readonly MapEdge[],
  sinks: Sinks,
  terrain: TerrainRef,
  kindAt: GroundKindAt = () => undefined,
): Pick<ProceduralRoadMeshData, 'roadsideSlopeVertices' | 'wallGuardrails' | 'guardrailBarriers'> {
  const { surface } = terrain;
  if (!surface) {
    const edgeRails = planEdgeGuardrails(nodes, edges, () => 0);
    return {
      roadsideSlopeVertices: new Float32Array(0),
      wallGuardrails: edgeRails,
      guardrailBarriers: wallGuardrailBarriers(edgeRails),
    };
  }
  const roads = createGroundFootprint(
    [sinks.road, sinks.sidewalk].map((s) => ({
      vertices: Float32Array.from(s.data),
      onGround: Uint8Array.from(s.onGround),
    })),
  );
  const side = buildRoadside(sinks.outlines, {
    surface,
    roadAt: roads.heightAt,
    /**
     * 川の上か
     * @param x ワールド X
     * @param y ワールド Y
     * @returns 川の上なら true
     */
    isRiver: (x, y) => isOverRiver(terrain, x, y),
    kindAt,
  });
  for (const wall of side.walls) sinks.retainingWalls.push(wall);
  const edgeRails = planEdgeGuardrails(nodes, edges, (x, y) => roads.heightAt(x, y) ?? surface.meshHeightAt(x, y));
  const wallGuardrails = [...planWallGuardrails(side.wallTops), ...edgeRails];
  return {
    roadsideSlopeVertices: Float32Array.from(side.slopes.data),
    wallGuardrails,
    guardrailBarriers: wallGuardrailBarriers(wallGuardrails),
  };
}

/**
 * 地上の交差点か（地上の路面標高があるか、つながる線がすべて地上）
 * @param ln レイアウトノード
 * @param edgeMap エッジ ID → エッジ
 * @param junctionLevelZ 地上交差点路面標高マップ
 * @returns 地上の交差点なら true
 */
function isGroundNode(
  ln: LayoutNode,
  edgeMap: Map<string, MapEdge>,
  junctionLevelZ: Map<string, GroundNodeLevel>,
): boolean {
  return junctionLevelZ.has(ln.nodeId) || ln.arms.every((arm) => edgeMap.get(arm.edgeId)?.elevationMode === 'ground');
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
  /**
   * 端から交差点とみなす長さ（口元の先の横断歩道まで含む）
   * @param nodeId 端のノード
   * @param trim ノードから口元までの長さ [m]
   * @returns 長さ [m]（道路が 3 本以上つながらない端は 0）
   */
  const junctionReach = (nodeId: string, trim: number): number => {
    const roads = layout.nodes.get(nodeId)?.arms.filter((arm) => edgeMap.get(arm.edgeId)?.kind === 'road') ?? [];
    return roads.length < 3 ? 0 : trim + DASH_SETBACK_FROM_MOUTH;
  };
  for (const [edgeId, le] of layout.edges) {
    const e = edgeMap.get(edgeId);
    if (!e || e.kind !== 'road' || e.elevationMode !== 'ground') continue;
    out.push({
      junctionEnds: [junctionReach(e.from, le.trimStart), junctionReach(e.to, le.trimEnd)],
      pts: le.centerline,
      halfWidth: ROAD_WIDTH_METERS[e.roadProfile] * 0.5,
      hasMedian: MEDIAN_PROFILES.has(e.roadProfile),
      sidewalkWidth: Math.max(SIDEWALK_WIDTH_METERS[e.sidewalkLeft], SIDEWALK_WIDTH_METERS[e.sidewalkRight]),
    });
  }
  return out;
}

/**
 * 高速道路の線に専用の標示を出し、標識の配置を決める（road_geometry_and_junction §9.7）
 * @param edge エッジ
 * @param line 中心線と標高
 * @param setback 口元から停止線までの距離（始点側・終点側）
 * @param edgesByNode ノード ID → 接続エッジ
 * @param layout 道路レイアウト
 * @param edgeMap エッジ ID → エッジ
 * @param sinks メッシュ出力先
 * @returns 標識（高速道路でなければ空）
 */
function emitExpresswayFurniture(
  edge: MapEdge,
  line: EdgeCenterlineEntry,
  setback: [number, number],
  edgesByNode: Map<string, MapEdge[]>,
  layout: RoadLayout,
  edgeMap: Map<string, MapEdge>,
  sinks: Sinks,
): ExpresswaySign[] {
  if (!isExpressway(edge)) return [];
  /**
   * 端の情報
   * @param id 端のノード ID
   * @param distance 口元から停止線までの距離
   * @returns 端の情報
   */
  const endAt = (id: string, distance: number): ExpresswayEnd => ({
    ...expresswayEnd(edge, edgesByNode.get(id) ?? [], distance),
    mergeSide: mergeSideAt(layout.nodes.get(id), edge, edgeMap),
  });
  const ends: [ExpresswayEnd, ExpresswayEnd] = [endAt(edge.from, setback[0]), endAt(edge.to, setback[1])];
  buildExpresswayMarkings(edge, line.pts, line.centerZs, ends, sinks.markings);
  return planExpresswaySigns(edge, line.pts, line.centerZs, ends);
}

/**
 * ベクター道路グラフから 4 レイヤープロシージャル道路メッシュと交差点コアを生成する
 * （road_geometry_and_junction_spec.md）
 * @param nodes 交差点ノード配列
 * @param edges 道路エッジ配列
 * @param terrainCells 地形セル（省略時は平坦＝ノード標高補間）
 * @param chunksX 地形の横チャンク数
 * @param surface 地形表面（省略時は terrainCells と、このグラフの地上道路の道路帯から構築する）
 * @param kindAt 地面の種別（道路脇の斜面の色と、水面を避けるため。省略時は区別しない）
 * @returns 4レイヤーメッシュ・デカール・プロップ・交差点コア・警告一覧
 */
export function buildRoadNetworkGeometry(
  nodes: MapNode[],
  edges: MapEdge[],
  terrainCells?: TerrainCell[],
  chunksX?: number,
  surface?: TerrainSurface,
  kindAt?: GroundKindAt,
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
  terrain.expresswayDecks = collectDeckRefs(edges, layout, (e) => computeRampOffsets(e, edgesByNode));
  terrain.deck = createDeckProfile(edges, layout, terrain, junctionLevelZ);
  const edgeCenterlines = new Map<string, EdgeCenterlineEntry>();
  const decals: Decal[] = [];
  const intersectionCores: ProceduralRoadMeshData['intersectionCores'] = [];
  const expresswaySigns: ExpresswaySign[] = [];
  const fittedDecks: FittedDeck[] = [];
  const fittedRims: FittedRim[] = [];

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
    const deckCount = sinks.viaductDecks.length;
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
    markGroundSurfaces(sinks, terrain, edge.elevationMode === 'ground');
    fittedDecks.push({ edge, pts, centerZs, own: new Set(sinks.viaductDecks.slice(deckCount)) });
    emitStationSupports(stations, a.z, terrain, groundRoads, { layout, edgeMap }, sinks);
    const ends: [EdgeEndContext, EdgeEndContext] = [
      edgeEndContext(layout.nodes.get(edge.from), a, setback[0], edgeMap),
      edgeEndContext(layout.nodes.get(edge.to), b, setback[1], edgeMap),
    ];
    buildEdgeMarkings(edge, pts, surfaceAt ?? ((p) => projectCenterlineZ(pts, centerZs, p)), ends, sinks.markings);
    expresswaySigns.push(...emitExpresswayFurniture(edge, entry, setback, edgesByNode, layout, edgeMap, sinks));
  }

  for (const [nodeId, ln] of layout.nodes) {
    const node = nodeMap.get(nodeId);
    if (!node) continue;
    const out = buildNodeOutputs(ln, node, edgeMap, layout.edges, terrain, junctionLevelZ, edgeCenterlines, sinks);
    markGroundSurfaces(sinks, terrain, isGroundNode(ln, edgeMap, junctionLevelZ));
    if (out.core) intersectionCores.push(out.core);
    decals.push(...out.decals);
    fittedRims.push(...out.rims);
  }

  const fittings = emitDeckFittings(fittedDecks, fittedRims, sinks);
  const riverBankWalls = emitRiverBridgesAndBanks(edges, layout, edgeCenterlines, river, terrain.surface, sinks);
  const roadside = emitRoadside(nodes, edges, sinks, terrain, kindAt);
  const pillarCapVerts = buildPillarCapVertices(sinks.viaductPillars);

  return {
    railBedRanges: sinks.railBedRanges,
    layer1RoadVertices: new Float32Array(sinks.road.data),
    layer1SidewalkVertices: new Float32Array(sinks.sidewalk.data),
    layer1RoadOnGround: Uint8Array.from(sinks.road.onGround),
    layer1SidewalkOnGround: Uint8Array.from(sinks.sidewalk.onGround),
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
    expresswaySigns,
    ...roadside,
    ...fittings,
    warnings,
  };
}

/**
 * 高架道路の防音壁と照明柱を計画し、防音壁の当たり判定を壁高欄の上に加える
 * @param fitted 線と、その床版
 * @param rims 合流・分岐の口元の外周
 * @param sinks 出力先
 * @returns 付属物（無ければ空）
 */
function emitDeckFittings(
  fitted: readonly FittedDeck[],
  rims: readonly FittedRim[],
  sinks: Sinks,
): Pick<ProceduralRoadMeshData, 'deckFittings'> {
  const deckFittings = planDeckFittings(fitted, rims, sinks.viaductDecks);
  for (const { x0, y0, z0, x1, y1, z1 } of deckFittings?.walls ?? []) {
    const zBottom = (z0 + z1) / 2 + VIADUCT_BARRIER_HEIGHT;
    sinks.viaductBarriers.push({ x0, y0, x1, y1, zBottom, zTop: zBottom + SOUND_WALL_HEIGHT });
  }
  return deckFittings ? { deckFittings } : {};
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
