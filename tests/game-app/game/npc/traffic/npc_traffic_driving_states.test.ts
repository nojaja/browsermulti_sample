import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  AMBULANCE_APPROACH_SLOW_DISTANCE,
  AMBULANCE_STOP_DISTANCE,
  EMERGENCY_OFFSCREEN_DESPAWN_DIST,
  FIREFIGHTER_SCENE_STAY_SEC,
  PARAMEDIC_REVIVE_INTERVAL_SEC,
} from '../../../../../src/game-app/game/config/npcConfig';
import { VEHICLES, type VehicleCategory } from '../../../../../src/game-app/game/constants';
import type { TrafficFrameCaches } from '../../../../../src/game-app/game/npc/traffic/driving/TrafficSteering';
import type { VehicleActor, WorldState } from '../../../../../src/game-app/game/WorldState';
import { doorExitPoint, runBoarding } from '../../../../helpers/game/boarding';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld } from '../../../../helpers/world/roadGraphWorld';
import { createMinimalTestWorld } from '../../../../helpers/world/testMapProject';

/** テストから呼ぶ TrafficDriving の内部メソッド */
interface DrivingInternals {
  caches: TrafficFrameCaches;
  shouldYieldToNearbySiren(v: VehicleActor, dt: number): boolean;
  updateBrakingStopVehicle(v: VehicleActor, dt: number): boolean;
  emergency: { handleSpecialAiStates(v: VehicleActor, dt: number): boolean };
  trySteerByMissionOrder(v: VehicleActor, maxSpd: number, dt: number): boolean;
  shouldSkipNormalAiDrive(v: VehicleActor, dt: number): boolean;
  canDriveOnLane(v: VehicleActor): boolean;
  checkCarThiefGoalReached(v: VehicleActor): boolean;
  driveFallbackSteer(v: VehicleActor, maxSpd: number, dt: number): boolean;
  tryDriveCarThiefRoute(v: VehicleActor, maxSpd: number, dt: number): boolean;
}

const NO_AI_DRIVER = 'aiDriver がありません';

/**
 * ワールドの交通運転処理（TrafficDriving）を取り出す
 * @param world ワールド
 * @returns 内部メソッドを持つ TrafficDriving
 */
function drivingOf(world: WorldState): DrivingInternals {
  return (world.npcManager.trafficManager as unknown as { driving: DrivingInternals }).driving;
}

/**
 * NPC 車両を置き、aiDriver を返す
 * @param world ワールド
 * @param category 車種
 * @param x X
 * @param y Y
 * @param angle 向き
 * @returns 車両と aiDriver
 */
function npcCar(world: WorldState, category: VehicleCategory, x: number, y: number, angle = 0) {
  const v = world.npcManager.spawnNpcVehicle(category, x, y, angle);
  v.x = x;
  v.y = y;
  v.angle = angle;
  v.vx = 0;
  v.vy = 0;
  const ai = v.aiDriver;
  if (!ai) throw new Error(NO_AI_DRIVER);
  return { v, ai };
}

describe('TrafficDriving: 交通の状態処理', () => {
  let world: WorldState;
  let driving: DrivingInternals;
  let cx: number;
  let cy: number;

  beforeAll(() => {
    world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    driving = drivingOf(world);
    cx = (world.map.width * world.map.tileSize) / 2;
    cy = (world.map.height * world.map.tileSize) / 2;
  });

  beforeEach(() => {
    world.vehicles.clear();
    world.players.clear();
    world.npcManager.pedestrians.length = 0;
    driving.caches.frameCachesReady = false;
    driving.caches.sirenVehiclesBuf.length = 0;
  });

  describe('サイレン車への譲り (shouldYieldToNearbySiren)', () => {
    /**
     * サイレンを鳴らす車両を置く
     * @param dx 自車からの X 方向の距離
     * @param dy 自車からの Y 方向の距離
     * @returns サイレン車
     */
    const siren = (dx: number, dy: number): VehicleActor => {
      const { v } = npcCar(world, 'police', cx + dx, cy + dy);
      v.sirenActive = true;
      return v;
    };

    it.each([
      { dx: 17.9, dy: 0, yields: true },
      { dx: 18, dy: 0, yields: false },
      { dx: 0, dy: -17.9, yields: true },
      { dx: 0, dy: 18, yields: false },
      { dx: -12.7, dy: 12.7, yields: true },
      { dx: 12.8, dy: -12.8, yields: false },
    ])('18m 以内のサイレン車に譲って減速する ($dx, $dy)', ({ dx, dy, yields }) => {
      const { v, ai } = npcCar(world, 'taxi', cx, cy);
      v.vx = 10;
      v.vy = -4;
      siren(dx, dy);
      expect(driving.shouldYieldToNearbySiren(v, 0.05)).toBe(yields);
      expect(ai.state).toBe(yields ? 'yielding_to_siren' : 'patrol');
      expect(v.vx).toBeCloseTo(yields ? 7.5 : 10, 9);
      expect(v.vy).toBeCloseTo(yields ? -3 : -4, 9);
      expect(v.braking).toBe(yields);
    });

    it('爆発した車・サイレンを止めた車・自車のサイレンには譲らない', () => {
      const { v } = npcCar(world, 'taxi', cx, cy);
      v.sirenActive = true;
      const off = siren(5, 0);
      off.sirenActive = false;
      const exploded = siren(-5, 0);
      exploded.exploded = true;
      expect(driving.shouldYieldToNearbySiren(v, 0.05)).toBe(false);
    });

    it.each(['ambulance', 'firetruck', 'police'] as const)('%s 自身は譲らない', (category) => {
      const { v } = npcCar(world, category, cx, cy);
      siren(5, 0);
      expect(driving.shouldYieldToNearbySiren(v, 0.05)).toBe(false);
    });

    it('攻撃的な運転の車は譲らない', () => {
      const { v, ai } = npcCar(world, 'taxi', cx, cy);
      ai.aggression = true;
      siren(5, 0);
      expect(driving.shouldYieldToNearbySiren(v, 0.05)).toBe(false);
    });

    it('フレームキャッシュがあればサイレン車のキャッシュだけを見る', () => {
      const { v } = npcCar(world, 'taxi', cx, cy);
      const s = siren(5, 0);
      driving.caches.frameCachesReady = true;
      expect(driving.shouldYieldToNearbySiren(v, 0.05)).toBe(false);
      driving.caches.sirenVehiclesBuf.push(s);
      expect(driving.shouldYieldToNearbySiren(v, 0.05)).toBe(true);
    });

    it('サイレン車が離れたら巡回へ戻る', () => {
      const { v, ai } = npcCar(world, 'taxi', cx, cy);
      ai.state = 'yielding_to_siren';
      expect(driving.shouldYieldToNearbySiren(v, 0.05)).toBe(false);
      expect(ai.state).toBe('patrol');
      ai.state = 'blocked_honking';
      driving.shouldYieldToNearbySiren(v, 0.05);
      expect(ai.state).toBe('blocked_honking');
    });
  });

  describe('急停止 (updateBrakingStopVehicle)', () => {
    it.each([
      { vx: 10, after: 4 },
      { vx: 1, after: 0.4 },
      { vx: 0.7, after: 0 },
    ])('急制動で減速し、0.3m/s 未満なら止める ($vx)', ({ vx, after }) => {
      const { v } = npcCar(world, 'taxi', cx, cy);
      v.vx = vx;
      v.vy = 0;
      expect(driving.updateBrakingStopVehicle(v, 0.05)).toBe(true);
      expect(v.vx).toBeCloseTo(after, 9);
      expect(v.braking).toBe(true);
    });

    it.each([
      { role: 'cop', alive: true, sameVehicle: true, keeps: true },
      { role: 'swat_trooper', alive: true, sameVehicle: true, keeps: true },
      { role: 'agent', alive: true, sameVehicle: true, keeps: true },
      { role: 'cop', alive: false, sameVehicle: true, keeps: false },
      { role: 'cop', alive: true, sameVehicle: false, keeps: false },
      { role: 'civilian', alive: true, sameVehicle: true, keeps: false },
    ] as const)(
      '降りた警官 ($role, $alive, $sameVehicle) が残っていなければパトカーは巡回へ戻る',
      ({ role, alive, sameVehicle, keeps }) => {
        const { v, ai } = npcCar(world, 'police', cx, cy);
        ai.crewDeployed = true;
        ai.state = 'braking_stop';
        ai.targetEntityId = 'someone';
        v.sirenActive = true;
        const ped = world.npcManager.spawnPedestrian(role, cx + 3, cy);
        ped.alive = alive;
        ped.sourceVehicleId = sameVehicle ? v.id : 'other';
        expect(driving.updateBrakingStopVehicle(v, 0.05)).toBe(keeps);
        expect(ai.crewDeployed).toBe(keeps);
        expect(ai.state).toBe(keeps ? 'braking_stop' : 'patrol');
        expect(ai.targetEntityId).toBe(keeps ? 'someone' : null);
        expect(v.sirenActive).toBe(keeps);
        expect(v.braking).toBe(keeps);
      },
    );

    it('検問車・追跡中・隊員を降ろしていないパトカーは止まったまま', () => {
      for (const setup of ['roadblock', 'target', 'notDeployed'] as const) {
        const { v, ai } = npcCar(world, 'police', cx, cy);
        ai.crewDeployed = setup !== 'notDeployed';
        v.isRoadblock = setup === 'roadblock';
        v.policeTargetId = setup === 'target' ? 'p1' : null;
        expect(driving.updateBrakingStopVehicle(v, 0.05)).toBe(true);
        expect(ai.crewDeployed).toBe(setup !== 'notDeployed');
      }
    });
  });

  describe('緊急出動 (responding_emergency)', () => {
    /**
     * 現場へ向かう緊急車両を置く（現場は東へ dist m）
     * @param category 車種
     * @param dist 現場までの距離
     * @returns 車両と aiDriver
     */
    const responder = (category: 'ambulance' | 'firetruck', dist: number) => {
      const car = npcCar(world, category, cx, cy);
      car.ai.state = 'responding_emergency';
      car.ai.targetX = cx + dist;
      car.ai.targetY = cy;
      car.ai.crewDeployed = false;
      return car;
    };

    it.each([
      { dist: 5.4, deploys: true },
      { dist: 5.6, deploys: false },
    ])('消防車は現場 5.5m 以内で消防士 2 名を両側に降ろす ($dist m)', ({ dist, deploys }) => {
      const { v, ai } = responder('firetruck', dist);
      v.vx = 10;
      expect(driving.emergency.handleSpecialAiStates(v, 0.05)).toBe(deploys);
      expect(ai.crewDeployed).toBe(deploys);
      const crew = world.npcManager.pedestrians.filter((p) => p.sourceVehicleId === v.id);
      expect(crew).toHaveLength(deploys ? 2 : 0);
      if (!deploys) return;
      expect(v.vx).toBeCloseTo(4, 9);
      expect(v.braking).toBe(true);
      expect(v.doorTimer).toBeGreaterThanOrEqual(0.4);
      for (const p of crew) {
        expect(p.role).toBe('firefighter');
        expect(p.state).toBe('firefighting');
        expect(p.timer).toBe(FIREFIGHTER_SCENE_STAY_SEC);
      }
      expect(crew.map((p) => p.boarding?.side)).toEqual([1, -1]);
      for (const [i, p] of crew.entries()) {
        runBoarding(world, p);
        const stand = doorExitPoint(v, i === 0 ? 1 : -1);
        expect(Math.hypot(p.x - stand.x, p.y - stand.y)).toBeLessThan(1e-6);
      }
    });

    it('救急車は停止距離内で救命士 2 名を現場へ向けて降ろす', () => {
      const { v, ai } = responder('ambulance', AMBULANCE_STOP_DISTANCE - 0.1);
      expect(driving.emergency.handleSpecialAiStates(v, 0.05)).toBe(true);
      const crew = world.npcManager.pedestrians.filter((p) => p.sourceVehicleId === v.id);
      expect(crew).toHaveLength(2);
      for (const p of crew) {
        expect(p.role).toBe('paramedic');
        expect(p.state).toBe('reviving');
        expect(p.timer).toBe(PARAMEDIC_REVIVE_INTERVAL_SEC);
        expect(p.targetX).toBe(ai.targetX);
        expect(p.targetY).toBe(ai.targetY);
      }
    });

    it('隊員が残っている間は現場に留まり、全員いなくなったら撤収する', () => {
      const { v, ai } = responder('firetruck', 1);
      v.sirenActive = true;
      driving.emergency.handleSpecialAiStates(v, 0.05);
      expect(driving.emergency.handleSpecialAiStates(v, 0.05)).toBe(true);
      expect(ai.state).toBe('responding_emergency');
      for (const p of world.npcManager.pedestrians) p.alive = false;
      expect(driving.emergency.handleSpecialAiStates(v, 0.05)).toBe(true);
      expect(ai.state).toBe('leaving_scene');
      expect(v.sirenActive).toBe(false);
      expect(v.braking).toBe(false);
    });

    it('救急車は現場の手前で徐行し、近いほど遅くする', () => {
      const dist = AMBULANCE_STOP_DISTANCE + 2;
      const { v, ai } = responder('ambulance', dist);
      expect(driving.emergency.handleSpecialAiStates(v, 0.1)).toBe(true);
      expect(ai.emergencyApproachTimer).toBeCloseTo(0.1, 9);
      expect(v.braking).toBe(true);
      expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(Math.max(2, Math.min(8, 2 * 1.5 + 2)), 9);
      expect(ai.crewDeployed).toBe(false);
    });

    it('救急車は徐行が 1.8 秒続くか現場への道が塞がれていれば、その場で隊員を降ろす', () => {
      const { v, ai } = responder('ambulance', AMBULANCE_STOP_DISTANCE + 2);
      ai.emergencyApproachTimer = 1.75;
      expect(driving.emergency.handleSpecialAiStates(v, 0.05)).toBe(true);
      expect(ai.crewDeployed).toBe(true);

      world.vehicles.clear();
      world.npcManager.pedestrians.length = 0;
      const blocked = responder('ambulance', AMBULANCE_STOP_DISTANCE + 2);
      npcCar(world, 'taxi', cx + 2.4, cy);
      expect(driving.emergency.handleSpecialAiStates(blocked.v, 0.05)).toBe(true);
      expect(blocked.ai.crewDeployed).toBe(true);
    });

    it('救急車は徐行範囲の外では減速せず、範囲の少し外では時間だけ数える', () => {
      const far = responder('ambulance', AMBULANCE_APPROACH_SLOW_DISTANCE + 3.6);
      expect(driving.emergency.handleSpecialAiStates(far.v, 0.1)).toBe(false);
      expect(far.ai.emergencyApproachTimer ?? 0).toBe(0);
      const near = responder('ambulance', AMBULANCE_APPROACH_SLOW_DISTANCE + 1);
      expect(driving.emergency.handleSpecialAiStates(near.v, 0.1)).toBe(false);
      expect(near.ai.emergencyApproachTimer).toBeCloseTo(0.1, 9);
      expect(near.v.braking).toBe(false);
    });

    it('現場の座標が無ければ緊急出動の処理をしない', () => {
      const { v, ai } = responder('firetruck', 1);
      ai.targetX = undefined;
      expect(driving.emergency.handleSpecialAiStates(v, 0.05)).toBe(false);
      expect(ai.crewDeployed).toBe(false);
    });
  });

  describe('撤収 (leaving_scene)', () => {
    /**
     * 撤収中の消防車を置く
     * @param x X
     * @param y Y
     * @returns 車両
     */
    const leaving = (x: number, y: number): VehicleActor => {
      const { v, ai } = npcCar(world, 'firetruck', x, y);
      ai.state = 'leaving_scene';
      v.sirenActive = true;
      return v;
    };

    it('生きているプレイヤーがいなければ消える', () => {
      const v = leaving(cx, cy);
      const p = world.addPlayer('p1', 'P1', false);
      p.alive = false;
      expect(driving.emergency.handleSpecialAiStates(v, 0.05)).toBe(true);
      expect(world.vehicles.has(v.id)).toBe(false);
    });

    it('最寄りのプレイヤーから離れる向きへ走り、サイレンを止める', () => {
      const v = leaving(cx, cy);
      const p = world.addPlayer('p1', 'P1', false);
      p.x = cx - 20;
      p.y = cy;
      const far = world.addPlayer('p2', 'P2', false);
      far.x = cx;
      far.y = cy - 60;
      expect(driving.emergency.handleSpecialAiStates(v, 0.05)).toBe(true);
      expect(world.vehicles.has(v.id)).toBe(true);
      expect(v.sirenActive).toBe(false);
      expect(v.vx).toBeGreaterThan(0);
      expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(VEHICLES.firetruck.maxSpeed * 0.85, 6);
    });

    it.each([
      { gap: EMERGENCY_OFFSCREEN_DESPAWN_DIST - 1, kept: true },
      { gap: EMERGENCY_OFFSCREEN_DESPAWN_DIST + 1, kept: false },
    ])('プレイヤーから十分離れたら消える ($gap m)', ({ gap, kept }) => {
      const v = leaving(cx, cy);
      const p = world.addPlayer('p1', 'P1', false);
      p.x = cx - gap;
      p.y = cy;
      driving.emergency.handleSpecialAiStates(v, 0.05);
      expect(world.vehicles.has(v.id)).toBe(kept);
    });

    it.each([
      { x: 3.9, y: 100, kept: false },
      { x: 4.1, y: 100, kept: true },
      { x: 100, y: 3.9, kept: false },
      { x: 100, y: 4.1, kept: true },
      { x: -3.9, y: 100, kept: false },
      { x: -4.1, y: 100, kept: true },
      { x: 100, y: -3.9, kept: false },
      { x: 100, y: -4.1, kept: true },
    ])('マップの端 4m 以内に来たら消える ($x, $y)', ({ x, y, kept }) => {
      const maxX = world.map.width * world.map.tileSize;
      const maxY = world.map.height * world.map.tileSize;
      const px = x < 0 ? maxX + x : x;
      const py = y < 0 ? maxY + y : y;
      const v = leaving(px, py);
      const p = world.addPlayer('p1', 'P1', false);
      p.x = px === 100 ? 110 : px;
      p.y = py === 100 ? 110 : py;
      driving.emergency.handleSpecialAiStates(v, 0.001);
      expect(world.vehicles.has(v.id)).toBe(kept);
    });
  });

  describe('ミッション命令の操舵 (trySteerByMissionOrder)', () => {
    it.each([
      { dist: 3.9, arrived: true },
      { dist: 4.1, arrived: false },
    ])('指定地点へ向かい、4m 以内に着いたら止まる ($dist m)', ({ dist, arrived }) => {
      const { v, ai } = npcCar(world, 'taxi', cx, cy);
      ai.missionOrder = 'goto_area';
      ai.targetX = cx;
      ai.targetY = cy + dist;
      v.vx = 6;
      v.vy = 2;
      expect(driving.trySteerByMissionOrder(v, 12, 0.05)).toBe(true);
      if (arrived) {
        expect(v.braking).toBe(true);
        expect(v.vx).toBeCloseTo(3, 9);
        expect(v.vy).toBeCloseTo(1, 9);
      } else {
        expect(v.angle).toBeGreaterThan(0);
        expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(12, 9);
      }
    });

    it('目標地点が無い goto_area では操舵しない', () => {
      const { v, ai } = npcCar(world, 'taxi', cx, cy);
      ai.missionOrder = 'goto_area';
      ai.targetX = undefined;
      ai.targetY = cy;
      expect(driving.trySteerByMissionOrder(v, 12, 0.05)).toBe(false);
      ai.targetX = cx;
      ai.targetY = undefined;
      expect(driving.trySteerByMissionOrder(v, 12, 0.05)).toBe(false);
    });

    it('追従・追跡の対象（車両またはプレイヤー）へ向かう', () => {
      const { v, ai } = npcCar(world, 'taxi', cx, cy);
      const { v: target } = npcCar(world, 'taxi', cx, cy - 30);
      ai.missionOrder = 'follow_car';
      ai.targetEntityId = target.id;
      expect(driving.trySteerByMissionOrder(v, 12, 0.05)).toBe(true);
      expect(v.angle).toBeLessThan(0);

      const { v: chaser, ai: chaserAi } = npcCar(world, 'taxi', cx, cy);
      const p = world.addPlayer('p1', 'P1', false);
      p.x = cx;
      p.y = cy + 30;
      chaserAi.state = 'pursuing';
      chaserAi.targetEntityId = p.id;
      expect(driving.trySteerByMissionOrder(chaser, 12, 0.05)).toBe(true);
      expect(chaser.angle).toBeGreaterThan(0);
    });

    it('対象が見つからない・命令が無いときは操舵しない', () => {
      const { v, ai } = npcCar(world, 'taxi', cx, cy);
      expect(driving.trySteerByMissionOrder(v, 12, 0.05)).toBe(false);
      ai.missionOrder = 'follow_car';
      ai.targetEntityId = 'missing';
      expect(driving.trySteerByMissionOrder(v, 12, 0.05)).toBe(false);
      ai.targetEntityId = null;
      expect(driving.trySteerByMissionOrder(v, 12, 0.05)).toBe(false);
      expect(v.vx).toBe(0);
    });
  });

  describe('通常運転を休む条件 (shouldSkipNormalAiDrive)', () => {
    it('乗り込み中はドアのタイマーを進めて減速する', () => {
      const { v, ai } = npcCar(world, 'taxi', cx, cy);
      ai.boardingDoorTimer = 0.5;
      v.vx = 10;
      v.throttleActive = true;
      expect(driving.shouldSkipNormalAiDrive(v, 0.1)).toBe(true);
      expect(ai.boardingDoorTimer).toBeCloseTo(0.4, 9);
      expect(v.vx).toBeCloseTo(7, 9);
      expect(v.braking).toBe(true);
      expect(v.throttleActive).toBe(false);
      ai.boardingDoorTimer = 0.05;
      driving.shouldSkipNormalAiDrive(v, 0.1);
      expect(ai.boardingDoorTimer).toBe(0);
    });

    it.each([
      { mode: 'none', skip: true },
      { mode: 'reverse', skip: false },
    ] as const)('衝突の反動中は運転しない（切り返し中は除く: $mode）', ({ mode, skip }) => {
      const { v, ai } = npcCar(world, 'taxi', cx, cy);
      v.collisionRecoilTimer = 0.2;
      ai.avoidanceMode = mode;
      v.throttleActive = true;
      expect(driving.shouldSkipNormalAiDrive(v, 0.05)).toBe(skip);
      expect(v.throttleActive).toBe(!skip);
    });

    it('追跡中のパトカーは警察 AI に任せる', () => {
      const { v } = npcCar(world, 'police', cx, cy);
      expect(driving.shouldSkipNormalAiDrive(v, 0.05)).toBe(false);
      v.policeTargetId = 'p1';
      expect(driving.shouldSkipNormalAiDrive(v, 0.05)).toBe(true);
    });

    it('燃えている車の運転手は逃げ出す。車内に留まる運転手は運転を続ける', () => {
      const { v, ai } = npcCar(world, 'taxi', cx, cy);
      v.isBurning = true;
      ai.stayInCar = true;
      expect(driving.shouldSkipNormalAiDrive(v, 0.05)).toBe(false);
      ai.stayInCar = false;
      expect(driving.shouldSkipNormalAiDrive(v, 0.05)).toBe(true);
      expect(v.driverId).toBeNull();
    });
  });

  describe('暴走車（car_thief）の経路', () => {
    /**
     * 経路を持つ暴走車を置く
     * @returns 車両と aiDriver
     */
    const thief = () => {
      const car = npcCar(world, 'taxi', cx, cy);
      car.ai.role = 'car_thief';
      car.ai.state = 'panic_drive';
      car.ai.aggression = true;
      car.ai.isAggressivePersonality = true;
      car.ai.thiefRoutePoints = [
        { x: cx + 5.9, y: cy },
        { x: cx + 30, y: cy + 30 },
      ];
      return car;
    };

    it('6m 以内に来た経由点を飛ばし、次の経由点へ向かう', () => {
      const { v, ai } = thief();
      expect(driving.checkCarThiefGoalReached(v)).toBe(false);
      expect(ai.thiefRouteIndex).toBe(1);
      expect(driving.tryDriveCarThiefRoute(v, 12, 0.05)).toBe(true);
      expect(driving.driveFallbackSteer(v, 12, 0.05)).toBe(true);
      expect(v.angle).toBeGreaterThan(0);
      expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(12, 9);
    });

    it('最後の経由点に着いたら通常の運転へ戻る', () => {
      const { v, ai } = thief();
      ai.thiefRouteIndex = 1;
      v.x = cx + 30;
      v.y = cy + 25;
      expect(driving.checkCarThiefGoalReached(v)).toBe(true);
      expect(ai).toMatchObject({
        state: 'patrol',
        role: 'civilian',
        aggression: false,
        isAggressivePersonality: false,
        thiefRoutePoints: undefined,
        thiefRouteIndex: undefined,
        roadAlignTimer: 1.5,
      });
      expect(driving.tryDriveCarThiefRoute(v, 12, 0.05)).toBe(false);
    });

    it('暴走中でない・経路が空・経路を走り終えた車は経路で操舵しない', () => {
      const { v, ai } = thief();
      ai.state = 'patrol';
      expect(driving.checkCarThiefGoalReached(v)).toBe(false);
      expect(driving.tryDriveCarThiefRoute(v, 12, 0.05)).toBe(false);
      ai.state = 'panic_drive';
      ai.thiefRoutePoints = [];
      expect(driving.checkCarThiefGoalReached(v)).toBe(false);
      expect(driving.tryDriveCarThiefRoute(v, 12, 0.05)).toBe(false);
      ai.thiefRoutePoints = [{ x: cx + 50, y: cy }];
      ai.thiefRouteIndex = 1;
      expect(driving.tryDriveCarThiefRoute(v, 12, 0.05)).toBe(false);
      ai.role = 'civilian';
      ai.thiefRouteIndex = 0;
      expect(driving.tryDriveCarThiefRoute(v, 12, 0.05)).toBe(false);
      expect(v.vx).toBe(0);
    });
  });
});

describe('TrafficDriving: 車線に沿って走れるか (canDriveOnLane)', () => {
  const { world } = makeRoadGraphWorld(crossRoads(false));
  const driving = drivingOf(world);

  beforeEach(() => world.vehicles.clear());

  it('通常巡回の車は車線に沿って走る', () => {
    const { v, ai } = npcCar(world, 'taxi', C - 60, C - 4.7);
    expect(driving.canDriveOnLane(v)).toBe(true);
    ai.state = 'blocked_honking';
    expect(driving.canDriveOnLane(v)).toBe(true);
  });

  it.each([
    { label: '攻撃的な運転', ai: { aggression: true }, vehicle: {} },
    { label: 'アクセル固着', ai: {}, vehicle: { jammedAccelerator: true } },
    { label: 'ミッション命令', ai: { missionOrder: 'goto_area' }, vehicle: {} },
    { label: '巡回以外の状態', ai: { state: 'pursuing' }, vehicle: {} },
    { label: '道路復帰中', ai: { roadAlignTimer: 0.1 }, vehicle: {} },
    { label: '回避中', ai: { avoidanceMode: 'detour' }, vehicle: {} },
    { label: '従来の操舵へ切替中', ai: { laneFallbackTimer: 0.1 }, vehicle: {} },
  ])('$label の車は車線に沿って走らない', ({ ai: aiPatch, vehicle }) => {
    const { v, ai } = npcCar(world, 'taxi', C - 60, C - 4.7);
    Object.assign(ai, aiPatch);
    Object.assign(v, vehicle);
    expect(driving.canDriveOnLane(v)).toBe(false);
  });

  it('追跡中のパトカーは車線に沿って走らない（追跡していなければ走る）', () => {
    const { v } = npcCar(world, 'police', C - 60, C - 4.7);
    expect(driving.canDriveOnLane(v)).toBe(true);
    v.policeTargetId = 'p1';
    expect(driving.canDriveOnLane(v)).toBe(false);
  });

  it('車線ネットワークの無いマップや AI の無い車は車線に沿って走らない', () => {
    const { v } = npcCar(world, 'taxi', C - 60, C - 4.7);
    v.aiDriver = undefined;
    expect(driving.canDriveOnLane(v)).toBe(false);
    const plain = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const { v: car } = npcCar(plain, 'taxi', 50, 50);
    expect(drivingOf(plain).canDriveOnLane(car)).toBe(Boolean(plain.laneNetwork));
  });
});
