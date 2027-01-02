// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { attachEditor2DInput, type ElevationPolarity, flipPolarity } from '../../src/editor/Editor2DInput';
import type { EditorDragMode } from '../../src/editor/Editor2DRenderer';
import type { EditorLayerController } from '../../src/editor/EditorLayerController';
import { clampEditorZoom, createEditorViewState, type EditorViewState } from '../../src/editor/EditorViewState';

/** レイヤー操作の代わりに返す値 */
interface CtrlValues {
  layer: string;
  brush: string;
  /** 押した位置に選べる要素があるか */
  hit: boolean;
  /** 近くの既存の線 */
  near: { kind: string; id: string; x: number; y: number } | null;
  /** 移動中の接続先 */
  connect: { kind: string; id: string; x: number; y: number } | null;
}

const RENDER = 'render()';
const REFRESH = 'refresh()';
const COMMIT = 'commitDrag()';
const BEGIN = 'beginDrag()';

/** 編集操作と画面への通知を起きた順に記録した文 */
let log: string[];
let values: CtrlValues;
let state: EditorViewState;
let canvas: HTMLCanvasElement;
let polarity: ElevationPolarity;
/** 前のテストの受け取りを止める */
let detach: AbortController | undefined;

/**
 * 呼び出しを記録し、決めた値を返す関数を作る
 * @param name 名前
 * @param result 返す値
 * @returns 記録する関数
 */
function logged(name: string, result: () => unknown = vi.fn()): (...args: unknown[]) => unknown {
  return vi.fn((...args: unknown[]) => {
    const texts = args.map((a) => (typeof a === 'number' ? Number(a.toFixed(3)) : a));
    log.push(`${name}(${texts.join(',')})`);
    return result();
  });
}

beforeEach(() => {
  log = [];
  values = { layer: 'graph', brush: 'pen', hit: false, near: null, connect: null };
  polarity = 'left';
  // 画面 (110, 220) がワールド (0, 0)、1m = 2px
  state = Object.assign(createEditorViewState(), { camX: 0, camY: 0, zoom: 2 });
  canvas = document.createElement('canvas');
  canvas.width = 200;
  canvas.height = 400;
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({ left: 10, top: 20 } as DOMRect);
  const edits = (
    'beginDrag commitDrag updateSelectDrag applyElevationBrush placeObject dragCreateEdge ' +
    'selectAtWorld selectChunkRange selectTileRange selectElevationRange ' +
    'floodFillChunk paintChunkCell paintChunkRect paintChunkCircle adjustChunkBrushRadius ' +
    'floodFillTile paintTileCell paintTileRect paintTileCircle adjustTileBrushRadius'
  ).split(' ');
  const actions = {
    ...Object.fromEntries(edits.map((name) => [name, logged(name)])),
    elevationBrush: { adjustSize: logged('elevationBrush.adjustSize') },
    getActiveLayer: vi.fn(() => values.layer),
    getChunkBrushMode: vi.fn(() => (values.layer === 'chunk' ? values.brush : 'none')),
    getTileBrushMode: vi.fn(() => (values.layer === 'tile' ? values.brush : 'none')),
    beginSelectDrag: logged(
      'beginSelectDrag',
      vi.fn(() => values.hit),
    ),
    findGraphHoverTarget: vi.fn((_x: number, _y: number, r: number) => {
      expect(r).toBe(18 / state.zoom);
      return values.near;
    }),
    getDragConnectTarget: vi.fn(() => values.connect),
    findCutTarget: vi.fn(() => values.near),
    cutEdgeAt: logged(
      'cutEdgeAt',
      vi.fn(() => values.near !== null),
    ),
  };
  const ctrl = { ...actions, selection: actions } as unknown as EditorLayerController;
  detach?.abort();
  detach = new AbortController();
  const { signal } = detach;
  const listen = window.addEventListener.bind(window);
  const spy = vi
    .spyOn(window, 'addEventListener')
    .mockImplementation(((type: string, fn: EventListener) => listen(type, fn, { signal })) as never);
  attachEditor2DInput(canvas, state, ctrl, {
    render: logged('render'),
    refresh: logged('refresh'),
    syncUrl: logged('syncUrl'),
    showCoords: vi.fn(),
    showNotice: vi.fn(),
    showBrushSize: logged('showBrushSize'),
    elevationPolarity: vi.fn(() => polarity),
  });
  spy.mockRestore();
});

/**
 * マウス操作を送る
 * @param type 種類
 * @param wx ワールド X（視点を動かす前の座標）
 * @param wy ワールド Y
 * @param init ボタン・修飾キー
 * @returns 送ったイベント
 */
function mouse(type: 'mousedown' | 'mousemove' | 'mouseup', wx: number, wy: number, init: MouseEventInit = {}) {
  const at = { clientX: wx * 2 + 110, clientY: wy * 2 + 220 };
  const e = new MouseEvent(type, { bubbles: true, cancelable: true, ...at, ...init });
  (type === 'mousedown' ? canvas : window).dispatchEvent(e);
  return e;
}

/**
 * 押して動かして離す
 * @param from 始点
 * @param to 終点
 * @param init ボタン・修飾キー
 * @returns 起きた操作
 */
function drag(from: [number, number], to: [number, number], init: MouseEventInit = {}): string[] {
  mouse('mousedown', ...from, init);
  mouse('mousemove', ...to, init);
  mouse('mouseup', ...to, init);
  return log;
}

describe('視点の移動と拡大', () => {
  it('起動直後は、選択ツールで何もつかんでいない', () => {
    const origin = { x: 0, y: 0 };
    expect(createEditorViewState()).toMatchObject({
      mode: '2d',
      subTool: 'select',
      dragMode: 'none',
      hoverTarget: null,
      dragStartWorld: origin,
      dragCurrWorld: origin,
    });
  });

  it.each([
    ['右ボタン', { button: 2 }],
    ['中ボタン', { button: 1 }],
    ['Shift', { shiftKey: true }],
  ])('%sのドラッグで、つかんだ場所がカーソルに付いてくる', (_, init) => {
    state.subTool = 'draw';
    Object.assign(state, { camX: 5, camY: 7 });
    const down = mouse('mousedown', 10, 20, init);
    expect(down.defaultPrevented).toBe(true);
    expect(state.dragMode).toBe('pan');
    mouse('mousemove', 13, 16, init);
    expect([state.camX, state.camY]).toEqual([2, 11]);
    mouse('mouseup', 13, 16, init);
    expect(state.dragMode).toBe('none');
    expect(log).toEqual([RENDER, 'syncUrl(true)']);
  });

  it('選択ツールで何も無い所を押したときも視点を動かす', () => {
    expect(mouse('mousedown', 10, 20).defaultPrevented).toBe(false);
    expect(log).toEqual(['beginSelectDrag(10,20,9)', RENDER]);
    expect(state.dragMode).toBe('pan');
  });

  it('ホイールの向きで拡大・縮小し、0.15〜4 倍に収める', () => {
    const e = new WheelEvent('wheel', { deltaY: -1, cancelable: true });
    canvas.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    expect(state.zoom).toBeCloseTo(2.3, 9);
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: 1 }));
    expect(state.zoom).toBeCloseTo(2.001, 9);
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: 0 }));
    expect(state.zoom).toBeCloseTo(1.74087, 9);
    expect(log.slice(0, 2)).toEqual(['syncUrl()', RENDER]);
    expect([clampEditorZoom(9), clampEditorZoom(0.01), clampEditorZoom(1)]).toEqual([4, 0.15, 1]);
  });

  it.each([
    ['chunk', ['adjustChunkBrushRadius(1)', 'showBrushSize(chunk)', RENDER]],
    ['tile', ['adjustTileBrushRadius(1)', 'showBrushSize(tile)', RENDER]],
    ['elevation', ['elevationBrush.adjustSize(1)', 'showBrushSize(elevation)', RENDER]],
    ['graph', [RENDER]],
  ])('Ctrl を押したホイールでは、%s のブラシの大きさを変える', (layer, expected) => {
    values.layer = layer;
    canvas.dispatchEvent(Object.assign(new WheelEvent('wheel', { deltaY: -1 }), { ctrlKey: true }));
    expect(log).toEqual(expected);
    expect(state.zoom).toBe(2);
  });

  it('右クリックのメニューは出さない', () => {
    const e = new MouseEvent('contextmenu', { cancelable: true });
    canvas.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
  });
});

describe('選択ツール', () => {
  it('当たった要素をドラッグで動かし、離したら確定して接続先の表示を消す', () => {
    values.hit = true;
    values.connect = { kind: 'node', id: 'n', x: 1, y: 2 };
    mouse('mousedown', 10, 20);
    expect(state.dragMode).toBe('move_selected');
    mouse('mousemove', 12, 25);
    expect(state.hoverTarget).toBe(values.connect);
    mouse('mouseup', 12, 25);
    expect(state.hoverTarget).toBeNull();
    expect(log.slice(2)).toEqual(['updateSelectDrag(12,25)', RENDER, COMMIT, REFRESH]);
  });

  it.each([
    ['chunk', [16, 28], 'selectChunkRange(10,20,16,28)'],
    ['tile', [16, 28], 'selectTileRange(10,20,16,28)'],
    ['elevation', [16, 28], 'selectElevationRange(10,20,16,28)'],
    ['chunk', [16, 20], 'selectChunkRange(10,20,16,20)'],
    ['tile', [13, 24], 'selectAtWorld(13,24,9)'],
    ['tile', [10, 14.5], 'selectAtWorld(10,14.5,9)'],
    ['tile', [4.5, 20], 'selectAtWorld(4.5,20,9)'],
  ] as Array<[string, [number, number], string]>)('%s では %j までの範囲か 1 マスを選ぶ', (layer, to, expected) => {
    values.layer = layer;
    expect(drag([10, 20], to)).toEqual([RENDER, RENDER, expected, RENDER]);
  });
});

describe('配置と塗り', () => {
  beforeEach(() => {
    state.subTool = 'draw';
  });

  it('線は、8m を超えて動かしたときだけ確定する', () => {
    expect(drag([10, 20], [18, 20])).toEqual([RENDER]);
    expect(drag([10, 20], [10, 28.5]).slice(1)).toEqual([RENDER, 'dragCreateEdge(10,20,10,28.5,9)', REFRESH]);
  });

  it('既存の線に当たっていれば、その接続位置から接続位置まで引く', () => {
    values.near = { kind: 'edge', id: 'a', x: 11, y: 22 };
    mouse('mousedown', 10, 20);
    expect(state.dragStartWorld).toEqual({ x: 11, y: 22 });
    values.near = { kind: 'node', id: 'b', x: 41, y: 52 };
    mouse('mousemove', 40, 50);
    mouse('mouseup', 40, 50);
    expect(log).toEqual([RENDER, 'dragCreateEdge(11,22,41,52,9)', REFRESH]);
  });

  it.each([
    ['chunk', 'fill', ['floodFillChunk(2,-1)', REFRESH, RENDER]],
    ['chunk', 'pen', [BEGIN, 'paintChunkCell(2,-1)', RENDER, 'paintChunkCell(3,0)', RENDER, COMMIT, REFRESH]],
    ['chunk', 'rect', [RENDER, 'paintChunkRect(2,-1,3,0)', REFRESH]],
    ['chunk', 'circle', [RENDER, 'paintChunkCircle(410,-20,300)', REFRESH]],
    ['tile', 'fill', ['floodFillTile(41,-2)', REFRESH, RENDER]],
    ['tile', 'pen', [BEGIN, 'paintTileCell(41,-2)', RENDER, 'paintTileCell(65,16)', RENDER, COMMIT, REFRESH]],
    ['tile', 'rect', [RENDER, 'paintTileRect(41,-2,65,16)', REFRESH]],
    ['tile', 'circle', [RENDER, 'paintTileCircle(410,-20,300)', REFRESH]],
  ])('%s を %s で塗る', (layer, brush, expected) => {
    Object.assign(values, { layer, brush });
    expect(drag([410, -20], [650, 160])).toEqual(expected);
  });

  it.each([
    ['left', false, 'left'],
    ['left', true, 'right'],
    ['right', false, 'right'],
    ['right', true, 'left'],
  ] as Array<[ElevationPolarity, boolean, ElevationPolarity]>)(
    '標高ブラシ（極性 %s、Alt %s）は、ドラッグの間ずっと %s で当てる',
    (now, altKey, used) => {
      polarity = now;
      values.layer = 'elevation';
      expect(drag([10, 20], [12, 25], { altKey })).toEqual([
        BEGIN,
        `applyElevationBrush(10,20,${used})`,
        REFRESH,
        `applyElevationBrush(12,25,${used})`,
        RENDER,
        COMMIT,
        REFRESH,
      ]);
      expect(flipPolarity(used)).not.toBe(used);
    },
  );

  it('配置物は押した位置に置き、ドラッグは始めない', () => {
    values.layer = 'object';
    expect(drag([10, 20], [12, 25])).toEqual(['placeObject(10,20)', REFRESH]);
  });
});

describe('ボタンを押していないときの移動', () => {
  it('カーソル位置を覚え、ブラシの範囲を重ねるツールでは描き直す', () => {
    mouse('mousemove', 30, 40);
    expect([state.hoverWx, state.hoverWy, state.dragCurrWorld]).toEqual([30, 40, { x: 30, y: 40 }]);
    const redraws = (['graph', 'chunk', 'tile', 'elevation', 'object'] as const).map((layer) => {
      values.layer = layer;
      return (['draw', 'select'] as const).map((tool) => {
        log = [];
        state.subTool = tool;
        mouse('mousemove', 30, 40);
        return log.length;
      });
    });
    expect(redraws).toEqual([
      [0, 0],
      [1, 0],
      [1, 0],
      [1, 0],
      [0, 0],
    ]);
  });

  it('接続候補が変わったときだけ描き直す', () => {
    state.subTool = 'draw';
    const steps: Array<[CtrlValues['near'], number]> = [
      [null, 0],
      [{ kind: 'node', id: 'a', x: 0, y: 0 }, 1],
      [{ kind: 'node', id: 'a', x: 1, y: 0 }, 0],
      [{ kind: 'edge', id: 'a', x: 1, y: 0 }, 1],
      [{ kind: 'edge', id: 'b', x: 1, y: 0 }, 1],
      [null, 1],
    ];
    for (const [near, redraws] of steps) {
      log = [];
      values.near = near;
      mouse('mousemove', 1, 1);
      expect(state.hoverTarget).toBe(near);
      expect(log).toHaveLength(redraws);
    }
  });

  it.each([
    ['選択ツール', 'select', 'graph', 'none'],
    ['ほかのレイヤー', 'draw', 'object', 'none'],
    ['視点の移動中', 'draw', 'graph', 'pan'],
  ] as Array<[string, 'select' | 'draw', string, EditorDragMode]>)(
    '%sでは接続候補を探さない',
    (_, subTool, layer, dragMode) => {
      Object.assign(state, { subTool, dragMode });
      Object.assign(values, { layer, near: { kind: 'node', id: 'a', x: 0, y: 0 } });
      mouse('mousemove', 1, 1);
      expect(state.hoverTarget).toBeNull();
    },
  );

  it('2D 以外の画面では、移動にもボタンを離す操作にも反応しない', () => {
    Object.assign(state, { mode: '3d', dragMode: 'pan' });
    mouse('mousemove', 30, 40);
    mouse('mouseup', 30, 40);
    expect([state.hoverWx, state.dragMode, log]).toEqual([550, 'pan', []]);
  });
});

describe('ハサミ', () => {
  it('線の上では切る位置の印を動かし、押すとその位置で切る', () => {
    state.subTool = 'cut';
    mouse('mousemove', 5, 5);
    expect([state.hoverTarget, log]).toEqual([null, []]);
    values.near = { kind: 'edge', id: 'e', x: 10, y: 0 };
    mouse('mousemove', 10, 1);
    values.near = { kind: 'edge', id: 'e', x: 20, y: 0 };
    mouse('mousemove', 20, 1);
    expect(state.hoverTarget).toMatchObject({ x: 20 });
    expect(log).toEqual([RENDER, RENDER]);
    mouse('mousedown', 20, 1);
    mouse('mouseup', 20, 1);
    expect(log.slice(2)).toEqual(['cutEdgeAt(20,1,9)', REFRESH]);
    expect([state.hoverTarget, state.dragMode]).toEqual([null, 'none']);
  });
});
