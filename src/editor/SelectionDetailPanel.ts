import type { MergeBlock } from '../domain/road/edgeMerge';
import { isOneway } from '../domain/road/roadLanes';
import { normalizeViaductHeight } from '../domain/road/viaductHeight';
import type {
  BiomeDefinition,
  EdgeElevationMode,
  MapObjectHeightMode,
  RailStationForm,
  RoadProfileId,
  SidewalkPatternId,
} from '../domain/schema/mapSchema';
import {
  bindMixedValue,
  bindValue,
  type DetailBinder,
  INPUT_STYLE,
  MIXED_OPTION,
  type SelectOptions,
  selectHtml,
  TILE_ROLE_OPTIONS,
} from './DetailFields';
import type { EditorLayerController, SelectedItemDetail, TileRole } from './EditorLayerController';
import { CONNECTOR_LABELS, type ConnectorType } from './GraphEditOps';
import { type DeckProfileChoice, type EdgeKind, type RoadClassChoice, toSchemaEdgeKind } from './layers/LayerTypes';
import { OBJECT_KIND_META } from './objectKindMeta';
import {
  bindTutorialStartDetail,
  bindTutorialStepDetail,
  tutorialStartDetailHtml,
  tutorialStepDetailHtml,
} from './TutorialDetailPanel';
import { bindZoneDetail, zoneDetailHtml } from './ZoneDetailPanel';

type ChunkSel = Extract<SelectedItemDetail, { kind: 'chunk_cell' | 'chunk_range' }>;
type TileSel = Extract<SelectedItemDetail, { kind: 'tile_cell' | 'tile_range' }>;
type ElevSel = Extract<SelectedItemDetail, { kind: 'elevation_cell' | 'elevation_range' }>;
type ObjSel = Extract<SelectedItemDetail, { kind: 'object' }>;
type NodeSel = Extract<SelectedItemDetail, { kind: 'node' }>;
type EdgeSel = Extract<SelectedItemDetail, { kind: 'edge' }>;

const DELETE_BTN_HTML =
  '<div style="margin-top:8px;"><button id="detail-delete-btn" style="width:100%;background:#991b1b;border-color:#ef4444;color:#fff;">削除 (Delete)</button></div>';

const ON_OFF_OPTIONS: SelectOptions = [
  ['off', 'なし'],
  ['on', 'あり'],
];

const WEAPON_OPTIONS: SelectOptions = [
  ['pistol', 'ピストル (pistol)'],
  ['dual_pistol', '二丁拳銃 (dual_pistol)'],
  ['smg', 'サブマシンガン (smg)'],
  ['silenced_smg', 'サイレンサーSMG (silenced_smg)'],
  ['shotgun', 'ショットガン (shotgun)'],
  ['flamethrower', '火炎放射器 (flamethrower)'],
  ['rocket', 'ロケットランチャー (rocket)'],
  ['grenade', '手榴弾 (grenade)'],
  ['molotov', '火炎瓶 (molotov)'],
  ['electro_gun', 'エレクトロガン (electro_gun)'],
  ['fist', '素手 (fist)'],
];

const VEHICLE_OPTIONS: SelectOptions = [
  ['taxi', 'タクシー（3種ランダム） (taxi)'],
  ['tank', '10式戦車 (tank)'],
  ['apc', '96式装輪装甲車 (apc)'],
  ['truck', 'コンテナトラクタヘッド (truck)'],
  ['truck_trailer', 'コンテナセミトレーラ (truck_trailer)'],
  ['tv_van', 'TV中継車 (tv_van)'],
  ['hansya_car', '黒塗り高級セダン (hansya_car)'],
  ['compact', 'コンパクトカー (compact)'],
  ['sports', 'スポーツカー (sports)'],
  ['muscle', 'マッスルカー (muscle)'],
  ['police', 'パトカー (police)'],
  ['swat', 'SWAT装甲車 (swat)'],
  ['ambulance', '救急車 (ambulance)'],
  ['firetruck', '消防車 (firetruck)'],
  ['bus', 'バス (bus)'],
  ['limo', 'リムジン (limo)'],
  ['bike', 'バイク (bike)'],
  ['kei_truck', '軽トラック (kei_truck)'],
  ['luxury_minivan', '高級ミニバン (luxury_minivan)'],
  ['postvan', '郵便バン (postvan)'],
  ['land_roamer', 'SUV (land_roamer)'],
  ['adtruck', '宣伝トラック (adtruck)'],
  ['ae86', 'AE86 (ae86)'],
  ['retro_coupe', '80sスポーツクーペ (retro_coupe)'],
  ['proto_bike', '試験型高速二輪車 (proto_bike)'],
  ['van', '商用ワンボックスバン (van)'],
  ['crossover_suv', 'クロスオーバーSUV (crossover_suv)'],
  ['hatchback', 'コンパクトハッチバック (hatchback)'],
];

const NODE_OVERRIDE_NONE_ONLY_OPTIONS: SelectOptions = [['none', 'なし (接続・分岐点)']];

const NODE_OVERRIDE_OPTIONS: SelectOptions = [
  ['', '通常交差点 (デフォルト)'],
  ['no_crosswalk', '歩道無し交差点'],
  ['scramble', 'スクランブル交差点'],
  ['none', 'なし (接続・分岐点)'],
];

const HEIGHT_MODE_OPTIONS: SelectOptions = [
  ['terrain', 'タイルに追随 (terrain)'],
  ['manual', '手動指定 (manual)'],
];

const SLOPE_OPTIONS: SelectOptions = [MIXED_OPTION, ['true', '有効 (スロープ)'], ['false', '無効 (崖)']];

const ROAD_PROFILE_OPTIONS: SelectOptions = [
  ['R1_1L', '1車線・一方通行 (R0: 3.5m)'],
  ['R1_2L', '2車線 (R1: 6.5m)'],
  ['R2_4L', '4車線 (R2: 13.0m)'],
  ['R3_4L_MED', '4車線+分離帯 (R3: 16.0m)'],
  ['R4_6L_MED', '6車線+分離帯 (R4: 22.5m)'],
];

const SIDEWALK_OPTIONS: SelectOptions = [
  ['S1_STANDARD', '標準 (2.5m)'],
  ['S2_BOULEVARD', '街路樹付き (4.5m)'],
  ['S3_COMMERCIAL', '商業・広い歩道 (4.5m)'],
  ['S4_ARCADE', 'アーケード (3.5m)'],
  ['S5_WATERFRONT', '水辺 (3.0m)'],
];

const ELEVATION_MODE_OPTIONS: SelectOptions = [
  ['ground', '地上 (タイル標高に追随)'],
  ['viaduct', '高架橋 (最小10m・10m区切り)'],
  ['ramp', '取付道路 (地上〜高架接続)'],
  ['custom', '高さ指定 (差分でトンネル/崖自動判別)'],
];

const VIADUCT_HEIGHT_OPTIONS: SelectOptions = [10, 20, 30, 40, 50, 60].map((h) => [String(h), `${h}m`]);

/** 標高セルの 4 辺のスロープ: [要素 ID, 見出し, 更新する項目] */
const SLOPE_FIELDS = [
  ['detail-elev-sn', '北側', 'slopeNorth'],
  ['detail-elev-se', '東側', 'slopeEast'],
  ['detail-elev-ss', '南側', 'slopeSouth'],
  ['detail-elev-sw', '西側', 'slopeWest'],
] as const;

/**
 * 範囲選択の座標と件数
 * @param x 横の [最小, 最大]
 * @param y 縦の [最小, 最大]
 * @returns 表示文字列
 */
function rangeText(x: readonly [number, number], y: readonly [number, number]): string {
  return `(${x[0]}..${x[1]}, ${y[0]}..${y[1]}) [${(x[1] - x[0] + 1) * (y[1] - y[0] + 1)}件]`;
}

/**
 * 削除ボタンのクリックイベントを配線する
 * @param binder つなぎ込み
 */
function bindDeleteButton(binder: DetailBinder): void {
  const { panel, layerCtrl, onEdited } = binder;
  panel.querySelector('#detail-delete-btn')?.addEventListener('click', () => {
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
  const binder: DetailBinder = { panel, layerCtrl, onEdited };
  if (sel.kind === 'node') {
    panel.innerHTML = nodeDetailHtml(sel) + DELETE_BTN_HTML;
    bindNodeDetail(binder);
  } else if (sel.kind === 'object') {
    panel.innerHTML = objectDetailHtml(sel) + DELETE_BTN_HTML;
    bindObjectDetail(binder);
  } else if (sel.kind === 'chunk_cell' || sel.kind === 'chunk_range') {
    panel.innerHTML = chunkDetailHtml(sel, biomes);
    bindMixedValue(binder, 'detail-chunk-biome', (value) => layerCtrl.updateSelectedChunkBiome(value));
  } else if (sel.kind === 'tile_cell' || sel.kind === 'tile_range') {
    panel.innerHTML = tileDetailHtml(sel);
    bindMixedValue(binder, 'detail-tile-role', (value) => layerCtrl.updateSelectedTileRole(value as TileRole));
  } else if (sel.kind === 'elevation_cell' || sel.kind === 'elevation_range') {
    panel.innerHTML = elevationDetailHtml(sel);
    bindElevationDetail(binder);
  } else if (sel.kind === 'zone') {
    panel.innerHTML = zoneDetailHtml(sel) + DELETE_BTN_HTML;
    bindZoneDetail(binder);
  } else if (sel.kind === 'tutorial_start') {
    panel.innerHTML = tutorialStartDetailHtml(sel);
    bindTutorialStartDetail(binder);
  } else if (sel.kind === 'tutorial_step') {
    panel.innerHTML = tutorialStepDetailHtml(sel) + DELETE_BTN_HTML;
    bindTutorialStepDetail(binder, sel);
  } else {
    panel.innerHTML = edgeDetailHtml(sel) + DELETE_BTN_HTML;
    bindEdgeDetail(binder);
  }
  bindDeleteButton(binder);
}

/**
 * 処理名: ノード詳細 HTML
 * @param sel ノードの選択
 * @returns 座標と交差点バリエーションの HTML
 */
function nodeDetailHtml(sel: NodeSel): string {
  const options = sel.overrideLockedNone ? NODE_OVERRIDE_NONE_ONLY_OPTIONS : NODE_OVERRIDE_OPTIONS;
  const selectedVal = sel.overrideLockedNone ? 'none' : (sel.override ?? '');
  return (
    `<b>種別:</b> 交差点ノード<br/><b>ID:</b> ${sel.id}<br/><b>座標:</b> (${sel.x}m, ${sel.y}m, z=${sel.z}m)<br/>` +
    `<b>交差点バリエーション:</b><br/>` +
    selectHtml('detail-node-override', options, selectedVal) +
    mergeHtml(sel.merge)
  );
}

/** 結合できない理由の説明 */
const MERGE_BLOCK_TEXT: Record<MergeBlock, string> = {
  kind: '線の種類が違うため結合できません（線路と駅は、どちらかにそろえると結合できます）',
  loop: '結合すると輪になるため結合できません',
};

/**
 * 処理名: 線の結合ボタンの HTML
 * @param merge つながる線の結合の可否（2 本でなければ undefined）
 * @returns HTML（2 本でなければ空）
 */
function mergeHtml(merge: NodeSel['merge']): string {
  if (!merge) return '';
  const differs = merge.differs ? '太さや高さなどの設定は、長い方の線に合わせます' : '';
  const note = merge.block ? MERGE_BLOCK_TEXT[merge.block] : differs;
  return (
    `<br/><button id="detail-node-merge" type="button" style="width:100%;margin-top:4px;"${merge.block ? ' disabled' : ''}>2 本の線を結合</button>` +
    (note && `<div style="color:#94a3b8;">${note}</div>`)
  );
}

/**
 * 処理名: ノード詳細の入力配線
 * @param binder つなぎ込み
 */
function bindNodeDetail(binder: DetailBinder): void {
  bindValue(binder, 'detail-node-override', (value) =>
    binder.layerCtrl.selection.updateSelectedNode({ override: (value || undefined) as NodeSel['override'] }),
  );
  binder.panel.querySelector('#detail-node-merge')?.addEventListener('click', () => {
    if (binder.layerCtrl.selection.mergeAtSelectedNode()) binder.onEdited();
  });
}

/**
 * 度をラジアンにする
 * @param degrees 度
 * @returns ラジアン
 */
function degToRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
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
      ? `<b>入手武器:</b><br/>${selectHtml('detail-obj-weapon', WEAPON_OPTIONS, sel.weaponId ?? 'pistol')}<br/>`
      : '';
  const vehicleRow =
    sel.objectKind === 'vehicle'
      ? `<b>車両カテゴリ:</b><br/>${selectHtml('detail-obj-vehicle', VEHICLE_OPTIONS, sel.subKind ?? 'taxi')}<br/>`
      : '';
  const stationRow =
    sel.objectKind === 'subway_entrance'
      ? `<b>駅名:</b><br/>${nameInputHtml('detail-obj-station-name', sel.stationName ?? '')}<br/>`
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
    stationRow +
    `<b>向き (度):</b><br/>` +
    `<div style="display:flex;gap:4px;align-items:center;">` +
    `<input id="detail-obj-rot" type="number" step="15" value="${deg}" style="${INPUT_STYLE}margin:4px 0;flex:1;" />` +
    `<button id="detail-obj-rot90" type="button">+90°</button>` +
    `</div>` +
    `<b>高さモード:</b><br/>` +
    selectHtml('detail-obj-height-mode', HEIGHT_MODE_OPTIONS, sel.heightMode) +
    `<br/>` +
    zRow
  );
}

/**
 * 処理名: 配置オブジェクト詳細の入力配線
 * @param binder つなぎ込み
 */
function bindObjectDetail(binder: DetailBinder): void {
  const { panel, layerCtrl, onEdited } = binder;
  bindValue(binder, 'detail-obj-station-name', (value) => layerCtrl.updateSelectedObject({ stationName: value }));
  bindValue(binder, 'detail-obj-rot', (value) =>
    layerCtrl.updateSelectedObject({ rotationRad: degToRad(Number(value)) }),
  );
  panel.querySelector('#detail-obj-rot90')?.addEventListener('click', () => {
    const degrees = Number(panel.querySelector<HTMLInputElement>('#detail-obj-rot')?.value);
    layerCtrl.updateSelectedObject({ rotationRad: degToRad((degrees + 90) % 360) });
    onEdited();
  });
  bindValue(binder, 'detail-obj-height-mode', (value) =>
    layerCtrl.updateSelectedObject({ heightMode: value as MapObjectHeightMode }),
  );
  bindValue(binder, 'detail-obj-z', (value) => layerCtrl.updateSelectedObject({ z: Number(value) }));
  bindValue(binder, 'detail-obj-weapon', (weaponId) => layerCtrl.updateSelectedObject({ weaponId }));
  bindValue(binder, 'detail-obj-vehicle', (subKind) => layerCtrl.updateSelectedObject({ subKind }));
}

/**
 * 処理名: チャンク詳細 HTML
 * @param sel チャンクセル・範囲の選択
 * @param biomes メタ情報のバイオーム一覧
 * @returns 範囲とバイオームセレクトの HTML
 */
function chunkDetailHtml(sel: ChunkSel, biomes: BiomeDefinition[]): string {
  const countText =
    sel.kind === 'chunk_cell' ? `(${sel.cx}, ${sel.cy})` : rangeText([sel.minCx, sel.maxCx], [sel.minCy, sel.maxCy]);
  const curBiome = sel.kind === 'chunk_cell' ? sel.biomeId : sel.commonBiomeId;
  return (
    `<b>種別:</b> チャンク (200m)<br/><b>範囲:</b> ${countText}<br/>` +
    `<b>バイオーム ID (一括変更):</b><br/>` +
    selectHtml(
      'detail-chunk-biome',
      [MIXED_OPTION, ...biomes.map((b) => [b.id, `${b.name} (${b.id})`] as const)],
      curBiome ?? '',
    )
  );
}

/**
 * 処理名: タイル詳細 HTML
 * @param sel タイルセル・範囲の選択
 * @returns 範囲と区画役割セレクトの HTML
 */
function tileDetailHtml(sel: TileSel): string {
  const countText =
    sel.kind === 'tile_cell' ? `(${sel.bx}, ${sel.by})` : rangeText([sel.minBx, sel.maxBx], [sel.minBy, sel.maxBy]);
  const curRole = sel.kind === 'tile_cell' ? sel.role : sel.commonRole;
  return (
    `<b>種別:</b> 区画タイル (10m)<br/><b>範囲:</b> ${countText}<br/>` +
    `<b>区画役割 (一括変更):</b><br/>` +
    selectHtml('detail-tile-role', TILE_ROLE_OPTIONS, curRole ?? '')
  );
}

/**
 * 処理名: 標高詳細 HTML
 * @param sel 標高セル・範囲の選択
 * @returns 範囲・標高入力・スロープセレクトの HTML
 */
function elevationDetailHtml(sel: ElevSel): string {
  const isCell = sel.kind === 'elevation_cell';
  const countText = isCell ? `(${sel.rx}, ${sel.ry})` : rangeText([sel.minRx, sel.maxRx], [sel.minRy, sel.maxRy]);
  const curZ = isCell ? sel.z : sel.commonZ;
  const slopes = isCell
    ? [sel.slopeNorth, sel.slopeEast, sel.slopeSouth, sel.slopeWest]
    : [sel.commonSlopeNorth, sel.commonSlopeEast, sel.commonSlopeSouth, sel.commonSlopeWest];
  return (
    `<b>種別:</b> 標高セル (25m)<br/><b>範囲:</b> ${countText}<br/>` +
    `<b>標高 (m / 最大64):</b><br/>` +
    `<input id="detail-elev-z" type="number" min="-64" max="64" step="0.5" value="${curZ ?? ''}" style="${INPUT_STYLE}" /><br/>` +
    SLOPE_FIELDS.map(
      ([id, side], i) => `<b>${side}スロープ:</b><br/>${selectHtml(id, SLOPE_OPTIONS, String(slopes[i] ?? ''))}`,
    ).join('<br/>')
  );
}

/**
 * 処理名: 標高詳細の入力配線
 * @param binder つなぎ込み
 */
function bindElevationDetail(binder: DetailBinder): void {
  const { layerCtrl } = binder;
  bindMixedValue(binder, 'detail-elev-z', (value) => layerCtrl.updateSelectedElevation({ z: Number(value) }));
  for (const [id, , field] of SLOPE_FIELDS) {
    bindMixedValue(binder, id, (value) => layerCtrl.updateSelectedElevation({ [field]: value === 'true' }));
  }
}

/** 線路の種類と、駅の形の選択肢 */
const RAIL_KIND_OPTIONS: SelectOptions = [
  ['railway', '線路'],
  ['station', '駅（線の全長）'],
];
const STATION_FORM_OPTIONS: SelectOptions = [
  ['elevated', '高架駅'],
  ['overtrack', '線路の上に駅舎'],
];

/** 道路の種類と、高架道路の縦断の選択肢 */
const ROAD_CLASS_OPTIONS: SelectOptions = [
  ['street', '一般道'],
  ['expressway', '高速道路'],
];
const DECK_PROFILE_OPTIONS: SelectOptions = [
  ['follow', '地形に沿う'],
  ['smooth', '起伏をならす'],
];

/**
 * 処理名: 名前の入力欄の HTML
 * @param id 要素 ID
 * @param value 名前
 * @returns HTML
 */
function nameInputHtml(id: string, value: string): string {
  const escaped = value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return `<input id="${id}" type="text" value="${escaped}" style="${INPUT_STYLE}" />`;
}

/**
 * 処理名: 一般道と高速道路の切り替えと、出入口の名前の HTML
 * @param sel エッジの選択
 * @returns HTML（道路でなければ空）
 */
function roadClassHtml(sel: EdgeSel): string {
  if (sel.roadClass === undefined) return '';
  const classHtml = `<b>道路の種類:</b><br/>${selectHtml('detail-edge-road-class', ROAD_CLASS_OPTIONS, sel.roadClass)}<br/>`;
  if (sel.interchangeName === undefined) return classHtml;
  return `${classHtml}<b>出入口の名前:</b> ${nameInputHtml('detail-edge-interchange-name', sel.interchangeName)}<br/>`;
}

/**
 * 処理名: 線路と駅の切り替えと、駅名・駅の形の HTML
 * @param sel エッジの選択
 * @returns HTML（線路・駅でなければ空）
 */
function railKindHtml(sel: EdgeSel): string {
  if (sel.edgeKind !== 'railway' && sel.edgeKind !== 'station') return '';
  const kindHtml = `<b>線路の種類:</b><br/>${selectHtml('detail-edge-rail-kind', RAIL_KIND_OPTIONS, sel.edgeKind)}<br/>`;
  if (sel.stationName === undefined || sel.stationForm === undefined) return kindHtml;
  return (
    kindHtml +
    `<b>駅名:</b> ${nameInputHtml('detail-edge-station-name', sel.stationName)}<br/>` +
    `<b>駅の形:</b><br/>${selectHtml('detail-edge-station-form', STATION_FORM_OPTIONS, sel.stationForm)}<br/>`
  );
}

/**
 * 処理名: 歩道の種類の HTML
 *
 * 処理概要: 道路は両側まとめて・片側ずつの選択欄、それ以外は値だけを出す。
 * マップの Y は南向きなので、始点から終点へ進むとき `sidewalkLeft` は右手側になる。
 * @param sel エッジの選択
 * @returns HTML
 */
function sidewalkHtml(sel: EdgeSel): string {
  // 高速道路に歩道は無い
  if (sel.roadClass === 'expressway') return '';
  if (sel.edgeKind !== 'road') return `<b>歩道(左/右):</b> ${sel.sidewalkLeft} / ${sel.sidewalkRight}`;
  const both = sel.sidewalkLeft === sel.sidewalkRight ? sel.sidewalkLeft : '';
  const heading = `${sel.from} → ${sel.to}`;
  return (
    `<b>歩道 (両側):</b><br/>${selectHtml('detail-edge-sidewalk-both', [MIXED_OPTION, ...SIDEWALK_OPTIONS], both)}<br/>` +
    `<b>歩道 (${heading} の右手側):</b><br/>${selectHtml('detail-edge-sidewalk-left', SIDEWALK_OPTIONS, sel.sidewalkLeft)}<br/>` +
    `<b>歩道 (${heading} の左手側):</b><br/>${selectHtml('detail-edge-sidewalk-right', SIDEWALK_OPTIONS, sel.sidewalkRight)}`
  );
}

/**
 * 処理名: エッジ詳細 HTML
 * @param sel エッジの選択
 * @returns 接続・描画方式・車線規模・標高モード・指定高さ・歩道の HTML
 */
function edgeDetailHtml(sel: EdgeSel): string {
  const headHtml =
    `<b>種別:</b> グラフ線 (${sel.edgeKind})<br/><b>ID:</b> ${sel.id}<br/><b>接続:</b> ${sel.from} → ${sel.to}<br/>` +
    railKindHtml(sel) +
    roadClassHtml(sel) +
    `<b>線の描画方式:</b><br/>` +
    selectHtml('detail-edge-geometry', Object.entries(CONNECTOR_LABELS), sel.geometryType) +
    `<br/>`;
  if (sel.edgeKind === 'barrier') return `${headHtml}柵で囲った内側へは、人も車も入れません。`;
  if (sel.edgeKind === 'guardrail')
    return `${headHtml}白いガードレールを設置します。車や徒歩は通れず、ジャンプで飛び越えられます。`;
  if (sel.riverWidthMeters !== undefined) {
    return `${headHtml}<b>川幅 (m):</b> <input id="detail-edge-river-width" type="number" min="6" max="80" value="${sel.riverWidthMeters}" style="${INPUT_STYLE}" />`;
  }
  const curViaductHeight = normalizeViaductHeight(sel.viaductHeightMeters);
  const viaductHeightHtml =
    sel.elevationMode === 'viaduct'
      ? `<b>高架の高さ (m):</b><br/>${selectHtml('detail-edge-viaduct-height', VIADUCT_HEIGHT_OPTIONS, String(curViaductHeight))}<br/>`
      : '';
  const deckProfileHtml = sel.deckProfile
    ? `<b>高架の縦断:</b><br/>${selectHtml('detail-edge-deck-profile', DECK_PROFILE_OPTIONS, sel.deckProfile)}<br/>`
    : '';
  const fittingsHtml =
    onOffHtml('detail-edge-sound-wall', '防音壁', sel.soundWall) +
    onOffHtml('detail-edge-deck-lights', '照明柱', sel.deckLights);
  const customHeightHtml =
    sel.elevationMode === 'custom'
      ? `<b>指定高さ (m):</b> <input id="detail-edge-custom-height" type="number" value="${sel.customHeightMeters ?? 0}" min="-64" max="64" style="width:72px;margin:4px 0;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:4px;padding:2px 4px;" /><br/>`
      : '';
  const onewayHtml = isOneway({ ...sel, roadClass: sel.roadClass === 'expressway' ? sel.roadClass : undefined })
    ? `<b>進行方向:</b><br/>${selectHtml(
        'detail-edge-oneway',
        [
          ['forward', `順方向 (${sel.from} → ${sel.to})`],
          ['backward', `逆方向 (${sel.to} → ${sel.from})`],
        ],
        sel.onewayDirection ?? 'forward',
      )}<br/>`
    : '';
  return (
    headHtml +
    `<b>線の太さ (車線規模):</b><br/>` +
    selectHtml('detail-edge-profile', ROAD_PROFILE_OPTIONS, sel.roadProfile) +
    `<br/>` +
    onewayHtml +
    `<b>標高モード:</b><br/>` +
    selectHtml('detail-edge-elev', ELEVATION_MODE_OPTIONS, sel.elevationMode) +
    `<br/>` +
    viaductHeightHtml +
    deckProfileHtml +
    fittingsHtml +
    customHeightHtml +
    sidewalkHtml(sel)
  );
}

/**
 * 処理名: あり・なしの選択欄
 * @param id 要素の ID
 * @param label 項目名
 * @param value 今の値（この線に付けられない項目なら undefined）
 * @returns HTML（付けられない項目なら空）
 */
function onOffHtml(id: string, label: string, value: boolean | undefined): string {
  if (value === undefined) return '';
  return `<b>${label}:</b><br/>${selectHtml(id, ON_OFF_OPTIONS, value ? 'on' : 'off')}<br/>`;
}

/**
 * 処理名: エッジ詳細の入力配線
 * @param binder つなぎ込み
 */
function bindEdgeDetail(binder: DetailBinder): void {
  const { layerCtrl } = binder;
  bindValue(binder, 'detail-edge-geometry', (value) =>
    layerCtrl.selection.updateSelectedEdge({ geometryType: value as ConnectorType }),
  );
  bindValue(binder, 'detail-edge-rail-kind', (value) =>
    layerCtrl.selection.updateSelectedEdge({ kind: toSchemaEdgeKind(value as EdgeKind) }),
  );
  bindValue(binder, 'detail-edge-station-name', (value) =>
    layerCtrl.selection.updateSelectedEdge({ stationName: value }),
  );
  bindValue(binder, 'detail-edge-station-form', (value) =>
    layerCtrl.selection.updateSelectedEdge({ stationForm: value as RailStationForm }),
  );
  bindValue(binder, 'detail-edge-road-class', (value) =>
    layerCtrl.selection.updateSelectedEdge({ roadClass: value as RoadClassChoice }),
  );
  bindValue(binder, 'detail-edge-deck-profile', (value) =>
    layerCtrl.selection.updateSelectedEdge({ deckProfile: value as DeckProfileChoice }),
  );
  bindValue(binder, 'detail-edge-sound-wall', (value) =>
    layerCtrl.selection.updateSelectedEdge({ soundWall: value === 'on' }),
  );
  bindValue(binder, 'detail-edge-deck-lights', (value) =>
    layerCtrl.selection.updateSelectedEdge({ deckLights: value === 'on' }),
  );
  bindValue(binder, 'detail-edge-interchange-name', (value) =>
    layerCtrl.selection.updateSelectedEdge({ interchangeName: value }),
  );
  bindValue(binder, 'detail-edge-profile', (value) =>
    layerCtrl.selection.updateSelectedEdge({ roadProfile: value as RoadProfileId }),
  );
  bindMixedValue(binder, 'detail-edge-sidewalk-both', (value) => {
    const pattern = value as SidewalkPatternId;
    layerCtrl.selection.updateSelectedEdge({ sidewalkLeft: pattern, sidewalkRight: pattern });
  });
  bindValue(binder, 'detail-edge-sidewalk-left', (value) =>
    layerCtrl.selection.updateSelectedEdge({ sidewalkLeft: value as SidewalkPatternId }),
  );
  bindValue(binder, 'detail-edge-sidewalk-right', (value) =>
    layerCtrl.selection.updateSelectedEdge({ sidewalkRight: value as SidewalkPatternId }),
  );
  bindValue(binder, 'detail-edge-oneway', (value) =>
    layerCtrl.selection.updateSelectedEdge({ onewayDirection: value as 'forward' | 'backward' }),
  );
  bindValue(binder, 'detail-edge-elev', (value) =>
    layerCtrl.selection.updateSelectedEdge({ elevationMode: value as EdgeElevationMode }),
  );
  bindValue(binder, 'detail-edge-viaduct-height', (value) =>
    layerCtrl.selection.updateSelectedEdge({ viaductHeightMeters: Number(value) }),
  );
  bindValue(binder, 'detail-edge-custom-height', (value) =>
    layerCtrl.selection.updateSelectedEdge({ customHeightMeters: Number(value) }),
  );
  bindValue(binder, 'detail-edge-river-width', (value) =>
    layerCtrl.selection.updateSelectedEdge({ riverWidthMeters: Number(value) }),
  );
}
