import type { VehicleActor } from '../../VehicleActor';
import type { IWorldState, PlayerEntity } from '../../WorldTypes';
import type { NpcDriverAI, PoliceTacticalState } from '../NpcTypes';
import type { PoliceWantedProfile } from './PoliceWantedProfile';

/** 警察の戦術判断がワールドに求めるもの（戦術の各部品が共有する） */
export type PoliceTacticalCoreWorld = Pick<IWorldState, 'map' | 'random' | 'vehicles'>;

/** プレイヤー基準の警察車両相対指標 */
export interface PoliceRelativeMetrics {
  forwardDist: number;
  lateralDist: number;
  headingDot: number;
}

/** 警察車両戦術操舵の結果 */
export interface TacticalPursuitStep {
  aimX: number;
  aimY: number;
  desiredAngle: number | null;
  speedMult: number;
  braking: boolean;
  handbraking: boolean;
  skidding: boolean;
  anchorPinning: boolean;
  reverseTurn: boolean;
  skipObstacleAvoidance: boolean;
  /** 操舵ゲイン・旋回上限に乗じる倍率（SIDE_SWIPE_RAM のみ。未指定は 1） */
  steerBoost?: number;
  /** 衝突解決時の実効質量倍率（SIDE_SWIPE_RAM のみ。未指定は 1） */
  ramMassMult?: number;
  /** true のフレームで乗員を降車展開する（DISMOUNT_SURROUND への遷移時） */
  deployCrew?: boolean;
}

/** プレイヤーの進行方向角・単位ベクトル */
export interface PlayerBasis {
  pHeading: number;
  pDirX: number;
  pDirY: number;
  pRightX: number;
  pRightY: number;
}

/** 戦術ステップ評価に共通の入力 */
export interface TacticalContext {
  world: PoliceTacticalCoreWorld;
  v: VehicleActor;
  ai: NpcDriverAI;
  target: PlayerEntity;
  basis: PlayerBasis;
  m: PoliceRelativeMetrics;
  dist: number;
  curSpeed: number;
  targetSpeed: number;
  carLen: number;
  carWid: number;
  cutInLeadDist: number;
  profile: PoliceWantedProfile;
}

/**
 * 数値を [min, max] の範囲に収める。
 * @param v - 入力値
 * @param min - 下限値
 * @param max - 上限値
 * @returns 制限後の値
 */
export const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));

/**
 * プレイヤーの進行方向単位ベクトルおよび法線ベクトルを算出する。
 * @param target - 対象プレイヤー
 * @param targetSpeed - プレイヤー速度
 * @returns 進行方向角・単位ベクトル（fwd, right）
 */
export function computePlayerBasis(target: PlayerEntity, targetSpeed: number): PlayerBasis {
  const pHeading = targetSpeed > 2.5 ? Math.atan2(target.vy, target.vx) : target.angle;
  const pDirX = Math.cos(pHeading);
  const pDirY = Math.sin(pHeading);
  return {
    pHeading,
    pDirX,
    pDirY,
    pRightX: -pDirY,
    pRightY: pDirX,
  };
}

/**
 * 警察車両のプレイヤー基準相対座標（前方距離・左右距離・向き内積）を算出する。
 * @param v - 警察車両
 * @param target - 対象プレイヤー
 * @param basis - プレイヤーの基準ベクトル
 * @returns 相対指標
 */
export function computePoliceRelativeMetrics(
  v: VehicleActor,
  target: PlayerEntity,
  basis: PlayerBasis,
): PoliceRelativeMetrics {
  const rx = v.x - target.x;
  const ry = v.y - target.y;
  return {
    forwardDist: rx * basis.pDirX + ry * basis.pDirY,
    lateralDist: rx * basis.pRightX + ry * basis.pRightY,
    headingDot: Math.cos(v.angle) * basis.pDirX + Math.sin(v.angle) * basis.pDirY,
  };
}

/**
 * 警察車両の戦術ステートを遷移させ、ステート経過時間と遷移先に応じた補助フラグを初期化する。
 * @param ai - ドライバーAI情報
 * @param next - 遷移先ステート
 */
export function transitionTacticalState(ai: NpcDriverAI, next: PoliceTacticalState): void {
  if (ai.policeTacticalState === next) return;
  ai.policeTacticalState = next;
  ai.policeStateTimer = 0;
  if (next === 'CUT_IN_BLOCK') {
    ai.policeCutInAttempted = true;
  } else if (next === 'PURSUE') {
    ai.policeCutInAttempted = false;
    ai.policeHeadOnApproach = false;
    ai.policeSideRamYielded = false;
  } else if (next === 'PIN_HOLD') {
    ai.policePinCountdown = 0;
  }
}

/**
 * 全フラグを既定値（false）とした操舵ステップを生成する。
 * @param aimX - 目標X座標
 * @param aimY - 目標Y座標
 * @param speedMult - 速度倍率
 * @param flags - 既定値から変更するフラグ
 * @returns 操舵ステップ
 */
export function makeTacticalStep(
  aimX: number,
  aimY: number,
  speedMult: number,
  flags: Partial<Omit<TacticalPursuitStep, 'aimX' | 'aimY' | 'speedMult'>> = {},
): TacticalPursuitStep {
  return {
    aimX,
    aimY,
    desiredAngle: null,
    speedMult,
    braking: false,
    handbraking: false,
    skidding: false,
    anchorPinning: false,
    reverseTurn: false,
    skipObstacleAvoidance: false,
    ...flags,
  };
}

/**
 * プレイヤー位置からプレイヤー基準の前方・右方向へずらした座標を返す。
 * @param target - 対象プレイヤー
 * @param basis - プレイヤー基準ベクトル
 * @param forward - 前方オフセット（m）
 * @param lateral - 右方向オフセット（m）
 * @returns ワールド座標
 */
export function offsetFromTarget(
  target: PlayerEntity,
  basis: PlayerBasis,
  forward: number,
  lateral: number,
): { x: number; y: number } {
  return {
    x: target.x + basis.pDirX * forward + basis.pRightX * lateral,
    y: target.y + basis.pDirY * forward + basis.pRightY * lateral,
  };
}
