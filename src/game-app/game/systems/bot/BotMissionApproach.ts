import { BUS_STOP_STOP_RADIUS_METERS } from '../mission/MissionBusStops';
import type { VehicleMissionMode } from '../mission/MissionTypes';
import {
  ADTRUCK_PASS_RADIUS_METERS,
  MISSION_ARRIVAL_RADIUS_METERS,
  TAXI_ARRIVAL_RADIUS_METERS,
} from '../mission/VehicleMissionSystem';

/** この距離より手前の目標速度（m/s）を超える区間では介入しない */
const APPROACH_FREE_SPEED_MPS = 30;
/** 目標速度の距離比例係数（1/s） */
const APPROACH_SPEED_GAIN = 0.6;
/** 目標速度を超えてもブレーキしない許容幅（m/s） */
const APPROACH_SPEED_TOLERANCE = 1.0;
/** これ以下の前進速度ならブレーキ入力を出さない（停止中のブレーキは後退になるため） */
const BRAKE_MIN_FORWARD_SPEED = 0.5;
/** 停車保持を始める到着半径に対する比率（taxi / bus） */
const HOLD_RADIUS_RATIO = 0.8;
/** delivery の降車を許可する最大速度（m/s） */
const DELIVERY_EXIT_MAX_SPEED = 2.0;
/** adtruck は停車不要のため通過時もこの速度を下限とする（m/s） */
const ADTRUCK_MIN_PASS_SPEED = 6.0;
/** 比例スロットルの最小・最大 */
const MIN_APPROACH_THROTTLE = 0.2;
const THROTTLE_SPEED_SPAN = 3.0;

/** 目的地接近時の運転指示 */
export interface MissionApproachCommand {
  /** 前後入力（負: 前進、正: ブレーキ、0: 惰性/停車保持） */
  moveY: number;
  /** 停車を保持すべきか（操舵も止める） */
  hold: boolean;
  /** 降車入力を出すべきか（delivery の到着条件） */
  exit: boolean;
}

/**
 * ミッションモード別の到着半径を返す（VehicleMissionSystem の到着判定と一致させる）。
 * @param mode ミッションモード
 * @returns 到着半径（m）
 */
export function missionArrivalRadius(mode: VehicleMissionMode): number {
  switch (mode) {
    case 'taxi':
      return TAXI_ARRIVAL_RADIUS_METERS;
    case 'bus':
      return BUS_STOP_STOP_RADIUS_METERS;
    case 'adtruck':
      return ADTRUCK_PASS_RADIUS_METERS;
    default:
      return MISSION_ARRIVAL_RADIUS_METERS;
  }
}

/**
 * 前進速度に応じたブレーキ入力を返す（前進中のみブレーキ、ほぼ停止なら 0）。
 * @param forwardSpeed 車体前方向の速度（m/s）
 * @returns 前後入力
 */
function brakeInput(forwardSpeed: number): number {
  return forwardSpeed > BRAKE_MIN_FORWARD_SPEED ? 1 : 0;
}

/**
 * 到着半径内で停車保持・降車すべき場合の指示を返す。
 * @param mode ミッションモード
 * @param dist 目的地までの距離（m）
 * @param radius 到着半径（m）
 * @param forwardSpeed 前進速度（m/s）
 * @returns 停車指示（該当しなければ null）
 */
function resolveArrivalHold(
  mode: VehicleMissionMode,
  dist: number,
  radius: number,
  forwardSpeed: number,
): MissionApproachCommand | null {
  if (mode === 'delivery' && dist <= radius) {
    return { moveY: brakeInput(forwardSpeed), hold: true, exit: Math.abs(forwardSpeed) <= DELIVERY_EXIT_MAX_SPEED };
  }
  if ((mode === 'taxi' || mode === 'bus') && dist <= radius * HOLD_RADIUS_RATIO) {
    return { moveY: brakeInput(forwardSpeed), hold: true, exit: false };
  }
  return null;
}

/**
 * ミッション目的地へ接近する際の減速・停車指示を算出する（docs/specs/v3_editor_and_gameplay_updates.md §14-1）。
 * 残距離から目標速度を求め、超過ならブレーキ、未満なら比例スロットル、到着半径内では停車保持（delivery は降車）を返す。
 * @param mode ミッションモード
 * @param dist 目的地までの距離（m）
 * @param forwardSpeed 車体前方向の速度（m/s）
 * @returns 接近指示（遠方で介入不要なら null）
 */
export function computeMissionApproach(
  mode: VehicleMissionMode,
  dist: number,
  forwardSpeed: number,
): MissionApproachCommand | null {
  const radius = missionArrivalRadius(mode);
  const hold = resolveArrivalHold(mode, dist, radius, forwardSpeed);
  if (hold) return hold;
  const rawTarget = Math.max(0, (dist - radius * 0.5) * APPROACH_SPEED_GAIN);
  if (rawTarget >= APPROACH_FREE_SPEED_MPS) return null;
  const targetSpeed = mode === 'adtruck' ? Math.max(ADTRUCK_MIN_PASS_SPEED, rawTarget) : rawTarget;
  if (forwardSpeed > targetSpeed + APPROACH_SPEED_TOLERANCE) {
    return { moveY: brakeInput(forwardSpeed), hold: false, exit: false };
  }
  const throttle = Math.max(MIN_APPROACH_THROTTLE, Math.min(1, (targetSpeed - forwardSpeed) / THROTTLE_SPEED_SPAN));
  return { moveY: -throttle, hold: false, exit: false };
}
