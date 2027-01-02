import { afterEach, describe, expect, it, vi } from 'vitest';
import { BotAiController } from '../../../../../src/game-app/game/systems/bot/BotAiController';
import { botParts } from '../../../../helpers/game/botParts';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld } from '../../../../helpers/world/roadGraphWorld';

type TestWorld = ReturnType<typeof makeRoadGraphWorld>['world'];

/** 車両確保の内部 API（テスト用の参照） */
interface SeekView {
  pickStickyMissionVehicle: (bot: unknown) => { id: string } | null;
}

/**
 * テスト用プレイヤーを配置する
 * @param world ワールド
 * @param id ID
 * @param x X
 * @param y Y
 * @param isBot Bot か
 * @returns プレイヤー
 */
function spawnAt(world: TestWorld, id: string, x: number, y: number, isBot: boolean) {
  const p = world.addPlayer(id, id, isBot);
  p.x = x;
  p.y = y;
  p.z = 0;
  return p;
}

/**
 * 車両を置く
 * @param world ワールド
 * @param x X
 * @param y Y
 * @returns 車両
 */
function carAt(world: TestWorld, x: number, y: number) {
  return world.spawnVehicle('taxi' as never, x, y, 0);
}

afterEach(() => vi.restoreAllMocks());

describe('Bot は目的地へ届けた車両に再び乗らない（game_rules_and_master_data §5.2 5.）', () => {
  it('ミッション車両の確保では、届けた車両（NPC 運転車になった後も）を候補から外す', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const bot = spawnAt(world, 'bot_1', C - 40, C + 3, true);
    const delivered = carAt(world, C - 35, C + 3);
    delivered.driverId = 'mission_npc_1';
    delivered.isNpc = true;
    const other = carAt(world, C - 20, C + 3);
    bot.deliveredVehicleIds = new Set([delivered.id]);
    const ai = new BotAiController(world);

    const chosen = botParts<SeekView>(ai).pickStickyMissionVehicle(bot);

    expect(chosen?.id).toBe(other.id);
  });

  it('乗車操作でも、すぐ横の届けた車両には乗らない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const bot = spawnAt(world, 'bot_1', C - 40, C + 3, true);
    const delivered = carAt(world, C - 40, C + 4.5);
    bot.deliveredVehicleIds = new Set([delivered.id]);

    world.vehiclePhysics.tryEnterNearestVehicle(bot);

    expect(bot.vehicleId).toBeNull();
    expect(delivered.driverId).toBeNull();
  });

  it('届けた車両のすぐ横に別の車両があれば、そちらに乗る', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const bot = spawnAt(world, 'bot_1', C - 40, C + 3, true);
    const delivered = carAt(world, C - 40, C + 4.5);
    const other = carAt(world, C - 40, C + 0.5);
    bot.deliveredVehicleIds = new Set([delivered.id]);

    world.vehiclePhysics.tryEnterNearestVehicle(bot);

    expect(bot.vehicleId).toBe(other.id);
  });

  it('人間のプレイヤーには適用しない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const human = spawnAt(world, 'p1', C - 40, C + 3, false);
    const delivered = carAt(world, C - 40, C + 4.5);
    human.deliveredVehicleIds = new Set([delivered.id]);

    world.vehiclePhysics.tryEnterNearestVehicle(human);

    expect(human.vehicleId).toBe(delivered.id);
  });
});
