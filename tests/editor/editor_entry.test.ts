// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import {
  mocks,
  PAGE,
  PRESS,
  IDS,
  saveDraft,
  broadcast,
  openEditor,
  el,
  press,
  enlargeBrush,
  nextFrame,
  drawn,
  query,
  mouse,
  key,
  shown,
  activeButtons,
} from '../helpers/app/editorEntryFixture';
import { gedge, gnode } from '../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../helpers/world/testMapProject';
describe('エディタの起動', () => {
  it('指定が無ければ、サンプルのマップを 2D で描き、表示の状態を URL に残す', async () => {
    await openEditor();
    expect(drawn()).toMatchObject({ ctx: 'ctx-2d', width: 800, height: 600, mode: '2d', camX: 550, camY: 500 });
    expect(drawn().project.nodes.map((n) => n.id)).toContain('shibuya_c');
    expect(el<HTMLCanvasElement>('canvas-2d').width).toBe(800);
    expect(query()).toEqual({ view: '2d', x: '550', y: '500', zoom: '0.8' });
    expect(window.location.hash).toBe('#frag');
    expect(window.location.pathname).toBe('/editor.html');
    expect(el('linter-list').children.length).toBeGreaterThan(0);
    expect(document.querySelectorAll('[data-place-biome]').length).toBe(drawn().project.spec.biomes.length);
  });

  it('URL の座標と拡大率を使い、拡大率は範囲に収める', async () => {
    await openEditor('?x=120&y=80&zoom=9');
    press(PRESS.chunkLayer);
    expect(drawn()).toMatchObject({ camX: 120, camY: 80, zoom: 4 });
    expect(query()).toEqual({ view: '2d', x: '120', y: '80', zoom: '4' });
  });

  it('URL のマップを開き、中央を映す。座標の指定があれば優先する', async () => {
    mocks.fetchMap.mockResolvedValue(createTestMapProject({ chunksX: 2, chunksY: 6 }));
    await openEditor('?map=shinjuku');
    expect(mocks.fetchMap.mock.calls).toEqual([['shinjuku']]);
    expect(drawn()).toMatchObject({ camX: 200, camY: 600 });
    expect(drawn().project.spec.id).toBe('test_map');
    expect(el<HTMLSelectElement>('preset-v3-select').value).toBe('shinjuku');
    expect(query()).toMatchObject({ map: 'shinjuku', x: '200', y: '600' });
  });

  it('URL のマップが開けなければ、サンプルのままにする', async () => {
    mocks.fetchMap.mockResolvedValue(404);
    await openEditor('?map=nowhere');
    expect(drawn().project.nodes.map((n) => n.id)).toContain('shibuya_c');
    expect(query()).not.toHaveProperty('map');
  });

  it('起動に失敗したら、理由をステータス欄と記録に出す', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    const failure = new Error('offline');
    mocks.fetchMap.mockRejectedValue(failure);
    document.body.innerHTML = PAGE;
    window.history.replaceState(null, '', '/editor.html?map=tokyo');
    vi.resetModules();
    await import('../../src/editor/main');
    await vi.waitFor(() => expect(logged).toHaveBeenCalledWith(failure));
    expect(el(IDS.info).textContent).toBe('エラー: Error: offline');
  });
});

describe('レイヤーとツール', () => {
  it.each([
    ['graph', ['toolbar-graph'], [IDS.left, IDS.leftGraph]],
    ['chunk', ['toolbar-chunk'], []],
    ['tile', ['toolbar-tile'], []],
    ['zone', ['toolbar-zone'], []],
    ['elevation', ['toolbar-elevation', 'tool-draw'], []],
    ['object', ['tool-draw'], [IDS.left, IDS.leftObject]],
  ])('%s レイヤーでは、専用の道具だけを出して選択ツールに戻す', async (layer, bars, panels) => {
    await openEditor();
    press('#tool-cut');
    press(`#layer-${layer}`);
    const all = ['graph', 'chunk', 'tile', 'zone', 'elevation'].map((k) => `toolbar-${k}`);
    expect(shown(...all, 'tool-draw')).toEqual(bars);
    expect(shown(IDS.left, IDS.leftGraph, IDS.leftObject)).toEqual(panels);
    expect(activeButtons()).toEqual([`layer-${layer}`, IDS.select]);
    expect(drawn().layerCtrl.selection.getActiveLayer()).toBe(layer);
    expect(drawn().subTool).toBe('select');
  });

  it('選択・ハサミ・描画のボタンで、使う道具を切り替える', async () => {
    await openEditor();
    for (const [id, tool] of [
      ['tool-cut', 'cut'],
      ['tool-draw', 'draw'],
      [IDS.select, 'select'],
    ]) {
      press(`#${id}`);
      expect(activeButtons().filter((b) => b.startsWith('tool-'))).toEqual([id]);
      window.dispatchEvent(new Event('resize'));
      expect(drawn()).toMatchObject({ subTool: tool, hoverTarget: null });
    }
  });

  it.each([
    ['road', '[data-connector="spline"]:not([data-place-as])', 'road', 'road', '描画方式: '],
    ['road', '[data-place-as="expressway"][data-connector="line"]', 'expressway', 'road', '高速道路・上段・描画方式: '],
    ['road', '[data-place-as="expressway_lower"]', 'expressway_lower', 'road', '高速道路・下段・描画方式: '],
    ['road', '[data-place-as="expressway_ramp"]', 'expressway_ramp', 'road', '高速道路の出入口・連絡路・描画方式: '],
    ['railway', '[data-place-as="station"]', 'station', 'railway', '駅・描画方式: '],
  ])('%s の配置で %s を選ぶと、その種類を描く状態になる', async (kind, item, edgeKind, lit, label) => {
    await openEditor();
    press(`[data-place-kind="${kind}"]`);
    expect(el('connector-menu').classList.contains('open')).toBe(true);
    press(`#connector-menu ${item}`);
    const ctrl = drawn().layerCtrl;
    expect(ctrl.selection.getGraphEdgeKind()).toBe(edgeKind);
    expect(ctrl.selection.getGraphConnectorType()).toBe(item.includes('spline') ? 'spline' : 'line');
    expect(el(IDS.graphLabel).textContent!.startsWith(label)).toBe(true);
    expect(el(IDS.graphLabel).textContent!.length).toBeGreaterThan(label.length);
    expect(activeButtons()).toEqual(['layer-graph', 'tool-draw', lit]);
    press(PRESS.select);
    expect(el(IDS.graphLabel).textContent).toBe('');
    expect(activeButtons()).toEqual(['layer-graph', IDS.select]);
  });

  it('チャンクは、選んだバイオームと塗り方で描く状態になる', async () => {
    await openEditor();
    press(PRESS.chunkLayer);
    press('[data-place-biome="bunkyo_hill"]');
    press('[data-chunk-mode="rect"]');
    const ctrl = drawn().layerCtrl;
    expect([ctrl.getActiveBiomeId(), ctrl.getChunkBrushMode(), drawn().subTool]).toEqual([
      'bunkyo_hill',
      'rect',
      'draw',
    ]);
    expect(activeButtons()).toEqual(['layer-chunk', 'tool-draw', 'bunkyo_hill']);
    expect(el(IDS.chunkLabel).textContent).toMatch(/^描画方式: ./);
    expect(el(IDS.tileLabel).textContent).toBe('');
    const button = document.querySelector<HTMLElement>('[data-place-biome="bunkyo_hill"]')!;
    expect(button.textContent).toBe('本郷・文京台地');
    expect(button.style.borderLeft).toContain('6px solid');
    expect(button.parentElement!.className).toBe('graph-place');
    press(PRESS.select);
    expect(el(IDS.chunkLabel).textContent).toBe('');
  });

  it('区画の役割は、選んだ役割と塗り方で描く状態になる', async () => {
    await openEditor();
    press('#layer-tile');
    press('[data-place-role="park"]');
    press('[data-tile-mode="circle"]');
    const ctrl = drawn().layerCtrl;
    expect([ctrl.getTileRole(), ctrl.getTileBrushMode(), drawn().subTool]).toEqual(['park', 'circle', 'draw']);
    expect(activeButtons()).toEqual(['layer-tile', 'tool-draw', 'park']);
    expect(el(IDS.tileLabel).textContent).toMatch(/^描画方式: ./);
    expect(el(IDS.chunkLabel).textContent).toBe('');
    press(PRESS.select);
    expect(el(IDS.tileLabel).textContent).toBe('');
  });

  it('開いたままの配置メニューは、レイヤーを替えると閉じる', async () => {
    await openEditor();
    for (const [place, menu, other] of [
      ['[data-place-kind="road"]', 'connector-menu', 'chunk'],
      ['[data-place-biome]', 'chunk-mode-menu', 'tile'],
      ['[data-place-role="park"]', 'tile-mode-menu', 'graph'],
    ]) {
      press(place);
      expect(el(menu).classList.contains('open')).toBe(true);
      // クリックの伝わりで閉じる処理と区別するため、伝わらないクリックを送る
      el(`layer-${other}`).dispatchEvent(new MouseEvent('click', { bubbles: false }) as Event);
      expect(el(menu).classList.contains('open')).toBe(false);
    }
  });

  it('区画の道具と配置物の種類を選ぶと、描く状態になる', async () => {
    await openEditor();
    press('#layer-zone');
    press('[data-zone-tool="landmark"]');
    expect(drawn().layerCtrl.selection.zones.getTool()).toBe('landmark');
    expect(activeButtons()).toEqual(['layer-zone', 'tool-draw', 'landmark']);
    press(PRESS.objectLayer);
    press('[data-obj-kind="crusher"]');
    expect(activeButtons()).toEqual(['layer-object', 'tool-draw']);
    mouse(el('canvas-2d'), 'mousedown', 400, 300);
    expect(drawn().project.objects?.at(-1)).toMatchObject({ kind: 'crusher', x: 550, y: 500 });
  });

  it('配置物をまとめて置くと、置いた数を知らせる', async () => {
    await openEditor();
    press(PRESS.objectLayer);
    press('#btn-bulk-place-objects');
    const placed = drawn().project.objects!.length;
    expect(placed).toBeGreaterThan(0);
    expect(el(IDS.info).textContent).toBe(`${placed} 件のオブジェクトを一括配置しました`);
  });
});

describe('標高ブラシと大きさの表示', () => {
  it('形・塗り方・向きを切り替え、表示も合わせる', async () => {
    await openEditor();
    press('#layer-elevation');
    const ctrl = drawn().layerCtrl;
    press('[data-elev-shape="rect"]');
    const cells = ctrl.selection.elevationBrush.getGridCells();
    expect(ctrl.selection.elevationBrush.getShape()).toBe('rect');
    expect(el(IDS.elevLabel).textContent).toBe(`範囲: ${cells}×${cells}セル (${cells * 25}m)`);
    press('[data-elev-shape="ellipse"]');
    expect(el(IDS.elevLabel).textContent).toBe(`半径: ${ctrl.selection.elevationBrush.getRadiusMeters()}m`);

    const fill = el('btn-elev-fill-mode');
    fill.click();
    expect([ctrl.selection.elevationBrush.getFillMode(), fill.dataset.fillMode, fill.textContent]).toEqual([
      'flat',
      'flat',
      '一括',
    ]);
    fill.click();
    expect([ctrl.selection.elevationBrush.getFillMode(), fill.dataset.fillMode, fill.textContent]).toEqual([
      'gradient',
      'gradient',
      'グラデーション',
    ]);

    const polarity = el('btn-elev-polarity');
    polarity.click();
    expect([polarity.dataset.polarity, polarity.textContent]).toEqual(['right', 'すり鉢型 (-)']);
    press(PRESS.draw);
    mouse(el('canvas-2d'), 'mousedown', 400, 300);
    expect(Math.min(...drawn().project.terrainCells.map((c) => c.z))).toBeLessThan(0);
    mouse(window, 'mouseup', 400, 300);
    polarity.click();
    expect([polarity.dataset.polarity, polarity.textContent]).toEqual(['left', '山型 (+)']);
  });

  it('Ctrl を押したホイールで大きさを変えると、レイヤーごとの表示が変わる', async () => {
    await openEditor();
    const canvas = el('canvas-2d');
    for (const [layer, label, text] of [
      ['chunk', 'chunk-radius-label', 'ペン半径: 2チャンク'],
      ['tile', 'tile-radius-label', 'ペン半径: 2ブロック'],
    ]) {
      press(`#layer-${layer}`);
      enlargeBrush(canvas);
      expect(el(label).textContent).toBe(text);
    }
    press('#layer-elevation');
    const before = drawn().layerCtrl.selection.elevationBrush.getRadiusMeters();
    enlargeBrush(canvas);
    const after = drawn().layerCtrl.selection.elevationBrush.getRadiusMeters();
    expect(after).toBeGreaterThan(before);
    expect(el(IDS.elevLabel).textContent).toBe(`半径: ${after}m`);
  });
});

describe('2D の編集操作', () => {
  /**
   * 選択ツールで、サンプルのマップの交差点を選ぶ
   */
  function selectCenter(): void {
    // 渋谷の交差点 (500, 500)。画面の中央は (550, 500)、拡大率は 0.8
    mouse(el('canvas-2d'), 'mousedown', 360, 300);
    mouse(window, 'mouseup', 360, 300);
    window.dispatchEvent(new Event('resize'));
  }

  it('カーソルの位置の座標とチャンクを表示し、描き直しは 1 フレームに 1 回にまとめる', async () => {
    await openEditor();
    press('#layer-graph');
    press(PRESS.draw);
    mocks.draw.mockClear();
    // 線の始点を決めてからのドラッグは、動くたびに描き直しを頼む
    mouse(el('canvas-2d'), 'mousedown', 200, 100);
    mouse(window, 'mousemove', 240, 140);
    mouse(window, 'mousemove', 400, 460);
    expect(el(IDS.coords).textContent).toBe('x: 550m, y: 700m | chunk: (2, 3)');
    expect(mocks.draw).not.toHaveBeenCalled();
    nextFrame();
    expect(mocks.draw).toHaveBeenCalledTimes(1);
  });

  it('2D を離れたら、待っていた描き直しはしない', async () => {
    await openEditor();
    el('canvas-2d').dispatchEvent(new WheelEvent('wheel', { deltaY: -1, cancelable: true }) as Event);
    press(PRESS.meta);
    mocks.draw.mockClear();
    nextFrame();
    expect(mocks.draw).not.toHaveBeenCalled();
  });

  it('交差点を選んでいればその種別を変え、選んでいなければ新しく置くものの種別にする', async () => {
    await openEditor();
    const select = el<HTMLSelectElement>('graph-node-override-select');
    /**
     * 種別を選ぶ
     * @param value 種別
     */
    const choose = (value: string): void => {
      select.value = value;
      select.dispatchEvent(new Event('change'));
    };
    choose('scramble');
    expect(drawn().layerCtrl.selection.getDefaultNodeOverride()).toBe('scramble');
    expect(el(IDS.info).textContent).toBe('新規交差点ノード種別: scramble');
    choose('');
    expect(drawn().layerCtrl.selection.getDefaultNodeOverride()).toBeUndefined();
    expect(el(IDS.info).textContent).toBe('新規交差点ノード種別: 通常交差点');
    choose('no_crosswalk');
    window.dispatchEvent(new Event('resize'));
    expect(select.value).toBe('no_crosswalk');

    selectCenter();
    expect(drawn().layerCtrl.selection.getSelectedItem()).toMatchObject({ kind: 'node', id: 'shibuya_c' });
    expect(select.value).toBe('');
    choose('scramble');
    expect(drawn().project.nodes.find((n) => n.id === 'shibuya_c')).toMatchObject({ override: 'scramble' });
    expect(select.value).toBe('scramble');
    expect(drawn().layerCtrl.selection.getDefaultNodeOverride()).toBe('no_crosswalk');
    expect(el('selection-detail').textContent).not.toContain('未選択');
  });

  it('Delete は 2D で選んでいるものだけを消し、入力欄では働かない', async () => {
    await openEditor();
    selectCenter();
    const count = drawn().project.nodes.length;
    /** @returns 残っている交差点の数 */
    const left = (): number => {
      window.dispatchEvent(new Event('resize'));
      return drawn().project.nodes.length;
    };
    for (const tag of ['input', 'textarea', 'select']) {
      const field = document.body.appendChild(document.createElement(tag));
      key('Delete', {}, field);
      expect(key('z', { ctrlKey: true }, field)).toBe(false);
    }
    key('Backspace');
    expect(left()).toBe(count);
    press(PRESS.meta);
    key('Delete');
    press(PRESS.edit2d);
    expect(left()).toBe(count);
    broadcast.mockClear();
    key('Delete');
    expect(left()).toBeLessThan(count);
    expect(broadcast).toHaveBeenCalledTimes(1);
    key('Delete');
    expect(broadcast).toHaveBeenCalledTimes(1);
  });

  it('ボタンとキーで、取り消しとやり直しをする', async () => {
    await openEditor();
    press(PRESS.objectLayer);
    press('#btn-bulk-place-objects');
    const placed = drawn().project.objects!.length;
    /** @returns 配置物の数 */
    const count = (): number => drawn().project.objects?.length ?? 0;
    press('#btn-undo');
    expect(count()).toBe(0);
    press('#btn-redo');
    expect(count()).toBe(placed);
    for (const [undo, redo] of [
      [
        { key: 'z', ctrlKey: true },
        { key: 'y', ctrlKey: true },
      ],
      [
        { key: 'Z', metaKey: true },
        { key: 'Y', metaKey: true },
      ],
      [
        { key: 'z', ctrlKey: true },
        { key: 'Z', ctrlKey: true, shiftKey: true },
      ],
      [
        { key: 'z', metaKey: true },
        { key: 'z', metaKey: true, shiftKey: true },
      ],
    ]) {
      expect(key(undo.key, undo)).toBe(true);
      expect(count()).toBe(0);
      expect(key(redo.key, redo)).toBe(true);
      expect(count()).toBe(placed);
    }
    broadcast.mockClear();
    for (const plain of ['z', 'y']) expect(key(plain)).toBe(false);
    expect(key('z', { shiftKey: true })).toBe(false);
    expect(key('x', { ctrlKey: true })).toBe(false);
    expect(key('x', { ctrlKey: true, shiftKey: true })).toBe(false);
    // やり直すものが無ければ、描き直しも送信もしない
    expect(key('y', { ctrlKey: true })).toBe(true);
    expect(broadcast).not.toHaveBeenCalled();
    expect(count()).toBe(placed);
  });

  it('編集すると、画面中央のチャンクを添えて別タブのプレビューへ送る（保存先があれば下書きも残す）', async () => {
    await openEditor('?x=450&y=250');
    press('#btn-undo');
    expect(broadcast).toHaveBeenLastCalledWith('map-preview-channel', 2, 1);
    expect(saveDraft).not.toHaveBeenCalled();
    vi.stubGlobal('indexedDB', {});
    press('#btn-undo');
    expect(saveDraft).toHaveBeenCalledTimes(1);
  });

  it('マップの外を映していても、送るチャンクは 0 を下回らない', async () => {
    await openEditor('?x=-450&y=-250');
    press('#btn-undo');
    expect(broadcast).toHaveBeenLastCalledWith('map-preview-channel', 0, 0);
  });

  it('静的検証の指摘を押すと、その場所を映して対象を選ぶ', async () => {
    mocks.fetchMap.mockResolvedValue(
      createTestMapProject({
        nodes: [gnode('a', 100, 100), gnode('b', 300, 100), gnode('alone', 620, 340)],
        edges: [gedge('r', 'a', 'b')],
      }),
    );
    await openEditor('?map=m');
    vi.advanceTimersByTime(300);
    press(PRESS.chunkLayer);
    press(PRESS.draw);
    const issue = [...document.querySelectorAll<HTMLElement>('.linter-item')].find((e) =>
      e.textContent!.includes('(620, 340)'),
    )!;
    issue.click();
    expect(drawn()).toMatchObject({ camX: 620, camY: 340, subTool: 'select' });
    expect(drawn().layerCtrl.selection.getActiveLayer()).toBe('graph');
    expect(drawn().layerCtrl.selection.getSelectedItem()).toMatchObject({ id: 'alone' });
  });
});
