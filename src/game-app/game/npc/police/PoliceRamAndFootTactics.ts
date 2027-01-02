import type { IWorldState } from '../../WorldTypes';
import { isDrivableRoadTile } from '../RoadNavigation';
import {
  clamp,
  makeTacticalStep,
  offsetFromTarget,
  type TacticalContext,
  type TacticalPursuitStep,
  transitionTacticalState,
} from './PoliceTacticalCore';
import { computeRamMassMult, computeRamSteerBoost } from './PoliceWantedProfile';

/** このファイルの処理がワールドに求めるもの（直接使う項目） */
export type PoliceRamAndFootTacticsWorld = Pick<IWorldState, 'map'>;

/** 並走とみなす前後差（m） */
const SIDE_BY_SIDE_FORWARD = 3.1;
/** 並走とみなす左右差（m） */
const SIDE_BY_SIDE_LATERAL = 6.5;
/** 並走してから幅寄せへ移るまでの最短ステート経過（秒） */
const SIDE_SWIPE_ENTRY_SEC = 0.35;
/** 幅寄せを打ち切る距離（m） */
const SIDE_SWIPE_ABORT_DIST = 23.7;
/** 周期的な引きフェーズで外側へ離れる距離（m） */
const SIDE_SWIPE_PULL_BACK = 2.07;
/** 徒歩突撃の予測時間算出に用いる距離正規化（m） */
const PED_LOOK_DIST = 23.7;
/** 急停車完了とみなす自車速度（m/s） */
const PED_STOPPED_SPEED = 3.1;
/** 急停車を打ち切って降車する最大経過時間（秒） */
const PED_BRAKE_MAX_SEC = 0.65;
/** 急停車時に車体を振る角度（rad） */
const PED_BLOCK_ANGLE = 0.9;

/**
 * OVERTAKE_PASS 中の LEAD_CUTTER がプレイヤーと並走位置に入り、幅寄せへ移行すべきか判定する。
 * @param ctx - 戦術評価コンテキスト
 * @returns 幅寄せへ移行すべきなら true
 */
export function shouldEnterSideSwipe(ctx: TacticalContext): boolean {
  const { ai, m } = ctx;
  if (ai.policeSideRamYielded) return false;
  return (
    Math.abs(m.forwardDist) < SIDE_BY_SIDE_FORWARD &&
    Math.abs(m.lateralDist) < SIDE_BY_SIDE_LATERAL &&
    (ai.policeStateTimer ?? 0) > SIDE_SWIPE_ENTRY_SEC
  );
}

/**
 * SIDE_SWIPE_RAM の遷移判定（譲歩・距離拡大・追い抜き完了・ロール喪失）を行う。
 * @param ctx - 戦術評価コンテキスト
 */
function updateSideSwipeTransition(ctx: TacticalContext): void {
  const { ai, m, dist, profile, cutInLeadDist } = ctx;
  const timer = ai.policeStateTimer ?? 0;
  if (ai.policeRole !== 'LEAD_CUTTER') {
    transitionTacticalState(ai, 'PURSUE');
  } else if (profile.ramYieldSec !== null && timer > profile.ramYieldSec && m.forwardDist > -0.74) {
    transitionTacticalState(ai, 'OVERTAKE_PASS');
    ai.policeSideRamYielded = true;
  } else if (dist > SIDE_SWIPE_ABORT_DIST) {
    transitionTacticalState(ai, 'PURSUE');
  } else if (m.forwardDist > cutInLeadDist + 0.9) {
    transitionTacticalState(ai, 'CUT_IN_BLOCK');
  }
}

/**
 * SIDE_SWIPE_RAM ステート: プレイヤー側面へ周期的に食い込み、手配度別の強度で幅寄せ・PIT を行う。
 * @param ctx - 戦術評価コンテキスト
 * @returns 操舵ステップ情報
 */
export function stepSideSwipeRam(ctx: TacticalContext): TacticalPursuitStep {
  const { ai, m, target, basis, carLen, carWid, profile } = ctx;
  const timer = ai.policeStateTimer ?? 0;
  const sideSign = m.lateralDist >= -0.6 ? 1 : -1;
  const inRamZone = m.forwardDist > -carLen * 0.85 && m.forwardDist < carLen * 0.65;

  let aim: { x: number; y: number };
  if (inRamZone) {
    const pulse = Math.sin(timer * 5.2) > -0.35 ? 1 : 0.35;
    const aimLat = sideSign * (profile.ramPushDepth + (1 - pulse) * SIDE_SWIPE_PULL_BACK);
    aim = offsetFromTarget(target, basis, profile.ramRearOffset + 2.7, aimLat);
  } else {
    aim = offsetFromTarget(target, basis, profile.ramRearOffset + 1.6, sideSign * carWid * 1.55);
  }

  updateSideSwipeTransition(ctx);

  return makeTacticalStep(aim.x, aim.y, profile.pursuitSpeedMult * (inRamZone ? 1.04 : 1.12), {
    skipObstacleAvoidance: true,
    steerBoost: computeRamSteerBoost(profile),
    ramMassMult: computeRamMassMult(profile),
  });
}

/**
 * 狙い点が車道外なら、車両側へ遡って最も近い車道上の点を返す（Lv.1〜2 の縁石警戒）。
 * @param world - ワールド状態
 * @param fromX - 車両X座標
 * @param fromY - 車両Y座標
 * @param aimX - 狙い点X座標
 * @param aimY - 狙い点Y座標
 * @returns 車道上の狙い点（見つからなければ元の狙い点）
 */
export function clampAimToDrivableRoad(
  world: PoliceRamAndFootTacticsWorld,
  fromX: number,
  fromY: number,
  aimX: number,
  aimY: number,
): { x: number; y: number } {
  const map = world.map;
  const step = map.tileSize * 0.5;
  const len = Math.hypot(fromX - aimX, fromY - aimY);
  const count = Math.max(1, Math.ceil(len / step));
  for (let k = 0; k <= count; k++) {
    const t = Math.min(1, (k * step) / Math.max(len, 1e-6));
    const x = aimX + (fromX - aimX) * t;
    const y = aimY + (fromY - aimY) * t;
    if (isDrivableRoadTile(map, Math.floor(x / map.tileSize), Math.floor(y / map.tileSize))) {
      return { x, y };
    }
  }
  return { x: aimX, y: aimY };
}

/**
 * 徒歩中の状態からプレイヤーが再乗車した場合に追尾へ戻す。
 * @param ctx - 戦術評価コンテキスト
 * @returns 追尾へ戻した場合の操舵ステップ（徒歩継続なら null）
 */
function returnToPursueIfBoarded(ctx: TacticalContext): TacticalPursuitStep | null {
  const { ai, target, profile } = ctx;
  if (target.vehicleId === null) return null;
  transitionTacticalState(ai, 'PURSUE');
  return makeTacticalStep(target.x, target.y, profile.pursuitSpeedMult);
}

/**
 * PED_CHARGE ステート: 徒歩プレイヤーの予測位置へ突撃し、手配度別の停車開始距離で急停車へ移る。
 * @param ctx - 戦術評価コンテキスト
 * @returns 操舵ステップ情報
 */
export function stepPedCharge(ctx: TacticalContext): TacticalPursuitStep {
  const boarded = returnToPursueIfBoarded(ctx);
  if (boarded) return boarded;

  const { world, v, ai, target, dist, profile } = ctx;
  const lookTime = clamp(dist / PED_LOOK_DIST, 0.08, 0.55);
  let aim = { x: target.x + target.vx * lookTime, y: target.y + target.vy * lookTime };
  if (!profile.pedIgnoreCurb) {
    aim = clampAimToDrivableRoad(world, v.x, v.y, aim.x, aim.y);
  }

  if (dist <= profile.pedBrakeDist) {
    transitionTacticalState(ai, 'PED_BRAKE_DISMOUNT');
  }

  return makeTacticalStep(aim.x, aim.y, profile.pursuitSpeedMult * profile.pedChargeSpeedMult, {
    skipObstacleAvoidance: profile.pedIgnoreCurb,
  });
}

/**
 * 停車して乗員を降車させる操舵ステップを返す。
 * @param ctx - 戦術評価コンテキスト
 * @returns 降車要求付きの停止ステップ
 */
export function stepDismountSurround(ctx: TacticalContext): TacticalPursuitStep {
  const { v } = ctx;
  return makeTacticalStep(v.x, v.y, 0, {
    braking: true,
    handbraking: true,
    skipObstacleAvoidance: true,
    deployCrew: true,
  });
}

/**
 * PED_BRAKE_DISMOUNT ステート: 車体を斜めに振ってハンドブレーキ急停車し、停車完了で降車する。
 * @param ctx - 戦術評価コンテキスト
 * @returns 操舵ステップ情報
 */
export function stepPedBrakeDismount(ctx: TacticalContext): TacticalPursuitStep {
  const boarded = returnToPursueIfBoarded(ctx);
  if (boarded) return boarded;

  const { v, ai, m, target, curSpeed } = ctx;
  const stopped = curSpeed < PED_STOPPED_SPEED || (ai.policeStateTimer ?? 0) > PED_BRAKE_MAX_SEC;
  if (stopped) {
    transitionTacticalState(ai, 'DISMOUNT_SURROUND');
    return stepDismountSurround(ctx);
  }
  const blockAngle = v.angle + (m.lateralDist >= 0 ? -PED_BLOCK_ANGLE : PED_BLOCK_ANGLE);
  return makeTacticalStep(target.x, target.y, 0, {
    desiredAngle: blockAngle,
    braking: true,
    handbraking: true,
    skidding: true,
    skipObstacleAvoidance: true,
  });
}
