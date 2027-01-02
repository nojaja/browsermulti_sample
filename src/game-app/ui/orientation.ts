/**
 * 論理ビューポートサイズを表す型
 */
export interface LogicalViewportSize {
  width: number;
  height: number;
}

/**
 * 処理名: タッチ主体端末判定
 * 処理概要: 主に使うポインターの精度だけから、スマートフォン・タブレットかを判定する。
 * 実装理由: マウスを主に使うタッチ画面付きの PC を、性能の低い端末として扱わないため。
 * @returns 主に使うポインターが指であれば true
 */
export function isTouchPrimaryDevice(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches
  );
}

/**
 * 処理名: タッチ端末判定
 * 処理概要: ポインター精度または最大タッチ点数からスマートフォン等のタッチ主体端末かを判定する。
 * 実装理由: PCの縦長ウィンドウでは回転表示を行わず、モバイル端末のみで90度回転を有効にするため。
 * @returns タッチ主体端末であれば true
 */
export function detectTouchDevice(): boolean {
  const hasTouchPoints = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  return isTouchPrimaryDevice() || hasTouchPoints;
}

/**
 * 処理名: 縦画面90度回転判定
 * 処理概要: タッチ端末かつ物理ビューポートが縦長（高さ＞幅）の場合に90度回転表示が必要か判定する。
 * 実装理由: スマホ縦持ち時にも横画面強制メッセージを出さず横長レイアウトで描画するため。
 * @param isTouchDevice タッチ主体端末かどうか
 * @param innerWidth ビューポート幅
 * @param innerHeight ビューポート高さ
 * @returns 90度回転表示すべきなら true
 */
export function shouldRotatePortraitViewport(isTouchDevice: boolean, innerWidth: number, innerHeight: number): boolean {
  return isTouchDevice && innerHeight > innerWidth;
}

/**
 * 処理名: 論理ビューポートサイズ算出
 * 処理概要: 90度回転表示の有効状態に応じて、幅と高さを入れ替えた論理サイズを返す。
 * 実装理由: Three.js レンダラーとカメラのアスペクト比を回転後の表示領域に一致させるため。
 * @param innerWidth 物理ビューポート幅
 * @param innerHeight 物理ビューポート高さ
 * @param isRotated 90度回転表示中なら true
 * @returns 論理ビューポートの幅と高さ
 */
export function computeLogicalViewportSize(
  innerWidth: number,
  innerHeight: number,
  isRotated: boolean,
): LogicalViewportSize {
  if (isRotated) {
    return { width: innerHeight, height: innerWidth };
  }
  return { width: innerWidth, height: innerHeight };
}

/**
 * 処理名: スティック入力座標変換
 * 処理概要: 物理ビューポート上のポインタ変位を、90度時計回り回転後のローカル座標系へ変換する。
 * 実装理由: CSSでコンテナを90度回転した際に、指のドラッグ方向と自機の移動方向を一致させるため。
 * @param dx 物理ビューポート上のX変位
 * @param dy 物理ビューポート上のY変位
 * @param rotated90 90度回転表示中なら true
 * @returns ローカル座標系での変位ベクトル
 */
export function mapPointerOffsetToStick(dx: number, dy: number, rotated90: boolean): { x: number; y: number } {
  if (rotated90) {
    return { x: dy, y: -dx };
  }
  return { x: dx, y: dy };
}
