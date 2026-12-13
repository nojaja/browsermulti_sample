import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DynamicLightPool } from '../src/game-app/engine/lighting/DynamicLightPool';
import { MuzzleVfxManager } from '../src/game-app/engine/vfx/MuzzleVfx';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { WorldState } from '../src/game-app/game/WorldState';
import { InputAction } from '../src/game-app/input/InputManager';

describe('GTA2風プロシージャル発砲VFX (MuzzleVfxManager / PointLight / Tracer)', () => {
  it('ピストルとマシンガンで異なるマズルフラッシュ種別(uWeaponType)が設定され短時間で減衰消滅する', () => {
    const vfx = new MuzzleVfxManager();

    vfx.spawnMuzzleFlash({ x: 10, y: 20, z: 0.65, angle: 0, weaponKind: 'pistol' });
    expect(vfx.activeFlashCount).toBe(1);

    vfx.spawnMuzzleFlash({ x: 12, y: 20, z: 0.65, angle: Math.PI / 2, weaponKind: 'machinegun' });
    expect(vfx.activeFlashCount).toBe(2);

    const visibleMeshes = vfx.group.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh && c.visible);
    const flashMats = visibleMeshes
      .map((m) => m.material)
      .filter(
        (mat): mat is THREE.ShaderMaterial => mat instanceof THREE.ShaderMaterial && 'uWeaponType' in mat.uniforms,
      );

    expect(flashMats.some((m) => m.uniforms.uWeaponType.value === 0.0)).toBe(true);
    expect(flashMats.some((m) => m.uniforms.uWeaponType.value === 1.0)).toBe(true);

    // 0.06秒経過で両方のフラッシュが消滅すること
    vfx.update(0.06);
    expect(vfx.activeFlashCount).toBe(0);

    vfx.dispose();
  });

  it('syncTracers は飛翔中の弾丸を進行方向に向けて表示し、弾丸が消えると非表示にする', () => {
    const vfx = new MuzzleVfxManager();
    vfx.syncTracers([
      { x: 5, y: 6, z: 0.7, vx: 45, vy: 0 },
      { x: 8, y: 9, z: 0.7, vx: 0, vy: 45 },
    ]);
    expect(vfx.activeTracerCount).toBe(2);

    vfx.syncTracers([]);
    expect(vfx.activeTracerCount).toBe(0);
    vfx.dispose();
  });

  it('DynamicLightPool の muzzle ライトはオレンジ色で指数的に急減衰する', () => {
    const pool = new DynamicLightPool(16);
    pool.spawnLight({ x: 0, y: 0, z: 0.7, kind: 'muzzle', ttl: 0.06, intensity: 2.0 });
    pool.update(0.03, 0, 0);
    const active = pool.getSortedActiveLights(0, 0);
    expect(active).toHaveLength(1);
    expect(active[0].colorHex).toBe(0xff8822);
    // 線形減衰(1.0)よりも急峻に減衰していること
    expect(active[0].intensity).toBeLessThan(1.0);
  });

  it('SpriteStackRenderer はピストル・SMG発射時にプロシージャルフラッシュ・トレーサー・PointLightを同期する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const renderer = new SpriteStackRenderer('night', 512);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.weapons.push({ id: 'smg', ammo: 50 });
    p1.activeWeaponIndex = p1.weapons.length - 1;
    p1.angle = 0;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    renderer.sync(world, 1 / 60, 'p1');

    expect(renderer.muzzleVfx.activeFlashCount).toBeGreaterThanOrEqual(1);
    expect(renderer.muzzleVfx.activeTracerCount).toBeGreaterThanOrEqual(1);

    const litPointLights = renderer.group.children.filter(
      (c): c is THREE.PointLight => c instanceof THREE.PointLight && c.intensity > 0,
    );
    expect(litPointLights.length).toBeGreaterThanOrEqual(1);
    expect(litPointLights[0].color.getHex()).toBe(0xff8822);
  });

  it('2丁ピストル (dual_pistol) は左右2つのピストル型マズルフラッシュと2発のトレーサーを同期する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const renderer = new SpriteStackRenderer('night', 512);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.weapons.push({ id: 'dual_pistol', ammo: 40 });
    p1.activeWeaponIndex = p1.weapons.length - 1;
    p1.angle = 0;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    renderer.sync(world, 1 / 60, 'p1');

    expect(renderer.muzzleVfx.activeFlashCount).toBe(2);
    expect(renderer.muzzleVfx.activeTracerCount).toBe(2);
  });

  it('サイレントピストル (isSilenced: true) でも通常ピストルと同じ輝度のフラッシュとPointLightを同期する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const renderer = new SpriteStackRenderer('night', 512);
    const p1 = world.addPlayer('p1', 'Alice', false);
    world.recentShots.push({
      playerId: 'p1',
      weaponId: 'pistol',
      x: p1.x,
      y: p1.y,
      angle: 0,
      isSilenced: true,
    });

    renderer.sync(world, 1 / 60, 'p1');

    expect(renderer.muzzleVfx.activeFlashCount).toBe(1);
    const flashMats = renderer.muzzleVfx.group.children
      .filter((c): c is THREE.Mesh => c instanceof THREE.Mesh && c.visible)
      .map((m) => m.material)
      .filter((mat): mat is THREE.ShaderMaterial => mat instanceof THREE.ShaderMaterial && 'uAlpha' in mat.uniforms);
    expect(flashMats[0].uniforms.uAlpha.value).toBeGreaterThan(0.5);

    const litPointLights = renderer.group.children.filter(
      (c): c is THREE.PointLight => c instanceof THREE.PointLight && c.intensity >= 1.0,
    );
    expect(litPointLights.length).toBeGreaterThanOrEqual(1);
  });
});
