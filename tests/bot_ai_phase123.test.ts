import { describe, expect, it, vi } from 'vitest';
import { BotAiController } from '../src/game-app/game/systems/BotAiController';
import { BotPathfinder, type PathPoint } from '../src/game-app/game/systems/BotPathfinder';
import type { IWorldState, PickupEntity, PlayerEntity, VehicleActor } from '../src/game-app/game/WorldTypes';
import { InputAction } from '../src/game-app/input/InputManager';
import { TileType } from '../src/map/MapData';
import { botParts } from './helpers/botParts';

type FindPathMock = (
  sx: number,
  sy: number,
  gx: number,
  gy: number,
  opts: { clearanceRadius: number; currentZ?: number; excludeVehicleId?: string | null; preferRoad?: boolean },
) => PathPoint[];

interface BotAiTestAccess {
  pathfinder: { findPath: ReturnType<typeof vi.fn<FindPathMock>> };
  botVehicleExitCooldown: Map<string, number>;
  updateStuckRecovery(bot: PlayerEntity, dt: number, wantsMove: boolean, desiredAngle: number): number | null;
}

interface FakeWorld {
  vehicles: Map<string, VehicleActor>;
  players: Map<string, PlayerEntity>;
  pickups: PickupEntity[];
  random: { next: () => number };
  controlPreset: 'type1' | 'casual';
  isPointBlocked: (x: number, y: number, r: number, z?: number) => boolean;
  getTileAtWorld: (x: number, y: number) => TileType;
  getGroundElevationAt: (x: number, y: number, refZ?: number) => number;
  map: { width: number; height: number; tileSize: number };
}

/**
 * テスト用フェイクワールドと BotAiController を構築する。
 * @param opts オーバーライド設定
 * @param opts.path findPath スタブの返り値
 * @param opts.isPointBlocked 障害物判定関数
 * @param opts.getTileAtWorld タイル種別判定関数
 * @returns ハーネス一式
 */
function makeHarness(
  opts: {
    path?: PathPoint[];
    isPointBlocked?: (x: number, y: number, r: number, z?: number) => boolean;
    getTileAtWorld?: (x: number, y: number) => TileType;
  } = {},
) {
  const world: FakeWorld = {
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
    controlPreset: 'casual',
    isPointBlocked: opts.isPointBlocked ?? (() => false),
    getTileAtWorld: opts.getTileAtWorld ?? (() => TileType.ROAD),
    /**
     * 既定の地面高度 0 を返す。
     * @returns 0
     */
    getGroundElevationAt: () => 0,
    map: { width: 100, height: 100, tileSize: 4 },
  };
  const ctrl = new BotAiController(world as unknown as IWorldState);
  const access = botParts<BotAiTestAccess>(ctrl);
  const findPath = vi.fn<FindPathMock>(() => (opts.path ?? []).map((p) => ({ ...p })));
  access.pathfinder = { findPath };
  return { world, ctrl, access, findPath };
}

/**
 * テスト用プレイヤーを生成して登録する。
 * @param world フェイクワールド
 * @param id プレイヤーID
 * @param x X座標
 * @param y Y座標
 * @param extra 追加プロパティ
 * @returns プレイヤー
 */
function addPlayer(
  world: FakeWorld,
  id: string,
  x: number,
  y: number,
  extra: Partial<PlayerEntity> = {},
): PlayerEntity {
  const p = {
    id,
    x,
    y,
    z: 0,
    vx: 0,
    vy: 0,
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
  world.players.set(id, p);
  return p;
}

/**
 * テスト用車両を生成して登録する。
 * @param world フェイクワールド
 * @param id 車両ID
 * @param x X座標
 * @param y Y座標
 * @param extra 追加プロパティ
 * @returns 車両
 */
function addVehicle(
  world: FakeWorld,
  id: string,
  x: number,
  y: number,
  extra: Partial<VehicleActor> = {},
): VehicleActor {
  const v = {
    id,
    x,
    y,
    z: 0,
    vx: 0,
    vy: 0,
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
  world.vehicles.set(id, v);
  return v;
}

describe('Phase 1: 車両後退ヒステリシス・高度判定・往復スタック・操舵減衰・水域脱出防止', () => {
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

describe('Phase 2: 車両A*の道路優先コストと到達不能フォールバック', () => {
  it('車両用 A* は非道路(PARK)の最短経路より道路(ROAD)の迂回経路を優先する', () => {
    // スタート(1,11)〜ゴール(29,11)の直線(y=10..12)は PARK、下側(y=16..20)が ROAD
    const world = {
      vehicles: new Map(),
      players: new Map(),
      pickups: [],
      map: { width: 40, height: 40, tileSize: 2 },
      /**
       * 障害物なしのスタブ。
       * @returns false
       */
      isPointBlocked: () => false,
      /**
       * 高度 0 のスタブ。
       * @returns 0
       */
      getGroundElevationAt: () => 0,
      /**
       * y=16..20 を道路、それ以外を公園として返す。
       * @param _x X座標
       * @param y Y座標
       * @returns タイル種別
       */
      getTileAtWorld: (_x: number, y: number) => (y >= 16 && y <= 20 ? TileType.ROAD : TileType.PARK),
    };
    const pathfinder = new BotPathfinder(world as unknown as IWorldState);
    const path = pathfinder.findPath(2, 11, 28, 11, {
      clearanceRadius: 1.6,
      preferRoad: true,
    });
    expect(path.length).toBeGreaterThan(0);
    // 道路帯（y >= 16）を通る中間ウェイポイントが存在するはず
    expect(path.some((pt) => pt.y >= 15)).toBe(true);
  });

  it('車両乗車中に A* が到達不能(空配列)を返したら降車して徒歩へ切り替える', () => {
    const { world, ctrl } = makeHarness({
      path: [],
      // 目標への直線を塞ぐ（findPath が呼ばれる状況にする）
      /**
       * 目標への直線を塞ぐ壁。
       * @param x X座標
       * @param y Y座標
       * @returns 塞がっていれば true
       */
      isPointBlocked: (x, y) => x > 8 && x < 12 && Math.abs(y) < 10,
    });
    const v = addVehicle(world, 'v1', 0, 0, { driverId: 'bot' });
    const bot = addPlayer(world, 'bot', 0, 0, {
      vehicleId: v.id,
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 25, 0);
    const input = ctrl.computeBotInput(bot, 0.05);
    expect(input.actions & InputAction.ENTER_EXIT).toBe(InputAction.ENTER_EXIT);
  });

  it('徒歩中に現ターゲットが到達不能なら別の生存ターゲットへ切り替える', () => {
    const { world, ctrl, findPath } = makeHarness({ path: [] });
    findPath.mockImplementation((_sx, _sy, gx, gy) => {
      // blockedTarget(20,0) だけ到達不能、altTarget(0,20) は到達可能
      if (Math.hypot(gx - 20, gy) < 2) return [];
      return [{ x: gx, y: gy }];
    });
    const bot = addPlayer(world, 'bot', 0, 0, {
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'blockedTarget', 20, 0);
    addPlayer(world, 'altTarget', 0, 22);
    const input = ctrl.computeBotInput(bot, 0.05);
    expect(bot.botTargetId).toBe('altTarget');
    expect(input.aimAngle).toBeGreaterThan(0.5);
  });
});

describe('Phase 3: 射線厳密化・中距離ストレイフ・偏差射撃・武器評価・乗車/降車改善', () => {
  it('6m 以内であっても間に壁（障害物）があれば誤射しない', () => {
    const { world, ctrl } = makeHarness({
      // Bot(0,0) と Enemy(5,0) の間に壁がある
      /**
       * Bot(0,0) と Enemy(5,0) の間の壁。
       * @param x X座標
       * @param y Y座標
       * @returns 塞がっていれば true
       */
      isPointBlocked: (x, y) => x >= 2.0 && x <= 3.0 && Math.abs(y) < 3.0,
    });
    const bot = addPlayer(world, 'bot', 0, 0, {
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 5, 0);
    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.FIRE).toBe(0);
  });

  it('中距離で射撃中の武装 Bot は一直線突撃せず停止または後進しながら照準を合わせる', () => {
    const { world, ctrl } = makeHarness();
    const bot = addPlayer(world, 'bot', 0, 0, {
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 12, 0);
    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.FIRE).toBe(InputAction.FIRE);
    expect(input.moveX).toBeLessThanOrEqual(0);
    expect(Math.cos(input.aimAngle - 0)).toBeGreaterThan(0.95);
  });

  it('移動中の敵に対しては弾速に応じた偏差射撃(リード照準)を行う', () => {
    const { world, ctrl } = makeHarness();
    const bot = addPlayer(world, 'bot', 0, 0, {
      weapons: [{ id: 'rocket', ammo: 5 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    // +X方向に14m、+Y方向に10m/sで横移動している敵（ロケラン弾速28m/s → 約0.5秒先へ5mリード）
    addPlayer(world, 'enemy', 14, 0, { vx: 0, vy: 10 } as Partial<PlayerEntity>);
    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.aimAngle).toBeGreaterThan(0.15);
  });

  it('ピストル装備中でも近距離(15m以内)に上位武器(shotgun/smg/rocket)があれば拾いに行く', () => {
    const { world, ctrl } = makeHarness();
    const bot = addPlayer(world, 'bot', 0, 0, {
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 30, 0);
    world.pickups.push({
      id: 'pk_shotgun',
      x: -8,
      y: 0,
      kind: 'weapon',
      weaponId: 'shotgun',
      respawnTimer: 0,
    } as unknown as PickupEntity);
    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.moveX).toBeLessThan(-0.5);
  });

  it('乗車中に有効武器を所持し、敵が近距離かつ高所差ありで体当たり不能なら即降車する', () => {
    const { world, ctrl } = makeHarness();
    const v = addVehicle(world, 'v1', 0, 0, { z: 0, driverId: 'bot' });
    const bot = addPlayer(world, 'bot', 0, 0, {
      z: 0,
      vehicleId: v.id,
      weapons: [{ id: 'pistol', ammo: 20 }],
      activeWeaponIndex: 0,
    } as unknown as Partial<PlayerEntity>);
    addPlayer(world, 'enemy', 10, 0, { z: 5 } as Partial<PlayerEntity>);
    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.ENTER_EXIT).toBe(InputAction.ENTER_EXIT);
  });
});
