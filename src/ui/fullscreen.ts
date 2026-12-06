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
 * ブラウザが Fullscreen API（標準または webkit プレフィックス）に対応しているか判定する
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
 * 現在フルスクリーン表示中かどうかを判定する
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
 * フルスクリーン切替ボタンを表示すべきか判定する
 * PC・スマホを問わず Fullscreen API に対応している環境であれば表示する。
 * @param _isTouchDevice タッチデバイス判定結果（互換維持のため受け取る）
 * @param doc 対象 Document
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
 * 現在のフルスクリーン状態をトグルする（入っていれば解除、通常時は全体表示を要求）
 * @param doc 対象 Document（既定はグローバル document）
 * @returns 操作後にフルスクリーン状態になっていれば true、解除・失敗時は false
 */
export async function toggleDocumentFullscreen(
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
): Promise<boolean> {
  if (!doc || !isFullscreenSupported(doc)) return false;
  const wkDoc = doc as Document & WebkitFullscreenDocument;
  try {
    if (isFullscreenActive(doc)) {
      if (typeof doc.exitFullscreen === 'function') {
        await doc.exitFullscreen();
      } else if (typeof wkDoc.webkitExitFullscreen === 'function') {
        await wkDoc.webkitExitFullscreen();
      }
      return false;
    }
    const root = doc.documentElement as HTMLElement & WebkitFullscreenElement;
    if (typeof root.requestFullscreen === 'function') {
      await root.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
      return true;
    }
    if (typeof root.webkitRequestFullscreen === 'function') {
      await root.webkitRequestFullscreen();
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
