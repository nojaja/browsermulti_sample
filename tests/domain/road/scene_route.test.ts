import { describe, expect, it } from 'vitest';
import type { LaneNetwork, LanePath } from '../../../src/domain/road/laneNetwork';
import { distancesToScene } from '../../../src/game-app/game/npc/traffic/lane/SceneRoute';

/** 現場（どの経路も X 軸に平行か斜めの直線で、現場は原点から見て x=50） */
const SCENE = { x: 50, y: 0 };

/**
 * 直線の経路を作る
 * @param id ID
 * @param y 経路の Y（長さ 100m、X 軸に平行）
 * @param extra 追加項目
 * @returns 経路
 */
function lane(id: string, y: number, extra: Partial<LanePath> = {}): LanePath {
  const points: LanePath['points'] = [
    [0, y],
    [100, y],
  ];
  const base = { id, kind: 'lane', points, cum: [0, 100], length: 100, next: [], leftId: null, rightId: null };
  return { ...base, ...extra } as LanePath;
}

/**
 * 現場までの道のりを求める
 * @param nearestDist 最寄りの車線までの距離 [m]（車線が無ければ null）
 * @param paths 経路
 * @returns 経路 ID → 道のり [m]（着けない経路は含まない）
 */
function costs(nearestDist: number | null, ...paths: LanePath[]): Record<string, number> {
  const net = {
    paths: new Map(paths.map((path) => [path.id, path])),
    /** @returns 最寄りの車線 */
    nearestLane: () => (nearestDist === null ? null : { dist: nearestDist }),
  } as unknown as LaneNetwork;
  const distances = distancesToScene(net, SCENE.x, SCENE.y);
  expect(distances.get('車線網に無い経路')).toBe(Infinity);
  return Object.fromEntries(paths.map((p) => [p.id, distances.get(p.id)]).filter(([, cost]) => cost !== Infinity));
}

/** 現場から遠く、つながりをたどらないと道のりが決まらない経路の Y */
const FAR = 500;

describe('現場の近くの到着先', () => {
  it.each([
    ['12m ちょうどまでの車線を、対向側も含めて到着先にする', 2, -12, 12.5],
    ['最寄りの車線が遠ければ、そこから 4m 先までを到着先にする', 20, -24, 24.5],
  ])('%s', (_label, nearest, edgeY, outY) => {
    expect(costs(nearest, lane('near', nearest), lane('edge', edgeY), lane('out', outY))).toEqual({
      near: 50,
      edge: 50,
    });
  });

  it('車線網に最寄りの車線が無ければ、12m までを調べる', () => {
    expect(costs(null, lane('near', 12), lane('out', 13))).toEqual({ near: 50 });
  });

  it('外接矩形の中でも、線から遠ければ到着先にしない', () => {
    const points: LanePath['points'] = [
      [0, -100],
      [200, 100],
    ];
    expect(costs(2, lane('slope', 0, { points, cum: [0, Math.hypot(200, 200)] }))).toEqual({});
  });

  it('接続路と、高さのある高速道路の車線は到着先にしない', () => {
    expect(costs(2, lane('turn', 2, { kind: 'connector' }), lane('deck', 2, { lifts: [10, 10] }))).toEqual({});
  });
});

describe('現場までの道のり', () => {
  it('同じ車線網で現場を変えると、道のりだけを求め直す', () => {
    const [goal, before] = [lane('goal', 0), lane('before', FAR, { next: ['goal', '車線網の外'] })];
    const net = {
      paths: new Map([goal, before].map((path) => [path.id, path])),
      /** @returns 最寄りの車線 */
      nearestLane: () => ({ dist: 0 }),
    } as unknown as LaneNetwork;
    const first = distancesToScene(net, 50, 0);
    const second = distancesToScene(net, 20, 0);
    expect([first.get('goal'), first.get('before')]).toEqual([50, 150]);
    expect([second.get('goal'), second.get('before')]).toEqual([20, 120]);
  });

  it('手前の経路の長さを足し、隣の車線へ移るには 5m を足す', () => {
    const paths = [
      lane('goal', 0, { leftId: 'left', rightId: 'right' }),
      lane('left', FAR),
      lane('right', FAR),
      lane('before', FAR, { next: ['goal'] }),
      lane('beforeLeft', FAR, { next: ['left'], length: 30 }),
      lane('unreachable', FAR),
    ];
    expect(costs(0, ...paths)).toEqual({ goal: 50, left: 55, right: 55, before: 150, beforeLeft: 85 });
  });

  it.each([[['short', 'long']], [['long', 'short']]])('分かれ道では短い方の道のりを使う（%s の順）', (next) => {
    const paths = [
      lane('short', 1, { points: [[40, 1] as never, [140, 1] as never] }),
      lane('long', 1),
      lane('fork', FAR, { next }),
    ];
    expect(costs(1, ...paths)).toEqual({ short: 10, long: 50, fork: 110 });
  });
});
