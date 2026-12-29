/**
 * 地上の車道・交差点の範囲（地面タイルを車道に重ねないため）
 */
import { type Bounds, pointsBounds } from '../../math/bounds';
import { buildDenseCellIndex, cellRangeOf, type DenseCellIndex, denseCellAt } from '../../math/denseCellIndex';
import { isWithinSegment, pointInPolygon } from '../../math/scalar';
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

/** 車道との重なりを調べる矩形 */
interface QueryRect {
  /** 中心 */
  x: number;
  y: number;
  halfW: number;
  halfD: number;
  /** 半対角線 */
  radius: number;
}

/**
 * 矩形が多角形（交差点車道舗装）と重なるか判定する
 * @param rect 矩形
 * @param ref 多角形参照
 * @returns 重なる場合 true
 */
function overlapsCarriagewayPoly(rect: QueryRect, ref: CarriagewayPolyRef): boolean {
  const { x, y, halfW, halfD, radius } = rect;
  if (x + halfW < ref.minX || x - halfW > ref.maxX || y + halfD < ref.minY || y - halfD > ref.maxY) return false;
  const poly = ref.polygon;
  if (pointInPolygon(x, y, poly)) return true;
  // 角だけが多角形に入るときは、中心から角までの間を通る辺が半対角線より近くにある
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    if (isWithinSegment(x, y, poly[j][0], poly[j][1], poly[i][0], poly[i][1], radius)) return true;
  }
  return false;
}

/**
 * 矩形が車道ポリラインの 1 区間と重なるか判定する
 * @param rect 矩形
 * @param edge 車道参照
 * @param i 区間の番号
 * @returns 重なる場合 true
 */
function overlapsCarriagewayEdge(rect: QueryRect, edge: CarriagewayEdgeRef, i: number): boolean {
  const { x, y, halfW, halfD, radius } = rect;
  if (x + halfW < edge.minX || x - halfW > edge.maxX || y + halfD < edge.minY || y - halfD > edge.maxY) return false;
  const a = edge.points[i];
  const b = edge.points[i + 1];
  return isWithinSegment(x, y, a[0], a[1], b[0], b[1], edge.halfWidth + radius);
}

/** 車道を探す格子の 1 辺 [m] */
const MASK_CELL_METERS = 20;
/** 格子の境目で丸め誤差により取りこぼさないための余裕 [m] */
const MASK_CELL_SLACK = 1e-6;

/** 車道の区間と交差点を引く格子（要素は、全エッジの区間の後に交差点が並ぶ） */
interface CarriagewayIndex {
  cells: DenseCellIndex;
  /** 区間ごとのエッジの番号 */
  edgeOf: number[];
  /** 区間ごとの、エッジの中での番号 */
  segmentOf: number[];
}

/** マスクごとの格子（マスクは作った後に変わらない） */
const indexes = new WeakMap<GroundCarriagewayMask, CarriagewayIndex>();

/**
 * マスクの格子を作る（作成済みならそれを返す）
 * @param mask 車道マスク
 * @returns 格子
 */
function indexOf(mask: GroundCarriagewayMask): CarriagewayIndex {
  const cached = indexes.get(mask);
  if (cached) return cached;
  const edgeOf: number[] = [];
  const segmentOf: number[] = [];
  const bounds: Bounds[] = [];
  mask.edges.forEach(({ points, halfWidth }, e) => {
    for (let i = 0; i + 1 < points.length; i++) {
      edgeOf.push(e);
      segmentOf.push(i);
      bounds.push(computePointsBounds([points[i], points[i + 1]], halfWidth));
    }
  });
  const ranges = [...bounds, ...mask.junctions].map((b) => cellRangeOf(b, MASK_CELL_METERS));
  const index = { cells: buildDenseCellIndex(ranges), edgeOf, segmentOf };
  indexes.set(mask, index);
  return index;
}

/**
 * 矩形が、格子の 1 セルに載る車道の区間か交差点と重なるか判定する
 * @param mask 車道マスク
 * @param index マスクの格子
 * @param cell セル番号
 * @param rect 矩形
 * @returns 重なる場合 true
 */
function overlapsInCell(mask: GroundCarriagewayMask, index: CarriagewayIndex, cell: number, rect: QueryRect): boolean {
  const { cells, edgeOf, segmentOf } = index;
  for (let k = cells.cellStart[cell]; k < cells.cellEnd[cell]; k++) {
    const item = cells.cellItems[k];
    const isHit =
      item < edgeOf.length
        ? overlapsCarriagewayEdge(rect, mask.edges[edgeOf[item]], segmentOf[item])
        : overlapsCarriagewayPoly(rect, mask.junctions[item - edgeOf.length]);
    if (isHit) return true;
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
  const rect = { x, y, halfW, halfD, radius };
  const index = indexOf(mask);
  const reach = radius + MASK_CELL_SLACK;
  const gx1 = Math.floor((x + reach) / MASK_CELL_METERS);
  const gy1 = Math.floor((y + reach) / MASK_CELL_METERS);
  for (let gy = Math.floor((y - reach) / MASK_CELL_METERS); gy <= gy1; gy++) {
    for (let gx = Math.floor((x - reach) / MASK_CELL_METERS); gx <= gx1; gx++) {
      if (overlapsInCell(mask, index, denseCellAt(index.cells, gx, gy), rect)) return true;
    }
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
