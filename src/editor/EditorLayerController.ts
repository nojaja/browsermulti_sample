import {
  generateDefaultWorldObjects,
  minRailAngleAroundNode,
  nearestPointOnEdge,
  normalizeViaductHeight,
  RAIL_MIN_INTERIOR_ANGLE_DEG,
  resolveWorldObjects,
  splitEdgeAtPoint,
  splitEdgesAtCrossings,
} from '../domain/index';
import {
  type AssetManifestItem,
  CHUNK_METERS,
  type EdgeElevationMode,
  type MapEdge,
  type MapNode,
  type MapObjectHeightMode,
  type MapObjectKind,
  type MapObjectPlacement,
  type MapProject,
  type MapSpecMeta,
  PLACEMENT_BLOCK_METERS,
  PLACEMENT_BLOCKS_PER_CHUNK,
  type RoadProfileId,
  type SidewalkPatternId,
  TERRAIN_CELL_METERS,
  TERRAIN_CELLS_PER_CHUNK,
  type TerrainCell,
} from '../domain/schema/mapSchema';
import {
  type ConnectorType,
  defaultConnectorControlPoints,
  edgeHandles,
  type GraphHoverTarget,
  type GraphItemRef,
  NEW_EDGE_ELEVATION_MODE,
  NEW_EDGE_ROAD_PROFILE,
} from './GraphEditOps';
import type { EditorCommand, MapEditorStore } from './MapEditorStore';

export type EditorLayer = 'graph' | 'chunk' | 'tile' | 'elevation' | 'object';
export type EdgeKind = 'road' | 'sidewalk' | 'railway' | 'river';
export type TileRole = 'residential' | 'commercial' | 'office' | 'park' | 'plaza' | 'water' | 'industrial' | 'station';
export type TileBrushMode = 'pen' | 'rect' | 'circle' | 'fill';

/** タイル層の描画方式の表示名（ペン / 矩形塗りつぶし / 円錐塗りつぶし / 塗りつぶし） */
export const TILE_BRUSH_LABELS: Record<TileBrushMode, string> = {
  pen: 'ペン',
  rect: '矩形塗りつぶし',
  circle: '円錐塗りつぶし',
  fill: '塗りつぶし',
};
export type ElevationBrushShape = 'ellipse' | 'rect';
export type ElevationBrushFillMode = 'gradient' | 'flat';
export const MAX_ELEVATION_METERS = 64;

export const EDGE_KIND_COLORS: Record<EdgeKind, string> = {
  road: '#06b6d4',
  sidewalk: '#10b981',
  railway: '#f59e0b',
  river: '#3b82f6',
};

export const TILE_ROLE_COLORS: Record<TileRole, string> = {
  residential: '#64748b',
  commercial: '#ec4899',
  office: '#38bdf8',
  park: '#22c55e',
  plaza: '#cbd5e1',
  water: '#2563eb',
  industrial: '#a855f7',
  station: '#f97316',
};

/**
 * 標高値を絶対値ベースのグレースケール CSS (0m=黒, MAX_ELEVATION_METERS=白) へ変換する
 * @param z 標高 (m)
 * @param _minZ 旧 API 互換の最小標高（未使用）
 * @param _maxZ 旧 API 互換の最大標高（未使用）
 * @returns `rgb(v, v, v)` 形式の CSS 色
 */
export function elevationToGrayscaleCss(z: number, _minZ = 0, _maxZ = MAX_ELEVATION_METERS): string {
  const t = Math.max(0, Math.min(1, z / MAX_ELEVATION_METERS));
  const v = Math.round(t * 255);
  return `rgb(${v}, ${v}, ${v})`;
}

/**
 * エディタ表記のエッジ種別をスキーマ表記へ変換する
 * @param kind エディタ表記（railway）
 * @returns スキーマ表記（rail）
 */
function toSchemaEdgeKind(kind: EdgeKind): MapEdge['kind'] {
  return kind === 'railway' ? 'rail' : kind;
}

/**
 * スキーマ表記のエッジ種別をエディタ表記へ変換する
 * @param kind スキーマ表記（rail）
 * @returns エディタ表記（railway）
 */
export function fromSchemaEdgeKind(kind: MapEdge['kind']): EdgeKind {
  return kind === 'rail' ? 'railway' : kind;
}

export type SelectedItemDetail =
  | { kind: 'node'; id: string; x: number; y: number; z: number; override?: MapNode['override'] }
  | {
      kind: 'object';
      id: string;
      objectKind: MapObjectKind;
      x: number;
      y: number;
      z: number;
      rotationRad: number;
      heightMode: MapObjectHeightMode;
      weaponId?: string;
      subKind?: string;
    }
  | { kind: 'chunk_cell'; cx: number; cy: number; biomeId: string }
  | { kind: 'chunk_range'; minCx: number; maxCx: number; minCy: number; maxCy: number; commonBiomeId: string | null }
  | { kind: 'tile_cell'; bx: number; by: number; role: TileRole }
  | { kind: 'tile_range'; minBx: number; maxBx: number; minBy: number; maxBy: number; commonRole: TileRole | null }
  | {
      kind: 'elevation_cell';
      rx: number;
      ry: number;
      z: number;
      slopeNorth: boolean;
      slopeEast: boolean;
      slopeSouth: boolean;
      slopeWest: boolean;
    }
  | {
      kind: 'elevation_range';
      minRx: number;
      maxRx: number;
      minRy: number;
      maxRy: number;
      commonZ: number | null;
      commonSlopeNorth: boolean | null;
      commonSlopeEast: boolean | null;
      commonSlopeSouth: boolean | null;
      commonSlopeWest: boolean | null;
    }
  | {
      kind: 'edge';
      id: string;
      edgeKind: EdgeKind;
      geometryType: ConnectorType;
      roadProfile: RoadProfileId;
      onewayDirection?: 'forward' | 'backward';
      from: string;
      to: string;
      elevationMode: EdgeElevationMode;
      viaductHeightMeters?: number;
      customHeightMeters?: number;
      sidewalkLeft: SidewalkPatternId;
      sidewalkRight: SidewalkPatternId;
    };

export interface AssetDescription {
  category: string;
  description: string;
  label: string;
}

/** グリッド上の矩形範囲（両端を含む） */
interface GridRange {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

type ElevationPatch = {
  z?: number;
  slopeNorth?: boolean;
  slopeEast?: boolean;
  slopeSouth?: boolean;
  slopeWest?: boolean;
};
type IdListKey = 'nodes' | 'edges' | 'objects';
type IdListItem<K extends IdListKey> = NonNullable<MapProject[K]>[number];

/** アセット ID の判定条件（完全一致・部分一致・前方一致のいずれか）とカテゴリ・用途。先に一致したものを採用する */
interface AssetCategoryRule {
  ids?: string[];
  contains?: string;
  prefixes?: string[];
  category: string;
  description: string;
}

const ASSET_CATEGORY_RULES: AssetCategoryRule[] = [
  { ids: ['vending_machine'], category: '自販機', description: '歩道沿いに配置する自動販売機' },
  { ids: ['traffic_light_standard'], category: '信号機', description: '交差点用の交通信号機' },
  { ids: ['paint_shop_gate'], category: '塗装修理施設', description: '手配度解除・車両修理ドライブスルー' },
  { ids: ['car_crusher_unit'], category: 'クラッシャー', description: '車両破砕ボーナス施設' },
  { contains: 'skyscraper', category: '高層ビル', description: '都心・オフィス街向けの高層建築' },
  {
    prefixes: ['building', 'low-detail-building'],
    category: '商業ビル',
    description: '市街地・商業区画向けの中低層建築',
  },
  { prefixes: ['light-'], category: '街灯', description: '道路・歩道沿いの照明街灯' },
  { prefixes: ['bridge-pillar'], category: '高架橋脚', description: '高架道路・高架鉄道を支える橋脚' },
  { prefixes: ['construction-'], category: '工事プロップ', description: 'バリケード・コーン等の路上障害物' },
  { prefixes: ['sign-'], category: '道路標識', description: '交通規制・案内標識' },
  { prefixes: ['detail-'], category: '建物装飾', description: '日よけ・看板等のディテールパーツ' },
];

/**
 * アセット ID がカテゴリ判定条件に一致するか
 * @param id アセット ID
 * @param rule 判定条件
 * @returns 一致する場合は true
 */
function matchesAssetRule(id: string, rule: AssetCategoryRule): boolean {
  return Boolean(
    rule.ids?.includes(id) ||
    (rule.contains !== undefined && id.includes(rule.contains)) ||
    rule.prefixes?.some((prefix) => id.startsWith(prefix)),
  );
}

/**
 * 論理アセット ID から日本語カテゴリ・用途・表示ラベルを生成する
 * @param item アセットマニフェスト項目
 * @returns カテゴリ・用途・寸法付きラベル
 */
export function describeAssetItem(item: AssetManifestItem): AssetDescription {
  const id = item.assetId;
  const rule = ASSET_CATEGORY_RULES.find((r) => matchesAssetRule(id, r));
  const category = rule?.category ?? 'その他プロップ';
  const description = rule?.description ?? '都市配置用 3D プロップ';
  const sizeText = `${item.boundsMeters[0]}x${item.boundsMeters[1]}x${item.boundsMeters[2]}m`;
  return {
    category,
    description,
    label: `[${category}] ${id} (${sizeText})`,
  };
}

/** 選択・移動ドラッグの対象 */
type SelectDragTarget =
  | { type: 'handle'; edgeId: string; controlIndex: number; isVirtual: boolean }
  | { type: 'node'; nodeId: string; hitRadius: number }
  | { type: 'edge'; edgeId: string; startX: number; startY: number; origin: Pick<MapProject, 'nodes' | 'edges'> }
  | { type: 'item' };

/** beginSelectDrag の結果（handle: 操作点 / node: 接続点 / edge: 線全体 / item: その他の要素） */
export type SelectDragKind = SelectDragTarget['type'];

/**
 * 処理名: グラフ要素のヒット判定
 *
 * 処理概要:
 * 判定半径内で最も近いノードを優先し、無ければ最も近いエッジ上の最近点を返す。
 * 種別を指定した場合は、同じ種別の線と、その種別の線が接続している（または何も接続していない）ノードだけを対象にする
 *
 * 実装理由:
 * 選択・配置時の接続先判定・ホバー表示で同じ判定を使い、見た目と結果を一致させるため。線は同じ種類同士でのみ接続する
 * @param p ノードとエッジ
 * @param wx 対象 X
 * @param wy 対象 Y
 * @param hitRadius 判定半径（境界を含む）
 * @param kind 接続相手を絞り込むエッジ種別（省略時はすべて）
 * @returns ヒットした要素と接続位置（無い場合は null）
 */
function hitGraph(
  p: Pick<MapProject, 'nodes' | 'edges'>,
  wx: number,
  wy: number,
  hitRadius: number,
  kind?: MapEdge['kind'],
): GraphHoverTarget | null {
  const accepts = kind ? new Set(acceptingNodeIds(p, kind)) : null;
  const nodes = accepts ? p.nodes.filter((n) => accepts.has(n.id)) : p.nodes;
  return hitNode(nodes, wx, wy, hitRadius) ?? hitEdge(p, wx, wy, hitRadius, kind);
}

/**
 * 処理名: 最寄りノードのヒット判定
 * @param nodes 判定対象ノード
 * @param wx 対象 X
 * @param wy 対象 Y
 * @param hitRadius 判定半径（境界を含む・同距離は後のノードを優先）
 * @returns 最も近いノード（無い場合は null）
 */
function hitNode(nodes: MapNode[], wx: number, wy: number, hitRadius: number): GraphHoverTarget | null {
  let best: GraphHoverTarget | null = null;
  let bestDist = hitRadius;
  for (const n of nodes) {
    const d = Math.hypot(n.x - wx, n.y - wy);
    if (d <= bestDist) {
      bestDist = d;
      best = { kind: 'node', id: n.id, x: n.x, y: n.y };
    }
  }
  return best;
}

/**
 * 処理名: 最寄りエッジのヒット判定
 * @param p ノードとエッジ
 * @param wx 対象 X
 * @param wy 対象 Y
 * @param hitRadius 判定半径（境界を含む）
 * @param kind 対象を絞り込むエッジ種別（省略時はすべて）
 * @returns 最も近いエッジ上の最近点（無い場合は null）
 */
function hitEdge(
  p: Pick<MapProject, 'nodes' | 'edges'>,
  wx: number,
  wy: number,
  hitRadius: number,
  kind?: MapEdge['kind'],
): GraphHoverTarget | null {
  let best: GraphHoverTarget | null = null;
  let bestDist = hitRadius;
  const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
  for (const e of p.edges) {
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b || (kind && e.kind !== kind)) continue;
    const hit = nearestPointOnEdge(e, a, b, [wx, wy]);
    if (hit.distance <= bestDist) {
      bestDist = hit.distance;
      best = { kind: 'edge', id: e.id, x: hit.point[0], y: hit.point[1] };
    }
  }
  return best;
}

/**
 * 指定種別の線を接続できるノード（その種別の線が接続している、または何も接続していないノード）
 * @param p ノードとエッジ
 * @param kind エッジ種別
 * @returns 接続できるノード ID
 */
function acceptingNodeIds(p: Pick<MapProject, 'nodes' | 'edges'>, kind: MapEdge['kind']): string[] {
  const used = new Set<string>();
  const same = new Set<string>();
  for (const e of p.edges) {
    for (const id of [e.from, e.to]) {
      used.add(id);
      if (e.kind === kind) same.add(id);
    }
  }
  return p.nodes.filter((n) => same.has(n.id) || !used.has(n.id)).map((n) => n.id);
}

/**
 * 処理名: 線端の接続先解決
 *
 * 処理概要:
 * ノードに当たればそのノード、線に当たればその位置で線を分割した接続ノード、どちらでもなければ新規の末端ノードを返す
 *
 * 実装理由:
 * 〇〇配置で「既存線にホバー中は接続・それ以外は接続無しの末端」を始点・終点で共通に扱うため
 * @param g 解決中のノード・エッジ
 * @param g.nodes ノード
 * @param g.edges エッジ
 * @param x 端点 X
 * @param y 端点 Y
 * @param hitRadius 判定半径
 * @param newNodeId 新規ノードを作る場合の ID
 * @param kind 配置する線の種別（同じ種別の線・ノードにだけ接続する）
 * @param defaultOverride 新規ノード作成時のデフォルト交差点種別
 * @returns 更新後のノード・エッジと端点ノード ID
 */
function resolveEndpoint(
  g: Pick<MapProject, 'nodes' | 'edges'>,
  x: number,
  y: number,
  hitRadius: number,
  newNodeId: string,
  kind: MapEdge['kind'],
  defaultOverride?: MapNode['override'],
): Pick<MapProject, 'nodes' | 'edges'> & { nodeId: string } {
  const hit = hitGraph(g, x, y, hitRadius, kind);
  if (hit?.kind === 'node') return { ...g, nodeId: hit.id };
  if (hit?.kind === 'edge') {
    const split = splitEdgeAtPoint(g, hit.id, [hit.x, hit.y], newNodeId);
    if (split) return split;
  }
  const newNode: MapNode = {
    id: newNodeId,
    x: Math.round(x),
    y: Math.round(y),
    z: 0,
    ...(defaultOverride ? { override: defaultOverride } : {}),
  };
  return { nodes: [...g.nodes, newNode], edges: g.edges, nodeId: newNodeId };
}

/**
 * 処理名: エッジ選択詳細
 * @param edge エッジ
 * @returns 右パネル表示用の選択アイテム
 */
function edgeDetail(edge: MapEdge): SelectedItemDetail {
  return {
    kind: 'edge',
    id: edge.id,
    edgeKind: fromSchemaEdgeKind(edge.kind),
    geometryType: edge.geometryType,
    roadProfile: edge.roadProfile,
    onewayDirection: edge.onewayDirection,
    from: edge.from,
    to: edge.to,
    elevationMode: edge.elevationMode,
    viaductHeightMeters: edge.viaductHeightMeters,
    customHeightMeters: edge.customHeightMeters,
    sidewalkLeft: edge.sidewalkLeft,
    sidewalkRight: edge.sidewalkRight,
  };
}

/**
 * 処理名: グラフ差し替えコマンド
 * @param prev 取り消し時に戻すノード・エッジ
 * @param next 実行時に設定するノード・エッジ
 * @returns 編集コマンド
 */
function replaceGraphCommand(
  prev: Pick<MapProject, 'nodes' | 'edges'>,
  next: Pick<MapProject, 'nodes' | 'edges'>,
): EditorCommand {
  return replaceFieldsCommand({ nodes: prev.nodes, edges: prev.edges }, { nodes: next.nodes, edges: next.edges });
}

/**
 * 処理名: グリッド範囲のクランプ
 * @param a0 一端の X
 * @param b0 一端の Y
 * @param a1 他端の X
 * @param b1 他端の Y
 * @param cols グリッド列数
 * @param rows グリッド行数
 * @returns 正規化してグリッド内へ収めた範囲（グリッド外のみの場合は min > max）
 */
function clampGridRange(a0: number, b0: number, a1: number, b1: number, cols: number, rows: number): GridRange {
  return {
    minX: Math.max(0, Math.min(a0, a1)),
    maxX: Math.min(cols - 1, Math.max(a0, a1)),
    minY: Math.max(0, Math.min(b0, b1)),
    maxY: Math.min(rows - 1, Math.max(b0, b1)),
  };
}

/**
 * 処理名: 範囲内判定
 * @param r 範囲
 * @param x 列
 * @param y 行
 * @returns 範囲内（両端を含む）の場合は true
 */
function inGridRange(r: GridRange, x: number, y: number): boolean {
  return x >= r.minX && x <= r.maxX && y >= r.minY && y <= r.maxY;
}

/**
 * 処理名: 範囲内地形の共通値集計
 *
 * 処理概要:
 * 範囲内の地形セルで標高・東傾斜・南傾斜がそれぞれ全セル一致すればその値、異なれば null を返す
 *
 * 実装理由:
 * 範囲選択時のプロパティパネルに「混在」を表示するため
 * @param cells 地形セル配列
 * @param cols 列数
 * @param r 範囲
 * @returns 各属性の共通値（混在は null）
 */
function summarizeTerrainRange(
  cells: TerrainCell[],
  cols: number,
  r: GridRange,
): {
  commonZ: number | null;
  commonSlopeNorth: boolean | null;
  commonSlopeEast: boolean | null;
  commonSlopeSouth: boolean | null;
  commonSlopeWest: boolean | null;
} {
  const inRange = cells.filter((_, idx) => inGridRange(r, idx % cols, Math.floor(idx / cols)));
  const first = cells[r.minY * cols + r.minX];
  const firstZ = first?.z ?? 0;
  const firstNorth = first?.slopeNorth ?? true;
  const firstEast = first?.slopeEast ?? true;
  const firstSouth = first?.slopeSouth ?? true;
  const firstWest = first?.slopeWest ?? true;
  return {
    commonZ: inRange.every((c) => c.z === firstZ) ? firstZ : null,
    commonSlopeNorth: inRange.every((c) => (c.slopeNorth ?? true) === firstNorth) ? firstNorth : null,
    commonSlopeEast: inRange.every((c) => c.slopeEast === firstEast) ? firstEast : null,
    commonSlopeSouth: inRange.every((c) => c.slopeSouth === firstSouth) ? firstSouth : null,
    commonSlopeWest: inRange.every((c) => (c.slopeWest ?? true) === firstWest) ? firstWest : null,
  };
}

/**
 * 処理名: 地形セルへのパッチ適用
 * @param c 元セル
 * @param z 新しい標高（未指定なら維持）
 * @param patch 傾斜フラグの変更
 * @returns 更新後セル
 */
function patchTerrainCell(c: TerrainCell, z: number | undefined, patch: ElevationPatch): TerrainCell {
  return {
    z: z ?? c.z,
    slopeNorth: patch.slopeNorth ?? c.slopeNorth ?? true,
    slopeEast: patch.slopeEast ?? c.slopeEast,
    slopeSouth: patch.slopeSouth ?? c.slopeSouth,
    slopeWest: patch.slopeWest ?? c.slopeWest ?? true,
  };
}

type TileSelection = Extract<SelectedItemDetail, { kind: 'tile_cell' | 'tile_range' }>;
type ElevationSelection = Extract<SelectedItemDetail, { kind: 'elevation_cell' | 'elevation_range' }>;

/**
 * 処理名: 選択中ブロック範囲の取得
 * @param sel タイルセル・範囲の選択アイテム
 * @returns ブロック範囲
 */
function selectedBlockRange(sel: TileSelection): GridRange {
  if (sel.kind === 'tile_cell') return { minX: sel.bx, maxX: sel.bx, minY: sel.by, maxY: sel.by };
  return { minX: sel.minBx, maxX: sel.maxBx, minY: sel.minBy, maxY: sel.maxBy };
}

/**
 * 処理名: 選択中地形セル範囲の取得
 * @param sel 地形セル・範囲の選択アイテム
 * @returns 地形セル範囲
 */
function selectedCellRange(sel: ElevationSelection): GridRange {
  if (sel.kind === 'elevation_cell') return { minX: sel.rx, maxX: sel.rx, minY: sel.ry, maxY: sel.ry };
  return { minX: sel.minRx, maxX: sel.maxRx, minY: sel.minRy, maxY: sel.maxRy };
}

/**
 * 処理名: 地形選択表示の更新
 * @param sel 地形セル・範囲の選択アイテム
 * @param z 適用した標高（未指定なら維持）
 * @param patch 適用した傾斜フラグ
 * @returns 更新後の選択アイテム
 */
function patchElevationSelection(
  sel: ElevationSelection,
  z: number | undefined,
  patch: ElevationPatch,
): SelectedItemDetail {
  if (sel.kind === 'elevation_cell') return { ...sel, ...patchTerrainCell(sel, z, patch) };
  return {
    ...sel,
    commonZ: z ?? sel.commonZ,
    commonSlopeNorth: patch.slopeNorth ?? sel.commonSlopeNorth,
    commonSlopeEast: patch.slopeEast ?? sel.commonSlopeEast,
    commonSlopeSouth: patch.slopeSouth ?? sel.commonSlopeSouth,
    commonSlopeWest: patch.slopeWest ?? sel.commonSlopeWest,
  };
}

/**
 * 処理名: 4 近傍の追加
 * @param queue 探索キュー
 * @param x 現在列
 * @param y 現在行
 * @param cols 列数
 * @param rows 行数
 */
function pushGridNeighbors(queue: Array<[number, number]>, x: number, y: number, cols: number, rows: number): void {
  if (x > 0) queue.push([x - 1, y]);
  if (x + 1 < cols) queue.push([x + 1, y]);
  if (y > 0) queue.push([x, y - 1]);
  if (y + 1 < rows) queue.push([x, y + 1]);
}

/**
 * 処理名: タイルロールの塗りつぶし
 *
 * 処理概要:
 * 起点から 4 近傍で同じロールが続く領域を新しいロールで塗る
 *
 * 実装理由:
 * タイル層の「塗りつぶし」ブラシで区画単位のロール変更を 1 操作で行うため
 * @param roles 塗りつぶし対象（直接更新する）
 * @param start 起点 [列, 行]
 * @param size グリッドの [列数, 行数]
 * @param srcRole 塗り替え対象のロール
 * @param dstRole 新しいロール
 * @returns 塗ったセル数
 */
function floodFillRoles(
  roles: Record<string, string>,
  start: [number, number],
  size: [number, number],
  srcRole: TileRole,
  dstRole: TileRole,
): number {
  const [cols, rows] = size;
  const queue: Array<[number, number]> = [start];
  const visited = new Set<number>();
  let count = 0;
  while (queue.length > 0) {
    const [x, y] = queue.shift()!;
    const idx = y * cols + x;
    const curRole = (roles[`${x},${y}`] as TileRole | undefined) ?? 'plaza';
    if (visited.has(idx) || curRole !== srcRole) continue;
    visited.add(idx);
    roles[`${x},${y}`] = dstRole;
    count++;
    pushGridNeighbors(queue, x, y, cols, rows);
  }
  return count;
}

/**
 * 処理名: フィールド置換コマンド
 *
 * 処理概要:
 * 実行で next のフィールド群を、取り消しで prev のフィールド群をプロジェクトへ上書きする
 *
 * 実装理由:
 * タイルロール・地形セル・マップサイズの編集は「丸ごと差し替え」で表せるため、Undo コマンドを共通化する
 * @param prev 取り消し時に戻すフィールド
 * @param next 実行時に設定するフィールド
 * @returns 編集コマンド
 */
function replaceFieldsCommand(prev: Partial<MapProject>, next: Partial<MapProject>): EditorCommand {
  return {
    /**
     * 次の値を設定する
     * @param p 適用前プロジェクト
     * @returns 適用後プロジェクト
     */
    execute: (p) => ({ ...p, ...next }),
    /**
     * 元の値へ戻す
     * @param p 取り消し前プロジェクト
     * @returns 取り消し後プロジェクト
     */
    undo: (p) => ({ ...p, ...prev }),
  };
}

/**
 * 処理名: ID 指定要素更新コマンド
 *
 * 処理概要:
 * 指定リストのうち ID が一致する要素だけを、実行時は toNext、取り消し時は toPrev で置き換える
 *
 * 実装理由:
 * ノード・エッジ・スタンプ・オブジェクトの移動や属性変更を同じ形の Undo コマンドで扱うため
 * @param key 対象リストのフィールド名
 * @param id 対象要素 ID
 * @param toNext 実行時の変換
 * @param toPrev 取り消し時の変換
 * @returns 編集コマンド
 */
function updateByIdCommand<K extends IdListKey>(
  key: K,
  id: string,
  toNext: (item: IdListItem<K>) => IdListItem<K>,
  toPrev: (item: IdListItem<K>) => IdListItem<K>,
): EditorCommand {
  /**
   * ID 一致要素の変換
   * @param p 対象プロジェクト
   * @param fn 一致要素に適用する変換
   * @returns 変換後プロジェクト
   */
  const mapMatching = (p: MapProject, fn: (item: IdListItem<K>) => IdListItem<K>): MapProject => ({
    ...p,
    [key]: ((p[key] ?? []) as Array<IdListItem<K>>).map((item) => (item.id === id ? fn(item) : item)),
  });
  return {
    /**
     * 対象要素を次の状態にする
     * @param p 適用前プロジェクト
     * @returns 適用後プロジェクト
     */
    execute: (p) => mapMatching(p, toNext),
    /**
     * 対象要素を元の状態へ戻す
     * @param p 取り消し前プロジェクト
     * @returns 取り消し後プロジェクト
     */
    undo: (p) => mapMatching(p, toPrev),
  };
}

/**
 * 2D 編集モードの 3 レイヤー分離 (graph / tile / elevation) と各種ブラシ・選択移動操作を制御する
 */
export class EditorLayerController {
  private activeLayer: EditorLayer = 'graph';
  private graphEdgeKind: EdgeKind = 'road';
  private graphConnectorType: ConnectorType = 'line';
  private selectDrag: SelectDragTarget | null = null;
  private tileBrushRadius = 1;
  private tileBrushMode: TileBrushMode = 'pen';
  private tileRole: TileRole = 'plaza';
  private chunkBrushRadius = 1;
  private chunkBrushMode: TileBrushMode = 'pen';
  private activeBiomeId = 'shibuya_neon';
  private elevationBrushShape: ElevationBrushShape = 'ellipse';
  private elevationBrushFillMode: ElevationBrushFillMode = 'gradient';
  private elevationBrushRadiusMeters = 50;
  private elevationBrushGridCells = 2;
  private elevationPeakDelta = 6;
  private activeObjectKind: MapObjectKind = 'pickup_weapon';
  private defaultNodeOverride: MapNode['override'] = undefined;
  private selectedItem: SelectedItemDetail | null = null;

  /**
   * ストアを受け取り、タイルロール・チャンクバイオーム未定義のプロジェクトには空の表を用意する
   * @param store 編集対象ストア
   */
  constructor(private readonly store: MapEditorStore) {
    const p = store.getProject();
    if (!p.tileRoles || !p.chunkBiomes) {
      this.store.applyTransient((proj) => ({
        ...proj,
        tileRoles: proj.tileRoles ?? {},
        chunkBiomes: proj.chunkBiomes ?? {},
      }));
    }
    if (p.spec.biomes.length > 0) {
      this.activeBiomeId = p.spec.biomes[0].id;
    }
  }

  /** ドラッグ操作を開始する（以降の編集を 1 回の Undo 単位にまとめる） */
  beginDrag(): void {
    this.store.beginDragTransaction();
  }

  /**
   * ドラッグ操作を確定する
   * @returns 変更があり Undo 履歴に積んだ場合は true
   */
  commitDrag(): boolean {
    const target = this.getDragConnectTarget();
    const drag = this.selectDrag;
    if (target && drag?.type === 'node') this.mergeNodeInto(drag.nodeId, target.id);
    this.selectDrag = null;
    return this.store.commitDragTransaction();
  }

  /**
   * 処理名: 末端ドラッグの接続先
   *
   * 処理概要:
   * 接続点ドラッグ中、その点が未接続の末端（線 1 本だけが接続）なら、判定半径内で最も近い同じ種類の線のノードを返す
   *
   * 実装理由:
   * 末端を他の末端へ接触させて離すと接続する操作で、ホバー表示と確定時の接続先を一致させるため
   * @returns 接続先ノード（無い場合は null）
   */
  getDragConnectTarget(): GraphHoverTarget | null {
    const drag = this.selectDrag;
    if (drag?.type !== 'node') return null;
    const p = this.store.getProject();
    const attached = p.edges.filter((e) => e.from === drag.nodeId || e.to === drag.nodeId);
    const node = p.nodes.find((n) => n.id === drag.nodeId);
    if (attached.length !== 1 || !node) return null;
    const edge = attached[0];
    const other = edge.from === drag.nodeId ? edge.to : edge.from;
    const candidates = { nodes: p.nodes.filter((n) => n.id !== drag.nodeId && n.id !== other), edges: p.edges };
    const hit = hitGraph({ nodes: candidates.nodes, edges: [] }, node.x, node.y, drag.hitRadius);
    if (!hit || !acceptingNodeIds(candidates, edge.kind).includes(hit.id)) return null;
    return hit;
  }

  /**
   * 処理名: ノードの統合
   * @param fromId 取り除くノード ID（接続していた線は intoId へ付け替える）
   * @param intoId 残すノード ID
   */
  private mergeNodeInto(fromId: string, intoId: string): void {
    this.store.applyTransient((proj) => ({
      ...proj,
      nodes: proj.nodes.filter((n) => n.id !== fromId),
      edges: proj.edges.map((e) => ({
        ...e,
        from: e.from === fromId ? intoId : e.from,
        to: e.to === fromId ? intoId : e.to,
      })),
    }));
    const sel = this.selectedItem;
    if (sel?.kind === 'node' && sel.id === fromId) {
      this.selectGraphItemById({ kind: 'node', id: intoId });
    } else if (sel?.kind === 'edge') {
      this.selectGraphItemById({ kind: 'edge', id: sel.id });
    }
  }

  /**
   * ドラッグ中は履歴に積まずに反映し、それ以外はコマンドとして適用する
   * @param cmd 編集コマンド
   */
  private applyOrTransient(cmd: EditorCommand): void {
    if (this.store.isInDragTransaction()) {
      this.store.applyTransient(cmd.execute);
    } else {
      this.store.applyCommand(cmd);
    }
  }

  /**
   * 現在の編集レイヤー
   * @returns 編集レイヤー
   */
  getActiveLayer(): EditorLayer {
    return this.activeLayer;
  }

  /**
   * 編集レイヤーを切り替える
   * @param layer 編集レイヤー
   */
  setActiveLayer(layer: EditorLayer): void {
    this.activeLayer = layer;
  }

  /**
   * 新規エッジの種別
   * @returns エッジ種別
   */
  getGraphEdgeKind(): EdgeKind {
    return this.graphEdgeKind;
  }

  /**
   * 新規エッジの種別を設定する
   * @param kind エッジ種別
   */
  setGraphEdgeKind(kind: EdgeKind): void {
    this.graphEdgeKind = kind;
  }

  /**
   * 新規エッジの描画方式
   * @returns 描画方式
   */
  getGraphConnectorType(): ConnectorType {
    return this.graphConnectorType;
  }

  /**
   * 新規エッジの描画方式（直線 / カギ線 / 曲線コネクタ）を設定する
   * @param type 描画方式
   */
  setGraphConnectorType(type: ConnectorType): void {
    this.graphConnectorType = type;
  }

  /**
   * 選択中エッジの描画方式・道路プロファイル・高さモード・カスタム高さを変更する
   * @param patch 変更する属性
   * @param patch.geometryType 描画方式（変更時は制御点を既定値で作り直す）
   * @param patch.roadProfile 道路プロファイル
   * @param patch.onewayDirection 1車線一方通行の進行方向
   * @param patch.elevationMode 高さモード
   * @param patch.viaductHeightMeters 高架高さ (m)
   * @param patch.customHeightMeters カスタム高さ (m)
   * @returns 変更した場合は true
   */
  updateSelectedEdge(patch: {
    geometryType?: ConnectorType;
    roadProfile?: RoadProfileId;
    onewayDirection?: 'forward' | 'backward';
    elevationMode?: EdgeElevationMode;
    viaductHeightMeters?: number;
    customHeightMeters?: number;
  }): boolean {
    if (this.activeLayer !== 'graph' || this.selectedItem?.kind !== 'edge') return false;
    const edgeId = this.selectedItem.id;
    const proj = this.store.getProject();
    const prevEdge = proj.edges.find((e) => e.id === edgeId);
    if (!prevEdge) return false;
    const snapshot = structuredClone(prevEdge);
    const nextElevationMode = patch.elevationMode ?? prevEdge.elevationMode;
    let nextViaductHeight = prevEdge.viaductHeightMeters;
    if (patch.viaductHeightMeters !== undefined) {
      nextViaductHeight = normalizeViaductHeight(patch.viaductHeightMeters);
    } else if (nextElevationMode === 'viaduct') {
      nextViaductHeight = normalizeViaductHeight(prevEdge.viaductHeightMeters);
    }
    const nextEdge: MapEdge = {
      ...prevEdge,
      roadProfile: patch.roadProfile ?? prevEdge.roadProfile,
      onewayDirection: patch.onewayDirection ?? prevEdge.onewayDirection,
      elevationMode: nextElevationMode,
      viaductHeightMeters: nextViaductHeight,
      customHeightMeters: patch.customHeightMeters ?? prevEdge.customHeightMeters,
    };
    const a = proj.nodes.find((n) => n.id === prevEdge.from);
    const b = proj.nodes.find((n) => n.id === prevEdge.to);
    if (patch.geometryType && patch.geometryType !== prevEdge.geometryType && a && b) {
      nextEdge.geometryType = patch.geometryType;
      nextEdge.controlPoints = defaultConnectorControlPoints(patch.geometryType, a, b);
    }

    this.store.applyCommand(
      updateByIdCommand(
        'edges',
        edgeId,
        () => nextEdge,
        () => snapshot,
      ),
    );

    this.selectedItem = edgeDetail(nextEdge);
    return true;
  }

  /**
   * 新規ノード配置時のデフォルト交差点種別を取得する
   * @returns 交差点バリエーション
   */
  getDefaultNodeOverride(): MapNode['override'] {
    return this.defaultNodeOverride;
  }

  /**
   * 新規ノード配置時のデフォルト交差点種別を設定する
   * @param override 交差点バリエーション
   */
  setDefaultNodeOverride(override: MapNode['override']): void {
    this.defaultNodeOverride = override;
  }

  /**
   * 選択中の交差点ノードの種別などを更新する
   * @param patch 更新フィールド
   * @param patch.override 交差点バリエーション
   * @returns 変更した場合は true
   */
  updateSelectedNode(patch: { override?: MapNode['override'] }): boolean {
    if (this.activeLayer !== 'graph' || this.selectedItem?.kind !== 'node') return false;
    const nodeId = this.selectedItem.id;
    const proj = this.store.getProject();
    const prevNode = proj.nodes.find((n) => n.id === nodeId);
    if (!prevNode) return false;
    const snapshot = structuredClone(prevNode);
    const hasRailEdge = proj.edges.some((e) => e.kind === 'rail' && (e.from === nodeId || e.to === nodeId));
    const effectiveOverride = hasRailEdge ? 'none' : patch.override;
    const nextNode: MapNode = { ...prevNode };
    if (effectiveOverride) {
      nextNode.override = effectiveOverride;
    } else {
      delete nextNode.override;
    }
    this.store.applyCommand(
      updateByIdCommand(
        'nodes',
        nodeId,
        () => nextNode,
        () => snapshot,
      ),
    );
    this.selectedItem = {
      kind: 'node',
      id: nextNode.id,
      x: nextNode.x,
      y: nextNode.y,
      z: nextNode.z,
      override: nextNode.override,
    };
    return true;
  }

  /**
   * グラフ層: 配置中にカーソルが当たっている既存のノード・線を調べる
   * @param wx カーソル X
   * @param wy カーソル Y
   * @param hitRadius 判定半径
   * @returns ノード（優先）または線と接続位置（無い場合・グラフ層以外は null）
   */
  findGraphHoverTarget(wx: number, wy: number, hitRadius = 16): GraphHoverTarget | null {
    if (this.activeLayer !== 'graph') return null;
    return hitGraph(this.store.getProject(), wx, wy, hitRadius, toSchemaEdgeKind(this.graphEdgeKind));
  }

  /**
   * 処理名: 〇〇配置の線ドラッグ確定
   *
   * 処理概要:
   * 始点・終点がノードに当たればそのノードへ、線に当たればその位置で線を分割して接続し、どちらでもなければ末端ノードを作る。
   * 線種・描画方式は配置モードの設定、太さは最小・標高モードは地上で固定する。ノード無し平面交差は交点ノードで分割する
   *
   * 実装理由:
   * 既存線へのホバー接続と接続無しの末端を 1 回の Undo で扱うため
   * @param startX 始点 X
   * @param startY 始点 Y
   * @param endX 終点 X
   * @param endY 終点 Y
   * @param hitRadius 既存ノード・線への接続判定半径
   * @returns 作成したエッジ（グラフ層以外・同一ノードの場合は null）
   */
  dragCreateEdge(startX: number, startY: number, endX: number, endY: number, hitRadius = 16): MapEdge | null {
    if (this.activeLayer !== 'graph') return null;

    const stamp = Date.now().toString(36);
    const proj = this.store.getProject();
    const kind = toSchemaEdgeKind(this.graphEdgeKind);
    const nodeOverride = kind === 'rail' ? 'none' : this.defaultNodeOverride;
    const start = resolveEndpoint(proj, startX, startY, hitRadius, `n_${stamp}_a`, kind, nodeOverride);
    const end = resolveEndpoint(start, endX, endY, hitRadius, `n_${stamp}_b`, kind, nodeOverride);
    if (start.nodeId === end.nodeId) return null;
    const a = end.nodes.find((n) => n.id === start.nodeId)!;
    const b = end.nodes.find((n) => n.id === end.nodeId)!;
    const newEdge: MapEdge = {
      id: `e_${stamp}`,
      kind,
      from: a.id,
      to: b.id,
      geometryType: this.graphConnectorType,
      controlPoints: defaultConnectorControlPoints(this.graphConnectorType, a, b),
      elevationMode: kind === 'rail' ? 'viaduct' : NEW_EDGE_ELEVATION_MODE,
      roadProfile: NEW_EDGE_ROAD_PROFILE,
      medianStyle: 'none',
      sidewalkLeft: 'S1_STANDARD',
      sidewalkRight: 'S1_STANDARD',
    };
    // 既存エッジとノード無しで同一平面交差する箇所には交点ノードを挿入して分割する
    // (road_geometry_and_junction_spec §7)。端点の接続分割も含めて 1 回の Undo で追加前へ戻す
    const normalized = splitEdgesAtCrossings(
      { nodes: end.nodes, edges: [...end.edges, newEdge] },
      { edgeIds: [newEdge.id] },
    );
    this.store.applyCommand(replaceGraphCommand(proj, normalized));

    // テストや呼び出し側が期待する EdgeKind 表記で返却しつつスキーマにも保存
    return { ...newEdge, kind: this.graphEdgeKind as MapEdge['kind'] };
  }

  /**
   * グラフ層: エッジの制御点ハンドルをドラッグして spline へ変換・曲率編集する
   * @param edgeId 対象エッジ ID
   * @param ctrlX 制御点 X
   * @param ctrlY 制御点 Y
   * @returns 変更した場合は true
   */
  dragSplineControlPoint(edgeId: string, ctrlX: number, ctrlY: number): boolean {
    if (this.activeLayer !== 'graph') return false;
    const prevEdge = this.store.getProject().edges.find((e) => e.id === edgeId);
    if (!prevEdge) return false;
    const snapshot = structuredClone(prevEdge);

    this.applyOrTransient(
      updateByIdCommand(
        'edges',
        edgeId,
        (e) => ({ ...e, geometryType: 'spline', controlPoints: [[Math.round(ctrlX), Math.round(ctrlY)]] }),
        () => snapshot,
      ),
    );
    return true;
  }

  /**
   * グラフ層: 操作点ハンドルのドラッグ（実操作点を移動し、半透明仮想点なら実操作点として挿入する）
   * @param edgeId 対象エッジ ID
   * @param wx カーソル X
   * @param wy カーソル Y
   * @param controlIndex 操作点インデックス（仮想点なら挿入位置）
   * @param isVirtual 半透明の仮想操作点かどうか
   * @returns 変更した場合は true
   */
  dragEdgeHandle(edgeId: string, wx: number, wy: number, controlIndex = 0, isVirtual = false): boolean {
    if (this.activeLayer !== 'graph') return false;
    const p = this.store.getProject();
    const edge = p.edges.find((e) => e.id === edgeId);
    if (!edge) return false;
    const snapshot = structuredClone(edge);
    const nextPoints = edge.controlPoints.map((pt): [number, number] => [pt[0], pt[1]]);
    const rounded: [number, number] = [Math.round(wx), Math.round(wy)];
    if (isVirtual) {
      const insertAt = Math.max(0, Math.min(nextPoints.length, controlIndex));
      nextPoints.splice(insertAt, 0, rounded);
    } else if (controlIndex >= 0 && controlIndex < nextPoints.length) {
      nextPoints[controlIndex] = rounded;
    } else {
      nextPoints.push(rounded);
    }
    this.applyOrTransient(
      updateByIdCommand(
        'edges',
        edgeId,
        (e) => ({ ...e, controlPoints: nextPoints }),
        () => snapshot,
      ),
    );
    return true;
  }

  /**
   * 処理名: 選択・移動ドラッグの開始
   *
   * 処理概要:
   * graph レイヤーでは操作点ハンドル → 選択中の線の端点（他の線と共有していれば切り離し用にノードを複製）→ 選択中の線本体 → 通常選択の順に判定する。
   * それ以外のレイヤーは通常選択し、ヒットすればドラッグを開始する
   *
   * 実装理由:
   * 線の選択有無で接続点・線の移動の振る舞いを切り替え、ドラッグ全体を 1 回の Undo にまとめるため
   * @param wx 押下 X
   * @param wy 押下 Y
   * @param hitRadius 判定半径
   * @returns ドラッグ対象の種類（何も無い場合は null）
   */
  beginSelectDrag(wx: number, wy: number, hitRadius = 18): SelectDragKind | null {
    if (this.activeLayer === 'graph') {
      this.selectDrag = this.pickGraphDragTarget(wx, wy, hitRadius);
    } else {
      this.selectDrag = this.selectAtWorld(wx, wy, hitRadius) ? { type: 'item' } : null;
    }
    if (!this.selectDrag) return null;
    this.store.beginDragTransaction();
    if (this.selectDrag.type === 'node') this.detachSelectedEdgeEnd(this.selectDrag);
    return this.selectDrag.type;
  }

  /**
   * 処理名: グラフ操作点のヒット判定
   * @param p プロジェクト
   * @param wx 押下 X
   * @param wy 押下 Y
   * @param hitRadius 判定半径
   * @returns ヒットした操作点情報（無ければ null）
   */
  private pickGraphHandle(
    p: MapProject,
    wx: number,
    wy: number,
    hitRadius: number,
  ): Extract<SelectDragTarget, { type: 'handle' }> | null {
    const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
    for (const e of p.edges) {
      const a = nodeMap.get(e.from);
      const b = nodeMap.get(e.to);
      if (!a || !b) continue;
      for (const h of edgeHandles(e, a, b)) {
        if (Math.hypot(wx - h.x, wy - h.y) <= hitRadius * 0.8) {
          this.selectedItem = edgeDetail(e);
          return { type: 'handle', edgeId: e.id, controlIndex: h.index, isVirtual: h.isVirtual };
        }
      }
    }
    return null;
  }

  /**
   * 処理名: グラフ層のドラッグ対象判定
   * @param wx 押下 X
   * @param wy 押下 Y
   * @param hitRadius 判定半径
   * @returns ドラッグ対象（何も無い場合は null。選択状態も更新する）
   */
  private pickGraphDragTarget(wx: number, wy: number, hitRadius: number): SelectDragTarget | null {
    const p = this.store.getProject();
    const handleTarget = this.pickGraphHandle(p, wx, wy, hitRadius);
    if (handleTarget) return handleTarget;
    const sel = this.selectedItem;
    const selEdge = sel?.kind === 'edge' ? p.edges.find((e) => e.id === sel.id) : undefined;
    const hit = hitGraph(p, wx, wy, hitRadius);
    if (selEdge && hit?.kind === 'node' && (hit.id === selEdge.from || hit.id === selEdge.to)) {
      return { type: 'node', nodeId: hit.id, hitRadius };
    }
    if (selEdge && hit?.kind === 'edge' && hit.id === selEdge.id) {
      return { type: 'edge', edgeId: selEdge.id, startX: wx, startY: wy, origin: { nodes: p.nodes, edges: p.edges } };
    }
    const selected = this.selectAtWorld(wx, wy, hitRadius);
    if (selected?.kind === 'node') return { type: 'node', nodeId: selected.id, hitRadius };
    if (selected?.kind === 'edge') {
      return { type: 'edge', edgeId: selected.id, startX: wx, startY: wy, origin: { nodes: p.nodes, edges: p.edges } };
    }
    return null;
  }

  /**
   * 処理名: 選択中の線の端点切り離し
   *
   * 処理概要:
   * 線を選択した状態で端点をつかみ、その端点を他の線も使っている場合は、ノードを複製して選択中の線だけを付け替える
   *
   * 実装理由:
   * 「線を選択した状態で接続点を移動すると他の線との接続を切る」操作をドラッグ開始時に 1 度だけ行うため
   * @param target 接続点ドラッグの対象（複製した場合はノード ID を書き換える）
   */
  private detachSelectedEdgeEnd(target: Extract<SelectDragTarget, { type: 'node' }>): void {
    const sel = this.selectedItem;
    if (sel?.kind !== 'edge') return;
    const p = this.store.getProject();
    const shared = p.edges.some((e) => e.id !== sel.id && (e.from === target.nodeId || e.to === target.nodeId));
    const orig = p.nodes.find((n) => n.id === target.nodeId);
    if (!shared || !orig) return;
    const used = new Set(p.nodes.map((n) => n.id));
    let n = 1;
    while (used.has(`${orig.id}_d${n}`)) n++;
    const newId = `${orig.id}_d${n}`;
    const edges = p.edges.map((e) => {
      if (e.id !== sel.id) return e;
      return { ...e, from: e.from === orig.id ? newId : e.from, to: e.to === orig.id ? newId : e.to };
    });
    this.store.applyTransient((proj) => ({ ...proj, nodes: [...proj.nodes, { ...orig, id: newId }], edges }));
    target.nodeId = newId;
    const detached = edges.find((e) => e.id === sel.id);
    if (detached) this.selectedItem = edgeDetail(detached);
  }

  /**
   * 選択・移動ドラッグの移動（操作点・接続点・線全体・その他の要素）
   * @param wx カーソル X
   * @param wy カーソル Y
   * @returns 変更した場合は true
   */
  updateSelectDrag(wx: number, wy: number): boolean {
    const t = this.selectDrag;
    if (!t) return false;
    if (t.type === 'handle') {
      const ok = this.dragEdgeHandle(t.edgeId, wx, wy, t.controlIndex, t.isVirtual);
      if (ok && t.isVirtual) {
        t.isVirtual = false;
      }
      return ok;
    }
    if (t.type === 'node') return this.moveNodeTo(t.nodeId, Math.round(wx), Math.round(wy));
    if (t.type === 'item') return this.moveSelectedTo(wx, wy);
    this.translateEdge(t, Math.round(wx - t.startX), Math.round(wy - t.startY));
    return true;
  }

  /**
   * 処理名: 線全体の平行移動
   * @param t 線ドラッグの対象（ドラッグ開始時のノード・エッジを保持）
   * @param dx 移動量 X
   * @param dy 移動量 Y
   */
  private translateEdge(t: Extract<SelectDragTarget, { type: 'edge' }>, dx: number, dy: number): void {
    const edge = t.origin.edges.find((e) => e.id === t.edgeId);
    if (!edge) return;
    const ends = new Set([edge.from, edge.to]);
    const nodes = t.origin.nodes.map((n) => (ends.has(n.id) ? { ...n, x: n.x + dx, y: n.y + dy } : n));
    const edges = t.origin.edges.map((e) =>
      e.id === edge.id
        ? { ...e, controlPoints: e.controlPoints.map(([x, y]): [number, number] => [x + dx, y + dy]) }
        : e,
    );
    this.applyOrTransient(replaceGraphCommand(this.store.getProject(), { nodes, edges }));
  }

  /**
   * 処理名: ノード移動
   * @param nodeId 対象ノード ID
   * @param nx 移動先 X
   * @param ny 移動先 Y
   * @returns 移動した場合は true
   */
  private moveNodeTo(nodeId: string, nx: number, ny: number): boolean {
    const p = this.store.getProject();
    if (!p.nodes.some((n) => n.id === nodeId)) return false;
    const nodes = p.nodes.map((n) => (n.id === nodeId ? { ...n, x: nx, y: ny } : n));
    const prevMin = minRailAngleAroundNode(p.nodes, p.edges, nodeId);
    const nextMin = minRailAngleAroundNode(nodes, p.edges, nodeId);
    if (nextMin < RAIL_MIN_INTERIOR_ANGLE_DEG && nextMin < prevMin - 1e-3) return false;
    this.applyOrTransient(replaceGraphCommand(p, { nodes, edges: p.edges }));
    const sel = this.selectedItem;
    if (sel?.kind === 'node' && sel.id === nodeId) this.selectedItem = { ...sel, x: nx, y: ny };
    return true;
  }

  /**
   * グラフ層: ID 指定でノード・エッジを選択する（静的検証パネルからの選択用）
   * @param ref 選択する要素
   * @returns 選択したアイテム（グラフ層以外・存在しない場合は null）
   */
  selectGraphItemById(ref: GraphItemRef): SelectedItemDetail | null {
    if (this.activeLayer !== 'graph') return null;
    const p = this.store.getProject();
    if (ref.kind === 'node') {
      const node = p.nodes.find((n) => n.id === ref.id);
      this.selectedItem = node
        ? { kind: 'node', id: node.id, x: node.x, y: node.y, z: node.z, override: node.override }
        : null;
    } else {
      const edge = p.edges.find((e) => e.id === ref.id);
      this.selectedItem = edge ? edgeDetail(edge) : null;
    }
    return this.selectedItem;
  }

  /**
   * タイルブラシの半径（ブロック数）
   * @returns 半径
   */
  getTileBrushRadius(): number {
    return this.tileBrushRadius;
  }

  /**
   * タイルブラシの半径を 1〜8 の範囲で増減する
   * @param delta 増減量
   */
  adjustTileBrushRadius(delta: number): void {
    this.tileBrushRadius = Math.max(1, Math.min(8, this.tileBrushRadius + delta));
  }

  /**
   * タイルブラシのモード
   * @returns ブラシモード
   */
  getTileBrushMode(): TileBrushMode {
    return this.tileBrushMode;
  }

  /**
   * タイルブラシのモードを設定する
   * @param mode ブラシモード
   */
  setTileBrushMode(mode: TileBrushMode): void {
    this.tileBrushMode = mode;
  }

  /**
   * 塗るタイルロール
   * @returns タイルロール
   */
  getTileRole(): TileRole {
    return this.tileRole;
  }

  /**
   * 塗るタイルロールを設定する
   * @param role タイルロール
   */
  setTileRole(role: TileRole): void {
    this.tileRole = role;
  }

  /**
   * タイル（10m 配置ブロック）の列数
   * @returns 列数
   */
  getTileCols(): number {
    return this.store.getProject().spec.chunksX * PLACEMENT_BLOCKS_PER_CHUNK;
  }

  /**
   * タイル（10m 配置ブロック）の行数
   * @returns 行数
   */
  getTileRows(): number {
    return this.store.getProject().spec.chunksY * PLACEMENT_BLOCKS_PER_CHUNK;
  }

  /**
   * 指定ブロックのタイルロール（未設定・範囲外は park）
   * @param bx ブロック列
   * @param by ブロック行
   * @returns タイルロール
   */
  getTileRoleAt(bx: number, by: number): TileRole {
    const cols = this.getTileCols();
    const rows = this.getTileRows();
    if (bx < 0 || by < 0 || bx >= cols || by >= rows) return 'park';
    const role = this.store.getProject().tileRoles?.[`${bx},${by}`] as TileRole | undefined;
    return role ?? 'plaza';
  }

  /**
   * チャンクブラシの半径（チャンク数）
   * @returns 半径
   */
  getChunkBrushRadius(): number {
    return this.chunkBrushRadius;
  }

  /**
   * チャンクブラシの半径を 1〜4 の範囲で増減する
   * @param delta 増減量
   */
  adjustChunkBrushRadius(delta: number): void {
    this.chunkBrushRadius = Math.max(1, Math.min(4, this.chunkBrushRadius + delta));
  }

  /**
   * チャンクブラシのモード
   * @returns ブラシモード
   */
  getChunkBrushMode(): TileBrushMode {
    return this.chunkBrushMode;
  }

  /**
   * チャンクブラシのモードを設定する
   * @param mode ブラシモード
   */
  setChunkBrushMode(mode: TileBrushMode): void {
    this.chunkBrushMode = mode;
  }

  /**
   * 塗るバイオーム ID
   * @returns バイオーム ID
   */
  getActiveBiomeId(): string {
    return this.activeBiomeId;
  }

  /**
   * 塗るバイオーム ID を設定する
   * @param biomeId バイオーム ID
   */
  setActiveBiomeId(biomeId: string): void {
    this.activeBiomeId = biomeId;
  }

  /**
   * 既定のバイオーム ID（メタ情報の先頭バイオーム、無ければ shibuya_neon）
   * @returns バイオーム ID
   */
  getDefaultBiomeId(): string {
    return this.store.getProject().spec.biomes[0]?.id ?? 'shibuya_neon';
  }

  /**
   * 指定チャンクのバイオーム ID
   * @param cx チャンク列
   * @param cy チャンク行
   * @returns バイオーム ID
   */
  getChunkBiomeAt(cx: number, cy: number): string {
    const { chunksX, chunksY } = this.store.getProject().spec;
    const def = this.getDefaultBiomeId();
    if (cx < 0 || cy < 0 || cx >= chunksX || cy >= chunksY) return def;
    return this.store.getProject().chunkBiomes?.[`${cx},${cy}`] ?? def;
  }

  /**
   * タイル層: ブラシ半径内のブロックにロールを塗る
   * @param bx 中心ブロック列
   * @param by 中心ブロック行
   * @param role 塗るロール（省略時は現在のロール）
   * @returns 塗った場合は true
   */
  paintTileCell(bx: number, by: number, role?: TileRole): boolean {
    if (this.activeLayer !== 'tile') return false;
    const r = this.tileBrushRadius - 1;
    return this.paintGridRange(
      'tileRoles',
      clampGridRange(bx - r, by - r, bx + r, by + r, this.getTileCols(), this.getTileRows()),
      role ?? this.tileRole,
    );
  }

  /**
   * チャンク層: ブラシ半径内のチャンクにバイオームを塗る
   * @param cx 中心チャンク列
   * @param cy 中心チャンク行
   * @param biomeId 塗るバイオーム ID（省略時は現在のバイオーム）
   * @returns 塗った場合は true
   */
  paintChunkCell(cx: number, cy: number, biomeId?: string): boolean {
    if (this.activeLayer !== 'chunk') return false;
    const r = this.chunkBrushRadius - 1;
    const { chunksX, chunksY } = this.store.getProject().spec;
    return this.paintGridRange(
      'chunkBiomes',
      clampGridRange(cx - r, cy - r, cx + r, cy + r, chunksX, chunksY),
      biomeId ?? this.activeBiomeId,
    );
  }

  /**
   * タイル層: 矩形範囲のブロックに現在のロールを塗る
   * @param bx0 一端の列
   * @param by0 一端の行
   * @param bx1 他端の列
   * @param by1 他端の行
   * @returns 塗った場合は true
   */
  paintTileRect(bx0: number, by0: number, bx1: number, by1: number): boolean {
    if (this.activeLayer !== 'tile') return false;
    return this.paintGridRange(
      'tileRoles',
      clampGridRange(bx0, by0, bx1, by1, this.getTileCols(), this.getTileRows()),
      this.tileRole,
    );
  }

  /**
   * チャンク層: 矩形範囲のチャンクに現在のバイオームを塗る
   * @param cx0 一端の列
   * @param cy0 一端の行
   * @param cx1 他端の列
   * @param cy1 他端の行
   * @returns 塗った場合は true
   */
  paintChunkRect(cx0: number, cy0: number, cx1: number, cy1: number): boolean {
    if (this.activeLayer !== 'chunk') return false;
    const { chunksX, chunksY } = this.store.getProject().spec;
    return this.paintGridRange('chunkBiomes', clampGridRange(cx0, cy0, cx1, cy1, chunksX, chunksY), this.activeBiomeId);
  }

  /**
   * タイル層: 中心から半径内にブロック中心がある区画へ現在のロールを塗る（円錐塗りつぶし）
   * @param wx 中心 X
   * @param wy 中心 Y
   * @param radiusMeters 半径 (m)
   * @returns 塗った場合は true
   */
  paintTileCircle(wx: number, wy: number, radiusMeters: number): boolean {
    if (this.activeLayer !== 'tile') return false;
    return this.paintGridCircle(
      'tileRoles',
      PLACEMENT_BLOCK_METERS,
      this.getTileCols(),
      this.getTileRows(),
      wx,
      wy,
      radiusMeters,
      this.tileRole,
    );
  }

  /**
   * チャンク層: 中心から半径内にチャンク中心がある区画へ現在のバイオームを塗る（円錐塗りつぶし）
   * @param wx 中心 X
   * @param wy 中心 Y
   * @param radiusMeters 半径 (m)
   * @returns 塗った場合は true
   */
  paintChunkCircle(wx: number, wy: number, radiusMeters: number): boolean {
    if (this.activeLayer !== 'chunk') return false;
    const { chunksX, chunksY } = this.store.getProject().spec;
    return this.paintGridCircle(
      'chunkBiomes',
      CHUNK_METERS,
      chunksX,
      chunksY,
      wx,
      wy,
      radiusMeters,
      this.activeBiomeId,
    );
  }

  /**
   * 処理名: 円範囲へのグリッド塗り
   * @param field 対象フィールド
   * @param cellMeters セル一辺 (m)
   * @param cols 列数
   * @param rows 行数
   * @param wx 中心 X
   * @param wy 中心 Y
   * @param radiusMeters 半径 (m)
   * @param value 塗る値
   * @returns 常に true
   */
  private paintGridCircle(
    field: 'tileRoles' | 'chunkBiomes',
    cellMeters: number,
    cols: number,
    rows: number,
    wx: number,
    wy: number,
    radiusMeters: number,
    value: string,
  ): boolean {
    const r = Math.ceil(radiusMeters / cellMeters);
    const cx = Math.floor(wx / cellMeters);
    const cy = Math.floor(wy / cellMeters);
    const range = clampGridRange(cx - r, cy - r, cx + r, cy + r, cols, rows);
    const prev = { ...(this.store.getProject()[field] ?? {}) };
    const next = { ...prev };
    for (let y = range.minY; y <= range.maxY; y++) {
      for (let x = range.minX; x <= range.maxX; x++) {
        if (Math.hypot((x + 0.5) * cellMeters - wx, (y + 0.5) * cellMeters - wy) <= radiusMeters) {
          next[`${x},${y}`] = value;
        }
      }
    }
    this.applyOrTransient(replaceFieldsCommand({ [field]: prev }, { [field]: next }));
    return true;
  }

  /**
   * 処理名: 範囲へのグリッド塗り
   * @param field 対象フィールド
   * @param range 塗る範囲（グリッド内にクランプ済み）
   * @param value 塗る値
   * @returns 常に true
   */
  private paintGridRange(field: 'tileRoles' | 'chunkBiomes', range: GridRange, value: string): boolean {
    const prev = { ...(this.store.getProject()[field] ?? {}) };
    const next = { ...prev };
    for (let y = range.minY; y <= range.maxY; y++) {
      for (let x = range.minX; x <= range.maxX; x++) {
        next[`${x},${y}`] = value;
      }
    }
    this.applyOrTransient(replaceFieldsCommand({ [field]: prev }, { [field]: next }));
    return true;
  }

  /**
   * タイル層: 起点と同じロールが続く領域を現在のロールで塗りつぶす
   * @param bx 起点列
   * @param by 起点行
   * @returns 塗ったブロック数
   */
  floodFillTile(bx: number, by: number): number {
    if (this.activeLayer !== 'tile') return 0;
    const cols = this.getTileCols();
    const rows = this.getTileRows();
    if (bx < 0 || by < 0 || bx >= cols || by >= rows) return 0;
    const srcRole = this.getTileRoleAt(bx, by);
    if (srcRole === this.tileRole) return 0;

    const prevRoles = { ...(this.store.getProject().tileRoles ?? {}) };
    const nextRoles = { ...prevRoles };
    const count = floodFillRoles(nextRoles, [bx, by], [cols, rows], srcRole, this.tileRole);
    this.applyOrTransient(replaceFieldsCommand({ tileRoles: prevRoles }, { tileRoles: nextRoles }));
    return count;
  }

  /**
   * チャンク層: 起点と同じバイオームが続く領域を現在のバイオームで塗りつぶす
   * @param cx 起点列
   * @param cy 起点行
   * @returns 塗ったチャンク数
   */
  floodFillChunk(cx: number, cy: number): number {
    if (this.activeLayer !== 'chunk') return 0;
    const { chunksX, chunksY } = this.store.getProject().spec;
    if (cx < 0 || cy < 0 || cx >= chunksX || cy >= chunksY) return 0;
    const srcBiome = this.getChunkBiomeAt(cx, cy);
    if (srcBiome === this.activeBiomeId) return 0;

    const prevBiomes = { ...(this.store.getProject().chunkBiomes ?? {}) };
    const nextBiomes = { ...prevBiomes };
    const count = floodFillRoles(
      nextBiomes,
      [cx, cy],
      [chunksX, chunksY],
      srcBiome as TileRole,
      this.activeBiomeId as TileRole,
    );
    this.applyOrTransient(replaceFieldsCommand({ chunkBiomes: prevBiomes }, { chunkBiomes: nextBiomes }));
    return count;
  }

  /**
   * 標高ブラシの形状
   * @returns 形状
   */
  getElevationBrushShape(): ElevationBrushShape {
    return this.elevationBrushShape;
  }

  /**
   * 標高ブラシの形状を設定する
   * @param shape 形状
   */
  setElevationBrushShape(shape: ElevationBrushShape): void {
    this.elevationBrushShape = shape;
  }

  /**
   * 標高ブラシの塗り方
   * @returns 塗り方
   */
  getElevationBrushFillMode(): ElevationBrushFillMode {
    return this.elevationBrushFillMode;
  }

  /**
   * 標高ブラシの塗り方を設定する
   * @param fillMode 塗り方
   */
  setElevationBrushFillMode(fillMode: ElevationBrushFillMode): void {
    this.elevationBrushFillMode = fillMode;
  }

  /**
   * 矩形標高ブラシの一辺のセル数
   * @returns セル数
   */
  getElevationBrushGridCells(): number {
    return this.elevationBrushGridCells;
  }

  /**
   * 矩形標高ブラシの一辺のセル数を 1〜12 に収めて設定する
   * @param cells セル数
   */
  setElevationBrushGridCells(cells: number): void {
    this.elevationBrushGridCells = Math.max(1, Math.min(12, Math.round(cells)));
  }

  /**
   * 楕円標高ブラシの半径
   * @returns 半径 (m)
   */
  getElevationBrushRadiusMeters(): number {
    return this.elevationBrushRadiusMeters;
  }

  /**
   * 楕円標高ブラシの半径を地形セル幅〜300m に収めて設定する
   * @param radius 半径 (m)
   */
  setElevationBrushRadiusMeters(radius: number): void {
    this.elevationBrushRadiusMeters = Math.max(TERRAIN_CELL_METERS, Math.min(300, radius));
  }

  /**
   * 楕円標高ブラシの半径を増減する
   * @param delta 増減量 (m)
   */
  adjustElevationBrushRadiusMeters(delta: number): void {
    this.setElevationBrushRadiusMeters(this.elevationBrushRadiusMeters + delta);
  }

  /**
   * 現在の形状に応じて標高ブラシの大きさを増減する（矩形はセル数、楕円は 10m 単位）
   * @param stepDelta 増減ステップ
   */
  adjustElevationBrushSize(stepDelta: number): void {
    if (this.elevationBrushShape === 'rect') {
      this.setElevationBrushGridCells(this.elevationBrushGridCells + stepDelta);
    } else {
      this.adjustElevationBrushRadiusMeters(stepDelta * 10);
    }
  }

  /**
   * 矩形標高ブラシが覆う地形セル範囲
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @returns 地形セルの範囲（両端を含む）
   */
  getElevationRectGridBounds(wx: number, wy: number): { minRx: number; maxRx: number; minRy: number; maxRy: number } {
    const cx = Math.floor(wx / TERRAIN_CELL_METERS);
    const cy = Math.floor(wy / TERRAIN_CELL_METERS);
    const halfLow = Math.floor((this.elevationBrushGridCells - 1) / 2);
    const halfHigh = this.elevationBrushGridCells - 1 - halfLow;
    return {
      minRx: cx - halfLow,
      maxRx: cx + halfHigh,
      minRy: cy - halfLow,
      maxRy: cy + halfHigh,
    };
  }

  /**
   * タイル層: ワールド矩形に掛かるブロックを範囲選択する
   * @param wx0 一端 X
   * @param wy0 一端 Y
   * @param wx1 他端 X
   * @param wy1 他端 Y
   * @returns 範囲選択（グリッド外のみの場合は null）
   */
  selectTileRange(wx0: number, wy0: number, wx1: number, wy1: number): SelectedItemDetail | null {
    if (this.activeLayer !== 'tile') return null;
    const r = clampGridRange(
      Math.floor(wx0 / PLACEMENT_BLOCK_METERS),
      Math.floor(wy0 / PLACEMENT_BLOCK_METERS),
      Math.floor(wx1 / PLACEMENT_BLOCK_METERS),
      Math.floor(wy1 / PLACEMENT_BLOCK_METERS),
      this.getTileCols(),
      this.getTileRows(),
    );
    if (r.minX > r.maxX || r.minY > r.maxY) {
      this.selectedItem = null;
      return null;
    }
    this.selectedItem = {
      kind: 'tile_range',
      minBx: r.minX,
      maxBx: r.maxX,
      minBy: r.minY,
      maxBy: r.maxY,
      commonRole: this.commonTileRole(r),
    };
    return this.selectedItem;
  }

  /**
   * チャンク層: ワールド矩形に掛かるチャンクを範囲選択する
   * @param wx0 一端 X
   * @param wy0 一端 Y
   * @param wx1 他端 X
   * @param wy1 他端 Y
   * @returns 範囲選択（グリッド外のみの場合は null）
   */
  selectChunkRange(wx0: number, wy0: number, wx1: number, wy1: number): SelectedItemDetail | null {
    if (this.activeLayer !== 'chunk') return null;
    const { chunksX, chunksY } = this.store.getProject().spec;
    const r = clampGridRange(
      Math.floor(wx0 / CHUNK_METERS),
      Math.floor(wy0 / CHUNK_METERS),
      Math.floor(wx1 / CHUNK_METERS),
      Math.floor(wy1 / CHUNK_METERS),
      chunksX,
      chunksY,
    );
    if (r.minX > r.maxX || r.minY > r.maxY) {
      this.selectedItem = null;
      return null;
    }
    this.selectedItem = {
      kind: 'chunk_range',
      minCx: r.minX,
      maxCx: r.maxX,
      minCy: r.minY,
      maxCy: r.maxY,
      commonBiomeId: this.commonGridVal(r, (x, y) => this.getChunkBiomeAt(x, y)),
    };
    return this.selectedItem;
  }

  /**
   * 処理名: 範囲内の共通グリッド値
   * @param r グリッド範囲
   * @param getter セル取得関数
   * @returns 全セルが同じ値ならその値、混在なら null
   */
  private commonGridVal(r: GridRange, getter: (x: number, y: number) => string): string | null {
    const first = getter(r.minX, r.minY);
    for (let y = r.minY; y <= r.maxY; y++) {
      for (let x = r.minX; x <= r.maxX; x++) {
        if (getter(x, y) !== first) return null;
      }
    }
    return first;
  }

  /**
   * 処理名: 範囲内の共通タイルロール
   * @param r ブロック範囲
   * @returns 全ブロックが同じロールならそのロール、混在なら null
   */
  private commonTileRole(r: GridRange): TileRole | null {
    return this.commonGridVal(r, (x, y) => this.getTileRoleAt(x, y)) as TileRole | null;
  }

  /**
   * 標高層: ワールド矩形に掛かる地形セルを範囲選択する
   * @param wx0 一端 X
   * @param wy0 一端 Y
   * @param wx1 他端 X
   * @param wy1 他端 Y
   * @returns 範囲選択（グリッド外のみの場合は null）
   */
  selectElevationRange(wx0: number, wy0: number, wx1: number, wy1: number): SelectedItemDetail | null {
    if (this.activeLayer !== 'elevation') return null;
    const p = this.store.getProject();
    const cols = p.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const r = clampGridRange(
      Math.floor(wx0 / TERRAIN_CELL_METERS),
      Math.floor(wy0 / TERRAIN_CELL_METERS),
      Math.floor(wx1 / TERRAIN_CELL_METERS),
      Math.floor(wy1 / TERRAIN_CELL_METERS),
      cols,
      p.spec.chunksY * TERRAIN_CELLS_PER_CHUNK,
    );
    if (r.minX > r.maxX || r.minY > r.maxY) {
      this.selectedItem = null;
      return null;
    }
    this.selectedItem = {
      kind: 'elevation_range',
      minRx: r.minX,
      maxRx: r.maxX,
      minRy: r.minY,
      maxRy: r.maxY,
      ...summarizeTerrainRange(p.terrainCells, cols, r),
    };
    return this.selectedItem;
  }

  /**
   * チャンク層: 選択中チャンク（単一・範囲）のバイオーム ID を変更する
   * @param biomeId 新しいバイオーム ID
   * @returns 変更した場合は true
   */
  updateSelectedChunkBiome(biomeId: string): boolean {
    const sel = this.selectedItem;
    if (this.activeLayer !== 'chunk' || !sel) return false;
    if (sel.kind !== 'chunk_cell' && sel.kind !== 'chunk_range') return false;
    const range: GridRange =
      sel.kind === 'chunk_cell'
        ? { minX: sel.cx, maxX: sel.cx, minY: sel.cy, maxY: sel.cy }
        : { minX: sel.minCx, maxX: sel.maxCx, minY: sel.minCy, maxY: sel.maxCy };
    this.paintGridRange('chunkBiomes', range, biomeId);
    this.selectedItem = sel.kind === 'chunk_cell' ? { ...sel, biomeId } : { ...sel, commonBiomeId: biomeId };
    return true;
  }

  /**
   * タイル層: 選択中ブロック（単一・範囲）のロールを変更する
   * @param role 新しいロール
   * @returns 変更した場合は true
   */
  updateSelectedTileRole(role: TileRole): boolean {
    const sel = this.selectedItem;
    if (this.activeLayer !== 'tile' || !sel) return false;
    if (sel.kind !== 'tile_cell' && sel.kind !== 'tile_range') return false;
    this.paintGridRange('tileRoles', selectedBlockRange(sel), role);
    this.selectedItem = sel.kind === 'tile_cell' ? { ...sel, role } : { ...sel, commonRole: role };
    return true;
  }

  /**
   * 標高層: 選択中地形セル（単一・範囲）の標高・傾斜フラグを変更する
   * @param patch 変更する属性
   * @param patch.z 標高 (m)（±MAX_ELEVATION_METERS に収める）
   * @param patch.slopeEast 東方向へ傾斜させるか
   * @param patch.slopeSouth 南方向へ傾斜させるか
   * @returns 変更した場合は true
   */
  updateSelectedElevation(patch: ElevationPatch): boolean {
    if (this.activeLayer !== 'elevation' || !this.selectedItem) return false;
    const sel = this.selectedItem;
    if (sel.kind !== 'elevation_cell' && sel.kind !== 'elevation_range') return false;
    const range = selectedCellRange(sel);
    const proj = this.store.getProject();
    const cols = proj.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const prevCells = proj.terrainCells.map((c) => ({ ...c }));
    const clampedZ =
      patch.z !== undefined ? Math.max(-MAX_ELEVATION_METERS, Math.min(MAX_ELEVATION_METERS, patch.z)) : undefined;
    const nextCells = proj.terrainCells.map((c, idx) =>
      inGridRange(range, idx % cols, Math.floor(idx / cols)) ? patchTerrainCell(c, clampedZ, patch) : c,
    );
    this.store.applyCommand(replaceFieldsCommand({ terrainCells: prevCells }, { terrainCells: nextCells }));
    this.selectedItem = patchElevationSelection(sel, clampedZ, patch);
    return true;
  }

  /**
   * 選択中アイテム
   * @returns 選択中アイテム（未選択は null）
   */
  getSelectedItem(): SelectedItemDetail | null {
    return this.selectedItem;
  }

  /**
   * 配置するオブジェクト種別を設定する
   * @param kind オブジェクト種別
   */
  setObjectKind(kind: MapObjectKind): void {
    this.activeObjectKind = kind;
  }

  /**
   * 配置するオブジェクト種別
   * @returns オブジェクト種別
   */
  getObjectKind(): MapObjectKind {
    return this.activeObjectKind;
  }

  /**
   * オブジェクト層: 指定座標にオブジェクトを配置する
   * @param wx 配置 X
   * @param wy 配置 Y
   * @param kind 種別（省略時は現在の種別）
   * @returns 配置したオブジェクト（オブジェクト層以外は null）
   */
  placeObject(wx: number, wy: number, kind?: MapObjectKind): MapObjectPlacement | null {
    if (this.activeLayer !== 'object') return null;
    const targetKind = kind ?? this.activeObjectKind;
    const rx = Math.round(wx);
    const ry = Math.round(wy);
    const placement: MapObjectPlacement = {
      id: `obj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: targetKind,
      x: rx,
      y: ry,
      z: this.getTerrainCellZAtWorld(rx, ry),
      rotationRad: 0,
      heightMode: 'terrain',
      ...(targetKind === 'pickup_weapon' ? { weaponId: 'pistol' } : {}),
      ...(targetKind === 'vehicle' ? { subKind: 'taxi' } : {}),
    };
    this.store.applyCommand({
      /**
       * オブジェクトを追加する
       * @param p 適用前プロジェクト
       * @returns 適用後プロジェクト
       */
      execute: (p) => ({ ...p, objects: [...(p.objects ?? []), placement] }),
      /**
       * 追加したオブジェクトを取り除く
       * @param p 取り消し前プロジェクト
       * @returns 取り消し後プロジェクト
       */
      undo: (p) => ({ ...p, objects: (p.objects ?? []).filter((o) => o.id !== placement.id) }),
    });
    return placement;
  }

  /**
   * オブジェクト層: 選択中オブジェクトの属性（向き・高さモード・手動高さ・武器）を更新する
   * @param patch 更新する属性
   * @returns 更新した場合は true
   */
  updateSelectedObject(
    patch: Partial<Pick<MapObjectPlacement, 'rotationRad' | 'heightMode' | 'z' | 'weaponId' | 'subKind'>>,
  ): boolean {
    if (this.activeLayer !== 'object' || this.selectedItem?.kind !== 'object') return false;
    const sel = this.selectedItem;
    const prevObj = (this.store.getProject().objects ?? []).find((o) => o.id === sel.id);
    if (!prevObj) return false;
    const snapshot = structuredClone(prevObj);
    const nextHeightMode = patch.heightMode ?? prevObj.heightMode ?? 'terrain';
    const nextZ =
      nextHeightMode === 'terrain' ? this.getTerrainCellZAtWorld(prevObj.x, prevObj.y) : (patch.z ?? prevObj.z);
    const nextObj: MapObjectPlacement = {
      ...prevObj,
      rotationRad: patch.rotationRad ?? prevObj.rotationRad ?? 0,
      heightMode: nextHeightMode,
      z: nextZ,
      ...(patch.weaponId !== undefined ? { weaponId: patch.weaponId } : {}),
      ...(patch.subKind !== undefined ? { subKind: patch.subKind } : {}),
    };
    this.store.applyCommand(
      updateByIdCommand(
        'objects',
        sel.id,
        () => nextObj,
        () => snapshot,
      ),
    );
    this.selectedItem = {
      ...sel,
      z: nextObj.z,
      rotationRad: nextObj.rotationRad ?? 0,
      heightMode: nextObj.heightMode ?? 'terrain',
      weaponId: nextObj.weaponId,
      subKind: nextObj.subKind,
    };
    return true;
  }

  /**
   * オブジェクト層: 道路沿い・信号交差点のテンプレートロジックで手動オブジェクトを一括配置する
   * @returns 新規に追加したオブジェクト数
   */
  bulkPlaceDefaultObjects(): number {
    if (this.activeLayer !== 'object') return 0;
    const proj = this.store.getProject();
    const existing = proj.objects ?? [];
    const existingIds = new Set(existing.map((o) => o.id));
    const candidates = generateDefaultWorldObjects(proj).filter(
      (c) =>
        !existingIds.has(c.id) && !existing.some((e) => e.kind === c.kind && Math.hypot(e.x - c.x, e.y - c.y) <= 2.0),
    );
    if (candidates.length === 0) return 0;
    const addedIds = new Set(candidates.map((c) => c.id));
    this.store.applyCommand({
      /**
       * 一括配置オブジェクトを追加する
       * @param p 適用前プロジェクト
       * @returns 適用後プロジェクト
       */
      execute: (p) => ({ ...p, objects: [...(p.objects ?? []), ...candidates] }),
      /**
       * 一括配置オブジェクトを取り除く
       * @param p 取り消し前プロジェクト
       * @returns 取り消し後プロジェクト
       */
      undo: (p) => ({ ...p, objects: (p.objects ?? []).filter((o) => !addedIds.has(o.id)) }),
    });
    return candidates.length;
  }

  /**
   * 選択中の要素（ノード・エッジ・配置オブジェクト）を削除する
   * @returns 削除した場合は true
   */
  deleteSelected(): boolean {
    const sel = this.selectedItem;
    if (!sel) return false;
    const proj = this.store.getProject();
    if (sel.kind === 'node') {
      const nextEdges = proj.edges.filter((e) => e.from !== sel.id && e.to !== sel.id);
      const connected = new Set(nextEdges.flatMap((e) => [e.from, e.to]));
      this.store.applyCommand(
        replaceGraphCommand(proj, {
          nodes: proj.nodes.filter((n) => n.id !== sel.id && connected.has(n.id)),
          edges: nextEdges,
        }),
      );
      this.selectedItem = null;
      return true;
    }
    if (sel.kind === 'edge') {
      const nextEdges = proj.edges.filter((e) => e.id !== sel.id);
      const connected = new Set(nextEdges.flatMap((e) => [e.from, e.to]));
      this.store.applyCommand(
        replaceGraphCommand(proj, {
          nodes: proj.nodes.filter((n) => connected.has(n.id)),
          edges: nextEdges,
        }),
      );
      this.selectedItem = null;
      return true;
    }
    if (sel.kind === 'object') {
      const removed = (proj.objects ?? []).find((o) => o.id === sel.id);
      if (!removed) return false;
      this.store.applyCommand({
        /**
         * 配置オブジェクトを削除する
         * @param p 適用前プロジェクト
         * @returns 適用後プロジェクト
         */
        execute: (p) => ({ ...p, objects: (p.objects ?? []).filter((o) => o.id !== sel.id) }),
        /**
         * 削除した配置オブジェクトを復元する
         * @param p 取り消し前プロジェクト
         * @returns 取り消し後プロジェクト
         */
        undo: (p) => ({ ...p, objects: [...(p.objects ?? []), removed] }),
      });
      this.selectedItem = null;
      return true;
    }
    return false;
  }

  /**
   * 現在のレイヤーで指定座標のアイテムを選択する
   * @param wx クリック X
   * @param wy クリック Y
   * @param hitRadius ノード・エッジ・オブジェクトの判定半径
   * @returns 選択したアイテム（無い場合は null）
   */
  selectAtWorld(wx: number, wy: number, hitRadius = 18): SelectedItemDetail | null {
    const p = this.store.getProject();
    let selected: SelectedItemDetail | null;
    if (this.activeLayer === 'chunk') {
      selected = this.findChunkCellAt(p, wx, wy);
    } else if (this.activeLayer === 'tile') {
      selected = this.findTileCellAt(wx, wy);
    } else if (this.activeLayer === 'elevation') {
      selected = this.findElevationCellAt(p, wx, wy);
    } else if (this.activeLayer === 'object') {
      selected = this.findObjectAt(p, wx, wy, hitRadius);
    } else {
      // graph レイヤーのみノード・エッジを選択可能
      selected = this.findGraphItemAt(p, wx, wy, hitRadius);
    }
    this.selectedItem = selected;
    return selected;
  }

  /**
   * 処理名: チャンクセル選択
   * @param p プロジェクト
   * @param wx クリック X
   * @param wy クリック Y
   * @returns チャンクのバイオーム（範囲外は null）
   */
  private findChunkCellAt(p: MapProject, wx: number, wy: number): SelectedItemDetail | null {
    const cx = Math.floor(wx / CHUNK_METERS);
    const cy = Math.floor(wy / CHUNK_METERS);
    if (cx < 0 || cy < 0 || cx >= p.spec.chunksX || cy >= p.spec.chunksY) return null;
    return { kind: 'chunk_cell', cx, cy, biomeId: this.getChunkBiomeAt(cx, cy) };
  }

  /**
   * 処理名: タイルセル選択
   * @param wx クリック X
   * @param wy クリック Y
   * @returns ブロックのロール（範囲外は null）
   */
  private findTileCellAt(wx: number, wy: number): SelectedItemDetail | null {
    const bx = Math.floor(wx / PLACEMENT_BLOCK_METERS);
    const by = Math.floor(wy / PLACEMENT_BLOCK_METERS);
    if (bx < 0 || by < 0 || bx >= this.getTileCols() || by >= this.getTileRows()) return null;
    return { kind: 'tile_cell', bx, by, role: this.getTileRoleAt(bx, by) };
  }

  /**
   * 処理名: 地形セル選択
   * @param p プロジェクト
   * @param wx クリック X
   * @param wy クリック Y
   * @returns 地形セルの標高・傾斜（範囲外は null）
   */
  private findElevationCellAt(p: MapProject, wx: number, wy: number): SelectedItemDetail | null {
    const cols = p.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const rows = p.spec.chunksY * TERRAIN_CELLS_PER_CHUNK;
    const rx = Math.floor(wx / TERRAIN_CELL_METERS);
    const ry = Math.floor(wy / TERRAIN_CELL_METERS);
    if (rx < 0 || ry < 0 || rx >= cols || ry >= rows) return null;
    const cell = p.terrainCells[ry * cols + rx];
    return {
      kind: 'elevation_cell',
      rx,
      ry,
      z: cell?.z ?? 0,
      slopeNorth: cell?.slopeNorth ?? true,
      slopeEast: cell?.slopeEast ?? true,
      slopeSouth: cell?.slopeSouth ?? true,
      slopeWest: cell?.slopeWest ?? true,
    };
  }

  /**
   * 処理名: オブジェクト選択
   * @param p プロジェクト
   * @param wx クリック X
   * @param wy クリック Y
   * @param hitRadius 判定半径
   * @returns 最初にヒットした配置オブジェクト（無い場合は null）
   */
  private findObjectAt(p: MapProject, wx: number, wy: number, hitRadius: number): SelectedItemDetail | null {
    const obj = resolveWorldObjects(p).find((o) => Math.hypot(o.x - wx, o.y - wy) <= hitRadius);
    if (!obj) return null;
    return {
      kind: 'object',
      id: obj.id,
      objectKind: obj.kind,
      x: obj.x,
      y: obj.y,
      z: obj.z,
      rotationRad: obj.rotationRad ?? 0,
      heightMode: obj.heightMode ?? 'terrain',
      weaponId: obj.weaponId,
      subKind: obj.subKind,
    };
  }

  /**
   * 処理名: ノード・エッジ選択
   * @param p プロジェクト
   * @param wx クリック X
   * @param wy クリック Y
   * @param hitRadius 判定半径
   * @returns ヒットしたノード（優先）またはエッジ（無い場合は null）
   */
  private findGraphItemAt(p: MapProject, wx: number, wy: number, hitRadius: number): SelectedItemDetail | null {
    const hit = hitGraph(p, wx, wy, hitRadius);
    if (hit?.kind === 'node') {
      const node = p.nodes.find((n) => n.id === hit.id)!;
      return { kind: 'node', id: node.id, x: node.x, y: node.y, z: node.z, override: node.override };
    }
    const edge = hit && p.edges.find((e) => e.id === hit.id);
    return edge ? edgeDetail(edge) : null;
  }

  /**
   * 選択中のノード・スタンプ・オブジェクトを指定座標へ移動する
   * @param wx 移動先 X
   * @param wy 移動先 Y
   * @returns 移動した場合は true
   */
  moveSelectedTo(wx: number, wy: number): boolean {
    const sel = this.selectedItem;
    if (!sel) return false;
    const nx = Math.round(wx);
    const ny = Math.round(wy);
    if (sel.kind === 'node') return this.moveNodeTo(sel.id, nx, ny);
    if (sel.kind !== 'object') return false;
    this.moveObject(sel, nx, ny);
    return true;
  }

  /**
   * 処理名: オブジェクトの移動
   * @param sel 選択中オブジェクト
   * @param nx 移動先 X
   * @param ny 移動先 Y
   */
  private moveObject(sel: Extract<SelectedItemDetail, { kind: 'object' }>, nx: number, ny: number): void {
    const prev = (this.store.getProject().objects ?? []).find((item) => item.id === sel.id);
    if (!prev) return;
    const oldPos = { x: prev.x, y: prev.y, z: prev.z };
    const nextZ = prev.heightMode === 'manual' ? prev.z : this.getTerrainCellZAtWorld(nx, ny);
    this.applyOrTransient(
      updateByIdCommand(
        'objects',
        sel.id,
        (item) => ({ ...item, x: nx, y: ny, z: nextZ }),
        (item) => ({ ...item, ...oldPos }),
      ),
    );
    this.selectedItem = { ...sel, x: nx, y: ny, z: nextZ };
  }

  /**
   * 標高ブラシ 1 回あたりの最大変化量を設定する
   * @param delta 変化量 (m)
   */
  setElevationPeakDelta(delta: number): void {
    this.elevationPeakDelta = delta;
  }

  /**
   * 処理名: 標高ブラシの影響度
   *
   * 処理概要:
   * 地形セル中心がブラシ内なら、平坦塗りは 1、グラデーションは中心からの距離に応じた 0〜1 を返す
   *
   * 実装理由:
   * 矩形・楕円の両ブラシで、セルごとの標高変化量を同じ式で求めるため
   * @param cellCenterX セル中心 X
   * @param cellCenterY セル中心 Y
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @returns 影響度（ブラシ外は 0）
   */
  private computeBrushFactor(cellCenterX: number, cellCenterY: number, wx: number, wy: number): number {
    if (this.elevationBrushShape === 'rect') {
      const bounds = this.getElevationRectGridBounds(wx, wy);
      const rx = Math.floor(cellCenterX / TERRAIN_CELL_METERS);
      const ry = Math.floor(cellCenterY / TERRAIN_CELL_METERS);
      if (rx < bounds.minRx || rx > bounds.maxRx || ry < bounds.minRy || ry > bounds.maxRy) return 0;
      if (this.elevationBrushFillMode === 'flat') return 1.0;
      const centerRx = (bounds.minRx + bounds.maxRx) * 0.5;
      const centerRy = (bounds.minRy + bounds.maxRy) * 0.5;
      const halfSpan = Math.max(0.5, this.elevationBrushGridCells * 0.5);
      const normDist = Math.max(Math.abs(rx - centerRx), Math.abs(ry - centerRy)) / halfSpan;
      return Math.max(0.15, Math.min(1.0, 1.0 - normDist));
    }
    const r = this.elevationBrushRadiusMeters;
    const dx = Math.abs(cellCenterX - wx);
    const dy = Math.abs(cellCenterY - wy);
    const normDist = Math.hypot(dx, dy) / r;
    if (normDist > 1.0) return 0;
    return this.elevationBrushFillMode === 'flat' ? 1.0 : 1.0 - normDist;
  }

  /**
   * 標高層: ブラシ範囲の標高を上げる（左ボタン）・下げる（右ボタン）
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @param button 押されたボタン
   * @returns 適用した場合は true
   */
  applyElevationBrush(wx: number, wy: number, button: 'left' | 'right'): boolean {
    if (this.activeLayer !== 'elevation') return false;
    const sign = button === 'left' ? 1 : -1;
    return this.applyElevationBrushCells(wx, wy, true, (z, factor) => z + sign * this.elevationPeakDelta * factor);
  }

  /**
   * 標高層: ブラシ範囲の標高を一律に増減する
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @param deltaZ 増減量 (m)
   * @returns 適用した場合は true
   */
  adjustElevationInBrush(wx: number, wy: number, deltaZ: number): boolean {
    if (this.activeLayer !== 'elevation') return false;
    return this.applyElevationBrushCells(wx, wy, false, (z) => z + deltaZ);
  }

  /**
   * 標高ブラシ範囲内のセル標高を一括更新する共通ヘルパー
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @param clampRows 行数上限チェックを行うか
   * @param nextZ 更新後標高を算出する関数
   * @returns 適用した場合は true
   */
  private applyElevationBrushCells(
    wx: number,
    wy: number,
    clampRows: boolean,
    nextZ: (z: number, factor: number) => number,
  ): boolean {
    const proj = this.store.getProject();
    const cols = proj.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const rows = proj.spec.chunksY * TERRAIN_CELLS_PER_CHUNK;
    const prevCells = proj.terrainCells.map((c) => ({ ...c }));
    const nextCells = proj.terrainCells.map((c, idx) => {
      const rx = idx % cols;
      const ry = Math.floor(idx / cols);
      if (clampRows && ry >= rows) return c;
      const cx = (rx + 0.5) * TERRAIN_CELL_METERS;
      const cy = (ry + 0.5) * TERRAIN_CELL_METERS;
      const factor = this.computeBrushFactor(cx, cy, wx, wy);
      if (factor <= 0) return c;
      return { ...c, z: Number(nextZ(c.z, factor).toFixed(2)) };
    });
    this.applyOrTransient(replaceFieldsCommand({ terrainCells: prevCells }, { terrainCells: nextCells }));
    return true;
  }

  /**
   * 指定座標を含む地形セルの標高（範囲外はクランプ）
   * @param wx ワールド X
   * @param wy ワールド Y
   * @returns 標高 (m)
   */
  getTerrainCellZAtWorld(wx: number, wy: number): number {
    const p = this.store.getProject();
    const cols = p.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const rx = Math.max(0, Math.min(cols - 1, Math.floor(wx / TERRAIN_CELL_METERS)));
    const ry = Math.max(
      0,
      Math.min(p.spec.chunksY * TERRAIN_CELLS_PER_CHUNK - 1, Math.floor(wy / TERRAIN_CELL_METERS)),
    );
    return p.terrainCells[ry * cols + rx]?.z ?? 0;
  }

  /**
   * マップのチャンク数を 1〜16 の範囲で変更する（既存の地形は左上基準で保持し、拡張部は平坦な斜面セル）
   * @param nextChunksX 新しい X 方向チャンク数
   * @param nextChunksY 新しい Y 方向チャンク数
   */
  resizeMap(nextChunksX: number, nextChunksY: number): void {
    const cx = Math.max(1, Math.min(16, Math.round(nextChunksX)));
    const cy = Math.max(1, Math.min(16, Math.round(nextChunksY)));
    const proj = this.store.getProject();
    if (proj.spec.chunksX === cx && proj.spec.chunksY === cy) return;

    const oldCols = proj.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const oldRows = proj.spec.chunksY * TERRAIN_CELLS_PER_CHUNK;
    const newCols = cx * TERRAIN_CELLS_PER_CHUNK;
    const newRows = cy * TERRAIN_CELLS_PER_CHUNK;

    const nextCells = Array.from({ length: newCols * newRows }, (_, idx) => {
      const rx = idx % newCols;
      const ry = Math.floor(idx / newCols);
      const prev = rx < oldCols && ry < oldRows ? proj.terrainCells[ry * oldCols + rx] : undefined;
      return prev ? { ...prev } : { z: 0, slopeNorth: true, slopeEast: true, slopeSouth: true, slopeWest: true };
    });

    const prevSpec = structuredClone(proj.spec);
    this.store.applyCommand(
      replaceFieldsCommand(
        { spec: prevSpec, terrainCells: proj.terrainCells.map((c) => ({ ...c })) },
        { spec: { ...prevSpec, chunksX: cx, chunksY: cy }, terrainCells: nextCells },
      ),
    );
  }

  /**
   * メタ情報 (spec) を更新する（chunksX/Y が変わった場合は地形セルもリサイズする）
   * @param patch 更新する spec フィールド
   */
  updateMetaSpec(patch: Partial<MapSpecMeta>): void {
    const proj = this.store.getProject();
    const nextChunksX =
      patch.chunksX !== undefined ? Math.max(1, Math.min(16, Math.round(patch.chunksX))) : proj.spec.chunksX;
    const nextChunksY =
      patch.chunksY !== undefined ? Math.max(1, Math.min(16, Math.round(patch.chunksY))) : proj.spec.chunksY;
    if (nextChunksX !== proj.spec.chunksX || nextChunksY !== proj.spec.chunksY) {
      this.resizeMap(nextChunksX, nextChunksY);
    }
    const latest = this.store.getProject();
    const prevSpec = structuredClone(latest.spec);
    const nextSpec: MapSpecMeta = {
      ...prevSpec,
      ...patch,
      chunksX: nextChunksX,
      chunksY: nextChunksY,
    };
    this.store.applyCommand(
      replaceFieldsCommand({ spec: prevSpec, id: latest.id }, { spec: nextSpec, id: nextSpec.id ?? latest.id }),
    );
  }
}
