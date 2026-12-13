import { describe, expect, it, vi } from 'vitest';
import { NpcPedestrianActor, PlayerActor } from '../src/game-app/game/CharacterActor';
import { PLAYER_VISIBILITY_RADIUS, type VehicleCategory } from '../src/game-app/game/constants';
import type { NpcDriverAI, NpcPedRole } from '../src/game-app/game/npc/NpcTypes';
import { hasLineOfSightInMap, isRestrictedRoadArea, PoliceDispatchSystem } from '../src/game-app/game/npc/PoliceDispatchSystem';
import { KillCause } from '../src/game-app/game/rules/GameRules';
import { StandardVehicle, type VehicleActor } from '../src/game-app/game/VehicleActor';
import type { INpcVehicleManager, IWorldState } from '../src/game-app/game/WorldTypes';
import { type CityMapData, ROAD_ARROW_RIGHT, TileType } from '../src/map/MapData';

/**
 * 派遣ルールのみを進めるために、地形・乱数・NPC生成の入出力を固定する。
 * @param wanted 対象の手配度
 * @returns ワールド、派遣システム、NPC生成の記録
 */
function dispatchScene(wanted = 1) {
  const target = new PlayerActor({ id: 'target', name: 'Target', isBot: false, colorIndex: 0, x: 60, y: 60 });
  target.wantedLevel = wanted;
  const vehicles = new Map<string, VehicleActor>();
  const pedestrians: NpcPedestrianActor[] = [];
  const map = {
    width: 40,
    height: 35,
    tileSize: 4,
    tiles: new Uint8Array(1400).fill(TileType.ROAD),
    roadArrows: new Uint8Array(1400),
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
  const manager = {
    pedestrians,
    spawnNpcVehicle: spawnVehicle,
    spawnPedestrian: spawnPed,
    getEffectiveMaxSpeed: vi.fn().mockReturnValue(20),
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
    dispatch: new PoliceDispatchSystem(world, manager),
  };
}

/**
 * 対象を追跡中の車両を指定位置に置く。
 * @param scene 対象シーン
 * @param category 車種
 * @param x 車両 X 座標
 * @param y 車両 Y 座標
 * @returns 追跡車両
 */
function addPursuer(scene: ReturnType<typeof dispatchScene>, category: VehicleCategory, x: number, y: number) {
  const vehicle = scene.spawnVehicle(category, x, y, 0, 'police');
  vehicle.isPoliceNpc = true;
  vehicle.policeTargetId = scene.target.id;
  vehicle.sirenActive = true;
  return vehicle;
}

describe('警察派遣の地形判定', () => {
  it.each([
    [12, 12, 32, 20, true],
    [32, 20, 12, 12, true],
    [12, 12, 30, 30, false],
    [30, 30, 12, 12, false],
    [20, 20, 20, 20, true],
    [0, 16, -12, 16, false],
    [156, 16, 170, 16, false],
    [16, 0, 16, -12, false],
    [16, 136, 16, 152, false],
  ] as const)('(%s, %s) から (%s, %s) への視認は %s', (x1, y1, x2, y2, visible) => {
    const { map } = dispatchScene();
    map.tiles[205] = TileType.BUILDING;
    expect(hasLineOfSightInMap(map, x1, y1, x2, y2)).toBe(visible);
  });

  it.each([
    [0, 0, TileType.ROAD, false],
    [4, 0, TileType.BUILDING, true],
    [0, 4, TileType.WATER, true],
    [8, 8, TileType.RAIL, true],
    [12, 8, TileType.SIDEWALK, false],
    [-0.01, 0, TileType.ROAD, true],
    [0, -0.01, TileType.ROAD, true],
    [160, 0, TileType.ROAD, true],
    [0, 140, TileType.ROAD, true],
    [159.99, 139.99, TileType.ROAD, false],
  ] as const)('(%s, %s) のタイル種別 %s の制限判定は %s', (x, y, tile, restricted) => {
    const { map } = dispatchScene();
    const tx = Math.floor(x / 4);
    const ty = Math.floor(y / 4);
    if (tx >= 0 && ty >= 0 && tx < 40 && ty < 35) map.tiles[ty * 40 + tx] = tile;
    expect(isRestrictedRoadArea(map, x, y)).toBe(restricted);
  });
});

describe('警察車両の派遣・降車・追跡', () => {
  it('巡回車は条件を満たす場合だけ転用され、追跡対象を失うと巡回へ戻る', () => {
    const scene = dispatchScene();
    const { dispatch, target, spawnVehicle, spawnPed } = scene;
    const civilian = spawnVehicle('sedan', 18, 60, 0, 'civilian');
    const wreck = addPursuer(scene, 'police', 16, 60);
    const roadblock = addPursuer(scene, 'police', 14, 60);
    const deployed = addPursuer(scene, 'police', 12, 60);
    const patrol = addPursuer(scene, 'police', 10, 60);
    for (const vehicle of [wreck, roadblock, deployed, patrol]) vehicle.policeTargetId = null;
    wreck.exploded = true;
    roadblock.isRoadblock = true;
    deployed.aiDriver!.crewDeployed = true;

    dispatch.updatePoliceAndMilitary(0.1);
    expect(patrol).toMatchObject({
      policeTargetId: target.id,
      sirenActive: true,
      throttleActive: true,
      aiDriver: { targetEntityId: target.id, state: 'pursuing', aggression: true },
    });
    expect([civilian, wreck, roadblock, deployed].map((v) => v.policeTargetId)).toEqual([null, null, null, null]);
    expect(spawnVehicle).toHaveBeenCalledTimes(5);
    expect(spawnPed).not.toHaveBeenCalled();
    target.wantedLevel = 0;
    dispatch.updatePoliceAndMilitary(0.1);
    expect(patrol).toMatchObject({
      policeTargetId: null,
      sirenActive: false,
      isAnchorPinning: false,
      aiDriver: {
        targetEntityId: null,
        state: 'patrol',
        aggression: false,
        policeRole: 'NONE',
        policeTacticalState: 'PURSUE',
      },
    });
    expect(dispatch.policeSpottingPlayer.get(target.id)).toBe(false);
  });

  it.each([
    { category: 'police', level: 1, inVehicle: false, role: 'cop', guns: ['pistol'], states: ['combat'] },
    {
      category: 'police',
      level: 2,
      inVehicle: true,
      role: 'cop',
      guns: ['pistol', 'pistol'],
      states: ['arrest', 'arrest'],
    },
    {
      category: 'swat',
      level: 4,
      inVehicle: false,
      role: 'swat_trooper',
      guns: ['smg', 'smg', 'smg', 'smg'],
      states: ['arrest', 'combat', 'combat', 'combat'],
    },
    {
      category: 'agent_car',
      level: 5,
      inVehicle: false,
      role: 'agent',
      guns: ['shotgun', 'silenced_smg'],
      states: ['combat', 'combat'],
    },
  ] as const)('$category の乗員を所定の位置・人数・装備で降ろし、再展開を防ぐ', (testCase) => {
    const { category, level, inVehicle, role, guns, states } = testCase;
    const scene = dispatchScene(level);
    const { dispatch, target, pedestrians, spawnPed } = scene;
    const vehicle = addPursuer(scene, category, 55, 59);
    vehicle.angle = Math.PI / 6;
    vehicle.vx = 10;
    vehicle.vy = 1;
    vehicle.skidding = true;
    vehicle.isAnchorPinning = true;
    target.vehicleId = inVehicle ? 'parked' : null;
    dispatch.updatePoliceAndMilitary(0.1);
    expect(vehicle).toMatchObject({
      vx: 0,
      vy: 0,
      braking: true,
      skidding: false,
      isAnchorPinning: false,
      doorTimer: 0.6,
      aiDriver: { crewDeployed: true, state: 'braking_stop', policeTacticalState: 'DISMOUNT_SURROUND' },
    });
    expect(spawnPed).toHaveBeenCalledTimes(guns.length);
    const offsets =
      category === 'swat'
        ? [
            [1, 0],
            [1, -1.1],
            [1, -2.2],
            [1, -3.3],
          ]
        : [
            [1, 0],
            [-1, 0],
          ];
    for (const [i, ped] of pedestrians.entries()) {
      const [side, forward] = offsets[i];
      expect(ped).toMatchObject({ role, state: states[i], targetId: target.id, sourceVehicleId: vehicle.id });
      expect(ped.getActiveWeaponSlot().id).toBe(guns[i]);
      expect(ped.x).toBeCloseTo(55 - side * 0.9 + (forward * Math.sqrt(3)) / 2, 5);
      expect(ped.y).toBeCloseTo(59 + side * 0.9 * Math.sqrt(3) + forward * 0.5, 5);
    }
    target.x = 95;
    target.vx = 2.5;
    dispatch.updatePoliceAndMilitary(0.1);
    expect(vehicle.policeTargetId).toBeNull();
    expect(spawnPed).toHaveBeenCalledTimes(guns.length);
  });

  it('未視認では最後の犯行地点へ急行し、到着すると低速で周辺を捜索する', () => {
    const scene = dispatchScene();
    const { target, dispatch, avoidance, map } = scene;
    target.lastCrimeX = 64;
    target.lastCrimeY = 95;
    target.vehicleId = 'suspect-car';
    const car = addPursuer(scene, 'police', 20, 100);
    car.angle = Math.PI / 2;
    car.handbraking = true;
    dispatch.updatePoliceAndMilitary(0.1);
    expect(dispatch.policeSpottingPlayer.get(target.id)).toBe(false);
    expect(car.angle).toBeCloseTo(Math.PI / 2 - 0.34);
    expect(car.vx).toBeCloseTo(Math.sin(0.34) * 17);
    expect(car.vy).toBeCloseTo(Math.cos(0.34) * 17);
    expect(car).toMatchObject({ throttleActive: true, braking: false, handbraking: false, skidding: true });
    expect(avoidance).not.toHaveBeenCalled();

    car.x = 64;
    car.y = 96;
    car.angle = 0;
    map.tiles[24 * 40 + 16] = TileType.BUILDING;
    map.tiles[20 * 40 + 15] = TileType.BUILDING;
    dispatch.updatePoliceAndMilitary(0.1);
    expect(avoidance).toHaveBeenCalledExactlyOnceWith(car, 0.1, 7, 'suspect-car', false);
    expect(car.angle).toBeCloseTo(-0.26);
    expect(car.vx).toBeCloseTo(7 * Math.cos(0.26));
    expect(car.vy).toBeCloseTo(-7 * Math.sin(0.26));
    expect(car).toMatchObject({ throttleActive: true, braking: false, handbraking: false, skidding: false });
  });

  it('視界外の迎撃車候補を左右へ探索し、発見時に追跡対象を設定する', () => {
    const { outside, dispatch, target, spawnVehicle, world } = dispatchScene();
    outside.mockReturnValueOnce(false).mockReturnValueOnce(false).mockReturnValueOnce(true);
    dispatch.updatePoliceAndMilitary(0.1);
    const radius = PLAYER_VISIBILITY_RADIUS + 6;
    expect(outside.mock.calls[0]).toEqual([60 + radius, 60]);
    expect(outside.mock.calls[1][0]).toBeCloseTo(60 + radius / Math.sqrt(2));
    expect(outside.mock.calls[1][1]).toBeCloseTo(60 + radius / Math.sqrt(2));
    expect(outside.mock.calls[2][1]).toBeCloseTo(60 - radius / Math.sqrt(2));
    expect(spawnVehicle).toHaveBeenCalledTimes(1);
    const [category, x, y, angle, role, placeOnLane] = spawnVehicle.mock.calls[0];
    expect([category, role, placeOnLane]).toEqual(['police', 'police', false]);
    expect(x).toBeCloseTo(outside.mock.calls[2][0]);
    expect(y).toBeCloseTo(outside.mock.calls[2][1]);
    expect(angle).toBeCloseTo((3 * Math.PI) / 4);
    expect(world.vehicles.values().next().value).toMatchObject({
      isPoliceNpc: true,
      policeTargetId: target.id,
      sirenActive: true,
      aiDriver: { state: 'pursuing', aggression: true, laneId: null, targetEntityId: target.id },
    });
  });

  it('追跡車は逆向きから後退で切り返し、進路をふさいだ後は強く制動する', () => {
    const scene = dispatchScene(3);
    const { dispatch, target } = scene;
    target.vx = 5;
    target.vehicleId = 'suspect';
    const cruiser = addPursuer(scene, 'police', 65, 60);
    const ai = cruiser.aiDriver!;
    ai.policeTacticalState = 'RECOVERY';
    cruiser.braking = true;
    cruiser.handbraking = true;
    cruiser.skidding = true;
    cruiser.throttleActive = true;
    dispatch.updatePoliceAndMilitary(0.1);
    expect(cruiser.angle).toBeCloseTo(-0.35);
    expect(cruiser.vx).toBeCloseTo(-10 * Math.cos(0.35));
    expect(cruiser.vy).toBeCloseTo(10 * Math.sin(0.35));
    expect(cruiser).toMatchObject({ braking: false, handbraking: false, skidding: false, throttleActive: false });

    cruiser.x = 63;
    cruiser.angle = 0;
    cruiser.vx = 6;
    cruiser.vy = 2;
    ai.policeTacticalState = 'CUT_IN_BLOCK';
    dispatch.updatePoliceAndMilitary(0.1);
    expect(cruiser.angle).toBeCloseTo(-0.65);
    expect(cruiser.vx).toBeCloseTo(2.4);
    expect(cruiser.vy).toBeCloseTo(0.8);
    expect(cruiser).toMatchObject({
      braking: true,
      handbraking: true,
      skidding: true,
      throttleActive: false,
      isAnchorPinning: true,
      aiDriver: { policeTacticalState: 'PIN_HOLD' },
    });
  });

  it('視認中の急旋回では横滑りしながら追跡速度に近づける', () => {
    const scene = dispatchScene(3);
    const { dispatch, target, avoidance, damage } = scene;
    target.vx = 9;
    target.vehicleId = 'suspect';
    const cruiser = addPursuer(scene, 'police', 60, 50);
    cruiser.vx = 4;
    cruiser.vy = 3;
    dispatch.updatePoliceAndMilitary(0.1);
    expect(cruiser.angle).toBeCloseTo(0.42);
    expect(cruiser.vx).toBeCloseTo(4 * 0.45 + 19 * Math.cos(0.42) * 0.55);
    expect(cruiser.vy).toBeCloseTo(3 * 0.45 + 19 * Math.sin(0.42) * 0.55);
    expect(cruiser).toMatchObject({ braking: false, skidding: true, throttleActive: true });
    expect(avoidance).not.toHaveBeenCalled();
    expect(damage).not.toHaveBeenCalled();
  });

  it('距離がある車両は正面の車道が途切れたとき車線へ戻って追跡する', () => {
    const scene = dispatchScene();
    const { dispatch, target, map, world, avoidance } = scene;
    target.lastCrimeX = 88;
    target.lastCrimeY = 70;
    const cruiser = addPursuer(scene, 'police', 45, 79);
    const lane = {
      id: 'eastbound',
      points: [
        [20, 75],
        [130, 75],
      ],
      length: 110,
      cum: [0, 110],
    };
    const nearestLane = vi.fn().mockReturnValue({ path: lane, s: 26 });
    Object.assign(world, { laneNetwork: { nearestLane } });
    map.tiles[19 * 40 + 13] = TileType.PARK;
    map.tiles[17 * 40 + 13] = TileType.BUILDING;
    dispatch.updatePoliceAndMilitary(0.1);
    expect(nearestLane).toHaveBeenCalledWith(45, 79, Math.atan2(-9, 43), true);
    expect(cruiser.angle).toBeCloseTo(-0.36);
    expect(cruiser.vx).toBeCloseTo(Math.cos(0.36) * 16);
    expect(cruiser.vy).toBeCloseTo(-Math.sin(0.36) * 16);
    expect(cruiser).toMatchObject({
      skidding: true,
      throttleActive: true,
      braking: false,
      aiDriver: { state: 'pursuing' },
    });
    expect(avoidance).not.toHaveBeenCalled();
  });

  it.each(['cop', 'swat_trooper', 'agent', 'soldier', 'civilian'] satisfies NpcPedRole[])(
    '%s の歩兵視認は遮蔽と距離を反映する',
    (role) => {
      const { dispatch, target, spawnPed, map } = dispatchScene();
      const ped = spawnPed(role, 40, 60);
      ped.targetId = target.id;
      const police = role !== 'civilian';
      dispatch.updatePoliceAndMilitary(0);
      expect(dispatch.policeSpottingPlayer.get(target.id)).toBe(police);
      if (police) expect([target.lastCrimeX, target.lastCrimeY]).toEqual([60, 60]);
      map.tiles[15 * 40 + 12] = TileType.BUILDING;
      dispatch.updatePoliceAndMilitary(0);
      expect(dispatch.policeSpottingPlayer.get(target.id)).toBe(false);
      ped.x = 50;
      dispatch.updatePoliceAndMilitary(0);
      expect(dispatch.policeSpottingPlayer.get(target.id)).toBe(police);
      ped.alive = false;
      dispatch.updatePoliceAndMilitary(0);
      expect(dispatch.policeSpottingPlayer.get(target.id)).toBe(false);
    },
  );
});

describe('ロードブロックの車線と防衛人員', () => {
  it.each([
    { obstruction: 'clear', weapons: ['shotgun', 'silenced_smg'] },
    { obstruction: 'median', weapons: ['silenced_smg'] },
    { obstruction: 'tunnel', weapons: ['shotgun'] },
    { obstruction: 'park', weapons: ['silenced_smg'] },
  ])('$obstruction の配置制限を守り、同じ手配段階では再配備しない', ({ obstruction, weapons }) => {
    const { dispatch, map, target, outside, pedestrians, world, spawnVehicle } = dispatchScene(5);
    map.tiles.fill(TileType.PARK);
    for (const ty of [14, 15, 16]) {
      map.tiles[ty * 40 + 23] = TileType.ROAD;
      map.roadArrows[ty * 40 + 23] = ROAD_ARROW_RIGHT;
      map.tiles[ty * 40 + 24] = TileType.SIDEWALK;
    }
    if (obstruction === 'park') map.tiles[14 * 40 + 24] = TileType.PARK;
    if (obstruction === 'median') {
      map.medianTiles = new Uint8Array(1400);
      map.medianTiles[14 * 40 + 24] = 1;
    }
    if (obstruction === 'tunnel') {
      map.tunnelBlockers = new Uint8Array(1400);
      map.tunnelBlockers[15 * 40 + 24] = 1;
    }
    outside.mockImplementation((x, y) => (x === 94 || Math.abs(x - 96.4) < 1e-8) && [58, 62, 66].includes(y));
    dispatch.updatePoliceAndMilitary(0.1);
    const blocks = [...world.vehicles.values()];
    expect(blocks.map((vehicle) => [vehicle.x, vehicle.y])).toEqual([
      [94, 58],
      [94, 62],
      [94, 66],
    ]);
    for (const vehicle of blocks) {
      expect(vehicle).toMatchObject({
        category: 'agent_car',
        isRoadblock: true,
        isPoliceNpc: true,
        policeTargetId: target.id,
        aiDriver: { state: 'braking_stop', useCarWeapon: false, stayInCar: true },
      });
      expect(vehicle.angle).toBeCloseTo(Math.PI / 2);
    }
    expect(pedestrians.map((ped) => ped.getActiveWeaponSlot().id)).toEqual(weapons);
    for (const ped of pedestrians) {
      expect(ped).toMatchObject({ role: 'agent', state: 'combat', targetId: target.id });
      expect(ped.x).toBeCloseTo(96.4);
      expect(ped.y).toBe(ped.getActiveWeaponSlot().id === 'shotgun' ? 58 : 62);
    }
    dispatch.updatePoliceAndMilitary(0.1);
    expect(spawnVehicle).toHaveBeenCalledTimes(3);
  });
});

describe('最高手配度の車両と歩兵', () => {
  it('有効な兵員だけ上限に数え、視界外で不足分を補充する', () => {
    const { dispatch, target, outside, spawnPed, world, map } = dispatchScene(6);
    map.tiles.fill(TileType.PARK);
    target.x = 148;
    target.y = 12;
    world.elapsedSec = 1;
    const eligible = Array.from({ length: 5 }, () => spawnPed('soldier', 15, 15));
    for (const ped of eligible) ped.targetId = target.id;
    const dead = spawnPed('soldier', 14, 14);
    dead.targetId = target.id;
    dead.alive = false;
    spawnPed('soldier', 16, 16).targetId = 'other';
    spawnPed('cop', 16, 16).targetId = target.id;
    spawnPed.mockClear();
    dispatch.updatePoliceAndMilitary(0.1);
    expect(spawnPed).not.toHaveBeenCalled();
    const angle = (2 + 5 * 1.1) % (2 * Math.PI);
    const y = 12 + Math.sin(angle) * (PLAYER_VISIBILITY_RADIUS + 2);
    outside.mockImplementation((x, py) => x === 152 && Math.abs(py - y) < 1e-8);
    dispatch.updatePoliceAndMilitary(0.1);
    expect(spawnPed).toHaveBeenCalledTimes(1);
    const [role, x, py, gang, weapon] = spawnPed.mock.calls[0];
    expect([role, x, gang, weapon]).toEqual(['soldier', 152, undefined, 'smg']);
    expect(py).toBeCloseTo(y, 5);
    expect(spawnPed.mock.results[0].value).toMatchObject({ targetId: target.id, state: 'combat' });
    dispatch.updatePoliceAndMilitary(0.1);
    expect(spawnPed).toHaveBeenCalledTimes(1);
  });

  it('ロードブロック車両を停止させ、戦車の射撃は距離とクールダウンで制限する', () => {
    const scene = dispatchScene(6);
    const { dispatch, damage, target } = scene;
    const tank = addPursuer(scene, 'tank', 48, 51);
    tank.isRoadblock = true;
    tank.vx = 10;
    tank.vy = 4;
    dispatch.updatePoliceAndMilitary(0.1);
    expect(tank).toMatchObject({ vx: 0, vy: 0, vehicleFireCooldown: 2.4 });
    expect(tank.turretAngle).toBeCloseTo(Math.atan2(9, 12));
    expect(damage).toHaveBeenCalledExactlyOnceWith(target.id, 35, null, KillCause.SUICIDE_OR_COP);
    dispatch.updatePoliceAndMilitary(3);
    expect(tank.vehicleFireCooldown).toBe(0);
    expect(damage).toHaveBeenCalledTimes(1);
    target.x = 80;
    target.y = 51;
    dispatch.updatePoliceAndMilitary(0.1);
    expect(damage).toHaveBeenCalledTimes(1);
    target.x = 79.9;
    dispatch.updatePoliceAndMilitary(0.1);
    expect(damage).toHaveBeenCalledTimes(2);
  });
});
