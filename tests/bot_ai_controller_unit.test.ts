import { describe, expect, it, vi } from 'vitest';
import { BotAiController } from '../src/game-app/game/systems/BotAiController';
import type { PathPoint } from '../src/game-app/game/systems/BotPathfinder';
import type { IWorldState, PickupEntity, PlayerEntity, VehicleActor } from '../src/game-app/game/WorldTypes';
import { InputAction, type PlayerInputState } from '../src/game-app/input/InputManager';

/** 障害物判定で塞ぐ座標（半径を指定した場合は半径も一致した問い合わせのみ塞ぐ）。 */
interface BlockedPoint {
  x: number;
  y: number;
  r?: number;
}

/** BotAiController が参照するワールドの最小フェイク。 */
interface FakeWorld {
  vehicles: Map<string, VehicleActor>;
  players: Map<string, PlayerEntity>;
  pickups: PickupEntity[];
  random: { next: () => number };
  controlPreset?: 'type1' | 'casual';
  blocked: BlockedPoint[];
  isPointBlocked: (x: number, y: number, r: number, z?: number) => boolean;
}

/** BotAiController の非公開状態・処理へテストからアクセスするための型。 */
interface BotAiInternals {
  pathfinder: { findPath: ReturnType<typeof vi.fn> };
  pathCache: Map<string, Record<string, unknown>>;
  botAvoidSide: Map<string, 1 | -1>;
  botVehicleExitCooldown: Map<string, number>;
  botVehicleStuck: Map<string, { x: number; y: number; timer: number }>;
  botStuckState: Map<string, { x: number; y: number; timer: number; escapeTimer: number; escapeAngle: number }>;
  repathsThisTick: number;
  collectAliveOpponents(bot: PlayerEntity): Array<{ player: PlayerEntity; dist: number }>;
  findNearestWeaponPickup(x: number, y: number): PickupEntity | null;
  updateVehicleStuckCheck(bot: PlayerEntity, dt: number): boolean;
  findBlockingVehicleAhead(bot: PlayerEntity, moveAngle: number): VehicleActor | null;
  updateStuckRecovery(bot: PlayerEntity, dt: number, wantsMove: boolean, desiredAngle: number): number | null;
  steerAroundBuilding(bot: PlayerEntity, rawAngle: number): number;
  buildFootMoveInput(
    bot: PlayerEntity,
    rawMoveAngle: number,
    aimAngle: number,
    actions: number,
    canMove?: boolean,
    skipSteer?: boolean,
  ): PlayerInputState;
  resolveBlockingVehicleAction(bot: PlayerEntity, dist: number, moveAngle: number): number;
  buildArmedMoveInput(
    bot: PlayerEntity,
    dist: number,
    moveDx: number,
    moveDy: number,
    moveDist: number,
    targetAngle: number,
    shouldFire: boolean,
    dt?: number,
  ): PlayerInputState;
  selectBotTarget(bot: PlayerEntity, others: Array<{ player: PlayerEntity; dist: number }>, dt: number): PlayerEntity;
  isPathCacheValid(
    cache: Record<string, unknown> | undefined,
    goalId: string,
    goalX: number,
    goalY: number,
    dist: number,
    inVehicle: boolean,
  ): boolean;
  resolvePathWaypoint(
    bot: PlayerEntity,
    goalId: string,
    goalX: number,
    goalY: number,
    dist: number,
    dt: number,
    excludeVehicleId?: string | null,
  ): PathPoint;
}

/** テストで共有するコントローラとフェイクの組。 */
interface Harness {
  world: FakeWorld;
  ctrl: BotAiController;
  internals: BotAiInternals;
  findPath: ReturnType<typeof vi.fn>;
}

const EPS = 1e-9;

/**
 * 2 値がほぼ等しいかを判定する。
 * @param a 値 A
 * @param b 値 B
 * @returns 誤差 1e-9 以内なら true
 */
function near(a: number, b: number): boolean {
  return Math.abs(a - b) < EPS;
}

/**
 * フェイクワールドとパス探索スタブを備えた BotAiController を生成する。
 * @param options 乱数値・操作プリセット・パス探索結果
 * @param options.random world.random.next() が返す固定値
 * @param options.preset 操作プリセット（既定 casual）
 * @param options.path findPath スタブが返す経路
 * @returns テスト用ハーネス
 */
function createHarness(options: { random?: number; preset?: 'type1' | 'casual'; path?: PathPoint[] } = {}): Harness {
  const world: FakeWorld = {
    vehicles: new Map(),
    players: new Map(),
    pickups: [],
    random: {
      /**
       * 固定の乱数値を返す。
       * @returns options.random（未指定なら 0）
       */
      next: () => options.random ?? 0,
    },
    controlPreset: options.preset ?? 'casual',
    blocked: [],
    /**
     * blocked に登録した座標（と半径）に一致する問い合わせだけを障害物とみなす。
     * @param x 判定X座標
     * @param y 判定Y座標
     * @param r 判定半径
     * @returns 塞がれていれば true
     */
    isPointBlocked(x, y, r) {
      return this.blocked.some((p) => near(p.x, x) && near(p.y, y) && (p.r === undefined || p.r === r));
    },
  };
  const ctrl = new BotAiController(world as unknown as IWorldState);
  const internals = ctrl as unknown as BotAiInternals;
  const findPath = vi.fn(() => (options.path ?? []).map((p) => ({ ...p })));
  internals.pathfinder = { findPath };
  return { world, ctrl, internals, findPath };
}

/**
 * テスト用プレイヤーを生成してワールドへ登録する。
 * @param h ハーネス
 * @param id プレイヤーID
 * @param x X座標
 * @param y Y座標
 * @param extra 追加プロパティ
 * @returns プレイヤー
 */
function addPlayer(h: Harness, id: string, x: number, y: number, extra: Partial<PlayerEntity> = {}): PlayerEntity {
  const player = {
    id,
    x,
    y,
    z: 0,
    angle: 0,
    alive: true,
    vehicleId: null,
    weapons: [{ id: 'fist', ammo: 0 }],
    activeWeaponIndex: 0,
    lastEnterExitPressed: false,
    lastJumpPressed: false,
    ...extra,
  } as unknown as PlayerEntity;
  h.world.players.set(id, player);
  return player;
}

/**
 * テスト用車両を生成してワールドへ登録する。
 * @param h ハーネス
 * @param id 車両ID
 * @param x X座標
 * @param y Y座標
 * @param extra 追加プロパティ
 * @returns 車両
 */
function addVehicle(h: Harness, id: string, x: number, y: number, extra: Partial<VehicleActor> = {}): VehicleActor {
  const vehicle = {
    id,
    x,
    y,
    angle: 0,
    exploded: false,
    category: 'car',
    driverId: null,
    ...extra,
  } as unknown as VehicleActor;
  h.world.vehicles.set(id, vehicle);
  return vehicle;
}

/**
 * 基準点から角度・距離だけ離れた点を返す。
 * @param x 基準X
 * @param y 基準Y
 * @param angle 角度
 * @param dist 距離
 * @returns 座標
 */
function polar(x: number, y: number, angle: number, dist: number): { x: number; y: number } {
  return { x: x + Math.cos(angle) * dist, y: y + Math.sin(angle) * dist };
}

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
    const input = h.ctrl.driveBotTowards(bot, goal.x, goal.y);
    expect(input.moveY).toBe(1);
    expect(input.moveX).toBe(-1);
    expect(input.actions).toBe(0);
    expect(input.aimAngle).toBeCloseTo(vehicleAngle + 2.5, 9);
  });

  it('前方が塞がれている場合は目標が前方寄りでも後退し、切返し操舵する', () => {
    const { h, bot } = blockedDriver();
    const goal = polar(bot.x, bot.y, vehicleAngle + 0.3, 10);
    const input = h.ctrl.driveBotTowards(bot, goal.x, goal.y, false);
    expect(input.moveY).toBe(1);
    expect(input.moveX).toBeCloseTo(-0.6, 9);
  });

  it('降車入力時は後退せず停止し、乗降ボタンは押しっぱなし中は再送しない', () => {
    const { h, bot } = blockedDriver();
    const goal = polar(bot.x, bot.y, vehicleAngle + 2.5, 10);
    const input = h.ctrl.driveBotTowards(bot, goal.x, goal.y, true);
    expect(input.moveY).toBe(0);
    expect(input.moveX).toBe(1);
    expect(input.actions).toBe(InputAction.ENTER_EXIT);
    bot.lastEnterExitPressed = true;
    expect(h.ctrl.driveBotTowards(bot, goal.x, goal.y, true).actions).toBe(0);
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
    const input = h.ctrl.driveBotTowards(bot, goal.x, goal.y);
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
    expect(h.ctrl.findNearestAvailableVehicle(0, 0, 10)).toBe(car);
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

describe('BotAiController 単体仕様: 徒歩スタック脱出', () => {
  const desired = 0.3;

  /**
   * 停止状態で 0.45 秒経過させてスタック脱出を発動させる。
   * @param h ハーネス
   * @param bot BOT
   * @returns 脱出角
   */
  function triggerStuck(h: Harness, bot: PlayerEntity): number | null {
    expect(h.internals.updateStuckRecovery(bot, 0.225, true, desired)).toBeNull();
    return h.internals.updateStuckRecovery(bot, 0.225, true, desired);
  }

  /**
   * 脱出候補角の 1.4m 先を塞ぐ。
   * @param h ハーネス
   * @param bot BOT
   * @param angles 塞ぐ角度
   */
  function blockEscape(h: Harness, bot: PlayerEntity, angles: number[]): void {
    for (const a of angles) h.world.blocked.push({ ...polar(bot.x, bot.y, a, 1.4), r: 0.5 });
  }

  const candidates = [desired + Math.PI * 0.5, desired - Math.PI * 0.5, desired + Math.PI * 0.8, desired + Math.PI];

  it.each([0, 1, 2, 3])('先頭 %i 個の候補が塞がれていれば次の候補角へ脱出する', (blockedCount) => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    blockEscape(h, bot, candidates.slice(0, blockedCount));
    expect(triggerStuck(h, bot)).toBeCloseTo(candidates[blockedCount], 9);
  });

  it('全候補が塞がれていれば真後ろへ脱出する', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    blockEscape(h, bot, candidates);
    expect(triggerStuck(h, bot)).toBeCloseTo(desired + Math.PI, 9);
  });

  it('スタック時は経路キャッシュを破棄し回避側を交互に切り替える', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    h.internals.pathCache.set(bot.id, { targetId: 'x' });
    triggerStuck(h, bot);
    expect(h.internals.pathCache.has(bot.id)).toBe(false);
    expect(h.internals.botAvoidSide.get(bot.id)).toBe(-1);
    h.internals.botStuckState.delete(bot.id);
    triggerStuck(h, bot);
    expect(h.internals.botAvoidSide.get(bot.id)).toBe(1);
  });

  it('脱出中は 1.4 秒間脱出角を返し続け、その後は通常判定に戻る', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    const escapeAngle = triggerStuck(h, bot);
    expect(h.internals.updateStuckRecovery(bot, 0.5, false, desired)).toBe(escapeAngle);
    expect(h.internals.updateStuckRecovery(bot, 0.9, false, desired)).toBe(escapeAngle);
    expect(h.internals.updateStuckRecovery(bot, 0.1, false, desired)).toBeNull();
  });

  it('移動を望まない間は停滞として数えない', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    for (let i = 0; i < 4; i++) {
      expect(h.internals.updateStuckRecovery(bot, 0.3, false, desired)).toBeNull();
    }
  });

  it('0.8m 以上動いていれば停滞タイマーをリセットする', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    expect(h.internals.updateStuckRecovery(bot, 0.3, true, desired)).toBeNull();
    bot.x = 0.8;
    expect(h.internals.updateStuckRecovery(bot, 0.3, true, desired)).toBeNull();
    expect(h.internals.updateStuckRecovery(bot, 0.1, true, desired)).toBeNull();
  });
});

describe('BotAiController 単体仕様: 建物回避ステアリング', () => {
  const raw = 0.3;

  /**
   * 回避候補角を指定数だけ塞ぎ、前方近傍または遠方を塞いで回避角を求める。
   * @param blockedCount 塞ぐ候補数
   * @param pref 回避優先側
   * @param front 前方のどちらを塞ぐか
   * @returns ハーネス・BOT・回避後角度
   */
  function steer(
    blockedCount: number,
    pref: 1 | -1 = 1,
    front: 'near' | 'far' = 'near',
  ): { h: Harness; bot: PlayerEntity; angle: number } {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    h.internals.botAvoidSide.set(bot.id, pref);
    const frontPoint = front === 'near' ? { ...polar(5, 7, raw, 0.85), r: 0.5 } : { ...polar(5, 7, raw, 1.4), r: 0.55 };
    h.world.blocked.push(frontPoint);
    for (const off of offsets(pref).slice(0, blockedCount)) {
      h.world.blocked.push({ ...polar(5, 7, raw + off, 1.3), r: 0.45 });
    }
    return { h, bot, angle: h.internals.steerAroundBuilding(bot, raw) };
  }

  /**
   * 回避候補オフセットの期待値一覧。
   * @param pref 回避優先側
   * @returns オフセット配列
   */
  function offsets(pref: number): number[] {
    return [0.42, -0.42, 0.65, -0.65, 0.85, -0.85].map((k) => pref * k * Math.PI);
  }

  it('前方が空いていれば進行角をそのまま返す', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 5, 7);
    expect(h.internals.steerAroundBuilding(bot, raw)).toBeCloseTo(raw, 12);
  });

  it.each([0, 1, 2, 3, 4, 5])('前方近傍が塞がれ先頭 %i 個の候補も塞がれていれば次の候補へ回避する', (count) => {
    const { h, bot, angle } = steer(count);
    expect(angle).toBeCloseTo(raw + offsets(1)[count], 9);
    expect(h.internals.botAvoidSide.get(bot.id)).toBe(offsets(1)[count] >= 0 ? 1 : -1);
  });

  it('前方遠方だけが塞がれている場合も回避する', () => {
    expect(steer(0, 1, 'far').angle).toBeCloseTo(raw + 0.42 * Math.PI, 9);
  });

  it('回避優先側が負なら逆側から試す', () => {
    const { h, bot, angle } = steer(0, -1);
    expect(angle).toBeCloseTo(raw - 0.42 * Math.PI, 9);
    expect(h.internals.botAvoidSide.get(bot.id)).toBe(-1);
    expect(steer(1, -1).angle).toBeCloseTo(raw + 0.42 * Math.PI, 9);
  });

  it('全候補が塞がれていれば元の角度を返す', () => {
    expect(steer(6).angle).toBeCloseTo(raw, 12);
  });
});

describe('BotAiController 単体仕様: 徒歩移動入力', () => {
  it('type1（既定）では旋回入力と前進可否を角度差から決める', () => {
    const h = createHarness();
    h.world.controlPreset = undefined;
    const bot = addPlayer(h, 'bot', 0, 0);
    const ahead = h.internals.buildFootMoveInput(bot, 0.2, 1.0, InputAction.FIRE);
    expect(ahead.moveX).toBeCloseTo(0.36, 9);
    expect(ahead.moveY).toBe(-1);
    expect(ahead.actions).toBe(InputAction.FIRE | InputAction.TANK_MODE);
    expect(ahead.aimAngle).toBe(1.0);
    const turning = h.internals.buildFootMoveInput(bot, 2.4, 2.4, 0);
    expect(turning.moveY).toBe(0);
    expect(turning.moveX).toBe(1);
  });

  it('type1 で移動しない場合は照準方向へ旋回し前進しない', () => {
    const h = createHarness({ preset: 'type1' });
    const bot = addPlayer(h, 'bot', 0, 0);
    const input = h.internals.buildFootMoveInput(bot, 1.0, 0.2, 0, false);
    expect(input.moveX).toBeCloseTo(0.36, 9);
    expect(input.moveY).toBe(0);
  });

  it('casual では進行方向ベクトルを直接入力し、移動しない場合はゼロにする', () => {
    const h = createHarness({ preset: 'casual' });
    const bot = addPlayer(h, 'bot', 0, 0);
    const moving = h.internals.buildFootMoveInput(bot, 0.7, 0.1, InputAction.SPRINT);
    expect(moving.moveX).toBeCloseTo(Math.cos(0.7), 9);
    expect(moving.moveY).toBeCloseTo(Math.sin(0.7), 9);
    expect(moving.actions).toBe(InputAction.SPRINT);
    const still = h.internals.buildFootMoveInput(bot, 0.7, 0.1, 0, false);
    expect(still.moveX).toBe(0);
    expect(still.moveY).toBe(0);
  });

  it('移動しない場合や脱出中は建物回避を行わない', () => {
    const h = createHarness({ preset: 'casual' });
    const bot = addPlayer(h, 'bot', 5, 7);
    h.world.blocked.push({ ...polar(5, 7, 0.3, 0.85), r: 0.5 });
    expect(h.internals.buildFootMoveInput(bot, 0.3, 0.3, 0, true, true).moveX).toBeCloseTo(Math.cos(0.3), 9);
    h.internals.buildFootMoveInput(bot, 0.3, 0.3, 0, false, false);
    expect(h.internals.botAvoidSide.has(bot.id)).toBe(false);
    const steered = h.internals.buildFootMoveInput(bot, 0.3, 0.3, 0, true, false);
    expect(steered.moveX).toBeCloseTo(Math.cos(0.3 + 0.42 * Math.PI), 9);
  });
});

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

describe('BotAiController 単体仕様: ターゲット選択', () => {
  /**
   * 3 人の候補を距離順に用意する。
   * @param random 乱数値
   * @returns ハーネス・BOT・候補
   */
  function setup(random: number) {
    const h = createHarness({ random });
    const bot = addPlayer(h, 'bot', 0, 0);
    const a = addPlayer(h, 'a', 3, 0);
    const b = addPlayer(h, 'b', 5, 0);
    const c = addPlayer(h, 'c', 9, 0);
    const others = [a, b, c].map((p) => ({ player: p, dist: p.x }));
    return { h, bot, others };
  }

  it('切替タイマーが残っていれば現ターゲットを維持し、切れたら再抽選する', () => {
    const { h, bot, others } = setup(0);
    bot.botTargetId = 'c';
    bot.botTargetTimer = 1.0;
    expect(h.internals.selectBotTarget(bot, others, 0.5).id).toBe('c');
    expect(h.internals.selectBotTarget(bot, others, 0.5).id).toBe('a');
    expect(bot.botTargetTimer).toBe(4.0);
  });

  it('乱数で近い 2 名のどちらかを選ぶ', () => {
    const { h, bot, others } = setup(0.6);
    expect(h.internals.selectBotTarget(bot, others, 0.1).id).toBe('b');
  });
});

describe('BotAiController 単体仕様: 経路キャッシュ', () => {
  const base = {
    targetId: 'g',
    goalX: 0,
    goalY: 0,
    waypoints: [],
    waypointIndex: 0,
    repathTimer: 1,
    minCooldown: 0,
    inVehicle: false,
  };

  it('キャッシュ有効性は目標・乗車状態・タイマー・目標移動量で判定する', () => {
    const { internals } = createHarness();
    /**
     * 基準キャッシュを部分変更して有効性を判定する。
     * @param patch キャッシュの差分
     * @param gx 現在の目標X座標
     * @param dist 目標までの距離
     * @param goalId 目標ID
     * @returns キャッシュが有効なら true
     */
    const valid = (patch: Record<string, unknown>, gx: number, dist: number, goalId = 'g') =>
      internals.isPathCacheValid({ ...base, ...patch }, goalId, gx, 0, dist, false);
    expect(valid({}, 0, 10, 'other')).toBe(false);
    expect(valid({ repathTimer: 0 }, 0, 10)).toBe(false);
    expect(valid({ minCooldown: 0.1 }, 50, 10)).toBe(true);
    expect(valid({}, 4, 40)).toBe(true);
    expect(valid({}, 2.5, 10)).toBe(false);
    expect(valid({}, 2.4, 10)).toBe(true);
  });

  it('経路再計算は乗車中なら車幅(1.6m)、徒歩なら人幅(0.5m)のクリアランスで探索する', () => {
    const h = createHarness();
    const walker = addPlayer(h, 'w', 0, 0);
    h.internals.resolvePathWaypoint(walker, 'g', 10, 0, 10, 0);
    expect(h.findPath.mock.calls[0][4].clearanceRadius).toBe(0.5);
    h.ctrl.beginTick();
    addVehicle(h, 'car', 0, 0);
    const driver = addPlayer(h, 'd', 0, 0, { vehicleId: 'car' } as Partial<PlayerEntity>);
    h.internals.resolvePathWaypoint(driver, 'g', 10, 0, 10, 0, 'car');
    expect(h.findPath.mock.calls[1][4]).toMatchObject({ clearanceRadius: 1.6, excludeVehicleId: 'car' });
  });

  it('再探索間隔は経路なしで 0.55+r*0.25 秒、経路ありで 0.35+r*0.15 秒', () => {
    const h = createHarness({ random: 0.4 });
    const bot = addPlayer(h, 'bot', 0, 0);
    h.internals.resolvePathWaypoint(bot, 'g', 10, 0, 10, 0);
    expect(h.internals.pathCache.get(bot.id)?.repathTimer).toBeCloseTo(0.65, 9);
    const h2 = createHarness({ random: 0.4, path: [{ x: 5, y: 0 }] });
    const bot2 = addPlayer(h2, 'bot', 0, 0);
    h2.internals.resolvePathWaypoint(bot2, 'g', 10, 0, 10, 0);
    expect(h2.internals.pathCache.get(bot2.id)?.repathTimer).toBeCloseTo(0.41, 9);
  });

  it('60m を超える目標は 58m 手前の中間目標点を使って A* を呼び出す', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    h.internals.pathCache.set(bot.id, { ...base });
    expect(h.internals.resolvePathWaypoint(bot, 'g', 61, 0, 61, 0)).toEqual({ x: 58, y: 0 });
    expect(h.findPath).toHaveBeenCalledTimes(1);
    expect(h.findPath.mock.calls[0][2]).toBeCloseTo(58, 9);
    h.ctrl.beginTick();
    h.internals.resolvePathWaypoint(bot, 'g', 60, 0, 60, 0);
    expect(h.findPath).toHaveBeenCalledTimes(1);
  });

  it('再探索タイマーは dt だけ減り、切れたら再探索する', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    h.internals.pathCache.set(bot.id, { ...base, goalX: 10, repathTimer: 0.1, waypoints: [] });
    h.internals.resolvePathWaypoint(bot, 'g', 10, 0, 10, 0.2);
    expect(h.findPath).toHaveBeenCalledTimes(1);
  });

  it('最小クールダウン中は目標が動いても再探索しない', () => {
    const h = createHarness();
    const bot = addPlayer(h, 'bot', 0, 0);
    h.internals.pathCache.set(bot.id, { ...base, minCooldown: 0.5, waypoints: [] });
    h.internals.resolvePathWaypoint(bot, 'g', 20, 0, 20, 0.1);
    expect(h.findPath).not.toHaveBeenCalled();
  });

  it('1 ティックの再探索は 1 回までで、予算切れなら古い経路か目標座標を使う', () => {
    const h = createHarness({ path: [{ x: 5, y: 5 }] });
    const a = addPlayer(h, 'a', 0, 0);
    const b = addPlayer(h, 'b', 0, 0);
    const c = addPlayer(h, 'c', 0, 0);
    h.ctrl.beginTick();
    expect(h.internals.resolvePathWaypoint(a, 'g', 10, 0, 10, 0)).toEqual({ x: 5, y: 5 });
    expect(h.internals.resolvePathWaypoint(b, 'g', 10, 0, 10, 0)).toEqual({ x: 10, y: 0 });
    h.internals.pathCache.set(c.id, { ...base, targetId: 'old', waypoints: [{ x: 3, y: 3 }] });
    expect(h.internals.resolvePathWaypoint(c, 'g', 10, 0, 10, 0)).toEqual({ x: 3, y: 3 });
    expect(h.findPath).toHaveBeenCalledTimes(1);
  });

  it('到達判定距離は徒歩 1.2m（ちょうどは到達）、乗車中 2.6m', () => {
    const h = createHarness({
      path: [
        { x: 1.2, y: 0 },
        { x: 2, y: 0 },
        { x: 8, y: 0 },
      ],
    });
    const walker = addPlayer(h, 'w', 0, 0);
    expect(h.internals.resolvePathWaypoint(walker, 'g', 10, 0, 10, 0)).toEqual({ x: 2, y: 0 });
    h.ctrl.beginTick();
    addVehicle(h, 'car', 0, 0);
    const driver = addPlayer(h, 'd', 0, 0, { vehicleId: 'car' } as Partial<PlayerEntity>);
    expect(h.internals.resolvePathWaypoint(driver, 'g', 10, 0, 10, 0)).toEqual({ x: 8, y: 0 });
  });
});
