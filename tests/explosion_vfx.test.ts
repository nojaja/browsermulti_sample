// @vitest-environment happy-dom
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { ExplosionVFX, ExplosionVfxManager } from '../src/game-app/engine/vfx/ExplosionVfx';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { WEAPONS } from '../src/game-app/game/constants';
import { WorldState } from '../src/game-app/game/WorldState';
import { TileType } from '../src/map/MapData';
import { gedge, gnode, makeRoadGraphWorld } from './helpers/roadGraphWorld';

describe('プロシージャルGLSL爆発VFX (ExplosionVFX / ExplosionVfxManager)', () => {
  it('テクスチャを使用せず ShaderMaterial と AdditiveBlending で構成される', () => {
    const vfx = new ExplosionVFX(new THREE.Vector3(10, 0.25, 20), {
      explosionClass: 'EXPLODE_NORMAL',
      radius: 10,
    });

    expect(vfx.hasShockwave).toBe(true);
    expect(vfx.fireballCount).toBe(10);
    expect(vfx.sparkCount).toBe(56);

    const meshes = vfx.group.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh);
    // 照り返し(1) + 中心閃光(1) + 二重衝撃波(2) + 火球(10) = 14枚
    expect(meshes).toHaveLength(14);
    for (const mesh of meshes) {
      const mat = mesh.material as THREE.ShaderMaterial;
      expect(mat).toBeInstanceOf(THREE.ShaderMaterial);
      expect(mat.blending).toBe(THREE.AdditiveBlending);
      expect(mat.depthWrite).toBe(false);
    }

    const points = vfx.group.children.find((c): c is THREE.Points => c instanceof THREE.Points);
    expect(points).toBeDefined();
    expect(points!.geometry.getAttribute('aVelocity')).toBeDefined();
    expect(points!.geometry.getAttribute('aSize')).toBeDefined();
    expect(points!.geometry.getAttribute('aLife')).toBeDefined();
    expect((points!.material as THREE.ShaderMaterial).blending).toBe(THREE.AdditiveBlending);

    vfx.dispose();
  });

  it('EXPLODE_NO_RING では衝撃波リングを生成せず、クラスに応じて火球と火花数がスケールする', () => {
    const small = new ExplosionVFX(new THREE.Vector3(0, 0, 0), { explosionClass: 'EXPLODE_SMALL', radius: 5 });
    const large = new ExplosionVFX(new THREE.Vector3(0, 0, 0), { explosionClass: 'EXPLODE_LARGE', radius: 18 });
    const noRing = new ExplosionVFX(new THREE.Vector3(0, 0, 0), { explosionClass: 'EXPLODE_NO_RING', radius: 7 });

    expect(noRing.hasShockwave).toBe(false);
    expect(noRing.group.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh)).toHaveLength(10); // 照り返し1 + 閃光1 + 火球8
    expect(large.fireballCount).toBeGreaterThan(small.fireballCount);
    expect(large.sparkCount).toBeGreaterThan(small.sparkCount);

    small.dispose();
    large.dispose();
    noRing.dispose();
  });

  it('update(dt) は再生中に true、duration 経過後に false を返し、Manager が自動 dispose する', () => {
    const manager = new ExplosionVfxManager();
    const vfx = manager.spawn({
      eventId: 1,
      x: 30,
      y: 40,
      z: 0,
      radius: 10,
      explosionClass: 'EXPLODE_NORMAL',
      attackerId: null,
    });
    const disposeSpy = vi.spyOn(vfx, 'dispose');

    expect(manager.activeCount).toBe(1);
    expect(manager.group.children).toHaveLength(1);

    // 進行中（0.5秒）
    manager.update(0.5);
    expect(manager.activeCount).toBe(1);
    expect(disposeSpy).not.toHaveBeenCalled();

    // 終了後（合計 1.2秒 > duration 1.05秒）
    manager.update(0.7);
    expect(manager.activeCount).toBe(0);
    expect(manager.group.children).toHaveLength(0);
    expect(disposeSpy).toHaveBeenCalledTimes(1);

    manager.dispose();
  });

  it('warmUp 実行時はコンパイル用のダミー爆発VFXがグループに追加され、完了後は非表示で保持される(プログラム解放による再コンパイル防止)', () => {
    const manager = new ExplosionVfxManager();
    const spawned = manager.spawn({
      eventId: 99,
      x: 0,
      y: 0,
      z: 0,
      radius: 5,
      explosionClass: 'EXPLODE_NORMAL',
      attackerId: null,
    });
    const sharedGeo = (spawned.group.children.find((c) => c instanceof THREE.Mesh) as THREE.Mesh).geometry;
    manager.update(2.0);

    const disposeSpy = vi.spyOn(ExplosionVFX.prototype, 'dispose');
    let childrenDuringCompile = 0;
    let warmUpGeo: THREE.BufferGeometry | undefined;
    manager.warmUp(() => {
      childrenDuringCompile = manager.group.children.length;
      const dummyMesh = manager.group.children[0]?.children.find((c) => c instanceof THREE.Mesh) as
        | THREE.Mesh
        | undefined;
      warmUpGeo = dummyMesh?.geometry;
    });
    expect(childrenDuringCompile).toBe(1);
    expect(warmUpGeo).toBe(sharedGeo);
    expect(disposeSpy).not.toHaveBeenCalled();
    expect(manager.group.children).toHaveLength(1);
    expect(manager.group.children[0]?.visible).toBe(false);
    expect(manager.activeCount).toBe(0);
    manager.warmUp(() => {});
    expect(manager.group.children).toHaveLength(1);
    disposeSpy.mockRestore();
    manager.dispose();
  });

  it('SpriteStackRenderer.sync で爆発イベント発生時にプロシージャル爆発VFXと二次煙・破片を両方同期する', () => {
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
    world.triggerExplosionEvent(p1.x + 6, p1.y, 'EXPLODE_LARGE', 120, p1.id);

    renderer.sync(world, 1 / 60, p1.id);

    expect(renderer.explosionVfx.activeCount).toBe(1);
    expect(renderer.vfxPool.getActiveCount('alpha')).toBeGreaterThan(0);
    expect(renderer.vfxPool.getActiveCount('additive')).toBeGreaterThan(0);

    renderer.explosionVfx.dispose();
  });
});

describe('ロケットランチャー命中時の爆発処理', () => {
  /**
   * ロケット弾命中テスト用のワールドを生成する。
   * @returns テスト用 WorldState
   */
  const createRocketWorld = () =>
    new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });

  it('他プレイヤーに高速ロケット弾が命中するとすり抜けず爆発イベントが発生する', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
      edges: [gedge('ab', 'A', 'B')],
    });
    const attacker = world.addPlayer('p1', 'Shooter', false);
    attacker.x = 150;
    attacker.y = 200;
    const target = world.addPlayer('p2', 'Target', false);
    target.x = attacker.x + 6;
    target.y = attacker.y;
    target.invulnTimer = 0;

    world.projectiles.push({
      id: 'prj-rocket-p',
      ownerId: attacker.id,
      weaponId: 'rocket',
      x: attacker.x + 4.9,
      y: attacker.y,
      vx: 28,
      vy: 0,
      ttl: 1.5,
      damage: WEAPONS.rocket.damage,
      explosionRadius: WEAPONS.rocket.explosionRadius,
    });

    // dt=0.05 (1.4m 移動) でも線分スウィープにより確実に命中・爆発すること
    world.combat.updateProjectiles(0.05);

    expect(world.projectiles).toHaveLength(0);
    expect(world.recentExplosions).toHaveLength(1);
    expect(world.recentExplosions[0].x).toBeCloseTo(target.x, 1);
    expect(target.hp).toBeLessThan(100);
  });

  it('歩行者NPCに高速ロケット弾が命中するとすり抜けず爆発イベントが発生する', () => {
    const world = createRocketWorld();
    const attacker = world.addPlayer('p1', 'Shooter', false);
    const ped = world.npcManager.spawnPedestrian('civilian', attacker.x + 6, attacker.y);
    expect(ped).not.toBeNull();

    world.projectiles.push({
      id: 'prj-rocket-npc',
      ownerId: attacker.id,
      weaponId: 'rocket',
      x: attacker.x + 4.9,
      y: attacker.y,
      vx: 28,
      vy: 0,
      ttl: 1.5,
      damage: WEAPONS.rocket.damage,
      explosionRadius: WEAPONS.rocket.explosionRadius,
    });

    world.combat.updateProjectiles(0.05);

    expect(world.projectiles).toHaveLength(0);
    expect(world.recentExplosions).toHaveLength(1);
    expect(world.recentExplosions[0].x).toBeCloseTo(ped!.x, 1);
    expect(ped!.hp).toBe(0);
    expect(ped!.pendingExplosionKill).not.toBeNull();
    for (let i = 0; i < 180; i++) {
      world.step(1 / 60);
    }
    expect(ped!.alive).toBe(false);
  });

  it('建物タイルにロケット弾が衝突すると爆発イベントと壁面火災が発生する', () => {
    const world = createRocketWorld();
    const map = world.map;
    let buildingTx = -1;
    let buildingTy = -1;
    for (let ty = 1; ty < map.height - 1; ty++) {
      for (let tx = 1; tx < map.width - 1; tx++) {
        const idx = ty * map.width + tx;
        if (map.tiles[idx] === TileType.BUILDING && map.tiles[idx - 1] !== TileType.BUILDING) {
          buildingTx = tx;
          buildingTy = ty;
          break;
        }
      }
      if (buildingTx >= 0) break;
    }
    expect(buildingTx).toBeGreaterThan(0);

    const wallLeftEdge = buildingTx * map.tileSize;
    const centerY = (buildingTy + 0.5) * map.tileSize;
    world.projectiles.push({
      id: 'prj-rocket-wall',
      ownerId: 'p1',
      weaponId: 'rocket',
      x: wallLeftEdge - 0.8,
      y: centerY,
      vx: 28,
      vy: 0,
      ttl: 1.5,
      damage: WEAPONS.rocket.damage,
      explosionRadius: WEAPONS.rocket.explosionRadius,
    });

    world.combat.updateProjectiles(0.05);

    expect(world.projectiles).toHaveLength(0);
    expect(world.recentExplosions).toHaveLength(1);
    expect(world.fireZones.length).toBeGreaterThanOrEqual(1);
  });
});
