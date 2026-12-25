import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { STAND_SIGN_COLORS } from '../src/domain/placement/streetDressing';
import { createKnockableProp } from '../src/domain/props/knockableProps';
import { SEARCHLIGHT_BEAM_HEIGHT, SEARCHLIGHT_RADIUS, searchlightOffset } from '../src/domain/vfx/nightLights';
import { FreeCameraOverride } from '../src/game-app/engine/camera/FreeCameraOverride';
import { type DynamicLightKind, DynamicLightPool } from '../src/game-app/engine/lighting/DynamicLightPool';
import { SearchlightRenderer } from '../src/game-app/engine/lighting/SearchlightRenderer';
import {
  computeWalkCycleRate,
  getVehicleSkidSize,
  hideIfOutOfRenderRange,
  isOutOfRenderRange,
  scaledDisplaySize,
  StackGeometryCache,
} from '../src/game-app/engine/sprite/RendererTypes';
import { viewsToSlices } from '../src/game-app/engine/sprite/SpriteSlicer';
import type { SpriteStackAssets, SpriteStackMetaEntry } from '../src/game-app/engine/sprite/SpriteStackAssets';
import { createSpriteStackGeometry } from '../src/game-app/engine/sprite/SpriteStackMesh';
import { KnockablePropRenderer } from '../src/game-app/engine/world/KnockablePropRenderer';
import type { VehicleCategory } from '../src/game-app/game/constants';
import type { CityMapData } from '../src/map/MapData';

/**
 * 破棄された回数を数える
 * @param target 破棄を知らせるもの
 * @param target.addEventListener 登録
 * @returns 回数を返す関数
 */
function countDispose(target: { addEventListener(type: 'dispose', fn: () => void): void }): () => number {
  let n = 0;
  target.addEventListener('dispose', () => n++);
  return () => n;
}

describe('サーチライトの描画', () => {
  it('円板は中心ほど明るく、縁の 18% で消える丸い光', () => {
    const r = new SearchlightRenderer();
    const { data, width } = ((r.disc.material as THREE.MeshBasicMaterial).map as THREE.DataTexture).image as {
      data: Uint8Array;
      width: number;
    };
    for (const [px, py] of [
      [32, 32],
      [48, 32],
      [16, 32],
      [32, 50],
      [32, 10],
      [60, 32],
      [32, 61],
      [2, 32],
      [0, 0],
      [63, 63],
      [55, 50],
    ]) {
      const d = Math.hypot(((px + 0.5) / width) * 2 - 1, ((py + 0.5) / width) * 2 - 1);
      const edge = d >= 1 ? 0 : Math.min(1, (1 - d) / 0.18);
      expect(data[(py * width + px) * 4 + 3]).toBe(Math.round(edge * (1 - 0.25 * d) * 255));
    }
    r.dispose();
  });

  it('円板は水平、光の柱は両端の開いた筒で、霧や画面外の判定で消えない', () => {
    const r = new SearchlightRenderer();
    expect(r.group.visible).toBe(false);
    expect(r.group.name).toBe('policeSearchlight');
    const normal = r.disc.geometry.getAttribute('normal');
    expect(normal.getY(0)).toBeCloseTo(1, 6);
    expect(r.disc.scale.toArray()).toEqual([SEARCHLIGHT_RADIUS * 2, 1, SEARCHLIGHT_RADIUS * 2]);
    expect((r.beam.geometry as THREE.CylinderGeometry).parameters.openEnded).toBe(true);
    for (const m of [r.disc, r.beam]) {
      expect(m.frustumCulled).toBe(false);
      expect(m.material).toMatchObject({ transparent: true, fog: false });
    }
    r.dispose();
  });

  it('光の柱の下端を円板に合わせ、灯りの強さに比例した濃さにする。出さない間は動かさない', () => {
    const r = new SearchlightRenderer();
    r.update(10, 100, 200, 3, 4, 0.5);
    const o = searchlightOffset(10, { x: 0, y: 0 });
    expect(r.disc.position.toArray()).toEqual([100 + o.x, 3.1, 200 + o.y]);
    expect(r.beam.position.y).toBeCloseTo(3.1 + SEARCHLIGHT_BEAM_HEIGHT / 2, 6);
    expect((r.disc.material as THREE.Material).opacity).toBeCloseTo(0.275, 6);
    expect((r.beam.material as THREE.Material).opacity).toBeCloseTo(0.06, 6);
    r.update(10, 0, 0, 0, 0, 1);
    expect(r.disc.position.x).toBe(100 + o.x);
  });

  it('破棄で形・材質・減衰のテクスチャを解放する', () => {
    const r = new SearchlightRenderer();
    const map = (r.disc.material as THREE.MeshBasicMaterial).map as THREE.Texture;
    const counts = [
      r.disc.geometry,
      r.beam.geometry,
      r.disc.material as THREE.Material,
      r.beam.material as THREE.Material,
      map,
    ].map((t) => countDispose(t));
    r.dispose();
    expect(counts.map((c) => c())).toEqual([1, 1, 1, 1, 1]);
  });
});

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

describe('フリーカメラ', () => {
  const HOME_TILT = Math.atan(0.65);

  it('ON の間だけ状態を返し、ON にし直すと向きを戻して押したままのキーを忘れる', () => {
    const cam = new FreeCameraOverride();
    expect(cam.isActive()).toBe(false);
    expect(cam.toggle(10, 20)).toBe(true);
    expect(cam.isActive()).toBe(true);
    cam.pointerDown(0, 0, 0);
    cam.pointerMove(40, -8);
    expect(cam.getOrbit().yawRad).toBeCloseTo((12 * Math.PI) / 180, 10);
    expect(cam.getOrbit().tiltRad).toBeCloseTo(HOME_TILT + (2 * Math.PI) / 180, 10);
    cam.handleKey('KeyD', true);
    expect(cam.toggle(99, 99)).toBe(false);
    cam.update(1);
    expect(cam.getCenter()).toEqual({ x: 10, y: 20 });
    cam.toggle(30, 40);
    expect(cam.getOrbit()).toEqual({ yawRad: 0, tiltRad: HOME_TILT });
    cam.pointerMove(100, 100);
    expect(cam.getOrbit().yawRad).toBe(0);
    expect(cam.getCenter()).toEqual({ x: 30, y: 40 });
  });

  it('OFF の間はキー・ホイール・ドラッグを受け付けず、注視点も変えない', () => {
    const cam = new FreeCameraOverride();
    const height = cam.getHeight();
    expect(cam.handleKey('KeyD', true)).toBe(false);
    cam.handleWheel(1);
    cam.pointerDown(0, 0, 0);
    cam.pointerMove(50, 50);
    cam.update(1);
    expect(cam.getHeight()).toBe(height);
    expect(cam.getOrbit().yawRad).toBe(0);
    expect(cam.getCenter()).toEqual({ x: 0, y: 0 });
    // OFF の間に始めたドラッグは、ON にしても続かない
    cam.toggle(0, 0);
    cam.pointerMove(50, 50);
    expect(cam.getOrbit().yawRad).toBe(0);
    cam.handleWheel(1);
    expect(cam.getHeight()).toBeGreaterThan(height);
  });

  it('リセットで OFF にし、押したキーとドラッグを捨てる', () => {
    const cam = new FreeCameraOverride();
    cam.toggle(0, 0);
    cam.handleKey('KeyD', true);
    cam.reset();
    expect(cam.isActive()).toBe(false);
    cam.update(1);
    expect(cam.getCenter()).toEqual({ x: 0, y: 0 });
  });

  it.each([
    ['ArrowUp', 0, -240],
    ['KeyW', 0, -240],
    ['ArrowDown', 0, 240],
    ['KeyS', 0, 240],
    ['ArrowLeft', -240, 0],
    ['KeyA', -240, 0],
    ['ArrowRight', 240, 0],
    ['KeyD', 240, 0],
  ])('%s は 1 秒で (%s, %s) m 動かし、離すと止まる', (code, x, y) => {
    const cam = new FreeCameraOverride();
    cam.toggle(0, 0);
    expect(cam.handleKey(code, true)).toBe(true);
    cam.update(1);
    expect(cam.handleKey(code, false)).toBe(true);
    cam.update(1);
    expect(cam.getCenter().x).toBeCloseTo(x, 9);
    expect(cam.getCenter().y).toBeCloseTo(y, 9);
  });

  it('斜めでも速さは同じで、回したカメラの向きに合わせて動く', () => {
    const cam = new FreeCameraOverride();
    cam.toggle(0, 0);
    cam.pointerDown(0, 0, 0);
    cam.pointerMove(100, 0); // 30°
    cam.handleKey('KeyD', true);
    cam.handleKey('KeyS', true);
    cam.update(1);
    // 画面の右下 45° を、カメラの 30° ぶん回した方向
    const a = ((45 - 30) * Math.PI) / 180;
    expect(cam.getCenter().x).toBeCloseTo(240 * Math.cos(a), 9);
    expect(cam.getCenter().y).toBeCloseTo(240 * Math.sin(a), 9);
  });

  it('右ドラッグは地面をつかんで動かし、前回の位置からの差だけ動く。離すと止まる', () => {
    const cam = new FreeCameraOverride();
    cam.toggle(100, 200);
    const scale = cam.getHeight() / 400;
    cam.pointerDown(2, 50, 60);
    cam.pointerMove(60, 80);
    cam.pointerMove(65, 90);
    expect(cam.getCenter().x).toBeCloseTo(100 - 15 * scale, 9);
    expect(cam.getCenter().y).toBeCloseTo(200 - 30 * scale, 9);
    const before = cam.getCenter();
    cam.pointerUp();
    cam.pointerMove(500, 500);
    expect(cam.getCenter()).toEqual(before);
  });

  it('ゲームのカメラへ位置・向き・上方向・画角を写し、縦横比は保つ', () => {
    const cam = new FreeCameraOverride();
    cam.toggle(100, 200);
    cam.pointerDown(0, 0, 0);
    cam.pointerMove(100, 0);
    cam.update(0);
    const game = new THREE.PerspectiveCamera(20, 2, 5, 50);
    const projection = vi.spyOn(game, 'updateProjectionMatrix');
    cam.applyTo(game);
    const horiz = 160 * Math.sin(HOME_TILT);
    expect(game.position.x).toBeCloseTo(100 + horiz / 2, 6);
    expect(game.position.y).toBeCloseTo(160 * Math.cos(HOME_TILT), 6);
    expect(game.position.z).toBeCloseTo(200 + (horiz * Math.sqrt(3)) / 2, 6);
    expect(game.up.x).toBeCloseTo(-0.5, 9);
    expect(game).toMatchObject({ fov: 45, near: 1, far: 3000, aspect: 2 });
    const look = new THREE.Vector3(0, 0, -1).applyQuaternion(game.quaternion);
    const expected = new THREE.Vector3(100, 0, 200).sub(game.position).normalize();
    expect(look.distanceTo(expected)).toBeLessThan(1e-6);
    expect(projection).toHaveBeenCalledTimes(1);
  });
});

describe('吹き飛ばせる配置物の行列と色', () => {
  /**
   * 1 種類のメッシュ
   * @param r 描画
   * @param kind 種類
   * @returns メッシュ
   */
  function meshOf(r: KnockablePropRenderer, kind: string): THREE.InstancedMesh {
    const mesh = r.group.children.find((m) => m.name === `knockable_${kind}`);
    if (!mesh) throw new Error(`${kind} が無い`);
    return mesh as THREE.InstancedMesh;
  }

  it('倒れた配置物は、向きの方向へ倒して厚みの半分だけ持ち上げる', () => {
    const p = createKnockableProp(0, 'barricade', 10, 20, 0.4, { length: 0.9, width: 2.4 });
    Object.assign(p, { tilt: 0.5, lift: 0.3 });
    const r = new KnockablePropRenderer([p], (x, y) => x + y);
    const m = new THREE.Matrix4();
    meshOf(r, 'barricade').getMatrixAt(0, m);
    const pos = new THREE.Vector3().setFromMatrixPosition(m);
    expect(pos.x).toBeCloseTo(10, 5);
    expect(pos.y).toBeCloseTo(30.3 + 0.45 * Math.sin(0.5), 5);
    expect(pos.z).toBeCloseTo(20, 5);
    const x = new THREE.Vector3();
    const y = new THREE.Vector3();
    const z = new THREE.Vector3();
    m.extractBasis(x, y, z);
    expect([x.length(), y.length(), z.length()].map((v) => Number(v.toFixed(5)))).toEqual([2, 1, 2]);
    // 立っていた軸は、向き 0.4 の方向へ 0.5 ラジアン倒れる
    expect(y.x).toBeCloseTo(Math.sin(0.5) * Math.cos(0.4), 5);
    expect(y.y).toBeCloseTo(Math.cos(0.5), 5);
    expect(y.z).toBeCloseTo(Math.sin(0.5) * Math.sin(0.4), 5);
  });

  it('色を付けるのはスタンド看板だけで、毎フレーム書き換える行列にし、画面外の判定で隠さない', () => {
    const r = new KnockablePropRenderer(
      [
        createKnockableProp(0, 'cone', 0, 0, 0, undefined, 1),
        createKnockableProp(1, 'standSign', 0, 0, 0, undefined, 1),
      ],
      () => 0,
    );
    expect(r.group.name).toBe('knockableProps');
    expect(r.group.children).toHaveLength(2);
    const c = new THREE.Color();
    meshOf(r, 'cone').getColorAt(0, c);
    expect(c.getHex()).toBe(0xffffff);
    meshOf(r, 'standSign').getColorAt(0, c);
    expect(c.getHex()).toBe(STAND_SIGN_COLORS[1]);
    expect(meshOf(r, 'cone').frustumCulled).toBe(false);
    expect(meshOf(r, 'cone').instanceMatrix.usage).toBe(THREE.DynamicDrawUsage);
  });

  it('同じ数の新しい一覧へ替わったら全部書き直し、数が違う一覧は使わない', () => {
    /**
     * コーン 1 つの一覧
     * @param x X
     * @returns 一覧
     */
    const list = (x: number) => [createKnockableProp(0, 'cone', x, 0, 0)];
    const first = list(1);
    const r = new KnockablePropRenderer(first, () => 0);
    const m = new THREE.Matrix4();
    /**
     * 描いている X
     * @returns X
     */
    const drawnX = () => {
      meshOf(r, 'cone').getMatrixAt(0, m);
      return m.elements[12];
    };
    first[0].x = 5;
    r.update(first);
    expect(drawnX()).toBe(1);
    r.update([...list(7), ...list(8)]);
    expect(drawnX()).toBe(1);
    const next = list(9);
    next[0].dirty = false;
    r.update(next);
    expect(drawnX()).toBe(9);
    expect(next[0].dirty).toBe(false);
  });

  it('破棄で形とインスタンスの領域を解放し、空にする', () => {
    const r = new KnockablePropRenderer([createKnockableProp(0, 'cone', 0, 0, 0)], () => 0);
    const mesh = meshOf(r, 'cone');
    const counts = [countDispose(mesh.geometry), countDispose(mesh)];
    r.dispose();
    r.dispose();
    expect(counts.map((c) => c())).toEqual([1, 1]);
    expect(r.group.children).toEqual([]);
  });
});
