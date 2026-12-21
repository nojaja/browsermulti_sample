import {
  PREVIEW_CAMERA_MODE_OPTIONS,
  type PreviewCameraMode,
  parsePreviewCameraMode,
} from '../shared/PreviewCameraRig';

/** エディタの表示ビュー種別 */
export type EditorViewMode = 'meta' | '2d' | '3d';

/** URL クエリで表現するエディタの表示状態 */
export interface EditorUrlState {
  /** 表示ビュー（meta / 2d / 3d） */
  view?: EditorViewMode;
  /** 読み込む配布マップ ID */
  map?: string;
  /** 表示中心のワールド X 座標 [m] */
  x?: number;
  /** 表示中心のワールド Y 座標 [m] */
  y?: number;
  /** 3D プレビューのカメラモード */
  cam?: PreviewCameraMode;
  /** 3D プレビューの自由俯瞰高度 [m] */
  h?: number;
  /** 3D free モードの方位角 [deg] */
  yaw?: number;
  /** 3D free モードの俯角 [deg] */
  tilt?: number;
  /** 2D ビューのズーム倍率 */
  zoom?: number;
  /** 3D プレビューの時刻 [時]（null は昼固定） */
  time?: number | null;
}

const VALID_VIEWS: ReadonlySet<string> = new Set(['meta', '2d', '3d']);

/**
 * URL クエリパラメータから有限数値を取得する
 * @param params クエリパラメータ
 * @param key パラメータ名
 * @returns 有限数値（未指定・不正時は undefined）
 */
function parseFiniteParam(params: URLSearchParams, key: string): number | undefined {
  const raw = params.get(key);
  if (raw === null || raw.trim() === '') return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * URL クエリパラメータから正の有限数値を取得する
 * @param params クエリパラメータ
 * @param key パラメータ名
 * @returns 正の有限数値（未指定・不正時は undefined）
 */
function parsePositiveParam(params: URLSearchParams, key: string): number | undefined {
  const n = parseFiniteParam(params, key);
  return n !== undefined && n > 0 ? n : undefined;
}

/**
 * 文字列または URLSearchParams を URLSearchParams へ正規化する
 * @param input クエリ文字列または URLSearchParams
 * @returns URLSearchParams
 */
function toParams(input: string | URLSearchParams): URLSearchParams {
  return typeof input === 'string' ? new URLSearchParams(input) : new URLSearchParams(input.toString());
}

/**
 * 数値を指定桁数で丸めた文字列へ整形する
 * @param value 数値
 * @param digits 小数桁数
 * @returns 整形文字列
 */
function formatNumber(value: number, digits: number): string {
  const factor = 10 ** digits;
  return String(Math.round(value * factor) / factor);
}

/**
 * 値が定義済みなら対象オブジェクトへプロパティを代入する
 * @param target 代入先オブジェクト
 * @param key キー名
 * @param value 値
 */
function setIfDefined<K extends keyof EditorUrlState>(
  target: EditorUrlState,
  key: K,
  value: EditorUrlState[K] | undefined,
): void {
  if (value !== undefined) target[key] = value;
}

/**
 * URL クエリからビュー種別を解析する
 * @param params クエリパラメータ
 * @returns 有効なビュー種別（未指定・不正時は undefined）
 */
function parseViewParam(params: URLSearchParams): EditorViewMode | undefined {
  const raw = params.get('view');
  return raw && VALID_VIEWS.has(raw) ? (raw as EditorViewMode) : undefined;
}

/**
 * URL クエリからカメラモードを解析する
 * @param params クエリパラメータ
 * @returns 有効なカメラモード（未指定・不正時は undefined）
 */
function parseCamParam(params: URLSearchParams): PreviewCameraMode | undefined {
  const raw = params.get('cam');
  return raw && PREVIEW_CAMERA_MODE_OPTIONS.some((o) => o.value === raw) ? parsePreviewCameraMode(raw) : undefined;
}

/**
 * URL クエリからエディタ表示状態を解析する
 * @param search location.search 文字列または URLSearchParams
 * @returns 解析済み状態
 */
export function parseEditorUrlState(search: string | URLSearchParams): EditorUrlState {
  const params = toParams(search);
  const state: EditorUrlState = {};
  const mapRaw = params.get('map')?.trim();

  setIfDefined(state, 'view', parseViewParam(params));
  setIfDefined(state, 'map', mapRaw ? mapRaw : undefined);
  setIfDefined(state, 'x', parseFiniteParam(params, 'x'));
  setIfDefined(state, 'y', parseFiniteParam(params, 'y'));
  setIfDefined(state, 'cam', parseCamParam(params));
  setIfDefined(state, 'h', parsePositiveParam(params, 'h'));
  setIfDefined(state, 'yaw', parseFiniteParam(params, 'yaw'));
  setIfDefined(state, 'tilt', parseFiniteParam(params, 'tilt'));
  setIfDefined(state, 'zoom', parsePositiveParam(params, 'zoom'));
  setIfDefined(state, 'time', parseFiniteParam(params, 'time'));
  return state;
}

/**
 * 数値パラメータを設定または削除する
 * @param params クエリパラメータ
 * @param key パラメータ名
 * @param value 数値（未指定・非有限なら削除）
 * @param digits 小数桁数
 * @param positiveOnly 正の数のみ許可する場合は true
 */
function setNumberParam(
  params: URLSearchParams,
  key: string,
  value: number | null | undefined,
  digits: number,
  positiveOnly = false,
): void {
  if (value === undefined || value === null || !Number.isFinite(value) || (positiveOnly && value <= 0)) {
    params.delete(key);
    return;
  }
  params.set(key, formatNumber(value, digits));
}

/**
 * 3D ビュー固有のパラメータをクエリへ反映する
 * @param params クエリパラメータ
 * @param state エディタ状態
 */
function apply3dParams(params: URLSearchParams, state: EditorUrlState): void {
  params.delete('zoom');
  if (state.cam) params.set('cam', state.cam);
  else params.delete('cam');
  setNumberParam(params, 'h', state.h, 1, true);
  const isFree = state.cam === 'free';
  setNumberParam(params, 'yaw', isFree ? state.yaw : undefined, 1);
  setNumberParam(params, 'tilt', isFree ? state.tilt : undefined, 1);
  setNumberParam(params, 'time', state.time, 2);
}

/**
 * 非 3D ビュー（2D / meta）固有のパラメータをクエリへ反映する
 * @param params クエリパラメータ
 * @param state エディタ状態
 */
function applyNon3dParams(params: URLSearchParams, state: EditorUrlState): void {
  for (const k of ['cam', 'h', 'yaw', 'tilt', 'time']) params.delete(k);
  setNumberParam(params, 'zoom', state.view === '2d' ? state.zoom : undefined, 2, true);
}

/**
 * 既存の無関係なクエリ（quality / gfx 等）を保持しつつ、エディタ状態のクエリ文字列を構築する
 * @param currentSearch 現在の location.search または URLSearchParams
 * @param state 反映するエディタ表示状態
 * @returns 先頭に `?` を付けたクエリ文字列（空なら空文字）
 */
export function buildEditorUrlSearch(currentSearch: string | URLSearchParams, state: EditorUrlState): string {
  const params = toParams(currentSearch);
  if (state.view) params.set('view', state.view);
  if (state.map) params.set('map', state.map);
  else params.delete('map');
  setNumberParam(params, 'x', state.x, 1);
  setNumberParam(params, 'y', state.y, 1);
  if (state.view === '3d') apply3dParams(params, state);
  else applyNon3dParams(params, state);

  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}
