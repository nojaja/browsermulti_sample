/** 疑似フルスクリーン状態を表現する CSS クラス名 */
const PSEUDO_FULLSCREEN_CLASS = 'is-pseudo-fullscreen';

/** WebKit プレフィックス付きのフルスクリーン拡張 Document 型 */
interface WebkitFullscreenDocument {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

/** WebKit プレフィックス付きのフルスクリーン拡張 Element 型 */
interface WebkitFullscreenElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

/**
 * 処理名: ネイティブ Fullscreen API 対応判定
 * 処理概要: ブラウザが Fullscreen API（標準または webkit プレフィックス）に対応しているか判定する。
 * 実装理由: ネイティブ全画面 API が使える環境か疑似フルスクリーンへフォールバックすべきかを切り分けるため。
 * @param doc 対象 Document（既定はグローバル document）
 * @returns フルスクリーン要求が可能なら true
 */
export function isFullscreenSupported(
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
): boolean {
  if (!doc) return false;
  const wkDoc = doc as Document & WebkitFullscreenDocument;
  const enabled = Boolean(doc.fullscreenEnabled || wkDoc.webkitFullscreenEnabled);
  if (!enabled) return false;
  const root = doc.documentElement as (HTMLElement & WebkitFullscreenElement) | null;
  return Boolean(
    root && (typeof root.requestFullscreen === 'function' || typeof root.webkitRequestFullscreen === 'function'),
  );
}

/**
 * 処理名: 疑似フルスクリーン状態判定
 * 処理概要: ルート要素に疑似フルスクリーン用 CSS クラスが付与されているか判定する。
 * 実装理由: iOS Safari など Fullscreen API 非対応のスマホ実機でも全画面状態を管理するため。
 * @param doc 対象 Document
 * @returns 疑似フルスクリーン中なら true
 */
function isPseudoFullscreenActive(doc: Document): boolean {
  return Boolean(doc.documentElement?.classList?.contains(PSEUDO_FULLSCREEN_CLASS));
}

/**
 * 処理名: 疑似フルスクリーン状態設定
 * 処理概要: html / body / #app 要素へ疑似フルスクリーンクラスを付与または解除する。
 * 実装理由: Fullscreen API 非対応端末でビューポート最大化スタイルとボタン表示を切り替えるため。
 * @param doc 対象 Document
 * @param active 有効化するなら true
 * @returns 設定後の疑似フルスクリーン状態
 */
function setPseudoFullscreen(doc: Document, active: boolean): boolean {
  doc.documentElement?.classList?.toggle(PSEUDO_FULLSCREEN_CLASS, active);
  doc.body?.classList?.toggle(PSEUDO_FULLSCREEN_CLASS, active);
  const appEl = typeof doc.getElementById === 'function' ? doc.getElementById('app') : null;
  appEl?.classList?.toggle(PSEUDO_FULLSCREEN_CLASS, active);
  return active;
}

/**
 * 処理名: フルスクリーン状態判定
 * 処理概要: 現在フルスクリーン表示中（ネイティブまたは疑似フルスクリーン）かどうかを判定する。
 * 実装理由: 切替ボタンのラベルや終了処理の分岐を全端末で一貫させるため。
 * @param doc 対象 Document（既定はグローバル document）
 * @returns フルスクリーン中なら true
 */
export function isFullscreenActive(
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
): boolean {
  if (!doc) return false;
  const wkDoc = doc as Document & WebkitFullscreenDocument;
  return Boolean(doc.fullscreenElement ?? wkDoc.webkitFullscreenElement) || isPseudoFullscreenActive(doc);
}

/**
 * 処理名: フルスクリーン切替ボタン表示判定
 * 処理概要: Fullscreen API 対応環境またはスマホ等のタッチデバイスであれば切替ボタンを表示する。
 * 実装理由: iPhone（iOS Safari / Chrome）など Fullscreen API 非対応のスマホ実機でもボタンを表示し疑似全画面を利用可能にするため。
 * @param isTouchDevice タッチデバイス判定結果
 * @param doc 対象 Document（既定はグローバル document）
 * @returns 表示すべきなら true
 */
export function shouldShowFullscreenControl(
  isTouchDevice: boolean,
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
): boolean {
  if (!doc) return false;
  return isTouchDevice || isFullscreenSupported(doc);
}

/**
 * フルスクリーン状態に応じたトグルボタンの表示文字列を返す
 * @param active フルスクリーン表示中なら true
 * @returns ボタン表示文字列
 */
export function formatFullscreenButtonLabel(active: boolean): string {
  return active ? '✕ 全画面解除' : '⛶ 全画面';
}

/**
 * 常設の全画面切替ボタン（タイトル・ロビー・ポーズ・リザルト用）を表示すべきか判定する
 * 試合中HUDが表示されており、かつオーバーレイが開いていない間は HUD 右上ボタンを優先するため非表示にする。
 * @param fullscreenControlEnabled スマホかつ Fullscreen API 対応か
 * @param hasHudLayer 試合中 HUD が存在するか
 * @param hasOverlayLayer オーバーレイ画面が開いているか
 * @returns 常設ボタンを表示すべきなら true
 */
export function shouldShowGlobalFullscreenButton(
  fullscreenControlEnabled: boolean,
  hasHudLayer: boolean,
  hasOverlayLayer: boolean,
): boolean {
  if (!fullscreenControlEnabled) return false;
  return !hasHudLayer || hasOverlayLayer;
}

/**
 * 処理名: ネイティブフルスクリーン解除
 * 処理概要: 標準または WebKit プレフィックス付きの終了 API を呼び出す。
 * 実装理由: トグル処理の分岐を浅く保ち、各ブラウザ API 差異を吸収するため。
 * @param doc 対象 Document
 */
async function exitNativeFullscreen(doc: Document): Promise<void> {
  const wkDoc = doc as Document & WebkitFullscreenDocument;
  if (typeof doc.exitFullscreen === 'function') {
    await doc.exitFullscreen();
    return;
  }
  if (typeof wkDoc.webkitExitFullscreen === 'function') {
    await wkDoc.webkitExitFullscreen();
  }
}

/**
 * 処理名: ネイティブフルスクリーン要求
 * 処理概要: 標準または WebKit プレフィックス付きのフルスクリーン開始 API を呼び出す。
 * 実装理由: トグル処理の分岐を浅く保ち、各ブラウザ API 差異を吸収するため。
 * @param doc 対象 Document
 * @returns 要求が成功すれば true
 */
async function requestNativeFullscreen(doc: Document): Promise<boolean> {
  const root = doc.documentElement as (HTMLElement & WebkitFullscreenElement) | null;
  if (!root) return false;
  if (typeof root.requestFullscreen === 'function') {
    await root.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
    return true;
  }
  if (typeof root.webkitRequestFullscreen === 'function') {
    await root.webkitRequestFullscreen();
    return true;
  }
  return false;
}

/**
 * 処理名: フルスクリーン状態トグル
 * 処理概要: Fullscreen API 対応端末ではネイティブ全体表示を、非対応スマホ等では疑似フルスクリーンを切り替える。
 * 実装理由: 全端末・全スマホブラウザで全画面切替ボタンを機能させるため。
 * @param doc 対象 Document（既定はグローバル document）
 * @returns 操作後にフルスクリーン状態になっていれば true、解除・失敗時は false
 */
export async function toggleDocumentFullscreen(
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
): Promise<boolean> {
  if (!doc) return false;
  if (!isFullscreenSupported(doc)) {
    return setPseudoFullscreen(doc, !isPseudoFullscreenActive(doc));
  }
  try {
    if (isFullscreenActive(doc)) {
      setPseudoFullscreen(doc, false);
      await exitNativeFullscreen(doc);
      return false;
    }
    return await requestNativeFullscreen(doc);
  } catch {
    return false;
  }
}
