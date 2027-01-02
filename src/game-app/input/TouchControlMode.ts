import { type ControlPreset } from './InputManager';
export const PLAN_A_MODE = 'plan_a' as const;

export const PLAN_E_MODE = 'plan_e' as const;

export const PLAN_F_MODE = 'plan_f' as const;

/** スマホ操作方式の初期設定（未保存・不正値のとき） */
export const DEFAULT_TOUCH_MODE = PLAN_F_MODE;

/** スマホ仮想コントローラの操作方式（A/Bテスト用） */
export type TouchControlMode = 'plan_a' | 'plan_b' | 'plan_d' | 'plan_e' | 'plan_f';

/** 有効なスマホ操作方式の一覧 */
const TOUCH_CONTROL_MODES: readonly TouchControlMode[] = [PLAN_A_MODE, 'plan_b', 'plan_d', PLAN_E_MODE, PLAN_F_MODE];

/**
 * 乗降ボタンの表示ラベル
 * @param inVehicle 車両に乗車中なら true
 * @returns 乗車中は降車、徒歩時は乗車のラベル
 */
export function enterLabelFor(inVehicle: boolean): string {
  return inVehicle ? '🚶 降車' : '🚗 乗車';
}

/**
 * 後進トグルボタンの表示ラベル
 * @param reverseActive 後進中なら true
 * @returns 後進中は前進へ戻す、それ以外は後進のラベル
 */
export function reverseLabelFor(reverseActive: boolean): string {
  return reverseActive ? '⬆️ 前進' : '↩️ 後進';
}

/**
 * 攻撃ボタンの表示ラベル
 * @param mode スマホ操作方式
 * @param inVehicle 車両に乗車中なら true
 * @returns 方式・乗車状態に応じた攻撃ボタンのラベル
 */
export function fireLabelFor(mode: TouchControlMode, inVehicle: boolean): string {
  if (mode === PLAN_F_MODE) return '◎ 攻撃';
  if (!inVehicle) return '🔫 攻撃';
  return mode === PLAN_E_MODE ? '🚨 特殊' : '🚨 特殊/撃';
}

/**
 * 跳躍/ブレーキボタンの表示ラベル
 * @param mode スマホ操作方式
 * @param inVehicle 車両に乗車中なら true
 * @returns 徒歩は跳躍、乗車中はブレーキ（案Fは押下中後進）のラベル
 */
export function jumpLabelFor(mode: TouchControlMode, inVehicle: boolean): string {
  if (!inVehicle) return '🦘 跳躍';
  return mode === PLAN_F_MODE ? '↩️ 後進' : '🛑 ブレーキ';
}

/**
 * 案E / 案F のスワイプ射撃系方式か判定する
 * @param mode スマホ操作方式
 * @returns 攻撃ボタンをスワイプで照準・射撃する方式なら true
 */
export function isSwipeFireMode(mode: TouchControlMode): boolean {
  return mode === PLAN_E_MODE || mode === PLAN_F_MODE;
}

/**
 * 実際に適用する操作プリセットの解決
 * タッチ端末で案E / 案F を選択中は、保存済みの操作方式（PC）に関わらず基礎動作をカジュアルと同じにする。
 * @param preset 保存済み（正規化済み）の操作方式（PC）
 * @param touchMode スマホ操作方式
 * @param isTouchDevice タッチ端末なら true
 * @returns 入力・Bot 操作性同期に適用する操作プリセット
 */
export function resolveEffectiveControlPreset(
  preset: ControlPreset,
  touchMode: TouchControlMode,
  isTouchDevice: boolean,
): ControlPreset {
  return isTouchDevice && isSwipeFireMode(touchMode) ? 'casual' : preset;
}

/**
 * 保存値などからのスマホ操作方式の正規化
 * @param value 操作方式 ID（不明な値を含む）
 * @returns 有効なスマホ操作方式（不正値は初期設定の plan_f）
 */
export function normalizeTouchControlMode(value: unknown): TouchControlMode {
  return TOUCH_CONTROL_MODES.find((mode) => mode === value) ?? DEFAULT_TOUCH_MODE;
}
