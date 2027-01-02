import { describe, expect, it } from 'vitest';
import type { PickupEntity, PlayerEntity, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { createHarness, type Harness } from '../../../../helpers/game/botAiControllerFixture';
import { addPlayer, addVehicle, polar } from '../../../../helpers/game/botAiHarness';
import { botParts } from '../../../../helpers/game/botParts';

describe('BotAiController 単体仕様: 車両運転入力', () => {
  const vehicleAngle = 0.4;

  /**
   * 乗車中 BOT と前方を塞がれた車両を用意する。
   * @returns ハーネスと BOT
   */
  function blockedDriver(): { h: Harness; bot: PlayerEntity } {
    const h = createHarness();
    const v = addVehicle(h, 'car', 5, 7, { angle: vehicleAngle } as Partial<VehicleActor>);
    const bot = addPlayer(h, 'bot', 5, 7, { vehicleId: v.id, angle: 1.5 } as Partial<PlayerEntity>);
    const front = polar(v.x, v.y, vehicleAngle, 2.5);
    h.world.blocked.push({ ...front, r: 0.85 });
    return { h, bot };
  }

  it('前方が塞がれ目標が背後にあるときは後退しながら逆ハンドルを切る', () => {
    const { h, bot } = blockedDriver();
    const goal = polar(bot.x, bot.y, vehicleAngle + 2.5, 10);
    const input = botParts(h.ctrl).driveBotTowards(bot, goal.x, goal.y);
    expect(input.moveY).toBe(1);
    expect(input.moveX).toBe(-1);
    expect(input.actions).toBe(0);
    expect(input.aimAngle).toBeCloseTo(vehicleAngle + 2.5, 9);
  });

  it('前方が塞がれている場合は目標が前方寄りでも後退し、切返し操舵する', () => {
    const { h, bot } = blockedDriver();
    const goal = polar(bot.x, bot.y, vehicleAngle + 0.3, 10);
    const input = botParts(h.ctrl).driveBotTowards(bot, goal.x, goal.y, false);
    expect(input.moveY).toBe(1);
    expect(input.moveX).toBeCloseTo(-0.6, 9);
  });

  it('降車入力時は後退せず停止し、乗降ボタンは押しっぱなし中は再送しない', () => {
    const { h, bot } = blockedDriver();
    const goal = polar(bot.x, bot.y, vehicleAngle + 2.5, 10);
    const input = botParts(h.ctrl).driveBotTowards(bot, goal.x, goal.y, true);
    expect(input.moveY).toBe(0);
    expect(input.moveX).toBe(1);
    expect(input.actions).toBe(InputAction.ENTER_EXIT);
    bot.lastEnterExitPressed = true;
    expect(botParts(h.ctrl).driveBotTowards(bot, goal.x, goal.y, true).actions).toBe(0);
  });

  it('前方が空いていれば、切り返し速度（6m/s）以上では目標が背後でも後退しない（§14-4）', () => {
    const h = createHarness();
    addVehicle(h, 'car', 5, 7, {
      angle: vehicleAngle,
      vx: Math.cos(vehicleAngle) * 7,
      vy: Math.sin(vehicleAngle) * 7,
    } as Partial<VehicleActor>);
    const bot = addPlayer(h, 'bot', 5, 7, { vehicleId: 'car' } as Partial<PlayerEntity>);
    const goal = polar(bot.x, bot.y, vehicleAngle + 2.5, 10);
    const input = botParts(h.ctrl).driveBotTowards(bot, goal.x, goal.y);
    expect(input.moveY).toBe(-1);
    expect(input.moveX).toBe(1);
  });

  it('乗車中に対戦相手がいなくても自律走行（ローミング／ミッション）を継続する', () => {
    const h = createHarness();
    addVehicle(h, 'car', 0, 0, { driverId: 'bot' } as Partial<VehicleActor>);
    const bot = addPlayer(h, 'bot', 0, 0, { vehicleId: 'car' } as Partial<PlayerEntity>);
    const input = h.ctrl.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.ENTER_EXIT).toBe(0);
    expect(input.moveY).toBeLessThan(0);
  });
});

describe('BotAiController 単体仕様: 探索ヘルパ', () => {
  it('最寄り空車検索は列車を除外する', () => {
    const h = createHarness();
    addVehicle(h, 'train', 1, 0, { category: 'train' } as Partial<VehicleActor>);
    const car = addVehicle(h, 'car', 3, 0);
    expect(botParts(h.ctrl).findNearestAvailableVehicle(0, 0, 10)).toBe(car);
  });

  it('対戦相手は自分と死亡者を除いて距離昇順に並ぶ', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    addPlayer(h, 'b', 2, 0);
    addPlayer(h, 'd', 4, 0);
    addPlayer(h, 'dead', 0.5, 0, { alive: false } as Partial<PlayerEntity>);
    addPlayer(h, 'a', 1, 0);
    addPlayer(h, 'c', 3, 0);
    const ids = h.internals.collectAliveOpponents(bot).map((o) => o.player.id);
    expect(ids).toEqual(['a', 'b', 'c', 'd']);
  });

  it.each([
    {
      label: 'リスポーン待ち・武器以外を除外する',
      from: [0, 0],
      pickups: [
        { id: 'health', x: 1, y: 0, kind: 'health', respawnTimer: 0 },
        { id: 'respawning', x: 2, y: 0, kind: 'weapon', respawnTimer: 3 },
        { id: 'ok', x: 6, y: 0, kind: 'weapon', respawnTimer: 0 },
      ],
      expected: 'ok',
    },
    {
      label: 'Y 差分も距離として扱い、同距離なら先頭を採用する',
      from: [0, 10],
      pickups: [
        { id: 'far-y', x: 0, y: -9, kind: 'weapon', respawnTimer: 0 },
        { id: 'east', x: 5, y: 10, kind: 'weapon', respawnTimer: 0 },
        { id: 'west', x: -5, y: 10, kind: 'weapon', respawnTimer: 0 },
      ],
      expected: 'east',
    },
  ])('武器ピックアップ検索は$label', ({ from, pickups, expected }) => {
    const h = createHarness();
    h.world.pickups.push(...pickups.map((p) => p as unknown as PickupEntity));
    expect(h.internals.findNearestWeaponPickup(from[0], from[1])?.id).toBe(expected);
  });
});

describe('BotAiController 単体仕様: 車両スタック検知', () => {
  it('停止したまま 1.2 秒経過するとスタック判定し、タイマーをリセットする', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    expect(h.internals.updateVehicleStuckCheck(bot, 0.6)).toBe(false);
    expect(h.internals.updateVehicleStuckCheck(bot, 0.6)).toBe(false);
    expect(h.internals.updateVehicleStuckCheck(bot, 0.6)).toBe(true);
    expect(h.internals.updateVehicleStuckCheck(bot, 0.6)).toBe(false);
  });

  it('0.6m 以上動いた場合は停滞タイマーをリセットする', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    h.internals.updateVehicleStuckCheck(bot, 0.6);
    expect(h.internals.updateVehicleStuckCheck(bot, 0.6)).toBe(false);
    bot.x = 0.6;
    expect(h.internals.updateVehicleStuckCheck(bot, 0.6)).toBe(false);
    expect(h.internals.updateVehicleStuckCheck(bot, 0.6)).toBe(false);
  });
});

describe('BotAiController 単体仕様: 前方車両検出', () => {
  const angle = 0.6;

  /**
   * BOT 基準の前後・左右オフセットへ車両を置いて検出結果を返す。
   * @param forward 前方距離
   * @param lateral 横方向距離
   * @param extra 車両の追加プロパティ
   * @returns 検出されたか
   */
  function detect(forward: number, lateral: number, extra: Partial<VehicleActor> = {}): boolean {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    addVehicle(h, 'v', bot.x + forward * dirX - lateral * dirY, bot.y + forward * dirY + lateral * dirX, extra);
    return h.internals.findBlockingVehicleAhead(bot, angle) !== null;
  }

  it('前方 0.3〜2.4m・横 2.2m 未満の車両を検出する', () => {
    expect(detect(1.5, 0)).toBe(true);
    expect(detect(0.5, 0)).toBe(true);
    expect(detect(1.0, 1.5)).toBe(true);
    expect(detect(1.0, -2.0)).toBe(true);
  });

  it('範囲外・後方・爆発済み・列車は検出しない', () => {
    expect(detect(-1, 0)).toBe(false);
    expect(detect(3, 0)).toBe(false);
    expect(detect(1.0, 2.5)).toBe(false);
    expect(detect(1.5, 0, { exploded: true } as Partial<VehicleActor>)).toBe(false);
    expect(detect(1.5, 0, { category: 'train' } as Partial<VehicleActor>)).toBe(false);
  });

  it('境界値（前方 0.3m・2.4m、横 2.2m ちょうど）は検出しない', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    for (const [x, y] of [
      [0.3, 0],
      [2.4, 0],
      [1, 2.2],
    ]) {
      h.world.vehicles.clear();
      addVehicle(h, 'v', x, y);
      expect(h.internals.findBlockingVehicleAhead(bot, 0)).toBeNull();
    }
  });
});

describe('BotAiController 単体仕様: 前方車両への行動', () => {
  /**
   * 前方 1.5m に車両を置いた状態で行動ビットを求める。
   * @param opts 条件
   * @param opts.driver 前方車両の運転者ID
   * @param opts.cooldown 降車クールダウン（未指定なら未登録）
   * @param opts.dist ターゲットまでの距離
   * @param opts.random 乱数の固定値
   * @param opts.enterPressed 乗降ボタン押下中か
   * @param opts.jumpPressed ジャンプボタン押下中か
   * @param opts.vehicle false なら前方車両を置かない
   * @returns 追加アクション
   */
  function act(opts: {
    driver?: string | null;
    cooldown?: number;
    dist?: number;
    random?: number;
    enterPressed?: boolean;
    jumpPressed?: boolean;
    vehicle?: boolean;
  }): number {
    const h = createHarness({ random: opts.random ?? 0.9 });
    const bot = addPlayer(h, 'bot', 0, 0, {
      lastEnterExitPressed: opts.enterPressed ?? false,
      lastJumpPressed: opts.jumpPressed ?? false,
    } as Partial<PlayerEntity>);
    if (opts.vehicle !== false) addVehicle(h, 'v', 1.5, 0, { driverId: opts.driver ?? null } as Partial<VehicleActor>);
    if (opts.cooldown !== undefined) h.internals.botVehicleExitCooldown.set(bot.id, opts.cooldown);
    return h.internals.resolveBlockingVehicleAction(bot, opts.dist ?? 20, 0);
  }

  it('空車でターゲットが 14m より遠ければ乗車する', () => {
    expect(act({})).toBe(InputAction.ENTER_EXIT);
    expect(act({ cooldown: 0 })).toBe(InputAction.ENTER_EXIT);
  });

  it('14m 以内では乱数 0.5 未満のときだけ乗車し、それ以外はジャンプする', () => {
    expect(act({ dist: 10, random: 0.3 })).toBe(InputAction.ENTER_EXIT);
    expect(act({ dist: 10, random: 0.5 })).toBe(InputAction.JUMP_HANDBRAKE);
    expect(act({ dist: 14, random: 0.7 })).toBe(InputAction.JUMP_HANDBRAKE);
  });

  it('運転手付き・降車クールダウン中・乗降ボタン押下中はジャンプで越える', () => {
    expect(act({ driver: 'npc' })).toBe(InputAction.JUMP_HANDBRAKE);
    expect(act({ cooldown: 2 })).toBe(InputAction.JUMP_HANDBRAKE);
    expect(act({ enterPressed: true })).toBe(InputAction.JUMP_HANDBRAKE);
  });

  it('ジャンプボタン押下中や前方に車両がなければ何もしない', () => {
    expect(act({ driver: 'npc', jumpPressed: true })).toBe(0);
    expect(act({ vehicle: false })).toBe(0);
  });
});
