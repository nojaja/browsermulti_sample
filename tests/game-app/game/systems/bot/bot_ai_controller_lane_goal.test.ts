import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PathPoint } from '../../../../../src/game-app/game/systems/bot/BotPathfinder';
import type { PlayerEntity, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import type { PlayerInputState } from '../../../../../src/game-app/input/InputManager';
import type { BotHarness } from '../../../../helpers/game/botAiHarness';

const laneRouter = vi.hoisted(() => ({ findLaneGraphPath: vi.fn((): PathPoint[] | null => null) }));

vi.mock('../../../../../src/game-app/game/systems/bot/BotLaneRouter', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../../../src/game-app/game/systems/bot/BotLaneRouter')>()),
  findLaneGraphPath: laneRouter.findLaneGraphPath,
}));

// isolate:false では他ファイルが読み込んだ本物の BotLaneRouter が残るため、モジュールを読み直して差し替えを確実に効かせる
vi.resetModules();
const { addPlayer, addVehicle, createBotHarness } = await import('../../../../helpers/game/botAiHarness');
afterAll(() => {
  vi.resetModules();
});

/** 車線経路・乗車中の目的入力の非公開メンバーへテストからアクセスするための型。 */
interface Internals {
  tryFindClearLanePath(
    bot: PlayerEntity,
    goalId: string,
    goalX: number,
    goalY: number,
    inVehicle: boolean,
    clearance: number,
  ): PathPoint[] | null;
  tryComputeVehicleGoalInput(
    bot: PlayerEntity,
    strategy: { kind: string; targetId: string },
    dt: number,
  ): PlayerInputState | null;
  tryComputeVehiclePoliceEvade(bot: PlayerEntity, dt: number): PlayerInputState | null;
  findNearestPoliceVehicleThreat(...args: unknown[]): VehicleActor | null;
  driveAwayFrom(...args: unknown[]): PlayerInputState;
}

type H = BotHarness<Internals>;

const STUB_INPUT: PlayerInputState = { seq: 0, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 };

/**
 * 乗車中 BOT を用意する。
 * @returns ハーネスと BOT
 */
function setup(): { h: H; bot: PlayerEntity } {
  const h = createBotHarness<Internals>();
  addVehicle(h, 'car', 10, 20, { angle: 0.3 } as Partial<VehicleActor>);
  const bot = addPlayer(h, 'bot', 10, 20, { vehicleId: 'car' } as Partial<PlayerEntity>);
  h.world.laneNetwork = {};
  return { h, bot };
}

beforeEach(() => {
  laneRouter.findLaneGraphPath.mockClear();
});

describe('BotAiController 車線経路: tryFindClearLanePath', () => {
  it('ミッション目的地だけは交差点で車線に関係なく曲がる', () => {
    const { h, bot } = setup();
    h.internals.tryFindClearLanePath(bot, 'mission_car', 50, 60, true, 1.6);
    expect(laneRouter.findLaneGraphPath).toHaveBeenLastCalledWith({}, 10, 20, 0.3, 50, 60, null, { freeTurns: true });
    h.internals.tryFindClearLanePath(bot, 'roam_veh', 50, 60, true, 1.6);
    expect(laneRouter.findLaneGraphPath).toHaveBeenLastCalledWith({}, 10, 20, 0.3, 50, 60, null, { freeTurns: false });
  });
});

describe('BotAiController 乗車中の目的: 逃走・警察離脱', () => {
  it('逃走の目的では相手から flee として離れる', () => {
    const { h, bot } = setup();
    addPlayer(h, 't', 40, 60);
    const away = vi.fn(() => STUB_INPUT);
    h.internals.driveAwayFrom = away;
    h.internals.tryComputeVehicleGoalInput(bot, { kind: 'flee', targetId: 't' }, 0.1);
    expect(away).toHaveBeenCalledWith(bot, 40, 60, 'flee', 0.1);
  });

  it('警察車両からは police_evade として離れる', () => {
    const { h, bot } = setup();
    h.internals.findNearestPoliceVehicleThreat = vi.fn(() => ({ x: 40, y: 60 }) as VehicleActor);
    const away = vi.fn(() => STUB_INPUT);
    h.internals.driveAwayFrom = away;
    h.internals.tryComputeVehiclePoliceEvade(bot, 0.1);
    expect(away).toHaveBeenCalledWith(bot, 40, 60, 'police_evade', 0.1);
  });
});
