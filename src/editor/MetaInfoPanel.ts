import { DEFAULT_BIOME_POPULATION } from '../domain/schema/biomePopulation';
import type { BiomeDefinition, MapProject, MapSpecMeta } from '../domain/schema/mapSchema';
import type { EditorLayerController } from './EditorLayerController';

const FIELD_INPUT =
  'width:100%;background:#1e293b;color:#f8fafc;border:1px solid #334155;border-radius:4px;padding:6px 8px;font-size:12px;';
const CARD_STYLE =
  'background:#1e293b;border:1px solid #334155;border-radius:6px;padding:14px;margin-bottom:16px;max-width:860px;';

/** 台数・人数の入力欄: [更新する項目, class の末尾, 見出し, 未設定のときの値] */
const CAR_COUNT_FIELDS = [
  ['goodCarCount', 'good-car', '高級・スポーツ(台)', DEFAULT_BIOME_POPULATION.goodCarCount],
  ['badCarCount', 'bad-car', '一般・商用(台)', DEFAULT_BIOME_POPULATION.badCarCount],
  ['policeCarCount', 'police-car', 'パトカー(台)', DEFAULT_BIOME_POPULATION.policeCarCount],
  ['hansyaCarCount', 'hansya-car', '反社勢車(台)', DEFAULT_BIOME_POPULATION.hansyaCarCount],
] as const;
const PERSON_COUNT_FIELDS = [
  ['civilianCount', 'civilian', '一般市民(人)', DEFAULT_BIOME_POPULATION.civilianCount],
  ['policePedCount', 'police-ped', '警官(人)', 0],
  ['carthiefCount', 'carthief', '車泥棒(人)', 0],
  ['muggerCount', 'mugger', 'スリ(人)', 0],
  ['sideBySideWalkerCount', 'side-by-side-walker', '横並び歩き(人)', 0],
  ['hansyaCharCount', 'hansya-char', '反社勢(人)', 0],
] as const;

type CountField = (typeof CAR_COUNT_FIELDS)[number] | (typeof PERSON_COUNT_FIELDS)[number];

/**
 * 台数・人数の入力欄の HTML
 * @param b バイオーム定義
 * @param fields 入力欄
 * @returns 入力欄の HTML
 */
function countInputsHtml(b: BiomeDefinition, fields: readonly CountField[]): string {
  return fields
    .map(
      ([key, cls, label, fallback]) =>
        `<label>${label}<input class="meta-biome-${cls}" type="number" min="0" value="${b[key] ?? fallback}" style="${FIELD_INPUT}" /></label>`,
    )
    .join('');
}

/**
 * 処理名: バイオーム行の HTML 生成
 * @param b バイオーム定義
 * @param idx インデックス
 * @returns 行 HTML
 */
function biomeRowHtml(b: BiomeDefinition, idx: number): string {
  return (
    `<div data-biome-idx="${idx}" style="border:1px solid #334155;border-radius:4px;padding:6px;margin-bottom:6px;">` +
    `<div style="display:grid;grid-template-columns:130px 1fr 70px 60px;gap:6px;align-items:center;margin-bottom:4px;">` +
    `<input class="meta-biome-id" value="${b.id}" placeholder="id" style="${FIELD_INPUT}" />` +
    `<input class="meta-biome-name" value="${b.name}" placeholder="表示名" style="${FIELD_INPUT}" />` +
    `<input class="meta-biome-color" type="color" value="${b.color ?? '#64748b'}" style="width:100%;height:30px;background:#0f172a;border:1px solid #334155;border-radius:4px;" />` +
    `<button type="button" class="meta-biome-del" data-del-idx="${idx}" style="background:#991b1b;border-color:#ef4444;">削除</button>` +
    `</div>` +
    `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;font-size:11px;color:#94a3b8;margin-bottom:4px;">` +
    countInputsHtml(b, CAR_COUNT_FIELDS) +
    `</div>` +
    `<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;font-size:11px;color:#94a3b8;">` +
    countInputsHtml(b, PERSON_COUNT_FIELDS) +
    `</div>` +
    `</div>`
  );
}

/**
 * 処理名: メタ情報編集パネルの描画と配線
 *
 * 処理概要:
 * マップの spec（id・名称・説明・chunksX/Y・seed・環状列車・バイオーム定義一覧）および style を編集する UI を描画する
 *
 * 実装理由:
 * メタ情報編集ビューをエディタ本体から分離し、見通しよく Undo 可能な編集を行うため
 * @param container 描画先コンテナ
 * @param project 現在のプロジェクト
 * @param layerCtrl 編集コントローラ
 * @param onChanged 変更後の再描画コールバック
 */
export function renderMetaInfoPanel(
  container: HTMLElement,
  project: MapProject,
  layerCtrl: EditorLayerController,
  onChanged: () => void,
): void {
  const { spec } = project;
  container.innerHTML =
    `<h2 style="margin:0 0 12px;color:#38bdf8;">マップメタ情報編集</h2>` +
    `<div style="${CARD_STYLE}">` +
    `<h3 style="margin:0 0 10px;font-size:14px;">基本仕様 (spec)</h3>` +
    `<div style="display:grid;grid-template-columns:160px 1fr;gap:8px 12px;align-items:center;">` +
    `<label>マップ ID:</label><input id="meta-spec-id" value="${spec.id ?? project.id ?? ''}" style="${FIELD_INPUT}" />` +
    `<label>マップ名:</label><input id="meta-spec-name" value="${spec.name}" style="${FIELD_INPUT}" />` +
    `<label>説明:</label><input id="meta-spec-desc" value="${spec.description}" style="${FIELD_INPUT}" />` +
    `<label>チャンクサイズ (X × Y):</label><div style="display:flex;gap:8px;align-items:center;">` +
    `<input id="meta-spec-cx" type="number" min="1" max="16" value="${spec.chunksX}" style="${FIELD_INPUT}width:90px;" />` +
    `<span>×</span>` +
    `<input id="meta-spec-cy" type="number" min="1" max="16" value="${spec.chunksY}" style="${FIELD_INPUT}width:90px;" />` +
    `</div>` +
    `<label>ワールドシード (seed):</label><input id="meta-spec-seed" type="number" value="${spec.seed}" style="${FIELD_INPUT}width:160px;" />` +
    `<label>環状鉄道 (hasCircularTrain):</label><input id="meta-spec-train" type="checkbox"${spec.hasCircularTrain ? ' checked' : ''} style="width:18px;height:18px;" />` +
    `<label>公園・緑地が並ぶ所を森にする:</label><input id="meta-spec-forest" type="checkbox"${spec.forestParks ? ' checked' : ''} style="width:18px;height:18px;" />` +
    `</div></div>` +
    `<div style="${CARD_STYLE}">` +
    `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">` +
    `<h3 style="margin:0;font-size:14px;">バイオーム定義 (spec.biomes)</h3>` +
    `<button id="meta-biome-add" type="button" class="primary">+ バイオーム追加</button>` +
    `</div>` +
    `<div style="display:grid;grid-template-columns:130px 1fr 70px 80px 60px;gap:6px;font-size:11px;color:#94a3b8;margin-bottom:4px;">` +
    `<span>ID</span><span>名称</span><span>色</span><span>車両密度</span><span>操作</span></div>` +
    `<div id="meta-biome-list">${spec.biomes.map((b, i) => biomeRowHtml(b, i)).join('')}</div>` +
    `</div>`;

  bindMetaInputs(container, layerCtrl, onChanged);
  bindBiomeListInputs(container, project, layerCtrl, onChanged);
}

/**
 * 処理名: メタ情報入力のイベント配線
 * @param container パネル要素
 * @param layerCtrl 編集コントローラ
 * @param onChanged 更新後コールバック
 */
function bindMetaInputs(container: HTMLElement, layerCtrl: EditorLayerController, onChanged: () => void): void {
  /**
   * 基本仕様の入力欄をつなぐ
   * @param id 要素 ID
   * @param patchOf 入力欄から更新内容を作る処理
   */
  const bindSpec = (id: string, patchOf: (input: HTMLInputElement) => Partial<MapSpecMeta>): void => {
    const input = container.querySelector(`#${id}`) as HTMLInputElement;
    input.addEventListener('change', () => {
      layerCtrl.updateMetaSpec(patchOf(input));
      onChanged();
    });
  };
  bindSpec('meta-spec-id', (input) => ({ id: input.value.trim() }));
  bindSpec('meta-spec-name', (input) => ({ name: input.value }));
  bindSpec('meta-spec-desc', (input) => ({ description: input.value }));
  bindSpec('meta-spec-cx', (input) => ({ chunksX: Number(input.value) }));
  bindSpec('meta-spec-cy', (input) => ({ chunksY: Number(input.value) }));
  bindSpec('meta-spec-seed', (input) => ({ seed: Number(input.value) }));
  bindSpec('meta-spec-forest', (input) => ({ forestParks: input.checked }));
  bindSpec('meta-spec-train', (input) => ({ hasCircularTrain: input.checked }));
}

/**
 * バイオーム行の入力欄から定義を作る
 * @param row 行
 * @param prev 変更前の定義
 * @returns 変更後の定義
 */
function biomeFromRow(row: HTMLElement, prev: BiomeDefinition): BiomeDefinition {
  /**
   * 入力欄の値
   * @param cls class の末尾
   * @returns 値
   */
  const valueOf = (cls: string): string => (row.querySelector(`.meta-biome-${cls}`) as HTMLInputElement).value;
  const counts = [...CAR_COUNT_FIELDS, ...PERSON_COUNT_FIELDS].map(([key, cls]) => [
    key,
    Math.max(0, Math.round(Number(valueOf(cls)))),
  ]);
  return {
    ...prev,
    id: valueOf('id').trim() || prev.id,
    name: valueOf('name'),
    color: valueOf('color'),
    ...Object.fromEntries(counts),
  };
}

/**
 * 処理名: バイオーム一覧入力のイベント配線
 * @param container パネル要素
 * @param project プロジェクト
 * @param layerCtrl 編集コントローラ
 * @param onChanged 更新後コールバック
 */
function bindBiomeListInputs(
  container: HTMLElement,
  project: MapProject,
  layerCtrl: EditorLayerController,
  onChanged: () => void,
): void {
  /**
   * バイオーム入力欄の変更をメタ情報へ反映する
   */
  const syncBiomes = () => {
    const rows = Array.from(container.querySelectorAll<HTMLElement>('[data-biome-idx]'));
    const next = rows.map((row, idx) => biomeFromRow(row, project.spec.biomes[idx]));
    layerCtrl.updateMetaSpec({ biomes: next });
    onChanged();
  };
  container.querySelector('#meta-biome-add')?.addEventListener('click', () => {
    const n = project.spec.biomes.length + 1;
    const next = [
      ...project.spec.biomes,
      {
        id: `biome_${n}`,
        name: `新規バイオーム ${n}`,
        color: '#38bdf8',
        ...DEFAULT_BIOME_POPULATION,
      },
    ];
    layerCtrl.updateMetaSpec({ biomes: next });
    onChanged();
  });
  container.querySelectorAll<HTMLElement>('.meta-biome-del').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (project.spec.biomes.length <= 1) return;
      const delIdx = Number(btn.dataset.delIdx);
      const next = project.spec.biomes.filter((_, i) => i !== delIdx);
      layerCtrl.updateMetaSpec({ biomes: next });
      onChanged();
    });
  });
  container.querySelectorAll('#meta-biome-list input').forEach((inp) => {
    inp.addEventListener('change', syncBiomes);
  });
}
