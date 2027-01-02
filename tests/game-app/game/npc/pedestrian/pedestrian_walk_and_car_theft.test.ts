import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { NpcPedestrianActor } from '../../../../../src/game-app/game/CharacterActor';
import { PED_WALK_SPEED } from '../../../../../src/game-app/game/config/npcConfig';
import type { NpcPedRole } from '../../../../../src/game-app/game/npc/NpcTypes';
import type { PedestrianSpatialDodge } from '../../../../../src/game-app/game/npc/pedestrian/PedestrianSpatialDodge';
import { angleDiff, getTrafficLightState } from '../../../../../src/game-app/game/npc/RoadNavigation';
import type { INpcVehicleManager, IWorldState, NpcPedestrian, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { TileType } from '../../../../../src/map/MapData';
import type { TrafficLightZone } from '../../../../../src/map/MapTypes';

vi.mock('../../../../../src/game-app/game/npc/pedestrian/PedestrianRoadRules', () => ({
  canStartCrossing: vi.fn(() => false),
  decidePedestrianRoadWalk: vi.fn(() => 'continue'),
  turnAlongSidewalk: vi.fn(),
}));

// vitest は isolate: false のため、同じワーカーで先に走った別ファイルが実モジュールの
// PedestrianWalkAndCarTheft を読み込み済みだと上のモックが効かない。
// モジュールキャッシュを捨ててから読み込み、必ずモック版の道路ルールに結びつける。
vi.resetModules();
const { canStartCrossing, decidePedestrianRoadWalk, turnAlongSidewalk } =
  await import('../../../../../src/game-app/game/npc/pedestrian/PedestrianRoadRules');
const { PedestrianWalkAndCarTheft } = await import('../../../../../src/game-app/game/npc/pedestrian/PedestrianWalkAndCarTheft');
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

describe('isWalkablePedTile: 外周を除く歩道・公園だけを歩行可能とする', () => {
  it.each([
    [0, 5, false],
    [5, 0, false],
    [9, 5, false],
    [5, 9, false],
    [1, 5, true],
    [5, 1, true],
    [8, 5, true],
    [5, 8, true],
  ])('タイル (%i, %i) は %s', (tx, ty, expected) => {
    const { ai } = setup();
    expect(ai.isWalkablePedTile(tx, ty)).toBe(expected);
  });

  it.each([
    [TileType.SIDEWALK, true],
    [TileType.PARK, true],
    [TileType.ROAD, false],
    [TileType.BUILDING, false],
  ])('種別 %i の歩行可否は %s（行優先の添字で読む）', (tile, expected) => {
    const map = makeMap(TileType.WATER);
    setTile(map, 2, 3, tile);
    const { ai } = setup(map);
    expect(ai.isWalkablePedTile(2, 3)).toBe(expected);
    expect(ai.isWalkablePedTile(3, 2)).toBe(false);
  });
});

describe('pickSidewalkWalkAngle: 歩ける隣接方向からシードで初期方向を選ぶ', () => {
  it.each([
    [6, 5, 0],
    [5, 6, Math.PI / 2],
    [4, 5, Math.PI],
    [5, 4, -Math.PI / 2],
  ])('隣接 (%i, %i) だけが歩道なら角度 %f', (tx, ty, angle) => {
    const map = makeMap(TileType.ROAD);
    setTile(map, tx, ty, TileType.SIDEWALK);
    const { ai } = setup(map);
    expect(ai.pickSidewalkWalkAngle(5, 5, 7)).toBeCloseTo(angle, 10);
  });

  it('4方向とも歩けるときはシードの絶対値の整数部で東・南・西・北の順に選ぶ', () => {
    const { ai } = setup();
    expect(ai.pickSidewalkWalkAngle(5, 5, 0)).toBeCloseTo(0, 10);
    expect(ai.pickSidewalkWalkAngle(5, 5, 1.9)).toBeCloseTo(Math.PI / 2, 10);
    expect(ai.pickSidewalkWalkAngle(5, 5, -2.2)).toBeCloseTo(-Math.PI / 2, 10);
    expect(ai.pickSidewalkWalkAngle(5, 5, 7)).toBeCloseTo(-Math.PI / 2, 10);
  });

  it('歩ける隣接がなければシード×0.7 を 2π で割った余りを返す', () => {
    const { ai } = setup(makeMap(TileType.ROAD));
    expect(ai.pickSidewalkWalkAngle(5, 5, 5)).toBeCloseTo(3.5, 10);
    expect(ai.pickSidewalkWalkAngle(5, 5, 10)).toBeCloseTo(7 - Math.PI * 2, 10);
  });
});

describe('updateFirefightingPedestrian: 消防士の滞在タイマー', () => {
  it.each([
    { label: '消防士以外はタイマーも状態も変えない', kind: 'paramedic', timer: 0, dt: 0.5, state: 'firefighting' },
    { label: 'タイマーは 0 未満にならない', kind: 'firefighter', timer: 0.1, dt: 2, state: 'returning_to_vehicle' },
  ] as const)('$label', ({ kind, timer, dt, state }) => {
    const { ai } = setup();
    const ped = makePed(kind, 0, 0, { state: 'firefighting', timer });
    ai.updateFirefightingPedestrian(ped, dt);
    expect(ped.timer).toBe(0);
    expect(ped.state).toBe(state);
  });

  it('タイマーを経過時間だけ減らし、0 になったら車両へ戻り始める', () => {
    const { ai } = setup();
    const ped = makePed('firefighter', 0, 0, { state: 'firefighting', timer: 1 });
    ai.updateFirefightingPedestrian(ped, 0.25);
    expect(ped.timer).toBeCloseTo(0.75, 10);
    expect(ped.state).toBe('firefighting');
    ai.updateFirefightingPedestrian(ped, 0.75);
    expect(ped.timer).toBe(0);
    expect(ped.state).toBe('returning_to_vehicle');
  });
});

describe('updateWaitCrosswalkPedestrian: 横断待ち', () => {
  it('群衆の待機処理が引き受けたら速度も状態も触らない', () => {
    const { ai, manager } = setup();
    manager.scrambleCrowd.updateWaiting.mockReturnValue(true);
    const ped = makePed('civilian', 10, 10, { state: 'wait_crosswalk', vx: 1, vy: 2 });
    ai.updateWaitCrosswalkPedestrian(ped, 0.1);
    expect(manager.scrambleCrowd.updateWaiting).toHaveBeenCalledWith(ped, 0.1);
    expect(ped.vx).toBe(1);
    expect(ped.vy).toBe(2);
    expect(ped.state).toBe('wait_crosswalk');
  });

  it('v3 マップで横断方向があれば、歩行者用の青のときだけ渡り始める', () => {
    const { ai, world } = setup();
    world.laneNetwork = { nodes: new Map(), paths: new Map() };
    const ped = makePed('civilian', 10, 10, { state: 'wait_crosswalk', vx: 1, vy: 2, crossingAngle: 0 });
    ai.updateWaitCrosswalkPedestrian(ped, 0.1);
    expect(ped.vx).toBe(0);
    expect(ped.vy).toBe(0);
    expect(ped.state).toBe('wait_crosswalk');
    vi.mocked(canStartCrossing).mockReturnValue(true);
    ai.updateWaitCrosswalkPedestrian(ped, 0.1);
    expect(ped.state).toBe('walk');
  });

  it('横断方向がなければ車線ネットワークがあっても信号で判断する', () => {
    const map = makeMap(TileType.SIDEWALK);
    const tl = placeLight(map, 10, 10);
    const { ai, world } = setup(map);
    world.laneNetwork = { nodes: new Map(), paths: new Map() };
    vi.mocked(canStartCrossing).mockReturnValue(true);
    world.elapsedSec = timeWhenLight(tl, 'green', 0);
    const ped = makePed('civilian', 10, 10, { state: 'wait_crosswalk', crossingAngle: null });
    ai.updateWaitCrosswalkPedestrian(ped, 0.1);
    expect(ped.state).toBe('wait_crosswalk');
    expect(canStartCrossing).not.toHaveBeenCalled();
  });

  it('信号が車両側で赤になるか、信号から離れたら歩行へ戻る', () => {
    const map = makeMap(TileType.SIDEWALK);
    const tl = placeLight(map, 10, 10);
    const { ai, world } = setup(map);
    const ped = makePed('civilian', 10, 10, { state: 'wait_crosswalk' });
    world.elapsedSec = timeWhenLight(tl, 'red', 0);
    ai.updateWaitCrosswalkPedestrian(ped, 0.1);
    expect(ped.state).toBe('walk');

    const away = makePed('civilian', 20, 20, { state: 'wait_crosswalk' });
    world.elapsedSec = timeWhenLight(tl, 'green', 0);
    ai.updateWaitCrosswalkPedestrian(away, 0.1);
    expect(away.state).toBe('walk');
  });
});

describe('updateWaitCrosswalkPedestrian: 横断待ちの時間切れ', () => {
  /**
   * 車両側が青のままの信号で待ち続ける歩行者を用意する
   * @returns セットアップ一式と待機中の歩行者・信号
   */
  function setupStuck() {
    const map = makeMap(TileType.SIDEWALK);
    const tl = placeLight(map, 10, 10);
    const ctx = setup(map);
    ctx.world.elapsedSec = timeWhenLight(tl, 'green', 0);
    return { ...ctx, tl, ped: makePed('civilian', 10, 10, { state: 'wait_crosswalk', vx: 1, vy: 2 }) };
  }

  it('待ち時間の合計が 30 秒に達したら、横断方向を忘れて歩き出す', () => {
    const { ai, ped } = setupStuck();
    ai.updateWaitCrosswalkPedestrian(ped, 16);
    ai.updateWaitCrosswalkPedestrian(ped, 13.5);
    expect(ped.state).toBe('wait_crosswalk');
    ped.crossingAngle = 1;
    ai.updateWaitCrosswalkPedestrian(ped, 0.5);
    expect(ped.state).toBe('walk');
    expect(ped.crossingAngle).toBeNull();
    expect([ped.vx, ped.vy]).toEqual([0, 0]);
  });

  it('時間切れで歩き出した後の待ち時間は最初から数え直す', () => {
    const { ai, ped } = setupStuck();
    ai.updateWaitCrosswalkPedestrian(ped, 30);
    ped.state = 'wait_crosswalk';
    ai.updateWaitCrosswalkPedestrian(ped, 29);
    expect(ped.state).toBe('wait_crosswalk');
  });

  it('待ち時間は歩行者ごとに数える', () => {
    const { ai, ped } = setupStuck();
    const other = makePed('civilian', 10, 10, { id: 'ped_6', state: 'wait_crosswalk' });
    ai.updateWaitCrosswalkPedestrian(ped, 20);
    ai.updateWaitCrosswalkPedestrian(other, 20);
    expect(other.state).toBe('wait_crosswalk');
  });

  it('群衆の待機処理に引き継いだら待ち時間を捨てる', () => {
    const { ai, manager, ped } = setupStuck();
    ai.updateWaitCrosswalkPedestrian(ped, 20);
    manager.scrambleCrowd.updateWaiting.mockReturnValueOnce(true);
    ai.updateWaitCrosswalkPedestrian(ped, 1);
    ai.updateWaitCrosswalkPedestrian(ped, 20);
    expect(ped.state).toBe('wait_crosswalk');
  });

  it('信号が変わって歩き出したら待ち時間を捨てる', () => {
    const { ai, world, tl, ped } = setupStuck();
    ai.updateWaitCrosswalkPedestrian(ped, 20);
    const green = world.elapsedSec;
    world.elapsedSec = timeWhenLight(tl, 'red', 0);
    ai.updateWaitCrosswalkPedestrian(ped, 1);
    expect(ped.state).toBe('walk');
    world.elapsedSec = green;
    ped.state = 'wait_crosswalk';
    ai.updateWaitCrosswalkPedestrian(ped, 20);
    expect(ped.state).toBe('wait_crosswalk');
  });

  it('v3 マップで渡り始めたら待ち時間を捨てる', () => {
    const { ai, world, ped } = setupStuck();
    world.laneNetwork = { nodes: new Map(), paths: new Map() };
    ped.crossingAngle = 0;
    ai.updateWaitCrosswalkPedestrian(ped, 20);
    vi.mocked(canStartCrossing).mockReturnValueOnce(true);
    ai.updateWaitCrosswalkPedestrian(ped, 1);
    expect(ped.state).toBe('walk');
    ped.state = 'wait_crosswalk';
    ai.updateWaitCrosswalkPedestrian(ped, 20);
    expect(ped.state).toBe('wait_crosswalk');
  });
});

describe('updateStealCarPedestrian: 自動車泥棒の車両強奪', () => {
  /**
   * 強奪できる状況を作る
   * @param extra - 車両の追加値
   * @returns セットアップ一式と泥棒・車両
   */
  function setupTheft(extra: Record<string, unknown> = {}) {
    const ctx = setup();
    const car = makeVehicle('car1', { x: 30, y: 30, doorTimer: 0.2, ...extra });
    ctx.world.vehicles.set(car.id, car);
    const thief = makePed('car_thief', 29, 30, { state: 'steal_car', targetId: car.id });
    return { ...ctx, car, thief };
  }

  it('泥棒以外の役割は何もしない', () => {
    const { ai, car, thief, dodge } = setupTheft();
    thief.role = 'civilian';
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(dodge.approachVehicleToEnter).not.toHaveBeenCalled();
    expect(car.driverId).toBeNull();
    expect(thief.alive).toBe(true);
  });

  it.each([
    ['対象がない', { targetId: 'missing' }, {}],
    ['対象が爆発済み', {}, { exploded: true }],
    ['対象が警察車両', {}, { category: 'police' }],
  ])('%s場合は近づかない', (_label, pedExtra, carExtra) => {
    const { ai, car, thief, dodge } = setupTheft(carExtra);
    Object.assign(thief, pedExtra);
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(dodge.approachVehicleToEnter).not.toHaveBeenCalled();
    expect(car.driverId).toBeNull();
  });

  it('乗車位置に着くまでは奪わない', () => {
    const { ai, car, thief, dodge } = setupTheft();
    dodge.approachVehicleToEnter.mockReturnValue(false);
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(dodge.approachVehicleToEnter).toHaveBeenCalledWith(thief, car, 0.1);
    expect(car.driverId).toBeNull();
    expect(thief.alive).toBe(true);
  });

  it('乗り込むと暴走運転の AI を付けて、本人が運転席に着く（経路がなければ undefined）', () => {
    const { ai, car, thief, eject, world } = setupTheft();
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(eject).not.toHaveBeenCalled();
    expect(world.forceExitVehicle).not.toHaveBeenCalled();
    expect(car.driverId).toBe(thief.id);
    expect(car.isNpc).toBe(true);
    expect(car.doorTimer).toBeCloseTo(0.6, 10);
    expect(car.aiDriver).toEqual({
      role: 'car_thief',
      state: 'panic_drive',
      aggression: true,
      maxDriveSpeed: null,
      stayInCar: false,
      useCarWeapon: false,
      isAggressivePersonality: true,
      stateTimer: 45.0,
      boardingDoorTimer: 0.6,
      stopLineCooldown: 0,
      lastTileKey: '',
      threatSearch: 'none',
      threatReaction: 'none',
      crewDeployed: false,
      missionOrder: null,
      thiefRoutePoints: undefined,
      thiefRouteIndex: 0,
    });
    expect(thief).toMatchObject({ alive: true, vehicleId: car.id });
    expect(car.npcDriver).toBe(thief);
  });

  it('ドアの開閉タイマーが長ければ短くしない', () => {
    const { ai, car, thief } = setupTheft({ doorTimer: 1.5 });
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(car.doorTimer).toBe(1.5);
  });

  it('NPC が運転中なら強制降車コールバックで降ろす', () => {
    const { ai, car, thief, eject, world } = setupTheft({ isNpc: true, driverId: 'npc_driver' });
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(eject).toHaveBeenCalledWith(car, thief.id, null);
    expect(world.forceExitVehicle).not.toHaveBeenCalled();
  });

  it('プレイヤーが運転中ならワールドの強制降車で降ろす', () => {
    const { ai, thief, eject, world } = setupTheft({ isNpc: false, driverId: 'p1' });
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(world.forceExitVehicle).toHaveBeenCalledWith('p1', 2.0);
    expect(eject).not.toHaveBeenCalled();
  });

  it('勢力車を奪うと半径 25m 未満の同勢力の生存メンバーだけが泥棒と交戦する', () => {
    const { ai, thief, pedestrians } = setupTheft({ hansyaId: 'g1' });
    const near = makePed('hansya_member', 40, 30, { id: 'm1', hansyaId: 'g1' });
    const edge = makePed('hansya_member', 30, 55, { id: 'm2', hansyaId: 'g1' });
    const dead = makePed('hansya_member', 31, 30, { id: 'm3', hansyaId: 'g1', alive: false });
    const otherGang = makePed('hansya_member', 31, 30, { id: 'm4', hansyaId: 'g2' });
    const civilian = makePed('civilian', 31, 30, { id: 'm5', hansyaId: 'g1' });
    pedestrians.push(near, edge, dead, otherGang, civilian);
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(near.state).toBe('combat');
    expect(near.targetId).toBe(thief.id);
    for (const ped of [edge, dead, otherGang, civilian]) {
      expect(ped.state).toBe('walk');
      expect(ped.targetId).toBeUndefined();
    }
  });

  it('勢力車でなければ周囲の勢力メンバーは反応しない', () => {
    const { ai, thief, pedestrians } = setupTheft();
    const member = makePed('hansya_member', 31, 30, { id: 'm1' });
    pedestrians.push(member);
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(member.state).toBe('walk');
  });
});

describe('updateStealCarPedestrian: 奪った車の逃走経路（道路グラフの BFS）', () => {
  /**
   * 道路グラフ付きで強奪する
   * @param nodes - ノード座標
   * @param edges - 経路の両端
   * @param randomValue - ゴール選択の乱数値
   * @param carPos - 車両位置
   * @returns 設定された逃走経路
   */
  function stealWithGraph(
    nodes: Record<string, [number, number]>,
    edges: Array<[string | undefined, string | undefined]>,
    randomValue: number,
    carPos: [number, number] = [11, 5],
  ) {
    const { ai, world } = setup();
    world.laneNetwork = {
      nodes: new Map(Object.entries(nodes).map(([id, [x, y]]) => [id, { x, y }])),
      paths: new Map(edges.map(([fromNodeId, toNodeId], i) => [`p${i}`, { fromNodeId, toNodeId }])),
    };
    world.randomValue = randomValue;
    const car = makeVehicle('car1', { x: carPos[0], y: carPos[1] });
    world.vehicles.set(car.id, car);
    const thief = makePed('car_thief', carPos[0], carPos[1], { state: 'steal_car', targetId: car.id });
    ai.updateStealCarPedestrian(thief, 0.1);
    return car.aiDriver?.thiefRoutePoints;
  }

  const line: Record<string, [number, number]> = { A: [10, 5], B: [20, 5], C: [30, 5] };

  it('最寄りノードから BFS 順の候補を乱数で選び、起点からゴールまでの座標列にする', () => {
    expect(
      stealWithGraph(
        line,
        [
          ['A', 'B'],
          ['B', 'C'],
        ],
        0,
      ),
    ).toEqual([
      { x: 10, y: 5 },
      { x: 20, y: 5 },
    ]);
    expect(
      stealWithGraph(
        line,
        [
          ['A', 'B'],
          ['B', 'C'],
        ],
        0.99,
      ),
    ).toEqual([
      { x: 10, y: 5 },
      { x: 20, y: 5 },
      { x: 30, y: 5 },
    ]);
  });

  it('経路は向きを問わず双方向につながる', () => {
    expect(
      stealWithGraph(
        line,
        [
          ['B', 'A'],
          ['C', 'B'],
        ],
        0.99,
      ),
    ).toEqual([
      { x: 10, y: 5 },
      { x: 20, y: 5 },
      { x: 30, y: 5 },
    ]);
  });

  it('最寄りノードが同距離なら先に見つかったノードを起点にする', () => {
    const nodes: Record<string, [number, number]> = { A: [10, 5], B: [12, 5], C: [30, 5] };
    expect(
      stealWithGraph(
        nodes,
        [
          ['A', 'C'],
          ['B', 'C'],
        ],
        0.99,
        [11, 5],
      ),
    ).toEqual([
      { x: 10, y: 5 },
      { x: 30, y: 5 },
      { x: 12, y: 5 },
    ]);
  });

  it('最寄りノードは座標差の距離で選ぶ', () => {
    const nodes: Record<string, [number, number]> = { A: [-50, -50], B: [100, 100], C: [120, 100] };
    expect(
      stealWithGraph(
        nodes,
        [
          ['A', 'C'],
          ['B', 'C'],
        ],
        0,
        [100, 100],
      ),
    ).toEqual([
      { x: 100, y: 100 },
      { x: 120, y: 100 },
    ]);
  });

  it('同じ組の経路が重複しても候補は重複しない', () => {
    expect(
      stealWithGraph(
        line,
        [
          ['A', 'B'],
          ['A', 'B'],
          ['B', 'A'],
          ['B', 'C'],
        ],
        0.6,
      ),
    ).toEqual([
      { x: 10, y: 5 },
      { x: 20, y: 5 },
      { x: 30, y: 5 },
    ]);
  });

  it('自己ループや端点の欠けた経路は隣接に含めない', () => {
    expect(
      stealWithGraph(
        line,
        [
          ['A', 'A'],
          ['A', undefined],
          [undefined, 'B'],
        ],
        0.5,
      ),
    ).toBeUndefined();
  });

  it('ノードが 2 未満なら経路を作らない', () => {
    expect(stealWithGraph({ A: [10, 5] }, [], 0)).toBeUndefined();
    expect(stealWithGraph({ A: [10, 5], B: [20, 5] }, [['A', 'B']], 0)).toEqual([
      { x: 10, y: 5 },
      { x: 20, y: 5 },
    ]);
  });

  it('座標のないノードをゴールに選ぶと 2 点に満たず経路なしになる', () => {
    expect(stealWithGraph(line, [['A', 'ghost']], 0.5)).toBeUndefined();
  });

  it('巡回するグラフでも各ノードを一度だけ訪れる', () => {
    const square: Record<string, [number, number]> = { A: [10, 5], B: [20, 5], C: [20, 15], D: [10, 15] };
    const edges: Array<[string, string]> = [
      ['A', 'B'],
      ['B', 'C'],
      ['C', 'D'],
      ['D', 'A'],
    ];
    expect(stealWithGraph(square, edges, 0.99)).toEqual([
      { x: 10, y: 5 },
      { x: 20, y: 5 },
      { x: 20, y: 15 },
    ]);
    expect(stealWithGraph(square, edges, 0.5)).toEqual([
      { x: 10, y: 5 },
      { x: 10, y: 15 },
    ]);
  });
});

describe('updateWalkingPedestrian: 歩行と移動', () => {
  it('前方が空いていれば回避後の向きへ歩行速度で進み、速度を記録する', () => {
    const { ai, world, dodge } = setup();
    dodge.steerPedAroundObstaclesWithAngle.mockImplementation((_p: NpcPedestrian, a: number) => a + 0.5);
    const ped = makePed('civilian', 18, 18, { angle: 0.3 });
    ai.updateWalkingPedestrian(ped, 0.5, []);
    expect(dodge.steerPedAroundObstaclesWithAngle).toHaveBeenCalledWith(ped, 0.3, 3.0, null, null);
    const step = PED_WALK_SPEED * 0.5;
    expect(world.moveActorOnFoot).toHaveBeenCalledWith(ped, Math.cos(0.8) * step, Math.sin(0.8) * step, false);
    expect(ped.vx).toBeCloseTo(Math.cos(0.8) * PED_WALK_SPEED, 10);
    expect(ped.vy).toBeCloseTo(Math.sin(0.8) * PED_WALK_SPEED, 10);
    expect(ped.angle).toBeCloseTo(0.3, 10);
  });

  it('動けなかったら速度を 0 にして 90 度向きを変える', () => {
    const { ai, world } = setup();
    world.moveActorOnFoot.mockImplementation(() => undefined);
    const ped = makePed('civilian', 18, 18, { angle: 0.3, vx: 1, vy: 1 });
    ai.updateWalkingPedestrian(ped, 0.5, []);
    expect(ped.vx).toBe(0);
    expect(ped.vy).toBe(0);
    expect(ped.angle).toBeCloseTo(0.3 + Math.PI / 2, 10);
  });

  it('Y 方向だけ動いた場合も移動として扱う', () => {
    const { ai, world } = setup();
    world.moveActorOnFoot.mockImplementation((a: NpcPedestrian) => {
      a.y += 1;
    });
    const ped = makePed('civilian', 18, 18, { angle: 0.3 });
    ai.updateWalkingPedestrian(ped, 0.5, []);
    expect(ped.vx).toBe(0);
    expect(ped.vy).toBe(2);
    expect(ped.angle).toBeCloseTo(0.3, 10);
  });

  it('群衆の横断中は前方の建物判定を飛ばしてそのまま進む', () => {
    const map = makeMap(TileType.SIDEWALK);
    setTile(map, 5, 4, TileType.BUILDING);
    const { ai, world, manager } = setup(map);
    manager.scrambleCrowd.steerWalker.mockReturnValue(true);
    const ped = makePed('civilian', 19.5, 18, { angle: 0 });
    ai.updateWalkingPedestrian(ped, 0.5, []);
    expect(manager.scrambleCrowd.steerWalker).toHaveBeenCalledWith(ped, world.roadSurfaces, 0.5);
    expect(ped.angle).toBe(0);
    expect(world.moveActorOnFoot).toHaveBeenCalled();
  });

  it('前方が建物なら向きを変えて、その場で歩き続ける', () => {
    const map = makeMap(TileType.SIDEWALK);
    setTile(map, 5, 4, TileType.BUILDING);
    const { ai, world } = setup(map);
    const ped = makePed('civilian', 19.5, 18, { angle: 0 });
    ai.updateWalkingPedestrian(ped, 0.5, []);
    expect(ped.angle).toBeCloseTo(Math.PI / 2, 10);
    expect(world.moveActorOnFoot).toHaveBeenCalled();
  });
});

describe('updateWalkingPedestrian: 役割ごとの割り込み', () => {
  it('自動車泥棒は 16m 未満の最寄りの奪える車を狙い、歩かない', () => {
    const { ai, world } = setup();
    const ped = makePed('car_thief', 100, 100);
    world.vehicles.set('far', makeVehicle('far', { x: 110, y: 100 }));
    world.vehicles.set('near', makeVehicle('near', { x: 105, y: 100, vx: 18 }));
    world.vehicles.set('tie', makeVehicle('tie', { x: 95, y: 100 }));
    world.vehicles.set('edge', makeVehicle('edge', { x: 100, y: 84 }));
    ai.updateWalkingPedestrian(ped, 0.1, []);
    expect(ped.state).toBe('steal_car');
    expect(ped.targetId).toBe('near');
    expect(world.moveActorOnFoot).not.toHaveBeenCalled();
  });

  it.each([
    ['爆発済み', { exploded: true }],
    ['列車', { category: 'train' }],
    ['警察車両', { category: 'police' }],
    ['高速走行中', { vx: 18.1 }],
    ['16m 離れている', { x: 116 }],
    ['出動中の救急', { category: 'ambulance', aiDriver: { state: 'responding_emergency' } }],
    ['隊員を展開中の消防', { category: 'firetruck', aiDriver: { state: 'patrol', crewDeployed: true } }],
  ])('%sの車は狙わずに歩く', (_label, extra) => {
    const { ai, world } = setup();
    const ped = makePed('car_thief', 100, 100);
    world.vehicles.set('v', makeVehicle('v', { x: 101, y: 100, ...extra }));
    ai.updateWalkingPedestrian(ped, 0.1, []);
    expect(ped.state).toBe('walk');
    expect(ped.targetId).toBeUndefined();
    expect(world.moveActorOnFoot).toHaveBeenCalled();
  });

  it('警官は視線の通る 20m 未満の手配中プレイヤーを逮捕しに向かう', () => {
    const { ai, world } = setup();
    const ped = makePed('cop', 10, 18);
    ai.updateWalkingPedestrian(ped, 0.1, [makePlayer({ id: 'p1', x: 29.9, y: 18, wantedLevel: 1 })]);
    expect(ped.state).toBe('arrest');
    expect(ped.targetId).toBe('p1');
    expect(world.moveActorOnFoot).not.toHaveBeenCalled();
  });

  it.each([
    ['手配されていない', { wantedLevel: 0 }],
    ['透明化中', { invisTimer: 0.1 }],
    ['20m 離れている', { x: 30 }],
    ['縦に 20m 離れている', { x: 10, y: 38 }],
    [BLOCKED_SIGHT, { x: 18 }],
  ])('警官は%sプレイヤーを無視する', (_label, extra) => {
    const map = makeMap(TileType.SIDEWALK);
    if (_label === BLOCKED_SIGHT) setTile(map, 3, 4, TileType.BUILDING);
    const { ai } = setup(map);
    const ped = makePed('cop', 10, 18);
    ai.updateWalkingPedestrian(ped, 0.1, [makePlayer({ x: 20, y: 18, wantedLevel: 1, ...extra })]);
    expect(ped.state).toBe('walk');
  });

  it('勢力メンバーは視線の通る 18m 未満のリスペクトが負のプレイヤーと交戦する', () => {
    const { ai, manager, world } = setup();
    manager.getRespect.mockReturnValue(-1);
    const ped = makePed('hansya_member', 10, 18, { hansyaId: 'g1' });
    ai.updateWalkingPedestrian(ped, 0.1, [makePlayer({ id: 'p1', x: 27.9, y: 18 })]);
    expect(manager.getRespect).toHaveBeenCalledWith('p1', 'g1');
    expect(ped.state).toBe('combat');
    expect(ped.targetId).toBe('p1');
    expect(world.moveActorOnFoot).not.toHaveBeenCalled();
  });

  it.each([
    ['リスペクトが 0', 0, {}],
    ['透明化中', -1, { invisTimer: 0.1 }],
    ['18m 離れている', -1, { x: 28 }],
    ['縦に 18m 離れている', -1, { x: 10, y: 36 }],
    [BLOCKED_SIGHT, -1, { x: 18 }],
  ])('勢力メンバーは%sのプレイヤーとは交戦しない', (label, respect, extra) => {
    const map = makeMap(TileType.SIDEWALK);
    if (label === BLOCKED_SIGHT) setTile(map, 3, 4, TileType.BUILDING);
    const { ai, manager, world } = setup(map);
    manager.getRespect.mockReturnValue(respect);
    const ped = makePed('hansya_member', 10, 18, { hansyaId: 'g1' });
    ai.updateWalkingPedestrian(ped, 0.1, [makePlayer({ x: 20, y: 18, ...extra })]);
    expect(ped.state).toBe('walk');
    expect(world.moveActorOnFoot).toHaveBeenCalled();
  });

  it('勢力に属さない勢力メンバーは交戦判定をしない', () => {
    const { ai, manager } = setup();
    manager.getRespect.mockReturnValue(-1);
    const ped = makePed('hansya_member', 10, 18);
    ai.updateWalkingPedestrian(ped, 0.1, [makePlayer({ x: 12, y: 18 })]);
    expect(ped.state).toBe('walk');
    expect(manager.getRespect).not.toHaveBeenCalled();
  });

  it('暴漢は視線の通る 9m 未満の徒歩プレイヤーを襲う', () => {
    const { ai } = setup();
    const ped = makePed('mugger', 10, 18);
    ai.updateWalkingPedestrian(ped, 0.1, [makePlayer({ id: 'p1', x: 18.9, y: 18 })]);
    expect(ped.state).toBe('retaliate');
    expect(ped.targetId).toBe('p1');
  });

  it.each([
    ['車に乗っている', { vehicleId: 'car1' }],
    ['透明化中', { invisTimer: 0.1 }],
    ['9m 離れている', { x: 19 }],
    ['縦に 9m 離れている', { x: 10, y: 27 }],
    [BLOCKED_SIGHT, { x: 17 }],
  ])('暴漢は%sプレイヤーを襲わない', (label, extra) => {
    const map = makeMap(TileType.SIDEWALK);
    if (label === BLOCKED_SIGHT) setTile(map, 3, 4, TileType.BUILDING);
    const { ai, world } = setup(map);
    const ped = makePed('mugger', 10, 18);
    ai.updateWalkingPedestrian(ped, 0.1, [makePlayer({ x: 15, y: 18, ...extra })]);
    expect(ped.state).toBe('walk');
    expect(world.moveActorOnFoot).toHaveBeenCalled();
  });
});

describe('updateWalkingPedestrian: 横並び歩き', () => {
  /**
   * 仕様どおりの横並びの目標角度と1回の旋回後の角度を求める
   * @param leader - 先行NPC
   * @param ped - 追従NPC
   * @param dt - 経過時間
   * @returns 旋回後の角度
   */
  function expectedAngle(leader: NpcPedestrian, ped: NpcPedestrian, dt: number): number {
    const fwd = { x: Math.cos(leader.angle), y: Math.sin(leader.angle) };
    const right = { x: -fwd.y, y: fwd.x };
    const lateral = (ped.x - leader.x) * right.x + (ped.y - leader.y) * right.y;
    const side = lateral >= 0 ? 1 : -1;
    const slot = { x: leader.x + right.x * side + fwd.x * 0.4, y: leader.y + right.y * side + fwd.y * 0.4 };
    const dist = Math.hypot(slot.x - ped.x, slot.y - ped.y);
    let target = leader.angle;
    if (dist > 0.35) {
      const toSlot = Math.atan2(slot.y - ped.y, slot.x - ped.x);
      target = leader.angle + angleDiff(toSlot, leader.angle) * Math.min(0.65, dist * 0.35);
    }
    const turn = angleDiff(target, ped.angle) * 3.5;
    return ped.angle + Math.max(-3 * dt, Math.min(3 * dt, turn));
  }

  /**
   * 横並び歩きの先行・追従の組を作り、1回更新する
   * @param leaderExtra - 先行NPCの上書き
   * @param pedExtra - 追従NPCの上書き
   * @param dt - 経過時間
   * @returns 更新前に求めた期待角度と更新後の追従NPC
   */
  function runPair(leaderExtra: Partial<NpcPedestrian>, pedExtra: Partial<NpcPedestrian>, dt = 0.05) {
    const { ai, pedestrians } = setup();
    const leader = makePed('side_by_side_walker', 20, 20, { id: 'ped_1', angle: 0.4, ...leaderExtra });
    const ped = makePed('side_by_side_walker', 20, 22, { id: 'ped_2', angle: 0.1, ...pedExtra });
    pedestrians.push(ped, leader);
    const expected = expectedAngle(leader, ped, dt);
    const before = ped.angle;
    ai.updateWalkingPedestrian(ped, dt, []);
    return { expected, before, ped };
  }

  it.each([
    ['右側から寄る', {}, {}, 0.05],
    ['左側から寄る', {}, { x: 21, y: 17, angle: -0.5 }, 0.05],
    ['真後ろ（横ずれ 0）は右側へ', { angle: 0 }, { x: 18, y: 20, angle: 0 }, 0.05],
    ['離れていて大きく曲がる', { angle: 0 }, { x: 20, y: 23, angle: 0.2 }, 0.5],
    ['大きく左へ曲がる', { angle: 0 }, { x: 20, y: 17, angle: 0.6 }, 0.5],
    ['ほぼ目標位置にいる', { angle: 0.3 }, { x: 20.2, y: 21, angle: 0.5 }, 0.05],
    ['十分な時間で目標角まで回る', { angle: 0 }, { x: 22, y: 21.5, angle: 0.3 }, 1],
  ])('%s', (_label, leaderExtra, pedExtra, dt) => {
    const { expected, ped } = runPair(leaderExtra, pedExtra, dt);
    expect(ped.angle).toBeCloseTo(expected, 10);
  });

  it.each([
    ['東向き・右側', 0, 1],
    ['東向き・左側', 0, -1],
    ['南向き・右側', Math.PI / 2, 1],
    ['南向き・左側', Math.PI / 2, -1],
    ['斜め・右側', 2.3, 1],
    ['斜め・左側', 2.3, -1],
  ])('先行の向きによらず、斜め前 0.4m・横 1m の位置へ同じ曲がり方で寄る（%s）', (_label, angle, side) => {
    // 先行から見て後ろ 1m・横 1.5m。目標位置までは前へ 1.4m・内側へ 0.5m（距離 1.4866m、内側へ 0.34302 rad）
    const [fwdX, fwdY] = [Math.cos(angle), Math.sin(angle)];
    const x = 20 - fwdX - fwdY * side * 1.5;
    const y = 20 - fwdY + fwdX * side * 1.5;
    const { ped } = runPair({ angle }, { x, y, angle }, 1);
    // 0.34302 × (1.4866 × 0.35) × 3.5 = 0.62467
    expect(ped.angle - angle).toBeCloseTo(-side * 0.62467, 4);
  });

  it.each([
    ['先行の ID が大きい', { id: 'ped_9' }],
    ['先行が死亡', { alive: false }],
    ['先行が横並び歩きでない', { role: 'civilian' as NpcPedRole }],
    ['先行が歩行中でない', { state: 'flee' as NpcPedestrian['state'] }],
    ['先行が 8m 離れている', { x: 20, y: 30 }],
    ['先行が横に 8m 離れている', { x: 28, y: 22 }],
  ])('%sなら向きを変えない', (_label, leaderExtra) => {
    const { before, ped } = runPair(leaderExtra, {});
    expect(ped.angle).toBe(before);
  });
});

describe('updateWalkingPedestrian: タイルマップの横断判定', () => {
  /**
   * 車道で埋めたタイル幅 1m のマップに歩行者を置き、前方の点に青信号を置いて1回更新する
   * @param x - 歩行者X
   * @param y - 歩行者Y
   * @param angle - 向き
   * @param prepare - マップの追加設定
   * @returns 更新後の歩行者
   */
  function walkTowardGreen(x: number, y: number, angle: number, prepare: (map: TestMap) => void = () => {}) {
    const map = makeMap(TileType.ROAD, 1);
    prepare(map);
    const tl = placeLight(map, x + Math.cos(angle) * 1.1, y + Math.sin(angle) * 1.1);
    const { ai, world } = setup(map);
    world.elapsedSec = timeWhenLight(tl, 'green', angle);
    const ped = makePed('civilian', x, y, { angle, vx: 1, vy: 1 });
    ai.updateWalkingPedestrian(ped, 0.1, []);
    return { ped, world };
  }

  it.each([
    ['上端の行', 5.5, 0.5, Math.PI / 2],
    ['左端の列', 0.5, 5.5, 0],
    ['右端の列', 9.5, 5.5, Math.PI],
    ['下端の行', 5.5, 9.5, -Math.PI / 2],
  ])('%sでも車道上にいれば信号待ちせず向きも変えない', (_label, x, y, angle) => {
    const { ped } = walkTowardGreen(x, y, angle);
    expect(ped.state).toBe('walk');
    expect(ped.angle).toBe(angle);
  });

  it.each([
    ['左の外', -0.05, 5.5, 0],
    ['右の外', 10.05, 5.5, Math.PI],
    ['上の外', 5.5, -0.05, Math.PI / 2],
    ['下の外', 5.5, 10.05, -Math.PI / 2],
  ])('マップの%sは歩道とみなし、車道の手前の青信号で待つ', (_label, x, y, angle) => {
    const { ped } = walkTowardGreen(x, y, angle);
    expect(ped.state).toBe('wait_crosswalk');
    expect(ped.vx).toBe(0);
    expect(ped.vy).toBe(0);
  });

  it.each([
    ['歩道', TileType.SIDEWALK],
    ['公園', TileType.PARK],
  ])('%sから車道へ出る手前で車両側が青なら横断待ちに入り、歩かない', (_label, tile) => {
    const { ped, world } = walkTowardGreen(3.05, 4.5, 0, (map) => {
      setTile(map, 3, 4, tile);
      setTile(map, 2, 4, TileType.SIDEWALK);
    });
    expect(ped.state).toBe('wait_crosswalk');
    expect(world.moveActorOnFoot).not.toHaveBeenCalled();
  });

  it('南向きでも前方のタイルを正しく読む', () => {
    const { ped } = walkTowardGreen(4.5, 3.05, Math.PI / 2, (map) => {
      setTile(map, 4, 3, TileType.SIDEWALK);
      setTile(map, 4, 2, TileType.SIDEWALK);
    });
    expect(ped.state).toBe('wait_crosswalk');
  });

  it('前方も歩道なら信号があっても待たない', () => {
    const { ped } = walkTowardGreen(3.05, 4.5, 0, (map) => {
      setTile(map, 3, 4, TileType.SIDEWALK);
      setTile(map, 4, 4, TileType.SIDEWALK);
    });
    expect(ped.state).toBe('walk');
  });

  it.each([
    ['右端', 8.5, 5.5, 0],
    ['下端', 5.5, 8.5, Math.PI / 2],
  ])('前方がマップの%sの外周タイルなら向きを変える', (_label, x, y, angle) => {
    const { ped } = walkTowardGreen(x, y, angle);
    expect(ped.angle).not.toBe(angle);
  });

  it('車両側が赤なら待たずに歩き、向きも変えない', () => {
    const map = makeMap(TileType.SIDEWALK);
    setTile(map, 5, 4, TileType.ROAD);
    setTile(map, 4, 3, TileType.SIDEWALK);
    setTile(map, 4, 5, TileType.SIDEWALK);
    const tl = placeLight(map, 20.6, 18);
    const { ai, world } = setup(map);
    world.elapsedSec = timeWhenLight(tl, 'red', 0);
    const ped = makePed('civilian', 19.5, 18, { angle: 0 });
    ai.updateWalkingPedestrian(ped, 0.1, []);
    expect(ped.state).toBe('walk');
    expect(ped.angle).toBe(0);
    expect(world.moveActorOnFoot).toHaveBeenCalled();
  });
});

describe('updateWalkingPedestrian: 信号のない車道の手前で歩道沿いに曲がる', () => {
  /**
   * 東の車道へ向かう歩道上の歩行者を1回更新する
   * @param sides - 北・南のタイル種別
   * @param sides.north - 北隣のタイル種別
   * @param sides.south - 南隣のタイル種別
   * @param seq - 管理側の連番
   * @param elapsedSec - 経過時間
   * @param blocked - 衝突判定で塞がれている点の判定
   * @returns 更新後の歩行者
   */
  function walkTowardRoad(
    sides: { north: TileType; south: TileType },
    seq = 0,
    elapsedSec = 0,
    blocked: (x: number, y: number) => boolean = () => false,
  ) {
    const map = makeMap(TileType.ROAD);
    setTile(map, 4, 4, TileType.SIDEWALK);
    setTile(map, 4, 3, sides.north);
    setTile(map, 4, 5, sides.south);
    const { ai, world, manager } = setup(map);
    manager.peekSeq.mockReturnValue(seq);
    world.elapsedSec = elapsedSec;
    world.isPointBlocked.mockImplementation((x: number, y: number) => blocked(x, y));
    world.moveActorOnFoot.mockImplementation(() => undefined);
    const ped = makePed('civilian', 19.5, 18, { angle: 0 });
    ai.updateWalkingPedestrian(ped, 0.1, []);
    return ped.angle - Math.PI / 2;
  }

  const both = { north: TileType.SIDEWALK, south: TileType.SIDEWALK };

  it.each([
    [0, 0, Math.PI / 2],
    [1, 0, -Math.PI / 2],
    [0, 0.1, -Math.PI / 2],
    [0, 0.05, Math.PI / 2],
    [2, 0, Math.PI / 2],
    [3, 0.1, Math.PI / 2],
  ])('連番 %i・経過 %f 秒の偶奇で曲がる向き %f を決める', (seq, elapsed, angle) => {
    expect(walkTowardRoad(both, seq, elapsed)).toBeCloseTo(angle, 10);
  });

  it('先に試す側が歩けなければ反対側へ曲がる', () => {
    expect(walkTowardRoad({ north: TileType.SIDEWALK, south: TileType.ROAD })).toBeCloseTo(-Math.PI / 2, 10);
    expect(walkTowardRoad({ north: TileType.ROAD, south: TileType.PARK }, 1)).toBeCloseTo(Math.PI / 2, 10);
  });

  it('先に試す側が衝突物で塞がれていれば反対側へ曲がる', () => {
    expect(walkTowardRoad(both, 0, 0, (_x, y) => y > 19)).toBeCloseTo(-Math.PI / 2, 10);
  });

  it('曲がった先はタイル幅の 0.55 倍だけ横の点で確かめる', () => {
    const probed: Array<[number, number]> = [];
    walkTowardRoad(both, 0, 0, (x, y) => {
      probed.push([x, y]);
      return y > 18.1 && x < 20;
    });
    const sides = probed.filter(([x]) => x < 20);
    expect(sides).toHaveLength(2);
    expect(sides[0][0]).toBeCloseTo(19.5, 10);
    expect(sides[0][1]).toBeCloseTo(20.2, 10);
    expect(sides[1][0]).toBeCloseTo(19.5, 10);
    expect(sides[1][1]).toBeCloseTo(15.8, 10);
  });

  it('南の車道へ向かうときは、東西のうち歩道が続く側へ曲がる', () => {
    const map = makeMap(TileType.ROAD);
    setTile(map, 4, 4, TileType.SIDEWALK);
    setTile(map, 3, 4, TileType.SIDEWALK);
    const { ai } = setup(map);
    const ped = makePed('civilian', 18, 19.5, { angle: Math.PI / 2 });
    ai.updateWalkingPedestrian(ped, 0.01, []);
    expect(Math.cos(ped.angle)).toBeCloseTo(-1, 10);
  });

  it('両側とも歩けなければ向きを変えない', () => {
    expect(walkTowardRoad({ north: TileType.ROAD, south: TileType.ROAD })).toBeCloseTo(0, 10);
  });
});

describe('updateWalkingPedestrian: v3 マップの道路ルール', () => {
  /**
   * 車線ネットワークと車道範囲のあるワールドで1回更新する
   * @param decision - 道路ルールの判断
   * @returns 更新後の歩行者とワールド
   */
  function walkV3(decision: 'wait' | 'turn_along_sidewalk' | 'continue') {
    const { ai, world } = setup();
    world.laneNetwork = { nodes: new Map(), paths: new Map() };
    world.roadSurfaces = {};
    world.elapsedSec = 12;
    vi.mocked(decidePedestrianRoadWalk).mockReturnValue(decision);
    const ped = makePed('civilian', 18, 18, { angle: 0.3, vx: 1, vy: 1 });
    ai.updateWalkingPedestrian(ped, 0.1, []);
    return { ped, world };
  }

  it('横断待ちの判断なら止まって横断待ちに入る', () => {
    const { ped, world } = walkV3('wait');
    expect(decidePedestrianRoadWalk).toHaveBeenCalledWith(
      ped,
      world.laneNetwork,
      world.roadSurfaces,
      world.map,
      12,
      18 + Math.cos(0.3) * 1.1,
      18 + Math.sin(0.3) * 1.1,
    );
    expect(ped.state).toBe('wait_crosswalk');
    expect(ped.vx).toBe(0);
    expect(ped.vy).toBe(0);
    expect(world.moveActorOnFoot).not.toHaveBeenCalled();
  });

  it('歩道沿いに曲がる判断なら曲げてから歩く', () => {
    const { ped, world } = walkV3('turn_along_sidewalk');
    expect(turnAlongSidewalk).toHaveBeenCalledWith(ped, world.roadSurfaces, expect.any(Function));
    expect(ped.state).toBe('walk');
    expect(world.moveActorOnFoot).toHaveBeenCalled();
  });

  it('そのまま歩く判断なら曲げずに歩く', () => {
    const { ped, world } = walkV3('continue');
    expect(turnAlongSidewalk).not.toHaveBeenCalled();
    expect(ped.state).toBe('walk');
    expect(world.moveActorOnFoot).toHaveBeenCalled();
  });
});

describe('findUnblockedWalkAngle: 塞がれた前方からの迂回角', () => {
  /**
   * 指定の絶対角だけ衝突物で塞いで迂回角を求める
   * @param blockedOffsets - 塞ぐ相対角
   * @param angle - 歩行者の向き
   * @returns 選ばれた角度
   */
  function pick(blockedOffsets: number[], angle = 0.5): number {
    const { ai, world } = setup();
    const ped = makePed('civilian', 18, 18, { angle });
    world.isPointBlocked.mockImplementation((x: number, y: number) => {
      const a = Math.atan2(y - 18, x - 18);
      return blockedOffsets.some((o) => Math.abs(angleDiff(a, angle + o)) < 1e-6);
    });
    return ai.findUnblockedWalkAngle(ped, 1.1);
  }

  it('右90度・左90度・右45度・左45度・後ろの順に試す', () => {
    expect(pick([])).toBeCloseTo(0.5 + Math.PI / 2, 10);
    expect(pick([Math.PI / 2])).toBeCloseTo(0.5 - Math.PI / 2, 10);
    expect(pick([Math.PI / 2, -Math.PI / 2])).toBeCloseTo(0.5 + Math.PI / 4, 10);
    expect(pick([Math.PI / 2, -Math.PI / 2, Math.PI / 4])).toBeCloseTo(0.5 - Math.PI / 4, 10);
    expect(pick([Math.PI / 2, -Math.PI / 2, Math.PI / 4, -Math.PI / 4])).toBeCloseTo(0.5 + Math.PI, 10);
  });

  it('すべて塞がれていれば反転する', () => {
    const all = [Math.PI / 2, -Math.PI / 2, Math.PI / 4, -Math.PI / 4, Math.PI];
    expect(pick(all)).toBeCloseTo(0.5 + Math.PI, 10);
  });

  it('衝突判定には先読み点・半径・高さを渡す', () => {
    const { ai, world } = setup();
    const ped = makePed('civilian', 18, 18, { angle: 0, z: 2 });
    ai.findUnblockedWalkAngle(ped, 1.1);
    const [x, y, radius, z] = world.isPointBlocked.mock.calls[0];
    expect(x).toBeCloseTo(18, 10);
    expect(y).toBeCloseTo(19.1, 10);
    expect(radius).toBe(ped.radius);
    expect(z).toBe(2);
  });

  it.each([
    ['西端', 4.5, 20, Math.PI / 2, 0],
    ['東端', 35.5, 20, -Math.PI / 2, -Math.PI],
    ['北端', 20, 4.5, Math.PI, Math.PI / 2],
    ['南端', 20, 35.5, 0, -Math.PI / 2],
  ])('%sの外周タイルに出る候補は飛ばす', (_label, x, y, angle, expected) => {
    const { ai } = setup();
    const ped = makePed('civilian', x, y, { angle });
    expect(angleDiff(ai.findUnblockedWalkAngle(ped, 1.1), expected)).toBeCloseTo(0, 10);
  });

  it.each([
    ['西', 8.5, 20, Math.PI / 2, Math.PI],
    ['東', 31.5, 20, -Math.PI / 2, 0],
    ['北', 20, 8.5, Math.PI, -Math.PI / 2],
    ['南', 20, 31.5, 0, Math.PI / 2],
  ])('%sの外周の1つ内側のタイルは候補にできる', (_label, x, y, angle, expected) => {
    const { ai } = setup();
    const ped = makePed('civilian', x, y, { angle });
    expect(angleDiff(ai.findUnblockedWalkAngle(ped, 1.1), expected)).toBeCloseTo(0, 10);
  });

  it.each([
    ['建物', TileType.BUILDING],
    ['水域', TileType.WATER],
    ['線路', TileType.RAIL],
  ])('%sのタイルへ出る候補は飛ばす', (_label, tile) => {
    const map = makeMap(TileType.SIDEWALK);
    setTile(map, 4, 5, tile);
    const { ai } = setup(map);
    const ped = makePed('civilian', 18, 19.5, { angle: 0 });
    expect(ai.findUnblockedWalkAngle(ped, 1.1)).toBeCloseTo(-Math.PI / 2, 10);
  });
});
