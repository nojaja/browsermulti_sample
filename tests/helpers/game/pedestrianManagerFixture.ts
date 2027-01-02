import { vi } from 'vitest';
import type { NpcPedRole } from '../../../src/game-app/game/npc/NpcTypes';
import { NpcPedestrianManager } from '../../../src/game-app/game/npc/pedestrian/NpcPedestrianManager';
import type { INpcVehicleManager, NpcPedestrian } from '../../../src/game-app/game/WorldTypes';
import { internals, TrafficStubWorld } from '../world/trafficStubWorld';

export const HALF_PI = Math.PI / 2;

/** NpcPedestrianManager の内部の部品（歩行・戦闘・回避はここでは固定の動きにする） */
export interface Parts {
  dodge: {
    gridsBuiltForTick: boolean;
    steerPedAroundObstacles: (ped: NpcPedestrian, x: number, y: number) => number;
    approachVehicleToEnter: () => boolean;
    rebuildActorSpatialGrid: () => void;
    rebuildVehicleSpatialGrid: () => void;
  };
  combatAi: { updateCombatOrArrestPedestrian: () => void };
  walkAndCarTheft: Record<
    | 'updateWaitCrosswalkPedestrian'
    | 'updateStealCarPedestrian'
    | 'updateFirefightingPedestrian'
    | 'updateWalkingPedestrian',
    (ped: NpcPedestrian, dt: number) => void
  > & { findUnblockedWalkAngle: () => number };
}

/**
 * 歩行者マネージャーと依存スタブを作る（地面は高さ 0、歩行者は歩行処理では動かない）
 * @returns ハーネス
 */
export function createPeds() {
  const world = Object.assign(new TrafficStubWorld(100, 100), {
    getGroundElevationAt: vi.fn((_x: number, _y: number) => 0),
    getVehicleTopAtPoint: vi.fn(() => null),
    moveActorOnFoot: vi.fn((a: { x: number; y: number }, dx: number, dy: number) => {
      a.x += dx;
      a.y += dy;
    }),
    recentShots: [] as object[],
    recentExplosions: [] as object[],
    playerCorpses: [] as object[],
    guards: [] as object[],
    random: { next: vi.fn(() => 0) },
    rules: { addActionPoints: vi.fn(), config: { copsEnabled: true } },
    addCrimeScore: vi.fn(),
    forceExitVehicle: vi.fn(),
  });
  const findNearestRevivablePatient = vi.fn((): NpcPedestrian | undefined => undefined);
  let seq = 0;
  const allocateSeq = vi.fn(() => {
    seq += 1;
    return seq;
  });
  const manager = { allocateSeq, emergencyManager: { findNearestRevivablePatient } };
  const peds = new NpcPedestrianManager(world.asWorld(), manager as unknown as INpcVehicleManager);
  const parts = internals<Parts>(peds);
  const steer = vi
    .spyOn(parts.dodge, 'steerPedAroundObstacles')
    .mockImplementation((ped, x, y) => Math.atan2(y - ped.y, x - ped.x));
  const approach = vi.spyOn(parts.dodge, 'approachVehicleToEnter').mockReturnValue(true);
  const combat = vi.spyOn(parts.combatAi, 'updateCombatOrArrestPedestrian').mockReturnValue();
  const walk = vi.spyOn(parts.walkAndCarTheft, 'updateWalkingPedestrian').mockReturnValue();
  /**
   * 歩行者を足す
   * @param role - 役割
   * @param x - X
   * @param extra - 上書きする項目
   * @returns 歩行者（向きは 0）
   */
  const add = (role: NpcPedRole = 'civilian', x = 0, extra: Partial<NpcPedestrian> = {}): NpcPedestrian =>
    Object.assign(peds.spawnPedestrian(role, x, 0), { angle: 0 }, extra);
  return { world, peds, parts, steer, approach, combat, walk, add, allocateSeq, findNearestRevivablePatient };
}
