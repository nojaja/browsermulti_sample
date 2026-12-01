import { buildRoadNetworkGeometry, getProjectTerrainSurface, roadWarningSeverity } from '../domain/index';
import {
  CHUNK_METERS,
  type EdgeElevationMode,
  type EdgeGeometryKind,
  type MapEdge,
  type MapNode,
  type MapProject,
  type RoadProfileId,
} from '../domain/schema/mapSchema';

/** 線の描画方式（直線 / カギ線 / 曲線コネクタ） */
export type ConnectorType = EdgeGeometryKind;

/** 新規配置時の線の太さ（最小サイズ固定。変更は配置後に右パネルで行う） */
export const NEW_EDGE_ROAD_PROFILE: RoadProfileId = 'R1_2L';
/** 新規配置時の標高モード（地上・タイル標高に追随で固定） */
export const NEW_EDGE_ELEVATION_MODE: EdgeElevationMode = 'ground';
/** 配置中に接続候補としてホバーした既存線・ノードの色 */
export const HOVER_COLOR = '#f472b6';

export const CONNECTOR_LABELS: Record<ConnectorType, string> = {
  line: '直線コネクタ',
  orthogonal: 'カギ線コネクタ',
  spline: '曲線コネクタ',
};

/** グラフ要素の参照 */
export interface GraphItemRef {
  kind: 'node' | 'edge';
  id: string;
}

/** 配置中にカーソルが当たっている既存のノード・線（x, y は接続位置） */
export type GraphHoverTarget = GraphItemRef & { x: number; y: number };

/** 静的検証の指摘 */
export interface LinterIssue {
  severity: string;
  code: string;
  msg: string;
  x: number;
  y: number;
  /** クリック時に選択する要素（特定できない場合は無し） */
  target?: GraphItemRef;
}

type Point = { x: number; y: number };

/**
 * マップ中央のワールド座標（ファイル読込後のカメラ注視点）
 * @param p チャンク数を持つプロジェクト
 * @param p.chunksX X 方向チャンク数
 * @param p.chunksY Y 方向チャンク数
 * @returns マップ中央
 */
export function computeMapCenter(p: { chunksX: number; chunksY: number }): Point {
  return { x: (p.chunksX * CHUNK_METERS) / 2, y: (p.chunksY * CHUNK_METERS) / 2 };
}

/** カギ線クランクの向き（hvh: 水平→垂直→水平 / vhv: 垂直→水平→垂直） */
export type CrankAxis = 'hvh' | 'vhv';

/**
 * 処理名: クランクの制御点
 * @param axis クランクの向き
 * @param a 始点
 * @param b 終点
 * @param ratio 中間区間の位置（始点 0〜終点 1 の比率）
 * @returns 折れ点 2 つ
 */
function crankPoints(axis: CrankAxis, a: Point, b: Point, ratio: number): Array<[number, number]> {
  if (axis === 'hvh') {
    const mx = Math.round(a.x + (b.x - a.x) * ratio);
    return [
      [mx, a.y],
      [mx, b.y],
    ];
  }
  const my = Math.round(a.y + (b.y - a.y) * ratio);
  return [
    [a.x, my],
    [b.x, my],
  ];
}

/**
 * 既定のクランクの向き（長い軸の方向から折れ始める）
 * @param a 始点
 * @param b 終点
 * @returns クランクの向き
 */
function defaultCrankAxis(a: Point, b: Point): CrankAxis {
  return Math.abs(b.x - a.x) >= Math.abs(b.y - a.y) ? 'hvh' : 'vhv';
}

/**
 * 処理名: クランクの向き判定
 * @param controlPoints カギ線の制御点
 * @param a 始点
 * @param b 終点
 * @returns 折れ点 2 つのクランクならその向き、それ以外（旧形式の折れ線など）は null
 */
export function crankAxisOf(controlPoints: Array<[number, number]>, a: Point, b: Point): CrankAxis | null {
  if (controlPoints.length !== 2) return null;
  const [p, q] = controlPoints;
  if (p[0] === q[0] && p[1] === a.y && q[1] === b.y) return 'hvh';
  if (p[1] === q[1] && p[0] === a.x && q[0] === b.x) return 'vhv';
  return null;
}

/**
 * 処理名: コネクタ既定制御点
 *
 * 処理概要:
 * 直線は制御点なし、カギ線は長い軸の方向から折れ始める折れ点 2 つのクランク（中間区間は始終点の中央）、
 * 曲線は中点から法線 (-dy, dx) 方向へ線長の 25% ずらした点を返す
 *
 * 実装理由:
 * 新規配置と右パネルでの描画方式変更で同じ既定形状を使うため（カギ線は Google スライドのカギ線コネクタに準拠）
 * @param type 描画方式
 * @param a 始点
 * @param b 終点
 * @returns 制御点
 */
export function defaultConnectorControlPoints(type: ConnectorType, a: Point, b: Point): Array<[number, number]> {
  if (type === 'orthogonal') return crankPoints(defaultCrankAxis(a, b), a, b, 0.5);
  if (type === 'spline') {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    return [[Math.round((a.x + b.x) / 2 - dy * 0.25), Math.round((a.y + b.y) / 2 + dx * 0.25)]];
  }
  return [];
}

/**
 * 処理名: カギ線の折れ点再計算
 *
 * 処理概要:
 * クランクの向きと中間区間の位置の比率を保ったまま、移動後の端点から折れ点 2 つを求め直す
 *
 * 実装理由:
 * 端点ノードを移動してもカギ線の直角（クランク形状）を維持するため。クランクでない旧形式の折れ線は変更しない
 * @param controlPoints 移動前の制御点
 * @param prevA 移動前の始点
 * @param prevB 移動前の終点
 * @param a 移動後の始点
 * @param b 移動後の終点
 * @returns 移動後の制御点
 */
export function refitOrthogonalControlPoints(
  controlPoints: Array<[number, number]>,
  prevA: Point,
  prevB: Point,
  a: Point,
  b: Point,
): Array<[number, number]> {
  const axis = crankAxisOf(controlPoints, prevA, prevB);
  if (!axis) return controlPoints;
  const [from, to, mid] =
    axis === 'hvh' ? [prevA.x, prevB.x, controlPoints[0][0]] : [prevA.y, prevB.y, controlPoints[0][1]];
  const ratio = to !== from ? (mid - from) / (to - from) : 0.5;
  return crankPoints(axis, a, b, ratio);
}

/**
 * 処理名: カギ線操作点のドラッグ
 * @param controlPoints 現在の制御点
 * @param a 始点
 * @param b 終点
 * @param wx カーソル X
 * @param wy カーソル Y
 * @returns 中間区間をカーソル位置へ平行移動した制御点（クランクでなければ既定の向きで作り直す）
 */
export function moveCrankHandle(
  controlPoints: Array<[number, number]>,
  a: Point,
  b: Point,
  wx: number,
  wy: number,
): Array<[number, number]> {
  const axis = crankAxisOf(controlPoints, a, b) ?? defaultCrankAxis(a, b);
  const [from, to, cur] = axis === 'hvh' ? [a.x, b.x, wx] : [a.y, b.y, wy];
  const ratio = to !== from ? (Math.round(cur) - from) / (to - from) : 0.5;
  return crankPoints(axis, a, b, ratio);
}

/** 操作点の形（直線: 丸 / カギ線: 四角 / 曲線: ひし形） */
export type HandleShape = 'circle' | 'square' | 'diamond';

/**
 * 操作点の形
 * @param edge エッジ
 * @returns カギ線は四角、曲線はひし形、それ以外は丸
 */
export function edgeHandleShape(edge: MapEdge): HandleShape {
  if (edge.geometryType === 'orthogonal') return 'square';
  if (edge.geometryType === 'spline') return 'diamond';
  return 'circle';
}

/**
 * 処理名: 操作点ハンドル位置
 * @param edge エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @returns カギ線は中間区間の中点、spline は制御点、それ以外は中点
 */
export function edgeHandlePosition(edge: MapEdge, a: MapNode, b: MapNode): Point {
  const cps = edge.controlPoints;
  if (edge.geometryType === 'orthogonal' && cps.length === 2) {
    return { x: (cps[0][0] + cps[1][0]) / 2, y: (cps[0][1] + cps[1][1]) / 2 };
  }
  const ctrl = edge.geometryType !== 'line' ? cps[0] : undefined;
  return ctrl ? { x: ctrl[0], y: ctrl[1] } : { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
}

/**
 * 処理名: ノード移動に伴うカギ線の追従
 * @param prevNodes 移動前のノード
 * @param nodes 移動後のノード
 * @param edges エッジ
 * @returns 端点が動いたカギ線の折れ点を再計算したエッジ
 */
export function refitOrthogonalEdges(prevNodes: MapNode[], nodes: MapNode[], edges: MapEdge[]): MapEdge[] {
  const prevMap = new Map(prevNodes.map((n) => [n.id, n]));
  const nextMap = new Map(nodes.map((n) => [n.id, n]));
  return edges.map((e) => {
    if (e.geometryType !== 'orthogonal') return e;
    const [pa, pb, a, b] = [prevMap.get(e.from), prevMap.get(e.to), nextMap.get(e.from), nextMap.get(e.to)];
    if (!pa || !pb || !a || !b) return e;
    if (pa.x === a.x && pa.y === a.y && pb.x === b.x && pb.y === b.y) return e;
    return { ...e, controlPoints: refitOrthogonalControlPoints(e.controlPoints, pa, pb, a, b) };
  });
}

/**
 * 処理名: 静的検証の指摘収集
 *
 * 処理概要:
 * 未接続ノードと道路生成警告（地形がある場合は崖スロープ化を含む）を列挙し、エッジ・ノードを指す警告には選択対象を付ける
 *
 * 実装理由:
 * Linter パネルのクリックで該当要素を選択状態にするため
 * @param p プロジェクト
 * @returns 指摘一覧
 */
export function collectLinterIssues(p: MapProject): LinterIssue[] {
  const connected = new Set(p.edges.flatMap((e) => [e.from, e.to]));
  const issues: LinterIssue[] = p.nodes
    .filter((n) => !connected.has(n.id))
    .map((n) => ({
      severity: 'warning',
      code: 'DISCONNECTED_NODE',
      msg: `未接続ノード: ${n.id}`,
      x: n.x,
      y: n.y,
      target: { kind: 'node', id: n.id },
    }));
  const road =
    p.terrainCells.length > 0
      ? buildRoadNetworkGeometry(p.nodes, p.edges, p.terrainCells, p.chunksX, getProjectTerrainSurface(p))
      : buildRoadNetworkGeometry(p.nodes, p.edges);
  for (const w of road.warnings) {
    issues.push({
      severity: roadWarningSeverity(w.code),
      code: w.code,
      msg: `道路警告: ${w.code}`,
      x: w.x,
      y: w.y,
      target: warningTarget(w),
    });
  }
  return issues;
}

/**
 * 道路警告の選択対象（エッジを優先し、無ければノード）
 * @param w 道路警告
 * @param w.edgeId 警告対象のエッジ ID
 * @param w.nodeId 警告対象のノード ID
 * @returns 選択対象（特定できない場合は undefined）
 */
function warningTarget(w: { edgeId?: string; nodeId?: string }): GraphItemRef | undefined {
  if (w.edgeId) return { kind: 'edge', id: w.edgeId };
  if (w.nodeId) return { kind: 'node', id: w.nodeId };
  return undefined;
}
