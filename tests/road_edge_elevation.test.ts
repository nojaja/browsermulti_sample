import { describe, expect, it, vi } from 'vitest';
import type { Vec2 } from '../src/domain/road/centerline';
import {
  computeRampOffsets,
  edgeSurfaceZ,
  groundZ,
  isCustomLevelJunction,
  isElevatedJunction,
  junctionSurfaceZ,
  resolveEdgeEffectiveMode,
  terrainHeightMax,
} from '../src/domain/road/network/EdgeElevation';
import {
  armAngleDiff,
  buildGroundNodeLevelMap,
  createJunctionZFn,
  isStraightCrossing,
  resolveJunctionEndZ,
} from '../src/domain/road/network/JunctionLevel';
import { type LayoutArm, type LayoutNode, resolveRoadLayout } from '../src/domain/road/roadLayout';
import type { MapEdge } from '../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../src/domain/terrain/terrainSurface';
import { gedge, gnode } from './helpers/roadGraphWorld';

const ORIGIN: Vec2 = [0, 0];

/**
 * 高さを調べた地点を記録する地形（描画メッシュは十分に低い）
 * @param at 地点の記録先（小数 6 桁に丸める）
 * @param height 地点の高さ
 * @returns 地形の参照
 */
function recordingTerrain(at: number[][], height: (y: number) => number): { surface: TerrainSurface } {
  /**
   * 地点を記録して高さを返す
   * @param x X
   * @param y Y
   * @returns 高さ
   */
  const heightAt = (x: number, y: number): number => {
    at.push([x, y].map((v) => Math.round(v * 1e6) / 1e6 + 0));
    return height(y);
  };
  return terrainOf(heightAt, () => -99);
}

/**
 * 高さを式で決める地形
 * @param height 高さ
 * @param mesh 描画メッシュの高さ（省略時は同じ）
 * @returns 地形の参照
 */
function terrainOf(height: (x: number, y: number) => number, mesh = height): { surface: TerrainSurface } {
  return { surface: { heightAt: height, meshHeightAt: mesh } as unknown as TerrainSurface };
}

/**
 * 標高の指定だけが違う道路エッジ
 * @param id ID
 * @param extra 標高の指定
 * @returns 道路エッジ
 */
function edge(id: string, extra: Partial<MapEdge> = {}): MapEdge {
  return gedge(id, 'a', 'b', extra);
}

/**
 * 高架の道路エッジ
 * @param id ID
 * @param viaductHeightMeters 高架の高さ
 * @returns 道路エッジ
 */
function viaduct(id: string, viaductHeightMeters?: number): MapEdge {
  return edge(id, { elevationMode: 'viaduct', viaductHeightMeters });
}

/**
 * 高さを指定した道路エッジ
 * @param id ID
 * @param customHeightMeters 高さ
 * @returns 道路エッジ
 */
function custom(id: string, customHeightMeters?: number): MapEdge {
  return edge(id, { elevationMode: 'custom', customHeightMeters });
}

const RAMP = edge('ramp', { elevationMode: 'ramp' });

describe('エッジの標高モード', () => {
  it('高さ指定の道路は、地面より 2m 以上低ければトンネル、2m 以上高ければ崖、その間は地上とみなす', () => {
    const modes = [3, 3.1, 6.9, 7].map((h) => resolveEdgeEffectiveMode(custom('c', h), 5));
    expect(modes).toEqual(['tunnel', 'ground', 'ground', 'cliff']);
    expect(resolveEdgeEffectiveMode(custom('c'), 2)).toBe('tunnel');
  });

  it('それ以外は、指定したモードのまま', () => {
    expect([viaduct('v'), RAMP, edge('g')].map((e) => resolveEdgeEffectiveMode(e, 99))).toEqual([
      'viaduct',
      'ramp',
      'ground',
    ]);
  });
});

describe('路面の高さ', () => {
  const slope = terrainOf((x) => x / 10);
  const at: Vec2 = [40, 0];

  it('地形が無ければ、ノードの標高を地面の高さにする', () => {
    expect(groundZ({}, 40, 0, 7)).toBe(7);
    expect(groundZ(slope, 40, 0, 7)).toBe(4);
  });

  it('描画メッシュの方が高い所では、その高さを使う', () => {
    const mesh = terrainOf(
      () => 4,
      (x) => x / 5,
    );
    expect([terrainHeightMax(mesh, [40, 0], 0), terrainHeightMax(mesh, [10, 0], 0)]).toEqual([8, 4]);
    expect(terrainHeightMax({}, at, 7)).toBe(7);
  });

  it('地上・高架・高さ指定の路面の高さを返す', () => {
    expect(edgeSurfaceZ(edge('g'), slope, at, 0)).toBe(4);
    expect(edgeSurfaceZ(viaduct('v', 30), slope, at, 0)).toBe(34);
    expect(edgeSurfaceZ(custom('c', 9), slope, at, 1)).toBe(9);
    expect(edgeSurfaceZ(custom('c'), slope, at, 1)).toBe(1);
  });

  it('取付道路は両端の高さの間を進んだ割合で上り、両端より先は端の高さにする', () => {
    const heights = [-1, 0, 0.25, 1, 2].map((t) => edgeSurfaceZ(RAMP, slope, at, 0, t, [10, 30]));
    expect(heights).toEqual([14, 14, 19, 34, 34]);
    expect(edgeSurfaceZ(RAMP, slope, at, 0, 0.5)).toBe(9);
  });

  it('取付道路の端は、つながる高架のうち最も高いものに合わせ、高架が無ければ 0m から 10m にする', () => {
    const byNode = new Map([
      ['a', [RAMP, edge('g')]],
      ['b', [RAMP, viaduct('v1', 20), viaduct('v2', 30), viaduct('v3', 10)]],
    ]);
    expect(computeRampOffsets(RAMP, byNode)).toEqual([0, 30]);
    expect(computeRampOffsets({ ...RAMP, from: 'b', to: 'a' }, byNode)).toEqual([30, 0]);
    expect(computeRampOffsets(RAMP, new Map())).toEqual([0, 10]);
    expect(computeRampOffsets(viaduct('v2', 30), byNode)).toEqual([0, 20]);
  });
});

describe('交差点の高さ', () => {
  const flat = terrainOf(() => 2);

  it('高架と取付道路だけが集まる交差点を、高架の交差点とみなす', () => {
    expect(isElevatedJunction([viaduct('v'), RAMP])).toBe(true);
    for (const arms of [[], [RAMP, RAMP], [viaduct('v'), edge('g')]]) expect(isElevatedJunction(arms)).toBe(false);
  });

  it('すべての枝が高さ指定の交差点だけを、高さ指定の交差点とみなす', () => {
    expect([[], [custom('a')], [custom('a'), edge('g')]].map(isCustomLevelJunction)).toEqual([false, true, false]);
  });

  it('高架の交差点は最も高い高架、すべて高さ指定なら平均、それ以外は地面の高さにする', () => {
    expect(junctionSurfaceZ([viaduct('a', 20), viaduct('b', 40), RAMP], flat, ORIGIN, 0)).toBe(42);
    // 低い高架でも 10m は上げ、取付道路に残った高架の高さは使わない
    expect(junctionSurfaceZ([viaduct('a', 6), { ...RAMP, viaductHeightMeters: 40 }], flat, ORIGIN, 0)).toBe(12);
    expect(junctionSurfaceZ([custom('a', 6), custom('b', 9), custom('c')], flat, ORIGIN, 3)).toBe(6);
    expect(junctionSurfaceZ([custom('a', 6), edge('g')], flat, ORIGIN, 3)).toBe(2);
    expect(junctionSurfaceZ([], flat, ORIGIN, 3)).toBe(2);
  });

  it('枝の向きの差は、逆回りで近い方の角度を返す', () => {
    /**
     * 向きだけを持つ枝
     * @param angle 向き
     * @returns 枝
     */
    const arm = (angle: number) => ({ angle }) as LayoutArm;
    expect(armAngleDiff(arm(0.5), arm(2))).toBeCloseTo(1.5, 9);
    expect(armAngleDiff(arm(-3), arm(3))).toBeCloseTo(Math.PI * 2 - 6, 9);
    expect(armAngleDiff(arm(0), arm(Math.PI))).toBeCloseTo(Math.PI, 9);
  });
});

describe('地上の交差点の舗装面', () => {
  /** 十字路（中心は (100, 100)） */
  const nodes = [
    gnode('J', 100, 100),
    gnode('E', 200, 100),
    gnode('W', 0, 100),
    gnode('S', 100, 200),
    gnode('N', 100, 0),
  ];

  /**
   * 十字路の舗装面の高さを求める
   * @param terrain 地形
   * @param extra エッジの指定
   * @returns 高さの関数（対象外なら undefined）
   */
  function levelOf(terrain: ReturnType<typeof terrainOf>, extra: Partial<MapEdge> = {}) {
    const edges = ['E', 'W', 'S', 'N'].map((id) => gedge(id, 'J', id, extra));
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const layout = resolveRoadLayout(nodes, edges);
    return buildGroundNodeLevelMap(layout, byId, new Map(edges.map((e) => [e.id, e])), terrain).get('J');
  }

  it('緩い坂では、範囲の中で最も高い地面に合わせた水平な面にする', () => {
    const level = levelOf(terrainOf((x) => x / 100));
    const [a, b] = [level?.zAt([80, 100]), level?.zAt([120, 100])];
    expect(a).toBe(b);
    expect(a).toBeGreaterThan(1.05);
    expect(a).toBeLessThan(1.3);
  });

  it('急な坂では、坂と同じ傾きの面にする', () => {
    const level = levelOf(terrainOf((x, y) => 5 + (x - 100) * 0.4 - (y - 100) * 0.2));
    for (const [x, y] of [
      [100, 100],
      [110, 100],
      [100, 90],
      [93, 112],
    ]) {
      expect(level?.zAt([x, y])).toBeCloseTo(5 + (x - 100) * 0.4 - (y - 100) * 0.2, 6);
    }
  });

  it('でこぼこした急な坂では、地面より低くならない所まで持ち上げる', () => {
    /**
     * 中心だけが 3m 盛り上がった坂
     * @param x X
     * @param y Y
     * @returns 高さ
     */
    const bump = (x: number, y: number): number => (x - 100) * 0.5 + (Math.hypot(x - 100, y - 100) < 1 ? 3 : 0);
    const level = levelOf(terrainOf(bump));
    expect(level?.zAt([100, 100])).toBeCloseTo(3, 6);
    expect((level?.zAt([110, 100]) ?? 0) - (level?.zAt([100, 100]) ?? 0)).toBeCloseTo(5, 6);
  });

  it('高架・高さ指定だけの交差点は対象外にする', () => {
    const terrain = terrainOf(() => 0);
    expect(levelOf(terrain, { elevationMode: 'viaduct' })).toBeUndefined();
    expect(levelOf(terrain, { elevationMode: 'custom', customHeightMeters: 4 })).toBeUndefined();
  });

  it('地上のエッジの端だけを、交差点の舗装面の高さに合わせる', () => {
    const terrain = terrainOf(() => 0);
    const levels = new Map([['J', { zAt: vi.fn(([x, y]: Vec2) => x + y) }]]);
    const args = [terrain, levels] as const;
    expect(resolveJunctionEndZ(edge('g'), 'J', [3, 4], ...args)).toBe(7);
    expect(resolveJunctionEndZ(edge('g'), 'K', [3, 4], ...args)).toBeUndefined();
    expect(resolveJunctionEndZ(viaduct('v'), 'J', [3, 4], ...args)).toBeUndefined();
    expect(resolveJunctionEndZ(edge('g'), 'J', [3, 4], {}, levels)).toBeUndefined();
  });
});

/**
 * 決まった形の交差点の舗装面を作る（中心は (0, 0)）
 * @param terrain 地形
 * @param extra 交差点の指定
 * @param edges 枝のエッジ
 * @returns 高さの関数（対象外なら undefined）
 */
function levelAt(terrain: ReturnType<typeof terrainOf>, extra: Partial<LayoutNode>, edges: MapEdge[] = []) {
  const ln = { nodeId: 'J', kind: 'junction', arms: [], carriageway: [], sidewalkCorners: [], ...extra } as LayoutNode;
  const layout = { nodes: new Map([['J', ln]]) } as unknown as ReturnType<typeof resolveRoadLayout>;
  const byId = new Map(edges.map((e) => [e.id, e]));
  return buildGroundNodeLevelMap(layout, new Map([['J', gnode('J', 0, 0)]]), byId, terrain).get('J');
}

describe('舗装面の高さを決める地点', () => {
  /** 東の枝（口元は (20, 0)） */
  const east = { edgeId: 'E', angle: 0, mouth: [20, 0] } as unknown as LayoutArm;
  const square: Vec2[] = [
    [8, 8],
    [-8, 8],
    [-8, -8],
  ];

  /**
   * 高さを調べた地点を集める
   * @param elevationMode 東の枝の標高モード
   * @returns 地点
   */
  function sampled(elevationMode: MapEdge['elevationMode']): number[][] {
    const at: number[][] = [];
    const terrain = recordingTerrain(at, () => 0);
    const e = gedge('E', 'J', 'E', {
      roadProfile: 'R1_2L',
      sidewalkLeft: 'S5_WATERFRONT',
      sidewalkRight: 'S1_STANDARD',
      elevationMode,
    });
    const corner = { inner: [], outer: [[12, 12]] as Vec2[] };
    levelAt(terrain, { arms: [east], carriageway: square, sidewalkCorners: [corner] }, [e]);
    return at;
  }

  it('中心、地上の枝の口元と歩道の外縁、車道の角と中心との中間、歩道の隅の外縁を調べる', () => {
    const around = [
      [8, 8],
      [4, 4],
      [-8, 8],
      [-4, 4],
      [-8, -8],
      [-4, -4],
      [12, 12],
    ];
    const mouth = [
      [20, 0],
      [20, 6.25],
      [20, -5.75],
    ];
    expect(sampled('ground')).toEqual([[0, 0], ...mouth, ...around]);
    expect(sampled('ramp')).toEqual([[0, 0], ...around]);
  });

  it('斜めの枝では、枝の向きに直角な方向の歩道の外縁を調べる', () => {
    const at: number[][] = [];
    // 向きは (0.6, 0.8)。左の外縁は (-0.8, 0.6) の向きに 5.75m、右は反対に 5.75m
    const arm = { edgeId: 'E', angle: Math.atan2(4, 3), mouth: [12, 16] } as unknown as LayoutArm;
    const e = gedge('E', 'J', 'E', { roadProfile: 'R1_2L' });
    levelAt(
      recordingTerrain(at, () => 0),
      { arms: [arm], carriageway: square, sidewalkCorners: [] },
      [e],
    );
    expect(at.slice(1, 4).map((p) => p.map((v) => Number(v.toFixed(6))))).toEqual([
      [12, 16],
      [7.4, 19.45],
      [16.6, 12.55],
    ]);
  });

  it('高低差が 6.5m までは最も高い地点の水平面、それを超えると坂に沿う面にする', () => {
    const gentle = levelAt(
      terrainOf((x) => (x * 6.5) / 16),
      { carriageway: square },
    );
    expect([gentle?.zAt([-8, 0]), gentle?.zAt([8, 0])]).toEqual([3.25, 3.25]);
    const steep = levelAt(
      terrainOf((x) => x * 0.5),
      { carriageway: square },
    );
    expect([steep?.zAt([-8, 0]), steep?.zAt([8, 0])].map((z) => Math.round((z ?? 0) * 1e6) / 1e6)).toEqual([-4, 4]);
  });

  it('X と Y の偏りが絡む地点の並びでも、坂の傾きを求める', () => {
    const level = levelAt(
      terrainOf((x, y) => 3 + x * 0.7 - y * 0.4),
      {
        carriageway: [
          [10, 2],
          [16, 12],
          [2, 6],
        ],
      },
    );
    expect(level?.zAt([0, 0])).toBeCloseTo(3, 6);
    expect(level?.zAt([10, 0])).toBeCloseTo(10, 6);
    expect(level?.zAt([0, 10])).toBeCloseTo(-1, 6);
  });

  it('調べた地点が一直線に並ぶときは、最も高い地点の水平面にする', () => {
    const line: Vec2[] = [
      [10, 5],
      [20, 10],
      [-10, -5],
    ];
    const level = levelAt(
      terrainOf((x) => x),
      { carriageway: line },
    );
    expect([level?.zAt([0, 0]), level?.zAt([-10, 9])]).toEqual([20, 20]);
  });

  it('車道の角が 3 つに満たない交差点と、一直線の横断歩道は対象外にする', () => {
    const terrain = terrainOf(() => 0);
    expect(levelAt(terrain, { carriageway: square.slice(1) })).toBeUndefined();
    const arms = [0, Math.PI].map((angle) => ({ ...east, angle }));
    expect(levelAt(terrain, { carriageway: square, arms, kind: 'pedestrian_crossing' })).toBeUndefined();
    expect(levelAt(terrain, { carriageway: square, arms })).toBeDefined();
  });
});

describe('一直線の横断歩道', () => {
  /**
   * 2 本の枝を持つ横断歩道
   * @param angles 枝の向き
   * @param kind ノードの種類
   * @returns レイアウトノード
   */
  function crossing(angles: [number, number], kind: LayoutNode['kind'] = 'pedestrian_crossing'): LayoutNode {
    const [a, b] = angles.map((angle) => ({ angle, halfWidth: 3, sidewalkPlus: 1, sidewalkMinus: 2 }) as LayoutArm);
    return { kind, arms: [a, { ...b, halfWidth: 5, sidewalkPlus: 3 }] } as LayoutNode;
  }

  it('2 本の枝の向きが、真後ろから 20 度以内なら一直線とみなす', () => {
    const deg = Math.PI / 180;
    expect(isStraightCrossing(crossing([0, 161 * deg]))).toBe(true);
    expect(isStraightCrossing(crossing([0, 159 * deg]))).toBe(false);
    expect(isStraightCrossing(crossing([0, Math.PI], 'waypoint'))).toBe(false);
  });

  it('横断面の中央・左右の半分・左右の端で最も高い地面に合わせる', () => {
    const at: number[][] = [];
    const terrain = recordingTerrain(at, (y) => y);
    // 枝の向きは (0.6, 0.8)。広い方の枝の半幅は 5 + 3 = 8m
    const angle = Math.atan2(0.8, 0.6);
    const zAt = createJunctionZFn(crossing([angle, angle + Math.PI]), gnode('J', 100, 200), [], terrain, undefined);
    // 中心から枝の方向へ 5m、横へ 2m ずれた点
    expect(zAt([103 - 1.6, 204 + 1.2])).toBeCloseTo(208.8, 6);
    expect(at).toEqual([
      [109.4, 199.2],
      [106.2, 201.6],
      [103, 204],
      [99.8, 206.4],
      [96.6, 208.8],
    ]);
  });

  it('舗装面があればその高さ、高架・高さ指定・地形なしなら交差点の高さを使う', () => {
    const ln = crossing([0, Math.PI]);
    const node = gnode('J', 0, 0);
    const slope = terrainOf((_x, y) => y);
    const level = levelAt(
      terrainOf(() => 42),
      { carriageway: [[1, 0], ORIGIN, [0, 1]] },
    );
    expect(createJunctionZFn(ln, node, [], slope, level)(ORIGIN)).toBe(42);
    expect(createJunctionZFn(ln, node, [edge('g')], slope, undefined)(ORIGIN)).toBeCloseTo(8, 9);
    expect(createJunctionZFn(ln, node, [viaduct('v', 20)], slope, undefined)(ORIGIN)).toBe(20);
    expect(createJunctionZFn(ln, node, [custom('c', 6)], slope, undefined)(ORIGIN)).toBe(6);
    expect(createJunctionZFn(crossing([0, 1]), node, [edge('g')], slope, undefined)(ORIGIN)).toBe(0);
    expect(createJunctionZFn(ln, { ...node, z: 7 }, [edge('g')], {}, undefined)(ORIGIN)).toBe(7);
  });
});
