import { isOutsidePackedBounds, pointsBounds } from '../math/bounds';
import { buildDenseCellIndex, cellRangeOf, type DenseCellIndex, denseCellAt } from '../math/denseCellIndex';
import { selectBlueprintRendezvous } from '../math/prng';
import { pointInPolygon, segmentProjectionT } from '../math/scalar';
import { isPavedEdge, isRailEdge } from '../rail/railEdge';
import { evaluateEdgeCenterline } from '../road/centerline';
import { getProjectTerrainSurface } from '../road/roadCorridor';
import { getCachedRoadLayout, type RoadLayout } from '../road/roadLayout';
import {
  type BlueprintSlot,
  CHUNK_METERS,
  type MapEdge,
  type MapNode,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  PLACEMENT_BLOCKS_PER_CHUNK,
  type RoadProfileId,
  type ZoningArea,
} from '../schema/mapSchema';
import { getRiverNetwork } from '../water/riverNetwork';

export interface BlockPlacementResult {
  bx: number;
  by: number;
  assetId: string;
  rotationRad: number;
  isFallback: boolean;
}

const ROAD_CLEARANCE_HALF_METERS: Record<RoadProfileId, number> = {
  R1_1L: 7.0,
  R1_2L: 8.5,
  R2_4L: 12.0,
  R3_4L_MED: 14.0,
  R4_6L_MED: 17.5,
};

type Grid<T> = T[][];
export type RoadNormal = { nx: number; ny: number };
type CandidateBlock = { bx: number; by: number; priority: number };
type Polyline = Array<[number, number]>;

/** 中心線の外接矩形に足す余裕 [m]（射影の丸め誤差で、縁の上の点を落とさないため） */
const BOUNDS_SLACK = 1e-6;

const centerlineBounds = new WeakMap<Polyline, Float64Array>();

/**
 * レイアウトが生成した中心線の外接矩形を保持する。
 * @param pts 曲げ・角丸めを適用した中心線
 * @returns 余裕の分だけ広げた [minX, minY, maxX, maxY]
 */
function getCenterlineBounds(pts: Polyline): Float64Array {
  const cached = centerlineBounds.get(pts);
  if (cached) return cached;
  const { minX, minY, maxX, maxY } = pointsBounds(pts);
  const b = Float64Array.of(minX - BOUNDS_SLACK, minY - BOUNDS_SLACK, maxX + BOUNDS_SLACK, maxY + BOUNDS_SLACK);
  centerlineBounds.set(pts, b);
  return b;
}

/** 道路の占有半幅の最大 [m] */
const MAX_ROAD_CLEARANCE = Math.max(...Object.values(ROAD_CLEARANCE_HALF_METERS));

/** エッジ 1 本あたりの外接矩形の数値の数（minX, minY, maxX, maxY） */
const EDGE_BOUNDS_STRIDE = 4;

/** 近くのエッジを引く格子の 1 辺 [m] */
const NEAR_CELL_METERS = 20;
/** 格子で引ける距離の上限 [m]（草木の判定に使う、最大の占有半幅＋余白を含む） */
const NEAR_REACH_METERS = 24;

/** 占有判定の絞り込みに使う、レイアウトごとの作業データ */
interface EdgeScan {
  edges: MapEdge[];
  /** エッジごとの [minX, minY, maxX, maxY] */
  bounds: Float64Array;
  /** エッジごとの占有半幅 [m] */
  clearances: Float64Array;
  /** 全エッジの番号（格子を使わないときの候補） */
  all: Int32Array;
  /** 各点から NEAR_REACH_METERS 以内にありうるエッジの格子（中心線の無いエッジがあれば null） */
  near: DenseCellIndex | null;
  /** 直前の問い合わせで最寄りだったエッジの番号（次の問い合わせの距離の上限を決めるためだけに使い、結果には影響しない） */
  lastNearest: number;
}

const edgeScans = new WeakMap<RoadLayout, EdgeScan>();

/** 直前の最寄りエッジから決めた上限に足す余裕 [m]（同じ距離のエッジを丸め誤差で落とさないため） */
const SEED_LIMIT_SLACK = 1e-6;

/**
 * 外接矩形を NEAR_REACH_METERS だけ広げて格子に載せる
 * @param bounds エッジごとの外接矩形
 * @returns 格子（果ての無い矩形があれば null）
 */
function buildNearIndex(bounds: Float64Array): DenseCellIndex | null {
  if (!bounds.every(Number.isFinite)) return null;
  return buildDenseCellIndex(
    Array.from({ length: bounds.length / EDGE_BOUNDS_STRIDE }, (_, i) => {
      const [minX, minY, maxX, maxY] = bounds.subarray(i * EDGE_BOUNDS_STRIDE, (i + 1) * EDGE_BOUNDS_STRIDE);
      const reach = NEAR_REACH_METERS;
      return cellRangeOf(
        { minX: minX - reach, minY: minY - reach, maxX: maxX + reach, maxY: maxY + reach },
        NEAR_CELL_METERS,
      );
    }),
  );
}

/**
 * エッジごとの中心線の外接矩形を、エッジの並び順に詰めた作業データを返す（レイアウトごとに 1 度だけ作る）。
 * 占有判定は全ブロック × 全エッジで呼ばれるため、ノードやレイアウトの Map を引く前に遠いエッジを除くために使う。
 * レイアウトに中心線の無いエッジは無限に広い矩形にし、ここでは除外しない。
 * @param edges エッジ配列
 * @param layout 道路レイアウト
 * @returns 絞り込み用の作業データ
 */
function getEdgeScan(edges: MapEdge[], layout: RoadLayout): EdgeScan {
  const cached = edgeScans.get(layout);
  if (cached) return cached;
  const everywhere = [-Infinity, -Infinity, Infinity, Infinity];
  const bounds = new Float64Array(edges.length * EDGE_BOUNDS_STRIDE);
  edges.forEach((edge, i) => {
    const line = layout.edges.get(edge.id)?.centerline;
    bounds.set(line ? getCenterlineBounds(line) : everywhere, i * EDGE_BOUNDS_STRIDE);
  });
  const clearances = Float64Array.from(edges, (edge) => ROAD_CLEARANCE_HALF_METERS[edge.roadProfile]);
  const all = Int32Array.from(edges, (_, i) => i);
  const scan: EdgeScan = { edges, bounds, clearances, all, near: buildNearIndex(bounds), lastNearest: 0 };
  edgeScans.set(layout, scan);
  return scan;
}

/**
 * 処理名: 地下化したカスタム高エッジの判定
 *
 * 処理概要:
 * カスタム高さのエッジが地面より 2m 以上低い（地下を通る）かを判定する
 *
 * 実装理由:
 * 地下を通る道路は地上の建物配置を妨げないため、占有判定から除外する
 * @param project 対象マップ
 * @param edge 対象エッジ
 * @param wx ワールド X (m)
 * @param wy ワールド Y (m)
 * @returns 地下を通るエッジの場合は true
 */
function isUndergroundCustomEdge(project: MapProject, edge: MapEdge, wx: number, wy: number): boolean {
  if (edge.elevationMode !== 'custom') return false;
  const groundZ = project.terrainCells.length > 0 ? getProjectTerrainSurface(project).evaluate(wx, wy).z : 0;
  return (edge.customHeightMeters ?? 0) - groundZ <= -2.0;
}

/**
 * 処理名: ポリライン最近接点
 *
 * 処理概要:
 * ポリラインの各線分への最近接点のうち最も近いものの距離と法線を返す（同距離は先の線分を優先）
 *
 * 実装理由:
 * 道路占有判定でエッジ単位の最短距離と配置向きの法線を得るため
 * @param pts ポリライン頂点列
 * @param wx ワールド X (m)
 * @param wy ワールド Y (m)
 * @param limit 占有判定または最寄り道路を更新できる距離の上限
 * @returns 上限未満の最短距離と法線。該当する線分がなければ null
 */
function closestPointOnPolyline(
  pts: Polyline,
  wx: number,
  wy: number,
  limit: number,
): ({ dist: number } & RoadNormal) | null {
  if (isOutsidePackedBounds(getCenterlineBounds(pts), 0, wx, wy, limit)) return null;
  let best = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const hit = closestPointOnSegment(wx, wy, pts[i], pts[i + 1], limit);
    if (hit) {
      best = hit;
      limit = hit.dist;
    }
  }
  return best;
}

/**
 * エッジ 1 本の中心線への最近接点を、占有判定の対象になる場合だけ求める
 * @param project 対象マップ
 * @param nodeMap ノード ID からノードへの対応
 * @param layout 道路レイアウト
 * @param edge 対象エッジ
 * @param wx ワールド X (m)
 * @param wy ワールド Y (m)
 * @param limit 距離の上限
 * @returns 上限未満の最短距離と法線。端点の無いエッジ・地下のエッジ・上限以上なら null
 */
function closestPointOnEdge(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  layout: RoadLayout,
  edge: MapEdge,
  wx: number,
  wy: number,
  limit: number,
): ({ dist: number } & RoadNormal) | null {
  const nA = nodeMap.get(edge.from);
  const nB = nodeMap.get(edge.to);
  if (!nA || !nB || isUndergroundCustomEdge(project, edge, wx, wy)) return null;
  const pts = layout.edges.get(edge.id)?.centerline ?? evaluateEdgeCenterline(edge, nA, nB);
  return closestPointOnPolyline(pts, wx, wy, limit);
}

/**
 * 最寄り道路を探す距離の最初の上限。
 * 近い地点が続けて問い合わされるので、直前の最寄りエッジまでの距離を使って遠いエッジを除く。
 * @param project 対象マップ
 * @param nodeMap ノード ID からノードへの対応
 * @param layout 道路レイアウト
 * @param scan 絞り込み用の作業データ
 * @param wx ワールド X (m)
 * @param wy ワールド Y (m)
 * @returns 距離の上限（直前のエッジが判定の対象外なら無限大）
 */
function seedNearestLimit(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  layout: RoadLayout,
  scan: EdgeScan,
  wx: number,
  wy: number,
): number {
  const edge = scan.edges.at(scan.lastNearest);
  const hit = edge ? closestPointOnEdge(project, nodeMap, layout, edge, wx, wy, Infinity) : null;
  return hit ? hit.dist + SEED_LIMIT_SLACK : Infinity;
}

/** 川の帯から、建物などを置かない距離 [m]（10m ブロックの中心から角まで＋余裕。river_and_bridge §3） */
const RIVER_CLEARANCE = 8;

const roadEdges = new WeakMap<MapEdge[], MapEdge[]>();

/**
 * 川と立入禁止の柵を除いたエッジ（どちらも無ければ元の配列。同じ配列には同じ結果を返す）
 * @param project 対象マップ
 * @returns 道路・線路のエッジ
 */
function roadEdgesOf(project: MapProject): MapEdge[] {
  const hit = roadEdges.get(project.edges);
  if (hit) return hit;
  const edges = project.edges.every(isPavedEdge) ? project.edges : project.edges.filter(isPavedEdge);
  roadEdges.set(project.edges, edges);
  return edges;
}

/**
 * 川の帯と、その近くか
 * @param project 対象マップ
 * @param wx ワールド X (m)
 * @param wy ワールド Y (m)
 * @returns 建物などを置かない範囲なら true
 */
function isNearRiver(project: MapProject, wx: number, wy: number): boolean {
  const reaches = getRiverNetwork(project.nodes, project.edges)?.reaches ?? [];
  return reaches.some((r) => closestPointOnPolyline(r.line, wx, wy, r.halfWidth + RIVER_CLEARANCE) !== null);
}

/**
 * 点から limit 以内にありうるエッジの番号を、エッジの並び順で返す（近い範囲だけなら格子から引く）
 * @param scan 絞り込み用の作業データ
 * @param wx ワールド X (m)
 * @param wy ワールド Y (m)
 * @param limit 最寄り道路を探す距離の上限 [m]
 * @returns 番号の配列と、その中の範囲（to は含まない）
 */
function candidateEdges(
  scan: EdgeScan,
  wx: number,
  wy: number,
  limit: number,
): { items: Int32Array; from: number; to: number } {
  const { near, all } = scan;
  if (!near || limit > NEAR_REACH_METERS) return { items: all, from: 0, to: all.length };
  const cell = denseCellAt(near, Math.floor(wx / NEAR_CELL_METERS), Math.floor(wy / NEAR_CELL_METERS));
  return { items: near.cellItems, from: near.cellStart[cell], to: near.cellEnd[cell] };
}

/**
 * 指定ワールド座標 (wx, wy) が道路グラフ占有領域・川と衝突するか判定する（スプライン曲線対応）
 * @param project 対象マップ
 * @param nodeMap ノード ID からノードへの対応
 * @param wx ワールド X (m)
 * @param wy ワールド Y (m)
 * @param nearestWithin 最寄り道路を探す距離の上限 (m)。これ以上遠い道路は「無い」とみなす（占有の有無は変わらない）
 * @returns 占有の有無、最寄り道路までの距離とその道路の占有半幅、最寄り道路からの法線
 */
export function isWorldPointBlockedByGraph(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  wx: number,
  wy: number,
  nearestWithin = Infinity,
): { blocked: boolean; minRoadDist: number; minClearance: number; bestNormal: RoadNormal } {
  let blocked = isNearRiver(project, wx, wy);
  let minRoadDist = Infinity;
  let minClearance = 0;
  let bestNormal: RoadNormal = { nx: 0, ny: 1 };
  const edges = roadEdgesOf(project);
  // 見た目の道路と同じ中心線（角丸め・浅角度の L 字曲げ適用後）で占有を判定する
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  const scan = getEdgeScan(edges, layout);
  let nearestLimit =
    nearestWithin < Infinity ? nearestWithin : seedNearestLimit(project, nodeMap, layout, scan, wx, wy);

  const { items, from, to } = candidateEdges(scan, wx, wy, nearestLimit);
  for (let k = from; k < to; k++) {
    const i = items[k];
    const clearance = scan.clearances[i];
    const limit = Math.max(clearance, nearestLimit);
    if (isOutsidePackedBounds(scan.bounds, i * EDGE_BOUNDS_STRIDE, wx, wy, limit)) continue;
    const hit = closestPointOnEdge(project, nodeMap, layout, edges[i], wx, wy, limit);
    if (!hit) continue;
    if (hit.dist < clearance) blocked = true;
    if (hit.dist < Math.min(minRoadDist, nearestWithin)) {
      minRoadDist = hit.dist;
      nearestLimit = Math.min(nearestLimit, hit.dist);
      minClearance = clearance;
      bestNormal = { nx: hit.nx, ny: hit.ny };
      scan.lastNearest = i;
    }
  }
  return { blocked, minRoadDist, minClearance, bestNormal };
}

/**
 * 草・木を置いてよい点か（道路・線路の占有範囲と川を避け、最寄りの道路からさらに margin だけ離す）
 * @param project 対象マップ
 * @param nodeMap ノード ID からノードへの対応
 * @param wx ワールド X (m)
 * @param wy ワールド Y (m)
 * @param margin 占有範囲の外側に空ける距離 (m)
 * @returns 置いてよければ true
 */
export function isClearOfRoads(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  wx: number,
  wy: number,
  margin: number,
): boolean {
  // これより遠い道路は、どの幅でも妨げにならない
  const reach = MAX_ROAD_CLEARANCE + margin;
  const hit = isWorldPointBlockedByGraph(project, nodeMap, wx, wy, reach);
  return !hit.blocked && hit.minRoadDist >= hit.minClearance + margin;
}

/**
 * 指定ワールド座標が道路（線路を除く）の占有領域か川と重なるか
 * @param project 対象マップ
 * @param nodeMap ノード ID からノードへの対応
 * @param wx ワールド X (m)
 * @param wy ワールド Y (m)
 * @returns 重なるなら true
 */
export function isWorldPointBlockedByRoad(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  wx: number,
  wy: number,
): boolean {
  if (isNearRiver(project, wx, wy)) return true;
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  return roadEdgesOf(project).some(
    (e) =>
      !isRailEdge(e) &&
      closestPointOnEdge(project, nodeMap, layout, e, wx, wy, ROAD_CLEARANCE_HALF_METERS[e.roadProfile]) !== null,
  );
}

/**
 * 処理名: 線分最近接点
 *
 * 処理概要:
 * 点から線分への最近接点までの距離と、最近接点から点へ向かう単位法線を求める
 *
 * 実装理由:
 * 道路中心線との距離判定と、建物を道路へ向ける角度の算出に使うため
 * @param px 点 X
 * @param py 点 Y
 * @param a 線分始点
 * @param b 線分終点
 * @param limit 距離の上限
 * @returns 上限未満の距離と単位法線（距離 0 の場合は (0, 1)）。上限以上なら null
 */
function closestPointOnSegment(
  px: number,
  py: number,
  a: [number, number],
  b: [number, number],
  limit: number,
): ({ dist: number } & RoadNormal) | null {
  const t = segmentProjectionT(px, py, a[0], a[1], b[0], b[1], 1e-9);
  const dx = px - (a[0] + (b[0] - a[0]) * t);
  const dy = py - (a[1] + (b[1] - a[1]) * t);
  if (Math.max(Math.abs(dx), Math.abs(dy)) > limit) return null;
  const dist = Math.hypot(dx, dy);
  if (dist < limit) {
    return {
      dist,
      nx: dist > 1e-6 ? dx / dist : 0,
      ny: dist > 1e-6 ? dy / dist : 1,
    };
  }
  return null;
}

/**
 * 処理名: 最優先ゾーニング領域の検索
 *
 * 処理概要:
 * 点を含むゾーニング領域のうち優先度が最も高いもの（同優先度は ID 昇順）を返す
 *
 * 実装理由:
 * 重なったゾーニングでも決定論的に 1 つの領域を選ぶため
 * @param areas ゾーニング領域一覧
 * @param x 点 X
 * @param y 点 Y
 * @returns 該当領域（無い場合は undefined）
 */
export function findTopPriorityArea(areas: ZoningArea[], x: number, y: number): ZoningArea | undefined {
  let best: ZoningArea | undefined;
  for (const area of areas) {
    if (!pointInPolygon(x, y, area.polygon)) continue;
    if (!best || area.priority > best.priority || (area.priority === best.priority && area.id < best.id)) {
      best = area;
    }
  }
  return best;
}

/**
 * 処理名: 道路向き角度の 90° スナップ
 *
 * 処理概要:
 * 道路から建物へ向かう法線の逆向き（建物から道路へ向く角度）を 90° 単位に丸める
 *
 * 実装理由:
 * 沿道の建物正面を道路へ揃えるため
 * @param nx 法線 X
 * @param ny 法線 Y
 * @returns 回転角 (rad)
 */
export function snapAngleTo90Deg(nx: number, ny: number): number {
  const raw = Math.atan2(-ny, -nx);
  return Math.round(raw / (Math.PI / 2)) * (Math.PI / 2);
}

/**
 * 処理名: 配置ブロック中心のワールド座標
 * @param cx チャンク X インデックス
 * @param cy チャンク Y インデックス
 * @param bx チャンク内ブロック X
 * @param by チャンク内ブロック Y
 * @returns ブロック中心 [wx, wy] (m)
 */
export function blockCenter(cx: number, cy: number, bx: number, by: number): [number, number] {
  return [
    cx * CHUNK_METERS + (bx + 0.5) * PLACEMENT_BLOCK_METERS,
    cy * CHUNK_METERS + (by + 0.5) * PLACEMENT_BLOCK_METERS,
  ];
}

/**
 * 処理名: 非建物ロール判定
 *
 * 処理概要:
 * タイルロールが公園・水域か（tileRoles 定義済みで未指定のブロックは公園扱い）を判定する
 *
 * 実装理由:
 * エディタでロールを塗ったマップでは、塗られていないブロックに建物を置かないため
 * @param project 対象マップ
 * @param globalBx ワールド全体でのブロック X
 * @param globalBy ワールド全体でのブロック Y
 * @returns 建物を置かないロールの場合は true
 */
function isNonBuildingRole(project: MapProject, globalBx: number, globalBy: number): boolean {
  if (project.tileRoles === undefined) return false;
  const role = project.tileRoles[`${globalBx},${globalBy}`] ?? 'park';
  return role === 'park' || role === 'plaza' || role === 'water';
}

/**
 * 処理名: 正方グリッド生成
 * @param n 一辺のブロック数
 * @param init 列・行の番号から、そのマスの値を作る関数
 * @returns n×n グリッド
 */
function makeGrid<T>(n: number, init: (bx: number, by: number) => T): Grid<T> {
  return Array.from({ length: n }, (_row, by) => Array.from({ length: n }, (_cell, bx) => init(bx, by)));
}

/**
 * 処理名: チャンク内ブロックの占有・沿道マスク構築
 *
 * 処理概要:
 * 各配置ブロックについて道路占有・非建物ロールによる配置不可、沿道判定、最寄り道路の法線を求める
 *
 * 実装理由:
 * 配置試行の前に道路グラフとの距離計算を 1 回で済ませるため
 * @param project 対象マップ
 * @param cx チャンク X インデックス
 * @param cy チャンク Y インデックス
 * @returns 配置不可・沿道・道路法線の各グリッド
 */
function buildBlockMasks(
  project: MapProject,
  cx: number,
  cy: number,
): { blocked: Grid<boolean>; nearRoad: Grid<boolean>; roadDir: Grid<RoadNormal> } {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const nodeMap = new Map<string, MapNode>(project.nodes.map((n) => [n.id, n]));
  const roads = makeGrid(N, (bx, by) => isWorldPointBlockedByGraph(project, nodeMap, ...blockCenter(cx, cy, bx, by)));
  const blocked = makeGrid(
    N,
    (bx, by) => roads[by][bx].blocked || isNonBuildingRole(project, cx * N + bx, cy * N + by),
  );
  const nearRoad = makeGrid(N, (bx, by) => {
    const { minRoadDist, minClearance } = roads[by][bx];
    return !blocked[by][bx] && minRoadDist < minClearance + PLACEMENT_BLOCK_METERS * 1.5;
  });
  return { blocked, nearRoad, roadDir: roads.map((row) => row.map((road) => road.bestNormal)) };
}

/**
 * 処理名: 配置試行順の決定
 *
 * 処理概要:
 * 配置可能ブロックを沿道優先・行優先・列優先の順に並べる
 *
 * 実装理由:
 * 沿道から埋めることで街並みを道路に沿わせ、順序を決定論的にするため
 * @param blocked 配置不可グリッド
 * @param nearRoad 沿道グリッド
 * @returns 試行順に並んだブロック
 */
function orderCandidateBlocks(blocked: Grid<boolean>, nearRoad: Grid<boolean>): CandidateBlock[] {
  const coords: CandidateBlock[] = [];
  blocked.forEach((row, by) => {
    row.forEach((isBlocked, bx) => {
      if (!isBlocked) coords.push({ bx, by, priority: nearRoad[by][bx] ? 0 : 1 });
    });
  });
  // 行・列の順に積んであり、整列は同じ優先度の順番を保つ
  return coords.sort((a, b) => a.priority - b.priority);
}

/**
 * 処理名: 主ブループリントの選択
 *
 * 処理概要:
 * ゾーニングの固定ブループリントがあればそれを、無ければランデブーハッシュで候補から選ぶ
 *
 * 実装理由:
 * エディタで固定指定した建物を優先しつつ、未指定箇所は座標とシードで決定論的に選ぶため
 * @param area 所属ゾーニング領域
 * @param primaryPool 非フォールバック候補
 * @param wx ブロック中心 X
 * @param wy ブロック中心 Y
 * @param seed 選択シード
 * @returns 選ばれたブループリント（候補なしの場合は undefined）
 */
function choosePrimaryBlueprint(
  area: ZoningArea | undefined,
  primaryPool: BlueprintSlot[],
  wx: number,
  wy: number,
  seed: number,
): BlueprintSlot | undefined {
  const fixed = area?.fixedBlueprintId ? primaryPool.find((b) => b.assetId === area.fixedBlueprintId) : undefined;
  if (fixed) return fixed;
  return primaryPool.length > 0 ? selectBlueprintRendezvous(primaryPool, wx, wy, seed) : undefined;
}

/**
 * 処理名: スパン矩形の空き確認
 * @param blocked 配置不可グリッド
 * @param occupied 占有済みグリッド
 * @param bx 左上ブロック X
 * @param by 左上ブロック Y
 * @param span ブループリントの [幅, 高さ]（ブロック数）
 * @returns チャンク内に収まり全ブロックが空いている場合は true
 */
function canFitSpan(
  blocked: Grid<boolean>,
  occupied: Grid<boolean>,
  bx: number,
  by: number,
  span: [number, number],
): boolean {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const [sw, sh] = span;
  if (bx + sw > N || by + sh > N) return false;
  return [blocked, occupied].every((grid) =>
    grid.slice(by, by + sh).every((row) => !row.slice(bx, bx + sw).includes(true)),
  );
}

/**
 * 処理名: スパン矩形の占有
 * @param occupied 占有済みグリッド
 * @param bx 左上ブロック X
 * @param by 左上ブロック Y
 * @param span ブループリントの [幅, 高さ]（ブロック数）
 */
function markSpanOccupied(occupied: Grid<boolean>, bx: number, by: number, span: [number, number]): void {
  for (const row of occupied.slice(by, by + span[1])) row.fill(true, bx, bx + span[0]);
}

/**
 * チャンク内の 10m×10m 配置ブロックを多角形ゾーニング・道路衝突マスク・決定論的PRNGで充填する
 * @param project マッププロジェクト
 * @param cx チャンク X インデックス
 * @param cy チャンク Y インデックス
 * @param blueprintPool 候補ブループリント群
 * @returns 配置結果配列
 */
export function placeChunkBlocks(
  project: MapProject,
  cx: number,
  cy: number,
  blueprintPool: BlueprintSlot[],
): BlockPlacementResult[] {
  if (blueprintPool.length === 0) {
    throw new Error('placeChunkBlocks: blueprintPool must not be empty');
  }

  const masks = buildBlockMasks(project, cx, cy);
  const ctx: ChunkPlacementContext = {
    project,
    cx,
    cy,
    ...masks,
    occupied: makeGrid(PLACEMENT_BLOCKS_PER_CHUNK, () => false),
    // 沿道優先で試行順序を決定
    coords: orderCandidateBlocks(masks.blocked, masks.nearRoad),
  };
  const primaryPool = blueprintPool.filter((b) => !b.isFallback);
  const fallbackPool = blueprintPool.filter((b) => b.isFallback && b.span[0] === 1 && b.span[1] === 1);
  return [...placePrimaryBlocks(ctx, primaryPool), ...placeFallbackBlocks(ctx, fallbackPool)];
}

/** チャンク内配置の作業状態 */
interface ChunkPlacementContext {
  project: MapProject;
  cx: number;
  cy: number;
  blocked: Grid<boolean>;
  nearRoad: Grid<boolean>;
  roadDir: Grid<RoadNormal>;
  occupied: Grid<boolean>;
  coords: CandidateBlock[];
}

/**
 * 処理名: 主ブループリントの配置
 *
 * 処理概要:
 * 試行順に、急斜面でなくスパンが収まるブロックへ主ブループリントを置き、占有を記録する
 *
 * 実装理由:
 * 複数ブロックにまたがる建物を先に確定させ、余白をフォールバックで埋められるようにするため
 * @param ctx チャンク内配置の作業状態（occupied を更新する）
 * @param primaryPool 非フォールバック候補
 * @returns 主ブループリントの配置結果
 */
function placePrimaryBlocks(ctx: ChunkPlacementContext, primaryPool: BlueprintSlot[]): BlockPlacementResult[] {
  const results: BlockPlacementResult[] = [];
  for (const { bx, by } of ctx.coords) {
    if (ctx.occupied[by][bx]) continue;
    const chosen = selectFittingPrimaryBlueprint(ctx, primaryPool, bx, by);
    if (!chosen) continue;
    markSpanOccupied(ctx.occupied, bx, by, chosen.span);
    const normal = ctx.roadDir[by][bx];
    const rot = chosen.alignToRoad ? snapAngleTo90Deg(normal.nx, normal.ny) : 0;
    results.push({ bx, by, assetId: chosen.assetId, rotationRad: rot, isFallback: false });
  }
  return results;
}

/**
 * 処理名: ブロックに収まる主ブループリントの選定
 *
 * 処理概要:
 * 急斜面でなければ所属ゾーニングのシードで主ブループリントを選び、スパンが空いていればそれを返す
 *
 * 実装理由:
 * 配置ループから選定条件を分離し、各条件を一か所で読めるようにするため
 * @param ctx チャンク内配置の作業状態
 * @param primaryPool 非フォールバック候補
 * @param bx チャンク内ブロック X
 * @param by チャンク内ブロック Y
 * @returns 置けるブループリント（置けない場合は undefined）
 */
function selectFittingPrimaryBlueprint(
  ctx: ChunkPlacementContext,
  primaryPool: BlueprintSlot[],
  bx: number,
  by: number,
): BlueprintSlot | undefined {
  const { project } = ctx;
  const [wx, wy] = blockCenter(ctx.cx, ctx.cy, bx, by);
  if (getProjectTerrainSurface(project).evaluate(wx, wy).slopeRadians > 0.45) return undefined;
  const area = findTopPriorityArea(project.zoningAreas, wx, wy);
  const areaSeed = area ? project.spec.seed ^ area.seed : project.spec.seed;
  const chosen = choosePrimaryBlueprint(area, primaryPool, wx, wy, areaSeed);
  return chosen && canFitSpan(ctx.blocked, ctx.occupied, bx, by, chosen.span) ? chosen : undefined;
}

/**
 * 処理名: 余白ブロックへのフォールバック補完
 *
 * 処理概要:
 * 主配置で埋まらなかった配置可能ブロックへ 1x1 フォールバックを置く
 *
 * 実装理由:
 * 斜面やスパン不足で空いたブロックを残さず、街並みの隙間を防ぐため
 * @param ctx チャンク内配置の作業状態
 * @param fallbackPool 1x1 フォールバック候補
 * @returns フォールバックの配置結果（候補が無い場合は空）
 */
function placeFallbackBlocks(ctx: ChunkPlacementContext, fallbackPool: BlueprintSlot[]): BlockPlacementResult[] {
  if (fallbackPool.length === 0) return [];
  const results: BlockPlacementResult[] = [];
  for (const { bx, by } of ctx.coords) {
    if (ctx.occupied[by][bx]) continue;
    const [wx, wy] = blockCenter(ctx.cx, ctx.cy, bx, by);
    const fb = selectBlueprintRendezvous(fallbackPool, wx, wy, ctx.project.spec.seed);
    results.push({ bx, by, assetId: fb.assetId, rotationRad: 0, isFallback: true });
  }
  return results;
}
