import { describe, expect, it } from 'vitest';
import { type LanePath, projectOnLane } from '../../../../../src/domain/road/laneNetwork';
import { GameRandom } from '../../../../../src/game-app/game/GameRandom';
import type { LaneBounds } from '../../../../../src/game-app/game/systems/bot/BotLaneRouter';
import { lane, network, type Point, route, type Trip } from '../../../../helpers/game/laneRouterNetwork';

/** 格子の 1 辺の交差点の数 */
const SIDE = 5;

/**
 * 交差点の位置と道の曲がり方をずらした、対面通行の格子状の道路網を作る
 * 一部の道は途中で 2 本の車線に分け、通る車線の本数と道のりの順がそろわないようにする。
 * 開始車線と目標車線は最寄りの車線が 1 本に決まるよう、一方通行にする
 * @param rng 乱数
 * @param origin 左上の角
 * @returns 車線（先頭が開始車線、2 番目が目標車線）
 */
function randomCity(rng: GameRandom, origin: Point): LanePath[] {
  /**
   * 0 を中心とするずれ
   * @param width 幅
   * @returns ずれ
   */
  const jitter = (width: number): number => (rng.next() - 0.5) * width;
  const nodes = Array.from({ length: SIDE * SIDE }, (_, i): Point => [
    origin[0] + (i % SIDE) * 200 + jitter(80),
    origin[1] + Math.floor(i / SIDE) * 200 + jitter(80),
  ]);
  const links = nodes
    .flatMap((_, i) => [
      ...(i % SIDE < SIDE - 1 ? [[i, i + 1]] : []),
      ...(i + SIDE < nodes.length ? [[i, i + SIDE]] : []),
    ])
    .map((link) => ({ link: rng.next() < 0.5 ? link : [link[1], link[0]], order: rng.next() }))
    .sort((p, q) => p.order - q.order)
    .map(({ link }) => link);
  const directed = [...links, ...links.slice(2).map(([a, b]) => [b, a])];
  return directed.flatMap(([a, b], i) => {
    const middle: Point = [(nodes[a][0] + nodes[b][0]) / 2 + jitter(90), (nodes[a][1] + nodes[b][1]) / 2 + jitter(90)];
    const id = `${a}-${b}`;
    const next = directed.filter(([from, to]) => from === b && to !== a).map((link) => link.join('-'));
    if (i < 2 || rng.next() < 0.5) return [lane(id, [nodes[a], middle, nodes[b]], next)];
    return [lane(id, [nodes[a], middle], [`${id}+`]), lane(`${id}+`, [middle, nodes[b]], next)];
  });
}

/**
 * 点が境界の内側にあるか
 * @param b 境界
 * @param point 座標
 * @returns 内側なら true
 */
function contains(b: LaneBounds, point: Point): boolean {
  const [x, y] = point;
  return x >= b.minX && x <= b.maxX && y >= b.minY && y <= b.maxY;
}

/**
 * 総当たりで、道のりが最短の車線の列を求める
 * @param lanes 車線
 * @param start 開始車線
 * @param goal 目標車線
 * @param bounds 境界
 * @returns 車線の列（着けなければ空）
 */
function shortestChain(lanes: LanePath[], start: LanePath, goal: LanePath, bounds?: LaneBounds): LanePath[] {
  const usable = lanes.filter((l) => l === goal || !bounds || l.points.every((p) => contains(bounds, p)));
  const best = new Map<string, { length: number; chain: LanePath[] }>([[start.id, { length: 0, chain: [start] }]]);
  for (let round = 0; round < lanes.length; round++) {
    for (const { length, chain } of best.values()) {
      const last = chain[chain.length - 1];
      for (const next of usable.filter((l) => last.next.includes(l.id))) {
        const total = length + next.length;
        if (total < (best.get(next.id)?.length ?? Infinity))
          best.set(next.id, { length: total, chain: [...chain, next] });
      }
    }
  }
  return best.get(goal.id)?.chain ?? [];
}

/**
 * 車線の途中の点
 * @param path 車線
 * @param t 始点からの割合
 * @returns 座標
 */
function pointOn(path: LanePath, t: number): Point {
  const [a, b] = path.points;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/**
 * 道路網の右端と下端の一部を外す境界を作る
 * @param rng 乱数
 * @param origin 道路網の左上の角
 * @returns 境界
 */
function randomBounds(rng: GameRandom, origin: Point): LaneBounds {
  const [x, y] = origin;
  return { minX: x - 100, maxX: x + 650 + rng.next() * 100, minY: y - 100, maxY: y + 650 + rng.next() * 100 };
}

/**
 * 最短の車線だけがある道路網での経路（境界は探索に渡さず、できた経路の点で確かめる）
 * @param chain 最短の車線の列
 * @param trip 探索の条件
 * @returns 通過点（着けないか、境界を出るなら null）
 */
function expectedRoute(chain: LanePath[], trip: Trip): Point[] | null {
  const points = chain.length > 0 ? route(network(chain), { ...trip, bounds: undefined }) : null;
  const { bounds } = trip;
  if (!points || !bounds) return points;
  return points.every((p) => contains(bounds, p)) ? points : null;
}

/**
 * 乱数で作った道路網で、経路を総当たりの結果と比べる
 * @param isBounded 境界を付けるか
 * @returns 目標に着いた道路網の数
 */
function compareRandomCities(isBounded: boolean): number {
  const rng = new GameRandom(20261229);
  let found = 0;
  for (let i = 0; i < 80; i++) {
    // X と Y の範囲が重ならない 2 通りの位置で試す
    const origin: Point = i % 2 === 0 ? [0, 2000] : [2000, 0];
    const lanes = randomCity(rng, origin);
    const [start, goal] = lanes;
    const bounds = isBounded ? randomBounds(rng, origin) : undefined;
    const [a, b] = start.points;
    const heading = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const trip: Trip = { from: pointOn(start, 0.9), heading, to: pointOn(goal, 0.9), bounds };
    // 目標の近く（吸着範囲の 40m）に別の車線がある道路網は、目標車線が 1 本に決まらないので除く
    if (lanes.some((l) => l !== goal && projectOnLane(l, ...trip.to).dist < 41)) continue;
    const actual = route(network(lanes), trip);
    expect(actual, `${i}`).toEqual(expectedRoute(shortestChain(lanes, start, goal, bounds), trip));
    if (actual) found++;
  }
  return found;
}

describe('車線の経路探索の最短性', () => {
  it.each([false, true])('どの道路網でも、総当たりで求めた最短の車線を通る（境界 %s）', (isBounded) => {
    expect(compareRandomCities(isBounded)).toBeGreaterThan(15);
  });

  it('目標車線につながる道が無ければ、経路なしにする', () => {
    const [from, to]: Point[] = [
      [90, 0],
      [590, 0],
    ];
    const ends: Point[][] = [
      [
        [0, 0],
        [100, 0],
      ],
      [
        [500, 0],
        [600, 0],
      ],
    ];
    const lanes = ends.map((points, i) => lane(`${i}`, points));
    expect(route(network(lanes), { from, to })).toBeNull();
  });
});
