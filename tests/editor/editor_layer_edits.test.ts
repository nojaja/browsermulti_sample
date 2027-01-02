import { describe, expect, it } from 'vitest';
import type { MapProject, TerrainCell } from '../../src/domain/schema/mapSchema';
import { EditorLayerController } from '../../src/editor/EditorLayerController';
import { updateByIdCommand } from '../../src/editor/layers/EditCommands';
import { floodFillGrid, patchTerrainCell, summarizeTerrainRange } from '../../src/editor/layers/GridSelection';
import { EDGE_KIND_COLORS, TILE_BRUSH_LABELS, TILE_ROLE_COLORS } from '../../src/editor/layers/LayerTypes';
import { MapEditorStore } from '../../src/editor/MapEditorStore';
import { gedge, gnode } from '../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../helpers/world/testMapProject';

describe('マス目の塗りつぶし', () => {
  /**
   * 文字の並びで表した 4×3 の格子を塗りつぶす（「.」は塗られていないマス）
   * @param rows 行ごとの文字
   * @param start 起点
   * @returns 塗った数と、塗った後の格子
   */
  function fill(rows: string[], start: [number, number]): [number, string[]] {
    const cells: Record<string, string> = {};
    for (const [y, row] of rows.entries()) {
      for (const [x, c] of [...row].entries()) if (c !== '.') cells[`${x},${y}`] = c;
    }
    const count = floodFillGrid(cells, start, [4, 3], '#', '.');
    expect(Object.keys(cells).every((k) => /^[0-3],[0-2]$/.test(k))).toBe(true);
    return [count, rows.map((row, y) => [...row].map((_, x) => cells[`${x},${y}`] ?? '.').join(''))];
  }

  it('起点と同じ値が上下左右に続くマスだけを塗り、斜めやマップの外へは進まない', () => {
    expect(fill(['a.b.', 'aab.', 'b.a.'], [0, 0])).toEqual([3, ['#.b.', '##b.', 'b.a.']]);
    expect(fill(['a.b.', 'aab.', 'b.a.'], [3, 2])).toEqual([3, ['a.b#', 'aab#', 'b.a#']]);
    expect(fill(['....', '....', '....'], [2, 1])).toEqual([12, ['####', '####', '####']]);
    // 奥まで回り込む
    expect(fill(['.bb.', '....', 'b.b.'], [0, 0])).toEqual([8, ['#bb#', '####', 'b#b#']]);
  });
});

describe('地形のセルの変更と集計', () => {
  const cell: TerrainCell = { z: 2, slopeEast: true, slopeSouth: false };

  it('北と西の傾きは、指定・元の値・傾きありの順に決める', () => {
    expect(patchTerrainCell(cell, undefined, {})).toEqual({
      z: 2,
      slopeNorth: true,
      slopeEast: true,
      slopeSouth: false,
      slopeWest: true,
    });
    const steep = { ...cell, slopeNorth: false, slopeWest: false };
    expect(patchTerrainCell(steep, 5, { slopeEast: false })).toEqual({
      z: 5,
      slopeNorth: false,
      slopeEast: false,
      slopeSouth: false,
      slopeWest: false,
    });
    expect(patchTerrainCell(steep, 0, { slopeNorth: true, slopeWest: true })).toMatchObject({
      z: 0,
      slopeNorth: true,
      slopeWest: true,
    });
  });

  it('範囲の中で値がそろっていればその値、混ざっていれば null にする', () => {
    const steep = { ...cell, slopeNorth: false, slopeWest: false };
    const range = { minX: 0, maxX: 1, minY: 0, maxY: 0 };
    expect(summarizeTerrainRange([cell, cell], 2, range)).toMatchObject({
      commonSlopeNorth: true,
      commonSlopeWest: true,
    });
    expect(summarizeTerrainRange([steep, steep], 2, range)).toMatchObject({
      commonSlopeNorth: false,
      commonSlopeWest: false,
    });
    expect(summarizeTerrainRange([cell, steep], 2, range)).toMatchObject({
      commonZ: 2,
      commonSlopeNorth: null,
      commonSlopeWest: null,
    });
  });
});

describe('表示名と色', () => {
  it('塗り方の名前は、どれも違う', () => {
    const labels = Object.values(TILE_BRUSH_LABELS);
    expect(labels.every((label) => label.length > 0)).toBe(true);
    expect(new Set(labels).size).toBe(4);
  });

  it('線の種類・区画の役割の色は、それぞれの中で見分けられる', () => {
    // 高速道路は、上段・下段・出入口とも同じ色にする
    const { expressway_ramp: ramp, expressway_lower: lower, ...lines } = EDGE_KIND_COLORS;
    expect([ramp, lower]).toEqual([lines.expressway, lines.expressway]);
    for (const colors of [Object.values(lines), Object.values(TILE_ROLE_COLORS)]) {
      expect(colors.filter((c) => !/^#[0-9a-f]{6}$/i.test(c))).toEqual([]);
      expect(new Set(colors).size).toBe(colors.length);
    }
  });
});

describe('ID を指定した変更', () => {
  it('一覧の無いマップでは、空の一覧にする', () => {
    const cmd = updateByIdCommand(
      'objects',
      'x',
      (o) => ({ ...o, x: 1 }),
      (o) => ({ ...o, x: 0 }),
    );
    const project = { ...createTestMapProject({ chunksX: 1, chunksY: 1 }), objects: undefined };
    expect([cmd.execute(project).objects, cmd.undo(project).objects]).toEqual([[], []]);
  });
});

describe('エディタの操作', () => {
  /**
   * マップを開いたコントローラ
   * @param patch マップの上書き
   * @returns 開く前のマップ・ストア・コントローラ
   */
  function open(patch: Partial<MapProject>) {
    const project = { ...createTestMapProject({ chunksX: 3, chunksY: 2 }), tileRoles: {}, ...patch };
    const store = new MapEditorStore(project);
    const before = store.getProject();
    return { before, store, ctrl: new EditorLayerController(store) };
  }

  /** 線 ab（A→B）・cd（C→D）が一直線に並ぶグラフ */
  const LINES = {
    nodes: [gnode('A', 100, 100), gnode('B', 200, 100), gnode('C', 300, 100), gnode('D', 450, 100)],
    edges: [gedge('ab', 'A', 'B'), gedge('cd', 'C', 'D')],
  };

  it('塗りがそろっているマップは、開いただけでは書き換えない', () => {
    const { before, store } = open({});
    expect(store.getProject() === before).toBe(true);
    const bare = open({ tileRoles: undefined });
    expect(bare.store.getProject().tileRoles).toEqual({});
  });

  it('線を選んで始点側の端を別の末端へ重ねると、その線がつながり、選択は線のまま残る', () => {
    const { store, ctrl } = open(LINES);
    ctrl.selection.selectGraphItemById({ kind: 'edge', id: 'cd' });
    expect(ctrl.selection.beginSelectDrag(300, 100)).toBe('node');
    // 自分の反対側の端へは、つなげない
    ctrl.selection.updateSelectDrag(445, 100);
    expect(ctrl.selection.getDragConnectTarget()).toBeNull();
    ctrl.selection.updateSelectDrag(205, 100);
    expect(ctrl.selection.getDragConnectTarget()).toMatchObject({ kind: 'node', id: 'B' });
    ctrl.selection.commitDrag();
    expect(store.getProject().edges.map((e) => [e.id, e.from, e.to])).toEqual([
      ['ab', 'A', 'B'],
      ['cd', 'B', 'D'],
    ]);
    expect(ctrl.selection.getSelectedItem()).toMatchObject({ kind: 'edge', id: 'cd', from: 'B', to: 'D' });
  });

  it('線の終点側の端も、自分の始点へはつなげない', () => {
    const { ctrl } = open(LINES);
    expect(ctrl.selection.beginSelectDrag(450, 100)).toBe('node');
    ctrl.selection.updateSelectDrag(305, 100);
    expect(ctrl.selection.getDragConnectTarget()).toBeNull();
  });

  it('2 本の線がつながる接続点は、別の末端へ重ねてもつながない', () => {
    const edges = [...LINES.edges, gedge('bd', 'B', 'D')];
    const { ctrl } = open({ ...LINES, edges });
    expect(ctrl.selection.beginSelectDrag(200, 100)).toBe('node');
    ctrl.selection.updateSelectDrag(295, 100);
    expect(ctrl.selection.getDragConnectTarget()).toBeNull();
  });

  it('地形は、クリックした列と行のセルを選ぶ', () => {
    const { ctrl } = open({
      terrainCells: Array.from({ length: 24 * 16 }, (_, i) => ({ z: i, slopeEast: true, slopeSouth: true })),
    });
    ctrl.selection.setActiveLayer('elevation');
    expect(ctrl.selection.selectAtWorld(80, 60)).toMatchObject({ kind: 'elevation_cell', rx: 3, ry: 2, z: 51 });
    expect(ctrl.selection.selectAtWorld(0, 0)).toMatchObject({ rx: 0, ry: 0, z: 0 });
    expect(ctrl.selection.selectAtWorld(-1, 60)).toBeNull();
    ctrl.selection.setActiveLayer('tile');
    expect(ctrl.selection.selectAtWorld(5, 5)).toMatchObject({ kind: 'tile_cell', bx: 0, by: 0 });
    ctrl.selection.setActiveLayer('chunk');
    expect(ctrl.selection.selectAtWorld(5, 5)).toMatchObject({ kind: 'chunk_cell', cx: 0, cy: 0 });
  });
});

describe('駅の線の編集', () => {
  /**
   * 線路と道路が 1 本ずつあるマップの編集を始める
   * @returns マップの保管場所と編集処理
   */
  function open() {
    const nodes = [gnode('A', 0, 100), gnode('B', 200, 100), gnode('C', 0, 180), gnode('D', 200, 180)];
    const edges = [gedge('rail', 'A', 'B', { kind: 'rail', roadProfile: 'R2_4L' }), gedge('road', 'C', 'D')];
    const store = new MapEditorStore(createTestMapProject({ chunksX: 1, chunksY: 1, nodes, edges }));
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('graph');
    return { store, ctrl };
  }

  it('線路を駅に変えて名前と形を付け、線路に戻せる', () => {
    const { store, ctrl } = open();
    ctrl.selection.selectAtWorld(100, 100);
    expect(ctrl.selection.updateSelectedEdge({ kind: 'station' })).toBe(true);
    expect(ctrl.selection.getSelectedItem()).toMatchObject({
      edgeKind: 'station',
      stationName: '新駅',
      stationForm: 'elevated',
    });
    ctrl.selection.updateSelectedEdge({ stationName: '東' });
    ctrl.selection.updateSelectedEdge({ stationForm: 'overtrack' });
    ctrl.selection.updateSelectedEdge({ viaductHeightMeters: 20 });
    const named = { kind: 'station', stationName: '東', stationForm: 'overtrack', viaductHeightMeters: 20 };
    expect(store.getProject().edges[0]).toMatchObject(named);
    ctrl.selection.updateSelectedEdge({ kind: 'rail' });
    const [rail] = store.getProject().edges;
    expect([rail.kind, rail.stationName, rail.stationForm]).toEqual(['rail', undefined, undefined]);
    store.undo();
    expect(store.getProject().edges[0]).toMatchObject(named);
  });

  it('歩道の種類を片側ずつ変えられ、元に戻せる', () => {
    const { store, ctrl } = open();
    ctrl.selection.selectAtWorld(100, 180);
    const before = store.getProject().edges[1];
    expect(ctrl.selection.updateSelectedEdge({ sidewalkRight: 'S2_BOULEVARD' })).toBe(true);
    const lined = { sidewalkLeft: before.sidewalkLeft, sidewalkRight: 'S2_BOULEVARD' };
    expect(store.getProject().edges[1]).toMatchObject(lined);
    expect(ctrl.selection.getSelectedItem()).toMatchObject(lined);
    store.undo();
    expect(store.getProject().edges[1]).toEqual(before);
  });

  it('道路は駅に変えない', () => {
    const { store, ctrl } = open();
    ctrl.selection.selectAtWorld(100, 180);
    ctrl.selection.updateSelectedEdge({ kind: 'station' });
    expect(store.getProject().edges[1].kind).toBe('road');
  });

  it('線路の上に駅を描くと、線を重ねずにその区間を駅にし、1 回で元に戻る', () => {
    const { store, ctrl } = open();
    ctrl.selection.setGraphEdgeKind('station');
    expect(ctrl.selection.dragCreateEdge(60, 102, 140, 98)).toMatchObject({
      kind: 'station',
      stationName: '新駅',
      roadProfile: 'R2_4L',
    });
    const rails = store.getProject().edges.filter((e) => e.kind !== 'road');
    expect(rails.map((e) => e.kind).sort()).toEqual(['rail', 'rail', 'station']);
    store.undo();
    expect(store.getProject().edges.map((e) => e.id)).toEqual(['rail', 'road']);
  });

  it('線路の端から先へ描くと、線路につながる高架の駅を足す', () => {
    const { store, ctrl } = open();
    ctrl.selection.setGraphEdgeKind('station');
    ctrl.selection.dragCreateEdge(200, 100, 200, 20);
    const added = store.getProject().edges[2];
    expect(added).toMatchObject({ kind: 'station', from: 'B', elevationMode: 'viaduct', stationName: '新駅' });
    expect(store.getProject().nodes.find((n) => n.id === added.to)?.override).toBe('none');
  });
});
