import { describe, expect, it } from 'vitest';
import type { PickupEntity, PlayerEntity } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction, type PlayerInputState } from '../../../../../src/game-app/input/InputManager';
import { createHarness, type Harness } from '../../../../helpers/game/botAiControllerFixture';
import { addPlayer, addVehicle } from '../../../../helpers/game/botAiHarness';

/**
 * 武装（拳銃）BOT と単独ターゲットを配置する。
 * @param h ハーネス
 * @param tx ターゲットX
 * @param ty ターゲットY
 * @returns BOT とターゲット
 */
function armedDuel(h: Harness, tx: number, ty: number): { bot: PlayerEntity; target: PlayerEntity } {
  const bot = addPlayer(h, 'bot', 0, 0, {
    weapons: [
      { id: 'fist', ammo: 0 },
      { id: 'pistol', ammo: 10 },
    ],
    activeWeaponIndex: 1,
  } as Partial<PlayerEntity>);
  const target = addPlayer(h, 'target', tx, ty);
  return { bot, target };
}

/**
 * 入力に射撃ビットが含まれるかを返す。
 * @param input 入力状態
 * @returns 射撃するなら true
 */
function fires(input: PlayerInputState): boolean {
  return (input.actions & InputAction.FIRE) !== 0;
}

describe('BotAiController 単体仕様: 素手 BOT', () => {
  it('12m ちょうどの脅威からは武器より逃走を優先する', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    addPlayer(h, 'threat', 12, 0);
    h.world.pickups.push({ id: 'w', x: 0, y: 20, kind: 'weapon', respawnTimer: 0 } as unknown as PickupEntity);
    const input = h.ctrl.computeBotInput(bot, 1 / 60);
    expect(input.moveX).toBeCloseTo(-1, 9);
    expect(input.actions).toBe(InputAction.SPRINT);
  });

  it('脅威から真逆の方向へ逃げる', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 5);
    addPlayer(h, 'threat', 3, 9);
    const input = h.ctrl.computeBotInput(bot);
    const flee = Math.atan2(-4, -3);
    expect(input.moveX).toBeCloseTo(Math.cos(flee), 9);
    expect(input.moveY).toBeCloseTo(Math.sin(flee), 9);
  });

  it('脅威がなければ最寄り武器へ向かう', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 2, 5);
    h.world.pickups.push({ id: 'w', x: 8, y: 13, kind: 'weapon', respawnTimer: 0 } as unknown as PickupEntity);
    const input = h.ctrl.computeBotInput(bot);
    expect(input.moveX).toBeCloseTo(0.6, 9);
    expect(input.moveY).toBeCloseTo(0.8, 9);
  });

  it('逃走用の車が 3m 以内なら乗車ボタンを押し、離れていれば近づくだけにする', () => {
    for (const [carDist, pressed, expected] of [
      [3.0, false, InputAction.SPRINT | InputAction.ENTER_EXIT],
      [5.0, false, InputAction.SPRINT],
      [2.0, true, InputAction.SPRINT],
    ] as const) {
      const h = createHarness();
      const bot = addPlayer(h, 'bot', 0, 0, { lastEnterExitPressed: pressed } as Partial<PlayerEntity>);
      addPlayer(h, 'threat', 0, 6);
      addVehicle(h, 'car', -carDist, 0);
      expect(h.ctrl.computeBotInput(bot).actions).toBe(expected);
    }
  });
});

describe('BotAiController 単体仕様: 武装 BOT の射撃判断', () => {
  it('対戦相手がいなければ停止せず自律行動（巡回）を行う', () => {
    const h = createHarness();
    const { bot } = armedDuel(h, 10, 0);
    h.world.players.delete('target');
    const input = h.ctrl.computeBotInput(bot);
    expect(Math.hypot(input.moveX, input.moveY)).toBeGreaterThan(0.1);
    expect(fires(input)).toBe(false);
  });

  it('射線が通っていれば射程 min(22, 武器射程) 以内で射撃する', () => {
    for (const [tx, ty, expected] of [
      [10, 3, true],
      [20, 0, true],
      [22, 0, true],
      [23, 0, false],
    ] as const) {
      const h = createHarness();
      const { bot } = armedDuel(h, tx, ty);
      expect(fires(h.ctrl.computeBotInput(bot))).toBe(expected);
    }
  });

  it('至近（8m以内）の徒歩ターゲットには車に乗らずその場で撃つ', () => {
    const h = createHarness();
    const { bot } = armedDuel(h, 8, 0);
    addVehicle(h, 'car', 0, 3);
    const input = h.ctrl.computeBotInput(bot);
    expect(fires(input)).toBe(true);
    expect(input.aimAngle).toBe(0);
  });

  it('至近脅威がない徒歩ターゲット時はミッション車両探索半径（48m）以内の車を使う', () => {
    const h = createHarness();
    const { bot } = armedDuel(h, 30, 0);
    addVehicle(h, 'car', 0, 49);
    expect(h.ctrl.computeBotInput(bot).aimAngle).toBe(0);
    const h2 = createHarness();
    const duel = armedDuel(h2, 30, 0);
    addVehicle(h2, 'car', 0, 25);
    expect(h2.ctrl.computeBotInput(duel.bot).aimAngle).toBeCloseTo(Math.PI / 2, 9);
  });

  it('車両に乗ったターゲットには 36m 以内の車を使う', () => {
    const h = createHarness();
    const { bot } = armedDuel(h, 10, 0);
    (h.world.players.get('target') as PlayerEntity).vehicleId = 'tcar';
    addVehicle(h, 'car', 0, 30);
    expect(h.ctrl.computeBotInput(bot).aimAngle).toBeCloseTo(Math.PI / 2, 9);
  });

  it('経路が迂回していても射線が通っていれば 10m 以内は射撃する', () => {
    const cases = [
      { target: [10, 0], path: [{ x: 5, y: 8 }], expected: true },
      { target: [11, 0], path: [{ x: 11, y: 0.5 }], expected: false },
      { target: [5, 0], path: [{ x: 3, y: 4 }], expected: true },
      { target: [6, 0], path: [{ x: 3, y: 4 }], expected: true },
    ];
    for (const c of cases) {
      const h = createHarness({ path: c.path });
      const { bot } = armedDuel(h, c.target[0], c.target[1]);
      expect(fires(h.ctrl.computeBotInput(bot))).toBe(c.expected);
    }
  });

  it('選択中スロットの武器射程を使い、未知の武器は 18m とみなす', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0, {
      weapons: [{ id: 'mystery', ammo: 5 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(h, 'target', 10, 0);
    expect(fires(h.ctrl.computeBotInput(bot))).toBe(true);
    const h2 = createHarness();
    const bot2 = addPlayer(h2, 'bot', 0, 0, {
      weapons: [{ id: 'mystery', ammo: 5 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(h2, 'target', 19, 0);
    expect(fires(h2.ctrl.computeBotInput(bot2))).toBe(false);
  });
});

describe('BotAiController 単体仕様: 武器選択と状態リセット', () => {
  it('素手を構えていれば所持武器へ持ち替え、別武器を構えていれば維持する', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0, {
      weapons: [
        { id: 'fist', ammo: 0 },
        { id: 'pistol', ammo: 5 },
        { id: 'smg', ammo: 5 },
      ],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    h.ctrl.computeBotInput(bot);
    expect(bot.activeWeaponIndex).toBe(1);
    bot.activeWeaponIndex = 2;
    h.ctrl.computeBotInput(bot);
    expect(bot.activeWeaponIndex).toBe(2);
    bot.activeWeaponIndex = 5;
    expect(() => h.ctrl.computeBotInput(bot)).not.toThrow();
    expect(bot.activeWeaponIndex).toBe(5);
  });

  it('武器がなければ素手のまま', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    h.ctrl.computeBotInput(bot);
    expect(bot.activeWeaponIndex).toBe(0);
  });

  it('弾切れの武器は武装扱いせず、先頭スロットの武器も武装扱いする', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0, {
      weapons: [
        { id: 'fist', ammo: 0 },
        { id: 'pistol', ammo: 0 },
      ],
    } as Partial<PlayerEntity>);
    addPlayer(h, 'threat', 5, 0);
    const unarmed = h.ctrl.computeBotInput(bot);
    expect(unarmed.moveX).toBeCloseTo(-1, 9);
    expect(fires(unarmed)).toBe(false);

    const h2 = createHarness();
    const bot2 = addPlayer(h2, 'bot', 0, 0, { weapons: [{ id: 'pistol', ammo: 5 }] } as Partial<PlayerEntity>);
    addPlayer(h2, 'threat', 5, 0);
    const armed = h2.ctrl.computeBotInput(bot2);
    expect(fires(armed)).toBe(true);
    expect(armed.moveX).toBeCloseTo(-1, 9);
  });

  it('降車クールダウンがない BOT には状態を作らず、徒歩になると車両スタック状態を破棄する', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    h.internals.botVehicleStuck.set(bot.id, { x: 0, y: 0, timer: 1 });
    h.ctrl.computeBotInput(bot);
    expect(h.internals.botVehicleExitCooldown.has(bot.id)).toBe(false);
    expect(h.internals.botVehicleStuck.has(bot.id)).toBe(false);
  });
});

describe('BotAiController 単体仕様: 武装移動入力の組み立て', () => {
  it('移動条件は距離 4m 超かつ移動先 0.1m 超', () => {
    for (const [dist, moveDist, moving] of [
      [4, 4, false],
      [10, 0.1, false],
      [10, 0.05, false],
      [10, 4, true],
    ] as const) {
      const h = createHarness();
      const bot = addPlayer(h, 'bot', 0, 0);
      const input = h.internals.buildArmedMoveInput(bot, dist, moveDist, 0, moveDist, 0, false, 1 / 60);
      expect(input.moveX !== 0).toBe(moving);
    }
  });

  it('射撃しないときは進行方向、射撃時はターゲット方向へ照準する', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    const walk = h.internals.buildArmedMoveInput(bot, 10, 0, 5, 5, 0.2, false, 1 / 60);
    expect(walk.aimAngle).toBeCloseTo(Math.PI / 2, 9);
    expect(walk.actions).toBe(InputAction.SPRINT);
    const shoot = h.internals.buildArmedMoveInput(bot, 10, 0, 5, 5, 0.2, true, 1 / 60);
    expect(shoot.aimAngle).toBeCloseTo(0.2, 12);
    expect(shoot.actions & InputAction.FIRE).toBe(InputAction.FIRE);
  });

  it('既定の dt は 1/60 秒で、一度の呼び出しでは停滞脱出しない', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    h.internals.buildArmedMoveInput(bot, 10, 5, 0, 5, 0, false);
    const input = h.internals.buildArmedMoveInput(bot, 10, 5, 0, 5, 0, false);
    expect(input.moveX).toBeCloseTo(1, 9);
  });

  it('脱出中で移動先が 0.1m 以内ならターゲットを照準し、前方車両への行動は行わない', () => {
    for (const moveDist of [0.1, 0.05]) {
      const h = createHarness();
      const bot = addPlayer(h, 'bot', 0, 0);
      h.internals.botStuckState.set(bot.id, { x: 0, y: 0, timer: 0, escapeTimer: 0.5, escapeAngle: 2 });
      const input = h.internals.buildArmedMoveInput(bot, 10, moveDist, 0, moveDist, 0.4, false, 1 / 60);
      expect(input.aimAngle).toBeCloseTo(0.4, 12);
    }
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    addVehicle(h, 'v', 1.5, 0);
    h.internals.botStuckState.set(bot.id, { x: 0, y: 0, timer: 0, escapeTimer: 0.5, escapeAngle: 0.3 });
    expect(h.internals.buildArmedMoveInput(bot, 20, 5, 0, 5, 0, false, 1 / 60).actions).toBe(InputAction.SPRINT);
  });

  it('移動しないときは前方車両への行動を行わない', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    addVehicle(h, 'v', 1.5, 0);
    expect(h.internals.buildArmedMoveInput(bot, 3, 5, 0, 5, 0, false, 1 / 60).actions).toBe(InputAction.SPRINT);
    expect(h.internals.buildArmedMoveInput(bot, 20, 5, 0, 5, 0, false, 1 / 60).actions).toBe(
      InputAction.SPRINT | InputAction.ENTER_EXIT,
    );
  });
});
