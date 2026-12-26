import {
  collectRailSharpAngleWarnings,
  collectRoadWarnings,
  getProjectTerrainSurface,
  RAIL_MIN_INTERIOR_ANGLE_DEG,
  roadWarningSeverity,
} from '../domain/index';
import { isRailEdge } from '../domain/rail/railEdge';
import { BARRIER_NOT_CLOSED, findOpenBarrierNodes } from '../domain/road/barrierZones';
import {
  CHUNK_METERS,
  type EdgeElevationMode,
  type EdgeGeometryKind,
  type MapEdge,
  type MapProject,
  type RoadProfileId,
} from '../domain/schema/mapSchema';

/** 線の描画方式（直線 / 曲線コネクタ） */
export type ConnectorType = EdgeGeometryKind;

/** 新規配置時の線の太さ（最小サイズ固定。変更は配置後に右パネルで行う） */
export const NEW_EDGE_ROAD_PROFILE: RoadProfileId = 'R1_2L';
/** 新規配置時の標高モード（地上・タイル標高に追随で固定） */
export const NEW_EDGE_ELEVATION_MODE: EdgeElevationMode = 'ground';
/** 配置中に接続候補としてホバーした既存線・ノードの色 */
export const HOVER_COLOR = '#f472b6';

export const CONNECTOR_LABELS: Record<ConnectorType, string> = {
  line: '直線コネクタ',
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

/** グラフ操作点ハンドル（実操作点 or 隣接点間の半透明仮想操作点） */
export interface EdgeHandle {
  x: number;
  y: number;
  isVirtual: boolean;
  /** 実操作点なら controlPoints の配列インデックス、仮想操作点なら挿入位置インデックス */
  index: number;
}

/**
 * マップ中央のワールド座標（ファイル読込後のカメラ注視点）
 * @param p spec を持つプロジェクト
 * @param p.spec チャンク数を含むメタ情報
 * @param p.spec.chunksX X 方向チャンク数
 * @param p.spec.chunksY Y 方向チャンク数
 * @returns マップ中央
 */
export function computeMapCenter(p: { spec: { chunksX: number; chunksY: number } }): Point {
  return { x: (p.spec.chunksX * CHUNK_METERS) / 2, y: (p.spec.chunksY * CHUNK_METERS) / 2 };
}

/**
 * 処理名: コネクタ既定制御点
 *
 * 処理概要:
 * 直線は制御点なし、曲線は中点から法線 (-dy, dx) 方向へ線長の 25% ずらした点を返す
 *
 * 実装理由:
 * 新規配置と右パネルでの描画方式変更で同じ既定形状を使うため
 * @param type 描画方式
 * @param a 始点
 * @param b 終点
 * @returns 制御点
 */
export function defaultConnectorControlPoints(type: ConnectorType, a: Point, b: Point): Array<[number, number]> {
  if (type === 'spline') {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    return [[Math.round((a.x + b.x) / 2 - dy * 0.25), Math.round((a.y + b.y) / 2 + dx * 0.25)]];
  }
  return [];
}

/** 操作点の形（直線: 丸 / 曲線: ひし形） */
export type HandleShape = 'circle' | 'diamond';

/**
 * 操作点の形
 * @param edge エッジ
 * @returns 曲線はひし形、直線は丸
 */
export function edgeHandleShape(edge: MapEdge): HandleShape {
  return edge.geometryType === 'spline' ? 'diamond' : 'circle';
}

/**
 * 処理名: エッジの全操作点（実操作点＋半透明中間操作点）列挙
 *
 * 処理概要:
 * 実操作点 controlPoints[0..n-1] と、始点・各実操作点・終点の隣接ペア間の中点（仮想操作点）を返す
 *
 * 実装理由:
 * 直線・曲線ともに既存操作点の間へ半透明の操作点を表示し、ドラッグで実操作点として挿入・複数点変形できるようにするため
 * @param edge エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @returns 実操作点と仮想操作点の配列
 */
export function edgeHandles(edge: MapEdge, a: Point, b: Point): EdgeHandle[] {
  const points = edge.controlPoints.map(([x, y]) => ({ x, y }));
  const ends = [...points, b];
  return [
    ...points.map((p, index) => ({ ...p, isVirtual: false, index })),
    ...[a, ...points].map((p, index) => {
      const next = ends[index];
      return { x: (p.x + next.x) * 0.5, y: (p.y + next.y) * 0.5, isVirtual: true, index };
    }),
  ];
}

/**
 * 処理名: 静的検証の指摘収集
 *
 * 処理概要:
 * 未接続ノード・囲われていない立入禁止の柵・道路生成警告（地形がある場合は崖スロープ化を含む）を列挙し、エッジ・ノードを指す警告には選択対象を付ける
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
  for (const { id, x, y } of findOpenBarrierNodes(p.nodes, p.edges)) {
    issues.push({
      severity: 'error',
      code: BARRIER_NOT_CLOSED,
      msg: `立入禁止の柵が囲われていません。端をつないで輪にしてください: ${id}`,
      x,
      y,
      target: { kind: 'node', id },
    });
  }
  const surface = p.terrainCells.length > 0 ? getProjectTerrainSurface(p) : undefined;
  for (const w of collectRoadWarnings(p.nodes, p.edges, surface)) {
    issues.push({
      severity: roadWarningSeverity(w.code),
      code: w.code,
      msg: `道路警告: ${w.code}`,
      x: w.x,
      y: w.y,
      target: warningTarget(w),
    });
  }
  for (const rw of collectRailSharpAngleWarnings(p.nodes, p.edges)) {
    issues.push({
      severity: 'error',
      code: rw.code,
      msg: `鉄道カーブ角が急すぎます (${Math.round(rw.angleDeg)}° < ${RAIL_MIN_INTERIOR_ANGLE_DEG}°): ${rw.nodeId}`,
      x: rw.x,
      y: rw.y,
      target: { kind: 'node', id: rw.nodeId },
    });
  }
  const railNodeIds = new Set(p.edges.filter((e) => isRailEdge(e)).flatMap((e) => [e.from, e.to]));
  for (const n of p.nodes) {
    if (railNodeIds.has(n.id) && n.override !== undefined && n.override !== 'none') {
      issues.push({
        severity: 'warning',
        code: 'RAIL_JUNCTION_NOT_NONE',
        msg: `鉄道ノードの交差点は「なし（接続・分岐点）」のみです: ${n.id}`,
        x: n.x,
        y: n.y,
        target: { kind: 'node', id: n.id },
      });
    }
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
