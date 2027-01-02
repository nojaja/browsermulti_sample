// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { MapEdge } from '../../src/domain/schema/mapSchema';
import { bindPlaceMenu } from '../../src/editor/EditorButtonGroups';
import { EditorLayerController, type EdgeKind } from '../../src/editor/EditorLayerController';
import { EDGE_KIND_COLORS, edgePlaceKind, editorEdgeKind } from '../../src/editor/layers/LayerTypes';
import { MapEditorStore } from '../../src/editor/MapEditorStore';
import { renderSelectionDetail } from '../../src/editor/SelectionDetailPanel';
import { bindDuringTest } from '../helpers/app/documentListeners';
import { gedge, gnode } from '../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../helpers/world/testMapProject';

/**
 * 東西の一般道 1 本と、それに直交する高速道路 1 本のマップを開く
 * @returns 保管と操作
 */
function open() {
  const deck = { elevationMode: 'viaduct', roadClass: 'expressway', deckProfile: 'smooth' } as const;
  const store = new MapEditorStore(
    createTestMapProject({
      chunksX: 3,
      chunksY: 3,
      nodes: [gnode('a', 100, 300), gnode('b', 500, 300), gnode('c', 300, 50), gnode('d', 300, 250)],
      edges: [gedge('street', 'a', 'b'), gedge('deck', 'c', 'd', deck)],
    }),
  );
  return { store, ctrl: new EditorLayerController(store) };
}

/**
 * 線を描く
 * @param kind 線の種類
 * @param line 始点と終点
 * @returns 保管と、描いた線
 */
function draw(kind: EdgeKind, line: [number, number, number, number]) {
  const { store, ctrl } = open();
  ctrl.selection.setGraphEdgeKind(kind);
  const created = ctrl.selection.dragCreateEdge(...line) as MapEdge;
  const { edges } = store.getProject();
  return { store, edges, edge: edges.find((e) => e.id === created.id) as MapEdge };
}

describe('高速道路のコネクタ', () => {
  it('道路配置のメニューから、高速道路と出入口を直線・曲線で選べる', () => {
    const html = readFileSync('editor.html', 'utf8');
    const page = new DOMParser().parseFromString(html, 'text/html');
    const menu = page.getElementById('connector-menu') as HTMLElement;
    const place = page.querySelector('[data-place-kind="road"]') as HTMLElement;
    document.body.append(place, menu);
    const chosen = vi.fn();
    bindDuringTest(() => bindPlaceMenu('data-place-kind', menu, 'data-connector', chosen));
    place.click();
    const buttons = [...menu.querySelectorAll<HTMLButtonElement>('[data-only-for="road"]')];
    expect(buttons.every((b) => b.style.display !== 'none')).toBe(true);
    for (const b of buttons) b.click();
    expect(chosen.mock.calls).toEqual([
      ['expressway', 'line'],
      ['expressway', 'spline'],
      ['expressway_lower', 'line'],
      ['expressway_lower', 'spline'],
      ['expressway_ramp', 'line'],
      ['expressway_ramp', 'spline'],
    ]);
    expect(['expressway', 'expressway_ramp', 'station', 'river'].map((k) => edgePlaceKind(k as EdgeKind))).toEqual([
      'road',
      'road',
      'railway',
      'river',
    ]);
  });

  it('一般道は青、高速道路は緑の線で表す', () => {
    const { road, expressway, expressway_lower, expressway_ramp } = EDGE_KIND_COLORS;
    expect([road, expressway, expressway_lower, expressway_ramp]).toEqual(['#06b6d4', ...Array(3).fill('#39966F')]);
  });

  it.each([
    ['expressway', 20],
    ['expressway_lower', 10],
  ] as const)('%s は高さ %d m の一方通行 2 車線で作り、下の一般道にはつながない', (kind, height) => {
    const { edge, edges, store } = draw(kind, [200, 300, 200, 500]);
    expect(edge).toMatchObject({
      kind: 'road',
      roadClass: 'expressway',
      roadProfile: 'R1_2L',
      onewayDirection: 'forward',
      elevationMode: 'viaduct',
      viaductHeightMeters: height,
      deckProfile: 'smooth',
    });
    expect(edges).toHaveLength(3);
    expect(editorEdgeKind(edge)).toBe(kind);
    store.undo();
    expect(store.getProject().edges).toHaveLength(2);
  });

  it('同じ段の高速道路だけにつながり、違う段とは交差しても接続点を作らない', () => {
    expect(draw('expressway_lower', [300, 250, 500, 200]).edge.from).toBe('d');
    expect(draw('expressway_lower', [300, 150, 500, 150]).edges).toHaveLength(4);
    expect(draw('expressway', [300, 250, 500, 200]).edge.from).not.toBe('d');
    expect(draw('expressway', [200, 150, 500, 150]).edges).toHaveLength(3);
  });

  it('出入口は取付道路で作り、高速道路と一般道の両方につながる', () => {
    const { edge, edges } = draw('expressway_ramp', [300, 250, 400, 300]);
    expect(edge).toMatchObject({
      roadClass: 'expressway',
      roadProfile: 'R1_2L',
      onewayDirection: 'forward',
      elevationMode: 'ramp',
      from: 'd',
    });
    expect(edge.deckProfile).toBeUndefined();
    expect(edges.filter((e) => e.elevationMode === 'ground')).toHaveLength(2);
    expect(editorEdgeKind(edge)).toBe('expressway_ramp');
  });

  it('一般道は、高速道路の本線をつなぐ相手にしない', () => {
    const { edge, edges } = draw('road', [300, 150, 500, 150]);
    expect(edges).toHaveLength(3);
    expect(edge.roadClass).toBeUndefined();
  });
});

describe('高速道路の編集', () => {
  it('一般道との切り替え・縦断・出入口の名前を変え、元に戻せる', () => {
    const { store, ctrl } = open();
    /**
     * 線の今の内容
     * @param id 線の ID
     * @returns 線
     */
    const edge = (id: string) => store.getProject().edges.find((e) => e.id === id);
    ctrl.selection.selectGraphItemById({ kind: 'edge', id: 'deck' });
    ctrl.selection.updateSelectedEdge({ deckProfile: 'follow' });
    expect(edge('deck')?.deckProfile).toBeUndefined();
    ctrl.selection.updateSelectedEdge({ deckProfile: 'smooth', interchangeName: '試験' });
    expect(edge('deck')).toMatchObject({ deckProfile: 'smooth', interchangeName: '試験', roadClass: 'expressway' });
    ctrl.selection.updateSelectedEdge({ interchangeName: ' 飯倉 ' });
    expect(edge('deck')?.interchangeName).toBe('飯倉');
    ctrl.selection.updateSelectedEdge({ interchangeName: '  ' });
    expect(edge('deck')?.interchangeName).toBeUndefined();
    ctrl.selection.updateSelectedEdge({ roadClass: 'street' });
    expect(edge('deck')?.roadClass).toBeUndefined();
    store.undo();
    expect(edge('deck')?.roadClass).toBe('expressway');
  });

  it('右パネルに、線に合う欄だけを出す', () => {
    const { store, ctrl } = open();
    const panel = document.createElement('div');
    /**
     * 線を選んで右パネルを描き直す
     * @param id 線の ID
     * @returns 道路の種類・縦断・出入口の名前・進行方向の欄の値（欄が無ければ undefined）
     */
    const show = (id: string) => {
      ctrl.selection.selectGraphItemById({ kind: 'edge', id });
      renderSelectionDetail(panel, ctrl.selection.getSelectedItem(), ctrl, vi.fn(), []);
      return ['road-class', 'deck-profile', 'interchange-name', 'oneway'].map(
        (n) => panel.querySelector<HTMLInputElement>(`#detail-edge-${n}`)?.value,
      );
    };
    expect(show('street')).toEqual(['street', undefined, undefined, undefined]);
    expect(show('deck')).toEqual(['expressway', 'smooth', undefined, undefined]);
    ctrl.selection.updateSelectedEdge({ elevationMode: 'ramp', interchangeName: '"<試験>' });
    expect(show('deck')).toEqual(['expressway', undefined, '"<試験>', undefined]);
    ctrl.selection.updateSelectedEdge({ roadProfile: 'R1_2L', onewayDirection: 'backward' });
    expect(show('deck')[3]).toBe('backward');
    const input = panel.querySelector('#detail-edge-interchange-name') as HTMLInputElement;
    input.value = '飯倉';
    input.dispatchEvent(new Event('change'));
    expect(store.getProject().edges.find((e) => e.id === 'deck')?.interchangeName).toBe('飯倉');
  });

  it('防音壁と照明柱を、付けられる線だけで切り替え、なしに戻すと項目を消す', () => {
    const { store, ctrl } = open();
    const panel = document.createElement('div');
    /**
     * 線を選び、2 つの欄を取り出す
     * @param id 線の ID
     * @returns 防音壁・照明柱の欄（無ければ null）
     */
    const fields = (id: string) => {
      ctrl.selection.selectGraphItemById({ kind: 'edge', id });
      renderSelectionDetail(panel, ctrl.selection.getSelectedItem(), ctrl, vi.fn(), []);
      return ['sound-wall', 'deck-lights'].map((n) => panel.querySelector<HTMLSelectElement>(`#detail-edge-${n}`));
    };
    /**
     * 欄の値を変える
     * @param index 何番目の欄か
     * @param value 値
     * @returns 変えた後の線
     */
    const choose = (index: number, value: string) => {
      const field = fields('deck')[index] as HTMLSelectElement;
      field.value = value;
      field.dispatchEvent(new Event('change'));
      return store.getProject().edges.find((e) => e.id === 'deck');
    };
    expect(fields('street')).toEqual([null, null]);
    expect(choose(0, 'on')).toMatchObject({ soundWall: true });
    expect(choose(1, 'on')).toMatchObject({ soundWall: true, deckLights: true });
    expect(fields('deck').map((f) => f?.value)).toEqual(['on', 'on']);
    expect(choose(0, 'off')?.soundWall).toBeUndefined();
    store.undo();
    expect(store.getProject().edges.find((e) => e.id === 'deck')?.soundWall).toBe(true);
    ctrl.selection.updateSelectedEdge({ elevationMode: 'ramp' });
    expect(fields('deck').map((f) => f !== null)).toEqual([false, true]);
    expect(choose(1, 'off')?.deckLights).toBeUndefined();
  });
});
