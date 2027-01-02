import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RocketTrailVfx } from '../../../../src/game-app/engine/vfx/RocketTrailVfx';

/** Math.random の固定値（拡散・寿命ゆらぎの式を検証できるよう 0.5 以外を使う） */
const R = 0.75;

/**
 * インスタンス属性の配列を取得する。
 * @param vfx 対象 VFX
 * @param name 属性名
 * @returns 属性の配列
 */
function attr(vfx: RocketTrailVfx, name: string): THREE.InstancedBufferAttribute {
  return vfx.particleMesh.geometry.getAttribute(name) as THREE.InstancedBufferAttribute;
}

/**
 * ロケットスロットのルートグループ一覧を返す（ライトとトレイル以外の子）。
 * @param vfx 対象 VFX
 * @returns スロットのルート
 */
function slotRoots(vfx: RocketTrailVfx): THREE.Group[] {
  return vfx.group.children.filter((c): c is THREE.Group => c instanceof THREE.Group);
}

/**
 * スロットに対応するポイントライト一覧を返す。
 * @param vfx 対象 VFX
 * @returns ポイントライト
 */
function slotLights(vfx: RocketTrailVfx): THREE.PointLight[] {
  return vfx.group.children.filter((c): c is THREE.PointLight => c instanceof THREE.PointLight);
}

/**
 * 指定パーティクルの開始位置・速度・タイミング・シード・サイズを検証する。
 * @param vfx 対象 VFX
 * @param i パーティクル番号
 * @param world 期待するワールド座標 (Three.js X, Y, Z)
 * @param dir 進行方向 (dirX, dirZ)
 * @param spawnTime 期待する生成時刻
 */
function expectParticle(
  vfx: RocketTrailVfx,
  i: number,
  world: [number, number, number],
  dir: [number, number],
  spawnTime: number,
): void {
  const start = attr(vfx, 'aStartPos').array;
  const vel = attr(vfx, 'aVelocity').array;
  const timing = attr(vfx, 'aTiming').array;
  const kick = 1.8 + R * 1.1;
  expect(start[i * 3]).toBeCloseTo(world[0] - dir[0] * 0.42 + (R - 0.5) * 0.14, 5);
  expect(start[i * 3 + 1]).toBeCloseTo(world[1] + 0.02 + R * 0.06, 5);
  expect(start[i * 3 + 2]).toBeCloseTo(world[2] - dir[1] * 0.42 + (R - 0.5) * 0.14, 5);
  expect(vel[i * 3]).toBeCloseTo(-dir[0] * kick + (R - 0.5) * 0.85, 5);
  expect(vel[i * 3 + 1]).toBeCloseTo(0.48, 6);
  expect(vel[i * 3 + 2]).toBeCloseTo(-dir[1] * kick + (R - 0.5) * 0.85, 5);
  expect(timing[i * 2]).toBeCloseTo(spawnTime, 6);
  expect(timing[i * 2 + 1]).toBeCloseTo(0.48 + R * 0.22, 6);
  expect(attr(vfx, 'aSeed').array[i]).toBeCloseTo(R, 6);
  expect(attr(vfx, 'aSize').array[i]).toBeCloseTo(0.95 + R * 0.45, 6);
}

describe('RocketTrailVfx 精密検証: 初期化', () => {
  it('トレイル属性を最大数ぶん確保し、未使用パーティクルは未生成・既定寿命で初期化する', () => {
    const vfx = new RocketTrailVfx(6, 2);
    expect(attr(vfx, 'aStartPos').array).toHaveLength(18);
    expect(attr(vfx, 'aVelocity').array).toHaveLength(18);
    expect(Array.from(attr(vfx, 'aTiming').array)).toEqual(
      Array.from({ length: 12 }, (_, k) => (k % 2 === 0 ? -1 : Math.fround(0.42))),
    );
    for (const name of ['aStartPos', 'aVelocity', 'aTiming', 'aSeed', 'aSize']) {
      expect(attr(vfx, name).usage).toBe(THREE.DynamicDrawUsage);
    }
    expect(vfx.particleMesh.instanceMatrix.version).toBeGreaterThan(0);
    const m = new THREE.Matrix4();
    vfx.particleMesh.getMatrixAt(5, m);
    expect(m.equals(new THREE.Matrix4())).toBe(true);
  });

  it('トレイル板は上向き (+Y) に寝かせ、トレイルとシェーダを持つ', () => {
    const vfx = new RocketTrailVfx(4, 1);
    const normal = vfx.particleMesh.geometry.getAttribute('normal');
    expect(normal.getY(0)).toBeCloseTo(1, 6);
    expect(vfx.group.children).toContain(vfx.particleMesh);
    const mat = vfx.particleMesh.material as THREE.ShaderMaterial;
    expect(mat.vertexShader).toContain('aStartPos');
    expect(mat.vertexShader).toContain('aVelocity');
    expect(mat.vertexShader).toContain('aTiming');
    expect(mat.vertexShader).toContain('aSize');
    expect(mat.fragmentShader).toContain('gl_FragColor');
  });

  it('弾頭スロットは非表示で生成され、胴体・弾頭・推進炎の形状と材質を持つ', () => {
    const vfx = new RocketTrailVfx(4, 3);
    const roots = slotRoots(vfx);
    expect(roots).toHaveLength(3);
    expect(slotLights(vfx)).toHaveLength(3);
    expect(roots.every((r) => !r.visible)).toBe(true);

    const [body, nose, flame] = roots[0].children as THREE.Mesh[];
    body.geometry.computeBoundingBox();
    nose.geometry.computeBoundingBox();
    flame.geometry.computeBoundingBox();
    // 胴体は進行方向 (+Z) に長さ 0.65m
    expect(body.geometry.boundingBox?.max.z).toBeCloseTo(0.325, 5);
    // 弾頭は胴体の前方 0.44m を中心に先端が +Z を向く
    expect(nose.geometry.boundingBox?.max.z).toBeCloseTo(0.44 + 0.13, 5);
    expect(nose.geometry.boundingBox?.min.z).toBeCloseTo(0.44 - 0.13, 5);
    // 推進炎は後方 1.75m を中心に上向きの板
    const fb = flame.geometry.boundingBox as THREE.Box3;
    expect((fb.min.z + fb.max.z) / 2).toBeCloseTo(-1.75, 5);
    expect(flame.geometry.getAttribute('normal').getY(0)).toBeCloseTo(1, 6);

    expect((body.material as THREE.MeshStandardMaterial).color.getHex()).toBe(0x555b50);
    expect((nose.material as THREE.MeshStandardMaterial).color.getHex()).toBe(0xcc3322);
    const flameMat = flame.material as THREE.ShaderMaterial;
    expect(flameMat.transparent).toBe(true);
    expect(flameMat.depthWrite).toBe(false);
    expect(flameMat.vertexShader).toContain('void main');
    expect(flameMat.fragmentShader).toContain('gl_FragColor');
  });

  it('dispose で全ジオメトリと材質を破棄する', () => {
    const vfx = new RocketTrailVfx(4, 1);
    const [body, nose, flame] = slotRoots(vfx)[0].children as THREE.Mesh[];
    const spies = [
      vi.spyOn(vfx.particleMesh.geometry, 'dispose'),
      vi.spyOn(vfx.particleMesh.material as THREE.Material, 'dispose'),
      vi.spyOn(body.geometry, 'dispose'),
      vi.spyOn(nose.geometry, 'dispose'),
      vi.spyOn(flame.geometry, 'dispose'),
      vi.spyOn(body.material as THREE.Material, 'dispose'),
      vi.spyOn(nose.material as THREE.Material, 'dispose'),
      vi.spyOn(flame.material as THREE.Material, 'dispose'),
    ];
    vfx.dispose();
    for (const s of spies) expect(s).toHaveBeenCalledTimes(1);
  });
});

describe('RocketTrailVfx 精密検証: 同期とトレイル', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(R);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('初出のロケットは弾頭を表示して姿勢・ライトを合わせ、後方に 1 粒のトレイルを生成する', () => {
    const vfx = new RocketTrailVfx(32, 2);
    vfx.syncRockets([{ id: 'r1', x: 10, y: 20, z: 0.9, vx: 3, vy: 4 }], 0.25);
    const root = slotRoots(vfx)[0];
    const light = slotLights(vfx)[0];
    expect(root.visible).toBe(true);
    expect(root.position.toArray()).toEqual([10, 0.9, 20]);
    expect(root.rotation.y).toBeCloseTo(Math.atan2(0.6, 0.8), 9);
    expect(light.position.toArray()).toEqual([10, 0.9 + 0.8, 20]);
    expect(light.intensity).toBeCloseTo(9 + Math.sin(0.25 * 60) * 2.2, 9);
    const flameMat = (root.children[2] as THREE.Mesh).material as THREE.ShaderMaterial;
    expect(flameMat.uniforms.uTime.value).toBeCloseTo(0.25, 12);
    expect(vfx.getActiveRocketCount()).toBe(1);
    expect(vfx.getActiveParticleCount()).toBe(1);
    expectParticle(vfx, 0, [10, 0.9, 20], [0.6, 0.8], 0.25);
  });

  it('移動したロケットは前回位置から 0.13m 間隔で補間したトレイルを生成する', () => {
    const vfx = new RocketTrailVfx(32, 2);
    vfx.syncRockets([{ id: 'r1', x: 10, y: 20, z: 0.9, vx: 1, vy: 0 }], 0.1);
    // 距離 0.25m → ceil(0.25 / 0.13) = 2 粒
    vfx.syncRockets([{ id: 'r1', x: 10.15, y: 20.2, z: 1.1, vx: 1, vy: 0 }], 0.1);
    expect(vfx.getActiveParticleCount()).toBe(3);
    expectParticle(vfx, 1, [10.075, 1.0, 20.1], [1, 0], 0.2);
    expectParticle(vfx, 2, [10.15, 1.1, 20.2], [1, 0], 0.2);
  });

  it('1 フレームの補間粒子数は 16 に制限される', () => {
    const vfx = new RocketTrailVfx(64, 1);
    vfx.syncRockets([{ id: 'r1', x: 0, y: 0, z: 1, vx: 1, vy: 0 }], 0.01);
    vfx.syncRockets([{ id: 'r1', x: 10, y: 0, z: 1, vx: 1, vy: 0 }], 0.01);
    expect(vfx.getActiveParticleCount()).toBe(1 + 16);
  });

  it('一度消えたロケットが再登場したときは前回位置から補間しない', () => {
    const vfx = new RocketTrailVfx(64, 1);
    vfx.syncRockets([{ id: 'r1', x: 0, y: 0, z: 1, vx: 1, vy: 0 }], 0.01);
    vfx.syncRockets([], 0.01);
    expect(slotRoots(vfx)[0].visible).toBe(false);
    expect(slotLights(vfx)[0].intensity).toBe(0);
    vfx.syncRockets([{ id: 'r1', x: 2, y: 0, z: 1, vx: 1, vy: 0 }], 0.01);
    expect(vfx.getActiveParticleCount()).toBe(2);
  });

  it('推進炎は発射口より後ろへ伸びず、飛んだ距離に応じて伸びきる', () => {
    const vfx = new RocketTrailVfx(64, 1);
    const flame = slotRoots(vfx)[0].children[2];
    const lengths = [0, 1.675, 3.35, 8].map((x) => {
      vfx.syncRockets([{ id: 'r1', x, y: 0, z: 1, vx: 38, vy: 0 }], 0.01);
      return flame.scale.z;
    });
    expect(lengths[0]).toBe(0.01);
    expect(lengths[1]).toBeCloseTo(0.5, 9);
    expect(lengths.slice(2)).toEqual([1, 1]);
  });

  it('スロット数を超えるロケットは弾頭を表示せずトレイルだけ生成する', () => {
    const vfx = new RocketTrailVfx(16, 1);
    vfx.syncRockets(
      [
        { id: 'a', x: 0, y: 0, z: 1, vx: 1, vy: 0 },
        { id: 'b', x: 5, y: 0, z: 1, vx: 1, vy: 0 },
      ],
      0.01,
    );
    expect(vfx.getActiveRocketCount()).toBe(1);
    expect(vfx.getActiveParticleCount()).toBe(2);
    expect(slotRoots(vfx)[0].position.x).toBe(0);
  });

  it('速度 0 のロケットでも有限の姿勢とトレイル座標になる', () => {
    const vfx = new RocketTrailVfx(16, 1);
    vfx.syncRockets([{ id: 'a', x: 1, y: 2, z: 1, vx: 0, vy: 0 }], 0.01);
    expect(Number.isFinite(slotRoots(vfx)[0].rotation.y)).toBe(true);
    expectParticle(vfx, 0, [1, 1, 2], [0, 0], 0.01);
  });

  it('生成のたびにトレイル属性を GPU 転送対象にする', () => {
    const vfx = new RocketTrailVfx(16, 1);
    const names = ['aStartPos', 'aVelocity', 'aTiming', 'aSeed', 'aSize'];
    const before = names.map((n) => attr(vfx, n).version);
    vfx.syncRockets([{ id: 'a', x: 1, y: 2, z: 1, vx: 1, vy: 0 }], 0.01);
    for (const [k, n] of names.entries()) expect(attr(vfx, n).version).toBeGreaterThan(before[k]);
  });
});

describe('RocketTrailVfx 精密検証: 寿命', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(R);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('時刻 0 に生成した粒子も有効で、寿命ちょうどで消える', () => {
    const vfx = new RocketTrailVfx(8, 1);
    vfx.syncRockets([{ id: 'a', x: 0, y: 0, z: 1, vx: 1, vy: 0 }], 0);
    expect(vfx.getActiveParticleCount()).toBe(1);
    const life = attr(vfx, 'aTiming').array[1];
    vfx.update(life - 0.001);
    expect(vfx.getActiveParticleCount()).toBe(1);
    vfx.update(0.001);
    expect(vfx.getActiveParticleCount()).toBe(0);
  });

  it('生成時刻からの経過時間で寿命を判定し、update は経過時間をシェーダへ渡す', () => {
    const vfx = new RocketTrailVfx(8, 1);
    vfx.update(1.0);
    vfx.syncRockets([{ id: 'a', x: 0, y: 0, z: 1, vx: 1, vy: 0 }], 0);
    vfx.update(0.3);
    expect((vfx.particleMesh.material as THREE.ShaderMaterial).uniforms.uTime.value).toBeCloseTo(1.3, 12);
    expect(vfx.getActiveParticleCount()).toBe(1);
    vfx.update(0.4);
    expect(vfx.getActiveParticleCount()).toBe(0);
  });
});
