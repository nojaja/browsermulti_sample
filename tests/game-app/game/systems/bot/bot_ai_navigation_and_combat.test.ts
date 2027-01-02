import { describe, expect, it, vi } from 'vitest';
import { BotAiController } from '../../../../../src/game-app/game/systems/bot/BotAiController';
import type { PathPoint } from '../../../../../src/game-app/game/systems/bot/BotPathfinder';
import type { IWorldState, PickupEntity, PlayerEntity, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { TileType } from '../../../../../src/map/MapData';
import { botParts } from '../../../../helpers/game/botParts';

interface MissionSummaryStub {
  mode: 'delivery' | 'taxi' | 'adtruck' | 'bus';
  phase: 'driving' | 'boarding' | 'idle_taxi' | 'waiting_passenger' | 'alighting';
  hasDestination: boolean;
  destX: number;
  destY: number;
}

interface FakeWorld {
  map: { width: number; height: number; tileSize: number };
  vehicles: Map<string, VehicleActor>;
  players: Map<string, PlayerEntity>;
  pickups: PickupEntity[];
  random: { next: () => number };
  controlPreset: 'type1' | 'casual';
  vehicleMissions?: {
    getMissionSummaryForVehicle: (vehicleId: string) => MissionSummaryStub | null;
  };
  isPointBlocked: (x: number, y: number, r: number, z?: number) => boolean;
  getTileAtWorld: (x: number, y: number) => TileType;
  getGroundElevationAt: (x: number, y: number) => number;
}

/**
 * テスト用ワールドと BotAiController を作成する。
 * @param opts 設定オーバーライド
 * @param opts.preset 操作プリセット
 * @param opts.randomValue 固定乱数値
 * @param opts.isPointBlocked 障害物判定関数
 * @param opts.getTileAtWorld タイル種別取得関数
 * @param opts.missionByVehicle 車両ID別ミッション情報
 * @returns ワールド・コントローラ・乱数設定関数
 */
function makeWorld(
  opts: {
    preset?: 'type1' | 'casual';
    randomValue?: number;
    isPointBlocked?: (x: number, y: number, r: number, z?: number) => boolean;
    getTileAtWorld?: (x: number, y: number) => TileType;
    missionByVehicle?: Record<string, MissionSummaryStub | null>;
  } = {},
) {
  let rngVal = opts.randomValue ?? 0.5;
  const world: FakeWorld = {
    map: { width: 40, height: 40, tileSize: 20 },
    vehicles: new Map(),
    players: new Map(),
    pickups: [],
    random: {
      /**
       * 固定の決定論的乱数を返す。
       * @returns 乱数値
       */
      next: () => rngVal,
    },
    controlPreset: opts.preset ?? 'type1',
    isPointBlocked:
      opts.isPointBlocked ??
      (() => {
        return false;
      }),
    getTileAtWorld:
      opts.getTileAtWorld ??
      (() => {
        return TileType.SIDEWALK;
      }),
    /**
     * テスト用の固定地面高度を返す。
     * @returns 0
     */
    getGroundElevationAt: () => {
      return 0;
    },
  };
  if (opts.missionByVehicle) {
    world.vehicleMissions = {
      /**
       * テスト用車両ミッション情報を返す。
       * @param id 車両ID
       * @returns ミッション情報または null
       */
      getMissionSummaryForVehicle: (id) => opts.missionByVehicle?.[id] ?? null,
    };
  }
  const ctrl = new BotAiController(world as unknown as IWorldState);
  return {
    world,
    ctrl,
    /**
     * テスト用の乱数値を差し替える。
     * @param v 新しい乱数値
     */
    setRandom: (v: number) => {
      rngVal = v;
    },
  };
}

/**
 * テスト用プレイヤーを生成してワールドへ登録する。
 * @param world ワールド
 * @param id ID
 * @param x X座標
 * @param y Y座標
 * @param extra 追加プロパティ
 * @returns プレイヤーエンティティ
 */
function addPlayer(
  world: FakeWorld,
  id: string,
  x: number,
  y: number,
  extra: Partial<PlayerEntity> = {},
): PlayerEntity {
  const player = {
    id,
    name: id,
    x,
    y,
    z: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    hp: 100,
    alive: true,
    isBot: id.startsWith('bot'),
    wantedLevel: 0,
    vehicleId: null,
    activeWeaponIndex: 0,
    weapons: [{ id: 'smg', ammo: 40 }],
    lastEnterExitPressed: false,
    lastJumpPressed: false,
    ...extra,
  } as PlayerEntity;
  world.players.set(id, player);
  return player;
}

/**
 * テスト用車両を生成してワールドへ登録する。
 * @param world ワールド
 * @param id ID
 * @param x X座標
 * @param y Y座標
 * @param extra 追加プロパティ
 * @returns 車両エンティティ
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
    hp: 200,
    maxHp: 200,
    exploded: false,
    category: 'taxi',
    driverId: null,
    ...extra,
  } as VehicleActor;
  world.vehicles.set(id, v);
  return v;
}

describe('Bot AI 改善（路地脱出・不在時自律・ミッション・自爆防止・射撃移動・回避ジャンプ）', () => {
  it('長期滞留時に道路タイルへ向かう脱出モードへ遷移する', () => {
    const { world, ctrl } = makeWorld({
      preset: 'casual',
      // 北側 (y <= 92) が道路、南側は歩道/路地
      /**
       * 北側のみ道路を返す。
       * @param _x X座標
       * @param y Y座標
       * @returns タイル種別
       */
      getTileAtWorld: (_x, y) => (y <= 92 ? TileType.ROAD : TileType.SIDEWALK),
    });
    const bot = addPlayer(world, 'bot_1', 100, 100);
    // ターゲットは南 (y=130) だが、bot は 100,100 周辺で 8秒間滞留している
    addPlayer(world, 'p_1', 100, 130);

    let lastInput = ctrl.computeBotInput(bot, 0.5);
    for (let i = 0; i < 16; i++) {
      // 少しだけ揺らす（0.8m以上動けるので短期スタックはリセットされる想定）
      bot.x = 100 + (i % 2 === 0 ? 1.2 : -1.2);
      bot.y = 100 + (i % 2 === 0 ? 0.8 : -0.8);
      lastInput = ctrl.computeBotInput(bot, 0.5);
    }

    // 脱出モードにより道路のある北側（moveY < 0）へ向かう
    expect(lastInput.moveY).toBeLessThan(0);
  });

  it('resolveReachableFootTarget が部分経路キャッシュを到達不能とみなして別ターゲットへ切り替える', () => {
    const { world, ctrl } = makeWorld({ preset: 'casual' });
    const bot = addPlayer(world, 'bot_1', 100, 100);
    addPlayer(world, 'p_unreachable', 140, 100);
    addPlayer(world, 'p_reachable', 100, 140);
    bot.botTargetId = 'p_unreachable';
    bot.botTargetTimer = 3.5;

    const anyCtrl = botParts<{
      pathCache: Map<string, Record<string, unknown>>;
      pathfinder: { findPath: ReturnType<typeof vi.fn<() => PathPoint[]>> };
    }>(ctrl);
    anyCtrl.pathfinder = {
      findPath: vi.fn(() => [{ x: 110, y: 100 }]),
    };
    anyCtrl.pathCache.set(bot.id, {
      targetId: 'p_unreachable',
      goalX: 140,
      goalY: 100,
      waypoints: [{ x: 110, y: 100 }], // ゴールから 30m 手前で途切れた部分経路
      waypointIndex: 0,
      repathTimer: 1.0,
      minCooldown: 0.1,
      inVehicle: false,
    });

    ctrl.computeBotInput(bot, 1 / 60);
    expect(bot.botTargetId).toBe('p_reachable');
  });

  it('他プレイヤーがいなくても停止せずローミングまたは車両確保を行う', () => {
    const { world, ctrl } = makeWorld({ preset: 'casual', randomValue: 0.4 });
    const bot = addPlayer(world, 'bot_1', 100, 100);

    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(Math.hypot(input.moveX, input.moveY)).toBeGreaterThan(0.1);
  });

  it('乗車中に目的地ミッションがある場合は目的地へ走行する', () => {
    const { world, ctrl } = makeWorld({
      preset: 'casual',
      missionByVehicle: {
        veh_1: {
          mode: 'taxi',
          phase: 'driving',
          hasDestination: true,
          destX: 200,
          destY: 100,
        },
      },
    });
    const veh = addVehicle(world, 'veh_1', 100, 100, { driverId: 'bot_1', angle: 0 });
    const bot = addPlayer(world, 'bot_1', veh.x, veh.y, { vehicleId: veh.id, angle: 0 });

    const input = ctrl.computeBotInput(bot, 1 / 60);
    // 前進スロットル (moveY < 0) かつ東向き照準
    expect(input.moveY).toBeLessThan(0);
    expect(Math.cos(input.aimAngle - 0)).toBeGreaterThan(0.9);
  });

  it('ミッションの乗降フェーズ中は停車して完了を待つ', () => {
    const { world, ctrl } = makeWorld({
      preset: 'casual',
      missionByVehicle: {
        veh_1: {
          mode: 'taxi',
          phase: 'boarding',
          hasDestination: true,
          destX: 200,
          destY: 100,
        },
      },
    });
    const veh = addVehicle(world, 'veh_1', 100, 100, { driverId: 'bot_1', angle: 0 });
    const bot = addPlayer(world, 'bot_1', veh.x, veh.y, { vehicleId: veh.id, angle: 0 });

    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.moveY).toBe(0);
  });

  it('ロケットランチャー所持時、射線付近に近距離障害物があれば自爆防止で発射しない', () => {
    const { world, ctrl } = makeWorld({
      preset: 'type1',
      randomValue: 0.9,
      // 3m 先に壁があるが半径 0.2m では抜けて 0.55m では当たる状況
      /**
       * 半径 0.45m 以上で壁判定する。
       * @param x X座標
       * @param y Y座標
       * @param r 半径
       * @returns 遮蔽の有無
       */
      isPointBlocked: (x, y, r) => x >= 103 && x <= 104 && Math.abs(y - 100) <= 0.4 && r >= 0.45,
    });
    const bot = addPlayer(world, 'bot_1', 100, 100, {
      weapons: [{ id: 'rocket', ammo: 5 }],
      activeWeaponIndex: 0,
      angle: 0,
    });
    addPlayer(world, 'p_1', 112, 100);

    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.FIRE).toBe(0);
  });

  it('近距離で後方が開いている場合は後進しながら狙いを定める', () => {
    const { world, ctrl } = makeWorld({ preset: 'type1', randomValue: 0.9 });
    const bot = addPlayer(world, 'bot_1', 100, 100, { angle: 0 });
    addPlayer(world, 'p_1', 108, 100);

    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.FIRE).toBeTruthy();
    // type1 では moveY > 0 が後進
    expect(input.moveY).toBeGreaterThan(0);
    expect(Math.cos(input.aimAngle - 0)).toBeGreaterThan(0.9);
  });

  it('近距離でも後方が壁で塞がっている場合は止まりながら方向を定める', () => {
    const { world, ctrl } = makeWorld({
      preset: 'type1',
      randomValue: 0.9,
      // 後方 (x < 99) を壁で塞ぐ
      /**
       * 後方のみ壁判定する。
       * @param x X座標
       * @returns 遮蔽の有無
       */
      isPointBlocked: (x) => x < 99,
    });
    const bot = addPlayer(world, 'bot_1', 100, 100, { angle: 0 });
    addPlayer(world, 'p_1', 108, 100);

    const input = ctrl.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.FIRE).toBeTruthy();
    expect(input.moveY).toBe(0);
  });

  it('交戦中は3割の確率でジャンプして避ける', () => {
    const { world, ctrl, setRandom } = makeWorld({ preset: 'type1', randomValue: 0.2 });
    const bot = addPlayer(world, 'bot_1', 100, 100, { angle: 0 });
    addPlayer(world, 'p_1', 110, 100);

    setRandom(0.2); // < 0.3 → 回避ジャンプ発動
    const jumpInput = ctrl.computeBotInput(bot, 1 / 60);
    expect(jumpInput.actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();

    const { world: world2, ctrl: ctrl2 } = makeWorld({ preset: 'type1', randomValue: 0.5 });
    const bot2 = addPlayer(world2, 'bot_2', 100, 100, { angle: 0 });
    addPlayer(world2, 'p_2', 110, 100);

    const noJumpInput = ctrl2.computeBotInput(bot2, 1 / 60);
    expect(noJumpInput.actions & InputAction.JUMP_HANDBRAKE).toBe(0);
  });
});
