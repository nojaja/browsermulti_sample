import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LanePath } from '../../../../../src/domain/road/laneNetwork';
import type { VehicleCategory } from '../../../../../src/game-app/game/constants';
import type { NpcDriverRole } from '../../../../../src/game-app/game/npc/NpcTypes';
import type { TrafficFrameCaches } from '../../../../../src/game-app/game/npc/traffic/driving/TrafficSteering';
import { EmergencyServiceManager } from '../../../../../src/game-app/game/npc/traffic/emergency/EmergencyServiceManager';
import { NpcTrafficManager } from '../../../../../src/game-app/game/npc/traffic/NpcTrafficManager';
import { createVehicleActor, TransitVehicle, type VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import type { INpcVehicleManager } from '../../../../../src/game-app/game/WorldTypes';
import { TileType } from '../../../../../src/map/MapTypes';
import { seatPassengers } from '../../../../helpers/world/occupants';
import {
  addNpcVehicle,
  addPed,
  createEverywhereLaneNetwork,
  createStubNpcManager,
  internals,
  makeAiDriver,
  TrafficStubWorld,
} from '../../../../helpers/world/trafficStubWorld';

/**
 * 2 点を結ぶ車線
 * @param id - ID
 * @param from - 始点
 * @param to - 終点
 * @param kind - 車線か接続路か
 * @returns 車線
 */
function lane(id: string, from: [number, number], to: [number, number], kind: LanePath['kind'] = 'lane'): LanePath {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return { id, kind, points: [from, to], cum: [0, length], length } as unknown as LanePath;
}

describe('救急車・消防車の出動', () => {
  let world: TrafficStubWorld;
  let manager: ReturnType<typeof createStubNpcManager> & { spawnNpcVehicle: ReturnType<typeof vi.fn> };
  let service: EmergencyServiceManager;

  /**
   * 車線を置き換える
   * @param lanes - 車線
   */
  function setLanes(...lanes: LanePath[]): void {
    world.laneNetwork = { paths: new Map(lanes.map((l) => [l.id, l])) };
  }

  beforeEach(() => {
    world = new TrafficStubWorld(100, 100);
    world.map.tiles.fill(TileType.ROAD);
    let n = 0;
    manager = Object.assign(createStubNpcManager(), {
      spawnNpcVehicle: vi.fn((category: VehicleCategory, x: number, y: number, angle: number) => {
        n += 1;
        return addNpcVehicle(world, `e${n}`, category, x, y, angle);
      }),
    });
    service = new EmergencyServiceManager(world.asWorld(), manager as unknown as INpcVehicleManager);
    // 東行き y=200、現場は (200, 200)
    setLanes(lane('east', [0, 200], [400, 200]));
  });

  it('クールダウンは経過時間だけ減り、0 で止まる', () => {
    service.emergencyCooldown = 1;
    service.tickCooldown(0.4);
    expect(service.emergencyCooldown).toBeCloseTo(0.6, 9);
    service.tickCooldown(5);
    expect(service.emergencyCooldown).toBe(0);
  });

  it.each(['tryDispatchFiretruck', 'tryDispatchAmbulance'] as const)(
    '%s は、出動したら 4 秒間は次を出さず、出動できなければすぐに再試行できる',
    (method) => {
      world.laneNetwork = null;
      service[method](200, 200);
      expect(service.emergencyCooldown).toBe(0);
      setLanes(lane('east', [0, 200], [400, 200]));
      service[method](200, 200);
      expect(service.emergencyCooldown).toBe(4);
      service[method](500, 200);
      expect(manager.spawnNpcVehicle).toHaveBeenCalledTimes(1);
    },
  );

  it('救急車は、対応中の現場には重ねて出さない', () => {
    addPed(manager, 'medic', 210, 200, 'paramedic');
    service.tryDispatchAmbulance(200, 200);
    expect(manager.spawnNpcVehicle).not.toHaveBeenCalled();
    expect(service.emergencyCooldown).toBe(0);
  });

  it('近くで活動中の救急救命士は、100m ちょうどまで対応中とみなす', () => {
    addPed(manager, 'far', 900, 900, 'paramedic');
    const medic = addPed(manager, 'medic', 60, 80, 'paramedic');
    expect(service.hasActiveAmbulanceResponseAt(0, 0)).toBe(true);
    medic.x = 60.1;
    expect(service.hasActiveAmbulanceResponseAt(0, 0)).toBe(false);
    medic.x = 0;
    medic.alive = false;
    expect(service.hasActiveAmbulanceResponseAt(0, 0)).toBe(false);
    addPed(manager, 'walker', 0, 0);
    expect(service.hasActiveAmbulanceResponseAt(0, 0)).toBe(false);
  });

  it('出動中の救急車は、100m ちょうどまで対応中とみなす', () => {
    const v = addNpcVehicle(world, 'a', 'ambulance', 60, 80, 0, { state: 'responding_emergency' });
    /**
     * 原点が対応中か
     * @returns 対応中なら true
     */
    const active = (): boolean => service.hasActiveAmbulanceResponseAt(0, 0);
    expect(active()).toBe(true);
    v.x = 60.1;
    expect(active()).toBe(false);
    v.x = 0;
    v.isNpc = false;
    expect(active()).toBe(false);
    v.isNpc = true;
    v.exploded = true;
    expect(active()).toBe(false);
    v.exploded = false;
    v.aiDriver = makeAiDriver({ state: 'patrol' });
    expect(active()).toBe(false);
    v.aiDriver = undefined;
    expect(active()).toBe(false);
    addNpcVehicle(world, 'f', 'firetruck', 0, 0, 0, { state: 'responding_emergency' });
    expect(active()).toBe(false);
  });

  it('蘇生できる患者のうち、範囲内で最も近い人を選ぶ', () => {
    /**
     * 倒れている患者を足す
     * @param id - ID
     * @param x - X
     * @returns 患者
     */
    const patient = (id: string, x: number) => Object.assign(addPed(manager, id, x, 0), { downed: true });
    expect(service.findNearestRevivablePatient(0, 0, 10)).toBeUndefined();
    patient('edge', 10);
    expect(service.findNearestRevivablePatient(0, 0, 10)).toBeUndefined();
    const first = patient('first', 5);
    patient('same', -5);
    patient('farther', 6);
    expect(service.findNearestRevivablePatient(0, 0, 10)).toBe(first);
    Object.assign(patient('vanishing', 1), { alive: false, state: 'walk' });
    Object.defineProperty(patient('hopeless', 1), 'canBeRevived', { value: false });
    Object.assign(patient('standing', 1), { downed: false });
    expect(service.findNearestRevivablePatient(0, 0, 10)).toBe(first);
    const corpse = Object.assign(patient('corpse', 2), { alive: false, state: 'dead' });
    expect(service.findNearestRevivablePatient(0, 0, 10)).toBe(corpse);
  });

  it.each([
    ['ambulance', 'paramedic', 171],
    ['firetruck', 'firefighter', 151],
  ] as const)('%s は現場へ向かう車線の目標距離の地点から、サイレンを鳴らして急行する', (kind, role, x) => {
    const v = service.dispatchEmergencyVehicle(kind, 200, 210);
    expect(manager.spawnNpcVehicle).toHaveBeenCalledWith(kind, x, 200, Math.atan2(10, 200 - x), role, true);
    expect(v?.sirenActive).toBe(true);
    expect(v?.aiDriver).toMatchObject({
      state: 'responding_emergency',
      missionOrder: 'goto_area',
      targetX: 200,
      targetY: 210,
    });
  });

  it('運転手のいない車両でも、サイレンを鳴らして返す', () => {
    manager.spawnNpcVehicle.mockImplementation((category: VehicleCategory, x: number, y: number) =>
      addNpcVehicle(world, 'noai', category, x, y, 0, null),
    );
    expect(service.dispatchEmergencyVehicle('ambulance', 200, 200)?.sirenActive).toBe(true);
  });

  it.each([
    ['fire_station', 230, 169],
    ['fire_station', 230.1, 149],
    ['hospital', 200, 149],
  ])('消防車は、消防署（%s, x=%d）の半径の 1.5 倍以内なら近くから出る', (kind, x, expected) => {
    world.map.facilityZones.push({ kind, x, y: 200, radius: 20 });
    service.dispatchEmergencyVehicle('firetruck', 200, 200);
    expect(manager.spawnNpcVehicle.mock.calls[0][1]).toBe(expected);
  });

  it('同じ種類は、爆発していない車両が 3 台までしか出さない', () => {
    for (const id of ['a', 'b', 'c']) addNpcVehicle(world, id, 'ambulance', 0, 0);
    expect(service.dispatchEmergencyVehicle('ambulance', 200, 200)).toBeNull();
    expect(service.dispatchEmergencyVehicle('firetruck', 200, 200)).not.toBeNull();
    (world.vehicles.get('a') as VehicleActor).exploded = true;
    expect(service.dispatchEmergencyVehicle('ambulance', 200, 200)).not.toBeNull();
  });

  it('可視範囲の外を優先し、無ければ見えている地点から出す', () => {
    world.outsideVisibilityAt = vi.fn((x: number) => x < 100);
    service.dispatchEmergencyVehicle('ambulance', 200, 200);
    expect(manager.spawnNpcVehicle.mock.calls[0][1]).toBe(99);
    world.outsideVisibilityAt = vi.fn(() => false);
    service.dispatchEmergencyVehicle('ambulance', 200, 200);
    expect(manager.spawnNpcVehicle.mock.calls[1][1]).toBe(169);
  });

  it('現場から遠ざかる車線・接続路・車道でない所・マップの外からは出さない', () => {
    /**
     * 1 本の車線だけで出動を試す
     * @param l - 車線
     * @param target - 現場
     * @returns 出動した車両
     */
    const tryLane = (l: LanePath, target: [number, number] = [200, 200]) => {
      setLanes(l);
      return service.dispatchEmergencyVehicle('ambulance', ...target);
    };
    expect(tryLane(lane('away', [190, 200], [0, 200]))).toBeNull();
    expect(tryLane(lane('across', [150, 100], [150, 300]), [250, 350])).not.toBeNull();
    expect(tryLane(lane('away-south', [150, 100], [150, 300]), [250, 90])).toBeNull();
    expect(tryLane(lane('connector', [0, 200], [190, 200], 'connector'))).toBeNull();
    expect(tryLane(lane('outside', [-50, 200], [-1, 200]))).toBeNull();
    world.map.tiles.fill(TileType.SIDEWALK);
    expect(tryLane(lane('sidewalk', [0, 200], [190, 200]))).toBeNull();
  });

  it('車線の両端 1m には出さず、同じ誤差なら先の候補を選ぶ', () => {
    setLanes(lane('short', [168, 200], [170, 200]));
    expect(service.dispatchEmergencyVehicle('ambulance', 200, 200)).toBeNull();
    setLanes(lane('first', [168, 200], [172, 200]), lane('second', [200, 230], [200, 226]));
    service.dispatchEmergencyVehicle('ambulance', 200, 200);
    expect(manager.spawnNpcVehicle.mock.calls[0].slice(1, 3)).toEqual([169, 200]);
  });
});

/** NpcTrafficManager の内部の部品 */
interface TrafficInternals {
  frameCaches: TrafficFrameCaches;
  laneDriver: { sortedVehicles: VehicleActor[] | null };
  spawner: Record<'tickSpawnTimer' | 'manageTrafficPopulation' | 'trySpawnBusNearBusStop', () => void>;
  driving: {
    updateNpcVehicle: (v: VehicleActor, dt: number) => void;
    updateSpecialVehicleFeatures: (dt: number) => void;
  };
}

/**
 * 交通マネージャーと依存スタブを作る
 * @returns ハーネス
 */
function createTraffic() {
  const world = new TrafficStubWorld();
  const tryDispatchFiretruck = vi.fn();
  const base = createStubNpcManager();
  const manager = Object.assign(base, {
    allocateSeq: vi.fn(() => 1),
    killPedestrian: vi.fn(),
    emergencyManager: { tryDispatchFiretruck },
    pedManager: { ...base.pedManager, ejectDriverForCarjack: vi.fn() },
  });
  const spawnVehicle = vi.fn(
    (category: VehicleCategory, x: number, y: number, angle: number, _isPolice: boolean): VehicleActor => {
      const v = createVehicleActor(category, 'v9', undefined, x, y, angle);
      world.vehicles.set(v.id, v);
      return v;
    },
  );
  Object.assign(world, { spawnVehicle });
  const traffic = new NpcTrafficManager(world.asWorld(), manager as unknown as INpcVehicleManager);
  const parts = internals<TrafficInternals>(traffic);
  return { world, manager, spawnVehicle, traffic, parts, tryDispatchFiretruck };
}

describe('交通の 1 フレーム', () => {
  it('バス停のバスは最初のフレームと、その後 3 秒ごとに試す', () => {
    const { traffic, parts } = createTraffic();
    const bus = vi.spyOn(parts.spawner, 'trySpawnBusNearBusStop').mockReturnValue();
    vi.spyOn(parts.spawner, 'manageTrafficPopulation').mockReturnValue();
    traffic.stepTraffic(0);
    expect(bus).toHaveBeenCalledTimes(1);
    traffic.stepTraffic(2.5);
    expect(bus).toHaveBeenCalledTimes(1);
    traffic.stepTraffic(0.5);
    expect(bus).toHaveBeenCalledTimes(2);
  });

  it('運転中だけ X 順のキャッシュを使い、対象の NPC 車両だけを動かす', () => {
    const { world, manager, traffic, parts } = createTraffic();
    vi.spyOn(parts.spawner, 'manageTrafficPopulation').mockReturnValue();
    vi.spyOn(parts.spawner, 'trySpawnBusNearBusStop').mockReturnValue();
    const special = vi.spyOn(parts.driving, 'updateSpecialVehicleFeatures').mockReturnValue();
    const seen: unknown[] = [];
    vi.spyOn(parts.driving, 'updateNpcVehicle').mockImplementation((v) => {
      const c = parts.frameCaches;
      seen.push({
        id: v.id,
        ready: c.frameCachesReady,
        vehicles: c.sortedVehiclesBuf.map((o) => o.id),
        laneVehicles: parts.laneDriver.sortedVehicles?.map((o) => o.id),
        sirens: c.sirenVehiclesBuf.map((o) => o.id),
        peds: c.sortedPedsBuf.map((o) => o.id),
      });
    });
    addNpcVehicle(world, 'npc', 'compact', 30, 0);
    addNpcVehicle(world, 'player', 'compact', 10, 0).isNpc = false;
    addNpcVehicle(world, 'wreck', 'police', 20, 0).exploded = true;
    addNpcVehicle(world, 'empty', 'compact', 5, 0, 0, null);
    addNpcVehicle(world, 'siren', 'police', 0, 0, 0, null).sirenActive = true;
    (world.vehicles.get('wreck') as VehicleActor).sirenActive = true;
    addPed(manager, 'right', 9, 0);
    addPed(manager, 'left', 1, 0);
    addPed(manager, 'dead', 2, 0).alive = false;
    addPed(manager, 'downed', 3, 0).downed = true;
    const frame = {
      id: 'npc',
      ready: true,
      vehicles: ['siren', 'empty', 'player', 'wreck', 'npc'],
      laneVehicles: ['siren', 'empty', 'player', 'wreck', 'npc'],
      sirens: ['siren'],
      peds: ['left', 'right'],
    };
    traffic.stepTraffic(0.1);
    traffic.stepTraffic(0.1);
    expect(seen).toEqual([frame, frame]);
    expect(parts.frameCaches.frameCachesReady).toBe(false);
    expect(parts.laneDriver.sortedVehicles).toBeNull();
    expect(special).toHaveBeenCalledTimes(2);
  });
});

describe('NPC 車両のスポーン', () => {
  it.each<[VehicleCategory, NpcDriverRole | undefined, NpcDriverRole, boolean]>([
    ['compact', undefined, 'civilian', false],
    ['taxi', undefined, 'taxi_driver', false],
    ['police', undefined, 'police', true],
    ['police', 'civilian', 'civilian', true],
    ['compact', 'military', 'military', true],
    ['compact', 'tv_crew', 'tv_crew', false],
  ])('%s（指定 %s）は %s が運転し、警察扱いは %s', (category, override, role, isPolice) => {
    const { traffic, spawnVehicle } = createTraffic();
    const v = traffic.spawnNpcVehicle(category, 1, 2, 0.5, override);
    expect(spawnVehicle).toHaveBeenCalledWith(category, 1, 2, 0.5, isPolice);
    expect(v).toMatchObject({ isNpc: true, driverId: 'npc_v9', hansyaId: undefined, sirenActive: false });
    expect(v.aiDriver).toEqual({ ...makeAiDriver({ role }), hansyaId: undefined });
  });

  it('5 台に 1 台は攻撃的な性格になる', () => {
    const { traffic, manager } = createTraffic();
    manager.allocateSeq.mockReturnValue(10);
    expect(traffic.spawnNpcVehicle('compact', 0, 0, 0).aiDriver?.isAggressivePersonality).toBe(true);
  });

  it.each(['ambulance', 'firetruck'] as const)('%s はサイレンを鳴らし、信号を無視して走る', (category) => {
    const v = createTraffic().traffic.spawnNpcVehicle(category, 0, 0, 0);
    expect([v.sirenActive, v.aiDriver?.aggression]).toEqual([true, true]);
  });

  it('反社の車両は縄張りの ID を持ち、見つけた脅威を攻撃する', () => {
    const { traffic, manager } = createTraffic();
    manager.getHansyaZoneAt.mockReturnValue({ id: 'gang' });
    const v = traffic.spawnNpcVehicle('hansya_car', 0, 0, 0);
    expect(v.hansyaId).toBe('gang');
    expect(v.aiDriver).toMatchObject({
      role: 'hansya',
      hansyaId: 'gang',
      threatSearch: 'line_of_sight',
      threatReaction: 'attack',
    });
    expect(traffic.spawnNpcVehicle('compact', 0, 0, 0).hansyaId).toBeUndefined();
  });

  it('車線へ寄せる指定があり、車線があるときだけ、車線の位置と向きに置く', () => {
    const { traffic, world, spawnVehicle } = createTraffic();
    traffic.spawnNpcVehicle('compact', 3, 4, 0.5, undefined, true);
    expect(spawnVehicle.mock.lastCall?.slice(1, 4)).toEqual([3, 4, 0.5]);
    const net = createEverywhereLaneNetwork(Math.PI / 2);
    const nearest = net.nearestLane.getMockImplementation() as (x: number, y: number) => { path: object };
    net.nearestLane.mockImplementation((x: number, y: number) => {
      const hit = nearest(x + 2, y);
      return { ...hit, path: { ...hit.path, id: 'lane7' } };
    });
    world.laneNetwork = net;
    const v = traffic.spawnNpcVehicle('compact', 3, 4, 0.5, undefined, true);
    const [, x, y, angle] = spawnVehicle.mock.lastCall as [string, number, number, number, boolean];
    expect([x, y, angle].map((n) => Math.round(n * 1e6) / 1e6)).toEqual([5, 4, 1.570796]);
    expect(v.aiDriver?.laneId).toBe('lane7');
    traffic.spawnNpcVehicle('compact', 3, 4, 0.5);
    expect(spawnVehicle.mock.lastCall?.slice(1, 4)).toEqual([3, 4, 0.5]);
  });
});

describe('危険への反応', () => {
  it.each([
    ['gunshot', 22, false],
    ['fire', 22, true],
    ['explosion', 32, true],
  ] as const)('%s は半径 %dm ちょうどまで届き、消防車の出動は %s', (kind, radius, firetruck) => {
    const { traffic, world, tryDispatchFiretruck } = createTraffic();
    const near = addNpcVehicle(world, 'near', 'compact', 5, 7 + radius);
    const far = addNpcVehicle(world, 'far', 'compact', 5, 7 + radius + 0.1);
    traffic.notifyDangerEvent(5, 7, kind);
    expect([near.aiDriver?.aggression, far.aiDriver?.aggression]).toEqual([true, false]);
    expect(tryDispatchFiretruck.mock.calls).toEqual(firetruck ? [[5, 7]] : []);
  });

  it('一般の運転手は、順番に暴走するか降りて逃げる', () => {
    const { traffic, world, manager } = createTraffic();
    const v = addNpcVehicle(world, 'v', 'compact', 0, 0);
    traffic.notifyDangerEvent(0, 0, 'gunshot', 'shooter');
    expect(manager.pedManager.ejectDriverAsPedestrian.mock.calls).toEqual([[v, 'flee', 'shooter']]);
    expect(v.aiDriver).toMatchObject({ aggression: true, state: 'patrol' });
    manager.allocateSeq.mockReturnValue(2);
    traffic.notifyDangerEvent(0, 0, 'gunshot');
    expect(manager.pedManager.ejectDriverAsPedestrian).toHaveBeenCalledTimes(1);
    expect(v.aiDriver).toMatchObject({ state: 'panic_drive', stateTimer: 5 });
  });

  it('反社は降りて戦い、警察は反応しない', () => {
    const { traffic, world, manager } = createTraffic();
    const gang = addNpcVehicle(world, 'g', 'hansya_car', 0, 0, 0, { role: 'hansya' });
    const police = addNpcVehicle(world, 'p', 'police', 0, 0, 0, { role: 'police' });
    traffic.notifyDangerEvent(0, 0, 'gunshot');
    expect(manager.pedManager.ejectDriverAsPedestrian.mock.calls).toEqual([[gang, 'combat', null]]);
    expect([gang.aiDriver?.aggression, police.aiDriver?.aggression]).toEqual([false, false]);
    expect(manager.allocateSeq).not.toHaveBeenCalled();
  });

  it.each<[string, (v: VehicleActor) => void]>([
    ['NPC でない', (v) => Object.assign(v, { isNpc: false })],
    ['爆発済み', (v) => Object.assign(v, { exploded: true })],
    ['運転手がいない', (v) => Object.assign(v, { driverId: null })],
    ['AI が無い', (v) => Object.assign(v, { aiDriver: undefined })],
    ['車内に留まる指示がある', (v) => Object.assign(v.aiDriver as object, { stayInCar: true })],
  ])('%s車両は反応しない', (_label, change) => {
    const { traffic, world, manager } = createTraffic();
    change(addNpcVehicle(world, 'v', 'compact', 0, 0));
    traffic.notifyDangerEvent(0, 0, 'gunshot');
    expect(manager.allocateSeq).not.toHaveBeenCalled();
  });
});

describe('奪取と爆発', () => {
  it('奪われた NPC 車両は、運転手を降ろして AI を外す', () => {
    const { traffic, world, manager } = createTraffic();
    const v = addNpcVehicle(world, 'v', 'compact', 0, 0);
    v.honking = true;
    traffic.handleCarjack(v, 'thief');
    expect(manager.pedManager.ejectDriverForCarjack.mock.calls).toEqual([[v, 'thief', 'thief']]);
    expect(v).toMatchObject({ isNpc: false, aiDriver: undefined, honking: false });
    v.honking = true;
    traffic.handleCarjack(v, 'thief');
    expect(manager.pedManager.ejectDriverForCarjack).toHaveBeenCalledTimes(1);
    expect(v.honking).toBe(true);
  });

  it('爆発した車両の NPC 運転手は、車の位置で焼死体になり、車両は止まる', () => {
    const { traffic, world, manager } = createTraffic();
    const v = addNpcVehicle(world, 'v', 'police', 7, 8);
    Object.assign(v, { honking: true, sirenActive: true });
    const driver = addPed(manager, 'driver', 0, 0);
    manager.pedManager.ejectDriverAsPedestrian.mockReturnValue(driver);
    traffic.handleVehicleExploded(v);
    expect(manager.pedManager.ejectDriverAsPedestrian.mock.calls).toEqual([[v, 'walk', null]]);
    expect(driver).toMatchObject({ x: 7, y: 8, isCharred: true });
    expect(manager.killPedestrian.mock.calls).toEqual([[driver]]);
    expect(v).toMatchObject({
      driverId: null,
      isNpc: false,
      aiDriver: undefined,
      honking: false,
      sirenActive: false,
    });
  });

  it('運転手がプレイヤーか不在なら、焼死体を出さない', () => {
    const { traffic, world, manager } = createTraffic();
    world.addPlayer('hero', 0, 0);
    for (const driverId of ['hero', null]) {
      const v = addNpcVehicle(world, 'v', 'compact', 0, 0);
      v.driverId = driverId;
      traffic.handleVehicleExploded(v);
    }
    expect(manager.pedManager.ejectDriverAsPedestrian).not.toHaveBeenCalled();
    traffic.handleVehicleExploded(addNpcVehicle(world, 'ghost', 'compact', 0, 0));
    expect(manager.killPedestrian).not.toHaveBeenCalled();
  });

  it.each([
    [0, 0],
    [3, 3],
    [12, 8],
  ])('乗客 %d 人のバスは、%d 人を焼死体にする', (passengers, bodies) => {
    const { traffic, world, manager } = createTraffic();
    const bus = addNpcVehicle(world, 'bus', 'bus', 7, 8) as TransitVehicle;
    expect(bus).toBeInstanceOf(TransitVehicle);
    const riders = seatPassengers(bus, passengers);
    traffic.handleVehicleExploded(bus);
    // 別人を作らず、乗っていた本人を残す
    expect(manager.spawnPedestrian).not.toHaveBeenCalled();
    expect(manager.pedestrians).toEqual(riders.slice(0, bodies));
    expect(manager.killPedestrian).toHaveBeenCalledTimes(bodies);
    for (const ped of manager.pedestrians) {
      expect(ped).toMatchObject({ isCharred: true, sourceVehicleId: 'bus', vehicleId: null, x: 7, y: 8 });
    }
    expect(bus.passengersCount).toBe(0);
  });
});

describe('スクリプトからの車両命令', () => {
  it.each<[string, (t: NpcTrafficManager) => void, object]>([
    [
      '移動',
      (t) => t.gotoAreaInCar('v', 5, 6),
      { state: 'goto_area', missionOrder: 'goto_area', targetX: 5, targetY: 6 },
    ],
    [
      '追従',
      (t) => t.followCarInCar('v', 'lead'),
      { state: 'follow_car', missionOrder: 'follow_car', targetEntityId: 'lead' },
    ],
    ['車内待機', (t) => t.setCharToStayInCar('v', true), { stayInCar: true }],
    ['攻撃的運転', (t) => t.setCharDriveAggression('v', true), { aggression: true }],
    ['最高速度', (t) => t.setCharMaxDriveSpeed('v', 12), { maxDriveSpeed: 12 }],
    ['車載武器', (t) => t.setCharToUseCarWeapon('v', true), { useCarWeapon: true }],
    [
      '走り去り',
      (t) => t.makeCarDriveAway('v'),
      { state: 'panic_drive', missionOrder: 'drive_away', aggression: true },
    ],
    ['停止', (t) => t.giveDriverAndBrake('v'), { state: 'braking_stop', missionOrder: null }],
    [
      '脅威への反応',
      (t) => t.setCharThreatSearch('v', 'line_of_sight', 'attack'),
      { threatSearch: 'line_of_sight', threatReaction: 'attack' },
    ],
  ])('%sの命令は、指定した項目だけを書き換える', (_label, command, changes) => {
    const { traffic, world } = createTraffic();
    const v = addNpcVehicle(world, 'v', 'compact', 0, 0, 0, { role: 'taxi_driver', missionOrder: 'kill_char' });
    command(traffic);
    expect(v.aiDriver).toEqual({ ...makeAiDriver({ role: 'taxi_driver', missionOrder: 'kill_char' }), ...changes });
  });

  it('通常の交通へ戻すと、命令と攻撃性を消して NPC に戻す', () => {
    const { traffic, world } = createTraffic();
    const v = addNpcVehicle(world, 'v', 'compact', 0, 0, 0, {
      state: 'panic_drive',
      missionOrder: 'drive_away',
      aggression: true,
    });
    v.isNpc = false;
    traffic.makeCarADummy('v');
    expect(v.isNpc).toBe(true);
    expect(v.aiDriver).toEqual(makeAiDriver());
  });

  it('運転手のいない車両には一般の運転手を乗せ、既にいる運転手の ID は変えない', () => {
    const { traffic, world } = createTraffic();
    const v = addNpcVehicle(world, 'v', 'compact', 0, 0, 0, null);
    Object.assign(v, { isNpc: false, driverId: null });
    traffic.setCarJammedAccelerator('v', true);
    expect(v).toMatchObject({ isNpc: true, driverId: 'npc_v', jammedAccelerator: true });
    expect(v.aiDriver).toMatchObject({ role: 'civilian', state: 'patrol' });
    Object.assign(v, { aiDriver: undefined, driverId: 'someone' });
    traffic.setCarJammedAccelerator('v', false);
    expect(v).toMatchObject({ driverId: 'someone', jammedAccelerator: false });
  });

  it('居ない車両・爆発した車両への命令は無視する', () => {
    const { traffic, world } = createTraffic();
    const v = addNpcVehicle(world, 'v', 'compact', 0, 0, 0, null);
    Object.assign(v, { exploded: true, isNpc: false });
    for (const id of ['v', 'missing']) {
      traffic.makeCarADummy(id);
      traffic.setCarJammedAccelerator(id, true);
      traffic.makeCarDriveAway(id);
    }
    expect(v).toMatchObject({ isNpc: false, aiDriver: undefined });
    expect(v.jammedAccelerator).toBeFalsy();
  });
});
