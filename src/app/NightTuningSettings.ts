/**
 * 設定画面の「夜の見え方」のスライダー（visual_update_daytime_tokyo_spec §10.11）
 *
 * 5 項目（窓明かりのこぼれ光・店舗の 1 階の明かり・夜の環境光・夜の色調と露出・夜の霧の色）を 0〜200%（5% 刻み）で選ぶ。
 * 動かした瞬間に画面へ反映できるよう、値の読み取りと変更の通知だけを受け持つ。
 */

import { NIGHT_TUNING_KEYS, NIGHT_TUNING_MAX, type NightTuning } from '../../domain/vfx/nightTuning';

/** 項目の見出し */
export const NIGHT_TUNING_LABELS: Readonly<Record<keyof NightTuning, string>> = {
  windowSpill: '窓明かりのこぼれ光',
  shopFront: '店舗の 1 階の明かり',
  ambient: '夜の環境光（月明かり・空の照り返し）',
  exposure: '夜の色調と露出（暗部を持ち上げる）',
  fog: '夜の霧の色（明るい紺）',
};

/**
 * 見出しの文字（割合付き）
 * @param key 項目
 * @param value 倍率
 * @returns 見出し
 */
function labelText(key: keyof NightTuning, value: number): string {
  return `${NIGHT_TUNING_LABELS[key]} (${Math.round(value * 100)}%)`;
}

/**
 * スライダーの欄の HTML
 * @param t 現在の値
 * @returns HTML
 */
export function buildNightTuningFieldsHtml(t: NightTuning): string {
  const fields = NIGHT_TUNING_KEYS.map(
    (key) => `
        <div class="field">
          <label id="lbl-night-${key}">${labelText(key, t[key])}</label>
          <input id="inp-night-${key}" type="range" min="0" max="${NIGHT_TUNING_MAX}" step="0.05" value="${t[key]}" />
        </div>`,
  ).join('');
  return `
        <div class="field"><label>🌙 夜の見え方（夜・夕方の画面を見ながら調整）</label></div>${fields}`;
}

/**
 * スライダーの値を読む
 * @param root 設定画面
 * @param fallback 欄が無い項目の値
 * @returns 値
 */
export function readNightTuning(root: ParentNode, fallback: NightTuning): NightTuning {
  const out: NightTuning = { ...fallback };
  for (const key of NIGHT_TUNING_KEYS) {
    const inp = root.querySelector<HTMLInputElement>(`#inp-night-${key}`);
    if (inp) out[key] = Number(inp.value);
  }
  return out;
}

/**
 * スライダーを動かしたら見出しを書き換えて知らせる
 * @param root 設定画面
 * @param fallback 欄が無い項目の値
 * @param onChange 変更の通知（新しい値）
 */
export function bindNightTuningSliders(
  root: ParentNode,
  fallback: NightTuning,
  onChange: (t: NightTuning) => void,
): void {
  for (const key of NIGHT_TUNING_KEYS) {
    const inp = root.querySelector<HTMLInputElement>(`#inp-night-${key}`);
    const lbl = root.querySelector<HTMLLabelElement>(`#lbl-night-${key}`);
    inp?.addEventListener('input', () => {
      if (lbl) lbl.textContent = labelText(key, Number(inp.value));
      onChange(readNightTuning(root, fallback));
    });
  }
}
