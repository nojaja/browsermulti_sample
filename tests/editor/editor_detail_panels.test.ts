// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BiomeDefinition, MapProject } from '../../src/domain/schema/mapSchema';
import type { EditorLayerController, SelectedItemDetail } from '../../src/editor/EditorLayerController';
import { renderMetaInfoPanel } from '../../src/editor/MetaInfoPanel';
import { renderSelectionDetail } from '../../src/editor/SelectionDetailPanel';
import { createTestMapProject } from '../helpers/world/testMapProject';

const NODE = { kind: 'node', id: 'n1', x: 10, y: 20, z: 3 };
const LAMP = { kind: 'object', id: 'o1', x: 1, y: 2, z: 4, objectKind: 'lamp', rotationRad: 0, heightMode: 'terrain' };
const EDGE = {
  kind: 'edge',
  id: 'e1',
  edgeKind: 'road',
  from: 'a',
  to: 'b',
  geometryType: 'line',
  roadProfile: 'R2_4L',
  elevationMode: 'ground',
  sidewalkLeft: 'S1_STANDARD',
  sidewalkRight: 'NONE',
};
const ELEVATION = {
  kind: 'elevation_cell',
  rx: 5,
  ry: 6,
  z: 7.5,
  slopeNorth: true,
  slopeEast: false,
  slopeSouth: true,
  slopeWest: false,
};
const BIOMES: BiomeDefinition[] = [
  { id: 'neon', name: 'ネオン街', color: '#112233' },
  { id: 'home', name: '住宅地', goodCarCount: 9, policePedCount: 3 },
];

const ELEV_Z = '#detail-elev-z';
const OBJ_ROT = '#detail-obj-rot';
const SPEC_ID = '#meta-spec-id';
const SIDEWALK_BOTH = '#detail-edge-sidewalk-both';
const TRAIN = '#meta-spec-train';

let panel: HTMLElement;

beforeEach(() => {
  panel = document.createElement('div');
});

/**
 * 選択中の項目の詳細を描く
 * @param sel 選択中の項目
 * @param deleted 削除できるか
 * @returns 編集処理と再描画の記録
 */
function showDetail(sel: object | null, deleted = true) {
  const calls = {
    updateSelectedNode: vi.fn(),
    updateSelectedObject: vi.fn(),
    updateSelectedChunkBiome: vi.fn(),
    updateSelectedTileRole: vi.fn(),
    updateSelectedElevation: vi.fn(),
    updateSelectedEdge: vi.fn(),
    mergeAtSelectedNode: vi.fn(() => true),
    deleteSelected: vi.fn(() => deleted),
  };
  const onEdited = vi.fn();
  renderSelectionDetail(
    panel,
    sel as SelectedItemDetail | null,
    { ...calls, selection: calls } as unknown as EditorLayerController,
    onEdited,
    BIOMES,
  );
  return { ...calls, onEdited };
}

/**
 * 入力欄を取り出す
 * @param selector 要素の指定
 * @returns 入力欄
 */
const field = (selector: string) => panel.querySelector(selector) as HTMLInputElement;

/**
 * 入力欄を書き換えて確定する
 * @param selector 要素の指定
 * @param value 値
 */
function change(selector: string, value: string): void {
  field(selector).value = value;
  field(selector).dispatchEvent(new Event('change'));
}

/**
 * 選択済みの印が付いた選択肢の値（happy-dom の select.value は、先頭が空欄だと正しくない）
 * @param selector 要素の指定
 * @returns 値
 */
const chosen = (selector: string) => field(`${selector} option[selected]`).value;

/**
 * 選択欄の選択肢と、選ばれている値
 * @param selector 要素の指定
 * @returns [値の並び, 選ばれている値]
 */
function optionsOf(selector: string): [string[], string] {
  const select = panel.querySelector(selector) as HTMLSelectElement;
  return [Array.from(select.options, (o) => o.value), chosen(selector)];
}

describe('選択中の項目の表示', () => {
  it.each<[string, object | null]>([
    ['未選択', null],
    ['交差点', { ...NODE, override: 'scramble' }],
    ['街灯', LAMP],
    ['高さを手動で決めた武器', { ...LAMP, objectKind: 'pickup_weapon', weaponId: 'smg', heightMode: 'manual' }],
    ['車両', { ...LAMP, objectKind: 'vehicle', subKind: 'bus', rotationRad: 1 }],
    ['チャンク', { kind: 'chunk_cell', cx: 1, cy: 2, biomeId: 'home' }],
    ['区画', { kind: 'tile_cell', bx: 3, by: 4, role: 'park' }],
    ['標高', ELEVATION],
    ['道路', EDGE],
    ['一方通行の高架', { ...EDGE, roadProfile: 'R1_1L', elevationMode: 'viaduct', viaductHeightMeters: 30 }],
    ['高さを指定した曲線', { ...EDGE, geometryType: 'spline', elevationMode: 'custom', customHeightMeters: 5 }],
  ])('%sの詳細を保つ', (_label, sel) => {
    showDetail(sel);
    expect(panel.innerHTML).toMatchSnapshot();
  });

  it.each<[string, object, string]>([
    ['チャンク', { kind: 'chunk_range', minCx: 1, maxCx: 3, minCy: 2, maxCy: 5 }, '(1..3, 2..5) [12件]'],
    ['区画', { kind: 'tile_range', minBx: 0, maxBx: 1, minBy: 4, maxBy: 4 }, '(0..1, 4..4) [2件]'],
    ['標高', { kind: 'elevation_range', minRx: 2, maxRx: 4, minRy: 3, maxRy: 5 }, '(2..4, 3..5) [9件]'],
  ])('%sの範囲選択では、範囲と件数を出す', (_label, sel, text) => {
    showDetail(sel);
    expect(panel.textContent).toContain(text);
  });

  it('範囲の中で値が混在していれば空欄に、そろっていればその値にする', () => {
    const range = { minCx: 0, maxCx: 1, minCy: 0, maxCy: 1, minBx: 0, maxBx: 1, minBy: 0, maxBy: 1 };
    const selected = (['chunk_range', 'tile_range'] as const).flatMap((kind) =>
      [null, kind === 'chunk_range' ? 'neon' : 'water'].map((common) => {
        showDetail({ kind, ...range, commonBiomeId: common, commonRole: common });
        return chosen('select');
      }),
    );
    expect(selected).toEqual(['', 'neon', '', 'water']);
    showDetail({
      kind: 'elevation_range',
      minRx: 0,
      maxRx: 1,
      minRy: 0,
      maxRy: 1,
      commonZ: null,
      commonSlopeNorth: null,
      commonSlopeEast: true,
      commonSlopeSouth: false,
      commonSlopeWest: null,
    });
    expect(field(ELEV_Z).value).toBe('');
    expect(['sn', 'se', 'ss', 'sw'].map((id) => chosen(`#detail-elev-${id}`))).toEqual(['', 'true', 'false', '']);
  });

  it('指定の無い項目は、既定の選択肢を選んで見せる', () => {
    showDetail({ ...LAMP, objectKind: 'pickup_weapon' });
    expect(optionsOf('#detail-obj-weapon')[1]).toBe('pistol');
    showDetail({ ...LAMP, objectKind: 'vehicle' });
    expect(optionsOf('#detail-obj-vehicle')[1]).toBe('taxi');
    showDetail({ ...EDGE, elevationMode: 'custom' });
    expect(field('#detail-edge-custom-height').value).toBe('0');
    showDetail({ ...EDGE, edgeKind: 'river', riverWidthMeters: 24 });
    expect(field('#detail-edge-river-width').value).toBe('24');
    expect(document.querySelector('#detail-edge-profile')).toBeNull();
    showDetail({ ...EDGE, roadProfile: 'R1_1L', elevationMode: 'viaduct' });
    expect(optionsOf('#detail-edge-oneway')).toEqual([['forward', 'backward'], 'forward']);
    expect(optionsOf('#detail-edge-viaduct-height')).toEqual([['10', '20', '30', '40', '50', '60'], '10']);
  });

  it('両側の歩道は、左右がそろっているときだけその種類を見せる', () => {
    showDetail({ ...EDGE, sidewalkLeft: 'S2_BOULEVARD', sidewalkRight: 'S2_BOULEVARD' });
    expect(chosen(SIDEWALK_BOTH)).toBe('S2_BOULEVARD');
    showDetail({ ...EDGE, sidewalkLeft: 'S2_BOULEVARD', sidewalkRight: 'S1_STANDARD' });
    const sides = ['both', 'left', 'right'].map((side) => chosen(`#detail-edge-sidewalk-${side}`));
    expect(sides).toEqual(['', 'S2_BOULEVARD', 'S1_STANDARD']);
    showDetail({ ...EDGE, edgeKind: 'railway' });
    expect(panel.querySelector(SIDEWALK_BOTH)).toBeNull();
  });

  it('向きは 0.1 度単位に丸めて見せる', () => {
    showDetail({ ...LAMP, rotationRad: 1 });
    expect(field(OBJ_ROT).value).toBe('57.3');
  });
});

describe('選択中の項目の編集', () => {
  it.each<[string, object, string, string, string, unknown]>([
    ['交差点の種類', NODE, '#detail-node-override', 'none', 'updateSelectedNode', { override: 'none' }],
    ['交差点を通常へ', NODE, '#detail-node-override', '', 'updateSelectedNode', { override: undefined }],
    ['向き', LAMP, OBJ_ROT, '180', 'updateSelectedObject', { rotationRad: Math.PI }],
    ['高さの決め方', LAMP, '#detail-obj-height-mode', 'manual', 'updateSelectedObject', { heightMode: 'manual' }],
    ['手動の高さ', { ...LAMP, heightMode: 'manual' }, '#detail-obj-z', '2.5', 'updateSelectedObject', { z: 2.5 }],
    [
      '出入口の駅名',
      { ...LAMP, objectKind: 'subway_entrance', stationName: '試験' },
      '#detail-obj-station-name',
      '別の駅',
      'updateSelectedObject',
      { stationName: '別の駅' },
    ],
    [
      '武器',
      { ...LAMP, objectKind: 'pickup_weapon' },
      '#detail-obj-weapon',
      'rocket',
      'updateSelectedObject',
      { weaponId: 'rocket' },
    ],
    [
      '車種',
      { ...LAMP, objectKind: 'vehicle' },
      '#detail-obj-vehicle',
      'tank',
      'updateSelectedObject',
      { subKind: 'tank' },
    ],
    ['街の種類', { kind: 'chunk_cell', cx: 0, cy: 0 }, 'select', 'home', 'updateSelectedChunkBiome', 'home'],
    ['区画の役割', { kind: 'tile_cell', bx: 0, by: 0 }, 'select', 'office', 'updateSelectedTileRole', 'office'],
    ['標高', ELEVATION, ELEV_Z, '-3', 'updateSelectedElevation', { z: -3 }],
    ['北の坂', ELEVATION, '#detail-elev-sn', 'false', 'updateSelectedElevation', { slopeNorth: false }],
    ['東の坂', ELEVATION, '#detail-elev-se', 'true', 'updateSelectedElevation', { slopeEast: true }],
    ['南の坂', ELEVATION, '#detail-elev-ss', 'false', 'updateSelectedElevation', { slopeSouth: false }],
    ['西の坂', ELEVATION, '#detail-elev-sw', 'true', 'updateSelectedElevation', { slopeWest: true }],
    ['線の描き方', EDGE, '#detail-edge-geometry', 'spline', 'updateSelectedEdge', { geometryType: 'spline' }],
    ['車線数', EDGE, '#detail-edge-profile', 'R1_2L', 'updateSelectedEdge', { roadProfile: 'R1_2L' }],
    [
      '両側の歩道',
      EDGE,
      SIDEWALK_BOTH,
      'S2_BOULEVARD',
      'updateSelectedEdge',
      { sidewalkLeft: 'S2_BOULEVARD', sidewalkRight: 'S2_BOULEVARD' },
    ],
    [
      '右手側の歩道',
      EDGE,
      '#detail-edge-sidewalk-left',
      'S2_BOULEVARD',
      'updateSelectedEdge',
      { sidewalkLeft: 'S2_BOULEVARD' },
    ],
    [
      '左手側の歩道',
      EDGE,
      '#detail-edge-sidewalk-right',
      'S2_BOULEVARD',
      'updateSelectedEdge',
      { sidewalkRight: 'S2_BOULEVARD' },
    ],
    [
      '進行方向',
      { ...EDGE, roadProfile: 'R1_1L' },
      '#detail-edge-oneway',
      'backward',
      'updateSelectedEdge',
      { onewayDirection: 'backward' },
    ],
    ['道路の標高', EDGE, '#detail-edge-elev', 'ramp', 'updateSelectedEdge', { elevationMode: 'ramp' }],
    [
      '高架の高さ',
      { ...EDGE, elevationMode: 'viaduct' },
      '#detail-edge-viaduct-height',
      '40',
      'updateSelectedEdge',
      { viaductHeightMeters: 40 },
    ],
    [
      '指定した高さ',
      { ...EDGE, elevationMode: 'custom' },
      '#detail-edge-custom-height',
      '-8',
      'updateSelectedEdge',
      { customHeightMeters: -8 },
    ],
    [
      '川幅',
      { ...EDGE, edgeKind: 'river', riverWidthMeters: 20 },
      '#detail-edge-river-width',
      '30',
      'updateSelectedEdge',
      { riverWidthMeters: 30 },
    ],
  ])('%sを変えると、反映して描き直す', (_label, sel, selector, value, method, expected) => {
    const calls = showDetail(sel);
    change(selector, value);
    expect((calls as unknown as Record<string, ReturnType<typeof vi.fn>>)[method].mock.calls).toEqual([[expected]]);
    expect(calls.onEdited).toHaveBeenCalledTimes(1);
  });

  it.each<[string, object, string]>([
    ['街の種類', { kind: 'chunk_cell', cx: 0, cy: 0, biomeId: 'home' }, 'select'],
    ['区画の役割', { kind: 'tile_cell', bx: 0, by: 0, role: 'park' }, 'select'],
    ['標高', ELEVATION, ELEV_Z],
    ['坂', ELEVATION, '#detail-elev-sn'],
    ['両側の歩道', EDGE, SIDEWALK_BOTH],
  ])('%sを空欄にしても、何も変えない', (_label, sel, selector) => {
    const { onEdited, ...calls } = showDetail(sel);
    change(selector, '');
    expect(Object.values(calls).flatMap((fn) => fn.mock.calls)).toEqual([]);
    expect(onEdited).not.toHaveBeenCalled();
  });

  it.each([
    ['0', 90],
    ['300', 30],
  ])('+90° を押すと、%s 度から 1 周の範囲で回す', (from, to) => {
    const calls = showDetail(LAMP);
    field(OBJ_ROT).value = from;
    field('#detail-obj-rot90').click();
    expect(calls.updateSelectedObject).toHaveBeenCalledWith({ rotationRad: expect.closeTo((to * Math.PI) / 180, 9) });
    expect(calls.onEdited).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['交差点', NODE],
    ['配置物', LAMP],
    ['線', EDGE],
  ])('%sは削除でき、削除できたときだけ描き直す', (_label, sel) => {
    const edited = [true, false].map((deleted) => {
      const calls = showDetail(sel, deleted);
      field('#detail-delete-btn').click();
      expect(calls.deleteSelected).toHaveBeenCalledTimes(1);
      return calls.onEdited.mock.calls.length;
    });
    expect(edited).toEqual([1, 0]);
  });
});

describe('マップの基本情報の編集', () => {
  /**
   * 基本情報を描く
   * @param over プロジェクトの上書き
   * @returns 更新と再描画の記録
   */
  function showMeta(over: Partial<MapProject> = {}) {
    const updateMetaSpec = vi.fn();
    const onChanged = vi.fn();
    const project = { ...createTestMapProject({ chunksX: 2, chunksY: 3, biomes: BIOMES }), ...over };
    renderMetaInfoPanel(panel, project, { updateMetaSpec } as unknown as EditorLayerController, onChanged);
    return { updateMetaSpec, onChanged };
  }

  /** 台数・人数の欄（class の末尾）と、指定が無いときの値 */
  const COUNTS = {
    'good-car': '4',
    'bad-car': '6',
    'police-car': '1',
    'hansya-car': '0',
    civilian: '20',
    'police-ped': '0',
    carthief: '0',
    mugger: '0',
    'side-by-side-walker': '0',
    'hansya-char': '0',
  };

  it('入力欄の並びと見た目を保つ', () => {
    showMeta();
    expect(panel.innerHTML).toMatchSnapshot();
  });

  it('マップ ID が無ければプロジェクトの ID を、どちらも無ければ空欄を見せる', () => {
    const { spec } = createTestMapProject({ chunksX: 1, chunksY: 1 });
    const noId = { ...spec, id: undefined };
    showMeta({ spec: noId, id: 'outer' });
    expect(field(SPEC_ID).value).toBe('outer');
    showMeta({ spec: { ...noId, hasCircularTrain: true }, id: undefined });
    expect(field(SPEC_ID).value).toBe('');
    expect(field(TRAIN).checked).toBe(true);
  });

  it.each([
    ['id', ' town ', { id: 'town' }],
    ['name', ' 町 ', { name: ' 町 ' }],
    ['desc', '説明', { description: '説明' }],
    ['cx', '5', { chunksX: 5 }],
    ['cy', '6', { chunksY: 6 }],
    ['seed', '77', { seed: 77 }],
    ['seed', '', { seed: 0 }],
  ])('%s の欄を「%s」にすると、その項目だけを更新する', (id, value, expected) => {
    const { updateMetaSpec, onChanged } = showMeta();
    change(`#meta-spec-${id}`, value);
    expect(updateMetaSpec.mock.calls).toEqual([[expected]]);
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it('環状鉄道の有無を切り替える', () => {
    const { updateMetaSpec } = showMeta();
    expect(field(TRAIN).checked).toBe(false);
    field(TRAIN).checked = true;
    field(TRAIN).dispatchEvent(new Event('change'));
    expect(updateMetaSpec.mock.calls).toEqual([[{ hasCircularTrain: true }]]);
  });

  it('指定の無い台数・人数は既定の値を、指定があればその値を見せる', () => {
    showMeta();
    const [neon, home] = panel.querySelectorAll('[data-biome-idx]');
    /**
     * 1 行の台数・人数
     * @param row 行
     * @returns 欄ごとの値
     */
    const countsOf = (row: Element) =>
      Object.fromEntries(
        Object.keys(COUNTS).map((cls) => [cls, (row.querySelector(`.meta-biome-${cls}`) as HTMLInputElement).value]),
      );
    expect(countsOf(neon)).toEqual(COUNTS);
    expect(countsOf(home)).toEqual({ ...COUNTS, 'good-car': '9', 'police-ped': '3' });
  });

  it('街の種類を編集すると、0 以上の整数へ丸めて全行を更新する', () => {
    const { updateMetaSpec, onChanged } = showMeta();
    field('.meta-biome-name').value = '新しい街';
    field('.meta-biome-color').value = '#445566';
    field('.meta-biome-bad-car').value = '-3';
    field('.meta-biome-id').value = ' ';
    change('.meta-biome-civilian', '7.6');
    const [{ biomes }] = updateMetaSpec.mock.lastCall as [{ biomes: BiomeDefinition[] }];
    // ID を空にしたときは、元の ID を残す
    expect(biomes[0]).toEqual({
      id: 'neon',
      name: '新しい街',
      color: '#445566',
      goodCarCount: 4,
      badCarCount: 0,
      policeCarCount: 1,
      hansyaCarCount: 0,
      civilianCount: 8,
      policePedCount: 0,
      carthiefCount: 0,
      muggerCount: 0,
      sideBySideWalkerCount: 0,
      hansyaCharCount: 0,
    });
    expect(biomes[1]).toMatchObject({ id: 'home', color: '#64748b', goodCarCount: 9 });
    expect(onChanged).toHaveBeenCalledTimes(1);
    change('.meta-biome-id', ' core ');
    expect(updateMetaSpec.mock.lastCall?.[0].biomes[0].id).toBe('core');
  });

  it('街の種類を末尾に足す', () => {
    const { updateMetaSpec, onChanged } = showMeta();
    field('#meta-biome-add').click();
    const [{ biomes }] = updateMetaSpec.mock.lastCall as [{ biomes: BiomeDefinition[] }];
    expect(biomes.slice(0, 2)).toEqual(BIOMES);
    expect(biomes[2]).toEqual({
      id: 'biome_3',
      name: '新規バイオーム 3',
      color: '#38bdf8',
      goodCarCount: 4,
      badCarCount: 6,
      policeCarCount: 1,
      hansyaCarCount: 0,
      civilianCount: 20,
    });
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it('押した行の街の種類を消すが、最後の 1 つは消さない', () => {
    const { updateMetaSpec, onChanged } = showMeta();
    panel.querySelectorAll<HTMLElement>('.meta-biome-del')[1].click();
    expect(updateMetaSpec.mock.calls).toEqual([[{ biomes: [BIOMES[0]] }]]);
    expect(onChanged).toHaveBeenCalledTimes(1);
    const { spec } = createTestMapProject({ chunksX: 1, chunksY: 1 });
    const last = showMeta({ spec: { ...spec, biomes: [BIOMES[1]] } });
    field('.meta-biome-del').click();
    expect(last.updateMetaSpec).not.toHaveBeenCalled();
    expect(last.onChanged).not.toHaveBeenCalled();
  });
});

describe('線の結合ボタンと線路の種類', () => {
  const MERGE = '#detail-node-merge';
  const RAIL_KIND = '#detail-edge-rail-kind';
  const STATION_NAME = '#detail-edge-station-name';

  it('つながる線が 2 本のときだけ結合ボタンを出し、押すと結合する', () => {
    showDetail(NODE);
    expect(panel.querySelector(MERGE)).toBeNull();
    const { mergeAtSelectedNode, onEdited } = showDetail({ ...NODE, merge: { differs: true } });
    expect(panel.textContent).toContain('長い方の線に合わせます');
    field(MERGE).click();
    expect([mergeAtSelectedNode, onEdited].map((f) => f.mock.calls.length)).toEqual([1, 1]);
  });

  it.each([
    ['kind', '種類が違う'],
    ['loop', '輪になる'],
  ])('結合できない組（%s）では、押せないボタンと理由を出す', (block, reason) => {
    showDetail({ ...NODE, merge: { block, differs: false } });
    expect(field(MERGE).disabled).toBe(true);
    expect(panel.textContent).toContain(reason);
  });

  it('線路と駅を切り替え、駅だけに駅名と形の欄を出す', () => {
    const { updateSelectedEdge } = showDetail({ ...EDGE, edgeKind: 'railway' });
    expect(chosen(RAIL_KIND)).toBe('railway');
    expect(panel.querySelector(STATION_NAME)).toBeNull();
    change(RAIL_KIND, 'station');
    expect(updateSelectedEdge).toHaveBeenLastCalledWith({ kind: 'station' });
    const station = showDetail({ ...EDGE, edgeKind: 'station', stationName: '"東"<b>', stationForm: 'overtrack' });
    expect(panel.innerHTML).toContain('グラフ線 (station)');
    expect([field(STATION_NAME).value, chosen('#detail-edge-station-form')]).toEqual(['"東"<b>', 'overtrack']);
    change(STATION_NAME, '西');
    change('#detail-edge-station-form', 'elevated');
    change(RAIL_KIND, 'railway');
    expect(station.updateSelectedEdge.mock.calls).toEqual([
      [{ stationName: '西' }],
      [{ stationForm: 'elevated' }],
      [{ kind: 'rail' }],
    ]);
  });
});
