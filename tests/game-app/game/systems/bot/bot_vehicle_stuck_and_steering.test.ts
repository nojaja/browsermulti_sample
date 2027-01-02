import { describe, expect, it, vi } from 'vitest';
import type { PlayerEntity } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { TileType } from '../../../../../src/map/MapData';
import { addPlayer, addVehicle, makeHarness } from '../../../../helpers/world/botAiMockWorld';
import { botParts } from '../../../../helpers/game/botParts';

describe('車両後退ヒステリシス・高度判定・往復スタック・操舵減衰・水域脱出防止', () => {
  it('前方障害物が一瞬消えてもヒステリシス時間中は後退切返しを継続する', () => {
    let blockedNow = true;
    const { world, ctrl } = makeHarness({
      path: [{ x: 20, y: 0 }],
      /**
       * テスト用の可変前方障害物判定（後方 2.5m は空き）。
       * @param x X座標
       * @returns 前方が遮蔽中なら true
       */
      isPointBlocked: (x: number) => blockedNow && x > 0,
    });
    const v = addVehicle(world, 'v1', 0, 0, { angle: 0, driverId: 'bot' });
    const bot = addPlayer(world, 'bot', 0, 0, {
      vehicleId: v.id,
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 20, 0);

    const first = ctrl.computeBotInput(bot, 0.05);
    expect(first.moveY).toBe(1);

    blockedNow = false;
    const second = ctrl.computeBotInput(bot, 0.1);
    expect(second.moveY).toBe(1);
    expect(Math.sign(second.moveX)).toBe(Math.sign(first.moveX));

    // 十分な時間（>=0.8s）経過後は前進へ戻る
    let returnedForward = false;
    for (let i = 0; i < 20; i++) {
      const inp = ctrl.computeBotInput(bot, 0.05);
      if (inp.moveY === -1) {
        returnedForward = true;
        break;
      }
    }
    expect(returnedForward).toBe(true);
  });

  it('driveBotTowards の前方障害物チェックは車両の高度 v.z を渡す', () => {
    const isPointBlocked = vi.fn<(x: number, y: number, r: number, z?: number) => boolean>(() => false);
    const { world, ctrl } = makeHarness({ isPointBlocked });
    const v = addVehicle(world, 'v1', 0, 0, { z: 10, angle: 0, driverId: 'bot' });
    const bot = addPlayer(world, 'bot', 0, 0, { z: 10, vehicleId: v.id });
    botParts(ctrl).driveBotTowards(bot, 20, 0, false);
    expect(isPointBlocked).toHaveBeenCalled();
    expect(isPointBlocked.mock.calls[0][3]).toBe(10);
  });

  it('狭路で 0.7m 程度の前後往復を繰り返しても車両スタック検知が作動して降車する', () => {
    const { world, ctrl } = makeHarness({ path: [{ x: 30, y: 0 }] });
    const v = addVehicle(world, 'v1', 0, 0, { angle: 0, driverId: 'bot' });
    const bot = addPlayer(world, 'bot', 0, 0, {
      vehicleId: v.id,
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 30, 0);

    let exited = false;
    for (let i = 0; i < 80; i++) {
      // 0m と 0.7m を往復（旧ロジックでは 0.6m 以上動いたため毎回リセットされていた）
      const x = i % 2 === 0 ? 0 : 0.7;
      v.x = x;
      bot.x = x;
      const inp = ctrl.computeBotInput(bot, 0.05);
      if ((inp.actions & InputAction.ENTER_EXIT) !== 0) {
        exited = true;
        break;
      }
    }
    expect(exited).toBe(true);
  });

  it('高速走行時は低速時よりステアリングゲインを抑え、大角度カーブ前でもフルスロットルを維持する（§16-1）', () => {
    const { world, ctrl } = makeHarness();
    const v = addVehicle(world, 'v1', 0, 0, { angle: 0, vx: 0, vy: 0, driverId: 'bot' });
    const bot = addPlayer(world, 'bot', 0, 0, {
      vehicleId: v.id,
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);

    const slowSmallTurn = botParts(ctrl).driveBotTowards(bot, 10, 2, false);
    v.vx = 30;
    const fastSmallTurn = botParts(ctrl).driveBotTowards(bot, 10, 2, false);
    expect(Math.abs(fastSmallTurn.moveX)).toBeLessThan(Math.abs(slowSmallTurn.moveX));

    // §16-1: Bot は交差点・カーブで徐行せずフルスロットル(-1)を維持する
    const fastSharpTurn = botParts(ctrl).driveBotTowards(bot, 0, 20, false);
    expect(fastSharpTurn.moveY).toBe(-1);
  });

  it('徒歩スタック脱出の候補選択は水域タイルを回避する', () => {
    const { world, access } = makeHarness({
      // +Y 側（desired=0 の最初の脱出候補 +PI/2）を水域にする
      /**
       * +Y 側を水域として返すタイル判定。
       * @param _x X座標
       * @param y Y座標
       * @returns タイル種別
       */
      getTileAtWorld: (_x, y) => (y > 0.5 ? TileType.WATER : TileType.ROAD),
    });
    const bot = addPlayer(world, 'bot', 0, 0);
    expect(access.updateStuckRecovery(bot, 0.25, true, 0)).toBeNull();
    const escapeAngle = access.updateStuckRecovery(bot, 0.25, true, 0);
    expect(escapeAngle).not.toBeNull();
    // 水域のある +PI/2 ではなく、反対側の -PI/2 を選ぶはず
    expect(Math.sin(escapeAngle as number)).toBeLessThan(0);
  });
});
