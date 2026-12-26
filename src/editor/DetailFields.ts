/**
 * 詳細パネルの入力欄の部品（選択欄の HTML と、値を編集へつなぐ処理）
 */
import type { EditorLayerController } from './EditorLayerController';

const SELECT_STYLE = 'width:100%;margin:4px 0;';
export const INPUT_STYLE =
  'width:100%;margin:4px 0;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:4px;padding:3px 6px;';

/** 選択肢の並び: [値, 表示ラベル] */
export type SelectOptions = ReadonlyArray<readonly [value: string, label: string]>;

/** 値が混在しているときに選ぶ空欄 */
export const MIXED_OPTION = ['', ''] as const;

/** 区画役割の選択肢 */
export const TILE_ROLE_OPTIONS: SelectOptions = [
  MIXED_OPTION,
  ['residential', '住宅'],
  ['commercial', '商業'],
  ['office', 'オフィス'],
  ['park', '公園・緑地'],
  ['plaza', '広場'],
  ['water', '水域'],
  ['industrial', '工業・倉庫'],
  ['station', '駅'],
];

/**
 * 選択欄の HTML
 * @param id 要素 ID
 * @param options 選択肢
 * @param current 現在の値（混在は空文字）
 * @returns select タグ
 */
export function selectHtml(id: string, options: SelectOptions, current: string): string {
  const items = options.map(
    ([value, label]) => `<option value="${value}"${value === current ? ' selected' : ''}>${label}</option>`,
  );
  return `<select id="${id}" style="${SELECT_STYLE}">${items.join('')}</select>`;
}

/** 詳細パネルの入力欄と編集処理のつなぎ込み */
export interface DetailBinder {
  panel: HTMLElement;
  layerCtrl: EditorLayerController;
  /** 編集後の再描画処理 */
  onEdited: () => void;
}

/**
 * 入力欄が変わったら、値を反映して再描画する（欄が無い種別では何もしない）
 * @param binder つなぎ込み
 * @param id 要素 ID
 * @param apply 値の反映
 */
export function bindValue(binder: DetailBinder, id: string, apply: (value: string) => void): void {
  const field = binder.panel.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`);
  field?.addEventListener('change', () => {
    apply(field.value);
    binder.onEdited();
  });
}

/**
 * 値が混在し得る入力欄をつなぐ（空欄のままなら何も変えない）
 * @param binder つなぎ込み
 * @param id 要素 ID
 * @param apply 値の反映
 */
export function bindMixedValue(binder: DetailBinder, id: string, apply: (value: string) => void): void {
  const field = binder.panel.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`);
  field?.addEventListener('change', () => {
    if (field.value === '') return;
    apply(field.value);
    binder.onEdited();
  });
}
