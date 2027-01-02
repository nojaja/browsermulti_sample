import { vi } from 'vitest';
import { NpcPedestrianActor, PlayerActor } from '../../../src/game-app/game/CharacterActor';
import type { VehicleCategory } from '../../../src/game-app/game/constants';
import type { NpcDriverAI } from '../../../src/game-app/game/npc/NpcTypes';
import { PoliceDispatchSystem } from '../../../src/game-app/game/npc/police/PoliceDispatchSystem';
import { StandardVehicle, type VehicleActor } from '../../../src/game-app/game/VehicleActor';
import type { INpcVehicleManager, IWorldState } from '../../../src/game-app/game/WorldTypes';
import { type CityMapData, ROAD_ARROW_RIGHT, ROAD_ARROW_UP, TileType } from '../../../src/map/MapData';

/** 警察派遣テスト用マップの横タイル数 */
export const SCENE_MAP_WIDTH = 40;
/** 警察派遣テスト用マップの縦タイル数 */
export const SCENE_MAP_HEIGHT = 35;
/** 警察派遣テスト用マップのタイルサイズ */
export const SCENE_TILE_SIZE = 4;

/**
 * 派遣ルールのみを進めるために、地形・乱数・NPC生成の入出力を固定する。
 * @param wanted 対象の手配度
 * @returns ワールド、派遣システム、NPC生成の記録
 */
export function dispatchScene(wanted = 1) {
  const target = new PlayerActor({ id: 'target', name: 'Target', isBot: false, colorIndex: 0, x: 60, y: 60 });
  target.wantedLevel = wanted;
  const vehicles = new Map<string, VehicleActor>();
  const pedestrians: NpcPedestrianActor[] = [];
  const tileCount = SCENE_MAP_WIDTH * SCENE_MAP_HEIGHT;
  const map = {
    width: SCENE_MAP_WIDTH,
    height: SCENE_MAP_HEIGHT,
    tileSize: SCENE_TILE_SIZE,
    tiles: new Uint8Array(tileCount).fill(TileType.ROAD),
    roadArrows: new Uint8Array(tileCount),
    facilityZones: [],
  } as unknown as CityMapData;
  const outside = vi.fn().mockReturnValue(false);
  const damage = vi.fn();
  const avoidance = vi.fn().mockReturnValue(false);
  const world = {
    players: new Map([[target.id, target]]),
    vehicles,
    map,
    elapsedSec: 0,
    random: { next: vi.fn().mockReturnValue(0.99) },
    rules: { config: { copsEnabled: true } },
    laneNetwork: null,
    isOutsideAllPlayersVisibility: outside,
    damagePlayer: damage,
    isPointBlocked: vi.fn().mockReturnValue(false),
    getGroundElevationAt: vi.fn().mockReturnValue(0),
  } as unknown as IWorldState;
  const spawnVehicle = vi.fn<INpcVehicleManager['spawnNpcVehicle']>((category, x, y, angle, role) => {
    const v = new StandardVehicle(category, `v${vehicles.size}`, undefined, x, y, angle);
    v.aiDriver = { role, state: 'patrol', crewDeployed: false } as NpcDriverAI;
    vehicles.set(v.id, v);
    return v;
  });
  const spawnPed = vi.fn<INpcVehicleManager['spawnPedestrian']>((role, x, y, _gang, weaponId) => {
    const p = new NpcPedestrianActor({ id: `ped${pedestrians.length}`, role, x, y, weaponId });
    pedestrians.push(p);
    return p;
  });
  const maxSpeed = vi.fn().mockReturnValue(20);
  const manager = {
    pedestrians,
    spawnNpcVehicle: spawnVehicle,
    spawnPedestrian: spawnPed,
    getEffectiveMaxSpeed: maxSpeed,
    trafficManager: { tryObstacleAvoidance: avoidance },
  } as unknown as INpcVehicleManager;
  return {
    world,
    map,
    target,
    outside,
    damage,
    avoidance,
    spawnVehicle,
    spawnPed,
    pedestrians,
    maxSpeed,
    manager,
    dispatch: new PoliceDispatchSystem(world, manager),
  };
}

/** dispatchScene が返すテストシーン */
export type DispatchScene = ReturnType<typeof dispatchScene>;

/**
 * 対象を追跡中の車両を指定位置に置く。
 * @param scene 対象シーン
 * @param category 車種
 * @param x 車両 X 座標
 * @param y 車両 Y 座標
 * @returns 追跡車両
 */
export function addPursuer(scene: DispatchScene, category: VehicleCategory, x: number, y: number) {
  const vehicle = scene.spawnVehicle(category, x, y, 0, 'police');
  vehicle.isPoliceNpc = true;
  vehicle.policeTargetId = scene.target.id;
  vehicle.sirenActive = true;
  return vehicle;
}

/**
 * 全タイルを公園（車道でも歩道でもない）にして、視界外判定を常に真にする。
 * @param scene 対象シーン
 */
export function openParkScene(scene: DispatchScene): void {
  scene.map.tiles.fill(TileType.PARK);
  scene.outside.mockReturnValue(true);
}

/**
 * 指定列の全行を南北方向の車道にする。
 * @param map 対象マップ
 * @param tx 車道にするタイル列
 */
export function paintNorthSouthRoad(map: CityMapData, tx: number): void {
  for (let ty = 0; ty < map.height; ty++) {
    map.tiles[ty * map.width + tx] = TileType.ROAD;
    map.roadArrows[ty * map.width + tx] = ROAD_ARROW_UP;
  }
}

/**
 * 指定行の全列を東西方向の車道にする。
 * @param map 対象マップ
 * @param ty 車道にするタイル行
 */
export function paintEastWestRoad(map: CityMapData, ty: number): void {
  for (let tx = 0; tx < map.width; tx++) {
    map.tiles[ty * map.width + tx] = TileType.ROAD;
    map.roadArrows[ty * map.width + tx] = ROAD_ARROW_RIGHT;
  }
}

/**
 * 配置済みロードブロック車両を取り出す。
 * @param scene 対象シーン
 * @returns ロードブロック車両の配列
 */
export function roadblockVehicles(scene: DispatchScene): VehicleActor[] {
  return [...scene.world.vehicles.values()].filter((v) => v.isRoadblock);
}
