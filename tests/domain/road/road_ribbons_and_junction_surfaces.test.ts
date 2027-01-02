import { describe, expect, it } from 'vitest';
import type { DeckArea } from '../../../src/domain/road/barrierOpenings';
import type { Vec2 } from '../../../src/domain/road/centerline';
import { buildJunctionSurfaces } from '../../../src/domain/road/network/JunctionSurfaces';
import {
  createSinks,
  type GroundNodeLevel,
  type ProceduralRoadMeshData,
  type Sinks,
  type TerrainRef,
} from '../../../src/domain/road/network/NetworkTypes';
import { buildEdgeRibbons, pushEdgeWarnings } from '../../../src/domain/road/network/RoadRibbons';
import type { LayoutEdge, LayoutNode } from '../../../src/domain/road/roadLayout';
import { buildRoadNetworkGeometry, roadWarningSeverity } from '../../../src/domain/road/roadNetwork';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { flatMeshPart } from '../../helpers/rendering/meshTerrain';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

/**
 * 小数 4 桁に丸める
 * @param v 値
 * @returns 丸めた値
 */
const r4 = (v: number): number => Math.round(v * 1e4) / 1e4 + 0;

/**
 * 海抜 0m の平らな地面
 * @returns 0m
 */
const seaLevel = (): number => 0;

/**
 * 平らな地形の表面
 * @param cliffRamps 崖をスロープにした所
 * @returns 地形の表面
 */
function flatSurface(cliffRamps: TerrainSurface['cliffRamps'] = []): TerrainSurface {
  return {
    heightAt: seaLevel,
    meshHeightAt: seaLevel,
    ...flatMeshPart(0),
    cliffRamps,
  } as unknown as TerrainSurface;
}

/**
 * 東西に 1 区間だけの帯を、横の範囲と両端の高さにする
 * @param data 頂点の並び
 * @returns 帯ごとの [Y の最小, 最大, 西端の高さ, 東端の高さ]
 */
function bands(data: number[]): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < data.length; i += 18) {
    const v = Array.from({ length: 6 }, (_, k) => data.slice(i + k * 3, i + k * 3 + 3));
    const ys = v.map((p) => p[2]);
    const west = Math.min(...v.map((p) => p[0]));
    /**
     * 片方の端の高さ
     * @param isWest 西端か
     * @returns 高さ
     */
    const zOf = (isWest: boolean): number => v.filter((p) => (p[0] === west) === isWest)[0][1];
    out.push([Math.min(...ys), Math.max(...ys), zOf(true), zOf(false)].map(r4));
  }
  return out;
}

describe('道路の形の警告', () => {
  /**
   * 東へ伸びる道路の警告コード
   * @param extra 道路の指定
   * @param length 長さ
   * @returns 警告
   */
  function warningsOf(extra: Partial<MapEdge>, length: number): ProceduralRoadMeshData['warnings'] {
    const out: ProceduralRoadMeshData['warnings'] = [];
    pushEdgeWarnings(gedge('e', 'A', 'B', extra), gnode('A', 100, 50), gnode('B', 100 + length, 50), out);
    return out;
  }

  it('長さ 20m 未満の道路に分離帯を付けたら、道路の中央で知らせる', () => {
    const median = { roadProfile: 'R3_4L_MED', medianStyle: 'MEDIAN_STYLE' } as unknown as Partial<MapEdge>;
    expect(warningsOf(median, 19)).toEqual([{ code: 'SHORT_MEDIAN_FALLBACK', edgeId: 'e', x: 109.5, y: 50 }]);
    expect(warningsOf(median, 20)).toEqual([]);
    expect(warningsOf({ ...median, medianStyle: 'none' }, 19)).toEqual([]);
    expect(warningsOf({ ...median, roadProfile: 'R2_4L' }, 19)).toEqual([]);
  });

  it('曲線の制御点が、端から車道の半幅 + 3m より近ければ知らせる', () => {
    /**
     * 制御点を置いた道路の警告
     * @param x 制御点の X（始点は 100、終点は 200）
     * @param extra 道路の指定
     * @returns 警告
     */
    const at = (x: number, extra: Partial<MapEdge> = {}) =>
      warningsOf({ geometryType: 'spline', controlPoints: [[x, 50]], ...extra }, 100);
    expect(at(109)).toEqual([{ code: 'SHARP_CURVE', edgeId: 'e', x: 109, y: 50 }]);
    expect(at(191)).toEqual([{ code: 'SHARP_CURVE', edgeId: 'e', x: 191, y: 50 }]);
    for (const ok of [at(109.5), at(190.5), at(109, { geometryType: 'line' }), at(0, { controlPoints: [] })]) {
      expect(ok).toEqual([]);
    }
  });
});

/** 帯を作る条件 */
interface RibbonCase {
  edge?: Partial<MapEdge>;
  length?: number;
  centerZs?: [number, number];
  terrain?: TerrainRef;
  levels?: Record<string, GroundNodeLevel>;
  neighbors?: MapEdge[];
  openings?: DeckArea[];
}

/**
 * 東へ伸びる道路 1 本の帯を作る（ノードの標高は 0m から 10m。中心線は両端を 10m ずつ切り詰めてある）
 * @param c 条件
 * @returns 出力先
 */
function ribbonsOf(c: RibbonCase): Sinks {
  const { length = 20, centerZs = [1, 3], terrain = {}, levels = {}, neighbors = [], openings = [] } = c;
  const sinks = createSinks();
  const pts: Vec2[] = [
    [10, 0],
    [10 + length, 0],
  ];
  const centerline: Vec2[] = [
    [0, 0],
    [length + 20, 0],
  ];
  const le: LayoutEdge = { edgeId: 'e', centerline, trimStart: 10, trimEnd: 10, base: pts };
  buildEdgeRibbons(
    gedge('e', 'A', 'B', c.edge),
    [gnode('A', 0, 0), gnode('B', length + 20, 0, { z: 10 })],
    le,
    pts,
    [0, length],
    centerZs,
    terrain,
    sinks,
    [0, 0],
    new Map([['B', neighbors]]),
    [],
    new Map(Object.entries(levels)),
    undefined,
    openings,
  );
  return sinks;
}

describe('道路 1 本の帯', () => {
  const VIADUCT = { elevationMode: 'viaduct', viaductHeightMeters: 20 } as const;

  it('車道の両側に、左右それぞれの幅の歩道を付ける', () => {
    const { road, sidewalk } = ribbonsOf({ edge: { sidewalkLeft: 'S2_BOULEVARD', sidewalkRight: 'S1_STANDARD' } });
    expect(bands(road.data)).toEqual([[-6.5, 6.5, 1.05, 3.05]]);
    expect(bands(sidewalk.data)).toEqual([
      [6.5, 11, 1.12, 3.12],
      [-9, -6.5, 1.12, 3.12],
    ]);
  });

  it('車道の縁から 35cm 内側に実線を引き、分離帯のある道路では分離帯の両脇にも引く', () => {
    expect(bands(ribbonsOf({ edge: { roadProfile: 'R3_4L_MED' } }).lines.data).slice(0, 4)).toEqual([
      [7.56, 7.74, 1.15, 3.15],
      [-7.74, -7.56, 1.15, 3.15],
      [0.45, 0.65, 1.15, 3.15],
      [-0.65, -0.45, 1.15, 3.15],
    ]);
    expect(bands(ribbonsOf({ edge: { roadProfile: 'R1_1L' } }).lines.data)).toEqual([
      [1.31, 1.49, 1.15, 3.15],
      [-1.49, -1.31, 1.15, 3.15],
    ]);
  });

  it('車線の線は、中心線の標高に沿って引く', () => {
    const center = bands(ribbonsOf({ edge: { roadProfile: 'R1_2L' } }).lines.data).slice(2);
    expect([center[0], center.at(-1)]).toEqual([
      [-0.1, 0.1, 1.15, 1.45],
      [-0.1, 0.1, 2.95, 3.15],
    ]);
  });

  it('地上の道路だけ、歩道の外縁を段差を処理する線として記録する', () => {
    const terrain = { surface: flatSurface() };
    const edge: Partial<MapEdge> = { sidewalkLeft: 'S2_BOULEVARD' };
    const { outlines } = ribbonsOf({ edge, terrain, centerZs: [3, 4] });
    expect(outlines.map((o) => [o.p0[1], o.p1[1], o.z0, o.z1, o.side].map(r4))).toEqual([
      [11, 11, 3.12, 4.12, 1],
      [-9, -9, 3.12, 4.12, -1],
    ]);
    expect(ribbonsOf({ edge }).outlines).toEqual([]);
    const custom: Partial<MapEdge> = { elevationMode: 'custom', customHeightMeters: 5 };
    const fixed = ribbonsOf({ edge: custom, terrain });
    expect([fixed.outlines.length, bands(fixed.road.data)]).toEqual([0, [[-6.5, 6.5, 5.05, 5.05]]]);
  });

  it('高架は、両端のノードの間を進んだ割合の標高から持ち上げ、歩道の代わりに壁高欄を付ける', () => {
    const s = ribbonsOf({ edge: VIADUCT });
    expect(bands(s.road.data)).toEqual([[-6.5, 6.5, 22.55, 27.55]]);
    expect([s.sidewalk.data.length, s.viaductBarriers.length]).toEqual([0, 2]);
    expect(s.viaductPillars.map((p) => [p.x, p.zBottom])).toEqual([[20, 0]]);
  });

  it('スロープは、トリムした両端を 0% と 100% として、つながる高架の高さまで上る', () => {
    const neighbors = [gedge('v', 'B', 'C', { elevationMode: 'viaduct', viaductHeightMeters: 30 })];
    const s = ribbonsOf({ edge: { elevationMode: 'ramp' }, neighbors });
    expect(bands(s.road.data)).toEqual([[-6.5, 6.5, 0.05, 40.05]]);
    expect(s.sidewalk.data).toEqual([]);
  });

  it('交差点の口元では、交差点の面の傾きに合わせて左右の高さを変える（地形があるときだけ）', () => {
    /**
     * Y 方向へ 1m で 10cm 上る面の高さ
     * @param p 位置
     * @returns 高さ
     */
    const zAt = (p: Vec2): number => p[1] / 10;
    const tilted: GroundNodeLevel = { zAt };
    const terrain = { surface: flatSurface() };
    /**
     * 車道の 4 隅の高さ
     * @param c 条件
     * @returns [西の左, 西の右, 東の左, 東の右]
     */
    const corners = (c: RibbonCase): number[] => {
      const { data } = ribbonsOf({ length: 200, centerZs: [1, 1], ...c }).road;
      return [
        [10, 6.5],
        [10, -6.5],
        [210, 6.5],
        [210, -6.5],
      ].map(([x, y]) => r4(data[data.findIndex((v, i) => i % 3 === 0 && v === x && data[i + 2] === y) + 1]));
    };
    expect(corners({ terrain, levels: { A: tilted } })).toEqual([1.7, 0.4, 1.05, 1.05]);
    expect(corners({ terrain, levels: { B: tilted } })).toEqual([1.05, 1.05, 1.7, 0.4]);
    expect(corners({ levels: { A: tilted, B: tilted } })).toEqual([1.05, 1.05, 1.05, 1.05]);
  });

  it('線路は道床と枕木を作り、分岐でつながる床版の上には壁高欄を置かない', () => {
    const edge: Partial<MapEdge> = { kind: 'rail', roadProfile: 'R1_2L', ...VIADUCT };
    const s = ribbonsOf({ edge });
    expect(bands(s.road.data)).toEqual([[-3.6, 3.6, 22.55, 27.55]]);
    expect([s.railSleepers.data.length > 0, s.lines.data.length, s.viaductBarriers.length]).toEqual([true, 0, 2]);
    const pts: Vec2[] = [
      [-10, 0],
      [100, 0],
    ];
    expect(ribbonsOf({ edge, openings: [{ pts, halfWidth: 20 }] }).viaductBarriers).toEqual([]);
  });

  it('5cm に満たない道路は作らない', () => {
    expect(ribbonsOf({ length: 0.04 }).road.data).toEqual([]);
    expect(ribbonsOf({ length: 0.05 }).road.data).toHaveLength(18);
  });
});

describe('交差点の舗装と隅', () => {
  const square: Vec2[] = [
    [0, 0],
    [4, 0],
    [4, 4],
    [0, 4],
  ];
  const corner = {
    inner: [
      [0, 0],
      [2, 0],
    ] as Vec2[],
    outer: [
      [0, -1],
      [3, -1],
    ] as Vec2[],
  };

  /**
   * 東へ 1m で 1m 上る交差点を作る
   * @param viaduct 高架の交差点か
   * @param center 扇形に分けるときの中心
   * @returns 出力先
   */
  function surfaces(viaduct: boolean, center?: Vec2): Sinks {
    const sinks = createSinks();
    const ln = { carriageway: square, sidewalkCorners: [corner] } as unknown as LayoutNode;
    buildJunctionSurfaces(ln, (p) => p[0], sinks, viaduct, center);
    return sinks;
  }

  /**
   * 三角形の頂点と面積
   * @param data 頂点の並び
   * @returns 頂点と、面積の合計
   */
  function triangles(data: number[]): { points: number[][]; area: number } {
    const points = Array.from({ length: data.length / 3 }, (_, i) => data.slice(i * 3, i * 3 + 3));
    let area = 0;
    for (let i = 0; i < points.length; i += 3) {
      const [a, b, c] = points.slice(i, i + 3);
      area += Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])) / 2;
    }
    return { points, area };
  }

  it('車道を重なりなく三角形で埋め、頂点ごとに交差点の高さへ合わせる', () => {
    const { points, area } = triangles(surfaces(false).road.data);
    expect([points.length, area]).toEqual([6, 16]);
    for (const [x, z] of points) expect(z).toBeCloseTo(x + 0.05, 9);
  });

  it('中心があれば、中心と隣り合う 2 つの角で三角形を作る', () => {
    const { points, area } = triangles(surfaces(false, [1, 2]).road.data);
    expect(area).toBe(16);
    expect(points.map((p) => p.map(r4))).toEqual(
      square.flatMap((a, i) => {
        const b = square[(i + 1) % 4];
        return [
          [1, 1.05, 2],
          [a[0], r4(a[0] + 0.05), a[1]],
          [b[0], r4(b[0] + 0.05), b[1]],
        ];
      }),
    );
  });

  it('隅は歩道で埋め、高架では内側の縁に壁高欄を立てる', () => {
    const ground = surfaces(false);
    expect(ground.sidewalk.data.map(r4)).toEqual(
      [
        [0, 0.12, 0, 0, 0.12, -1, 2, 2.12, 0],
        [0, 0.12, -1, 3, 3.12, -1, 2, 2.12, 0],
      ].flat(),
    );
    expect(ground.viaductBarriers).toEqual([]);
    const viaduct = surfaces(true);
    expect(viaduct.sidewalk.data).toEqual([]);
    expect(viaduct.viaductBarriers).toEqual([{ x0: 0, y0: 0, x1: 2, y1: 0, zBottom: 1, zTop: 2 }]);
  });
});

describe('道路網の組み立て', () => {
  const VIADUCT: Partial<MapEdge> = { elevationMode: 'viaduct', viaductHeightMeters: 20 };
  const [W, E, N, S, C] = [
    gnode('W', 0, 0),
    gnode('E', 28, 0),
    gnode('N', 14, -60),
    gnode('S', 14, 60),
    gnode('C', 14, 0),
  ];

  it('高架の下の地上の道路に合わせて橋脚を立て、線路や高架の道路は避けない', () => {
    /**
     * 東西の高架の下に、南北の道路を通したときの橋脚
     * @param extra 南北の道路の指定
     * @returns 橋脚の [Y, 幅]
     */
    const pillarsOver = (extra: Partial<MapEdge>): number[][] =>
      buildRoadNetworkGeometry(
        [W, E, { ...N, x: -60, y: 2 }, { ...S, x: 90, y: 2 }],
        [gedge('v', 'W', 'E', VIADUCT), gedge('g', 'N', 'S', extra)],
      )
        .viaductPillars.filter((p) => Math.abs(p.x - 14) < 1)
        .map((p) => [r4(p.y), p.w]);
    // 車道の半幅 3.25m + 広い方の歩道 4.5m + 1.5m
    const road: Partial<MapEdge> = { roadProfile: 'R1_2L', sidewalkLeft: 'S1_STANDARD', sidewalkRight: 'S2_BOULEVARD' };
    expect(pillarsOver(road)).toEqual([
      [11.25, 1.2],
      [-7.25, 1.2],
    ]);
    expect(pillarsOver({ roadProfile: 'R3_4L_MED' })).toEqual([[2, 1.1]]);
    expect(pillarsOver({ kind: 'rail', roadProfile: 'R1_2L' })).toEqual([[0, 1.8]]);
  });

  it('橋脚の断面を、地面から 1.85m の高さに描く', () => {
    const { viaductPillars, viaductPillarCapVertices } = buildRoadNetworkGeometry(
      [W, E],
      [gedge('v', 'W', 'E', VIADUCT)],
    );
    const [{ x }] = viaductPillars;
    const [x0, x1] = [x - 0.9, x + 0.9];
    const quad = [
      [x0, -0.9],
      [x1, -0.9],
      [x1, 0.9],
      [x0, -0.9],
      [x1, 0.9],
      [x0, 0.9],
    ];
    expect(Array.from(viaductPillarCapVertices ?? [], r4)).toEqual(quad.flatMap(([px, py]) => [r4(px), 1.85, py]));
  });

  it('ノードの見つからない道路は飛ばす', () => {
    const { layer1RoadVertices } = buildRoadNetworkGeometry([W, E], [gedge('lost', 'W', 'none')]);
    expect(layer1RoadVertices).toHaveLength(0);
  });

  it('このグラフの道路が原因の崖だけを知らせ、勾配 15% を超えたら急な坂とも知らせる', () => {
    /**
     * 崖をスロープにした所
     * @param sourceIds 原因の道路・ノード
     * @param grade 勾配
     * @param x X
     * @returns スロープ
     */
    const at = (sourceIds: string[], grade: number, x: number) => ({ sourceIds, grade, x, y: 7 });
    const ramps = [at(['e'], 0.15, 1), at(['other', 'W'], 0.16, 2), at(['other'], 0.9, 3)];
    const surface = flatSurface(ramps as unknown as TerrainSurface['cliffRamps']);
    const { warnings } = buildRoadNetworkGeometry([W, E], [gedge('e', 'W', 'E')], undefined, undefined, surface);
    expect(warnings.filter((w) => w.code.includes('CLIFF'))).toEqual([
      { code: 'CLIFF_RAMP', x: 1, y: 7 },
      { code: 'CLIFF_RAMP', x: 2, y: 7 },
      { code: 'STEEP_CLIFF_RAMP', x: 2, y: 7 },
    ]);
    expect(['CLIFF_RAMP', 'STEEP_CLIFF_RAMP'].map(roadWarningSeverity)).toEqual(['info', 'warning']);
  });

  it('地形のセルと横のチャンク数がそろっているときだけ、地形に路面を合わせる', () => {
    const cells = Array.from({ length: 64 }, () => ({ z: 5, slopeEast: false, slopeSouth: false }));
    const nodes = [gnode('A', 2, 8), gnode('B', 14, 8)];
    /**
     * 路面の高さ
     * @param args 地形のセルと横のチャンク数
     * @returns 高さの一覧
     */
    const heights = (...args: [typeof cells | undefined, number | undefined]): number[] => {
      const { layer1RoadVertices } = buildRoadNetworkGeometry(nodes, [gedge('e', 'A', 'B')], ...args);
      return [...new Set([...layer1RoadVertices].filter((_, i) => i % 3 === 1).map(r4))];
    };
    expect([heights(cells, 1), heights([], 1), heights(cells, undefined), heights(undefined, 1)]).toEqual([
      [5.05],
      [0.05],
      [0.05],
      [0.05],
    ]);
  });

  /**
   * 中心 C に集まる道路から、C の交差点の出力を取り出す
   * @param edges 道路
   * @param surface 地形の表面
   * @returns 交差点コアの数・中心を頂点に持つ舗装の三角形があるか・デカールの数・段差の壁の数
   */
  function junctionAt(edges: MapEdge[], surface?: TerrainSurface) {
    const center = { ...C, z: 4 };
    const g = buildRoadNetworkGeometry([W, { ...E, x: 60 }, N, S, center], edges, undefined, undefined, surface);
    const v = [...g.layer1RoadVertices];
    const hasFan = v.some((x, i) => i % 3 === 0 && x === 14 && v[i + 2] === 0);
    return { cores: g.intersectionCores.map((c) => c.nodeId), hasFan, decals: g.layer3DecalPlacements.length };
  }

  it('一直線の横断歩道は中心から扇形に、交差点と高架は多角形のまま舗装する', () => {
    const [n, s, e] = [gedge('n', 'N', 'C'), gedge('s', 'C', 'S'), gedge('e', 'C', 'E')];
    expect(junctionAt([n, s])).toMatchObject({ cores: ['C'], hasFan: true });
    expect(junctionAt([n, s, e])).toMatchObject({ cores: ['C'], hasFan: false });
    const lifted = [n, s].map((x) => ({ ...x, ...VIADUCT }));
    expect(junctionAt(lifted)).toMatchObject({ cores: ['C'], hasFan: false });
    const fixed = [n, s].map((x): MapEdge => ({ ...x, elevationMode: 'custom', customHeightMeters: 3 }));
    expect(junctionAt(fixed)).toMatchObject({ cores: ['C'], hasFan: false });
  });

  it('線路だけの接続点には交差点を作らず、道路が 1 本でも混ざれば作る', () => {
    const [n, s] = [gedge('n', 'N', 'C', { kind: 'rail' }), gedge('s', 'C', 'S', { kind: 'rail' })];
    expect(junctionAt([n, s])).toMatchObject({ cores: [], decals: 0 });
    expect(junctionAt([n, { ...s, kind: 'road' }]).cores).toEqual(['C']);
  });

  it('地形のある交差点では、隅の歩道と地面との段差もふさぐ', () => {
    const edges = ['W', 'E', 'N', 'S'].map((id) => gedge(id, 'C', id));
    /**
     * 描画メッシュより 2m 高い地面
     * @returns 2m
     */
    const heightAt = (): number => 2;
    const raised = { ...flatSurface(), heightAt } as TerrainSurface;
    const nodes = [gnode('W', -100, 0), gnode('E', 100, 0), gnode('N', 0, -100), gnode('S', 0, 100), gnode('C', 0, 0)];
    const { retainingWalls, junctions } = buildRoadNetworkGeometry(nodes, edges, undefined, undefined, raised);
    expect(junctions.find((j) => j.nodeId === 'C')?.arms).toHaveLength(4);
    // 隅の歩道の外縁は、4 本の道路の歩道の外縁（中心線から 9m）より外側を斜めに通る
    const diagonal = retainingWalls.filter((w) => Math.abs(w.x1 - w.x0) > 0.01 && Math.abs(w.y1 - w.y0) > 0.01);
    expect(new Set(diagonal.map((w) => `${Math.sign(w.x0)},${Math.sign(w.y0)}`)).size).toBe(4);
    for (const w of diagonal) expect([w.zBottom, w.zTop].map(r4)).toEqual([0, 2.12]);
  });
});
