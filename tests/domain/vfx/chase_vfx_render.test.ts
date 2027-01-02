import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { crashDebrisCount } from '../../../src/domain/vfx/collisionDebris';
import {
  SMOKE_DARK_SIDE,
  SMOKE_DISSOLVE_LIFE_SCALE,
  SMOKE_DISSOLVE_WIDTH,
  SMOKE_EDGE_FADE,
  SMOKE_NOISE_SIZE,
  SMOKE_NOISE_UV_SCALE,
} from '../../../src/domain/vfx/smokeShading';
import { SOOT_BY_STAGE, SOOT_DARKEN, SOOT_ON_FIRE_MIN } from '../../../src/domain/vfx/vehicleSoot';
import { SpriteStackRenderer } from '../../../src/game-app/engine/sprite/SpriteStackRenderer';
import { CombatVfxPool } from '../../../src/game-app/engine/vfx/CombatVfxPool';
import {
  getSmokeNoiseTexture,
  getSmokeShadingUniforms,
  SMOKE_SHADING_FRAGMENT_FUNCS,
} from '../../../src/game-app/engine/vfx/SmokeShading';
import { attachVehicleDentShader, type VehicleDentUniforms } from '../../../src/game-app/engine/vfx/VehicleDentVfx';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import {
  GRAPHICS_FEATURE_DEFAULTS,
  parseGfxOverrides,
  resolveGraphicsFeatures,
  toSpriteRendererOptions,
} from '../../../src/shared/GraphicsFeatures';
import { findOpenFlatArea } from '../../helpers/world/openArea';
import { createShibuyaTestWorld } from '../../helpers/world/testMapProject';

const NOOP_RENDERER = {} as THREE.WebGLRenderer;
const ALL_ON = { contactAo: true, smokeShading: true, vehicleSoot: true, collisionDebris: true };

/**
 * マテリアルの onBeforeCompile を、差し込み先の include だけを持つシェーダに適用する
 * @param mat マテリアル
 * @returns 適用後のシェーダ
 */
function compileStub(mat: THREE.Material): {
  uniforms: Record<string, unknown>;
  vertexShader: string;
  fragmentShader: string;
} {
  const shader = {
    uniforms: {} as Record<string, unknown>,
    vertexShader: '#include <common>\n#include <begin_vertex>\n#include <uv_vertex>\n#include <project_vertex>',
    fragmentShader: '#include <common>\n#include <map_fragment>\n#include <color_fragment>',
  };
  mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, NOOP_RENDERER);
  return shader;
}

/**
 * セダンの積層アセットを読み込み済みにした描画器と、セダン 2 台のワールド
 * @param options 描画機能の指定
 * @returns 描画器・ワールド・車両・i 番目の車両の凹みシェーダの uniform
 */
function sedanScene(options: ConstructorParameters<typeof SpriteStackRenderer>[2]): {
  renderer: SpriteStackRenderer;
  world: WorldState;
  car: ReturnType<WorldState['spawnVehicle']>;
  uniformsOf: (index: number) => VehicleDentUniforms;
  materialOf: (index: number) => THREE.Material;
} {
  const renderer = new SpriteStackRenderer('noon', 256, options);
  const assets = renderer.assets as unknown as {
    ready: boolean;
    meta: unknown;
    textures: Map<string, THREE.Texture>;
  };
  assets.meta = {
    assets: { 'vehicles/taxi': { path: 'p', category: 'vehicle', sliceW: 20, sliceH: 44, sliceCount: 15 } },
  };
  assets.textures.set('vehicles/taxi', new THREE.DataTexture(new Uint8Array(4), 1, 1));
  assets.ready = true;
  const world = createShibuyaTestWorld({ targetValue: 0, timeLimitSec: 0 });
  world.vehicles.clear();
  const car = world.spawnVehicle('taxi', 80, 80, 0);
  world.spawnVehicle('taxi', 120, 80, 0);
  renderer.sync(world, 1 / 60, 'none');
  /**
   * i 番目の車両の積層マテリアル
   * @param index 車両の順番
   * @returns マテリアル
   */
  const materialOf = (index: number): THREE.Material => {
    const groups = renderer.group.children.filter((c) => c.userData.stackMesh);
    return (groups[index].userData.stackMesh as THREE.Mesh).material as THREE.Material;
  };
  /**
   * i 番目の車両の凹みシェーダの uniform
   * @param index 車両の順番
   * @returns uniform
   */
  const uniformsOf = (index: number): VehicleDentUniforms =>
    materialOf(index).userData.dentUniforms as VehicleDentUniforms;
  return { renderer, world, car, uniformsOf, materialOf };
}

/**
 * 煙の板の印（aGpuExtra.w）を持つ有効なスロットの数
 * @param pool プール
 * @param flag 印（1 = 炎柱、2 = 煙）
 * @returns スロットの数
 */
function countGpuKind(pool: CombatVfxPool, flag: number): number {
  const ex = pool.alphaPool.gpuExtraAttr.array as Float32Array;
  let n = 0;
  pool.alphaPool.slots.forEach((s, i) => {
    if (s.active && ex[i * 4 + 3] === flag) n++;
  });
  return n;
}

/**
 * 指定の種類の有効なスロットの数
 * @param pool プール
 * @param kind VFX 種別
 * @returns スロットの数
 */
function countKind(pool: CombatVfxPool, kind: string): number {
  return pool.alphaPool.slots.filter((s) => s.active && s.kind === kind).length;
}

describe('Phase 6 の描画機能フラグ（visual_update_daytime_tokyo_spec §12）', () => {
  it.each([
    ['low', false, true, true],
    ['medium', true, true, true],
    ['high', true, true, true],
  ] as const)('%s: 煙=%s・煤=%s・破片=%s', (quality, smoke, soot, debris) => {
    const f = GRAPHICS_FEATURE_DEFAULTS[quality];
    expect([f.smokeShading, f.vehicleSoot, f.collisionDebris]).toEqual([smoke, soot, debris]);
  });

  it('?gfx= で切り替えられ、描画器へ渡す指定に写る', () => {
    const f = resolveGraphicsFeatures('high', parseGfxOverrides('?gfx=smokeShading:off,vehicleSoot:off'));
    expect(toSpriteRendererOptions(f)).toEqual({
      contactAo: true,
      smokeShading: false,
      vehicleSoot: false,
      collisionDebris: true,
    });
  });
});

describe('煙のシェーダ部品（visual_update_daytime_tokyo_spec §8.1）', () => {
  it('ノイズテクスチャは 64×64・LINEAR・REPEAT で 1 枚を共有し、uniform も共有する', () => {
    const tex = getSmokeNoiseTexture();
    expect(tex.image.width).toBe(SMOKE_NOISE_SIZE);
    expect(tex.wrapS).toBe(THREE.RepeatWrapping);
    expect(tex.wrapT).toBe(THREE.RepeatWrapping);
    expect(tex.magFilter).toBe(THREE.LinearFilter);
    expect(getSmokeNoiseTexture()).toBe(tex);
    expect(getSmokeShadingUniforms()).toBe(getSmokeShadingUniforms());
    expect(getSmokeShadingUniforms().uSmokeSunDir.value.length()).toBeCloseTo(1, 6);
  });

  it('式の定数がドメインと一致し、ノイズを 1 回だけ読む', () => {
    const src = SMOKE_SHADING_FRAGMENT_FUNCS;
    for (const v of [
      SMOKE_DISSOLVE_LIFE_SCALE,
      SMOKE_DISSOLVE_WIDTH,
      SMOKE_DARK_SIDE,
      SMOKE_EDGE_FADE,
      SMOKE_NOISE_UV_SCALE,
    ]) {
      expect(src).toContain(String(v));
    }
    expect(src.match(/texture2D/g)).toHaveLength(1);
  });
});

describe('爆発・炎上の煙（CombatVfxPool。visual_update_daytime_tokyo_spec §8.1）', () => {
  it('煙と炎柱に板の印を付ける（煙 = 2、炎柱 = 1）', () => {
    const pool = new CombatVfxPool(64);
    pool.spawnSmoke(10, 10, true);
    expect(countGpuKind(pool, 2)).toBe(1);
    pool.spawnVehicleFire(10, 10, 0, 0, false);
    expect(countGpuKind(pool, 2)).toBe(1);
  });

  it('有効にするとアルファ合成プールだけに SMOKE_SHADING を定義し、無効に戻せる', () => {
    const pool = new CombatVfxPool(64);
    const alpha = pool.alphaPool.material;
    const version = alpha.version;
    pool.setSmokeShading(true);
    expect(alpha.defines).toHaveProperty('SMOKE_SHADING');
    expect(alpha.version).toBeGreaterThan(version);
    expect(pool.additivePool.material.defines ?? {}).not.toHaveProperty('SMOKE_SHADING');
    const again = alpha.version;
    pool.setSmokeShading(true);
    expect(alpha.version).toBe(again);
    pool.setSmokeShading(false);
    expect(alpha.defines).not.toHaveProperty('SMOKE_SHADING');
  });

  it('シェーダへ溶解と光を SMOKE_SHADING の中だけに差し込み、共有の uniform を渡す', () => {
    const pool = new CombatVfxPool(64);
    const shader = compileStub(pool.alphaPool.material);
    expect(shader.uniforms.uSmokeNoise).toBe(getSmokeShadingUniforms().uSmokeNoise);
    expect(shader.vertexShader).toContain('#ifdef SMOKE_SHADING');
    expect(shader.vertexShader).toContain('vSmokeQ');
    expect(shader.fragmentShader).toContain('smokeShadeAlpha(vSmokeQ, vSmokeSeed, vGpuT)');
    expect(shader.fragmentShader).toContain('smokeShadeLight(');
    // 炎柱の縦長の判定は煙の印（2）を含めない
    expect(shader.vertexShader).toContain('abs(aGpuExtra.w - 1.0) < 0.5');
  });
});

describe('衝突時の破片（CombatVfxPool。visual_update_daytime_tokyo_spec §8.3）', () => {
  it('破片は衝突の強さに応じた数を車体色で出し、弱い衝突では出さない', () => {
    const pool = new CombatVfxPool(64);
    expect(pool.spawnCrashDebris(5, 5, 1, 0, 2, 0xff0000)).toBe(0);
    expect(countKind(pool, 'debris')).toBe(0);
    const n = pool.spawnCrashDebris(5, 5, 1, 0, 14, 0x2563eb);
    expect(n).toBe(crashDebrisCount(14));
    const debris = pool.alphaPool.slots.filter((s) => s.active && s.kind === 'debris');
    expect(debris).toHaveLength(n);
    for (const d of debris) {
      expect(d.colorHex).toBe(0x2563eb);
      expect(d.vx).toBeGreaterThan(0);
      expect(d.gravity).toBeGreaterThan(0);
    }
  });
});

describe('SpriteStackRenderer の Phase 6 配線', () => {
  it('煙の指定でタイヤ煙と爆発煙の両方に SMOKE_SHADING を定義する（省略時は従来どおり）', () => {
    const on = new SpriteStackRenderer('noon', 256, ALL_ON);
    const tire = on.vehicleVisuals.smokeMat;
    expect(tire.defines).toHaveProperty('SMOKE_SHADING');
    expect(tire.uniforms.uSmokeNoise).toBe(getSmokeShadingUniforms().uSmokeNoise);
    expect(tire.fragmentShader).toContain('smokeShadeAlpha(vSmokeQ, vSmokeSeed, vSmokeLife)');
    expect(on.vfxPool.alphaPool.material.defines).toHaveProperty('SMOKE_SHADING');

    const off = new SpriteStackRenderer('noon', 256);
    const tireOff = off.vehicleVisuals.smokeMat;
    expect(tireOff.defines).not.toHaveProperty('SMOKE_SHADING');
    expect(off.vfxPool.alphaPool.material.defines ?? {}).not.toHaveProperty('SMOKE_SHADING');
  });

  it.each([
    ['車両同士の衝突', 'crash_debris', 12, true, true],
    ['建物との強い擦過', 'scrape_spark', 12, true, true],
    ['弾の火花', 'bullet_spark', undefined, false, true],
  ] as const)('%s: 破片=%s', (_label, kind, impact, debris, spark) => {
    const world = createShibuyaTestWorld({ targetValue: 0, timeLimitSec: 0 });
    const renderer = new SpriteStackRenderer('noon', 256, ALL_ON);
    world.recentSparks.push({ x: 40, y: 40, vx: 3, vy: 0, paintHex: 0x16a34a, kind, impact });
    renderer.sync(world, 1 / 60, 'none');
    const pieces = renderer.vfxPool.alphaPool.slots.filter((s) => s.active && s.kind === 'debris');
    const crash = pieces.filter((s) => s.ttl > 0.5);
    expect(crash.length > 0).toBe(debris);
    expect(renderer.vfxPool.additivePool.hasActiveKind('spark')).toBe(spark);
  });

  it('破片の指定が無ければ衝突の破片を出さない（衝突の火花は出す）', () => {
    const world = createShibuyaTestWorld({ targetValue: 0, timeLimitSec: 0 });
    const renderer = new SpriteStackRenderer('noon', 256);
    world.recentSparks.push({ x: 40, y: 40, vx: 3, vy: 0, paintHex: 0x16a34a, kind: 'crash_debris', impact: 20 });
    renderer.sync(world, 1 / 60, 'none');
    // 衝突の破片（寿命 0.75 秒）は出さない。塗装片（短命）は火花に付く
    const crash = renderer.vfxPool.alphaPool.slots.filter((s) => s.active && s.kind === 'debris' && s.ttl > 0.5);
    expect(crash).toHaveLength(0);
    expect(renderer.vfxPool.additivePool.hasActiveKind('spark')).toBe(true);
  });
});

describe('車両の煤・焦げ（visual_update_daytime_tokyo_spec §8.2）', () => {
  it('凹みと同じ差し込みに入れ、煤ありの 1 種類だけプログラムを分ける', () => {
    const plain = new THREE.MeshLambertMaterial({ map: new THREE.DataTexture(new Uint8Array(4), 1, 1) });
    attachVehicleDentShader(plain);
    const sooty = new THREE.MeshLambertMaterial({ map: new THREE.DataTexture(new Uint8Array(4), 1, 1) });
    const uniforms = attachVehicleDentShader(sooty, { soot: true });
    expect(plain.customProgramCacheKey()).toBe('vehicle-dent');
    expect(sooty.customProgramCacheKey()).toBe('vehicle-dent-soot');
    expect(compileStub(plain).fragmentShader).not.toContain('uSoot');
    const shader = compileStub(sooty);
    expect(shader.uniforms.uSoot).toBe(uniforms.uSoot);
    expect(shader.uniforms.uSootNoise).toEqual({ value: getSmokeNoiseTexture() });
    expect(shader.fragmentShader).toContain('if (uSoot > 0.0)');
    expect(shader.fragmentShader).toContain(SOOT_DARKEN.toFixed(4));
    // 凹みの後（テクスチャを読んだ後）に煤を掛ける
    expect(shader.fragmentShader.indexOf('uSoot > 0.0')).toBeGreaterThan(shader.fragmentShader.indexOf('dentScratch'));
  });

  it('損傷段階と炎上状態から煤の量を uniform へ書き、車両ごとに模様をずらす', () => {
    const { renderer, world, car, uniformsOf, materialOf } = sedanScene(ALL_ON);
    const u = uniformsOf(0);
    expect(materialOf(0).customProgramCacheKey()).toBe('vehicle-dent-soot');
    expect(u.uSoot.value).toBe(0);

    car.hp = car.maxHp * 0.3;
    renderer.sync(world, 1 / 60, 'none');
    expect(u.uSoot.value).toBe(SOOT_BY_STAGE[2]);
    car.onFire = true;
    renderer.sync(world, 1 / 60, 'none');
    expect(u.uSoot.value).toBe(SOOT_ON_FIRE_MIN);
    expect(u.uSootSeed.value.equals(uniformsOf(1).uSootSeed.value)).toBe(false);
  });

  it('煤の指定が無ければ煤なしのプログラムで、量は 0 のまま', () => {
    const { renderer, world, car, uniformsOf, materialOf } = sedanScene({});
    car.hp = car.maxHp * 0.1;
    car.onFire = true;
    renderer.sync(world, 1 / 60, 'none');
    expect(uniformsOf(0).uSoot.value).toBe(0);
    expect(materialOf(0).customProgramCacheKey()).toBe('vehicle-dent');
  });
});

describe('車両同士の衝突の破片イベント（visual_update_daytime_tokyo_spec §8.3）', () => {
  it('強い衝突で両車の車体色の破片イベントを 1 つずつ出し、同期される火花イベントに載せる', () => {
    const world = createShibuyaTestWorld({ targetValue: 0, timeLimitSec: 0 });
    const spot = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 1 });
    expect(spot).not.toBeNull();
    const truck = world.spawnVehicle('ev_delivery_truck', (spot?.x ?? 0) - 1.25, spot?.y ?? 0, 0);
    const compact = world.spawnVehicle('compact', (spot?.x ?? 0) + 1.25, spot?.y ?? 0, Math.PI);
    truck.vx = 18;
    compact.vx = -18;
    world.step(1 / 60);
    const crash = world.recentSparks.filter((s) => s.kind === 'crash_debris');
    expect(crash).toHaveLength(2);
    for (const c of crash) {
      expect(c.impact).toBeGreaterThan(20);
      expect(c.paintHex).toBeDefined();
    }
    // A（トラック）は −法線側（後ろ）、B は +法線側（前）へ散る
    const [a, b] = crash;
    expect(a.vx).toBeLessThan(b.vx);
  });
});
