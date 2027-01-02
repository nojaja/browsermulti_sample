import { InputAction, type PlayerInputState } from '../../../input/InputManager';
import { VEHICLES } from '../../constants';
import { angleDiff } from '../../npc/RoadNavigation';
import type { VehicleActor } from '../../VehicleActor';

/** 戦車の砲塔が旋回する速さ [rad/秒] */
const TANK_TURRET_TURN_SPEED = 2.0;

/**
 * 戦車の砲塔を、前回から車体が実際に向きを変えた分だけ回し、車体に対する相対角を保つ。
 * 操舵で曲げた後に壁や他の車両に押し戻された場合も、最終的な車体の向きに合わせるため、操舵量ではなく車体の向きの差で回す。
 * @param v 対象車両（戦車以外は何もしない）
 */
export function followHullWithTurret(v: VehicleActor): void {
  if (VEHICLES[v.category].specialAction !== 'cannon') return;
  v.turretAngle += v.angle - v.turretHullAngle;
  v.turretHullAngle = v.angle;
}

/**
 * 入力から、砲塔をこれから回したい角度を求める
 * @param v 運転中の戦車
 * @param input プレイヤー入力状態
 * @returns 回したい角度 [rad]（回さなければ 0、旋回キーは押している間回し続けるため無限大）
 */
function resolveTurretTurn(v: VehicleActor, input: PlayerInputState): number {
  const left = (input.actions & InputAction.TURRET_LEFT) !== 0;
  const right = (input.actions & InputAction.TURRET_RIGHT) !== 0;
  if (left !== right) return left ? -Infinity : Infinity;
  const aiming = (input.actions & InputAction.MOUSE_AIM) !== 0 && Number.isFinite(input.aimAngle);
  return aiming ? angleDiff(input.aimAngle, v.turretAngle) : 0;
}

/**
 * 運転中の戦車の砲塔角度を更新する。
 * 車体の旋回に合わせて回したうえで、[Z, X]（TURRET_LEFT / TURRET_RIGHT）では押した向きへ、
 * 照準（エイムスティック・マウス）では近い回り方で照準の向きへ、一定の速さで旋回する。
 * @param v 運転中の戦車
 * @param input プレイヤー入力状態
 * @param dt 経過時間（秒）
 */
export function updateTankTurretAngle(v: VehicleActor, input: PlayerInputState, dt: number): void {
  followHullWithTurret(v);
  const maxStep = TANK_TURRET_TURN_SPEED * dt;
  v.turretAngle += Math.max(-maxStep, Math.min(maxStep, resolveTurretTurn(v, input)));
}
