/**
 * ポストエフェクト基盤（visual_update_daytime_tokyo_spec §6）
 *
 * シーンを HalfFloat のオフスクリーン描画先へ描き、全画面 1 パスのユーバーシェーダで画面へ出す。
 * シーンは画面へ直接描くときと同じ処理順（マテリアルごとにトーンマッピング → sRGB 変換 → 霧）で描画先へ描き、
 * ポストのパスは表示用の値（sRGB）で処理する。three.js は画面へ直接描くときだけ霧をトーンマッピングの後で混ぜるため、
 * 線形 HDR で描いてからトーンマッピングすると霧・背景の見え方が変わってしまう（霧の色の逆算では、霧が部分的に混ざる地面を再現できない）。
 * ユーバーパスは FXAA・爆発直後の陽炎と色収差・スポーン時の寄りの放射状のぼかし・Bloom の合成・3D LUT・ビネットを順に行う。
 * Bloom（High のみ）は 1/4 解像度の輝度抽出 → 横ぼかし → 縦ぼかしの 3 パスを足す。
 *
 * 試合中にシェーダをコンパイルしないよう、パスの組み合わせ（defines）は生成時に固定し、warmUp で事前にコンパイルする。
 * 毎フレームの処理は uniform の書き換えだけで、新しいオブジェクトを確保しない。
 */
import * as THREE from 'three';
import type { DayBlend } from '../domain/vfx/dayCycle';
import type { TimeOfDay } from './LightingShadowSystem';
import { blendColorGradeLuts, buildColorGradeLut, COLOR_GRADE_LUT_SIZE, shockImpulseAt } from './PostFxGrade';

/** パイプラインが使う描画器の機能（WebGLRenderer の一部。テストでは代役を渡す） */
export interface PostFxRendererPort {
  extensions: { has(name: string): boolean };
  getDrawingBufferSize(target: THREE.Vector2): THREE.Vector2;
  getRenderTarget(): THREE.WebGLRenderTarget | null;
  setRenderTarget(target: THREE.WebGLRenderTarget | null): void;
  render(scene: THREE.Object3D, camera: THREE.Camera): void;
  compile(scene: THREE.Object3D, camera: THREE.Camera): unknown;
}

/** ポストエフェクトの構成 */
export interface PostFxConfig {
  /** Bloom の 3 パスを足すか（High のみ） */
  bloom: boolean;
}

/** ビネットの強さ（画面の四隅での減光率） */
export const VIGNETTE_STRENGTH = 0.2;
/** Bloom の輝度抽出のしきい値（表示用の値。昼の白い歩道・屋上は光らせず、灯火・爆発の飽和した光だけを拾う） */
export const BLOOM_THRESHOLD = 0.86;
/** Bloom の輝度抽出の幅（しきい値からこの幅で 0 → 1） */
const BLOOM_KNEE = 0.08;
/** Bloom の合成の強さ */
export const BLOOM_STRENGTH = 0.24;
/** Bloom の描画先の縮小率 */
const BLOOM_DOWNSCALE = 4;

const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const UBER_FRAG = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tLut;
uniform sampler2D tBloom;
uniform vec2 uTexel;
uniform float uAspect;
uniform vec4 uShock;
uniform float uVignette;
uniform float uLutSize;
uniform float uBloomStrength;
uniform vec2 uNightTone;
uniform float uZoomBlur;
varying vec2 vUv;

const int ZOOM_BLUR_SAMPLES = 16;
const float ZOOM_BLUR_CLEAR_RADIUS = 0.15;
const float ZOOM_BLUR_MAX_SHRINK = 0.4;
const float SQRT2 = 1.41421356;

vec3 sampleScene(vec2 uv) { return texture2D(tScene, uv).rgb; }

// 画面の中央へ向かう放射状のぼかし。中央は鮮明なまま、外側ほど長く伸ばす（四隅で最大）
vec3 zoomBlur(vec2 uv) {
  vec2 d = uv - 0.5;
  float len = uZoomBlur * ZOOM_BLUR_MAX_SHRINK * smoothstep(ZOOM_BLUR_CLEAR_RADIUS, 1.0, length(d) * SQRT2);
  // 画素ごとに標本の位置をずらし、縞が見えないようにする
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ZOOM_BLUR_SAMPLES; i++) {
    sum += sampleScene(0.5 + d * (1.0 - len * (float(i) + jitter) / float(ZOOM_BLUR_SAMPLES)));
  }
  return sum / float(ZOOM_BLUR_SAMPLES);
}

#ifdef FXAA
float lumaOf(vec3 c) { return sqrt(dot(min(c, vec3(1.0)), vec3(0.299, 0.587, 0.114))); }
vec3 fxaa(vec2 uv) {
  vec3 rgbM = sampleScene(uv);
  float lumaM = lumaOf(rgbM);
  float lumaNW = lumaOf(sampleScene(uv + vec2(-1.0, -1.0) * uTexel));
  float lumaNE = lumaOf(sampleScene(uv + vec2(1.0, -1.0) * uTexel));
  float lumaSW = lumaOf(sampleScene(uv + vec2(-1.0, 1.0) * uTexel));
  float lumaSE = lumaOf(sampleScene(uv + vec2(1.0, 1.0) * uTexel));
  float lumaMin = min(lumaM, min(min(lumaNW, lumaNE), min(lumaSW, lumaSE)));
  float lumaMax = max(lumaM, max(max(lumaNW, lumaNE), max(lumaSW, lumaSE)));
  if (lumaMax - lumaMin < max(0.0312, lumaMax * 0.125)) return rgbM;
  vec2 dir = vec2(-((lumaNW + lumaNE) - (lumaSW + lumaSE)), (lumaNW + lumaSW) - (lumaNE + lumaSE));
  float dirReduce = max((lumaNW + lumaNE + lumaSW + lumaSE) * 0.03125, 0.0078125);
  float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
  dir = clamp(dir * rcpDirMin, vec2(-8.0), vec2(8.0)) * uTexel;
  vec3 rgbA = 0.5 * (sampleScene(uv - dir * 0.1667) + sampleScene(uv + dir * 0.1667));
  vec3 rgbB = rgbA * 0.5 + 0.25 * (sampleScene(uv - dir * 0.5) + sampleScene(uv + dir * 0.5));
  float lumaB = lumaOf(rgbB);
  return (lumaB < lumaMin || lumaB > lumaMax) ? rgbA : rgbB;
}
#endif

vec3 applyLut(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  float n = uLutSize;
  float b = c.b * (n - 1.0);
  float b0 = floor(b);
  float b1 = min(b0 + 1.0, n - 1.0);
  float x = (c.r * (n - 1.0) + 0.5) / (n * n);
  float y = (c.g * (n - 1.0) + 0.5) / n;
  vec3 s0 = texture2D(tLut, vec2(x + b0 / n, y)).rgb;
  vec3 s1 = texture2D(tLut, vec2(x + b1 / n, y)).rgb;
  return mix(s0, s1, b - b0);
}

void main() {
  vec3 color;
  if (uZoomBlur > 0.0) {
    color = zoomBlur(vUv);
  } else if (uShock.z > 0.0) {
    // 爆発直後のみ: 中心の周りを揺らがせ（陽炎）、外向きに RGB をずらす（色収差）
    vec2 d = (vUv - uShock.xy) * vec2(uAspect, 1.0);
    float r = length(d);
    float fall = uShock.z * (1.0 - smoothstep(0.0, 0.35, r));
    vec2 dir = d / max(r, 1e-4) / vec2(uAspect, 1.0);
    vec2 wobble = vec2(sin(vUv.y * 90.0 + uShock.w * 40.0), cos(vUv.x * 90.0 + uShock.w * 37.0)) * 0.004 * fall;
    vec2 uvS = vUv + wobble;
    vec2 ca = dir * 0.008 * fall;
    color = vec3(texture2D(tScene, uvS + ca).r, texture2D(tScene, uvS).g, texture2D(tScene, uvS - ca).b);
  } else {
#ifdef FXAA
    color = fxaa(vUv);
#else
    color = sampleScene(vUv);
#endif
  }
#ifdef BLOOM
  color += texture2D(tBloom, vUv).rgb * uBloomStrength;
#endif
  // 夜の色調と露出（x = 露出、y = ガンマ。既定 1, 1。visual_update_daytime_tokyo_spec §10.11）
  color = pow(max(color * uNightTone.x, vec3(0.0)), vec3(uNightTone.y));
  gl_FragColor = vec4(applyLut(color), 1.0);
  vec2 vc = (vUv - 0.5) * 2.0;
  gl_FragColor.rgb *= 1.0 - uVignette * smoothstep(0.4, 2.0, dot(vc, vc));
}
`;

const BRIGHT_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uSrcTexel;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
void main() {
  vec3 c = 0.25 * (
    texture2D(tSrc, vUv + uSrcTexel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uSrcTexel * vec2(1.0, -1.0)).rgb +
    texture2D(tSrc, vUv + uSrcTexel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uSrcTexel * vec2(1.0, 1.0)).rgb);
  float l = max(c.r, max(c.g, c.b));
  gl_FragColor = vec4(c * smoothstep(uThreshold, uThreshold + uKnee, l), 1.0);
}
`;

const BLUR_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.2270;
  c += (texture2D(tSrc, vUv + uStep * 1.3846).rgb + texture2D(tSrc, vUv - uStep * 1.3846).rgb) * 0.3162;
  c += (texture2D(tSrc, vUv + uStep * 3.2308).rgb + texture2D(tSrc, vUv - uStep * 3.2308).rgb) * 0.0702;
  gl_FragColor = vec4(c, 1.0);
}
`;

/**
 * HalfFloat の描画先へ描けるか（WebGL2 の EXT_color_buffer_float / half_float）
 * @param renderer 描画器
 * @returns 描けるなら true
 */
export function isPostFxSupported(renderer: PostFxRendererPort): boolean {
  return renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
}

/**
 * 描画機能の指定からパイプラインを作る。無効、または端末が対応しない場合は null（従来どおり直接描く）
 * @param renderer 描画器
 * @param opts ポストエフェクトの指定
 * @param opts.enabled ポストエフェクトを使うか
 * @param opts.bloom Bloom を使うか
 * @param tod 時間帯
 * @returns パイプライン、または null
 */
export function createPostFxPipeline(
  renderer: PostFxRendererPort,
  opts: { enabled: boolean; bloom: boolean },
  tod: TimeOfDay,
): PostFxPipeline | null {
  if (!opts.enabled || !isPostFxSupported(renderer)) return null;
  return new PostFxPipeline(renderer, { bloom: opts.bloom }, tod);
}

/**
 * 全画面パス用のシェーダマテリアルを作る
 * @param fragmentShader フラグメントシェーダ
 * @param uniforms uniform
 * @returns マテリアル
 */
function makePassMaterial(fragmentShader: string, uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}

/** 時間帯の補間で LUT を書き換える刻み（1/64） */
const LUT_BLEND_STEPS = 64;

/**
 * HalfFloat の描画先を作る
 * @param depth 深度・ステンシルを持つか
 * @returns 描画先
 */
function makeTarget(depth: boolean): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    depthBuffer: depth,
    stencilBuffer: depth,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: false,
  });
}

/**
 * シーンの描画先を作る。画面へ直接描くときと同じシェーダ（トーンマッピング・sRGB 出力・霧の順序）で描かせるため、
 * three.js が画面と同じ扱いをする isXRRenderTarget を立て、出力の色空間を sRGB にする
 * （three r170 では、描画先が null か isXRRenderTarget のときだけトーンマッピングし、出力・背景の色空間を texture.colorSpace にする）
 * @returns 描画先
 */
function makeSceneTarget(): THREE.WebGLRenderTarget {
  const rt = makeTarget(true);
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  (rt as THREE.WebGLRenderTarget & { isXRRenderTarget: boolean }).isXRRenderTarget = true;
  return rt;
}

/** オフスクリーン描画 + ユーバーパスのポストエフェクト */
export class PostFxPipeline {
  private readonly sceneTarget = makeSceneTarget();
  private readonly bloomA: THREE.WebGLRenderTarget | null;
  private readonly bloomB: THREE.WebGLRenderTarget | null;
  private readonly quadScene = new THREE.Scene();
  private readonly quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad: THREE.Mesh;
  private readonly uber: THREE.ShaderMaterial;
  private readonly brightMat: THREE.ShaderMaterial | null;
  private readonly blurMat: THREE.ShaderMaterial | null;
  private readonly lutData = new Uint8Array(COLOR_GRADE_LUT_SIZE ** 3 * 4);
  private readonly lutTexture: THREE.DataTexture;
  private readonly bufSize = new THREE.Vector2();
  private readonly shockWorld = new THREE.Vector3();
  private readonly shockProj = new THREE.Vector3();
  private shockStrength = 0;
  /** 最後に書いた時間帯の補間（同じなら LUT を書き換えない） */
  private lutKey = '';
  private shockElapsed = 0;

  /**
   * @param renderer 描画器
   * @param config 構成（パスの組み合わせは生成時に固定する）
   * @param tod 時間帯（LUT の初期値）
   */
  constructor(
    private readonly renderer: PostFxRendererPort,
    config: PostFxConfig,
    tod: TimeOfDay,
  ) {
    const n = COLOR_GRADE_LUT_SIZE;
    buildColorGradeLut(tod, this.lutData);
    this.lutTexture = new THREE.DataTexture(this.lutData, n * n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.lutTexture.minFilter = THREE.LinearFilter;
    this.lutTexture.magFilter = THREE.LinearFilter;
    this.lutTexture.generateMipmaps = false;
    this.lutTexture.needsUpdate = true;

    this.bloomA = config.bloom ? makeTarget(false) : null;
    this.bloomB = config.bloom ? makeTarget(false) : null;
    const defines: Record<string, string> = { FXAA: '' };
    if (config.bloom) defines.BLOOM = '';
    this.uber = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: UBER_FRAG,
      defines,
      uniforms: {
        tScene: { value: this.sceneTarget.texture },
        tLut: { value: this.lutTexture },
        tBloom: { value: this.bloomA?.texture ?? null },
        uTexel: { value: new THREE.Vector2(1, 1) },
        uAspect: { value: 1 },
        uShock: { value: new THREE.Vector4(0.5, 0.5, 0, 0) },
        uVignette: { value: VIGNETTE_STRENGTH },
        uLutSize: { value: n },
        uBloomStrength: { value: BLOOM_STRENGTH },
        uNightTone: { value: new THREE.Vector2(1, 1) },
        uZoomBlur: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.brightMat = config.bloom
      ? makePassMaterial(BRIGHT_FRAG, {
          tSrc: { value: this.sceneTarget.texture },
          uSrcTexel: { value: new THREE.Vector2(1, 1) },
          uThreshold: { value: BLOOM_THRESHOLD },
          uKnee: { value: BLOOM_KNEE },
        })
      : null;
    this.blurMat = config.bloom
      ? makePassMaterial(BLUR_FRAG, { tSrc: { value: null }, uStep: { value: new THREE.Vector2(1, 0) } })
      : null;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.quad = new THREE.Mesh(geo, this.uber);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
    this.setSize();
  }

  /** @returns シーンの描画先 */
  getSceneTarget(): THREE.WebGLRenderTarget {
    return this.sceneTarget;
  }

  /** @returns ユーバーパスのマテリアル */
  getUberMaterial(): THREE.ShaderMaterial {
    return this.uber;
  }

  /** @returns Bloom の描画先の大きさ（Bloom なしは 0） */
  getBloomTargetSize(): { width: number; height: number } {
    return { width: this.bloomA?.width ?? 0, height: this.bloomA?.height ?? 0 };
  }

  /** 描画バッファ（画面の大きさ × devicePixelRatio）に描画先を合わせる。リサイズ・画素比の変更時に呼ぶ */
  setSize(): void {
    const { x: w, y: h } = this.renderer.getDrawingBufferSize(this.bufSize);
    const width = Math.max(1, Math.floor(w));
    const height = Math.max(1, Math.floor(h));
    this.sceneTarget.setSize(width, height);
    (this.uber.uniforms.uTexel.value as THREE.Vector2).set(1 / width, 1 / height);
    this.uber.uniforms.uAspect.value = width / height;
    if (this.bloomA && this.bloomB && this.brightMat) {
      const bw = Math.max(1, Math.floor(width / BLOOM_DOWNSCALE));
      const bh = Math.max(1, Math.floor(height / BLOOM_DOWNSCALE));
      this.bloomA.setSize(bw, bh);
      this.bloomB.setSize(bw, bh);
      (this.brightMat.uniforms.uSrcTexel.value as THREE.Vector2).set(1 / width, 1 / height);
    }
  }

  /**
   * 時間帯の LUT に差し替える（同じテクスチャの中身だけを書き換える）
   * @param tod 時間帯
   */
  setTimeOfDay(tod: TimeOfDay): void {
    buildColorGradeLut(tod, this.lutData);
    this.lutTexture.needsUpdate = true;
    this.lutKey = '';
  }

  /**
   * 時間帯の補間に合わせて LUT を混ぜる（visual_update_daytime_tokyo_spec §10.1）。
   * 割合は 1/64 刻みに丸め、前回と同じなら書き換えない（昼・夜の間は何もしない）
   * @param blend 時間帯の補間
   */
  setDayBlend(blend: DayBlend): void {
    const step = Math.round(Math.min(1, Math.max(0, blend.t)) * LUT_BLEND_STEPS);
    let key = `${blend.a}>${blend.b}:${step}`;
    if (step === 0) key = blend.a;
    else if (step === LUT_BLEND_STEPS) key = blend.b;
    if (key === this.lutKey) return;
    this.lutKey = key;
    blendColorGradeLuts(blend.a, blend.b, step / LUT_BLEND_STEPS, this.lutData);
    this.lutTexture.needsUpdate = true;
  }

  /**
   * 夜の色調と露出（LUT の前で露出を掛け、ガンマのべき乗で暗部を持ち上げる。visual_update_daytime_tokyo_spec §10.11）
   * @param exposure 露出（1 = 変えない）
   * @param gamma べき乗の指数（1 = 変えない。1 未満で暗部が明るくなる）
   */
  setNightTone(exposure: number, gamma: number): void {
    (this.uber.uniforms.uNightTone.value as THREE.Vector2).set(exposure, gamma);
  }

  /**
   * スポーン時の寄りのスピード感（画面の外側ほど強い放射状のぼかし）
   * @param strength 強さ（0 = 掛けない、1 = 最大）
   */
  setZoomBlur(strength: number): void {
    this.uber.uniforms.uZoomBlur.value = Math.min(1, Math.max(0, strength));
  }

  /**
   * 爆発の衝撃（陽炎・色収差）を起こす。進行中の衝撃より弱いものは無視する
   * @param worldX ワールド X（m）
   * @param worldY ワールド Y（m）
   * @param height 高さ（m）
   * @param strength 強さ（0〜1）
   */
  triggerShock(worldX: number, worldY: number, height: number, strength: number): void {
    if (strength <= 0) return;
    if (strength < this.shockStrength * shockImpulseAt(this.shockElapsed)) return;
    this.shockStrength = strength;
    this.shockElapsed = 0;
    this.shockWorld.set(worldX, height, worldY);
  }

  /**
   * 毎フレームの更新（衝撃の減衰と、発生位置の画面座標）
   * @param dt 経過時間（秒）
   * @param camera 描画カメラ
   */
  update(dt: number, camera: THREE.Camera): void {
    const shock = this.uber.uniforms.uShock.value as THREE.Vector4;
    if (this.shockStrength <= 0) {
      shock.z = 0;
      return;
    }
    this.shockElapsed += dt;
    const impulse = this.shockStrength * shockImpulseAt(this.shockElapsed);
    if (impulse <= 0) {
      this.shockStrength = 0;
      shock.z = 0;
      return;
    }
    this.shockProj.copy(this.shockWorld).project(camera);
    shock.set(this.shockProj.x * 0.5 + 0.5, this.shockProj.y * 0.5 + 0.5, impulse, this.shockElapsed);
  }

  /**
   * シーンを描画先へ描き、ポストのパスを通して画面へ出す
   * @param scene シーン
   * @param camera カメラ
   */
  render(scene: THREE.Object3D, camera: THREE.Camera): void {
    const r = this.renderer;
    r.setRenderTarget(this.sceneTarget);
    r.render(scene, camera);
    this.renderBloom();
    r.setRenderTarget(null);
    this.quad.material = this.uber;
    r.render(this.quadScene, this.quadCamera);
  }

  /** Bloom の 3 パス（輝度抽出 → 横ぼかし → 縦ぼかし。結果は bloomA） */
  private renderBloom(): void {
    if (!this.bloomA || !this.bloomB || !this.brightMat || !this.blurMat) return;
    const r = this.renderer;
    const step = this.blurMat.uniforms.uStep.value as THREE.Vector2;
    this.quad.material = this.brightMat;
    r.setRenderTarget(this.bloomA);
    r.render(this.quadScene, this.quadCamera);
    this.quad.material = this.blurMat;
    this.blurMat.uniforms.tSrc.value = this.bloomA.texture;
    step.set(1 / this.bloomA.width, 0);
    r.setRenderTarget(this.bloomB);
    r.render(this.quadScene, this.quadCamera);
    this.blurMat.uniforms.tSrc.value = this.bloomB.texture;
    step.set(0, 1 / this.bloomA.height);
    r.setRenderTarget(this.bloomA);
    r.render(this.quadScene, this.quadCamera);
  }

  /**
   * シェーダの事前コンパイル。シーンは描画先を設定した状態でコンパイルする（画面と同じプログラムになる）
   * @param compileScene 描画先を設定した状態でシーンをコンパイルする処理
   */
  warmUp(compileScene: () => void): void {
    const r = this.renderer;
    r.setRenderTarget(this.sceneTarget);
    compileScene();
    if (this.bloomA && this.brightMat && this.blurMat) {
      r.setRenderTarget(this.bloomA);
      for (const m of [this.brightMat, this.blurMat]) {
        this.quad.material = m;
        r.compile(this.quadScene, this.quadCamera);
      }
    }
    r.setRenderTarget(null);
    this.quad.material = this.uber;
    r.compile(this.quadScene, this.quadCamera);
  }

  /** GPU 資源を解放する */
  dispose(): void {
    this.sceneTarget.dispose();
    this.bloomA?.dispose();
    this.bloomB?.dispose();
    this.uber.dispose();
    this.brightMat?.dispose();
    this.blurMat?.dispose();
    this.lutTexture.dispose();
    this.quad.geometry.dispose();
  }
}
