import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { type DynamicLightKind, DynamicLightPool } from '../../../../src/game-app/engine/lighting/DynamicLightPool';
import {
  computeWalkCycleRate,
  getVehicleSkidSize,
  hideIfOutOfRenderRange,
  isOutOfRenderRange,
  scaledDisplaySize,
  StackGeometryCache,
} from '../../../../src/game-app/engine/sprite/RendererTypes';
import { viewsToSlices } from '../../../../src/game-app/engine/sprite/SpriteSlicer';
import type { SpriteStackAssets, SpriteStackMetaEntry } from '../../../../src/game-app/engine/sprite/SpriteStackAssets';
import { createSpriteStackGeometry } from '../../../../src/game-app/engine/sprite/SpriteStackMesh';
import type { VehicleCategory } from '../../../../src/game-app/game/constants';
import type { CityMapData } from '../../../../src/map/MapData';
import { countDispose } from '../../../helpers/rendering/engineRenderFixture';

describe('スプライトスタックの形', () => {
  it('各スライスを 4 頂点の水平な板にし、画像の下端を前・右端を左へ向ける', () => {
    const geo = createSpriteStackGeometry({
      sliceW: 1,
      sliceH: 1,
      sliceCount: 2,
      widthMeters: 2,
      lengthMeters: 6,
      heightMeters: 4,
      yBase: 1,
    });
    /**
     * 1 スライスの頂点
     * @param y 高さ
     * @returns 頂点の座標
     */
    const slice = (y: number) => [-3, y, 1, -3, y, -1, 3, y, 1, 3, y, -1];
    expect([...geo.getAttribute('position').array]).toEqual([...slice(1), ...slice(3)]);
    expect([...geo.getAttribute('normal').array]).toEqual(Array.from({ length: 8 }, () => [0, 1, 0]).flat());
    const e = 0.00025;
    const uv = [e, 1, 0.5 - e, 1, e, 0, 0.5 - e, 0, 0.5 + e, 1, 1 - e, 1, 0.5 + e, 0, 1 - e, 0];
    for (const [i, v] of [...geo.getAttribute('uv').array].entries()) expect(v).toBeCloseTo(uv[i], 6);
    expect([...(geo.index?.array ?? [])]).toEqual([0, 2, 1, 1, 2, 3, 4, 6, 5, 5, 6, 7]);
    expect(geo.boundingSphere?.radius).toBeCloseTo(Math.hypot(3, 1, 1), 6);
  });

  it('1 スライスだけなら基準の高さに 1 枚置く', () => {
    const geo = createSpriteStackGeometry({
      sliceW: 1,
      sliceH: 1,
      sliceCount: 1,
      widthMeters: 2,
      lengthMeters: 2,
      heightMeters: 5,
    });
    expect(geo.getAttribute('position').getY(0)).toBe(0);
    expect(geo.getAttribute('position').count).toBe(4);
  });

  it('4 面図は 3 方向すべてで占有された所だけを残し、足りない行は空とみなす', () => {
    const slices = viewsToSlices({
      width: 2,
      depth: 3,
      height: 3,
      top: [
        [true, false],
        [true, true],
      ],
      front: [
        [true, true],
        [false, true],
      ],
      side: [
        [true, true, true],
        [false, true, true],
      ],
    });
    expect(slices).toEqual([
      [
        [true, false],
        [true, true],
        [false, false],
      ],
      [
        [false, false],
        [false, true],
        [false, false],
      ],
      [
        [false, false],
        [false, false],
        [false, false],
      ],
    ]);
  });
});

describe('描画の共通処理', () => {
  const META: SpriteStackMetaEntry = { path: 'a.png', category: 'item', sliceW: 10, sliceH: 20, sliceCount: 5 };

  it('タイヤ痕の太さは車種の指定に従い、未知の車種は中型にする', () => {
    expect(getVehicleSkidSize('compact')).toBe('small');
    expect(getVehicleSkidSize('unknown' as VehicleCategory)).toBe('medium');
  });

  it('歩行アニメの速さは 5.5〜8.5Hz の間で速度に比例する', () => {
    expect(computeWalkCycleRate(0)).toBe(5.5);
    expect(computeWalkCycleRate(6)).toBeCloseTo(6.9, 10);
    expect(computeWalkCycleRate(100)).toBe(8.5);
  });

  it('1px あたりの長さから幅・全長・高さを決める', () => {
    expect(scaledDisplaySize(META, 0.5)).toEqual({ widthMeters: 5, lengthMeters: 10, heightMeters: 2.5 });
  });

  it('縦横どちらかが 160m を超えたら範囲外にし、影も隠す', () => {
    expect(isOutOfRenderRange(260, 100, 100, 100, true)).toBe(false);
    expect(isOutOfRenderRange(100, -60, 100, 100, true)).toBe(false);
    expect(isOutOfRenderRange(260.1, 100, 100, 100, true)).toBe(true);
    expect(isOutOfRenderRange(100, 260.1, 100, 100, true)).toBe(true);
    expect(isOutOfRenderRange(999, 999, 100, 100, false)).toBe(false);
    const mesh = new THREE.Object3D();
    const shadow = new THREE.Object3D();
    expect(hideIfOutOfRenderRange(999, 0, 0, 0, true, undefined, shadow)).toBe(false);
    expect(hideIfOutOfRenderRange(1, 0, 0, 0, true, mesh, shadow)).toBe(false);
    expect([mesh.visible, shadow.visible]).toEqual([true, true]);
    expect(hideIfOutOfRenderRange(999, 0, 0, 0, true, mesh, shadow)).toBe(true);
    expect([mesh.visible, shadow.visible]).toEqual([false, false]);
  });

  it('同じ絵・同じ寸法の形は使い回し、寸法か絵が違えば作り直す。破棄すると次は新しく作る', () => {
    const metas: Record<string, SpriteStackMetaEntry> = { a: META, b: META };
    const getMeta = vi.fn((k: string) => metas[k]);
    const cache = new StackGeometryCache({ getMeta } as unknown as SpriteStackAssets);
    const size = { widthMeters: 1, lengthMeters: 2, heightMeters: 3 };
    const first = cache.getOrCreate('a', size);
    if (!first) throw new Error('形が無い');
    expect(cache.getOrCreate('a', { ...size }, 0)).toBe(first);
    const others = [
      cache.getOrCreate('b', size),
      cache.getOrCreate('a', { ...size, widthMeters: 9 }),
      cache.getOrCreate('a', { ...size, lengthMeters: 9 }),
      cache.getOrCreate('a', { ...size, heightMeters: 9 }),
      cache.getOrCreate('a', size, 9),
    ];
    expect(new Set([first, ...others]).size).toBe(6);
    expect(cache.getOrCreate('none', size)).toBeNull();
    const disposed = countDispose(first);
    cache.dispose();
    expect(disposed()).toBe(1);
    expect(cache.getOrCreate('a', size)).not.toBe(first);
  });
});

describe('動的な光', () => {
  const MAP = { buildings: [] } as unknown as CityMapData;

  /**
   * 光を 1 つ足す
   * @param pool プール
   * @param kind 種類
   * @param ttl 寿命
   * @param x X
   * @param y Y
   */
  function spawn(pool: DynamicLightPool, kind: DynamicLightKind, ttl: number, x = 0, y = 0): void {
    pool.spawnLight({ x, y, z: 1, kind, ttl, intensity: 2 });
  }

  it('炎と電撃は直線で弱まり、爆発と発砲は指数で弱まる。寿命ちょうどで消える', () => {
    const pool = new DynamicLightPool();
    for (const kind of ['explosion', 'fire', 'electro', 'muzzle'] as const) spawn(pool, kind, 0.4);
    pool.update(0.1, 0, 0);
    const byKind = new Map(pool.getSortedActiveLights(0, 0).map((l) => [l.kind, l.intensity]));
    expect(byKind.get('explosion')).toBeCloseTo(2 * Math.exp(-0.1 / 0.14), 10);
    expect(byKind.get('fire')).toBeCloseTo(1.5, 10);
    expect(byKind.get('electro')).toBeCloseTo(1.5, 10);
    expect(byKind.get('muzzle')).toBeCloseTo(2 * Math.exp(-0.1 / 0.18), 10);
    pool.update(0.3, 0, 0);
    expect(pool.getSortedActiveLights(0, 0)).toEqual([]);
  });

  it('カメラが原点から離れていても、種類の優先度・近い順に並べて上限まで返す', () => {
    const pool = new DynamicLightPool(3);
    spawn(pool, 'fire', 9, 100, 230);
    spawn(pool, 'fire', 9, 120, 200);
    spawn(pool, 'muzzle', 9, 100, 200);
    spawn(pool, 'fire', 9, 90, 200);
    spawn(pool, 'explosion', 9, 500, 500);
    /**
     * 並び
     * @returns 種類と位置
     */
    const order = () => pool.getSortedActiveLights(100, 200).map((l) => `${l.kind}${l.x}`);
    expect(order()).toEqual(['explosion500', 'fire90', 'fire120']);
    pool.update(0.01, 100, 200);
    expect(pool.computeVisibleIntensityAt(0, MAP, 500, 500)).toBeCloseTo(2 * Math.exp(-0.01 / 0.14), 10);
    expect(pool.computeVisibleIntensityAt(3, MAP, 0, 0)).toBe(0);
    expect(order()).toEqual(['explosion500', 'fire90', 'fire120']);
  });

  it('上限ちょうどなら並べ替えずに置く', () => {
    const pool = new DynamicLightPool(2);
    spawn(pool, 'fire', 1);
    spawn(pool, 'explosion', 1);
    pool.update(0.5, 0, 0);
    expect(pool.computeVisibleIntensityAt(0, MAP, 0, 0)).toBeCloseTo(1, 10);
  });
});
