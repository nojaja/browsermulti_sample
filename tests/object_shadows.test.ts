import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  convexHull2D,
  createShadowField,
  fillOrientedBoxShadowPositions,
  IN_SHADOW_BRIGHTNESS,
  SHADOW_LENGTH_PER_METER,
  type ShadowSunLike,
} from '../src/domain/placement/projectedShadow';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { WorldState } from '../src/game-app/game/WorldState';
import { GRASS_VISIBLE_SHAPE, buildGrassClumpGroup } from '../src/map/ProceduralMeshBuilder';
import { populateV3SceneGroup } from '../src/map/V3SceneBuilder';
import { buildGrassShadowMesh, getWorldShadowMaterial } from '../src/map/WorldShadowBuilder';
import { readTestMapProject } from './helpers/testMaps';

/**
 * 多角形の面積
 * @param pts 頂点列
 * @returns 面積（+X → +Y の向きに回るなら正）
 */
function area(pts: Array<[number, number]>): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    a += x0 * y1 - x1 * y0;
  }
  return a / 2;
}

/**
 * テスト用ワールド
 * @returns ワールド
 */
function makeWorld(): WorldState {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 0,
    timeLimitSec: 0,
    copsEnabled: false,
    maxWantedLevel: 4,
  });
}

const k = SHADOW_LENGTH_PER_METER * Math.SQRT1_2;

describe('車両の投影シャドウ (shadow_sfx_and_casual_controls_spec §1.2)', () => {
  /**
   * (10, 20) にある長さ 4m・幅 2m の箱の影
   * @param angle 箱の向き [rad]
   * @param bottom 下端の高さ [m]
   * @param top 上端の高さ [m]
   * @param sun 影の向きと長さ
   * @returns 頂点列（埋めた分も含む 8 点）と、実際の頂点数
   */
  function boxShadow(angle: number, bottom: number, top: number, sun?: ShadowSunLike) {
    const xs = new Float64Array(8);
    const ys = new Float64Array(8);
    const count = fillOrientedBoxShadowPositions(xs, ys, 10, 20, angle, 4, 2, bottom, top, sun);
    return { all: Array.from(xs, (x, i): [number, number] => [x, ys[i]]), count };
  }
  const slant = { dirX: 0.6, dirY: 0.8, lengthPerMeter: 2 };

  it('既定の太陽では、影が北西 (−X, −Y) へ伸びる', () => {
    const { all, count } = boxShadow(0, 0, 1.5);
    expect(count).toBe(6);
    expect(area(all.slice(0, count))).toBeCloseTo(8 + (4 + 2) * 1.5 * k, 6);
    expect(Math.min(...all.map(([x]) => x))).toBeCloseTo(8 - 1.5 * k, 6);
    expect(Math.max(...all.map(([x]) => x))).toBeCloseTo(12, 6);
  });

  it('下端の矩形と上端の矩形を囲む 6 角形になり、残りは最後の頂点で埋める', () => {
    // 高さ 1m → 影は (1.2, 1.6) へずれる。下端 0.5m・上端 1.5m
    const { all, count } = boxShadow(0, 0.5, 1.5, slant);
    const want = [
      [13.8, 23.4],
      [9.8, 23.4],
      [8.6, 21.8],
      [8.6, 19.8],
      [12.6, 19.8],
      [13.8, 21.4],
    ];
    expect(count).toBe(6);
    expect(all.map((p) => p.map((v) => Number(v.toFixed(9))))).toEqual([...want, want[5], want[5]]);
  });

  it('箱の向きにまっすぐ伸びる影は、余分な頂点の無い 4 角形になる', () => {
    const { all, count } = boxShadow(0, 0, 1.5, { dirX: 1, dirY: 0, lengthPerMeter: 2 });
    expect(count).toBe(4);
    expect(all.slice(0, 4)).toEqual([
      [15, 21],
      [8, 21],
      [8, 19],
      [15, 19],
    ]);
  });

  it('太陽が真上なら足元の矩形のまま。地面より下の高さは 0 とみなす', () => {
    const under = { ...slant, lengthPerMeter: 0 };
    for (const { all, count } of [boxShadow(0, 1, 3, under), boxShadow(0, -2, -1, slant)]) {
      expect(count).toBe(4);
      expect(area(all.slice(0, 4))).toBeCloseTo(8, 9);
      expect(Math.max(...all.map(([x]) => x))).toBeCloseTo(12, 9);
    }
  });

  it('どの向き・高さでも、上下の矩形の 8 つの角を囲む凸包と一致する', () => {
    for (let step = 0; step < 40; step++) {
      const angle = step * 0.37;
      const [bottom, top] = [step % 3, (step % 3) + 1 + (step % 5) * 0.4];
      const { all, count } = boxShadow(angle, bottom, top, slant);
      const [fx, fy] = [Math.cos(angle), Math.sin(angle)];
      const corners = [bottom, top].flatMap((h) =>
        [-1, 1].flatMap((a) =>
          [-1, 1].map((b): [number, number] => [
            10 + fx * 2 * a - fy * b + 1.2 * h,
            20 + fy * 2 * a + fx * b + 1.6 * h,
          ]),
        ),
      );
      const hull = convexHull2D(corners);
      expect(count).toBe(hull.length);
      expect(area(all.slice(0, count))).toBeCloseTo(area(hull), 9);
      for (const [x, y] of hull) expect(Math.min(...all.map((p) => Math.hypot(p[0] - x, p[1] - y)))).toBeCloseTo(0, 9);
    }
  });

  it('車両の影は建物と共有の影マテリアルで、車体からはみ出して見える', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const car = world.spawnVehicle('taxi', 80, 80, 0);
    const r = new SpriteStackRenderer('noon');
    r.sync(world, 1 / 60, 'none');
    const shadow = r.group.children.find(
      (c) => (c as THREE.Mesh).isMesh && (c as THREE.Mesh).material === getWorldShadowMaterial(),
    ) as THREE.Mesh | undefined;
    expect(shadow).toBeDefined();
    const box = new THREE.Box3().setFromBufferAttribute(
      shadow!.geometry.getAttribute('position') as THREE.BufferAttribute,
    );
    // 東向きの車の後端 (x − L/2) より西、車体の北の縁より北へ影が伸びる
    expect(box.min.x).toBeLessThan(car.x - 2.2);
    expect(box.min.z).toBeLessThan(car.y - 1.0);
  });
});

describe('草の影 (§1.3)', () => {
  it('草の影のずらし量は見えている草の高さ × 0.55、大きさは見えている草の幅 × scale', () => {
    const mesh = buildGrassShadowMesh([{ x: 0, y: 0, z: 0, rotationRad: 0, scale: 1, scaleY: 2 }], 1.4, 0.65);
    const m = new THREE.Matrix4();
    mesh!.getMatrixAt(0, m);
    const p = new THREE.Vector3().setFromMatrixPosition(m);
    const s = new THREE.Vector3().setFromMatrixScale(m);
    const { centerX, diameter, topRatio } = GRASS_VISIBLE_SHAPE;
    const shift = -0.65 * 2 * topRatio * SHADOW_LENGTH_PER_METER * Math.SQRT1_2;
    expect(p.x).toBeCloseTo(centerX * 1.4 + shift, 6);
    expect(s.x).toBeCloseTo(1.4 * diameter, 6);
  });
});

describe('建物の影の反映 (§1.4)', () => {
  const field = createShadowField([
    [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ],
  ]);

  it('影の場は点が影の多角形の中か判定する', () => {
    expect(field.isShadowedAt(5, 5)).toBe(true);
    expect(field.isShadowedAt(15, 5)).toBe(false);
    expect(field.isShadowedAt(-1, -1)).toBe(false);
    expect(IN_SHADOW_BRIGHTNESS).toBeCloseTo(0.55, 6);
  });

  it('影の中の草パッチはインスタンスカラーで暗くする', () => {
    const group = buildGrassClumpGroup(
      [
        { x: 5, y: 5, z: 0, rotationRad: 0, scale: 1, scaleY: 1 },
        { x: 30, y: 5, z: 0, rotationRad: 0, scale: 1, scaleY: 1 },
      ],
      null,
      { sliceCount: 4, widthMeters: 1.4, heightMeters: 0.65, shadowField: field },
    );
    const inst = group!.children.find((c) => (c as THREE.InstancedMesh).isInstancedMesh) as THREE.InstancedMesh;
    const c = new THREE.Color();
    inst.getColorAt(0, c);
    expect(c.r).toBeCloseTo(IN_SHADOW_BRIGHTNESS, 6);
    inst.getColorAt(1, c);
    expect(c.r).toBeCloseTo(1, 6);
  });

  it('影の中の車両・人物はマテリアルの明るさを下げ、影の外では元に戻す', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const car = world.spawnVehicle('taxi', 5, 5, 0);
    const p = world.addPlayer('p1', 'A', false);
    p.x = 5;
    p.y = 5;
    const r = new SpriteStackRenderer('noon');
    r.setShadowField(field);
    for (let i = 0; i < 60; i++) r.sync(world, 1 / 30, 'p1');
    expect(r.getActorShade(car.id)).toBeCloseTo(IN_SHADOW_BRIGHTNESS, 2);
    expect(r.getActorShade(p.id)).toBeCloseTo(IN_SHADOW_BRIGHTNESS, 2);
    car.x = 60;
    p.x = 60;
    for (let i = 0; i < 60; i++) r.sync(world, 1 / 30, 'p1');
    expect(r.getActorShade(car.id)).toBeCloseTo(1, 2);
    expect(r.getActorShade(p.id)).toBeCloseTo(1, 2);
  });

  it('v3 シーン構築は建物と高架の影から影の場を作る', async () => {
    const project = readTestMapProject('shibuya');
    const group = new THREE.Group();
    await populateV3SceneGroup(group, project, { includePickupMarkers: false });
    const f = group.userData.shadowField as ReturnType<typeof createShadowField>;
    expect(f).toBeDefined();
    // (375, 420) の箱ビルの足元は影の中
    expect(f.isShadowedAt(375, 420)).toBe(true);
    expect(f.polygonCount).toBeGreaterThan(100);
  }, 120000);
});
