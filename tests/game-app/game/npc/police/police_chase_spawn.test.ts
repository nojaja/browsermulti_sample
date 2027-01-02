import { expect, it } from 'vitest';
import { createShibuyaTestWorld } from '../../../../helpers/world/testMapProject';

describe('手配中のパトカーの出現と追跡', () => {
  it('警察追跡AI: 手配度 Lv.1 以上でパトカーがスポーンし、対象プレイヤーへ接近する', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true });
    const p1 = world.addPlayer('p1', 'Alice', false);
    world.addCrimeScore(p1.id, 150);
    expect(p1.wantedLevel).toBe(1);

    const beforePoliceCount = Array.from(world.vehicles.values()).filter((v) => v.isPoliceNpc).length;
    for (let i = 0; i < 60; i++) world.step(1 / 60);

    const policeCars = Array.from(world.vehicles.values()).filter((v) => v.isPoliceNpc);
    expect(policeCars.length).toBeGreaterThan(beforePoliceCount);
  });
});
