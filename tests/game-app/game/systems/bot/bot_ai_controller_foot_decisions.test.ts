import { describe, expect, it, vi } from 'vitest';
import { FLEE_RULES } from '../../../../../src/game-app/game/systems/bot/BotGoalStack';
import type { PathPoint } from '../../../../../src/game-app/game/systems/bot/BotPathfinder';
import type { PlayerEntity, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction, type PlayerInputState } from '../../../../../src/game-app/input/InputManager';
import { TileType } from '../../../../../src/map/MapTypes';
import { addPlayer, addVehicle, type BotHarness, createBotHarness, near, polar } from '../../../../helpers/game/botAiHarness';

/** 対戦相手と距離。 */
interface Opponent {
  player: PlayerEntity;
  dist: number;
}

/** 徒歩・武装時の判断の非公開メンバーへテストからアクセスするための型。 */
interface Internals {
  pathCache: Map<string, unknown>;
  botAvoidHold: Map<string, { timer: number; angle: number }>;
  botAvoidSide: Map<string, 1 | -1>;
  botAvoidSideLock: Map<string, number>;
  botVehicleExitCooldown: Map<string, number>;
  botFireHoldTimer: Map<string, number>;
  botVehicleStuck: Map<string, unknown>;
  botVehicleProgress: Map<string, unknown>;
  botVehicleLoop: Map<string, unknown>;
  botVehicleReverse: Map<string, unknown>;
  botVehicleReverseEscalation: Map<string, unknown>;
  botLastSteerError: Map<string, unknown>;
  botMissionProgress: Map<string, unknown>;
  scoreStrategist: { resolve: (...args: unknown[]) => unknown };
  findRoadPointAtRadius(bot: PlayerEntity, radius: number, getTile: (x: number, y: number) => number): PathPoint | null;
  findNearestRoadPoint(bot: PlayerEntity): PathPoint | null;
  hasClearShotLine(...args: unknown[]): boolean;
  buildRoadEscapeInput(bot: PlayerEntity, gx: number, gy: number, dt: number, allowShort?: boolean): PlayerInputState;
  buildPathSprintInput(...args: unknown[]): PlayerInputState;
  computeRoamInput(bot: PlayerEntity, dt: number): PlayerInputState;
  getOrCreateRoamGoal(bot: PlayerEntity): PathPoint;
  consumeAvoidHold(botId: string, rawAngle: number, dt: number): number;
  steerAroundBuilding(bot: PlayerEntity, rawAngle: number, dt: number): number;
  computeFleeOnFootInput(bot: PlayerEntity, attacker: PlayerEntity, dt: number): PlayerInputState;
  buildSprintAwayInput(...args: unknown[]): PlayerInputState;
  computeUnarmedBotInput(bot: PlayerEntity, others: Opponent[], dt: number): PlayerInputState;
  findNearestAvailableVehicle(...args: unknown[]): VehicleActor | null;
  buildEnterVehicleInput(...args: unknown[]): PlayerInputState;
  resolveReachableFootTarget(
    bot: PlayerEntity,
    current: PlayerEntity,
    others: Opponent[],
    dt: number,
    pinned?: boolean,
  ): { target: PlayerEntity; moveTarget: PathPoint };
  tryComputeArmedPriorityInput(
    bot: PlayerEntity,
    slot: { id: string; ammo: number },
    nearest: Opponent,
    dt: number,
  ): PlayerInputState | null;
  tryComputePoliceThreatInput(...args: unknown[]): PlayerInputState | null;
  trySeekHealthPickupInput(...args: unknown[]): PlayerInputState | null;
  trySeekUpgradeWeaponInput(...args: unknown[]): PlayerInputState | null;
  computeIdleArmedBotInput(bot: PlayerEntity, slot: { id: string; ammo: number }, dt: number): PlayerInputState;
  pickStickyMissionVehicle(...args: unknown[]): VehicleActor | null;
  tryComputeArmedPreludeInput(
    bot: PlayerEntity,
    strategy: { kind: string; targetId?: string },
    slot: { id: string; ammo: number },
    nearest: Opponent,
    dt: number,
  ): PlayerInputState | null;
  tryComputeMissionVehicleSeekInputUnlessHunting(...args: unknown[]): PlayerInputState | null;
  computeArmedBotInput(bot: PlayerEntity, others: Opponent[], dt: number): PlayerInputState;
  selectBotTarget(bot: PlayerEntity, others: Opponent[], dt: number, pinned?: boolean): PlayerEntity;
  tryEnterChaseVehicleInput(...args: unknown[]): PlayerInputState | null;
  buildArmedMoveInput(...args: unknown[]): PlayerInputState;
  buildAimMoveInput(bot: PlayerEntity, dist: number, targetAngle: number, extra: number, dt?: number): PlayerInputState;
  tryUpdateLongStuckEscape(...args: unknown[]): PlayerInputState | null;
  resolvePathWaypoint(...args: unknown[]): PathPoint;
  buildFootMoveInput(...args: unknown[]): PlayerInputState;
  updateStuckRecovery(...args: unknown[]): number | null;
}

type H = BotHarness<Internals>;

const STUB_INPUT: PlayerInputState = { seq: 0, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 };
const OTHER_INPUT: PlayerInputState = { seq: 0, moveX: 1, moveY: 0, aimAngle: 0, actions: 0 };

/**
 * ハーネスと BOT（10, 20）を用意する。
 * @param extra BOT の追加プロパティ
 * @param preset 操作プリセット
 * @returns ハーネスと BOT
 */
function setup(extra: Partial<PlayerEntity> = {}, preset: 'type1' | 'casual' = 'casual'): { h: H; bot: PlayerEntity } {
  const h = createBotHarness<Internals>({ preset });
  const bot = addPlayer(h, 'bot', 10, 20, { wantedLevel: 0, hp: 100, ...extra } as Partial<PlayerEntity>);
  return { h, bot };
}

describe('BotAiController 道路探索: findRoadPointAtRadius / findNearestRoadPoint', () => {
  /**
   * 指定方向（16 分割のインデックス）だけを道路とするタイル関数を返す。
   * @param bot BOT
   * @param radius 探索半径
   * @param dirs 道路にする方向
   * @returns タイル種別関数
   */
  function roadAt(bot: PlayerEntity, radius: number, dirs: number[]): (x: number, y: number) => number {
    const pts = dirs.map((i) => polar(bot.x, bot.y, (i * Math.PI * 2) / 16, radius));
    return (x, y) => (pts.some((p) => near(p.x, x) && near(p.y, y)) ? TileType.ROAD : TileType.SIDEWALK);
  }

  it('射線の通る最初の道路点を返す', () => {
    const { h, bot } = setup();
    const blockedPt = polar(10, 20, 0, 6);
    h.internals.hasClearShotLine = vi.fn(
      (...a: unknown[]) => !(near(a[2] as number, blockedPt.x) && near(a[3] as number, blockedPt.y)),
    );
    const pt = h.internals.findRoadPointAtRadius(bot, 6, roadAt(bot, 6, [0, 4]));
    expect(pt?.x).toBeCloseTo(10, 9);
    expect(pt?.y).toBeCloseTo(26, 9);
  });

  it('射線の通る道路点がなければ最初に見つけた道路点を返す', () => {
    const { h, bot } = setup();
    h.internals.hasClearShotLine = vi.fn(() => false);
    const pt = h.internals.findRoadPointAtRadius(bot, 6, roadAt(bot, 6, [0, 4]));
    expect(pt?.x).toBeCloseTo(16, 9);
    expect(pt?.y).toBeCloseTo(20, 9);
  });

  it('方向は角度の小さい順（+Y 側が先）に調べる', () => {
    const { h, bot } = setup();
    h.internals.hasClearShotLine = vi.fn(() => true);
    const pt = h.internals.findRoadPointAtRadius(bot, 6, roadAt(bot, 6, [2, 14]));
    expect(pt?.y).toBeGreaterThan(20);
  });

  it('道路点がなければ null、タイル取得がなければ探索しない', () => {
    const { h, bot } = setup();
    expect(h.internals.findRoadPointAtRadius(bot, 6, () => TileType.SIDEWALK)).toBeNull();
    expect(h.internals.findNearestRoadPoint(bot)).toBeNull();
  });
});

describe('BotAiController 道路復帰: buildRoadEscapeInput / buildPathSprintInput / computeRoamInput', () => {
  it('短期スタック脱出を許さないときは経路の次点へ脱出角なしでスプリントする', () => {
    const { h, bot } = setup();
    const resolve = vi.fn(() => ({ x: 13, y: 24 }));
    const foot = vi.fn(() => STUB_INPUT);
    h.internals.resolvePathWaypoint = resolve;
    h.internals.buildFootMoveInput = foot;
    h.internals.buildRoadEscapeInput(bot, 40, 60, 0.1, false);
    expect(resolve).toHaveBeenCalledWith(bot, 'road_escape', 40, 60, 50, 0.1);
    const a = Math.atan2(4, 3);
    expect(foot).toHaveBeenCalledWith(bot, a, a, InputAction.SPRINT, true, false, 0.1);
  });

  it('既定では停滞脱出付きのスプリント移動を使う', () => {
    const { h, bot } = setup();
    const sprint = vi.fn(() => STUB_INPUT);
    h.internals.buildPathSprintInput = sprint;
    h.internals.buildRoadEscapeInput(bot, 40, 60, 0.1);
    expect(sprint).toHaveBeenCalledWith(bot, 'road_escape', 40, 60, 0.1);
  });

  it('スプリント移動は目標までの距離で経路を解決し、移動ありとして停滞判定する', () => {
    const { h, bot } = setup();
    const resolve = vi.fn(() => ({ x: 13, y: 24 }));
    const recovery = vi.fn(() => null);
    h.internals.resolvePathWaypoint = resolve;
    h.internals.updateStuckRecovery = recovery;
    h.internals.buildPathSprintInput(bot, 'x', 40, 60, 0.1);
    expect(resolve).toHaveBeenCalledWith(bot, 'x', 40, 60, 50, 0.1);
    expect(recovery).toHaveBeenCalledWith(bot, 0.1, true, Math.atan2(4, 3));
  });

  it('巡回は巡回目標へ roam としてスプリントする', () => {
    const { h, bot } = setup();
    h.internals.getOrCreateRoamGoal = vi.fn(() => ({ x: 40, y: 60 }));
    const sprint = vi.fn(() => STUB_INPUT);
    h.internals.buildPathSprintInput = sprint;
    h.internals.computeRoamInput(bot, 0.1);
    expect(sprint).toHaveBeenCalledWith(bot, 'roam', 40, 60, 0.1);
  });
});

describe('BotAiController 回避: consumeAvoidHold / steerAroundBuilding', () => {
  it('保持時間を減らし、使い切ったら保持を消して本来の角度へ戻す', () => {
    const { h } = setup();
    h.internals.botAvoidHold.set('bot', { timer: 0.3, angle: 1.2 });
    expect(h.internals.consumeAvoidHold('bot', 0, 0.1)).toBe(1.2);
    expect(h.internals.botAvoidHold.get('bot')?.timer).toBeCloseTo(0.2, 9);
    h.internals.botAvoidHold.set('bot', { timer: 0.25, angle: 1.2 });
    expect(h.internals.consumeAvoidHold('bot', 0.5, 0.25)).toBe(0.5);
    expect(h.internals.botAvoidHold.has('bot')).toBe(false);
  });

  it('回避側ロック中は優先側の候補を先に試す', () => {
    const { h, bot } = setup();
    h.world.blocked.push({ ...polar(10, 20, 0, 0.85), r: 0.5 });
    h.world.blocked.push({ ...polar(10, 20, 0.42 * Math.PI, 1.3), r: 0.45 });
    h.internals.botAvoidSideLock.set('bot', 1);
    expect(h.internals.steerAroundBuilding(bot, 0, 0)).toBeCloseTo(0.65 * Math.PI, 12);
    h.internals.botAvoidSideLock.set('bot', 0);
    h.internals.botAvoidSide.set('bot', 1);
    h.internals.botAvoidHold.delete('bot');
    expect(h.internals.steerAroundBuilding(bot, 0, 0)).toBeCloseTo(-0.42 * Math.PI, 12);
  });
});

describe('BotAiController 逃走: computeFleeOnFootInput / buildSprintAwayInput / computeUnarmedBotInput', () => {
  it('攻撃者から逃げるときは NPC 運転車も含めて逃げ込める車両を探し、なければ反対方向へ走る', () => {
    const { h, bot } = setup();
    const attacker = addPlayer(h, 'a', 13, 24);
    const search = vi.fn(() => null);
    const sprint = vi.fn(() => STUB_INPUT);
    h.internals.findNearestAvailableVehicle = search;
    h.internals.buildSprintAwayInput = sprint;
    h.internals.computeFleeOnFootInput(bot, attacker, 0.1);
    expect(search).toHaveBeenCalledWith(10, 20, FLEE_RULES.vehicleSearchDist, true, undefined);
    expect(sprint).toHaveBeenCalledWith(bot, Math.atan2(-4, -3), 0.1);
  });

  it('逃げる向きへ移動ありとして停滞判定する', () => {
    const { h, bot } = setup();
    const recovery = vi.fn(() => null);
    h.internals.updateStuckRecovery = recovery;
    h.internals.buildSprintAwayInput(bot, 0.7, 0.1);
    expect(recovery).toHaveBeenCalledWith(bot, 0.1, true, 0.7);
  });

  it('素手で 12m 以内に相手がいれば 8m 以内の空車（NPC 運転車を除く）を探す', () => {
    const { h, bot } = setup();
    h.internals.scoreStrategist = { resolve: vi.fn(() => ({ kind: 'mission' })) };
    const search = vi.fn(() => null);
    h.internals.findNearestAvailableVehicle = search;
    const threat = addPlayer(h, 't', 20, 20);
    h.internals.computeUnarmedBotInput(bot, [{ player: threat, dist: 10 }], 0.1);
    expect(search).toHaveBeenCalledWith(10, 20, 8, false, undefined);
  });
});

describe('BotAiController 到達可能な相手: resolveReachableFootTarget', () => {
  /**
   * 現在の相手への経路を到達不能にし、経路解決をスタブ化する。
   * @param h ハーネス
   * @param current 現在の相手
   * @returns 経路解決スパイ
   */
  function unreachable(h: H, current: PlayerEntity): ReturnType<typeof vi.fn> {
    h.internals.pathCache.set('bot', { targetId: current.id, inVehicle: false, waypoints: [], goalX: 0, goalY: 0 });
    const resolve = vi.fn(() => ({ x: 1, y: 2 }));
    h.internals.resolvePathWaypoint = resolve;
    return resolve;
  }

  it('現在の相手までの距離で経路を解決する', () => {
    const { h, bot } = setup();
    const current = addPlayer(h, 'c', 13, 24);
    const resolve = vi.fn(() => ({ x: 1, y: 2 }));
    h.internals.resolvePathWaypoint = resolve;
    h.internals.resolveReachableFootTarget(bot, current, [], 0.1);
    expect(resolve).toHaveBeenCalledWith(bot, 'c', 13, 24, 5, 0.1, null);
  });

  it('到達不能なら（既定では固定せず）別の相手へ切り替え、経路キャッシュを消す', () => {
    const { h, bot } = setup();
    const current = addPlayer(h, 'c', 13, 24);
    const other = addPlayer(h, 'o', 30, 20);
    const resolve = unreachable(h, current);
    const others = [
      { player: current, dist: 5 },
      { player: other, dist: 20 },
    ];
    const res = h.internals.resolveReachableFootTarget(bot, current, others, 0.1);
    expect(res.target).toBe(other);
    expect([bot.botTargetId, bot.botTargetTimer]).toEqual(['o', 4]);
    expect(h.internals.pathCache.has('bot')).toBe(false);
    expect(resolve).toHaveBeenLastCalledWith(bot, 'o', 30, 20, 20, 0.1, null);
  });

  it('候補が 1 人だけなら（現在の相手でなくても）切り替えない', () => {
    const { h, bot } = setup();
    const current = addPlayer(h, 'c', 13, 24);
    const other = addPlayer(h, 'o', 30, 20);
    unreachable(h, current);
    expect(h.internals.resolveReachableFootTarget(bot, current, [{ player: other, dist: 20 }], 0.1).target).toBe(
      current,
    );
  });
});

describe('BotAiController 武装時の優先行動: tryComputeArmedPriorityInput / computeIdleArmedBotInput', () => {
  const smg = { id: 'smg', ammo: 30 };

  it('逃走優先で警察対応がなければ回復探索へ進む', () => {
    const { h, bot } = setup({ wantedLevel: 1 } as Partial<PlayerEntity>);
    h.internals.tryComputePoliceThreatInput = vi.fn(() => null);
    h.internals.trySeekHealthPickupInput = vi.fn(() => OTHER_INPUT);
    const far = addPlayer(h, 't', 40, 20);
    expect(h.internals.tryComputeArmedPriorityInput(bot, smg, { player: far, dist: 30 }, 0.1)).toBe(OTHER_INPUT);
  });

  it('12m ちょうど以内で射線の通る相手がいれば優先行動をせず戦う', () => {
    const { h, bot } = setup();
    h.internals.trySeekHealthPickupInput = vi.fn(() => OTHER_INPUT);
    const close = addPlayer(h, 't', 22, 20);
    expect(h.internals.tryComputeArmedPriorityInput(bot, smg, { player: close, dist: 12 }, 0.1)).toBeNull();
  });

  /**
   * 相手不在時の優先行動をすべて不要にする。
   * @param h ハーネス
   * @returns 乗車入力・巡回入力のスパイ
   */
  function idleStubs(h: H): { enter: ReturnType<typeof vi.fn>; roam: ReturnType<typeof vi.fn> } {
    h.internals.tryComputePoliceThreatInput = vi.fn(() => null);
    h.internals.trySeekHealthPickupInput = vi.fn(() => null);
    h.internals.trySeekUpgradeWeaponInput = vi.fn(() => null);
    h.internals.pickStickyMissionVehicle = vi.fn(() => ({ id: 'car' }) as VehicleActor);
    const enter = vi.fn(() => OTHER_INPUT);
    const roam = vi.fn(() => STUB_INPUT);
    h.internals.buildEnterVehicleInput = enter;
    h.internals.computeRoamInput = roam;
    return { enter, roam };
  }

  it('相手不在で降車クールダウンがなければミッション車両を確保しに行く', () => {
    const { h, bot } = setup();
    const { enter } = idleStubs(h);
    h.internals.botVehicleExitCooldown.set('bot', 0);
    expect(h.internals.computeIdleArmedBotInput(bot, smg, 0.1)).toBe(OTHER_INPUT);
    expect(enter).toHaveBeenCalled();
  });

  it('降車クールダウン中は車両を確保せず巡回する', () => {
    const { h, bot } = setup();
    const { enter } = idleStubs(h);
    h.internals.botVehicleExitCooldown.set('bot', 0.5);
    expect(h.internals.computeIdleArmedBotInput(bot, smg, 0.1)).toBe(STUB_INPUT);
    expect(enter).not.toHaveBeenCalled();
  });

  it('反撃中は優先行動をせずミッション車両の判断へ進む', () => {
    const { h, bot } = setup();
    const priority = vi.fn(() => OTHER_INPUT);
    h.internals.tryComputeArmedPriorityInput = priority;
    h.internals.tryComputeMissionVehicleSeekInputUnlessHunting = vi.fn(() => null);
    const t = addPlayer(h, 't', 30, 20);
    expect(
      h.internals.tryComputeArmedPreludeInput(
        bot,
        { kind: 'retaliate', targetId: 't' },
        smg,
        { player: t, dist: 20 },
        0.1,
      ),
    ).toBeNull();
    expect(priority).not.toHaveBeenCalled();
  });
});

describe('BotAiController 武装交戦: computeArmedBotInput', () => {
  /**
   * 武装 BOT と相手、射撃判断までの下位処理のスタブを用意する。
   * @param weapon 武器 ID
   * @param tx 相手 X
   * @param ty 相手 Y
   * @returns ハーネス・BOT・相手・各スパイ
   */
  function combat(weapon: string, tx: number, ty: number) {
    const { h, bot } = setup({ weapons: [{ id: weapon, ammo: 10 }], activeWeaponIndex: 0 } as Partial<PlayerEntity>);
    const target = addPlayer(h, 't', tx, ty);
    h.internals.scoreStrategist = { resolve: vi.fn(() => ({ kind: 'hunt', targetId: 't' })) };
    h.internals.tryComputeArmedPreludeInput = vi.fn(() => null);
    h.internals.selectBotTarget = vi.fn(() => target);
    const chase = vi.fn(() => null);
    h.internals.tryEnterChaseVehicleInput = chase;
    h.internals.resolveReachableFootTarget = vi.fn(() => ({ target, moveTarget: { x: tx, y: ty } }));
    const shot = vi.fn(() => true);
    h.internals.hasClearShotLine = shot;
    const move = vi.fn((..._args: unknown[]) => STUB_INPUT);
    h.internals.buildArmedMoveInput = move;
    const others = [{ player: target, dist: Math.hypot(tx - 10, ty - 20) }];
    return { h, bot, target, chase, shot, move, others };
  }

  it('狩りの相手を固定し、相手との距離で追跡車両を判断する', () => {
    const { h, bot, target, chase, others } = combat('smg', 13, 24);
    h.internals.computeArmedBotInput(bot, others, 0.1);
    expect(bot.botTargetId).toBe('t');
    expect(chase).toHaveBeenCalledWith(bot, target, 5, 0.1);
  });

  it('爆発物は太い射線で判定し、照準方向 7.5m（相手が遠ければ 7.5m で打ち切り）の先まで空いているか確かめる', () => {
    const { h, bot, shot, others } = combat('rocket', 19, 32);
    h.internals.computeArmedBotInput(bot, others, 0.1);
    expect(shot.mock.calls[0]).toEqual([10, 20, 19, 32, 0, 0.55]);
    const lead = shot.mock.calls[1] as number[];
    expect(Math.hypot(lead[2] - 10, lead[3] - 20)).toBeCloseTo(7.5, 9);
  });

  it('通常武器は細い射線で判定する', () => {
    const { h, bot, shot, others } = combat('smg', 19, 32);
    h.internals.computeArmedBotInput(bot, others, 0.1);
    expect(shot.mock.calls[0]).toEqual([10, 20, 19, 32, 0, 0.2]);
  });

  it('爆発物は 7.5m ちょうどなら撃つ', () => {
    const { h, bot, move, others } = combat('rocket', 17.5, 20);
    h.internals.computeArmedBotInput(bot, others, 0.1);
    expect(move.mock.calls[0][6]).toBe(true);
  });

  it('爆発物が近すぎるときは射撃保持中でも撃たない', () => {
    const { h, bot, move, others } = combat('rocket', 15, 20);
    h.internals.botFireHoldTimer.set('bot', 0.2);
    h.internals.computeArmedBotInput(bot, others, 0.1);
    expect(move.mock.calls[0][6]).toBe(false);
  });
});

describe('BotAiController ターゲット選択: selectBotTarget', () => {
  it('ロック中の相手より 6m を超えて近く 16m ちょうど以内で射線の通る相手へ切り替える', () => {
    const { h, bot } = setup({ botTargetId: 'far', botTargetTimer: 3 } as Partial<PlayerEntity>);
    addPlayer(h, 'far', 10, 43);
    const nearP = addPlayer(h, 'near', 26, 20);
    expect(h.internals.selectBotTarget(bot, [{ player: nearP, dist: 16 }], 0.1)).toBe(nearP);
  });

  it('16m を超える相手や、6m 以上近くない相手には切り替えない', () => {
    const { h, bot } = setup({ botTargetId: 'far', botTargetTimer: 3 } as Partial<PlayerEntity>);
    const far = addPlayer(h, 'far', 10, 44);
    const nearP = addPlayer(h, 'near', 27, 20);
    expect(h.internals.selectBotTarget(bot, [{ player: nearP, dist: 17 }], 0.1)).toBe(far);
    const mid = addPlayer(h, 'mid', 10, 40);
    bot.botTargetId = 'mid';
    expect(h.internals.selectBotTarget(bot, [{ player: nearP, dist: 14 }], 0.1)).toBe(mid);
  });
});

describe('BotAiController 徒歩入力の既定値・後片付け', () => {
  it('照準入力の経過時間は既定で 1/60 秒', () => {
    const { h, bot } = setup({ angle: 0 } as Partial<PlayerEntity>, 'type1');
    expect(h.internals.buildAimMoveInput(bot, 30, 0.5, 0).moveX).toBeCloseTo(0.9, 9);
  });

  it('乗り込む車両へ向かうときも建物回避を行う', () => {
    const { h, bot } = setup();
    h.internals.resolvePathWaypoint = vi.fn(() => ({ x: 30, y: 20 }));
    h.internals.botAvoidHold.set('bot', { timer: 1, angle: 1.2 });
    const car = addVehicle(h, 'car', 30, 20);
    const input = h.internals.buildEnterVehicleInput(bot, car, 0.1);
    expect(input.moveX).toBeCloseTo(Math.cos(1.2), 9);
  });

  it('徒歩になったら車両用の追跡状態をすべて消す', () => {
    const { h, bot } = setup();
    const maps = [
      h.internals.botVehicleStuck,
      h.internals.botVehicleProgress,
      h.internals.botVehicleLoop,
      h.internals.botVehicleReverse,
      h.internals.botVehicleReverseEscalation,
      h.internals.botLastSteerError,
      h.internals.botMissionProgress,
    ];
    for (const m of maps) m.set('bot', {});
    h.internals.tryUpdateLongStuckEscape = vi.fn(() => STUB_INPUT);
    h.ctrl.computeBotInput(bot, 0.1);
    for (const m of maps) expect(m.has('bot')).toBe(false);
  });

  it('警官・警察車両からの離脱では移動ありとして停滞判定する', () => {
    const { h, bot } = setup({ wantedLevel: 3 } as Partial<PlayerEntity>);
    const recovery = vi.fn(() => null);
    h.internals.updateStuckRecovery = recovery;
    h.internals.buildFootMoveInput = vi.fn(() => STUB_INPUT);
    const ctrl = h.internals as unknown as {
      buildPolicePedThreatInput(...a: unknown[]): unknown;
      findNearestPolicePedThreat(): unknown;
      findNearestPoliceVehicleThreat(): unknown;
    };
    ctrl.buildPolicePedThreatInput(bot, { x: 13, y: 24, dist: 30 }, 'smg', 0.1);
    expect(recovery).toHaveBeenLastCalledWith(bot, 0.1, true, Math.atan2(4, 3) + Math.PI);
    ctrl.findNearestPolicePedThreat = vi.fn(() => null);
    ctrl.findNearestPoliceVehicleThreat = vi.fn(() => ({ x: 13, y: 24 }));
    h.internals.tryComputePoliceThreatInput(bot, 'smg', 50, 0.1);
    expect(recovery).toHaveBeenLastCalledWith(bot, 0.1, true, Math.atan2(-4, -3));
  });
});
