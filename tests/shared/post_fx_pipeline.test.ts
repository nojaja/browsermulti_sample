import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildColorGradeLut,
  COLOR_GRADE_LUT_SIZE,
  SHOCK_DURATION_SEC,
  shockImpulseAt,
} from '../../src/shared/PostFxGrade';
import {
  BLOOM_STRENGTH,
  BLOOM_THRESHOLD,
  createPostFxPipeline,
  isPostFxSupported,
  PostFxPipeline,
  type PostFxRendererPort,
  VIGNETTE_STRENGTH,
} from '../../src/shared/PostFxPipeline';

type Call = { kind: 'target'; target: THREE.WebGLRenderTarget | null } | { kind: 'render'; scene: THREE.Object3D };

/** WebGL を使わない描画器の代役（呼び出しの順序を記録する） */
class FakeRenderer implements PostFxRendererPort {
  readonly calls: Call[] = [];
  /** 描画バッファの大きさ */
  readonly size = new THREE.Vector2(800, 600);
  /** compile が呼ばれたときの描画先 */
  readonly compiledTargets: Array<THREE.WebGLRenderTarget | null> = [];
  private current: THREE.WebGLRenderTarget | null = null;
  readonly extensions: { has(name: string): boolean };

  /** @param exts 対応する拡張機能 */
  constructor(exts: string[]) {
    this.extensions = {
      /**
       * @param name 拡張機能の名前
       * @returns 対応するなら true
       */
      has: (name) => exts.includes(name),
    };
  }

  /**
   * @param v 書き込み先
   * @returns 描画バッファの大きさ
   */
  getDrawingBufferSize(v: THREE.Vector2): THREE.Vector2 {
    return v.copy(this.size);
  }

  /** @returns 現在の描画先 */
  getRenderTarget(): THREE.WebGLRenderTarget | null {
    return this.current;
  }

  /** @param t 描画先 */
  setRenderTarget(t: THREE.WebGLRenderTarget | null): void {
    this.current = t;
    this.calls.push({ kind: 'target', target: t });
  }

  /** @param scene 描画するシーン */
  render(scene: THREE.Object3D): void {
    this.calls.push({ kind: 'render', scene });
  }

  /** コンパイル時の描画先を記録する */
  compile(): void {
    this.compiledTargets.push(this.current);
  }
}

/**
 * 代役を作る
 * @param exts 対応する拡張機能
 * @returns 代役と呼び出しの記録
 */
function fakeRenderer(exts: string[] = ['EXT_color_buffer_float']): { r: FakeRenderer; calls: Call[] } {
  const r = new FakeRenderer(exts);
  return { r, calls: r.calls };
}

// visual_update_daytime_tokyo_spec §6.1・§6.2
describe('PostFxPipeline（オフスクリーン描画 + ユーバーパス）', () => {
  it('HalfFloat の描画先に対応しない端末では作らない（従来どおり直接描く）', () => {
    expect(isPostFxSupported(fakeRenderer(['EXT_color_buffer_float']).r)).toBe(true);
    expect(isPostFxSupported(fakeRenderer(['EXT_color_buffer_half_float']).r)).toBe(true);
    expect(isPostFxSupported(fakeRenderer([]).r)).toBe(false);
    expect(createPostFxPipeline(fakeRenderer([]).r, { enabled: true, bloom: false }, 'noon')).toBeNull();
    expect(createPostFxPipeline(fakeRenderer().r, { enabled: false, bloom: false }, 'noon')).toBeNull();
    expect(createPostFxPipeline(fakeRenderer().r, { enabled: true, bloom: false }, 'noon')).toBeInstanceOf(
      PostFxPipeline,
    );
  });

  it('描画先は描画バッファと同じ大きさの HalfFloat で、深度とステンシル付き（ワールド影がステンシルを使う）', () => {
    const fx = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'noon');
    const rt = fx.getSceneTarget();
    expect(rt.width).toBe(800);
    expect(rt.height).toBe(600);
    expect(rt.texture.type).toBe(THREE.HalfFloatType);
    expect(rt.depthBuffer).toBe(true);
    expect(rt.stencilBuffer).toBe(true);
  });

  it('Bloom なし: シーンを描画先へ 1 回、画面へユーバーパスを 1 回（追加は全画面 1 パスだけ）', () => {
    const { r, calls } = fakeRenderer();
    const fx = new PostFxPipeline(r, { bloom: false }, 'noon');
    const scene = new THREE.Scene();
    fx.render(scene, new THREE.PerspectiveCamera());
    const renders = calls.filter((c) => c.kind === 'render');
    expect(renders).toHaveLength(2);
    expect(calls[0]).toEqual({ kind: 'target', target: fx.getSceneTarget() });
    expect(renders[0]).toEqual({ kind: 'render', scene });
    expect(calls.at(-2)).toEqual({ kind: 'target', target: null });
    expect(renders[1].scene).not.toBe(scene);
  });

  it('Bloom あり（High）: 輝度抽出・横ぼかし・縦ぼかしの 3 パスが増える', () => {
    const { r, calls } = fakeRenderer();
    const fx = new PostFxPipeline(r, { bloom: true }, 'noon');
    fx.render(new THREE.Scene(), new THREE.PerspectiveCamera());
    expect(calls.filter((c) => c.kind === 'render')).toHaveLength(5);
  });

  it('シーンは画面と同じシェーダ（トーンマッピング → sRGB → 霧）で描画先へ描く（霧・背景の見え方を変えない）', () => {
    const rt = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'noon').getSceneTarget();
    expect((rt as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget).toBe(true);
    expect(rt.texture.colorSpace).toBe(THREE.SRGBColorSpace);
  });

  it('ユーバーパスのマテリアル: 表示用の値を処理し、トーンマッピング・sRGB 変換を重ねない。深度を使わない', () => {
    const fx = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'noon');
    const m = fx.getUberMaterial();
    expect(m.toneMapped).toBe(false);
    expect(m.depthTest).toBe(false);
    expect(m.depthWrite).toBe(false);
    expect(m.fragmentShader).not.toContain('tonemapping_fragment');
    expect(m.fragmentShader).not.toContain('colorspace_fragment');
    expect(m.defines.FXAA).toBeDefined();
    expect(m.defines.BLOOM).toBeUndefined();
    expect(new PostFxPipeline(fakeRenderer().r, { bloom: true }, 'noon').getUberMaterial().defines.BLOOM).toBeDefined();
  });

  it('LUT は 1024×32 の帯を 1 枚、時間帯の切り替えで中身だけ書き換える', () => {
    const fx = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'noon');
    const tex = fx.getUberMaterial().uniforms.tLut.value as THREE.DataTexture;
    expect(tex.image.width).toBe(COLOR_GRADE_LUT_SIZE * COLOR_GRADE_LUT_SIZE);
    expect(tex.image.height).toBe(COLOR_GRADE_LUT_SIZE);
    const data = tex.image.data;
    const before = data[100];
    const version = tex.version;
    fx.setTimeOfDay('night');
    expect(fx.getUberMaterial().uniforms.tLut.value).toBe(tex);
    expect(tex.image.data).toBe(data);
    expect(tex.version).toBeGreaterThan(version);
    expect(data[100] !== before || data[101] !== before).toBe(true);
  });

  it('時間帯の補間（§10.1）: 2 つの時間帯の LUT を混ぜて中身だけ書き換え、割合が変わらなければ書き換えない', () => {
    const fx = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'noon');
    const tex = fx.getUberMaterial().uniforms.tLut.value as THREE.DataTexture;
    const noon = buildColorGradeLut('noon');
    const night = buildColorGradeLut('night');
    fx.setDayBlend({ a: 'noon', b: 'night', t: 0.5 });
    expect(fx.getUberMaterial().uniforms.tLut.value).toBe(tex);
    for (const i of [0, 4, 100, 4001, 13000]) {
      expect(Math.abs(tex.image.data[i] - (noon[i] + night[i]) / 2)).toBeLessThanOrEqual(1);
    }
    const version = tex.version;
    fx.setDayBlend({ a: 'noon', b: 'night', t: 0.5 });
    expect(tex.version).toBe(version);
    fx.setDayBlend({ a: 'noon', b: 'night', t: 1 });
    expect(tex.version).toBeGreaterThan(version);
    expect(Array.from(tex.image.data.subarray(0, 64))).toEqual(Array.from(night.subarray(0, 64)));
  });

  it('夜の色調と露出（§10.11）: 露出とガンマを uniform に入れ、LUT の前で露出を掛けてべき乗する（既定 1, 1）', () => {
    const fx = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'night');
    const m = fx.getUberMaterial();
    const tone = m.uniforms.uNightTone.value as THREE.Vector2;
    expect(tone.x).toBe(1);
    expect(tone.y).toBe(1);
    fx.setNightTone(1.35, 0.8);
    expect(m.uniforms.uNightTone.value).toBe(tone);
    expect(tone.x).toBeCloseTo(1.35, 9);
    expect(tone.y).toBeCloseTo(0.8, 9);
    expect(m.fragmentShader).toContain('uniform vec2 uNightTone;');
    const pow = m.fragmentShader.indexOf('pow(max(color * uNightTone.x');
    expect(pow).toBeGreaterThan(0);
    expect(pow).toBeLessThan(m.fragmentShader.indexOf('applyLut(color)'));
  });

  it('爆発の衝撃: 発生位置を画面座標へ写し、持続時間で 0 に戻る（0 のときシェーダは分岐しない）', () => {
    const fx = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'noon');
    const cam = new THREE.PerspectiveCamera(50, 4 / 3, 1, 1000);
    cam.position.set(10, 100, 20);
    cam.lookAt(10, 0, 20);
    cam.updateMatrixWorld(true);
    const shock = fx.getUberMaterial().uniforms.uShock.value as THREE.Vector4;
    fx.update(0.016, cam);
    expect(shock.z).toBe(0);
    fx.triggerShock(10, 20, 0, 0.8);
    fx.update(0, cam);
    expect(shock.x).toBeCloseTo(0.5, 3);
    expect(shock.y).toBeCloseTo(0.5, 3);
    expect(shock.z).toBeCloseTo(0.8, 6);
    fx.update(SHOCK_DURATION_SEC, cam);
    expect(shock.z).toBe(0);
  });

  it('弱い衝撃は強い衝撃を打ち消さない', () => {
    const fx = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'noon');
    const cam = new THREE.PerspectiveCamera();
    const shock = fx.getUberMaterial().uniforms.uShock.value as THREE.Vector4;
    fx.triggerShock(0, 0, 0, 1);
    fx.triggerShock(50, 50, 0, 0.2);
    fx.update(0, cam);
    expect(shock.z).toBeCloseTo(1, 6);
  });

  it('setSize: 描画バッファの大きさに合わせ、Bloom の描画先は 1/4', () => {
    const { r } = fakeRenderer();
    const fx = new PostFxPipeline(r, { bloom: true }, 'noon');
    r.size.set(1280, 720);
    fx.setSize();
    expect(fx.getSceneTarget().width).toBe(1280);
    expect(fx.getSceneTarget().height).toBe(720);
    expect(fx.getBloomTargetSize()).toEqual({ width: 320, height: 180 });
    const texel = fx.getUberMaterial().uniforms.uTexel.value as THREE.Vector2;
    expect(texel.x).toBeCloseTo(1 / 1280, 9);
  });

  it('warmUp: シーンのシェーダを描画先を設定した状態でコンパイルし、ポストのパスもコンパイルする', () => {
    const { r } = fakeRenderer();
    const fx = new PostFxPipeline(r, { bloom: true }, 'noon');
    let sceneTarget: THREE.WebGLRenderTarget | null | undefined;
    fx.warmUp(() => {
      sceneTarget = r.getRenderTarget();
    });
    expect(sceneTarget).toBe(fx.getSceneTarget());
    expect(r.compiledTargets.at(-1)).toBeNull();
    expect(r.getRenderTarget()).toBeNull();
  });

  it('スピード感のぼかしの強さを 0〜1 で受け取り、ぼかし量は画面の外側ほど大きい', () => {
    const m = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'noon');
    const uniform = m.getUberMaterial().uniforms.uZoomBlur;
    expect(uniform.value).toBe(0);
    for (const [given, used] of [
      [0.5, 0.5],
      [2, 1],
      [-1, 0],
    ]) {
      m.setZoomBlur(given);
      expect(uniform.value).toBe(used);
    }
    expect(m.getUberMaterial().fragmentShader).toContain('smoothstep(ZOOM_BLUR_CLEAR_RADIUS, 1.0, length(d) * SQRT2)');
  });
});

/** 全画面パス 1 回分の描画の記録 */
interface PassRecord {
  target: THREE.WebGLRenderTarget | null;
  material: THREE.ShaderMaterial;
  source: THREE.Texture | null | undefined;
  step: number[] | undefined;
}

/** 全画面パスごとに、その時点のマテリアルと uniform を控える描画器の代役 */
class PassRecorder extends FakeRenderer {
  readonly passes: PassRecord[] = [];
  readonly compiledMaterials: THREE.Material[] = [];

  /** Bloom の描画先を作れる代役にする */
  constructor() {
    super(['EXT_color_buffer_float']);
  }

  /** @param scene 描画するシーン */
  override render(scene: THREE.Object3D): void {
    super.render(scene);
    const quad = scene.children[0] as THREE.Mesh | undefined;
    if (!quad) return;
    const material = quad.material as THREE.ShaderMaterial;
    this.passes.push({
      target: this.getRenderTarget(),
      material,
      source: material.uniforms.tSrc?.value,
      step: (material.uniforms.uStep?.value as THREE.Vector2 | undefined)?.toArray(),
    });
  }

  /** @param scene コンパイルするシーン */
  override compile(scene?: THREE.Object3D): void {
    super.compile();
    const quad = scene?.children[0] as THREE.Mesh | undefined;
    if (quad) this.compiledMaterials.push(quad.material as THREE.Material);
  }
}

/**
 * 1 フレーム描いて全画面パスの記録を返す
 * @param bloom Bloom を使うか
 * @returns パイプラインと描画器
 */
function renderOnce(bloom: boolean): { fx: PostFxPipeline; r: PassRecorder } {
  const r = new PassRecorder();
  const fx = createPostFxPipeline(r, { enabled: true, bloom }, 'noon')!;
  fx.render(new THREE.Scene(), new THREE.PerspectiveCamera());
  return { fx, r };
}

describe('PostFxPipeline のパスごとの設定', () => {
  it('Bloom は輝度抽出 → 横ぼかし → 縦ぼかしの順に 1/4 の描画先を行き来し、結果をユーバーパスへ渡す', () => {
    const { fx, r } = renderOnce(true);
    const [bright, blurX, blurY, uber] = r.passes;
    expect(r.passes).toHaveLength(4);
    expect(bright.source).toBe(fx.getSceneTarget().texture);
    expect(blurX.source).toBe(bright.target!.texture);
    expect(blurX.step).toEqual([1 / 200, 0]);
    expect(blurY.source).toBe(blurX.target!.texture);
    expect(blurY.step).toEqual([0, 1 / 150]);
    expect(blurY.target).toBe(bright.target);
    expect(blurX.target).not.toBe(bright.target);
    expect(blurY.material).toBe(blurX.material);
    expect(uber.target).toBeNull();
    expect(uber.material).toBe(fx.getUberMaterial());
    expect(uber.material.uniforms.tBloom.value).toBe(bright.target!.texture);
    for (const { target } of [bright, blurX]) {
      expect([target!.width, target!.height]).toEqual([200, 150]);
      expect([target!.depthBuffer, target!.stencilBuffer]).toEqual([false, false]);
    }
  });

  it('輝度抽出のしきい値と標本の間隔は、シーンの描画先の画素に合わせる', () => {
    const { uSrcTexel, uThreshold, uKnee } = renderOnce(true).r.passes[0].material.uniforms;
    expect(uSrcTexel.value.toArray()).toEqual([1 / 800, 1 / 600]);
    expect(uThreshold.value).toBe(BLOOM_THRESHOLD);
    expect(uKnee.value).toBe(0.08);
  });

  it('どのパスも頂点・色を出力し、深度とトーンマッピングを使わない', () => {
    for (const { material } of renderOnce(true).r.passes) {
      expect(material.vertexShader).toContain('gl_Position = vec4(position.xy, 0.0, 1.0);');
      expect(material.fragmentShader).toContain('gl_FragColor');
      expect([material.depthTest, material.depthWrite, material.toneMapped]).toEqual([false, false, false]);
    }
  });

  it('ユーバーパスの uniform の初期値', () => {
    const { fx } = renderOnce(false);
    const u = fx.getUberMaterial().uniforms;
    expect(u.tScene.value).toBe(fx.getSceneTarget().texture);
    expect(u.tBloom.value).toBeNull();
    expect(u.uTexel.value.toArray()).toEqual([1 / 800, 1 / 600]);
    expect(u.uAspect.value).toBeCloseTo(4 / 3, 9);
    expect(u.uShock.value.toArray()).toEqual([0.5, 0.5, 0, 0]);
    expect(u.uVignette.value).toBe(VIGNETTE_STRENGTH);
    expect(u.uLutSize.value).toBe(COLOR_GRADE_LUT_SIZE);
    expect(u.uBloomStrength.value).toBe(BLOOM_STRENGTH);
    expect(fx.getUberMaterial().defines).toEqual({ FXAA: '' });
    expect(renderOnce(true).fx.getUberMaterial().defines).toEqual({ FXAA: '', BLOOM: '' });
    expect(fx.getBloomTargetSize()).toEqual({ width: 0, height: 0 });
  });

  it('描画先と LUT は線形補間で、ミップマップを作らない', () => {
    const { fx } = renderOnce(false);
    const lut = fx.getUberMaterial().uniforms.tLut.value as THREE.DataTexture;
    for (const t of [lut, fx.getSceneTarget().texture]) {
      expect([t.minFilter, t.magFilter, t.generateMipmaps]).toEqual([THREE.LinearFilter, THREE.LinearFilter, false]);
    }
    expect(lut.version).toBe(1);
    expect(Array.from(lut.image.data)).toEqual(Array.from(buildColorGradeLut('noon')));
  });

  it('全画面の三角形は視錐台カリングを受けず、画面全体を覆う', () => {
    const { r } = renderOnce(false);
    const last = r.calls.at(-1) as { scene: THREE.Object3D };
    const quad = last.scene.children[0] as THREE.Mesh;
    expect(quad.frustumCulled).toBe(false);
    expect(Array.from(quad.geometry.getAttribute('position').array)).toEqual([-1, -1, 0, 3, -1, 0, -1, 3, 0]);
  });

  it('描画バッファの大きさが 0 や端数でも、描画先は 1 画素以上の整数になる', () => {
    const r = new PassRecorder();
    r.size.set(0, 0);
    const fx = new PostFxPipeline(r, { bloom: true }, 'noon');
    expect([fx.getSceneTarget().width, fx.getSceneTarget().height]).toEqual([1, 1]);
    expect(fx.getBloomTargetSize()).toEqual({ width: 1, height: 1 });
    r.size.set(1283.7, 721.2);
    fx.setSize();
    expect([fx.getSceneTarget().width, fx.getSceneTarget().height]).toEqual([1283, 721]);
    expect(fx.getBloomTargetSize()).toEqual({ width: 320, height: 180 });
  });

  it('warmUp は輝度抽出・ぼかし・ユーバーパスを、使うときと同じ描画先でコンパイルする', () => {
    const { fx, r } = renderOnce(true);
    const [bright, blur] = r.passes;
    fx.warmUp(() => undefined);
    expect(r.compiledMaterials).toEqual([bright.material, blur.material, fx.getUberMaterial()]);
    expect(r.compiledTargets).toEqual([bright.target, bright.target, null]);

    const plain = renderOnce(false);
    plain.fx.warmUp(() => undefined);
    expect(plain.r.compiledMaterials).toEqual([plain.fx.getUberMaterial()]);
  });

  it('dispose は描画先・マテリアル・LUT・形状をすべて解放する', () => {
    const { fx, r } = renderOnce(true);
    const quad = (r.calls.at(-1) as { scene: THREE.Object3D }).scene.children[0] as THREE.Mesh;
    const resources = [
      ...r.passes.map((p) => p.material),
      r.passes[0].target!,
      r.passes[1].target!,
      fx.getSceneTarget(),
      fx.getUberMaterial().uniforms.tLut.value as THREE.DataTexture,
      quad.geometry,
    ];
    const disposed = new Set<unknown>();
    for (const res of new Set(resources)) {
      (res as THREE.EventDispatcher<{ dispose: object }>).addEventListener('dispose', () => disposed.add(res));
    }
    fx.dispose();
    expect(disposed.size).toBe(new Set(resources).size);
    expect(() => renderOnce(false).fx.dispose()).not.toThrow();
  });
});

describe('PostFxPipeline の時間帯と衝撃の細かい規則', () => {
  /**
   * LUT のテクスチャ
   * @param fx パイプライン
   * @returns テクスチャ
   */
  function lutOf(fx: PostFxPipeline): THREE.DataTexture {
    return fx.getUberMaterial().uniforms.tLut.value as THREE.DataTexture;
  }

  /**
   * 真上から (10, 20) を見下ろすカメラ
   * @returns カメラ
   */
  function topCamera(): THREE.PerspectiveCamera {
    const cam = new THREE.PerspectiveCamera(50, 4 / 3, 1, 1000);
    cam.position.set(10, 100, 20);
    cam.up.set(0, 0, -1);
    cam.lookAt(10, 0, 20);
    cam.updateMatrixWorld(true);
    return cam;
  }

  it('割合が 0 なら前の時間帯、1 なら次の時間帯と同じとみなし、時間帯の組が変わっても書き換えない', () => {
    const fx = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'noon');
    fx.setDayBlend({ a: 'noon', b: 'night', t: 1 });
    const { version } = lutOf(fx);
    fx.setDayBlend({ a: 'night', b: 'noon', t: 0 });
    expect(lutOf(fx).version).toBe(version);
    fx.setDayBlend({ a: 'night', b: 'noon', t: 1 / 64 });
    expect(lutOf(fx).version).toBe(version + 1);
    fx.setDayBlend({ a: 'night', b: 'noon', t: 1.2 / 64 });
    expect(lutOf(fx).version).toBe(version + 1);
    fx.setDayBlend({ a: 'night', b: 'noon', t: 0.5 });
    expect(lutOf(fx).version).toBe(version + 2);
    fx.setDayBlend({ a: 'dusk', b: 'noon', t: 0.5 });
    expect(lutOf(fx).version).toBe(version + 3);
  });

  it('割合は 0〜1 に収める', () => {
    const fx = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'noon');
    fx.setDayBlend({ a: 'noon', b: 'night', t: 5 });
    expect(Array.from(lutOf(fx).image.data)).toEqual(Array.from(buildColorGradeLut('night')));
    fx.setDayBlend({ a: 'noon', b: 'night', t: -5 });
    expect(Array.from(lutOf(fx).image.data)).toEqual(Array.from(buildColorGradeLut('noon')));
  });

  it('時間帯を直接切り替えた後は、同じ補間でも書き直す', () => {
    const fx = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'noon');
    fx.setDayBlend({ a: 'noon', b: 'night', t: 1 });
    fx.setTimeOfDay('noon');
    expect(Array.from(lutOf(fx).image.data)).toEqual(Array.from(buildColorGradeLut('noon')));
    fx.setDayBlend({ a: 'noon', b: 'night', t: 1 });
    expect(Array.from(lutOf(fx).image.data)).toEqual(Array.from(buildColorGradeLut('night')));
  });

  it('衝撃の位置は、ワールドの X・Y・高さを画面の 0〜1 へ写す', () => {
    const fx = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'noon');
    const shock = fx.getUberMaterial().uniforms.uShock.value as THREE.Vector4;
    const cam = topCamera();
    fx.triggerShock(20, 14, 30, 1);
    fx.update(0.1, cam);
    const ndc = new THREE.Vector3(20, 30, 14).project(cam);
    expect(ndc.x).toBeGreaterThan(0.1);
    expect(ndc.y).toBeGreaterThan(0.1);
    expect(shock.x).toBeCloseTo(0.5 + ndc.x / 2, 6);
    expect(shock.y).toBeCloseTo(0.5 + ndc.y / 2, 6);
    expect(shock.z).toBeCloseTo(shockImpulseAt(0.1), 9);
    expect(shock.w).toBeCloseTo(0.1, 9);
  });

  it('弱まった衝撃より強ければ、後から来た弱い衝撃でも始め直す。強さ 0 は無視する', () => {
    const fx = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'noon');
    const shock = fx.getUberMaterial().uniforms.uShock.value as THREE.Vector4;
    const cam = topCamera();
    fx.triggerShock(10, 20, 0, 1);
    fx.update(0.3, cam);
    fx.triggerShock(10, 20, 0, 0);
    fx.update(0, cam);
    expect(shock.z).toBeCloseTo(shockImpulseAt(0.3), 9);
    fx.triggerShock(10, 20, 0, 0.5);
    fx.update(0.1, cam);
    expect(shock.z).toBeCloseTo(0.5 * shockImpulseAt(0.1), 9);
    expect(shock.w).toBeCloseTo(0.1, 9);
  });

  it('終わった衝撃の後は、どんなに弱い衝撃でも出る', () => {
    const fx = new PostFxPipeline(fakeRenderer().r, { bloom: false }, 'noon');
    const shock = fx.getUberMaterial().uniforms.uShock.value as THREE.Vector4;
    fx.triggerShock(10, 20, 0, 1);
    fx.update(SHOCK_DURATION_SEC + 0.1, topCamera());
    expect(shock.z).toBe(0);
    fx.triggerShock(10, 20, 0, 0.1);
    fx.update(0, topCamera());
    expect(shock.z).toBeCloseTo(0.1, 9);
  });
});
