import { shouldShowFullscreenControl } from './fullscreen';
import { detectTouchDevice } from './orientation';

/** 試合中のボタン操作をゲーム本体に伝える。 */
interface MatchHudActions {
  onFullscreen: () => void;
  onPause: () => void;
  onSelectSlot: (index: number) => void;
}

/**
 * スコアや装備の表示先を作り、試合ごとに独立した操作を登録する。
 * @param actions ポーズ、全画面表示、武器選択の処理
 * @returns コンテナに追加する HUD
 */
export function createMatchHudLayer(actions: MatchHudActions): HTMLDivElement {
  const hud = document.createElement('div');
  hud.className = 'hud-layer';
  // 全画面ボタンの文言は配置後の updateFullscreenButtons() が現在の状態から書き込む
  const fsBtnHtml = shouldShowFullscreenControl(detectTouchDevice())
    ? '<button id="hud-fullscreen" data-fullscreen-toggle class="hud-pause-btn hud-fullscreen-btn"></button>'
    : '';
  hud.innerHTML = `
    <div class="hud-top-left">
      <div id="hud-ranks" style="display:flex;flex-direction:column;gap:4px"></div>
      <div id="hud-timer"></div>
    </div>
    <div id="hud-center" class="hud-top-center"></div>
    <div id="hud-wasted"></div>
    <div id="hud-chat" class="hud-bottom-left"></div>
    <div id="hud-hotbar" class="hud-hotbar"></div>
    <div class="hud-top-right">
      <div class="hud-top-right-actions">
        ${fsBtnHtml}
        <button id="hud-pause" class="hud-pause-btn">⏸ メニュー</button>
      </div>
      <div id="hud-self" class="hud-box"></div>
    </div>
  `;
  hud.querySelector('#hud-fullscreen')?.addEventListener('click', actions.onFullscreen);
  hud.querySelector('#hud-pause')?.addEventListener('click', actions.onPause);
  bindHotbarInput(hud.querySelector<HTMLElement>('#hud-hotbar')!, actions.onSelectSlot);
  return hud;
}

/**
 * 武器欄の再描画後も操作できるよう、親要素でクリックとタップを受け取る。
 * @param hotbar 武器欄の親要素
 * @param onSelectSlot スロット番号をゲーム本体へ通知する処理
 */
function bindHotbarInput(hotbar: HTMLElement, onSelectSlot: MatchHudActions['onSelectSlot']): void {
  /**
   * アイコンや残弾表示の親にあるスロット番号を読み取る。
   * @param target 操作対象
   */
  function selectSlotFromTarget(target: EventTarget | null): void {
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLElement>('[data-slot-index]');
    if (!button) return;
    const index = Number(button.dataset.slotIndex);
    if (Number.isInteger(index) && index >= 0) onSelectSlot(index);
  }

  let hotbarTapPointerId: number | null = null;
  let hotbarTapX = 0;
  let hotbarTapY = 0;
  let hotbarHandledOnPointerUp = false;
  hotbar.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (!detectTouchDevice()) {
      e.preventDefault();
      selectSlotFromTarget(e.target);
      return;
    }
    hotbarTapPointerId = e.pointerId;
    hotbarTapX = e.clientX;
    hotbarTapY = e.clientY;
  });
  hotbar.addEventListener('pointerup', (e) => {
    e.stopPropagation();
    if (!detectTouchDevice() || e.pointerId !== hotbarTapPointerId) return;
    hotbarTapPointerId = null;
    if (Math.hypot(e.clientX - hotbarTapX, e.clientY - hotbarTapY) <= 12) {
      hotbarHandledOnPointerUp = true;
      selectSlotFromTarget(e.target);
    }
  });
  hotbar.addEventListener('pointercancel', () => {
    hotbarTapPointerId = null;
  });
  hotbar.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!detectTouchDevice()) return;
    if (hotbarHandledOnPointerUp) {
      hotbarHandledOnPointerUp = false;
      return;
    }
    selectSlotFromTarget(e.target);
  });
}
