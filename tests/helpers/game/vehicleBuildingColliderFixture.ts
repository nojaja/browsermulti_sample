import type { BarrierZones } from '../../../src/domain/road/barrierZones';
import { VehicleBuildingCollider } from '../../../src/game-app/game/systems/vehicle/VehicleBuildingCollision';
import type { VehicleActor } from '../../../src/game-app/game/VehicleActor';
import type { IWorldState } from '../../../src/game-app/game/WorldTypes';
import type { BuildingCollisionBox } from '../../../src/map/MapTypes';

/** 建物衝突ソルバ単体テスト用フィクスチャの初期条件 */
export interface ColliderFixtureOptions {
  /** isTileBlockedForZ が true を返すタイル（"tx,ty"） */
  blockedTiles?: ReadonlyArray<string>;
  /** isBuildingTile が true を返すタイル（"tx,ty"）。'*' を含めるとすべて true */
  buildingTiles?: ReadonlyArray<string>;
  /** getActiveBuildingBoxesNear が返す建物ボックス */
  boxes?: ReadonlyArray<Partial<BuildingCollisionBox>>;
  /** isPointBlocked の判定（既定は常に false） */
  pointBlocked?: (x: number, y: number, radius: number) => boolean;
  /** 押し出し対象となる車両 */
  vehicles?: ReadonlyArray<VehicleActor>;
  /** プレイ可能境界 */
  playableBounds?: { hasBorder: boolean; minX: number; maxX: number; minY: number; maxY: number };
  barriers?: BarrierZones;
  /** 登録済みプレイヤー ID */
  playerIds?: ReadonlyArray<string>;
}

/** mapQuery 呼び出しの記録 */
export interface ColliderCallLog {
  /** isTileBlockedForZ の引数列 */
  tileQueries: Array<{ tx: number; ty: number; z: number; x: number; y: number; radius: number }>;
  /** getActiveBuildingBoxesNear の引数列 */
  boxQueries: Array<{ minX: number; maxX: number; minY: number; maxY: number; z: number }>;
  /** isPointBlocked の引数列 */
  pointQueries: Array<{ x: number; y: number; radius: number }>;
}

/**
 * 車両のフェイクを作る（既定は sedan・静止・東向き・HP100）。
 * @param over 上書きするフィールド
 * @returns 車両
 */
export function makeColliderVehicle(over: Partial<VehicleActor> = {}): VehicleActor {
  return {
    id: 'car',
    category: 'taxi',
    x: 0,
    y: 0,
    z: 0,
    angle: 0,
    vx: 0,
    vy: 0,
    hp: 100,
    damageMask: 0,
    hitFlashTimer: 0,
    driverId: null,
    isNpc: false,
    ...over,
  } as unknown as VehicleActor;
}

/**
 * VehicleBuildingCollider を偽ワールドの上に組み立てる。
 * 実マップを使わず、タイル・ボックス・点判定を初期条件どおりに返し、呼び出し引数を記録する。
 * @param opts 初期条件
 * @returns ソルバ、偽ワールド、呼び出し記録
 */
export function createColliderFixture(opts: ColliderFixtureOptions = {}) {
  const blocked = new Set(opts.blockedTiles ?? []);
  const building = new Set(opts.buildingTiles ?? []);
  const log: ColliderCallLog = { tileQueries: [], boxQueries: [], pointQueries: [] };
  const vehicles = new Map<string, VehicleActor>();
  for (const v of opts.vehicles ?? []) vehicles.set(v.id, v);
  const recentSparks: Array<Record<string, unknown>> = [];
  const world = {
    vehicles,
    recentSparks,
    players: new Map((opts.playerIds ?? []).map((id) => [id, { id }])),
    map: { tileSize: 4, playableBounds: opts.playableBounds, barriers: opts.barriers },
    /**
     * 点の壁判定（呼び出しを記録し、初期条件の判定を返す）
     * @param x X座標
     * @param y Y座標
     * @param radius 判定半径
     * @returns 壁なら true
     */
    isPointBlocked(x: number, y: number, radius: number): boolean {
      log.pointQueries.push({ x, y, radius });
      return opts.pointBlocked?.(x, y, radius) ?? false;
    },
    mapQuery: {
      surface: {
        /**
         * 建物タイル判定
         * @param tx タイルX
         * @param ty タイルY
         * @returns 建物タイルなら true
         */
        isBuildingTile(tx: number, ty: number): boolean {
          return building.has('*') || building.has(`${tx},${ty}`);
        },
      },
      /**
       * 高さ考慮のタイル通行不可判定（呼び出しを記録する）
       * @param tx タイルX
       * @param ty タイルY
       * @param z 車両高さ
       * @param x 車両X
       * @param y 車両Y
       * @param radius 判定半径
       * @returns 通行不可なら true
       */
      isTileBlockedForZ(tx: number, ty: number, z: number, x: number, y: number, radius: number): boolean {
        log.tileQueries.push({ tx, ty, z, x, y, radius });
        return blocked.has(`${tx},${ty}`);
      },
      /**
       * 近傍の建物ボックス取得（呼び出しを記録する）
       * @param minX 範囲最小X
       * @param maxX 範囲最大X
       * @param minY 範囲最小Y
       * @param maxY 範囲最大Y
       * @param z 車両高さ
       * @returns 初期条件の建物ボックス
       */
      getActiveBuildingBoxesNear(
        minX: number,
        maxX: number,
        minY: number,
        maxY: number,
        z: number,
      ): ReadonlyArray<Partial<BuildingCollisionBox>> {
        log.boxQueries.push({ minX, maxX, minY, maxY, z });
        return opts.boxes ?? [];
      },
    },
  };
  const collider = new VehicleBuildingCollider(world as unknown as IWorldState);
  return { collider, world, log, recentSparks };
}
