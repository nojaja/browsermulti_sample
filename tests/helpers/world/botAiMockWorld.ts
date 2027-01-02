import { vi } from 'vitest';
import { BotAiController } from '../../../src/game-app/game/systems/bot/BotAiController';
import type { PathPoint } from '../../../src/game-app/game/systems/bot/BotPathfinder';
import type { IWorldState, PickupEntity, PlayerEntity, VehicleActor } from '../../../src/game-app/game/WorldTypes';
import { TileType } from '../../../src/map/MapData';
import { botParts } from '../game/botParts';

export type FindPathMock = (
  sx: number,
  sy: number,
  gx: number,
  gy: number,
  opts: { clearanceRadius: number; currentZ?: number; excludeVehicleId?: string | null; preferRoad?: boolean },
) => PathPoint[];

export interface BotAiTestAccess {
  pathfinder: { findPath: ReturnType<typeof vi.fn<FindPathMock>> };
  botVehicleExitCooldown: Map<string, number>;
  updateStuckRecovery(bot: PlayerEntity, dt: number, wantsMove: boolean, desiredAngle: number): number | null;
}

export interface FakeWorld {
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
export function makeHarness(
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
export function addPlayer(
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
export function addVehicle(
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
