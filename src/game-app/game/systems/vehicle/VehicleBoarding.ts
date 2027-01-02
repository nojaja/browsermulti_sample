import {
  BOARD_RANGE,
  BOARD_TIME_LIMIT_SEC,
  BOARDING_PHASE_SEC,
  type BoardingKind,
  type BoardingPhase,
  type BoardingPose,
  boardingLocalToWorld,
  DOOR_CLOSE_SEC,
  type DoorPath,
  doorPathSec,
  type LocalPoint,
  PULL_DRAG_SEC,
  PULL_GRAB_SEC,
  sampleBoardingPose,
  sampleMoveToDoorPose,
} from '../../../../domain/vfx/vehicleBoardingMotion';
import {
  type DoorSide,
  openDoorSide,
  orderVehicleDoors,
  resolveVehicleDoors,
} from '../../../../domain/vfx/vehicleDoors';
import type { BoardingState } from '../../BoardingState';
import type { CharacterActor } from '../../CharacterActor';
import { VEHICLES } from '../../constants';
import type { VehicleActor } from '../../VehicleActor';
import {
  type BoardingWorld,
  type DoorChoice,
  isStandBlocked,
  JUMP_MAX_CAR_SPEED,
  pickExitDoor,
  planDoorRoute,
} from './BoardingRoute';
import { vehicleObbSurfaceDist } from './VehicleObbGeometry';

export type { BoardingWorld } from './BoardingRoute';

/**
 * 1 ステップ進めた結果。
 * pull = 運転者を引きずり出す瞬間、doorOpened = 車内から扉を開けきった、seated = 座席に着いた、
 * finished = 降り終えた、cancelled = 続けられず取りやめた
 */
export type BoardingEvent = 'active' | 'pull' | 'doorOpened' | 'seated' | 'finished' | 'cancelled';

/** ワールド座標の点 */
interface WorldPoint {
  x: number;
  y: number;
}

/** 動作の始め方 */
export interface BoardingOptions {
  /** 優先する扉の側（省略時は、前に使った扉。無ければ乗員は右の運転席、乗客は左） */
  side?: DoorSide;
  /** 乗客として乗り降りする（乗客用の扉・後ろの扉を使い、運転者を引きずり出さない） */
  asPassenger?: boolean;
  /** 運転者を引きずり出すだけで、乗り込まない */
  pullOnly?: boolean;
  hurried?: boolean;
  autonomous?: boolean;
  /** 動き始めるまでの待ち時間 [s] */
  delaySec?: number;
}

/** 扉を開けたままにするため、毎ステップ設定する扉の残り時間 [s] */
const DOOR_HOLD_SEC = DOOR_CLOSE_SEC + 0.1;
/** 乗ろうとしている車が動いたときに走って追える速さ [m/s] */
const CHASE_SPEED = 6;
/** これより遅れている間は、扉に手が届かないため動作を進めない [m] */
const REACH_LAG = 0.3;
/** これより速く動く車を追うときは、行き先が壁に塞がれていないかを調べる [m/s] */
const CHASE_CHECK_SPEED = 0.5;
/** 乗ろうとしている車がこの速さを超えて走り出したら、乗客は乗車を取りやめる [m/s] */
const PASSENGER_ABORT_SPEED = 3;
/** これより速く走る車から降りるときは扉を閉めない [m/s] */
const MOVING_EXIT_SPEED = 2;
/** 乗り降りの対象の車が 1/60 秒ごとに失う速度の残りの割合 */
const HOLD_SPEED_KEEP = 0.8;
const STILL_PHASES: ReadonlySet<BoardingPhase> = new Set(['openDoor', 'pullNpc', 'closeDoor', 'dragged']);
/** 扉を開けたままにする段階 */
const DOOR_HELD_PHASES: ReadonlySet<BoardingPhase> = new Set(['openDoor', 'pullNpc', 'enterCar', 'exitCar', 'dragged']);

/**
 * 進行状態を作ってアクターへ設定し、始めの姿勢に置く。
 * @param world ワールド
 * @param actor アクター
 * @param v 車両
 * @param kind 種類
 * @param phase 始めの段階
 * @param choice 使う扉
 * @param path 扉前までの経路
 * @param opts 始め方
 */
function startBoarding(
  world: BoardingWorld,
  actor: CharacterActor,
  v: VehicleActor,
  kind: BoardingKind,
  phase: BoardingPhase,
  choice: DoorChoice,
  path: DoorPath | null,
  opts: BoardingOptions,
): void {
  const { door, side, layout } = choice;
  const state: BoardingState = {
    kind,
    vehicleId: v.id,
    door,
    side,
    phase,
    time: -(opts.delaySec ?? 0),
    clock: 0,
    layout,
    path,
    startAngle: (actor.angle - v.angle) * side,
    asPassenger: opts.asPassenger ?? false,
    pullOnly: opts.pullOnly ?? false,
    enteredRange: false,
    inRangeSec: 0,
    lag: 0,
    pulled: false,
    hurried: opts.hurried ?? false,
    driving: actor.vehicleId === v.id,
    autonomous: opts.autonomous ?? false,
    pose: { lx: 0, ly: 0, angle: 0, scale: 1, lean: 0, armReach: 0, hidden: false, rise: 0 },
  };
  actor.boarding = state;
  state.pose = samplePose(state);
  if (!state.driving) placeActor(world, actor, v, state, 0);
}

/**
 * 扉の前に着いてから乗り終える（または引きずり出し終える）までの時間。
 * @param actor 乗るアクター
 * @param v 車両
 * @param opts 始め方
 * @returns 時間 [s]
 */
function afterDoorSec(actor: CharacterActor, v: VehicleActor, opts: BoardingOptions): number {
  const { openDoor, pullNpc, enterCar } = BOARDING_PHASE_SEC;
  const pullSec = needsPull(actor, v, opts.asPassenger ?? false) ? pullNpc : 0;
  return openDoor + pullSec + (opts.pullOnly ? 0 : enterCar);
}

/**
 * 乗るために、今の運転者を引きずり出す必要があるか。
 * @param actor 乗るアクター
 * @param v 車両
 * @param asPassenger 乗客として乗るか
 * @returns 必要なら true
 */
function needsPull(actor: CharacterActor, v: VehicleActor, asPassenger: boolean): boolean {
  return !asPassenger && v.driverId !== null && v.driverId !== actor.id;
}

/**
 * 使う扉を、使いたい順に並べる。乗客は、前に乗り降りした扉か、その車に最後に乗客が乗り込んだ扉を優先する。
 * @param actor アクター
 * @param v 車両
 * @param opts 始め方
 * @param isEntering 乗るときか（運転者は、前に使った扉によらず運転席の扉から乗る）
 * @returns 扉の番号
 */
function listDoors(actor: CharacterActor, v: VehicleActor, opts: BoardingOptions, isEntering: boolean): number[] {
  const asPassenger = opts.asPassenger ?? false;
  const own = actor.usedDoor?.vehicleId === v.id ? actor.usedDoor.door : null;
  const last = asPassenger ? (own ?? v.passengerDoor) : own;
  return orderVehicleDoors(resolveVehicleDoors(VEHICLES[v.category]), {
    asPassenger,
    side: opts.side,
    last: isEntering && !asPassenger ? null : last,
  });
}

/**
 * 車両へ乗る動作を始める（扉の前へ回り込む、または車体を飛び越えるところから）。
 * @param world ワールド
 * @param actor 乗るアクター
 * @param v 対象の車両
 * @param opts 始め方
 * @returns 始めたら true。両側とも塞がれて扉の前へ行けなければ false
 */
export function beginEnter(
  world: BoardingWorld,
  actor: CharacterActor,
  v: VehicleActor,
  opts: BoardingOptions = {},
): boolean {
  const plan = planDoorRoute(world, actor, v, listDoors(actor, v, opts, true), afterDoorSec(actor, v, opts));
  if (!plan) return false;
  startBoarding(world, actor, v, 'enter', 'moveToDoor', plan, plan.path, opts);
  return true;
}

/**
 * 車両から降りる動作を始める（車内から扉を開けるところから）。乗ったときと同じ扉を使い、塞がれているときだけ他の扉を使う。
 * @param world ワールド
 * @param actor 降りるアクター
 * @param v 対象の車両
 * @param opts 始め方
 * @returns 始めたら true。両側とも塞がれていれば false
 */
export function beginExit(
  world: BoardingWorld,
  actor: CharacterActor,
  v: VehicleActor,
  opts: BoardingOptions = {},
): boolean {
  const choice = pickExitDoor(world, actor, v, listDoors(actor, v, opts, false));
  if (!choice) return false;
  startBoarding(world, actor, v, 'exit', 'openDoor', choice, null, opts);
  return true;
}

/**
 * 車両から引きずり出される動作を始める。開いている扉があればその側へ出す。
 * @param world ワールド
 * @param actor 引きずり出されるアクター
 * @param v 対象の車両
 * @returns 始めたら true。両側とも塞がれていれば false
 */
export function beginEjected(world: BoardingWorld, actor: CharacterActor, v: VehicleActor): boolean {
  const openSide = openDoorSide(resolveVehicleDoors(VEHICLES[v.category]), v.doorTimer > 0 ? v.openDoors : 0);
  const choice = pickExitDoor(world, actor, v, listDoors(actor, v, { side: openSide }, false));
  if (!choice) return false;
  const { side, layout } = choice;
  // 放り出す先が壁や荷台の中なら、扉のすぐ外に倒す
  if (isStandBlocked(world, actor, v, side, layout.ejectEnd)) layout.ejectEnd = layout.exitStand;
  startBoarding(world, actor, v, 'ejected', 'dragged', choice, null, {});
  return true;
}

/**
 * 今の段階の長さ。
 * @param b 進行状態
 * @returns 長さ [s]
 */
function phaseSec(b: BoardingState): number {
  if (b.phase === 'moveToDoor') return b.path ? doorPathSec(b.path) : 0;
  return BOARDING_PHASE_SEC[b.phase];
}

/**
 * 今の時点の姿勢。
 * @param b 進行状態
 * @returns 姿勢
 */
function samplePose(b: BoardingState): BoardingPose {
  const t = b.time / phaseSec(b);
  if (b.phase === 'moveToDoor') {
    return b.path ? sampleMoveToDoorPose(b.path, Math.max(0, Math.min(1, t)), b.startAngle) : b.pose;
  }
  return sampleBoardingPose(b.kind, b.phase, t, b.layout, b);
}

/**
 * 乗ろうとしている車が動いたとき、走って追える分だけ位置を進める。遅れた距離は進行状態へ残す。
 * @param world ワールド
 * @param actor アクター
 * @param v 車両
 * @param b 進行状態
 * @param dt 経過時間 [s]
 * @param prev 直前の姿勢の位置
 * @param to 本来の位置（追える位置へ書き換える）
 */
function chaseTarget(
  world: BoardingWorld,
  actor: CharacterActor,
  v: VehicleActor,
  b: BoardingState,
  dt: number,
  prev: LocalPoint,
  to: WorldPoint,
): void {
  const dx = to.x - actor.x;
  const dy = to.y - actor.y;
  const gap = Math.hypot(dx, dy);
  const reach = Math.hypot(b.pose.lx - prev.lx, b.pose.ly - prev.ly) + CHASE_SPEED * dt;
  let ratio = gap > reach ? reach / gap : 1;
  const isMoving = Math.hypot(v.vx, v.vy) > CHASE_CHECK_SPEED;
  // 座席へ滑り込む間は車体の中を通るので、壁は調べない
  if (isMoving && b.phase !== 'enterCar') {
    if (world.isPointBlocked(actor.x + dx * ratio, actor.y + dy * ratio, actor.radius, v.z)) ratio = 0;
  }
  to.x = actor.x + dx * ratio;
  to.y = actor.y + dy * ratio;
  b.lag = gap * (1 - ratio);
}

/**
 * 乗る動作の途中で、乗車できる範囲から外れたか。
 * @param actor アクター
 * @param b 進行状態
 * @param v 車両
 * @returns 一度入った範囲から外れていれば true
 */
function hasLeftRange(actor: CharacterActor, b: BoardingState, v: VehicleActor): boolean {
  const isInRange = vehicleObbSurfaceDist(actor.x, actor.y, v) <= BOARD_RANGE;
  b.enteredRange ||= isInRange;
  return b.enteredRange && !isInRange;
}

/**
 * アクターを姿勢の位置に置く。歩いている段階だけ、車両に対する移動から速度を求める（歩行の絵に使う）。
 * 飛び越えている間は上下の速度も持たせ、途中で取りやめても通常のジャンプとして落下を続けられるようにする。
 * @param world ワールド
 * @param actor アクター
 * @param v 車両
 * @param b 進行状態
 * @param dt 経過時間 [s]（0 なら速度は 0）
 * @param prev 直前の姿勢の位置
 */
function placeActor(
  world: BoardingWorld,
  actor: CharacterActor,
  v: VehicleActor,
  b: BoardingState,
  dt: number,
  prev: BoardingPose = b.pose,
): void {
  const to = boardingLocalToWorld(v, b.side, b.pose);
  const from = boardingLocalToWorld(v, b.side, prev);
  if (b.kind === 'enter' && dt > 0) chaseTarget(world, actor, v, b, dt, prev, to);
  const walking = dt > 0 && !STILL_PHASES.has(b.phase);
  actor.vx = walking ? (to.x - from.x) / dt : 0;
  actor.vy = walking ? (to.y - from.y) / dt : 0;
  actor.vz = b.pose.rise > 0 && dt > 0 ? (b.pose.rise - prev.rise) / dt : 0;
  actor.x = to.x;
  actor.y = to.y;
  actor.z = world.getGroundElevationAt(to.x, to.y, v.z) + b.pose.rise;
  actor.angle = v.angle + b.pose.angle * b.side;
}

/**
 * 車両がプレイヤーに運転されているか（AI が運転していない有人の車両）。
 * @param v 車両
 * @returns プレイヤーの運転中なら true
 */
function isPlayerDriven(v: VehicleActor): boolean {
  return v.driverId !== null && !v.isNpc;
}

/**
 * 動作を続けられなくなったか。
 * @param actor アクター
 * @param b 進行状態
 * @param v 車両
 * @returns 続けられなければ true
 */
function shouldCancel(actor: CharacterActor, b: BoardingState, v: VehicleActor): boolean {
  if (v.exploded) return true;
  // 引きずり出しは、逮捕（死亡扱い）・気絶しても最後まで進める
  if (b.kind === 'ejected') return false;
  if (!actor.alive || actor.stunTimer > 0 || actor.downed) return true;
  if (b.kind === 'exit') return b.driving && actor.vehicleId !== v.id;
  if (hasLeftRange(actor, b, v) || b.inRangeSec > BOARD_TIME_LIMIT_SEC) return true;
  if (b.pose.rise > 0 && Math.hypot(v.vx, v.vy) > JUMP_MAX_CAR_SPEED) return true;
  return b.asPassenger && Math.hypot(v.vx, v.vy) > PASSENGER_ABORT_SPEED;
}

/**
 * 乗ろうとしている車を止めておく。プレイヤーが運転している車には手を出さない。
 * @param v 車両
 * @param dt 経過時間 [s]
 */
function holdVehicle(v: VehicleActor, dt: number): void {
  if (isPlayerDriven(v)) return;
  if (v.aiDriver) v.aiDriver.boardingDoorTimer = Math.max(v.aiDriver.boardingDoorTimer ?? 0, 0.1);
  const keep = HOLD_SPEED_KEEP ** (dt * 60);
  v.vx *= keep;
  v.vy *= keep;
}

/**
 * 体重の移動による車体の横揺れ [m]（扉のある側が正）。
 * @param b 進行状態
 * @returns 揺れ（0 = 揺らさない）
 */
function boardingSway(b: BoardingState): number {
  const t = Math.max(0, b.time / phaseSec(b));
  if (b.phase === 'openDoor' && b.kind === 'exit' && t < 0.45) return 0.03 * Math.sin((t / 0.45) * Math.PI);
  if (b.phase === 'exitCar' && t < 0.35) return 0.04 * Math.sin((t / 0.35) * Math.PI);
  if (b.phase === 'enterCar' && t > 0.78) return -0.045 * Math.sin(((t - 0.78) / 0.22) * Math.PI);
  if (b.phase === 'pullNpc') {
    const drag = (b.time - PULL_GRAB_SEC) / PULL_DRAG_SEC;
    if (drag >= 0 && drag < 0.3) return 0.055 * (1 - drag / 0.3);
  }
  return 0;
}

/**
 * 動作中の扉・車体の状態を車両へ反映する。
 * @param b 進行状態
 * @param v 車両
 * @param dt 経過時間 [s]
 */
function applyToVehicle(b: BoardingState, v: VehicleActor, dt: number): void {
  if (b.kind === 'enter') holdVehicle(v, dt);
  if (b.time < 0) return;
  const hasDoors = VEHICLES[v.category].hasDoors !== false;
  if (hasDoors && DOOR_HELD_PHASES.has(b.phase)) {
    // 他の扉も開いていれば、一緒に開けたままにする
    v.openDoors = (v.doorTimer > 0 ? v.openDoors : 0) | (1 << b.door);
    v.doorTimer = Math.max(v.doorTimer, DOOR_HOLD_SEC);
  }
  const sway = hasDoors ? boardingSway(b) : 0;
  if (sway !== 0) v.bodySway = sway * b.side;
}

/**
 * 次の段階へ移る。
 * @param b 進行状態
 * @param phase 次の段階
 * @returns 継続中のイベント
 */
function goTo(b: BoardingState, phase: BoardingPhase): BoardingEvent {
  b.phase = phase;
  b.time = 0;
  return 'active';
}

/**
 * 乗る動作の、段階の終わりの遷移。
 * @param actor アクター
 * @param b 進行状態
 * @param v 車両
 * @returns イベント
 */
function finishEnterPhase(actor: CharacterActor, b: BoardingState, v: VehicleActor): BoardingEvent {
  const noDoors = VEHICLES[v.category].hasDoors === false;
  switch (b.phase) {
    case 'moveToDoor':
      if (!noDoors) return goTo(b, 'openDoor');
      return finishOpenDoorEnter(actor, b, v);
    case 'openDoor':
      return finishOpenDoorEnter(actor, b, v);
    case 'pullNpc':
      return b.pullOnly ? 'finished' : goTo(b, 'enterCar');
    default:
      return 'seated';
  }
}

/**
 * 扉を開け終えた（または扉の無い車両で乗降位置に着いた）後の乗車遷移。
 * @param actor アクター
 * @param b 進行状態
 * @param v 車両
 * @returns イベント
 */
function finishOpenDoorEnter(actor: CharacterActor, b: BoardingState, v: VehicleActor): BoardingEvent {
  const occupied = needsPull(actor, v, b.asPassenger);
  if (b.pullOnly && !occupied) return 'finished';
  return goTo(b, occupied ? 'pullNpc' : 'enterCar');
}

/**
 * 降りる・引きずり出される動作の、段階の終わりの遷移。
 * @param b 進行状態
 * @param v 車両
 * @returns イベント
 */
function finishExitPhase(b: BoardingState, v: VehicleActor): BoardingEvent {
  const noDoors = VEHICLES[v.category].hasDoors === false;
  switch (b.phase) {
    case 'openDoor':
      goTo(b, 'exitCar');
      b.driving = false;
      return 'doorOpened';
    case 'exitCar':
      if (noDoors || b.hurried || Math.hypot(v.vx, v.vy) > MOVING_EXIT_SPEED) return 'finished';
      v.doorTimer = DOOR_CLOSE_SEC;
      return goTo(b, 'closeDoor');
    case 'closeDoor':
      return goTo(b, 'settle');
    default:
      return 'finished';
  }
}

/**
 * 進行状態の時間を進める。車から遅れている間は、段階の時間だけを止める（飛び越えている間は宙で止めない）。
 * @param b 進行状態
 * @param dt 経過時間 [s]
 */
function advanceTime(b: BoardingState, dt: number): void {
  if (b.lag <= REACH_LAG || b.pose.rise > 0) b.time += dt;
  b.clock += dt;
  if (b.enteredRange && b.time >= 0) b.inRangeSec += dt;
}

/**
 * 使った扉を覚える。次に同じ車から降りる（隊員・乗客は戻る）ときに同じ扉を使う。
 * @param actor アクター
 * @param b 進行状態
 * @param v 車両
 * @param event 起きたこと
 */
function recordUsedDoor(actor: CharacterActor, b: BoardingState, v: VehicleActor, event: BoardingEvent): void {
  actor.usedDoor = { vehicleId: v.id, door: b.door };
  if (event === 'seated' && b.asPassenger) v.passengerDoor = b.door;
}

/**
 * 乗り降りの動作を 1 ステップ進める。座った・降り終えた・取りやめたときは進行状態を外す。
 * @param world ワールド
 * @param actor 動作中のアクター
 * @param dt 経過時間 [s]
 * @returns この 1 ステップで起きたこと
 */
export function stepBoarding(world: BoardingWorld, actor: CharacterActor, dt: number): BoardingEvent {
  const b = actor.boarding;
  const v = b ? world.vehicles.get(b.vehicleId) : undefined;
  if (!b || !v || shouldCancel(actor, b, v)) {
    actor.boarding = null;
    return 'cancelled';
  }
  const prev = b.pose;
  advanceTime(b, dt);
  b.pose = samplePose(b);
  if (!b.driving) placeActor(world, actor, v, b, dt, prev);
  applyToVehicle(b, v, dt);

  if (b.phase === 'pullNpc' && !b.pulled && b.time >= PULL_GRAB_SEC) {
    b.pulled = true;
    return 'pull';
  }
  if (b.time < phaseSec(b)) return 'active';
  const event = b.kind === 'enter' ? finishEnterPhase(actor, b, v) : finishExitPhase(b, v);
  if (event === 'seated' || event === 'doorOpened') recordUsedDoor(actor, b, v, event);
  if (event === 'seated' || event === 'finished') {
    actor.boarding = null;
    actor.vx = 0;
    actor.vy = 0;
  }
  return event;
}

/**
 * 進行状態の今の姿勢へアクターを置き直す（降車の確定処理が動かした位置を車内へ戻す）。
 * @param world ワールド
 * @param actor アクター
 */
export function snapToBoardingPose(world: BoardingWorld, actor: CharacterActor): void {
  const b = actor.boarding;
  const v = b ? world.vehicles.get(b.vehicleId) : undefined;
  if (!b || !v) return;
  b.pose = samplePose(b);
  placeActor(world, actor, v, b, 0);
}
