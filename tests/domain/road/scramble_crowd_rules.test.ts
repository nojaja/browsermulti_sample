import { describe, expect, it } from 'vitest';
import type { CrosswalkArea } from '../../../src/domain/road/laneNetwork';
import {
  CROWD_CROSS_TIMEOUT,
  type CrowdSlot,
  type CrowdSurfaces,
  crowdSlotsAt,
  crowdSpawnQuota,
  findScrambleCorners,
  type ScrambleCorner,
  scrambleDiagonals,
  stepCrowdCrossing,
} from '../../../src/domain/road/scrambleCrowd';

/**
 * 条件に合う所だけが歩道の地面
 * @param isSidewalk 歩道か
 * @returns 地面
 */
const ground = (isSidewalk: (x: number, y: number) => boolean): CrowdSurfaces => ({
  /**
   * 車道か
   * @param x X
   * @param y Y
   * @returns 歩道でなければ車道
   */
  isRoad: (x, y) => !isSidewalk(x, y),
  isSidewalk,
});
const ALL_SIDEWALK = ground(() => true);

/**
 * 原点から見た向きに置いた角
 * @param deg 向き [度]
 * @param distance 原点からの距離
 * @returns 角
 */
function cornerAt(deg: number, distance = 1000): ScrambleCorner {
  const angle = (deg * Math.PI) / 180;
  return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, angle };
}

/**
 * 1 人が向かう角の番号（どれにも向いていなければ -1）
 * @param corners 角
 * @param slot 1 人分の位置
 * @returns 番号
 */
const headedTo = (corners: ScrambleCorner[], slot: CrowdSlot) =>
  corners.findIndex((c) => Math.abs(Math.atan2(c.y - slot.y, c.x - slot.x) - slot.heading) < 1e-9);

/**
 * 角ごとに、そこへ向かう人数を数える
 * @param corners 角（0 番に人だまりを作る）
 * @returns 角の番号 → 人数
 */
function headcounts(corners: ScrambleCorner[]): Record<number, number> {
  const out: Record<number, number> = {};
  for (const slot of crowdSlotsAt(corners, 0, 200, ALL_SIDEWALK)) {
    const to = headedTo(corners, slot);
    out[to] = (out[to] ?? 0) + 1;
  }
  return out;
}

describe('斜め横断の向き', () => {
  /**
   * 横断歩道
   * @param x 中心 X
   * @param extra 上書きする項目
   * @returns 横断歩道
   */
  const crosswalk = (x: number, extra: Partial<CrosswalkArea> = {}): CrosswalkArea => ({
    x,
    y: 5,
    angle: 0.3,
    width: 10,
    depth: 2.4,
    isScramble: true,
    ...extra,
  });

  it('中心から 1m 以内にある斜めの横断歩道だけから、渡る向きとその逆を作る', () => {
    const found = [0.3 + Math.PI / 2, 0.3 + Math.PI * 1.5];
    expect(scrambleDiagonals([crosswalk(11)], 10, 5)).toEqual(found);
    expect(scrambleDiagonals([crosswalk(11.1), crosswalk(10, { isScramble: false })], 10, 5)).toEqual([]);
    expect(scrambleDiagonals([crosswalk(10, { y: 6.1 }), crosswalk(10)], 10, 5)).toEqual(found);
  });
});

describe('横断待ちの角', () => {
  /**
   * 中心からの距離で決まる歩道に当たる角の、中心からの距離
   * @param isSidewalk 距離 → 歩道か
   * @returns 角ごとの距離
   */
  const distances = (isSidewalk: (r: number) => boolean) => {
    const surfaces = ground((x, y) => isSidewalk(Math.round(Math.hypot(x - 10, y - 20) * 1e6) / 1e6));
    return findScrambleCorners(10, 20, [0.5, 2], surfaces).map((c) => {
      expect(Math.atan2(c.y - 20, c.x - 10)).toBeCloseTo(c.angle, 9);
      return Math.round(Math.hypot(c.x - 10, c.y - 20) * 1e6) / 1e6;
    });
  };

  it('最初に当たる歩道の 1.6m 奥に置き、奥が歩道でなければ 0.5m 奥に留める', () => {
    expect(distances((r) => r >= 10)).toEqual([11.6, 11.6]);
    expect(distances((r) => r >= 10 && r < 11.5)).toEqual([10.5, 10.5]);
  });

  it('0.5m 先から 45m 先までを探し、歩道が無い向きは除く', () => {
    expect(distances((r) => r >= 0.5)).toEqual([2.1, 2.1]);
    expect(distances((r) => r >= 45)).toEqual([46.6, 46.6]);
    expect(distances((r) => r >= 45.1)).toEqual([]);
    const right = ground((x) => x > 5);
    expect(findScrambleCorners(0, 0, [0, Math.PI], right).map((c) => c.angle)).toEqual([0]);
  });
});

describe('人だまりの並び', () => {
  const FOUR = [45, 135, 225, 315].map((deg) => cornerAt(deg));

  it('位置・渡る向き・歩き出しの遅れは、角の番号と順番だけで決まる', () => {
    const near = [45, 135, 225, 315].map((deg) => cornerAt(deg, 15));
    const slots = near.map((_, i) => crowdSlotsAt(near, i, 4, ALL_SIDEWALK));
    const rows = slots.map((list) =>
      list.map((s) => [s.x, s.y, s.heading, s.delay].map((v) => Math.round(v * 1000) / 1000 + 0)),
    );
    expect(rows).toMatchSnapshot();
  });

  it('角の外側の半円の中に集まる', () => {
    const [corner] = FOUR;
    for (const s of crowdSlotsAt(FOUR, 0, 100, ALL_SIDEWALK)) {
      const [dx, dy] = [s.x - corner.x, s.y - corner.y];
      expect(Math.hypot(dx, dy)).toBeLessThanOrEqual(2.4);
      expect(dx * Math.cos(corner.angle) + dy * Math.sin(corner.angle)).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  it('およそ 4 割が斜め向かい、3 割ずつが左右の隣へ渡る（角の並び順によらない）', () => {
    const counts = headcounts(FOUR);
    expect(counts).toMatchSnapshot();
    expect(Object.keys(counts)).toEqual(['1', '2', '3']);
    const shuffled = headcounts([FOUR[0], FOUR[2], FOUR[3], FOUR[1]]);
    expect([shuffled[1], shuffled[2], shuffled[3]]).toEqual([counts[2], counts[3], counts[1]]);
  });

  it('135° を超えて離れた角は斜め向かい、45° を超えれば隣とみなし、それより近い角へは渡らない', () => {
    const { 2: opposite, 1: left, 3: right } = headcounts(FOUR);
    /**
     * 0° の角から見て、指定した向きに角が 1 つだけあるときに、そこへ渡る人数
     * @param deg 向き
     * @returns 人数
     */
    const toward = (deg: number) => headcounts([cornerAt(0), cornerAt(deg)])[1] ?? 0;
    expect([136, 180, -136].map(toward)).toEqual([opposite, opposite, opposite]);
    expect([134, 46].map(toward)).toEqual([left, left]);
    expect([-134, -46].map(toward)).toEqual([right, right]);
    expect([44, -44].map(toward)).toEqual([0, 0]);
  });

  it('同じ側に角が 2 つあれば、先に並ぶ方へ渡る', () => {
    const pairs = [
      [170, 190],
      [80, 100],
      [-80, -100],
    ];
    for (const [a, b] of pairs) {
      const counts = headcounts([cornerAt(0), cornerAt(a), cornerAt(b)]);
      expect(counts[1]).toBeGreaterThan(0);
      expect(counts[2]).toBeUndefined();
    }
  });

  it('渡る先が無ければ、自分の角の中心を向く', () => {
    const alone = [cornerAt(0)];
    expect(headcounts(alone)).toEqual({ 0: 200 });
  });

  it('歩道から外れる位置は捨てて次を試し、1 人あたり 6 回までで打ち切る', () => {
    const [corner] = FOUR;
    let tried = 0;
    /**
     * 角より東だけの歩道（調べた回数を数える）
     * @param x X
     * @returns 歩道か
     */
    const east = (x: number) => {
      tried++;
      return x > corner.x + 1;
    };
    const slots = crowdSlotsAt(FOUR, 0, 5, ground(east));
    expect(slots).toHaveLength(5);
    expect(slots.every((s) => s.x > corner.x + 1)).toBe(true);
    expect(tried).toBeGreaterThan(5);
    tried = 0;
    expect(
      crowdSlotsAt(
        FOUR,
        0,
        5,
        ground((x) => east(x) && false),
      ),
    ).toEqual([]);
    expect(tried).toBe(30);
    expect(crowdSlotsAt(FOUR, 4, 5, ALL_SIDEWALK)).toEqual([]);
  });
});

describe('人数の上限と横断の終わり', () => {
  it('上限を超えて待っていても、減らす数にはしない', () => {
    expect([crowdSpawnQuota(25, 0, 72), crowdSpawnQuota(20, 0, 72)]).toEqual([0, 0]);
  });

  it('時間切れちょうどまでは続け、終わった横断は再開しない', () => {
    expect(stepCrowdCrossing('pending', false, false, CROWD_CROSS_TIMEOUT)).toBe('pending');
    expect(stepCrowdCrossing('pending', false, true, 1)).toBe('entered');
    expect(stepCrowdCrossing('entered', true, false, 1)).toBe('entered');
    expect(stepCrowdCrossing('entered', true, true, CROWD_CROSS_TIMEOUT + 0.1)).toBe('done');
    expect(stepCrowdCrossing('done', true, true, 1)).toBe('done');
  });
});
