import { describe, expect, it } from 'vitest';
import type { EntrancePlacement } from '../../../src/domain/placement/streetDressing';
import {
  ENTRANCE_SPAWN_CHANCE,
  ENTRANCE_SPAWN_COOLDOWN,
  ENTRANCE_SPAWN_MAX_DIST,
  ENTRANCE_SPAWN_MIN_DIST,
  EntranceSpawner,
} from '../../../src/game-app/game/npc/traffic/spawning/EntranceSpawner';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { readTestMapProject } from '../../helpers/map/testMaps';

/**
 * 東向きの入口
 * @param x X
 * @returns 入口
 */
function door(x: number): EntrancePlacement {
  return { x, y: 0, angle: 0, width: 1.8, floorZ: 0, spawnX: x + 0.8, spawnY: 0 };
}

/**
 * 塞がれていない
 * @returns 常に false
 */
const never = (): boolean => false;

describe('店の入口から歩行者を出す（Phase 7 フィードバック）', () => {
  it('近すぎず遠すぎない入口だけを選び、出すかどうかは割合で決める', () => {
    const doors = [door(2), door(20), door(200)];
    const s = new EntranceSpawner(doors);
    expect(s.pick(0, 0, 0, ENTRANCE_SPAWN_CHANCE + 0.01, 0, never)).toBeNull();
    expect(s.pick(0, 0, 0, 0, 0.99, never)).toBe(doors[1]);
    expect(Math.hypot(doors[1].spawnX, 0)).toBeGreaterThanOrEqual(ENTRANCE_SPAWN_MIN_DIST);
    expect(Math.hypot(doors[1].spawnX, 0)).toBeLessThanOrEqual(ENTRANCE_SPAWN_MAX_DIST);
  });

  it('同じ入口から続けて出さず、前が塞がれていれば出さない', () => {
    const s = new EntranceSpawner([door(20)]);
    expect(s.pick(0, 0, 0, 0, 0, never)).not.toBeNull();
    expect(s.pick(0, 0, ENTRANCE_SPAWN_COOLDOWN - 0.1, 0, 0, never)).toBeNull();
    expect(s.pick(0, 0, ENTRANCE_SPAWN_COOLDOWN, 0, 0, () => true)).toBeNull();
    expect(s.pick(0, 0, ENTRANCE_SPAWN_COOLDOWN, 0, 0, never)).not.toBeNull();
    expect(new EntranceSpawner([]).hasEntrances).toBe(false);
  });

  it('ワールドは日除けの下の入口を持ち、時間が経つと入口の前に一般の歩行者が現れる', () => {
    const project = readTestMapProject('shibuya');
    const world = new WorldState(
      { mapId: 'shibuya', durationSec: 600, maxPlayers: 4, mode: 'ffa' } as unknown as ConstructorParameters<
        typeof WorldState
      >[0],
      { project },
    );
    expect(world.streetEntrances.length).toBeGreaterThan(30);
    const e = world.streetEntrances[0];
    world.addPlayer('p1', 'P1', false);
    const p = world.players.get('p1');
    if (!p) throw new Error('no player');
    p.x = e.spawnX + Math.cos(e.angle) * 15;
    p.y = e.spawnY + Math.sin(e.angle) * 15;
    p.z = e.floorZ;
    let fromDoor = 0;
    for (let i = 0; i < 60 * 30 && fromDoor === 0; i++) {
      world.step(1 / 60);
      fromDoor = world.npcManager.pedestrians.filter((ped) =>
        world.streetEntrances.some(
          (d) => Math.hypot(ped.x - d.spawnX, ped.y - d.spawnY) < 0.6 && ped.role === 'civilian',
        ),
      ).length;
    }
    expect(fromDoor).toBeGreaterThan(0);
  });
});
