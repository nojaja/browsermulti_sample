import { describe, expect, it } from 'vitest';
import { getActorRoleConfig } from '../../../../src/game-app/game/config/actorConfig';

describe('getActorRoleConfig', () => {
  it.each([
    { role: 'player', canBeRevived: false, canPickupItems: true, countsForCrimeScore: true },
    { role: 'bot', canBeRevived: false, canPickupItems: true, countsForCrimeScore: true },
    { role: 'civilian', canBeRevived: true, canPickupItems: false, countsForCrimeScore: false },
  ] as const)('$role の蘇生・アイテム取得・犯罪スコアの扱いを設定する', ({ role, ...policy }) => {
    expect(getActorRoleConfig(role)).toMatchObject(policy);
  });
});
