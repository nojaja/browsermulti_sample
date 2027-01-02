import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MapEdge, MapNode, MapObjectPlacement, MapProject, TutorialStep } from '../../src/domain/schema/mapSchema';
import { drawEditor2D, type Editor2DFrame } from '../../src/editor/Editor2DRenderer';
import type { EditorLayerController, SelectedItemDetail } from '../../src/editor/EditorLayerController';
import { OBJECT_KIND_META } from '../../src/editor/objectKindMeta';
import { installRecordingCanvas2d } from '../helpers/rendering/recordingCanvas2d';
import { gedge, gnode } from '../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../helpers/world/testMapProject';

/** レイヤー操作の代わりに返す値 */
interface LayerState {
  layer: string;
  sel: unknown;
  brush: string;
  radius: number;
  connector: string;
  edgeKind: string;
}

/**
 * 値を返すだけのレイヤー操作の代用
 * @param s 返す値
 * @returns 代用
 */
function layers(s: Partial<LayerState>): EditorLayerController {
  const roles = ['residential', 'commercial', 'office', 'park'];
  const actions = {
    getActiveLayer: vi.fn(() => s.layer ?? 'graph'),
    getSelectedItem: vi.fn(() => (s.sel ?? null) as SelectedItemDetail | null),
    getChunkBiomeAt: vi.fn((cx: number, cy: number) => ['known', 'plain', 'missing'][cx + cy]),
    getTileRows: vi.fn(() => 6),
    getTileCols: vi.fn(() => 8),
    getTileRoleAt: vi.fn((bx: number, by: number) => roles[(bx + by * 2) % 4]),
    getGraphConnectorType: vi.fn(() => s.connector ?? 'line'),
    getGraphEdgeKind: vi.fn(() => s.edgeKind ?? 'road'),
    elevationBrush: {
      getShape: vi.fn(() => s.brush ?? 'ellipse'),
      getRadiusMeters: vi.fn(() => s.radius ?? 30),
      getRectGridBounds: vi.fn((wx: number, wy: number) => ({
        minRx: Math.floor(wx / 25) - 1,
        maxRx: Math.floor(wx / 25) + 2,
        minRy: Math.floor(wy / 25),
        maxRy: Math.floor(wy / 25) + 1,
      })),
    },
    getChunkBrushMode: vi.fn(() => s.brush ?? 'pen'),
    getChunkBrushRadius: vi.fn(() => s.radius ?? 1),
    getTileBrushMode: vi.fn(() => s.brush ?? 'pen'),
    getTileBrushRadius: vi.fn(() => s.radius ?? 1),
  };
  return { ...actions, selection: actions } as unknown as EditorLayerController;
}

/** 図形を描き終える命令 */
const DRAWN = /^(fill|stroke|fillRect|strokeRect|fillText|restore)\(/;

/**
 * 1 フレームを描き、図形 1 つにつき 1 行で描画命令を返す
 * @param project マップ
 * @param state レイヤー操作の値
 * @param extra フレームの指定
 * @returns 描画命令
 */
function draw(project: MapProject, state: Partial<LayerState> = {}, extra: Partial<Editor2DFrame> = {}): string[] {
  const proto = { getContext: vi.fn() };
  const { log } = installRecordingCanvas2d(proto);
  drawEditor2D({
    ctx: proto.getContext() as CanvasRenderingContext2D,
    width: 640,
    height: 480,
    project,
    layerCtrl: layers(state),
    camX: 90,
    camY: 70,
    zoom: 2,
    subTool: 'select',
    dragMode: 'none',
    dragStartWorld: { x: 40, y: 80 },
    dragCurrWorld: { x: 20, y: 95 },
    hoverWx: 60,
    hoverWy: 110,
    hoverTarget: null,
    ...extra,
  });
  const lines: string[] = [];
  let line: string[] = [];
  for (const op of log) {
    line.push(op);
    if (!DRAWN.test(op)) continue;
    lines.push(line.join(' '));
    line = [];
  }
  return [...lines, line.join(' ')];
}

/**
 * 1 チャンクのマップ
 * @param nodes ノード
 * @param edges 線
 * @param objects 配置物
 * @returns マップ
 */
function small(nodes: MapNode[] = [], edges: MapEdge[] = [], objects: MapObjectPlacement[] = []): MapProject {
  return createTestMapProject({ chunksX: 1, chunksY: 1, nodes, edges, objects });
}

/** 何も置いていないマップで描かれる命令（背景とチャンクの枠） */
const EMPTY_LINES = 5;

/**
 * 背景とチャンクの枠を除いた描画命令
 * @param project マップ
 * @param state レイヤー操作の値
 * @param extra フレームの指定
 * @returns 描画命令
 */
function drawn(project: MapProject, state: Partial<LayerState> = {}, extra: Partial<Editor2DFrame> = {}): string[] {
  return draw(project, state, extra).slice(EMPTY_LINES);
}

/** 選択色 */
const YELLOW = '#facc15';

/**
 * 選択色の枠だけを取り出す
 * @param lines 描画命令
 * @returns 枠の位置と大きさ
 */
const yellowRects = (lines: string[]): string[] =>
  lines.filter((l) => l.includes(`strokeStyle=${YELLOW}`)).map((l) => l.slice(l.indexOf('strokeRect')));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('背景とチャンクの枠', () => {
  it('マップの中のチャンクの境目に線を引く', () => {
    expect(draw(createTestMapProject({ chunksX: 2, chunksY: 1 }))).toMatchSnapshot();
  });

  it('外周の余白があるマップでは、入れない 1 チャンク分に色を重ねて内側を枠で囲む', () => {
    const p = createTestMapProject({ chunksX: 3, chunksY: 4 });
    p.spec.hasBorderPadding = true;
    expect(draw(p, {}, { zoom: 0.5 }).slice(10)).toMatchSnapshot();
  });
});

describe('チャンクのレイヤー', () => {
  const p = createTestMapProject({
    chunksX: 2,
    chunksY: 2,
    biomes: [
      { id: 'known', name: '駅前', color: '#112233' },
      { id: 'plain', name: '住宅地' },
    ] as MapProject['spec']['biomes'],
  });

  it('地域の色と名前を出し、色や定義の無い地域は灰色と ID で出す', () => {
    expect(draw(p, { layer: 'chunk', sel: { kind: 'chunk_cell', cx: 1, cy: 0 } }).slice(0, 10)).toMatchSnapshot();
  });

  it.each([
    ['1 マスの選択', { kind: 'chunk_cell', cx: 0, cy: 1 }, ['0,1']],
    ['横に並ぶ範囲', { kind: 'chunk_range', minCx: 0, maxCx: 1, minCy: 1, maxCy: 1 }, ['0,1', '1,1']],
    ['縦に並ぶ範囲', { kind: 'chunk_range', minCx: 1, maxCx: 1, minCy: 0, maxCy: 1 }, ['1,0', '1,1']],
    ['左上だけの範囲', { kind: 'chunk_range', minCx: 0, maxCx: 0, minCy: 0, maxCy: 0 }, ['0,0']],
    ['ほかの種類の選択', { kind: 'tile_cell', bx: 0, by: 0, cx: 0, cy: 0 }, []],
  ])('%sを枠で囲む', (_, sel, cells) => {
    const at = cells.map((c) => c.split(',').map(Number));
    expect(yellowRects(draw(p, { layer: 'chunk', sel }))).toEqual(
      at.map(([cx, cy]) => `strokeRect(${(cx * 200 - 90) * 2 + 320},${(cy * 200 - 70) * 2 + 240},400,400)`),
    );
  });
});

describe('標高のレイヤー', () => {
  it('セルごとに標高の濃淡で塗り、標高の無いセルは 0m とする', () => {
    const p = createTestMapProject({
      chunksX: 2,
      chunksY: 1,
      configureCell: vi.fn((gx: number, gy: number) => ({ z: gx + gy * 3, slopeEast: true, slopeSouth: true })),
    });
    p.terrainCells.pop();
    // マップ全体が画面に入る倍率
    expect(draw(p, { layer: 'elevation' }, { zoom: 1 })).toMatchSnapshot();
  });

  it.each([
    ['1 マスの選択', { kind: 'elevation_cell', rx: 2, ry: 5 }, ['2,5']],
    ['範囲', { kind: 'elevation_range', minRx: 1, maxRx: 2, minRy: 3, maxRy: 4 }, ['1,3', '2,3', '1,4', '2,4']],
    ['ほかの種類の選択', { kind: 'chunk_cell', cx: 0, cy: 0, rx: 0, ry: 0 }, []],
  ])('%sを枠で囲む', (_, sel, cells) => {
    const at = cells.map((c) => c.split(',').map(Number));
    expect(yellowRects(draw(small(), { layer: 'elevation', sel }))).toEqual(
      at.map(([rx, ry]) => `strokeRect(${(rx * 25 - 90) * 2 + 320},${(ry * 25 - 70) * 2 + 240},50,50)`),
    );
  });
});

describe('区画のレイヤー', () => {
  it('道路に重なる区画も、道路が無いときと同じ役割の色で塗る', () => {
    const road = small([gnode('a', 0, 35), gnode('b', 200, 35)], [gedge('e', 'a', 'b', { roadProfile: 'R1_1L' })]);
    const state = { layer: 'tile', sel: { kind: 'tile_cell', bx: 3, by: 3 } };
    const lines = draw(road, state);
    /**
     * 塗りの命令
     * @param all 描画命令
     * @returns 塗りだけ
     */
    const fills = (all: string[]) => all.filter((l) => l.includes('fillRect('));
    expect(fills(lines)).toEqual(fills(draw(small(), state)));
    expect(lines).toMatchSnapshot();
  });

  it.each([
    ['1 マスの選択', { kind: 'tile_cell', bx: 2, by: 5 }, ['2,5']],
    ['範囲', { kind: 'tile_range', minBx: 1, maxBx: 2, minBy: 3, maxBy: 4 }, ['1,3', '2,3', '1,4', '2,4']],
    ['ほかの種類の選択', { kind: 'chunk_cell', cx: 0, cy: 0, bx: 0, by: 0 }, []],
  ])('%sを枠で囲む', (_, sel, cells) => {
    const at = cells.map((c) => c.split(',').map(Number));
    expect(yellowRects(draw(small(), { layer: 'tile', sel }))).toEqual(
      at.map(([bx, by]) => `strokeRect(${(bx * 10 - 90) * 2 + 320},${(by * 10 - 70) * 2 + 240},20,20)`),
    );
  });
});

describe('画面に入るマスだけを描く', () => {
  it.each([
    ['tile', 10],
    ['elevation', 25],
  ])('%s のレイヤーは、画面の外のマスを省き、画面に入るマスは残さず描く', (layer, size) => {
    const p = createTestMapProject({ chunksX: 5, chunksY: 5 });
    const cells = 1000 / size;
    // 画面は 640 x 480、中央のワールド座標は (camX, camY)
    for (const [camX, camY] of [
      [500, 500],
      [0, 0],
      [1000, 1000],
    ]) {
      const s = layers({ layer });
      vi.mocked(s.getTileCols).mockReturnValue(cells);
      vi.mocked(s.getTileRows).mockReturnValue(cells);
      const lines = draw(p, {}, { layerCtrl: s, camX, camY, zoom: 4 });
      const px = size * 4;
      const found = lines
        .map((l) => /fillRect\((-?[\d.]+),(-?[\d.]+),([\d.]+),/.exec(l)?.slice(1).map(Number) ?? [])
        .filter(([, , w]) => w >= px && w < px + 1)
        .map(([x, y]) => `${x},${y}`);
      const all = Array.from({ length: cells * cells }, (_, i) => [
        ((i % cells) * size - camX) * 4 + 320,
        (Math.floor(i / cells) * size - camY) * 4 + 240,
      ]);
      const onScreen = all.filter(([x, y]) => x + px >= 0 && x <= 640 && y + px >= 0 && y <= 480);
      const near = all.filter(([x, y]) => x >= -3 * px && x <= 640 + 2 * px && y >= -3 * px && y <= 480 + 2 * px);
      expect(found).toEqual(expect.arrayContaining(onScreen.map((c) => c.join(','))));
      expect(found.length).toBeLessThanOrEqual(near.length);
    }
  });

  it('マップがすべて画面の外にあれば、マスを描かない', () => {
    const p = createTestMapProject({ chunksX: 1, chunksY: 1 });
    for (const layer of ['tile', 'elevation']) {
      expect(draw(p, { layer }, { camX: 9000 })).toHaveLength(EMPTY_LINES + 1);
      expect(draw(p, { layer }, { camY: -9000 })).toHaveLength(EMPTY_LINES + 1);
    }
  });
});

describe('道路網', () => {
  const nodes = [
    gnode('a', 10, 20),
    gnode('b', 110, 50, { override: 'scramble' }),
    gnode('c', 60, 130, { override: 'no_crosswalk' }),
    gnode('d', 150, 140, { override: 'none' }),
  ];
  const bends: Array<[number, number]> = [
    [40, 90],
    [70, 60],
  ];
  const edges = [
    gedge('line', 'a', 'b'),
    gedge('bent', 'b', 'c', { kind: 'rail', roadProfile: 'R1_2L', controlPoints: bends }),
    gedge('curve', 'c', 'd', { geometryType: 'spline', roadProfile: 'R3_4L_MED', controlPoints: [[90, 160]] }),
    gedge('curves', 'd', 'a', { geometryType: 'spline', roadProfile: 'R4_6L_MED', controlPoints: bends }),
    gedge('empty', 'a', 'c', { geometryType: 'spline', roadProfile: 'R1_2L' }),
    gedge('lost', 'a', 'nowhere'),
    gedge('lost2', 'nowhere', 'a'),
  ];
  const p = small(nodes, edges);

  it.each([
    ['何も選んでいない', {}, {}],
    ['線を選んだ', { sel: { kind: 'edge', id: 'curve', from: 'c', to: 'd' } }, {}],
    ['接続点を選んだ', { sel: { kind: 'node', id: 'b' } }, {}],
    ['線に重ねた', {}, { hoverTarget: { kind: 'edge', id: 'bent', x: 0, y: 0 } }],
    ['接続点に重ねた', {}, { hoverTarget: { kind: 'node', id: 'c', x: 0, y: 0 }, zoom: 0.25 }],
  ] as Array<[string, Partial<LayerState>, Partial<Editor2DFrame>]>)(
    '%sときの線・操作点・接続点',
    (_, state, extra) => {
      expect(drawn(p, state, extra)).toMatchSnapshot();
    },
  );

  it('ほかのレイヤーでは、線だけを薄く描く', () => {
    expect(drawn(p, { layer: 'chunk' }).slice(2)).toMatchSnapshot();
  });

  it('1 車線の道には、進む向きの矢印を線の中ほどに描く', () => {
    /**
     * 1 車線の道の矢印
     * @param end 終点
     * @param extra 線の指定
     * @param zoom 拡大率
     * @returns 矢印の描画命令
     */
    const arrow = (end: [number, number], extra: Partial<MapEdge> = {}, zoom = 2) =>
      drawn(
        small([gnode('a', 30, 40), gnode('b', ...end)], [gedge('e', 'a', 'b', { roadProfile: 'R1_1L', ...extra })]),
        { layer: 'chunk' },
        { zoom },
      ).filter((l) => l.startsWith('save'));
    expect({
      forward: arrow([60, 80]),
      backward: arrow([60, 80], { onewayDirection: 'backward' }),
      curve: arrow([62, 80], { geometryType: 'spline', controlPoints: [[90, 40]] }),
      bent: arrow([62, 80], { controlPoints: [[90, 40]] }),
      emptyCurve: arrow([62, 80], { geometryType: 'spline' }),
      short: arrow([33, 44]),
      middle: arrow([45, 60]),
      long: arrow([130, 180], {}, 1.5),
      far: arrow([60, 80], {}, 0.5),
    }).toMatchSnapshot();
  });
});

describe('配置物のレイヤー', () => {
  it('種類の色の丸と、向きの矢印を描き、選択中は枠を目立たせる', () => {
    /**
     * 配置物
     * @param id ID
     * @param kind 種類
     * @param x X
     * @param y Y
     * @param rotationRad 向き
     * @returns 配置物
     */
    const at = (id: string, kind: string, x: number, y: number, rotationRad?: number) =>
      ({ id, kind, x, y, z: 0, rotationRad }) as unknown as MapObjectPlacement;
    const p = small([], [], [at('o1', 'pickup_weapon', 30, 40), at('o2', 'pickup_health', 120, 90, 0.7)]);
    const state = { layer: 'object', sel: { kind: 'object', id: 'o2' } };
    /**
     * 区画と枠の塗りを除く
     * @param lines 描画命令
     * @returns 残りの描画命令
     */
    const only = (lines: string[]) => lines.filter((l) => !l.includes('Rect('));
    expect(only(draw(p, state))).toMatchSnapshot();
    expect(only(draw(p, state, { zoom: 0.5 }))).toMatchSnapshot();
  });
});

describe('ドラッグ中の表示', () => {
  it.each([
    ['edge_create', { edgeKind: 'river' }, {}],
    ['edge_create', { connector: 'spline' }, { zoom: 0.2 }],
    ['edge_create', {}, { hoverTarget: { kind: 'node', id: 'x', x: 70, y: 30 } }],
    ['tile_circle', {}, {}],
    ['tile_rect', {}, {}],
    ['range_select', {}, {}],
    ['pan', {}, {}],
  ] as Array<[Editor2DFrame['dragMode'], Partial<LayerState>, Partial<Editor2DFrame>]>)(
    '%s（%j、%j）',
    (dragMode, state, extra) => {
      expect(drawn(small(), state, { dragMode, ...extra })).toMatchSnapshot();
    },
  );
});

describe('ブラシの範囲の表示', () => {
  it.each([
    ['elevation', { brush: 'ellipse', radius: 30 }, {}],
    ['elevation', { brush: 'rect' }, {}],
    ['chunk', { brush: 'pen', radius: 2 }, {}],
    ['chunk', { brush: 'pen', radius: 1 }, { zoom: 0.05 }],
    ['chunk', { brush: 'rect' }, {}],
    ['tile', { brush: 'pen', radius: 3 }, {}],
    ['tile', { brush: 'pen', radius: 1 }, { zoom: 0.5 }],
    ['tile', { brush: 'rect' }, {}],
    ['object', { brush: 'pen' }, {}],
    ['elevation', { brush: 'ellipse' }, { subTool: 'select' }],
  ] as Array<[string, Partial<LayerState>, Partial<Editor2DFrame>]>)('%s（%j、%j）', (layer, state, extra) => {
    // 範囲の表示は、そのほかの図形をすべて描いた後に出る
    const lines = draw(small(), { layer, ...state }, { subTool: 'draw', ...extra });
    const base = draw(small(), { layer, ...state }, { ...extra, subTool: 'select' });
    expect(lines.slice(0, base.length - 1)).toEqual(base.slice(0, -1));
    expect(lines.slice(base.length - 1)).toMatchSnapshot();
  });
});

describe('駅の線の表示', () => {
  const nodes = [gnode('A', 0, 100), gnode('B', 200, 100)];

  it('駅の色で線の全長をホームの幅まで塗り、中央に駅名を書く', () => {
    const edge = gedge('AB', 'A', 'B', { kind: 'station', stationName: '東', roadProfile: 'R1_2L' });
    const lines = drawn(small(nodes, [edge]));
    const [band] = lines.filter((l) => l.includes('strokeStyle=#f97316'));
    const width = Number(/lineWidth=([\d.]+)/.exec(band)?.[1]);
    const rail = drawn(small(nodes, [{ ...edge, kind: 'rail' }]));
    const [track] = rail.filter((l) => l.includes('strokeStyle=#f59e0b'));
    expect(width).toBeGreaterThan(Number(/lineWidth=([\d.]+)/.exec(track)?.[1]));
    // 画面の座標 = (ワールド − カメラ) × 2 + 画面の中心
    expect(lines.filter((l) => /fillText\(東駅, ?348, ?292\)/.test(l))).toHaveLength(1);
    expect(rail.filter((l) => l.includes('東駅'))).toEqual([]);
  });
});

describe('ハサミの印', () => {
  it('ハサミを選んで線に合わせているときだけ、切る位置に × を描く', () => {
    const hoverTarget = { kind: 'edge' as const, id: 'e', x: 90, y: 70 };
    const plain = draw(small(), {}, { hoverTarget });
    const marked = draw(small(), {}, { hoverTarget, subTool: 'cut' });
    expect(marked.length).toBe(plain.length + 1);
    expect(marked.some((l) => /moveTo\(312, ?232\).*lineTo\(328, ?248\)/.test(l))).toBe(true);
    expect(draw(small(), {}, { subTool: 'cut' })).toEqual(draw(small()));
  });
});

describe('選択と目印の見え方', () => {
  it('選んだ標高のセルだけ、枠を太くする', () => {
    const lines = draw(small(), { layer: 'elevation', sel: { kind: 'elevation_cell', rx: 2, ry: 5 } });
    const borders = lines.filter((l) => l.includes('strokeRect(') && l.endsWith(',50,50)'));
    expect(borders.filter((l) => l.includes('lineWidth=2.5'))).toEqual(
      borders.filter((l) => l.includes(`strokeStyle=${YELLOW}`)),
    );
    expect(borders.filter((l) => l.includes('lineWidth=0.5')).length).toBe(borders.length - 1);
  });

  it('ハサミの印は、白い 2 本の線を交差させる', () => {
    const hoverTarget = { kind: 'edge' as const, id: 'e', x: 90, y: 70 };
    const [mark] = draw(small(), {}, { hoverTarget, subTool: 'cut' }).filter((l) => l.includes('moveTo(312,'));
    expect(mark).toContain('strokeStyle=#ffffff');
    expect(mark.slice(mark.indexOf('beginPath'))).toBe(
      'beginPath() moveTo(312,232) lineTo(328,248) moveTo(312,248) lineTo(328,232) stroke()',
    );
  });

  it('駅名は白い太字で書く', () => {
    const edge = gedge('AB', 'A', 'B', { kind: 'station', stationName: '東' });
    const [name] = drawn(small([gnode('A', 0, 100), gnode('B', 200, 100)], [edge])).filter((l) => l.includes('東駅'));
    expect(name).toContain('fillStyle=#ffffff');
    expect(name).toMatch(/font=bold \d+px/);
  });

  it.each([
    ['add', '#f8fafc'],
    ['remove', '#ef4444'],
  ])('区画のドラッグ中（%s）は、覆うタイルを %s の枠で囲む', (tool, color) => {
    const zones = { tileRect: vi.fn(() => ({ x0: 2, y0: 3, x1: 4, y1: 3 })), getTool: vi.fn(() => tool) };
    const layerCtrl = {
      ...layers({}),
      selection: { ...layers({}).selection, zones },
    } as unknown as EditorLayerController;
    const frame = { layerCtrl, dragMode: 'zone_rect' as const };
    const lines = draw(small(), {}, frame).filter((l) => l.includes('strokeRect(180,160,60,20)'));
    // 10m のタイルが横 3 枚・縦 1 枚。1m = 2px
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain(`strokeStyle=${color}`);
    expect(zones.tileRect).toHaveBeenCalledWith(40, 80, 20, 95);
  });
});

describe('配置物の種類の名前と色', () => {
  it('どの種類も、ほかと見分けられる名前と色を持つ', () => {
    const metas = Object.values(OBJECT_KIND_META);
    for (const { label, color } of metas) {
      expect(label).toMatch(/\S/);
      expect(color).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(new Set(metas.map((m) => m.label)).size).toBe(metas.length);
    expect(new Set(metas.map((m) => m.color)).size).toBe(metas.length);
  });
});

describe('チュートリアルのレイヤー', () => {
  const LABEL_AT = 'textAlign=center textBaseline=middle';

  /**
   * チュートリアルのあるマップの描画命令。画面の中心 (320, 240) がワールド (90, 70)、2 倍
   * @param steps ステップの目標と敵
   * @param sel 選択中のもの
   * @returns 描画命令
   */
  const tutorial = (steps: Array<Partial<TutorialStep>>, sel: unknown = null): string[] =>
    drawn(
      { ...small(), tutorial: { enabled: true, startX: 90, startY: 70, steps: steps as TutorialStep[] } },
      { layer: 'tutorial', sel },
    )
      .filter((l) => l !== '')
      .map((l) => l.replace('globalAlpha=0.4 globalAlpha=1 ', ''));

  const near = { targetZone: { x: 100, y: 70, radius: 3 } };
  const far = { targetZone: { x: 90, y: 90, radius: 20 }, enemyNpc: { x: 80, y: 70 } };

  /**
   * 開始地点の描画命令
   * @param edge 枠の指定
   * @returns 描画命令
   */
  const start = (edge: string): string[] => [
    'beginPath() arc(320,240,10,0,6.283185) fillStyle=#22c55e fill()',
    `${edge} stroke()`,
    `fillStyle=#0f172a font=bold 11px system-ui, sans-serif ${LABEL_AT} fillText(S,320,240)`,
  ];

  /**
   * 目標地点の描画命令
   * @param at 中心
   * @param radius 半径 [px]
   * @param look 塗りと枠
   * @param label 番号
   * @returns 描画命令
   */
  const target = (at: string, radius: number, look: [string, string], label: number): string[] => [
    `beginPath() arc(${at},${radius},0,6.283185) fillStyle=${look[0]} fill()`,
    `${look[1]} stroke()`,
    `fillStyle=#f8fafc font=bold 11px system-ui, sans-serif ${LABEL_AT} fillText(${label},${at})`,
  ];

  const BLUE: [string, string] = ['rgba(56, 189, 248, 0.2)', 'lineWidth=2 strokeStyle=#38bdf8'];
  const PICKED: [string, string] = ['rgba(250, 204, 21, 0.25)', `lineWidth=3 strokeStyle=${YELLOW}`];
  const PLAIN_START = 'lineWidth=2 strokeStyle=#0f172a';

  /**
   * 敵の描画命令
   * @param color 枠の色
   * @returns 描画命令
   */
  const enemy = (color: string): string[] => [
    'beginPath() arc(300,240,8,0,6.283185) fillStyle=#ef4444 fill()',
    `strokeStyle=${color} lineWidth=2 stroke()`,
    'fillStyle=#ffffff font=bold 9px system-ui, sans-serif fillText(敵,300,240)',
  ];

  it('開始地点から目標を順に破線で結び、番号・敵を重ねる。小さな目標も半径 10px で見せる', () => {
    expect(tutorial([near, {}, far])).toEqual([
      'save() strokeStyle=rgba(56, 189, 248, 0.7) lineWidth=2 setLineDash(6,4) beginPath() ' +
        'moveTo(320,240) lineTo(340,240) lineTo(320,280) stroke()',
      'restore()',
      ...start(PLAIN_START),
      ...target('340,240', 10, BLUE, 1),
      ...target('320,280', 40, BLUE, 3),
      ...enemy('#ffffff'),
    ]);
  });

  it('選んだ開始地点かステップだけを、選択色で太く囲む', () => {
    expect(tutorial([near, far], { kind: 'tutorial_step', index: 1 }).slice(2)).toEqual([
      ...start(PLAIN_START),
      ...target('340,240', 10, BLUE, 1),
      ...target('320,280', 40, PICKED, 2),
      ...enemy(YELLOW),
    ]);
    // 目標が無ければ経路の線は引かない
    expect(tutorial([{}], { kind: 'tutorial_start' })).toEqual(start(`lineWidth=3 strokeStyle=${YELLOW}`));
  });
});
