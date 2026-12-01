import { PREVIEW_CAMERA_MODE_OPTIONS, type PreviewCameraMode } from '../engine/PreviewCameraRig';

/** カメラモード選択 UI が操作する対象 */
export interface PreviewCameraModeTarget {
  getMode(): PreviewCameraMode;
  setMode(mode: PreviewCameraMode): void;
}

/** カメラモード選択 UI の表示オプション */
export interface PreviewCameraModeSelectOptions {
  /** select 要素の id（既定: preview-camera-mode） */
  id?: string;
  /** 配置方式。実ゲームプレビューは画面固定（fixed）、エディタ内ビューポートでは absolute（既定: fixed） */
  position?: 'fixed' | 'absolute';
}

/**
 * プレビュー用カメラモード選択 UI の生成
 *
 * ゲーム本体準拠の「標準」「航空写真」と自由俯瞰 3 種を選ぶ select を右上に配置し、変更時に即座にカメラモードを切り替える。
 * エディタで編集したマップをゲーム本体と同じ視点で確認できるようにするため。
 * @param container 追加先の親要素
 * @param target モード切替対象（PreviewCameraRig）
 * @param onChange モード変更後に呼ばれる任意のコールバック
 * @param options id・配置方式の指定
 * @returns 生成した select 要素
 */
export function mountPreviewCameraModeSelect(
  container: HTMLElement,
  target: PreviewCameraModeTarget,
  onChange?: (mode: PreviewCameraMode) => void,
  options: PreviewCameraModeSelectOptions = {},
): HTMLSelectElement {
  const wrap = document.createElement('label');
  wrap.style.cssText = `position:${options.position ?? 'fixed'};top:12px;right:12px;z-index:21;background:rgba(15,23,42,0.88);color:#f8fafc;padding:8px 12px;border-radius:6px;font:12px/1.5 system-ui,sans-serif;border:1px solid #334155;display:flex;gap:8px;align-items:center;`;
  wrap.textContent = 'カメラモード';

  const select = document.createElement('select');
  select.id = options.id ?? 'preview-camera-mode';
  for (const opt of PREVIEW_CAMERA_MODE_OPTIONS) {
    const el = document.createElement('option');
    el.value = opt.value;
    el.textContent = opt.label;
    select.appendChild(el);
  }
  select.value = target.getMode();
  select.addEventListener('change', () => {
    const mode = select.value as PreviewCameraMode;
    target.setMode(mode);
    onChange?.(mode);
    // 矢印キーがカメラ移動ではなく select の値変更に奪われないようフォーカスを外す
    select.blur();
  });

  wrap.appendChild(select);
  container.appendChild(wrap);
  return select;
}
