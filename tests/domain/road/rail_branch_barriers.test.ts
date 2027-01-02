import { describe, expect, it } from 'vitest';
import { visibleBarrierSpans } from '../../../src/domain/road/barrierOpenings';
import type { Vec2 } from '../../../src/domain/road/centerline';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

/** 複線の床版の半幅 [m]（線路 2 本 × 3.2m ÷ 2 + 余白 0.4m） */
const MAIN_HALF = 3.6;

describe('床版の上を横切る壁高欄の範囲', () => {
  const deck = {
    pts: [
      [0, 0],
      [50, 0],
      [100, 0],
    ] as Vec2[],
    halfWidth: 4,
  };

  it('床版が無ければ、全体を残す', () => {
    expect(visibleBarrierSpans([0, 0], [10, 0], [])).toEqual([[0, 1]]);
  });

  it('横切る壁は、床版に入ってから出るまでを省く', () => {
    const spans = visibleBarrierSpans([50, -10], [50, 10], [deck]);
    expect(spans).toHaveLength(2);
    expect(spans[0][0]).toBe(0);
    expect(spans[0][1]).toBeCloseTo(0.3, 2);
    expect(spans[1][0]).toBeCloseTo(0.7, 2);
    expect(spans[1][1]).toBe(1);
  });

  it('途中から始まる・途中で終わる壁は、床版の外だけを残す', () => {
    const [out] = visibleBarrierSpans([30, 0], [30, 20], [deck]);
    expect(out[0]).toBeCloseTo(0.2, 2);
    const [into] = visibleBarrierSpans([30, 20], [30, 0], [deck]);
    expect(into[1]).toBeCloseTo(0.8, 2);
  });

  it('床版の中に収まる壁は残さず、縁に沿う壁と、床版の端より先の壁は残す', () => {
    expect(visibleBarrierSpans([10, 1], [90, 1], [deck])).toEqual([]);
    expect(visibleBarrierSpans([10, 4], [90, 4], [deck])).toEqual([[0, 1]]);
    expect(visibleBarrierSpans([-1, -3], [-1, 3], [deck])).toEqual([[0, 1]]);
    expect(visibleBarrierSpans([101, -3], [101, 3], [deck])).toEqual([[0, 1]]);
  });

  it('床版の中心線から離れていても、幅の中にある壁は残さない。遠くの床版は近くの床版の判定に影響しない', () => {
    for (const y of [3.9, -3.9]) expect(visibleBarrierSpans([10, y], [90, y], [deck])).toEqual([]);
    const upright = { pts: deck.pts.map(([x, y]): Vec2 => [y + 200, x]), halfWidth: 4 };
    for (const x of [203.9, 196.1]) expect(visibleBarrierSpans([x, 10], [x, 90], [deck, upright])).toEqual([]);
    expect(visibleBarrierSpans([10, 3.9], [90, 3.9], [upright, deck])).toEqual([]);
    expect(visibleBarrierSpans([10, 30], [90, 30], [upright, deck])).toEqual([[0, 1]]);
  });
});

describe('高架の線路の分岐', () => {
  /**
   * 東西の複線の本線（接続点は (200, 200)）から、北東へ単線が分かれる高架
   * @param extra 線路の指定
   * @returns 道路網の形状
   */
  function branched(extra: Partial<MapEdge> = {}) {
    const rail: Partial<MapEdge> = { kind: 'rail', elevationMode: 'viaduct', viaductHeightMeters: 10, ...extra };
    return buildRoadNetworkGeometry(
      [gnode('W', 50, 200), gnode('J', 200, 200), gnode('E', 350, 200), gnode('B', 340, 160)],
      [
        gedge('w', 'W', 'J', { roadProfile: 'R1_2L', ...rail }),
        gedge('e', 'J', 'E', { roadProfile: 'R1_2L', ...rail }),
        gedge('b', 'J', 'B', { roadProfile: 'R1_1L', ...rail }),
      ],
    );
  }

  /**
   * 路面より上に立つ壁高欄（高さ 1m）を 0.25m 刻みの点に直す（スロープ下をふさぐ当たりは除く）
   * @param barriers 壁高欄
   * @returns 壁高欄の上の点
   */
  function barrierPoints(barriers: ReturnType<typeof branched>['viaductBarriers']): Vec2[] {
    const upper = barriers.filter((b) => Math.abs(b.zTop - b.zBottom - 1) < 1e-6);
    return upper.flatMap(({ x0, y0, x1, y1 }) => {
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.25);
      return Array.from({ length: n + 1 }, (_, i): Vec2 => [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]);
    });
  }

  it.each([
    ['高架', {}],
    ['スロープ', { elevationMode: 'ramp' }],
  ] as Array<[string, Partial<MapEdge>]>)('%sの本線と分岐線の線路の上には、壁高欄を置かない', (_label, extra) => {
    const points = barrierPoints(branched(extra).viaductBarriers);
    expect(points.length).toBeGreaterThan(1000);
    const onMain = points.filter(([x, y]) => x > 50 && x < 350 && Math.abs(y - 200) < MAIN_HALF - 0.05);
    expect(onMain).toEqual([]);
    // 分岐線（半幅 2m）の中心線からの距離
    const len = Math.hypot(140, 40);
    const onBranch = points.filter(([x, y]) => {
      const along = ((x - 200) * 140 - (y - 200) * 40) / len;
      const across = ((x - 200) * 40 + (y - 200) * 140) / len;
      return along > 0 && along < len && Math.abs(across) < 1.95;
    });
    expect(onBranch).toEqual([]);
  });

  it('外側の壁高欄は途切れず、本線と分岐線の間の壁は床版が離れた所から始まる', () => {
    const points = barrierPoints(branched().viaductBarriers);
    /**
     * 東西に伸びる壁のうち、指定の Y にある点の X の範囲
     * @param y 壁の Y
     * @returns 左端・右端・点の間隔の最大
     */
    const extent = (y: number): number[] => {
      const xs = points.filter((p) => Math.abs(p[1] - y) < 0.02).map((p) => p[0]);
      xs.sort((a, b) => a - b);
      const gap = Math.max(...xs.slice(1).map((x, i) => x - xs[i]));
      return [xs[0], xs[xs.length - 1], gap];
    };
    const [south0, south1, southGap] = extent(200 + MAIN_HALF);
    expect([south0, south1]).toEqual([expect.closeTo(50, 1), expect.closeTo(350, 1)]);
    expect(southGap).toBeLessThan(0.5);

    // 分岐線の南の縁が本線の北の縁（y = 196.4）と交わる X = 200 + (3.6 + 2 × 145.6 / 140) × 140 / 40
    const gore = 200 + ((MAIN_HALF + (2 * Math.hypot(140, 40)) / 140) * 140) / 40;
    const north = points.filter((p) => Math.abs(p[1] - (200 - MAIN_HALF)) < 0.02).map((p) => p[0]);
    const [before, after] = [north.filter((x) => x < gore - 0.1), north.filter((x) => x > gore - 0.1)];
    expect(Math.min(...after)).toBeCloseTo(gore, 1);
    // 接続点の西側の壁は、分岐線の床版に入るまで続く
    expect(Math.max(...before)).toBeGreaterThan(199);
    expect(Math.max(...before)).toBeLessThan(210);
  });

  it('壁高欄を開けても、床版の面はそのまま残る', () => {
    const { viaductDecks, viaductStructureVertices } = branched();
    expect(viaductDecks).toHaveLength(3);
    // 床版の裏面（高さ 9.2m に平らな三角形）が接続点の東の本線の中央にもある
    let under = 0;
    for (let i = 0; i < viaductStructureVertices.length; i += 9) {
      const t = viaductStructureVertices.slice(i, i + 9);
      const flat = [t[1], t[4], t[7]].every((z) => Math.abs(z - 9.2) < 0.01);
      if (flat && Math.max(t[0], t[3], t[6]) > 200) under++;
    }
    expect(under).toBeGreaterThan(1);
  });

  it('道路の高架や、2 本がつながるだけの線路では、壁高欄を開けない', () => {
    const nodes = [gnode('W', 50, 200), gnode('J', 200, 200), gnode('E', 350, 200)];
    const rail: Partial<MapEdge> = {
      kind: 'rail',
      elevationMode: 'viaduct',
      viaductHeightMeters: 10,
      roadProfile: 'R1_2L',
    };
    const { viaductBarriers } = buildRoadNetworkGeometry(nodes, [
      gedge('w', 'W', 'J', rail),
      gedge('e', 'J', 'E', rail),
    ]);
    const total = viaductBarriers.reduce((sum, b) => sum + Math.hypot(b.x1 - b.x0, b.y1 - b.y0), 0);
    expect(total).toBeCloseTo(600, 3);
  });
});
