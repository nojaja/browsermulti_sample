// @vitest-environment happy-dom
/**
 * チュートリアルの編集（左パネル・開始地点とステップの詳細・追加と並べ替えと移動）
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TutorialConfig, TutorialStep } from '../../src/domain/schema/mapSchema';
import { EditorLayerController } from '../../src/editor/EditorLayerController';
import type { TutorialEditor } from '../../src/editor/layers/TutorialEditing';
import { MapEditorStore } from '../../src/editor/MapEditorStore';
import { renderSelectionDetail } from '../../src/editor/SelectionDetailPanel';
import { renderTutorialLeftPanel } from '../../src/editor/TutorialDetailPanel';
import { createTestMapProject } from '../helpers/world/testMapProject';

const ENABLED = '#tut-enabled';
const NEXT_MAP = '#tut-next-map';
const GLYPH_JUMP = '[data-tut-glyph="jump"]';
const TARGET_Y = 'detail-tut-ty';
const TARGET_RADIUS = 'detail-tut-tr';
const JUMP_TEXT = '{glyph:jump} で跳ぶ';
const ROPPONGI = '"roppongi"';
const START = 'tutorial_start';
const STEP = 'tutorial_step';
const PREVIEW_DEVICE = 'detail-tut-preview-dev';
const ENEMY_ON = 'detail-tut-enemy-on';
const TARGET_X = 'detail-tut-tx';

/**
 * 目標地点付きのステップ
 * @param id ID と見出し
 * @param x 目標 X（省略時は目標なし）
 * @param radius 半径
 * @returns ステップ
 */
const step = (id: string, x?: number, radius = 6): TutorialStep => ({
  id,
  title: id,
  description: `${id} の説明`,
  glyphActions: ['move'],
  objective: 'reach_zone',
  ...(x !== undefined && { targetZone: { x, y: 200, radius } }),
});

let store: MapEditorStore;
let ctrl: EditorLayerController;
let tutorial: TutorialEditor;
let panel: HTMLElement;
const onChanged = vi.fn();

/**
 * 現在の設定
 * @returns 設定
 */
const config = () => {
  const current = store.getProject().tutorial;
  if (!current) throw new Error('設定がない');
  return current;
};

/**
 * 並び順の ID
 * @returns ID
 */
const ids = () => config().steps.map((s) => s.id);

/**
 * チュートリアルを差し替える
 * @param steps ステップ
 * @param extra ほかの項目
 */
function setup(steps: TutorialStep[], extra: Partial<TutorialConfig> = {}): void {
  store.applyTransient((p) => ({ ...p, tutorial: { enabled: true, startX: 80, startY: 200, ...extra, steps } }));
}

beforeEach(() => {
  store = new MapEditorStore(createTestMapProject({ chunksX: 2, chunksY: 2 }));
  ctrl = new EditorLayerController(store);
  ctrl.selection.setActiveLayer('tutorial');
  tutorial = ctrl.selection.tutorial;
  // 画面に付いていない要素は、押しても change が起きない
  panel = document.createElement('div');
  document.body.append(panel);
  onChanged.mockClear();
});

afterEach(() => {
  panel.remove();
});

/**
 * パネルの要素
 * @param selector セレクタ
 * @returns 要素
 */
function el(selector: string): HTMLInputElement {
  const found = panel.querySelector<HTMLInputElement>(selector);
  if (!found) throw new Error(`${selector} がない`);
  return found;
}

describe('左パネル', () => {
  /** パネルを描き直す */
  const show = (): void => {
    renderTutorialLeftPanel(panel, store.getProject(), ctrl, onChanged);
  };

  /**
   * 押して描き直す
   * @param selector セレクタ
   */
  const click = (selector: string): void => {
    el(selector).click();
    show();
  };

  it('設定が無ければ有効化のボタンだけを出し、押すと既定の設定を作って最初のステップを選ぶ', () => {
    show();
    expect(panel.textContent).toContain('このマップにはチュートリアル設定がありません。');
    expect(panel.querySelectorAll('button,input')).toHaveLength(1);
    click('#tut-init-btn');
    expect(config()).toEqual({
      enabled: true,
      startX: 80,
      startY: 200,
      startAngleRad: 0,
      nextMapId: 'shibuya',
      steps: [
        {
          id: 'step_1',
          title: 'ステップ 1',
          description: '{glyph:move} で目標地点へ移動しよう。',
          glyphActions: ['move'],
          objective: 'reach_zone',
          targetZone: { x: 120, y: 200, radius: 6 },
          showDestinationMarker: true,
          successEffect: 'ring',
          successMessage: 'CLEAR!',
        },
      ],
    });
    expect(tutorial.getDetail()).toMatchObject({ kind: STEP, index: 0 });
    expect(onChanged).toHaveBeenCalledTimes(1);
    expect(panel.querySelector('#tut-init-btn')).toBeNull();
  });

  it('全体設定を出し、有効と次のマップを変えられる（空欄は shibuya）', () => {
    setup([step('a', 100)]);
    show();
    expect(panel.textContent).toContain('開始地点 (80, 200)');
    expect(panel.textContent).toContain('ステップ一覧 (1件)');
    expect([el(ENABLED).checked, el(NEXT_MAP).value]).toEqual([true, 'shibuya']);
    el(ENABLED).click();
    el(NEXT_MAP).value = ' "roppongi" ';
    el(NEXT_MAP).dispatchEvent(new Event('change'));
    expect(config()).toMatchObject({ enabled: false, nextMapId: ROPPONGI });
    show();
    expect([el(ENABLED).checked, el(NEXT_MAP).value]).toEqual([false, ROPPONGI]);
    el(NEXT_MAP).value = '  ';
    el(NEXT_MAP).dispatchEvent(new Event('change'));
    expect(config().nextMapId).toBe('shibuya');
    expect(onChanged).toHaveBeenCalledTimes(3);
  });

  it('選んだ開始地点・ステップだけを強調し、見出しの記号はそのまま文字として出す', () => {
    setup([step('<b>&"1"', 100), step('two', 150)]);
    show();
    /**
     * 強調しているボタンの文字
     * @returns 文字
     */
    const active = () => Array.from(panel.querySelectorAll('.active'), (b) => b.textContent);
    expect(active()).toEqual([]);
    click('#tut-select-start');
    expect(active()).toEqual(['🚩 開始地点 (80, 200)']);
    click('[data-tut-select="0"]');
    expect(active()).toEqual(['1. <b>&"1"']);
    click('[data-tut-select="1"]');
    expect(active()).toEqual(['2. two']);
    expect(onChanged).toHaveBeenCalledTimes(3);
  });

  it('上下のボタンで並べ替え、端では押せない。追加は末尾に入れて選ぶ', () => {
    setup([step('a', 100), step('b', 150), step('c', 200)]);
    show();
    const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-tut-up],[data-tut-down]'));
    expect(buttons.map((b) => b.disabled)).toEqual([true, false, false, false, false, true]);
    click('[data-tut-up="2"]');
    expect(ids()).toEqual(['a', 'c', 'b']);
    click('[data-tut-down="0"]');
    expect(ids()).toEqual(['c', 'a', 'b']);
    expect(onChanged).toHaveBeenCalledTimes(2);
    click('#tut-add-step');
    expect(ids()).toEqual(['c', 'a', 'b', 'step_4']);
    expect(onChanged).toHaveBeenCalledTimes(3);
    expect(panel.querySelector('.active')?.textContent).toBe('4. ステップ 4');
  });

  it('見出しと欄の名前だけを、順に文字として出す', () => {
    show();
    expect(panel.querySelector('h2')?.textContent).toBe('チュートリアル設定');
    setup([step('<<a>>&&""', 100), step('b')]);
    show();
    expect(panel.textContent?.replaceAll(/\s+/g, ' ').trim()).toBe(
      'チュートリアル全体設定 有効化 (enabled)次ステージ マップID:🚩 開始地点 (80, 200)' +
        'ステップ一覧 (2件)1. <<a>>&&""↑↓2. b↑↓+ ステップ追加',
    );
    // 1 ステップを 1 行にまとめる
    expect(panel.querySelectorAll('#tut-step-list > div > button')).toHaveLength(6);
    expect(panel.querySelector('#tut-step-list')?.children).toHaveLength(2);
  });

  it('描いた後に並べ替えられなくなったら、変更を知らせない', () => {
    setup([step('a'), step('b')]);
    show();
    setup([step('a')]);
    el('[data-tut-up="1"]').click();
    el('[data-tut-down="0"]').click();
    expect(onChanged).not.toHaveBeenCalled();
  });
});

describe('詳細パネル', () => {
  /** パネルを描き直す */
  const show = (): void => {
    renderSelectionDetail(panel, ctrl.selection.getSelectedItem(), ctrl, onChanged);
  };

  /**
   * 入力欄を書き換えて描き直す
   * @param id 要素 ID
   * @param value 値
   */
  const change = (id: string, value: string): void => {
    el(`#${id}`).value = value;
    el(`#${id}`).dispatchEvent(new Event('change'));
    show();
  };

  /**
   * チェックを切り替えて描き直す
   * @param selector セレクタ
   */
  const toggle = (selector: string): void => {
    el(selector).click();
    show();
  };

  /**
   * 入力欄の値
   * @param names `detail-tut-` に続く名前
   * @returns 値
   */
  const values = (...names: string[]): string[] =>
    names.map((n) => {
      const field = el(`#detail-tut-${n}`);
      // happy-dom は HTML で選んだ項目を value に正しく出さないので、選択の印を読む
      return (field.querySelector<HTMLOptionElement>('option[selected]') ?? field).value;
    });

  /**
   * ステップを 1 つ置いて選ぶ
   * @param patch 変える項目
   */
  const open = (patch: Partial<TutorialStep> = {}): void => {
    setup([step('other', 10), { ...step('main', 100), ...patch }]);
    tutorial.selectStep(1);
    show();
  };

  it('開始地点の座標・向き（度）・次のマップを出して変えられる', () => {
    setup([], { startAngleRad: Math.PI / 7 });
    tutorial.selectStart();
    show();
    expect(panel.textContent).toContain('チュートリアル開始地点');
    // 180 / 7 = 25.714… を小数 1 桁で出す
    expect(values('sx', 'sy', 'sdeg', 'next')).toEqual(['80', '200', '25.7', 'shibuya']);
    change('detail-tut-sx', '33');
    change('detail-tut-sy', '44');
    change('detail-tut-sdeg', '90');
    change('detail-tut-next', ' ginza ');
    expect(config()).toMatchObject({ startX: 33, startY: 44, startAngleRad: Math.PI / 2, nextMapId: 'ginza' });
    expect(values('sdeg')).toEqual(['90']);
    change('detail-tut-next', '');
    expect(config().nextMapId).toBe('shibuya');
    expect(onChanged).toHaveBeenCalledTimes(5);
  });

  it('省略した項目は、実際に使われる既定値で出す', () => {
    open({ targetZone: undefined });
    expect(panel.textContent).toContain('ステップ 2');
    expect(values('title', 'desc', 'obj', 'effect', 'msg', 'reward')).toEqual([
      'main',
      'main の説明',
      'reach_zone',
      'ring',
      'CLEAR!',
      '0',
    ]);
    expect(values('tx', 'ty', 'tr', 'hpcap', 'east-limit')).toEqual(['', '', '6', '', '']);
    // 目的地マーカーだけは省略時もオン
    const checked = Array.from(
      panel.querySelectorAll('input:checked'),
      (e) => e.id || e.getAttribute('data-tut-glyph'),
    );
    expect(checked).toEqual(['move', 'detail-tut-marker']);
    expect(panel.querySelector('#detail-tut-ex')).toBeNull();
  });

  it('欄の名前とプレビューを、順に文字として出す', () => {
    open({ glyphActions: [], enemyNpc: { x: 1, y: 2 } });
    for (const extra of panel.querySelectorAll('select, textarea, svg')) extra.remove();
    const text = panel.textContent?.replaceAll(/\s+/g, '') ?? '';
    expect(text.slice(0, text.indexOf('移動'))).toBe(
      '種別:チュートリアルステップ2見出し:説明文({glyph:move}等でグリフ埋込可):強調コントローラグリフ:',
    );
    expect(text.slice(text.indexOf('グリフ表示プレビュー'))).toBe(
      'グリフ表示プレビュー:mainmainの説明達成条件:成功エフェクト:成功メッセージ:報酬ポイント($):' +
        '目的地マーカー表示ミニマップ強調3方式移動で操作設定を自動保存移動以外の操作を制限' +
        'パッド押下ボタンをジャンプへ割当達成時に降りた車を消滅目標座標(X,Y,半径m):' +
        '開始時HP上限(空欄で変更なし):未クリア時の東側進行上限X(空欄で制限なし):' +
        '殴ってくる敵NPCを出現させる削除(Delete)',
    );
    // 座標の 3 つの欄は、それぞれ 1 行に並べる
    for (const id of [TARGET_X, 'detail-tut-ex']) {
      expect(el(`#${id}`).parentElement?.style.display).toBe('grid');
      expect(el(`#${id}`).parentElement?.children).toHaveLength(3);
    }
  });

  it('達成条件と演出の選択肢には、値と読み仮名の両方を出す', () => {
    open({ successEffect: undefined });
    for (const [id, count] of [
      ['obj', 10],
      ['effect', 4],
    ] as const) {
      const options = Array.from(panel.querySelectorAll<HTMLOptionElement>(`#detail-tut-${id} option`));
      expect(options).toHaveLength(count);
      for (const { value, textContent } of options) expect(textContent).toMatch(new RegExp(`^\\S.*\\(${value}\\)$`));
    }
    expect(panel.querySelector('#detail-tut-effect option[selected]')).not.toBeNull();
  });

  it('設定済みの項目は、その値で出す', () => {
    open({
      objective: 'jump',
      successEffect: 'none',
      successMessage: '"OK"',
      rewardPoints: 300,
      targetZone: { x: 0, y: 12, radius: 9 },
      capPlayerHpOnStart: 55,
      blockEastOfX: 0,
      enemyNpc: { x: 7, y: 8 },
    });
    expect(values('obj', 'effect', 'msg', 'reward', 'tx', 'ty', 'tr', 'hpcap', 'east-limit')).toEqual([
      'jump',
      'none',
      '"OK"',
      '300',
      '0',
      '12',
      '9',
      '55',
      '0',
    ]);
    expect(values('ex', 'ey', 'ehp')).toEqual(['7', '8', '40']);
    expect(el(`#${ENEMY_ON}`).checked).toBe(true);
  });

  it('見出し・説明・達成条件・演出・報酬を変え、選んだステップだけに反映する', () => {
    open();
    const other = config().steps[0];
    change('detail-tut-title', '新しい見出し');
    change('detail-tut-desc', JUMP_TEXT);
    change('detail-tut-obj', 'confirm');
    change('detail-tut-effect', 'confetti');
    change('detail-tut-msg', 'やった');
    change('detail-tut-reward', '500');
    change('detail-tut-hpcap', '30');
    change('detail-tut-east-limit', '-20');
    expect(config().steps[1]).toMatchObject({
      title: '新しい見出し',
      description: JUMP_TEXT,
      objective: 'confirm',
      successEffect: 'confetti',
      successMessage: 'やった',
      rewardPoints: 500,
      capPlayerHpOnStart: 30,
      blockEastOfX: -20,
    });
    expect(config().steps[0]).toBe(other);
    expect(onChanged).toHaveBeenCalledTimes(8);
    change('detail-tut-reward', '0');
    change('detail-tut-hpcap', '');
    change('detail-tut-east-limit', '');
    const { rewardPoints, capPlayerHpOnStart, blockEastOfX } = config().steps[1];
    expect([rewardPoints, capPlayerHpOnStart, blockEastOfX]).toEqual([undefined, undefined, undefined]);
  });

  it.each([
    ['marker', 'showDestinationMarker', '目的地マーカー表示', false],
    ['minimap', 'highlightMinimap', 'ミニマップ強調', false],
    ['detect-mode', 'detectControlMode', '3方式移動で操作設定を自動保存', undefined],
    ['move-only', 'lockActionsExceptMove', '移動以外の操作を制限', undefined],
    ['bind-pad-jump', 'bindGamepadJump', 'パッド押下ボタンをジャンプへ割当', undefined],
    ['despawn-veh', 'despawnExitedVehicle', '達成時に降りた車を消滅', undefined],
  ] as const)('%s のチェックで %s を切り替える', (name, key, label, off) => {
    open({ [key]: false });
    const box = `#detail-tut-${name}`;
    expect(el(box).checked).toBe(false);
    expect(el(box).closest('label')?.textContent?.trim()).toBe(label);
    toggle(box);
    expect([config().steps[1][key], el(box).checked]).toEqual([true, true]);
    toggle(box);
    expect(config().steps[1][key]).toBe(off);
    expect(onChanged).toHaveBeenCalledTimes(2);
  });

  it('強調する操作をチェックで選び、一覧の順に記録する', () => {
    open({ glyphActions: ['jump'] });
    expect(el(GLYPH_JUMP).closest('label')?.textContent).toBe('ジャンプ');
    toggle('[data-tut-glyph="confirm"]');
    toggle('[data-tut-glyph="move"]');
    expect(config().steps[1].glyphActions).toEqual(['move', 'jump', 'confirm']);
    toggle(GLYPH_JUMP);
    expect(config().steps[1].glyphActions).toEqual(['move', 'confirm']);
    expect(onChanged).toHaveBeenCalledTimes(3);
  });

  it('プレビューは選んだ機器の絵で、説明の中と強調する操作の両方を描く', () => {
    open({ description: JUMP_TEXT, glyphActions: ['move'] });
    /**
     * プレビューの操作グリフ
     * @returns 描いた HTML
     */
    const glyphs = () => Array.from(panel.querySelectorAll('.ctrl-glyph'), (g) => g.outerHTML);
    const keyboard = glyphs();
    expect(keyboard).toHaveLength(2);
    expect(panel.querySelector(`#${PREVIEW_DEVICE}`)?.children).toHaveLength(4);
    change(PREVIEW_DEVICE, 'gamepad');
    expect(values('preview-dev')).toEqual(['gamepad']);
    expect(glyphs()[0]).not.toBe(keyboard[0]);
    expect(onChanged).toHaveBeenCalledTimes(1);
    change(PREVIEW_DEVICE, 'keyboard_type1');
    expect(glyphs()).toEqual(keyboard);
  });

  it('目標地点は半径 2m 以上で記録し、X か Y を空欄にすると消す', () => {
    open();
    change(TARGET_X, '300');
    change(TARGET_Y, '310');
    change(TARGET_RADIUS, '12');
    expect(config().steps[1].targetZone).toEqual({ x: 300, y: 310, radius: 12 });
    change(TARGET_RADIUS, '1');
    expect(config().steps[1].targetZone?.radius).toBe(2);
    change(TARGET_RADIUS, '');
    expect(config().steps[1].targetZone?.radius).toBe(6);
    expect(onChanged).toHaveBeenCalledTimes(5);
    change(TARGET_Y, '');
    expect(config().steps[1].targetZone).toBeUndefined();
    open();
    change(TARGET_X, '');
    expect(config().steps[1].targetZone).toBeUndefined();
  });

  it('敵は目標地点（無ければ 200, 200）に出し、位置と体力（10 以上）を変え、オフで消す', () => {
    open();
    toggle(`#${ENEMY_ON}`);
    expect(config().steps[1].enemyNpc).toEqual({ x: 100, y: 200, count: 1, hp: 40, meleeDamage: 10 });
    change('detail-tut-ex', '11');
    change('detail-tut-ey', '22');
    change('detail-tut-ehp', '75');
    expect(config().steps[1].enemyNpc).toEqual({ x: 11, y: 22, count: 1, hp: 75, meleeDamage: 10 });
    expect(values('ex', 'ey', 'ehp')).toEqual(['11', '22', '75']);
    change('detail-tut-ehp', '3');
    expect(config().steps[1].enemyNpc?.hp).toBe(10);
    toggle(`#${ENEMY_ON}`);
    expect(config().steps[1].enemyNpc).toBeUndefined();
    expect(onChanged).toHaveBeenCalledTimes(6);
    open({ targetZone: undefined });
    toggle(`#${ENEMY_ON}`);
    expect(config().steps[1].enemyNpc).toMatchObject({ x: 200, y: 200 });
  });
});

describe('ステップの編集', () => {
  it('設定が無い間は、選択・変更・削除・移動のどれもできない', () => {
    tutorial.selectStep(0);
    expect(tutorial.selectAt(80, 200)).toBeNull();
    expect([tutorial.updateStep(0, {}), tutorial.deleteStep(0), tutorial.moveStep(0, 1)]).toEqual([
      false,
      false,
      false,
    ]);
    expect([tutorial.moveSelectedTo(1, 1), tutorial.remove(), tutorial.getDetail()]).toEqual([false, false, null]);
    expect(store.getProject().tutorial).toBeUndefined();
  });

  it('新しい目標は直前の目標の 50m 右、無ければ開始地点の 40m 右に置く', () => {
    setup([]);
    expect(tutorial.addStep()).toBe(0);
    expect(tutorial.addStep()).toBe(1);
    expect(tutorial.addStep(7.6, 8.4)).toBe(2);
    expect(config().steps.map((s) => s.targetZone)).toEqual([
      { x: 120, y: 200, radius: 6 },
      { x: 170, y: 200, radius: 6 },
      { x: 8, y: 8, radius: 6 },
    ]);
    expect(tutorial.getDetail()).toMatchObject({ kind: STEP, index: 2 });
    setup([step('no-target')]);
    tutorial.addStep();
    expect(config().steps[1].targetZone).toEqual({ x: 120, y: 200, radius: 6 });
  });

  it('範囲外の番号では何も変えず、選択も保つ', () => {
    setup([step('a', 100), step('b', 150)]);
    tutorial.selectStep(1);
    const before = config();
    for (const i of [-1, 2]) {
      tutorial.selectStep(i);
      expect([tutorial.updateStep(i, { title: 'x' }), tutorial.deleteStep(i)]).toEqual([false, false]);
    }
    const moves = [
      [-1, 1],
      [2, -1],
      [0, -1],
      [1, 1],
    ] as const;
    expect(moves.map(([i, d]) => tutorial.moveStep(i, d))).toEqual([false, false, false, false]);
    expect(config()).toBe(before);
    expect(tutorial.getDetail()).toMatchObject({ index: 1 });
  });

  it('並べ替えは動かしたステップを選び、元に戻すと元の順になる', () => {
    setup([step('a'), step('b'), step('c')]);
    expect(tutorial.moveStep(0, 1)).toBe(true);
    expect(ids()).toEqual(['b', 'a', 'c']);
    expect(tutorial.getDetail()).toMatchObject({ index: 1 });
    store.undo();
    expect(ids()).toEqual(['a', 'b', 'c']);
  });

  it('削除すると同じ位置（末尾なら 1 つ前）を選び、最後の 1 つを消すと選択を外す', () => {
    setup([step('a'), step('b'), step('c')]);
    tutorial.selectStep(1);
    expect(tutorial.remove()).toBe(true);
    expect([ids(), tutorial.getDetail()]).toEqual([['a', 'c'], expect.objectContaining({ index: 1 })]);
    expect(tutorial.remove()).toBe(true);
    expect([ids(), tutorial.getDetail()]).toEqual([['a'], expect.objectContaining({ index: 0 })]);
    expect(tutorial.deleteStep(0)).toBe(true);
    // 選択が残っていれば、次に加えたステップが選ばれてしまう
    setup([step('z')]);
    expect(tutorial.getDetail()).toBeNull();
    tutorial.selectStart();
    expect(tutorial.remove()).toBe(false);
  });

  it('押した位置に最も近い開始地点か目標を、判定半径の境まで選ぶ', () => {
    setup([step('none'), step('near', 100), step('far', 112)]);
    expect(tutorial.selectAt(82, 200)).toEqual({ kind: START, x: 80, y: 200, angleRad: 0, nextMapId: 'shibuya' });
    expect(tutorial.selectAt(103, 200)).toMatchObject({ kind: STEP, index: 1 });
    expect(tutorial.selectAt(108, 200)).toMatchObject({ kind: STEP, index: 2 });
    expect(tutorial.selectAt(80, 210, 10)).toMatchObject({ kind: START });
    expect(tutorial.selectAt(112, 190, 10)).toMatchObject({ index: 2 });
    expect(tutorial.selectAt(80, 211, 10)).toBeNull();
    expect(tutorial.getDetail()).toBeNull();
  });

  it('選んだものを 1m 単位で動かし、目標の半径は保つ', () => {
    setup([step('a', 100, 15), step('b')], { startAngleRad: 1, nextMapId: 'x' });
    expect(tutorial.moveSelectedTo(1, 1)).toBe(false);
    tutorial.selectStart();
    expect(tutorial.moveSelectedTo(30.6, 40.4)).toBe(true);
    expect(tutorial.getDetail()).toEqual({ kind: START, x: 31, y: 40, angleRad: 1, nextMapId: 'x' });
    tutorial.selectStep(0);
    tutorial.moveSelectedTo(50.6, 60.4);
    tutorial.selectStep(1);
    tutorial.moveSelectedTo(5, 6);
    expect(config().steps.map((s) => s.targetZone)).toEqual([
      { x: 51, y: 60, radius: 15 },
      { x: 5, y: 6, radius: 6 },
    ]);
    // 選んだステップが無くなっていれば動かさない
    setup([step('a', 100)]);
    expect([tutorial.moveSelectedTo(1, 1), tutorial.getDetail()]).toEqual([false, null]);
    tutorial.selectStep(0);
    tutorial.clearSelection();
    expect(tutorial.getDetail()).toBeNull();
  });
});
