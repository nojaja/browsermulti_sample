import type {
  BiomeDefinition,
  EdgeElevationMode,
  MapObjectHeightMode,
  RoadProfileId,
} from '../domain/schema/mapSchema';
import type { EditorLayerController, SelectedItemDetail, TileRole } from './EditorLayerController';
import { CONNECTOR_LABELS, type ConnectorType } from './GraphEditOps';
import { OBJECT_KIND_META } from './objectKindMeta';

type ChunkSel = Extract<SelectedItemDetail, { kind: 'chunk_cell' | 'chunk_range' }>;
type TileSel = Extract<SelectedItemDetail, { kind: 'tile_cell' | 'tile_range' }>;
type ElevSel = Extract<SelectedItemDetail, { kind: 'elevation_cell' | 'elevation_range' }>;
type ObjSel = Extract<SelectedItemDetail, { kind: 'object' }>;
type EdgeSel = Extract<SelectedItemDetail, { kind: 'edge' }>;

const SELECT_STYLE = 'width:100%;margin:4px 0;';
const INPUT_STYLE =
  'width:100%;margin:4px 0;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:4px;padding:3px 6px;';
const DELETE_BTN_HTML =
  '<div style="margin-top:8px;"><button id="detail-delete-btn" style="width:100%;background:#991b1b;border-color:#ef4444;color:#fff;">削除 (Delete)</button></div>';

const WEAPON_OPTIONS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'pistol', label: 'ピストル (pistol)' },
  { id: 'dual_pistol', label: '二丁拳銃 (dual_pistol)' },
  { id: 'smg', label: 'サブマシンガン (smg)' },
  { id: 'silenced_smg', label: 'サイレンサーSMG (silenced_smg)' },
  { id: 'shotgun', label: 'ショットガン (shotgun)' },
  { id: 'flamethrower', label: '火炎放射器 (flamethrower)' },
  { id: 'rocket', label: 'ロケットランチャー (rocket)' },
  { id: 'grenade', label: '手榴弾 (grenade)' },
  { id: 'molotov', label: '火炎瓶 (molotov)' },
  { id: 'electro_gun', label: 'エレクトロガン (electro_gun)' },
  { id: 'fist', label: '素手 (fist)' },
];

const VEHICLE_OPTIONS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'taxi', label: 'タクシー（3種ランダム） (taxi)' },
  { id: 'tank', label: '10式戦車 (tank)' },
  { id: 'apc', label: '96式装輪装甲車 (apc)' },
  { id: 'truck', label: 'コンテナトラクタヘッド (truck)' },
  { id: 'truck_trailer', label: 'コンテナセミトレーラ (truck_trailer)' },
  { id: 'tv_van', label: 'TV中継車 (tv_van)' },
  { id: 'hansya_car', label: '黒塗り高級セダン (hansya_car)' },
  { id: 'compact', label: 'コンパクトカー (compact)' },
  { id: 'sports', label: 'スポーツカー (sports)' },
  { id: 'muscle', label: 'マッスルカー (muscle)' },
  { id: 'police', label: 'パトカー (police)' },
  { id: 'swat', label: 'SWAT装甲車 (swat)' },
  { id: 'ambulance', label: '救急車 (ambulance)' },
  { id: 'firetruck', label: '消防車 (firetruck)' },
  { id: 'bus', label: 'バス (bus)' },
  { id: 'limo', label: 'リムジン (limo)' },
  { id: 'bike', label: 'バイク (bike)' },
  { id: 'kei_truck', label: '軽トラック (kei_truck)' },
  { id: 'luxury_minivan', label: '高級ミニバン (luxury_minivan)' },
  { id: 'postvan', label: '郵便バン (postvan)' },
  { id: 'land_roamer', label: 'SUV (land_roamer)' },
  { id: 'adtruck', label: '宣伝トラック (adtruck)' },
  { id: 'ae86', label: 'AE86 (ae86)' },
];

/**
 * <option> 要素の HTML
 * @param value 値
 * @param label 表示ラベル
 * @param selected 選択状態
 * @returns option タグ
 */
function optionHtml(value: string, label: string, selected: boolean): string {
  return `<option value="${value}"${selected ? ' selected' : ''}>${label}</option>`;
}

/**
 * 削除ボタンのクリックイベントを配線する
 * @param layerCtrl 編集コントローラ
 * @param onEdited 編集後の再描画処理
 */
function bindDeleteButton(layerCtrl: EditorLayerController, onEdited: () => void): void {
  const btn = document.getElementById('detail-delete-btn');
  btn?.addEventListener('click', () => {
    if (layerCtrl.deleteSelected()) onEdited();
  });
}

/**
 * 処理名: 選択詳細パネルの描画
 *
 * 処理概要:
 * 選択アイテムの種別に応じた詳細 HTML をパネルへ描き、編集用入力欄へ変更ハンドラを結び付ける
 *
 * 実装理由:
 * 種別ごとの表示・編集 UI をエディタ本体から分離し、個別に読めるようにするため
 * @param panel 描画先要素
 * @param sel 選択アイテム（未選択は null）
 * @param layerCtrl 編集コントローラ
 * @param onEdited 入力欄で編集したあとに呼ぶ再描画処理
 * @param biomes メタ情報で定義されたバイオーム一覧
 */
export function renderSelectionDetail(
  panel: HTMLElement,
  sel: SelectedItemDetail | null,
  layerCtrl: EditorLayerController,
  onEdited: () => void,
  biomes: BiomeDefinition[] = [],
): void {
  if (!sel) {
    panel.innerHTML = '未選択（「選択・移動」ツールでノード・線・配置物をクリック）';
    return;
  }
  if (sel.kind === 'node') {
    const curOv = sel.override ?? '';
    panel.innerHTML =
      `<b>種別:</b> 交差点ノード<br/><b>ID:</b> ${sel.id}<br/><b>座標:</b> (${sel.x}m, ${sel.y}m, z=${sel.z}m)<br/>` +
      `<b>交差点バリエーション:</b><br/>` +
      `<select id="detail-node-override" style="${SELECT_STYLE}">` +
      optionHtml('', '通常交差点 (デフォルト)', curOv === '') +
      optionHtml('no_crosswalk', '歩道無し交差点', curOv === 'no_crosswalk') +
      optionHtml('scramble', 'スクランブル交差点', curOv === 'scramble') +
      optionHtml('none', 'なし (接続・分岐点)', curOv === 'none') +
      `</select>` +
      DELETE_BTN_HTML;
    bindNodeDetail(layerCtrl, onEdited);
    bindDeleteButton(layerCtrl, onEdited);
  } else if (sel.kind === 'object') {
    panel.innerHTML = objectDetailHtml(sel) + DELETE_BTN_HTML;
    bindObjectDetail(layerCtrl, onEdited);
    bindDeleteButton(layerCtrl, onEdited);
  } else if (sel.kind === 'chunk_cell' || sel.kind === 'chunk_range') {
    panel.innerHTML = chunkDetailHtml(sel, biomes);
    bindChunkDetail(layerCtrl, onEdited);
  } else if (sel.kind === 'tile_cell' || sel.kind === 'tile_range') {
    panel.innerHTML = tileDetailHtml(sel);
    bindTileDetail(layerCtrl, onEdited);
  } else if (sel.kind === 'elevation_cell' || sel.kind === 'elevation_range') {
    panel.innerHTML = elevationDetailHtml(sel);
    bindElevationDetail(layerCtrl, onEdited);
  } else {
    panel.innerHTML = edgeDetailHtml(sel) + DELETE_BTN_HTML;
    bindEdgeDetail(layerCtrl, onEdited);
    bindDeleteButton(layerCtrl, onEdited);
  }
}

/**
 * 処理名: ノード詳細の入力配線
 * @param layerCtrl 編集コントローラ
 * @param onEdited 編集後の再描画処理
 */
function bindNodeDetail(layerCtrl: EditorLayerController, onEdited: () => void): void {
  const ovSel = document.getElementById('detail-node-override') as HTMLSelectElement | null;
  ovSel?.addEventListener('change', () => {
    const val = ovSel.value;
    const override = val === 'no_crosswalk' || val === 'scramble' || val === 'none' ? val : undefined;
    layerCtrl.updateSelectedNode({ override });
    onEdited();
  });
}

/**
 * 処理名: 配置オブジェクト詳細 HTML
 * @param sel オブジェクトの選択
 * @returns 座標・向き・高さ・武器の HTML
 */
function objectDetailHtml(sel: ObjSel): string {
  const meta = OBJECT_KIND_META[sel.objectKind];
  const deg = Math.round(((sel.rotationRad * 180) / Math.PI) * 10) / 10;
  const weaponRow =
    sel.objectKind === 'pickup_weapon'
      ? `<b>入手武器:</b><br/><select id="detail-obj-weapon" style="${SELECT_STYLE}">` +
        WEAPON_OPTIONS.map((w) => optionHtml(w.id, w.label, (sel.weaponId ?? 'pistol') === w.id)).join('') +
        `</select><br/>`
      : '';
  const vehicleRow =
    sel.objectKind === 'vehicle'
      ? `<b>車両カテゴリ:</b><br/><select id="detail-obj-vehicle" style="${SELECT_STYLE}">` +
        VEHICLE_OPTIONS.map((v) => optionHtml(v.id, v.label, (sel.subKind ?? 'taxi') === v.id)).join('') +
        `</select><br/>`
      : '';
  const zRow =
    sel.heightMode === 'manual'
      ? `<b>手動高さ Z (m):</b><br/><input id="detail-obj-z" type="number" step="0.5" value="${sel.z}" style="${INPUT_STYLE}" /><br/>`
      : `<b>高さ Z (タイル追随):</b> ${sel.z}m<br/>`;
  return (
    `<b>種別:</b> ${meta.label}<br/><b>ID:</b> ${sel.id}<br/>` +
    `<b>座標:</b> (${sel.x}m, ${sel.y}m)<br/>` +
    weaponRow +
    vehicleRow +
    `<b>向き (度):</b><br/>` +
    `<div style="display:flex;gap:4px;align-items:center;">` +
    `<input id="detail-obj-rot" type="number" step="15" value="${deg}" style="${INPUT_STYLE}margin:4px 0;flex:1;" />` +
    `<button id="detail-obj-rot90" type="button">+90°</button>` +
    `</div>` +
    `<b>高さモード:</b><br/>` +
    `<select id="detail-obj-height-mode" style="${SELECT_STYLE}">` +
    optionHtml('terrain', 'タイルに追随 (terrain)', sel.heightMode === 'terrain') +
    optionHtml('manual', '手動指定 (manual)', sel.heightMode === 'manual') +
    `</select><br/>` +
    zRow
  );
}

/**
 * 処理名: 配置オブジェクト詳細の入力配線
 * @param layerCtrl 編集コントローラ
 * @param onEdited 編集後の再描画処理
 */
function bindObjectDetail(layerCtrl: EditorLayerController, onEdited: () => void): void {
  const rotInput = document.getElementById('detail-obj-rot') as HTMLInputElement | null;
  rotInput?.addEventListener('change', () => {
    const rad = (Number(rotInput.value) * Math.PI) / 180;
    layerCtrl.updateSelectedObject({ rotationRad: rad });
    onEdited();
  });
  document.getElementById('detail-obj-rot90')?.addEventListener('click', () => {
    const curDeg = Number(rotInput?.value ?? 0);
    const nextRad = (((curDeg + 90) % 360) * Math.PI) / 180;
    layerCtrl.updateSelectedObject({ rotationRad: nextRad });
    onEdited();
  });
  const hmSel = document.getElementById('detail-obj-height-mode') as HTMLSelectElement | null;
  hmSel?.addEventListener('change', () => {
    layerCtrl.updateSelectedObject({ heightMode: hmSel.value as MapObjectHeightMode });
    onEdited();
  });
  const zInput = document.getElementById('detail-obj-z') as HTMLInputElement | null;
  zInput?.addEventListener('change', () => {
    layerCtrl.updateSelectedObject({ z: Number(zInput.value) });
    onEdited();
  });
  const wSel = document.getElementById('detail-obj-weapon') as HTMLSelectElement | null;
  wSel?.addEventListener('change', () => {
    layerCtrl.updateSelectedObject({ weaponId: wSel.value });
    onEdited();
  });
  const vSel = document.getElementById('detail-obj-vehicle') as HTMLSelectElement | null;
  vSel?.addEventListener('change', () => {
    layerCtrl.updateSelectedObject({ subKind: vSel.value });
    onEdited();
  });
}

/**
 * 処理名: チャンク詳細 HTML
 * @param sel チャンクセル・範囲の選択
 * @param biomes メタ情報のバイオーム一覧
 * @returns 範囲とバイオームセレクトの HTML
 */
function chunkDetailHtml(sel: ChunkSel, biomes: BiomeDefinition[]): string {
  const countText =
    sel.kind === 'chunk_cell'
      ? `(${sel.cx}, ${sel.cy})`
      : `(${sel.minCx}..${sel.maxCx}, ${sel.minCy}..${sel.maxCy}) [${(sel.maxCx - sel.minCx + 1) * (sel.maxCy - sel.minCy + 1)}件]`;
  const curBiome = sel.kind === 'chunk_cell' ? sel.biomeId : sel.commonBiomeId;
  return (
    `<b>種別:</b> チャンク (200m)<br/><b>範囲:</b> ${countText}<br/>` +
    `<b>バイオーム ID (一括変更):</b><br/>` +
    `<select id="detail-chunk-biome" style="${SELECT_STYLE}">` +
    optionHtml('', '', curBiome === null) +
    biomes.map((b) => optionHtml(b.id, `${b.name} (${b.id})`, curBiome === b.id)).join('') +
    `</select>`
  );
}

/**
 * 処理名: チャンク詳細の入力配線
 * @param layerCtrl 編集コントローラ
 * @param onEdited 編集後の再描画処理
 */
function bindChunkDetail(layerCtrl: EditorLayerController, onEdited: () => void): void {
  const biomeSel = document.getElementById('detail-chunk-biome') as HTMLSelectElement | null;
  biomeSel?.addEventListener('change', () => {
    if (!biomeSel.value) return;
    layerCtrl.updateSelectedChunkBiome(biomeSel.value);
    onEdited();
  });
}

/**
 * 処理名: タイル詳細 HTML
 * @param sel タイルセル・範囲の選択
 * @returns 範囲と区画役割セレクトの HTML
 */
function tileDetailHtml(sel: TileSel): string {
  const countText =
    sel.kind === 'tile_cell'
      ? `(${sel.bx}, ${sel.by})`
      : `(${sel.minBx}..${sel.maxBx}, ${sel.minBy}..${sel.maxBy}) [${(sel.maxBx - sel.minBx + 1) * (sel.maxBy - sel.minBy + 1)}件]`;
  const curRole = sel.kind === 'tile_cell' ? sel.role : sel.commonRole;
  return (
    `<b>種別:</b> 区画タイル (10m)<br/><b>範囲:</b> ${countText}<br/>` +
    `<b>区画役割 (一括変更):</b><br/>` +
    `<select id="detail-tile-role" style="${SELECT_STYLE}">` +
    optionHtml('', '', curRole === null) +
    optionHtml('residential', '住宅', curRole === 'residential') +
    optionHtml('commercial', '商業', curRole === 'commercial') +
    optionHtml('office', 'オフィス', curRole === 'office') +
    optionHtml('park', '公園・緑地', curRole === 'park') +
    optionHtml('plaza', '広場', curRole === 'plaza') +
    optionHtml('water', '水域', curRole === 'water') +
    optionHtml('industrial', '工業・倉庫', curRole === 'industrial') +
    optionHtml('station', '駅', curRole === 'station') +
    `</select>`
  );
}

/**
 * 処理名: タイル詳細の入力配線
 * @param layerCtrl 編集コントローラ
 * @param onEdited 編集後の再描画処理
 */
function bindTileDetail(layerCtrl: EditorLayerController, onEdited: () => void): void {
  const roleSel = document.getElementById('detail-tile-role') as HTMLSelectElement | null;
  roleSel?.addEventListener('change', () => {
    if (!roleSel.value) return;
    layerCtrl.updateSelectedTileRole(roleSel.value as TileRole);
    onEdited();
  });
}

/**
 * 処理名: スロープ有無セレクトの HTML
 * @param id 要素 ID
 * @param current 現在値（混在は null）
 * @returns select タグ
 */
function slopeSelectHtml(id: string, current: boolean | null): string {
  return (
    `<select id="${id}" style="${SELECT_STYLE}">` +
    optionHtml('', '', current === null) +
    optionHtml('true', '有効 (スロープ)', current === true) +
    optionHtml('false', '無効 (崖)', current === false) +
    `</select>`
  );
}

/**
 * 処理名: 標高詳細 HTML
 * @param sel 標高セル・範囲の選択
 * @returns 範囲・標高入力・スロープセレクトの HTML
 */
function elevationDetailHtml(sel: ElevSel): string {
  const isCell = sel.kind === 'elevation_cell';
  const countText = isCell
    ? `(${sel.rx}, ${sel.ry})`
    : `(${sel.minRx}..${sel.maxRx}, ${sel.minRy}..${sel.maxRy}) [${(sel.maxRx - sel.minRx + 1) * (sel.maxRy - sel.minRy + 1)}件]`;
  const curZ = isCell ? sel.z : sel.commonZ;
  const curSN = isCell ? sel.slopeNorth : sel.commonSlopeNorth;
  const curSE = isCell ? sel.slopeEast : sel.commonSlopeEast;
  const curSS = isCell ? sel.slopeSouth : sel.commonSlopeSouth;
  const curSW = isCell ? sel.slopeWest : sel.commonSlopeWest;
  return (
    `<b>種別:</b> 標高セル (25m)<br/><b>範囲:</b> ${countText}<br/>` +
    `<b>標高 (m / 最大64):</b><br/>` +
    `<input id="detail-elev-z" type="number" min="-64" max="64" step="0.5" value="${curZ ?? ''}" style="${INPUT_STYLE}" /><br/>` +
    `<b>北側スロープ:</b><br/>` +
    slopeSelectHtml('detail-elev-sn', curSN) +
    `<br/>` +
    `<b>東側スロープ:</b><br/>` +
    slopeSelectHtml('detail-elev-se', curSE) +
    `<br/>` +
    `<b>南側スロープ:</b><br/>` +
    slopeSelectHtml('detail-elev-ss', curSS) +
    `<br/>` +
    `<b>西側スロープ:</b><br/>` +
    slopeSelectHtml('detail-elev-sw', curSW)
  );
}

/**
 * 処理名: 標高詳細の入力配線
 * @param layerCtrl 編集コントローラ
 * @param onEdited 編集後の再描画処理
 */
function bindElevationDetail(layerCtrl: EditorLayerController, onEdited: () => void): void {
  const zInput = document.getElementById('detail-elev-z') as HTMLInputElement | null;
  zInput?.addEventListener('change', () => {
    if (zInput.value === '') return;
    layerCtrl.updateSelectedElevation({ z: Number(zInput.value) });
    onEdited();
  });
  const snSel = document.getElementById('detail-elev-sn') as HTMLSelectElement | null;
  snSel?.addEventListener('change', () => {
    if (snSel.value === '') return;
    layerCtrl.updateSelectedElevation({ slopeNorth: snSel.value === 'true' });
    onEdited();
  });
  const seSel = document.getElementById('detail-elev-se') as HTMLSelectElement | null;
  seSel?.addEventListener('change', () => {
    if (seSel.value === '') return;
    layerCtrl.updateSelectedElevation({ slopeEast: seSel.value === 'true' });
    onEdited();
  });
  const ssSel = document.getElementById('detail-elev-ss') as HTMLSelectElement | null;
  ssSel?.addEventListener('change', () => {
    if (ssSel.value === '') return;
    layerCtrl.updateSelectedElevation({ slopeSouth: ssSel.value === 'true' });
    onEdited();
  });
  const swSel = document.getElementById('detail-elev-sw') as HTMLSelectElement | null;
  swSel?.addEventListener('change', () => {
    if (swSel.value === '') return;
    layerCtrl.updateSelectedElevation({ slopeWest: swSel.value === 'true' });
    onEdited();
  });
}

/**
 * 処理名: エッジ詳細 HTML
 * @param sel エッジの選択
 * @returns 接続・描画方式・車線規模・標高モード・指定高さ・歩道の HTML
 */
function edgeDetailHtml(sel: EdgeSel): string {
  const curViaductHeight = Math.max(10, Math.min(60, Math.round((sel.viaductHeightMeters ?? 10) / 10) * 10));
  const viaductHeightHtml =
    sel.elevationMode === 'viaduct'
      ? `<b>高架の高さ (m):</b><br/>` +
        `<select id="detail-edge-viaduct-height" style="${SELECT_STYLE}">` +
        [10, 20, 30, 40, 50, 60].map((h) => optionHtml(String(h), `${h}m`, curViaductHeight === h)).join('') +
        `</select><br/>`
      : '';
  const customHeightHtml =
    sel.elevationMode === 'custom'
      ? `<b>指定高さ (m):</b> <input id="detail-edge-custom-height" type="number" value="${sel.customHeightMeters ?? 0}" min="-64" max="64" style="width:72px;margin:4px 0;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:4px;padding:2px 4px;" /><br/>`
      : '';
  return (
    `<b>種別:</b> グラフ線 (${sel.edgeKind})<br/><b>ID:</b> ${sel.id}<br/><b>接続:</b> ${sel.from} → ${sel.to}<br/>` +
    `<b>線の描画方式:</b><br/>` +
    `<select id="detail-edge-geometry" style="${SELECT_STYLE}">` +
    (Object.keys(CONNECTOR_LABELS) as ConnectorType[])
      .map((t) => optionHtml(t, CONNECTOR_LABELS[t], sel.geometryType === t))
      .join('') +
    `</select><br/>` +
    `<b>線の太さ (車線規模):</b><br/>` +
    `<select id="detail-edge-profile" style="${SELECT_STYLE}">` +
    optionHtml('R1_1L', '1車線・一方通行 (R0: 3.5m)', sel.roadProfile === 'R1_1L') +
    optionHtml('R1_2L', '2車線 (R1: 6.5m)', sel.roadProfile === 'R1_2L') +
    optionHtml('R2_4L', '4車線 (R2: 13.0m)', sel.roadProfile === 'R2_4L') +
    optionHtml('R3_4L_MED', '4車線+分離帯 (R3: 16.0m)', sel.roadProfile === 'R3_4L_MED') +
    optionHtml('R4_6L_MED', '6車線+分離帯 (R4: 22.5m)', sel.roadProfile === 'R4_6L_MED') +
    `</select><br/>` +
    (sel.roadProfile === 'R1_1L'
      ? `<b>進行方向 (1車線):</b><br/>` +
        `<select id="detail-edge-oneway" style="${SELECT_STYLE}">` +
        optionHtml('forward', `順方向 (${sel.from} → ${sel.to})`, (sel.onewayDirection ?? 'forward') === 'forward') +
        optionHtml('backward', `逆方向 (${sel.to} → ${sel.from})`, sel.onewayDirection === 'backward') +
        `</select><br/>`
      : '') +
    `<b>標高モード:</b><br/>` +
    `<select id="detail-edge-elev" style="${SELECT_STYLE}">` +
    optionHtml('ground', '地上 (タイル標高に追随)', sel.elevationMode === 'ground') +
    optionHtml('viaduct', '高架橋 (最小10m・10m区切り)', sel.elevationMode === 'viaduct') +
    optionHtml('ramp', '取付道路 (地上〜高架接続)', sel.elevationMode === 'ramp') +
    optionHtml('custom', '高さ指定 (差分でトンネル/崖自動判別)', sel.elevationMode === 'custom') +
    `</select><br/>` +
    viaductHeightHtml +
    customHeightHtml +
    `<b>歩道(左/右):</b> ${sel.sidewalkLeft} / ${sel.sidewalkRight}`
  );
}

/**
 * 処理名: エッジ詳細の入力配線
 * @param layerCtrl 編集コントローラ
 * @param onEdited 編集後の再描画処理
 */
function bindEdgeDetail(layerCtrl: EditorLayerController, onEdited: () => void): void {
  const geomSel = document.getElementById('detail-edge-geometry') as HTMLSelectElement | null;
  geomSel?.addEventListener('change', () => {
    layerCtrl.updateSelectedEdge({ geometryType: geomSel.value as ConnectorType });
    onEdited();
  });
  const profSel = document.getElementById('detail-edge-profile') as HTMLSelectElement | null;
  profSel?.addEventListener('change', () => {
    layerCtrl.updateSelectedEdge({ roadProfile: profSel.value as RoadProfileId });
    onEdited();
  });
  const onewaySel = document.getElementById('detail-edge-oneway') as HTMLSelectElement | null;
  onewaySel?.addEventListener('change', () => {
    layerCtrl.updateSelectedEdge({ onewayDirection: onewaySel.value as 'forward' | 'backward' });
    onEdited();
  });
  const elevSel = document.getElementById('detail-edge-elev') as HTMLSelectElement | null;
  elevSel?.addEventListener('change', () => {
    layerCtrl.updateSelectedEdge({ elevationMode: elevSel.value as EdgeElevationMode });
    onEdited();
  });
  const viaductHeightSel = document.getElementById('detail-edge-viaduct-height') as HTMLSelectElement | null;
  viaductHeightSel?.addEventListener('change', () => {
    layerCtrl.updateSelectedEdge({ viaductHeightMeters: Number(viaductHeightSel.value) });
    onEdited();
  });
  const customHeightInput = document.getElementById('detail-edge-custom-height') as HTMLInputElement | null;
  customHeightInput?.addEventListener('change', () => {
    layerCtrl.updateSelectedEdge({ customHeightMeters: Number(customHeightInput.value) });
    onEdited();
  });
}
