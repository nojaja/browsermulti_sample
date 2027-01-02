import { InputAction, type PlayerInputState } from '../../../input/InputManager';
import { PLAYER_CONFIG } from '../../constants';
import type { PlayerEntity } from '../../WorldTypes';

/** 徒歩入力で参照・更新するプレイヤーの状態。 */
type FootPlayer = Pick<PlayerEntity, 'angle' | 'vx' | 'vy' | 'vz' | 'z' | 'lastJumpPressed' | 'jump'>;

/** 徒歩で後ろへ下がる速さの、前進に対する割合 */
const FOOT_BACK_SPEED_RATIO = 0.65;

/**
 * 徒歩の向き、水平速度、ジャンプの開始を更新する。座標への反映はワールド側で行う。
 * @param p 操作するプレイヤー
 * @param input 今回の入力
 * @param groundZ プレイヤー直下の地面標高（m）
 * @param dt 経過時間（秒）
 */
export function applyPlayerFootInput(
  p: FootPlayer,
  input: Readonly<PlayerInputState>,
  groundZ: number,
  dt: number,
): void {
  const grounded = p.z <= groundZ + 0.05 && p.vz <= 0;
  if ((input.actions & InputAction.CAMERA_PAN) === 0) {
    applyFootMovement(p, input, grounded, dt);
  } else if (grounded) {
    p.vx = 0;
    p.vy = 0;
  }

  const jumpPressed = (input.actions & InputAction.JUMP_HANDBRAKE) !== 0;
  if (jumpPressed && !p.lastJumpPressed && grounded) p.jump();
  p.lastJumpPressed = jumpPressed;
}

/**
 * タンク操作は向きを基準に前後進し、直接移動では後進ボタンを押すと減速する。
 * @param p 操作するプレイヤー
 * @param input 今回の入力
 * @param grounded 接地中かどうか
 * @param dt 経過時間（秒）
 */
function applyFootMovement(p: FootPlayer, input: Readonly<PlayerInputState>, grounded: boolean, dt: number): void {
  const speed = (input.actions & InputAction.SPRINT) !== 0 ? PLAYER_CONFIG.sprintSpeed : PLAYER_CONFIG.walkSpeed;
  if ((input.actions & InputAction.TANK_MODE) !== 0) {
    applyTankMovement(p, input, speed, grounded, dt);
    return;
  }
  const backPedal = (input.actions & InputAction.BACK_PEDAL) !== 0;
  const directSpeed = backPedal ? speed * FOOT_BACK_SPEED_RATIO : speed;
  applyDirectFootMovement(p, input, directSpeed, dt);
  if (backPedal && input.moveX === 0 && input.moveY === 0) setHeadingVelocity(p, -directSpeed);
}

/**
 * タンク操作時の速度ベクトル更新。
 * 旋回入力と前後入力から接地・空中それぞれの速度ベクトルを計算する。
 * @param p 対象プレイヤー
 * @param input プレイヤー入力状態
 * @param baseSpeed 基本移動速度
 * @param isGrounded 接地中かどうか
 * @param dt 経過時間（秒）
 */
function applyTankMovement(
  p: FootPlayer,
  input: Readonly<PlayerInputState>,
  baseSpeed: number,
  isGrounded: boolean,
  dt: number,
): void {
  p.angle += input.moveX * 4.2 * dt;
  const forwardInput = (input.actions & InputAction.BACK_PEDAL) !== 0 ? -1 : -input.moveY;
  // 接地中、または空中でも前後入力がある場合は入力どおりの速度。空中で入力が無ければ現在の水平速さを保って向きだけ変える
  const keepAirSpeed = !isGrounded && forwardInput === 0;
  const speed = keepAirSpeed ? Math.hypot(p.vx, p.vy) : forwardInput * baseSpeed;
  setHeadingVelocity(p, speed);
}

/**
 * 向いている方向へ指定の速さの水平速度を設定する。
 * 速さ 0 は向きに依らず静止として確定し、三角関数との演算を通さない
 * （0 による除算などで非有限の速度が生じ、衝突判定へ流れ込むのを防ぐ）。
 * @param p 対象プレイヤー
 * @param speed 向き方向の速さ（負なら後退）
 */
function setHeadingVelocity(p: FootPlayer, speed: number): void {
  if (speed === 0) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  p.vx = Math.cos(p.angle) * speed;
  p.vy = Math.sin(p.angle) * speed;
}

/**
 * ダイレクト徒歩移動・滑らかな180度旋回適用。
 * 目標角との差分に応じて角速度上限付きでプレイヤーの向きを回転させる。
 * @param p 対象プレイヤー
 * @param input プレイヤー入力状態
 * @param baseSpeed 移動速度
 * @param dt 経過時間（秒）
 */
function applyDirectFootMovement(
  p: FootPlayer,
  input: Readonly<PlayerInputState>,
  baseSpeed: number,
  dt: number,
): void {
  p.vx = input.moveX * baseSpeed;
  p.vy = input.moveY * baseSpeed;
  // カジュアル操作のマウス照準は旋回なしで即座に向く（shadow_sfx_and_casual_controls.md §3.2）
  if ((input.actions & InputAction.MOUSE_AIM) !== 0) {
    p.angle = input.aimAngle;
    return;
  }
  const diff = Math.atan2(Math.sin(input.aimAngle - p.angle), Math.cos(input.aimAngle - p.angle));
  const maxTurn = Math.PI * 4.0 * dt;
  p.angle = Math.abs(diff) <= maxTurn ? input.aimAngle : p.angle + Math.sign(diff) * maxTurn;
}
