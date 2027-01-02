import { describe, expect, it, vi } from 'vitest';
import { BotAiController } from '../../../../../src/game-app/game/systems/bot/BotAiController';
import { PATHFIND_MAX_TARGET_DIST, type PathPoint } from '../../../../../src/game-app/game/systems/bot/BotPathfinder';
import type { IWorldState, PickupEntity, PlayerEntity, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { TileType } from '../../../../../src/map/MapData';
import { botParts } from '../../../../helpers/game/botParts';
import { createMinimalTestWorld } from '../../../../helpers/world/testMapProject';

type FindPathMock = (
  sx: number,
  sy: number,
  gx: number,
  gy: number,
  opts: { clearanceRadius: number; excludeVehicleId?: string | null },
) => PathPoint[];

interface BotAiTestAccess {
  pathfinder: { findPath: ReturnType<typeof vi.fn<FindPathMock>> };
  pathCache: Map<string, Record<string, unknown>>;
  botAvoidSide: Map<string, 1 | -1>;
  updateStuckRecovery(bot: PlayerEntity, dt: number, wantsMove: boolean, desiredAngle: number): number | null;
  steerAroundBuilding(bot: PlayerEntity, rawAngle: number): number;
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

interface FakeWorldState {
  vehicles: Map<string, VehicleActor>;
  players: Map<string, PlayerEntity>;
  pickups: PickupEntity[];
  random: { next: () => number };
  controlPreset: 'type1' | 'casual';
  vehicleMissions?: {
    getMissionSummaryForVehicle: (vehicleId: string) => {
      mode: 'delivery' | 'taxi' | 'adtruck' | 'bus';
      phase: string;
      hasDestination: boolean;
      destX: number;
      destY: number;
    } | null;
  };
  isPointBlocked: (x: number, y: number, r: number, z?: number) => boolean;
  getGroundElevationAt: (x: number, y: number, z?: number) => number;
  getTileAtWorld: (x: number, y: number) => TileType;
}

/**
 * テスト用フェイクワールドと BotAiController を構築する。
 * @param opts オーバーライド設定
 * @param opts.path findPath スタブが返す経路
 * @param opts.preset 操作プリセット
 * @param opts.isPointBlocked 障害物判定関数
 * @param opts.getTileAtWorld タイル種別取得関数
 * @returns ハーネス一式
 */
function makeHarness(
  opts: {
    path?: PathPoint[];
    preset?: 'type1' | 'casual';
    isPointBlocked?: (x: number, y: number, r: number, z?: number) => boolean;
    getTileAtWorld?: (x: number, y: number) => TileType;
  } = {},
) {
  const world: FakeWorldState = {
    vehicles: new Map(),
    players: new Map(),
    pickups: [],
    random: {
      /**
       * 決定的な乱数 0 を返す。
       * @returns 0
       */
      next: () => 0,
    },
    controlPreset: opts.preset ?? 'casual',
    /**
     * 地面の標高（平らな街）
     * @returns 0
     */
    getGroundElevationAt: () => 0,
    isPointBlocked:
      opts.isPointBlocked ??
      (() => {
        return false;
      }),
    getTileAtWorld:
      opts.getTileAtWorld ??
      (() => {
        return TileType.ROAD;
      }),
  };
  const ctrl = new BotAiController(world as unknown as IWorldState);
  const access = botParts<BotAiTestAccess>(ctrl);
  const findPath = vi.fn<FindPathMock>(() => (opts.path ?? []).map((p) => ({ ...p })));
  access.pathfinder = { findPath };
  return { world, ctrl, access, findPath };
}

/**
 * テスト用プレイヤーを生成してワールドへ登録する。
 * @param world フェイクワールド
 * @param id プレイヤーID
 * @param x X座標
 * @param y Y座標
 * @param extra 追加プロパティ
 * @returns プレイヤー
 */
function addPlayer(
  world: FakeWorldState,
  id: string,
  x: number,
  y: number,
  extra: Partial<PlayerEntity> = {},
): PlayerEntity {
  const player = {
    id,
    x,
    y,
    z: 0,
    angle: 0,
    hp: 100,
    alive: true,
    vehicleId: null,
    weapons: [{ id: 'fist', ammo: 0 }],
    activeWeaponIndex: 0,
    lastEnterExitPressed: false,
    lastJumpPressed: false,
    ...extra,
  } as unknown as PlayerEntity;
  world.players.set(id, player);
  return player;
}

/**
 * テスト用車両を生成してワールドへ登録する。
 * @param world フェイクワールド
 * @param id 車両ID
 * @param x X座標
 * @param y Y座標
 * @param extra 追加プロパティ
 * @returns 車両
 */
function addVehicle(
  world: FakeWorldState,
  id: string,
  x: number,
  y: number,
  extra: Partial<VehicleActor> = {},
): VehicleActor {
  const vehicle = {
    id,
    x,
    y,
    angle: 0,
    hp: 100,
    maxHp: 100,
    chainExplosionTimer: 0,
    bombTimer: 0,
    exploded: false,
    category: 'taxi',
    driverId: null,
    ...extra,
  } as unknown as VehicleActor;
  world.vehicles.set(id, vehicle);
  return vehicle;
}

describe('Bot AI 改善仕様 (P0): 車両スタック・緊急降車・ミッション優先解消', () => {
  it('車両ミッション(delivery)付与中でもスタック検知が作動して降車する', () => {
    const { world, ctrl } = makeHarness({ path: [{ x: 200, y: 0 }] });
    world.vehicleMissions = {
      /**
       * delivery ミッション状態を返すスタブ。
       * @returns ミッション要約
       */
      getMissionSummaryForVehicle: () => ({
        mode: 'delivery',
        phase: 'driving',
        hasDestination: true,
        destX: 250,
        destY: 0,
      }),
    };
    const v = addVehicle(world, 'v1', 0, 0, { driverId: 'bot' });
    const bot = addPlayer(world, 'bot', 0, 0, { vehicleId: v.id });
    addPlayer(world, 'enemy', 20, 0);

    let exited = false;
    for (let i = 0; i < 70; i++) {
      const input = ctrl.computeBotInput(bot, 0.05);
      if ((input.actions & InputAction.ENTER_EXIT) !== 0) {
        exited = true;
        break;
      }
    }
    expect(exited).toBe(true);
  });

  it('低HP(25%未満)・誘爆タイマー・カーボム作動中の車両からは緊急降車する', () => {
    for (const patch of [
      { hp: 20, maxHp: 100 },
      { hp: 100, maxHp: 100, chainExplosionTimer: 1.5 },
      { hp: 100, maxHp: 100, bombTimer: 2.0 },
    ] as Partial<VehicleActor>[]) {
      const { world, ctrl } = makeHarness();
      const v = addVehicle(world, 'v1', 0, 0, { driverId: 'bot', ...patch });
      const bot = addPlayer(world, 'bot', 0, 0, { vehicleId: v.id });
      addPlayer(world, 'enemy', 30, 0);
      const input = ctrl.computeBotInput(bot, 1 / 60);
      expect(input.actions & InputAction.ENTER_EXIT).toBe(InputAction.ENTER_EXIT);
    }
  });

  it('最寄り搭乗可能車両の検索では低HP・誘爆中・ボム作動中の車両を除外する', () => {
    const { world, ctrl } = makeHarness();
    addVehicle(world, 'low_hp', 1, 0, { hp: 15, maxHp: 100 });
    addVehicle(world, 'chain', 2, 0, { hp: 100, maxHp: 100, chainExplosionTimer: 1.0 });
    addVehicle(world, 'bomb', 3, 0, { hp: 100, maxHp: 100, bombTimer: 1.0 });
    const safe = addVehicle(world, 'safe', 6, 0, { hp: 100, maxHp: 100 });
    expect(botParts(ctrl).findNearestAvailableVehicle(0, 0, 10)).toBe(safe);
  });

  it('前方が塞がれている場合は目標が正面方向であってもバック＋切返し操舵を行う', () => {
    const { world, ctrl } = makeHarness({
      /**
       * 前方 2.5m 付近を障害物とみなす。
       * @param x X座標
       * @param y Y座標
       * @returns 塞がっていれば true
       */
      isPointBlocked: (x, y) => Math.hypot(x - 2.5, y) < 1.0,
    });
    const v = addVehicle(world, 'v1', 0, 0, { angle: 0, driverId: 'bot' });
    const bot = addPlayer(world, 'bot', 0, 0, { vehicleId: v.id, angle: 0 });
    const input = botParts(ctrl).driveBotTowards(bot, 10, 0, false);
    expect(input.moveY).toBe(1);
    expect(Math.abs(input.moveX)).toBeGreaterThan(0);
  });

  it('車両乗車中の A* クリアランスは車幅を考慮した 1.6m になる', () => {
    const { world, access, findPath } = makeHarness();
    const v = addVehicle(world, 'car', 0, 0);
    const driver = addPlayer(world, 'd', 0, 0, { vehicleId: v.id });
    access.resolvePathWaypoint(driver, 'g', 10, 0, 10, 0, v.id);
    expect(findPath.mock.calls[0][4]).toMatchObject({ clearanceRadius: 1.6, excludeVehicleId: v.id });
  });
});

describe('Bot AI 改善仕様 (P1): スピン振動防止・到達半径停滞検知・A* フォールバック', () => {
  it('徒歩の停滞検知は狭い範囲(0.8m未満)で往復しても基準点から離れなければ発動する', () => {
    const { world, access } = makeHarness();
    const bot = addPlayer(world, 'bot', 0, 0);
    let escaped: number | null = null;
    for (let i = 0; i < 40; i++) {
      // 0.0m と 0.45m を往復（旧ロジックでは 0.35m 移動で毎度リセットされていた）
      bot.x = i % 2 === 0 ? 0 : 0.45;
      escaped = access.updateStuckRecovery(bot, 0.05, true, 0);
      if (escaped !== null) break;
    }
    expect(escaped).not.toBeNull();
  });

  it('建物回避の左右方向は短時間で反転せずロック(ヒステリシス)を維持する', () => {
    let blockLeft = false;
    const { world, access } = makeHarness({
      /**
       * 前方と任意で左側を塞ぐ障害物判定スタブ。
       * @param x X座標
       * @param y Y座標
       * @returns 塞がっていれば true
       */
      isPointBlocked: (x, y) => {
        // 前方は常に塞ぐ
        if (x > 0.5 && x < 1.8 && Math.abs(y) < 0.4) return true;
        // 左側(y>0)だけ後で塞ぐ
        if (blockLeft && y > 0.4) return true;
        return false;
      },
    });
    const bot = addPlayer(world, 'bot', 0, 0);
    const firstAngle = access.steerAroundBuilding(bot, 0);
    expect(firstAngle).toBeGreaterThan(0);

    // わずかに方向が変わっただけなら直近の回避側を維持し、即座に反対側へ飛ばない
    blockLeft = false;
    const secondAngle = access.steerAroundBuilding(bot, 0.05);
    expect(secondAngle).toBeGreaterThan(0);
    expect(access.botAvoidSide.get(bot.id)).toBe(1);
  });

  it('60m を超える目標にも直線で返さず中間目標点で A* を呼び出す', () => {
    const { world, access, findPath } = makeHarness({ path: [{ x: 30, y: 10 }] });
    const bot = addPlayer(world, 'bot', 0, 0);
    const wp = access.resolvePathWaypoint(bot, 'far', 120, 0, 120, 0);
    expect(findPath).toHaveBeenCalledTimes(1);
    const calledGoalX = findPath.mock.calls[0][2];
    expect(calledGoalX).toBeLessThanOrEqual(PATHFIND_MAX_TARGET_DIST);
    expect(wp).toEqual({ x: 30, y: 10 });
  });
});

describe('Bot AI 改善仕様 (P2): 戦闘回避・自爆防止・水域回避・回復・速度同期', () => {
  it('武装 BOT は近距離(<=4m)でも棒立ちせず横移動(ストレイフ)する', () => {
    const { world, ctrl } = makeHarness();
    const bot = addPlayer(world, 'bot', 0, 0, {
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 3, 0);
    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.FIRE).toBe(InputAction.FIRE);
    expect(Math.hypot(input.moveX, input.moveY)).toBeGreaterThan(0.5);
  });

  it('ロケットランチャー等の爆発物は至近距離の敵に対して発射しない', () => {
    const { world, ctrl } = makeHarness();
    const bot = addPlayer(world, 'bot', 0, 0, {
      weapons: [{ id: 'rocket', ammo: 5 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 3, 0);
    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.FIRE).toBe(0);
  });

  it('徒歩の進行方向前方に水域タイルがある場合は左右に回避する', () => {
    const { world, access } = makeHarness({
      /**
       * 前方区間を水域として返すタイル判定スタブ。
       * @param x X座標
       * @returns タイル種別
       */
      getTileAtWorld: (x) => (x > 0.6 && x < 2.0 ? TileType.WATER : TileType.ROAD),
    });
    const bot = addPlayer(world, 'bot', 0, 0);
    const steered = access.steerAroundBuilding(bot, 0);
    expect(Math.abs(steered)).toBeGreaterThan(0.5);
  });

  it('HP 40% 以下の武装 BOT は近くの回復ピックアップへ向かう', () => {
    const { world, ctrl } = makeHarness();
    const bot = addPlayer(world, 'bot', 0, 0, {
      hp: 30,
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 15, 0);
    world.pickups.push({
      id: 'heal_1',
      x: -8,
      y: 0,
      kind: 'health',
      respawnTimer: 0,
    } as unknown as PickupEntity);

    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.moveX).toBeLessThan(-0.5);
  });

  it('WorldState の車両運転更新で乗車中プレイヤーの vx / vy が車両速度に同期される', () => {
    const world = createMinimalTestWorld({ chunksX: 2, chunksY: 2 });
    const p = world.addPlayer('p1', 'Driver', false);
    const v = world.spawnVehicle('taxi', p.x, p.y, 0);
    v.isNpc = false;
    v.driverId = p.id;
    p.vehicleId = v.id;
    v.vx = 12.5;
    v.vy = -3.0;
    p.vx = 7.0;
    p.vy = 0;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    world.step(1 / 60);

    expect(p.vx).toBeCloseTo(v.vx, 2);
    expect(p.vy).toBeCloseTo(v.vy, 2);
  });
});
