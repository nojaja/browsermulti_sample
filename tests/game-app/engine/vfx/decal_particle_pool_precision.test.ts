import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DecalParticlePool } from '../../../../src/game-app/engine/vfx/DecalParticlePool';
import {
  getSmokeNoiseTexture,
  getSmokeShadingUniforms,
  SMOKE_SHADING_FRAGMENT_FUNCS,
} from '../../../../src/game-app/engine/vfx/SmokeShading';
import { RENDER_LAYERS } from '../../../../src/shared/LightingShadowSystem';

/**
 * 路面に寝かせたデカールの期待行列を作る。
 * @param x ワールド X
 * @param y ワールド Y
 * @param angle 回転角
 * @param sx X スケール
 * @param sy Y スケール
 * @param groundZ 接地面の高さ
 * @returns 期待行列
 */
function decalMatrix(x: number, y: number, angle: number, sx: number, sy: number, groundZ = 0): THREE.Matrix4 {
  const pos = new THREE.Vector3(x, groundZ + RENDER_LAYERS.DECAL.yOffset, y);
  const rot = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, -angle));
  return new THREE.Matrix4().compose(pos, rot, new THREE.Vector3(sx, sy, 1));
}

/**
 * インスタンス行列が期待値と一致することを検証する。
 * @param pool デカールプール
 * @param i インスタンス番号
 * @param expected 期待行列
 */
function expectMatrix(pool: DecalParticlePool, i: number, expected: THREE.Matrix4): void {
  const m = new THREE.Matrix4();
  pool.mesh.getMatrixAt(i, m);
  for (const [k, v] of m.elements.entries()) expect(v).toBeCloseTo(expected.elements[k], 6);
}

/**
 * インスタンス色の 16 進値を返す。
 * @param pool デカールプール
 * @param i インスタンス番号
 * @returns 色
 */
function colorAt(pool: DecalParticlePool, i: number): number {
  const c = new THREE.Color();
  pool.mesh.getColorAt(i, c);
  return c.getHex();
}

describe('DecalParticlePool 精密検証', () => {
  it('Z ファイティングを防ぐ半透明マテリアルで、全インスタンスを非表示スケール・黒で初期化する', () => {
    const pool = new DecalParticlePool(4);
    const mat = pool.mesh.material as THREE.MeshBasicMaterial;
    expect(mat.color.getHex()).toBe(0xffffff);
    expect(mat.opacity).toBeCloseTo(0.85, 12);
    expect(mat.transparent).toBe(true);
    expect(mat.depthTest).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(mat.polygonOffset).toBe(true);
    expect(mat.polygonOffsetFactor).toBe(-1);
    expect(mat.polygonOffsetUnits).toBe(-1);
    expect(pool.mesh.renderOrder).toBe(RENDER_LAYERS.DECAL.renderOrder);
    expect(pool.mesh.instanceMatrix.usage).toBe(THREE.DynamicDrawUsage);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Matrix4();
      pool.mesh.getMatrixAt(i, m);
      expect(m.elements.every((v, k) => (k === 15 ? v === 1 : v === 0))).toBe(true);
      expect(colorAt(pool, i)).toBe(0x05070a);
    }
  });

  it.each([
    ['addSkidMark', 1, 1, 0x05070a],
    ['addMudSkidMark', 1.05, 1.1, 0x78350f],
    ['addWhiteSkidMark', 0.9, 0.9, 0xe2e8f0],
  ] as const)('%s はサイズ区分の倍率と色で進行方向に向けて置く', (method, kx, ky, hex) => {
    const pool = new DecalParticlePool(4);
    pool[method](3, 4, 0.6, 'big');
    expectMatrix(pool, 0, decalMatrix(3, 4, 0.6, 1.3 * kx, 1.35 * ky));
    expect(colorAt(pool, 0)).toBe(hex);
    pool[method](1, 2, 0.1);
    expectMatrix(pool, 1, decalMatrix(1, 2, 0.1, 1.0 * kx, 1.0 * ky));
  });

  it('焦げ跡は半径に比例した大きさで接地面の上に置く', () => {
    const pool = new DecalParticlePool(4);
    pool.addScorchMark(5, 6, 2, 0.3);
    expectMatrix(pool, 0, decalMatrix(5, 6, 0, 2 * 1.4, 2 * 4.5, 0.3));
    expect(colorAt(pool, 0)).toBe(0x18181b);
  });

  it('血痕は追加数に応じて向きを変え、接地面の上に置く', () => {
    const pool = new DecalParticlePool(8);
    pool.addSkidMark(0, 0, 0);
    pool.addSkidMark(0, 0, 0);
    pool.addSkidMark(0, 0, 0);
    pool.addSkidMark(0, 0, 0);
    pool.addSkidMark(0, 0, 0);
    pool.addBloodPool(7, 8, 0.2);
    expectMatrix(pool, 5, decalMatrix(7, 8, (5 * 0.7) % Math.PI, 0.9, 2.8, 0.2));
    expect(colorAt(pool, 5)).toBe(0x991b1b);
    expect(pool.totalAdded).toBe(6);
  });

  it.each([
    ['短い痕は中心から 0.5m', 'small', 0.5],
    ['普通の痕は長さの半分', 'medium', 1.15 / 2],
    ['大きい痕は長さの半分', 'huge', (1.65 * 1.15) / 2],
  ] as const)('坂の勾配は、%s先の高さで調べる', (_label, size, half) => {
    const xs: number[] = [];
    const pool = new DecalParticlePool(2);
    pool.setGroundHeightSource((x) => {
      xs.push(x);
      return 0;
    });
    pool.addSkidMark(10, 20, 0, size);
    expect(Math.max(...xs)).toBeCloseTo(10 + half, 9);
    expect(Math.min(...xs)).toBeCloseTo(10 - half, 9);
  });

  it('焦げ跡のように長さより幅が広い痕は、大きい方の半分先で勾配を調べる', () => {
    const xs: number[] = [];
    const pool = new DecalParticlePool(2);
    pool.setGroundHeightSource((x) => {
      xs.push(x);
      return 0;
    });
    pool.addBloodPool(10, 20);
    pool.addScorchMark(10, 20, 4);
    expect(Math.max(...xs)).toBeCloseTo(10 + (4 * 1.4 * 1.15) / 2, 9);
  });

  it('リングバッファが一周したら最古のインスタンスを上書きし、更新を GPU 転送対象にする', () => {
    const pool = new DecalParticlePool(2);
    const mv = pool.mesh.instanceMatrix.version;
    pool.addSkidMark(1, 0, 0);
    const cv = pool.mesh.instanceColor?.version ?? 0;
    pool.addSkidMark(2, 0, 0);
    pool.addSkidMark(3, 0, 0);
    expect(pool.mesh.instanceMatrix.version).toBeGreaterThan(mv);
    expect(pool.mesh.instanceColor?.version ?? 0).toBeGreaterThan(cv);
    expectMatrix(pool, 0, decalMatrix(3, 0, 0, 1, 1));
    expectMatrix(pool, 1, decalMatrix(2, 0, 0, 1, 1));
  });
});

describe('SmokeShading 精密検証', () => {
  it('ノイズテクスチャは繰り返し・線形補間・ミップマップなしで GPU 転送対象にする', () => {
    const tex = getSmokeNoiseTexture();
    expect(tex).toBe(getSmokeShadingUniforms().uSmokeNoise.value);
    expect(tex.wrapS).toBe(THREE.RepeatWrapping);
    expect(tex.wrapT).toBe(THREE.RepeatWrapping);
    expect(tex.magFilter).toBe(THREE.LinearFilter);
    expect(tex.minFilter).toBe(THREE.LinearFilter);
    expect(tex.generateMipmaps).toBe(false);
    expect(tex.version).toBeGreaterThan(0);
    expect(getSmokeShadingUniforms().uSmokeSunDir.value.length()).toBeCloseTo(1, 9);
  });

  it('シェーダ関数は domain の定数を GLSL の小数リテラルとして埋め込む', () => {
    const src = SMOKE_SHADING_FRAGMENT_FUNCS;
    expect(src).toContain('q * 0.22 + seed');
    expect(src).toContain('1.0 - 0.9 * dot(q, q)');
    expect(src).toContain('life * 0.72');
    expect(src).toContain('e0 + 0.38');
    expect(src).toContain('return 0.5 + 0.5 * h;');
    expect(src).not.toMatch(/\d\.\d+\.0/);
  });
});
