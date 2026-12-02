import { describe, expect, it } from 'vitest';
import { lanePointAt, projectOnLane } from '../domain/road/laneNetwork';
import { VEHICLES } from '../src/game/constants';
import { GameRandom } from '../src/game/GameRandom';
import { decidePreferRightLane, PREFER_RIGHT_LANE_PROBABILITY } from '../src/game/npc/LaneDriving';
import { findTrafficLightAt, getTrafficLightState } from '../src/game/npc/RoadNavigation';
import type { VehicleEntity, WorldState } from '../src/game/WorldState';
import { CROSS_CENTER as C, crossRoads, gedge, gnode, makeRoadGraphWorld, runWorld } from './helpers/roadGraphWorld';

/** R2_4L の車線の中心（左 = 0 番 = 路肩側） */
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
function spawnCar(world: WorldState, x: number, y: number, angle: number, preferRight = false): VehicleEntity {
  const v = world.npcManager.spawnNpcVehicle('sedan', x, y, angle);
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
    world.spawnVehicle('sedan', C - 100, C - LANE0, 0);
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
    // 東西が青になった瞬間から始める（南向き = 北の枝から交差点へ は 6 秒間赤）
    world.elapsedSec = tl.phaseOffsetSec + 12;
    expect(getTrafficLightState(tl, world.elapsedSec, Math.PI / 2)).toBe('red');
    const car = spawnCar(world, C + LANE0, C - 45, Math.PI / 2);
    const lane = world.laneNetwork?.nearestLane(car.x, car.y, Math.PI / 2)?.path;
    if (!lane?.stopS) throw new Error('停止線のある車線がありません');
    const stopY = lanePointAt(lane, lane.stopS).y;
    let maxFront = -Infinity;
    runWorld(world, 5.5, () => {
      maxFront = Math.max(maxFront, car.y + VEHICLES.sedan.lengthMeters / 2);
    });
    expect(maxFront).toBeLessThanOrEqual(stopY + 0.05);
    expect(Math.hypot(car.vx, car.vy)).toBeLessThan(0.3);
    expect(car.y + VEHICLES.sedan.lengthMeters / 2).toBeGreaterThan(stopY - 3);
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
    world.elapsedSec = tl.phaseOffsetSec + 6;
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
      if (car.y - VEHICLES.sedan.lengthMeters / 2 < stopY + 0.5) return;
      world.elapsedSec = tl.phaseOffsetSec + 12 + 0.01;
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
    if (!net) throw new Error('車線ネットワークがありません');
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
  const laneDist = (world: WorldState, v: VehicleEntity) => world.laneNetwork?.nearestLane(v.x, v.y)?.dist ?? Infinity;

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
