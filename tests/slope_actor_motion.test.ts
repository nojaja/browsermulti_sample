import * as THREE from 'three';
import { expect, it } from 'vitest';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { computeVehicleGroundPose } from '../src/game-app/engine/sprite/VehicleGroundPose';
import { WorldState } from '../src/game-app/game/WorldState';
import { VEHICLES } from '../src/game-app/game/constants';
import { makeSlopeProject } from './helpers/slopeProjects';

describe('スロープ上の車両・プレイヤーの動き', () => {
  it('9. 標高差6の連続する3タイルのスロープで車両がジャンプを繰り返さず、角度も斜面と一致する', () => {
    // 標高差6の連続する3タイルのスロープ（セル1:0, セル2:6, セル3:12, セル4:18）
    const project = makeSlopeProject([0, 0, 6, 12, 18, 18, 18, 18]);
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 10000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const p1 = world.addPlayer('p1', 'Driver', false);

    // 下り坂走行（x=95 -> x=30 へ西向き走行）
    const car = world.spawnVehicle('sports', 95, 100, Math.PI);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = -22;

    const spec = VEHICLES.sports;
    let maxAirGap = 0;
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 1, aimAngle: Math.PI, actions: 0 });
      world.step(1 / 60);
      const gz = world.getGroundElevationAt(car.x, car.y, car.z);
      maxAirGap = Math.max(maxAirGap, Math.abs(car.z - gz));
      expect(car.vz).toBe(0);
    }
    expect(maxAirGap).toBeLessThanOrEqual(0.05);

    // スロープ中央 (x=62.5) での姿勢角が斜面勾配 atan(6/25) と一致すること
    const midX = 62.5;
    const midZ = world.getGroundElevationAt(midX, 100);
    const pose = computeVehicleGroundPose(
      (gx, gy) => world.getGroundElevationAt(gx, gy, midZ),
      midX,
      100,
      0,
      spec,
      midZ,
    );
    expect(pose.pitch).toBeCloseTo(Math.atan(6 / 25), 2);
  });

  it('10. 標高差6の連続する3タイルのスロープでプレイヤーがジャンプを繰り返さず路面を走る', () => {
    const project = makeSlopeProject([0, 0, 6, 12, 18, 18, 18, 18]);
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 10000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const p1 = world.addPlayer('p1', 'Runner', false);
    p1.x = 90;
    p1.y = 100;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);

    // 西向きに下り坂をダッシュ走行
    let maxAirGap = 0;
    for (let i = 0; i < 90; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: -1, moveY: 0, aimAngle: Math.PI, actions: 0 });
      world.step(1 / 60);
      const gz = world.getGroundElevationAt(p1.x, p1.y, p1.z);
      maxAirGap = Math.max(maxAirGap, Math.abs(p1.z - gz));
      expect(p1.vz).toBe(0);
    }
    expect(maxAirGap).toBeLessThanOrEqual(0.05);
  });

  it('13. 標高差30の連続する3タイルのスロープを車両が登るとき地面に埋まらず角度も斜面と一致する', () => {
    // slopeSouth: false の東西連続スロープ（標高差30: 0 -> 30 -> 60 -> 90）
    const terrainCells = Array.from({ length: 64 }, (_, idx) => {
      const rx = idx % 8;
      const elevs = [0, 0, 30, 60, 90, 90, 90, 90];
      return { z: elevs[rx] ?? 90, slopeEast: true, slopeSouth: false };
    });
    const project = { ...makeSlopeProject([0, 0, 30, 60, 90, 90, 90, 90]), terrainCells };
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 10000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const renderer = new SpriteStackRenderer('noon');
    const p1 = world.addPlayer('p1', 'Climber', false);
    const car = world.spawnVehicle('sports', 30, 100, 0);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 18;

    const spec = VEHICLES.sports;
    for (let i = 0; i < 90; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      const gz = world.getGroundElevationAt(car.x, car.y, car.z);
      // 車両が崖判定で押し戻されたり地面に埋まったりしないこと
      expect(car.z).toBeGreaterThanOrEqual(gz - 0.05);
      expect(car.z).toBeLessThanOrEqual(gz + 0.1);
    }
    // 3タイル登坂後（x > 70）まで到達し、描画メッシュの姿勢角と底面が斜面に沿っていること
    expect(car.x).toBeGreaterThan(70);
    renderer.sync(world, 1 / 60, 'p1');
    const carMesh = renderer.vehicleVisuals.vehicleMeshes.get(car.id)!;
    expect(carMesh.rotation.z).toBeCloseTo(Math.atan(30 / 25), 2);
    carMesh.updateMatrixWorld(true);
    for (const [f, r] of [
      [0.5, 0.5],
      [0.5, -0.5],
      [-0.5, 0.5],
      [-0.5, -0.5],
    ]) {
      const corner = new THREE.Vector3(f * spec.lengthMeters, 0, r * spec.widthMeters).applyMatrix4(
        carMesh.matrixWorld,
      );
      expect(corner.y).toBeGreaterThanOrEqual(world.getGroundElevationAt(corner.x, corner.z, car.z) - 0.05);
    }
  });

  it('14. [30,60,66,66] のスロープ頂上付近でも車両が地面に埋まらない', () => {
    const project = makeSlopeProject([30, 30, 60, 66, 66, 66, 66, 66]);
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 10000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const renderer = new SpriteStackRenderer('noon');
    const p1 = world.addPlayer('p1', 'SummitDriver', false);
    const car = world.spawnVehicle('sports', 35, 100, 0);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 18;

    const spec = VEHICLES.sports;
    for (let i = 0; i < 140; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      renderer.sync(world, 1 / 60, 'p1');
      const carMesh = renderer.vehicleVisuals.vehicleMeshes.get(car.id)!;
      carMesh.updateMatrixWorld(true);
      // 車体中央底面と四隅底面が地面に埋まらないこと
      const centerWorld = new THREE.Vector3(0, 0, 0).applyMatrix4(carMesh.matrixWorld);
      expect(centerWorld.y).toBeGreaterThanOrEqual(
        world.getGroundElevationAt(centerWorld.x, centerWorld.z, car.z) - 0.05,
      );
      for (const [f, r] of [
        [0.5, 0.5],
        [0.5, -0.5],
        [-0.5, 0.5],
        [-0.5, -0.5],
      ]) {
        const corner = new THREE.Vector3(f * spec.lengthMeters, 0, r * spec.widthMeters).applyMatrix4(
          carMesh.matrixWorld,
        );
        expect(corner.y).toBeGreaterThanOrEqual(world.getGroundElevationAt(corner.x, corner.z, car.z) - 0.05);
      }
    }
  });
});

describe('スロープ頂上でのジャンプ', () => {
  it('20. 上りスロープ頂上を高速で越えたとき車両が空中に飛び出してジャンプできる', () => {
    const project = makeSlopeProject([0, 0, 12, 24, 12, 0, 0, 0]);
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 10000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const p1 = world.addPlayer('p1', 'StuntDriver', false);
    const car = world.spawnVehicle('sports', 55, 100, 0, false);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 28;

    let jumped = false;
    let maxAirClearance = 0;
    for (let i = 0; i < 90; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      const gz = world.getGroundElevationAt(car.x, car.y, car.z);
      if (car.vz > 0) jumped = true;
      maxAirClearance = Math.max(maxAirClearance, car.z - gz);
    }
    expect(jumped).toBe(true);
    expect(maxAirClearance).toBeGreaterThan(0.5);
  });
});
