import { describe, expect, it, vi } from 'vitest';
import { PLAYER_CONFIG } from '../src/game-app/game/constants';
import type { PathPoint } from '../src/game-app/game/systems/BotPathfinder';
import type { NpcPedestrian, PickupEntity, PlayerEntity, VehicleActor } from '../src/game-app/game/WorldTypes';
import { InputAction, type PlayerInputState } from '../src/game-app/input/InputManager';
import { addPlayer, addVehicle, type BotHarness, createBotHarness } from './helpers/botAiHarness';

/** 警官ラッチ（BotAiController 内部と同形）。 */
interface PoliceLatch {
  ped: NpcPedestrian;
  holdTimer: number;
  x: number;
  y: number;
}

/** 警官脅威の位置と距離。 */
interface Threat {
  x: number;
  y: number;
  dist: number;
}

/** 武器・回復・警察対応の非公開メンバーへテストからアクセスするための型。 */
interface Internals {
  botVehicleExitCooldown: Map<string, number>;
  botPoliceLatch: Map<string, PoliceLatch>;
  resolvePathWaypoint(...args: unknown[]): PathPoint;
  buildFootMoveInput(...args: unknown[]): PlayerInputState;
  buildSprintAwayInput(...args: unknown[]): PlayerInputState;
  buildEnterVehicleInput(...args: unknown[]): PlayerInputState;
  updateStuckRecovery(...args: unknown[]): number | null;
  findNearestAvailableVehicle(...args: unknown[]): VehicleActor | null;
  hasClearShotLine(x1: number, y1: number, x2: number, y2: number, z?: number, radius?: number): boolean;
  trySeekHealthPickupInput(bot: PlayerEntity, dt: number): PlayerInputState | null;
  tryEnterChaseVehicleInput(bot: PlayerEntity, target: PlayerEntity, dist: number, dt: number): PlayerInputState | null;
  computeLeadAimAngle(bot: PlayerEntity, target: PlayerEntity, weaponId: string): number;
  scoreWeaponPickup(bot: PlayerEntity, pk: PickupEntity, rank: number, lowAmmo: boolean): number | null;
  trySeekUpgradeWeaponInput(bot: PlayerEntity, slot: { id: string; ammo: number }, dt: number): PlayerInputState | null;
  isActivePolicePed(ped: NpcPedestrian): boolean;
  scanPolicePedThreat(bot: PlayerEntity): { ped: NpcPedestrian; dist: number } | null;
  findNearestPolicePedThreat(bot: PlayerEntity): Threat | null;
  findNearestPoliceVehicleThreat(bot: PlayerEntity): VehicleActor | null;
  shouldEvadePoliceInsteadOfFight(bot: PlayerEntity): boolean;
  buildPolicePedThreatInput(bot: PlayerEntity, threat: Threat, weaponId: string, dt: number): PlayerInputState;
  tryComputePoliceThreatInput(
    bot: PlayerEntity,
    weaponId: string,
    nearestPlayerDist: number,
    dt: number,
  ): PlayerInputState | null;
}

type H = BotHarness<Internals>;

const STUB_INPUT: PlayerInputState = { seq: 0, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 };

/**
 * ハーネスと BOT（10, 20）を用意する。
 * @param extra BOT の追加プロパティ
 * @returns ハーネスと BOT
 */
function setup(extra: Partial<PlayerEntity> = {}): { h: H; bot: PlayerEntity } {
  const h = createBotHarness<Internals>();
  const bot = addPlayer(h, 'bot', 10, 20, {
    hp: PLAYER_CONFIG.maxHp,
    wantedLevel: 0,
    ...extra,
  } as Partial<PlayerEntity>);
  return { h, bot };
}

/**
 * 経路解決と徒歩入力をスタブ化する。
 * @param h ハーネス
 * @param wp 経路解決が返す点
 * @returns 経路解決・徒歩入力のスパイ
 */
function stubFoot(h: H, wp: PathPoint): { resolve: ReturnType<typeof vi.fn>; foot: ReturnType<typeof vi.fn> } {
  const resolve = vi.fn(() => wp);
  const foot = vi.fn(() => STUB_INPUT);
  h.internals.resolvePathWaypoint = resolve;
  h.internals.buildFootMoveInput = foot;
  return { resolve, foot };
}

/**
 * ピックアップを作る。
 * @param id ID
 * @param x X座標
 * @param y Y座標
 * @param extra 追加プロパティ
 * @returns ピックアップ
 */
function pickup(id: string, x: number, y: number, extra: Partial<PickupEntity> = {}): PickupEntity {
  return { id, x, y, kind: 'weapon', respawnTimer: 0, ...extra } as PickupEntity;
}

/**
 * 警察系歩行 NPC を作る。
 * @param x X座標
 * @param y Y座標
 * @param extra 追加プロパティ
 * @returns 歩行 NPC
 */
function cop(x: number, y: number, extra: Partial<NpcPedestrian> = {}): NpcPedestrian {
  return { x, y, alive: true, downed: false, role: 'cop', ...extra } as NpcPedestrian;
}

describe('BotAiController 回復探索: trySeekHealthPickupInput', () => {
  const lowHp = PLAYER_CONFIG.maxHp * 0.4;

  it('HP が最大の 40% を超えていれば探さない（40% ちょうどは探す）', () => {
    const { h, bot } = setup({ hp: lowHp + 1 } as Partial<PlayerEntity>);
    h.world.pickups.push(pickup('h1', 30, 40, { kind: 'health' }));
    stubFoot(h, { x: 14, y: 23 });
    expect(h.internals.trySeekHealthPickupInput(bot, 0.1)).toBeNull();
    bot.hp = lowHp;
    expect(h.internals.trySeekHealthPickupInput(bot, 0.1)).toBe(STUB_INPUT);
  });

  it('最寄りの回復アイテムへの経路の次点へ向けてスプリントする', () => {
    const { h, bot } = setup({ hp: 5 } as Partial<PlayerEntity>);
    h.world.pickups.push(
      pickup('h0', 11, 21, { kind: 'health', respawnTimer: 3 }),
      pickup('h1', 30, 40, { kind: 'health' }),
    );
    const { resolve, foot } = stubFoot(h, { x: 14, y: 23 });
    h.internals.trySeekHealthPickupInput(bot, 0.1);
    expect(resolve).toHaveBeenCalledWith(bot, 'h1', 30, 40, Math.hypot(20, 20), 0.1);
    const angle = Math.atan2(3, 4);
    expect(foot).toHaveBeenCalledWith(bot, angle, angle, InputAction.SPRINT);
  });

  it('回復アイテムがなければ null', () => {
    const { h, bot } = setup({ hp: 5 } as Partial<PlayerEntity>);
    expect(h.internals.trySeekHealthPickupInput(bot, 0.1)).toBeNull();
  });
});

describe('BotAiController 追跡車両: tryEnterChaseVehicleInput', () => {
  /**
   * 車両検索と乗車入力をスタブ化する。
   * @param h ハーネス
   * @param car 検索結果
   * @returns 車両検索スパイ
   */
  function stubSearch(h: H, car: VehicleActor | null): ReturnType<typeof vi.fn> {
    const search = vi.fn(() => car);
    h.internals.findNearestAvailableVehicle = search;
    h.internals.buildEnterVehicleInput = vi.fn(() => STUB_INPUT);
    return search;
  }

  it('降車クールダウン中は乗らない（0 なら探す）', () => {
    const { h, bot } = setup();
    const target = addPlayer(h, 't', 60, 20);
    const search = stubSearch(h, { id: 'car' } as VehicleActor);
    h.internals.botVehicleExitCooldown.set('bot', 0.1);
    expect(h.internals.tryEnterChaseVehicleInput(bot, target, 50, 0)).toBeNull();
    h.internals.botVehicleExitCooldown.set('bot', 0);
    expect(h.internals.tryEnterChaseVehicleInput(bot, target, 50, 0)).toBe(STUB_INPUT);
    expect(search).toHaveBeenCalledTimes(1);
  });

  it('徒歩の相手が 20m 以内なら乗らず、それより遠ければ距離の 0.85 倍（最大 32m）を探す', () => {
    const { h, bot } = setup();
    const target = addPlayer(h, 't', 60, 20);
    const search = stubSearch(h, null);
    expect(h.internals.tryEnterChaseVehicleInput(bot, target, 20, 0)).toBeNull();
    expect(search).not.toHaveBeenCalled();
    expect(h.internals.tryEnterChaseVehicleInput(bot, target, 30, 0)).toBeNull();
    expect(search).toHaveBeenLastCalledWith(10, 20, 25.5, false, undefined);
    h.internals.tryEnterChaseVehicleInput(bot, target, 50, 0);
    expect(search).toHaveBeenLastCalledWith(10, 20, 32, false, undefined);
  });

  it('相手が乗車中なら近くても 36m 以内を探す', () => {
    const { h, bot } = setup();
    const target = addPlayer(h, 't', 15, 20, { vehicleId: 'tv' } as Partial<PlayerEntity>);
    const search = stubSearch(h, null);
    h.internals.tryEnterChaseVehicleInput(bot, target, 5, 0);
    expect(search).toHaveBeenLastCalledWith(10, 20, 36, false, undefined);
  });
});

describe('BotAiController 射線・偏差射撃', () => {
  it('0.5m 以内は遮蔽物があっても射線が通る', () => {
    const { h } = setup();
    /**
     * 全地点を塞ぐ。
     * @returns 常に true
     */
    h.world.isPointBlocked = () => true;
    expect(h.internals.hasClearShotLine(10, 20, 10.3, 20.4)).toBe(true);
    expect(h.internals.hasClearShotLine(10, 20, 11.2, 21.6)).toBe(false);
  });

  it('0.75m 刻みの中間点（端点を除く）を指定半径・高さで検査する', () => {
    const { h } = setup();
    const calls: number[][] = [];
    /**
     * 問い合わせを記録して塞がない。
     * @param x 判定X座標
     * @param y 判定Y座標
     * @param r 判定半径
     * @param z 判定高度
     * @returns 常に false
     */
    h.world.isPointBlocked = (x: number, y: number, r: number, z?: number) => {
      calls.push([x, y, r, z ?? -1]);
      return false;
    };
    expect(h.internals.hasClearShotLine(1, 2, 2.8, 4.4, 5, 0.3)).toBe(true);
    expect(calls).toHaveLength(3);
    const expected = [0.25, 0.5, 0.75].map((t) => [1 + 1.8 * t, 2 + 2.4 * t, 0.3, 5]);
    calls.forEach((c, i) => c.forEach((v, j) => expect(v).toBeCloseTo(expected[i][j], 9)));
  });

  it('相手の速度と弾速から到達時間（最大 0.8 秒）分だけ先を狙う', () => {
    const { h, bot } = setup();
    const target = addPlayer(h, 't', 28, 44, { vx: 3, vy: -4 } as Partial<PlayerEntity>);
    const t = 30 / 45;
    expect(h.internals.computeLeadAimAngle(bot, target, 'pistol')).toBeCloseTo(Math.atan2(24 - 4 * t, 18 + 3 * t), 9);
    const far = addPlayer(h, 'f', 10 + 60, 20 + 80, { vx: 3, vy: -4 } as Partial<PlayerEntity>);
    expect(h.internals.computeLeadAimAngle(bot, far, 'rocket')).toBeCloseTo(Math.atan2(80 - 4 * 0.8, 60 + 3 * 0.8), 9);
    // 弾速の遅い武器（ロケット 28m/s・火炎放射 16m/s）は到達時間が長い
    const mid = addPlayer(h, 'm', 19, 32, { vx: 3, vy: -4 } as Partial<PlayerEntity>);
    for (const [weapon, speed] of [
      ['rocket', 28],
      ['flamethrower', 16],
      ['pistol', 45],
    ] as const) {
      const lt = Math.min(0.8, 15 / speed);
      expect(h.internals.computeLeadAimAngle(bot, mid, weapon)).toBeCloseTo(Math.atan2(12 - 4 * lt, 9 + 3 * lt), 9);
    }
  });
});

describe('BotAiController 武器強化: scoreWeaponPickup', () => {
  it.each([
    ['smg', 1, 25],
    ['mystery', 0, 15],
  ])('ランク × 10 − 距離を返す（未知の武器はランク 2）: %s', (weaponId, rank, score) => {
    const { h, bot } = setup();
    const pk = pickup('p', 13, 24, { weaponId: weaponId as never });
    expect(h.internals.scoreWeaponPickup(bot, pk, rank, false)).toBeCloseTo(score, 9);
  });

  it('武器以外・再出現待ち・武器 ID なしは対象外', () => {
    const { h, bot } = setup();
    expect(
      h.internals.scoreWeaponPickup(bot, pickup('p', 13, 24, { kind: 'health', weaponId: 'smg' }), 0, false),
    ).toBeNull();
    expect(
      h.internals.scoreWeaponPickup(bot, pickup('p', 13, 24, { weaponId: 'smg', respawnTimer: 1 }), 0, false),
    ).toBeNull();
    expect(h.internals.scoreWeaponPickup(bot, pickup('p', 13, 24), 0, false)).toBeNull();
  });

  it('15m ちょうどまでを対象とする', () => {
    const { h, bot } = setup();
    expect(h.internals.scoreWeaponPickup(bot, pickup('p', 19, 32, { weaponId: 'smg' }), 0, false)).toBeCloseTo(15, 9);
    expect(h.internals.scoreWeaponPickup(bot, pickup('p', 19, 32.1, { weaponId: 'smg' }), 0, false)).toBeNull();
  });

  it('弾切れ間近なら同ランク以上、そうでなければ 1 つ上のランク以上だけを対象にする', () => {
    const { h, bot } = setup();
    const pistol = pickup('p', 13, 24, { weaponId: 'pistol' });
    expect(h.internals.scoreWeaponPickup(bot, pistol, 0, false)).toBeCloseTo(5, 9);
    expect(h.internals.scoreWeaponPickup(bot, pistol, 1, false)).toBeNull();
    expect(h.internals.scoreWeaponPickup(bot, pistol, 1, true)).toBeCloseTo(5, 9);
    expect(h.internals.scoreWeaponPickup(bot, pistol, 2, true)).toBeNull();
  });
});

describe('BotAiController 武器強化: trySeekUpgradeWeaponInput', () => {
  it('ランク 2 以上の武器で弾が 30% 以上残っていれば探さない', () => {
    const { h, bot } = setup();
    h.world.pickups.push(pickup('p', 13, 24, { weaponId: 'rocket' }));
    stubFoot(h, { x: 14, y: 23 });
    expect(h.internals.trySeekUpgradeWeaponInput(bot, { id: 'shotgun', ammo: 15 }, 0)).toBeNull();
    expect(h.internals.trySeekUpgradeWeaponInput(bot, { id: 'shotgun', ammo: 14 }, 0)).toBe(STUB_INPUT);
  });

  it('ランク 1 の武器なら弾が十分でも上位武器へ向かう', () => {
    const { h, bot } = setup();
    h.world.pickups.push(pickup('p', 13, 24, { weaponId: 'smg' }));
    const { resolve, foot } = stubFoot(h, { x: 14, y: 23 });
    expect(h.internals.trySeekUpgradeWeaponInput(bot, { id: 'pistol', ammo: 99 }, 0.2)).toBe(STUB_INPUT);
    expect(resolve).toHaveBeenCalledWith(bot, 'p', 13, 24, 5, 0.2);
    const angle = Math.atan2(3, 4);
    expect(foot).toHaveBeenCalledWith(bot, angle, angle, InputAction.SPRINT);
  });

  it.each([
    ['未知の武器（ランク 2・弾数上限なし）', 'rocket', 'mystery'],
    ['対象となる候補なし', 'fist', 'fist'],
  ])('%s なら探さない', (_label, pickupWeapon, slotWeapon) => {
    const { h, bot } = setup();
    h.world.pickups.push(pickup('p', 13, 24, { weaponId: pickupWeapon as never }));
    stubFoot(h, { x: 14, y: 23 });
    expect(h.internals.trySeekUpgradeWeaponInput(bot, { id: slotWeapon, ammo: 0 }, 0)).toBeNull();
  });

  it('スコアが同じ候補は先に見つけたものを選ぶ', () => {
    const { h, bot } = setup();
    h.world.pickups.push(pickup('a', 13, 24, { weaponId: 'smg' }), pickup('b', 7, 16, { weaponId: 'smg' }));
    const { resolve } = stubFoot(h, { x: 14, y: 23 });
    h.internals.trySeekUpgradeWeaponInput(bot, { id: 'fist', ammo: 0 }, 0);
    expect(resolve.mock.calls[0][1]).toBe('a');
  });
});

describe('BotAiController 警官検知: isActivePolicePed / scanPolicePedThreat', () => {
  it('生存・非ダウンの警察系ロールだけを脅威とみなす', () => {
    const { h } = setup();
    for (const role of ['cop', 'swat_trooper', 'agent', 'soldier']) {
      expect(h.internals.isActivePolicePed(cop(0, 0, { role } as Partial<NpcPedestrian>))).toBe(true);
    }
    expect(h.internals.isActivePolicePed(cop(0, 0, { alive: false }))).toBe(false);
    expect(h.internals.isActivePolicePed(cop(0, 0, { downed: true } as Partial<NpcPedestrian>))).toBe(false);
    expect(h.internals.isActivePolicePed(cop(0, 0, { role: 'civilian' } as Partial<NpcPedestrian>))).toBe(false);
  });

  it('16m 未満で射線の通る最寄りの警官を返す（同距離は先の個体）', () => {
    const { h, bot } = setup();
    const near1 = cop(15, 20);
    const near2 = cop(5, 20);
    h.world.npcManager = {
      pedestrians: [cop(20, 20), near1, near2, cop(26, 20), cop(11, 20, { downed: true } as Partial<NpcPedestrian>)],
    };
    expect(h.internals.scanPolicePedThreat(bot)).toEqual({ ped: near1, dist: 5 });
  });

  it('16m ちょうど・射線が遮られた警官は検知しない', () => {
    const { h, bot } = setup();
    const hidden = cop(12, 20);
    h.world.npcManager = { pedestrians: [cop(26, 20), hidden] };
    h.internals.hasClearShotLine = vi.fn((_x1: number, _y1: number, x2: number) => x2 !== 12);
    expect(h.internals.scanPolicePedThreat(bot)).toBeNull();
  });

  it('歩行者管理がなければ null', () => {
    const { h, bot } = setup();
    expect(h.internals.scanPolicePedThreat(bot)).toBeNull();
  });
});

describe('BotAiController 警官検知: findNearestPolicePedThreat（ヒステリシス）', () => {
  it('手配度 0 なら検知せずラッチも消す', () => {
    const { h, bot } = setup();
    h.world.npcManager = { pedestrians: [cop(15, 20)] };
    h.internals.botPoliceLatch.set('bot', { ped: cop(15, 20), holdTimer: 1, x: 15, y: 20 });
    expect(h.internals.findNearestPolicePedThreat(bot)).toBeNull();
    expect(h.internals.botPoliceLatch.has('bot')).toBe(false);
  });

  it('新規検知した警官をラッチに記録して返す', () => {
    const { h, bot } = setup({ wantedLevel: 1 } as Partial<PlayerEntity>);
    const ped = cop(15, 20);
    h.world.npcManager = { pedestrians: [ped] };
    expect(h.internals.findNearestPolicePedThreat(bot)).toEqual({ x: 15, y: 20, dist: 5 });
    expect(h.internals.botPoliceLatch.get('bot')).toEqual({ ped, holdTimer: 1, x: 15, y: 20 });
  });

  it('検知済みの警官は 20m 未満なら射線なしでも継続し、位置を更新する', () => {
    const { h, bot } = setup({ wantedLevel: 2 } as Partial<PlayerEntity>);
    const ped = cop(28, 20);
    h.world.npcManager = { pedestrians: [ped] };
    const latch = { ped, holdTimer: 0, x: 0, y: 0 };
    h.internals.botPoliceLatch.set('bot', latch);
    expect(h.internals.findNearestPolicePedThreat(bot)).toEqual({ x: 28, y: 20, dist: 18 });
    expect([latch.x, latch.y]).toEqual([28, 20]);
  });

  it('20m 以上離れた・行動不能の警官は保持時間中だけ直前位置を脅威として返す', () => {
    const { h, bot } = setup({ wantedLevel: 2 } as Partial<PlayerEntity>);
    const ped = cop(30, 20);
    h.world.npcManager = { pedestrians: [ped] };
    h.internals.botPoliceLatch.set('bot', { ped, holdTimer: 0.5, x: 13, y: 24 });
    expect(h.internals.findNearestPolicePedThreat(bot)).toEqual({ x: 13, y: 24, dist: 5 });
    const downed = cop(12, 20, { downed: true } as Partial<NpcPedestrian>);
    h.internals.botPoliceLatch.set('bot', { ped: downed, holdTimer: 0.5, x: 13, y: 24 });
    expect(h.internals.findNearestPolicePedThreat(bot)).toEqual({ x: 13, y: 24, dist: 5 });
  });

  it('保持時間が切れたらラッチを消して null', () => {
    const { h, bot } = setup({ wantedLevel: 2 } as Partial<PlayerEntity>);
    h.world.npcManager = { pedestrians: [] };
    h.internals.botPoliceLatch.set('bot', { ped: cop(40, 20), holdTimer: 0, x: 13, y: 24 });
    expect(h.internals.findNearestPolicePedThreat(bot)).toBeNull();
    expect(h.internals.botPoliceLatch.has('bot')).toBe(false);
  });

  it('ラッチがなく新規検知もなければ null', () => {
    const { h, bot } = setup({ wantedLevel: 2 } as Partial<PlayerEntity>);
    h.world.npcManager = { pedestrians: [] };
    expect(h.internals.findNearestPolicePedThreat(bot)).toBeNull();
  });
});

describe('BotAiController 警察車両: findNearestPoliceVehicleThreat', () => {
  it('手配度 0 なら null', () => {
    const { h, bot } = setup();
    addVehicle(h, 'p', 15, 20, { isPoliceNpc: true, sirenActive: true } as Partial<VehicleActor>);
    expect(h.internals.findNearestPoliceVehicleThreat(bot)).toBeNull();
  });

  it('自分を追う、またはサイレン中の警察車両のうち 22m 未満の最寄りを返す（同距離は先の車両）', () => {
    const { h, bot } = setup({ wantedLevel: 1 } as Partial<PlayerEntity>);
    addVehicle(h, 'boom', 11, 20, { isPoliceNpc: true, sirenActive: true, exploded: true } as Partial<VehicleActor>);
    addVehicle(h, 'civ', 12, 20, { sirenActive: true } as Partial<VehicleActor>);
    addVehicle(h, 'idle', 13, 20, { isPoliceNpc: true, policeTargetId: 'other' } as Partial<VehicleActor>);
    const chaser = addVehicle(h, 'chaser', 18, 20, {
      isPoliceNpc: true,
      policeTargetId: 'bot',
    } as Partial<VehicleActor>);
    addVehicle(h, 'siren', 2, 20, { isPoliceNpc: true, sirenActive: true } as Partial<VehicleActor>);
    addVehicle(h, 'edge', 32, 20, { isPoliceNpc: true, sirenActive: true } as Partial<VehicleActor>);
    expect(h.internals.findNearestPoliceVehicleThreat(bot)).toBe(chaser);
  });

  it('サイレン中の警察車両も対象（22m ちょうどは対象外）', () => {
    const { h, bot } = setup({ wantedLevel: 1 } as Partial<PlayerEntity>);
    addVehicle(h, 'edge', 32, 20, { isPoliceNpc: true, sirenActive: true } as Partial<VehicleActor>);
    expect(h.internals.findNearestPoliceVehicleThreat(bot)).toBeNull();
    const siren = addVehicle(h, 'siren', 31, 20, { isPoliceNpc: true, sirenActive: true } as Partial<VehicleActor>);
    expect(h.internals.findNearestPoliceVehicleThreat(bot)).toBe(siren);
  });
});

describe('BotAiController 警察対応: shouldEvadePoliceInsteadOfFight', () => {
  const low = PLAYER_CONFIG.maxHp * 0.4;
  it.each([
    [1, PLAYER_CONFIG.maxHp, true],
    [2, low, true],
    [2, low + 1, false],
    [3, 10, false],
    [0, 10, false],
  ])('手配度 %i・HP %f → %s', (wanted, hp, expected) => {
    const { h, bot } = setup({ wantedLevel: wanted, hp } as Partial<PlayerEntity>);
    expect(h.internals.shouldEvadePoliceInsteadOfFight(bot)).toBe(expected);
  });
});

describe('BotAiController 警察対応: buildPolicePedThreatInput', () => {
  /**
   * 入力生成の下位処理をスタブ化する。
   * @param h ハーネス
   * @returns 徒歩入力・逃走入力のスパイ
   */
  function stubInputs(h: H): { foot: ReturnType<typeof vi.fn>; sprint: ReturnType<typeof vi.fn> } {
    const foot = vi.fn(() => STUB_INPUT);
    const sprint = vi.fn(() => STUB_INPUT);
    h.internals.buildFootMoveInput = foot;
    h.internals.buildSprintAwayInput = sprint;
    h.internals.updateStuckRecovery = vi.fn(() => null);
    return { foot, sprint };
  }

  const aim = Math.atan2(4, 3);

  it('低手配度では撃たずに警官と反対方向へ逃げる', () => {
    const { h, bot } = setup({ wantedLevel: 1 } as Partial<PlayerEntity>);
    const { foot, sprint } = stubInputs(h);
    h.internals.buildPolicePedThreatInput(bot, { x: 13, y: 24, dist: 5 }, 'smg', 0.1);
    expect(sprint).toHaveBeenCalledWith(bot, aim + Math.PI, 0.1);
    expect(foot).not.toHaveBeenCalled();
  });

  it('casual 操作では射程（最大 22m）内の警官を後退しながら撃つ', () => {
    const { h, bot } = setup({ wantedLevel: 3 } as Partial<PlayerEntity>);
    const { foot } = stubInputs(h);
    h.internals.buildPolicePedThreatInput(bot, { x: 13, y: 24, dist: 14 }, 'shotgun', 0.1);
    expect(foot).toHaveBeenLastCalledWith(bot, aim + Math.PI, aim, InputAction.FIRE, true, false);
    h.internals.buildPolicePedThreatInput(bot, { x: 13, y: 24, dist: 14.5 }, 'shotgun', 0.1);
    expect(foot).toHaveBeenLastCalledWith(bot, aim + Math.PI, aim, InputAction.SPRINT, true, false);
  });

  it('停滞脱出中は脱出角へ移動する', () => {
    const { h, bot } = setup({ wantedLevel: 3 } as Partial<PlayerEntity>);
    const { foot } = stubInputs(h);
    h.internals.updateStuckRecovery = vi.fn(() => 1.25);
    h.internals.buildPolicePedThreatInput(bot, { x: 13, y: 24, dist: 30 }, 'smg', 0.1);
    expect(foot).toHaveBeenLastCalledWith(bot, 1.25, aim, InputAction.SPRINT, true, true);
  });

  it('未知の武器の射程は 18m とみなす', () => {
    const { h, bot } = setup({ wantedLevel: 3 } as Partial<PlayerEntity>);
    const { foot } = stubInputs(h);
    h.internals.buildPolicePedThreatInput(bot, { x: 13, y: 24, dist: 18 }, 'mystery', 0);
    expect(foot.mock.calls[0][3]).toBe(InputAction.FIRE);
    h.internals.buildPolicePedThreatInput(bot, { x: 13, y: 24, dist: 18.5 }, 'mystery', 0);
    expect(foot.mock.calls[1][3]).toBe(InputAction.SPRINT);
  });

  it.each([['rocket'], ['grenade'], ['molotov']])('爆発物 %s は 7.5m 未満の警官へは撃たない', (weapon) => {
    const { h, bot } = setup({ wantedLevel: 3 } as Partial<PlayerEntity>);
    const { foot } = stubInputs(h);
    h.internals.buildPolicePedThreatInput(bot, { x: 13, y: 24, dist: 7.4 }, weapon, 0);
    expect(foot.mock.calls[0][3]).toBe(InputAction.SPRINT);
    h.internals.buildPolicePedThreatInput(bot, { x: 13, y: 24, dist: 7.5 }, weapon, 0);
    expect(foot.mock.calls[1][3]).toBe(InputAction.FIRE);
  });

  it.each([['type1'], [undefined]])('操作プリセット %s（既定は type1）ではその場で照準方向へ撃つ', (preset) => {
    const { h, bot } = setup({ wantedLevel: 3 } as Partial<PlayerEntity>);
    h.world.controlPreset = preset as 'type1' | undefined;
    const { foot } = stubInputs(h);
    h.internals.buildPolicePedThreatInput(bot, { x: 13, y: 24, dist: 5 }, 'smg', 0);
    expect(foot).toHaveBeenCalledWith(bot, aim, aim, InputAction.FIRE, false, true);
  });

  it('type1 でも撃たないときは後退して逃げる', () => {
    const { h, bot } = setup({ wantedLevel: 3 } as Partial<PlayerEntity>);
    h.world.controlPreset = 'type1';
    const { foot } = stubInputs(h);
    h.internals.buildPolicePedThreatInput(bot, { x: 13, y: 24, dist: 30 }, 'smg', 0);
    expect(foot).toHaveBeenCalledWith(bot, aim + Math.PI, aim, InputAction.SPRINT, true, false);
  });
});

describe('BotAiController 警察対応: tryComputePoliceThreatInput', () => {
  /**
   * 警官・警察車両の検知と入力生成をスタブ化する。
   * @param h ハーネス
   * @param ped 警官脅威
   * @param veh 警察車両脅威
   * @returns 警官入力・徒歩入力のスパイ
   */
  function stubThreats(
    h: H,
    ped: Threat | null,
    veh: VehicleActor | null,
  ): { pedInput: ReturnType<typeof vi.fn>; foot: ReturnType<typeof vi.fn> } {
    h.internals.findNearestPolicePedThreat = vi.fn(() => ped);
    h.internals.findNearestPoliceVehicleThreat = vi.fn(() => veh);
    const pedInput = vi.fn(() => STUB_INPUT);
    h.internals.buildPolicePedThreatInput = pedInput;
    const foot = vi.fn(() => STUB_INPUT);
    h.internals.buildFootMoveInput = foot;
    h.internals.updateStuckRecovery = vi.fn(() => null);
    return { pedInput, foot };
  }

  const police = { x: 13, y: 24 } as VehicleActor;
  const away = Math.atan2(-4, -3);

  it('手配されていなければ何もしない', () => {
    const { h, bot } = setup();
    const { pedInput } = stubThreats(h, { x: 13, y: 24, dist: 5 }, police);
    expect(h.internals.tryComputePoliceThreatInput(bot, 'smg', 50, 0)).toBeNull();
    expect(pedInput).not.toHaveBeenCalled();
  });

  it('最寄りの敵より近い警官に対応する（同距離なら対応しない）', () => {
    const { h, bot } = setup({ wantedLevel: 3 } as Partial<PlayerEntity>);
    const threat = { x: 13, y: 24, dist: 10 };
    const { pedInput } = stubThreats(h, threat, null);
    expect(h.internals.tryComputePoliceThreatInput(bot, 'smg', 15, 0.1)).toBe(STUB_INPUT);
    expect(pedInput).toHaveBeenCalledWith(bot, threat, 'smg', 0.1);
    expect(h.internals.tryComputePoliceThreatInput(bot, 'smg', 10, 0.1)).toBeNull();
    expect(pedInput).toHaveBeenCalledTimes(1);
  });

  it('逃走優先なら敵の方が近くても警官から逃げる', () => {
    const { h, bot } = setup({ wantedLevel: 1 } as Partial<PlayerEntity>);
    const { pedInput } = stubThreats(h, { x: 13, y: 24, dist: 10 }, null);
    expect(h.internals.tryComputePoliceThreatInput(bot, 'smg', 5, 0)).toBe(STUB_INPUT);
    expect(pedInput).toHaveBeenCalled();
  });

  it('応戦可能で 12m 以内に敵がいれば警察車両には対応しない（12m 超なら離脱）', () => {
    const { h, bot } = setup({ wantedLevel: 3 } as Partial<PlayerEntity>);
    const { foot } = stubThreats(h, null, police);
    expect(h.internals.tryComputePoliceThreatInput(bot, 'smg', 12, 0)).toBeNull();
    expect(h.internals.tryComputePoliceThreatInput(bot, 'smg', 12.5, 0)).toBe(STUB_INPUT);
    expect(foot).toHaveBeenCalledWith(bot, away, away, InputAction.SPRINT, true, false);
  });

  it('逃走優先なら敵が近くても警察車両から離脱する', () => {
    const { h, bot } = setup({ wantedLevel: 1 } as Partial<PlayerEntity>);
    const { foot } = stubThreats(h, null, police);
    h.internals.updateStuckRecovery = vi.fn(() => 2.5);
    expect(h.internals.tryComputePoliceThreatInput(bot, 'smg', 3, 0)).toBe(STUB_INPUT);
    expect(foot).toHaveBeenCalledWith(bot, 2.5, away, InputAction.SPRINT, true, true);
  });

  it('警察車両もいなければ null', () => {
    const { h, bot } = setup({ wantedLevel: 3 } as Partial<PlayerEntity>);
    stubThreats(h, null, null);
    expect(h.internals.tryComputePoliceThreatInput(bot, 'smg', 50, 0)).toBeNull();
  });
});
