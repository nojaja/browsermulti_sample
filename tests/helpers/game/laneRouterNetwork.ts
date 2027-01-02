import { type LaneHit, type LaneNetwork, type LanePath, projectOnLane } from '../../../src/domain/road/laneNetwork';
import { findLaneGraphPath, type LaneBounds } from '../../../src/game-app/game/systems/bot/BotLaneRouter';

/** 平面の座標 */
export type Point = [number, number];

/**
 * 折れ線の車線を作る
 * @param id 経路 ID
 * @param points 中心線の点
 * @param next 次に進める経路 ID
 * @param extra 上書きする項目
 * @returns 車線
 */
export function lane(id: string, points: Point[], next: string[] = [], extra: Partial<LanePath> = {}): LanePath {
  const cum = [0];
  for (let i = 1; i < points.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  return {
    id,
    kind: 'lane',
    edgeId: id,
    nodeId: null,
    fromNodeId: null,
    toNodeId: null,
    laneIndex: 0,
    laneCount: 1,
    points,
    cum,
    length: cum[cum.length - 1],
    next,
    stopS: null,
    turn: 'straight',
    leftId: null,
    rightId: null,
    ...extra,
  };
}

/** nearestLane の呼び出し引数 */
export type NearestCall = [number, number, number | undefined, boolean | undefined];

/**
 * 車線の配列から、最寄り検索だけを持つ車線ネットワークを作る
 * @param lanes 車線
 * @param calls 最寄り検索の引数の記録先
 * @returns 車線ネットワーク
 */
export function network(lanes: LanePath[], calls: NearestCall[] = []): LaneNetwork {
  /**
   * 向きが 90 度以内の車線から最寄りを選ぶ
   * @param x X 座標
   * @param y Y 座標
   * @param heading 向き
   * @param connectors 接続路も含めるか
   * @returns 最寄り点
   */
  const nearestLane = (x: number, y: number, heading?: number, connectors?: boolean): LaneHit | null => {
    calls.push([x, y, heading, connectors]);
    const hits = lanes
      .filter(({ points: [a, b] }) => {
        return heading === undefined || Math.cos(Math.atan2(b[1] - a[1], b[0] - a[0]) - heading) > 1e-9;
      })
      .map((path) => ({ path, ...projectOnLane(path, x, y) }));
    return hits.sort((a, b) => a.dist - b.dist)[0] ?? null;
  };
  const paths = new Map(lanes.map((l) => [l.id, l]));
  return { paths, nearestLane, crosswalks: [], nodes: new Map() } as unknown as LaneNetwork;
}

/** 経路探索の条件 */
export interface Trip {
  from: Point;
  heading?: number;
  to: Point;
  bounds?: LaneBounds;
  freeTurns?: boolean;
}

/**
 * 経路を探し、点の組の配列で返す
 * @param net 車線ネットワーク
 * @param trip 探索の条件
 * @returns 通過点（経路が無ければ null）
 */
export function route(net: LaneNetwork, trip: Trip): Point[] | null {
  const { from, to, heading = 0, bounds, freeTurns } = trip;
  const found = findLaneGraphPath(net, from[0], from[1], heading, to[0], to[1], bounds, { freeTurns });
  return found && found.map((p) => [Math.round(p.x * 1e6) / 1e6, Math.round(p.y * 1e6) / 1e6]);
}
