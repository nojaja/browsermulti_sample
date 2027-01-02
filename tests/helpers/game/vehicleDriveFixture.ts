import { VehicleDriveController } from '../../../src/game-app/game/systems/vehicle/VehicleDriveAndWeapons';
import type { VehicleActor } from '../../../src/game-app/game/VehicleActor';
import type { IWorldState, PlayerEntity } from '../../../src/game-app/game/WorldTypes';
import type { PlayerInputState } from '../../../src/game-app/input/InputManager';
import { makeColliderVehicle } from './vehicleBuildingColliderFixture';

/** 運転コントローラ単体テスト用フィクスチャの初期条件 */
export interface DriveFixtureOptions {
  /** isPointBlocked の判定（既定は常に false） */
  pointBlocked?: (x: number, y: number, radius: number) => boolean;
  /** getGroundElevationAt の戻り値（既定は 0） */
  ground?: (x: number, y: number, z: number) => number;
  /** カークラッシャーの位置 */
  crushers?: ReadonlyArray<{ x: number; y: number }>;
}

/** 偽ワールドへの呼び出し記録 */
export interface DriveCallLog {
  /** npcManager.handleCarjack の引数 */
  carjacks: Array<{ vehicleId: string; thiefId: string }>;
  /** addCrimeScore の引数 */
  crimes: Array<{ playerId: string; amount: number }>;
  /** rules.addActionPoints の引数 */
  points: Array<{ playerId: string; amount: number }>;
  /** isPointBlocked の引数 */
  blockedQueries: Array<{ x: number; y: number; radius: number }>;
  /** getGroundElevationAt の引数 */
  groundQueries: Array<{ x: number; y: number; z: number }>;
  /** combat.fireWaterCannon の引数 */
  waterCannons: Array<{ vehicleId: string; dt: number }>;
}

/** 運転コントローラの private メソッドを直接検証するためのビュー */
export interface DriveControllerInternals {
  /** ドリフト残時間 */
  driftTimers: Map<string, number>;
  /** ステア平滑化 */
  smoothPlayerSteer(vehicleId: string, rawSteer: number, dt: number): number;
}

/**
 * 運転コントローラ用の車両を作る（既定は sedan・静止・東向き・HP100/100・無人）。
 * @param over 上書きするフィールド
 * @returns 車両
 */
export function makeDriveVehicle(over: Partial<VehicleActor> = {}): VehicleActor {
  return makeColliderVehicle({
    maxHp: 100,
    exploded: false,
    burnGraceTimer: 0,
    isPoliceNpc: false,
    aiDriver: null,
    policeTargetId: null,
    doorTimer: 0,
    honking: false,
    turretAngle: 0,
    turretHullAngle: over.angle ?? 0,
    gear: 1,
    throttleActive: false,
    braking: false,
    handbraking: false,
    sirenActive: false,
    vehicleWeapon: null,
    vehicleWeaponAmmo: 0,
    vehicleFireCooldown: 0,
    bombTimer: 0,
    wreckTimer: 0,
    ...over,
  } as Partial<VehicleActor>);
}

/**
 * 運転コントローラ用のプレイヤーを作る（既定は徒歩・生存・手配度0）。
 * @param over 上書きするフィールド
 * @returns プレイヤー
 */
export function makeDrivePlayer(over: Partial<PlayerEntity> = {}): PlayerEntity {
  return {
    id: 'p1',
    x: 0,
    y: 0,
    z: 0,
    vz: 0,
    radius: 0.4,
    alive: true,
    vehicleId: null,
    pendingExit: false,
    stunTimer: 0,
    wantedLevel: 0,
    lastSpecialPressed: false,
    ...over,
  } as unknown as PlayerEntity;
}

/**
 * 入力状態を作る。
 * @param moveX 左右入力
 * @param moveY 前後入力（負が前進）
 * @param actions InputAction のビット和
 * @returns 入力状態
 */
export function driveInput(moveX = 0, moveY = 0, actions = 0): PlayerInputState {
  return { seq: 0, moveX, moveY, aimAngle: 0, actions };
}

/**
 * VehicleDriveController を偽ワールドの上に組み立てる。
 * 実マップを使わず、壁判定・接地高さ・クラッシャーを初期条件どおりに返し、呼び出し引数を記録する。
 * @param opts 初期条件
 * @returns コントローラ、その内部ビュー、偽ワールド、呼び出し記録
 */
export function createDriveFixture(opts: DriveFixtureOptions = {}) {
  const log: DriveCallLog = {
    carjacks: [],
    crimes: [],
    points: [],
    blockedQueries: [],
    groundQueries: [],
    waterCannons: [],
  };
  let seq = 0;
  const world = {
    vehicles: new Map<string, VehicleActor>(),
    players: new Map<string, PlayerEntity>(),
    npcManager: {
      pedestrians: [] as Array<{ alive: boolean; role: string; x: number; y: number }>,
      /**
       * カージャック処理（引数を記録する）
       * @param v 対象車両
       * @param thiefId 強奪者ID
       */
      handleCarjack(v: VehicleActor, thiefId: string): void {
        log.carjacks.push({ vehicleId: v.id, thiefId });
      },
    },
    /**
     * 犯罪スコア加算（引数を記録する）
     * @param playerId プレイヤーID
     * @param amount 加算量
     */
    addCrimeScore(playerId: string, amount: number): void {
      log.crimes.push({ playerId, amount });
    },
    rules: {
      /**
       * アクションポイント加算（引数を記録する）
       * @param playerId プレイヤーID
       * @param amount 加算量
       */
      addActionPoints(playerId: string, amount: number): void {
        log.points.push({ playerId, amount });
      },
    },
    recentScorePopups: [] as Array<Record<string, unknown>>,
    recentHudNotices: [] as Array<Record<string, unknown>>,
    projectiles: [] as Array<Record<string, unknown>>,
    hazards: [] as Array<Record<string, unknown>>,
    map: { crushers: opts.crushers ?? [] },
    /**
     * 点の壁判定（呼び出しを記録し、初期条件の判定を返す）
     * @param x X座標
     * @param y Y座標
     * @param radius 判定半径
     * @returns 壁なら true
     */
    isPointBlocked(x: number, y: number, radius: number): boolean {
      log.blockedQueries.push({ x, y, radius });
      return opts.pointBlocked?.(x, y, radius) ?? false;
    },
    /**
     * 接地高さ取得（呼び出しを記録し、初期条件の高さを返す）
     * @param x X座標
     * @param y Y座標
     * @param z 基準高さ
     * @returns 接地高さ
     */
    getGroundElevationAt(x: number, y: number, z: number): number {
      log.groundQueries.push({ x, y, z });
      return opts.ground?.(x, y, z) ?? 0;
    },
    /**
     * エンティティID採番（接頭辞ごとの連番）
     * @param prefix 接頭辞
     * @returns 採番したID
     */
    allocateEntityId(prefix: string): string {
      seq++;
      return `${prefix}-${seq}`;
    },
    combat: {
      /**
       * 放水発射（引数を記録する）
       * @param v 放水車
       * @param dt 経過秒
       */
      fireWaterCannon(v: VehicleActor, dt: number): void {
        log.waterCannons.push({ vehicleId: v.id, dt });
      },
    },
  };
  const ctrl = new VehicleDriveController(world as unknown as IWorldState);
  const internals = ctrl as unknown as DriveControllerInternals;
  return { ctrl, internals, world, log };
}
