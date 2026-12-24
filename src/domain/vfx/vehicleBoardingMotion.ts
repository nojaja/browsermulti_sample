/**
 * 車両の乗り降りの動き（player_controls.md §5.5）
 *
 * 扉前への回り込み → 扉を開ける →（運転者がいれば引きずり出す）→ 乗り込む → 扉を閉める、
 * および 扉を押し開ける → 降りる → 扉を閉める → 一歩離れる の各段階について、
 * 車両ローカル座標（lx = 前方、ly = 扉のある側）での位置・向き・姿勢を求める純粋関数をまとめる。
 * 扉が左側のときの左右反転は boardingLocalToWorld が行う。
 */

import { JUMP_AIR_SEC, jumpDistance, jumpRise, type PathJump } from './boardingJump';
import type { DoorSide, VehicleDoor } from './vehicleDoors';

/** 乗り降りの段階 */
export type BoardingPhase =
  | 'moveToDoor'
  | 'openDoor'
  | 'pullNpc'
  | 'enterCar'
  | 'exitCar'
  | 'closeDoor'
  | 'settle'
  | 'dragged';

/** 乗り降りの種類（乗る / 降りる / 引きずり出される） */
export type BoardingKind = 'enter' | 'exit' | 'ejected';

/** 乗車できる範囲（車体の外周からの距離）[m]。乗る動作の途中でここから外れたら取りやめる */
export const BOARD_RANGE = 2.2;
/** 乗車できる範囲に入ってから、この時間内に乗れなければ取りやめる [s] */
export const BOARD_TIME_LIMIT_SEC = 3;
/** 扉前への回り込みの速さ [m/s] */
export const BOARD_MOVE_SPEED = 5.0;
/** 扉前への移動の最短時間 [s] */
const BOARD_MOVE_MIN_SEC = 0.14;
/** 扉が開ききるまでの時間 [s] */
export const DOOR_OPEN_SEC = 0.25;
/** 扉が閉まるまでの時間 [s] */
export const DOOR_CLOSE_SEC = 0.22;
/** 車内へ踏み込んで運転者を掴むまでの時間 [s] */
export const PULL_GRAB_SEC = 0.18;
/** 運転者を引きずり出して放り出す時間 [s] */
export const PULL_DRAG_SEC = 0.37;
/** 引きずり出された人が地面に倒れる時点（引きずる時間に対する割合） */
export const DRAG_LAND_RATIO = 0.55;
/** 扉の最大の開き角 [rad] */
export const DOOR_MAX_RAD = (68 * Math.PI) / 180;

/** 各段階の長さ [s]（moveToDoor は経路の長さで決まる） */
export const BOARDING_PHASE_SEC: Readonly<Record<Exclude<BoardingPhase, 'moveToDoor'>, number>> = {
  openDoor: DOOR_OPEN_SEC,
  pullNpc: PULL_GRAB_SEC + PULL_DRAG_SEC,
  enterCar: 0.28,
  exitCar: 0.3,
  closeDoor: DOOR_CLOSE_SEC,
  settle: 0.24,
  dragged: PULL_DRAG_SEC,
};

/** 車体に対してアクターを車体の下（車内）に隠す不透明度の境目 */
const HIDDEN_OPACITY = 0.3;
/** 扉の方（車体側）を向くローカル角 [rad] */
const FACE_DOOR = -Math.PI / 2;
/** 扉の寸法の基準（コンパクトカーの扉の長さ）[m] */
const BASE_DOOR_LEN = 1.008;

/** 車両ローカル座標の点（lx = 前方、ly = 扉のある側） */
export interface LocalPoint {
  lx: number;
  ly: number;
}

/** 車両の位置と向き */
export interface VehiclePose {
  x: number;
  y: number;
  angle: number;
}

/** 車両の寸法 */
export interface VehicleFootprint {
  lengthMeters: number;
  widthMeters: number;
}

/** 乗り降りの基準点（すべて車両ローカル座標） */
export interface DoorLayout {
  hinge: LocalPoint;
  doorLen: number;
  /** 扉を開ける前の立ち位置 */
  stand: LocalPoint;
  /** 扉を開けながら引く位置 */
  stepBack: LocalPoint;
  /** 車内へ踏み込んで掴む位置 */
  grab: LocalPoint;
  /** 運転者を引いたときに反る位置 */
  haul: LocalPoint;
  /** 降りた後の立ち位置 */
  exitStand: LocalPoint;
  opening: LocalPoint;
  seat: LocalPoint;
  /** 引きずり出された人が倒れる位置 */
  ejectEnd: LocalPoint;
}

/** ある時点のアクターの姿勢 */
export interface BoardingPose extends LocalPoint {
  /** 車両ローカルの向き [rad]（扉のある側が正） */
  angle: number;
  scale: number;
  /** 前後の傾き [rad]（負が前傾） */
  lean: number;
  /** 腕を伸ばす強さ（0〜1） */
  armReach: number;
  /** 車内にいて見えない */
  hidden: boolean;
  /** 地面からの高さ [m]（飛び越えている間だけ正） */
  rise: number;
}

/** 扉前までの経路 */
export interface DoorPath {
  points: LocalPoint[];
  cum: number[];
  total: number;
  /** 途中で障害物を飛び越えるジャンプ */
  jump?: PathJump;
}

/**
 * 扉前への行き方。
 * walk = いつもの向きに回り込む、detour = 逆の向きに回り込む、
 * straight = まっすぐ車体を横切る、across = 扉の真横まで車体に沿って動いてから横切る
 */
export type DoorRoute = 'walk' | 'detour' | 'straight' | 'across';

/**
 * 0〜1 に収める。
 * @param v 値
 * @returns 0〜1 の値
 */
function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * 線形補間。
 * @param a 始点
 * @param b 終点
 * @param t 割合
 * @returns 補間値
 */
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * 2 点の線形補間。
 * @param a 始点
 * @param b 終点
 * @param t 割合
 * @returns 補間した点
 */
function lerpPoint(a: LocalPoint, b: LocalPoint, t: number): LocalPoint {
  return { lx: lerp(a.lx, b.lx, t), ly: lerp(a.ly, b.ly, t) };
}

/**
 * 終わりで減速する補間。
 * @param t 割合
 * @returns 0〜1 の値
 */
function easeOutCubic(t: number): number {
  return 1 - (1 - clamp01(t)) ** 3;
}

/**
 * 始まりで加速する補間。
 * @param t 割合
 * @returns 0〜1 の値
 */
function easeInCubic(t: number): number {
  return clamp01(t) ** 3;
}

/**
 * 始まりと終わりがなめらかな補間。
 * @param t 割合
 * @returns 0〜1 の値
 */
function easeInOutQuad(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
}

/**
 * 行き過ぎてから戻る補間（扉を開ける勢い）。
 * @param t 割合
 * @returns 0〜約1.06 の値
 */
function easeOutBack(t: number): number {
  const x = clamp01(t) - 1;
  return 1 + 2.4 * x ** 3 + 1.4 * x ** 2;
}

/**
 * 0 → 1 → 0 と動く山形の値。
 * @param t 割合
 * @returns 0〜1 の値
 */
function bump(t: number): number {
  return Math.sin(clamp01(t) * Math.PI);
}

/**
 * 角度を最短の向きで補間する。
 * @param from 始めの角度 [rad]
 * @param to 終わりの角度 [rad]
 * @param t 割合
 * @returns 補間した角度 [rad]
 */
export function lerpAngle(from: number, to: number, t: number): number {
  return from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * clamp01(t);
}

/**
 * 始点・制御点・終点の 2 次ベジェ曲線上の点（扉の開口部を通って出入りする軌跡）。
 * @param a 始点
 * @param via 制御点
 * @param b 終点
 * @param e 割合
 * @returns 曲線上の点
 */
function bezier(a: LocalPoint, via: LocalPoint, b: LocalPoint, e: number): LocalPoint {
  return lerpPoint(lerpPoint(a, via, e), lerpPoint(via, b, e), e);
}

/**
 * 扉の位置から乗り降りの基準点を求める。
 * 前後方向は扉のヒンジを基準に扉の長さに比例させ、左右方向は車体の側面からの距離で決める。
 * @param spec 車両の寸法
 * @param door 扉
 * @returns 基準点
 */
export function computeDoorLayout(spec: VehicleFootprint, door: VehicleDoor): DoorLayout {
  const side = spec.widthMeters / 2;
  const { hingeX, length: doorLen } = door;
  const k = doorLen / BASE_DOOR_LEN;
  /**
   * ヒンジから後ろへの距離と側面からの距離で点を作る。
   * @param back ヒンジから後ろへの距離 [m]（基準の扉のとき）
   * @param out 側面から外への距離 [m]
   * @returns ローカル座標の点
   */
  const at = (back: number, out: number): LocalPoint => ({ lx: hingeX - back * k, ly: side + out });
  return {
    hinge: { lx: hingeX, ly: side },
    doorLen,
    stand: at(0.88, 0.62),
    stepBack: at(1.06, 0.78),
    grab: at(0.76, 0.34),
    haul: at(1.12, 0.82),
    exitStand: at(1.0, 0.84),
    opening: at(0.76, 0.08),
    seat: at(0.64, -0.56),
    ejectEnd: at(1.32, 1.55),
  };
}

/**
 * 車両ローカル座標をワールド座標へ変換する。
 * @param v 車両の位置と向き
 * @param side 扉のある側
 * @param p ローカル座標の点
 * @returns ワールド座標
 */
export function boardingLocalToWorld(v: VehiclePose, side: DoorSide, p: LocalPoint): { x: number; y: number } {
  const c = Math.cos(v.angle);
  const s = Math.sin(v.angle);
  const ly = p.ly * side;
  return { x: v.x + p.lx * c - ly * s, y: v.y + p.lx * s + ly * c };
}

/**
 * ワールド座標を車両ローカル座標へ変換する。
 * @param v 車両の位置と向き
 * @param side 扉のある側
 * @param x ワールド X
 * @param y ワールド Y
 * @returns ローカル座標の点
 */
export function boardingWorldToLocal(v: VehiclePose, side: DoorSide, x: number, y: number): LocalPoint {
  const c = Math.cos(v.angle);
  const s = Math.sin(v.angle);
  const dx = x - v.x;
  const dy = y - v.y;
  return { lx: dx * c + dy * s, ly: (-dx * s + dy * c) * side };
}

/**
 * 角を丸めた折れ線にする（Chaikin 法）。車体の角を直角に曲がらず弧を描いて回り込ませる。
 * @param pts 折れ線の点
 * @returns 角を丸めた点
 */
function smoothPolyline(pts: LocalPoint[]): LocalPoint[] {
  if (pts.length <= 2) return pts;
  let cur = pts;
  for (let k = 0; k < 3; k++) {
    const next = [cur[0]];
    for (let i = 1; i < cur.length; i++) {
      next.push(lerpPoint(cur[i - 1], cur[i], 0.25), lerpPoint(cur[i - 1], cur[i], 0.75));
    }
    next.push(cur[cur.length - 1]);
    cur = next;
  }
  return cur;
}

/**
 * 現在地から扉の前への経路の通過点を選ぶ。
 * @param start 現在地
 * @param spec 車両の寸法
 * @param doorX 扉の前の立ち位置の前後位置
 * @param route 行き方
 * @returns 途中の通過点（まっすぐ行けるなら空）
 */
function doorPathWaypoints(start: LocalPoint, spec: VehicleFootprint, doorX: number, route: DoorRoute): LocalPoint[] {
  if (route === 'straight') return [];
  if (route === 'across') return [{ lx: doorX, ly: Math.min(start.ly, -spec.widthMeters / 2 - 0.62) }];
  return aroundWaypoints(start, spec, route === 'detour');
}

/**
 * 車体を避けて回り込む通過点を選ぶ。
 * 扉と反対側にいるときは車の後ろを回り、車体の前寄りにいるときだけ前を回る。逆の向きに回るときは反対にする。
 * @param start 現在地
 * @param spec 車両の寸法
 * @param reversed 逆の向きに回るか
 * @returns 途中の通過点（扉側にいれば空）
 */
function aroundWaypoints(start: LocalPoint, spec: VehicleFootprint, reversed: boolean): LocalPoint[] {
  const halfL = spec.lengthMeters / 2;
  const isOpposite = start.ly < -spec.widthMeters / 2 + 0.1;
  const isBehind = start.lx < -halfL + 0.1;
  const isAhead = start.lx > halfL - 0.1;
  if (!isOpposite && !isBehind && !isAhead) return [];
  const { front, rear } = loopWaypoints(spec);
  // 車の前後にいて扉へ直接向かうときは、扉側の角だけを通る
  if (!isOpposite && !reversed) return isAhead ? front.slice(2) : rear.slice(2);
  // 反対側では車体の前寄りにいるとき、そうでなければ車の前にいるときに、前を回る
  const isFrontUsual = start.lx > (isOpposite ? spec.lengthMeters * 0.25 : halfL - 0.1);
  return isFrontUsual !== reversed ? joinLoop(isBehind, rear[0], front) : joinLoop(isAhead, front[0], rear);
}

/**
 * 回る向きと逆の端にいるときだけ、始めの角を足す（車体の角を斜めに横切らないようにする）。
 * @param needsCorner 始めの角を通る必要があるか
 * @param corner 始めの角
 * @param loop 回り込みの通過点
 * @returns 通過点
 */
function joinLoop(needsCorner: boolean, corner: LocalPoint, loop: LocalPoint[]): LocalPoint[] {
  return needsCorner ? [corner, ...loop] : loop;
}

/**
 * 扉と反対側の角から、車の前・後ろを回って扉側の角へ至る通過点。
 * @param spec 車両の寸法
 * @returns 前回りと後ろ回りの通過点（反対側の角・中央・扉側の角の順）
 */
function loopWaypoints(spec: VehicleFootprint): { front: LocalPoint[]; rear: LocalPoint[] } {
  const mx = spec.lengthMeters / 2 + 0.58;
  const my = spec.widthMeters / 2 + 0.62;
  return {
    front: [
      { lx: mx, ly: -my },
      { lx: mx + 0.08, ly: 0 },
      { lx: mx, ly: my * 0.72 },
      { lx: mx - 0.18, ly: my },
    ],
    rear: [
      { lx: -mx, ly: -my },
      { lx: -mx - 0.08, ly: 0 },
      { lx: -mx, ly: my },
    ],
  };
}

/**
 * 現在地から扉の前の立ち位置までの経路を作る。
 * @param start 現在地（車両ローカル座標）
 * @param spec 車両の寸法
 * @param layout 基準点
 * @param route 行き方
 * @returns 経路
 */
export function buildDoorPath(
  start: LocalPoint,
  spec: VehicleFootprint,
  layout: DoorLayout,
  route: DoorRoute = 'walk',
): DoorPath {
  const points = smoothPolyline([start, ...doorPathWaypoints(start, spec, layout.stand.lx, route), layout.stand]);
  const cum = [0];
  for (let i = 1; i < points.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(points[i].lx - points[i - 1].lx, points[i].ly - points[i - 1].ly));
  }
  return { points, cum, total: cum[cum.length - 1] };
}

/**
 * 経路を進むのにかかる時間。
 * @param path 経路
 * @returns 時間 [s]
 */
export function doorPathSec(path: DoorPath): number {
  const { total, jump } = path;
  if (jump) return JUMP_AIR_SEC + (total - (jump.to - jump.from)) / BOARD_MOVE_SPEED;
  return Math.max(BOARD_MOVE_MIN_SEC, total / BOARD_MOVE_SPEED);
}

/**
 * 段階の進みに対する、経路上の距離と地面からの高さ。ジャンプの前後は一定の速さで走る。
 * @param path 経路
 * @param t 段階の進み（0〜1）
 * @returns 始点からの距離 [m] と高さ [m]
 */
function pathProgress(path: DoorPath, t: number): { dist: number; rise: number } {
  const { total, jump } = path;
  if (!jump) return { dist: easeInOutQuad(t) * total, rise: 0 };
  const sec = t * doorPathSec(path);
  const airSec = sec - jump.from / BOARD_MOVE_SPEED;
  if (airSec <= 0) return { dist: sec * BOARD_MOVE_SPEED, rise: 0 };
  if (airSec < JUMP_AIR_SEC) return { dist: jumpDistance(jump, airSec), rise: jumpRise(airSec) };
  return { dist: Math.min(total, jump.to + (airSec - JUMP_AIR_SEC) * BOARD_MOVE_SPEED), rise: 0 };
}

/**
 * 経路上の位置と進む向きを求める。
 * @param path 経路
 * @param dist 始点からの距離 [m]
 * @returns 位置と進む向き（ローカル角）
 */
export function doorPathAt(path: DoorPath, dist: number): LocalPoint & { dir: number } {
  const { points, cum } = path;
  let i = 1;
  while (i < cum.length - 1 && cum[i] < dist) i++;
  const a = points[i - 1];
  const b = points[i];
  const t = clamp01((dist - cum[i - 1]) / Math.max(1e-5, cum[i] - cum[i - 1]));
  return { ...lerpPoint(a, b, t), dir: Math.atan2(b.ly - a.ly, b.lx - a.lx) };
}

/**
 * 位置と向きから、変化のない姿勢を作る。
 * @param p 位置
 * @param angle ローカルの向き
 * @param over 上書きする姿勢
 * @returns 姿勢
 */
function poseAt(p: LocalPoint, angle: number, over: Partial<BoardingPose> = {}): BoardingPose {
  return { lx: p.lx, ly: p.ly, angle, scale: 1, lean: 0, armReach: 0, hidden: false, rise: 0, ...over };
}

/**
 * 扉の前まで回り込む（または飛び越える）姿勢。終わりの 2 割で扉の方へ向き直る。
 * @param path 経路
 * @param t 段階の進み（0〜1）
 * @param startAngle 始めのローカルの向き
 * @returns 姿勢
 */
export function sampleMoveToDoorPose(path: DoorPath, t: number, startAngle: number): BoardingPose {
  const { dist, rise } = pathProgress(path, t);
  const s = doorPathAt(path, dist);
  // もともと扉のそばにいるときは、進む向きへ振り向かずに扉の方を向く
  if (path.total < 0.6) return poseAt(s, lerpAngle(startAngle, FACE_DOOR, easeOutCubic(t)));
  const heading = lerpAngle(startAngle, s.dir, t / 0.2);
  return poseAt(s, lerpAngle(heading, FACE_DOOR, easeInOutQuad((t - 0.78) / 0.22)), { rise });
}

/**
 * 外から扉を開けながら一歩引く姿勢。
 * @param l 基準点
 * @param t 段階の進み
 * @returns 姿勢
 */
function openDoorPose(l: DoorLayout, t: number): BoardingPose {
  const pull = bump(t);
  return poseAt(lerpPoint(l.stand, l.stepBack, easeInOutQuad(t)), FACE_DOOR + pull * 0.25, {
    armReach: pull,
    lean: -0.18 * pull,
  });
}

/**
 * 車内へ踏み込んで運転者を掴み、体を反らせて引きずり出してから扉の前へ戻る姿勢。
 * @param l 基準点
 * @param t 段階の進み
 * @returns 姿勢
 */
function pullNpcPose(l: DoorLayout, t: number): BoardingPose {
  const sec = t * BOARDING_PHASE_SEC.pullNpc;
  if (sec <= PULL_GRAB_SEC) {
    const e = easeOutCubic(sec / PULL_GRAB_SEC);
    return poseAt(lerpPoint(l.stepBack, l.grab, e), FACE_DOOR - 0.15 * e, { lean: -0.35 * e, armReach: e });
  }
  const drag = (sec - PULL_GRAB_SEC) / PULL_DRAG_SEC;
  if (drag < 0.6) {
    const e = easeOutCubic(drag / 0.6);
    return poseAt(lerpPoint(l.grab, l.haul, e), FACE_DOOR - 0.15 - 0.85 * e, {
      lean: lerp(-0.35, 0.22, e),
      armReach: 1 - e * 0.4,
    });
  }
  const e = easeInOutQuad((drag - 0.6) / 0.4);
  return poseAt(lerpPoint(l.haul, l.stand, e), lerpAngle(FACE_DOOR - 1, FACE_DOOR, e), { lean: lerp(0.22, 0, e) });
}

/**
 * 扉の開口部を通って運転席へ滑り込む姿勢。後半は屋根の下に隠れる。
 * @param l 基準点
 * @param t 段階の進み
 * @param from 乗り込み始めの位置
 * @returns 姿勢
 */
function enterCarPose(l: DoorLayout, t: number, from: LocalPoint): BoardingPose {
  const hide = clamp01((t - 0.38) / 0.62);
  const angle = lerpAngle(FACE_DOOR, 0, easeInOutQuad((t - 0.25) / 0.75));
  return poseAt(bezier(from, l.opening, l.seat, easeInOutQuad(t)), angle, {
    scale: lerp(1, 0.78, hide),
    lean: -0.22 * (1 - hide),
    hidden: 1 - easeInCubic(hide) < HIDDEN_OPACITY,
  });
}

/**
 * 運転席から扉の開口部を通って降りる姿勢。扉を閉めるときは終わりで車体側へ振り返り、急ぐときは外を向いたままにする。
 * @param l 基準点
 * @param t 段階の進み
 * @param hurried 扉を閉めずに離れるか
 * @returns 姿勢
 */
function exitCarPose(l: DoorLayout, t: number, hurried: boolean): BoardingPose {
  const show = clamp01(t / 0.58);
  const out = Math.PI / 2;
  const turnBack = hurried || t < 0.62 ? 0 : easeInOutQuad((t - 0.62) / 0.38);
  const angle = lerpAngle(0, out, easeOutCubic(t / 0.62)) + turnBack * Math.PI;
  return poseAt(bezier(l.seat, l.opening, l.exitStand, easeOutCubic(t)), angle, {
    scale: lerp(0.78, 1, show),
    lean: t > 0.25 && t < 0.85 ? -0.22 * (1 - t) : 0,
    hidden: easeOutCubic(show) < HIDDEN_OPACITY,
  });
}

/**
 * 外から扉を押し閉める姿勢。
 * @param l 基準点
 * @param t 段階の進み
 * @returns 姿勢
 */
function closeDoorPose(l: DoorLayout, t: number): BoardingPose {
  const push = bump(t);
  const lean = { lx: l.stand.lx - 0.06, ly: l.stand.ly + 0.08 };
  return poseAt(lerpPoint(l.exitStand, lean, push * 0.55), FACE_DOOR + push * 0.18, {
    armReach: push,
    lean: -0.22 * push,
  });
}

/**
 * 扉を閉めた後、車から一歩離れて外を向く姿勢。
 * @param l 基準点
 * @param t 段階の進み
 * @returns 姿勢
 */
function settlePose(l: DoorLayout, t: number): BoardingPose {
  const e = easeOutCubic(t);
  return poseAt({ lx: l.exitStand.lx, ly: l.exitStand.ly + 0.18 * e }, lerpAngle(FACE_DOOR, Math.PI * 0.18, e));
}

/**
 * 運転席から引きずり出され、車外へ放り出される姿勢。
 * @param l 基準点
 * @param t 段階の進み
 * @returns 姿勢
 */
function draggedPose(l: DoorLayout, t: number): BoardingPose {
  const e = easeOutCubic(t);
  const mid = { lx: l.opening.lx - 0.1, ly: l.hinge.ly + 0.55 };
  const p = e < 0.4 ? lerpPoint(l.seat, mid, e / 0.4) : lerpPoint(mid, l.ejectEnd, (e - 0.4) / 0.6);
  return poseAt(p, e * Math.PI * 0.65, {
    scale: lerp(0.85, 1, clamp01(t * 2.5)),
    hidden: clamp01(t * 4.5) < HIDDEN_OPACITY,
  });
}

/** 同じ段階の中での動作の違い */
export interface BoardingVariant {
  /** 運転者を引きずり出した後か（乗り込み始めの位置が変わる） */
  pulled?: boolean;
  /** 扉を閉めずに離れるか（降りた後に車体側へ振り返らない） */
  hurried?: boolean;
}

/**
 * 扉前への回り込み以外の段階の姿勢を求める。
 * @param kind 乗り降りの種類（openDoor は、乗るときは外から引き、降りるときは車内から押す）
 * @param phase 段階
 * @param progress 段階の進み（0〜1 に収める）
 * @param l 基準点
 * @param how 動作の違い
 * @returns 姿勢
 */
export function sampleBoardingPose(
  kind: BoardingKind,
  phase: Exclude<BoardingPhase, 'moveToDoor'>,
  progress: number,
  l: DoorLayout,
  how: BoardingVariant = {},
): BoardingPose {
  const t = clamp01(progress);
  switch (phase) {
    case 'openDoor':
      return kind === 'exit' ? poseAt(l.seat, 0, { scale: 0.78, hidden: true }) : openDoorPose(l, t);
    case 'pullNpc':
      return pullNpcPose(l, t);
    case 'enterCar':
      return enterCarPose(l, t, how.pulled ? l.stand : l.stepBack);
    case 'exitCar':
      return exitCarPose(l, t, how.hurried ?? false);
    case 'closeDoor':
      return closeDoorPose(l, t);
    case 'settle':
      return settlePose(l, t);
    case 'dragged':
      return draggedPose(l, t);
  }
}

/** 扉の開閉の進み */
export interface DoorSwing {
  /** 開き具合（0 = 閉、1 = 全開。時間に比例） */
  ratio: number;
  /** 閉まる途中か */
  closing: boolean;
}

/**
 * 扉の開閉を 1 ステップ進める。残り時間が閉まる時間より長い間は開き（開いたまま保ち）、切ったら閉まる。
 * @param prev 直前の開き具合
 * @param doorTimer 扉を開けておく残り時間 [s]
 * @param dt 経過時間 [s]
 * @returns 次の開閉の進み
 */
export function stepDoorSwing(prev: number, doorTimer: number, dt: number): DoorSwing {
  const closing = doorTimer <= DOOR_CLOSE_SEC;
  return { ratio: clamp01(closing ? prev - dt / DOOR_CLOSE_SEC : prev + dt / DOOR_OPEN_SEC), closing };
}

/**
 * 扉の角度。開くときは勢いで少し行き過ぎ、閉まるときは加速する。
 * @param swing 開閉の進み
 * @returns 角度 [rad]（0 = 閉）
 */
export function doorSwingAngle(swing: DoorSwing): number {
  const open = swing.closing ? 1 - easeInCubic(1 - swing.ratio) : easeOutBack(swing.ratio);
  return open * DOOR_MAX_RAD;
}
