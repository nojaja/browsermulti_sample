import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { computeVehicleGroundPose } from '../src/game-app/engine/sprite/VehicleGroundPose';
import { VEHICLES } from '../src/game-app/game/constants';
import { WorldState } from '../src/game-app/game/WorldState';

/** 坂道・高台の地点（渋谷） */
const SLOPE_POINTS: Array<[number, number, number]> = [
  [60, 330, 0],
  [20, 300, 0],
  [73, 353, Math.PI / 2],
  [100, 260, 0.7],
  [71, 351, 2.4],
];

describe('車両は坂道で地面の傾きに合わせて描く（車体の四隅を地面に埋めない）', () => {
  const size = { lengthMeters: 4, widthMeters: 2 };

  it('前後方向の坂では縦に傾け (pitch)、左右方向の坂では横に傾ける (roll)', () => {
    // 東 (+x) へ上る勾配 0.2 の坂
    /**
     * 勾配 0.2 の坂の地面高さ
     * @param x - X 座標
     * @returns 地面の高さ
     */
    const ground = (x: number) => 0.2 * x;
    const east = computeVehicleGroundPose((x) => ground(x), 10, 0, 0, size, ground(10));
    expect(east.pitch).toBeCloseTo(Math.atan(0.2), 6);
    expect(east.roll).toBeCloseTo(0, 6);
    expect(east.y).toBeCloseTo(ground(10), 6);
    // 南 (+y) 向きの車両: 右側 (-x 側) が低い → 右へ傾く (roll > 0 で右側が下がる)
    const south = computeVehicleGroundPose((x) => ground(x), 10, 0, Math.PI / 2, size, ground(10));
    expect(south.pitch).toBeCloseTo(0, 6);
    expect(south.roll).toBeCloseTo(Math.atan(0.2), 6);
  });

  it('ねじれた地面でも、どの隅も地面より下にならない高さに置く', () => {
    /**
     * ねじれた地面の高さ関数
     * @param x - X 座標
     * @param y - Y 座標
     * @returns 地面の高さ
     */
    const twisted = (x: number, y: number) => 0.1 * x * y;
    const pose = computeVehicleGroundPose(twisted, 0, 0, 0, size, 0);
    const corners = [
      [2, 1],
      [2, -1],
      [-2, 1],
      [-2, -1],
    ];
    for (const [f, r] of corners) {
      const planeY = pose.y + Math.tan(pose.pitch) * f - Math.tan(pose.roll) * r;
      // 右 (+r) は world の +y
      expect(planeY).toBeGreaterThanOrEqual(twisted(f, r) - 1e-9);
    }
  });

  it('ジャンプ中 (地面から離れている) は傾けず、そのままの高さ', () => {
    const pose = computeVehicleGroundPose((x) => 0.2 * x, 10, 0, 0, size, 5);
    expect(pose).toEqual({ y: 5, pitch: 0, roll: 0 });
  });

  it('レンダラー: 渋谷の坂道で車体の底面の四隅が地面に埋まらない', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 0,
      timeLimitSec: 0,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const renderer = new SpriteStackRenderer('noon');
    const spec = VEHICLES.sedan;
    for (const [x, y, angle] of SLOPE_POINTS) {
      world.vehicles.clear();
      const car = world.spawnVehicle('sedan', x, y, angle);
      car.z = world.getGroundElevationAt(x, y);
      renderer.sync(world, 1 / 60, 'none');
      const g = (renderer as unknown as { vehicleMeshes: Map<string, THREE.Group> }).vehicleMeshes.get(
        car.id,
      ) as THREE.Group;
      g.updateMatrixWorld(true);
      for (const [f, r] of [
        [0.5, 0.5],
        [0.5, -0.5],
        [-0.5, 0.5],
        [-0.5, -0.5],
      ]) {
        const corner = new THREE.Vector3(f * spec.lengthMeters, 0, r * spec.widthMeters).applyMatrix4(g.matrixWorld);
        expect(corner.y, `(${x}, ${y}) corner ${f},${r}`).toBeGreaterThanOrEqual(
          world.getGroundElevationAt(corner.x, corner.z) - 0.05,
        );
      }
    }
  });
});
