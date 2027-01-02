import { vi } from 'vitest';
import { createVehicleActor, type VehicleActor } from '../../../src/game-app/game/VehicleActor';
import type { IWorldState, PlayerEntity } from '../../../src/game-app/game/WorldTypes';
import { VEHICLES } from '../../../src/game-app/game/constants';
import type { VehicleBuildingCollider } from '../../../src/game-app/game/systems/vehicle/VehicleBuildingCollision';
import { VehicleCombatAndPairResolver } from '../../../src/game-app/game/systems/vehicle/VehiclePairCollisionAndExplosion';

/** 平面のベクトル */
export type Vec = readonly [number, number];

/** 車種ごとの半分の長さと幅 */
export const HALF = Object.fromEntries(
  Object.entries(VEHICLES).map(([id, s]) => [id, [s.lengthMeters / 2, s.widthMeters / 2] as Vec]),
);

export const [TL, TW] = HALF.taxi;

/**
 * 内積
 * @param p ベクトル
 * @param q ベクトル
 * @returns 内積
 */
export function dot(p: Vec, q: Vec): number {
  return p[0] * q[0] + p[1] * q[1];
}

/**
 * 回転
 * @param p ベクトル
 * @param rad 角度
 * @returns 回転後のベクトル
 */
export function rotate(p: Vec, rad: number): Vec {
  return [dot(p, [Math.cos(rad), -Math.sin(rad)]), dot(p, [Math.sin(rad), Math.cos(rad)])];
}

/**
 * 車両を作る（既定は原点で東向きに静止したタクシー）
 * @param over 上書きする値
 * @returns 車両
 */
export function car(over: Partial<VehicleActor> = {}): VehicleActor {
  const v = createVehicleActor(over.category ?? 'taxi', over.id ?? 'a', undefined, 0, 0, 0);
  return Object.assign(v, { hp: 100, maxHp: 100 }, over);
}

/**
 * 徒歩のプレイヤーを作る
 * @param over 上書きする値
 * @returns プレイヤー
 */
export function person(over: Partial<PlayerEntity> = {}): PlayerEntity {
  return {
    id: 'p',
    alive: true,
    x: 0,
    y: 0,
    z: 0,
    radius: 0.4,
    vehicleId: null,
    stunTimer: 0,
    ...over,
  } as PlayerEntity;
}

/**
 * 最小限の世界の上に衝突の解決を組み立てる
 * @param vehicles 車両
 * @param players プレイヤー
 * @returns 世界の記録と解決器
 */
export function setup(vehicles: VehicleActor[] = [], players: PlayerEntity[] = []) {
  const world = {
    vehicles: new Map(vehicles.map((v) => [v.id, v])),
    players: new Map(players.map((p) => [p.id, p])),
    isPointBlocked: vi.fn((_x: number, _y: number, _r: number) => false),
    damagePlayer: vi.fn(),
    addCrimeScore: vi.fn(),
    triggerExplosionEvent: vi.fn(),
    recentVehicleRunOvers: [] as unknown[],
    recentCollisions: [] as unknown[],
    recentSparks: [] as unknown[],
    npcManager: { handleVehicleExploded: vi.fn() },
    rules: { config: { copsEnabled: true } },
  };
  const building = vi.fn();
  const collider = { resolveVehicleBuildingCollisions: building } as unknown as VehicleBuildingCollider;
  return { world, building, resolver: new VehicleCombatAndPairResolver(world as unknown as IWorldState, collider) };
}
