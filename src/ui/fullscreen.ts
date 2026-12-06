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
 * 実装理由: OS・ブラウザレベルで全画面化可能な環境でのみ切替ボタンを表示するため。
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
 * 処理名: フルスクリーン状態判定
 * 処理概要: 現在フルスクリーン表示中かどうかを判定する。
 * 実装理由: 切替ボタンのラベルや終了処理の分岐に使用するため。
 * @param doc 対象 Document（既定はグローバル document）
 * @returns フルスクリーン中なら true
 */
export function isFullscreenActive(
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
): boolean {
  if (!doc) return false;
  const wkDoc = doc as Document & WebkitFullscreenDocument;
  return Boolean(doc.fullscreenElement ?? wkDoc.webkitFullscreenElement);
}

/**
 * 処理名: フルスクリーン切替ボタン表示判定
 * 処理概要: PC・スマホを問わず Fullscreen API に対応している環境でのみ切替ボタンを表示する。
 * 実装理由: iOS Safari 等 Fullscreen API 非対応端末で押しても効果がないボタンを出さないようにするため。
 * @param _isTouchDevice タッチデバイス判定結果（互換維持のため受け取る）
 * @param doc 対象 Document（既定はグローバル document）
 * @returns 表示すべきなら true
 */
export function shouldShowFullscreenControl(
  _isTouchDevice: boolean,
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
): boolean {
  return isFullscreenSupported(doc);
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
 * 処理概要: Fullscreen API 対応端末で全体表示への移行および解除を切り替える。
 * 実装理由: ユーザーがボタン操作で即座に全画面表示を切り替えられるようにするため。
 * @param doc 対象 Document（既定はグローバル document）
 * @returns 操作後にフルスクリーン状態になっていれば true、解除・失敗時は false
 */
export async function toggleDocumentFullscreen(
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
): Promise<boolean> {
  if (!doc || !isFullscreenSupported(doc)) return false;
  try {
    if (isFullscreenActive(doc)) {
      await exitNativeFullscreen(doc);
      return false;
    }
    return await requestNativeFullscreen(doc);
  } catch {
    return false;
  }
}
