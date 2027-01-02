import {
  isNearLaneBounds,
  type LaneNetwork,
  type LanePath,
  projectOnLane,
} from '../../../../../domain/road/laneNetwork';
import { MinScoreHeap } from '../../../systems/bot/BotPathfinder';

/** 現場からこの距離までの車線は、対向側も含めて到着先とみなす [m] */
const SCENE_REACH = 12;
/** 最寄りの車線が遠いときに、最寄りからこの距離までを到着先に含める [m] */
const SCENE_NEAREST_SLACK = 4;
/** 隣の車線へ移る手間を道のりに換算した長さ [m] */
const LANE_CHANGE_COST = 5;

/** 車線網の経路を番号で引けるようにした索引（車線網は作った後に変わらないので、1 度だけ作る） */
interface LaneGraph {
  readonly paths: readonly LanePath[];
  readonly indexOf: ReadonlyMap<string, number>;
  /** 経路ごとの、その経路へ進める経路の番号 */
  readonly incoming: ReadonlyArray<readonly number[]>;
}

/** 進入してくる経路が無い経路で共有する空の一覧 */
const NO_INCOMING: readonly number[] = [];

const graphs = new WeakMap<LaneNetwork, LaneGraph>();

/** 探索の待ち行列（使い終わると空になるので、すべての探索で使い回す） */
const heap = new MinScoreHeap();

/** 各経路の始点から現場までの道のり */
export class SceneDistances {
  /**
   * @param indexOf 経路 ID → 番号
   * @param costs 番号ごとの道のり [m]
   */
  constructor(
    private readonly indexOf: ReadonlyMap<string, number>,
    private readonly costs: Float64Array,
  ) {}

  /**
   * 経路の始点から現場までの道のりを返す
   * @param id 経路 ID
   * @returns 道のり [m]（現場へ着けない経路・車線網に無い経路は Infinity）
   */
  get(id: string): number {
    const index = this.indexOf.get(id);
    return index === undefined ? Infinity : this.costs[index];
  }
}

/**
 * 経路の始点から現場までの道のりを、より短ければ更新する。
 * @param costs 番号ごとの道のり [m]（書き換える）
 * @param index 経路の番号（車線網に無ければ undefined）
 * @param cost 道のり [m]
 */
function relax(costs: Float64Array, index: number | undefined, cost: number): void {
  if (index === undefined || cost >= costs[index]) return;
  costs[index] = cost;
  heap.push(index, cost);
}

/**
 * 現場の近くの車線を到着先として登録する。
 * @param paths 経路の一覧
 * @param costs 番号ごとの道のり [m]（書き換える）
 * @param net 車線ネットワーク
 * @param x 現場 X
 * @param y 現場 Y
 */
function seedSceneLanes(paths: readonly LanePath[], costs: Float64Array, net: LaneNetwork, x: number, y: number): void {
  const nearest = net.nearestLane(x, y);
  const reach = Math.max(SCENE_REACH, (nearest?.dist ?? 0) + SCENE_NEAREST_SLACK);
  for (let index = 0; index < paths.length; index++) {
    const path = paths[index];
    if (path.kind !== 'lane' || path.lifts || !isNearLaneBounds(path, x, y, reach)) continue;
    const at = projectOnLane(path, x, y);
    if (at.dist <= reach) relax(costs, index, at.s);
  }
}

/**
 * 車線網の索引を返す（車線網ごとに 1 度だけ作る）。
 * @param net 車線ネットワーク
 * @returns 索引
 */
function laneGraphOf(net: LaneNetwork): LaneGraph {
  const known = graphs.get(net);
  if (known) return known;
  const paths = [...net.paths.values()];
  const indexOf = new Map(paths.map((path, i) => [path.id, i]));
  const incoming: number[][] = [];
  for (const [from, path] of paths.entries()) {
    for (const id of path.next) {
      const to = indexOf.get(id);
      if (to !== undefined) (incoming[to] ??= []).push(from);
    }
  }
  const graph = { paths, indexOf, incoming };
  graphs.set(net, graph);
  return graph;
}

/**
 * 車線網のすべての経路について、始点から現場までの道のりを求める（現場から逆向きに広げる）。
 * 緊急車両が交差点ごとに現場へ近づく枝を選ぶため、出動ごとに 1 回だけ計算する（npc_vehicle_ai.md §4.2）。
 * @param net 車線ネットワーク
 * @param x 現場 X
 * @param y 現場 Y
 * @returns 経路ごとの道のり
 */
export function distancesToScene(net: LaneNetwork, x: number, y: number): SceneDistances {
  const { paths, indexOf, incoming } = laneGraphOf(net);
  const costs = new Float64Array(paths.length).fill(Infinity);
  heap.clear();
  seedSceneLanes(paths, costs, net, x, y);
  while (!heap.isEmpty) {
    const index = heap.pop();
    const { leftId, rightId } = paths[index];
    const cost = costs[index];
    for (const from of incoming[index] ?? NO_INCOMING) relax(costs, from, cost + paths[from].length);
    if (leftId) relax(costs, indexOf.get(leftId), cost + LANE_CHANGE_COST);
    if (rightId) relax(costs, indexOf.get(rightId), cost + LANE_CHANGE_COST);
  }
  return new SceneDistances(indexOf, costs);
}
