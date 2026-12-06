import fs from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  computeOrientedBoxShadowPolygon,
  createShadowField,
  IN_SHADOW_BRIGHTNESS,
  SHADOW_LENGTH_PER_METER,
} from '../domain/placement/projectedShadow';
import type { MapProject } from '../domain/schema/mapSchema';
import { SpriteStackRenderer } from '../src/engine/SpriteStackRenderer';
import { WorldState } from '../src/game/WorldState';
import { buildGrassClumpGroup } from '../src/map/ProceduralMeshBuilder';
import { populateV3SceneGroup } from '../src/map/V3SceneBuilder';
import { buildGrassShadowMesh, getWorldShadowMaterial } from '../src/map/WorldShadowBuilder';

/**
 * 多角形の面積
 * @param pts 頂点列
 * @returns 面積
 */
function area(pts: Array<[number, number]>): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    a += x0 * y1 - x1 * y0;
  }
  return Math.abs(a) / 2;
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
  it('向き付きの車両の箱を下端と上端の高さでずらした矩形の凸包', () => {
    // 長さ 4m・幅 2m・東向き、接地 (下端 0)、高さ 1.5m
    const poly = computeOrientedBoxShadowPolygon(10, 10, 0, 4, 2, 0, 1.5);
    expect(area(poly)).toBeCloseTo(8 + (4 + 2) * 1.5 * k, 6);
    // 影は北西 (−X, −Y) へ伸びる
    expect(Math.min(...poly.map(([x]) => x))).toBeCloseTo(8 - 1.5 * k, 6);
    expect(Math.max(...poly.map(([x]) => x))).toBeCloseTo(12, 6);
    // ジャンプ中（下端 2m）は足元から離れる
    const air = computeOrientedBoxShadowPolygon(10, 10, 0, 4, 2, 2, 3.5);
    expect(Math.max(...air.map(([x]) => x))).toBeCloseTo(12 - 2 * k, 6);
  });

  it('車両の影は建物と共有の影マテリアルで、車体からはみ出して見える', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const car = world.spawnVehicle('sedan', 80, 80, 0);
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
  it('草の影のずらし量は草の高さ × 0.55、大きさは幅 × 0.9 × scale', () => {
    const mesh = buildGrassShadowMesh([{ x: 0, y: 0, z: 0, rotationRad: 0, scale: 1, scaleY: 2 }], 1.4, 0.65);
    const m = new THREE.Matrix4();
    mesh!.getMatrixAt(0, m);
    const p = new THREE.Vector3().setFromMatrixPosition(m);
    const s = new THREE.Vector3().setFromMatrixScale(m);
    expect(p.x).toBeCloseTo(-0.65 * 2 * SHADOW_LENGTH_PER_METER * Math.SQRT1_2, 6);
    expect(s.x).toBeCloseTo(1.4 * 0.9, 6);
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
    const car = world.spawnVehicle('sedan', 5, 5, 0);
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
    const project = JSON.parse(fs.readFileSync('assets/map/v3/shibuya.json', 'utf8')) as MapProject;
    const group = new THREE.Group();
    await populateV3SceneGroup(group, project, { version: '1.0', items: {} }, { includePickupMarkers: false });
    const f = group.userData.shadowField as ReturnType<typeof createShadowField>;
    expect(f).toBeDefined();
    // (375, 420) の箱ビルの足元は影の中
    expect(f.isShadowedAt(375, 420)).toBe(true);
    expect(f.polygonCount).toBeGreaterThan(100);
  }, 120000);
});
