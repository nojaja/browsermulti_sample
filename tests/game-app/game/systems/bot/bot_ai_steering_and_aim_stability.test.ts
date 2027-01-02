import { describe, expect, it, vi } from 'vitest';
import type { GameMode } from '../../../../../src/game-app/game/rules/GameRules';
import { BotAiController } from '../../../../../src/game-app/game/systems/bot/BotAiController';
import { BotPathfinder } from '../../../../../src/game-app/game/systems/bot/BotPathfinder';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { TileType } from '../../../../../src/map/MapData';
import { botParts } from '../../../../helpers/game/botParts';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld } from '../../../../helpers/world/roadGraphWorld';

/**
 * テスト用プレイヤーを指定座標に配置して生成する。
 * @param world ワールド状態
 * @param id プレイヤーID
 * @param name 表示名
 * @param x X座標
 * @param y Y座標
 * @param isBot Botフラグ
 * @returns 生成されたプレイヤー
 */
function spawnTestPlayer(
  world: ReturnType<typeof makeRoadGraphWorld>['world'],
  id: string,
  name: string,
  x: number,
  y: number,
  isBot: boolean,
) {
  const p = world.addPlayer(id, name, isBot);
  p.x = x;
  p.y = y;
  p.z = 0;
  p.invulnTimer = 0;
  return p;
}

describe('Bot AI リプレイ調査に基づく改善要件', () => {
  it('車両操舵の微小な角度誤差ではデッドゾーンによりハンドルを切らず、高速時は操舵が穏やかになる', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    const car = world.spawnVehicle('taxi', C, C, 0);
    bot.vehicleId = car.id;
    car.driverId = bot.id;
    car.vx = 22;
    car.vy = 0;

    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);

    // 誤差 0.03 rad（デッドゾーン ±0.05 rad 以内）は直進維持
    const deadzoneInput = botParts(ai).driveBotTowards(bot, C + 30, C + Math.tan(0.03) * 30, false, 1 / 60);
    expect(deadzoneInput.moveX).toBe(0);

    // 高速 (22m/s) で誤差 0.4 rad の場合、旧 P制御(gain=1.5 -> 0.6)より穏やかに操舵する
    const highSpeedInput = botParts(ai).driveBotTowards(bot, C + 20, C + Math.tan(0.4) * 20, false, 1 / 60);
    expect(Math.abs(highSpeedInput.moveX)).toBeLessThan(0.5);
  });

  it('preferRoad: true でも道路タイル内を直進できる区間は見通し線スムージングでウェイポイントを間引く', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const { map } = world;
    const roadY = Math.floor(C / map.tileSize);
    for (let cx = 2; cx < map.width - 2; cx++) {
      map.tiles[roadY * map.width + cx] = TileType.ROAD;
      map.tiles[(roadY + 1) * map.width + cx] = TileType.ROAD;
    }
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    vi.spyOn(world, 'getTileAtWorld').mockImplementation((wx, wy) => {
      const tx = Math.floor(wx / map.tileSize);
      const ty = Math.floor(wy / map.tileSize);
      if (tx >= 2 && tx < map.width - 2 && (ty === roadY || ty === roadY + 1)) return TileType.ROAD;
      return TileType.SIDEWALK;
    });

    const pathfinder = new BotPathfinder(world);
    const y = (roadY + 0.5) * map.tileSize;
    const startX = 4 * map.tileSize;
    const goalX = 14 * map.tileSize;
    const path = pathfinder.findPath(startX, y, goalX, y + map.tileSize * 0.6, {
      clearanceRadius: 1.0,
      preferRoad: true,
    });

    expect(path.length).toBeGreaterThan(0);
    expect(path.length).toBeLessThanOrEqual(2);
  });

  it('素手時でも狭いエリアに6秒以上滞留すると長期脱出モードで道路へ向かう', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C - 32, C - 32, true);
    bot.weapons = [{ id: 'fist', ammo: 0 }];
    bot.activeWeaponIndex = 0;

    // 32m 先の道路のみ ROAD 扱い、周辺は非道路
    vi.spyOn(world, 'getTileAtWorld').mockImplementation((wx, wy) => {
      return Math.abs(wx - C) <= 6 || Math.abs(wy - C) <= 6 ? TileType.ROAD : TileType.SIDEWALK;
    });
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);

    const ai = new BotAiController(world);
    let lastInput = ai.computeBotInput(bot, 0.5);
    for (let i = 0; i < 14; i++) {
      // 同一地点付近で滞留させる
      lastInput = ai.computeBotInput(bot, 0.5);
    }

    // 脱出モード発動時は道路方向（+x または +y）へ向かう
    const dirX = Math.cos(lastInput.aimAngle);
    const dirY = Math.sin(lastInput.aimAngle);
    expect(dirX > 0.2 || dirY > 0.2).toBe(true);
  });

  it('type1 旋回移動の前進/停止にはヒステリシスがあり、境界付近での急な停止連打を抑止する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    world.controlPreset = 'type1';
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    bot.angle = 0;
    bot.weapons = [{ id: 'smg', ammo: 30 }];
    bot.activeWeaponIndex = 0;
    // 最初は正面方向（前進開始）
    const target = spawnTestPlayer(world, 'p_1', 'P1', C + 30, C, false);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);

    const ai = new BotAiController(world);
    const first = ai.computeBotInput(bot, 1 / 60);
    expect(first.moveY).toBeLessThan(0);

    // 角度差を 0.62π（旧閾値 0.58π 超、新ヒステリシス停止閾値 0.68π 未満）へ移動
    target.x = C + Math.cos(Math.PI * 0.62) * 30;
    target.y = C + Math.sin(Math.PI * 0.62) * 30;
    const second = ai.computeBotInput(bot, 1 / 60);
    expect(second.moveY).toBeLessThan(0);
  });

  it('ミッション進行中の車両は 1.5s の停滞では即座に降車せず、11m 先の敵でもミッション走行を継続する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    // ミッション走行の継続（§5.2 1.）の検証。スコア戦では正面の徒歩の相手に轢き殺し（§5.2 4.）が優先されるため、目的スタックを使わない Frag で確かめる
    (world.rules.config as { mode: GameMode }).mode = 'frag';
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    const car = world.spawnVehicle('taxi', C, C, 0);
    bot.vehicleId = car.id;
    car.driverId = bot.id;
    bot.weapons = [{ id: 'smg', ammo: 30 }];
    bot.activeWeaponIndex = 0;

    // 11m 先に他プレイヤー
    spawnTestPlayer(world, 'p_1', 'P1', C + 11, C, false);
    vi.spyOn(world.vehicleMissions, 'getMissionSummaryForVehicle').mockReturnValue({
      mode: 'taxi',
      phase: 'driving',
      hasDestination: true,
      destX: C,
      destY: C + 40,
    });
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);

    const ai = new BotAiController(world);
    // 1.5 秒間同一位置で停滞
    let input = ai.computeBotInput(bot, 0.5);
    input = ai.computeBotInput(bot, 0.5);
    input = ai.computeBotInput(bot, 0.5);

    expect(input.actions & InputAction.ENTER_EXIT).toBe(0);
    // 目的地は南 (+y) 側なので右折方向へ操舵する
    expect(input.moveX).toBeGreaterThan(0);
  });

  it('爆発物武器は偏差射撃方向の近距離に壁がある場合、誤爆自爆を防ぐため発射を控える', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    bot.weapons = [{ id: 'rocket', ammo: 5 }];
    bot.activeWeaponIndex = 0;
    const target = spawnTestPlayer(world, 'p_1', 'P1', C + 12, C, false);
    target.vx = 0;
    target.vy = 20;

    // ターゲット現在位置への直線（y≈C）は通るが、リード射撃方向（+y寄り・近距離3m先）に壁がある
    vi.spyOn(world, 'isPointBlocked').mockImplementation((x, y) => {
      const dx = x - C;
      const dy = y - C;
      return dx > 1.5 && dx < 6.0 && dy > 0.35;
    });

    const ai = new BotAiController(world);
    const input = ai.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.FIRE).toBe(0);
  });

  it('徒歩 type1 旋回入力はデッドゾーン未満で moveX=0 となり、1ティックのオーバーシュートを抑止する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    world.controlPreset = 'type1';
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    bot.angle = 0;
    bot.weapons = [{ id: 'smg', ammo: 30 }];
    bot.activeWeaponIndex = 0;
    // 角度誤差 0.04 rad（デッドゾーン ±0.06 rad 以内）
    const target = spawnTestPlayer(world, 'p_1', 'P1', C + 20, C + Math.tan(0.04) * 20, false);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);

    const ai = new BotAiController(world);
    const deadzoneInput = ai.computeBotInput(bot, 0.05);
    expect(deadzoneInput.moveX).toBe(0);

    // 角度誤差 0.09 rad（デッドゾーン外）で dt=0.05s のとき、
    // 1ティック回転量 moveX * 4.2 * 0.05 が誤差 0.09 rad を超えない（オーバーシュートしない）
    target.y = C + Math.tan(0.09) * 20;
    const dampedInput = ai.computeBotInput(bot, 0.05);
    expect(dampedInput.moveX).toBeGreaterThan(0);
    expect(dampedInput.moveX * 4.2 * 0.05).toBeLessThanOrEqual(0.09 + 1e-6);
  });

  it('steerAroundBuilding は回避発動後に短時間（0.30s）回避角を保持し、境界チャタリングを抑止する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    world.controlPreset = 'casual';
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    bot.angle = 0;
    bot.weapons = [{ id: 'fist', ammo: 0 }];
    bot.activeWeaponIndex = 0;
    world.pickups.length = 0;
    world.pickups.push({
      id: 'pk_test_wpn',
      kind: 'weapon',
      weaponId: 'smg',
      x: C + 30,
      y: C,
      z: 0,
      respawnTimer: 0,
      value: 0,
    } as (typeof world.pickups)[number]);

    let frontBlocked = true;
    vi.spyOn(world, 'isPointBlocked').mockImplementation((x, y) => {
      if (!frontBlocked) return false;
      return x > C + 0.3 && x < C + 1.8 && Math.abs(y - C) < 0.8;
    });

    const ai = new BotAiController(world);
    const internals = botParts<{ steerAroundBuilding: (b: typeof bot, a: number, dt: number) => number }>(ai);
    const first = internals.steerAroundBuilding(bot, 0, 0.05);
    // 前方遮蔽を回避するため直進 (0 rad) から大きく回避する
    expect(Math.abs(Math.sin(first))).toBeGreaterThan(0.3);

    // 次フレームで障害物判定が一瞬 false になっても、保持期間中（0.05s経過）は回避角を維持する
    frontBlocked = false;
    const second = internals.steerAroundBuilding(bot, 0, 0.05);
    expect(second).toBeCloseTo(first, 9);

    // 保持期間（0.30s）経過後は直進方向へ戻る
    const afterHold = internals.steerAroundBuilding(bot, 0, 0.35);
    expect(afterHold).toBe(0);
  });

  it('findNearestAvailableVehicle は allowNpcOccupied 指定時に NPC 運転車を奪取対象に含め、警察・他プレイヤー車は除外する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    const other = spawnTestPlayer(world, 'p_1', 'P1', C + 6, C, false);

    // 近い順に: 警察NPC車(4m)、他プレイヤー運転車(6m)、通常NPC運転車(12m)
    const copCar = world.spawnVehicle('police', C + 4, C, 0);
    copCar.driverId = 'npc_cop_1';
    copCar.isPoliceNpc = true;

    const playerCar = world.spawnVehicle('taxi', C + 6, C, 0);
    playerCar.driverId = other.id;

    const npcCar = world.spawnVehicle('taxi', C + 12, C, 0);
    npcCar.driverId = 'npc_civ_1';

    const ai = new BotAiController(world);
    // 既定では無人車のみ
    expect(botParts(ai).findNearestAvailableVehicle(bot.x, bot.y, 40)).toBeNull();
    // allowNpcOccupied=true では通常 NPC 車のみ選ばれる
    expect(botParts(ai).findNearestAvailableVehicle(bot.x, bot.y, 40, true)?.id).toBe(npcCar.id);
  });

  it('武装・徒歩 Bot は他プレイヤー生存中でも至近脅威がいなければ近傍車両の確保・奪取へ向かう', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    world.controlPreset = 'casual';
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    bot.weapons = [{ id: 'smg', ammo: 30 }];
    bot.activeWeaponIndex = 0;

    // 敵は 16m 先（至近脅威 8m 超）
    spawnTestPlayer(world, 'p_1', 'P1', C - 16, C, false);
    // 反対側に NPC 運転のタクシー（10m 先）
    const npcTaxi = world.spawnVehicle('taxi', C + 10, C, 0);
    npcTaxi.driverId = 'npc_civ_1';

    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    const input = ai.computeBotInput(bot, 1 / 60);

    // 敵方向 (-x) ではなく車両方向 (+x) へ向かう
    expect(input.moveX).toBeGreaterThan(0.5);
  });

  it('車両の連続前方遮蔽時は 2 回目以降の後退保持時間が延長され、壁から離脱するまでバックを継続する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    const car = world.spawnVehicle('taxi', C, C, 0);
    bot.vehicleId = car.id;
    car.driverId = bot.id;

    let blocked = true;
    vi.spyOn(world, 'isPointBlocked').mockImplementation((x) => blocked && x > C);
    const ai = new BotAiController(world);

    // 1回目の遮蔽: 保持開始(0.45s) -> 0.5s経過で解除
    botParts(ai).driveBotTowards(bot, C + 30, C, false, 0.05);
    blocked = false;
    botParts(ai).driveBotTowards(bot, C + 30, C, false, 0.5);

    // すぐ2回目の遮蔽: 連続スタック扱いで 0.85s 保持へ延長
    blocked = true;
    botParts(ai).driveBotTowards(bot, C + 30, C, false, 0.05);
    blocked = false;
    // 0.6s 経過してもまだ後退（moveY > 0）を継続している
    const stillReversing = botParts(ai).driveBotTowards(bot, C + 30, C, false, 0.6);
    expect(stillReversing.moveY).toBeGreaterThan(0);
  });
});
