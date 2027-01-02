import { describe, expect, it } from 'vitest';
import type { CharacterActor } from '../../../../../src/game-app/game/CharacterActor';
import type { WeaponId } from '../../../../../src/game-app/game/constants';
import type { PickupEntity } from '../../../../../src/game-app/game/WorldTypes';
import { createCombatFixture } from '../../../../helpers/world/combatStubWorld';

/** テストから直接呼ぶ、延焼の処理 */
interface FireInternals {
  spreadFireFromActor(source: CharacterActor, actors: CharacterActor[]): void;
}

/** テストから直接呼ぶ、拾得の処理 */
interface PickupInternals {
  applyPickupEffect(pk: PickupEntity, p: unknown): void;
}

describe('FireAndExplosionSystem: 接触による延焼', () => {
  it('1.1m 以内の生きている未着火の相手だけに燃え移り、歩行者は逃げ出す', () => {
    const { world, fire } = createCombatFixture();
    const source = world.addPed('source', 20, 30);
    const near = world.addPed('near', 20.5, 30.5);
    const far = world.addPed('far', 20, 31.5);
    const dead = world.addPed('dead', 20, 30);
    dead.alive = false;
    const burning = world.addPed('burning', 20, 30);
    Object.assign(burning, { onFire: true, fireTimer: 1 });
    for (const ped of [source, near, far, dead, burning]) ped.state = 'walk';

    (fire as unknown as FireInternals).spreadFireFromActor(source, [source, near, far, dead, burning]);

    expect(near).toMatchObject({ onFire: true, fireTimer: 5, state: 'flee' });
    for (const ped of [source, far, dead]) expect(ped, ped.id).toMatchObject({ onFire: false, state: 'walk' });
    expect(burning).toMatchObject({ fireTimer: 1, state: 'walk' });
  });
});

describe('WeaponAndPickupSystem: 武器の拾得', () => {
  it('武器の種類が無い拾得物は、何も渡さず消費もしない', () => {
    const { world, weapon } = createCombatFixture();
    const player = world.addPlayer('p1', 0, 0);
    const inner = weapon as unknown as PickupInternals;
    const pickup = { id: 'pk', kind: 'weapon', x: 0, y: 0, respawnTimer: 0 } as unknown as PickupEntity;
    expect(() => inner.applyPickupEffect(pickup, player)).not.toThrow();
    expect(pickup.respawnTimer).toBe(0);
    expect(world.recentHudNotices).toHaveLength(0);

    pickup.weaponId = 'shotgun' as WeaponId;
    inner.applyPickupEffect(pickup, player);
    expect(pickup.respawnTimer).toBe(25);
    expect(world.recentHudNotices).toHaveLength(1);
  });
});
