import { selectBlueprintRendezvous } from '../math/prng';
import { pointInPolygon } from '../math/scalar';
import { evaluateEdgeCenterline } from '../road/centerline';
import { getProjectTerrainSurface } from '../road/roadCorridor';
import { getCachedRoadLayout } from '../road/roadLayout';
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

const centerlineBounds = new WeakMap<Polyline, Float64Array>();

/**
 * レイアウトが生成した中心線の外接矩形を保持する。
 * @param pts 曲げ・角丸めを適用した中心線
 * @returns 射影時の丸め誤差分だけ広げた [minX, minY, maxX, maxY]
 */
function getCenterlineBounds(pts: Polyline): Float64Array {
  const cached = centerlineBounds.get(pts);
  if (cached) return cached;
  const b = new Float64Array([Infinity, Infinity, -Infinity, -Infinity]);
  for (const [x, y] of pts) {
    b[0] = Math.min(b[0], x);
    b[1] = Math.min(b[1], y);
    b[2] = Math.max(b[2], x);
    b[3] = Math.max(b[3], y);
  }
  const padding = 4 * Number.EPSILON * Math.max(1, Math.abs(b[0]), Math.abs(b[1]), Math.abs(b[2]), Math.abs(b[3]));
  b[0] -= padding;
  b[1] -= padding;
  b[2] += padding;
  b[3] += padding;
  centerlineBounds.set(pts, b);
  return b;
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
  const bounds = getCenterlineBounds(pts);
  if (wx < bounds[0] - limit || wy < bounds[1] - limit || wx > bounds[2] + limit || wy > bounds[3] + limit) return null;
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
 * 直線エッジのバウンディング範囲外か判定する
 * @param edge 道路エッジ
 * @param nA 始点ノード
 * @param nB 終点ノード
 * @param wx 判定 X
 * @param wy 判定 Y
 * @param bound 許容余白
 * @returns 範囲外なら true
 */
function isLineEdgeOutsideBound(
  edge: MapProject['edges'][number],
  nA: MapNode,
  nB: MapNode,
  wx: number,
  wy: number,
  bound: number,
): boolean {
  if (edge.geometryType !== 'line') return false;
  return (
    wx < Math.min(nA.x, nB.x) - bound ||
    wx > Math.max(nA.x, nB.x) + bound ||
    wy < Math.min(nA.y, nB.y) - bound ||
    wy > Math.max(nA.y, nB.y) + bound
  );
}

/**
 * 指定ワールド座標 (wx, wy) が道路グラフ占有領域と衝突するか判定する（スプライン曲線対応）
 * @param project 対象マップ
 * @param nodeMap ノード ID からノードへの対応
 * @param wx ワールド X (m)
 * @param wy ワールド Y (m)
 * @returns 占有の有無、最寄り道路までの距離とその道路の占有半幅、最寄り道路からの法線
 */
export function isWorldPointBlockedByGraph(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  wx: number,
  wy: number,
): { blocked: boolean; minRoadDist: number; minClearance: number; bestNormal: RoadNormal } {
  let blocked = false;
  let minRoadDist = Infinity;
  let minClearance = 0;
  let bestNormal: RoadNormal = { nx: 0, ny: 1 };
  // 見た目の道路と同じ中心線（角丸め・浅角度の L 字曲げ適用後）で占有を判定する
  const layout = getCachedRoadLayout(project.nodes, project.edges);

  for (const edge of project.edges) {
    const nA = nodeMap.get(edge.from);
    const nB = nodeMap.get(edge.to);
    const clearance = ROAD_CLEARANCE_HALF_METERS[edge.roadProfile];
    const limit = Math.max(clearance, minRoadDist);
    if (
      !nA ||
      !nB ||
      isUndergroundCustomEdge(project, edge, wx, wy) ||
      isLineEdgeOutsideBound(edge, nA, nB, wx, wy, limit + 25)
    )
      continue;
    const pts = layout.edges.get(edge.id)?.centerline ?? evaluateEdgeCenterline(edge, nA, nB);
    const hit = closestPointOnPolyline(pts, wx, wy, limit);
    if (!hit) continue;
    if (hit.dist < clearance) blocked = true;
    if (hit.dist < minRoadDist) {
      minRoadDist = hit.dist;
      minClearance = clearance;
      bestNormal = { nx: hit.nx, ny: hit.ny };
    }
  }
  return { blocked, minRoadDist, minClearance, bestNormal };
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
  const ax = a[0];
  const ay = a[1];
  const vx = b[0] - ax;
  const vy = b[1] - ay;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 1e-9 ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq)) : 0;
  const cx = ax + vx * t;
  const cy = ay + vy * t;
  const dx = px - cx;
  const dy = py - cy;
  if (Math.abs(dx) > limit || Math.abs(dy) > limit) return null;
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
 * @param init 各セルの初期値生成関数
 * @returns n×n グリッド
 */
function makeGrid<T>(n: number, init: () => T): Grid<T> {
  return Array.from({ length: n }, () => Array.from({ length: n }, init));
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
  const blocked = makeGrid(N, () => false);
  const nearRoad = makeGrid(N, () => false);
  const roadDir = makeGrid<RoadNormal>(N, () => ({ nx: 0, ny: 1 }));
  for (let by = 0; by < N; by++) {
    for (let bx = 0; bx < N; bx++) {
      const [wx, wy] = blockCenter(cx, cy, bx, by);
      const res = isWorldPointBlockedByGraph(project, nodeMap, wx, wy);
      blocked[by][bx] = res.blocked || isNonBuildingRole(project, cx * N + bx, cy * N + by);
      nearRoad[by][bx] = !blocked[by][bx] && res.minRoadDist < res.minClearance + PLACEMENT_BLOCK_METERS * 1.5;
      roadDir[by][bx] = res.bestNormal;
    }
  }
  return { blocked, nearRoad, roadDir };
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
  return coords.sort((a, b) => a.priority - b.priority || a.by - b.by || a.bx - b.bx);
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
  for (let dy = 0; dy < sh; dy++) {
    for (let dx = 0; dx < sw; dx++) {
      if (blocked[by + dy][bx + dx] || occupied[by + dy][bx + dx]) return false;
    }
  }
  return true;
}

/**
 * 処理名: スパン矩形の占有
 * @param occupied 占有済みグリッド
 * @param bx 左上ブロック X
 * @param by 左上ブロック Y
 * @param span ブループリントの [幅, 高さ]（ブロック数）
 */
function markSpanOccupied(occupied: Grid<boolean>, bx: number, by: number, span: [number, number]): void {
  for (let dy = 0; dy < span[1]; dy++) {
    for (let dx = 0; dx < span[0]; dx++) {
      occupied[by + dy][bx + dx] = true;
    }
  }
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
 * @param ctx チャンク内配置の作業状態（occupied を更新する）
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
    ctx.occupied[by][bx] = true;
    results.push({ bx, by, assetId: fb.assetId, rotationRad: 0, isFallback: true });
  }
  return results;
}
