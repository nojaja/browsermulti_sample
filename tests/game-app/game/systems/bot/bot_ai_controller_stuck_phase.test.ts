import { describe, expect, it, vi } from 'vitest';
import { missionArrivalRadius } from '../../../../../src/game-app/game/systems/bot/BotMissionApproach';
import type { PathPoint } from '../../../../../src/game-app/game/systems/bot/BotPathfinder';
import type { PlayerEntity, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import type { PlayerInputState } from '../../../../../src/game-app/input/InputManager';
import { TileType } from '../../../../../src/map/MapTypes';
import { addPlayer, addVehicle, type BotHarness, createBotHarness, near, polar } from '../../../../helpers/game/botAiHarness';

/** 往復判定ウィンドウ。 */
interface Oscillation {
  windowStartX: number;
  windowStartY: number;
  windowTimer: number;
  windowTravel: number;
  prevX: number;
  prevY: number;
}

/** 長期滞留ステート。 */
interface AreaStuck extends Oscillation {
  anchorX: number;
  anchorY: number;
  timer: number;
  escapeTimer: number;
  escapeGoalX: number;
  escapeGoalY: number;
}

/** ミッション要約。 */
interface Summary {
  mode: 'delivery' | 'taxi' | 'adtruck' | 'bus';
  phase: string;
  hasDestination: boolean;
  destX: number;
  destY: number;
}

/** 停滞・フェーズ系の非公開メンバーへテストからアクセスするための型。 */
interface Internals {
  pathCache: Map<string, unknown>;
  botStuckState: Map<string, unknown>;
  botMissionProgress: Map<string, { destX: number; destY: number; minDist: number; timer: number }>;
  botVehicleExitCooldown: Map<string, number>;
  botAvoidSideLock: Map<string, number>;
  botEvasionJumpCooldown: Map<string, number>;
  botTurnaroundCooldown: Map<string, number>;
  botStuckVehicleBlacklist: Map<string, number>;
  botPoliceLatch: Map<string, { holdTimer: number }>;
  scoreStrategist: { resolve: (...args: unknown[]) => unknown };
  updateMissionNoProgressCheck(bot: PlayerEntity, destX: number, destY: number, dt: number): boolean;
  isMissionStationaryExpected(bot: PlayerEntity, summary: Summary): boolean;
  findDeepestOpenPoint(bot: PlayerEntity): PathPoint;
  updateOscillationCheck(bot: PlayerEntity, st: Oscillation, dt: number): boolean;
  getOrCreateAreaStuckState(bot: PlayerEntity): AreaStuck;
  tryUpdateLongStuckEscape(bot: PlayerEntity, dt: number, wantsMove: boolean): PlayerInputState | null;
  buildRoadEscapeInput(...args: unknown[]): PlayerInputState;
  findNearestRoadOrOpenPoint(bot: PlayerEntity): PathPoint;
  pickStuckEscapeAngle(bot: PlayerEntity, desired: number, side: 1 | -1): number;
  updateBotVehiclePhase(bot: PlayerEntity, target: PlayerEntity, dist: number, hasWeapon: boolean, dt: number): void;
  isVehicleDangerous(v: VehicleActor): boolean;
  lockHuntTarget(bot: PlayerEntity, strategy: { kind: string; targetId?: string }): void;
  computeRunOverInput(bot: PlayerEntity, target: PlayerEntity, dt: number): PlayerInputState;
  resolvePathWaypoint(...args: unknown[]): PathPoint;
  driveBotTowards(...args: unknown[]): PlayerInputState;
  tickBotTimers(botId: string, dt: number): void;
  computeIdleVehicleBotInput(bot: PlayerEntity, dt: number): PlayerInputState;
  tryComputeVehiclePoliceEvade(...args: unknown[]): PlayerInputState | null;
  tryComputeVehicleMissionInput(...args: unknown[]): PlayerInputState | null;
  getOrCreateRoamGoal(bot: PlayerEntity): PathPoint;
  computeVehicleBotInput(
    bot: PlayerEntity,
    others: Array<{ player: PlayerEntity; dist: number }>,
    hasWeapon: boolean,
    dt: number,
  ): PlayerInputState;
  shouldForceExitCurrentVehicle(...args: unknown[]): boolean;
  selectBotTarget(...args: unknown[]): PlayerEntity;
  tryComputeVehicleMissionInputUnlessHunting(...args: unknown[]): PlayerInputState | null;
}

type H = BotHarness<Internals>;

const STUB_INPUT: PlayerInputState = { seq: 0, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 };

/**
 * ハーネスと BOT（10, 20）を用意する。
 * @param random 乱数の固定値
 * @returns ハーネスと BOT
 */
function setup(random = 0): { h: H; bot: PlayerEntity } {
  const h = createBotHarness<Internals>({ random });
  const bot = addPlayer(h, 'bot', 10, 20);
  return { h, bot };
}

describe('BotAiController ミッション無進展: updateMissionNoProgressCheck', () => {
  it('初回は目的地と距離を記録する', () => {
    const { h, bot } = setup();
    expect(h.internals.updateMissionNoProgressCheck(bot, 40, 60, 1)).toBe(false);
    expect(h.internals.botMissionProgress.get('bot')).toEqual({ destX: 40, destY: 60, minDist: 50, timer: 0 });
  });

  it('目的地が 3m を超えて動いたら記録し直し、3m ちょうどなら継続する', () => {
    const { h, bot } = setup();
    h.internals.updateMissionNoProgressCheck(bot, 40, 60, 1);
    h.internals.updateMissionNoProgressCheck(bot, 43, 60, 1);
    expect(h.internals.botMissionProgress.get('bot')).toEqual({ destX: 40, destY: 60, minDist: 50, timer: 1 });
    h.internals.updateMissionNoProgressCheck(bot, 40, 63.25, 1);
    expect(h.internals.botMissionProgress.get('bot')?.destY).toBe(63.25);
    expect(h.internals.botMissionProgress.get('bot')?.timer).toBe(0);
  });

  it('最短距離を 1.5m より縮めたら更新してタイマーを戻す', () => {
    const { h, bot } = setup();
    // 目的地 (10, 70) まで 50m。ちょうど 1.5m 縮めただけでは改善とみなさない
    h.internals.updateMissionNoProgressCheck(bot, 10, 70, 1);
    bot.y = 21.5;
    h.internals.updateMissionNoProgressCheck(bot, 10, 70, 1);
    expect(h.internals.botMissionProgress.get('bot')?.timer).toBe(1);
    bot.y = 20.75;
    h.internals.updateMissionNoProgressCheck(bot, 10, 70, 1);
    expect(h.internals.botMissionProgress.get('bot')?.timer).toBe(2);
    bot.y = 22;
    h.internals.updateMissionNoProgressCheck(bot, 10, 70, 1);
    const st = h.internals.botMissionProgress.get('bot');
    expect(st?.timer).toBe(0);
    expect(st?.minDist).toBe(48);
  });

  it('改善しないまま 25 秒経つと true を返してタイマーを戻す', () => {
    const { h, bot } = setup();
    h.internals.updateMissionNoProgressCheck(bot, 40, 60, 1);
    expect(h.internals.updateMissionNoProgressCheck(bot, 40, 60, 12)).toBe(false);
    expect(h.internals.updateMissionNoProgressCheck(bot, 40, 60, 12)).toBe(false);
    expect(h.internals.updateMissionNoProgressCheck(bot, 40, 60, 1)).toBe(true);
    expect(h.internals.botMissionProgress.get('bot')?.timer).toBe(0);
  });
});

describe('BotAiController ミッション停車: isMissionStationaryExpected', () => {
  /**
   * ミッション要約を作る。
   * @param extra 上書き
   * @returns 要約
   */
  function summary(extra: Partial<Summary>): Summary {
    return { mode: 'delivery', phase: 'driving', hasDestination: true, destX: 10, destY: 20, ...extra };
  }

  it.each([['boarding'], ['waiting_passenger'], ['alighting']])(
    '乗降待ちフェーズ %s は目的地がなくても停車が想定される',
    (phase) => {
      const { h, bot } = setup();
      expect(h.internals.isMissionStationaryExpected(bot, summary({ phase, hasDestination: false }))).toBe(true);
    },
  );

  it('目的地なし・広告トラックは停車を想定しない', () => {
    const { h, bot } = setup();
    expect(h.internals.isMissionStationaryExpected(bot, summary({ hasDestination: false }))).toBe(false);
    expect(h.internals.isMissionStationaryExpected(bot, summary({ mode: 'adtruck' }))).toBe(false);
  });

  it.each([['delivery'], ['taxi']] as const)('%s は到着半径 × 1.2 以内（ちょうどを含む）で停車が想定される', (mode) => {
    const { h, bot } = setup();
    const r = missionArrivalRadius(mode) * 1.2;
    const origin = addPlayer(h, 'origin', 0, 0);
    expect(h.internals.isMissionStationaryExpected(origin, summary({ mode, destX: r, destY: 0 }))).toBe(true);
    expect(h.internals.isMissionStationaryExpected(bot, summary({ mode, destX: 10 + r * 0.9, destY: 20 }))).toBe(true);
    expect(h.internals.isMissionStationaryExpected(bot, summary({ mode, destX: 10, destY: 20 + r + 0.01 }))).toBe(
      false,
    );
  });
});

describe('BotAiController 開けた方向: findDeepestOpenPoint', () => {
  /**
   * 8 方向ごとの通行可能距離を持つワールドを設定する（gaps の距離は塞がない）。
   * @param h ハーネス
   * @param bot BOT
   * @param clear 方向ごとの最大通行可能距離
   * @param blockedAt 方向ごとに個別に塞ぐ距離
   */
  function rays(h: H, bot: PlayerEntity, clear: number[], blockedAt: Record<number, number> = {}): void {
    /**
     * 指定方向・距離の判定点だけを塞ぐ。
     * @param x 判定X座標
     * @param y 判定Y座標
     * @param r 判定半径
     * @returns 塞がれていれば true
     */
    h.world.isPointBlocked = (x: number, y: number, r: number) => {
      if (r !== 0.5) return false;
      for (let i = 0; i < 8; i++) {
        for (let d = 2; d <= 16; d += 2) {
          const p = polar(bot.x, bot.y, (i * Math.PI) / 4, d);
          if (near(p.x, x) && near(p.y, y)) return d > clear[i] || blockedAt[i] === d;
        }
      }
      return false;
    };
  }

  it('最も遠くまで空いている方向の、空いている最遠点を返す（同距離は先の方向）', () => {
    const { h, bot } = setup();
    rays(h, bot, [4, 8, 2, 14, 6, 0, 14, 12]);
    const pt = h.internals.findDeepestOpenPoint(bot);
    const expected = polar(10, 20, (3 * Math.PI) / 4, 14);
    expect(pt.x).toBeCloseTo(expected.x, 9);
    expect(pt.y).toBeCloseTo(expected.y, 9);
  });

  it('途中で塞がれた方向はその手前までとする', () => {
    const { h, bot } = setup();
    rays(h, bot, [16, 8, 2, 10, 6, 0, 4, 6], { 0: 4 });
    const pt = h.internals.findDeepestOpenPoint(bot);
    const expected = polar(10, 20, (3 * Math.PI) / 4, 10);
    expect(pt.x).toBeCloseTo(expected.x, 9);
    expect(pt.y).toBeCloseTo(expected.y, 9);
  });

  it('全方向が塞がれていれば現在地を返す', () => {
    const { h, bot } = setup();
    rays(h, bot, [0, 0, 0, 0, 0, 0, 0, 0]);
    expect(h.internals.findDeepestOpenPoint(bot)).toEqual({ x: 10, y: 20 });
  });
});

describe('BotAiController 往復判定: updateOscillationCheck', () => {
  /**
   * 判定ウィンドウを作る。
   * @param extra 上書き
   * @returns ウィンドウ
   */
  function windowOf(extra: Partial<Oscillation> = {}): Oscillation {
    return { windowStartX: 10, windowStartY: 20, windowTimer: 7.5, windowTravel: 5, prevX: 10, prevY: 20, ...extra };
  }

  it('累積移動を加算し、8 秒未満ならまだ判定しない', () => {
    const { h, bot } = setup();
    bot.y = 23;
    const st = windowOf({ windowTimer: 0 });
    expect(h.internals.updateOscillationCheck(bot, st, 0.5)).toBe(false);
    expect(st).toEqual({ windowStartX: 10, windowStartY: 20, windowTimer: 0.5, windowTravel: 8, prevX: 10, prevY: 23 });
  });

  it('8 秒で正味変位 8m 未満かつ累積 12m 以上なら往復とみなし、ウィンドウを張り直す', () => {
    const { h, bot } = setup();
    bot.y = 27;
    const st = windowOf();
    expect(h.internals.updateOscillationCheck(bot, st, 0.5)).toBe(true);
    expect(st).toEqual({ windowStartX: 10, windowStartY: 27, windowTimer: 0, windowTravel: 0, prevX: 10, prevY: 27 });
  });

  it('正味変位 8m ちょうど・累積 12m 未満は往復ではない', () => {
    const { h, bot } = setup();
    bot.y = 28;
    expect(h.internals.updateOscillationCheck(bot, windowOf(), 0.5)).toBe(false);
    bot.y = 26.9;
    expect(h.internals.updateOscillationCheck(bot, windowOf(), 0.5)).toBe(false);
  });
});

describe('BotAiController 長期滞留: tryUpdateLongStuckEscape', () => {
  /**
   * 脱出入力と脱出目標探索をスタブ化する。
   * @param h ハーネス
   * @returns 脱出入力スパイ
   */
  function stubEscape(h: H): ReturnType<typeof vi.fn> {
    const escape = vi.fn(() => STUB_INPUT);
    h.internals.buildRoadEscapeInput = escape;
    h.internals.findNearestRoadOrOpenPoint = vi.fn(() => ({ x: 50, y: 60 }));
    return escape;
  }

  it('脱出中は残り時間を減らし、目標が 2.5m より遠ければ脱出を続ける', () => {
    const { h, bot } = setup();
    const escape = stubEscape(h);
    const st = h.internals.getOrCreateAreaStuckState(bot);
    Object.assign(st, { escapeTimer: 0.5, escapeGoalX: 12.6, escapeGoalY: 20 });
    expect(h.internals.tryUpdateLongStuckEscape(bot, 0.1, true)).toBe(STUB_INPUT);
    expect(st.escapeTimer).toBeCloseTo(0.4, 9);
    expect(escape).toHaveBeenCalledWith(bot, 12.6, 20, 0.1, false);
  });

  it.each([
    ['目標 2.5m 以内', { escapeTimer: 0.5, escapeGoalX: 13.5, escapeGoalY: 20 }, 0],
    ['残り時間切れ', { escapeTimer: 0.1, escapeGoalX: 40, escapeGoalY: 20 }, 0],
    ['道路に到達', { escapeTimer: 0.5, escapeGoalX: 40, escapeGoalY: 20 }, TileType.ROAD],
  ])('%s なら脱出を終えて状態を現在地で張り直す', (_label, state, tile) => {
    const { h, bot } = setup();
    const escape = stubEscape(h);
    /**
     * BOT 位置のタイル種別を返す。
     * @returns テストケースのタイル種別
     */
    h.world.getTileAtWorld = () => tile;
    const st = h.internals.getOrCreateAreaStuckState(bot);
    Object.assign(st, state, {
      anchorX: 0,
      anchorY: 0,
      timer: 3,
      windowStartX: 0,
      windowStartY: 0,
      windowTimer: 2,
      windowTravel: 9,
      prevX: 0,
      prevY: 0,
    });
    bot.x = 11;
    expect(h.internals.tryUpdateLongStuckEscape(bot, 0.1, true)).toBeNull();
    expect(escape).not.toHaveBeenCalled();
    expect(st).toMatchObject({
      escapeTimer: 0,
      anchorX: 11,
      anchorY: 20,
      timer: 0,
      windowStartX: 11,
      windowStartY: 20,
      windowTimer: 0,
      windowTravel: 0,
      prevX: 11,
      prevY: 20,
    });
  });

  it('移動しないときはアンカーを現在地へ移す', () => {
    const { h, bot } = setup();
    stubEscape(h);
    const st = h.internals.getOrCreateAreaStuckState(bot);
    st.timer = 3;
    bot.x = 12;
    expect(h.internals.tryUpdateLongStuckEscape(bot, 0.1, false)).toBeNull();
    expect([st.anchorX, st.timer]).toEqual([12, 0]);
  });

  it('アンカーから 5m 以上離れたらアンカーを移し、5m 未満で 6 秒留まると脱出を始める', () => {
    const { h, bot } = setup();
    const escape = stubEscape(h);
    const st = h.internals.getOrCreateAreaStuckState(bot);
    bot.x = 15;
    expect(h.internals.tryUpdateLongStuckEscape(bot, 1, true)).toBeNull();
    expect([st.anchorX, st.timer]).toEqual([15, 0]);
    bot.x = 19.9;
    expect(h.internals.tryUpdateLongStuckEscape(bot, 3, true)).toBeNull();
    expect(st.timer).toBe(3);
    h.internals.pathCache.set('bot', {});
    h.internals.botStuckState.set('bot', {});
    expect(h.internals.tryUpdateLongStuckEscape(bot, 3, true)).toBe(STUB_INPUT);
    expect(escape).toHaveBeenCalledWith(bot, 50, 60, 3, false);
    expect(st).toMatchObject({ escapeGoalX: 50, escapeGoalY: 60, escapeTimer: 3.5, timer: 0 });
    expect(h.internals.pathCache.has('bot')).toBe(false);
    expect(h.internals.botStuckState.has('bot')).toBe(false);
  });
});

describe('BotAiController 停滞脱出角: pickStuckEscapeAngle', () => {
  const desired = 0.3;
  const candidates = [desired + Math.PI * 0.5, desired - Math.PI * 0.5, desired + Math.PI * 0.8, desired + Math.PI];

  /**
   * 候補ごとに 1.4m / 2.8m 地点の塞がり方を指定する。
   * @param h ハーネス
   * @param bot BOT
   * @param spec 候補ごとの状態（'open' 両方空き / 'short' 1.4m のみ空き / 'blocked'）
   */
  function probes(h: H, bot: PlayerEntity, spec: Array<'open' | 'short' | 'blocked'>): void {
    for (const [i, s] of spec.entries()) {
      if (s === 'blocked') h.world.blocked.push({ ...polar(bot.x, bot.y, candidates[i], 1.4), r: 0.5 });
      if (s === 'short') h.world.blocked.push({ ...polar(bot.x, bot.y, candidates[i], 2.8), r: 0.5 });
    }
  }

  it('2.8m まで空いた最初の候補を選ぶ', () => {
    const { h, bot } = setup();
    probes(h, bot, ['blocked', 'open', 'open', 'open']);
    expect(h.internals.pickStuckEscapeAngle(bot, desired, 1)).toBeCloseTo(candidates[1], 12);
  });

  it('2.8m まで空いた候補がなければ 1.4m だけ空いた最初の候補を選ぶ', () => {
    const { h, bot } = setup();
    probes(h, bot, ['short', 'short', 'blocked', 'blocked']);
    expect(h.internals.pickStuckEscapeAngle(bot, desired, 1)).toBeCloseTo(candidates[0], 12);
  });

  it('1.4m だけ空いた候補より後の 2.8m まで空いた候補を優先する', () => {
    const { h, bot } = setup();
    probes(h, bot, ['short', 'open', 'open', 'open']);
    expect(h.internals.pickStuckEscapeAngle(bot, desired, 1)).toBeCloseTo(candidates[1], 12);
  });

  it('左回避側では候補の左右が入れ替わり、全滅なら真後ろを返す', () => {
    const { h, bot } = setup();
    h.world.blocked.push({ ...polar(bot.x, bot.y, desired - Math.PI * 0.5, 1.4), r: 0.5 });
    expect(h.internals.pickStuckEscapeAngle(bot, desired, -1)).toBeCloseTo(desired + Math.PI * 0.5, 12);
    /**
     * 全地点を塞ぐ。
     * @returns 常に true
     */
    h.world.isPointBlocked = () => true;
    expect(h.internals.pickStuckEscapeAngle(bot, desired, 1)).toBeCloseTo(desired + Math.PI, 12);
  });
});

describe('BotAiController 乗車フェーズ: updateBotVehiclePhase', () => {
  it('武装時に 20m 以内で高低差 2m 以上の相手には降車攻撃へ切り替える', () => {
    const { h, bot } = setup(0.9);
    bot.z = 1;
    const target = addPlayer(h, 't', 0, 0, { z: 3 } as Partial<PlayerEntity>);
    h.internals.updateBotVehiclePhase(bot, target, 20, true, 0.1);
    expect(bot.botVehiclePhase).toBe('exit_attack');
    bot.botVehiclePhase = 'ram';
    bot.botVehicleDecisionTimer = 0;
    h.internals.updateBotVehiclePhase(bot, target, 10, true, 0.1);
    expect(bot.botVehiclePhase).toBe('exit_attack');
  });

  it('高低差 2m 未満・20m 超・素手では高低差による降車はしない', () => {
    const { h, bot } = setup(0.9);
    bot.z = 1;
    const low = addPlayer(h, 't', 0, 0, { z: 2.9 } as Partial<PlayerEntity>);
    h.internals.updateBotVehiclePhase(bot, low, 20, true, 0.1);
    expect(bot.botVehiclePhase).toBe('ram');
    expect(bot.botVehicleDecisionTimer).toBe(2);
    const high = addPlayer(h, 'u', 0, 0, { z: 3 } as Partial<PlayerEntity>);
    bot.botVehiclePhase = undefined;
    h.internals.updateBotVehiclePhase(bot, high, 20.5, true, 0.1);
    expect(bot.botVehiclePhase).toBe('ram');
    bot.botVehiclePhase = undefined;
    h.internals.updateBotVehiclePhase(bot, high, 20, false, 0.1);
    expect(bot.botVehiclePhase).toBe('ram');
  });

  it('16m 以内で判断タイマーを進め、尽きたら素手は体当たりを 3 秒継続する', () => {
    const { h, bot } = setup(0.1);
    const target = addPlayer(h, 't', 0, 0);
    bot.botVehiclePhase = 'ram';
    bot.botVehicleDecisionTimer = 0.5;
    h.internals.updateBotVehiclePhase(bot, target, 16.5, false, 0.2);
    expect(bot.botVehicleDecisionTimer).toBe(0.5);
    h.internals.updateBotVehiclePhase(bot, target, 16, false, 0.2);
    expect(bot.botVehicleDecisionTimer).toBeCloseTo(0.3, 9);
    h.internals.updateBotVehiclePhase(bot, target, 16, false, 0.3);
    expect(bot.botVehiclePhase).toBe('ram');
    expect(bot.botVehicleDecisionTimer).toBe(3);
  });
});

describe('BotAiController 車両の危険判定・狩り目標', () => {
  it.each([
    [{ maxHp: 100, hp: 24 }, true],
    [{ maxHp: 100, hp: 25 }, false],
    [{ maxHp: 0, hp: -1 }, false],
    [{ maxHp: 100, hp: 100, chainExplosionTimer: 0.1 }, true],
    [{ maxHp: 100, hp: 100, bombTimer: 0.1 }, true],
    [{ maxHp: 100, hp: 100, bombTimer: 0, chainExplosionTimer: 0 }, false],
  ])('isVehicleDangerous(%o) = %s', (v, expected) => {
    const { h } = setup();
    expect(h.internals.isVehicleDangerous(v as unknown as VehicleActor)).toBe(expected);
  });

  it('狩り目標が変わったら固定時間を 1 秒から数え直し、同じ目標なら残り時間を保つ', () => {
    const { h, bot } = setup();
    bot.botTargetId = 'other';
    bot.botTargetTimer = 3;
    h.internals.lockHuntTarget(bot, { kind: 'hunt', targetId: 't' });
    expect([bot.botTargetId, bot.botTargetTimer]).toEqual(['t', 1]);
    bot.botTargetTimer = 3;
    h.internals.lockHuntTarget(bot, { kind: 'retaliate', targetId: 't' });
    expect(bot.botTargetTimer).toBe(3);
    h.internals.lockHuntTarget(bot, { kind: 'mission' });
    expect([bot.botTargetId, bot.botTargetTimer]).toEqual(['t', 3]);
  });

  it('轢き殺しでは相手を 1 秒以上固定し、相手との距離で経路を解決して体当たりする', () => {
    const { h, bot } = setup();
    bot.vehicleId = 'car';
    bot.botTargetTimer = 2;
    const target = addPlayer(h, 't', 13, 24);
    const resolve = vi.fn(() => ({ x: 1, y: 2 }));
    h.internals.resolvePathWaypoint = resolve;
    h.internals.driveBotTowards = vi.fn(() => STUB_INPUT);
    h.internals.computeRunOverInput(bot, target, 0.1);
    expect([bot.botTargetId, bot.botTargetTimer, bot.botVehiclePhase]).toEqual(['t', 2, 'ram']);
    expect(resolve).toHaveBeenCalledWith(bot, 't', 13, 24, 5, 0.1, 'car');
    expect(h.internals.driveBotTowards).toHaveBeenCalledWith(bot, 1, 2, false, 0.1, true);
  });
});

describe('BotAiController タイマー: tickBotTimers', () => {
  it('各クールダウンを 0 下限で減らし、ブラックリストは期限切れを消し、警官ラッチの保持時間を減らす', () => {
    const { h } = setup();
    h.internals.botVehicleExitCooldown.set('bot', 0.05);
    h.internals.botAvoidSideLock.set('bot', 0.5);
    h.internals.botEvasionJumpCooldown.set('bot', 1);
    h.internals.botTurnaroundCooldown.set('bot', 0);
    h.internals.botStuckVehicleBlacklist.set('a', 0.5);
    h.internals.botStuckVehicleBlacklist.set('b', 0.1);
    const latch = { holdTimer: 1 };
    h.internals.botPoliceLatch.set('bot', latch);
    h.internals.tickBotTimers('bot', 0.1);
    expect(h.internals.botVehicleExitCooldown.get('bot')).toBe(0);
    expect(h.internals.botAvoidSideLock.get('bot')).toBeCloseTo(0.4, 9);
    expect(h.internals.botEvasionJumpCooldown.get('bot')).toBeCloseTo(0.9, 9);
    expect(h.internals.botTurnaroundCooldown.get('bot')).toBe(0);
    expect(h.internals.botStuckVehicleBlacklist.get('a')).toBeCloseTo(0.4, 9);
    expect(h.internals.botStuckVehicleBlacklist.has('b')).toBe(false);
    expect(latch.holdTimer).toBeCloseTo(0.9, 9);
  });
});

describe('BotAiController 乗車中の入力: 巡回・強制降車・目標選択', () => {
  it('相手がいないときは警察離脱・ミッションがなければ巡回目標へ運転する', () => {
    const { h, bot } = setup();
    bot.vehicleId = 'car';
    h.internals.tryComputeVehiclePoliceEvade = vi.fn(() => null);
    h.internals.tryComputeVehicleMissionInput = vi.fn(() => null);
    h.internals.getOrCreateRoamGoal = vi.fn(() => ({ x: 30, y: 41 }));
    const resolve = vi.fn(() => ({ x: 1, y: 2 }));
    h.internals.resolvePathWaypoint = resolve;
    h.internals.driveBotTowards = vi.fn(() => STUB_INPUT);
    expect(h.internals.computeIdleVehicleBotInput(bot, 0.1)).toBe(STUB_INPUT);
    expect(resolve).toHaveBeenCalledWith(bot, 'roam_veh', 30, 41, Math.hypot(20, 21), 0.1, 'car');
    expect(h.internals.driveBotTowards).toHaveBeenCalledWith(bot, 1, 2, false, 0.1);
  });

  it('強制降車時は降車クールダウンを設定してその場で降車する', () => {
    const { h, bot } = setup();
    bot.vehicleId = 'car';
    h.internals.shouldForceExitCurrentVehicle = vi.fn(() => true);
    h.internals.driveBotTowards = vi.fn(() => STUB_INPUT);
    h.internals.computeVehicleBotInput(bot, [], true, 0.1);
    expect(h.internals.botVehicleExitCooldown.get('bot')).toBe(4);
    expect(h.internals.driveBotTowards).toHaveBeenCalledWith(bot, 10, 20, true, 0.1);
  });

  /**
   * 乗車中の戦闘判断までの下位処理をスタブ化する。
   * @param h ハーネス
   * @param strategy スコア戦の判断
   * @param target 選ばれる相手
   * @returns 警察離脱・目標選択のスパイ
   */
  function stubCombat(
    h: H,
    strategy: unknown,
    target: PlayerEntity,
  ): { evade: ReturnType<typeof vi.fn>; select: ReturnType<typeof vi.fn> } {
    h.internals.shouldForceExitCurrentVehicle = vi.fn(() => false);
    h.internals.scoreStrategist = { resolve: vi.fn(() => strategy) };
    const select = vi.fn(() => target);
    h.internals.selectBotTarget = select;
    const evade = vi.fn(() => STUB_INPUT);
    h.internals.tryComputeVehiclePoliceEvade = evade;
    h.internals.tryComputeVehicleMissionInputUnlessHunting = vi.fn(() => null);
    h.internals.resolvePathWaypoint = vi.fn(() => ({ x: 1, y: 2 }));
    h.internals.driveBotTowards = vi.fn(() => ({ ...STUB_INPUT, moveY: -1 }));
    return { evade, select };
  }

  it('相手が 25m より遠いときだけ警察車両からの離脱を優先する', () => {
    const { h, bot } = setup();
    bot.vehicleId = 'car';
    addVehicle(h, 'car', 10, 20);
    const near25 = addPlayer(h, 't', 10, 45);
    const { evade } = stubCombat(h, { kind: 'mission' }, near25);
    const others = [{ player: near25, dist: 25 }];
    expect(h.internals.computeVehicleBotInput(bot, others, true, 0.1)).not.toBe(STUB_INPUT);
    expect(evade).not.toHaveBeenCalled();
    near25.y = 45.5;
    expect(h.internals.computeVehicleBotInput(bot, others, true, 0.1)).toBe(STUB_INPUT);
  });

  it('反撃中は現在の目標に固定して選び、狩りでは目標を固定する', () => {
    const { h, bot } = setup();
    bot.vehicleId = 'car';
    addVehicle(h, 'car', 10, 20);
    const target = addPlayer(h, 't', 10, 30);
    const { select } = stubCombat(h, { kind: 'retaliate', targetId: 't' }, target);
    const others = [{ player: target, dist: 10 }];
    h.internals.computeVehicleBotInput(bot, others, true, 0.1);
    expect(select).toHaveBeenLastCalledWith(bot, others, 0.1, true);
    expect(bot.botTargetId).toBe('t');
    h.internals.scoreStrategist = { resolve: vi.fn(() => ({ kind: 'mission' })) };
    h.internals.computeVehicleBotInput(bot, others, true, 0.1);
    expect(select).toHaveBeenLastCalledWith(bot, others, 0.1, false);
  });
});
