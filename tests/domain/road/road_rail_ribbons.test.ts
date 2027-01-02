import { describe, expect, it } from 'vitest';
import type { DeckArea } from '../../../src/domain/road/barrierOpenings';
import type { Vec2 } from '../../../src/domain/road/centerline';
import { createSinks, type Sinks, type TerrainRef } from '../../../src/domain/road/network/NetworkTypes';
import {
  buildRailEdgeRibbons,
  emitElevatedOrRampStructures,
  emitRailNodeJoint,
  railBranchDecks,
} from '../../../src/domain/road/network/RailRibbons';
import type { LayoutEdge, LayoutNode } from '../../../src/domain/road/roadLayout';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

/**
 * 小数 6 桁に丸める
 * @param v 値
 * @returns 丸めた値
 */
const r6 = (v: number): number => Math.round(v * 1e6) / 1e6 + 0;

/**
 * 高架の線路（高さ 20m）
 * @param id ID
 * @param extra 線路の指定
 * @returns エッジ
 */
function rail(id: string, extra: Partial<MapEdge> = {}): MapEdge {
  const base: Partial<MapEdge> = {
    kind: 'rail',
    roadProfile: 'R1_2L',
    elevationMode: 'viaduct',
    viaductHeightMeters: 20,
  };
  return gedge(id, 'A', 'B', { ...base, ...extra });
}

/**
 * 平らな地面の高さ
 * @returns 0m
 */
const seaLevel = (): number => 0;

/** 線路の向き */
const DIR: Vec2 = [0.6, 0.8];

/**
 * 原点から (0.6, 0.8) の向きへ伸びる線路を作る
 * @param edge エッジ
 * @param length 長さ
 * @param centerZs 始点と終点の中心線の標高
 * @param terrain 地形
 * @param openings 壁高欄を置かない床版
 * @returns 出力先
 */
function build(
  edge: MapEdge,
  length: number,
  centerZs: [number, number],
  terrain: TerrainRef = {},
  openings: DeckArea[] = [],
): Sinks {
  const sinks = createSinks();
  const pts: Vec2[] = [
    [0, 0],
    [DIR[0] * length, DIR[1] * length],
  ];
  // 高架・スロープの路面は、中心線の標高より 100m 高くして見分ける
  buildRailEdgeRibbons(
    edge,
    90,
    pts,
    [0, length],
    centerZs,
    (_p, i) => centerZs[i] + 100,
    terrain,
    [],
    sinks,
    openings,
  );
  return sinks;
}

/**
 * 三角形を個数ごとにまとめ、線路の向きと横の広がり・高さ・面積にする
 * @param data 頂点の並び
 * @param triangles まとめる三角形の数
 * @returns まとまりごとの [向きの最小, 最大, 横の最小, 最大, 高さの最小, 最大, 面積]
 */
function patches(data: number[], triangles = 2): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < data.length; i += triangles * 9) {
    const v = data.slice(i, i + triangles * 9);
    const at = Array.from({ length: triangles * 3 }, (_, k) => v.slice(k * 3, k * 3 + 3));
    const along = at.map((p) => p[0] * DIR[0] + p[2] * DIR[1]);
    const side = at.map((p) => p[2] * DIR[0] - p[0] * DIR[1]);
    const z = at.map((p) => p[1]);
    let area = 0;
    for (let k = 0; k < at.length; k += 3) {
      const [du, dv] = [along[k + 1] - along[k], side[k + 1] - side[k]];
      area += (du * (side[k + 2] - side[k]) - dv * (along[k + 2] - along[k])) / 2;
    }
    out.push(
      [along, side, z]
        .flatMap((a) => [Math.min(...a), Math.max(...a)])
        .concat(area)
        .map(r6),
    );
  }
  return out;
}

describe('線路の道床・枕木・レール', () => {
  it('枕木は 60cm の位置から 1.2m おきに、線路ごとに幅 2.5m で置く', () => {
    const { railSleepers } = build(rail('r', { elevationMode: 'ground' }), 4.1, [1, 5.1]);
    const expected = [0.6, 1.8, 3].flatMap((s) => {
      const z = r6(1 + s + 0.102);
      return [-1.6, 1.6].map((off) => [r6(s - 0.14), r6(s + 0.14), r6(off - 1.25), r6(off + 1.25), z, z, 0.7]);
    });
    expect(patches(railSleepers.data).map((p) => [...p.slice(0, 6), Math.abs(p[6])])).toEqual(expected);
    // 2 枚の三角形は同じ向き（打ち消し合わない）で、すべて上を向く
    expect(new Set(patches(railSleepers.data).map((p) => Math.sign(p[6]))).size).toBe(1);
  });

  it('終点までの長さが足りない枕木は置かない', () => {
    /**
     * 単線の枕木の本数
     * @param length 線路の長さ
     * @returns 本数
     */
    const count = (length: number): number =>
      patches(build(rail('r', { roadProfile: 'R1_1L' }), length, [0, 0]).railSleepers.data).length;
    expect([0.5, 0.7, 1.7, 1.9].map(count)).toEqual([0, 1, 1, 2]);
  });

  it('レールは線路ごとに軌間 1.44m の 2 本を、幅 16cm で敷く', () => {
    const { railTracks, road } = build(rail('r', { elevationMode: 'ground' }), 10, [1, 2]);
    expect(patches(railTracks.data).map((p) => p.slice(0, 6))).toEqual(
      [-2.32, -0.88, 0.88, 2.32].map((side) => [0, 10, r6(side - 0.08), r6(side + 0.08), 1.15, 2.15]),
    );
    expect(patches(road.data).map((p) => p.slice(0, 6))).toEqual([[0, 10, -3.6, 3.6, 1.05, 2.05]]);
  });

  it('高架の道床とレールは、中心線の標高ではなく路面の標高に敷く', () => {
    const { railTracks, road } = build(rail('r'), 10, [1, 2]);
    expect(patches(road.data)[0].slice(4, 6)).toEqual([101.05, 102.05]);
    expect(patches(railTracks.data)[0].slice(4, 6)).toEqual([101.15, 102.15]);
  });

  it('地上の線路だけ、地形との段差を左右の縁でふさぐ', () => {
    const terrain = {
      surface: { heightAt: seaLevel, meshHeightAt: seaLevel } as unknown as TerrainSurface,
    };
    const { retainingWalls, viaductVerts } = build(rail('r', { elevationMode: 'ground' }), 10, [3, 3], terrain);
    const sides = retainingWalls.map((w) => r6(w.y0 * DIR[0] - w.x0 * DIR[1]));
    expect([sides.length, new Set(sides.map(Math.sign)).size, viaductVerts.length]).toEqual([2, 2, 0]);
    for (const side of sides) expect(Math.abs(side)).toBeCloseTo(3.6, 1);
    expect(build(rail('r', { elevationMode: 'ground' }), 10, [3, 3]).retainingWalls).toEqual([]);
    expect(build(rail('r'), 10, [3, 3], terrain).retainingWalls).toEqual([]);
  });
});

describe('高架とスロープの構造物', () => {
  /**
   * 東へ 40m の高架・スロープの構造物を作る
   * @param edge エッジ
   * @param height 地面から路面までの高さ
   * @returns 出力先
   */
  function structures(edge: MapEdge, height: number): Sinks {
    const sinks = createSinks();
    sinks.viaductDecks.push({ left: [], right: [] });
    const pts: Vec2[] = [
      [0, 0],
      [40, 0],
    ];
    emitElevatedOrRampStructures(
      edge,
      3.6,
      pts,
      () => 10 + height,
      () => 10,
      [],
      sinks,
    );
    return sinks;
  }

  it('線路の床版にだけ、鉄道の印を付ける', () => {
    expect(structures(rail('r'), 4).viaductDecks.map((d) => d.rail)).toEqual([undefined, true]);
    expect(structures(rail('r', { kind: 'road' }), 4).viaductDecks.map((d) => d.rail)).toEqual([undefined, undefined]);
  });

  it('スロープは、低い所を側面の壁でふさぎ、5m 以上の所にだけ橋脚を置く', () => {
    /**
     * 橋脚の数と、左右の壁高欄のほかに立つ壁の数
     * @param elevationMode 標高モード
     * @param height 地面から路面までの高さ
     * @returns [橋脚, 壁]
     */
    const counts = (elevationMode: MapEdge['elevationMode'], height: number): number[] => {
      const s = structures(rail('r', { elevationMode }), height);
      return [s.viaductPillars.length, s.viaductBarriers.length - 2];
    };
    expect([counts('viaduct', 4), counts('ramp', 4), counts('ramp', 5)]).toEqual([
      [1, 0],
      [0, 2],
      [1, 0],
    ]);
  });

  it('地形が無ければ、始点のノードの標高を地面とみなして橋脚を立てる', () => {
    const [pillar] = build(rail('r'), 40, [20, 20]).viaductPillars;
    expect(pillar.zBottom).toBeCloseTo(90, 0);
    expect(build(rail('r', { elevationMode: 'ground' }), 40, [120, 120]).viaductPillars).toEqual([]);
  });

  it('分岐でつながる線路の床版の上には、壁高欄を置かない', () => {
    const over: DeckArea = {
      pts: [
        [-60, -80],
        [60, 80],
      ],
      halfWidth: 10,
    };
    expect(build(rail('r'), 10, [20, 20], {}, [over]).viaductBarriers).toEqual([]);
    expect(build(rail('r'), 10, [20, 20]).viaductBarriers).toHaveLength(2);
    expect(build(rail('r', { elevationMode: 'ramp' }), 10, [20, 20]).viaductBarriers).toHaveLength(2);
  });
});

/** 線路の接続点の周りのレイアウト（床版の中心線は接続点から東へ 100m） */
const EAST: Vec2[] = [
  [0, 0],
  [100, 0],
];

/**
 * 接続する線路のレイアウト
 * @param edges エッジ
 * @returns ID → レイアウト
 */
const layoutOf = (edges: MapEdge[]) => new Map(edges.map((e) => [e.id, { edgeId: e.id, base: EAST } as LayoutEdge]));

describe('分岐の床版', () => {
  const [a, b, c] = [rail('a'), rail('b', { elevationMode: 'ramp' }), rail('c', { roadProfile: 'R1_1L' })];

  it('高架・スロープの線路が 3 本以上つながるときだけ、自分以外の床版を返す', () => {
    const layout = layoutOf([a, b, c]);
    expect(railBranchDecks([a, b, c], layout, 'a')).toEqual([
      { pts: EAST, halfWidth: 3.6 },
      { pts: EAST, halfWidth: 2 },
    ]);
    expect(railBranchDecks([a, b, c], layout)).toHaveLength(3);
    expect(railBranchDecks([a, b, c], layoutOf([a, b]))).toHaveLength(2);
    for (const other of [rail('d', { elevationMode: 'ground' }), rail('d', { kind: 'road' })]) {
      expect(railBranchDecks([a, b, other], layoutOf([a, b, other]))).toEqual([]);
    }
  });
});

describe('線路の接続点の継ぎ目', () => {
  /**
   * 原点（標高 3m）の接続点の継ぎ目を作る
   * @param arms エッジと、接続点から離れる向き
   * @param known 辞書に載せるエッジ
   * @returns 出力先
   */
  function joint(arms: Array<[MapEdge, Vec2]>, known = arms.map(([e]) => e)): Sinks {
    const sinks = createSinks();
    const ln = { arms: arms.map(([e, dir]) => ({ edgeId: e.id, dir })) } as LayoutNode;
    const edges = arms.map(([e]) => e);
    const byId = new Map(known.map((e) => [e.id, e]));
    emitRailNodeJoint(ln, gnode('J', 0, 0, { z: 3 }), edges, byId, layoutOf(edges), {}, sinks);
    return sinks;
  }
  const double = rail('d');
  const single = rail('s', { roadProfile: 'R1_1L' });

  it('隣り合う線路の縁と接続点を結ぶ三角形で、道床と床版の下面をふさぐ', () => {
    const { road, viaductVerts, viaductBarriers } = joint([
      [double, [1, 0]],
      [single, [0, 1]],
    ]);
    expect(road.data.map(r6)).toEqual(
      [
        [0, 23.05, 0, 0, 23.05, 3.6, 2, 23.05, 0],
        [0, 23.05, 0, -2, 23.05, 0, 0, 23.05, -3.6],
      ].flat(),
    );
    expect(viaductVerts.slice(0, 9).map(r6)).toEqual([0, 22.2, 0, 2, 22.2, 0, 0, 22.2, 3.6]);
    expect(viaductBarriers.map((w) => [w.x0, w.y0, w.x1, w.y1, w.zBottom, w.zTop].map(r6))).toEqual([
      [0, 3.6, 2, 0, 23, 24],
      [-2, 0, 0, -3.6, 23, 24],
    ]);
  });

  it('地上の接続点では、道床だけをふさぐ', () => {
    const ground = { elevationMode: 'ground' } as const;
    const s = joint([
      [{ ...double, ...ground }, [1, 0]],
      [{ ...single, ...ground }, [0, 1]],
    ]);
    expect(s.road.data).toHaveLength(18);
    expect(s.road.data[1]).toBeCloseTo(3.05, 9);
    expect([s.viaductVerts, s.viaductBarriers]).toEqual([[], []]);
  });

  it('まっすぐ続く線路・行き止まり・エッジが見つからない所には作らない', () => {
    const cases = [
      joint([
        [double, [1, 0]],
        [rail('e'), [-1, 0]],
      ]),
      joint([[double, [1, 0]]]),
      joint(
        [
          [double, [1, 0]],
          [single, [0, 1]],
        ],
        [double],
      ),
      joint(
        [
          [double, [1, 0]],
          [single, [0, 1]],
        ],
        [single],
      ),
    ];
    for (const s of cases) expect([s.road.data, s.viaductVerts, s.viaductBarriers]).toEqual([[], [], []]);
  });

  it('分岐の接続点では、つながる線路の床版の上に壁高欄を置かない', () => {
    const s = joint([
      [double, [1, 0]],
      [single, [0, 1]],
      [rail('e'), [-1, 0]],
    ]);
    // 床版（東側、半幅 3.6m）の外に残る壁は、床版の始点より西の側だけ
    expect(s.viaductBarriers.length).toBeGreaterThan(0);
    for (const w of s.viaductBarriers) expect(Math.max(w.x0, w.x1)).toBeLessThan(0.01);
  });
});
