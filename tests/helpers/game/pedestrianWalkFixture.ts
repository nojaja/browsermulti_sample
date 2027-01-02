import { afterAll, beforeEach, vi } from 'vitest';
import { NpcPedestrianActor } from '../../../src/game-app/game/CharacterActor';
import type { NpcPedRole } from '../../../src/game-app/game/npc/NpcTypes';
import type { PedestrianSpatialDodge } from '../../../src/game-app/game/npc/pedestrian/PedestrianSpatialDodge';
import { getTrafficLightState } from '../../../src/game-app/game/npc/RoadNavigation';
import type {
  INpcVehicleManager,
  IWorldState,
  NpcPedestrian,
  VehicleActor,
} from '../../../src/game-app/game/WorldTypes';
import { TileType } from '../../../src/map/MapData';
import type { TrafficLightZone } from '../../../src/map/MapTypes';

vi.mock('../../../src/game-app/game/npc/pedestrian/PedestrianRoadRules', () => ({
  canStartCrossing: vi.fn(() => false),
  decidePedestrianRoadWalk: vi.fn(() => 'continue'),
  turnAlongSidewalk: vi.fn(),
}));

// vitest は isolate: false のため、同じワーカーで先に走った別ファイルが実モジュールの
// PedestrianWalkAndCarTheft を読み込み済みだと上のモックが効かない。
// モジュールキャッシュを捨ててから読み込み、必ずモック版の道路ルールに結びつける。
vi.resetModules();
const { canStartCrossing, decidePedestrianRoadWalk, turnAlongSidewalk } =
  await import('../../../src/game-app/game/npc/pedestrian/PedestrianRoadRules');
const { PedestrianWalkAndCarTheft } =
  await import('../../../src/game-app/game/npc/pedestrian/PedestrianWalkAndCarTheft');
// このファイルで読み込んだモック版モジュールを共有キャッシュに残さず、後続ファイルへ漏らさない
afterAll(() => {
  vi.resetModules();
});

/** テスト用の簡易マップ */
interface TestMap {
  width: number;
  height: number;
  tileSize: number;
  tiles: TileType[];
  trafficLightZones: TrafficLightZone[];
}

/** テスト用の簡易車線ネットワーク */
interface TestLaneNetwork {
  nodes: Map<string, { x: number; y: number }>;
  paths: Map<string, { fromNodeId?: string; toNodeId?: string }>;
}

/** 歩行AIが参照するワールドの最小スタブ */
interface WorldStub {
  map: TestMap;
  laneNetwork: TestLaneNetwork | null;
  roadSurfaces: object | null;
  elapsedSec: number;
  vehicles: Map<string, VehicleActor>;
  randomValue: number;
  random: { next: () => number };
  forceExitVehicle: ReturnType<typeof vi.fn>;
  moveActorOnFoot: ReturnType<typeof vi.fn>;
  isPointBlocked: ReturnType<typeof vi.fn>;
}

/** NPC管理の最小スタブ */
interface ManagerStub {
  scrambleCrowd: { updateWaiting: ReturnType<typeof vi.fn>; steerWalker: ReturnType<typeof vi.fn> };
  getRespect: ReturnType<typeof vi.fn>;
  peekSeq: ReturnType<typeof vi.fn>;
}

/** 回避処理の最小スタブ */
interface DodgeStub {
  approachVehicleToEnter: ReturnType<typeof vi.fn>;
  steerPedAroundObstaclesWithAngle: ReturnType<typeof vi.fn>;
}

/** 生存プレイヤーの簡易情報 */
interface AlivePlayer {
  id: string;
  x: number;
  y: number;
  wantedLevel: number;
  invisTimer: number;
  vehicleId: string | null;
}

/**
 * 指定タイルで埋めたマップを作る
 * @param fill - 全タイルの種別
 * @param tileSize - タイルの一辺 [m]
 * @param size - 縦横のタイル数
 * @returns テスト用マップ
 */
function makeMap(fill: TileType, tileSize = 4, size = 10): TestMap {
  return {
    width: size,
    height: size,
    tileSize,
    tiles: Array.from({ length: size * size }, () => fill),
    trafficLightZones: [],
  };
}

/**
 * マップの1タイルを書き換える
 * @param map - 対象マップ
 * @param tx - タイルX
 * @param ty - タイルY
 * @param tile - 新しい種別
 */
function setTile(map: TestMap, tx: number, ty: number, tile: TileType): void {
  map.tiles[ty * map.width + tx] = tile;
}

/** 視線を建物で遮るケースの見出し */
const BLOCKED_SIGHT = '建物で視線が切れている';

/**
 * 障害物のない徒歩移動（指定量だけそのまま動かす）
 * @param actor - 動かす歩行者
 * @param dx - X方向の移動量
 * @param dy - Y方向の移動量
 */
function moveFreely(actor: NpcPedestrian, dx: number, dy: number): void {
  actor.x += dx;
  actor.y += dy;
}

/**
 * 歩行AIとスタブ一式を作る
 * @param map - 使用するマップ
 * @returns 歩行AI・ワールド・マネージャー・回避処理・歩行者配列・降車コールバック
 */
function setup(map: TestMap = makeMap(TileType.SIDEWALK)) {
  const world: WorldStub = {
    map,
    laneNetwork: null,
    roadSurfaces: null,
    elapsedSec: 0,
    vehicles: new Map(),
    randomValue: 0,
    random: {
      /**
       * テストで指定した固定の乱数値を返す
       * @returns 乱数値
       */
      next: () => world.randomValue,
    },
    forceExitVehicle: vi.fn(),
    moveActorOnFoot: vi.fn(moveFreely),
    isPointBlocked: vi.fn(() => false),
  };
  const manager: ManagerStub = {
    scrambleCrowd: { updateWaiting: vi.fn(() => false), steerWalker: vi.fn(() => false) },
    getRespect: vi.fn(() => 0),
    peekSeq: vi.fn(() => 0),
  };
  const dodge: DodgeStub = {
    approachVehicleToEnter: vi.fn(() => true),
    steerPedAroundObstaclesWithAngle: vi.fn((_ped: NpcPedestrian, angle: number) => angle),
  };
  const pedestrians: NpcPedestrian[] = [];
  const eject = vi.fn(() => null);
  const ai = new PedestrianWalkAndCarTheft(
    world as unknown as IWorldState,
    manager as unknown as INpcVehicleManager,
    pedestrians,
    dodge as unknown as PedestrianSpatialDodge,
    eject,
  );
  return { ai, world, manager, dodge, pedestrians, eject };
}

/**
 * 歩行NPCを作る
 * @param role - 役割
 * @param x - X座標
 * @param y - Y座標
 * @param extra - 追加の初期値
 * @returns 歩行NPC
 */
function makePed(role: NpcPedRole, x: number, y: number, extra: Partial<NpcPedestrian> = {}): NpcPedestrian {
  const ped = new NpcPedestrianActor({ id: extra.id ?? 'ped_5', role, x, y });
  Object.assign(ped, extra);
  return ped;
}

/**
 * 車両スタブを作る
 * @param id - 車両ID
 * @param extra - 追加の値
 * @returns 車両
 */
function makeVehicle(id: string, extra: Record<string, unknown> = {}): VehicleActor {
  return {
    id,
    category: 'taxi',
    exploded: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    isNpc: false,
    driverId: null,
    doorTimer: 0,
    ...extra,
  } as unknown as VehicleActor;
}

/**
 * 生存プレイヤー情報を作る
 * @param extra - 上書きする値
 * @returns プレイヤー情報
 */
function makePlayer(extra: Partial<AlivePlayer> = {}): AlivePlayer {
  return { id: 'p1', x: 0, y: 0, wantedLevel: 0, invisTimer: 0, vehicleId: null, ...extra };
}

/**
 * 東向き車両から見た信号が指定の状態になる経過時間を探す
 * @param tl - 信号
 * @param want - 欲しい状態
 * @param heading - 向き [rad]
 * @returns 経過時間 [s]
 */
function timeWhenLight(tl: TrafficLightZone, want: 'red' | 'green', heading: number): number {
  for (let t = 0; t < tl.cycleSec; t += 0.5) {
    if (getTrafficLightState(tl, t, heading) === want) return t;
  }
  throw new Error(`信号が ${want} になる時刻がない`);
}

/**
 * 指定座標に信号を置く
 * @param map - 対象マップ
 * @param x - X座標
 * @param y - Y座標
 * @returns 信号
 */
function placeLight(map: TestMap, x: number, y: number): TrafficLightZone {
  const tl: TrafficLightZone = { id: 'tl1', x, y, radius: 0.3, cycleSec: 62, phaseOffsetSec: 0 };
  map.trafficLightZones.push(tl);
  return tl;
}

beforeEach(() => {
  vi.mocked(canStartCrossing).mockReset().mockReturnValue(false);
  vi.mocked(decidePedestrianRoadWalk).mockReset().mockReturnValue('continue');
  vi.mocked(turnAlongSidewalk).mockReset();
});

export {
  canStartCrossing,
  decidePedestrianRoadWalk,
  turnAlongSidewalk,
  type TestMap,
  makeMap,
  setTile,
  BLOCKED_SIGHT,
  setup,
  makePed,
  makeVehicle,
  makePlayer,
  timeWhenLight,
  placeLight,
};
