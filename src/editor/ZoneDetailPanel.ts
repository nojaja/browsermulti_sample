/**
 * 選択中の区画の詳細（用途・優先度・街並み・結合の密度と、目印の建物の向き・高さ・型）
 */
import { MAX_BUILDING_HEIGHT } from '../domain/placement/proceduralStructures';
import type { LandmarkDesignId, Streetscape } from '../domain/schema/mapSchema';
import {
  bindMixedValue,
  bindValue,
  type DetailBinder,
  INPUT_STYLE,
  type SelectOptions,
  selectHtml,
  TILE_ROLE_OPTIONS,
} from './DetailFields';
import type { ZoneDetail, ZonePatch } from './layers/ZoneEditing';

const STREETSCAPE_OPTIONS: SelectOptions = [
  ['', '標準'],
  ['electric_town', '電気街 (electric_town)'],
  ['hillside', '坂の街 (hillside)'],
  ['nightlife', '繁華街 (nightlife)'],
  ['business_tower', 'オフィス街 (business_tower)'],
];

const DESIGN_OPTIONS: SelectOptions = [
  ['', '用途から決める'],
  ['mega_tower', '超高層ビル (mega_tower)'],
  ['slab_tower', '板状の高層 (slab_tower)'],
  ['lattice_tower', '鉄塔 (lattice_tower)'],
];

/** 数値の入力欄 */
interface NumberField {
  id: string;
  label: string;
  key: 'priority' | 'heightMultiplier' | 'mergeDensity' | 'rotationDeg' | 'heightMeters';
  min: number;
  max: number;
  step: number;
  /** 空欄の意味（空欄にできない項目では省略） */
  blank?: string;
}

const COMMON_FIELDS: readonly NumberField[] = [
  { id: 'detail-zone-priority', label: '優先度（大きいほうを使う）', key: 'priority', min: 0, max: 9999, step: 1 },
  { id: 'detail-zone-height-mult', label: '高さ倍率', key: 'heightMultiplier', min: 0.4, max: 5, step: 0.1 },
  {
    id: 'detail-zone-merge',
    label: '密度（結合） 0〜1。1 で全体を 1 棟にする',
    key: 'mergeDensity',
    min: 0,
    max: 1,
    step: 0.1,
    blank: '従来どおり',
  },
];

/** 目印の建物（密度 1）だけで使う項目 */
const LANDMARK_FIELDS: readonly NumberField[] = [
  {
    id: 'detail-zone-rotation',
    label: '向き (度)',
    key: 'rotationDeg',
    min: -360,
    max: 360,
    step: 5,
    blank: '最寄りの道路に沿う',
  },
  {
    id: 'detail-zone-height',
    label: `高さ (m)。${MAX_BUILDING_HEIGHT} まで`,
    key: 'heightMeters',
    min: 12,
    max: MAX_BUILDING_HEIGHT,
    step: 1,
    blank: '自動',
  },
];

/**
 * 数値の入力欄の HTML
 * @param field 入力欄
 * @param value 今の値
 * @returns HTML
 */
function numberHtml(field: NumberField, value: number | undefined): string {
  const { id, label, min, max, step, blank = '' } = field;
  return (
    `<b>${label}:</b><br/><input id="${id}" type="number" min="${min}" max="${max}" step="${step}" ` +
    `value="${value ?? ''}" placeholder="${blank}" style="${INPUT_STYLE}" /><br/>`
  );
}

/**
 * 目印の建物ができるかの説明
 * @param footprint 建つ範囲の面積 [m²]（計算していなければ undefined）
 * @returns HTML
 */
function outcomeHtml(footprint: number | undefined): string {
  if (footprint === undefined) return '';
  return footprint > 0
    ? `<b>建物の広さ:</b> ${Math.round(footprint)}m²<br/>`
    : '<div style="color:#f87171;">敷地が狭くて建てられません。道路から離すか、タイルを増やしてください</div>';
}

/**
 * 処理名: 区画の詳細 HTML
 * @param sel 選択中の区画
 * @returns HTML
 */
export function zoneDetailHtml(sel: ZoneDetail): string {
  const { area } = sel;
  const landmarkHtml = sel.isLandmark
    ? outcomeHtml(sel.footprint) +
      `<b>建物の型:</b><br/>${selectHtml('detail-zone-design', DESIGN_OPTIONS, area.buildingDesign ?? '')}<br/>` +
      LANDMARK_FIELDS.map((f) => numberHtml(f, area[f.key])).join('')
    : '';
  return (
    `<b>種別:</b> ${sel.isLandmark ? '目印の建物の敷地' : '区画'}<br/><b>ID:</b> ${sel.id}<br/>` +
    `<b>広さ:</b> ${sel.tiles}タイル (${sel.tiles * 100}m²)<br/>` +
    `<b>用途:</b><br/>${selectHtml('detail-zone-archetype', TILE_ROLE_OPTIONS, area.archetype)}<br/>` +
    `<b>街並み:</b><br/>${selectHtml('detail-zone-streetscape', STREETSCAPE_OPTIONS, area.streetscape ?? '')}<br/>` +
    COMMON_FIELDS.map((f) => numberHtml(f, area[f.key])).join('') +
    landmarkHtml +
    `<b>建ぺい率（記録）:</b> ${area.density}<br/>`
  );
}

/**
 * 処理名: 区画の詳細の入力配線
 * @param binder つなぎ込み
 */
export function bindZoneDetail(binder: DetailBinder): void {
  /**
   * 選択中の区画を変える
   * @param patch 変える項目
   */
  const update = (patch: ZonePatch): void => {
    binder.layerCtrl.selection.zones.update(patch);
  };
  bindMixedValue(binder, 'detail-zone-archetype', (archetype) => update({ archetype }));
  bindValue(binder, 'detail-zone-streetscape', (value) =>
    update({ streetscape: (value || undefined) as Streetscape | undefined }),
  );
  bindValue(binder, 'detail-zone-design', (value) =>
    update({ buildingDesign: (value || undefined) as LandmarkDesignId | undefined }),
  );
  for (const { id, key, min, max, blank } of [...COMMON_FIELDS, ...LANDMARK_FIELDS]) {
    bindValue(binder, id, (value) => {
      if (value !== '') update({ [key]: Math.max(min, Math.min(max, Number(value))) });
      else if (blank) update({ [key]: undefined });
    });
  }
}
