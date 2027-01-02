import { describe, expect, it } from 'vitest';
import { placeStationPrecinct, planStations } from '../../../src/domain/placement/structures/StationPrecinct';
import type {
  ChunkGridContext,
  EnvOutputAccumulator,
  StationPlan,
} from '../../../src/domain/placement/structures/StructureTypes';
import { collectStationSpans } from '../../../src/domain/rail/railStations';
import { buildStationStructure } from '../../../src/domain/rail/stationStructure';
import type { MapEdge, MapProject } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

type Range = [number, number];

/** 高さ 10m・2 線の高架の線路 */
const VIADUCT: Partial<MapEdge> = {
  kind: 'rail',
  elevationMode: 'viaduct',
  viaductHeightMeters: 10,
  roadProfile: 'R1_2L',
};

/**
 * 区画を長方形に塗る
 * @param role 役割
 * @param x 列の [最初, 最後]
 * @param y 行の [最初, 最後]
 * @returns 区画の役割
 */
function paint(role: string, x: Range, y: Range): Record<string, string> {
  const roles: Record<string, string> = {};
  for (let gx = x[0]; gx <= x[1]; gx++) for (let gy = y[0]; gy <= y[1]; gy++) roles[`${gx},${gy}`] = role;
  return roles;
}

/**
 * x = 300 を南北に通る線路に y = 250〜310 の駅を置き、その両側 30m ずつを駅の区画に塗ったマップ
 * @param rail 線路と駅の線の項目
 * @param over マップの項目
 * @returns マップ
 */
function stationMap(rail: Partial<MapEdge> = {}, over: Partial<MapProject> = {}): MapProject {
  const line = { ...VIADUCT, ...rail };
  return {
    ...createTestMapProject({ chunksX: 2, chunksY: 2 }),
    nodes: [gnode('a', 300, 210), gnode('b', 300, 250), gnode('c', 300, 310), gnode('d', 300, 390)],
    edges: [
      gedge('r0', 'a', 'b', line),
      gedge('s', 'b', 'c', { stationName: '試験', stationForm: 'elevated', ...line, kind: 'station' }),
      gedge('r1', 'c', 'd', line),
    ],
    terrainCells: [],
    zoningAreas: [],
    objects: [],
    tileRoles: { ...paint('plaza', [0, 39], [0, 39]), ...paint('station', [27, 32], [25, 30]) },
    ...over,
  };
}

/**
 * 駅の計画を求める
 * @param project マップ
 * @param surface 地形
 * @returns 駅の計画
 */
function planOf(project: MapProject, surface?: TerrainSurface): StationPlan {
  const plan = planStations(project, new Map(project.nodes.map((n) => [n.id, n])), surface);
  if (!plan) throw new Error('駅の線がありません');
  return plan;
}

/**
 * 小数の誤差を丸める
 * @param values 値
 * @returns 丸めた値
 */
function round(...values: number[]): number[] {
  return values.map((v) => Math.round(v * 1000) / 1000);
}

/**
 * 駅ビルの記述子（チャンクの順）
 * @param plan 駅の計画
 * @returns 記述子
 */
function buildingsOf(plan: StationPlan) {
  return [...plan.chunks.values()].flatMap((c) => c.buildings);
}

/**
 * 駅ビルの部分と、高架下かどうか・上端の標高
 * @param plan 駅の計画
 * @returns 部分の [中心 X, 中心 Y, 幅, 奥行] ごとの一覧
 */
function outline(plan: StationPlan) {
  return buildingsOf(plan).map((b) => {
    const top = b.layers[b.layers.length - 1];
    return {
      under: b.underDeck === true,
      top: round(top.zBottom + top.height)[0],
      parts: b.collisionParts.map((p) => round(p.x, p.y, p.w, p.d)),
    };
  });
}

/**
 * 駅が使うブロック（マップ全体の格子での座標、並べ替え済み）
 * @param plan 駅の計画
 * @returns ブロック
 */
function cellsOf(plan: StationPlan): string[] {
  return [...plan.chunks]
    .flatMap(([key, chunk]) => {
      const [cx, cy] = key.split(',').map(Number);
      return chunk.cells.map(([x, y]) => `${cx * 20 + x},${cy * 20 + y}`);
    })
    .sort();
}

/**
 * 駅ビルの看板（位置・標高・向き・幅）
 * @param plan 駅の計画
 * @returns 看板ごとの [X, Y, Z, 向き [度], 幅]
 */
function gatesOf(plan: StationPlan): number[][] {
  return plan.structure.signs
    .filter((s) => s.style === 'gate')
    .map((s) => round(s.x, s.y, s.z, (s.facing * 180) / Math.PI, s.width));
}

describe('駅ビルの形', () => {
  const plan = planOf(stationMap());

  it('線路の下をコンコース、その両側を高い棟にする', () => {
    const [concourse, tower] = buildingsOf(plan);
    expect(concourse).toMatchObject({
      kind: 'station_complex',
      footprintShape: 'tetromino_l',
      roofShape: 'flat_parapet',
      underDeck: true,
      cx: 1,
      cy: 1,
      bx: 9,
      by: 5,
      x: 300,
      y: 280,
      w: 20,
      d: 60,
      baseZ: 0,
      collisionParts: [{ x: 300, y: 280, w: 20, d: 60 }],
    });
    expect(concourse).not.toHaveProperty('roofEdges');
    expect(tower).toMatchObject({
      cx: 1,
      cy: 1,
      bx: 7,
      by: 5,
      x: 300,
      y: 280,
      w: 60,
      d: 60,
      baseZ: 0,
      collisionParts: [
        { x: 280, y: 280, w: 20, d: 60 },
        { x: 320, y: 280, w: 20, d: 60 },
      ],
    });
    expect(tower).not.toHaveProperty('underDeck');
    expect(tower.roofEdges).toHaveLength(8);
  });

  it('高い棟は、基礎・1F・看板の階・中層階・屋上の縁を、線路の 5.6m 上まで積む', () => {
    const [concourse, tower] = buildingsOf(plan);
    const [base, ground] = [
      { role: 'base', moduleId: 'base_concrete', zBottom: -2, height: 2, repeatY: 1, insetMeters: 0 },
      { role: 'ground', moduleId: 'ground_shop', zBottom: 0, height: 4, repeatY: 1, insetMeters: 0 },
    ];
    const sign = { role: 'lower', moduleId: 'lower_sign', zBottom: 4, repeatY: 1, insetMeters: 0 };
    expect(tower.layers).toEqual([
      base,
      ground,
      { ...sign, height: 3.2 },
      { role: 'mid', moduleId: 'mid_office', zBottom: 7.2, height: expect.closeTo(7.2, 6), repeatY: 2, insetMeters: 0 },
      {
        role: 'crown',
        moduleId: 'crown_parapet',
        zBottom: expect.closeTo(14.4, 6),
        height: 1.2,
        repeatY: 1,
        insetMeters: 0,
      },
    ]);
    // 床版の下面（10 - 0.8）から 0.3m 下まで
    expect(concourse.layers).toEqual([base, ground, { ...sign, height: expect.closeTo(4.9, 6) }]);
  });

  it('向きごとの外壁の中央に、壁から 0.3m 離して駅名の看板を付ける', () => {
    expect(gatesOf(plan)).toEqual([
      [269.7, 280, 5.6, 180, 12],
      [280, 310.3, 5.6, 90, 12],
      [280, 249.7, 5.6, -90, 12],
      [330.3, 280, 5.6, 0, 12],
    ]);
    const narrow = { ...paint('plaza', [0, 39], [0, 39]), ...paint('station', [28, 31], [25, 30]) };
    expect(gatesOf(planOf(stationMap({}, { tileRoles: narrow }))).map(([, , , , width]) => width)).toEqual([
      12, 7.5, 7.5, 12,
    ]);
  });

  it('ホームと上屋・駅名標も出力する', () => {
    const [span] = collectStationSpans(stationMap());
    const { solids, signs } = buildStationStructure(span, () => 10);
    expect(plan.structure.solids).toEqual(solids);
    expect(plan.structure.signs.slice(4)).toEqual(signs);
  });
});

describe('東西の線路の駅', () => {
  /**
   * マップの縦と横を入れ替える
   * @param project マップ
   * @returns 入れ替えたマップ
   */
  function transpose(project: MapProject): MapProject {
    const roles = Object.entries(project.tileRoles ?? {});
    return {
      ...project,
      nodes: project.nodes.map((n) => ({ ...n, x: n.y, y: n.x })),
      tileRoles: Object.fromEntries(roles.map(([key, role]) => [key.split(',').reverse().join(), role])),
    };
  }

  it('南北の駅の縦と横を入れ替えた形の棟と看板にする', () => {
    const plan = planOf(transpose(stationMap()));
    const [concourse, tower] = buildingsOf(plan);
    expect(concourse).toMatchObject({ underDeck: true, bx: 5, by: 9, x: 280, y: 300, w: 60, d: 20 });
    expect(tower).toMatchObject({
      bx: 5,
      by: 7,
      x: 280,
      y: 300,
      w: 60,
      d: 60,
      collisionParts: [
        { x: 280, y: 280, w: 60, d: 20 },
        { x: 280, y: 320, w: 60, d: 20 },
      ],
    });
    const gates = gatesOf(plan).sort((p, q) => p[3] - q[3]);
    expect(gates).toEqual([
      [280, 269.7, 5.6, -90, 12],
      [310.3, 280, 5.6, 0, 12],
      [280, 330.3, 5.6, 90, 12],
      [249.7, 280, 5.6, 180, 12],
    ]);
  });

  it('区画を塗らなければ、線の端より先を含めず、ホームの下だけを使う', () => {
    const map = stationMap({}, { tileRoles: paint('plaza', [0, 39], [0, 39]) });
    /**
     * ブロックの列と行を入れ替える
     * @param cells ブロック
     * @returns 入れ替えて並べ直したブロック
     */
    const swapped = (cells: string[]) => cells.map((key) => key.split(',').reverse().join()).sort();
    expect(cellsOf(planOf(transpose(map)))).toEqual(swapped(cellsOf(planOf(map))));
  });
});

describe('線路の高さと駅ビル', () => {
  const towers = [
    [280, 280, 20, 60],
    [320, 280, 20, 60],
  ];

  it('地面の線路では、下に何も作らず、高い棟を 12m にする', () => {
    expect(outline(planOf(stationMap({ elevationMode: 'ground' })))).toEqual([
      { under: false, top: 12, parts: towers },
    ]);
  });

  it.each([
    ['5m を取れない線路の下には作らない', 6, []],
    ['低い線路の下は、床版のすぐ下まで', 7, [5.9]],
    ['高い線路の下は、地面から 9m まで', 20, [9]],
  ])('%s', (_label, customHeightMeters, expected) => {
    const parts = outline(planOf(stationMap({ elevationMode: 'custom', customHeightMeters })));
    expect(parts.filter((p) => p.under).map((p) => p.top)).toEqual(expected);
  });

  it('地形が無いときは、線路の始点のノードの標高から測る', () => {
    const base = stationMap();
    const nodes = base.nodes.map((n) => ({ ...n, z: n.id === 'b' ? 3 : 0 }));
    expect(outline(planOf({ ...base, nodes })).map((p) => p.top)).toEqual([9, 18.6]);
    // 線路の始点のノードが見つからなければ 0m とみなす
    expect(planStations(base, new Map(), undefined)?.chunks.size).toBe(1);
  });

  it('坂では、地面は平均・基礎は最低、棟はいちばん高い線路、コンコースはいちばん低い線路に合わせる', () => {
    /**
     * 東と南へ上る地面
     * @param x X 座標
     * @param y Y 座標
     * @returns 標高
     */
    const heightAt = (x: number, y: number) => x / 100 + y / 1000;
    const surface = { heightAt, meshHeightAt: heightAt } as unknown as TerrainSurface;
    const plan = planOf(stationMap(), surface);
    const [concourse, tower] = buildingsOf(plan);
    // 中心 (300, 280) の標高
    expect(tower.baseZ).toBeCloseTo(3.28, 6);
    // 北西の端のブロック (275, 255) の標高から 2m 下
    expect(tower.layers[0].zBottom).toBeCloseTo(2.75 + 0.255 - 2, 6);
    const crown = tower.layers[4];
    expect(crown.zBottom + crown.height).toBeCloseTo(3 + 0.31 + 10 + 5.6, 6);
    // 線路に近い北西のブロック (285, 255) での床版の下面から 0.3m 下
    const roof = concourse.layers[2];
    expect(roof.zBottom + roof.height).toBeCloseTo(2.85 + 0.255 + 10 - 0.8 - 0.3, 6);
    expect(gatesOf(plan)[0][2]).toBeCloseTo(3.28 + 5.6, 6);
  });

  it('人工地盤の駅では、人工地盤の上面を屋上の高さにする', () => {
    expect(outline(planOf(stationMap({ stationForm: 'overtrack' }))).map((p) => p.top)).toEqual([8.9, 17.4]);
  });

  /**
   * 駅を東西に横切る線を足す
   * @param over 線の項目
   * @returns マップ
   */
  function withCrossing(over: Partial<MapEdge>): MapProject {
    const base = stationMap();
    const nodes = [...base.nodes, gnode('w', 210, 280), gnode('e', 390, 280)];
    return { ...base, nodes, edges: [...base.edges, gedge('t', 'w', 'e', { ...VIADUCT, ...over })] };
  }

  it('ほかの線路の下は、道床の外 1.2m までをコンコースにする', () => {
    const plan = planOf(withCrossing({ elevationMode: 'custom', customHeightMeters: 8 }));
    expect(outline(plan)).toEqual([
      {
        under: true,
        top: 8.9,
        parts: [
          [300, 262.6, 20, 25.2],
          [300, 297.4, 20, 25.2],
        ],
      },
      {
        under: true,
        top: 6.9,
        parts: [[300, 280, 60, 9.6]],
      },
      {
        under: false,
        top: 15.6,
        parts: [
          [280, 262.6, 20, 25.2],
          [280, 297.4, 20, 25.2],
          [320, 262.6, 20, 25.2],
          [320, 297.4, 20, 25.2],
        ],
      },
    ]);
  });

  it('屋上より高い線路の下では、棟を低くしない', () => {
    const parts = outline(planOf(withCrossing({ viaductHeightMeters: 20 }))).filter((p) => !p.under);
    expect(parts.map((p) => p.top)).toEqual([15.6, 15.6]);
  });
});

describe('駅が使うブロック', () => {
  /** 駅の区画を塗らない地面 */
  const PLAZA = paint('plaza', [0, 39], [0, 39]);

  it('区画を塗らなければ、ホームの下だけを使う（線の端より先のブロックは含めない）', () => {
    const under = Object.keys(paint('station', [29, 30], [25, 30])).sort();
    expect(cellsOf(planOf(stationMap({}, { tileRoles: PLAZA })))).toEqual(under);
    const base = stationMap({}, { tileRoles: PLAZA });
    /**
     * 駅の両端を変えたときに使うブロックの行
     * @param from 北の端
     * @param to 南の端
     * @returns 最初と最後の行
     */
    const rowsOf = (from: number, to: number) => {
      const nodes = base.nodes.map((n) => ({ ...n, y: ({ b: from, c: to } as Record<string, number>)[n.id] ?? n.y }));
      const rows = cellsOf(planOf({ ...base, nodes })).map((key) => Number(key.split(',')[1]));
      return [Math.min(...rows), Math.max(...rows)];
    };
    // ブロックの中心は 5m の位置。端がちょうど中心なら含め、1m 手前で終われば含めない
    expect(rowsOf(255, 305)).toEqual([25, 30]);
    expect(rowsOf(256, 304)).toEqual([26, 29]);
  });

  it('ホームの下の公園と水域は、そのまま残す', () => {
    const tileRoles = { ...PLAZA, '29,25': 'park', '30,30': 'water' };
    const cells = cellsOf(planOf(stationMap({}, { tileRoles })));
    expect(cells).toHaveLength(10);
    expect(cells).not.toContain('29,25');
    expect(cells).not.toContain('30,30');
  });

  it('上下左右に接する商業の区画を 1 列だけ取り込み、斜めの区画は取り込まない', () => {
    const cells = cellsOf(planOf(stationMap({}, { tileRoles: paint('commercial', [0, 39], [0, 39]) })));
    const expected = {
      ...paint('x', [28, 31], [25, 30]),
      ...paint('x', [29, 30], [24, 31]),
    };
    expect(cells).toEqual(Object.keys(expected).sort());
  });

  it('マップの外の区画は取り込まない', () => {
    const tileRoles = paint('commercial', [-1, 20], [-1, 20]);
    /**
     * 1 チャンクのマップの隅に駅を置いたときに使うブロック
     * @param x 線路の X 座標
     * @param from 駅の北の端
     * @param to 駅の南の端
     * @returns ブロック
     */
    const corner = (x: number, from: number, to: number) => {
      const spec = createTestMapProject({ chunksX: 1, chunksY: 1 }).spec;
      const nodes = [gnode('b', x, from), gnode('c', x, to)];
      const edges = [gedge('s', 'b', 'c', { ...VIADUCT, kind: 'station' })];
      return cellsOf(planOf(stationMap({}, { spec, nodes, edges, tileRoles })));
    };
    const [west, east] = [paint('x', [0, 2], [0, 1]), paint('x', [17, 19], [18, 19])];
    expect(corner(10, 0, 20)).toEqual(Object.keys({ ...west, '0,2': 'x', '1,2': 'x' }).sort());
    expect(corner(190, 180, 200)).toEqual(Object.keys({ ...east, '18,17': 'x', '19,17': 'x' }).sort());
  });

  it('離れた 2 つの駅を別々の棟にし、どの駅にも届かない区画は使わない', () => {
    const base = stationMap({}, { tileRoles: { ...PLAZA, ...paint('station', [2, 4], [2, 4]) } });
    const nodes = [...base.nodes, gnode('p', 100, 250), gnode('q', 100, 310)];
    const second = gedge('s2', 'p', 'q', { ...VIADUCT, kind: 'station', viaductHeightMeters: 20 });
    const plan = planOf({ ...base, nodes, edges: [...base.edges, second] });
    expect([...plan.chunks.keys()].sort()).toEqual(['0,1', '1,1']);
    expect(cellsOf(plan)).toEqual(
      Object.keys({ ...paint('x', [29, 30], [25, 30]), ...paint('x', [9, 10], [25, 30]) }).sort(),
    );
    expect(plan.chunks.get('0,1')?.buildings.map((b) => [b.bx, b.by, b.x])).toEqual([[9, 5, 100]]);
  });

  it('区画がすべて道路に掛かる駅では、駅ビルを作らない', () => {
    const base = stationMap({}, { tileRoles: PLAZA });
    const nodes = [
      ...base.nodes.map((n) => (n.id === 'c' ? { ...n, y: 270 } : n)),
      gnode('w', 210, 260),
      gnode('e', 390, 260),
    ];
    const plan = planOf({ ...base, nodes, edges: [...base.edges, gedge('road', 'w', 'e')] });
    expect(buildingsOf(plan)).toEqual([]);
    expect(cellsOf(plan)).toHaveLength(4);
  });
});

describe('駅の計画の使い回しと配置', () => {
  it('同じ入力では前回の計画を返し、区画や地形が変われば求め直す', () => {
    const project = stationMap();
    const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));
    const first = planStations(project, nodeMap, undefined);
    expect(planStations(project, nodeMap, undefined)).toBe(first);
    const tileRoles = paint('plaza', [0, 39], [0, 39]);
    const repainted = planStations({ ...project, tileRoles }, nodeMap, undefined);
    expect(repainted?.chunks.get('1,1')?.cells).toHaveLength(12);
    /** @returns 標高 */
    const heightAt = () => 1;
    const surface = { heightAt, meshHeightAt: heightAt } as unknown as TerrainSurface;
    expect(planStations({ ...project, tileRoles }, nodeMap, surface)?.chunks.get('1,1')?.buildings[0].baseZ).toBe(1);
  });

  it.each([
    [false, 2],
    [true, 0],
  ])('使ったブロックを広場として埋める（建物を省く: %s）', (skipBuildings, buildingCount) => {
    const project = stationMap();
    const ctx = { occupied: new Uint8Array(400), surfaceKinds: [] as string[] };
    const out = {
      includeVisualDetails: true,
      skipBuildings,
      stationPlan: planOf(project),
      buildings: [] as unknown[],
      plazaPads: [] as Array<{ x: number; y: number }>,
    };
    /**
     * チャンク 1 つ分の駅を置く
     * @param cx チャンク X
     */
    const place = (cx: number): void => {
      placeStationPrecinct(
        project,
        undefined,
        ctx as unknown as ChunkGridContext,
        cx,
        1,
        out as unknown as EnvOutputAccumulator,
      );
    };
    place(0);
    expect(out.plazaPads).toEqual([]);
    place(1);
    expect(ctx.occupied.reduce((sum, v) => sum + v, 0)).toBe(36);
    expect(ctx.surfaceKinds.filter((kind) => kind === 'plaza')).toHaveLength(36);
    expect(ctx.occupied[5 * 20 + 7]).toBe(1);
    expect(out.buildings).toHaveLength(buildingCount);
    expect(out.plazaPads.length).toBeGreaterThanOrEqual(36);
  });
});
