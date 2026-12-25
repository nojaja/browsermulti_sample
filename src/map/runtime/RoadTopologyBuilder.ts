/**
 * ノードとエッジを、タイル座標のアンカーと道路区間へ変換する
 */
import { evaluateEdgeCenterline, getProjectTerrainSurface } from '../../domain/index';
import type { MapEdge, MapNode, MapProject } from '../../domain/schema/mapSchema';
import { isRiverEdge } from '../../domain/water/riverNetwork';
import { ELEVATION_STEP_METERS, type ElevationLevel, type TopologyAnchor, type TopologyRoad } from '../MapTypes';

/** タイル座標系（CityMapData のグリッド）への変換情報 */
export interface TileGrid {
  ts: number;
  width: number;
  height: number;
}

/**
 * ワールド座標 → 外周 1 タイルを除いたタイル座標
 * @param g タイルグリッド
 * @param x ワールド X
 * @param y ワールド Y
 * @returns タイル座標
 */
function clampedGridPos(g: TileGrid, x: number, y: number): { x: number; y: number } {
  return {
    x: Math.max(1, Math.min(g.width - 2, Math.round(x / g.ts))),
    y: Math.max(1, Math.min(g.height - 2, Math.round(y / g.ts))),
  };
}

/**
 * 経由点と川だけのノード以外をアンカーへ（標高は 0〜2 段に丸める）
 * @param project マッププロジェクト
 * @param g タイルグリッド
 * @returns アンカー
 */
export function buildAnchors(project: MapProject, g: TileGrid): TopologyAnchor[] {
  const roadNodes = new Set(project.edges.filter((e) => !isRiverEdge(e)).flatMap((e) => [e.from, e.to]));
  const riverNodes = new Set(project.edges.filter(isRiverEdge).flatMap((e) => [e.from, e.to]));
  return project.nodes
    .filter((n) => !n.id.includes('_wp_') && (roadNodes.has(n.id) || !riverNodes.has(n.id)))
    .map((n) => {
      const elev = getProjectTerrainSurface(project).evaluate(n.x, n.y);
      const elevLevel = Math.max(0, Math.min(2, Math.round((n.z || elev.z) / ELEVATION_STEP_METERS))) as ElevationLevel;
      return {
        id: n.id,
        name: n.id,
        gridPos: clampedGridPos(g, n.x, n.y),
        elevation: elevLevel,
        biome: 'shibuya_neon',
        hasTrafficLight: Boolean(n.hasTrafficLight),
      };
    });
}

/**
 * エッジの属性を引き継いだ地上道路の区間
 * @param e エッジ
 * @param id 区間 ID
 * @param from 始点アンカー ID
 * @param to 終点アンカー ID
 * @param routingStyle 経路の引き方
 * @returns 道路区間
 */
function roadSegment(
  e: MapEdge,
  id: string,
  from: string,
  to: string,
  routingStyle: TopologyRoad['routingStyle'],
): TopologyRoad {
  return {
    id,
    from,
    to,
    roadProfile: e.roadProfile,
    medianStyle: e.medianStyle,
    sidewalkLeft: e.sidewalkLeft,
    sidewalkRight: e.sidewalkRight,
    elevation: 1,
    trafficDensity: 0.7,
    routingStyle,
  };
}

/**
 * 曲線・折れ線の途中点アンカー（始点アンカーの標高・バイオームを引き継ぐ）
 * @param g タイルグリッド
 * @param id アンカー ID
 * @param x ワールド X
 * @param y ワールド Y
 * @param fromAnchor 始点アンカー
 * @returns アンカー
 */
function viaAnchor(g: TileGrid, id: string, x: number, y: number, fromAnchor: TopologyAnchor): TopologyAnchor {
  return {
    id,
    name: id,
    gridPos: clampedGridPos(g, x, y),
    elevation: fromAnchor.elevation,
    biome: fromAnchor.biome,
    hasTrafficLight: false,
  };
}

/** エッジをタイルトポロジーへ変換するときの共有状態 */
export interface TopologyBuild {
  g: TileGrid;
  anchors: TopologyAnchor[];
  roads: TopologyRoad[];
}

/**
 * スプラインを 6 区間の折れ線にして道路区間を積む（スプライン評価は道路メッシュと同じ共通ドメイン関数）
 * @param t 共有状態
 * @param e エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @param fromAnchor 始点アンカー
 */
function pushControlPointRoads(t: TopologyBuild, e: MapEdge, a: MapNode, b: MapNode, fromAnchor: TopologyAnchor): void {
  const centerline = evaluateEdgeCenterline(e, a, b);
  const sampleCount = Math.min(8, Math.max(2, centerline.length - 1));
  let prevId = e.from;
  for (let i = 1; i < sampleCount; i++) {
    const idx = Math.floor((i * (centerline.length - 1)) / sampleCount);
    const [sx, sy] = centerline[idx];
    const subId = `${e.id}_cp_${i}`;
    t.anchors.push(viaAnchor(t.g, subId, sx, sy, fromAnchor));
    t.roads.push(roadSegment(e, `${e.id}_seg_${i - 1}`, prevId, subId, 'diagonal_allowed'));
    prevId = subId;
  }
  t.roads.push(roadSegment(e, `${e.id}_seg_last`, prevId, e.to, 'diagonal_allowed'));
}

/**
 * 指定高さのエッジが地形より 2m 以上低い（トンネル）か
 * @param project マッププロジェクト
 * @param e エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @returns トンネルなら true
 */
function isTunnelEdge(project: MapProject, e: MapEdge, a: MapNode, b: MapNode): boolean {
  if (e.elevationMode !== 'custom' || project.terrainCells.length === 0) return false;
  const midGroundZ = getProjectTerrainSurface(project).evaluate((a.x + b.x) * 0.5, (a.y + b.y) * 0.5).z;
  return (e.customHeightMeters ?? 0) - midGroundZ <= -2.0;
}

/**
 * 地上・指定高さのエッジを道路区間へ変換する（高架・トンネルは除く）
 * @param project マッププロジェクト
 * @param t 共有状態（アンカーは途中点が追加される）
 */
export function pushEdgeRoads(project: MapProject, t: TopologyBuild): void {
  const anchorMap = new Map(t.anchors.map((a) => [a.id, a]));
  const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));
  for (const e of project.edges) {
    const ends = surfaceEdgeEnds(project, e, anchorMap, nodeMap);
    if (ends) pushRoadsForEdge(t, e, ends);
  }
}

/** 道路区間へ変換するエッジの両端 */
interface EdgeEnds {
  fromAnchor: TopologyAnchor;
  a: MapNode;
  b: MapNode;
}

/**
 * 道路区間へ変換する地上（または地上扱いの指定高さ）エッジの両端。高架・トンネル・端点不明は null
 * @param project マッププロジェクト
 * @param e エッジ
 * @param anchorMap アンカー ID → アンカー
 * @param nodeMap ノード ID → ノード
 * @returns 両端（変換しないなら null）
 */
function surfaceEdgeEnds(
  project: MapProject,
  e: MapEdge,
  anchorMap: Map<string, TopologyAnchor>,
  nodeMap: Map<string, MapNode>,
): EdgeEnds | null {
  if (e.elevationMode === 'viaduct' || isRiverEdge(e)) return null;
  const fromAnchor = anchorMap.get(e.from);
  const a = nodeMap.get(e.from);
  const b = nodeMap.get(e.to);
  if (!fromAnchor || !anchorMap.get(e.to) || !a || !b) return null;
  return isTunnelEdge(project, e, a, b) ? null : { fromAnchor, a, b };
}

/**
 * エッジの形状（スプライン・直角折れ線・直線）に応じて道路区間を積む
 * @param t 共有状態
 * @param e エッジ
 * @param ends 両端
 */
function pushRoadsForEdge(t: TopologyBuild, e: MapEdge, ends: EdgeEnds): void {
  if (e.controlPoints.length > 0) {
    pushControlPointRoads(t, e, ends.a, ends.b, ends.fromAnchor);
  } else {
    t.roads.push(roadSegment(e, e.id, e.from, e.to, 'diagonal_allowed'));
  }
}
