import { describe, expect, it, vi } from 'vitest';
import type { BotAiController } from '../../../../../src/game-app/game/systems/bot/BotAiController';
import type { VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import type { PlayerInputState } from '../../../../../src/game-app/input/InputManager';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { TileType } from '../../../../../src/map/MapTypes';
import { addPlayer, addVehicle, createBotHarness } from '../../../../helpers/game/botAiHarness';

/** 非公開メンバーへテストからアクセスするための型。 */
interface Internals {
  botSeekVehicleId: Map<string, string>;
  pickStickyMissionVehicle(bot: ReturnType<typeof addPlayer>): VehicleActor | null;
  buildEnterVehicleInput(bot: ReturnType<typeof addPlayer>, car: VehicleActor, dt: number): PlayerInputState;
  botVehicleExitCooldown: Map<string, number>;
  botStuckVehicleBlacklist: Map<string, number>;
  findNearestAvailableVehicle(
    px: number,
    py: number,
    maxDist: number,
    allowNpcOccupied?: boolean,
    skipIds?: ReadonlySet<string>,
  ): VehicleActor | null;
  buildFootMoveInput(
    bot: ReturnType<typeof addPlayer>,
    rawMoveAngle: number,
    aimAngle: number,
    rawActions: number,
    canMove?: boolean,
    skipSteer?: boolean,
    dt?: number,
    allowVehicleHop?: boolean,
  ): PlayerInputState;
}

/**
 * 指定 X 範囲を、指定高度未満でのみ遮蔽する判定関数を生成する。
 * @param maxHeight 遮蔽する高さの上限（Infinity なら全高度）
 * @returns 遮蔽判定関数
 */
function makeBandBlocker(maxHeight = Infinity): (x: number, y: number, r: number, z?: number) => boolean {
  return (x, _y, _r, z) => (z ?? 0) < maxHeight && x > 10.5 && x < 12;
}

/**
 * 指定 X 範囲を水域として返すタイル判定関数を生成する。
 * @param x X 座標
 * @returns タイル種別
 */
function waterBandTile(x: number): TileType {
  return x > 10.5 && x < 12 ? TileType.WATER : TileType.ROAD;
}

describe('Bot の段差・白ガードレール時のジャンプ', () => {
  it('前方にジャンプで越えられる段差・白ガードレールがあるとき、回避せず目的地方向へジャンプする', () => {
    const h = createBotHarness<Internals>();
    const bot = addPlayer(h, 'bot', 10, 20, { z: 0, lastJumpPressed: false });
    h.world.isPointBlocked = makeBandBlocker(1.0);

    const input = h.internals.buildFootMoveInput(bot, 0, 0, InputAction.SPRINT, true, false, 1 / 60);

    expect(input.actions & InputAction.JUMP_HANDBRAKE).not.toBe(0);
    expect(input.moveX).toBeCloseTo(1, 5);
    expect(input.moveY).toBeCloseTo(0, 5);
  });

  it('前方が高い建物（ジャンプ到達高度でも遮蔽）ならジャンプしない', () => {
    const h = createBotHarness<Internals>();
    const bot = addPlayer(h, 'bot', 10, 20, { z: 0, lastJumpPressed: false });
    h.world.isPointBlocked = makeBandBlocker();

    const input = h.internals.buildFootMoveInput(bot, 0, 0, InputAction.SPRINT, true, false, 1 / 60);

    expect(input.actions & InputAction.JUMP_HANDBRAKE).toBe(0);
  });

  it('前方が水域ならジャンプしない', () => {
    const h = createBotHarness<Internals>();
    const bot = addPlayer(h, 'bot', 10, 20, { z: 0, lastJumpPressed: false });
    h.world.getTileAtWorld = waterBandTile;
    h.world.isPointBlocked = makeBandBlocker(1.0);

    const input = h.internals.buildFootMoveInput(bot, 0, 0, InputAction.SPRINT, true, false, 1 / 60);

    expect(input.actions & InputAction.JUMP_HANDBRAKE).toBe(0);
  });

  it('前のティックでジャンプを押していたら押し始めにならないため押さない', () => {
    const h = createBotHarness<Internals>();
    const bot = addPlayer(h, 'bot', 10, 20, { z: 0, lastJumpPressed: true });
    h.world.isPointBlocked = makeBandBlocker(1.0);

    const input = h.internals.buildFootMoveInput(bot, 0, 0, InputAction.SPRINT, true, false, 1 / 60);

    expect(input.actions & InputAction.JUMP_HANDBRAKE).toBe(0);
  });

  it('停止中（canMove=false）や脱出中（skipSteer=true）は段差ジャンプしない', () => {
    const h = createBotHarness<Internals>();
    const bot = addPlayer(h, 'bot', 10, 20, { z: 0, lastJumpPressed: false });
    h.world.isPointBlocked = makeBandBlocker(1.0);

    const stopped = h.internals.buildFootMoveInput(bot, 0, 0, InputAction.SPRINT, false, false, 1 / 60);
    const escaping = h.internals.buildFootMoveInput(bot, 0, 0, InputAction.SPRINT, true, true, 1 / 60);

    expect(stopped.actions & InputAction.JUMP_HANDBRAKE).toBe(0);
    expect(escaping.actions & InputAction.JUMP_HANDBRAKE).toBe(0);
  });
});

describe('Bot の電動キックボード（kickboard）優先乗り換え', () => {
  it('findNearestAvailableVehicle は電動キックボードより他の車両を優先する', () => {
    const h = createBotHarness<Internals>();
    addVehicle(h, 'kb', 12, 20, { category: 'kickboard' });
    const compact = addVehicle(h, 'car', 25, 20, { category: 'compact' });

    const found = h.internals.findNearestAvailableVehicle(10, 20, 40, true);

    expect(found?.id).toBe(compact.id);
  });

  it('findNearestAvailableVehicle は他に車両が無いとき電動キックボードを返す', () => {
    const h = createBotHarness<Internals>();
    const kb = addVehicle(h, 'kb', 12, 20, { category: 'kickboard' });

    const found = h.internals.findNearestAvailableVehicle(10, 20, 40, true);

    expect(found?.id).toBe(kb.id);
  });

  it('電動キックボード乗車中に近くに他の車両があれば、再乗車クールダウンなしで降りて乗り換える', () => {
    const h = createBotHarness<Internals>();
    const kb = addVehicle(h, 'kb', 10, 20, { category: 'kickboard', driverId: 'bot' });
    addVehicle(h, 'car', 28, 20, { category: 'compact', driverId: null });
    const bot = addPlayer(h, 'bot', 10, 20, { vehicleId: kb.id, hp: 100, lastEnterExitPressed: false });

    const input = (h.ctrl as BotAiController).computeBotInput(bot, 1 / 60);

    expect(input.actions & InputAction.ENTER_EXIT).not.toBe(0);
    expect(h.internals.botVehicleExitCooldown.get(bot.id) ?? 0).toBe(0);
    expect(h.internals.botStuckVehicleBlacklist.get(kb.id) ?? 0).toBeGreaterThan(0);
  });

  it.each([
    { label: '走り去る NPC の車', extra: { category: 'compact', driverId: 'npc_1', vx: 9, vy: 0 } },
    { label: '停車中の救急車', extra: { category: 'ambulance', driverId: 'npc_1', vx: 0, vy: 0 } },
    { label: '停車中の消防車', extra: { category: 'firetruck', driverId: null, vx: 0, vy: 0 } },
  ] as const)('$label しか無ければ、電動キックボードから降りない', ({ extra }) => {
    const h = createBotHarness<Internals>();
    const kb = addVehicle(h, 'kb', 10, 20, { category: 'kickboard', driverId: 'bot' });
    addVehicle(h, 'car', 28, 20, extra);
    const bot = addPlayer(h, 'bot', 10, 20, { vehicleId: kb.id, hp: 100, lastEnterExitPressed: false });

    const input = (h.ctrl as BotAiController).computeBotInput(bot, 1 / 60);

    expect(input.actions & InputAction.ENTER_EXIT).toBe(0);
    expect(h.internals.botStuckVehicleBlacklist.has(kb.id)).toBe(false);
  });

  it('信号待ちなどで 3m/s 以下の NPC の車へは乗り換える', () => {
    const h = createBotHarness<Internals>();
    const kb = addVehicle(h, 'kb', 10, 20, { category: 'kickboard', driverId: 'bot' });
    addVehicle(h, 'car', 28, 20, { category: 'compact', driverId: 'npc_1', vx: 3, vy: 0 });
    const bot = addPlayer(h, 'bot', 10, 20, { vehicleId: kb.id, hp: 100, lastEnterExitPressed: false });
    const input = (h.ctrl as BotAiController).computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.ENTER_EXIT).not.toBe(0);
  });

  it('一時除外した車両は確保を続けず、別の車両を選ぶ', () => {
    const h = createBotHarness<Internals>();
    const kb = addVehicle(h, 'kb', 11, 20, { category: 'kickboard' });
    const car = addVehicle(h, 'car', 16, 20, { category: 'compact' });
    const bot = addPlayer(h, 'bot', 10, 20);
    h.internals.botSeekVehicleId.set(bot.id, kb.id);
    h.internals.botStuckVehicleBlacklist.set(kb.id, 20);
    expect(h.internals.pickStickyMissionVehicle(bot)?.id).toBe(car.id);
  });

  it('電動キックボードを確保中でも、他の車両が見つかればそちらへ切り替える', () => {
    const h = createBotHarness<Internals>();
    const kb = addVehicle(h, 'kb', 11, 20, { category: 'kickboard' });
    const car = addVehicle(h, 'car', 16, 20, { category: 'compact' });
    const bot = addPlayer(h, 'bot', 10, 20);
    h.internals.botSeekVehicleId.set(bot.id, kb.id);
    expect(h.internals.pickStickyMissionVehicle(bot)?.id).toBe(car.id);
  });

  it('一時除外の残り時間は、Bot が何体いても 1 ティックに 1 回だけ減る', () => {
    const h = createBotHarness<Internals>();
    h.internals.botStuckVehicleBlacklist.set('kb', 20);
    const bots = ['a', 'b', 'c'].map((id, i) => addPlayer(h, id, 10 + i * 50, 20, { boarding: {} as never }));
    for (let tick = 0; tick < 2; tick++) {
      h.ctrl.beginTick();
      for (const bot of bots) h.ctrl.computeBotInput(bot, 0.5);
    }
    expect(h.internals.botStuckVehicleBlacklist.get('kb')).toBeCloseTo(19, 9);
  });

  it.each([
    { label: '手前に電動キックボードがある', kbX: 10.5, pressed: false },
    { label: '電動キックボードが目標より遠い', kbX: 16, pressed: true },
  ])('$label ときの乗車操作の有無', ({ kbX, pressed }) => {
    const h = createBotHarness<Internals>();
    addVehicle(h, 'kb', kbX, 20, { category: 'kickboard' });
    const car = addVehicle(h, 'car', 13, 20, { category: 'compact', angle: Math.PI / 2 });
    const bot = addPlayer(h, 'bot', 10, 20);
    const input = h.internals.buildEnterVehicleInput(bot, car, 1 / 60);
    expect((input.actions & InputAction.ENTER_EXIT) !== 0).toBe(pressed);
  });

  it.each([
    {
      label: '電動キックボード乗車中でも近くに他の電動キックボードしかない',
      current: 'kickboard' as const,
      other: 'kickboard' as const,
    },
    { label: '通常車両（compact）乗車中は近くに別車両がある', current: 'compact' as const, other: 'compact' as const },
  ])('$label ときは降りない', ({ current, other }) => {
    const h = createBotHarness<Internals>();
    const veh = addVehicle(h, 'veh1', 10, 20, { category: current, driverId: 'bot' });
    addVehicle(h, 'veh2', 18, 20, { category: other, driverId: null });
    const bot = addPlayer(h, 'bot', 10, 20, { vehicleId: veh.id, hp: 100, lastEnterExitPressed: false });

    const input = (h.ctrl as BotAiController).computeBotInput(bot, 1 / 60);

    expect(input.actions & InputAction.ENTER_EXIT).toBe(0);
  });

  it('電動キックボード乗車中でもミッションの乗降待ちフェーズ中は降りない', () => {
    const h = createBotHarness<Internals>();
    const kb = addVehicle(h, 'kb', 10, 20, { category: 'kickboard', driverId: 'bot' });
    addVehicle(h, 'car', 20, 20, { category: 'compact', driverId: null });
    h.world.vehicleMissions = {
      getMissionSummaryForVehicle: vi.fn(() => ({
        mode: 'delivery',
        phase: 'waiting_passenger',
        hasDestination: true,
        destX: 100,
        destY: 20,
      })),
    };
    const bot = addPlayer(h, 'bot', 10, 20, { vehicleId: kb.id, hp: 100, lastEnterExitPressed: false });

    const input = (h.ctrl as BotAiController).computeBotInput(bot, 1 / 60);

    expect(input.actions & InputAction.ENTER_EXIT).toBe(0);
  });
});
