import { describe, expect, it } from 'vitest';
import {
  distanceToPopulationAnchor,
  nearestPopulationAnchor,
  type PopulationWorld,
  type WorldObserver,
} from '../../../src/game-app/game/PopulationAnchors';

/** 補充の基準を探す位置 */
const HERE = [100, 50] as const;
/** 30m 東・40m 南（距離 50m）の、生きているプレイヤー */
const NEAR = { x: 130, y: 90, alive: true };
/** 60m 西・80m 北（距離 100m）の、生きているプレイヤー */
const FAR = { x: 40, y: -30, alive: true };
/** 同じ位置にいる、倒れたプレイヤー */
const DEAD = { x: 100, y: 50, alive: false };

/**
 * プレイヤーと観測点だけのワールド
 * @param players プレイヤー
 * @param observer 観測点
 * @returns ワールド
 */
function worldOf(players: Array<WorldObserver & { alive: boolean }>, observer?: WorldObserver | null): PopulationWorld {
  return { players: new Map(players.map((p, i) => [`p${i}`, p])), observer };
}

describe('補充の基準', () => {
  it.each<[string, PopulationWorld, WorldObserver | null, number]>([
    ['近い方のプレイヤー（先に近い方）', worldOf([NEAR, FAR, DEAD]), NEAR, 50],
    ['近い方のプレイヤー（後に近い方）', worldOf([DEAD, FAR, NEAR]), NEAR, 50],
    ['プレイヤーより近い観測点', worldOf([NEAR], { x: 97, y: 46 }), { x: 97, y: 46 }, 5],
    ['観測点より近いプレイヤー', worldOf([NEAR], { x: 40, y: -30 }), NEAR, 50],
    ['プレイヤーがいなければ観測点', worldOf([], { x: 40, y: -30 }), { x: 40, y: -30 }, 100],
    ['倒れたプレイヤーだけなら無し', worldOf([DEAD]), null, Infinity],
    ['誰もいなければ無し', worldOf([], null), null, Infinity],
  ])('%s', (_label, world, anchor, distance) => {
    expect(nearestPopulationAnchor(world, ...HERE)).toEqual(anchor);
    expect(distanceToPopulationAnchor(world, ...HERE)).toBe(distance);
  });

  it('同じ距離なら、観測点・先に参加したプレイヤーの順に選ぶ', () => {
    const mirrored = { x: 70, y: 10, alive: true };
    expect(nearestPopulationAnchor(worldOf([NEAR, mirrored]), ...HERE)).toBe(NEAR);
    const observer = { x: 70, y: 10 };
    expect(nearestPopulationAnchor(worldOf([NEAR], observer), ...HERE)).toBe(observer);
  });
});
