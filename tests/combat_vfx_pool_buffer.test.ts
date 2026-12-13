import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CombatVfxPool, resolveVfxBaseHeight } from '../src/game-app/engine/vfx/CombatVfxPool';
import { RENDER_LAYERS } from '../src/shared/LightingShadowSystem';

// CombatVfxPool のプール（InstancedMesh + GPU 属性）が、粒子 1 つの生成パラメータを
// GPU 物理用の属性へ正しく書き込み、遅延・寿命を数えることを検証する。

type Pool = CombatVfxPool['additivePool'];
type Init = Parameters<Pool['allocate']>[0];

const COMMON_INC = '#include <common>';
const VFX_Y = RENDER_LAYERS.VFX.yOffset;

/**
 * 生成パラメータ（既定値に上書き）。
 * @param over 上書きする値
 * @returns allocate に渡す値
 */
function init(over: Partial<Init> = {}): Init {
  return {
    kind: 'spark',
    x: 3,
    y: 4,
    z: 0.5,
    vx: 1,
    vy: 2,
    vz: 3,
    delay: 0,
    ttl: 0.5,
    startScale: 0.6,
    endScale: 0.2,
    rotation: 0.7,
    spin: 1.5,
    startAlpha: 0.9,
    horizontal: false,
    gravity: 9,
    bounce: 0.4,
    colorHex: 0x336699,
    ...over,
  };
}

/**
 * インスタンス i の属性 4 成分を読む。
 * @param pool プール
 * @param name 属性名
 * @param i インスタンス番号
 * @returns 4 成分
 */
function attr4(pool: Pool, name: string, i: number): number[] {
  const a = pool.mesh.geometry.getAttribute(name) as THREE.InstancedBufferAttribute;
  return Array.from((a.array as Float32Array).slice(i * 4, i * 4 + 4));
}

/**
 * Float32 精度での一致を確認する。
 * @param actual 実測
 * @param expected 期待値
 */
function expectClose(actual: number[], expected: number[]): void {
  expect(actual).toHaveLength(expected.length);
  expected.forEach((e, k) => expect(actual[k], `[${k}]`).toBeCloseTo(e, 5));
}

/**
 * インスタンス行列を位置・回転・拡縮へ分解する。
 * @param pool プール
 * @param i インスタンス番号
 * @returns 位置・回転・拡縮
 */
function decompose(pool: Pool, i: number) {
  const m = new THREE.Matrix4();
  pool.mesh.getMatrixAt(i, m);
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  m.decompose(p, q, s);
  return { p, r: new THREE.Euler().setFromQuaternion(q), s };
}

describe('resolveVfxBaseHeight', () => {
  it('固定標高があればそれを、なければ地面標高の関数を、どちらもなければ 0 を使う', () => {
    /**
     * 地面標高（テスト用）。
     * @param x ワールド X
     * @param y ワールド Y
     * @returns 標高
     */
    const at = (x: number, y: number) => x * 10 + y;
    expect(resolveVfxBaseHeight({ at, override: 2.5 }, 1, 2)).toBe(2.5);
    expect(resolveVfxBaseHeight({ at, override: 0 }, 1, 2)).toBe(0);
    expect(resolveVfxBaseHeight({ at, override: null }, 1, 2)).toBe(12);
    expect(resolveVfxBaseHeight({ at: null, override: null }, 1, 2)).toBe(0);
  });
});

describe('ParticlePoolBuffer の構築', () => {
  it('加算・通常の 2 プールを不透明度と合成方法で描き分け、全インスタンスを白・大きさ 0 で用意する', () => {
    const pool = new CombatVfxPool(8);
    expect(pool.group.children).toEqual([pool.additiveMesh, pool.alphaMesh]);
    expect(pool.additiveMesh).toBe(pool.additivePool.mesh);
    expect(pool.alphaMesh).toBe(pool.alphaPool.mesh);
    for (const [p, opacity, blending] of [
      [pool.additivePool, 0.95, THREE.AdditiveBlending],
      [pool.alphaPool, 0.82, THREE.NormalBlending],
    ] as const) {
      const mat = p.material;
      expect(mat.opacity).toBe(opacity);
      expect(mat.blending).toBe(blending);
      expect(mat.transparent).toBe(true);
      expect(mat.depthWrite).toBe(false);
      expect(mat.side).toBe(THREE.DoubleSide);
      expect(mat.color.getHex()).toBe(0xffffff);
      expect(p.mesh.count).toBe(8);
      expect(p.mesh.renderOrder).toBe(RENDER_LAYERS.VFX.renderOrder);
      expect(p.mesh.frustumCulled).toBe(false);
      expect(p.mesh.instanceMatrix.usage).toBe(THREE.DynamicDrawUsage);
      for (const name of ['aPosScale', 'aRotAlpha', 'aUvRect', 'aVelGrav', 'aTiming', 'aGpuExtra']) {
        const a = p.mesh.geometry.getAttribute(name) as THREE.InstancedBufferAttribute;
        expect(a.itemSize, name).toBe(4);
        expect(a.array, name).toHaveLength(8 * 4);
        expect(a.usage, name).toBe(THREE.DynamicDrawUsage);
      }
      for (let i = 0; i < 8; i++) {
        const { s } = decompose(p, i);
        expect(s.toArray()).toEqual([0, 0, 0]);
        const c = new THREE.Color();
        p.mesh.getColorAt(i, c);
        expect(c.getHex()).toBe(0xffffff);
      }
      expect(p.slots).toHaveLength(8);
      expect(p.slots.every((s) => !s.active)).toBe(true);
      expect(p.getActiveCount()).toBe(0);
    }
  });

  it('シェーダへ GPU 物理・UV 矩形・フェード・煙の陰影を差し込み、uTime を共有する', () => {
    const pool = new CombatVfxPool(4);
    const shader = {
      uniforms: {} as Record<string, THREE.IUniform>,
      vertexShader: '#include <common>\n#include <begin_vertex>\n#include <uv_vertex>\n#include <project_vertex>',
      fragmentShader: '#include <common>\n#include <color_fragment>',
    };
    pool.alphaPool.material.onBeforeCompile(
      shader as unknown as THREE.WebGLProgramParametersWithUniforms,
      null as never,
    );
    const v = shader.vertexShader;
    for (const snippet of [
      'uniform float uTime;',
      'attribute vec4 aPosScale;',
      'attribute vec4 aGpuExtra;',
      'varying float vInstanceAlpha;',
      'float gpuAge = uTime - aTiming.x;',
      'float blastFlag = floor(aGpuExtra.z / 10.0);',
      'vMapUv = vec2(aUvRect.x + fOff * aUvRect.z, aUvRect.y) + uv * aUvRect.zw;',
      'float gpuBounce = mod(aGpuExtra.z, 10.0);',
      'gl_Position = projectionMatrix * mvPosition;',
      'vSmoke = (isGpu && aGpuExtra.w > 1.5) ? 1.0 : 0.0;',
      'varying vec3 vSmokeAxZ;',
      'mat3 smokeBasis = mat3(modelMatrix) * mat3(instanceMatrix);',
    ]) {
      expect(v, snippet).toContain(snippet);
    }
    for (const inc of [COMMON_INC, '#include <begin_vertex>', '#include <uv_vertex>'])
      expect(v).toContain(inc);
    expect(v).not.toContain('#include <project_vertex>');
    // 差し込みは各 include の直後
    expect(v.indexOf('uniform float uTime;')).toBeGreaterThan(v.indexOf(COMMON_INC));
    expect(v.indexOf('float gpuAge')).toBeGreaterThan(v.indexOf('#include <begin_vertex>'));
    expect(v.indexOf('vMapUv =')).toBeGreaterThan(v.indexOf('#include <uv_vertex>'));
    const f = shader.fragmentShader;
    expect(f).toContain('diffuseColor.a *= vInstanceAlpha;');
    expect(f).toContain('diffuseColor.a *= smokeShadeAlpha(vSmokeQ, vSmokeSeed, vGpuT);');
    expect(f).toContain('varying float vGpuT;');
    expect(f).toContain('varying vec2 vSmokeQ;');
    expect(f).toContain('#include <color_fragment>');
    expect(f.indexOf('varying float vInstanceAlpha;')).toBeGreaterThan(f.indexOf(COMMON_INC));
    expect(f.indexOf('diffuseColor.a *= vInstanceAlpha;')).toBeGreaterThan(f.indexOf('#include <color_fragment>'));

    expect(shader.uniforms.uTime.value).toBe(0);
    pool.update(0.25);
    expect(shader.uniforms.uTime.value).toBeCloseTo(0.25, 10);
    pool.update(0.5);
    expect(shader.uniforms.uTime.value).toBeCloseTo(0.75, 10);
  });
});

describe('ParticlePoolBuffer.allocate', () => {
  it('位置・傾き・色と、GPU 物理用の速度・時刻・拡縮・回転・バウンド・UV を書き込む', () => {
    const pool = new CombatVfxPool(4);
    pool.setGroundHeightSource((x, y) => x + y * 0.1); // 3 + 0.4 = 3.4
    const p = pool.additivePool;
    pool.update(1.25); // GPU 時刻 1.25 から始める
    const versions = ['aPosScale', 'aRotAlpha', 'aUvRect', 'aVelGrav', 'aTiming', 'aGpuExtra'].map(
      (n) => (p.mesh.geometry.getAttribute(n) as THREE.InstancedBufferAttribute).version,
    );
    const mv = p.mesh.instanceMatrix.version;
    p.allocate(init({ delay: 0.1 }));

    const slot = p.slots[0];
    expect(slot.active).toBe(true);
    expect(slot.age).toBe(0);
    expect(slot.groundY).toBeCloseTo(3.4, 10);
    expect(slot.kind).toBe('spark');

    const { p: pos, r, s } = decompose(p, 0);
    expect(pos.x).toBeCloseTo(3, 5);
    expect(pos.y).toBeCloseTo(3.4 + VFX_Y + 0.5, 5);
    expect(pos.z).toBeCloseTo(4, 5);
    expect(r.x).toBeCloseTo(-Math.PI / 3, 5); // 立てた板はカメラ側へ 60° 傾ける
    expect(r.z).toBeCloseTo(0.7, 5);
    expectClose(s.toArray(), [1, 1, 1]);
    const c = new THREE.Color();
    p.mesh.getColorAt(0, c);
    expect(c.getHex()).toBe(0x336699);

    // 速度は (x, 高さ, y) の順。重力は w
    expectClose(attr4(p, 'aVelGrav', 0), [1, 3, 2, 9]);
    // 開始時刻 = 今 + 遅延、寿命、拡縮の始終
    expectClose(attr4(p, 'aTiming', 0), [1.35, 0.5, 0.6, 0.2]);
    // 回転速度、初期不透明度、バウンド係数、種類の印
    expectClose(attr4(p, 'aGpuExtra', 0), [1.5, 0.9, 0.4, 0]);
    expect(attr4(p, 'aRotAlpha', 0)[3]).toBe(1); // フレーム数
    // 平面位置・床の標高・最大の大きさ
    expectClose(attr4(p, 'aPosScale', 0), [3, 4, 3.4, 0.6]);
    // spark はアトラスの 3 行目 7 列目（8×4 セル）
    expectClose(attr4(p, 'aUvRect', 0), [6 / 8, 1 - 3 / 4, 1 / 8, 1 / 4]);

    const after = ['aPosScale', 'aRotAlpha', 'aUvRect', 'aVelGrav', 'aTiming', 'aGpuExtra'].map(
      (n) => (p.mesh.geometry.getAttribute(n) as THREE.InstancedBufferAttribute).version,
    );
    expect(after).toEqual(versions.map((v) => v + 1));
    expect(p.mesh.instanceMatrix.version).toBe(mv + 1);
  });

  it('寝かせた板・衝撃波の印・バウンド上限・最大拡縮・種類ごとのアトラスと印', () => {
    const pool = new CombatVfxPool(8);
    const p = pool.additivePool;
    p.allocate(init({ kind: 'blast_ring', horizontal: true, bounce: 0.3, startScale: 1, endScale: 5 }));
    p.allocate(init({ kind: 'fire_plume', bounce: 25 }));
    p.allocate(init({ kind: 'smoke_plume', ttl: 0 }));
    p.allocate(init({ kind: 'fireball' }));
    p.allocate(init({ kind: 'debris' }));

    expect(decompose(p, 0).r.x).toBeCloseTo(-Math.PI / 2, 5);
    expectClose(attr4(p, 'aGpuExtra', 0).slice(2), [10.3, 0]);
    expect(attr4(p, 'aPosScale', 0)[3]).toBe(5);
    expectClose(attr4(p, 'aUvRect', 0), [7 / 8, 1 - 2 / 4, 1 / 8, 1 / 4]);

    expectClose(attr4(p, 'aGpuExtra', 1).slice(2), [9.9, 1]); // バウンドは 9.9 まで、炎柱の印 1
    expect(attr4(p, 'aRotAlpha', 1)[3]).toBe(8);
    expectClose(attr4(p, 'aUvRect', 1), [0, 1 - 1 / 4, 1 / 8, 1 / 4]);

    expect(attr4(p, 'aGpuExtra', 2)[3]).toBe(2); // 煙の印
    expect(attr4(p, 'aTiming', 2)[1]).toBeCloseTo(0.001, 6); // 寿命 0 でも 0 除算しない
    expect(attr4(p, 'aRotAlpha', 2)[3]).toBe(4);
    expectClose(attr4(p, 'aUvRect', 2), [0, 1 - 3 / 4, 1 / 8, 1 / 4]);

    expect(attr4(p, 'aRotAlpha', 3)[3]).toBe(6);
    expectClose(attr4(p, 'aUvRect', 3), [0, 1 - 2 / 4, 1 / 8, 1 / 4]);
    expectClose(attr4(p, 'aUvRect', 4), [0, 0, 1 / 8, 1 / 4]);
  });

  it('リングバッファで古いスロットから上書きする', () => {
    const pool = new CombatVfxPool(3);
    const p = pool.alphaPool;
    for (let i = 0; i < 4; i++) p.allocate(init({ x: i }));
    expect(p.slots.map((s) => s.x)).toEqual([3, 1, 2]);
    expect(attr4(p, 'aPosScale', 0)[0]).toBe(3);
  });

  it('固定標高があれば地面標高の代わりに使い、解除すると地面に戻る', () => {
    const pool = new CombatVfxPool(4);
    pool.setGroundHeightSource(() => 7);
    pool.setSpawnBaseHeight(1.5);
    pool.alphaPool.allocate(init());
    pool.additivePool.allocate(init());
    expect(pool.alphaPool.slots[0].groundY).toBe(1.5);
    expect(pool.additivePool.slots[0].groundY).toBe(1.5);
    pool.setSpawnBaseHeight(null);
    pool.alphaPool.allocate(init());
    expect(pool.alphaPool.slots[1].groundY).toBe(7);
    pool.setGroundHeightSource(null);
    pool.alphaPool.allocate(init());
    expect(pool.alphaPool.slots[2].groundY).toBe(0);
  });
});

describe('ParticlePoolBuffer.update', () => {
  it('遅延が明けるまでは数えず、寿命に達したら非アクティブにする', () => {
    const pool = new CombatVfxPool(4);
    const p = pool.additivePool;
    p.allocate(init({ delay: 0.2, ttl: 0.3, kind: 'fireball' }));
    p.allocate(init({ ttl: 0.25, kind: 'spark' }));

    pool.update(0.1);
    expect(pool.getActiveCount('additive')).toBe(1); // spark のみ
    expect(p.slots[0].delay).toBeCloseTo(0.1, 10);
    expect(p.slots[0].age).toBe(0);
    expect(p.slots[1].age).toBeCloseTo(0.1, 10);

    pool.update(0.1); // fireball の遅延がちょうど明ける（まだ数えない）
    expect(pool.getActiveCount('additive')).toBe(1);
    expect(pool.hasActiveKind('fireball')).toBe(true);

    pool.update(0.05); // fireball 経過 0.05、spark 0.25 で寿命
    expect(p.slots[1].active).toBe(false);
    expect(pool.hasActiveKind('spark')).toBe(false);
    expect(pool.getActiveCount('additive')).toBe(1);

    pool.update(0.25); // fireball 経過 0.3 で寿命
    expect(pool.getActiveCount('additive')).toBe(0);
    expect(pool.hasActiveKind('fireball')).toBe(false);
  });

  it('アクティブ数はプールごとに数え、種類の判定は両プールを見る', () => {
    const pool = new CombatVfxPool(4);
    pool.alphaPool.allocate(init({ kind: 'debris' }));
    pool.alphaPool.allocate(init({ kind: 'debris' }));
    pool.additivePool.allocate(init({ kind: 'spark' }));
    pool.update(0.01);
    expect(pool.getActiveCount('alpha')).toBe(2);
    expect(pool.getActiveCount('additive')).toBe(1);
    expect(pool.hasActiveKind('debris')).toBe(true);
    expect(pool.hasActiveKind('spark')).toBe(true);
    expect(pool.hasActiveKind('blood_spark')).toBe(false);
  });
});

describe('マテリアル設定', () => {
  it('煙の陰影は通常合成プールだけに define で切り替え、変化があるときだけ再コンパイルする', () => {
    const pool = new CombatVfxPool(4);
    const mat = pool.alphaPool.material;
    const v0 = mat.version;
    pool.setSmokeShading(true);
    expect(mat.defines).toHaveProperty('SMOKE_SHADING', '');
    expect(mat.version).toBe(v0 + 1);
    pool.setSmokeShading(true);
    expect(mat.version).toBe(v0 + 1);
    pool.setSmokeShading(false);
    expect(mat.defines).not.toHaveProperty('SMOKE_SHADING');
    expect(mat.version).toBe(v0 + 2);
    pool.setSmokeShading(false);
    expect(mat.version).toBe(v0 + 2);
    expect(pool.additivePool.material.defines ?? {}).not.toHaveProperty('SMOKE_SHADING');
  });

  it('アトラスは両プールへ設定し、同じテクスチャなら再コンパイルしない', () => {
    const pool = new CombatVfxPool(4);
    const tex = new THREE.Texture();
    const mats = [pool.additivePool.material, pool.alphaPool.material];
    const v0 = mats.map((m) => m.version);
    pool.setAtlasTexture(tex);
    expect(mats.map((m) => m.map)).toEqual([tex, tex]);
    expect(mats.map((m) => m.version)).toEqual(v0.map((v) => v + 1));
    pool.setAtlasTexture(tex);
    expect(mats.map((m) => m.version)).toEqual(v0.map((v) => v + 1));
    pool.setAtlasTexture(undefined);
    expect(mats.map((m) => m.map)).toEqual([null, null]);
    expect(mats.map((m) => m.version)).toEqual(v0.map((v) => v + 2));
  });
});
