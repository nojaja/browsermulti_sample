/**
 * 地上の車道・交差点の範囲（地面タイルを車道に重ねないため）
 */
import { type Bounds, pointsBounds } from '../../math/bounds';
import { closestPointOnSegment, pointInPolygon } from '../../math/scalar';
import { roadHalfWidth } from '../../road/profiles';
import { resolveRoadLayout } from '../../road/roadLayout';
import { resolveEdgeEffectiveMode } from '../../road/roadNetwork';
import type { MapProject } from '../../schema/mapSchema';
import type { TerrainSurface } from '../../terrain/terrainSurface';
import { getRiverNetwork } from '../../water/riverNetwork';
import type { CarriagewayEdgeRef, CarriagewayPolyRef, GroundCarriagewayMask, Vec2 } from './StructureTypes';

/**
 * 点列のバウンディングボックスを求める
 * @param pts 点列
 * @param pad 余白 [m]
 * @returns AABB
 */
function computePointsBounds(pts: ReadonlyArray<Vec2>, pad: number): Bounds {
  const { minX, maxX, minY, maxY } = pointsBounds(pts);
  return { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad };
}

/**
 * 矩形が多角形（交差点車道舗装）と重なるか判定する
 * @param x 中心 X
 * @param y 中心 Y
 * @param halfW 半幅
 * @param halfD 半奥行
 * @param radius 矩形の半対角線
 * @param ref 多角形参照
 * @returns 重なる場合 true
 */
function overlapsCarriagewayPoly(
  x: number,
  y: number,
  halfW: number,
  halfD: number,
  radius: number,
  ref: CarriagewayPolyRef,
): boolean {
  if (x + halfW < ref.minX || x - halfW > ref.maxX || y + halfD < ref.minY || y - halfD > ref.maxY) return false;
  const poly = ref.polygon;
  if (pointInPolygon(x, y, poly)) return true;
  // 角だけが多角形に入るときは、中心から角までの間を通る辺が半対角線より近くにある
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    if (closestPointOnSegment(x, y, poly[j][0], poly[j][1], poly[i][0], poly[i][1]).dist <= radius) return true;
  }
  return false;
}

/**
 * 矩形が車道ポリラインと重なるか判定する
 * @param x 中心 X
 * @param y 中心 Y
 * @param halfW 半幅
 * @param halfD 半奥行
 * @param radius 矩形の半対角線
 * @param edge 車道参照
 * @returns 重なる場合 true
 */
function overlapsCarriagewayEdge(
  x: number,
  y: number,
  halfW: number,
  halfD: number,
  radius: number,
  edge: CarriagewayEdgeRef,
): boolean {
  if (x + halfW < edge.minX || x - halfW > edge.maxX || y + halfD < edge.minY || y - halfD > edge.maxY) return false;
  const limit = edge.halfWidth + radius;
  const pts = edge.points;
  for (let i = 0; i + 1 < pts.length; i++) {
    if (closestPointOnSegment(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]).dist <= limit) return true;
  }
  return false;
}

/**
 * 矩形が地上車道領域（車道帯・交差点舗装）と重なるか判定する
 * @param mask 車道マスク
 * @param x 中心 X
 * @param y 中心 Y
 * @param halfW 半幅
 * @param halfD 半奥行
 * @returns 重なる場合 true
 */
export function overlapsCarriageway(
  mask: GroundCarriagewayMask | undefined,
  x: number,
  y: number,
  halfW: number,
  halfD: number,
): boolean {
  if (!mask) return false;
  const radius = Math.hypot(halfW, halfD);
  for (const edge of mask.edges) {
    if (overlapsCarriagewayEdge(x, y, halfW, halfD, radius, edge)) return true;
  }
  for (const j of mask.junctions) {
    if (overlapsCarriagewayPoly(x, y, halfW, halfD, radius, j)) return true;
  }
  return false;
}

/**
 * 地上道路エッジの車道領域参照列を収集する
 * @param layout 道路レイアウト
 * @param edgeMap エッジ辞書
 * @param surface 地形表面
 * @returns 車道エッジ参照列
 */
function collectGroundCarriagewayEdges(
  layout: ReturnType<typeof resolveRoadLayout>,
  edgeMap: Map<string, MapProject['edges'][number]>,
  surface: TerrainSurface | undefined,
): CarriagewayEdgeRef[] {
  const edges: CarriagewayEdgeRef[] = [];
  for (const [edgeId, le] of layout.edges) {
    const e = edgeMap.get(edgeId);
    if (!e || e.kind !== 'road' || le.centerline.length < 2) continue;
    const mid = le.centerline[Math.floor(le.centerline.length / 2)];
    const gz = surface ? surface.heightAt(mid[0], mid[1]) : 0;
    if (resolveEdgeEffectiveMode(e, gz) !== 'ground') continue;
    const hw = roadHalfWidth(e.roadProfile);
    edges.push({ points: le.centerline, halfWidth: hw, ...computePointsBounds(le.centerline, hw) });
  }
  return edges;
}

/**
 * 地上交差点の車道舗装多角形参照列を収集する
 * @param layout 道路レイアウト
 * @param edgeMap エッジ辞書
 * @returns 交差点舗装参照列
 */
function collectGroundJunctionPolys(
  layout: ReturnType<typeof resolveRoadLayout>,
  edgeMap: Map<string, MapProject['edges'][number]>,
): CarriagewayPolyRef[] {
  const junctions: CarriagewayPolyRef[] = [];
  for (const ln of layout.nodes.values()) {
    if (ln.carriageway.length < 3) continue;
    const hasGroundArm = ln.arms.some((arm) => edgeMap.get(arm.edgeId)?.elevationMode !== 'viaduct');
    if (hasGroundArm) junctions.push({ polygon: ln.carriageway, ...computePointsBounds(ln.carriageway, 0) });
  }
  return junctions;
}

/**
 * 地上道路の車道領域と川の帯のマスクを構築する
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @returns 車道領域マスク
 */
export function buildGroundCarriagewayMask(
  project: MapProject,
  surface: TerrainSurface | undefined,
): GroundCarriagewayMask {
  const layout = resolveRoadLayout(project.nodes, project.edges);
  const edgeMap = new Map(project.edges.map((e) => [e.id, e]));
  // 川にも地面のパッドと駐車場を重ねない（river_and_bridge §3）
  const rivers = (getRiverNetwork(project.nodes, project.edges)?.reaches ?? []).map(
    ({ line, halfWidth }): CarriagewayEdgeRef => ({ points: line, halfWidth, ...computePointsBounds(line, halfWidth) }),
  );
  return {
    edges: [...collectGroundCarriagewayEdges(layout, edgeMap, surface), ...rivers],
    junctions: collectGroundJunctionPolys(layout, edgeMap),
  };
}
