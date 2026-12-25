import type { StartTimeSetting } from '../../../domain/vfx/dayCycle';
import { DEFAULT_NIGHT_TUNING, type NightTuning } from '../../../domain/vfx/nightTuning';
import type { CameraMode } from '../../engine/camera/CameraController';
import type { MatchConfig } from '../../game/rules/GameRules';
import type { WorldState } from '../../game/WorldState';
import {
  type ControlHelpRow,
  getControlHelpRows,
  getGamepadHelpRows,
  getPickupHelpItems,
} from '../../input/controlHelp';
import { type ControlPreset, normalizeControlPreset } from '../../input/InputManager';
import { normalizeTouchControlMode, type TouchControlMode } from '../../input/TouchOverlay';
import { START_TIME_LABELS, START_TIME_OPTIONS } from '../../net/LobbyState';
import { getPlayerColorHex } from '../../net/PeerSync';
import type { PeerChannelSession } from '../../net/RoomSignaling';
import { escapeHtml } from '../../ui/LobbyRoomPanel';
import { detectTouchDevice } from '../../ui/orientation';
import { buildResultBoardData } from '../../ui/ResultBoard';
import { type CreditEntry, type CreditSection, groupCredits } from '../AssetManifest';
import { bindNightTuningSliders, buildNightTuningFieldsHtml, readNightTuning } from '../NightTuningSettings';
import { MOBILE_BASE_ZOOM, type StorageService } from '../StorageService';

const BASE_ZOOM_INPUT_ID = 'inp-base-zoom';
const BASE_ZOOM_LABEL_ID = 'lbl-base-zoom';
const BASE_ZOOM_LABEL = '基礎ズーム';
const BASE_ZOOM_SLIDER_LIMIT = 200;

/**
 * 基礎ズーム倍率をスライダー上の位置に変換し、非対称な倍率範囲でも従来の倍率を中央に置く。
 * @param zoom 保存された基礎ズーム倍率
 * @returns スライダー上の位置
 */
function getBaseZoomSliderPosition(zoom: number): number {
  const { min, max, standard } = MOBILE_BASE_ZOOM;
  const span = zoom < standard ? standard - min : max - standard;
  return Math.round(((zoom - standard) / span) * BASE_ZOOM_SLIDER_LIMIT);
}

/**
 * スライダーの左右半分をそれぞれの倍率範囲に対応させ、1% 単位で倍率を返す。
 * @param position スライダー上の位置
 * @returns 基礎ズーム倍率
 */
function getBaseZoomFromSlider(position: number): number {
  const { min, max, standard } = MOBILE_BASE_ZOOM;
  const span = position < 0 ? standard - min : max - standard;
  return Math.round((standard + (position / BASE_ZOOM_SLIDER_LIMIT) * span) * 100) / 100;
}

/**
 * 選択肢の selected 属性文字列生成
 * 条件が真の場合に 'selected' を返す。
 * テンプレートリテラル内のネストした三項演算子を回避するために実装。
 * @param cond 選択状態かどうかの真偽値
 * @returns 'selected' または空文字
 */
export function selectedAttr(cond: boolean): string {
  return cond ? 'selected' : '';
}

/**
 * 最大ゲスト数セレクト用オプションHTML生成
 * 1〜7名の選択肢HTMLを構築する。
 * @param initialMaxGuests 初期選択されている最大ゲスト数
 * @returns optionタグ群のHTML文字列
 */
export function buildMaxGuestOptionsHtml(initialMaxGuests: number): string {
  return [1, 2, 3, 4, 5, 6, 7]
    .map((n) => `<option value="${n}" ${selectedAttr(initialMaxGuests === n)}>${n}名</option>`)
    .join('');
}

/**
 * 開始時間の選択肢のHTML（なし・朝・昼・夜。visual_update_daytime_tokyo_spec §10.1）
 * @param initial 初期選択の開始時間
 * @returns optionタグ群のHTML文字列
 */
export function buildStartTimeOptionsHtml(initial: StartTimeSetting): string {
  return START_TIME_OPTIONS.map(
    (v) => `<option value="${v}" ${selectedAttr(initial === v)}>${START_TIME_LABELS[v]}</option>`,
  ).join('');
}

/**
 * Clipboard API でテキストをコピーする。API 未対応時は呼び出さずに false を返す。
 * @param text コピーする文字列
 * @returns コピーに成功した場合 true
 */
async function copyViaClipboardApi(text: string): Promise<boolean> {
  const clipboard = navigator.clipboard;
  if (typeof clipboard?.writeText !== 'function') return false;
  return clipboard.writeText(text).then(
    () => true,
    () => false,
  );
}

/**
 * 入力要素を選択して execCommand('copy') でコピーする（Clipboard API が使えない環境向けフォールバック）。
 * @param inputEl 選択対象の入力要素（未指定ならコピーしない）
 * @returns コピーに成功した場合 true
 */
function copyViaSelection(inputEl?: HTMLInputElement | HTMLTextAreaElement): boolean {
  if (!inputEl) return false;
  inputEl.focus();
  inputEl.select();
  return document.execCommand('copy');
}

/**
 * クリップボードコピーとボタンフィードバック表示。
 * Clipboard API を優先し、未対応・失敗時は inputEl 選択による execCommand へフォールバックする。
 * いずれの手段でもコピーできなかった場合はラベルを「コピー済み」にしない。
 * @param text コピーする文字列
 * @param button フィードバック表示先ボタン
 * @param inputEl フォールバック選択用入力要素
 */
export async function copyWithFeedback(
  text: string,
  button: HTMLButtonElement,
  inputEl?: HTMLInputElement | HTMLTextAreaElement,
): Promise<void> {
  const prevLabel = button.textContent ?? 'コピー';
  const copied = (await copyViaClipboardApi(text)) || copyViaSelection(inputEl);
  if (copied) {
    button.textContent = '✅ コピー済み';
  }
  window.setTimeout(() => {
    button.textContent = prevLabel;
  }, 1500);
}

/**
 * 操作ガイドの行の HTML を構築する。
 * @param rows 操作名とキー・ボタンの行
 * @returns 行の HTML
 */
function buildHelpRowsHtml(rows: ControlHelpRow[]): string {
  return rows
    .map(
      ([label, keys]) =>
        `<div class="controls-help-item"><span>${label}</span><span class="controls-help-key">${keys}</span></div>`,
    )
    .join('');
}

/**
 * キー操作説明ボックスおよびマップ設置アイテムガイドのHTMLを構築する。
 * @param preset PC操作プリセット
 * @param touchMode スマホ操作モード
 * @returns キー操作説明ボックスのHTML文字列
 */
export function buildKeyControlsHelpHtml(preset: ControlPreset, touchMode: TouchControlMode): string {
  const isTouch = detectTouchDevice();
  const title = isTouch ? '📱 タッチ操作ガイド' : '⌨ キー操作ガイド';
  const gamepadHtml = isTouch
    ? ''
    : `<div class="controls-help-title" style="margin-top:8px">🎮 コントローラ操作ガイド</div>
      <div class="controls-help-grid">${buildHelpRowsHtml(getGamepadHelpRows())}</div>`;
  const pickupItemsHtml = getPickupHelpItems()
    .map(
      (item) =>
        `<div class="controls-help-pickup"><img src="${item.iconUrl}" alt="${item.label}" class="controls-help-pickup-icon" /><div><div class="controls-help-pickup-name">${item.label}</div><div class="controls-help-pickup-desc">${item.description}</div></div></div>`,
    )
    .join('');
  return `
    <div class="controls-help-box">
      <div class="controls-help-title">${title}</div>
      <div class="controls-help-grid">
        ${buildHelpRowsHtml(getControlHelpRows(preset, isTouch, touchMode))}
      </div>
      ${gamepadHtml}
      <div class="controls-help-title" style="margin-top:8px">🎒 マップ設置アイテム</div>
      <div class="controls-help-pickups">${pickupItemsHtml}</div>
    </div>
  `;
}

/** 配布するマップデータのパス（public からの相対） */
const MAP_ARCHIVE_PATH = /^maps\/v4\/[\w-]+\.tar\.gz$/;

/**
 * マップデータのダウンロードリンクを生成する。
 * @param entry クレジット
 * @returns リンクの HTML（マップデータ以外は空文字）
 */
function buildMapDownloadHtml(entry: CreditEntry): string {
  if (entry.category !== 'map' || !MAP_ARCHIVE_PATH.test(entry.assetPath)) return '';
  return `<a href="./${entry.assetPath}" download style="color:#38bdf8">⬇ マップデータをダウンロード</a>`;
}

/**
 * クレジット 1 件の HTML を生成する。
 * @param item 同じ出典をまとめたクレジット
 * @returns 出典・ライセンス・作者・用途の HTML
 */
function buildCreditItemHtml(item: CreditSection['items'][number]): string {
  const { entry, count } = item;
  const name = escapeHtml(entry.sourceName);
  const source = entry.sourceUrl.startsWith('https://')
    ? `<a href="${escapeHtml(entry.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8">${name}</a>`
    : name;
  const others = count > 1 ? ` ほか${count - 1}件` : '';
  return `<div style="padding:6px 0;border-bottom:1px solid var(--border);font-size:0.78rem">
        <strong>${source}</strong> (${escapeHtml(entry.licenseType)}) — ${escapeHtml(entry.author)}
        <div style="color:#94a3b8">${escapeHtml(entry.notes)}${others}</div>
        ${buildMapDownloadHtml(entry)}
      </div>`;
}

/**
 * ビルド時に生成したクレジット JSON を読み込み、一覧の HTML を生成する。
 * @returns 見出しごとのクレジット一覧 HTML
 */
async function loadCreditsHtml(): Promise<string> {
  const res = await fetch('./assets/credits.json');
  if (!res.ok) {
    throw new Error(`credits.json の読込に失敗しました (HTTP ${res.status})`);
  }
  return groupCredits((await res.json()) as CreditEntry[])
    .map(
      ({ title, items }) =>
        `<h3 style="margin:12px 0 4px;font-size:0.9rem">${title}</h3>${items.map(buildCreditItemHtml).join('')}`,
    )
    .join('');
}

/**
 * クレジット画面を表示する。画面を先に開き、読み込み後に一覧（失敗時はその理由）を表示する。
 * @param createOverlay オーバーレイ生成関数
 * @param onBack 戻るボタン押下時コールバック
 */
export async function renderCreditsScreen(
  createOverlay: (html: string) => HTMLDivElement,
  onBack: () => void,
): Promise<void> {
  const ov = createOverlay(`
    <h2 style="margin-bottom:10px">📜 クレジット・ライセンス台帳</h2>
    <div id="credits-list" style="max-height:280px;overflow-y:auto;margin-bottom:14px">読み込み中…</div>
    <button id="btn-back" class="btn btn-primary" style="width:100%">← 戻る</button>
  `);
  ov.querySelector('#btn-back')?.addEventListener('click', onBack);
  const list = ov.querySelector('#credits-list') as HTMLDivElement;
  try {
    list.innerHTML = await loadCreditsHtml();
  } catch (err) {
    console.error('[credits]', err);
    list.textContent = `クレジットを表示できませんでした。${err instanceof Error ? err.message : String(err)}`;
  }
}

/**
 * 設定画面HTMLの構築
 * 画質・操作方式・カメラ・モバイル操作・音量の設定フォームHTMLを生成する。
 * @param s 現在のユーザー設定オブジェクト
 * @param showMobileBaseZoom スマホ表示の基礎ズーム設定を表示するか
 * @param showNightTuning 夜の見え方（光の調整）を表示するか
 * @returns 設定画面のHTML文字列
 */
export function buildSettingsHtml(
  s: ReturnType<StorageService['loadSettings']>,
  showMobileBaseZoom = false,
  showNightTuning = false,
): string {
  const curPreset = normalizeControlPreset(s.controlPreset, detectTouchDevice());
  const curTouchMode = normalizeTouchControlMode(s.touchControlMode);
  const curCamMode: CameraMode = s.cameraMode ?? 'classic';
  const zoom = s.mobileBaseZoom ?? MOBILE_BASE_ZOOM.standard;
  const zoomPercent = `${Math.round(zoom * 100)}%`;
  const baseZoomField = showMobileBaseZoom
    ? `<div class="field">
        <label id="${BASE_ZOOM_LABEL_ID}" for="${BASE_ZOOM_INPUT_ID}">${BASE_ZOOM_LABEL} (${zoomPercent})</label>
        <input id="${BASE_ZOOM_INPUT_ID}" type="range" min="${-BASE_ZOOM_SLIDER_LIMIT}" max="${BASE_ZOOM_SLIDER_LIMIT}" step="1" value="${getBaseZoomSliderPosition(zoom)}" aria-valuetext="${zoomPercent}" />
      </div>`
    : '';
  return `
    <h2 style="margin-bottom:12px">⚙️ 設定</h2>
    <div class="form-grid">
      <div class="field">
        <label>画質プリセット</label>
        <select id="sel-qual">
          <option value="low" ${selectedAttr(s.quality === 'low')}>Low（軽量）</option>
          <option value="medium" ${selectedAttr(s.quality === 'medium')}>Medium（標準）</option>
          <option value="high" ${selectedAttr(s.quality === 'high')}>High（高画質）</option>
        </select>
      </div>
      <div class="field">
        <label>操作方式（PC）</label>
        <select id="sel-ctrl">
          <option value="type1" ${selectedAttr(curPreset === 'type1')}>Type1 (矢印タンク)</option>
          <option value="casual" ${selectedAttr(curPreset === 'casual')}>カジュアル (WASD + マウス)</option>
        </select>
      </div>
      <div class="field">
        <label>操作方式（スマホ）</label>
        <select id="sel-touch">
          <option value="plan_a" ${selectedAttr(curTouchMode === 'plan_a')}>案A: 小型左スティック＋画面タッチ攻撃</option>
          <option value="plan_b" ${selectedAttr(curTouchMode === 'plan_b')}>案B: ツインスティック（右攻撃スティック）</option>
          <option value="plan_d" ${selectedAttr(curTouchMode === 'plan_d')}>案D: ツインスティック＋左サブ跳躍</option>
          <option value="plan_e" ${selectedAttr(curTouchMode === 'plan_e')}>案E: スワイプ連射＋右側インベントリ</option>
          <option value="plan_f" ${selectedAttr(curTouchMode === 'plan_f')}>案F: ゲームパッド配色＋アナログスロットル</option>
        </select>
      </div>
      <div class="field">
        <label>カメラモード</label>
        <select id="sel-cam">
          <option value="aerial" ${selectedAttr(curCamMode === 'aerial')}>航空写真（斜め15°）</option>
          <option value="classic" ${selectedAttr(curCamMode === 'classic')}>標準（元の真上角度）</option>
        </select>
      </div>${baseZoomField}
      <div class="field">
        <label id="lbl-master-vol">マスター音量 (${Math.round(s.masterVolume * 100)}%)</label>
        <input id="inp-vol" type="range" min="0" max="1" step="0.1" value="${s.masterVolume}" />
      </div>
      <div class="field">
        <label id="lbl-bgm-vol">BGM / ラジオ音量 (${Math.round(s.bgmVolume * 100)}%)</label>
        <input id="inp-bgm-vol" type="range" min="0" max="1" step="0.1" value="${s.bgmVolume}" />
      </div>
      <div class="field">
        <label id="lbl-se-vol">SE（効果音）音量 (${Math.round(s.seVolume * 100)}%)</label>
        <input id="inp-se-vol" type="range" min="0" max="1" step="0.1" value="${s.seVolume}" />
      </div>${showNightTuning ? buildNightTuningFieldsHtml(s.nightTuning ?? DEFAULT_NIGHT_TUNING) : ''}
    </div>
    <div class="btn-stack">
      <button id="btn-save" class="btn btn-primary">保存して戻る</button>
    </div>
  `;
}

/** 設定画面からブラウザへの保存と実行中のゲームへの反映を行うための接続先。 */
export interface SettingsScreenContext {
  storage: StorageService;
  showMobileBaseZoom?: boolean;
  /** 夜の見え方（光の調整）を表示するか（隠しモード ?hidden=1 のみ） */
  showNightTuning?: boolean;
  createOverlay: (html: string) => HTMLDivElement;
  applyNightTuning: (t: NightTuning) => void;
  applyRuntimeSettings: (params: {
    quality: 'low' | 'medium' | 'high';
    controlPreset: ControlPreset;
    touchControlMode: TouchControlMode;
    cameraMode: CameraMode;
    mobileBaseZoom?: number;
    masterVolume: number;
    bgmVolume: number;
    seVolume: number;
  }) => void;
  onDefaultBack: () => void;
}

/**
 * 設定画面を表示し、変更を即時反映・保存する。
 * @param ctx 設定画面コンテキスト
 * @param onBack 戻る先コールバック（省略時はタイトル画面）
 */
export function renderSettingsScreen(ctx: SettingsScreenContext, onBack?: () => void): void {
  const s = ctx.storage.loadSettings();
  const ov = ctx.createOverlay(buildSettingsHtml(s, ctx.showMobileBaseZoom, ctx.showNightTuning));
  const nightBase = s.nightTuning ?? DEFAULT_NIGHT_TUNING;
  const baseZoomInput = ov.querySelector<HTMLInputElement>(`#${BASE_ZOOM_INPUT_ID}`);

  /**
   * 現在のフォーム値から設定を適用・保存する。
   */
  const applyCurrentSettings = () => {
    const quality = (ov.querySelector('#sel-qual') as HTMLSelectElement).value as 'low' | 'medium' | 'high';
    const controlPreset = (ov.querySelector('#sel-ctrl') as HTMLSelectElement).value as ControlPreset;
    const touchControlMode = normalizeTouchControlMode(
      (ov.querySelector('#sel-touch') as HTMLSelectElement).value as TouchControlMode,
    );
    const cameraMode = (ov.querySelector('#sel-cam') as HTMLSelectElement).value as CameraMode;
    const masterVolume = Number((ov.querySelector('#inp-vol') as HTMLInputElement).value);
    const bgmVolume = Number((ov.querySelector('#inp-bgm-vol') as HTMLInputElement).value);
    const seVolume = Number((ov.querySelector('#inp-se-vol') as HTMLInputElement).value);
    const mobileBaseZoom = baseZoomInput ? getBaseZoomFromSlider(baseZoomInput.valueAsNumber) : undefined;
    const current = ctx.storage.loadSettings();
    ctx.storage.saveSettings({
      ...current,
      nightTuning: readNightTuning(ov, nightBase),
      quality,
      masterVolume,
      bgmVolume,
      seVolume,
      controlPreset,
      touchControlMode,
      cameraMode,
      mobileBaseZoom: mobileBaseZoom ?? current.mobileBaseZoom,
    });
    ctx.applyRuntimeSettings({
      quality,
      controlPreset,
      touchControlMode,
      cameraMode,
      mobileBaseZoom,
      masterVolume,
      bgmVolume,
      seVolume,
    });
  };

  /**
   * 音量のレンジ入力に応じてラベル更新と即時反映を行う。
   * @param inputId 入力要素セレクタ
   * @param labelId ラベル要素セレクタ
   * @param prefix ラベル先頭テキスト
   */
  const bindRangeLabel = (inputId: string, labelId: string, prefix: string) => {
    const inp = ov.querySelector<HTMLInputElement>(inputId);
    const lbl = ov.querySelector(labelId) as HTMLLabelElement;
    inp?.addEventListener('input', () => {
      lbl.textContent = `${prefix} (${Math.round(Number(inp.value) * 100)}%)`;
      applyCurrentSettings();
    });
  };
  bindRangeLabel('#inp-vol', '#lbl-master-vol', 'マスター音量');
  bindRangeLabel('#inp-bgm-vol', '#lbl-bgm-vol', 'BGM / ラジオ音量');
  bindRangeLabel('#inp-se-vol', '#lbl-se-vol', 'SE（効果音）音量');
  baseZoomInput?.addEventListener('input', () => {
    const percent = `${Math.round(getBaseZoomFromSlider(baseZoomInput.valueAsNumber) * 100)}%`;
    const label = ov.querySelector<HTMLLabelElement>(`#${BASE_ZOOM_LABEL_ID}`);
    if (label) label.textContent = `${BASE_ZOOM_LABEL} (${percent})`;
    baseZoomInput.setAttribute('aria-valuetext', percent);
    applyCurrentSettings();
  });
  bindNightTuningSliders(ov, nightBase, (t) => {
    ctx.applyNightTuning(t);
    applyCurrentSettings();
  });

  ['#sel-qual', '#sel-ctrl', '#sel-touch', '#sel-cam'].forEach((sel) => {
    ov.querySelector(sel)?.addEventListener('change', applyCurrentSettings);
  });

  ov.querySelector('#btn-save')?.addEventListener('click', () => {
    applyCurrentSettings();
    if (onBack) onBack();
    else ctx.onDefaultBack();
  });
}

export interface ResultScreenContext {
  world: WorldState;
  localPlayerId: string;
  storage: StorageService;
  isGuest: boolean;
  isMultiplayerHost: boolean;
  hostSessions: Array<{ session: PeerChannelSession }>;
  lastMatchConfig: MatchConfig | null;
  activeMatchConfig: MatchConfig | null;
  lastBotCount: number;
  lastHostSpectator: boolean;
  createOverlay: (html: string) => HTMLDivElement;
  clearResultAutoTimer: () => void;
  setResultAutoTimerId: (id: number) => void;
  returnGuestToLobbyScreen: () => void;
  leaveAndReturnToTitle: () => void;
  showLobbyScreen: (isMultiplayerHost: boolean) => void;
  startMatchAsHost: (config: MatchConfig, botCount: number, hostSpectator: boolean) => void;
  showTitleScreen: () => void;
  /** リプレイ再生のリザルトか（「タイトルへ戻る」だけを出し、戦績を記録しない。replay_and_free_camera_spec §3.2） */
  isReplay?: boolean;
  /** 記録したリプレイのダウンロード（記録が無ければ未指定。§2.3） */
  replayDownload?: (() => void) | null;
}

/**
 * リザルト画面のボタン HTML
 * @param isReplay リプレイ再生のリザルトか（「タイトルへ戻る」だけ。replay_and_free_camera_spec §3.2）
 * @param isGuestView ゲストの表示か
 * @param isHostView マルチプレイホストの表示か
 * @returns ボタン HTML
 */
function buildResultButtonsHtml(isReplay: boolean, isGuestView: boolean, isHostView: boolean): string {
  if (isReplay) {
    return `<div class="btn-stack">
         <button id="btn-quit" class="btn btn-primary">🏠 タイトルへ戻る</button>
       </div>`;
  }
  if (isGuestView) {
    return `<div class="btn-stack">
         <button id="btn-lobby" class="btn btn-primary">📋 ロビーに戻る</button>
         <button id="btn-quit" class="btn">🚪 ゲームを終わる</button>
       </div>`;
  }
  if (isHostView) {
    return `<div id="result-auto-countdown" class="result-auto-countdown">60秒後に自動的に「もう一度遊ぶ」を開始します</div>
       <div class="btn-stack">
         <button id="btn-again" class="btn btn-primary">🔄 もう一度遊ぶ</button>
         <button id="btn-lobby" class="btn">📋 ロビーに戻る</button>
         <button id="btn-quit" class="btn">🚪 ゲームを終わる</button>
       </div>`;
  }
  return `<div class="btn-stack">
         <button id="btn-again" class="btn btn-primary">🔄 もう一度遊ぶ</button>
         <button id="btn-quit" class="btn">🚪 ゲームを終わる</button>
       </div>`;
}

/**
 * リプレイ関連ボタンの紐付け（保存、およびリプレイ再生のリザルトの「タイトルへ戻る」。replay_and_free_camera_spec §2.3・§3.2）
 * @param ctx リザルト画面コンテキスト
 * @param ov リザルト画面のオーバーレイ
 */
function bindReplayResultButtons(ctx: ResultScreenContext, ov: HTMLDivElement): void {
  const replayDownload = ctx.replayDownload;
  if (replayDownload) {
    ov.querySelector('#btn-replay-download')?.addEventListener('click', () => replayDownload());
  }
  if (ctx.isReplay) {
    ov.querySelector('#btn-quit')?.addEventListener('click', () => {
      ctx.showTitleScreen();
    });
  }
}

/**
 * リザルト画面を表示し、戦績記録・再戦・ロビー復帰・タイトル戻りを制御する。
 * @param ctx リザルト画面コンテキスト
 */
export function renderResultScreen(ctx: ResultScreenContext): void {
  const { world } = ctx;
  const local = ctx.isReplay ? undefined : world.players.get(ctx.localPlayerId);
  if (local) {
    ctx.storage.recordMatchResult(world.map.id, local.score, local.kills);
  }

  const colorMap: Record<string, string> = {};
  world.rules.combatants.forEach((c, idx) => {
    colorMap[c.id] = getPlayerColorHex(world, c.id, idx);
  });
  const board = buildResultBoardData(world.rules, ctx.localPlayerId, colorMap);

  const fragsRowsHtml = board.fragsRows
    .map(
      (r) => `<tr>
        <td style="color:${r.colorHex};font-weight:800">#${r.rank} ${r.name}</td>
        <td>${r.kills}</td>
        <td>${r.deaths}</td>
        <td>$${r.score.toLocaleString()}</td>
      </tr>`,
    )
    .join('');

  const killsHeaderCols = board.columns.map((c) => `<th style="color:${c.colorHex}">${c.name}</th>`).join('');
  const killsMatrixHtml = board.killsMatrix
    .map((row) => {
      const cells = board.columns.map((col) => `<td>${row.killsByTarget[col.id] ?? 0}</td>`).join('');
      return `<tr><td style="color:${row.colorHex};font-weight:800">${row.killerName}</td>${cells}</tr>`;
    })
    .join('');

  const isGuestView = ctx.isGuest;
  const isHostView = ctx.isMultiplayerHost && !isGuestView;
  const replaySaveHtml = ctx.replayDownload
    ? '<div class="btn-stack"><button id="btn-replay-download" class="btn">💾 リプレイを保存</button></div>'
    : '';
  const buttonsHtml = buildResultButtonsHtml(Boolean(ctx.isReplay), isGuestView, isHostView);

  const ov = ctx.createOverlay(`
    <div class="result-ribbon">${board.outcomeLabel}</div>
    <h2 style="margin-bottom:4px">🏆 GAME OVER!</h2>
    <div class="subtitle">勝者: ${board.winnerName}</div>
    <h3 style="font-size:0.85rem;margin-bottom:4px;color:#38bdf8">FRAGS</h3>
    <table class="result-table">
      <thead><tr><th>Player</th><th>Frags</th><th>Deaths</th><th>Score</th></tr></thead>
      <tbody>${fragsRowsHtml}</tbody>
    </table>
    <h3 style="font-size:0.85rem;margin-bottom:4px;color:#facc15">KILLS</h3>
    <table class="result-table">
      <thead><tr><th>Killer \\ Victim</th>${killsHeaderCols}</tr></thead>
      <tbody>${killsMatrixHtml}</tbody>
    </table>
    ${replaySaveHtml}
    ${buttonsHtml}
  `);

  bindReplayResultButtons(ctx, ov);
  if (ctx.isReplay) return;

  if (isGuestView) {
    ov.querySelector('#btn-lobby')?.addEventListener('click', () => {
      ctx.returnGuestToLobbyScreen();
    });
    ov.querySelector('#btn-quit')?.addEventListener('click', () => {
      ctx.leaveAndReturnToTitle();
    });
    return;
  }

  /**
   * 自動カウントダウンタイマーを解除し、直前のマッチ設定で再度試合を開始する。
   */
  const startAgainWithSameSettings = () => {
    ctx.clearResultAutoTimer();
    const cfg = ctx.lastMatchConfig ?? ctx.activeMatchConfig;
    if (!cfg) {
      ctx.showLobbyScreen(ctx.isMultiplayerHost);
      return;
    }
    ctx.startMatchAsHost(cfg, ctx.lastBotCount, ctx.lastHostSpectator);
  };

  if (isHostView) {
    let remainingSec = 60;
    const countdownEl = ov.querySelector('#result-auto-countdown') as HTMLDivElement | null;
    ctx.setResultAutoTimerId(
      window.setInterval(() => {
        remainingSec -= 1;
        if (remainingSec <= 0) {
          startAgainWithSameSettings();
          return;
        }
        if (countdownEl) {
          countdownEl.textContent = `${remainingSec}秒後に自動的に「もう一度遊ぶ」を開始します`;
        }
      }, 1000),
    );
  }

  /**
   * マルチプレイホスト時に接続中の全ゲストへJSONイベントを送信する。
   * @param payload 送信するJSONオブジェクト
   */
  const broadcastHostEvent = (payload: Record<string, unknown>) => {
    if (!ctx.isMultiplayerHost) return;
    const raw = JSON.stringify(payload);
    for (const hs of ctx.hostSessions) {
      if (hs.session.eventChannel.readyState === 'open') {
        hs.session.eventChannel.send(raw);
      }
    }
  };

  ov.querySelector('#btn-again')?.addEventListener('click', startAgainWithSameSettings);
  ov.querySelector('#btn-lobby')?.addEventListener('click', () => {
    ctx.clearResultAutoTimer();
    broadcastHostEvent({ type: 'return_to_lobby' });
    ctx.showLobbyScreen(ctx.isMultiplayerHost);
  });
  ov.querySelector('#btn-quit')?.addEventListener('click', () => {
    ctx.clearResultAutoTimer();
    broadcastHostEvent({ type: 'host_ended_game' });
    ctx.showTitleScreen();
  });
}
