import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { RocketTrailVfx } from '../src/game-app/engine/vfx/RocketTrailVfx';
import { WorldState } from '../src/game-app/game/WorldState';

describe('GTA2風ロケット噴射VFX (RocketTrailVfx)', () => {
  it('Premultiplied Alpha の InstancedMesh とプロシージャル属性が正しく初期化される', () => {
    const vfx = new RocketTrailVfx(120, 4);
    expect(vfx.particleMesh).toBeInstanceOf(THREE.InstancedMesh);
    expect(vfx.particleMesh.count).toBe(120);
    expect(vfx.particleMesh.frustumCulled).toBe(false);

    const mat = vfx.particleMesh.material as THREE.ShaderMaterial;
    expect(mat.transparent).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(mat.blending).toBe(THREE.CustomBlending);
    expect(mat.blendEquation).toBe(THREE.AddEquation);
    expect(mat.blendSrc).toBe(THREE.OneFactor);
    expect(mat.blendDst).toBe(THREE.OneMinusSrcAlphaFactor);

    expect(vfx.particleMesh.geometry.getAttribute('aAge')).toBeDefined();
    expect(vfx.particleMesh.geometry.getAttribute('aSeed')).toBeDefined();

    expect(vfx.getActiveRocketCount()).toBe(0);
    expect(vfx.getActiveParticleCount()).toBe(0);
    vfx.dispose();
  });

  it('ロケット同期時に弾頭姿勢・PointLight・高密度補間トレイルが生成され、寿命後に消滅する', () => {
    const vfx = new RocketTrailVfx(160, 4);

    // 1フレーム目: (10, 20) 付近に +X 方向へ飛翔開始
    vfx.syncRockets([{ id: 'r1', x: 10, y: 20, z: 0.9, vx: 28, vy: 0 }], 1 / 60);
    expect(vfx.getActiveRocketCount()).toBe(1);
    expect(vfx.getActiveParticleCount()).toBe(1);

    // 2フレーム目: 1.0m 移動させると距離補間により高密度に複数スポーンされる
    vfx.syncRockets([{ id: 'r1', x: 11, y: 20, z: 0.9, vx: 28, vy: 0 }], 1 / 60);
    expect(vfx.getActiveParticleCount()).toBeGreaterThanOrEqual(5);

    // グループ内にアクティブな PointLight が存在し点灯していること
    const lights: THREE.PointLight[] = [];
    vfx.group.traverse((obj) => {
      if (obj instanceof THREE.PointLight) lights.push(obj);
    });
    expect(lights).toHaveLength(4);
    expect(lights[0].intensity).toBeGreaterThan(0);
    expect(lights[0].position.y).toBeCloseTo(0.9 + 0.8);
    expect(lights[1].intensity).toBe(0);

    // ロケット消滅時はスロットが非表示・消灯されること
    vfx.syncRockets([], 1 / 60);
    expect(vfx.getActiveRocketCount()).toBe(0);
    expect(lights[0].intensity).toBe(0);

    // 十分な時間経過で全トレイルパーティクルが寿命満了になること
    for (let i = 0; i < 40; i++) {
      vfx.update(0.02);
    }
    expect(vfx.getActiveParticleCount()).toBe(0);
    vfx.dispose();
  });

  it('SpriteStackRenderer.sync がロケット弾を RocketTrailVfx へ同期する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const renderer = new SpriteStackRenderer('dusk', 512);
    const p1 = world.addPlayer('p1', 'Alice', false);
    world.projectiles.push({
      id: 'prj-rocket-1',
      ownerId: p1.id,
      weaponId: 'rocket',
      x: p1.x + 2,
      y: p1.y,
      vx: 28,
      vy: 0,
      ttl: 1.5,
      damage: 120,
      explosionRadius: 5.0,
    });

    renderer.sync(world, 1 / 60, p1.id);
    expect(renderer.rocketTrailVfx.getActiveRocketCount()).toBe(1);
    expect(renderer.rocketTrailVfx.getActiveParticleCount()).toBeGreaterThan(0);

    world.projectiles.length = 0;
    renderer.sync(world, 1 / 60, p1.id);
    expect(renderer.rocketTrailVfx.getActiveRocketCount()).toBe(0);
  });

  it('発射前後でシーン内の可視 PointLight 数が変化せずシェーダー再コンパイルを起こさない', () => {
    const vfx = new RocketTrailVfx(64, 4);
    /**
     * グループ配下の可視 PointLight 数を再帰的に数える
     * @param obj 走査対象オブジェクト
     * @param parentVisible 親階層が可視かどうか
     * @returns 可視 PointLight 数
     */
    const countVisiblePointLights = (obj: THREE.Object3D = vfx.group, parentVisible = true): number => {
      const vis = parentVisible && obj.visible;
      let count = vis && obj instanceof THREE.PointLight ? 1 : 0;
      for (const child of obj.children) count += countVisiblePointLights(child, vis);
      return count;
    };

    const initialLights = countVisiblePointLights();
    expect(initialLights).toBeGreaterThan(0);

    vfx.syncRockets([{ id: 'r1', x: 10, y: 20, z: 1, vx: 20, vy: 0 }], 0.016);
    expect(countVisiblePointLights()).toBe(initialLights);

    vfx.syncRockets([], 0.016);
    expect(countVisiblePointLights()).toBe(initialLights);
    vfx.dispose();
  });
});
