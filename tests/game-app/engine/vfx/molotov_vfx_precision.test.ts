import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { type MolotovFireZoneSample, MolotovVfxManager } from '../../../../src/game-app/engine/vfx/MolotovVfx';
import { RENDER_LAYERS } from '../../../../src/shared/LightingShadowSystem';

// 火炎瓶 VFX の配置・アニメーション・火花物理を、乱数を固定して数値で検証する。

const R = 0.125; // 固定する Math.random の値（角度 = π/4 になり X/Z 両成分が出る）
const VFX = RENDER_LAYERS.VFX;
const DECAL = RENDER_LAYERS.DECAL;
const SHADOW = RENDER_LAYERS.SHADOW;

/**
 * 乱数を固定して処理を実行する。
 * @param fn 実行する処理
 * @returns 処理の戻り値
 */
function withRandom<T>(fn: () => T): T {
  const random = vi.spyOn(Math, 'random').mockReturnValue(R);
  try {
    return fn();
  } finally {
    random.mockRestore();
  }
}

/**
 * 処理の前後で group に増えた子要素を返す。
 * @param m マネージャ
 * @param fn 実行する処理
 * @returns 追加された子要素
 */
function added(m: MolotovVfxManager, fn: () => void): THREE.Object3D[] {
  const before = new Set(m.group.children);
  withRandom(fn);
  return m.group.children.filter((c) => !before.has(c));
}

/**
 * メッシュのシェーダマテリアル。
 * @param o メッシュ
 * @returns マテリアル
 */
const mat = (o: THREE.Object3D) => (o as THREE.Mesh).material as THREE.ShaderMaterial;
/**
 * トレイルの Points。
 * @param m マネージャ
 * @returns Points
 */
const trailOf = (m: MolotovVfxManager) => m.group.children[0] as THREE.Points;
/**
 * Points の属性。
 * @param p Points
 * @param name 属性名
 * @returns 属性
 */
const attr = (p: THREE.Points, name: string) => p.geometry.getAttribute(name) as THREE.BufferAttribute;

/**
 * 延焼ゾーン。
 * @param over 上書きする値
 * @returns ゾーン
 */
const zone = (over: Partial<MolotovFireZoneSample> = {}): MolotovFireZoneSample => ({
  id: 'z1',
  x: 3,
  y: 4,
  groundZ: 1,
  radius: 2,
  ttl: 8,
  maxTtl: 8,
  ...over,
});

describe('MolotovVfxManager の構築', () => {
  it('寝かせた共有板・円形の影・128 粒のトレイルを用意し、トレイルは最初は非表示', () => {
    const m = new MolotovVfxManager();
    const trail = trailOf(m);
    expect(trail).toBeInstanceOf(THREE.Points);
    expect(trail.renderOrder).toBe(VFX.renderOrder + 1);
    expect(trail.frustumCulled).toBe(false);
    expect(trail.visible).toBe(false);
    const tm = trail.material as THREE.ShaderMaterial;
    expect(tm.transparent).toBe(true);
    expect(tm.depthWrite).toBe(false);
    expect(tm.blending).toBe(THREE.AdditiveBlending);
    expect(tm.vertexShader).toContain('gl_PointSize');
    expect(tm.fragmentShader).toContain('gl_FragColor');
    expect(attr(trail, 'position').array).toHaveLength(128 * 3);
    expect(attr(trail, 'aSize').array).toHaveLength(128);
    expect(attr(trail, 'aAlpha').array).toHaveLength(128);

    // 常駐グループ: 瓶・影 + 延焼パッチ6 + 焦げ跡・煙・火球・火花
    expect(m.warmGroup.visible).toBe(false);
    expect(m.group.children).toContain(m.warmGroup);
    expect(m.warmGroup.children).toHaveLength(2 + 6 + 4);
    expect(m.activeExplosionCount).toBe(0);
    expect(m.activeProjectileCount).toBe(0);

    const [bottle, shadow] = m.warmGroup.children as THREE.Mesh[];
    // 板は XZ 平面に寝かせてある（y 成分 0、z 方向に ±0.5）
    const bp = bottle.geometry.getAttribute('position');
    for (let i = 0; i < bp.count; i++) expect(Math.abs(bp.getY(i))).toBeLessThan(1e-9);
    expect(Math.max(...Array.from({ length: bp.count }, (_, i) => bp.getZ(i)))).toBeCloseTo(0.5, 9);
    // 板の上辺（ローカル +Y）は奥（-Z）へ倒す
    expect(bp.getY(0)).toBeCloseTo(0, 9);
    expect(bp.getZ(0)).toBeCloseTo(-0.5, 9);
    const sp = shadow.geometry.getAttribute('position');
    for (let i = 0; i < sp.count; i++) expect(Math.abs(sp.getY(i))).toBeLessThan(1e-9);
    expect(Math.max(...Array.from({ length: sp.count }, (_, i) => sp.getZ(i)))).toBeCloseTo(0.32, 6);
    expect(sp.getZ(5)).toBeCloseTo(-0.32, 6); // 円周 90° の頂点も奥へ倒れる
    m.dispose();
  });
});

describe('飛翔中の火炎瓶', () => {
  /**
   * 飛翔中の火炎瓶。
   * @param over 上書きする値
   * @returns サンプル
   */
  const sample = (over: Partial<{ id: string; x: number; y: number; z: number; groundZ: number }> = {}) => ({
    id: 'p1',
    x: 5,
    y: 7,
    z: 1.5,
    groundZ: 2,
    ...over,
  });

  it('瓶を (x, 地面 + 高さ, y) に置いて回し、影の濃さと大きさを高さで変える', () => {
    const m = new MolotovVfxManager({ pixelResolution: 32 });
    const [bottle, shadow] = added(m, () => m.syncProjectiles([sample()], 0.1)) as THREE.Mesh[];
    expect(m.activeProjectileCount).toBe(1);
    expect(bottle.position.toArray()).toEqual([5, 3.5, 7]);
    expect(bottle.rotation.y).toBeCloseTo(1.4, 10);
    expect(bottle.scale.toArray()).toEqual([1.45, 1.45, 1.45]);
    expect(bottle.renderOrder).toBe(VFX.renderOrder + 2);
    const bm = mat(bottle);
    expect(bm.transparent).toBe(true);
    expect(bm.depthWrite).toBe(false);
    expect(bm.side).toBe(THREE.DoubleSide);
    expect(bm.uniforms.uPixelRes.value).toBe(32);
    expect(bm.uniforms.uTime.value).toBe(0);
    expect(bm.vertexShader).toContain('gl_Position');
    expect(bm.fragmentShader).toContain('uniform float uTime');
    expect(bm.fragmentShader).toContain('float fbm4'); // 共通ノイズ

    expect(shadow.position.x).toBe(5);
    expect(shadow.position.y).toBeCloseTo(2 + SHADOW.yOffset, 10);
    expect(shadow.position.z).toBe(7);
    expect(shadow.renderOrder).toBe(SHADOW.renderOrder);
    const sm = shadow.material as THREE.MeshBasicMaterial;
    expect(sm.color.getHex()).toBe(0x000000);
    expect(sm.transparent).toBe(true);
    expect(sm.depthWrite).toBe(false);
    expect(sm.opacity).toBeCloseTo(0.33, 10); // 高さ 1.5 / 3 = 0.5 → lerp(0.5, 0.16)
    expect(shadow.scale.x).toBeCloseTo(0.825, 10); // lerp(1, 0.65)

    // 同じ ID は同じメッシュを使い回し、回転は積み上がる
    expect(added(m, () => m.syncProjectiles([sample({ z: 6 })], 0.1))).toHaveLength(0);
    expect(bottle.rotation.y).toBeCloseTo(2.8, 10);
    expect(sm.opacity).toBeCloseTo(0.16, 10); // 3m 以上は最も薄く小さい
    expect(shadow.scale.x).toBeCloseTo(0.65, 10);

    // 地面すれすれでも 5cm は浮かせる
    m.syncProjectiles([sample({ z: -1 })], 0.1);
    expect(bottle.position.y).toBeCloseTo(2.05, 10);
    expect(sm.opacity).toBeCloseTo(0.5 + (0.16 - 0.5) * (0.05 / 3), 10);
    m.dispose();
  });

  it('消えた火炎瓶の瓶と影を外して解放する', () => {
    const m = new MolotovVfxManager();
    const [bottle, shadow] = added(m, () => m.syncProjectiles([sample(), sample({ id: 'p2' })], 0.1)) as THREE.Mesh[];
    const bd = vi.spyOn(bottle.material as THREE.Material, 'dispose');
    const sd = vi.spyOn(shadow.material as THREE.Material, 'dispose');
    m.syncProjectiles([sample({ id: 'p2' })], 0.1);
    expect(m.activeProjectileCount).toBe(1);
    expect(m.group.children).not.toContain(bottle);
    expect(m.group.children).not.toContain(shadow);
    expect(bd).toHaveBeenCalledTimes(1);
    expect(sd).toHaveBeenCalledTimes(1);
    m.dispose();
  });

  it('飛翔中は 1 フレーム 2 粒の炎トレイルを出し、寿命に応じて縮み薄れる', () => {
    const m = new MolotovVfxManager();
    withRandom(() => m.syncProjectiles([sample()], 0.1));
    m.update(0.1);
    const trail = trailOf(m);
    expect(trail.visible).toBe(true);
    const pos = attr(trail, 'position');
    const size = attr(trail, 'aSize');
    const alpha = attr(trail, 'aAlpha');
    const maxLife = 0.22 + R * 0.18;
    const remain = 1 - 0.1 / maxLife;
    const ofs = R - 0.5;
    for (const i of [0, 1]) {
      expect(pos.getX(i)).toBeCloseTo(5 + ofs * 0.22 + ofs * 1.4 * 0.1, 5);
      expect(pos.getY(i)).toBeCloseTo(3.5 + ofs * 0.12 + (0.9 + R * 1.6) * 0.1, 5);
      expect(pos.getZ(i)).toBeCloseTo(7 + ofs * 0.22 + ofs * 1.4 * 0.1, 5);
      expect(size.getX(i)).toBeCloseTo((0.45 + R * 0.4) * (0.5 + 0.5 * remain), 5);
      expect(alpha.getX(i)).toBeCloseTo(remain, 5);
    }
    expect(alpha.getX(2)).toBe(0);
    expect(m.group.children.find((c) => (c as THREE.Mesh).position?.x === 5)).toBeDefined();
    const versions = [pos.version, size.version, alpha.version];
    // 瓶の時刻を進め、寿命を過ぎたら消える
    m.update(0.2);
    const bottle = m.group.children.find((c) => c instanceof THREE.Mesh && c.position.x === 5) as THREE.Mesh;
    expect(mat(bottle).uniforms.uTime.value).toBeCloseTo(0.3, 10);
    expect(alpha.getX(0)).toBe(0);
    expect(trail.visible).toBe(false);
    expect([pos.version, size.version, alpha.version]).toEqual(versions.map((v) => v + 1));
    m.dispose();
  });

  it('dt が 0 のフレームはトレイルを出さず、update(0 以下) は何もしない', () => {
    const m = new MolotovVfxManager();
    m.syncProjectiles([sample()], 0);
    m.update(0.05);
    expect(trailOf(m).visible).toBe(false);
    const bottle = m.group.children.find((c) => c instanceof THREE.Mesh && c.position.x === 5) as THREE.Mesh;
    expect(mat(bottle).uniforms.uTime.value).toBeCloseTo(0.05, 10);
    m.update(0);
    m.update(-1);
    expect(mat(bottle).uniforms.uTime.value).toBeCloseTo(0.05, 10);
    m.dispose();
  });

  it('トレイルは 128 粒のリングで、古い粒から上書きする', () => {
    const m = new MolotovVfxManager();
    for (let i = 0; i < 64; i++) withRandom(() => m.syncProjectiles([sample()], 0.1));
    m.update(1); // 全粒を寿命切れにする
    withRandom(() => m.syncProjectiles([sample()], 0.1)); // 0, 1 番を再利用
    m.update(0.01);
    const alpha = attr(trailOf(m), 'aAlpha');
    expect(alpha.getX(0)).toBeGreaterThan(0);
    expect(alpha.getX(1)).toBeGreaterThan(0);
    expect(alpha.getX(2)).toBe(0);
    expect(alpha.getX(127)).toBe(0);
    m.dispose();
  });
});

describe('着弾の小爆発', () => {
  it('焦げ跡・煙・火球・火花を半径に応じた大きさで置く（延焼なし）', () => {
    const m = new MolotovVfxManager();
    const [scorch, smoke, fire, sparks] = added(m, () => m.spawnSmallExplosion({ x: 3, y: 4, groundZ: 1, radius: 4 }));
    expect(m.activeExplosionCount).toBe(1);
    const base = 4 * 1.05;
    const seed = R * 100;

    expect(scorch.position.x).toBe(3);
    expect(scorch.position.y).toBeCloseTo(1 + DECAL.yOffset, 10);
    expect(scorch.position.z).toBe(4);
    expect(scorch.scale.x).toBeCloseTo(base, 10);
    expect(scorch.renderOrder).toBe(DECAL.renderOrder);
    const scm = mat(scorch);
    expect(scm.polygonOffset).toBe(true);
    expect(scm.polygonOffsetFactor).toBe(-1);
    expect(scm.blending).toBe(THREE.NormalBlending);
    expect(scm.transparent).toBe(true);
    expect(scm.depthWrite).toBe(false);
    expect(scm.uniforms.uAlpha.value).toBe(1);
    expect(scm.uniforms.uSeed.value).toBe(seed);
    expect(scm.uniforms.uPixelRes.value).toBe(40);
    expect(scm.fragmentShader).toContain('uniform float uAlpha');

    expect(smoke.position.y).toBeCloseTo(1 + VFX.yOffset - 0.04, 10);
    expect(smoke.scale.x).toBeCloseTo(base * 1.15, 10);
    expect(smoke.renderOrder).toBe(VFX.renderOrder);
    expect(mat(smoke).polygonOffset).toBe(false);
    expect(mat(smoke).polygonOffsetFactor).toBe(0);
    expect(mat(smoke).blending).toBe(THREE.NormalBlending);
    expect(mat(smoke).uniforms.uSeed.value).toBeCloseTo(seed + 1.1, 10);
    expect(mat(smoke).uniforms.uProgress.value).toBe(0);

    expect(fire.position.y).toBeCloseTo(1 + VFX.yOffset + 0.02, 10);
    expect(fire.scale.x).toBeCloseTo(base * 1.05, 10);
    expect(fire.renderOrder).toBe(VFX.renderOrder + 2);
    expect(mat(fire).blending).toBe(THREE.AdditiveBlending);
    expect(mat(fire).uniforms.uSeed.value).toBe(seed);
    // 焦げ跡・煙・火球は別のシェーダ
    expect(new Set([scorch, smoke, fire].map((o) => mat(o).fragmentShader)).size).toBe(3);
    for (const o of [scorch, smoke, fire]) {
      expect(mat(o).fragmentShader).toContain('gl_FragColor');
      expect(mat(o).fragmentShader).toContain('float fbm4');
    }

    const sp = sparks as THREE.Points;
    expect(sp).toBeInstanceOf(THREE.Points);
    expect(sp.renderOrder).toBe(VFX.renderOrder + 3);
    expect(sp.frustumCulled).toBe(false);
    expect(mat(sp).blending).toBe(THREE.AdditiveBlending);
    expect(mat(sp).transparent).toBe(true);
    expect(mat(sp).depthWrite).toBe(false);
    const pos = attr(sp, 'position');
    expect(pos.count).toBe(28);
    for (const i of [0, 27]) {
      expect([pos.getX(i), pos.getY(i), pos.getZ(i)]).toEqual([3, expect.closeTo(1.2, 6), 4]);
      expect(attr(sp, 'aSize').getX(i)).toBeCloseTo(0.25 + R * 0.35, 6);
      expect(attr(sp, 'aAlpha').getX(i)).toBe(1);
    }
    m.dispose();
  });

  it('小さい爆発でも 2.6 m の大きさは確保する', () => {
    const m = new MolotovVfxManager();
    const [scorch] = added(m, () => m.spawnSmallExplosion({ x: 0, y: 0, groundZ: 0, radius: 1 }));
    expect(scorch.scale.x).toBeCloseTo(2.6, 10);
    m.dispose();
  });

  it('火球と煙は 0.65 秒で燃え尽き、焦げ跡はその後 4.5 秒かけて消え、消えたら外す', () => {
    const m = new MolotovVfxManager();
    const [scorch, smoke, fire] = added(m, () => m.spawnSmallExplosion({ x: 3, y: 4, groundZ: 1, radius: 2 }));
    m.update(0.325);
    expect(mat(fire).uniforms.uProgress.value).toBeCloseTo(0.5, 10);
    expect(mat(smoke).uniforms.uProgress.value).toBeCloseTo(0.5, 10);
    expect(fire.visible).toBe(true);
    expect(smoke.visible).toBe(true);
    expect(mat(scorch).uniforms.uAlpha.value).toBe(1);

    /**
     * 小爆発を出して t 秒進める。
     * @param t 経過秒
     * @returns マネージャと追加された子要素
     */
    const at = (t: number) => {
      const mm = new MolotovVfxManager();
      const objs = added(mm, () => mm.spawnSmallExplosion({ x: 3, y: 4, groundZ: 1, radius: 2 }));
      mm.update(t);
      return { mm, objs };
    };
    let r = at(0.65);
    expect(r.objs[2].visible).toBe(false);
    expect(r.objs[1].visible).toBe(false);
    expect(mat(r.objs[2]).uniforms.uProgress.value).toBe(1);
    expect(mat(r.objs[0]).uniforms.uAlpha.value).toBe(1);
    r = at(2.9);
    expect(mat(r.objs[0]).uniforms.uAlpha.value).toBeCloseTo(0.5, 10); // (0.65 + 5.15) / 2
    r = at(5.149);
    expect(r.mm.activeExplosionCount).toBe(1);

    const disposes = [scorch, smoke, fire].map((o) => vi.spyOn(mat(o), 'dispose'));
    m.update(5.15 - 0.325);
    expect(m.activeExplosionCount).toBe(0);
    for (const o of [scorch, smoke, fire]) expect(m.group.children).not.toContain(o);
    for (const d of disposes) expect(d).toHaveBeenCalledTimes(1);
  });

  it('火花は重力で落ち、地面で跳ね返って減速し、寿命で消える', () => {
    const m = new MolotovVfxManager();
    const sparks = added(m, () => m.spawnSmallExplosion({ x: 3, y: 4, groundZ: 1, radius: 2 }))[3] as THREE.Points;
    const pos = attr(sparks, 'position');
    const alpha = attr(sparks, 'aAlpha');
    const ang = R * Math.PI * 2;
    const spd = 2 + R * 5;
    const maxLife = 0.35 + R * 0.45;
    let vx = Math.cos(ang) * spd;
    let vy = 2.5 + R * 3.5;
    let vz = Math.sin(ang) * spd;
    let x = 3;
    let y = 1.2;
    let z = 4;
    const floor = 1.05;
    /**
     * 火花 1 粒の物理を 1 ステップ進める（期待値の計算）。
     * @param dt 経過秒
     */
    const step = (dt: number) => {
      vy -= 12 * dt;
      x += vx * dt;
      y += vy * dt;
      z += vz * dt;
      if (y < floor) {
        y = floor;
        vy *= -0.35;
        vx *= 0.7;
        vz *= 0.7;
      }
    };
    let life = 0;
    const ys: number[] = [];
    const v0 = [pos.version, alpha.version];
    // 0.1 秒後は上昇中、0.4 秒で地面に当たって跳ね返り、その直後（減速後の速度で）少し進む
    for (const dt of [0.1, 0.3, 0.005]) {
      m.update(dt);
      step(dt);
      life += dt;
      expect(pos.getX(0)).toBeCloseTo(x, 4);
      expect(pos.getY(0)).toBeCloseTo(y, 4);
      expect(pos.getZ(0)).toBeCloseTo(z, 4);
      expect(alpha.getX(0)).toBeCloseTo(1 - life / maxLife, 5);
      expect(sparks.visible).toBe(true);
      ys.push(pos.getY(0));
    }
    expect(ys[0]).toBeGreaterThan(1.2);
    expect([pos.version, alpha.version]).toEqual(v0.map((v) => v + 3)); // 毎フレーム GPU へ再送
    expect(ys[1]).toBeCloseTo(floor, 5); // 地面で止めて跳ね返す
    m.update(0.05);
    expect(alpha.getX(0)).toBe(0);
    expect(sparks.visible).toBe(false);
    m.dispose();
  });
});

describe('延焼ゾーン', () => {
  it('新しいゾーンにだけ延焼パッチ付きの爆発を出し、パッチは放射状に広がって減速する', () => {
    const m = new MolotovVfxManager();
    const objs = added(m, () => m.syncFireZones([zone()]));
    expect(objs).toHaveLength(6 + 4);
    expect(added(m, () => m.syncFireZones([zone()]))).toHaveLength(0); // 同じゾーンは一度だけ
    expect(m.activeExplosionCount).toBe(1);

    const patches = objs.slice(0, 6) as THREE.Mesh[];
    const seed = R * 100;
    const speed = 1.6 + R * 2.2;
    patches.forEach((p, i) => {
      expect(p.position.x).toBe(3);
      expect(p.position.y).toBeCloseTo(1 + VFX.yOffset - 0.12 + i * 0.005, 10);
      expect(p.position.z).toBe(4);
      expect(p.scale.x).toBeCloseTo(1.3 + R * 0.75, 10);
      expect(p.renderOrder).toBe(VFX.renderOrder + 1);
      const pm = mat(p);
      expect(pm.blending).toBe(THREE.AdditiveBlending);
      expect(pm.transparent).toBe(true);
      expect(pm.depthWrite).toBe(false);
      expect(pm.uniforms.uSeed.value).toBeCloseTo(seed + i * 3.7, 10);
      expect(pm.uniforms.uPixelRes.value).toBe(30);
      expect(pm.uniforms.uLifeRatio.value).toBe(0);
      expect(pm.fragmentShader).toContain('uniform float uLifeRatio');
    });

    m.update(0.1);
    m.update(0.2);
    const damp1 = Math.exp(-5 * 0.1);
    patches.forEach((p, i) => {
      const angle = (i / 6) * Math.PI * 2 + (R - 0.5) * 0.5;
      const vx = Math.cos(angle) * speed;
      const vz = Math.sin(angle) * speed;
      expect(p.position.x, `patch${i}`).toBeCloseTo(3 + vx * 0.1 + vx * damp1 * 0.2, 6);
      expect(p.position.z, `patch${i}`).toBeCloseTo(4 + vz * 0.1 + vz * damp1 * 0.2, 6);
      expect(p.visible).toBe(true);
      expect(mat(p).uniforms.uTime.value).toBeCloseTo(0.3, 10);
      expect(mat(p).uniforms.uLifeRatio.value).toBeCloseTo(0.3 / 8, 10);
    });
    m.dispose();
  });

  it('ドット解像度 0 ならパッチも滑らかに描く', () => {
    const m = new MolotovVfxManager({ pixelResolution: 0 });
    const objs = added(m, () => m.syncFireZones([zone()]));
    expect(mat(objs[0]).uniforms.uPixelRes.value).toBe(0);
    m.dispose();
  });

  it('延焼の進み具合はゾーンの残り時間と経過時間の大きい方で、ゾーンが消えると鎮火する', () => {
    const m = new MolotovVfxManager();
    const objs = added(m, () => m.syncFireZones([zone()]));
    const patch = objs[0];
    const scorch = objs[6];
    m.update(2);
    expect(mat(patch).uniforms.uLifeRatio.value).toBeCloseTo(0.25, 10);

    m.syncFireZones([zone({ ttl: 2 })]); // 残り 2/8 → 0.75
    m.update(0.1);
    expect(mat(patch).uniforms.uLifeRatio.value).toBeCloseTo(0.75, 10);

    m.syncFireZones([zone({ ttl: 9 })]); // 1 を超える残りは 0 に丸める
    m.update(0.1);
    expect(mat(patch).uniforms.uLifeRatio.value).toBeCloseTo(2.2 / 8, 10);

    // 延焼中は焦げ跡が濃いまま
    expect(mat(scorch).uniforms.uAlpha.value).toBe(1);

    m.syncFireZones([]);
    m.update(0.1);
    expect(patch.visible).toBe(false);
    expect(mat(patch).uniforms.uLifeRatio.value).toBeCloseTo(2.2 / 8, 10); // 非表示中は更新しない
    m.dispose();
  });

  it('寿命 0 のゾーンは即座に燃え尽き扱い、延焼は最低 1 秒', () => {
    const m = new MolotovVfxManager();
    const objs = added(m, () => m.syncFireZones([zone({ ttl: 0, maxTtl: 0 })]));
    m.update(0.1);
    expect(objs[0].visible).toBe(false);

    const m2 = new MolotovVfxManager();
    const objs2 = added(m2, () => m2.spawnSmallExplosion({ x: 0, y: 0, groundZ: 0, radius: 1, withPatches: true }));
    expect(objs2).toHaveLength(10);
    m2.update(0.5);
    expect(mat(objs2[0]).uniforms.uLifeRatio.value).toBeCloseTo(0.5, 10); // 0.5 / 1
    m.dispose();
    m2.dispose();
  });

  it('焦げ跡は延焼が終わってから 4.5 秒かけて消える', () => {
    /**
     * 小爆発を出して t 秒進める。
     * @param t 経過秒
     * @returns マネージャと追加された子要素
     */
    const at = (t: number) => {
      const m = new MolotovVfxManager();
      const objs = added(m, () =>
        m.spawnSmallExplosion({ x: 0, y: 0, groundZ: 0, radius: 1, withPatches: true, lingerDuration: 8, zoneId: 'g' }),
      );
      m.update(t);
      return { m, scorch: objs[6] };
    };
    expect(mat(at(8).scorch).uniforms.uAlpha.value).toBe(1);
    expect(mat(at(10.25).scorch).uniforms.uAlpha.value).toBeCloseTo(0.5, 10);
    expect(at(12.49).m.activeExplosionCount).toBe(1);
    expect(at(12.5).m.activeExplosionCount).toBe(0);
  });

  it('dispose で全リソースを解放し、同じゾーンを再び受け付ける', () => {
    const m = new MolotovVfxManager();
    m.syncProjectiles([{ id: 'p', x: 0, y: 0, z: 1, groundZ: 0 }], 0.1);
    const objs = added(m, () => m.syncFireZones([zone()]));
    const trail = trailOf(m);
    const spies = [
      ...objs.map((o) => vi.spyOn(mat(o), 'dispose')),
      vi.spyOn((objs[9] as THREE.Points).geometry, 'dispose'),
      vi.spyOn(trail.geometry, 'dispose'),
      vi.spyOn(trail.material as THREE.Material, 'dispose'),
      ...m.warmGroup.children.map((o) => vi.spyOn(mat(o), 'dispose')),
      vi.spyOn((m.warmGroup.children[0] as THREE.Mesh).geometry, 'dispose'),
      vi.spyOn((m.warmGroup.children[1] as THREE.Mesh).geometry, 'dispose'),
    ];
    const warmSparks = m.warmGroup.children.find((c) => c instanceof THREE.Points) as THREE.Points;
    const warmSparkGeo = vi.spyOn(warmSparks.geometry, 'dispose');
    m.dispose();
    for (const s of spies) expect(s).toHaveBeenCalled();
    expect(warmSparkGeo).toHaveBeenCalledTimes(1);
    expect(m.group.children).toHaveLength(0);
    expect(m.warmGroup.children).toHaveLength(0);
    expect(m.activeExplosionCount).toBe(0);
    expect(m.activeProjectileCount).toBe(0);

    m.syncFireZones([zone()]);
    expect(m.activeExplosionCount).toBe(1);
  });
});
