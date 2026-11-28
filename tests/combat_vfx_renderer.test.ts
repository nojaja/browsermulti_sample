import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { CombatVfxPool } from '../src/engine/CombatVfxPool';
import { buildLightningBolt } from '../src/engine/LightningBolt';
import { DynamicLightPool } from '../src/engine/DynamicLightPool';
import { generateCityMap, TileType } from '../src/map/MapData';
import { SpriteStackRenderer } from '../src/engine/SpriteStackRenderer';
import { WorldState } from '../src/game/WorldState';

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
});
