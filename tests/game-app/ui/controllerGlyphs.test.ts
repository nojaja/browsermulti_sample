// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import type { GlyphActionId } from '../../../src/domain/schema/tutorialSchema';
import {
  GLYPH_ACTION_LABELS,
  GLYPH_DEVICE_LABELS,
  type GlyphInputDevice,
  renderGamepadBottomButtonGlyphHtml,
  renderGlyphActionHtml,
  renderGlyphBarHtml,
  renderThreeMoveModesHtml,
  renderTutorialDescriptionHtml,
  resolveGlyphInputDevice,
} from '../../../src/shared/ControllerGlyphs';

/**
 * HTML を要素にする
 * @param html HTML
 * @returns 中身を入れた要素
 */
function parse(html: string): HTMLElement {
  const box = document.createElement('div');
  box.innerHTML = html;
  return box;
}

/**
 * 図形の数値の属性
 * @param el 図形
 * @param names 属性名
 * @returns 数値
 */
const nums = (el: Element, ...names: string[]): number[] => names.map((name) => Number(el.getAttribute(name)));

/** マウスの部位（描く順）と、強調したときの色 */
const MOUSE_PARTS = ['move', 'left', 'right', 'wheel'];
const HIGHLIGHTS = ['#38bdf8', '#facc15'];

/**
 * 絵の中の文字
 * @param svg 絵
 * @returns 描く順につなげた文字
 */
const lettersOf = (svg: Element): string => [...svg.querySelectorAll('text')].map((t) => t.textContent).join('');

/**
 * グリフの絵を短い文にする（文字のある絵は文字の並び、マウスは強調した部位）
 * @param svg 絵
 * @returns 文
 */
function readSvg(svg: Element): string {
  const letters = lettersOf(svg);
  if (letters) return `[${letters}]`;
  const [body, wheel] = svg.querySelectorAll('rect');
  const [left, right] = svg.querySelectorAll('path');
  const colors = [body.getAttribute('stroke'), ...[left, right, wheel].map((el) => el.getAttribute('fill'))];
  return `[mouse ${MOUSE_PARTS.filter((_, i) => HIGHLIGHTS.includes(colors[i] ?? '')).join()}]`;
}

/**
 * グリフを、画面に並ぶ順の文にする
 * @param root グリフを含む要素
 * @returns 文
 */
function read(root: Element): string {
  return [...root.querySelectorAll('.ctrl-glyph-svg, .ctrl-glyph-sep, .ctrl-glyph-sub')]
    .map((el) => (el.matches('svg') ? readSvg(el) : el.textContent))
    .join(' ');
}

const DEVICES = Object.keys(GLYPH_DEVICE_LABELS) as GlyphInputDevice[];
const ACTIONS = Object.keys(GLYPH_ACTION_LABELS) as GlyphActionId[];

/** 複数の操作で共通の表示と、グリフの部品のクラス名 */
const TOUCH_STICK = '[◎] 左スティック';
const PAD_A = '[A]';
const CHIP = 'ctrl-glyph-chip';
const GLYPH_ATTR = 'data-glyph';
const SPACE_KEY = '[Space]';
const WASD_KEYS = '[WASD]';
const CHIP_LABEL = 'ctrl-glyph-chip-label';

/** 操作ごとの表示（DEVICES の順。方向キーは上・左・下・右） */
const GLYPHS: Array<[GlyphActionId, string, string, string, string]> = [
  ['move', '[↑←↓→] / [WASD]', WASD_KEYS, '[L]', TOUCH_STICK],
  ['drive', '[↑←↓→] / [WASD]', WASD_KEYS, '[L]', TOUCH_STICK],
  ['reverse', '[↓] / [S]', '[Shift] + [WASD]', '[B] 右ボタン', '[↩] 後進'],
  ['jump', SPACE_KEY, SPACE_KEY, PAD_A, '[🦘] 跳躍'],
  ['handbrake', SPACE_KEY, SPACE_KEY, PAD_A, '[🦘] 跳躍'],
  ['enter_exit', '[Enter] / [F]', '[Enter] / [F]', '[Y]', '[🚗] 乗降'],
  ['attack', '[Ctrl] / [J]', '[mouse left] 左クリック', '[RT]', '[🔫] 攻撃'],
  ['aim', '[←] [→]', '[mouse move] マウス', '[R]', '[◎] 照準'],
  ['weapon_switch', '[Z] [X]', '[mouse wheel] ホイール', '[LB] [RB]', '[🔫] 下部武器'],
  ['special', '[Tab] / [E]', '[mouse right] 右クリック', '[LT]', '[🔊] 特殊'],
  ['confirm', '[Enter] / [Space]', '[Enter] / [mouse left]', PAD_A, '[✓] タップ'],
];

describe('操作グリフの内容', () => {
  it.each(GLYPHS)('%s を、入力方法ごとの操作で示す', (action, ...expected) => {
    const glyphs = DEVICES.map((device) => parse(renderGlyphActionHtml(action, device)).children);
    expect(glyphs.map((list) => list.length)).toEqual([1, 1, 1, 1]);
    expect(glyphs.map(([glyph]) => read(glyph))).toEqual(expected);
    for (const [glyph] of glyphs) {
      expect([glyph.className, glyph.getAttribute(GLYPH_ATTR), glyph.getAttribute('title')]).toEqual([
        'ctrl-glyph',
        action,
        GLYPH_ACTION_LABELS[action],
      ]);
    }
  });

  it('操作名と入力方法の名前を日本語で示す', () => {
    expect(Object.values(GLYPH_ACTION_LABELS)).toEqual([
      '移動',
      'ジャンプ',
      '車に乗降',
      '運転',
      'バック（後進）',
      'ブレーキ',
      'ミニマップ',
      '攻撃',
      '照準',
      '武器切替',
      '特殊 / 警笛',
      '決定 / 次へ',
    ]);
    expect(Object.values(GLYPH_DEVICE_LABELS)).toEqual([
      'PC (矢印 / WASD)',
      'PC (WASD + マウス)',
      'ゲームパッド',
      'タッチ操作',
    ]);
  });

  it('グリフバーは、操作ごとに名前とグリフを 1 組にして並べる', () => {
    const chips = [...parse(renderGlyphBarHtml(['jump', 'attack'], 'gamepad')).children];
    expect(chips.map((c) => [c.className, c.firstElementChild?.className, c.firstElementChild?.textContent])).toEqual([
      [CHIP, CHIP_LABEL, 'ジャンプ'],
      [CHIP, CHIP_LABEL, '攻撃'],
    ]);
    expect(chips.map(read)).toEqual([PAD_A, '[RT]']);
    expect(parse(renderGlyphBarHtml(['jump', 'attack'], 'gamepad')).textContent).toBe('ジャンプA攻撃RT');
  });

  it('最初のステップでは、3 種類の移動方法を並べる', () => {
    const [modes] = parse(renderThreeMoveModesHtml()).children;
    expect(modes.className).toBe('tutorial-move-modes');
    expect([...modes.children].map((c) => [c.firstElementChild?.textContent, read(c)])).toEqual([
      ['コントローラ', '[L] 左スティック'],
      ['矢印タンク', '[↑←↓→]'],
      ['カジュアル', WASD_KEYS],
    ]);
  });

  it('4 ボタンの下のボタンは、十字に並べた丸のうち下だけを大きく色付きにする', () => {
    const [glyph] = parse(renderGamepadBottomButtonGlyphHtml()).children;
    expect([glyph.getAttribute(GLYPH_ATTR), glyph.getAttribute('title')]).toEqual([
      'gamepad_bottom',
      '右の4ボタンの下ボタン',
    ]);
    expect(read(glyph)).toBe('[下] 右の4ボタンの下');
    const circles = [...glyph.querySelectorAll('circle')];
    const [top, left, right, bottom] = circles.map((c) => nums(c, 'cx', 'cy', 'r'));
    expect([top[0], left[1], left[0] + right[0], top[1] + bottom[1]]).toEqual([19, 19, 38, 38]);
    expect([top[2], left[2], right[2]].every((r) => r < bottom[2])).toBe(true);
    expect(new Set(circles.map((c) => c.getAttribute('stroke')))).toEqual(new Set(['#64748b', '#22c55e']));
    expect(bottom[1]).toBeGreaterThan(top[1]);
  });
});

describe('操作グリフの絵', () => {
  /**
   * すべてのグリフの絵
   * @returns 絵
   */
  const pictures = () => [
    ...DEVICES.flatMap((device) => [...parse(renderGlyphBarHtml(ACTIONS, device)).querySelectorAll('svg')]),
    ...parse(renderGamepadBottomButtonGlyphHtml()).querySelectorAll('svg'),
  ];

  /**
   * 最初に見つかった、文字が一致する絵
   * @param letters 文字
   * @returns 絵
   */
  const picture = (letters: string): Element =>
    pictures().find((svg) => lettersOf(svg) === letters) as unknown as Element;

  it('表示の大きさと座標の範囲が一致し、読み上げの対象にしない', () => {
    for (const svg of pictures()) {
      const [w, h] = nums(svg, 'width', 'height');
      expect(svg.getAttribute('viewBox')).toBe(`0 0 ${w} ${h}`);
      expect(svg.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('図形の色はすべて指定済みにする', () => {
    const shapes = pictures().flatMap((svg) => [...svg.children]);
    for (const shape of shapes) {
      const paints = ['fill', 'stroke'].map((name) => shape.getAttribute(name)).filter((v) => v !== null);
      expect(paints.length).toBeGreaterThan(0);
      for (const paint of paints) expect(paint).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('四角と丸は枠の中に収める', () => {
    for (const svg of pictures()) {
      const [w, h] = nums(svg, 'width', 'height');
      const rects = [...svg.querySelectorAll('rect')].map((r) => nums(r, 'x', 'y', 'width', 'height'));
      const rounds = [...svg.querySelectorAll('circle')].map((c) => nums(c, 'cx', 'cy', 'r'));
      const boxes = [...rects, ...rounds.map(([cx, cy, r]) => [cx - r, cy - r, r * 2, r * 2])];
      for (const [x, y, bw, bh] of boxes) expect(Math.min(x, y, w - x - bw, h - y - bh)).toBeGreaterThan(0);
    }
  });

  it.each([
    ['F', 26],
    ['Tab', 46],
    ['Ctrl', 48],
    ['Space', 56],
  ])('キー %s は幅 %i で、2 枚の四角と文字を左右の中央にそろえる', (label, width) => {
    const svg = picture(label);
    expect(nums(svg, 'width')).toEqual([width]);
    const rects = [...svg.querySelectorAll('rect')].map((r) => nums(r, 'x', 'width'));
    expect(rects).toHaveLength(2);
    for (const [x, w] of rects) expect(x * 2 + w).toBe(width);
    expect(nums(svg.querySelector('text') as Element, 'x')).toEqual([width / 2]);
  });

  it('方向キーは逆 T 字に並べ、文字をそれぞれのキーの中央に置く', () => {
    const svg = picture('WASD');
    const cells = [...svg.querySelectorAll('rect')].map((r) => nums(r, 'x', 'y', 'width', 'height'));
    const [up, left, down, right] = cells;
    expect([up[0], left[1], right[1]]).toEqual([down[0], down[1], down[1]]);
    expect(up[1] + up[3]).toBeLessThan(down[1]);
    expect([left[0] + left[2] < down[0], down[0] + down[2] < right[0]]).toEqual([true, true]);
    [...svg.querySelectorAll('text')].forEach((t, i) => {
      const [x, y, w, h] = cells[i];
      const [tx, baseline] = nums(t, 'x', 'y');
      expect(tx).toBe(x + w / 2);
      expect([baseline > y + h / 2, baseline < y + h]).toEqual([true, true]);
    });
  });

  it('ゲームパッドの肩ボタンは、左右対称の台形に文字を中央で重ねる', () => {
    const svg = picture('RT');
    expect(nums(svg, 'width')).toEqual([32]);
    expect(svg.querySelector('path')?.getAttribute('d')).toBe('M4 18 L4 8 Q4 2 10 2 L22 2 Q28 2 28 8 L28 18 Z');
    expect(nums(svg.querySelector('text') as Element, 'x')).toEqual([16]);
  });

  it.each([
    ['A', '#22c55e'],
    ['B', '#ef4444'],
    ['Y', '#facc15'],
  ])('ゲームパッドの %s ボタンは、縁・面・文字を同じ色にする', (label, color) => {
    const svg = picture(label);
    const [rim, face] = svg.querySelectorAll('circle');
    const letter = svg.querySelector('text') as Element;
    expect([rim.getAttribute('stroke'), face.getAttribute('fill'), letter.getAttribute('fill')]).toEqual(
      Array(3).fill(color),
    );
  });

  it('スティックは外枠とつまみの 2 重の丸で描く', () => {
    const [rim, knob] = [...picture('L').querySelectorAll('circle')].map((c) => nums(c, 'cx', 'cy', 'r'));
    expect(knob.slice(0, 2)).toEqual(rim.slice(0, 2));
    expect(knob[2]).toBeLessThan(rim[2]);
  });

  it('タッチのボタンは、役割ごとの色の丸に印を重ねる', () => {
    /**
     * タッチのボタンの色
     * @param action 操作
     * @returns 色
     */
    const colorOf = (action: GlyphActionId) => {
      const circles = parse(renderGlyphActionHtml(action, 'touch')).querySelectorAll('circle');
      expect(circles).toHaveLength(1);
      expect(circles[0].getAttribute('stroke')).toBe(circles[0].getAttribute('fill'));
      return circles[0].getAttribute('fill');
    };
    // 同じ印を使う「移動と照準」「攻撃と武器切替」は、色で見分ける
    expect(colorOf('move')).not.toBe(colorOf('aim'));
    expect(colorOf('attack')).not.toBe(colorOf('weapon_switch'));
    expect(colorOf('attack')).toBe(colorOf('aim'));
  });

  it('マウスは、本体・左右のボタン・ホイール・区切り線で描く', () => {
    const [svg] = parse(renderGlyphActionHtml('attack', 'keyboard_casual')).querySelectorAll('svg');
    expect([...svg.children].map((el) => el.tagName.toLowerCase())).toEqual(['rect', 'path', 'path', 'rect', 'line']);
  });

  it('ミニマップは、どの入力方法でも同じ「十字の道と星」の地図で示す', () => {
    const htmls = DEVICES.map((device) => renderGlyphActionHtml('minimap', device));
    expect(new Set(htmls).size).toBe(1);
    const [glyph] = parse(htmls[0]).children;
    expect([glyph.getAttribute(GLYPH_ATTR), glyph.getAttribute('title')]).toEqual(['minimap', 'ミニマップ']);
    expect(glyph.textContent).toBe('左下マップ');
    expect([...(glyph.querySelector('svg') as Element).children].map((el) => el.tagName.toLowerCase())).toEqual([
      'rect',
      'line',
      'line',
      'polygon',
    ]);
  });
});

describe('ControllerGlyphs', () => {
  it('プリセットとデバイス状態から適切なグリフデバイス種別を判定する', () => {
    expect(resolveGlyphInputDevice('type1', false, false)).toBe('keyboard_type1');
    expect(resolveGlyphInputDevice('casual', false, false)).toBe('keyboard_casual');
    expect(resolveGlyphInputDevice('type1', true, false)).toBe('touch');
    expect(resolveGlyphInputDevice('casual', true, true)).toBe('gamepad');
  });

  it('各デバイス種別で SVG を含むグリフ HTML を描画する', () => {
    expect(renderGlyphActionHtml('jump', 'keyboard_type1')).toContain('Space');
    expect(renderGlyphActionHtml('attack', 'keyboard_casual')).toContain('左クリック');
    expect(renderGlyphActionHtml('enter_exit', 'gamepad')).toContain('>Y<');
    expect(renderGlyphActionHtml('enter_exit', 'touch')).toContain('乗降');
    expect(renderGlyphActionHtml('minimap', 'keyboard_type1')).toContain('左下マップ');
  });

  it('説明文中の {glyph:...} を展開しつつ HTML タグをエスケープする', () => {
    const html = renderTutorialDescriptionHtml('<script>x</script>{glyph:move} と {glyph:jump}', 'gamepad');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('data-glyph="move"');
    expect(html).toContain('data-glyph="jump"');
    expect(html).toContain(' と ');
  });

  it('説明文の記号は文字のまま表示し、知らない操作名は展開しない', () => {
    const text = `<b title="x">A&B</b> {glyph:unknown} {glyph:constructor}`;
    const box = parse(renderTutorialDescriptionHtml(text, 'touch'));
    expect(box.textContent).toBe(text);
    expect(box.childElementCount).toBe(0);
    // 属性の中に入れても壊れないように、引用符も置き換える
    expect(renderTutorialDescriptionHtml('"', 'touch')).toBe('&quot;');
  });

  it('グリフバーにアクションごとのラベルと SVG を出力する', () => {
    const html = renderGlyphBarHtml(['move', 'attack'], 'keyboard_type1');
    expect(html).toContain(GLYPH_ACTION_LABELS.move);
    expect(html).toContain(GLYPH_ACTION_LABELS.attack);
    expect(html).toContain(CHIP);
    expect(renderGlyphBarHtml([], 'keyboard_type1')).toBe('');
  });
});
