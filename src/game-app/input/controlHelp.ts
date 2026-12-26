import type { ControlPreset } from './InputManager';
import type { TouchControlMode } from './TouchOverlay';

/** キー操作ガイドの 1 行（操作名・キー） */
export type ControlHelpRow = [label: string, keys: string];

/** マップ配置アイテムのガイド項目 */
export interface PickupHelpItem {
  /** アイコン画像URL */
  iconUrl: string;
  /** アイテム名 */
  label: string;
  /** 効果説明 */
  description: string;
}

const LABEL_MOVE = '移動 / 運転';
const LABEL_ENTER_EXIT = '車に乗降';
const LABEL_JUMP_BRAKE = 'ジャンプ / ブレーキ';
const LABEL_WEAPON_SWITCH = '武器切替';
const LABEL_ATTACK = '攻撃 / パンチ';
const LABEL_SPECIAL = '特殊 / クラクション';

/** プリセットごとのPCキー操作ガイド（shadow_sfx_and_casual_controls_spec §3） */
const CONTROL_HELP_ROWS: Record<ControlPreset, ControlHelpRow[]> = {
  type1: [
    [LABEL_MOVE, '↑↓←→ / WASD'],
    ['通常歩行（減速）', 'Shift（押下中）'],
    [LABEL_ATTACK, 'Ctrl / J'],
    [LABEL_ENTER_EXIT, 'Enter / F'],
    [LABEL_JUMP_BRAKE, 'Space'],
    [LABEL_WEAPON_SWITCH, 'Z / X / 1〜0'],
    [LABEL_SPECIAL, 'Tab / E'],
    ['ラジオ / ポーズ', 'R / Esc'],
  ],
  casual: [
    [LABEL_MOVE, 'WASD（徒歩:マウス照準）'],
    ['通常歩行 / 車両バック', 'Shift（押下中）'],
    [LABEL_ATTACK, '左クリック'],
    [LABEL_ENTER_EXIT, 'Enter / F'],
    [LABEL_JUMP_BRAKE, 'Space'],
    [LABEL_WEAPON_SWITCH, 'ホイール / 1〜0'],
    [LABEL_SPECIAL, '右クリック'],
    ['ラジオ / ポーズ', 'R / Esc'],
  ],
};

/** スマホ操作方式ごとの攻撃・跳躍ガイド行 */
const TOUCH_MODE_ACTION_ROWS: Record<TouchControlMode, ControlHelpRow[]> = {
  plan_a: [
    ['狙って攻撃', '画面をタッチ（押した方向へ攻撃）'],
    [LABEL_JUMP_BRAKE, '🦘 跳躍ボタン'],
  ],
  plan_b: [
    ['狙って攻撃', '🔫 攻撃ボタンをドラッグして照準＆射撃'],
    [LABEL_JUMP_BRAKE, '🦘 跳躍ボタン'],
  ],
  plan_d: [
    ['狙って攻撃', '🔫 攻撃ボタンをドラッグして照準＆射撃'],
    [LABEL_JUMP_BRAKE, '🦘 右ボタン / 左サブ跳躍 / 左ダブルタップ'],
  ],
  plan_e: [
    ['狙って攻撃', '🔫 攻撃ボタンをスワイプして離すまで連射'],
    [LABEL_JUMP_BRAKE, '🦘 跳躍 / ブレーキ（外側スワイプで後進）'],
  ],
  plan_f: [
    ['狙って攻撃', '◎ 照準スティックを外側まで倒すと連射'],
    [LABEL_JUMP_BRAKE, '🦘 跳躍（乗車時は右下 ↩️ 後進を押している間バック / 🛑 ブレーキ / 🔊 ホーン）'],
  ],
};

/** プリセットごとのスマホ用タッチ操作ガイド */
const TOUCH_CONTROL_HELP_ROWS: Record<ControlPreset, ControlHelpRow[]> = {
  type1: [
    [LABEL_MOVE, '左スティック'],
    ['攻撃 / 特殊', '🔫 攻撃ボタン'],
    [LABEL_JUMP_BRAKE, '🦘 跳躍ボタン'],
    [LABEL_ENTER_EXIT, '🚗 乗車ボタン'],
    ['バック切替', '↩️ 後進ボタン'],
    [LABEL_WEAPON_SWITCH, '画面下武器をタップ'],
  ],
  casual: [
    [LABEL_MOVE, '左スティック'],
    ['狙って攻撃', '画面をタッチ（押した方向へ攻撃）'],
    [LABEL_JUMP_BRAKE, '🦘 跳躍ボタン'],
    [LABEL_ENTER_EXIT, '🚗 乗車ボタン'],
    ['バック切替', '↩️ 後進ボタン'],
    [LABEL_WEAPON_SWITCH, '画面下武器をタップ'],
  ],
};

/** ゲームパッド（標準配置）の操作ガイド */
const GAMEPAD_HELP_ROWS: ControlHelpRow[] = [
  [LABEL_MOVE, '左スティック'],
  ['向き / エイム', '右スティック'],
  [LABEL_ATTACK, '右トリガー (RT)'],
  [LABEL_JUMP_BRAKE, 'A'],
  [LABEL_ENTER_EXIT, 'Y'],
  [LABEL_SPECIAL, '左トリガー (LT)'],
  [LABEL_WEAPON_SWITCH, 'LB / RB'],
  ['後進（徒歩・車）', 'B'],
  ['メニュー', 'START'],
];

/** マップ設置アイテムの画像ガイド定義 */
const PICKUP_HELP_ITEMS: PickupHelpItem[] = [
  { iconUrl: './assets/ui/icon_pickup_weapon.png', label: '武器', description: '銃器・火炎放射器・ロケット等を取得' },
  { iconUrl: './assets/ui/icon_pickup_health.png', label: 'ヘルス', description: '体力を回復' },
  { iconUrl: './assets/ui/icon_pickup_armor.png', label: 'アーマー', description: '防御ゲージを付与' },
  {
    iconUrl: './assets/ui/icon_pickup_powerup.png',
    label: 'パワーアップ',
    description: '無敵・倍ダメ・電撃等の特殊効果',
  },
  { iconUrl: './assets/ui/icon_pickup_money.png', label: 'マネー', description: 'ボーナススコアを獲得' },
];

/**
 * 操作プリセット・表示デバイス・スマホ操作方式に応じた操作ガイド行を返す
 * @param preset 操作プリセット
 * @param isTouchDevice スマホ等のタッチデバイスの場合は true
 * @param touchMode スマホ操作方式（案A / 案B / 案D / 案E / 案F）
 * @returns 操作名とキー・操作方法の行
 */
export function getControlHelpRows(
  preset: ControlPreset,
  isTouchDevice = false,
  touchMode: TouchControlMode = 'plan_a',
): ControlHelpRow[] {
  if (!isTouchDevice) {
    return CONTROL_HELP_ROWS[preset] ?? CONTROL_HELP_ROWS.type1;
  }
  const baseRows = TOUCH_CONTROL_HELP_ROWS[preset] ?? TOUCH_CONTROL_HELP_ROWS.type1;
  if (touchMode === 'plan_a') return baseRows;
  const modeRows = TOUCH_MODE_ACTION_ROWS[touchMode];
  return [baseRows[0], ...modeRows, ...baseRows.slice(3)];
}

/**
 * ゲームパッドの操作ガイド行を返す
 * @returns 操作名とボタンの行
 */
export function getGamepadHelpRows(): ControlHelpRow[] {
  return GAMEPAD_HELP_ROWS;
}

/**
 * マップに設置されているアイテム（武器・ヘルス等）の画像ガイド一覧を返す
 * @returns アイテムガイド配列
 */
export function getPickupHelpItems(): PickupHelpItem[] {
  return PICKUP_HELP_ITEMS;
}
