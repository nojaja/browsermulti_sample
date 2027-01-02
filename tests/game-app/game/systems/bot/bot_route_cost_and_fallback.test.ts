import { describe, expect, it } from 'vitest';
import { BotPathfinder } from '../../../../../src/game-app/game/systems/bot/BotPathfinder';
import type { IWorldState, PlayerEntity } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { TileType } from '../../../../../src/map/MapData';
import { addPlayer, addVehicle, makeHarness } from '../../../../helpers/world/botAiMockWorld';

describe('車両A*の道路優先コストと到達不能フォールバック', () => {
  it('車両用 A* は非道路(PARK)の最短経路より道路(ROAD)の迂回経路を優先する', () => {
    // スタート(1,11)〜ゴール(29,11)の直線(y=10..12)は PARK、下側(y=16..20)が ROAD
    const world = {
      vehicles: new Map(),
      players: new Map(),
      pickups: [],
      map: { width: 40, height: 40, tileSize: 2 },
      /**
       * 障害物なしのスタブ。
       * @returns false
       */
      isPointBlocked: () => false,
      /**
       * 高度 0 のスタブ。
       * @returns 0
       */
      getGroundElevationAt: () => 0,
      /**
       * y=16..20 を道路、それ以外を公園として返す。
       * @param _x X座標
       * @param y Y座標
       * @returns タイル種別
       */
      getTileAtWorld: (_x: number, y: number) => (y >= 16 && y <= 20 ? TileType.ROAD : TileType.PARK),
    };
    const pathfinder = new BotPathfinder(world as unknown as IWorldState);
    const path = pathfinder.findPath(2, 11, 28, 11, {
      clearanceRadius: 1.6,
      preferRoad: true,
    });
    expect(path.length).toBeGreaterThan(0);
    // 道路帯（y >= 16）を通る中間ウェイポイントが存在するはず
    expect(path.some((pt) => pt.y >= 15)).toBe(true);
  });

  it('車両乗車中に A* が到達不能(空配列)を返したら降車して徒歩へ切り替える', () => {
    const { world, ctrl } = makeHarness({
      path: [],
      // 目標への直線を塞ぐ（findPath が呼ばれる状況にする）
      /**
       * 目標への直線を塞ぐ壁。
       * @param x X座標
       * @param y Y座標
       * @returns 塞がっていれば true
       */
      isPointBlocked: (x, y) => x > 8 && x < 12 && Math.abs(y) < 10,
    });
    const v = addVehicle(world, 'v1', 0, 0, { driverId: 'bot' });
    const bot = addPlayer(world, 'bot', 0, 0, {
      vehicleId: v.id,
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 25, 0);
    const input = ctrl.computeBotInput(bot, 0.05);
    expect(input.actions & InputAction.ENTER_EXIT).toBe(InputAction.ENTER_EXIT);
  });

  it('徒歩中に現ターゲットが到達不能なら別の生存ターゲットへ切り替える', () => {
    const { world, ctrl, findPath } = makeHarness({ path: [] });
    findPath.mockImplementation((_sx, _sy, gx, gy) => {
      // blockedTarget(20,0) だけ到達不能、altTarget(0,20) は到達可能
      if (Math.hypot(gx - 20, gy) < 2) return [];
      return [{ x: gx, y: gy }];
    });
    const bot = addPlayer(world, 'bot', 0, 0, {
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'blockedTarget', 20, 0);
    addPlayer(world, 'altTarget', 0, 22);
    const input = ctrl.computeBotInput(bot, 0.05);
    expect(bot.botTargetId).toBe('altTarget');
    expect(input.aimAngle).toBeGreaterThan(0.5);
  });
});
