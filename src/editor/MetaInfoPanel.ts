import type { BiomeDefinition, MapProject } from '../domain/schema/mapSchema';
import type { EditorLayerController } from './EditorLayerController';

const FIELD_INPUT =
  'width:100%;background:#1e293b;color:#f8fafc;border:1px solid #334155;border-radius:4px;padding:6px 8px;font-size:12px;';
const CARD_STYLE =
  'background:#1e293b;border:1px solid #334155;border-radius:6px;padding:14px;margin-bottom:16px;max-width:860px;';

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
    `<label>高級・スポーツ(台)<input class="meta-biome-good-car" type="number" min="0" value="${b.goodCarCount ?? 4}" style="${FIELD_INPUT}" /></label>` +
    `<label>一般・商用(台)<input class="meta-biome-bad-car" type="number" min="0" value="${b.badCarCount ?? 6}" style="${FIELD_INPUT}" /></label>` +
    `<label>パトカー(台)<input class="meta-biome-police-car" type="number" min="0" value="${b.policeCarCount ?? 1}" style="${FIELD_INPUT}" /></label>` +
    `<label>反社勢車(台)<input class="meta-biome-hansya-car" type="number" min="0" value="${b.hansyaCarCount ?? 0}" style="${FIELD_INPUT}" /></label>` +
    `</div>` +
    `<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;font-size:11px;color:#94a3b8;">` +
    `<label>一般市民(人)<input class="meta-biome-civilian" type="number" min="0" value="${b.civilianCount ?? 20}" style="${FIELD_INPUT}" /></label>` +
    `<label>警官(人)<input class="meta-biome-police-ped" type="number" min="0" value="${b.policePedCount ?? 0}" style="${FIELD_INPUT}" /></label>` +
    `<label>車泥棒(人)<input class="meta-biome-carthief" type="number" min="0" value="${b.carthiefCount ?? 0}" style="${FIELD_INPUT}" /></label>` +
    `<label>スリ(人)<input class="meta-biome-mugger" type="number" min="0" value="${b.muggerCount ?? 0}" style="${FIELD_INPUT}" /></label>` +
    `<label>横並び歩き(人)<input class="meta-biome-side-by-side-walker" type="number" min="0" value="${b.sideBySideWalkerCount ?? 0}" style="${FIELD_INPUT}" /></label>` +
    `<label>反社勢(人)<input class="meta-biome-hansya-char" type="number" min="0" value="${b.hansyaCharCount ?? 0}" style="${FIELD_INPUT}" /></label>` +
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

  bindMetaInputs(container, project, layerCtrl, onChanged);
}

/**
 * 処理名: メタ情報入力のイベント配線
 * @param container パネル要素
 * @param project プロジェクト
 * @param layerCtrl 編集コントローラ
 * @param onChanged 更新後コールバック
 */
function bindMetaInputs(
  container: HTMLElement,
  project: MapProject,
  layerCtrl: EditorLayerController,
  onChanged: () => void,
): void {
  /**
   * ID で入力要素を取得する
   * @param id 要素 ID
   * @returns 入力要素
   */
  const byId = (id: string) => container.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`);
  byId('meta-spec-id')?.addEventListener('change', (e) => {
    layerCtrl.updateMetaSpec({ id: (e.target as HTMLInputElement).value.trim() });
    onChanged();
  });
  byId('meta-spec-name')?.addEventListener('change', (e) => {
    layerCtrl.updateMetaSpec({ name: (e.target as HTMLInputElement).value });
    onChanged();
  });
  byId('meta-spec-desc')?.addEventListener('change', (e) => {
    layerCtrl.updateMetaSpec({ description: (e.target as HTMLInputElement).value });
    onChanged();
  });
  /**
   * チャンクサイズ変更を反映する
   */
  const applySize = () => {
    const cx = Number((byId('meta-spec-cx') as HTMLInputElement)?.value ?? project.spec.chunksX);
    const cy = Number((byId('meta-spec-cy') as HTMLInputElement)?.value ?? project.spec.chunksY);
    layerCtrl.updateMetaSpec({ chunksX: cx, chunksY: cy });
    onChanged();
  };
  byId('meta-spec-cx')?.addEventListener('change', applySize);
  byId('meta-spec-cy')?.addEventListener('change', applySize);
  byId('meta-spec-seed')?.addEventListener('change', (e) => {
    layerCtrl.updateMetaSpec({ seed: Number((e.target as HTMLInputElement).value) || 0 });
    onChanged();
  });
  byId('meta-spec-train')?.addEventListener('change', (e) => {
    layerCtrl.updateMetaSpec({ hasCircularTrain: (e.target as HTMLInputElement).checked });
    onChanged();
  });
  bindBiomeListInputs(container, project, layerCtrl, onChanged);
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
    const next: BiomeDefinition[] = rows.map((row, idx) => {
      const prev = project.spec.biomes[idx] ?? { id: `biome_${idx}`, name: `バイオーム${idx}` };
      const id = row.querySelector<HTMLInputElement>('.meta-biome-id')?.value.trim() || prev.id;
      const name = row.querySelector<HTMLInputElement>('.meta-biome-name')?.value ?? prev.name;
      const color = row.querySelector<HTMLInputElement>('.meta-biome-color')?.value ?? prev.color;
      const goodCarCount = Math.max(
        0,
        Math.round(Number(row.querySelector<HTMLInputElement>('.meta-biome-good-car')?.value ?? 4)),
      );
      const badCarCount = Math.max(
        0,
        Math.round(Number(row.querySelector<HTMLInputElement>('.meta-biome-bad-car')?.value ?? 6)),
      );
      const policeCarCount = Math.max(
        0,
        Math.round(Number(row.querySelector<HTMLInputElement>('.meta-biome-police-car')?.value ?? 1)),
      );
      const hansyaCarCount = Math.max(
        0,
        Math.round(Number(row.querySelector<HTMLInputElement>('.meta-biome-hansya-car')?.value ?? 0)),
      );
      const civilianCount = Math.max(
        0,
        Math.round(Number(row.querySelector<HTMLInputElement>('.meta-biome-civilian')?.value ?? 20)),
      );
      const policePedCount = Math.max(
        0,
        Math.round(Number(row.querySelector<HTMLInputElement>('.meta-biome-police-ped')?.value ?? 0)),
      );
      const carthiefCount = Math.max(
        0,
        Math.round(Number(row.querySelector<HTMLInputElement>('.meta-biome-carthief')?.value ?? 0)),
      );
      const muggerCount = Math.max(
        0,
        Math.round(Number(row.querySelector<HTMLInputElement>('.meta-biome-mugger')?.value ?? 0)),
      );
      const sideBySideWalkerCount = Math.max(
        0,
        Math.round(Number(row.querySelector<HTMLInputElement>('.meta-biome-side-by-side-walker')?.value ?? 0)),
      );
      const hansyaCharCount = Math.max(
        0,
        Math.round(Number(row.querySelector<HTMLInputElement>('.meta-biome-hansya-char')?.value ?? 0)),
      );
      return {
        ...prev,
        id,
        name,
        color,
        goodCarCount,
        badCarCount,
        policeCarCount,
        hansyaCarCount,
        civilianCount,
        policePedCount,
        carthiefCount,
        muggerCount,
        sideBySideWalkerCount,
        hansyaCharCount,
      };
    });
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
        goodCarCount: 4,
        badCarCount: 6,
        policeCarCount: 1,
        hansyaCarCount: 0,
        civilianCount: 20,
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
