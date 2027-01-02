import { describe, expect, it } from 'vitest';
import { planBusStops } from '../../../../../src/domain/road/busStops';
import type { MapProject } from '../../../../../src/domain/schema/mapSchema';
import { NpcPedestrianActor } from '../../../../../src/game-app/game/CharacterActor';
import { GameRandom } from '../../../../../src/game-app/game/GameRandom';
import { BUS_BOARDING_MAX_COUNT, BusMissions } from '../../../../../src/game-app/game/systems/mission/BusMissions';
import { resolveMissionModeForVehicle } from '../../../../../src/game-app/game/systems/mission/MissionRules';
import type { MissionWorldPort } from '../../../../../src/game-app/game/systems/mission/MissionTypes';
import { VehicleMissionSystem } from '../../../../../src/game-app/game/systems/mission/VehicleMissionSystem';
import { createVehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import type { NpcPedestrian, PlayerEntity } from '../../../../../src/game-app/game/WorldTypes';
import type { CityMapData } from '../../../../../src/map/MapData';
import { runBoarding } from '../../../../helpers/game/boarding';

/**
 * バス停が複数存在するテスト用4車線直線マップを生成する
 * @returns マッププロジェクト
 */
function makeBusRouteProject(): MapProject {
  return {
    version: '3.0',
    spec: {
      name: 'bus-route',
      description: 'bus mission test',
      chunksX: 3,
      chunksY: 2,
      seed: 42,
      hasCircularTrain: false,
      biomes: [],
    },
    nodes: [
      { id: 'n0', x: 0, y: 100, z: 0 },
      { id: 'n1', x: 600, y: 100, z: 0 },
    ],
    edges: [
      {
        id: 'e0',
        kind: 'road',
        from: 'n0',
        to: 'n1',
        geometryType: 'line',
        roadProfile: 'R2_4L',
        elevationMode: 'ground',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
        controlPoints: [],
      },
    ],
    zoningAreas: [],
    terrainCells: [],
    objects: [],
  };
}

/**
 * テスト用の最小ワールドポートを生成する
 * @returns ワールドポートと報酬履歴
 */
function makeWorldPort(): { port: MissionWorldPort; getPoints: () => number } {
  const project = makeBusRouteProject();
  let seq = 0;
  let pedSeq = 0;
  let points = 0;
  const map = {
    width: 10,
    height: 10,
    tileSize: 10,
    tiles: new Uint8Array(100),
    spawnPoints: [],
  } as unknown as CityMapData;
  const port: MissionWorldPort = {
    map,
    project,
    laneNetwork: null,
    random: new GameRandom(1234),
    players: new Map<string, PlayerEntity>(),
    vehicles: new Map(),
    pedestrians: [] as NpcPedestrian[],
    recentScorePopups: [],
    recentHudNotices: [],
    /** @returns 地面高さ */
    getGroundElevationAt: () => 0,
    /** @returns 常に非ブロック */
    isPointBlocked: () => false,
    /**
     * 報酬ポイントを加算する
     * @param _pid プレイヤーID
     * @param amount 加算額
     */
    addActionPoints: (_pid, amount) => {
      points += amount;
    },
    /**
     * 連番IDを生成する
     * @param prefix 接頭辞
     * @returns ID
     */
    nextEntityId: (prefix) => `${prefix}_${++seq}`,
    /** @returns 歩行者の同期用の番号 */
    nextPedestrianNumericId: () => 30000 + pedSeq++,
    /** @returns 何もしない */
    assignNpcDriver: () => undefined,
  };
  return {
    port,
    /** @returns 累計ポイント */
    getPoints: () => points,
  };
}

describe('VehicleMissionSystem bus mode', () => {
  it('バス乗車時に同じ進行方向の一番近い停留所が目的地に設定され、反対車線側は選ばれない', () => {
    expect(resolveMissionModeForVehicle('bus')).toBe('bus');

    const { port } = makeWorldPort();
    const project = port.project as MapProject;
    const sameDirStops = planBusStops(project, () => 0).filter((s) => s.dir === 1);
    expect(sameDirStops.length).toBeGreaterThanOrEqual(2);

    const system = new VehicleMissionSystem(port);
    // x=0, angle=0 (東向き) で乗車 → 同じ進行方向（dir=1）で一番近い停留所が選ばれる
    const bus = createVehicleActor('bus', 'bus_1', 1, 0, 100, 0);
    port.vehicles.set(bus.id, bus);
    const player = { id: 'p1', vehicleId: bus.id, x: 0, y: 100 } as PlayerEntity;
    port.players.set(player.id, player);

    system.onPlayerEnterVehicle(player, bus);
    const mission = system.getMissionByVehicle(bus.id);
    expect(mission?.mode).toBe('bus');
    expect(mission?.hasDestination).toBe(true);
    expect(mission?.phase).toBe('driving');
    expect(system.getMission(player.id)).not.toBeNull();

    // 選ばれた目的地が同じ進行方向（dir=1）かつ最も近い停留所であること
    const destHeadingDot = Math.cos(mission?.destYaw ?? 0) * Math.cos(bus.angle);
    expect(destHeadingDot).toBeGreaterThanOrEqual(0.5);
    const nearest = sameDirStops.reduce((best, s) =>
      Math.hypot(s.bayCenterX, s.bayCenterY - 100) < Math.hypot(best.bayCenterX, best.bayCenterY - 100) ? s : best,
    );
    expect(mission?.destX).toBeCloseTo(nearest.bayCenterX, 3);
    expect(mission?.destY).toBeCloseTo(nearest.bayCenterY, 3);
  });

  it('停留所到着で複数人乗車し、次も同じ進行方向の停留所が目的地になり、降車で報酬＋再乗車＋履歴除外される', () => {
    const { port, getPoints } = makeWorldPort();
    const project = port.project as MapProject;
    const stops = planBusStops(project, () => 0).filter((s) => s.dir === 1);
    expect(stops.length).toBeGreaterThanOrEqual(2);

    const system = new VehicleMissionSystem(port);
    const firstStop = stops[0];
    const bus = createVehicleActor('bus', 'bus_1', 1, firstStop.bayCenterX, firstStop.bayCenterY, firstStop.headingRad);
    bus.vx = 0;
    bus.vy = 0;
    port.vehicles.set(bus.id, bus);
    const player = { id: 'p1', vehicleId: bus.id, x: bus.x, y: bus.y } as PlayerEntity;
    port.players.set(player.id, player);

    // 1. 乗車時は進行方向の最も近い別停留所が目的地になる（乗客はまだ0人）
    system.onPlayerEnterVehicle(player, bus);
    const initialMission = system.getMissionByVehicle(bus.id);
    expect(initialMission?.hasDestination).toBe(true);
    expect(initialMission?.onboardPassengerCount).toBe(0);

    // 2. 付近にNPCがいない状態で最初の停留所に停車 → スポーンされず待機する
    bus.x = initialMission?.destX ?? bus.x;
    bus.y = initialMission?.destY ?? bus.y;
    bus.vx = 0;
    bus.vy = 0;
    system.step(0.1);
    expect(port.pedestrians).toHaveLength(0);
    expect(system.getMissionByVehicle(bus.id)?.phase).toBe('idle_taxi');

    // 3. 付近に既存の市民NPC（3人）を配置して停車 → その3人だけが乗車待ちになる
    for (let i = 0; i < 3; i++) {
      port.pedestrians.push(
        new NpcPedestrianActor({
          id: `civ_${i}`,
          role: 'civilian',
          state: 'walk',
          x: bus.x + 2 + i,
          y: bus.y - 3,
          z: 0,
          angle: 0,
          hp: 50,
          maxHp: 50,
          missionOwnerId: null,
        }),
      );
    }
    system.step(0.1);
    const boardingMission = system.getMissionByVehicle(bus.id);
    expect(boardingMission?.phase).toBe('waiting_passenger');
    const initialCount = boardingMission?.passengerNpcIds?.length ?? 0;
    expect(initialCount).toBe(3);
    expect(initialCount).toBeLessThanOrEqual(BUS_BOARDING_MAX_COUNT);

    // 4. 乗り込み完了 → 進行方向の次の停留所が目的地になる（目的地にNPCは居ない）
    stepUntilPhase(system, bus.id, 'driving', 60);
    const drivingMission = system.getMissionByVehicle(bus.id);
    expect(drivingMission?.phase).toBe('driving');
    expect(drivingMission?.hasDestination).toBe(true);
    expect(drivingMission?.onboardPassengerCount).toBe(initialCount);
    expect(drivingMission?.npcId).toBeNull();
    // 同じ車線・進行方向の停留所であること
    expect(Math.cos(drivingMission?.destYaw ?? 0) * Math.cos(bus.angle)).toBeGreaterThanOrEqual(0.5);

    // 5. 目的地の停留所へ移動して停車 → ランダム人数が降車フェーズへ
    bus.x = drivingMission?.destX ?? bus.x;
    bus.y = drivingMission?.destY ?? bus.y;
    bus.vx = 0;
    bus.vy = 0;
    system.step(0.1);
    const alightingMission = system.getMissionByVehicle(bus.id);
    expect(alightingMission?.phase).toBe('alighting');
    const alightCount = alightingMission?.alightCount ?? 0;
    expect(alightCount).toBeGreaterThanOrEqual(1);
    expect(alightCount).toBeLessThanOrEqual(initialCount);

    const alightedIds = [...(alightingMission?.passengerNpcIds ?? [])];
    expect(alightedIds).toHaveLength(alightCount);

    for (const ped of port.pedestrians) runBoarding(port, ped);

    // 6. 次の停留所に別の市民NPC（1人）がいる状態で降車完了 → 報酬付与＆降車NPCは再乗車せず、新規市民のみ乗車
    port.pedestrians.push(
      new NpcPedestrianActor({
        id: 'civ_next',
        role: 'civilian',
        state: 'walk',
        x: bus.x + 2,
        y: bus.y - 3,
        z: 0,
        angle: 0,
        hp: 50,
        maxHp: 50,
        missionOwnerId: null,
      }),
    );
    stepUntilPhase(system, bus.id, 'waiting_passenger', 20);
    expect(getPoints()).toBeGreaterThan(0);
    const nextBoarding = system.getMissionByVehicle(bus.id);
    expect(nextBoarding?.phase).toBe('waiting_passenger');
    // 乗車中も、残っている乗客の降車マーカーか、この停留所の乗車マーカーを出し続ける
    expect(nextBoarding?.hasDestination).toBe(true);
    expect(nextBoarding?.pickupStop).toMatchObject({ x: bus.x, y: bus.y });
    const nextBoardingIds = nextBoarding?.passengerNpcIds ?? [];
    expect(nextBoardingIds).toEqual(['civ_next']);

    // 降車したNPCは再乗車せず、noTaxiBoarding フラグが付与されていること
    for (const id of alightedIds) {
      expect(nextBoardingIds).not.toContain(id);
      const ped = port.pedestrians.find((p) => p.id === id);
      expect(ped?.noTaxiBoarding).toBe(true);
    }

    // 次の目的地選定では一度巡回した直近の停留所が除外され、同じ進行方向の別の停留所が選ばれること
    const visitedKeys = new Set(nextBoarding?.recentBusStopKeys ?? []);
    expect(visitedKeys.size).toBeGreaterThanOrEqual(2);
    stepUntilPhase(system, bus.id, 'driving', 60);
    const secondDriving = system.getMissionByVehicle(bus.id);
    expect(secondDriving?.phase).toBe('driving');
    expect(Math.cos(secondDriving?.destYaw ?? 0) * Math.cos(bus.angle)).toBeGreaterThanOrEqual(0.5);
    const secondDestKey = findStopKeyAt(stops, secondDriving?.destX ?? 0, secondDriving?.destY ?? 0);
    if (secondDestKey) {
      expect(visitedKeys.has(secondDestKey)).toBe(false);
    }
  });
});

/**
 * 指定フェーズへ遷移するまで最大 maxSteps 回 0.1 秒ずつ進める
 * @param system 車両ミッションシステム
 * @param vehicleId 車両ID
 * @param phase 目標フェーズ
 * @param maxSteps 最大ステップ数
 */
function stepUntilPhase(system: VehicleMissionSystem, vehicleId: string, phase: string, maxSteps: number): void {
  for (let i = 0; i < maxSteps; i++) {
    system.step(0.1);
    if (system.getMissionByVehicle(vehicleId)?.phase === phase) return;
  }
}

/**
 * 指定座標に一致するバス停キーを返す
 * @param stops バス停リスト
 * @param x X座標
 * @param y Y座標
 * @returns バス停キー（見つからなければ空文字）
 */
function findStopKeyAt(stops: ReturnType<typeof planBusStops>, x: number, y: number): string {
  const stop = stops.find((s) => Math.hypot(s.bayCenterX - x, s.bayCenterY - y) < 1.0);
  return stop ? `${stop.edgeId}:${stop.dir}:${Math.round(stop.zoneCenterS)}` : '';
}

it('同じワールドでもミッション一覧・イベント・降車済み乗客は管理単位ごとに独立する', () => {
  const { port } = makeWorldPort();
  const a = new VehicleMissionSystem(port);
  const b = new VehicleMissionSystem(port);
  expect(a.activeMissions).not.toBe(b.activeMissions);
  expect(a.recentEvents).not.toBe(b.recentEvents);
  a.alightedTaxiNpcIds.add('left');
  expect(b.alightedTaxiNpcIds.has('left')).toBe(false);
  expect(a).not.toBeInstanceOf(BusMissions);
});
