import { type LaneNetwork, type LanePath, lanePointAt } from '../../../src/domain/road/laneNetwork';
import type { VehicleActor, WorldState } from '../../../src/game-app/game/WorldState';
import { crossRoads, makeRoadGraphWorld } from '../world/roadGraphWorld';

/** 前方車両の情報（LaneDriver 内部の AheadVehicle と同じ形） */
export interface Ahead {
  gap: number;
  speed: number;
  unmanned: boolean;
}

/** テストから呼ぶ LaneDriver の内部メソッド */
export interface LaneDriverInternals {
  setSortedVehicles(vehicles: readonly VehicleActor[] | null): void;
  drive(v: VehicleActor, maxSpd: number, dt: number): boolean;
  measureAheadGap(o: VehicleActor, path: LanePath, next: LanePath | undefined, s: number, myHalf: number): number;
  isVehicleBlockingLane(lane: LanePath, s: number, other: VehicleActor): boolean;
  isLaneClear(v: VehicleActor, lane: LanePath): boolean;
  findVehicleAhead(v: VehicleActor, net: LaneNetwork, path: LanePath, s: number): Ahead | null;
  findClosureAhead(v: VehicleActor, path: LanePath, s: number): Ahead | null;
  findMovingVehicleAhead(v: VehicleActor, net: LaneNetwork, path: LanePath, s: number): Ahead | null;
  targetSpeed(
    v: VehicleActor,
    net: LaneNetwork,
    path: LanePath,
    s: number,
    maxSpd: number,
    ahead: Ahead | null,
    dt: number,
  ): number;
  stopLineSpeed(v: VehicleActor, net: LaneNetwork, path: LanePath, s: number, dt: number): number;
  trackBlocked(v: VehicleActor, speed: number, ahead: Ahead | null, dt: number): void;
  resolveDesiredLaneIndex(v: VehicleActor, path: LanePath, s: number, maxSpd: number, ahead: Ahead | null): number;
  selectLane(
    v: VehicleActor,
    net: LaneNetwork,
    path: LanePath,
    s: number,
    maxSpd: number,
  ): { path: LanePath; s: number; laneChanged: boolean; ahead?: Ahead | null };
  sceneDistances(v: VehicleActor, net: LaneNetwork, x: number, y: number): object;
  decideRoute(v: VehicleActor, net: LaneNetwork, path: LanePath): void;
  pickNext(v: VehicleActor, path: LanePath): string | null;
  pointAhead(v: VehicleActor, net: LaneNetwork, path: LanePath, s: number): { x: number; y: number };
}

/**
 * ワールドの交通マネージャーが持つ LaneDriver を内部メソッドの型で取り出す
 * @param world ワールド
 * @returns LaneDriver
 */
export function laneDriverOf(world: WorldState): LaneDriverInternals {
  return (world.npcManager.trafficManager as unknown as { laneDriver: LaneDriverInternals }).laneDriver;
}

/**
 * 経路 ID から経路を取り出す（無ければ例外）
 * @param net 車線ネットワーク
 * @param id 経路 ID
 * @returns 経路
 */
export function pathById(net: LaneNetwork, id: string): LanePath {
  const p = net.paths.get(id);
  if (!p) throw new Error(`経路 ${id} がありません`);
  return p;
}

/**
 * 十字路の道路ワールドと車線・内部メソッドへの参照をまとめて作る
 * @param signal 交差点に信号を置くか
 * @returns ワールド・車線ネットワーク・西の枝から交差点へ向かう東向き車線（0 番・1 番）・LaneDriver
 */
export function setupCrossLanes(signal: boolean) {
  const { world } = makeRoadGraphWorld(crossRoads(signal));
  const net = world.laneNetwork;
  if (!net) throw new Error('車線ネットワークがありません');
  return { world, net, lane0: pathById(net, 'eW>J#0'), lane1: pathById(net, 'eW>J#1'), driver: laneDriverOf(world) };
}

/**
 * 2 点を結ぶ直線の経路を作る（座標を 2 進数で正確に表せる値にすると、弧長・距離の計算が丸めなしで境界値を再現できる）
 * @param id 経路 ID
 * @param from 始点
 * @param to 終点
 * @param extra 上書きする項目（次の経路・停止線・隣の車線など）
 * @returns 経路
 */
export function straightLane(
  id: string,
  from: [number, number],
  to: [number, number],
  extra: Partial<LanePath> = {},
): LanePath {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return {
    id,
    kind: 'lane',
    edgeId: null,
    nodeId: null,
    fromNodeId: null,
    toNodeId: null,
    laneIndex: 0,
    laneCount: 1,
    points: [from, to],
    cum: [0, length],
    length,
    next: [],
    stopS: null,
    turn: 'straight',
    leftId: null,
    rightId: null,
    ...extra,
  };
}

/**
 * 指定座標に止まった全長 5m の NPC 車両（luxury_minivan）を置き、車線を走り始める状態にする
 * （半長 2.5m は 2 進数で正確に表せるため、車間の境界値を丸めなしで作れる）
 * @param world ワールド
 * @param x X 座標
 * @param y Y 座標
 * @param laneId 走っている経路 ID
 * @returns 車両
 */
export function vanAt(world: WorldState, x: number, y: number, laneId: string | null = null): VehicleActor {
  const v = world.npcManager.spawnNpcVehicle('luxury_minivan', x, y, 0);
  v.x = x;
  v.y = y;
  v.vx = 0;
  v.vy = 0;
  if (v.aiDriver) {
    v.aiDriver.preferRightLane = false;
    v.aiDriver.laneId = laneId;
    v.aiDriver.laneNextId = null;
    v.aiDriver.laneRouteEdgeId = null;
  }
  return v;
}

/**
 * 経路上の弧長 s の位置（横へ lateral ずらす。正 = 進行方向の右）に止まった NPC 車両を置く
 * @param world ワールド
 * @param path 経路
 * @param s 弧長
 * @param lateral 横ずれ [m]
 * @param category 車種
 * @returns 車両
 */
export function carAt(
  world: WorldState,
  path: LanePath,
  s: number,
  lateral = 0,
  category: VehicleActor['category'] = 'taxi',
): VehicleActor {
  const p = lanePointAt(path, s);
  const x = p.x - Math.sin(p.heading) * lateral;
  const y = p.y + Math.cos(p.heading) * lateral;
  const v = world.npcManager.spawnNpcVehicle(category, x, y, p.heading);
  v.x = x;
  v.y = y;
  v.vx = 0;
  v.vy = 0;
  return v;
}
