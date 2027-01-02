// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bindExclusiveButtons, bindPlaceMenu } from '../../src/editor/EditorButtonGroups';

/**
 * 要素を ID で取り出す
 * @param id 要素の ID
 * @returns 要素
 */
function el(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (!found) throw new Error(`${id} がない`);
  return found;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('1 つだけ選べるボタン群', () => {
  it('押したボタンだけを選択中にし、その値を知らせる', () => {
    document.body.innerHTML = `
      <button id="a" data-mode="road" class="active"></button>
      <button id="b" data-mode="rail"></button>
      <button id="other" data-tool="cut" class="active"></button>`;
    const onSelect = vi.fn();
    bindExclusiveButtons('data-mode', onSelect);
    expect(onSelect).not.toHaveBeenCalled();
    el('b').click();
    expect(onSelect.mock.calls).toEqual([['rail']]);
    expect(['a', 'b', 'other'].map((id) => el(id).className)).toEqual(['', 'active', 'active']);
    el('b').click();
    expect(el('b').className).toBe('active');
    el('a').click();
    expect(['a', 'b'].map((id) => el(id).className)).toEqual(['active', '']);
  });
});

describe('配置ボタンとサブメニュー', () => {
  const onChoose = vi.fn<(place: string, item: string) => void>();
  let close: () => void;
  let listeners: Array<[string, EventListener]> = [];

  beforeEach(() => {
    onChoose.mockClear();
    const added = vi.spyOn(document, 'addEventListener');
    document.body.innerHTML = `
      <div id="road-box"><button id="road" data-place="road"></button></div>
      <div id="rail-box"><button id="rail" data-place="rail"></button></div>
      <div id="menu">
        <button id="line" data-draw="line"></button>
        <button id="loop" data-draw="loop" data-only-for="road"></button>
        <button id="station" data-draw="line" data-only-for="rail" data-place-as="station"></button>
      </div>`;
    close = bindPlaceMenu('data-place', el('menu'), 'data-draw', onChoose);
    listeners = added.mock.calls.map(([type, listener]) => [type, listener as EventListener]);
    added.mockRestore();
  });

  afterEach(() => {
    // 画面全体に付けた処理が、次のテストのボタンに反応しないように外す
    for (const [type, listener] of listeners) document.removeEventListener(type, listener);
  });

  /** @returns サブメニューが開いているか */
  const isOpen = (): boolean => el('menu').classList.contains('open');

  it('押したボタンの下に開き、同じボタンなら閉じ、別のボタンなら開いたまま移る', () => {
    expect(isOpen()).toBe(false);
    el('road').click();
    expect([isOpen(), el('menu').parentElement?.id]).toEqual([true, 'road-box']);
    el('rail').click();
    expect([isOpen(), el('menu').parentElement?.id]).toEqual([true, 'rail-box']);
    el('rail').click();
    expect(isOpen()).toBe(false);
    el('rail').click();
    expect(isOpen()).toBe(true);
  });

  it('後から作り直した配置ボタンでも、サブメニューを開いて対象を知らせる', () => {
    el('road').click();
    el('rail-box').innerHTML = '<button id="tram" data-place="tram"><span id="icon"></span></button>';
    el('icon').click();
    expect([isOpen(), el('menu').parentElement?.id]).toEqual([true, 'rail-box']);
    el('line').click();
    expect(onChoose.mock.calls).toEqual([['tram', 'line']]);
  });

  it('配置対象の決まった項目は、その対象のときだけ見せる', () => {
    /** @returns 項目ごとの表示の指定 */
    const shown = (): string[] => ['line', 'loop', 'station'].map((id) => el(id).style.display);
    el('road').click();
    expect(shown()).toEqual(['', '', 'none']);
    el('rail').click();
    expect(shown()).toEqual(['', 'none', '']);
  });

  it('項目を選ぶと、開いたボタンの対象（置き換えがあればその対象）と描き方を知らせて閉じる', () => {
    el('road').click();
    el('loop').click();
    expect(isOpen()).toBe(false);
    el('rail').click();
    el('station').click();
    expect(isOpen()).toBe(false);
    expect(onChoose.mock.calls).toEqual([
      ['road', 'loop'],
      ['station', 'line'],
    ]);
  });

  it('どのボタンからも開いていなければ対象は空で、メニューの外を押すか閉じる関数で閉じる', () => {
    el('line').click();
    expect(onChoose.mock.calls).toEqual([['', 'line']]);
    el('road').click();
    document.body.click();
    expect(isOpen()).toBe(false);
    el('road').click();
    close();
    expect(isOpen()).toBe(false);
  });
});
