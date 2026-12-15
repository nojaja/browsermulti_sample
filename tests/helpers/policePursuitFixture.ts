import { vi } from 'vitest';
import { PlayerActor } from '../../src/game-app/game/CharacterActor';
import type { NpcDriverAI } from '../../src/game-app/game/npc/NpcTypes';
import {
  computePlayerBasis,
  computePoliceRelativeMetrics,
  evaluatePoliceTacticalStep,
  type TacticalPursuitStep,
} from '../../src/game-app/game/npc/PolicePursuitTactics';
import { StandardVehicle, type VehicleActor } from '../../src/game-app/game/VehicleActor';
import type { IWorldState } from '../../src/game-app/game/WorldTypes';
import { TileType } from '../../src/map/MapData';

/** ターゲットの向き（北向き） */
export const NORTH = Math.PI / 2;

/**
 * 追跡車両の基本ステートを生成する。
 * @param overrides シナリオで指定する状態
 * @returns 追跡中のドライバー状態
 */
export function trackingDriver(overrides: Partial<NpcDriverAI> = {}): NpcDriverAI {
  return {
    role: 'police',
    state: 'pursuing',
    aggression: true,
    maxDriveSpeed: null,
    stayInCar: true,
    useCarWeapon: false,
    isAggressivePersonality: false,
    isDummyTraffic: false,
    stateTimer: 0,
    stopLineCooldown: 0,
    lastTileKey: '',
    threatSearch: 'line_of_sight',
    threatReaction: 'attack',
    crewDeployed: false,
    ...overrides,
  };
}

/**
 * ターゲットは常に (40, 40) で北向きとし、車両の位置はターゲット基準で指定する。
 * @param id 車両 ID
 * @param forward 前方距離
 * @param lateral 側方距離（ターゲット右方向が正）
 * @param ai ドライバー状態
 * @returns 北向きで速度 0 の追跡車両
 */
export function patrol(id: string, forward: number, lateral: number, ai?: NpcDriverAI): StandardVehicle {
  const vehicle = new StandardVehicle('police', id, undefined, 40 - lateral, 40 + forward, NORTH);
  vehicle.aiDriver = ai;
  return vehicle;
}

/**
 * 追跡判断に必要な地図（20×20 タイル・全車道）・車両一覧・乱数を用意する。
 * @param targetSpeed ターゲットの北向き速度
 * @param wanted 手配度
 * @returns 追跡シナリオに共通の入力
 */
export function pursuitWorld(targetSpeed = 12, wanted = 3) {
  const target = new PlayerActor({
    id: 'target',
    name: 'Target',
    isBot: false,
    colorIndex: 0,
    x: 40,
    y: 40,
    angle: NORTH,
  });
  target.vy = targetSpeed;
  target.wantedLevel = wanted;
  const sedan = new StandardVehicle('sedan', 'target-car', undefined, target.x, target.y, NORTH);
  target.vehicleId = sedan.id;
  const tiles = Array.from({ length: 400 }, () => TileType.ROAD);
  const next = vi.fn().mockReturnValue(0.99);
  const vehicles = new Map<string, VehicleActor>([[sedan.id, sedan]]);
  const world = {
    map: { tileSize: 4, width: 20, height: 20, tiles },
    vehicles,
    random: { next },
  } as unknown as IWorldState;
  return { world, target, next, tiles, vehicles };
}

/**
 * 指定車両について戦術FSMを1ステップ評価する。
 * @param scene pursuitWorld の戻り値
 * @param cop 評価する警察車両（aiDriver 必須）
 * @param squad 追跡隊列
 * @param dt 経過時間（秒）
 * @returns 戦術操舵ステップ
 */
export function stepCop(
  scene: ReturnType<typeof pursuitWorld>,
  cop: VehicleActor,
  squad: VehicleActor[] = [cop],
  dt = 0.1,
): TacticalPursuitStep {
  const { world, target } = scene;
  const speed = Math.hypot(target.vx, target.vy);
  const metrics = computePoliceRelativeMetrics(cop, target, computePlayerBasis(target, speed));
  const dist = Math.hypot(cop.x - target.x, cop.y - target.y);
  return evaluatePoliceTacticalStep(world, cop, cop.aiDriver!, target, squad, metrics, dist, speed, dt);
}
