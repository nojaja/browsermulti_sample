import { describe, expect, it } from 'vitest';
import {
  closureAheadStart,
  constructionSiteProps,
  curbSideSign,
  getConstructionSites,
  isLaneRangeClosed,
  laneWidthAt,
  planConstructionSites,
} from '../../../src/domain/road/constructionSites';
import { type LaneNetwork, type LanePath, lanePointAt } from '../../../src/domain/road/laneNetwork';

/**
 * 東へまっすぐ伸びる車線（片側 2 車線の路肩側）
 * @param id ID
 * @param extra 上書きする項目
 * @param y 車線の中心の Y
 * @returns 車線
 */
function lane(id: string, extra: Partial<LanePath> = {}, y = 0): LanePath {
  const length = extra.length ?? 200;
  return {
    id,
    kind: 'lane',
    edgeId: `edge-${id}`,
    nodeId: null,
    fromNodeId: 'a',
    toNodeId: 'b',
    laneIndex: 0,
    laneCount: 2,
    points: [
      [0, y],
      [length, y],
    ],
    cum: [0, length],
    length,
    next: [],
    stopS: null,
    turn: 'straight',
    leftId: null,
    rightId: null,
    ...extra,
  };
}

/**
 * 車線だけの車線ネットワーク
 * @param lanes 車線
 * @returns 車線ネットワーク
 */
const netOf = (...lanes: LanePath[]): LaneNetwork => ({
  paths: new Map(lanes.map((l) => [l.id, l])),
  crosswalks: [],
  nodes: new Map(),
  /**
   * 最寄りの車線（このテストでは使わない）
   * @returns null
   */
  nearestLane: () => null,
});

/** 番号順の車線の ID */
const IDS = Array.from({ length: 60 }, (_, i) => `lane${i}`);
/** ID から決まる抽選に当たる車線の ID */
const PICKED = IDS.filter((id) => planConstructionSites(netOf(lane(id))).length > 0);
const [FIRST, SECOND] = PICKED;

/**
 * 抽選に当たる ID の車線に置いた工事現場
 * @param extra 車線の上書き項目
 * @returns 工事現場
 */
const sitesFor = (extra: Partial<LanePath>) => planConstructionSites(netOf(lane(FIRST, extra)));

describe('工事現場を置く車線', () => {
  it('抽選と位置は ID だけで決まる', () => {
    const sites = PICKED.map((id) => planConstructionSites(netOf(lane(id)))[0]);
    expect(sites.map((s) => [s.pathId, Math.round(s.s0 * 1000) / 1000])).toMatchSnapshot();
    // 空きは 200 − 30 − 38 − 16 = 116m。作業帯はその 30〜70% の所から始まる
    for (const { s0, s1, closureStart } of sites) {
      expect(s0).toBeGreaterThanOrEqual(38 + 116 * 0.3);
      expect(s0).toBeLessThan(38 + 116 * 0.7);
      expect([s1 - s0, s0 - closureStart].map((d) => Math.round(d * 1e6) / 1e6)).toEqual([16, 8]);
    }
  });

  it('路肩側の車線で、片側 2 車線以上のときだけ置く', () => {
    expect(sitesFor({})).toHaveLength(1);
    expect(sitesFor({ laneCount: 3 })).toHaveLength(1);
    expect(sitesFor({ laneCount: 1 })).toEqual([]);
    expect(sitesFor({ laneIndex: 1 })).toEqual([]);
    expect(sitesFor({ kind: 'connector' })).toEqual([]);
  });

  it('両端 30m とテーパー 8m、作業帯 16m が入る長さ（84m）がちょうどあれば置く', () => {
    expect(sitesFor({ length: 84 })).toMatchObject([{ closureStart: 30, s0: 38, s1: 54 }]);
    expect(sitesFor({ length: 83.9 })).toEqual([]);
    expect(sitesFor({ stopS: 84 })).toMatchObject([{ s0: 38 }]);
    expect(sitesFor({ stopS: 83.9 })).toEqual([]);
    expect(sitesFor({ length: 84, stopS: 90 })).toMatchObject([{ s0: 38 }]);
  });

  it('抽選の値が小さい順に、マップ全体で 6 か所まで置く', () => {
    expect(PICKED.length).toBeGreaterThan(6);
    const chosen = planConstructionSites(netOf(...IDS.map((id) => lane(id)))).map((s) => s.pathId);
    expect(chosen).toHaveLength(6);
    expect(chosen).toMatchSnapshot();
    expect(planConstructionSites(netOf(...IDS.map((id) => lane(id)).reverse())).map((s) => s.pathId)).toEqual(chosen);
  });

  it('同じエッジには 1 か所だけ置き、エッジの無い車線どうしは区別しない', () => {
    /**
     * 当たる車線 2 本を同じエッジに置いたときの工事現場
     * @param edgeId エッジ ID
     * @returns 工事現場
     */
    const pair = (edgeId: string | null) =>
      planConstructionSites(netOf(...[FIRST, SECOND].map((id) => lane(id, { edgeId }))));
    expect(pair('same')).toHaveLength(1);
    expect(pair(null)).toHaveLength(2);
  });

  it('塞ぐ区間の両端が範囲の縁ちょうどまでなら置き、出れば置かない', () => {
    const path = lane(FIRST, { length: 84 });
    const net = netOf(path);
    const [minX, maxX] = [30, 54].map((s) => lanePointAt(path, s).x);
    const fit = { minX, maxX, minY: 0, maxY: 0 };
    expect(planConstructionSites(net, fit)).toHaveLength(1);
    const cuts = [{ minX: 30.1 }, { maxX: 53.9 }, { minY: 0.1, maxY: 1 }, { minY: -1, maxY: -0.1 }];
    expect(cuts.map((cut) => planConstructionSites(net, { ...fit, ...cut }))).toEqual([[], [], [], []]);
    expect(getConstructionSites(net, { ...fit, minX: 31 })).toEqual({ sites: [], closures: new Map() });
  });

  it('車線ごとの塞ぐ区間は、テーパーの始まりから作業帯の終わりまで', () => {
    const { closures } = getConstructionSites(netOf(lane(FIRST, { length: 84 })));
    expect([...closures]).toEqual([[FIRST, [{ start: 30, end: 54 }]]]);
  });
});

describe('車線の幅と路肩の向き', () => {
  /**
   * 右隣の車線を横に離して置いたときの、幅と路肩の向き
   * @param gap 右隣の車線の中心の Y（null なら右隣の車線が無い）
   * @returns [幅, 路肩の向き]
   */
  const sides = (gap: number | null) => {
    const own = lane('own', { rightId: 'right' });
    const net = netOf(own, ...(gap === null ? [] : [lane('right', {}, gap)]));
    return [laneWidthAt(net, own, 50), curbSideSign(net, own, 50)];
  };

  it('幅は右隣の車線の中心までの距離。1〜6m の外なら 3.25m とみなす', () => {
    expect([1, 1.1, 5.9, 6].map((gap) => sides(gap)[0])).toEqual([3.25, 1.1, 5.9, 3.25]);
    expect(sides(null)).toEqual([3.25, 1]);
    const alone = lane('alone');
    expect([laneWidthAt(netOf(alone), alone, 50), curbSideSign(netOf(alone), alone, 50)]).toEqual([3.25, 1]);
  });

  it('路肩は右隣の車線と反対の側', () => {
    expect([sides(3)[1], sides(-3)[1]]).toEqual([-1, 1]);
  });

  it('斜めの車線でも、進む向きを基準に路肩の側を選ぶ', () => {
    const points: LanePath['points'] = [
      [0, 0],
      [60, 80],
    ];
    const own = lane('own', { points, cum: [0, 100], length: 100, rightId: 'right' });
    const shifted = points.map(([x, y]): [number, number] => [x + 2.4, y - 1.8]);
    const net = netOf(own, lane('right', { points: shifted, cum: [0, 100], length: 100 }));
    expect(laneWidthAt(net, own, 50)).toBeCloseTo(3, 9);
    expect(curbSideSign(net, own, 50)).toBe(1);
  });
});

describe('塞いだ区間の境目', () => {
  const closures = new Map([
    [
      'L',
      [
        { start: 80, end: 90 },
        { start: 50, end: 60 },
        { start: 65, end: 70 },
      ],
    ],
  ]);

  it('並び順によらず、前方で最も近い始まりを返す（始まりちょうどの位置も前方とみなす）', () => {
    expect([0, 50, 50.1, 65.1, 81].map((s) => closureAheadStart(closures, 'L', s))).toEqual([50, 50, 65, 80, null]);
  });

  it('範囲が区間の端に触れれば掛かるとみなす', () => {
    const ranges = [
      [40, 50],
      [40, 49.9],
      [60, 64],
      [60.1, 64],
    ];
    expect(ranges.map(([from, to]) => isLaneRangeClosed(closures, 'L', from, to))).toEqual([true, false, true, false]);
    expect(isLaneRangeClosed(closures, 'X', 0, 100)).toBe(false);
  });
});

describe('工事現場の小物の位置', () => {
  it.each([1, -1] as const)(
    'コーンは路肩側から車道側へ斜めに並び、作業帯の両端にバリケードを置く（路肩の向き %i）',
    (curbSign) => {
      const site = { pathId: 'L', s0: 38, s1: 54, closureStart: 30, laneWidth: 3.2, curbSign };
      const props = constructionSiteProps(lane('L'), site);
      // 車線の中心から 3.2 / 2 − 0.35 = 1.25m が両側の端
      const taper = [
        [30, 1.25],
        [32, 0.625],
        [34, 0],
        [36, -0.625],
      ];
      const row = Array.from({ length: 9 }, (_, i) => [38 + i * 2, -1.25]);
      const cones = props.slice(0, 13);
      expect(cones.map((p) => p.x)).toEqual([...taper, ...row].map(([x]) => x));
      cones.forEach((p, i) => {
        expect(p.y).toBeCloseTo([...taper, ...row][i][1] * curbSign, 9);
        expect(p).toMatchObject({ kind: 'cone', heading: 0, length: 0.4, width: 0.4 });
      });
      const boards = props.slice(13);
      expect(boards.map((p) => [p.kind, p.x, p.y, p.heading, p.length])).toEqual([
        ['barricade', 38, 0, 0, 0.5],
        ['barricade', 54, 0, 0, 0.5],
      ]);
      for (const p of boards) expect(p.width).toBeCloseTo(2, 9);
    },
  );

  it('斜めの車線では、進む向きに直角にずらす', () => {
    const points: LanePath['points'] = [
      [0, 0],
      [60, 80],
    ];
    const path = lane('L', { points, cum: [0, 100], length: 100 });
    const site = { pathId: 'L', s0: 38, s1: 54, closureStart: 30, laneWidth: 3.2, curbSign: 1 as const };
    const [first] = constructionSiteProps(path, site);
    expect(first.x).toBeCloseTo(18 - 1.25 * 0.8, 9);
    expect(first.y).toBeCloseTo(24 + 1.25 * 0.6, 9);
    expect(first.heading).toBeCloseTo(Math.atan2(80, 60), 9);
  });
});
