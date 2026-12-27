import { isNearLaneBounds, type LaneNetwork, type LanePath, projectOnLane } from '../../../domain/road/laneNetwork';
import { MinScoreHeap } from '../systems/BotPathfinder';

/** 現場からこの距離までの車線は、対向側も含めて到着先とみなす [m] */
const SCENE_REACH = 12;
/** 最寄りの車線が遠いときに、最寄りからこの距離までを到着先に含める [m] */
const SCENE_NEAREST_SLACK = 4;
/** 隣の車線へ移る手間を道のりに換算した長さ [m] */
const LANE_CHANGE_COST = 5;

/** 現場までの道のりを逆向きに求める途中の状態 */
interface SceneSearch {
  paths: LanePath[];
  indexOf: Map<string, number>;
  costs: Float64Array;
  heap: MinScoreHeap;
}

/**
 * 経路の始点から現場までの道のりを、より短ければ更新する。
 * @param search 探索の状態
 * @param id 経路 ID
 * @param cost 道のり [m]
 */
function relax(search: SceneSearch, id: string | null, cost: number): void {
  const index = id === null ? undefined : search.indexOf.get(id);
  if (index === undefined || cost >= search.costs[index]) return;
  search.costs[index] = cost;
  search.heap.push(index, cost);
}

/**
 * 現場の近くの車線を到着先として登録する。
 * @param search 探索の状態
 * @param net 車線ネットワーク
 * @param x 現場 X
 * @param y 現場 Y
 */
function seedSceneLanes(search: SceneSearch, net: LaneNetwork, x: number, y: number): void {
  const nearest = net.nearestLane(x, y);
  const reach = Math.max(SCENE_REACH, (nearest?.dist ?? 0) + SCENE_NEAREST_SLACK);
  for (const path of search.paths) {
    if (path.kind !== 'lane' || path.lifts || !isNearLaneBounds(path, x, y, reach)) continue;
    const at = projectOnLane(path, x, y);
    if (at.dist <= reach) relax(search, path.id, at.s);
  }
}

/**
 * 各経路へ入ってくる経路の一覧を作る。
 * @param paths 経路の一覧
 * @returns 経路 ID → その経路へ進める経路
 */
function collectIncoming(paths: readonly LanePath[]): Map<string, LanePath[]> {
  const incoming = new Map<string, LanePath[]>();
  for (const path of paths) {
    for (const id of path.next) {
      const list = incoming.get(id);
      if (list) list.push(path);
      else incoming.set(id, [path]);
    }
  }
  return incoming;
}

/**
 * 車線網のすべての経路について、始点から現場までの道のりを求める（現場から逆向きに広げる）。
 * 緊急車両が交差点ごとに現場へ近づく枝を選ぶため、出動ごとに 1 回だけ計算する（npc_vehicle_ai.md §4.2）。
 * @param net 車線ネットワーク
 * @param x 現場 X
 * @param y 現場 Y
 * @returns 経路 ID → 道のり [m]（現場へ着けない経路は含まない）
 */
export function distancesToScene(net: LaneNetwork, x: number, y: number): Map<string, number> {
  const paths = [...net.paths.values()];
  const indexOf = new Map(paths.map((path, i) => [path.id, i]));
  const costs = new Float64Array(paths.length).fill(Infinity);
  const search: SceneSearch = { paths, indexOf, costs, heap: new MinScoreHeap() };
  const incoming = collectIncoming(paths);
  seedSceneLanes(search, net, x, y);
  const result = new Map<string, number>();
  while (!search.heap.isEmpty) {
    const index = search.heap.pop();
    const path = paths[index];
    if (result.has(path.id)) continue;
    const cost = costs[index];
    result.set(path.id, cost);
    for (const from of incoming.get(path.id) ?? []) relax(search, from.id, cost + from.length);
    relax(search, path.leftId, cost + LANE_CHANGE_COST);
    relax(search, path.rightId, cost + LANE_CHANGE_COST);
  }
  return result;
}
