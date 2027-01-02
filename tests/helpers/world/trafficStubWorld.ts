import { vi } from 'vitest';
import { NpcPedestrianActor, PlayerActor } from '../../../src/game-app/game/CharacterActor';
import type { VehicleCategory } from '../../../src/game-app/game/constants';
import type { NpcDriverAI, NpcPedRole } from '../../../src/game-app/game/npc/NpcTypes';
import { TrafficAvoidance } from '../../../src/game-app/game/npc/traffic/driving/TrafficAvoidance';
import { TrafficDriving } from '../../../src/game-app/game/npc/traffic/driving/TrafficDriving';
import type { TrafficFrameCaches } from '../../../src/game-app/game/npc/traffic/driving/TrafficSteering';
import type { LaneDriver } from '../../../src/game-app/game/npc/traffic/lane/LaneDriving';
import { TrafficSpawner } from '../../../src/game-app/game/npc/traffic/spawning/TrafficSpawner';
import { createVehicleActor, type VehicleActor } from '../../../src/game-app/game/VehicleActor';
import type { INpcVehicleManager, IWorldState } from '../../../src/game-app/game/WorldTypes';
import type { MapZone } from '../../../src/map/MapData';
import { ROAD_ARROW_RIGHT, TileType, type TrafficLightZone } from '../../../src/map/MapTypes';

/** タイル 1 辺の長さ [m]（本番マップと同じ 4m） */
export const STUB_TILE = 4;

/** スタブマップ（交通処理が参照するタイル配列とゾーンだけを持つ）。 */
export interface StubTrafficMap {
  width: number;
  height: number;
  tileSize: number;
  tiles: Uint8Array;
  roadArrows: Uint8Array;
  stopLines: Uint8Array;
  crosswalks: Uint8Array;
  tunnelBlockers: Uint8Array;
  medianTiles: Uint8Array;
  trafficLightZones: TrafficLightZone[];
  facilityZones: Array<{ kind: string; x: number; y: number; radius: number }>;
  hansyaZones: Array<{ id: string; weapons: { basic: string; angry: string; hate: string } }>;
  mapZones: unknown[];
  biomeSpawns?: Record<string, unknown>;
  playableBounds?: { hasBorder: boolean; minX: number; minY: number; maxX: number; maxY: number };
}

/**
 * 交通処理（src/game-app/game/npc/traffic/）が参照する最小限の world。
 * タイルは既定で全面歩道。道路・障害物・視界は各テストで明示的に設定する。
 */
export class TrafficStubWorld {
  readonly players = new Map<string, PlayerActor>();
  readonly vehicles = new Map<string, VehicleActor>();
  readonly map: StubTrafficMap;
  readonly rules = { addActionPoints: vi.fn() };
  readonly trafficRandom = { next: vi.fn(() => 0.5) };
  readonly streetEntrances: unknown[] = [];
  roadSurfaces: { isRoad(x: number, y: number): boolean } | null = null;
  laneNetwork: unknown = null;
  elapsedSec = 0;
  biome = 'none';
  /** 障害物とみなす点の判定（既定はなし） */
  blockedAt: (x: number, y: number) => boolean = vi.fn(() => false);
  /** 全プレイヤーの視界外とみなす点の判定（既定は常に視界外） */
  outsideVisibilityAt: (x: number, y: number) => boolean = vi.fn(() => true);
  readonly isPointBlocked = vi.fn((x: number, y: number, _r?: number, _z?: number) => this.blockedAt(x, y));
  readonly getGroundElevationAt = vi.fn((_x: number, _y: number, _z?: number) => 0);
  readonly isOutsideAllPlayersVisibility = vi.fn((x: number, y: number) => this.outsideVisibilityAt(x, y));

  /**
   * 指定サイズの全面歩道マップを作る。
   * @param width 横タイル数
   * @param height 縦タイル数
   */
  constructor(width = 20, height = 20) {
    const n = width * height;
    this.map = {
      width,
      height,
      tileSize: STUB_TILE,
      tiles: new Uint8Array(n).fill(TileType.SIDEWALK),
      roadArrows: new Uint8Array(n),
      stopLines: new Uint8Array(n),
      crosswalks: new Uint8Array(n),
      tunnelBlockers: new Uint8Array(n),
      medianTiles: new Uint8Array(n),
      trafficLightZones: [],
      facilityZones: [],
      hansyaZones: [],
      mapZones: [],
    };
  }

  /**
   * タイル配列の添字を返す。
   * @param tx タイル X
   * @param ty タイル Y
   * @returns 添字
   */
  idx(tx: number, ty: number): number {
    return ty * this.map.width + tx;
  }

  /**
   * タイルを道路にし、矢印を設定する。
   * @param tx タイル X
   * @param ty タイル Y
   * @param arrow 道路矢印ビットマスク
   */
  setRoad(tx: number, ty: number, arrow = 0): void {
    const i = this.idx(tx, ty);
    this.map.tiles[i] = TileType.ROAD;
    this.map.roadArrows[i] = arrow;
  }

  /**
   * 横一列（tx0..tx1）を同じ矢印の道路にする。
   * @param ty タイル Y
   * @param tx0 開始タイル X
   * @param tx1 終了タイル X（含む）
   * @param arrow 道路矢印
   */
  setRoadRow(ty: number, tx0: number, tx1: number, arrow: number): void {
    for (let tx = tx0; tx <= tx1; tx++) this.setRoad(tx, ty, arrow);
  }

  /**
   * タイルの種類を設定する。
   * @param tx タイル X
   * @param ty タイル Y
   * @param tile タイル種別
   */
  setTile(tx: number, ty: number, tile: TileType): void {
    this.map.tiles[this.idx(tx, ty)] = tile;
  }

  /**
   * タイル中心のワールド座標を返す。
   * @param t タイル座標
   * @returns 中心座標 [m]
   */
  center(t: number): number {
    return (t + 0.5) * STUB_TILE;
  }

  /**
   * ワールド座標のタイル種別（範囲外は建物扱い）。
   * @param wx X [m]
   * @param wy Y [m]
   * @returns タイル種別
   */
  getTileAtWorld(wx: number, wy: number): TileType {
    const tx = Math.floor(wx / STUB_TILE);
    const ty = Math.floor(wy / STUB_TILE);
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) return TileType.BUILDING;
    return this.map.tiles[this.idx(tx, ty)] as TileType;
  }

  /**
   * バイオーム（テストで設定した固定値）。
   * @returns バイオーム ID
   */
  getBiomeAtWorld(): string {
    return this.biome;
  }

  /**
   * 徒歩の生存プレイヤーを追加する。
   * @param id プレイヤー ID
   * @param x X
   * @param y Y
   * @returns プレイヤー
   */
  addPlayer(id: string, x: number, y: number): PlayerActor {
    const p = new PlayerActor({ id, name: id, isBot: false, colorIndex: 0, x, y, z: 0, angle: 0 });
    this.players.set(id, p);
    return p;
  }

  /**
   * IWorldState として渡す。
   * @returns world
   */
  asWorld(): IWorldState {
    return this as unknown as IWorldState;
  }
}

/** NPC マネージャーのスタブ（交通処理が使う部分だけ）。 */
export interface StubNpcManager {
  pedestrians: NpcPedestrianActor[];
  seq: number;
  respect: number;
  reserve: number;
  peekSeq: ReturnType<typeof vi.fn>;
  allocateSeq: ReturnType<typeof vi.fn>;
  getRespect: ReturnType<typeof vi.fn>;
  getHansyaZoneAt: ReturnType<typeof vi.fn>;
  spawnPedestrian: ReturnType<typeof vi.fn>;
  scrambleCrowd: { ambientReserve: () => number };
  pedManager: {
    ejectDriverAsPedestrian: ReturnType<typeof vi.fn>;
    pickPedRoleForZone: ReturnType<typeof vi.fn>;
    pickSidewalkWalkAngle: ReturnType<typeof vi.fn>;
  };
  asManager(): INpcVehicleManager;
}

/**
 * NPC マネージャーのスタブを作る。spawnPedestrian は歩行者を pedestrians に追加する。
 * @returns マネージャー
 */
export function createStubNpcManager(): StubNpcManager {
  let pedSeq = 0;
  const m: StubNpcManager = {
    pedestrians: [],
    seq: 0,
    respect: 0,
    reserve: 0,
    peekSeq: vi.fn(() => m.seq),
    allocateSeq: vi.fn(() => {
      m.seq += 1;
      return m.seq;
    }),
    getRespect: vi.fn(() => m.respect),
    getHansyaZoneAt: vi.fn(() => null),
    spawnPedestrian: vi.fn((role: NpcPedRole, x: number, y: number, hansyaId?: string, weaponId?: string) => {
      pedSeq += 1;
      const ped = new NpcPedestrianActor({ id: `sp_${pedSeq}`, role, x, y, hp: 100, maxHp: 100 });
      if (hansyaId !== undefined) ped.hansyaId = hansyaId;
      if (weaponId !== undefined) ped.weaponId = weaponId as NpcPedestrianActor['weaponId'];
      m.pedestrians.push(ped);
      return ped;
    }),
    scrambleCrowd: { ambientReserve: vi.fn(() => m.reserve) },
    pedManager: {
      ejectDriverAsPedestrian: vi.fn(() => null),
      pickPedRoleForZone: vi.fn(() => 'civilian'),
      pickSidewalkWalkAngle: vi.fn(() => 1.25),
    },
    asManager: vi.fn(() => m as unknown as INpcVehicleManager),
  };
  return m;
}

/**
 * 歩行者を追加する。
 * @param m マネージャー
 * @param id ID
 * @param x X
 * @param y Y
 * @param role 役割
 * @returns 歩行者
 */
export function addPed(m: StubNpcManager, id: string, x: number, y: number, role: NpcPedRole = 'civilian') {
  const ped = new NpcPedestrianActor({ id, role, x, y, hp: 100, maxHp: 100 });
  m.pedestrians.push(ped);
  return ped;
}

/**
 * spawnNpcVehicle と同じ初期値の aiDriver を返す。
 * @param overrides 上書きする値
 * @returns aiDriver
 */
export function makeAiDriver(overrides: Partial<NpcDriverAI> = {}): NpcDriverAI {
  return {
    role: 'civilian',
    state: 'patrol',
    aggression: false,
    maxDriveSpeed: null,
    stayInCar: false,
    useCarWeapon: false,
    isAggressivePersonality: false,
    targetEntityId: null,
    stateTimer: 0,
    stopLineCooldown: 0,
    lastTileKey: '',
    threatSearch: 'none',
    threatReaction: 'none',
    crewDeployed: false,
    missionOrder: null,
    blockedTime: 0,
    avoidanceMode: 'none',
    avoidanceTimer: 0,
    avoidanceDir: 1,
    laneId: null,
    ...overrides,
  };
}

/**
 * NPC 車両を world に追加する（速度 0、aiDriver 付き）。
 * @param world world
 * @param id 車両 ID
 * @param category 車種
 * @param x X
 * @param y Y
 * @param angle 向き
 * @param ai aiDriver の上書き（null なら aiDriver なし）
 * @returns 車両
 */
export function addNpcVehicle(
  world: TrafficStubWorld,
  id: string,
  category: VehicleCategory,
  x: number,
  y: number,
  angle = 0,
  ai: Partial<NpcDriverAI> | null = {},
): VehicleActor {
  const v = createVehicleActor(category, id, undefined, x, y, angle);
  v.isNpc = true;
  v.driverId = `npc_${id}`;
  v.aiDriver = ai === null ? undefined : makeAiDriver(ai);
  world.vehicles.set(id, v);
  return v;
}

/** TrafficDriving の依存スタブ一式。 */
export interface DrivingHarness {
  world: TrafficStubWorld;
  manager: StubNpcManager;
  caches: TrafficFrameCaches;
  laneDriver: { drive: ReturnType<typeof vi.fn> };
  avoidance: {
    hasActorAhead: ReturnType<typeof vi.fn>;
    tryObstacleAvoidance: ReturnType<typeof vi.fn>;
    isPathBlocked: ReturnType<typeof vi.fn>;
    alignVehicleToNearestRoad: ReturnType<typeof vi.fn>;
    isLaneClearForMerge: ReturnType<typeof vi.fn>;
  };
  driving: TrafficDriving;
}

/**
 * 新しいフレームキャッシュを作る。
 * @returns キャッシュ
 */
export function createFrameCaches(): TrafficFrameCaches {
  return { sirenVehiclesBuf: [], sortedVehiclesBuf: [], sortedPedsBuf: [], frameCachesReady: false };
}

/**
 * 車線走行・回避をスタブにした TrafficDriving を作る（既定: 車線走行も回避もしない）。
 * @param world world（省略時は 20x20 の全面歩道）
 * @returns 依存スタブと TrafficDriving
 */
export function createDrivingHarness(world = new TrafficStubWorld()): DrivingHarness {
  const manager = createStubNpcManager();
  const caches = createFrameCaches();
  const laneDriver = { drive: vi.fn(() => false) };
  const avoidance = {
    hasActorAhead: vi.fn(() => false),
    tryObstacleAvoidance: vi.fn(() => false),
    isPathBlocked: vi.fn(() => ({ blocked: false })),
    alignVehicleToNearestRoad: vi.fn(() => false),
    isLaneClearForMerge: vi.fn(() => true),
  };
  const driving = new TrafficDriving(
    world.asWorld(),
    manager.asManager(),
    laneDriver as unknown as LaneDriver,
    caches,
    avoidance as unknown as TrafficAvoidance,
  );
  return { world, manager, caches, laneDriver, avoidance, driving };
}

/**
 * スタブ world 上の本物の TrafficAvoidance を作る。
 * @param world world
 * @returns 回避制御とキャッシュ
 */
export function createAvoidance(world: TrafficStubWorld): { avoidance: TrafficAvoidance; caches: TrafficFrameCaches } {
  const caches = createFrameCaches();
  return { avoidance: new TrafficAvoidance(world.asWorld(), caches), caches };
}

/**
 * 非公開メソッドを呼ぶためにキャストする。
 * @param obj 対象
 * @returns 任意メソッドを持つ型
 */
export function internals<T>(obj: unknown): T {
  return obj as T;
}

/** スポーナー用地図の 1 辺（タイル数）。140m を超える距離を置けるよう 60 タイル（240m） */
export const SPAWNER_MAP_SIZE = 60;
/** スポーナーテストの基準プレイヤー位置（地図中央） */
export const SPAWNER_ANCHOR = { x: 120, y: 120 };

/**
 * 地図全体を覆うゾーンを作る（既定: 密度 1000・良い車 100%）。
 * @param overrides 上書き
 * @returns ゾーン
 */
export function makeZone(overrides: Partial<MapZone> = {}): MapZone {
  return {
    id: 'z',
    name: 'z',
    rect: { x: 0, y: 0, w: SPAWNER_MAP_SIZE * STUB_TILE, h: SPAWNER_MAP_SIZE * STUB_TILE },
    car_density: 1000,
    good_car_ratio: 1000,
    bad_car_ratio: 0,
    police_car_ratio: 0,
    hansya_car_ratio: 0,
    carthief_ratio: 0,
    ped_density: 0,
    mugger_ratio: 0,
    side_by_side_walker_ratio: 0,
    hansya_char_ratio: 0,
    police_ped_ratio: 0,
    ...overrides,
  };
}

/** スポーナーと依存一式 */
export interface SpawnerHarness {
  world: TrafficStubWorld;
  manager: StubNpcManager;
  spawnFn: ReturnType<typeof vi.fn>;
  spawner: TrafficSpawner;
}

/**
 * どの点でも、その点を通る車線が見つかる車線ネットワークのスタブを作る。
 * @param heading 車線の向き [rad]
 * @returns 車線ネットワーク
 */
export function createEverywhereLaneNetwork(heading = 0): { nearestLane: ReturnType<typeof vi.fn> } {
  const [dx, dy] = [Math.cos(heading), Math.sin(heading)];
  return {
    nearestLane: vi.fn((x: number, y: number) => ({
      path: {
        points: [
          [x - dx, y - dy],
          [x + dx, y + dy],
        ],
        cum: [0, 2],
        length: 2,
      },
      s: 1,
    })),
  };
}

/**
 * 全面東行き道路（どこでも東行きの車線がある）の地図とスポーナーを作る（スポーンした車両は world に追加される）。
 * @param prepare スポーナー生成前に world を整える処理（入口の配置など）
 * @returns ハーネス
 */
export function createSpawnerHarness(prepare?: (world: TrafficStubWorld) => void): SpawnerHarness {
  const world = new TrafficStubWorld(SPAWNER_MAP_SIZE, SPAWNER_MAP_SIZE);
  world.map.tiles.fill(TileType.ROAD);
  world.map.roadArrows.fill(ROAD_ARROW_RIGHT);
  world.laneNetwork = createEverywhereLaneNetwork();
  prepare?.(world);
  const manager = createStubNpcManager();
  let n = 0;
  const spawnFn = vi.fn((category: VehicleCategory, x: number, y: number, angle: number) => {
    n += 1;
    return addNpcVehicle(world, `spawned_${n}`, category, x, y, angle);
  });
  const spawner = new TrafficSpawner(world.asWorld(), manager.asManager(), spawnFn, (category, at) =>
    spawnFn(category, at.x, at.y, at.angle),
  );
  return { world, manager, spawnFn, spawner };
}
