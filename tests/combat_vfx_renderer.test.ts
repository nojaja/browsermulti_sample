// @vitest-environment happy-dom
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CombatVfxPool } from '../src/game-app/engine/vfx/CombatVfxPool';
import { DynamicLightPool } from '../src/game-app/engine/lighting/DynamicLightPool';
import { buildLightningBolt } from '../src/game-app/engine/vfx/LightningBolt';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { WorldState } from '../src/game-app/game/WorldState';
import { generateCityMap, TileType } from '../src/map/MapData';

describe('仕様 第4章: ゼロGC VFXプール・電撃アーク・動的ライトプール', () => {
  it('4.1 CombatVfxPool は Additive と Alpha の 2 つの InstancedMesh (各2048枠) のみで構成される', () => {
    const pool = new CombatVfxPool(2048);
    expect(pool.additiveMesh).toBeInstanceOf(THREE.InstancedMesh);
    expect(pool.alphaMesh).toBeInstanceOf(THREE.InstancedMesh);
    expect(pool.additiveMesh.count).toBe(2048);
    expect(pool.alphaMesh.count).toBe(2048);
    expect((pool.additiveMesh.material as THREE.Material).blending).toBe(THREE.AdditiveBlending);
    expect((pool.alphaMesh.material as THREE.Material).blending).toBe(THREE.NormalBlending);

    // 属性 aPosScale, aRotAlpha, aUvRect が設定されていること
    expect(pool.additiveMesh.geometry.getAttribute('aPosScale')).toBeDefined();
    expect(pool.additiveMesh.geometry.getAttribute('aRotAlpha')).toBeDefined();
    expect(pool.additiveMesh.geometry.getAttribute('aUvRect')).toBeDefined();
  });

  it('4.1 爆発タイムライン (EXPLODE_NORMAL vs EXPLODE_NO_RING) に従い多層パーティクルをスケジュールする', () => {
    const pool = new CombatVfxPool(2048);
    pool.spawnExplosion({
      eventId: 1,
      x: 50,
      y: 50,
      z: 0,
      radius: 11,
      explosionClass: 'EXPLODE_NORMAL',
      attackerId: null,
    });
    pool.update(0.016);
    expect(pool.getActiveCount('additive')).toBeGreaterThan(0);
    expect(pool.getActiveCount('alpha')).toBeGreaterThan(0);

    // EXPLODE_NO_RING は衝撃波リングを生成しない
    const poolNoRing = new CombatVfxPool(2048);
    poolNoRing.spawnExplosion({
      eventId: 2,
      x: 50,
      y: 50,
      z: 0,
      radius: 7,
      explosionClass: 'EXPLODE_NO_RING',
      attackerId: null,
    });
    poolNoRing.update(0.016);
    expect(poolNoRing.hasActiveKind('blast_ring')).toBe(false);
    expect(pool.hasActiveKind('blast_ring')).toBe(true);
  });

  it('4.2 buildLightningBolt は両端固定・中間変位のリボン頂点列を生成する', () => {
    const pts = Array.from({ length: 9 }, () => ({ x: 0, y: 0, z: 0 }));
    buildLightningBolt({ x: 10, y: 20, z: 0.5 }, { x: 20, y: 20, z: 0.5 }, 8, 0.28, pts);
    expect(pts[0].x).toBeCloseTo(10);
    expect(pts[0].y).toBeCloseTo(20);
    expect(pts[8].x).toBeCloseTo(20);
    expect(pts[8].y).toBeCloseTo(20);
    // 中間点は x が線形補間付近で、z が +0.25 オフセットされていること
    expect(pts[4].x).toBeCloseTo(15, 1);
    expect(pts[4].z).toBeCloseTo(0.75, 2);
  });

  it('4.3 DynamicLightPool は最大16灯を重要度・カメラ距離でソートし、指数減衰と壁遮蔽を行う', () => {
    const lightPool = new DynamicLightPool(16);
    // 20個のマズルフラッシュを追加し、さらに爆発ライトを追加
    for (let i = 0; i < 20; i++) {
      lightPool.spawnLight({ x: i * 2, y: 0, z: 0.5, kind: 'muzzle', ttl: 0.1 });
    }
    lightPool.spawnLight({ x: 100, y: 100, z: 0.3, kind: 'explosion', ttl: 0.5 });

    lightPool.update(0.016, 10, 0);
    const active = lightPool.getSortedActiveLights(10, 0);
    expect(active.length).toBeLessThanOrEqual(16);
    // 爆発ライトは最重要度なので距離が遠くても先頭に来ること
    expect(active[0].kind).toBe('explosion');
    // 指数減衰 I(t) = 2.5 * e^(-t / 0.14)
    expect(active[0].intensity).toBeCloseTo(2.5 * Math.exp(-0.016 / 0.14), 1);

    // 2D 壁遮蔽: 間に BUILDING がある目標点への照射強度は 0 になること
    const map = generateCityMap('shibuya');
    let bx = -1;
    let by = -1;
    for (let ty = 1; ty < map.height - 1; ty++) {
      for (let tx = 1; tx < map.width - 1; tx++) {
        if (
          map.tiles[ty * map.width + tx] === TileType.BUILDING &&
          map.tiles[ty * map.width + (tx - 1)] !== TileType.BUILDING &&
          map.tiles[ty * map.width + (tx + 1)] !== TileType.BUILDING
        ) {
          bx = tx;
          by = ty;
          break;
        }
      }
      if (bx >= 0) break;
    }
    const leftX = (bx - 0.5) * map.tileSize;
    const rightX = (bx + 1.5) * map.tileSize;
    const wy = (by + 0.5) * map.tileSize;

    const p2 = new DynamicLightPool(16);
    p2.spawnLight({ x: leftX, y: wy, z: 0.3, kind: 'explosion', ttl: 0.5 });
    expect(p2.computeVisibleIntensityAt(0, map, rightX, wy)).toBe(0);
    expect(p2.computeVisibleIntensityAt(0, map, leftX, wy)).toBeGreaterThan(0);
  });

  it('4.1 SpriteStackRenderer は爆発時にゼロGCプール・動的ライト・焦げ跡を同期する', () => {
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
    world.triggerExplosionEvent(p1.x + 5, p1.y, 'EXPLODE_NORMAL', 100, p1.id);

    renderer.sync(world, 1 / 60, p1.id);
    expect(renderer.vfxPool.getActiveCount('additive')).toBeGreaterThan(0);
    expect(renderer.lightPool.getSortedActiveLights(p1.x, p1.y).length).toBeGreaterThan(0);
    expect(renderer.decals.totalAdded).toBeGreaterThan(0);
  });

  it('4.1 CombatVfxPool はアトラス設定・8フレームUVアニメーション・車両炎上多層エフェクトを生成する', () => {
    const pool = new CombatVfxPool(2048);
    const atlasTex = new THREE.DataTexture(new Uint8Array(256 * 128 * 4), 256, 128);
    pool.setAtlasTexture(atlasTex);
    expect((pool.additiveMesh.material as THREE.MeshBasicMaterial).map).toBe(atlasTex);
    expect((pool.alphaMesh.material as THREE.MeshBasicMaterial).map).toBe(atlasTex);

    pool.spawnVehicleFire(10, 20, 8, 0, true);
    pool.update(0.016);
    expect(pool.hasActiveKind('fire_plume')).toBe(true);
    expect(pool.hasActiveKind('fire_puff')).toBe(true);
    expect(pool.hasActiveKind('smoke_plume')).toBe(true);

    // 初期フレームの UV 矩形を記録し、時間経過でフレームが進行することを確認
    const uvAttr = pool.additiveMesh.geometry.getAttribute('aUvRect') as THREE.InstancedBufferAttribute;
    const uvArr = uvAttr.array as Float32Array;
    const plumeSlotIdx = pool.additivePool.slots.findIndex((s) => s.active && s.kind === 'fire_plume');
    expect(plumeSlotIdx).toBeGreaterThanOrEqual(0);
    const firstFrameU = uvArr[plumeSlotIdx * 4];
    // 1/8 = 0.125 幅であること
    expect(uvArr[2]).toBeCloseTo(1 / 8, 3);
    expect(uvArr[3]).toBeCloseTo(1 / 4, 3);

    // 2倍派手化: 車両炎上の炎柱・コア炎のスケールが大型化されていること
    const psAttr = pool.additiveMesh.geometry.getAttribute('aPosScale') as THREE.InstancedBufferAttribute;
    const psArr = psAttr.array as Float32Array;
    let maxScale = 0;
    for (let i = 0; i < 16; i++) {
      if (psArr[i * 4 + 3] > maxScale) maxScale = psArr[i * 4 + 3];
    }
    expect(maxScale).toBeGreaterThanOrEqual(1.8);

    pool.update(0.2);
    // 時間経過後にいずれかのスロットで UV オフセットが初期フレームと異なること
    let changed = false;
    for (let i = 0; i < 16; i++) {
      if (uvArr[i * 4] !== firstFrameU && uvArr[i * 4 + 2] > 0) {
        changed = true;
        break;
      }
    }
    expect(changed).toBe(true);
  });

  it('3.1/4.1 SpriteStackRenderer は Stage 4 炎上中の車両を黒焦げ化せず、多層炎上と動的ライトを同期する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const renderer = new SpriteStackRenderer('dusk', 512);
    const normalTex = new THREE.DataTexture(new Uint8Array(22 * 15 * 40 * 4), 22 * 15, 40);
    const burnedTex = new THREE.DataTexture(new Uint8Array(22 * 15 * 40 * 4), 22 * 15, 40);
    const assetsAny = renderer.assets as unknown as {
      ready: boolean;
      meta: {
        assets: Record<string, { path: string; category: string; sliceW: number; sliceH: number; sliceCount: number }>;
      };
      textures: Map<string, THREE.Texture>;
    };
    assetsAny.meta = {
      assets: {
        'vehicles/sedan': {
          path: 'assets/vehicles/sedan_slices.png',
          category: 'vehicle',
          sliceW: 22,
          sliceH: 40,
          sliceCount: 15,
        },
      },
    };
    assetsAny.textures.set('vehicles/sedan', normalTex);
    assetsAny.textures.set('vehicles/sedan_burned', burnedTex);
    assetsAny.ready = true;

    const car = world.spawnVehicle('sedan', 80, 80, 0);
    car.hp = 0;
    car.isBurning = true;
    car.exploded = false;

    renderer.sync(world, 1 / 60);

    expect(renderer.vfxPool.hasActiveKind('fire_plume')).toBe(true);
    expect(renderer.lightPool.getSortedActiveLights(80, 80).some((l) => l.kind === 'fire')).toBe(true);

    // 炎上猶予中は黒焦げテクスチャへ切り替えず、不自然な球体 damageMarker も表示しない
    const vehicleGroup = renderer.group.children.find(
      (c) => c instanceof THREE.Group && c.userData.damageMarker !== undefined,
    ) as THREE.Group | undefined;
    expect(vehicleGroup).toBeDefined();
    expect(vehicleGroup!.userData.damageState).not.toBe('burned');
    expect((vehicleGroup!.userData.damageMarker as THREE.Mesh).visible).toBe(false);
  });

  it('2.1/4.1 SpriteStackRenderer は火炎瓶等の FireZone にも多層炎上VFX (fire_plume) と動的ライトを反映する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const renderer = new SpriteStackRenderer('dusk', 512);
    world.fireZones.push({
      id: 'fz-1',
      x: 70,
      y: 70,
      z: 0,
      radius: 1.8,
      ttl: 4.0,
      maxTtl: 4.0,
      ownerId: 'p1',
      isWallFire: false,
    });

    renderer.sync(world, 1 / 60);

    expect(renderer.vfxPool.hasActiveKind('fire_plume')).toBe(true);
    expect(renderer.vfxPool.hasActiveKind('fire_puff')).toBe(true);
    expect(renderer.lightPool.getSortedActiveLights(70, 70).some((l) => l.kind === 'fire')).toBe(true);
  });

  it('1.1/1.2 爆発クラス(EXPLODE_SMALL / EXPLODE_NORMAL / EXPLODE_LARGE)に応じて多層火球数がスケールすること', () => {
    /**
     * 指定クラスの爆発を生成し、アクティブな fireball 数を計測する。
     * @param explosionClass 爆発クラス
     * @param radius 爆風半径
     * @returns アクティブな fireball 数
     */
    const countFireballs = (explosionClass: 'EXPLODE_SMALL' | 'EXPLODE_NORMAL' | 'EXPLODE_LARGE', radius: number) => {
      const pool = new CombatVfxPool(2048);
      pool.spawnExplosion({
        eventId: 1,
        x: 50,
        y: 50,
        z: 0,
        radius,
        explosionClass,
        attackerId: null,
      });
      pool.update(0.2);
      return pool.additivePool.slots.filter((s) => s.active && s.kind === 'fireball').length;
    };

    const smallCount = countFireballs('EXPLODE_SMALL', 6);
    const normalCount = countFireballs('EXPLODE_NORMAL', 11);
    const largeCount = countFireballs('EXPLODE_LARGE', 18);

    expect(normalCount).toBeGreaterThan(smallCount);
    expect(largeCount).toBeGreaterThan(normalCount);
    expect(normalCount).toBeGreaterThanOrEqual(9);
  });

  it('2.1 手榴弾・ロケット弾の爆発半径(4.5〜5.0m)でも2倍派手な爆発エフェクト(火球・衝撃波)が生成されること', () => {
    const pool = new CombatVfxPool(2048);
    pool.spawnExplosion({
      eventId: 10,
      x: 40,
      y: 40,
      z: 0,
      radius: 4.5,
      explosionClass: 'EXPLODE_NORMAL',
      attackerId: 'p1',
    });
    pool.update(0.15);

    expect(pool.hasActiveKind('blast_ring')).toBe(true);
    expect(pool.hasActiveKind('fireball')).toBe(true);
    const psArr = pool.additiveMesh.geometry.getAttribute('aPosScale').array as Float32Array;
    let maxScale = 0;
    for (let i = 0; i < 64; i++) {
      if (psArr[i * 4 + 3] > maxScale) maxScale = psArr[i * 4 + 3];
    }
    expect(maxScale).toBeGreaterThanOrEqual(11.0);
  });
});
