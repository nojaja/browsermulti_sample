/**
 * 高架道路の防音壁と照明柱の、位置・高さ・向き（road_geometry_and_junction §9.8）
 */
import { describe, expect, it } from 'vitest';
import type { Vec2 } from '../../../src/domain/road/centerline';
import {
  collectFittedRims,
  type DeckFittings,
  type FittedRim,
  planDeckFittings,
  type SoundWallPanel,
} from '../../../src/domain/road/deckFittings';
import { ROAD_WIDTH_METERS } from '../../../src/domain/road/profiles';
import type { LayoutNode } from '../../../src/domain/road/roadLayout';
import type { ViaductDeckOutline } from '../../../src/domain/road/viaductStructure';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import { gedge } from '../../helpers/world/roadGraphWorld';

const DECK = { elevationMode: 'viaduct', roadClass: 'expressway', roadProfile: 'R1_2L' } as const;
const HALF = ROAD_WIDTH_METERS.R1_2L / 2;
/** 線の中心から壁高欄（幅 35cm）の中心まで */
const RAIL = HALF + 0.175;

/**
 * (100, 100) から (0.6, 0.8) の向きへ進んだ点（横は +n = (-0.8, 0.6) の側が正）
 * @param s 進んだ距離
 * @param offset 横のずれ
 * @returns 位置
 */
const at = (s: number, offset = 0): Vec2 => [100 + 0.6 * s - 0.8 * offset, 100 + 0.8 * s + 0.6 * offset];

/**
 * 値を 1µm 単位に丸める
 * @param values 値
 * @returns 丸めた値
 */
const round = (values: readonly number[]): number[] => values.map((v) => Math.round(v * 1e6) / 1e6 + 0);

/**
 * 板の両端の位置と高さ
 * @param w 板
 * @returns [x0, y0, z0, x1, y1, z1]
 */
const ends = (w: SoundWallPanel): number[] => round([w.x0, w.y0, w.z0, w.x1, w.y1, w.z1]);

/**
 * 線 1 本の付属物を計画する
 * @param edge 線
 * @param pts 中心線
 * @param centerZs 中心線の点ごとの標高
 * @param decks ほかの床版
 * @returns 付属物（無ければ空）
 */
function plan(edge: MapEdge, pts: Vec2[], centerZs: number[], decks: ViaductDeckOutline[] = []): DeckFittings {
  return planDeckFittings([{ edge, pts, centerZs, own: new Set() }], [], decks) ?? { walls: [], lights: [] };
}

describe('斜めで坂のある高架の付属物', () => {
  // 長さ 72m で 7.2m 上る
  const pts = [at(0), at(72)];

  it('防音壁は 5m 以下に等分し、左右の壁高欄の中心に、路面の高さで並べる', () => {
    const { walls, lights } = plan(gedge('d', 'a', 'b', { ...DECK, soundWall: true }), pts, [10, 17.2]);
    const want = [RAIL, -RAIL].flatMap((offset) =>
      Array.from({ length: 15 }, (_, i) =>
        round([...at(i * 4.8, offset), 10 + i * 0.48, ...at((i + 1) * 4.8, offset), 10 + (i + 1) * 0.48]),
      ),
    );
    expect(walls.map(ends)).toEqual(want);
    expect(lights).toEqual([]);
  });

  it('照明柱は車道を向き、前後 11m の車道の幅いっぱいを照らす', () => {
    const { walls, lights } = plan(gedge('d', 'a', 'b', { ...DECK, deckLights: true }), pts, [10, 17.2]);
    expect(walls).toEqual([]);
    expect(lights.map((l) => [l.side, l.along])).toEqual([
      ['left', 12],
      ['left', 42],
      ['right', 27],
      ['right', 57],
    ]);
    for (const { side, along, x, y, z, angle, pool } of lights) {
      const sign = side === 'left' ? 1 : -1;
      expect(round([x, y, z])).toEqual(round([...at(along, sign * RAIL), 10 + along * 0.1]));
      // 柱から中心線へ向かう向き
      expect(round([Math.cos(angle), Math.sin(angle)])).toEqual([0.8 * sign, -0.6 * sign]);
      const corners = [
        [-11, -HALF],
        [11, -HALF],
        [11, HALF],
        [-11, HALF],
      ].map(([ds, offset]) => round([...at(along + ds, offset), 10 + (along + ds) * 0.1]));
      expect(pool.map(round)).toEqual(corners);
    }
  });
});

describe('ほかの床版との重なり', () => {
  const edge = gedge('d', 'a', 'b', { ...DECK, soundWall: true });
  /** 東西 20m の高架（板は 5m ごと） */
  const pts: Vec2[] = [
    [0, 100],
    [20, 100],
  ];
  /**
   * 線を横切る床版
   * @param x0 西の端
   * @param x1 東の端
   * @param z 高さ
   * @returns 床版
   */
  const crossing = (x0: number, x1: number, z: number): ViaductDeckOutline => ({
    left: [
      [x0, 80, z],
      [x0, 120, z],
    ],
    right: [
      [x1, 80, z],
      [x1, 120, z],
    ],
  });
  /**
   * 残った板の西の端
   * @param deck ほかの床版
   * @returns 北側と南側の、板の西の端
   */
  const remaining = (deck: ViaductDeckOutline): number[] =>
    plan(edge, pts, [10, 10], [deck]).walls.map((w) => Math.round(w.x0));

  it('板の中央だけに重なる狭い床版でも、その板を置かない', () => {
    expect(remaining(crossing(7, 8, 10))).toEqual([0, 10, 15, 0, 10, 15]);
  });

  it('防音壁の上端に、床版の厚み 2m を足した高さまでを重なりとみなす', () => {
    // 路面 10m に、壁高欄 1m・防音壁 2m・床版の厚み 2m を足すと 15m
    expect(remaining(crossing(7, 8, 14.9))).toHaveLength(6);
    expect(remaining(crossing(7, 8, 15.1))).toHaveLength(8);
    expect(remaining(crossing(7, 8, 9.1))).toHaveLength(6);
    expect(remaining(crossing(7, 8, 8.9))).toHaveLength(8);
  });
});

describe('合流・分岐の口元の外周', () => {
  const FORWARD = { ...DECK, onewayDirection: 'forward' } as const;
  /**
   * 斜めに 40m 延びる外周の付属物
   * @param first 枝 0
   * @param second 枝 1
   * @param end 枝 0 のどちらの端が接続点か
   * @returns 付属物（無ければ undefined）
   */
  function rimOf(first: Partial<MapEdge>, second: Partial<MapEdge>, end: 'from' | 'to' = 'from') {
    const rim: FittedRim = {
      line: [at(0), at(40)],
      /**
       * 路面の標高
       * @param p 位置
       * @returns 標高
       */
      zAt: (p) => 10 + (p[0] - 100) * 0.1,
      arms: [
        { edge: gedge('first', 'n', 'a', { ...FORWARD, ...first }), end },
        { edge: gedge('second', 'n', 'b', { ...FORWARD, ...second }), end: 'from' },
      ],
    };
    return planDeckFittings([], [rim], []);
  }

  it('照明柱は外周の線の上に立ち、狭い方の車道の幅だけ内側を照らす', () => {
    const { walls, lights } = rimOf({ roadProfile: 'R2_4L' }, { deckLights: true })!;
    expect(walls).toEqual([]);
    expect(lights).toHaveLength(1);
    const [{ x, y, z, angle, pool, edgeId, side }] = lights;
    expect([edgeId, side]).toEqual(['first', 'right']);
    expect(round([x, y, z])).toEqual(round([...at(12), 10 + 12 * 0.06]));
    expect(round([Math.cos(angle), Math.sin(angle)])).toEqual([-0.8, 0.6]);
    const corners = [
      [1, 0],
      [23, 0],
      [23, HALF * 2],
      [1, HALF * 2],
    ].map(([s, offset]) => round([...at(s, offset), 10 + s * 0.06]));
    expect(pool.map(round)).toEqual(corners);
  });

  it('防音壁は外周の線の上に並べる', () => {
    const { walls, lights } = rimOf({}, { soundWall: true })!;
    expect(lights).toEqual([]);
    expect(walls.map(ends)).toEqual(
      Array.from({ length: 8 }, (_, i) => round([...at(i * 5), 10 + i * 0.3, ...at(i * 5 + 5), 10 + (i + 1) * 0.3])),
    );
  });

  it('走る向きの左側になる外周には照明柱を立てず、対面通行ならどちらにも立てる', () => {
    const lit = { deckLights: true } as const;
    expect(rimOf(lit, lit, 'to')).toBeUndefined();
    expect(rimOf({ ...lit, onewayDirection: 'backward' }, lit)).toBeUndefined();
    expect(rimOf({ ...lit, onewayDirection: 'backward' }, lit, 'to')?.lights).toHaveLength(1);
    expect(rimOf({ ...lit, onewayDirection: undefined }, lit, 'to')?.lights).toHaveLength(1);
  });

  it('付けられない線の指定は使わない', () => {
    expect(rimOf({}, { elevationMode: 'ramp', soundWall: true })).toBeUndefined();
    expect(rimOf({}, { elevationMode: 'ground', deckLights: true })).toBeUndefined();
  });

  it('外周を集めるのは、高架だけの接続点で、どれかの線に付属物の指定があるときだけ', () => {
    /**
     * 2 本の線の接続点から集めた外周
     * @param first 線 1
     * @param second 線 2
     * @returns 外周
     */
    const collect = (first: Partial<MapEdge>, second: Partial<MapEdge>) => {
      const edges = [gedge('e1', 'a', 'n', { ...DECK, ...first }), gedge('e2', 'n', 'b', { ...DECK, ...second })];
      const inner = [
        [at(0), at(5)],
        [at(9), at(12)],
      ];
      const node = {
        arms: [
          { edgeId: 'e1', end: 'to' },
          { edgeId: 'e2', end: 'from' },
        ],
        sidewalkCorners: inner.map((line) => ({ inner: line, outer: line })),
      } as unknown as LayoutNode;
      return collectFittedRims(node, new Map(edges.map((e) => [e.id, e])), () => 0);
    };
    const rims = collect({ soundWall: true }, {});
    expect(rims.map((r) => r.arms.map((a) => [a.edge.id, a.end]))).toEqual([
      [
        ['e1', 'to'],
        ['e2', 'from'],
      ],
      [
        ['e2', 'from'],
        ['e1', 'to'],
      ],
    ]);
    expect(rims.map((r) => r.line[0])).toEqual([at(0), at(9)]);
    expect(collect({}, { deckLights: true })).toHaveLength(2);
    expect(collect({}, {})).toEqual([]);
    expect(collect({ deckLights: true, elevationMode: 'ground' }, {})).toEqual([]);
    expect(collect({ deckLights: true, elevationMode: 'ramp' }, { elevationMode: 'ramp' })).toEqual([]);
  });
});
