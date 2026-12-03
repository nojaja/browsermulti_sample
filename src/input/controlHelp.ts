import type { ControlPreset } from './InputManager';

/** キー操作ガイドの 1 行（操作名・キー） */
export type ControlHelpRow = [label: string, keys: string];

/** プリセットごとのキー操作ガイド（shadow_sfx_and_casual_controls_spec §3） */
const CONTROL_HELP_ROWS: Record<ControlPreset, ControlHelpRow[]> = {
  type1: [
    ['移動 / 運転', '↑↓←→ / WASD'],
    ['通常歩行（減速）', 'Shift（押下中）'],
    ['攻撃 / パンチ', 'Ctrl / J'],
    ['車に乗降', 'Enter / F'],
    ['ジャンプ / ブレーキ', 'Space'],
    ['武器切替', 'Z / X / 1〜0'],
    ['特殊 / クラクション', 'Tab / E'],
    ['ラジオ / ポーズ', 'R / Esc'],
  ],
  casual: [
    ['移動 / 運転', 'WASD（徒歩:マウス照準）'],
    ['通常歩行 / 車両バック', 'Shift（押下中）'],
    ['攻撃 / パンチ', '左クリック'],
    ['車に乗降', 'Enter / F'],
    ['ジャンプ / ブレーキ', 'Space'],
    ['武器切替', 'ホイール / 1〜0'],
    ['特殊 / クラクション', '右クリック'],
    ['ラジオ / ポーズ', 'R / Esc'],
  ],
};

/**
 * 操作プリセットのキー操作ガイド
 * @param preset 操作プリセット
 * @returns 操作名とキーの行
 */
export function getControlHelpRows(preset: ControlPreset): ControlHelpRow[] {
  return CONTROL_HELP_ROWS[preset] ?? CONTROL_HELP_ROWS.type1;
}
