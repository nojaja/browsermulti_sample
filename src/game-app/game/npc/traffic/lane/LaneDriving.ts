import { vectorLength } from '../../../../../domain/math/scalar';
import { findLowerBoundX } from '../../../../../domain/math/sortedSearch';
import { closureAheadStart, isLaneRangeClosed } from '../../../../../domain/road/constructionSites';
import {
  isNearLaneBounds,
  type LaneNetwork,
  type LanePath,
  lanePointAt,
  type LaneProjection,
  projectOnLane,
  projectOnLaneWithin,
} from '../../../../../domain/road/laneNetwork';
import type { TrafficLightZone } from '../../../../../map/MapData';
import { VEHICLES } from '../../../constants';
import type { VehicleCategory } from '../../../GameTypes';
import { aimFromRearAxle, REAR_AXLE_RATIO } from '../../../systems/vehicle/FrontWheelSteering';
import { isOtherLevel } from '../../../systems/vehicle/VehicleLevels';
import type { VehicleActor } from '../../../VehicleActor';
import type { IWorldState } from '../../../WorldTypes';
import { findTrafficLightAt, getTrafficLightState } from '../../RoadNavigation';
import { canUseExpressway, drivingNetwork, mergeYieldSpeed, nearestDrivingLane } from './ExpresswayDriving';
import { rightTurnYieldSpeed } from './RightTurnYield';
import { distancesToScene, type SceneDistances } from './SceneRoute';

/** {@link LaneDriver} がワールドに求めるもの（直接使う項目） */
export type LaneDrivingWorld = Pick<
  IWorldState,
  | 'elapsedSec'
  | 'expresswayLanes'
  | 'getGroundElevationAt'
  | 'laneClosures'
  | 'laneNetwork'
  | 'map'
  | 'trafficRandom'
  | 'vehicles'
>;

/**
 * 車線走行（v3 マップの通常交通。npc_vehicle_ai.md §7.2〜§7.5）
 * 左側通行の車線・接続路に沿って、追従点の先読みで操舵し、前の車・信号・停止線・曲がり角に合わせて速度を決める。
 */

/** 右車線（追い越し車線）を好む車両の割合（中確率） */
export const PREFER_RIGHT_LANE_PROBABILITY = 0.3;
/** 追従点の先読み距離の最小値 [m] と速度倍率 [s] */
const LOOKAHEAD_MIN = 4;
const LOOKAHEAD_PER_SPEED = 0.45;
/** これより車線から離れていたら車線を探し直す [m] */
const SNAP_MAX_DIST = 6;
/** 交差点の何 m 手前で進路を決め、曲がる方向の車線へ寄せるか */
const ROUTE_DECIDE_DIST = 40;
/** 高速道路で、分岐の何 m 手前から進路を決めて車線を寄せるか */
const EXPRESSWAY_ROUTE_DIST = 120;
/** 前の車を見る距離 [m]・車間 [m] */
const FOLLOW_SCAN = 14;
const FOLLOW_GAP = 2.5;
/** 前の車がこの割合より遅ければ追い越す */
const OVERTAKE_SPEED_RATIO = 0.6;
/** 無人の車両が止まっているとみなす速さ [m/s] */
const UNMANNED_STOPPED_SPEED = 0.2;
/** 追い越し後、右車線に留まる時間 [s] */
const OVERTAKE_HOLD_SEC = 2.5;
/** 停止線のこの手前では追い越しを始めない [m] */
const NO_OVERTAKE_BEFORE_STOP = 25;
/** 車線変更先の空きを確かめる範囲（後ろ・前）[m] */
const LANE_CHANGE_CLEAR_BEHIND = 8;
const LANE_CHANGE_CLEAR_AHEAD = 10;
/** 前の車が自車の経路（次の経路）上にいるとみなす経路からの距離 [m] */
const AHEAD_LANE_HIT_DIST = 1.8;
/** 車線変更先を塞いでいるとみなす経路からの距離 [m] */
const LANE_BLOCK_HIT_DIST = 2;
/** 車線変更の空きの範囲に含めてある、普通の車の半長 [m]（長い車両はこれを超えた分だけ範囲を広げる） */
const NORMAL_HALF_LENGTH = 2.3;
/** 車線変更先を塞ぐ車を探す範囲 [m] */
const LANE_CLEAR_SCAN = 25;
/** 工事で塞いだ区間へ車線変更しないよう、移る先の車線の前方を見る距離 [m] */
const CLOSURE_CLEAR_AHEAD = 30;
/** 曲がるときの速度（巡航速度の倍率・最低値 [m/s]） */
const TURN_SPEED_RATIO = 0.5;
const MIN_TURN_SPEED = 5;
/** 加速度・減速度 [m/s²] */
const ACCEL = 6;
/** 高速道路での加速度 [m/s²]（空気抵抗などの減衰に負けず巡航速度へ届く大きさ） */
const EXPRESSWAY_ACCEL = 14;
const DECEL = 9;
/** 停止線の手前の余裕 [m]・信号の無い停止線での一時停止 [s] */
const STOP_MARGIN = 0.5;
const STOP_SIGN_SEC = 0.8;
/** 前の車に塞がれてこの時間止まったら従来の回避へ切り替える [s] */
const BLOCKED_FALLBACK_SEC = 8;
const FALLBACK_SEC = 4;
/** ノードに信号機ゾーンが無いときの信号サイクル（ノードの hasTrafficLight のみの場合） */
const DEFAULT_SIGNAL: Omit<TrafficLightZone, 'x' | 'y'> = { id: 'node', radius: 14, cycleSec: 12, phaseOffsetSec: 0 };
/** 車線ネットワークのノード */
type LaneNode = NonNullable<ReturnType<LaneNetwork['nodes']['get']>>;

/**
 * 信号機ゾーンの無いノードの信号
 * @param node ノード
 * @returns 既定のサイクルの信号（信号の無い交差点なら null）
 */
function defaultSignalAt(node: LaneNode): TrafficLightZone | null {
  return node.hasTrafficLight ? { ...DEFAULT_SIGNAL, x: node.x, y: node.y } : null;
}

/** 左側端走行車両の車線中心から路肩側への寄せ基準距離 [m]（最小車線半幅 1.45m − 路肩余裕 0.2m） */
const LEFT_EDGE_OUTER_LIMIT = 1.25;

/**
 * 車道の左側端を走る車両の、0 番車線中心から進行方向左（路肩側）へのオフセット距離を返す。
 * @param category 車両カテゴリ
 * @returns 左方向オフセット [m]（通常車両は 0）
 */
export function computeLeftEdgeOffset(category?: VehicleCategory): number {
  if (!category) return 0;
  const spec = VEHICLES[category];
  if (!spec.keepLeftEdge) return 0;
  return Math.max(0, LEFT_EDGE_OUTER_LIMIT - spec.widthMeters / 2);
}

/**
 * 経路上の点を進行方向の左（路肩側）へオフセットする（座標系 X=東, Y=南 における左法線は (sin θ, -cos θ)）。
 * @param pt 経路上の点と向き
 * @param pt.x X 座標
 * @param pt.y Y 座標
 * @param pt.heading 進行方向 [rad]
 * @param leftOffset 左方向オフセット [m]
 * @returns オフセット後の点と向き
 */
export function offsetPointToLeftEdge(
  pt: { x: number; y: number; heading: number },
  leftOffset: number,
): { x: number; y: number; heading: number } {
  if (leftOffset <= 0) return pt;
  return {
    x: pt.x + Math.sin(pt.heading) * leftOffset,
    y: pt.y - Math.cos(pt.heading) * leftOffset,
    heading: pt.heading,
  };
}

/**
 * 同じ方向の車線のうち最も左（0 番・路肩側）の車線を返す。
 * @param net 車線ネットワーク
 * @param path 基準車線
 * @returns 最も左の車線
 */
function leftmostSibling(net: LaneNetwork, path: LanePath): LanePath {
  let first = path;
  for (let p = sideLane(net, path.leftId); p; p = sideLane(net, p.leftId)) first = p;
  return first;
}

/**
 * 右車線を好む車両か（生成時に決める）
 * @param random [0, 1) の乱数源（ワールドのシード付き乱数）
 * @returns 好むなら true
 */
export function decidePreferRightLane(random: () => number): boolean {
  return random() < PREFER_RIGHT_LANE_PROBABILITY;
}

/**
 * 候補位置を最寄りの車線の中心線上へ寄せる（車両のスポーンは車道の上だけ。§7.5）
 * keepLeftEdge 車両の場合は最も左（0 番）の車線へ寄せ、さらに車道の左側端へオフセットする。
 * @param net 車線ネットワーク
 * @param x 候補 X
 * @param y 候補 Y
 * @param heading 望ましい向き（無ければ向きを問わず最寄り）
 * @param category 車両カテゴリ（左側端走行の判定用。任意）
 * @returns 車線上の位置・向き・車線（車線が無ければ null）
 */
export function snapToLane(
  net: LaneNetwork,
  x: number,
  y: number,
  heading?: number,
  category?: VehicleCategory,
): { x: number; y: number; angle: number; path: LanePath; s: number } | null {
  // 交差点の中（接続路の上）も車道なので候補に含める
  const hit = net.nearestLane(x, y, heading, true) ?? net.nearestLane(x, y, undefined, true);
  if (!hit) return null;
  const leftOffset = computeLeftEdgeOffset(category);
  let targetPath = hit.path;
  let rawS = hit.s;
  if (leftOffset > 0) {
    targetPath = leftmostSibling(net, targetPath);
    rawS = projectOnLane(targetPath, x, y).s;
  }
  const s = Math.max(0.5, Math.min(targetPath.length - 0.5, rawS));
  const p = offsetPointToLeftEdge(lanePointAt(targetPath, s), leftOffset);
  return { x: p.x, y: p.y, angle: p.heading, path: targetPath, s };
}

/** これより長い車両（バス・トラック・セミトレーラ）は、前後の端まで含めて調べる [m] */
const LONG_VEHICLE_LENGTH = 6;
/** 探索範囲の外から車体の端が届く車両のために、並びの走査を広げる幅 [m] */
const LONG_VEHICLE_SCAN_MARGIN = 7;

/**
 * セミトレーラ等の長尺車両の探索半径加算量 [m]
 * @param o 対象車両
 * @returns 加算半径 [m]（通常車は 0）
 */
function longVehicleExtraRadius(o: VehicleActor): number {
  const length = VEHICLES[o.category].lengthMeters;
  return length > LONG_VEHICLE_LENGTH ? length / 2 : 0;
}

/**
 * 対象車両 o が自車 v から（長尺車両の半長余裕を含めて）maxR 以内にいるか判定する
 * @param v 自車
 * @param o 対象車両
 * @param maxR 基本探索半径 [m]
 * @returns 範囲内なら true
 */
function isWithinVehicleRange(v: VehicleActor, o: VehicleActor, maxR: number): boolean {
  if (o === v || o.id === v.attachedTrailerId || o.id === v.towingTractorId) return false;
  const lim = maxR + longVehicleExtraRadius(o);
  const dx = o.x - v.x;
  const dy = o.y - v.y;
  return Math.abs(dy) <= lim && dx * dx + dy * dy <= lim * lim && !isOtherLevel(v.z, o.z);
}

/**
 * 隣の車線（ID が無い・ネットワークに無ければ undefined）
 * @param net 車線ネットワーク
 * @param id 隣の車線の ID
 * @returns 隣の車線
 */
function sideLane(net: LaneNetwork, id: string | null): LanePath | undefined {
  return id ? net.paths.get(id) : undefined;
}

/**
 * 終点の何 m 手前で進路を決めるか
 * @param path 車線
 * @returns 距離 [m]
 */
function routeDistance(path: LanePath): number {
  return path.lifts ? EXPRESSWAY_ROUTE_DIST : ROUTE_DECIDE_DIST;
}

/** 次の交差点・分岐での進路の候補 */
interface RouteOption {
  edgeId: string;
  turn: LanePath['turn'];
  /** その進路へ進める車線（最も左・最も右）と、その本数 */
  laneIndex: number;
  lastLaneIndex: number;
  lanes: number;
  /** その進路の最初の経路（接続路または車線）の ID */
  viaIds: string[];
}

/** 緊急出動中の車両の、現場までの道のりの表 */
interface SceneRoute {
  net: LaneNetwork;
  x: number;
  y: number;
  distances: SceneDistances;
}

/** 走っている経路と、その上の位置（弧長 [m]） */
interface LanePosition {
  path: LanePath;
  s: number;
}

/** 前方の車両 */
interface AheadVehicle {
  gap: number;
  speed: number;
  /** 運転者のいない車両（駐車車両など） */
  unmanned: boolean;
}

/**
 * 次の車線へ進める車種か（街から高速道路へは、入れる車種だけが進む）
 * @param category 車種
 * @param from 今の車線
 * @param to 次の車線
 * @returns 進めるなら true
 */
function canEnterLane(category: VehicleCategory, from: LanePath, to: LanePath): boolean {
  return !to.lifts || Boolean(from.lifts) || canUseExpressway(category);
}

/**
 * 車線走行の制御
 */
export class LaneDriver {
  private sortedVehicles: readonly VehicleActor[] | null = null;

  /** 他車を経路へ射影した結果の書き込み先（1 台ごとに結果を作らず使い回す） */
  private readonly projection: LaneProjection = { s: 0, dist: 0 };

  /** ノードごとの信号（信号の一覧は試合中に変わらないため、全信号の走査はノードごとに 1 度だけにする） */
  private readonly signalByNode = new WeakMap<LaneNode, TrafficLightZone | null>();

  /** 緊急出動中の車両ごとの、現場までの道のり */
  private readonly sceneRoutes = new WeakMap<VehicleActor, SceneRoute>();

  /**
   * X 座標順に並んだ全車両（交通の更新中は 1 フレームに 1 度だけ並べた列を使い、それ以外ではその場で並べる）
   * @returns X 座標昇順の車両
   */
  private vehiclesByX(): readonly VehicleActor[] {
    return this.sortedVehicles ?? [...this.world.vehicles.values()].sort((a, b) => a.x - b.x);
  }

  /**
   * @param world ワールド（車線ネットワーク・車両・信号・乱数）
   * @param steer 操舵（向き・速度を車両へ反映する）
   */
  constructor(
    private readonly world: LaneDrivingWorld,
    private readonly steer: (v: VehicleActor, angle: number, speed: number, dt: number) => void,
  ) {}

  /**
   * フレーム内のX座標ソート済み車両リストをセットする（二分探索＋スイープ用）。
   * @param vehicles X座標昇順の車両配列（解除時は null）
   */
  setSortedVehicles(vehicles: readonly VehicleActor[] | null): void {
    this.sortedVehicles = vehicles;
  }

  /**
   * 車線の終端に近ければ次の接続路/車線へ経路を進める
   * @param v 車両
   * @param net 車線ネットワーク
   * @param initial 現在の経路と弧長
   * @returns 更新後の経路と弧長
   */
  private advancePathIfNeeded(v: VehicleActor, net: LaneNetwork, initial: LanePosition): LanePosition {
    const ai = v.aiDriver;
    if (!ai) return initial;
    let { path, s } = initial;
    for (let i = 0; i < 3 && s >= path.length - 0.3; i++) {
      const nextId = ai.laneNextId ?? this.pickNext(v, path);
      const next = nextId ? net.paths.get(nextId) : undefined;
      if (!next) break;
      path = next;
      ai.laneId = next.id;
      ai.laneNextId = null;
      if (next.kind === 'lane') this.clearRoute(v);
      s = projectOnLane(path, v.x, v.y).s;
    }
    return { path, s };
  }

  /**
   * 車線に沿って 1 フレーム走らせる
   * @param v 車両
   * @param maxSpd 巡航速度 [m/s]
   * @param dt 経過時間 [s]
   * @returns 車線走行を行った場合は true（車線から外れていれば false で従来の操舵に任せる）
   */
  drive(v: VehicleActor, maxSpd: number, dt: number): boolean {
    const net = drivingNetwork(this.world);
    const ai = v.aiDriver;
    if (!net || !ai) return false;
    const found = this.ensurePath(v, net);
    if (!found) return false;
    let { path, s } = this.advancePathIfNeeded(v, net, found);
    if (path.kind === 'lane' && !ai.laneRouteEdgeId && path.length - s < routeDistance(path)) {
      this.decideRoute(v, net, path);
    }
    ai.laneOvertakeTimer = Math.max(0, (ai.laneOvertakeTimer ?? 0) - dt);

    const sel = this.selectLane(v, net, path, s, maxSpd);
    path = sel.path;
    s = sel.s;
    if (path.kind === 'lane' && !ai.laneNextId && path.length - s < ROUTE_DECIDE_DIST) {
      ai.laneNextId = this.pickNext(v, path);
    }

    const ahead = !sel.laneChanged && sel.ahead !== undefined ? sel.ahead : this.findVehicleAhead(v, net, path, s);
    const speed = this.targetSpeed(v, net, path, s, maxSpd, ahead, dt);
    this.trackBlocked(v, speed, ahead, dt);
    const cur = vectorLength(v.vx, v.vy);
    const next = Math.min(speed, cur + (path.lifts ? EXPRESSWAY_ACCEL : ACCEL) * dt);
    // 先読み距離は、車線をなぞる後輪軸から測る（車体中心から測ると長い車ほど内側へ切れ込む）
    const rearS = s - VEHICLES[v.category].lengthMeters * REAR_AXLE_RATIO;
    const rawTarget = this.pointAhead(v, net, path, rearS + Math.max(LOOKAHEAD_MIN, LOOKAHEAD_PER_SPEED * next));
    const target = offsetPointToLeftEdge(rawTarget, computeLeftEdgeOffset(v.category));
    this.steer(v, aimFromRearAxle(v, target.x, target.y), next, dt);
    if (next < 0.05) {
      v.vx = 0;
      v.vy = 0;
      v.braking = true;
      v.throttleActive = false;
    }
    return true;
  }

  /**
   * 走っている経路（無い・離れすぎなら最寄りの同じ向きの車線を探す）
   * @param v 車両
   * @param net 車線ネットワーク
   * @returns 経路と、車両の位置の弧長（近くに車線が無ければ null）
   */
  private ensurePath(v: VehicleActor, net: LaneNetwork): LanePosition | null {
    const ai = v.aiDriver;
    if (!ai) return null;
    const cur = ai.laneId ? net.paths.get(ai.laneId) : undefined;
    const at = cur && projectOnLane(cur, v.x, v.y);
    if (cur && at && at.dist <= SNAP_MAX_DIST) return { path: cur, s: at.s };
    const hit = nearestDrivingLane(this.world, net, v);
    if (!hit || hit.dist > SNAP_MAX_DIST) {
      ai.laneId = null;
      return null;
    }
    ai.laneId = hit.path.id;
    ai.laneNextId = null;
    this.clearRoute(v);
    return { path: hit.path, s: projectOnLane(hit.path, v.x, v.y).s };
  }

  /**
   * 交差点の進路の取り消し
   * @param v 車両
   */
  private clearRoute(v: VehicleActor): void {
    const ai = v.aiDriver;
    if (!ai) return;
    ai.laneRouteEdgeId = null;
    ai.laneRouteTurn = null;
    ai.laneRouteIndex = null;
  }

  /**
   * 同じ方向の車線（0 番から順）
   * @param net 車線ネットワーク
   * @param path 車線
   * @returns 車線
   */
  private siblings(net: LaneNetwork, path: LanePath): LanePath[] {
    const first = leftmostSibling(net, path);
    const out = [first];
    for (let p = sideLane(net, first.rightId); p; p = sideLane(net, p.rightId)) out.push(p);
    return out;
  }

  /**
   * 1 本の車線から接続する進路候補をオプションマップへ追加する
   * @param net 車線ネットワーク
   * @param lane 車線
   * @param category 車種
   * @param options 進路候補マップ
   */
  private addLaneRouteOptions(
    net: LaneNetwork,
    lane: LanePath,
    category: VehicleCategory,
    options: Map<string, RouteOption>,
  ): void {
    for (const id of lane.next) {
      const c = net.paths.get(id);
      const out = c?.kind === 'connector' ? net.paths.get(c.next[0]) : c;
      if (!c || !out?.edgeId) continue;
      if (!canEnterLane(category, lane, out)) continue;
      const key = `${out.edgeId}|${c.turn}`;
      const known = options.get(key);
      if (known) {
        known.lanes++;
        known.lastLaneIndex = lane.laneIndex;
        known.viaIds.push(id);
        continue;
      }
      const { laneIndex } = lane;
      const route = { edgeId: out.edgeId, turn: c.turn, laneIndex, lastLaneIndex: laneIndex, lanes: 1, viaIds: [id] };
      options.set(key, route);
    }
  }

  /**
   * 次の交差点で選択可能な進路候補を収集する
   * @param net 車線ネットワーク
   * @param path 現在の車線
   * @param category 車種（左側端を走る車両は 0 番車線からの接続だけに限る）
   * @returns 進路候補一覧
   */
  private collectRouteOptions(net: LaneNetwork, path: LanePath, category: VehicleCategory): RouteOption[] {
    const options = new Map<string, RouteOption>();
    const lanes = this.siblings(net, path);
    const targetLanes = VEHICLES[category].keepLeftEdge ? [lanes[0]] : lanes;
    for (const lane of targetLanes) {
      this.addLaneRouteOptions(net, lane, category, options);
    }
    return [...options.values()];
  }

  /**
   * 通常走行の進路を選ぶ（信号付きは乱数、信号無しは直進優先。§7.2）
   * @param net 車線ネットワーク
   * @param path 車線
   * @param list 進路候補（1 件以上）
   * @returns 選んだ進路
   */
  private pickPatrolRoute(net: LaneNetwork, path: LanePath, list: RouteOption[]): RouteOption {
    const straight = list.filter((o) => o.turn === 'straight');
    const pool = this.signalZone(net, path) || straight.length === 0 ? list : straight;
    return pool[Math.min(pool.length - 1, Math.floor(this.world.trafficRandom.next() * pool.length))];
  }

  /**
   * 緊急出動中の車両について、現場までの道のりが最も短い進路を選ぶ（§4.2）
   * @param v 車両
   * @param net 車線ネットワーク
   * @param list 進路候補
   * @returns 選んだ進路（緊急出動中でない・現場へ着ける進路が無ければ null）
   */
  private pickRouteToScene(v: VehicleActor, net: LaneNetwork, list: RouteOption[]): RouteOption | null {
    const ai = v.aiDriver;
    if (ai?.state !== 'responding_emergency' || ai.targetX === undefined || ai.targetY === undefined) return null;
    const distances = this.sceneDistances(v, net, ai.targetX, ai.targetY);
    let best: RouteOption | null = null;
    let bestDist = Infinity;
    for (const option of list) {
      const dist = Math.min(...option.viaIds.map((id) => distances.get(id)));
      if (dist >= bestDist) continue;
      best = option;
      bestDist = dist;
    }
    return best;
  }

  /**
   * 現場までの道のりの表を返す（現場が変わらない間は使い回す）
   * @param v 車両
   * @param net 車線ネットワーク
   * @param x 現場 X
   * @param y 現場 Y
   * @returns 経路ごとの道のり
   */
  private sceneDistances(v: VehicleActor, net: LaneNetwork, x: number, y: number): SceneDistances {
    const known = this.sceneRoutes.get(v);
    if (known && known.net === net && known.x === x && known.y === y) return known.distances;
    const distances = distancesToScene(net, x, y);
    this.sceneRoutes.set(v, { net, x, y, distances });
    return distances;
  }

  /**
   * 次の交差点での進路を決める（緊急出動中は現場へ近づく枝、それ以外は §7.2 の規則）
   * @param v 車両
   * @param net 車線ネットワーク
   * @param path 車線
   */
  private decideRoute(v: VehicleActor, net: LaneNetwork, path: LanePath): void {
    const ai = v.aiDriver;
    if (!ai) return;
    const list = this.collectRouteOptions(net, path, v.category);
    if (list.length === 0) return;
    const pick = this.pickRouteToScene(v, net, list) ?? this.pickPatrolRoute(net, path, list);
    ai.laneRouteEdgeId = pick.edgeId;
    ai.laneRouteTurn = pick.turn;
    // 高速道路の分岐は曲がらないが、分かれる側へは寄っている側の車線からしか入れない
    const oneLaneOnly = Boolean(path.lifts) && pick.lanes < path.laneCount;
    // 一部の車線からだけ右折できるときは、そのうち最も右の車線へ寄せる
    const turnsFromRightmost = pick.turn === 'right' && pick.lanes < path.laneCount;
    const laneIndex = turnsFromRightmost ? pick.lastLaneIndex : pick.laneIndex;
    ai.laneRouteIndex = pick.turn === 'left' || pick.turn === 'right' || oneLaneOnly ? laneIndex : null;
  }

  /**
   * 車線の終点から次に進む経路（決めた進路の枝 → 直進 → 先頭の順）
   * @param v 車両
   * @param path 車線または接続路
   * @returns 経路 ID（無ければ null）
   */
  private pickNext(v: VehicleActor, path: LanePath): string | null {
    const net = drivingNetwork(this.world);
    if (!net || path.next.length === 0) return null;
    if (path.kind === 'connector') return path.next[0];
    const route = v.aiDriver?.laneRouteEdgeId;
    /**
     * 接続路または車線 ID から流出先エッジ ID を取得する
     * @param id 経路 ID
     * @returns 流出先エッジ ID
     */
    const outEdge = (id: string) => {
      const c = net.paths.get(id);
      return c?.kind === 'connector' ? net.paths.get(c.next[0])?.edgeId : c?.edgeId;
    };
    return (
      path.next.find((id) => route && outEdge(id) === route) ??
      path.next.find((id) => net.paths.get(id)?.turn === 'straight') ??
      path.next[0]
    );
  }

  /**
   * 目標とする車線番号を決定する
   * @param v 車両
   * @param path 現在の経路
   * @param s 弧長
   * @param maxSpd 巡航速度
   * @param ahead 前方車両情報
   * @returns 希望する車線番号
   */
  private resolveDesiredLaneIndex(
    v: VehicleActor,
    path: LanePath,
    s: number,
    maxSpd: number,
    ahead: AheadVehicle | null,
  ): number {
    const ai = v.aiDriver;
    if (!ai) return path.laneIndex;
    const bypass = this.bypassLaneIndex(v, path, ahead);
    if (bypass !== null) return bypass;
    if (VEHICLES[v.category].keepLeftEdge) {
      ai.preferRightLane = false;
      return 0;
    }
    const remaining = path.length - s;
    // 右車線を好むかは最初に車線を走るときに決める（スポーンで乱数を消費しないため）
    if (ai.preferRightLane === undefined) {
      ai.preferRightLane = decidePreferRightLane(() => this.world.trafficRandom.next());
    }
    let desired = ai.preferRightLane ? path.laneCount - 1 : 0;
    if (ai.laneRouteIndex !== null && ai.laneRouteIndex !== undefined && remaining < routeDistance(path)) {
      desired = ai.laneRouteIndex;
    } else if ((ai.laneOvertakeTimer ?? 0) > 0) {
      desired = path.laneIndex;
    }
    const beforeStop = path.stopS === null || path.stopS - s > NO_OVERTAKE_BEFORE_STOP;
    if (ahead && ahead.gap < FOLLOW_SCAN && ahead.speed < maxSpd * OVERTAKE_SPEED_RATIO && beforeStop && path.rightId) {
      desired = Math.max(desired, path.laneIndex + 1);
    }
    return desired;
  }

  /**
   * 動かない障害物（止まった無人の車両・工事で塞いだ区間）を避けて移る車線を選ぶ（§7.3）
   * @param v 車両
   * @param path 現在の経路
   * @param ahead 前方車両情報
   * @returns 移る先の車線番号（避ける必要が無い・隣が空いていなければ null）
   */
  private bypassLaneIndex(v: VehicleActor, path: LanePath, ahead: AheadVehicle | null): number | null {
    if (!ahead?.unmanned || ahead.speed > UNMANNED_STOPPED_SPEED || ahead.gap >= FOLLOW_SCAN) return null;
    return this.freeSideLane(v, path)?.laneIndex ?? null;
  }

  /**
   * 走る車線を選ぶ（通常は 0 番、右車線を好む車両は右端、曲がる交差点の手前は曲がる方向の車線、追い越し中は今の車線）
   * 空いていれば隣の車線へ 1 本ずつ移る。前の遅い車は右車線へ移って追い越す。
   * @param v 車両
   * @param net 車線ネットワーク
   * @param path 経路
   * @param s 弧長
   * @param maxSpd 巡航速度
   * @returns 移った後の経路と弧長
   */
  private selectLane(
    v: VehicleActor,
    net: LaneNetwork,
    path: LanePath,
    s: number,
    maxSpd: number,
  ): { path: LanePath; s: number; laneChanged: boolean; ahead?: AheadVehicle | null } {
    const ai = v.aiDriver;
    if (!ai || path.kind !== 'lane' || path.length - s < 6) return { path, s, laneChanged: false };
    const ahead = this.findVehicleAhead(v, net, path, s);
    const desired = this.resolveDesiredLaneIndex(v, path, s, maxSpd, ahead);
    if (desired === path.laneIndex) return { path, s, laneChanged: false, ahead };
    const targetId = desired > path.laneIndex ? path.rightId : path.leftId;
    const target = targetId ? net.paths.get(targetId) : undefined;
    if (!target || !this.isLaneClear(v, target)) return { path, s, laneChanged: false, ahead };
    if (desired > path.laneIndex && ahead && ahead.gap < FOLLOW_SCAN) ai.laneOvertakeTimer = OVERTAKE_HOLD_SEC;
    ai.laneId = target.id;
    ai.laneNextId = null;
    return { path: target, s: projectOnLane(target, v.x, v.y).s, laneChanged: true };
  }

  /**
   * 車線変更先が前後とも空いているか
   * @param v 車両
   * @param lane 車線変更先
   * @returns 空いていれば true
   */
  private isLaneClear(v: VehicleActor, lane: LanePath): boolean {
    const s = projectOnLane(lane, v.x, v.y).s;
    // 工事で塞いだ区間の横・手前へは移らない（visual_update_daytime_tokyo.md §9.2）
    const closures = this.world.laneClosures;
    if (closures && isLaneRangeClosed(closures, lane.id, s - LANE_CHANGE_CLEAR_BEHIND, s + CLOSURE_CLEAR_AHEAD)) {
      return false;
    }
    const sorted = this.vehiclesByX();
    const scanX = LANE_CLEAR_SCAN + LONG_VEHICLE_SCAN_MARGIN;
    const maxX = v.x + scanX;
    for (let i = findLowerBoundX(sorted, v.x - scanX); i < sorted.length && sorted[i].x <= maxX; i++) {
      const o = sorted[i];
      if (isWithinVehicleRange(v, o, LANE_CLEAR_SCAN) && this.isVehicleBlockingLane(lane, s, o)) return false;
    }
    return true;
  }

  /**
   * 他車両が車線変更先の安全クリアランスを塞いでいるか判定する
   * @param lane 車線変更先
   * @param s 自車の車線上弧長
   * @param other 他車両
   * @returns 塞いでいれば true
   */
  private isVehicleBlockingLane(lane: LanePath, s: number, other: VehicleActor): boolean {
    if (!isNearLaneBounds(lane, other.x, other.y, LANE_BLOCK_HIT_DIST)) return false;
    const { lengthMeters } = VEHICLES[other.category];
    const extraHalf = lengthMeters > LONG_VEHICLE_LENGTH ? lengthMeters / 2 - NORMAL_HALF_LENGTH : 0;
    const hit = this.projection;
    return (
      projectOnLaneWithin(lane, other.x, other.y, LANE_BLOCK_HIT_DIST, hit) &&
      hit.s + extraHalf > s - LANE_CHANGE_CLEAR_BEHIND &&
      hit.s - extraHalf < s + LANE_CHANGE_CLEAR_AHEAD
    );
  }

  /**
   * 指定点が自車の経路または次の経路上にいる場合の車間距離を計測する
   * @param px 対象点 X
   * @param py 対象点 Y
   * @param path 現在の経路
   * @param next 次の経路
   * @param s 自車の弧長
   * @param half 車体半長合計
   * @returns 車間距離（経路外なら Infinity）
   */
  private measurePointAheadGap(
    px: number,
    py: number,
    path: LanePath,
    next: LanePath | undefined,
    s: number,
    half: number,
  ): number {
    const hit = this.projection;
    if (isNearLaneBounds(path, px, py, AHEAD_LANE_HIT_DIST)) {
      if (projectOnLaneWithin(path, px, py, AHEAD_LANE_HIT_DIST, hit) && hit.s > s) return hit.s - s - half;
    }
    if (!next || !isNearLaneBounds(next, px, py, AHEAD_LANE_HIT_DIST)) return Infinity;
    return projectOnLaneWithin(next, px, py, AHEAD_LANE_HIT_DIST, hit) ? path.length - s + hit.s - half : Infinity;
  }

  /**
   * 対象車両が自車と同じ経路または次の経路上にいる場合の車間距離を計算する
   * セミトレーラ等の長尺車両はカーブや斜め進入でも後端・前端を捕捉できるよう前後寄りサンプルも評価する。
   * @param o 対象車両
   * @param path 現在の経路
   * @param next 次の経路
   * @param s 自車の弧長
   * @param myHalf 自車の半長
   * @returns 車間距離（経路外なら Infinity）
   */
  private measureAheadGap(
    o: VehicleActor,
    path: LanePath,
    next: LanePath | undefined,
    s: number,
    myHalf: number,
  ): number {
    const otherHalf = VEHICLES[o.category].lengthMeters / 2;
    let best = this.measurePointAheadGap(o.x, o.y, path, next, s, myHalf + otherHalf);
    if (otherHalf > 3.5) {
      const probe = otherHalf - 2.0;
      const cos = Math.cos(o.angle);
      const sin = Math.sin(o.angle);
      for (const sign of [-1, 1] as const) {
        const g = this.measurePointAheadGap(
          o.x + cos * probe * sign,
          o.y + sin * probe * sign,
          path,
          next,
          s,
          myHalf + 2.0,
        );
        if (g < best) best = g;
      }
    }
    return best;
  }

  /**
   * 運転者のいない車両か（連結中のセミトレーラは、牽引するトラクタの運転者で決める）
   * @param o 車両
   * @returns 運転者がいなければ true
   */
  private isUnmanned(o: VehicleActor): boolean {
    if (o.driverId) return false;
    return !o.towingTractorId || !this.world.vehicles.get(o.towingTractorId)?.driverId;
  }

  /**
   * 同じ経路（と次の経路）の前方の最も近い車両または工事で塞いだ区間
   * @param v 車両
   * @param net 車線ネットワーク
   * @param path 経路
   * @param s 弧長
   * @returns 車間と前の車の速度（いなければ null）
   */
  private findVehicleAhead(v: VehicleActor, net: LaneNetwork, path: LanePath, s: number): AheadVehicle | null {
    const vehicle = this.findMovingVehicleAhead(v, net, path, s);
    const closure = this.findClosureAhead(v, path, s);
    return closure && (!vehicle || closure.gap < vehicle.gap) ? closure : vehicle;
  }

  /**
   * 前方の工事で塞いだ区間（止まっている運転者のいない障害物として扱い、隣の車線へ移って避けさせる）
   * @param v 車両
   * @param path 経路
   * @param s 弧長
   * @returns 区間の始まりまでの車間（前方に無い・遠ければ null）
   */
  private findClosureAhead(v: VehicleActor, path: LanePath, s: number): AheadVehicle | null {
    const closures = this.world.laneClosures;
    if (!closures) return null;
    const myHalf = VEHICLES[v.category].lengthMeters / 2;
    const start = closureAheadStart(closures, path.id, s - myHalf);
    if (start === null) return null;
    const gap = start - s - myHalf;
    if (gap > FOLLOW_SCAN + 12) return null;
    return { gap: Math.max(0, gap), speed: 0, unmanned: true };
  }

  /**
   * 同じ経路（と次の経路）の前方の最も近い車両
   * @param v 車両
   * @param net 車線ネットワーク
   * @param path 経路
   * @param s 弧長
   * @returns 車間と前の車の速度（いなければ null）
   */
  private findMovingVehicleAhead(v: VehicleActor, net: LaneNetwork, path: LanePath, s: number): AheadVehicle | null {
    const myHalf = VEHICLES[v.category].lengthMeters / 2;
    const nextId = v.aiDriver?.laneNextId ?? path.next[0];
    const next = nextId ? net.paths.get(nextId) : undefined;
    const maxR = FOLLOW_SCAN + 12;
    const scanX = maxR + LONG_VEHICLE_SCAN_MARGIN;
    const maxX = v.x + scanX;
    const sorted = this.vehiclesByX();
    // 候補ごとに結果を作らず、最も近い 1 台だけを覚える
    let nearest: VehicleActor | null = null;
    let gap = Infinity;
    for (let i = findLowerBoundX(sorted, v.x - scanX); i < sorted.length && sorted[i].x <= maxX; i++) {
      const o = sorted[i];
      if (o.exploded || !isWithinVehicleRange(v, o, maxR)) continue;
      const otherGap = this.measureAheadGap(o, path, next, s, myHalf);
      if (otherGap >= gap) continue;
      gap = otherGap;
      nearest = o;
    }
    return nearest && { gap, speed: vectorLength(nearest.vx, nearest.vy), unmanned: this.isUnmanned(nearest) };
  }

  /**
   * 目標速度（巡航・曲がり角・前の車・停止線）
   * @param v 車両
   * @param net 車線ネットワーク
   * @param path 経路
   * @param s 弧長
   * @param maxSpd 巡航速度
   * @param ahead 前の車
   * @param dt 経過時間
   * @returns 目標速度 [m/s]
   */
  private targetSpeed(
    v: VehicleActor,
    net: LaneNetwork,
    path: LanePath,
    s: number,
    maxSpd: number,
    ahead: AheadVehicle | null,
    dt: number,
  ): number {
    const ai = v.aiDriver;
    let speed = maxSpd;
    const turning =
      path.turn !== 'straight' ||
      (path.kind === 'lane' && ai?.laneRouteTurn && ai.laneRouteTurn !== 'straight' && path.length - s < 15);
    if (turning) speed = Math.min(speed, Math.max(MIN_TURN_SPEED, maxSpd * TURN_SPEED_RATIO));
    if (ahead && ahead.gap < FOLLOW_SCAN) speed = Math.min(speed, Math.max(0, ahead.speed + (ahead.gap - FOLLOW_GAP)));
    return Math.min(
      speed,
      this.stopLineSpeed(v, net, path, s, dt),
      rightTurnYieldSpeed(v, net, path, s, dt, this.world.vehicles.values(), this.sortedVehicles),
      mergeYieldSpeed(v, net, path, s, this.world.vehicles.values()),
    );
  }

  /**
   * 停止線の手前で止まる速度（赤信号・信号の無い停止線の一時停止。停止線を越えたら制限しない）
   * @param v 車両
   * @param net 車線ネットワーク
   * @param path 経路
   * @param s 弧長
   * @param dt 経過時間
   * @returns 速度の上限 [m/s]
   */
  private stopLineSpeed(v: VehicleActor, net: LaneNetwork, path: LanePath, s: number, dt: number): number {
    const ai = v.aiDriver;
    if (!ai || path.stopS === null) return Infinity;
    const front = s + VEHICLES[v.category].lengthMeters / 2;
    if (front > path.stopS + 0.05) return Infinity;
    const zone = this.signalZone(net, path);
    let mustStop: boolean;
    if (zone) {
      const heading = lanePointAt(path, path.stopS).heading;
      mustStop = getTrafficLightState(zone, this.world.elapsedSec, heading) === 'red';
    } else {
      mustStop = ai.laneStopDoneId !== path.id;
    }
    if (!mustStop) return Infinity;
    const dist = path.stopS - STOP_MARGIN - front;
    if (!zone && dist < 1.0 && vectorLength(v.vx, v.vy) < 0.3) {
      ai.laneStopTimer = (ai.laneStopTimer ?? 0) + dt;
      if (ai.laneStopTimer >= STOP_SIGN_SEC) {
        ai.laneStopDoneId = path.id;
        ai.laneStopTimer = 0;
      }
    }
    if (dist <= 0) return 0;
    return Math.min(Math.sqrt(2 * DECEL * dist), dist / Math.max(dt, 1e-3));
  }

  /**
   * 車線の終点ノードの信号（無ければ null）
   * @param net 車線ネットワーク
   * @param path 車線
   * @returns 信号機ゾーン
   */
  private signalZone(net: LaneNetwork, path: LanePath): TrafficLightZone | null {
    const node = path.toNodeId ? net.nodes.get(path.toNodeId) : undefined;
    if (!node) return null;
    let zone = this.signalByNode.get(node);
    if (zone === undefined) {
      zone = findTrafficLightAt(this.world.map, node.x, node.y) ?? defaultSignalAt(node);
      this.signalByNode.set(node, zone);
    }
    return zone;
  }

  /**
   * 前の車に塞がれて止まっている時間を数え、長ければ従来の回避へ切り替える
   * @param v 車両
   * @param speed 目標速度
   * @param ahead 前の車
   * @param dt 経過時間
   */
  private trackBlocked(v: VehicleActor, speed: number, ahead: AheadVehicle | null, dt: number): void {
    const ai = v.aiDriver;
    if (!ai) return;
    const blocked = speed < 0.2 && ahead !== null && ahead.gap < FOLLOW_GAP + 1 && ahead.speed < 0.2;
    ai.laneBlockedTimer = blocked ? (ai.laneBlockedTimer ?? 0) + dt : 0;
    // 無人の車両に塞がれ、移れる同方向の車線も無ければすぐに切り返し（§3）。運転者のいる車両は待つ
    const unmannedDeadEnd = blocked && ahead?.unmanned && !this.hasFreeSideLane(v);
    if (unmannedDeadEnd || (ai.laneBlockedTimer ?? 0) > BLOCKED_FALLBACK_SEC) {
      ai.laneBlockedTimer = 0;
      ai.laneFallbackTimer = FALLBACK_SEC;
    }
  }

  /**
   * 今の車線の隣に空いている同方向の車線があるか
   * @param v 車両
   * @returns あれば true
   */
  private hasFreeSideLane(v: VehicleActor): boolean {
    const net = drivingNetwork(this.world);
    const path = v.aiDriver?.laneId ? net?.paths.get(v.aiDriver.laneId) : undefined;
    return path !== undefined && this.freeSideLane(v, path) !== null;
  }

  /**
   * 隣の空いている同方向の車線（右を優先する）
   * @param v 車両
   * @param path 現在の車線
   * @returns 空いている車線（無ければ null）
   */
  private freeSideLane(v: VehicleActor, path: LanePath): LanePath | null {
    const net = drivingNetwork(this.world);
    for (const id of [path.rightId, path.leftId]) {
      const lane = id ? net?.paths.get(id) : undefined;
      if (lane && this.isLaneClear(v, lane)) return lane;
    }
    return null;
  }

  /**
   * 経路上の弧長 s の点と向き（経路の終点を越えたら次の経路へ続ける）
   * @param v 車両
   * @param net 車線ネットワーク
   * @param path 経路
   * @param s 弧長
   * @returns 点と向き
   */
  private pointAhead(
    v: VehicleActor,
    net: LaneNetwork,
    path: LanePath,
    s: number,
  ): { x: number; y: number; heading: number } {
    if (s <= path.length) return lanePointAt(path, s);
    const nextId = v.aiDriver?.laneNextId ?? this.pickNext(v, path);
    const next = nextId ? net.paths.get(nextId) : undefined;
    if (!next) return lanePointAt(path, path.length);
    if (v.aiDriver && path.kind === 'lane') v.aiDriver.laneNextId = next.id;
    return lanePointAt(next, Math.min(next.length, s - path.length));
  }
}
