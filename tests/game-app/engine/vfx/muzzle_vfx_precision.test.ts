import type * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MuzzleVfxManager } from '../../../../src/game-app/engine/vfx/MuzzleVfx';
import { RENDER_LAYERS } from '../../../../src/shared/LightingShadowSystem';

/** Math.random の固定値（ゆらぎの式を検証できるよう 0.5 以外を使う） */
const R = 0.75;

/** テストから参照するフラッシュ／スモークスロット */
interface SlotView {
  active: boolean;
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  age: number;
  ttl: number;
  vx?: number;
  vy?: number;
}

/** テストから参照する MuzzleVfxManager の内部状態 */
interface Internals {
  flashes: SlotView[];
  smokes: SlotView[];
  tracers: THREE.Mesh[];
}

/**
 * 内部プールを取得する。
 * @param vfx 対象マネージャー
 * @returns 内部プール
 */
function internals(vfx: MuzzleVfxManager): Internals {
  return vfx as unknown as Internals;
}

const BASE = { x: 2, y: 3, z: 1.1, angle: 0.4 };

describe('MuzzleVfxManager 精密検証: 初期化', () => {
  it('フラッシュ・スモーク・トレーサーのプールを非表示で生成し、すべてグループに登録する', () => {
    const vfx = new MuzzleVfxManager();
    const { flashes, smokes, tracers } = internals(vfx);
    expect(flashes).toHaveLength(48);
    expect(smokes).toHaveLength(48);
    expect(tracers).toHaveLength(128);
    expect(vfx.group.children).toHaveLength(48 + 48 + 128);
    for (const s of [...flashes, ...smokes]) {
      expect(s.active).toBe(false);
      expect(s.mesh.visible).toBe(false);
      expect(s.material.transparent).toBe(true);
      expect(s.material.depthWrite).toBe(false);
      expect(s.material.vertexShader).toContain('vUv');
      expect(s.material.fragmentShader).toContain('uAlpha');
    }
    expect(flashes[0].mesh.renderOrder).toBe(RENDER_LAYERS.VFX.renderOrder + 1);
    expect(smokes[0].mesh.renderOrder).toBe(RENDER_LAYERS.VFX.renderOrder);
    expect(tracers.every((t) => !t.visible)).toBe(true);
    expect(tracers[0].renderOrder).toBe(RENDER_LAYERS.VFX.renderOrder + 1);
    const tracerMat = tracers[0].material as THREE.ShaderMaterial;
    expect(tracerMat.transparent).toBe(true);
    expect(tracerMat.depthWrite).toBe(false);
    expect(tracerMat.uniforms.uPixelate.value).toBe(12);
    expect(tracerMat.fragmentShader).toContain('gl_FragColor');
    expect(vfx.activeFlashCount).toBe(0);
    expect(vfx.activeTracerCount).toBe(0);
  });

  it('板ポリゴンは上向き (+Y) に寝かせ、フラッシュは根元を銃口に合わせて前方 (-Z) へ伸びる', () => {
    const { flashes, smokes, tracers } = internals(new MuzzleVfxManager());
    for (const mesh of [flashes[0].mesh, smokes[0].mesh, tracers[0]]) {
      expect(mesh.geometry.getAttribute('normal').getY(0)).toBeCloseTo(1, 6);
    }
    const geo = flashes[0].mesh.geometry;
    geo.computeBoundingBox();
    expect(geo.boundingBox?.max.z).toBeCloseTo(0, 6);
    expect(geo.boundingBox?.min.z).toBeCloseTo(-1, 6);
  });

  it('dispose で共有ジオメトリと全マテリアルを破棄する', () => {
    const vfx = new MuzzleVfxManager();
    const { flashes, smokes, tracers } = internals(vfx);
    const spies = [
      vi.spyOn(flashes[0].mesh.geometry, 'dispose'),
      vi.spyOn(smokes[0].mesh.geometry, 'dispose'),
      vi.spyOn(tracers[0].geometry, 'dispose'),
      vi.spyOn(tracers[0].material as THREE.Material, 'dispose'),
      vi.spyOn(flashes[47].material, 'dispose'),
      vi.spyOn(smokes[47].material, 'dispose'),
    ];
    vfx.dispose();
    for (const s of spies) expect(s).toHaveBeenCalledTimes(1);
  });
});

describe('MuzzleVfxManager 精密検証: 発砲', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(R);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ピストルは銃口 0.68m 先に涙型フラッシュを向きのゆらぎなしで出す', () => {
    const vfx = new MuzzleVfxManager();
    vfx.spawnMuzzleFlash({ ...BASE, weaponKind: 'pistol' });
    const f = internals(vfx).flashes[0];
    const mx = BASE.x + Math.cos(BASE.angle) * 0.68;
    const my = BASE.y + Math.sin(BASE.angle) * 0.68;
    expect(f.active).toBe(true);
    expect(f.mesh.visible).toBe(true);
    expect(f.ttl).toBeCloseTo(0.048, 12);
    expect(f.material.uniforms.uWeaponType.value).toBe(0);
    expect(f.material.uniforms.uSeed.value).toBeCloseTo(R * 100, 9);
    expect(f.material.uniforms.uAlpha.value).toBe(1);
    expect(f.mesh.position.x).toBeCloseTo(mx, 9);
    expect(f.mesh.position.y).toBeCloseTo(BASE.z, 9);
    expect(f.mesh.position.z).toBeCloseTo(my, 9);
    expect(f.mesh.rotation.y).toBeCloseTo(-BASE.angle - Math.PI / 2, 9);
    const jitter = 0.92 + R * 0.16;
    expect(f.mesh.scale.x).toBeCloseTo(0.58 * jitter, 9);
    expect(f.mesh.scale.y).toBe(1);
    expect(f.mesh.scale.z).toBeCloseTo(1.12 * jitter, 9);
    expect(vfx.activeFlashCount).toBe(1);
  });

  it('マシンガンは大きめのフラッシュを毎発ゆらぎのある向きで出し、倍率を反映する', () => {
    const vfx = new MuzzleVfxManager();
    vfx.spawnMuzzleFlash({ ...BASE, weaponKind: 'machinegun', scale: 2 });
    const f = internals(vfx).flashes[0];
    const jitter = 0.8 + R * 0.45;
    const angleJitter = (R - 0.5) * 0.24;
    expect(f.ttl).toBeCloseTo(0.042, 12);
    expect(f.material.uniforms.uWeaponType.value).toBe(1);
    expect(f.mesh.rotation.y).toBeCloseTo(-(BASE.angle + angleJitter) - Math.PI / 2, 9);
    expect(f.mesh.scale.x).toBeCloseTo(0.98 * 2 * jitter, 9);
    expect(f.mesh.scale.z).toBeCloseTo(1.18 * 2 * jitter, 9);
  });

  it.each([
    ['pistol', 1.4, 0.14 + R * 0.04],
    ['machinegun', 1.9, 0.18 + R * 0.06],
  ] as const)('%s のマズルスモークは銃口のやや下から前方へ流れる', (weaponKind, speed, ttl) => {
    const vfx = new MuzzleVfxManager();
    vfx.spawnMuzzleFlash({ ...BASE, weaponKind, scale: 1.5 });
    const s = internals(vfx).smokes[0];
    const yaw = BASE.angle + (R - 0.5) * 0.45;
    expect(s.active).toBe(true);
    expect(s.mesh.visible).toBe(true);
    expect(s.ttl).toBeCloseTo(ttl, 12);
    expect(s.vx).toBeCloseTo(Math.cos(yaw) * speed, 9);
    expect(s.vy).toBeCloseTo(Math.sin(yaw) * speed, 9);
    expect(s.mesh.position.x).toBeCloseTo(BASE.x + Math.cos(BASE.angle) * 0.68, 9);
    expect(s.mesh.position.y).toBeCloseTo(BASE.z - 0.02, 9);
    expect(s.mesh.position.z).toBeCloseTo(BASE.y + Math.sin(BASE.angle) * 0.68, 9);
    expect(s.mesh.scale.x).toBeCloseTo(0.55 * 1.5, 9);
    expect(s.material.uniforms.uAlpha.value).toBeCloseTo(0.85, 12);
  });
});

describe('MuzzleVfxManager 精密検証: 更新', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(R);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('フラッシュは寿命に比例して透明になり、寿命ちょうどで消える', () => {
    const vfx = new MuzzleVfxManager();
    vfx.spawnMuzzleFlash({ ...BASE, weaponKind: 'pistol' });
    const f = internals(vfx).flashes[0];
    vfx.update(0.012);
    expect(f.material.uniforms.uAlpha.value).toBeCloseTo(1 - 0.012 / 0.048, 9);
    expect(f.active).toBe(true);
    f.age = 0.04;
    vfx.update(0.008);
    expect(f.active).toBe(false);
    expect(f.mesh.visible).toBe(false);
    expect(vfx.activeFlashCount).toBe(0);
  });

  it('非アクティブなフラッシュとスモークは更新しない', () => {
    const vfx = new MuzzleVfxManager();
    const { flashes, smokes } = internals(vfx);
    vfx.update(0.5);
    expect(flashes[0].age).toBe(0);
    expect(smokes[0].age).toBe(0);
    expect(smokes[0].mesh.position.x).toBe(0);
  });

  it('スモークは速度で流れながら広がって薄くなり、寿命ちょうどで消える', () => {
    const vfx = new MuzzleVfxManager();
    vfx.spawnMuzzleFlash({ ...BASE, weaponKind: 'pistol' });
    const s = internals(vfx).smokes[0];
    const x0 = s.mesh.position.x;
    const z0 = s.mesh.position.z;
    const dt = 0.05;
    vfx.update(dt);
    const t = dt / s.ttl;
    expect(s.age).toBeCloseTo(dt, 12);
    expect(s.mesh.position.x).toBeCloseTo(x0 + (s.vx ?? 0) * dt, 9);
    expect(s.mesh.position.z).toBeCloseTo(z0 + (s.vy ?? 0) * dt, 9);
    expect(s.mesh.scale.x).toBeCloseTo(0.55 + t * 1.15, 9);
    expect(s.material.uniforms.uAlpha.value).toBeCloseTo(1 - t, 9);
    expect(s.active).toBe(true);

    s.age = s.ttl - 0.01;
    vfx.update(0.01);
    expect(s.active).toBe(false);
    expect(s.mesh.visible).toBe(false);
  });

  it('寿命の短いスモークは消滅後に再利用されるまで動かない', () => {
    const vfx = new MuzzleVfxManager();
    vfx.spawnMuzzleFlash({ ...BASE, weaponKind: 'pistol' });
    const s = internals(vfx).smokes[0];
    vfx.update(1);
    expect(s.active).toBe(false);
    const x = s.mesh.position.x;
    vfx.update(0.1);
    expect(s.mesh.position.x).toBe(x);
    expect(s.age).toBe(1);
  });
});

describe('MuzzleVfxManager 精密検証: トレーサー', () => {
  it('弾丸ごとにトレーサーを進行方向へ向けて配置し、余りは非表示にする', () => {
    const vfx = new MuzzleVfxManager();
    const { tracers } = internals(vfx);
    vfx.syncTracers([
      { x: 1, y: 2, z: 0.9, vx: 3, vy: 4 },
      { x: -1, y: 5, z: 1.2, vx: -1, vy: 0 },
    ]);
    expect(vfx.activeTracerCount).toBe(2);
    expect(tracers[0].position.toArray()).toEqual([1, 0.9, 2]);
    expect(tracers[0].rotation.y).toBeCloseTo(-Math.atan2(4, 3) - Math.PI / 2, 9);
    expect(tracers[1].position.toArray()).toEqual([-1, 1.2, 5]);
    expect(tracers[1].rotation.y).toBeCloseTo(-Math.PI - Math.PI / 2, 9);

    vfx.syncTracers([{ x: 0, y: 0, z: 0, vx: 1, vy: 0 }]);
    expect(vfx.activeTracerCount).toBe(1);
    expect(tracers[1].visible).toBe(false);
  });
});
