// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { createMatchHudLayer } from '../../../src/game-app/ui/MatchHudLayer';

afterEach(() => {
  vi.restoreAllMocks();
});

/** 武器欄に表示するアイコンを差し替える。
 * @param hud 試合の表示レイヤー
 * @param index スロット番号
 * @returns スロット内のアイコン
 */
function replaceSlot(hud: HTMLElement, index: number): HTMLElement {
  const hotbar = hud.querySelector<HTMLElement>('#hud-hotbar')!;
  hotbar.innerHTML = `<button data-slot-index="${index}"><span></span></button>`;
  return hotbar.querySelector('span')!;
}

it('武器欄の再描画後もアイコンから新しいスロットを選べる', () => {
  vi.spyOn(navigator, 'maxTouchPoints', 'get').mockReturnValue(0);
  const onSelectSlot = vi.fn();
  const hud = createMatchHudLayer({ onPause: vi.fn(), onFullscreen: vi.fn(), onSelectSlot });
  for (const index of [0, 3]) {
    replaceSlot(hud, index).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  }
  expect(onSelectSlot.mock.calls).toEqual([[0], [3]]);
});

it('タップ開始時と異なる指や別のHUDの指離しを無視し、正しいタップの後続クリックを重複処理しない', () => {
  vi.spyOn(navigator, 'maxTouchPoints', 'get').mockReturnValue(2);
  const actions = { onPause: vi.fn(), onFullscreen: vi.fn(), onSelectSlot: vi.fn() };
  const first = replaceSlot(createMatchHudLayer(actions), 1);
  const second = replaceSlot(createMatchHudLayer(actions), 2);
  const pointer = { bubbles: true, pointerId: 4, clientX: 5, clientY: 10 };
  first.dispatchEvent(new PointerEvent('pointerdown', pointer));
  second.dispatchEvent(new PointerEvent('pointerup', pointer));
  first.dispatchEvent(new PointerEvent('pointerup', { ...pointer, pointerId: 5 }));
  expect(actions.onSelectSlot).not.toHaveBeenCalled();
  first.dispatchEvent(new PointerEvent('pointerup', pointer));
  first.click();
  expect(actions.onSelectSlot.mock.calls).toEqual([[1]]);
});
