import { InputAction, type PlayerInputState } from '../input/InputManager';
import { WEAPONS } from './constants';
import { CombatSystem } from './systems/combat/CombatSystem';
import type { PlayerEntity } from './WorldTypes';
/**
 * 武器スロット切替入力処理。
 * X/Z による前後切替および歩行時の 1/2/3 ダイレクト切替をエッジ検出で処理する。
 * ネストした三項演算子を避け入力処理を明確化するため切り出している。
 * @param p 対象プレイヤー
 * @param input プレイヤー入力状態
 */
export function processWeaponSwitchInput(p: PlayerEntity, input: PlayerInputState): void {
  const nextPressed = (input.actions & InputAction.NEXT_WEAPON) !== 0;
  const prevPressed = (input.actions & InputAction.PREV_WEAPON) !== 0;
  if (nextPressed && !p.lastNextWeaponPressed) {
    p.switchWeapon(1);
  }
  if (prevPressed && !p.lastPrevWeaponPressed) {
    p.switchWeapon(-1);
  }
  p.lastNextWeaponPressed = nextPressed;
  p.lastPrevWeaponPressed = prevPressed;

  // 数字キー 1〜0 の武器スロットは押した瞬間だけ選ぶ（乗車中はラジオ選局に使うため選ばない）
  const slot = input.weaponSlot ?? 0;
  if (!p.vehicleId && slot > 0 && slot !== p.lastWeaponSlot) {
    p.selectWeaponSlot(slot - 1);
  }
  p.lastWeaponSlot = slot;
}

/**
 * 攻撃および投擲チャージ入力処理。
 * 投擲武器の溜め・発射と通常武器のトリガー判定を行う。
 * updatePlayer の戦闘入力を分離して可読性を保つため切り出している。
 * @param p 対象プレイヤー
 * @param input プレイヤー入力状態
 * @param dt 経過時間（秒）
 * @param combat 武器の発射処理
 */
export function processWeaponFireInput(
  p: PlayerEntity,
  input: PlayerInputState,
  dt: number,
  combat: Pick<CombatSystem, 'fireWeapon'>,
): void {
  const slot = p.weapons[p.activeWeaponIndex] ?? p.weapons[0];
  const spec = WEAPONS[slot.id];
  const firePressed = (input.actions & InputAction.FIRE) !== 0;

  if (spec.isThrowable) {
    if (firePressed && p.fireCooldown <= 0 && slot.ammo > 0) {
      p.throwChargeSec = Math.min(1.5, p.throwChargeSec + dt);
    } else if (!firePressed && p.throwChargeSec > 0) {
      combat.fireWeapon(p, p.throwChargeSec);
      p.throwChargeSec = 0;
    }
    return;
  }

  if (firePressed && p.fireCooldown <= 0) {
    combat.fireWeapon(p, 0);
  }
}
