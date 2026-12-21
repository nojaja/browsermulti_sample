/**
 * エディタ 3D 簡易プレビューのスクリーンショット取得ユーティリティ
 *
 * 描画直後に canvas から PNG データ URL を取得し、ダウンロード保存できるようにする。
 */

/**
 * スクリーンショット保存用のファイル名を生成する
 * @param mapId マップ ID
 * @param x 中心 X 座標 [m]
 * @param y 中心 Y 座標 [m]
 * @param height カメラ高度 [m]
 * @returns PNG ファイル名
 */
export function buildEditorScreenshotFilename(mapId: string, x: number, y: number, height: number): string {
  const safeMap = (mapId || 'map').replace(/[^a-zA-Z0-9_-]/g, '_');
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rh = Math.round(height);
  return `editor_${safeMap}_x${rx}_y${ry}_h${rh}.png`;
}

/**
 * 描画コールバックを実行した直後に canvas から PNG データ URL を取得する
 * @param canvas 対象キャンバス
 * @param renderBeforeCapture 取得直前に実行する描画関数
 * @returns PNG データ URL
 */
export function captureCanvasPngDataUrl(canvas: HTMLCanvasElement, renderBeforeCapture: () => void): string {
  renderBeforeCapture();
  return canvas.toDataURL('image/png');
}

/**
 * データ URL をブラウザのファイルダウンロードとして保存する
 * @param dataUrl PNG 等のデータ URL
 * @param filename 保存ファイル名
 */
export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

/**
 * 3D 簡易プレビューのビューポート右上へスクリーンショット取得ボタンを配置する
 * @param container 3D ビューポートコンテナ
 * @param onCapture クリック時に実行するキャプチャ処理
 * @returns 生成したボタン要素
 */
export function mountEditorScreenshotButton(container: HTMLElement, onCapture: () => void): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.id = 'btn-editor-3d-screenshot';
  btn.type = 'button';
  btn.textContent = '📷 スクショ保存';
  btn.title = '3D 簡易プレビューの現在画面を PNG 形式で保存します';
  btn.style.cssText =
    'position:absolute;top:56px;right:12px;z-index:21;background:rgba(15,23,42,0.88);color:#f8fafc;padding:7px 12px;border-radius:6px;font:12px/1.4 system-ui,sans-serif;border:1px solid #334155;cursor:pointer;';
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    onCapture();
    btn.blur();
  });
  container.appendChild(btn);
  return btn;
}
