import { describe, expect, it } from 'vitest';
import type { PickupEntity, PlayerEntity } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { addPlayer, addVehicle, makeHarness } from '../../../../helpers/world/botAiMockWorld';

describe('射線厳密化・中距離ストレイフ・偏差射撃・武器評価・乗車/降車改善', () => {
  it('6m 以内であっても間に壁（障害物）があれば誤射しない', () => {
    const { world, ctrl } = makeHarness({
      // Bot(0,0) と Enemy(5,0) の間に壁がある
      /**
       * Bot(0,0) と Enemy(5,0) の間の壁。
       * @param x X座標
       * @param y Y座標
       * @returns 塞がっていれば true
       */
      isPointBlocked: (x, y) => x >= 2.0 && x <= 3.0 && Math.abs(y) < 3.0,
    });
    const bot = addPlayer(world, 'bot', 0, 0, {
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 5, 0);
    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.FIRE).toBe(0);
  });

  it('中距離で射撃中の武装 Bot は一直線突撃せず停止または後進しながら照準を合わせる', () => {
    const { world, ctrl } = makeHarness();
    const bot = addPlayer(world, 'bot', 0, 0, {
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 12, 0);
    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.FIRE).toBe(InputAction.FIRE);
    expect(input.moveX).toBeLessThanOrEqual(0);
    expect(Math.cos(input.aimAngle - 0)).toBeGreaterThan(0.95);
  });

  it('移動中の敵に対しては弾速に応じた偏差射撃(リード照準)を行う', () => {
    const { world, ctrl } = makeHarness();
    const bot = addPlayer(world, 'bot', 0, 0, {
      weapons: [{ id: 'rocket', ammo: 5 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    // +X方向に14m、+Y方向に10m/sで横移動している敵（ロケラン弾速28m/s → 約0.5秒先へ5mリード）
    addPlayer(world, 'enemy', 14, 0, { vx: 0, vy: 10 } as Partial<PlayerEntity>);
    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.aimAngle).toBeGreaterThan(0.15);
  });

  it('ピストル装備中でも近距離(15m以内)に上位武器(shotgun/smg/rocket)があれば拾いに行く', () => {
    const { world, ctrl } = makeHarness();
    const bot = addPlayer(world, 'bot', 0, 0, {
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 30, 0);
    world.pickups.push({
      id: 'pk_shotgun',
      x: -8,
      y: 0,
      kind: 'weapon',
      weaponId: 'shotgun',
      respawnTimer: 0,
    } as unknown as PickupEntity);
    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.moveX).toBeLessThan(-0.5);
  });

  it('乗車中に有効武器を所持し、敵が近距離かつ高所差ありで体当たり不能なら即降車する', () => {
    const { world, ctrl } = makeHarness();
    const v = addVehicle(world, 'v1', 0, 0, { z: 0, driverId: 'bot' });
    const bot = addPlayer(world, 'bot', 0, 0, {
      z: 0,
      vehicleId: v.id,
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 10, 0, { z: 5 } as Partial<PlayerEntity>);
    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.ENTER_EXIT).toBe(InputAction.ENTER_EXIT);
  });
});
