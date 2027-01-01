// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { gedge, gnode, makeRoadGraphWorld } from './helpers/roadGraphWorld';

describe('Instant Hansya（護衛NPC召喚）', () => {
  it('Instant Hansya: summonHansya で最大4名の護衛NPCを召喚し、敵プレイヤーを攻撃する', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
      edges: [gedge('ab', 'A', 'B')],
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 150;
    p1.y = 200;
    const enemy = world.addPlayer('p2', 'Bob', false);
    enemy.invulnTimer = 0;
    enemy.x = p1.x + 6;
    enemy.y = p1.y;

    world.summonHansya(p1.id);
    const myGuards = world.guards.filter((g) => g.ownerId === p1.id);
    expect(myGuards).toHaveLength(4);

    // 再度召喚しても上限4名を超えない
    world.summonHansya(p1.id);
    expect(world.guards.filter((g) => g.ownerId === p1.id)).toHaveLength(4);

    // ステップ進行すると護衛が敵に向けて発砲しダメージが入る
    for (let i = 0; i < 60; i++) world.step(1 / 60);
    expect(enemy.hp).toBeLessThan(100);
  });
});
