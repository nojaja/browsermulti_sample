import { describe, expect, it, vi } from 'vitest';
import { BotAiController } from '../../../../../src/game-app/game/systems/bot/BotAiController';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { TileType } from '../../../../../src/map/MapData';
import { botParts } from '../../../../helpers/game/botParts';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld } from '../../../../helpers/world/roadGraphWorld';

/**
 * テスト用プレイヤーを指定座標へ配置して生成する。
 * @param world ワールド状態
 * @param id プレイヤーID
 * @param name 表示名
 * @param x X座標
 * @param y Y座標
 * @param isBot Botフラグ
 * @returns 生成されたプレイヤーエンティティ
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

describe('Bot AI 低手配度逃走優先・L字壁脱出・車線グラフ走行', () => {
  describe('低手配度時の警察戦回避と逃走最優先', () => {
    it('wantedLevel === 1 のときは至近の警官 NPC へ発砲せずスプリント逃走する（type1 でも停止しない）', () => {
      const { world } = makeRoadGraphWorld(crossRoads(true));
      world.controlPreset = 'type1';
      const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
      bot.wantedLevel = 1;
      bot.angle = Math.PI / 2; // 警官（北）から逃げる南向き
      bot.weapons = [{ id: 'smg', ammo: 30 }];
      bot.activeWeaponIndex = 0;

      spawnTestPlayer(world, 'p_far', 'Far', C + 40, C, false);
      const cop = world.npcManager.spawnPedestrian('cop', C, C - 6, undefined, 'pistol');
      cop.state = 'arrest';
      cop.targetId = bot.id;

      vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
      const ai = new BotAiController(world);
      const input = ai.computeBotInput(bot, 1 / 60);

      expect(input.actions & InputAction.FIRE).toBe(0);
      expect(input.actions & InputAction.SPRINT).toBeTruthy();
      expect(Math.cos(input.aimAngle - Math.PI / 2)).toBeGreaterThan(0.85);
      expect(input.moveY).toBeLessThan(0);
    });

    it('wantedLevel === 2 かつ低 HP (40%以下) のときも警官 NPC へ発砲せず逃走する', () => {
      const { world } = makeRoadGraphWorld(crossRoads(true));
      world.controlPreset = 'casual';
      const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
      bot.wantedLevel = 2;
      bot.hp = 35;
      bot.weapons = [{ id: 'smg', ammo: 30 }];
      bot.activeWeaponIndex = 0;

      spawnTestPlayer(world, 'p_far', 'Far', C + 40, C, false);
      const cop = world.npcManager.spawnPedestrian('cop', C, C - 6, undefined, 'pistol');
      cop.state = 'arrest';
      cop.targetId = bot.id;

      vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
      const ai = new BotAiController(world);
      const input = ai.computeBotInput(bot, 1 / 60);

      expect(input.actions & InputAction.FIRE).toBe(0);
      expect(input.actions & InputAction.SPRINT).toBeTruthy();
      expect(Math.cos(input.aimAngle - Math.PI / 2)).toBeGreaterThan(0.85);
    });

    it.each([
      {
        label: '12m 先の警官 NPC（16m 以内）を検知して逃走する',
        otherDistX: 40,
        copOffsetY: -12,
      },
      {
        label: '近くに他プレイヤーがいても警官 NPC からの離脱を優先する',
        otherDistX: 10,
        copOffsetY: -6,
      },
    ])('wantedLevel === 1 のときは $label', ({ otherDistX, copOffsetY }) => {
      const { world } = makeRoadGraphWorld(crossRoads(true));
      world.controlPreset = 'casual';
      const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
      bot.wantedLevel = 1;
      bot.weapons = [{ id: 'smg', ammo: 30 }];
      bot.activeWeaponIndex = 0;

      spawnTestPlayer(world, 'p_other', 'Other', C + otherDistX, C, false);
      const cop = world.npcManager.spawnPedestrian('cop', C, C + copOffsetY, undefined, 'pistol');
      cop.state = 'arrest';
      cop.targetId = bot.id;

      vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
      const ai = new BotAiController(world);
      const input = ai.computeBotInput(bot, 1 / 60);

      expect(input.actions & InputAction.FIRE).toBe(0);
      expect(input.actions & InputAction.SPRINT).toBeTruthy();
      expect(Math.sin(input.aimAngle)).toBeGreaterThan(0.85);
    });
  });

  describe('ビルの L字壁・往復ループからの脱出強化', () => {
    it('幅 6m の往復を 8 秒以上繰り返した場合、累積移動距離と正味変位から袋小路スタックと判定して道路へ向かう', () => {
      const { world } = makeRoadGraphWorld(crossRoads(true));
      world.controlPreset = 'casual';
      const baseX = C - 32;
      const baseY = C - 32;
      const bot = spawnTestPlayer(world, 'bot_2', 'Bot-2', baseX, baseY, true);
      bot.weapons = [{ id: 'smg', ammo: 30 }];
      bot.activeWeaponIndex = 0;
      // 目標の他プレイヤーを西側（道路の反対側）に配置し、通常時なら西を向くようにする
      spawnTestPlayer(world, 'p_west', 'West', baseX - 28, baseY, false);

      // 道路は東〜南東 (+x, +y) 側のみ
      vi.spyOn(world, 'getTileAtWorld').mockImplementation((wx, wy) => {
        return Math.abs(wx - C) <= 6 || Math.abs(wy - C) <= 6 ? TileType.ROAD : TileType.SIDEWALK;
      });
      vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);

      const ai = new BotAiController(world);
      // 0.5s ごとに幅 6m（5m アンカーをリセットする幅）を往復して 8.5s 滞留させる
      const xs = [
        baseX,
        baseX + 6,
        baseX,
        baseX + 6,
        baseX,
        baseX + 6,
        baseX,
        baseX + 6,
        baseX,
        baseX + 6,
        baseX,
        baseX + 6,
        baseX,
        baseX + 6,
        baseX,
        baseX + 6,
        baseX,
      ];
      let lastInput = ai.computeBotInput(bot, 0.5);
      for (const x of xs) {
        bot.x = x;
        bot.y = baseY;
        lastInput = ai.computeBotInput(bot, 0.5);
      }

      // 脱出モード発動時は西（敵）ではなく道路方向（+x または +y）へ向かう
      expect(Math.cos(lastInput.aimAngle) > 0.2 || Math.sin(lastInput.aimAngle) > 0.2).toBe(true);
    });

    it('短期スタック脱出は 1.0 秒経過時点でも脱出方向を維持する', () => {
      const { world } = makeRoadGraphWorld(crossRoads(true));
      world.controlPreset = 'casual';
      const bot = spawnTestPlayer(world, 'bot_2', 'Bot-2', C, C, true);
      bot.weapons = [{ id: 'smg', ammo: 30 }];
      bot.activeWeaponIndex = 0;
      spawnTestPlayer(world, 'p_1', 'P1', C + 30, C, false);

      // 東側（目標方向）だけ壁で塞ぐ
      vi.spyOn(world, 'isPointBlocked').mockImplementation((x) => x > C + 0.5 && x < C + 4.0);

      const ai = new BotAiController(world);
      // 0.5s 停滞させて短期脱出を発動（updateStuckRecovery が escapeTimer=1.4s をセット）
      ai.computeBotInput(bot, 0.3);
      const escaped = ai.computeBotInput(bot, 0.25);
      const escapeAngle = escaped.aimAngle;

      // さらに 0.9s 経過（合計 0.9s < 1.4s）でも脱出角を維持し、A* 進行角には戻らない
      const st = botParts<{ botStuckState: Map<string, { escapeTimer: number; escapeAngle: number }> }>(
        ai,
      ).botStuckState.get(bot.id);
      expect(st).toBeDefined();
      expect(st!.escapeTimer).toBeGreaterThan(1.0);
      expect(escapeAngle).toBeCloseTo(st!.escapeAngle, 3);
    });
  });

  describe('乗車時の車線グラフ走行と蛇行抑制', () => {
    it('laneNetwork が存在するとき、乗車中 Bot の経路ウェイポイントは車線中心線上に生成される', () => {
      const { world } = makeRoadGraphWorld(crossRoads(true));
      const ln = world.laneNetwork!;
      expect(ln).not.toBeNull();
      const startHit = ln.nearestLane(C - 28, C + 3, 0);
      expect(startHit).not.toBeNull();
      const startPt = startHit!.path.points[0];
      const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', startPt[0], startPt[1], true);
      const car = world.spawnVehicle('taxi', startPt[0], startPt[1], 0);
      bot.vehicleId = car.id;
      car.driverId = bot.id;
      bot.weapons = [{ id: 'smg', ammo: 30 }];
      bot.activeWeaponIndex = 0;

      // 同じ道路の東側（交差点通過後）にターゲット
      const goalHit = ln.nearestLane(C + 28, C + 3, 0);
      expect(goalHit).not.toBeNull();
      const goalPt = goalHit!.path.points[goalHit!.path.points.length - 1];
      spawnTestPlayer(world, 'p_east', 'East', goalPt[0], goalPt[1], false);

      const ai = new BotAiController(world);
      ai.computeBotInput(bot, 1 / 60);

      const cache = botParts<{
        pathCache: Map<string, { waypoints: Array<{ x: number; y: number }>; repathTimer: number }>;
      }>(ai).pathCache.get(bot.id);
      expect(cache).toBeDefined();
      expect(cache!.waypoints.length).toBeGreaterThan(0);
      // 乗車時の repathDelay が延長されている（1.0s 以上）
      expect(cache!.repathTimer).toBeGreaterThanOrEqual(1.0);
      // 全ウェイポイントが車道車線の近傍（2.0m 以内）にある
      for (const wp of cache!.waypoints.slice(0, -1)) {
        const hit = ln.nearestLane(wp.x, wp.y, undefined, true);
        expect(hit).not.toBeNull();
        expect(hit!.dist).toBeLessThan(2.0);
      }
    });

    it('高速走行時にハンドル角が 0.35 rad あっても Bot は徐行せずフルスロットルを維持する（§16-1）', () => {
      const { world } = makeRoadGraphWorld(crossRoads(true));
      const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
      const car = world.spawnVehicle('taxi', C, C, 0);
      bot.vehicleId = car.id;
      car.driverId = bot.id;
      car.vx = 18;
      car.vy = 0;

      vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
      const ai = new BotAiController(world);
      const input = botParts(ai).driveBotTowards(bot, C + 20, C + Math.tan(0.35) * 20, false, 1 / 60);

      expect(input.moveY).toBe(-1);
    });
  });
});
