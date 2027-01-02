import { describe, expect, it } from 'vitest';
import type { ProceduralBuildingDescriptor } from '../../../src/domain/placement/proceduralStructures';
import {
  ENTRANCE_WIDTH,
  KICKBOARD_SPACING,
  KICKBOARD_WALL_OFFSET,
  planStreetDressing,
  ringWalls,
  type StreetDressingPlan,
  type StreetDressingSurfaces,
} from '../../../src/domain/placement/streetDressing';

type Point = [number, number];

/** 建物の外形の向き（どの壁も軸に沿わない）と、東西・南北の壁の長さ */
const TURN = 0.6;
const [LONG_WALL, SHORT_WALL] = [9, 5];
/** 壁の端とのぼり旗から空ける距離 [m] */
const CLEARANCE = 0.45;

/**
 * 斜めに建つ商業ビル（1 階の床は 2m。1 階の下に基礎の層がある）
 * @param x 中心 X
 * @param y 中心 Y
 * @returns 建物
 */
function turnedBuilding(x: number, y: number): ProceduralBuildingDescriptor {
  const [cos, sin] = [Math.cos(TURN), Math.sin(TURN)];
  const corners: Point[] = [
    [-LONG_WALL / 2, -SHORT_WALL / 2],
    [LONG_WALL / 2, -SHORT_WALL / 2],
    [LONG_WALL / 2, SHORT_WALL / 2],
    [-LONG_WALL / 2, SHORT_WALL / 2],
  ];
  return {
    kind: 'commercial_building',
    x,
    y,
    layers: [
      { role: 'base', zBottom: 0, height: 2 },
      { role: 'ground', zBottom: 2, height: 4 },
    ],
    collisionParts: [],
    footprintPolygon: corners.map(([u, v]): Point => [x + u * cos - v * sin, y + u * sin + v * cos]),
  } as unknown as ProceduralBuildingDescriptor;
}

/** 位置をずらして並べた建物（位置から決まる乱数を変える） */
const BUILDINGS = Array.from({ length: 200 }, (_, i) => turnedBuilding((i % 20) * 30.25, Math.floor(i / 20) * 40.5));

/**
 * 一面の歩道
 * @returns 常に true
 */
const ALL_SIDEWALK = (): boolean => true;
/**
 * 平らな地面
 * @returns 常に 0
 */
const FLAT = (): number => 0;
/**
 * 車道の無い街路
 * @returns 常に false
 */
const NO_ROAD = (): boolean => false;

/**
 * 建物を、一面の歩道の上に置いたときの配置を求める
 * @param buildings 建物
 * @param isRoad 車道か
 * @returns 配置
 */
function planOn(
  buildings: ProceduralBuildingDescriptor[],
  isRoad: StreetDressingSurfaces['isRoad'] = NO_ROAD,
): StreetDressingPlan {
  return planStreetDressing(buildings, { isSidewalk: ALL_SIDEWALK, isRoad }, FLAT);
}

/** 1 つの入口と、同じ壁の前にある物の、入口から壁に沿った距離 */
interface WallLayout {
  /** 壁の両端（入口からの距離） */
  ends: number[];
  kickboards: number[];
  flags: number[];
}

/**
 * 入口のある壁ごとに、同じ壁の前の物を集める
 * @param building 建物
 * @param plan その建物だけの配置
 * @returns 壁ごとの並び
 */
function layoutsOf(building: ProceduralBuildingDescriptor, plan: StreetDressingPlan): WallLayout[] {
  const walls = ringWalls(building.footprintPolygon ?? []);
  return plan.entrances.map((entrance) => {
    const [cos, sin] = [Math.cos(entrance.angle), Math.sin(entrance.angle)];
    /**
     * 壁から決まった距離だけ離れた物の、入口からの距離を集める
     * @param items 物
     * @param offset 壁からの距離
     * @returns 壁に沿った距離
     */
    const alongs = (items: Array<{ x: number; y: number }>, offset: number): number[] =>
      items
        .map(({ x, y }) => [x - entrance.x, y - entrance.y])
        .filter(([dx, dy]) => Math.abs(dx * cos + dy * sin - offset) < 1e-6)
        .map(([dx, dy]) => dy * cos - dx * sin);
    const wall = walls.find((w) => Math.abs(w.nx - cos) + Math.abs(w.ny - sin) < 1e-9);
    return {
      ends: [wall?.a, wall?.b].map((p) => (p ? (p[1] - entrance.y) * cos - (p[0] - entrance.x) * sin : NaN)),
      kickboards: alongs(plan.kickboards, KICKBOARD_WALL_OFFSET),
      flags: alongs(plan.flags, 0.7),
    };
  });
}

const LAYOUTS = BUILDINGS.flatMap((b) => layoutsOf(b, planOn([b])));

describe('入口の横のキックボードの並び', () => {
  it('どの向きの壁でも、扉の横から等間隔で並べる', () => {
    const parked = LAYOUTS.filter((l) => l.kickboards.length > 0);
    expect(parked.length).toBeGreaterThan(40);
    expect(parked.flatMap((l) => l.kickboards)).toHaveLength(planOn(BUILDINGS).kickboards.length);
    for (const { kickboards } of parked) {
      kickboards.forEach((along, i) => {
        expect(Math.abs(along)).toBeCloseTo(ENTRANCE_WIDTH / 2 + 0.6 + i * KICKBOARD_SPACING, 6);
        expect(Math.sign(along)).toBe(Math.sign(kickboards[0]));
      });
    }
  });

  it('壁の端とのぼり旗から 45cm 以上空ける', () => {
    /** 端・旗に最も近い所までの距離 */
    const gaps = { edge: Infinity, flag: Infinity };
    for (const { ends, kickboards, flags } of LAYOUTS) {
      for (const along of kickboards) {
        for (const end of ends) gaps.edge = Math.min(gaps.edge, Math.abs(end - along));
        for (const flag of flags) gaps.flag = Math.min(gaps.flag, Math.abs(flag - along));
      }
    }
    expect(gaps.edge).toBeGreaterThanOrEqual(CLEARANCE);
    expect(gaps.flag).toBeGreaterThanOrEqual(CLEARANCE);
    // 空け過ぎてもいない
    expect(gaps.edge).toBeLessThan(CLEARANCE + 0.5);
    expect(gaps.flag).toBeLessThan(CLEARANCE + 0.5);
  });

  it('ほかの建物の前の旗では打ち切らない', () => {
    const alone = BUILDINGS.flatMap((b) => planOn([b]).kickboards);
    expect(planOn(BUILDINGS).kickboards).toEqual(alone);
  });

  it.each([
    ['中心', 0.9, 1.1],
    ['前の端', 1.55, 1.65],
  ])('車体の%sが車道に掛かる所には並べない', (_label, near, far) => {
    const walls = BUILDINGS.map((b) => ringWalls(b.footprintPolygon ?? []));
    BUILDINGS.forEach((b, i) => {
      /**
       * 壁から near〜far の帯だけを車道にする
       * @param x X
       * @param y Y
       * @returns 車道なら true
       */
      const isRoad = (x: number, y: number): boolean => {
        const out = Math.max(...walls[i].map((w) => (x - w.a[0]) * w.nx + (y - w.a[1]) * w.ny));
        return out > near && out < far;
      };
      const plan = planOn([b], isRoad);
      expect(plan.kickboards).toEqual([]);
      expect(plan.entrances).toEqual(planOn([b]).entrances);
    });
  });

  it('1 階の床の高さは、基礎ではなく 1 階の層から決める', () => {
    const { entrances } = planOn(BUILDINGS);
    expect(entrances.length).toBeGreaterThan(0);
    expect(entrances.every((e) => e.floorZ === 2)).toBe(true);
  });
});

describe('いびつな外形の壁の向き', () => {
  /** 右上の斜めの辺の中点が、重心より少し左にある四角形（重心は原点） */
  const SKEWED: Point[] = [
    [1.5, 1.8],
    [-1.7, 4.2],
    [-2, -3],
    [2.2, -3],
  ];

  it.each<[string, Point[]]>([
    ['左回り', SKEWED],
    ['右回り', [...SKEWED].reverse()],
    ['縦横を入れ替えた形', SKEWED.map(([x, y]): Point => [y, x])],
    ['縦横を入れ替えた逆回り', SKEWED.map(([x, y]): Point => [y, x]).reverse()],
  ])('どの壁も重心から離れる向きを外にする（%s）', (_label, ring) => {
    for (const w of ringWalls(ring)) {
      const [mx, my] = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
      expect(mx * w.nx + my * w.ny).toBeGreaterThan(0.5);
    }
  });
});
