import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { crashSparkCount } from '../../../../src/domain/vfx/vehicleDamageVfx';
import { SpriteStackRenderer } from '../../../../src/game-app/engine/sprite/SpriteStackRenderer';
import { CombatVfxPool, resolveVfxBaseHeight } from '../../../../src/game-app/engine/vfx/CombatVfxPool';
import { MolotovVfxManager } from '../../../../src/game-app/engine/vfx/MolotovVfx';
import { WorldState } from '../../../../src/game-app/game/WorldState';
import { RENDER_LAYERS } from '../../../../src/shared/LightingShadowSystem';
import { findOpenFlatArea } from '../../../helpers/world/openArea';
import { testMatchConfig } from '../../../helpers/world/testMatchConfig';

const ALL_ON = { contactAo: true, smokeShading: true, vehicleSoot: true, collisionDebris: true };

/**
 * テスト用ワールド（警察なし・渋谷、車両なし）
 * @returns ワールド
 */
function makeWorld(): WorldState {
  const world = new WorldState(testMatchConfig({ targetValue: 0, timeLimitSec: 0 }));
  world.vehicles.clear();
  return world;
}

/**
 * プールの有効なスロットの、インスタンス行列の高さ（ワールド Y）
 * @param pool プール
 * @param kind VFX 種別
 * @returns 高さの一覧
 */
function spawnHeights(pool: CombatVfxPool['additivePool'], kind: string): number[] {
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const out: number[] = [];
  pool.slots.forEach((s, i) => {
    if (!s.active || s.kind !== kind) return;
    pool.mesh.getMatrixAt(i, m);
    out.push(p.setFromMatrixPosition(m).y);
  });
  return out;
}

/**
 * 平坦な道路に車両を 1 台置く
 * @param world ワールド
 * @returns 車両
 */
function carOnRoad(world: WorldState): ReturnType<WorldState['spawnVehicle']> {
  const spot = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 1 });
  if (!spot) throw new Error('平坦な道路が見つからない');
  return world.spawnVehicle('taxi', spot.x, spot.y, 0);
}

describe('VFX は路面の高さから出る（渋谷の路面は標高 1.62m。§8 の不具合修正）', () => {
  it('地面標高の取得元を設定すると粒子の位置と床がその高さになり、基準の固定が優先される', () => {
    const pool = new CombatVfxPool(32);
    pool.setGroundHeightSource(() => 1.62);
    pool.spawnSpark(5, 5, 1, 0);
    const [y] = spawnHeights(pool.additivePool, 'spark');
    expect(y).toBeCloseTo(1.62 + RENDER_LAYERS.VFX.yOffset + 0.45, 5);
    const ps = pool.additivePool.posScaleAttr.array as Float32Array;
    const i = pool.additivePool.slots.findIndex((s) => s.active);
    expect(ps[i * 4 + 2]).toBeCloseTo(1.62, 5);

    pool.setSpawnBaseHeight(4);
    pool.spawnSmoke(5, 5);
    pool.setSpawnBaseHeight(null);
    const smoke = pool.alphaPool.slots.find((s) => s.active && s.kind === 'smoke_plume');
    expect(smoke?.groundY).toBe(4);
    expect(resolveVfxBaseHeight({ at: null, override: null }, 0, 0)).toBe(0);
  });

  it('GPU のバウンドは床の標高（aPosScale.z）で判定する', () => {
    const pool = new CombatVfxPool(8);
    const shader = {
      uniforms: {},
      vertexShader: '#include <common>\n#include <begin_vertex>\n#include <uv_vertex>\n#include <project_vertex>',
      fragmentShader: '#include <common>\n#include <color_fragment>',
    };
    pool.additivePool.material.onBeforeCompile(
      shader as unknown as THREE.WebGLProgramParametersWithUniforms,
      {} as THREE.WebGLRenderer,
    );
    expect(shader.vertexShader).toContain('float floorY = aPosScale.z;');
    expect(shader.vertexShader).toContain('mvPosition.y + dy < floorY');
  });

  it('爆発の高さ（絶対標高）は地面からの相対にし、地面より下なら地面に揃える', () => {
    const pool = new CombatVfxPool(256);
    pool.setGroundHeightSource(() => 1.62);
    const evt = {
      eventId: 1,
      x: 0,
      y: 0,
      z: 0,
      radius: 4,
      explosionClass: 'EXPLODE_NORMAL' as const,
      attackerId: null,
    };
    pool.spawnExplosionSecondary(evt);
    const debris = pool.alphaPool.slots.find((s) => s.active && s.kind === 'debris');
    expect(debris?.groundY).toBeCloseTo(1.62, 5);
    expect(debris?.z).toBeCloseTo(0.4, 5);
  });

  it('描画器はワールドの地面標高を使い、タイヤ煙と車両由来の粒子は車両の高さから出す', () => {
    const world = makeWorld();
    const car = carOnRoad(world);
    const renderer = new SpriteStackRenderer('noon', 256, ALL_ON);
    renderer.sync(world, 1 / 60, 'none');
    const ground = world.getGroundElevationAt(car.x, car.y);
    expect(ground).toBeGreaterThan(1);

    car.skidding = true;
    car.hp = car.maxHp * 0.2;
    renderer.sync(world, 1 / 60, 'none');
    const origins = renderer.vehicleVisuals.smokeOrigins;
    expect(origins[1]).toBeCloseTo(car.z + RENDER_LAYERS.VFX.yOffset, 5);
    const smoke = renderer.vfxPool.alphaPool.slots.find((s) => s.active && s.kind === 'smoke_plume');
    expect(smoke?.groundY).toBeCloseTo(car.z, 5);
  });
});

describe('衝突の火花と耐久度に応じた演出（visual_update_daytime_tokyo_spec §8.4）', () => {
  it('衝突の火花は衝突の強さに応じた数で、向きの周りに散り、弱い衝突では出ない', () => {
    const pool = new CombatVfxPool(128);
    expect(pool.spawnImpactSparks(0, 0, 1, 0, 2)).toBe(0);
    const n = pool.spawnImpactSparks(0, 0, 1, 0, 20, 0x2563eb);
    expect(n).toBe(crashSparkCount(20));
    const sparks = pool.additivePool.slots.filter((s) => s.active && s.kind === 'spark');
    // 塗装片付きの火花 1 つを足す
    expect(sparks).toHaveLength(n + 1);
    expect(sparks.filter((s) => s.vx > 0).length).toBeGreaterThanOrEqual(n);
    expect(pool.alphaPool.hasActiveKind('debris')).toBe(true);
    const weak = new CombatVfxPool(128);
    weak.spawnImpactSparks(0, 0, 1, 0, 6);
    const strong = new CombatVfxPool(128);
    strong.spawnImpactSparks(0, 0, 1, 0, 25);
    /**
     * 加算プールの有効なスロットの数
     * @param p プール
     * @returns 数
     */
    const count = (p: CombatVfxPool) => p.additivePool.slots.filter((s) => s.active).length;
    expect(count(strong)).toBeGreaterThan(count(weak));
  });

  it('衝突の火花イベントは衝突の強さに応じた数を、車両の高さから出す', () => {
    const world = makeWorld();
    const renderer = new SpriteStackRenderer('noon', 256, ALL_ON);
    world.recentSparks.push({ x: 40, y: 40, vx: 3, vy: 0, kind: 'scrape_spark', impact: 18, z: 5 });
    renderer.sync(world, 1 / 60, 'none');
    const sparks = renderer.vfxPool.additivePool.slots.filter((s) => s.active && s.kind === 'spark');
    expect(sparks).toHaveLength(crashSparkCount(18));
    expect(sparks.every((s) => s.groundY === 5)).toBe(true);
  });

  it.each([
    ['無傷', 1, false, false, false],
    ['耐久度 30%（火花だけ）', 0.3, false, true, false],
    ['耐久度 20%（火花と煙）', 0.2, false, true, true],
  ] as const)('%s: タイヤ火花=%s・煙=%s', (_label, ratio, onFire, sparks, smoke) => {
    const world = makeWorld();
    const car = carOnRoad(world);
    car.hp = car.maxHp * ratio;
    car.onFire = onFire;
    const renderer = new SpriteStackRenderer('noon', 256, ALL_ON);
    for (let i = 0; i < 30; i++) renderer.sync(world, 1 / 60, 'none');
    expect(renderer.vfxPool.additivePool.hasActiveKind('spark')).toBe(sparks);
    expect(renderer.vfxPool.alphaPool.hasActiveKind('smoke_plume')).toBe(smoke);
  });

  it('炎上中は炎を出し、爆発後は火花も煙も出さない', () => {
    const world = makeWorld();
    const car = carOnRoad(world);
    car.hp = 0;
    car.onFire = true;
    const renderer = new SpriteStackRenderer('noon', 256, ALL_ON);
    for (let i = 0; i < 10; i++) renderer.sync(world, 1 / 60, 'none');
    expect(renderer.vfxPool.additivePool.hasActiveKind('fire_plume')).toBe(true);

    car.exploded = true;
    const after = new SpriteStackRenderer('noon', 256, ALL_ON);
    for (let i = 0; i < 10; i++) after.sync(world, 1 / 60, 'none');
    expect(after.vfxPool.additivePool.hasActiveKind('spark')).toBe(false);
    expect(after.vfxPool.additivePool.hasActiveKind('fire_plume')).toBe(false);
  });
});

describe('グレネード爆発のラグ対策（シェーダの再コンパイルを起こさない）', () => {
  it('小爆発を何度出してもライトの数が変わらない', () => {
    const vfx = new MolotovVfxManager();
    const scene = new THREE.Scene();
    scene.add(vfx.group);
    /**
     * シーン内のライトの数
     * @returns 数
     */
    const lights = (): number => {
      let n = 0;
      scene.traverse((o) => {
        if (o instanceof THREE.Light) n++;
      });
      return n;
    };
    const before = lights();
    vfx.spawnSmallExplosion({ x: 0, y: 0, groundZ: 0, radius: 3 });
    vfx.update(0.05);
    expect(lights()).toBe(before);
    vfx.update(10);
    expect(lights()).toBe(before);
    vfx.dispose();
  });
});
