import { assert, describe, expect, it } from 'vitest';
import { applyVfxEventsPayload, buildVfxEventsPayload } from '../../../src/game-app/net/VfxEventSync';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

describe('単発の演出と効果音の同期', () => {
  it('空のフレームは送信せず、発生した種類だけを複製して既存のイベントに追記する', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });

    expect(buildVfxEventsPayload(hostWorld)).toBeNull();
    hostWorld.recentMolotovImpacts.push({ x: 1, y: 2 });
    const payload = buildVfxEventsPayload(hostWorld);
    assert.isNotNull(payload);
    hostWorld.recentMolotovImpacts[0].x = 3;
    expect(payload).toStrictEqual({ molotovImpacts: [{ x: 1, y: 2 }] });
    guestWorld.recentMolotovImpacts.push({ x: 0, y: 0 });
    applyVfxEventsPayload(guestWorld, payload);
    expect(guestWorld.recentMolotovImpacts).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 2 },
    ]);
    expect(guestWorld.recentMolotovImpacts[1]).not.toBe(payload.molotovImpacts?.[0]);
  });

  it('7種類のイベントを欠落なく同期する', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });

    hostWorld.recentExplosions.push({
      eventId: 1,
      x: 105,
      y: 120,
      z: 0,
      radius: 11,
      explosionClass: 'EXPLODE_NORMAL',
      attackerId: 'p1',
      detail: 'grenade',
    });
    hostWorld.recentMolotovImpacts.push({ x: 110, y: 125 });
    hostWorld.recentShots.push({ playerId: 'p1', weaponId: 'pistol', x: 95, y: 115 });
    hostWorld.recentBloodSparks.push({
      x: 106,
      y: 121,
      dirX: 1,
      dirY: 0,
      isFatal: true,
      isCharred: false,
    });
    hostWorld.recentSparks.push({ x: 107, y: 122, vx: 2, vy: 1 });
    hostWorld.recentMeleeHits.push({ attackerId: 'p1', x: 98, y: 118 });
    hostWorld.recentWaterJets.push({ x: 90, y: 110, angle: 0, rangeMeters: 12 });

    const payload = buildVfxEventsPayload(hostWorld);
    assert.isNotNull(payload);
    applyVfxEventsPayload(guestWorld, payload);
    expect(guestWorld.recentExplosions).toEqual(hostWorld.recentExplosions);
    expect(guestWorld.recentMolotovImpacts).toEqual(hostWorld.recentMolotovImpacts);
    expect(guestWorld.recentShots).toEqual(hostWorld.recentShots);
    expect(guestWorld.recentBloodSparks).toEqual(hostWorld.recentBloodSparks);
    expect(guestWorld.recentSparks).toEqual(hostWorld.recentSparks);
    expect(guestWorld.recentMeleeHits).toEqual(hostWorld.recentMeleeHits);
    expect(guestWorld.recentWaterJets).toEqual(hostWorld.recentWaterJets);
  });
});
