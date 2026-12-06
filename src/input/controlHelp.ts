import type { ControlPreset } from './InputManager';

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

/** プリセットごとのPCキー操作ガイド（shadow_sfx_and_casual_controls_spec §3） */
const CONTROL_HELP_ROWS: Record<ControlPreset, ControlHelpRow[]> = {
  type1: [
    [LABEL_MOVE, '↑↓←→ / WASD'],
    ['通常歩行（減速）', 'Shift（押下中）'],
    ['攻撃 / パンチ', 'Ctrl / J'],
    [LABEL_ENTER_EXIT, 'Enter / F'],
    [LABEL_JUMP_BRAKE, 'Space'],
    [LABEL_WEAPON_SWITCH, 'Z / X / 1〜0'],
    ['特殊 / クラクション', 'Tab / E'],
    ['ラジオ / ポーズ', 'R / Esc'],
  ],
  casual: [
    [LABEL_MOVE, 'WASD（徒歩:マウス照準）'],
    ['通常歩行 / 車両バック', 'Shift（押下中）'],
    ['攻撃 / パンチ', '左クリック'],
    [LABEL_ENTER_EXIT, 'Enter / F'],
    [LABEL_JUMP_BRAKE, 'Space'],
    [LABEL_WEAPON_SWITCH, 'ホイール / 1〜0'],
    ['特殊 / クラクション', '右クリック'],
    ['ラジオ / ポーズ', 'R / Esc'],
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
 * 操作プリセット・表示デバイスに応じた操作ガイド行を返す
 * @param preset 操作プリセット
 * @param isTouchDevice スマホ等のタッチデバイスの場合は true
 * @returns 操作名とキー・操作方法の行
 */
export function getControlHelpRows(preset: ControlPreset, isTouchDevice = false): ControlHelpRow[] {
  const table = isTouchDevice ? TOUCH_CONTROL_HELP_ROWS : CONTROL_HELP_ROWS;
  return table[preset] ?? table.type1;
}

/**
 * マップに設置されているアイテム（武器・ヘルス等）の画像ガイド一覧を返す
 * @returns アイテムガイド配列
 */
export function getPickupHelpItems(): PickupHelpItem[] {
  return PICKUP_HELP_ITEMS;
}
