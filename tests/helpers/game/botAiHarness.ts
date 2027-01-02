import { vi } from 'vitest';
import { BotAiController } from '../../../src/game-app/game/systems/bot/BotAiController';
import type { PathPoint } from '../../../src/game-app/game/systems/bot/BotPathfinder';
import type { IWorldState, PickupEntity, PlayerEntity, VehicleActor } from '../../../src/game-app/game/WorldTypes';
import { botParts } from './botParts';

/** 障害物判定で塞ぐ座標（半径を指定した場合は半径も一致した問い合わせのみ塞ぐ）。 */
export interface BlockedPoint {
  x: number;
  y: number;
  r?: number;
}

/** BotAiController が参照するワールドの最小フェイク。 */
export interface FakeWorld {
  vehicles: Map<string, VehicleActor>;
  players: Map<string, PlayerEntity>;
  pickups: PickupEntity[];
  random: { next: () => number };
  controlPreset?: 'type1' | 'casual';
  blocked: BlockedPoint[];
  isPointBlocked: (x: number, y: number, r: number, z?: number) => boolean;
  getGroundElevationAt: (x: number, y: number, z?: number) => number;
  /** テストごとに追加する任意の参照（map / npcManager / vehicleMissions / getTileAtWorld など） */
  [key: string]: unknown;
}

/** テストで共有するコントローラとフェイクの組。 */
export interface BotHarness<I> {
  world: FakeWorld;
  ctrl: BotAiController;
  internals: I;
  findPath: ReturnType<typeof vi.fn>;
}

/** createBotHarness のオプション。 */
export interface BotHarnessOptions {
  /** world.random.next() が返す固定値 */
  random?: number;
  /** 操作プリセット（既定 casual） */
  preset?: 'type1' | 'casual';
  /** findPath スタブが返す経路 */
  path?: PathPoint[];
}

const EPS = 1e-9;

/**
 * 2 値がほぼ等しいかを判定する。
 * @param a 値 A
 * @param b 値 B
 * @returns 誤差 1e-9 以内なら true
 */
export function near(a: number, b: number): boolean {
  return Math.abs(a - b) < EPS;
}

/**
 * フェイクワールドとパス探索スタブを備えた BotAiController を生成する。
 * @param options 乱数値・操作プリセット・パス探索結果
 * @returns テスト用ハーネス（internals は非公開メンバーへアクセスするための型 I として返す）
 */
export function createBotHarness<I>(options: BotHarnessOptions = {}): BotHarness<I> {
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
    /**
     * 地面の標高（平らな街）
     * @returns 0
     */
    getGroundElevationAt: () => 0,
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
  const internals = botParts<I>(ctrl);
  const findPath = vi.fn(() => (options.path ?? []).map((p) => ({ ...p })));
  (internals as unknown as { pathfinder: unknown }).pathfinder = { findPath };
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
export function addPlayer<I>(
  h: BotHarness<I>,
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
export function addVehicle<I>(
  h: BotHarness<I>,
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
    exploded: false,
    category: 'taxi',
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
export function polar(x: number, y: number, angle: number, dist: number): { x: number; y: number } {
  return { x: x + Math.cos(angle) * dist, y: y + Math.sin(angle) * dist };
}

/**
 * プレイ可能境界付きのマップをフェイクワールドへ設定する。
 * @param world フェイクワールド
 * @param bounds プレイ可能境界
 * @param bounds.minX 最小X
 * @param bounds.maxX 最大X
 * @param bounds.minY 最小Y
 * @param bounds.maxY 最大Y
 * @param size マップの幅・高さ（タイル数。tileSize は 1）
 */
export function setPlayableBounds(
  world: FakeWorld,
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
  size = 200,
): void {
  world.map = { width: size, height: size, tileSize: 1, playableBounds: { hasBorder: true, ...bounds } };
}
