import { describe, expect, it, vi } from 'vitest';
import { computeMissionApproach, missionArrivalRadius } from '../../../../../src/game-app/game/systems/bot/BotMissionApproach';
import type { PathPoint } from '../../../../../src/game-app/game/systems/bot/BotPathfinder';
import type { PlayerEntity, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction, type PlayerInputState } from '../../../../../src/game-app/input/InputManager';
import { addPlayer, addVehicle, type BotHarness, createBotHarness, polar } from '../../../../helpers/game/botAiHarness';
import { botParts } from '../../../../helpers/game/botParts';

/** 経路キャッシュ（BotPathState と同形）。 */
interface PathState {
  targetId: string;
  goalX: number;
  goalY: number;
  waypoints: PathPoint[];
  waypointIndex: number;
  repathTimer: number;
  minCooldown: number;
  inVehicle: boolean;
  laneRoute?: boolean;
}

/** 位置と経過時間の追跡状態。 */
interface Tracker {
  x: number;
  y: number;
  timer: number;
}

/** 乗車中の判断の非公開メンバーへテストからアクセスするための型。 */
interface Internals {
  pathCache: Map<string, PathState>;
  botSeekVehicleId: Map<string, string>;
  botVehicleReverse: Map<string, { timer: number; steer: number }>;
  botFinalTargetFlag: Map<string, boolean>;
  botVehicleExitCooldown: Map<string, number>;
  botVehicleProgress: Map<string, Tracker>;
  botVehicleStuck: Map<string, Tracker>;
  botVehicleLoop: Map<string, unknown>;
  botMissionProgress: Map<string, unknown>;
  botStuckVehicleBlacklist: Map<string, number>;
  pickStickyMissionVehicle(bot: PlayerEntity): VehicleActor | null;
  updateVehicleReverseState(
    bot: PlayerEntity,
    v: VehicleActor | null,
    diff: number,
    frontBlocked: boolean,
    exitCar: boolean,
    dt: number,
  ): { steer: number } | null;
  takeIsFinalWaypoint(botId: string): boolean;
  tryComputeVehicleMissionInput(bot: PlayerEntity, nearestPlayerDist: number, dt: number): PlayerInputState | null;
  applyMissionApproach(
    bot: PlayerEntity,
    veh: VehicleActor,
    mode: 'delivery' | 'taxi' | 'adtruck' | 'bus',
    destDist: number,
    driveInput: PlayerInputState,
  ): PlayerInputState;
  shouldForceExitCurrentVehicle(bot: PlayerEntity, hasWeapon: boolean, dt: number): boolean;
  isVehicleStuckOrNoMissionProgress(...args: unknown[]): boolean;
  clearVehicleStuckTracking(botId: string): void;
  shouldExitVehicleForCombat(bot: PlayerEntity, target: PlayerEntity, dist: number, hasWeapon: boolean): boolean;
  isCachedPathUnreachable(
    botId: string,
    goalX?: number,
    goalY?: number,
    checkPartialEnd?: boolean,
    expectedTargetId?: string,
    expectedInVehicle?: boolean,
  ): boolean;
  updateVehicleStuckCheck(bot: PlayerEntity, dt: number, hasMission?: boolean): boolean;
  updateVehicleProgressWindow(bot: PlayerEntity, dt: number, hasMission: boolean): boolean;
  findBlockingVehicleAhead(bot: PlayerEntity, moveAngle: number): VehicleActor | null;
  isWaypointInTurningCircle(veh: VehicleActor, wp: PathPoint): boolean;
  pickLaneRoutePursuitPoint(
    bot: PlayerEntity,
    cache: PathState,
    speed: number,
    reach: number,
    gx: number,
    gy: number,
  ): PathPoint;
  resolvePathWaypoint(...args: unknown[]): PathPoint;
  driveBotTowards(...args: unknown[]): PlayerInputState;
}

type H = BotHarness<Internals>;

const STUB_INPUT: PlayerInputState = { seq: 0, moveX: 0.7, moveY: -1, aimAngle: 0, actions: 0 };

/**
 * ハーネスと BOT（10, 20）を用意する。
 * @param extra BOT の追加プロパティ
 * @returns ハーネスと BOT
 */
function setup(extra: Partial<PlayerEntity> = {}): { h: H; bot: PlayerEntity } {
  const h = createBotHarness<Internals>();
  const bot = addPlayer(h, 'bot', 10, 20, extra);
  return { h, bot };
}

/**
 * 経路キャッシュを作る。
 * @param waypoints ウェイポイント列
 * @param extra 上書き
 * @returns 経路キャッシュ
 */
function pathState(waypoints: PathPoint[], extra: Partial<PathState> = {}): PathState {
  return {
    targetId: 't',
    goalX: 0,
    goalY: 0,
    waypoints,
    waypointIndex: 0,
    repathTimer: 1,
    minCooldown: 0,
    inVehicle: true,
    ...extra,
  };
}

describe('BotAiController ミッション車両の確保: pickStickyMissionVehicle', () => {
  it('確保中の車両より 6m を超えて近い候補がなければ確保中の車両を維持する', () => {
    const { h, bot } = setup();
    const kept = addVehicle(h, 'k', 30, 20);
    addVehicle(h, 'n', 25, 20);
    h.internals.botSeekVehicleId.set('bot', 'k');
    expect(h.internals.pickStickyMissionVehicle(bot)).toBe(kept);
  });

  it('ちょうど 6m 近い候補があれば乗り換える', () => {
    const { h, bot } = setup();
    addVehicle(h, 'k', 30, 20);
    const nearer = addVehicle(h, 'n', 24, 20);
    h.internals.botSeekVehicleId.set('bot', 'k');
    expect(h.internals.pickStickyMissionVehicle(bot)).toBe(nearer);
    expect(h.internals.botSeekVehicleId.get('bot')).toBe('n');
  });

  it('確保中の車両は 48m ちょうどまで維持し、それより遠ければ手放す', () => {
    const { h, bot } = setup();
    const kept = addVehicle(h, 'k', 58, 20);
    h.internals.botSeekVehicleId.set('bot', 'k');
    expect(h.internals.pickStickyMissionVehicle(bot)).toBe(kept);
    kept.x = 59;
    expect(h.internals.pickStickyMissionVehicle(bot)).toBeNull();
    expect(h.internals.botSeekVehicleId.has('bot')).toBe(false);
  });

  it('確保中の車両を NPC が運転していても、奪取対象として維持する', () => {
    const { h, bot } = setup();
    const kept = addVehicle(h, 'k', 30, 20, { driverId: 'npc-driver' } as Partial<VehicleActor>);
    addVehicle(h, 'n', 25, 20);
    h.internals.botSeekVehicleId.set('bot', 'k');
    expect(h.internals.pickStickyMissionVehicle(bot)).toBe(kept);
  });
});

describe('BotAiController 車両運転: 既定値と最終目標フラグ', () => {
  it('切り返しを指定しなければ、前方が空いて後退状態もないときは後退しない', () => {
    const { h, bot } = setup();
    const v = addVehicle(h, 'v', 10, 20);
    expect(h.internals.updateVehicleReverseState(bot, v, 2.5, false, false, 0.1)).toBeNull();
    expect(h.internals.botVehicleReverse.has('bot')).toBe(false);
  });

  it('至近の体当たり対象を追うときは前方の壁があっても後退しない', () => {
    const { h, bot } = setup({ vehicleId: 'v' } as Partial<PlayerEntity>);
    addVehicle(h, 'v', 10, 20);
    h.world.blocked.push({ ...polar(10, 20, 0, 2.5), r: 0.85 });
    expect(botParts(h.ctrl).driveBotTowards(bot, 20, 20, false, 0.1, true).moveY).toBe(-1);
    expect(botParts(h.ctrl).driveBotTowards(bot, 20, 20, false, 0.1, false).moveY).toBe(1);
  });

  it('徒歩で背後の目標へ向けても切り返し判定をしない', () => {
    const { h, bot } = setup();
    expect(() => botParts(h.ctrl).driveBotTowards(bot, 0, 20, false, 0.1)).not.toThrow();
  });

  it('最終目標フラグは 1 回だけ取り出せ、未設定なら true', () => {
    const { h } = setup();
    h.internals.botFinalTargetFlag.set('bot', false);
    expect(h.internals.takeIsFinalWaypoint('bot')).toBe(false);
    expect(h.internals.takeIsFinalWaypoint('bot')).toBe(true);
  });
});

describe('BotAiController 車両ミッション: tryComputeVehicleMissionInput', () => {
  /**
   * 乗車中 BOT とミッション要約を用意する。
   * @param summary ミッション要約
   * @returns ハーネスと BOT
   */
  function missionSetup(summary: Record<string, unknown>): { h: H; bot: PlayerEntity } {
    const { h, bot } = setup({ vehicleId: 'v' } as Partial<PlayerEntity>);
    addVehicle(h, 'v', 10, 20);
    h.world.vehicleMissions = { getMissionSummaryForVehicle: vi.fn(() => summary) };
    h.internals.resolvePathWaypoint = vi.fn(() => ({ x: 1, y: 2 }));
    h.internals.driveBotTowards = vi.fn(() => STUB_INPUT);
    return { h, bot };
  }

  it('目的地がなければ何もしない', () => {
    const { h, bot } = missionSetup({ mode: 'taxi', phase: 'driving', hasDestination: false, destX: 0, destY: 0 });
    expect(h.internals.tryComputeVehicleMissionInput(bot, 50, 0.1)).toBeNull();
  });

  it('5m 以内に他プレイヤーがいれば中断し、5m を超えれば目的地へ向かう', () => {
    const { h, bot } = missionSetup({ mode: 'taxi', phase: 'driving', hasDestination: true, destX: 300, destY: 20 });
    expect(h.internals.tryComputeVehicleMissionInput(bot, 5, 0.1)).toBeNull();
    expect(h.internals.tryComputeVehicleMissionInput(bot, 5.5, 0.1)).not.toBeNull();
    expect(h.internals.resolvePathWaypoint).toHaveBeenCalledWith(bot, 'mission_v', 300, 20, 290, 0.1, 'v');
  });
});

describe('BotAiController 車両ミッション: applyMissionApproach', () => {
  it('配達の到着半径内では操舵を止めてブレーキし、低速なら降車を押して降車クールダウンを置く', () => {
    const { h, bot } = setup();
    const veh = addVehicle(h, 'v', 10, 20, { angle: Math.PI / 2, vx: 3, vy: 1.5 } as Partial<VehicleActor>);
    const out = h.internals.applyMissionApproach(bot, veh, 'delivery', 0, STUB_INPUT);
    expect(out).toMatchObject({ moveX: 0, moveY: 1, actions: InputAction.ENTER_EXIT });
    expect(h.internals.botVehicleExitCooldown.get('bot')).toBe(4);
  });

  it('前回降車を押していれば押し直さないが、降車クールダウンは置く', () => {
    const { h, bot } = setup({ lastEnterExitPressed: true } as Partial<PlayerEntity>);
    const veh = addVehicle(h, 'v', 10, 20, { angle: 0, vx: 1 } as Partial<VehicleActor>);
    expect(h.internals.applyMissionApproach(bot, veh, 'delivery', 0, STUB_INPUT).actions).toBe(0);
    expect(h.internals.botVehicleExitCooldown.get('bot')).toBe(4);
  });

  it('前進速度は車体の向きへの射影で、横向きの速度は含めない', () => {
    const { h, bot } = setup();
    const veh = addVehicle(h, 'v', 10, 20, { angle: Math.PI / 2, vx: 3 } as Partial<VehicleActor>);
    expect(h.internals.applyMissionApproach(bot, veh, 'delivery', 0, STUB_INPUT).moveY).toBe(0);
  });

  it('停車保持中は切り返し中でもブレーキ入力を優先する', () => {
    const { h, bot } = setup();
    const veh = addVehicle(h, 'v', 10, 20);
    const reversing = { ...STUB_INPUT, moveY: 1 };
    expect(h.internals.applyMissionApproach(bot, veh, 'delivery', 0, reversing).moveY).toBe(0);
  });

  it('接近中（停車保持なし）は切り返しの後退を維持し、前進中は減速入力で上書きする', () => {
    const { h, bot } = setup();
    const veh = addVehicle(h, 'v', 10, 20);
    const dist = missionArrivalRadius('taxi') + 10;
    const cmd = computeMissionApproach('taxi', dist, 0);
    expect(cmd?.hold).toBe(false);
    const reversing = { ...STUB_INPUT, moveY: 1 };
    expect(h.internals.applyMissionApproach(bot, veh, 'taxi', dist, reversing)).toMatchObject({ moveY: 1, moveX: 0.7 });
    const coasting = { ...STUB_INPUT, moveY: 0 };
    expect(h.internals.applyMissionApproach(bot, veh, 'taxi', dist, coasting).moveY).toBe(cmd?.moveY);
    expect(h.internals.botVehicleExitCooldown.has('bot')).toBe(false);
  });
});

describe('BotAiController 強制降車: shouldForceExitCurrentVehicle / clearVehicleStuckTracking', () => {
  it('素手の体当たり中でもミッション中に停滞したら降車し、車両を再搭乗禁止にする', () => {
    const { h, bot } = setup({ vehicleId: 'v', botVehiclePhase: 'ram' } as Partial<PlayerEntity>);
    addVehicle(h, 'v', 10, 20, { maxHp: 100, hp: 100 } as Partial<VehicleActor>);
    h.world.vehicleMissions = {
      getMissionSummaryForVehicle: vi.fn(() => ({
        mode: 'taxi',
        phase: 'driving',
        hasDestination: true,
        destX: 300,
        destY: 20,
      })),
    };
    h.internals.isVehicleStuckOrNoMissionProgress = vi.fn(() => true);
    h.internals.botMissionProgress.set('bot', {});
    expect(h.internals.shouldForceExitCurrentVehicle(bot, false, 0.1)).toBe(true);
    expect(h.internals.botStuckVehicleBlacklist.get('v')).toBe(20);
    expect(h.internals.botMissionProgress.has('bot')).toBe(false);
  });

  it('素手でもミッションなし・体当たり以外のフェーズなら停滞判定で降車する', () => {
    const { h, bot } = setup({ vehicleId: 'v', botVehiclePhase: 'exit_attack' } as Partial<PlayerEntity>);
    addVehicle(h, 'v', 10, 20, { maxHp: 100, hp: 100 } as Partial<VehicleActor>);
    h.internals.isVehicleStuckOrNoMissionProgress = vi.fn(() => true);
    expect(h.internals.shouldForceExitCurrentVehicle(bot, false, 0.1)).toBe(true);
    bot.botVehiclePhase = 'ram';
    expect(h.internals.shouldForceExitCurrentVehicle(bot, false, 0.1)).toBe(false);
  });

  it('停滞トラッカーをまとめて消す', () => {
    const { h } = setup();
    h.internals.botVehicleProgress.set('bot', { x: 0, y: 0, timer: 0 });
    h.internals.botVehicleStuck.set('bot', { x: 0, y: 0, timer: 0 });
    h.internals.botMissionProgress.set('bot', {});
    h.internals.clearVehicleStuckTracking('bot');
    expect(h.internals.botVehicleProgress.has('bot')).toBe(false);
    expect(h.internals.botVehicleStuck.has('bot')).toBe(false);
    expect(h.internals.botMissionProgress.has('bot')).toBe(false);
  });
});

describe('BotAiController 戦闘降車: shouldExitVehicleForCombat', () => {
  it('武装時に徒歩の相手への経路が途切れていれば降車する（25m ちょうどまで途中打ち切りも判定）', () => {
    const { h, bot } = setup({ vehicleId: 'v', botVehiclePhase: 'ram' } as Partial<PlayerEntity>);
    const target = addPlayer(h, 't', 35, 20);
    h.internals.pathCache.set('bot', pathState([{ x: 30, y: 20 }]));
    expect(h.internals.shouldExitVehicleForCombat(bot, target, 25, true)).toBe(true);
    expect(h.internals.shouldExitVehicleForCombat(bot, target, 25.5, true)).toBe(false);
    expect(h.internals.shouldExitVehicleForCombat(bot, target, 25, false)).toBe(false);
  });

  it('相手が乗車中なら経路が途切れていても降車しない', () => {
    const { h, bot } = setup({ vehicleId: 'v', botVehiclePhase: 'ram' } as Partial<PlayerEntity>);
    const target = addPlayer(h, 't', 35, 20, { vehicleId: 'tv' } as Partial<PlayerEntity>);
    h.internals.pathCache.set('bot', pathState([]));
    expect(h.internals.shouldExitVehicleForCombat(bot, target, 10, true)).toBe(false);
  });

  it.each([
    [3, 1, true],
    [2, 1, false],
    [0, 3, true],
    [3, 0, true],
    [1, 0, false],
  ])('降車攻撃フェーズでは高低差 2m 以上なら 20m 以内で降車する（相手 z=%i, 自分 z=%i → %s）', (tz, bz, expected) => {
    const { h, bot } = setup({ vehicleId: 'v', botVehiclePhase: 'exit_attack', z: bz } as Partial<PlayerEntity>);
    const target = addPlayer(h, 't', 28, 20, { z: tz } as Partial<PlayerEntity>);
    expect(h.internals.shouldExitVehicleForCombat(bot, target, 18, true)).toBe(expected);
  });
});

describe('BotAiController 経路到達不能: isCachedPathUnreachable', () => {
  it('キャッシュなしは到達可能、空の経路は（期待値を指定しなければ）到達不能', () => {
    const { h } = setup();
    expect(h.internals.isCachedPathUnreachable('bot')).toBe(false);
    h.internals.pathCache.set('bot', pathState([]));
    expect(h.internals.isCachedPathUnreachable('bot')).toBe(true);
  });

  it('目標 ID・乗車状態が期待と違うキャッシュは無視する', () => {
    const { h } = setup();
    h.internals.pathCache.set('bot', pathState([]));
    expect(h.internals.isCachedPathUnreachable('bot', 0, 0, false, 'other')).toBe(false);
    expect(h.internals.isCachedPathUnreachable('bot', 0, 0, false, 't', false)).toBe(false);
    expect(h.internals.isCachedPathUnreachable('bot', 0, 0, false, 't', true)).toBe(true);
  });

  it('途中打ち切りの判定は指定時だけ行い、末尾が目標から 3m を超えて手前なら到達不能', () => {
    const { h } = setup();
    h.internals.pathCache.set('bot', pathState([{ x: 30, y: 20 }]));
    expect(h.internals.isCachedPathUnreachable('bot', 33.5, 20)).toBe(false);
    expect(h.internals.isCachedPathUnreachable('bot', 33, 20, true)).toBe(false);
    expect(h.internals.isCachedPathUnreachable('bot', 33.5, 20, true)).toBe(true);
  });
});

describe('BotAiController 車両停滞: updateVehicleStuckCheck / updateVehicleProgressWindow', () => {
  it('往復ループを検知したら進展・停滞トラッカーを消して true', () => {
    const { h, bot } = setup();
    h.internals.botVehicleLoop.set('bot', {
      windowStartX: 10,
      windowStartY: 20,
      windowTimer: 7.5,
      windowTravel: 30,
      prevX: 10,
      prevY: 20,
    });
    h.internals.botVehicleProgress.set('bot', { x: 10, y: 20, timer: 0 });
    h.internals.botVehicleStuck.set('bot', { x: 10, y: 20, timer: 0 });
    expect(h.internals.updateVehicleStuckCheck(bot, 0.5)).toBe(true);
    expect(h.internals.botVehicleProgress.has('bot')).toBe(false);
    expect(h.internals.botVehicleStuck.has('bot')).toBe(false);
  });

  it('低進展ウィンドウを超えたら停滞トラッカーを消して true', () => {
    const { h, bot } = setup();
    h.internals.botVehicleProgress.set('bot', { x: 10, y: 20, timer: 2.5 });
    h.internals.botVehicleStuck.set('bot', { x: 10, y: 20, timer: 0 });
    expect(h.internals.updateVehicleStuckCheck(bot, 0.25)).toBe(true);
    expect(h.internals.botVehicleStuck.has('bot')).toBe(false);
  });

  it('ミッション中は単一点停滞の猶予を 2.8 秒に延ばす', () => {
    const { h, bot } = setup();
    h.internals.updateVehicleStuckCheck(bot, 0, true);
    expect(h.internals.updateVehicleStuckCheck(bot, 1.5, true)).toBe(false);
    expect(h.internals.updateVehicleStuckCheck(bot, 1.5, true)).toBe(true);
  });

  it('1.5m ちょうど動けば進展とみなしてアンカーを移す', () => {
    const { h, bot } = setup();
    h.internals.botVehicleProgress.set('bot', { x: 10, y: 18.5, timer: 2 });
    expect(h.internals.updateVehicleProgressWindow(bot, 0.1, false)).toBe(false);
    expect(h.internals.botVehicleProgress.get('bot')).toEqual({ x: 10, y: 20, timer: 0 });
    h.internals.botVehicleProgress.set('bot', { x: 10, y: 19, timer: 2 });
    h.internals.updateVehicleProgressWindow(bot, 0.5, false);
    expect(h.internals.botVehicleProgress.get('bot')?.timer).toBe(2.5);
  });

  it('ミッション中は 5 秒ちょうどで低進展とみなす', () => {
    const { h, bot } = setup();
    h.internals.botVehicleProgress.set('bot', { x: 10, y: 20, timer: 4.5 });
    expect(h.internals.updateVehicleProgressWindow(bot, 0.5, true)).toBe(true);
    expect(h.internals.botVehicleProgress.get('bot')?.timer).toBe(0);
  });
});

describe('BotAiController 前方車両・旋回円', () => {
  it('斜め方向でも進行方向への射影で前方車両を判定する', () => {
    const { h, bot } = setup();
    const a = Math.PI / 4;
    const v = addVehicle(h, 'v', ...(Object.values(polar(10, 20, a, 2)) as [number, number]));
    expect(h.internals.findBlockingVehicleAhead(bot, a)).toBe(v);
  });

  it('車速（vx・vy の両方）で旋回半径を決めて旋回円の内側を判定する', () => {
    const { h } = setup();
    expect(
      h.internals.isWaypointInTurningCircle({ x: 0, y: 0, angle: 0, vx: 10 } as VehicleActor, { x: 0, y: 8 }),
    ).toBe(true);
    expect(
      h.internals.isWaypointInTurningCircle({ x: 0, y: 0, angle: 0, vy: 10 } as VehicleActor, { x: 0, y: 8 }),
    ).toBe(true);
    expect(h.internals.isWaypointInTurningCircle({ x: 0, y: 0, angle: 0 } as VehicleActor, { x: 0, y: 8 })).toBe(false);
  });
});

describe('BotAiController 車線経路: pickLaneRoutePursuitPoint（最終点の到達）', () => {
  it('最終区間の手前にいるときは最終点が近くても目標へ切り替えない', () => {
    const { h, bot } = setup();
    bot.x = 29.5;
    const cache = pathState([
      { x: 10, y: 20 },
      { x: 30, y: 20 },
      { x: 31, y: 20 },
    ]);
    const pt = h.internals.pickLaneRoutePursuitPoint(bot, cache, 0, 2.6, 77, 88);
    expect(pt).not.toEqual({ x: 77, y: 88 });
    expect(cache.waypointIndex).toBe(1);
  });

  it('最終点まで到達距離ちょうどなら目標へ切り替える', () => {
    const { h, bot } = setup();
    bot.x = 28.75;
    const cache = pathState([
      { x: 10, y: 20 },
      { x: 30, y: 20 },
    ]);
    cache.waypointIndex = 1;
    expect(h.internals.pickLaneRoutePursuitPoint(bot, cache, 0, 1.25, 77, 88)).toEqual({ x: 77, y: 88 });
  });
});

describe('BotAiController 経路キャッシュの有効距離: resolvePathWaypoint', () => {
  it('徒歩では目標までの距離を 60m に切り詰めて移動許容量を決める', () => {
    const { h, bot } = setup();
    // 目標 500m 先 → 有効目標は 58m 地点、許容量は max(2.5, 60 × 0.15) = 9m
    const eff = { x: 10 + 300 * (58 / 500), y: 20 + 400 * (58 / 500) };
    h.internals.pathCache.set(
      'bot',
      pathState([{ x: 50, y: 50 }], { targetId: 'g', goalX: eff.x + 10, goalY: eff.y, inVehicle: false }),
    );
    h.internals.resolvePathWaypoint(bot, 'g', 310, 420, 500, 0);
    expect(h.findPath).toHaveBeenCalledTimes(1);
  });

  it('乗車中で車線ネットワークがあれば実距離で移動許容量を決める', () => {
    const { h, bot } = setup({ vehicleId: 'v' } as Partial<PlayerEntity>);
    addVehicle(h, 'v', 10, 20);
    h.world.laneNetwork = {};
    // 目標 100m 先 → 許容量は 100 × 0.15 = 15m なので 10m のずれではキャッシュを使い続ける
    h.internals.pathCache.set('bot', pathState([{ x: 50, y: 50 }], { targetId: 'g', goalX: 120, goalY: 20 }));
    h.internals.resolvePathWaypoint(bot, 'g', 110, 20, 100, 0);
    expect(h.findPath).not.toHaveBeenCalled();
  });
});
