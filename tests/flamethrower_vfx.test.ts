import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FlamethrowerVfx } from '../src/game-app/engine/vfx/FlamethrowerVfx';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { WorldState } from '../src/game-app/game/WorldState';

describe('GTA2風 火炎放射器 連続リボンVFX (FlamethrowerVfx)', () => {
  it('連続リボン Mesh・AdditiveBlending・ShaderMaterial・PointLight が正しく初期化される', () => {
    const vfx = new FlamethrowerVfx(256);
    expect(vfx.mesh).toBeInstanceOf(THREE.Mesh);
    expect(vfx.mesh.frustumCulled).toBe(false);

    const mat = vfx.mesh.material as THREE.ShaderMaterial;
    expect(mat).toBeInstanceOf(THREE.ShaderMaterial);
    expect(mat.transparent).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(mat.blending).toBe(THREE.AdditiveBlending);

    expect(vfx.mesh.geometry.getAttribute('position')).toBeDefined();
    expect(vfx.mesh.geometry.getAttribute('uv')).toBeDefined();
    expect(vfx.mesh.geometry.getAttribute('aLife')).toBeDefined();
    expect(vfx.mesh.geometry.getAttribute('aSeed')).toBeDefined();
    expect(vfx.mesh.geometry.drawRange.count).toBe(0);

    expect(vfx.light).toBeInstanceOf(THREE.PointLight);
    expect(vfx.light.intensity).toBe(0);
    expect(vfx.getActiveParticleCount()).toBe(0);

    vfx.dispose();
  });

  it('連続放射で1本の途切れないリボンを構築し、旋回で滑らかなC字／U字カーブを描き、停止で切り離されて消滅する', () => {
    const vfx = new FlamethrowerVfx(512);
    const origin = new THREE.Vector3(0, 0.65, 0);
    const dir = new THREE.Vector3();

    // 1. 0 rad -> PI rad (180度) まで旋回しながら連続放射し、1本のU字リボンを形成
    const steps = 18;
    for (let i = 0; i < steps; i++) {
      const angle = (i / (steps - 1)) * Math.PI;
      dir.set(Math.cos(angle), 0, Math.sin(angle));
      vfx.emit(origin, dir, 1 / 60, 'p1');
      vfx.update(1 / 60);
    }

    const activeNodes = vfx.getActiveParticleCount();
    expect(activeNodes).toBeGreaterThanOrEqual(steps);
    // リボンとして三角形インデックスが生成されていること（(nodes - 1) * 6 以上）
    expect(vfx.mesh.geometry.drawRange.count).toBeGreaterThanOrEqual((steps - 1) * 6);
    expect(vfx.light.intensity).toBeGreaterThan(0);

    // 頂点座標が +X (初期方向) と -X (旋回後方向) および +Z (中間方向) に広がっていること
    const posAttr = vfx.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const vertCount = activeNodes * 2;
    let maxX = -Infinity;
    let minX = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < vertCount; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      if (vx > maxX) maxX = vx;
      if (vx < minX) minX = vx;
      if (vz > maxZ) maxZ = vz;
    }
    expect(maxX).toBeGreaterThan(1.0);
    expect(minX).toBeLessThan(-0.3);
    expect(maxZ).toBeGreaterThan(1.0);

    // 2. 射撃停止後は新しいストリームに切り離され、寿命満了で消滅する
    vfx.endStream('p1');
    for (let i = 0; i < 60; i++) {
      vfx.update(0.02);
    }
    expect(vfx.getActiveParticleCount()).toBe(0);
    expect(vfx.mesh.geometry.drawRange.count).toBe(0);
    expect(vfx.light.intensity).toBeLessThan(0.01);

    vfx.dispose();
  });

  it('壁衝突判定により壁の手前で先端ノードが急減速して滞留する', () => {
    const vfx = new FlamethrowerVfx(256);
    const origin = new THREE.Vector3(0, 0.65, 0);
    const dir = new THREE.Vector3(1, 0, 0);
    const wallX = 2.0;

    for (let i = 0; i < 20; i++) {
      vfx.emit(origin, dir, 1 / 60, 'p1');
      vfx.update(1 / 60, (wx) => wx >= wallX);
    }

    const posAttr = vfx.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const vertCount = vfx.getActiveParticleCount() * 2;
    let maxObservedX = -Infinity;
    for (let i = 0; i < vertCount; i++) {
      const vx = posAttr.getX(i);
      if (vx > maxObservedX) maxObservedX = vx;
    }
    // 壁に当たって急減速するため、リボンの半幅(endHalfWidth)以上に壁を突き抜けないこと
    expect(maxObservedX).toBeLessThan(wallX + vfx.endHalfWidth);
    expect(maxObservedX).toBeGreaterThan(1.5);

    vfx.dispose();
  });

  it('SpriteStackRenderer.sync が火炎放射器発砲時に FlamethrowerVfx リボンを駆動し球体弾丸を描画しない', () => {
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
    p1.weapons = [{ id: 'flamethrower', ammo: 40 }];
    p1.activeWeaponIndex = 0;
    p1.angle = 0;

    world.recentShots.push({
      playerId: p1.id,
      weaponId: 'flamethrower',
      x: p1.x,
      y: p1.y,
      angle: p1.angle,
      isSilenced: false,
    });
    world.projectiles.push({
      id: 'prj-flame-1',
      ownerId: p1.id,
      weaponId: 'flamethrower',
      x: p1.x + 1.5,
      y: p1.y,
      vx: 16,
      vy: 0,
      ttl: 0.4,
      damage: 8,
      explosionRadius: 0,
    });

    renderer.sync(world, 1 / 60, p1.id);
    renderer.sync(world, 1 / 60, p1.id);
    expect(renderer.flamethrowerVfx.getActiveParticleCount()).toBeGreaterThanOrEqual(2);
    expect(renderer.flamethrowerVfx.mesh.geometry.drawRange.count).toBeGreaterThan(0);

    const projectileGroup = (renderer as unknown as { projectileGroup: THREE.Group }).projectileGroup;
    expect(projectileGroup.children).toHaveLength(0);
  });
});

describe('火炎リボンのシェーダは WebGL2 (GLSL ES 3.0) でコンパイルできる', () => {
  it('GLSL ES 3.0 の予約語 (smooth / flat / sample 等) を変数名に使わない', () => {
    const mat = new FlamethrowerVfx(8).mesh.material as THREE.ShaderMaterial;
    for (const src of [mat.vertexShader, mat.fragmentShader]) {
      expect(src).not.toMatch(/\b(?:float|vec[234])\s+(?:smooth|flat|sample|centroid|patch|input|output)\b/);
    }
  });
});
