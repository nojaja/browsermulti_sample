import { describe, expect, it } from 'vitest';
import { lanePointAt, projectOnLane } from '../../../src/domain/road/laneNetwork';
import { VEHICLES } from '../../../src/game-app/game/constants';
import { GameRandom } from '../../../src/game-app/game/GameRandom';
import { findTrafficLightAt, getTrafficLightState } from '../../../src/game-app/game/npc/RoadNavigation';
import {
  decidePreferRightLane,
  PREFER_RIGHT_LANE_PROBABILITY,
} from '../../../src/game-app/game/npc/traffic/lane/LaneDriving';
import type { VehicleActor, WorldState } from '../../../src/game-app/game/WorldState';
import { CROSS_CENTER as C, crossRoads, gedge, gnode, makeRoadGraphWorld, runWorld } from '../../helpers/world/roadGraphWorld';

/** R2_4L の車線の中心（左 = 0 番 = 路肩側） */
const NO_LANE_NETWORK = '車線ネットワークがありません';
const LANE0 = 4.7;
const LANE1 = 1.625;

/**
 * 交通 NPC 車両を置く（右車線を好まない設定）
 * @param world - ワールド
 * @param x - X
 * @param y - Y
 * @param angle - 向き
 * @param preferRight - 右車線を好むか
 * @returns 車両
 */
function spawnCar(world: WorldState, x: number, y: number, angle: number, preferRight = false): VehicleActor {
  const v = world.npcManager.spawnNpcVehicle('compact', x, y, angle);
  if (!v.aiDriver) throw new Error('aiDriver がありません');
  v.aiDriver.preferRightLane = preferRight;
  return v;
}

describe('右車線を好む車両は中確率 (30%)', () => {
  it('シード付き乱数で 3 割前後が右車線を好む', () => {
    expect(PREFER_RIGHT_LANE_PROBABILITY).toBeCloseTo(0.3, 10);
    const rng = new GameRandom(7);
    let n = 0;
    for (let i = 0; i < 2000; i++) if (decidePreferRightLane(() => rng.next())) n++;
    expect(n / 2000).toBeGreaterThan(0.26);
    expect(n / 2000).toBeLessThan(0.34);
  });
});

describe('車線に沿って走る（左側通行）', () => {
  it('東向きの車は道路の北側の 0 番車線 (路肩側) を走り、対向車線 (南側) に出ない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const car = spawnCar(world, C - 130, C - LANE0, 0);
    let maxDev = 0;
    let crossedCenter = false;
    runWorld(world, 22, (t) => {
      if (car.y > C) crossedCenter = true;
      const onStraight = car.x < C - 15 || car.x > C + 15;
      if (t > 1 && onStraight && Math.cos(car.angle) > 0.9) maxDev = Math.max(maxDev, Math.abs(car.y - (C - LANE0)));
    });
    expect(car.x).toBeGreaterThan(C + 20);
    expect(crossedCenter).toBe(false);
    expect(maxDev).toBeLessThan(0.35);
  });

  it('右車線を好む車両は右側の追い越し車線を走る', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const car = spawnCar(world, C - 130, C - LANE0, 0, true);
    runWorld(world, 3);
    expect(Math.abs(car.y - (C - LANE1))).toBeLessThan(0.35);
  });

  it('走行車線に止まっている車があれば右車線へ移って追い越し、追い越した後は左車線へ戻る', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    world.spawnVehicle('compact', C - 100, C - LANE0, 0);
    const car = spawnCar(world, C - 140, C - LANE0, 0);
    let usedRightLane = false;
    runWorld(world, 10, () => {
      if (Math.abs(car.y - (C - LANE1)) < 0.4) usedRightLane = true;
    });
    expect(usedRightLane).toBe(true);
    expect(car.x).toBeGreaterThan(C - 90);
    expect(Math.abs(car.y - (C - LANE0))).toBeLessThan(0.4);
  });
});

describe('信号と停止線', () => {
  it('赤信号では停止線の手前で止まり (車体が停止線を越えない)、青になったら進む', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const tl = findTrafficLightAt(world.map, C, C);
    if (!tl) throw new Error('信号がありません');
    // 南北の青になる 6 秒前から始める（南向き = 北の枝から交差点へ は 6 秒間赤）
    world.elapsedSec = tl.phaseOffsetSec + tl.cycleSec + tl.cycleSec / 2 - 6;
    expect(getTrafficLightState(tl, world.elapsedSec, Math.PI / 2)).toBe('red');
    const car = spawnCar(world, C + LANE0, C - 45, Math.PI / 2);
    const lane = world.laneNetwork?.nearestLane(car.x, car.y, Math.PI / 2)?.path;
    if (!lane?.stopS) throw new Error('停止線のある車線がありません');
    const stopY = lanePointAt(lane, lane.stopS).y;
    let maxFront = -Infinity;
    runWorld(world, 5.5, () => {
      maxFront = Math.max(maxFront, car.y + VEHICLES.compact.lengthMeters / 2);
    });
    expect(maxFront).toBeLessThanOrEqual(stopY + 0.05);
    expect(Math.hypot(car.vx, car.vy)).toBeLessThan(0.3);
    expect(car.y + VEHICLES.compact.lengthMeters / 2).toBeGreaterThan(stopY - 3);
    // 青になったら発進して交差点を抜ける（進む方向は乱数で決まる）
    const stopped = { x: car.x, y: car.y };
    runWorld(world, 7);
    expect(Math.hypot(car.x - stopped.x, car.y - stopped.y)).toBeGreaterThan(15);
  });

  it('交差点に進入した後は信号が赤でも止まらずに進む', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const tl = findTrafficLightAt(world.map, C, C);
    if (!tl) throw new Error('信号がありません');
    // 南北が青の間に北の枝から交差点へ向かい、停止線を越えたところで赤へ切り替える
    world.elapsedSec = tl.phaseOffsetSec + tl.cycleSec / 2;
    const car = spawnCar(world, C + LANE0, C - 60, Math.PI / 2);
    const lane = world.laneNetwork?.nearestLane(car.x, car.y, Math.PI / 2)?.path;
    if (!lane?.stopS) throw new Error('停止線のある車線がありません');
    const stopY = lanePointAt(lane, lane.stopS).y;
    let redAt: { x: number; y: number } | null = null;
    let travelled = 0;
    runWorld(world, 10, () => {
      if (redAt) {
        travelled = Math.max(travelled, Math.hypot(car.x - redAt.x, car.y - redAt.y));
        return;
      }
      if (car.y - VEHICLES.compact.lengthMeters / 2 < stopY + 0.5) return;
      world.elapsedSec = tl.phaseOffsetSec + tl.cycleSec + 0.01;
      redAt = { x: car.x, y: car.y };
    });
    expect(redAt).not.toBeNull();
    expect(getTrafficLightState(tl, world.elapsedSec, Math.PI / 2)).toBe('red');
    expect(travelled).toBeGreaterThan(15);
  });
});

describe('交差点・カーブはグラフの角度に合わせて車線の中心を保ったまま曲がる', () => {
  it('L 字の角を接続路に沿って曲がり、曲がった先の 0 番車線へ入る', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 200, 200), gnode('D', 200, 360)],
      edges: [gedge('ab', 'A', 'B'), gedge('bd', 'B', 'D')],
    });
    const net = world.laneNetwork;
    if (!net) throw new Error(NO_LANE_NETWORK);
    const car = spawnCar(world, 70, 200 - LANE0, 0);
    let maxDev = 0;
    runWorld(world, 26, () => {
      const ai = car.aiDriver;
      const path = ai?.laneId ? net.paths.get(ai.laneId) : undefined;
      if (path) maxDev = Math.max(maxDev, projectOnLane(path, car.x, car.y).dist);
    });
    // 南へ向かう道 (bd) の 0 番車線 = 道路の東側 x = 200 + 4.7
    expect(car.y).toBeGreaterThan(230);
    expect(Math.abs(car.x - (200 + LANE0))).toBeLessThan(0.4);
    expect(maxDev).toBeLessThan(0.6);
  });
});

describe('車両は車道の上にだけ出現する（緊急車両を含む）', () => {
  /**
   * 最寄りの車線の中心からの距離
   * @param world - ワールド
   * @param v - 車両
   * @returns 距離 [m]
   */
  const laneDist = (world: WorldState, v: VehicleActor) => world.laneNetwork?.nearestLane(v.x, v.y)?.dist ?? Infinity;

  it('一般交通は車線の中心に、車線の向きで出現する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    for (const z of world.map.mapZones) z.car_density = 1000;
    const p = world.addPlayer('p1', 'A', false);
    p.x = C;
    p.y = C;
    // 出現した瞬間の位置を調べる（走り出した後は交差点内の接続路を通るため）
    const seen = new Set<string>();
    const spawnDists: number[] = [];
    runWorld(world, 6, () => {
      for (const v of world.vehicles.values()) {
        if (!v.isNpc || seen.has(v.id)) continue;
        seen.add(v.id);
        spawnDists.push(laneDist(world, v));
      }
    });
    expect(spawnDists.length).toBeGreaterThan(0);
    for (const d of spawnDists) expect(d).toBeLessThan(0.5);
  });

  it('救急車・消防車・パトカーも車線の上に出現する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const amb = world.npcManager.dispatchEmergencyVehicle('ambulance', C + 30, C + 30)!;
    const fire = world.npcManager.dispatchEmergencyVehicle('firetruck', C - 20, C + 40)!;
    expect(laneDist(world, amb)).toBeLessThan(0.5);
    expect(laneDist(world, fire)).toBeLessThan(0.5);
  });

  it('手配で出動するパトカーも車線の上に出現する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true), true);
    const p = world.addPlayer('p1', 'A', false);
    p.x = C + 20;
    p.y = C + 20;
    world.addCrimeScore(p.id, 400);
    const seen = new Map<string, number>();
    runWorld(world, 8, () => {
      for (const v of world.vehicles.values()) if (v.isPoliceNpc && !seen.has(v.id)) seen.set(v.id, laneDist(world, v));
    });
    expect(seen.size).toBeGreaterThan(0);
    for (const d of seen.values()) expect(d).toBeLessThan(0.5);
  });
});

describe('工事で塞いだ車線（visual_update_daytime_tokyo_spec §9.2）', () => {
  it('走行車線の工事区間の手前で右車線へ移り、区間の横では戻らず、通り過ぎた後に左車線へ戻る', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const net = world.laneNetwork;
    if (!net) throw new Error(NO_LANE_NETWORK);
    const lane = net.nearestLane(C - 100, C - LANE0, 0)?.path;
    if (!lane) throw new Error('車線がありません');
    /**
     * x 位置の車線上の距離
     * @param x x 座標
     * @returns s
     */
    const sAt = (x: number) => projectOnLane(lane, x, C - LANE0).s;
    const start = sAt(C - 100);
    const end = sAt(C - 70);
    world.laneClosures.clear();
    world.laneClosures.set(lane.id, [{ start, end }]);
    const car = spawnCar(world, C - 140, C - LANE0, 0);
    let enteredClosure = false;
    let usedRightLane = false;
    runWorld(world, 12, () => {
      const s = projectOnLane(lane, car.x, car.y).s;
      const inLane0 = Math.abs(car.y - (C - LANE0)) < 0.8;
      if (inLane0 && s > start && s < end) enteredClosure = true;
      if (Math.abs(car.y - (C - LANE1)) < 0.4) usedRightLane = true;
    });
    expect(usedRightLane).toBe(true);
    expect(enteredClosure).toBe(false);
    expect(car.x).toBeGreaterThan(C - 60);
  });

  it('隣の車線も塞がれていて避けられないなら、工事区間に入らない（無人の障害物と同じく手前で止まるか切り返す）', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const net = world.laneNetwork;
    if (!net) throw new Error(NO_LANE_NETWORK);
    const lane = net.nearestLane(C - 100, C - LANE0, 0)?.path;
    const right = lane?.rightId ? net.paths.get(lane.rightId) : undefined;
    if (!lane || !right) throw new Error('車線がありません');
    const startL = projectOnLane(lane, C - 100, C - LANE0).s;
    world.laneClosures.clear();
    world.laneClosures.set(lane.id, [{ start: startL, end: startL + 30 }]);
    // 右車線も同じ場所から塞ぐ
    const startR = projectOnLane(right, C - 100, C - LANE1).s;
    world.laneClosures.set(right.id, [{ start: startR - 40, end: startR + 30 }]);
    const car = spawnCar(world, C - 140, C - LANE0, 0);
    const half = VEHICLES[car.category].lengthMeters / 2;
    let maxFront = -Infinity;
    runWorld(world, 8, () => {
      if (Math.abs(car.y - (C - LANE0)) < 0.8) maxFront = Math.max(maxFront, car.x + half);
    });
    expect(maxFront).toBeLessThan(C - 100 + 0.5);
  });
});
