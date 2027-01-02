import { describe, expect, it } from 'vitest';
import type { WorldState } from '../../../../../src/game-app/game/WorldState';
import type { VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { gedge, gnode, makeRoadGraphWorld, runWorld } from '../../../../helpers/world/roadGraphWorld';

/** 床版の高さ [m] */
const DECK = 10;
/** 高架の中心の Y */
const Y = 200;

/**
 * 東西の一般道（X = 20〜100）→ 取付道路（100〜220）→ 高架（220〜380）のワールド
 * @returns ワールド
 */
function rampWorld(): WorldState {
  const elevated = { roadProfile: 'R2_4L' } as const;
  return makeRoadGraphWorld({
    nodes: [gnode('A', 20, Y), gnode('B', 100, Y), gnode('C', 220, Y), gnode('D', 380, Y)],
    edges: [
      gedge('street', 'A', 'B'),
      gedge('ramp', 'B', 'C', { ...elevated, elevationMode: 'ramp', viaductHeightMeters: DECK }),
      gedge('deck', 'C', 'D', { ...elevated, elevationMode: 'viaduct', viaductHeightMeters: DECK }),
    ],
  }).world;
}

/**
 * 走っている車を置く
 * @param world ワールド
 * @param at 位置と高さ
 * @param at.x X
 * @param at.y Y
 * @param at.z 高さ
 * @param angle 車体の向き [rad]
 * @param velocity 速度 [m/s]
 * @param kind 車種
 * @returns 車
 */
function moving(
  world: WorldState,
  at: { x: number; y: number; z: number },
  angle: number,
  velocity: [number, number],
  kind: 'taxi' | 'bus' = 'taxi',
): VehicleActor {
  const v = world.spawnVehicle(kind, at.x, at.y, angle);
  v.z = at.z;
  [v.vx, v.vy] = velocity;
  return v;
}

describe('高速の壁の当たり判定', () => {
  it.each([
    ['右', 1],
    ['左', -1],
  ])('床版の%s側の壁高欄で止まり、高架から落ちない', (_label, side) => {
    const world = rampWorld();
    const v = moving(world, { x: 300, y: Y, z: DECK }, (side * Math.PI) / 2, [0, side * 15]);
    runWorld(world, 1.5, () => {
      expect(Math.abs(v.y - Y)).toBeLessThan(6.5);
      v.vy = side * 15;
    });
    expect(v.z).toBeGreaterThan(DECK - 0.5);
  });

  it.each([
    [14, 0.3],
    [16, 0.8],
    [18, 1],
  ])('曲がった高架で外側の壁に押し付けた車（速さ %f m/s・角度 %f）も、壁に沿って走り続ける', (speed, tilt) => {
    const [radius, center] = [60, 200];
    const nodes = [0, 1, 2, 3, 4].map((i) => {
      const a = Math.PI + (i * Math.PI) / 4;
      return gnode(`c${i}`, center + radius * Math.cos(a), center + radius * Math.sin(a));
    });
    const edges = [
      gedge('arc', 'c0', 'c4', {
        elevationMode: 'viaduct',
        viaductHeightMeters: DECK,
        geometryType: 'spline',
        controlPoints: [1, 2, 3].map((i): [number, number] => [nodes[i].x, nodes[i].y]),
      }),
    ];
    const { world } = makeRoadGraphWorld({ nodes: [nodes[0], nodes[4]], edges });
    const v = moving(world, { x: center - radius, y: center - 12, z: DECK }, -Math.PI / 2, [0, -speed]);
    /**
     * 円の中心から見た車の角度（始点を 0 とする）
     * @returns 角度 [rad]
     */
    const turned = (): number => Math.atan2(center - v.y, center - v.x);
    let [before, shortest] = [turned(), Number.POSITIVE_INFINITY];
    runWorld(world, 6, () => {
      const a = turned();
      if (a > 2.6) return;
      shortest = Math.min(shortest, a - before);
      before = a;
      expect(Math.hypot(v.x - center, v.y - center)).toBeLessThan(radius + 7);
      // 進む向きを、円の接線から外側へ傾け続ける
      const heading = a - Math.PI / 2 - tilt;
      [v.vx, v.vy] = [Math.cos(heading) * speed, Math.sin(heading) * speed];
    });
    expect(before).toBeGreaterThan(Math.min(2.5, (speed * Math.cos(tilt) * 6 * 0.8) / radius));
    expect(shortest).toBeGreaterThan(0);
  });

  it.each([120, 140, 170, 200])('取付道路の途中（X = %f）でも、壁の外へ出ない', (x) => {
    const world = rampWorld();
    const z = world.getGroundElevationAt(x, Y, DECK);
    const v = moving(world, { x, y: Y, z }, Math.PI / 2, [0, 15]);
    runWorld(world, 1.5, () => {
      expect(Math.abs(v.y - Y)).toBeLessThan(6.6);
      v.vy = 15;
    });
  });

  it.each([
    [18, 3],
    [14, 10],
    [10, 14],
  ])('壁に斜め（速度 %f, %f）に押し付けた車は、区間の継ぎ目に引っ掛からず壁に沿って走り続ける', (vx, vy) => {
    const world = rampWorld();
    const v = moving(world, { x: 240, y: Y + 4, z: DECK }, Math.atan2(vy, vx), [vx, vy]);
    let [before, shortest] = [v.x, Number.POSITIVE_INFINITY];
    runWorld(world, 5, () => {
      shortest = Math.min(shortest, v.x - before);
      before = v.x;
      expect(v.y - Y).toBeLessThan(6.5);
      [v.vx, v.vy] = [vx, vy];
    });
    // 継ぎ目で押し戻されない（1 コマは 1/30 秒）
    expect(shortest).toBeGreaterThan((vx / 30) * 0.6);
    expect(v.x).toBeGreaterThan(240 + vx * 4);
  });

  it.each(['taxi', 'bus'] as const)('%s は、取付道路を壁に当たらず上り切る', (kind) => {
    const world = rampWorld();
    const v = moving(world, { x: 80, y: Y - 3, z: 0 }, 0, [14, 0], kind);
    runWorld(world, 17, () => {
      v.vx = 14;
      expect(v.y).toBeCloseTo(Y - 3, 1);
    });
    expect(v.x).toBeGreaterThan(290);
    expect(v.z).toBeCloseTo(DECK, 0);
  });

  it('地上の車は、低い取付道路の側面に当たり、高架の下はくぐり抜ける', () => {
    const world = rampWorld();
    const blocked = moving(world, { x: 150, y: Y + 25, z: 0 }, -Math.PI / 2, [0, -15]);
    const free = moving(world, { x: 306, y: Y + 25, z: 0 }, -Math.PI / 2, [0, -15]);
    runWorld(world, 4, () => {
      free.vy = -15;
      if (blocked.y > Y + 10) blocked.vy = -15;
      expect(blocked.y).toBeGreaterThan(Y + 6);
    });
    expect(free.y).toBeLessThan(Y - 15);
    expect(free.z).toBeLessThan(1);
  });
});
