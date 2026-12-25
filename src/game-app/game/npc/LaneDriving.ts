import { closureAheadStart, isLaneRangeClosed } from '../../../domain/road/constructionSites';
import {
  isNearLaneBounds,
  type LaneNetwork,
  type LanePath,
  lanePointAt,
  projectOnLane,
} from '../../../domain/road/laneNetwork';
import type { TrafficLightZone } from '../../../map/MapData';
import { VEHICLES, type VehicleCategory } from '../constants';
import { aimFromRearAxle, REAR_AXLE_RATIO } from '../systems/vehicle/FrontWheelSteering';
import type { VehicleActor, IWorldState as WorldState } from '../WorldTypes';
import { rightTurnYieldSpeed } from './RightTurnYield';
import { findTrafficLightAt, getTrafficLightState } from './RoadNavigation';

/**
 * 車線走行（v3 マップの通常交通。npc_vehicle_ai_spec.md §7.2〜§7.5）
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
/** 前の車を見る距離 [m]・車間 [m] */
const FOLLOW_SCAN = 14;
const FOLLOW_GAP = 2.5;
/** 前の車がこの割合より遅ければ追い越す */
const OVERTAKE_SPEED_RATIO = 0.6;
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
/** 工事で塞いだ区間へ車線変更しないよう、移る先の車線の前方を見る距離 [m] */
const CLOSURE_CLEAR_AHEAD = 30;
/** 曲がるときの速度（巡航速度の倍率・最低値 [m/s]） */
const TURN_SPEED_RATIO = 0.5;
const MIN_TURN_SPEED = 5;
/** 加速度・減速度 [m/s²] */
const ACCEL = 6;
const DECEL = 9;
/** 停止線の手前の余裕 [m]・信号の無い停止線での一時停止 [s] */
const STOP_MARGIN = 0.5;
const STOP_SIGN_SEC = 0.8;
/** 前の車に塞がれてこの時間止まったら従来の回避へ切り替える [s] */
const BLOCKED_FALLBACK_SEC = 8;
const FALLBACK_SEC = 4;
/** ノードに信号機ゾーンが無いときの信号サイクル（ノードの hasTrafficLight のみの場合） */
const DEFAULT_SIGNAL: Omit<TrafficLightZone, 'x' | 'y'> = { id: 'node', radius: 14, cycleSec: 12, phaseOffsetSec: 0 };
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
  if (!spec?.keepLeftEdge) return 0;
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
  if (leftOffset > 0 && targetPath.kind === 'lane' && targetPath.laneIndex > 0) {
    targetPath = leftmostSibling(net, targetPath);
    rawS = projectOnLane(targetPath, x, y).s;
  }
  const s = Math.max(0.5, Math.min(targetPath.length - 0.5, rawS));
  const p = offsetPointToLeftEdge(lanePointAt(targetPath, s), leftOffset);
  return { x: p.x, y: p.y, angle: p.heading, path: targetPath, s };
}

/**
 * X座標昇順のアクター配列（車両・歩行者）から minX 以上の先頭インデックスを二分探索する。
 * @param list X座標昇順のアクター配列
 * @param minX 探索下限X座標
 * @returns minX 以上の先頭インデックス
 */
export function findVehicleLowerBoundX(list: readonly { readonly x: number }[], minX: number): number {
  return lowerBoundXInRange(list, minX, 0, list.length);
}

/**
 * [lo, hi) の範囲で minX 以上の先頭インデックスを二分探索する（再帰の深さは log2(件数) 程度）。
 * ループではなく再帰にしているのは、範囲の縮め方を誤ったときに無限ループで止まらず、
 * 呼び出しの深さの上限で即座に失敗させるため。
 * @param list X座標昇順のアクター配列
 * @param minX 探索下限X座標
 * @param lo 探索範囲の先頭（含む）
 * @param hi 探索範囲の末尾（含まない）
 * @returns minX 以上の先頭インデックス
 */
function lowerBoundXInRange(list: readonly { readonly x: number }[], minX: number, lo: number, hi: number): number {
  if (lo >= hi) return lo;
  const mid = (lo + hi) >>> 1;
  return list[mid].x < minX ? lowerBoundXInRange(list, minX, mid + 1, hi) : lowerBoundXInRange(list, minX, lo, mid);
}

/**
 * セミトレーラ等の長尺車両（全長 6m 超）の探索半径加算量 [m]
 * @param o 対象車両
 * @returns 加算半径 [m]（通常車は 0）
 */
function longVehicleExtraRadius(o: VehicleActor): number {
  const spec = VEHICLES[o.category];
  return spec && (spec.isTrailer || spec.lengthMeters > 6) ? spec.lengthMeters / 2 : 0;
}

/**
 * 対象車両 o が自車 v から（長尺車両の半長余裕を含めて）maxR 以内にいるか判定する
 * @param v 自車
 * @param o 対象車両
 * @param maxR 基本探索半径 [m]
 * @returns 範囲内なら true
 */
function isWithinVehicleRange(v: VehicleActor, o: VehicleActor, maxR: number): boolean {
  if (o.id === v.id || o.id === v.attachedTrailerId || o.id === v.towingTractorId) return false;
  const lim = maxR + longVehicleExtraRadius(o);
  const dx = o.x - v.x;
  const dy = o.y - v.y;
  return Math.abs(dy) <= lim && dx * dx + dy * dy <= lim * lim;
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

/** 前方の車両 */
interface AheadVehicle {
  gap: number;
  speed: number;
  /** 運転者のいない車両（駐車車両など） */
  unmanned: boolean;
}

/**
 * 車線走行の制御
 */
export class LaneDriver {
  private sortedVehicles: readonly VehicleActor[] | null = null;

  /**
   * @param world ワールド（車線ネットワーク・車両・信号・乱数）
   * @param steer 操舵（向き・速度を車両へ反映する）
   */
  constructor(
    private readonly world: WorldState,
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
   * @param initial 現在の経路
   * @returns 更新後の経路と弧長
   */
  private advancePathIfNeeded(v: VehicleActor, net: LaneNetwork, initial: LanePath): { path: LanePath; s: number } {
    const ai = v.aiDriver;
    let path = initial;
    let s = projectOnLane(path, v.x, v.y).s;
    if (!ai) return { path, s };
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
    const net = this.world.laneNetwork;
    const ai = v.aiDriver;
    if (!net || !ai) return false;
    const found = this.ensurePath(v, net);
    if (!found) return false;
    let { path, s } = this.advancePathIfNeeded(v, net, found);
    if (path.kind === 'lane' && !ai.laneRouteEdgeId && path.length - s < ROUTE_DECIDE_DIST) {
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
    const cur = Math.hypot(v.vx, v.vy);
    const next = speed < cur ? speed : Math.min(speed, cur + ACCEL * dt);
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
   * @returns 経路（近くに車線が無ければ null）
   */
  private ensurePath(v: VehicleActor, net: LaneNetwork): LanePath | null {
    const ai = v.aiDriver;
    if (!ai) return null;
    const cur = ai.laneId ? net.paths.get(ai.laneId) : undefined;
    if (cur && projectOnLane(cur, v.x, v.y).dist <= SNAP_MAX_DIST) return cur;
    const hit = net.nearestLane(v.x, v.y, v.angle);
    if (!hit || hit.dist > SNAP_MAX_DIST) {
      ai.laneId = null;
      return null;
    }
    ai.laneId = hit.path.id;
    ai.laneNextId = null;
    this.clearRoute(v);
    return hit.path;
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
    let first = path;
    for (let p = sideLane(net, path.leftId); p; p = sideLane(net, p.leftId)) first = p;
    const out = [first];
    for (let p = sideLane(net, first.rightId); p; p = sideLane(net, p.rightId)) out.push(p);
    return out;
  }

  /**
   * 1 本の車線から接続する進路候補をオプションマップへ追加する
   * @param net 車線ネットワーク
   * @param lane 車線
   * @param options 進路候補マップ
   */
  private addLaneRouteOptions(
    net: LaneNetwork,
    lane: LanePath,
    options: Map<string, { edgeId: string; turn: LanePath['turn']; laneIndex: number }>,
  ): void {
    for (const id of lane.next) {
      const c = net.paths.get(id);
      const out = c?.kind === 'connector' ? net.paths.get(c.next[0]) : c;
      if (!c || !out?.edgeId) continue;
      const key = `${out.edgeId}|${c.turn}`;
      if (!options.has(key)) options.set(key, { edgeId: out.edgeId, turn: c.turn, laneIndex: lane.laneIndex });
    }
  }

  /**
   * 次の交差点で選択可能な進路候補を収集する
   * @param net 車線ネットワーク
   * @param path 現在の車線
   * @param keepLeftEdge 左側端走行車両として 0 番車線からの接続のみに限定するか
   * @returns 進路候補一覧
   */
  private collectRouteOptions(
    net: LaneNetwork,
    path: LanePath,
    keepLeftEdge = false,
  ): Array<{ edgeId: string; turn: LanePath['turn']; laneIndex: number }> {
    const options = new Map<string, { edgeId: string; turn: LanePath['turn']; laneIndex: number }>();
    const lanes = this.siblings(net, path);
    const targetLanes = keepLeftEdge && lanes.length > 0 ? [lanes[0]] : lanes;
    for (const lane of targetLanes) {
      this.addLaneRouteOptions(net, lane, options);
    }
    return [...options.values()];
  }

  /**
   * 次の交差点での進路を決める（信号付きは乱数、信号無しは直進優先。§7.2）
   * @param v 車両
   * @param net 車線ネットワーク
   * @param path 車線
   */
  private decideRoute(v: VehicleActor, net: LaneNetwork, path: LanePath): void {
    const ai = v.aiDriver;
    if (!ai) return;
    const list = this.collectRouteOptions(net, path, Boolean(VEHICLES[v.category]?.keepLeftEdge));
    if (list.length === 0) return;
    const straight = list.filter((o) => o.turn === 'straight');
    const pool = this.signalZone(net, path) || straight.length === 0 ? list : straight;
    const pick = pool[Math.min(pool.length - 1, Math.floor(this.world.trafficRandom.next() * pool.length))];
    ai.laneRouteEdgeId = pick.edgeId;
    ai.laneRouteTurn = pick.turn;
    ai.laneRouteIndex = pick.turn === 'left' || pick.turn === 'right' ? pick.laneIndex : null;
  }

  /**
   * 車線の終点から次に進む経路（決めた進路の枝 → 直進 → 先頭の順）
   * @param v 車両
   * @param path 車線または接続路
   * @returns 経路 ID（無ければ null）
   */
  private pickNext(v: VehicleActor, path: LanePath): string | null {
    const net = this.world.laneNetwork;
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
    if (VEHICLES[v.category]?.keepLeftEdge) {
      ai.preferRightLane = false;
      return 0;
    }
    const remaining = path.length - s;
    // 右車線を好むかは最初に車線を走るときに決める（スポーンで乱数を消費しないため）
    if (ai.preferRightLane === undefined) {
      ai.preferRightLane = decidePreferRightLane(() => this.world.trafficRandom.next());
    }
    let desired = ai.preferRightLane ? path.laneCount - 1 : 0;
    if (ai.laneRouteIndex !== null && ai.laneRouteIndex !== undefined && remaining < ROUTE_DECIDE_DIST) {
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
  /**
   * 車線変更先が前後とも空いているか
   * @param v 車両
   * @param lane 車線変更先
   * @returns 空いていれば true
   */
  private isLaneClear(v: VehicleActor, lane: LanePath): boolean {
    const s = projectOnLane(lane, v.x, v.y).s;
    // 工事で塞いだ区間の横・手前へは移らない（visual_update_daytime_tokyo_spec §9.2）
    const closures = this.world.laneClosures;
    if (closures && isLaneRangeClosed(closures, lane.id, s - LANE_CHANGE_CLEAR_BEHIND, s + CLOSURE_CLEAR_AHEAD)) {
      return false;
    }
    const maxR = 25;
    const sorted = this.sortedVehicles;
    if (sorted) {
      return this.isLaneClearSorted(v, lane, s, maxR, sorted);
    }
    for (const o of this.world.vehicles.values()) {
      if (o.id === v.id || o.id === v.attachedTrailerId || o.id === v.towingTractorId) continue;
      if (Math.hypot(o.x - v.x, o.y - v.y) > maxR + longVehicleExtraRadius(o)) continue;
      if (this.isVehicleBlockingLane(lane, s, o)) return false;
    }
    return true;
  }

  /**
   * ソート済み車両リストを用いて車線変更先の空きを確認する
   * @param v 対象車両
   * @param lane 車線変更先
   * @param s 自車の車線上弧長
   * @param maxR 探索半径
   * @param sorted X座標昇順車両リスト
   * @returns 空いていれば true
   */
  private isLaneClearSorted(
    v: VehicleActor,
    lane: LanePath,
    s: number,
    maxR: number,
    sorted: readonly VehicleActor[],
  ): boolean {
    const scanX = maxR + 7;
    const maxX = v.x + scanX;
    for (let i = findVehicleLowerBoundX(sorted, v.x - scanX); i < sorted.length && sorted[i].x <= maxX; i++) {
      const o = sorted[i];
      if (!isWithinVehicleRange(v, o, maxR)) continue;
      if (this.isVehicleBlockingLane(lane, s, o)) return false;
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
    const spec = VEHICLES[other.category];
    const extraHalf = spec && (spec.isTrailer || spec.lengthMeters > 6) ? Math.max(0, spec.lengthMeters / 2 - 2.3) : 0;
    if (!isNearLaneBounds(lane, other.x, other.y, LANE_BLOCK_HIT_DIST + extraHalf)) return false;
    const hit = projectOnLane(lane, other.x, other.y);
    return (
      hit.dist < LANE_BLOCK_HIT_DIST &&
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
    if (isNearLaneBounds(path, px, py, AHEAD_LANE_HIT_DIST)) {
      const hit = projectOnLane(path, px, py);
      if (hit.dist < AHEAD_LANE_HIT_DIST && hit.s > s) return hit.s - s - half;
    }
    if (!next || !isNearLaneBounds(next, px, py, AHEAD_LANE_HIT_DIST)) return Infinity;
    const h2 = projectOnLane(next, px, py);
    return h2.dist < AHEAD_LANE_HIT_DIST ? path.length - s + h2.s - half : Infinity;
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
   * 候補車両の車間を計測し、現在の最良候補より近ければ更新して返す。
   * 連結中のセミトレーラは牽引トラクタの運転手有無で乗車判定する。
   * @param best 現在の最良候補
   * @param o 候補車両
   * @param path 現在の経路
   * @param next 次の経路
   * @param s 自車の弧長
   * @param myHalf 自車半長
   * @returns 更新後の最良候補
   */
  private pickCloserAhead(
    best: AheadVehicle | null,
    o: VehicleActor,
    path: LanePath,
    next: LanePath | undefined,
    s: number,
    myHalf: number,
  ): AheadVehicle | null {
    const gap = this.measureAheadGap(o, path, next, s, myHalf);
    if (gap < (best?.gap ?? Infinity)) {
      const towingDriver = o.towingTractorId ? (this.world.vehicles.get(o.towingTractorId)?.driverId ?? null) : null;
      return { gap, speed: Math.hypot(o.vx, o.vy), unmanned: !o.driverId && !towingDriver };
    }
    return best;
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
    if (!closures || closures.size === 0) return null;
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
    const sorted = this.sortedVehicles;
    if (sorted) {
      return this.findVehicleAheadSorted(v, path, next, s, myHalf, maxR, sorted);
    }
    let best: AheadVehicle | null = null;
    for (const o of this.world.vehicles.values()) {
      if (o.id === v.id || o.id === v.attachedTrailerId || o.id === v.towingTractorId || o.exploded) continue;
      if (Math.hypot(o.x - v.x, o.y - v.y) > maxR + longVehicleExtraRadius(o)) continue;
      best = this.pickCloserAhead(best, o, path, next, s, myHalf);
    }
    return best;
  }

  /**
   * ソート済み車両リストを用いて同じ車線の前方の車を探索する
   * @param v 対象車両
   * @param path 現在の経路
   * @param next 次の経路
   * @param s 自車の弧長
   * @param myHalf 自車半長
   * @param maxR 探索半径
   * @param sorted X座標昇順車両リスト
   * @returns 車間と前の車の速度（いなければ null）
   */
  private findVehicleAheadSorted(
    v: VehicleActor,
    path: LanePath,
    next: LanePath | undefined,
    s: number,
    myHalf: number,
    maxR: number,
    sorted: readonly VehicleActor[],
  ): AheadVehicle | null {
    let best: AheadVehicle | null = null;
    const scanX = maxR + 7;
    const maxX = v.x + scanX;
    for (let i = findVehicleLowerBoundX(sorted, v.x - scanX); i < sorted.length && sorted[i].x <= maxX; i++) {
      const o = sorted[i];
      if (o.exploded || !isWithinVehicleRange(v, o, maxR)) continue;
      best = this.pickCloserAhead(best, o, path, next, s, myHalf);
    }
    return best;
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
      (path.kind === 'connector' && path.turn !== 'straight') ||
      (path.kind === 'lane' && ai?.laneRouteTurn && ai.laneRouteTurn !== 'straight' && path.length - s < 15);
    if (turning) speed = Math.min(speed, Math.max(MIN_TURN_SPEED, maxSpd * TURN_SPEED_RATIO));
    if (ahead && ahead.gap < FOLLOW_SCAN) speed = Math.min(speed, Math.max(0, ahead.speed + (ahead.gap - FOLLOW_GAP)));
    return Math.min(
      speed,
      this.stopLineSpeed(v, net, path, s, dt),
      rightTurnYieldSpeed(v, net, path, s, dt, this.world.vehicles.values(), this.sortedVehicles),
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
    if (!ai || path.kind !== 'lane' || path.stopS === null) return Infinity;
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
    if (!zone && dist < 1.0 && Math.hypot(v.vx, v.vy) < 0.3) {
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
    const zone = findTrafficLightAt(this.world.map, node.x, node.y);
    if (zone) return zone;
    return node.hasTrafficLight ? { ...DEFAULT_SIGNAL, x: node.x, y: node.y } : null;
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
    const net = this.world.laneNetwork;
    const path = v.aiDriver?.laneId ? net?.paths.get(v.aiDriver.laneId) : undefined;
    if (!net || !path || path.kind !== 'lane') return false;
    return [path.rightId, path.leftId].some((id) => {
      const lane = id ? net.paths.get(id) : undefined;
      return lane !== undefined && this.isLaneClear(v, lane);
    });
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
