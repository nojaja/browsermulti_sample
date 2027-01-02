import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { ExplosionVFX, ExplosionVfxManager } from '../../../../src/game-app/engine/vfx/ExplosionVfx';
import { EXPLOSION_SPECS } from '../../../../src/game-app/game/constants';
import type { ExplosionEvent } from '../../../../src/game-app/game/WorldState';
import { RENDER_LAYERS } from '../../../../src/shared/LightingShadowSystem';

// 爆発 VFX の各層（照り返し・閃光・衝撃波・火球・火花）の配置とアニメーション式を、乱数を固定して数値で検証する。

const R = 0.25; // 固定する Math.random の値
const VFX_ORDER = RENDER_LAYERS.VFX.renderOrder;

/**
 * 乱数を固定して爆発 VFX を作る。
 * @param opts コンストラクタのオプション
 * @returns 生成した VFX
 */
function makeVfx(opts: ConstructorParameters<typeof ExplosionVFX>[1] = {}): ExplosionVFX {
  const random = vi.spyOn(Math, 'random').mockReturnValue(R);
  try {
    return new ExplosionVFX(new THREE.Vector3(1, 2, 3), opts);
  } finally {
    random.mockRestore();
  }
}

/**
 * 子要素をメッシュ／ポイントに分けて取り出す。
 * @param vfx 爆発 VFX
 * @returns 照り返し・閃光・リング・火球・火花
 */
function layers(vfx: ExplosionVFX) {
  const meshes = vfx.group.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh);
  const rings = vfx.hasShockwave ? meshes.slice(2, 4) : [];
  return {
    glow: meshes[0],
    flash: meshes[1],
    rings,
    fireballs: meshes.slice(2 + rings.length),
    sparks: vfx.group.children.find((c): c is THREE.Points => c instanceof THREE.Points)!,
  };
}

/**
 * メッシュのシェーダマテリアル。
 * @param m メッシュ
 * @returns マテリアル
 */
const shader = (m: THREE.Object3D) => (m as THREE.Mesh).material as THREE.ShaderMaterial;

/**
 * 乱数 R 固定時の火球 i の生成パラメータ（仕様式）。
 * @param i 火球番号
 * @param total 火球数
 * @param rs 規模倍率
 * @returns 位置・遅延・寿命・大きさ・速度
 */
function fireballSpec(i: number, total: number, rs: number) {
  const isCore = i < 2;
  const angle = (i / total) * Math.PI * 2 + R * 0.6;
  const offset = isCore ? 0.35 : 0.7 + R * 0.65;
  const spread = (isCore ? 0.6 : 2.2 + R * 2.4) * rs;
  return {
    y: 0.1 + i * 0.025,
    x0: Math.cos(angle) * offset * rs,
    z0: Math.sin(angle) * offset * rs,
    delay: i * 0.028,
    life: 0.52 + R * 0.32,
    maxScale: (isCore ? 4.4 + R * 1.4 : 3.0 + R * 2.2) * rs,
    rotSpeed: (R - 0.5) * 3.0,
    velX: Math.cos(angle) * spread,
    velZ: Math.sin(angle) * spread,
  };
}

describe('ExplosionVFX の構成', () => {
  it('爆風半径とクラス既定半径の大きい方から規模倍率を決め、下限は 0.75', () => {
    /**
     * 経過 0 秒の照り返しの大きさから規模倍率を求める。
     * @param opts コンストラクタのオプション
     * @returns 規模倍率
     */
    const glowScaleAt0 = (opts: ConstructorParameters<typeof ExplosionVFX>[1]) => {
      const vfx = makeVfx(opts);
      vfx.update(0);
      const s = layers(vfx).glow.scale.x / 9.0;
      vfx.dispose();
      return s;
    };
    expect(glowScaleAt0({ explosionClass: 'EXPLODE_NORMAL', radius: 30 })).toBeCloseTo(4, 10);
    expect(glowScaleAt0({ explosionClass: 'EXPLODE_NORMAL' })).toBeCloseTo(
      (EXPLOSION_SPECS.EXPLODE_NORMAL.radiusMeters * 0.8) / 7.5,
      10,
    );
    expect(glowScaleAt0({})).toBeCloseTo((EXPLOSION_SPECS.EXPLODE_NORMAL.radiusMeters * 0.8) / 7.5, 10);
    expect(glowScaleAt0({ explosionClass: 'EXPLODE_SMALL', radius: 1 })).toBe(0.75);
  });

  it('各層は地面に寝かせた加算合成の板で、高さが層ごとにずれる', () => {
    const vfx = makeVfx({ explosionClass: 'EXPLODE_NORMAL', radius: 30 });
    expect(vfx.group.position.toArray()).toEqual([1, 2, 3]);
    const { glow, flash, rings, fireballs, sparks } = layers(vfx);
    const planes = [glow, flash, ...rings, ...fireballs];
    for (const m of planes) {
      expect(m.rotation.x).toBeCloseTo(-Math.PI / 2, 10);
      expect(m.renderOrder).toBe(VFX_ORDER);
      expect(m.frustumCulled).toBe(false);
      const mat = shader(m);
      expect(mat.transparent).toBe(true);
      expect(mat.depthWrite).toBe(false);
      expect(mat.blending).toBe(THREE.AdditiveBlending);
      expect(mat.vertexShader).toContain('gl_Position');
      expect(mat.fragmentShader).toContain('gl_FragColor');
      expect(mat.fragmentShader).toContain('uniform float uProgress');
    }
    expect(glow.position.y).toBeCloseTo(0.02, 10);
    expect(flash.position.y).toBeCloseTo(0.08, 10);
    expect(shader(flash).uniforms.uSeed.value).toBe(R);
    expect(shader(flash).fragmentShader).toContain('uniform float uSeed');
    expect(rings.map((r) => r.position.y)).toEqual([0.05, 0.04]);
    expect(rings.map((r) => shader(r).uniforms.uTintMix.value)).toEqual([1.0, 0.15]);
    expect(rings.every((r) => !r.visible)).toBe(true);
    expect(shader(rings[0]).fragmentShader).toContain('uniform float uTintMix');
    // 照り返し・閃光・衝撃波・火球はそれぞれ別のシェーダ
    expect(new Set([glow, flash, rings[0], fireballs[0]].map((m) => shader(m).fragmentShader)).size).toBe(4);

    expect(sparks.position.y).toBe(0.25);
    expect(sparks.renderOrder).toBe(VFX_ORDER);
    expect(sparks.frustumCulled).toBe(false);
    const sm = sparks.material as THREE.ShaderMaterial;
    expect(sm.transparent).toBe(true);
    expect(sm.depthWrite).toBe(false);
    expect(sm.vertexShader).toContain('attribute vec3 aVelocity');
    expect(sm.vertexShader).toContain('gl_PointSize');
    expect(sm.fragmentShader).toContain('gl_FragColor');
    expect(sm.uniforms.uTime.value).toBe(0);
    vfx.dispose();
  });

  it('火球は扇状に等間隔で並び、中心2枚は近く小さく遅い', () => {
    const rs = 4;
    const vfx = makeVfx({ explosionClass: 'EXPLODE_NORMAL', radius: 30 });
    const { fireballs } = layers(vfx);
    expect(fireballs).toHaveLength(10);
    fireballs.forEach((fb, i) => {
      const s = fireballSpec(i, 10, rs);
      expect(fb.visible).toBe(false);
      expect(fb.position.y, `fb${i}`).toBeCloseTo(s.y, 10);
      expect(fb.position.x, `fb${i}`).toBeCloseTo(s.x0, 10);
      expect(fb.position.z, `fb${i}`).toBeCloseTo(s.z0, 10);
      expect(fb.rotation.z, `fb${i}`).toBeCloseTo(R * Math.PI * 2, 10);
      expect(shader(fb).uniforms.uSeed.value).toBe(R * 10);
    });
    vfx.dispose();
  });

  it('火花は規模倍率の平方根で速度が伸び、大きさ・寿命は乱数で決まる', () => {
    const rs = 4;
    const vfx = makeVfx({ explosionClass: 'EXPLODE_NORMAL', radius: 30 });
    const geo = layers(vfx).sparks.geometry;
    const n = vfx.sparkCount;
    expect(geo.getAttribute('position').array).toHaveLength(n * 3);
    expect(geo.getAttribute('position').itemSize).toBe(3);
    const vel = geo.getAttribute('aVelocity').array as Float32Array;
    const size = geo.getAttribute('aSize').array as Float32Array;
    const life = geo.getAttribute('aLife').array as Float32Array;
    expect(vel).toHaveLength(n * 3);
    expect(size).toHaveLength(n);
    expect(life).toHaveLength(n);
    const ss = Math.sqrt(rs);
    const angle = R * Math.PI * 2;
    const speed = (8 + R * 20) * ss;
    for (const i of [0, n - 1]) {
      expect(vel[i * 3]).toBeCloseTo(Math.cos(angle) * speed, 4);
      expect(vel[i * 3 + 1]).toBeCloseTo((2 + R * 4) * ss, 4);
      expect(vel[i * 3 + 2]).toBeCloseTo(Math.sin(angle) * speed, 4);
      expect(size[i]).toBeCloseTo(0.35 + R * 0.55, 6);
      expect(life[i]).toBeCloseTo(0.45 + R * 0.5, 6);
    }
    vfx.dispose();
  });
});

describe('ExplosionVFX.update', () => {
  it('照り返しは 1.05 秒かけて広がり、以降は最大で止まる。再生中だけ true を返す', () => {
    const rs = 4;
    const vfx = makeVfx({ explosionClass: 'EXPLODE_NORMAL', radius: 30 });
    const { glow, sparks } = layers(vfx);
    expect(vfx.update(0.21)).toBe(true);
    expect(shader(glow).uniforms.uProgress.value).toBeCloseTo(0.2, 10);
    expect(glow.scale.x).toBeCloseTo((9 + 0.2 * 4.5) * rs, 10);
    expect(glow.scale.y).toBeCloseTo((9 + 0.2 * 4.5) * rs, 10);
    expect(glow.scale.z).toBe(1);
    expect((sparks.material as THREE.ShaderMaterial).uniforms.uTime.value).toBeCloseTo(0.21, 10);
    expect(vfx.update(2)).toBe(false);
    expect(shader(glow).uniforms.uProgress.value).toBe(1);
    expect(glow.scale.x).toBeCloseTo(13.5 * rs, 10);

    const end = makeVfx({});
    expect(end.update(1.05)).toBe(false);
    const almost = makeVfx({});
    expect(almost.update(1.04)).toBe(true);
  });

  it('閃光は 0.26 秒で二次イーズアウトに広がって消える', () => {
    const rs = 4;
    const vfx = makeVfx({ explosionClass: 'EXPLODE_NORMAL', radius: 30 });
    const { flash } = layers(vfx);
    vfx.update(0.13);
    expect(flash.visible).toBe(true);
    expect(shader(flash).uniforms.uProgress.value).toBeCloseTo(0.5, 10);
    expect(flash.scale.x).toBeCloseTo((3 + 0.75 * 7.5) * rs, 10);
    expect(flash.scale.y).toBeCloseTo((3 + 0.75 * 7.5) * rs, 10);
    expect(flash.scale.z).toBe(1);

    const atEnd = makeVfx({ explosionClass: 'EXPLODE_NORMAL', radius: 30 });
    const f2 = layers(atEnd).flash;
    atEnd.update(0.26);
    expect(f2.visible).toBe(false);
    expect(shader(f2).uniforms.uProgress.value).toBe(0); // 消えたフレームは更新しない
  });

  it('2本の衝撃波は遅延・時間・最大倍率が異なり、三次イーズアウトで広がる', () => {
    const rs = 4;
    /**
     * 生成して age 秒進めた層を返す。
     * @param age 経過秒
     * @returns 層
     */
    const at = (age: number) => {
      const vfx = makeVfx({ explosionClass: 'EXPLODE_NORMAL', radius: 30 });
      vfx.update(age);
      return layers(vfx).rings;
    };
    /**
     * 三次イーズアウト。
     * @param t 進行度
     * @returns イーズ後の値
     */
    const ease = (t: number) => 1 - (1 - t) ** 3;

    let [r0, r1] = at(0.03);
    expect(r0.visible).toBe(true);
    expect(r1.visible).toBe(false);
    expect(shader(r0).uniforms.uProgress.value).toBeCloseTo(0.03 / 0.42, 10);
    expect(r0.scale.x).toBeCloseTo((1 + ease(0.03 / 0.42) * 9.2) * rs, 10);
    expect(r0.scale.y).toBeCloseTo((1 + ease(0.03 / 0.42) * 9.2) * rs, 10);
    expect(r0.scale.z).toBe(1);

    [, r1] = at(0.06); // 2本目の開始ちょうど
    expect(r1.visible).toBe(true);
    expect(shader(r1).uniforms.uProgress.value).toBe(0);
    expect(r1.scale.x).toBeCloseTo(rs, 10);

    [, r1] = at(0.3);
    const t1 = (0.3 - 0.06) / 0.56;
    expect(shader(r1).uniforms.uProgress.value).toBeCloseTo(t1, 10);
    expect(r1.scale.x).toBeCloseTo((1 + ease(t1) * 7.6) * rs, 10);

    [r0, r1] = at(0.42); // 1本目の終了ちょうど
    expect(r0.visible).toBe(false);
    expect(r1.visible).toBe(true);
    [, r1] = at(0.62);
    expect(r1.visible).toBe(false);
  });

  it('衝撃波なしのクラスはリングを持たない', () => {
    const vfx = makeVfx({ explosionClass: 'EXPLODE_NO_RING' });
    expect(vfx.hasShockwave).toBe(false);
    expect(layers(vfx).fireballs).toHaveLength(8);
    vfx.update(0.1);
    vfx.dispose();
  });

  it('火球は遅延後に現れ、寿命の間だけ拡大・回転・飛散する', () => {
    const rs = 4;
    const total = 10;
    const vfx = makeVfx({ explosionClass: 'EXPLODE_NORMAL', radius: 30 });
    const { fireballs } = layers(vfx);
    const dt = 0.1;
    vfx.update(dt);
    fireballs.forEach((fb, i) => {
      const s = fireballSpec(i, total, rs);
      const local = dt - s.delay;
      if (local < 0) {
        expect(fb.visible, `fb${i}`).toBe(false);
        expect(fb.position.x).toBeCloseTo(s.x0, 10);
        return;
      }
      const p = local / s.life;
      expect(fb.visible, `fb${i}`).toBe(true);
      expect(shader(fb).uniforms.uProgress.value).toBeCloseTo(p, 10);
      const scale = (0.4 + Math.sin(p * Math.PI * 0.72) * 0.98) * s.maxScale;
      expect(fb.scale.x, `fb${i}`).toBeCloseTo(scale, 10);
      expect(fb.scale.y, `fb${i}`).toBeCloseTo(scale, 10);
      expect(fb.scale.z).toBe(1);
      expect(fb.rotation.z, `fb${i}`).toBeCloseTo(R * Math.PI * 2 + s.rotSpeed * dt, 10);
      expect(fb.position.x, `fb${i}`).toBeCloseTo(s.x0 + s.velX * dt * (1 - p * 0.6), 10);
      expect(fb.position.z, `fb${i}`).toBeCloseTo(s.z0 + s.velZ * dt * (1 - p * 0.6), 10);
    });
    // 3 枚目（遅延 0.056）以降の一部は 0.1 秒では見えている、4 枚目（0.084）も見える、5 枚目（0.112）はまだ
    expect(fireballs.map((f) => f.visible)).toEqual([true, true, true, true, false, false, false, false, false, false]);
  });

  it('火球は遅延ちょうどで現れ、寿命ちょうどまで見え、それを過ぎると消える', () => {
    const life = 0.52 + R * 0.32;
    /**
     * 生成して age 秒進めた層を返す。
     * @param age 経過秒
     * @returns 層
     */
    const at = (age: number) => {
      const vfx = makeVfx({ explosionClass: 'EXPLODE_NORMAL', radius: 30 });
      vfx.update(age);
      return layers(vfx).fireballs;
    };
    expect(at(0.028)[1].visible).toBe(true);
    expect(at(0.027)[1].visible).toBe(false);
    expect(at(life)[0].visible).toBe(true);
    expect(at(life + 0.001)[0].visible).toBe(false);
  });
});

describe('ExplosionVFX.dispose', () => {
  /**
   * VFX が持つ全ジオメトリ・マテリアルの dispose を監視する。
   * @param vfx 爆発 VFX
   * @returns 監視対象（plane: 共有板、others: その他）
   */
  function spyAll(vfx: ExplosionVFX) {
    const { glow, flash, rings, fireballs, sparks } = layers(vfx);
    const plane = vi.spyOn(glow.geometry, 'dispose');
    const others = [
      ...[glow, flash, ...rings, ...fireballs].map((m) => vi.spyOn(shader(m), 'dispose')),
      vi.spyOn(sparks.geometry, 'dispose'),
      vi.spyOn(sparks.material as THREE.ShaderMaterial, 'dispose'),
    ];
    return { plane, others };
  }

  it('自前の板ジオメトリと全マテリアル・火花バッファを解放する', () => {
    const vfx = makeVfx({ explosionClass: 'EXPLODE_LARGE' });
    const { plane, others } = spyAll(vfx);
    vfx.dispose();
    expect(plane).toHaveBeenCalledTimes(1);
    for (const s of others) expect(s).toHaveBeenCalledTimes(1);
  });

  it('共有の板ジオメトリは解放しない', () => {
    const shared = new THREE.PlaneGeometry(1, 1);
    const vfx = makeVfx({ sharedPlaneGeo: shared });
    expect(layers(vfx).glow.geometry).toBe(shared);
    const { plane, others } = spyAll(vfx);
    vfx.dispose();
    expect(plane).not.toHaveBeenCalled();
    for (const s of others) expect(s).toHaveBeenCalledTimes(1);
  });
});

describe('ExplosionVfxManager', () => {
  /**
   * 爆発イベント。
   * @param over 上書きする値
   * @returns イベント
   */
  const evt = (over: Partial<ExplosionEvent> = {}): ExplosionEvent =>
    ({
      eventId: 1,
      x: 30,
      y: 40,
      z: 2,
      radius: 10,
      explosionClass: 'EXPLODE_SMALL',
      attackerId: null,
      ...over,
    }) as ExplosionEvent;

  it('イベントの (x, y, 高さ z) を Three.js の (x, VFX高さ + z, y) に置き、クラスと半径を渡す', () => {
    const m = new ExplosionVfxManager();
    const vfx = m.spawn(evt());
    expect(vfx.group.position.x).toBe(30);
    expect(vfx.group.position.y).toBeCloseTo(RENDER_LAYERS.VFX.yOffset + 2, 10);
    expect(vfx.group.position.z).toBe(40);
    expect(vfx.fireballCount).toBe(6); // SMALL
    vfx.update(0);
    expect(layers(vfx).glow.scale.x).toBeCloseTo(9 * (10 / 7.5), 10);
    m.dispose();
  });

  it('終わった爆発だけを外し、続いている爆発は残す', () => {
    const m = new ExplosionVfxManager();
    const a = m.spawn(evt({ eventId: 1 }));
    m.update(0.6);
    const b = m.spawn(evt({ eventId: 2 }));
    const c = m.spawn(evt({ eventId: 3 }));
    m.update(0.6); // a だけ終了
    expect(m.activeCount).toBe(2);
    expect(m.group.children).toEqual([b.group, c.group]);
    expect(m.group.children).not.toContain(a.group);
    m.dispose();
  });

  it('dispose で再生中の爆発・ウォームアップ用ダミー・共有ジオメトリをすべて解放する', () => {
    const m = new ExplosionVfxManager();
    const vfx = m.spawn(evt());
    const shared = layers(vfx).glow.geometry;
    const vfxDispose = vi.spyOn(vfx, 'dispose');
    m.warmUp(() => {});
    const dummy = m.group.children.find((g) => g !== vfx.group)!;
    const dummyMat = vi.spyOn(shader(dummy.children[0]), 'dispose');
    const sharedDispose = vi.spyOn(shared, 'dispose');
    m.dispose();
    expect(vfxDispose).toHaveBeenCalledTimes(1);
    expect(dummyMat).toHaveBeenCalledTimes(1);
    expect(sharedDispose).toHaveBeenCalledTimes(1);
    expect(m.group.children).toHaveLength(0);
    expect(m.activeCount).toBe(0);

    // ダミー破棄後のウォームアップは新しいダミーを作る
    m.warmUp(() => {});
    expect(m.group.children).toHaveLength(1);
  });

  it('ウォームアップ中だけダミーを表示し、コンパイルが失敗しても非表示に戻す', () => {
    const m = new ExplosionVfxManager();
    let visibleDuring = false;
    m.warmUp(() => {
      visibleDuring = m.group.children[0].visible;
    });
    expect(visibleDuring).toBe(true);
    const dummy = m.group.children[0];
    expect(dummy.visible).toBe(false);
    expect(dummy.position.toArray()).toEqual([0, RENDER_LAYERS.VFX.yOffset, 0]);
    expect(dummy.children.filter((c) => c instanceof THREE.Mesh)).toHaveLength(2 + 2 + 10); // NORMAL
    expect(() =>
      m.warmUp(() => {
        throw new Error('compile failed');
      }),
    ).toThrow('compile failed');
    expect(dummy.visible).toBe(false);
    m.dispose();
  });
});
