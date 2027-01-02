// @vitest-environment happy-dom
/**
 * 区画レイヤーの編集（区画・目印の建物の配置、移動、大きさの変更、設定。roppongi_plateau_map §7）
 */
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildProceduralEnvironment } from '../../src/domain/placement/proceduralStructures';
import { cellsPolygon, polygonCells } from '../../src/domain/placement/zoneTiles';
import type { MapProject, ZoningArea } from '../../src/domain/schema/mapSchema';
import { attachEditor2DInput } from '../../src/editor/Editor2DInput';
import { drawEditor2D } from '../../src/editor/Editor2DRenderer';
import { EditorLayerController } from '../../src/editor/EditorLayerController';
import { createEditorViewState } from '../../src/editor/EditorViewState';
import { EDITOR_LAYERS } from '../../src/editor/layers/LayerTypes';
import { type ZoneDetail, zoneCorners } from '../../src/editor/layers/ZoneEditing';
import { MapEditorStore } from '../../src/editor/MapEditorStore';
import { renderSelectionDetail } from '../../src/editor/SelectionDetailPanel';
import { drawZones } from '../../src/editor/ZoneRenderer';
import { installRecordingCanvas2d } from '../helpers/rendering/recordingCanvas2d';
import { gedge, gnode } from '../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../helpers/world/testMapProject';

/** マップ全体を覆う区画 */
const BASE: ZoningArea = {
  id: 'base',
  priority: 1,
  biome: 'test_biome',
  archetype: 'residential',
  heightMultiplier: 1.5,
  density: 0.4,
  seed: 7,
  streetscape: 'hillside',
  polygon: [
    [0, 0],
    [400, 0],
    [400, 400],
    [0, 400],
  ],
};

let store: MapEditorStore;
let ctrl: EditorLayerController;

beforeEach(() => {
  store = new MapEditorStore({
    ...createTestMapProject({
      chunksX: 2,
      chunksY: 2,
      nodes: [gnode('a', 0, 300), gnode('b', 400, 300)],
      edges: [gedge('street', 'a', 'b')],
    }),
    tileRoles: undefined,
    zoningAreas: [BASE],
  });
  ctrl = new EditorLayerController(store);
  ctrl.selection.setActiveLayer('zone');
});

/**
 * 区画を取り出す
 * @param id 区画の ID
 * @returns 区画
 */
const zone = (id = 'zone_1') => store.getProject().zoningAreas.find((z) => z.id === id) as ZoningArea;

/**
 * 選択中の区画の内容
 * @returns 内容
 */
const detail = () => ctrl.selection.getSelectedItem() as ZoneDetail;

/**
 * 道具で矩形を描く
 * @param tool 道具
 * @param rect 始点と終点
 * @returns できなかった理由
 */
function paint(tool: 'area' | 'landmark' | 'add' | 'remove', rect: [number, number, number, number]): string | null {
  ctrl.selection.zones.setTool(tool);
  return ctrl.selection.zones.applyRect(...rect);
}

/**
 * 選択ツールでドラッグする
 * @param from 押した位置
 * @param to 離した位置
 * @returns 履歴に積んだか
 */
function drag(from: [number, number], to: [number, number]): boolean {
  ctrl.selection.beginSelectDrag(...from, 6);
  ctrl.selection.updateSelectDrag(...to);
  return ctrl.selection.commitDrag();
}

/**
 * 外形を囲む範囲
 * @param area 区画
 * @returns 左・上・右・下
 */
function box(area: ZoningArea): number[] {
  const { polygon } = area;
  const [xs, ys] = [polygon.map((p) => p[0]), polygon.map((p) => p[1])];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

describe('区画の外形とタイル', () => {
  it('凹んだ形のタイルは外形にして戻しても同じで、離れた形・穴のある形・空は外形にしない', () => {
    const lShape: Array<[number, number]> = [
      [2, 1],
      [2, 2],
      [3, 2],
    ];
    expect(polygonCells(cellsPolygon(lShape) ?? [])).toEqual(lShape);
    const ring = polygonCells([
      [0, 0],
      [30, 0],
      [30, 30],
      [0, 30],
    ]).filter(([x, y]) => x !== 1 || y !== 1);
    expect(ring).toHaveLength(8);
    for (const cells of [ring, [...lShape, [9, 9] as [number, number]], []])
      expect(cellsPolygon(cells)).toBeUndefined();
  });
});

describe('区画の配置', () => {
  it('ドラッグした範囲をタイルにそろえ、下の区画の設定を引き継いで上に置く', () => {
    expect(paint('area', [68, 41, 33, 22])).toBeNull();
    expect(box(zone())).toEqual([30, 20, 70, 50]);
    expect(zone()).toEqual({ ...BASE, id: 'zone_1', priority: 10, polygon: zone().polygon });
    expect(detail()).toMatchObject({ kind: 'zone', id: 'zone_1', tiles: 12, isLandmark: false });
    paint('area', [-50, 390, 15, 999]);
    expect(box(zone('zone_2'))).toEqual([0, 390, 20, 400]);
    expect(zone('zone_2').priority).toBe(11);
  });

  it('区画の無い所では、チャンクのバイオームと既定値を使う', () => {
    store.applyTransient((p) => ({ ...p, zoningAreas: [], chunkBiomes: { '1,0': 'uptown' } }));
    paint('area', [250, 50, 260, 60]);
    expect(zone()).toMatchObject({ biome: 'uptown', archetype: 'commercial', heightMultiplier: 1, density: 0.6 });
    expect(zone()).not.toHaveProperty('streetscape');
  });

  it('目印の建物は、その場で 1 棟だけ建ち、建物の広さを詳細に出す', () => {
    paint('landmark', [40, 40, 129, 109]);
    expect(zone()).toMatchObject({ mergeDensity: 1, buildingDesign: 'mega_tower', archetype: 'office' });
    /**
     * 敷地の中の建物
     * @param p マップ
     * @returns 建物
     */
    const inside = (p: MapProject) =>
      buildProceduralEnvironment(p).buildings.filter((b) => b.x > 40 && b.x < 130 && b.y > 40 && b.y < 110);
    expect(inside(store.getProject())).toHaveLength(1);
    const { footprint = 0 } = detail();
    expect(footprint).toBeGreaterThan(4000);
    expect(footprint).toBeLessThanOrEqual(6300);
    const [outline] = ctrl.selection.zones.landmarkOutlines();
    expect(outline.id).toBe('zone_1');
    expect(box({ ...BASE, polygon: outline.outline ?? [] })[0]).toBeGreaterThanOrEqual(40);
  });

  it('道路の上だけの敷地は、建たないことを示す', () => {
    paint('landmark', [100, 295, 150, 304]);
    expect(detail().footprint).toBe(0);
    expect(ctrl.selection.zones.landmarkOutlines()).toEqual([{ id: 'zone_1' }]);
  });
});

describe('区画の形の変更', () => {
  beforeEach(() => {
    paint('area', [100, 100, 139, 129]);
  });

  it('タイルを加え、取り除ける', () => {
    expect(paint('add', [140, 120, 159, 129])).toBeNull();
    expect(detail().tiles).toBe(14);
    expect(paint('remove', [100, 100, 119, 109])).toBeNull();
    expect(detail().tiles).toBe(12);
    expect(polygonCells(zone().polygon)).not.toContainEqual([10, 10]);
  });

  it.each([
    ['離れたタイルを加える', 'add', [200, 200, 209, 209], /離れた形/],
    ['真ん中に穴をあける', 'remove', [110, 110, 119, 119], /穴/],
    ['すべて取り除く', 'remove', [0, 0, 399, 399], /すべて/],
  ] as const)('%sことはできず、理由を返して形を変えない', (_label, tool, rect, reason) => {
    const before = store.getProject();
    expect(paint(tool, [...rect])).toMatch(reason);
    expect(store.getProject()).toBe(before);
  });

  it('区画を選んでいなければ、選ぶように知らせる', () => {
    ctrl.selection.zones.remove();
    expect(paint('add', [0, 0, 5, 5])).toMatch(/選んで/);
  });

  it('つかんでタイル単位で動かし、マップの外へは出さず、1 回で元に戻る', () => {
    expect(drag([120, 115], [147, 111])).toBe(true);
    expect(box(zone())).toEqual([130, 100, 170, 130]);
    drag([150, 115], [900, -900]);
    expect(box(zone())).toEqual([360, 0, 400, 30]);
    store.undo();
    expect(box(zone())).toEqual([130, 100, 170, 130]);
    store.undo();
    expect(box(zone())).toEqual([100, 100, 140, 130]);
    store.redo();
    expect(box(zone())).toEqual([130, 100, 170, 130]);
  });

  it('長方形の区画は四隅をつかんで大きさを変え、1 タイルより小さくならない', () => {
    drag([141, 131], [178, 163]);
    expect(box(zone())).toEqual([100, 100, 180, 160]);
    drag([100, 100], [180, 160]);
    expect(box(zone())).toEqual([180, 160, 190, 170]);
    drag([190, 170], [150, 120]);
    expect(box(zone())).toEqual([150, 120, 180, 160]);
  });

  it('マップの左下へも、はみ出さずに動かす', () => {
    drag([120, 115], [-900, 900]);
    expect(box(zone())).toEqual([0, 370, 40, 400]);
  });

  it('右下の端で大きさを変えるときは、内側へ 1 タイル残す', () => {
    drag([120, 115], [900, 900]);
    expect(box(zone())).toEqual([360, 370, 400, 400]);
    drag([360, 370], [400, 400]);
    expect(box(zone())).toEqual([390, 390, 400, 400]);
  });

  it('四隅は軸に沿った長方形だけにあり、辺の途中に点があるものや傾いたものには無い', () => {
    /**
     * 四隅
     * @param polygon 外形
     * @returns 四隅
     */
    const corners = (polygon: Array<[number, number]>) => zoneCorners({ ...BASE, polygon });
    expect(
      corners([
        [10, 20],
        [10, 0],
        [0, 0],
        [0, 20],
      ]),
    ).toEqual([
      [0, 0],
      [10, 0],
      [10, 20],
      [0, 20],
    ]);
    expect(
      corners([
        [0, 0],
        [10, 0],
        [10, 20],
        [0, 20],
        [0, 0],
      ]),
    ).toEqual([]);
    expect(
      corners([
        [0, 0],
        [10, 5],
        [10, 20],
        [0, 15],
      ]),
    ).toEqual([]);
  });

  it('長方形でない区画は、角を押しても大きさを変えずに動かす', () => {
    paint('remove', [130, 120, 139, 129]);
    drag([102, 102], [112, 102]);
    expect(box(zone())).toEqual([110, 100, 150, 130]);
    expect(detail().tiles).toBe(11);
  });

  it('重なった所では優先度の高い区画を選び、何も無い所では選択を外す', () => {
    expect(ctrl.selection.selectAtWorld(300, 50)).toMatchObject({ id: 'base' });
    expect(ctrl.selection.selectAtWorld(110, 110)).toMatchObject({ id: 'zone_1' });
    expect(ctrl.selection.beginSelectDrag(-50, -50)).toBeNull();
    expect(ctrl.selection.getSelectedItem()).toBeNull();
  });

  it('移動の途中は、重い建物の計算をしない', () => {
    ctrl.selection.zones.update({ mergeDensity: 1 });
    expect(ctrl.selection.zones.landmarkOutlines()).toHaveLength(1);
    ctrl.selection.beginSelectDrag(120, 115);
    expect(ctrl.selection.zones.landmarkOutlines()).toEqual([]);
    expect(detail().footprint).toBeUndefined();
    ctrl.selection.commitDrag();
    expect(ctrl.selection.zones.landmarkOutlines()).toHaveLength(1);
  });

  it('削除でき、元に戻せる', () => {
    expect(ctrl.deleteSelected()).toBe(true);
    expect(store.getProject().zoningAreas).toEqual([BASE]);
    expect(ctrl.deleteSelected()).toBe(false);
    store.undo();
    expect(detail().tiles).toBe(12);
    store.undo();
    expect(ctrl.selection.getSelectedItem()).toBeNull();
  });
});

describe('区画の詳細パネル', () => {
  const onEdited = vi.fn();
  let panel: HTMLElement;

  /** パネルを描き直す */
  const show = () => {
    renderSelectionDetail(panel, ctrl.selection.getSelectedItem(), ctrl, onEdited);
  };

  /**
   * 入力欄を書き換えて、描き直す
   * @param id 要素 ID
   * @param value 値
   */
  const change = (id: string, value: string) => {
    const field = panel.querySelector(`#${id}`) as HTMLInputElement;
    field.value = value;
    field.dispatchEvent(new Event('change'));
    show();
  };

  beforeEach(() => {
    onEdited.mockClear();
    panel = document.createElement('div');
    paint('area', [40, 40, 129, 109]);
    show();
  });

  it('用途・街並み・優先度・高さ倍率・結合の密度を変え、保存して読み直しても残る', () => {
    change('detail-zone-archetype', 'office');
    change('detail-zone-streetscape', 'nightlife');
    change('detail-zone-priority', '42');
    change('detail-zone-height-mult', '99');
    change('detail-zone-merge', '0.5');
    const saved = MapEditorStore.importJson(store.exportJson()).zoningAreas.find((z) => z.id === 'zone_1');
    expect(saved).toMatchObject({
      archetype: 'office',
      streetscape: 'nightlife',
      priority: 42,
      heightMultiplier: 5,
      mergeDensity: 0.5,
      density: 0.4,
    });
    expect(onEdited).toHaveBeenCalledTimes(5);
    expect(panel.querySelector('#detail-zone-rotation')).toBeNull();
  });

  it('密度を 1 にすると向き・高さ・型の欄が出て、空欄に戻すと項目ごと消える', () => {
    change('detail-zone-merge', '1');
    expect(panel.textContent).toContain('建物の広さ');
    change('detail-zone-rotation', '30');
    change('detail-zone-height', '900');
    change('detail-zone-design', 'lattice_tower');
    expect(zone()).toMatchObject({ rotationDeg: 30, heightMeters: 650, buildingDesign: 'lattice_tower' });
    for (const id of ['rotation', 'height', 'design', 'streetscape', 'merge']) change(`detail-zone-${id}`, '');
    expect(zone()).toEqual({ ...BASE, id: 'zone_1', priority: 10, streetscape: undefined, polygon: zone().polygon });
    expect(Object.keys(zone())).not.toContain('mergeDensity');
  });

  it('区画の種別・広さ・建ぺい率と、設定の無い欄の意味を出す', () => {
    // 90m × 70m = 9 × 7 タイル
    expect(panel.innerHTML).toMatch(
      /^<b>種別:<\/b> 区画<br><b>ID:<\/b> zone_1<br><b>広さ:<\/b> 63タイル \(6300m²\)<br><b>用途:<\/b><br><select/,
    );
    expect(panel.textContent).toContain('建ぺい率（記録）: 0.4');
    expect(panel.textContent).not.toContain('建物の型');
    const merge = panel.querySelector('#detail-zone-merge') as HTMLInputElement;
    expect([merge.value, merge.placeholder]).toEqual(['', '従来どおり']);
    expect((panel.querySelector('#detail-zone-priority') as HTMLInputElement).placeholder).toBe('');
    ctrl.selection.zones.update({ streetscape: undefined });
    show();
    expect((panel.querySelector('#detail-zone-streetscape option[selected]') as HTMLOptionElement).value).toBe('');
  });

  it('街並みと建物の型は、使える値をすべて名前付きで選べ、欄の名前を順に出す', () => {
    ctrl.selection.zones.update({ mergeDensity: 1 });
    ctrl.selection.beginSelectDrag(85, 75);
    show();
    ctrl.selection.commitDrag();
    /**
     * 選択肢の値と文字
     * @param id 要素 ID
     * @returns 値と文字
     */
    const options = (id: string): string[] =>
      Array.from(panel.querySelectorAll<HTMLOptionElement>(`#${id} option`), (o) => `${o.value}:${o.textContent}`);
    expect(options('detail-zone-streetscape')).toEqual([
      ':標準',
      'electric_town:電気街 (electric_town)',
      'hillside:坂の街 (hillside)',
      'nightlife:繁華街 (nightlife)',
      'business_tower:オフィス街 (business_tower)',
    ]);
    expect(options('detail-zone-design')).toEqual([
      ':用途から決める',
      'mega_tower:超高層ビル (mega_tower)',
      'slab_tower:板状の高層 (slab_tower)',
      'lattice_tower:鉄塔 (lattice_tower)',
    ]);
    for (const select of panel.querySelectorAll('select')) select.remove();
    expect(panel.textContent).toBe(
      '種別: 目印の建物の敷地ID: zone_1広さ: 63タイル (6300m²)用途:街並み:優先度（大きいほうを使う）:高さ倍率:' +
        '密度（結合） 0〜1。1 で全体を 1 棟にする:建物の型:向き (度):高さ (m)。650 まで:建ぺい率（記録）: 0.4削除 (Delete)',
    );
  });

  it('目印の建物の敷地は、種別と建物の欄を続けて出し、動かしている間は広さを出さない', () => {
    ctrl.selection.zones.update({ mergeDensity: 1 });
    show();
    expect(panel.innerHTML).toMatch(/^<b>種別:<\/b> 目印の建物の敷地<br>/);
    expect(panel.textContent).toMatch(/建物の広さ: \d+m²建物の型:/);
    expect(panel.innerHTML).toMatch(/<br><b>高さ \(m\)。650 まで:/);
    expect((panel.querySelector('#detail-zone-design option[selected]') as HTMLOptionElement).value).toBe('');
    ctrl.selection.beginSelectDrag(85, 75);
    show();
    expect(panel.innerHTML).toMatch(/placeholder="従来どおり"[^>]*><br><b>建物の型:/);
    ctrl.selection.commitDrag();
  });

  it('必須の欄は空にしても変わらず、建たない敷地では理由を出す', () => {
    change('detail-zone-priority', '');
    expect(zone().priority).toBe(10);
    paint('landmark', [100, 295, 150, 304]);
    show();
    expect(panel.textContent).toContain('建てられません');
    (panel.querySelector('#detail-delete-btn') as HTMLButtonElement).click();
    expect(zone('zone_2')).toBeUndefined();
  });
});

describe('区画レイヤーの画面', () => {
  it('レイヤーごとの切り替えボタンと、区画の 4 つの道具がある', () => {
    const page = new DOMParser().parseFromString(readFileSync('editor.html', 'utf8'), 'text/html');
    for (const layer of EDITOR_LAYERS) expect(page.getElementById(`layer-${layer}`)).not.toBeNull();
    const tools = [...page.querySelectorAll<HTMLElement>('#toolbar-zone [data-zone-tool]')];
    expect(tools.map((b) => b.dataset.zoneTool)).toEqual(['area', 'landmark', 'add', 'remove']);
  });

  it('マウスのドラッグで区画を置き、できない操作は理由を知らせる', () => {
    const canvas = document.createElement('canvas');
    Object.assign(canvas, { width: 400, height: 400 });
    const state = Object.assign(createEditorViewState(), { camX: 200, camY: 200, zoom: 1, subTool: 'draw' });
    const [showNotice, refresh] = [vi.fn(), vi.fn()];
    attachEditor2DInput(canvas, state, ctrl, {
      render: vi.fn(),
      refresh,
      syncUrl: vi.fn(),
      showCoords: vi.fn(),
      showBrushSize: vi.fn(),
      showNotice,
      elevationPolarity: vi.fn(() => 'left' as const),
    });
    /**
     * キャンバス上をドラッグする
     * @param from 始点
     * @param to 終点
     */
    const sweep = (from: [number, number], to: [number, number]) => {
      canvas.dispatchEvent(new MouseEvent('mousedown', { clientX: from[0], clientY: from[1] }));
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: to[0], clientY: to[1] }));
      window.dispatchEvent(new MouseEvent('mouseup'));
    };
    sweep([52, 52], [88, 71]);
    expect(box(zone())).toEqual([50, 50, 90, 80]);
    expect(showNotice).toHaveBeenLastCalledWith('');
    ctrl.selection.zones.setTool('add');
    sweep([300, 300], [310, 310]);
    expect(showNotice).toHaveBeenLastCalledWith(expect.stringContaining('離れた形'));
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('優先度の低い順に塗り、選択中の区画の四隅と、建物の外形・建たない敷地を重ねる', () => {
    paint('landmark', [100, 295, 150, 304]);
    paint('landmark', [40, 40, 129, 109]);
    const proto = { getContext: vi.fn() };
    const { log } = installRecordingCanvas2d(proto);
    const frame = {
      ctx: proto.getContext() as CanvasRenderingContext2D,
      width: 400,
      height: 400,
      project: store.getProject(),
      layerCtrl: ctrl,
      camX: 200,
      camY: 200,
      zoom: 1,
      subTool: 'draw' as const,
      dragMode: 'zone_rect' as const,
      dragStartWorld: { x: 212, y: 33 },
      dragCurrWorld: { x: 228, y: 47 },
      hoverWx: 0,
      hoverWy: 0,
      hoverTarget: null,
    };
    drawEditor2D(frame);
    const text = log.join('\n');
    expect(text.indexOf('#64748b')).toBeLessThan(text.indexOf('#38bdf8'));
    expect(log.filter((l) => l.startsWith('arc(') && l.includes(',5,'))).toHaveLength(4);
    expect(text).toContain('#ef4444');
    expect(text).toContain('strokeRect(210,30,20,20)');
    log.length = 0;
    drawEditor2D({ ...frame, camX: 5000, dragMode: 'none' });
    expect(log.join()).not.toContain('#38bdf8');
  });
});

describe('区画の描画', () => {
  const FULL_ALPHA = 'globalAlpha=1';
  const SOLID = 'setLineDash()';

  /**
   * 一辺 20m の区画
   * @param id ID
   * @param x 左上の X
   * @param extra 変える項目
   * @returns 区画
   */
  const square = (id: string, x: number, extra: Partial<ZoningArea> = {}): ZoningArea => ({
    ...BASE,
    id,
    polygon: [
      [x, 0],
      [x + 20, 0],
      [x + 20, 20],
      [x, 20],
    ],
    ...extra,
  });

  /**
   * 多角形のパスの描画命令
   * @param points 点（画面座標）
   * @returns 描画命令
   */
  const path = (...points: string[]): string[] => [
    'beginPath()',
    ...points.map((p, i) => `${i === 0 ? 'moveTo' : 'lineTo'}(${p})`),
    'closePath()',
  ];

  /**
   * 区画を描く。画面は幅 200 × 高さ 100、中心はワールド (10, 10)、2 倍
   * @param zoningAreas 区画
   * @param selectedId 選択中の区画
   * @param outlines 建物の外形
   * @returns 描画命令
   */
  const draw = (zoningAreas: ZoningArea[], selectedId?: string, outlines: Parameters<typeof drawZones>[2] = []) => {
    const proto = { getContext: vi.fn() };
    const { log } = installRecordingCanvas2d(proto);
    const view = { ctx: proto.getContext() as CanvasRenderingContext2D, width: 200, height: 100 };
    drawZones(
      {
        ...view,
        camX: 10,
        camY: 10,
        zoom: 2,
        project: { ...store.getProject(), zoningAreas },
        /**
         * @param x ワールド X
         * @param y ワールド Y
         * @returns 画面座標
         */
        toScreen: (x, y) => [(x - 10) * 2 + 100, (y - 10) * 2 + 50],
      },
      selectedId,
      outlines,
    );
    return log;
  };

  it('優先度の低い順に用途の色で薄く塗り、選んだ区画は最後に濃く塗って四隅を出す', () => {
    const top = square('top', 20, { priority: 5, archetype: 'park' });
    const low = square('low', 0, { priority: 1, archetype: 'unknown' });
    const picked = square('picked', 0, { priority: 0, archetype: 'office' });
    const lowPath = path('80,30', '120,30', '120,70', '80,70');
    /**
     * 選んでいない区画の塗りと枠
     * @param color 色
     * @returns 描画命令
     */
    const thin = (color: string) => [
      'globalAlpha=0.2',
      `fillStyle=${color}`,
      'fill()',
      FULL_ALPHA,
      `strokeStyle=${color}`,
      'lineWidth=1',
      'stroke()',
    ];
    expect(draw([top, picked, low], 'picked')).toEqual([
      ...lowPath,
      ...thin('#cbd5e1'),
      ...path('120,30', '160,30', '160,70', '120,70'),
      ...thin('#22c55e'),
      ...lowPath,
      'globalAlpha=0.45',
      'fillStyle=#38bdf8',
      'fill()',
      FULL_ALPHA,
      'strokeStyle=#facc15',
      'lineWidth=3',
      'stroke()',
      ...['80,30', '120,30', '120,70', '80,70'].flatMap((at) => [
        'fillStyle=#facc15',
        'beginPath()',
        `arc(${at},5,0,6.283185)`,
        'fill()',
      ]),
    ]);
  });

  it('建つ建物は白い実線、建たない敷地は赤い破線で囲み、後の描画へ破線を残さない', () => {
    const areas = [square('built', 0), square('unbuilt', 20)];
    const log = draw(areas, undefined, [
      {
        id: 'built',
        outline: [
          [2, 2],
          [8, 2],
          [8, 8],
        ],
      },
      { id: 'unbuilt' },
      {
        id: 'hidden',
        outline: [
          [0, 0],
          [1, 0],
          [1, 1],
        ],
      },
    ]);
    expect(log.slice(log.lastIndexOf('moveTo(84,34)') - 1)).toEqual([
      ...path('84,34', '96,34', '96,46'),
      'strokeStyle=#f8fafc',
      'lineWidth=2',
      SOLID,
      'stroke()',
      SOLID,
      ...path('120,30', '160,30', '160,70', '120,70'),
      'strokeStyle=#ef4444',
      'lineWidth=2',
      'setLineDash(6,4)',
      'stroke()',
      SOLID,
    ]);
  });

  it('画面に入らない区画は描かない', () => {
    // 見える範囲は X が -40〜60、Y が -15〜35
    const right = square('right', 70);
    const below = square('below', 0, {
      polygon: [
        [0, 45],
        [20, 45],
        [20, 60],
        [0, 60],
      ],
    });
    expect(draw([right, below], 'right', [{ id: 'right' }])).toEqual([]);
    expect(draw([square('edge', 50)])).not.toEqual([]);
  });
});
