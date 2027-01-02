import * as THREE from 'three';
import { RENDER_LAYERS } from '../../../shared/LightingShadowSystem';
import { EXPLOSION_SPECS } from '../../game/constants';
import type { ExplosionClass } from '../../game/GameTypes';
import type { ExplosionEvent } from '../../game/WorldTypes';

// ============================================================================
// 1. プロシージャル・シェーダー定義（テクスチャ完全不要）
// ============================================================================

const COMMON_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// (A) 中心閃光・スターバーストフレアシェーダー
const FLASH_FRAG = /* glsl */ `
  uniform float uProgress;
  uniform float uSeed;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    float angle = atan(p.y, p.x) + uSeed * 6.2831;
    float rays = 0.55 + 0.45 * pow(abs(cos(angle * 4.0)), 3.0);
    float core = exp(-r * 5.2);
    float halo = pow(max(0.0, 1.0 - r), 2.4) * rays;
    float fade = (1.0 - smoothstep(0.15, 1.0, uProgress));
    float intensity = (core * 1.8 + halo * 0.95) * fade;

    vec3 col = mix(vec3(1.0, 0.65, 0.15), vec3(1.0, 1.0, 0.95), clamp(core * 1.4, 0.0, 1.0));
    gl_FragColor = vec4(col * 2.2, intensity);
  }
`;

// (B) 火球シェーダー：FBMノイズで炎の塊と白熱コアを生成
const FIREBALL_FRAG = /* glsl */ `
  uniform float uProgress;
  uniform float uSeed;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.05;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float dist = length(p);
    if (dist > 1.0) discard;

    // 外側へ膨張しながらうねるノイズ
    float n = fbm(p * 3.4 + vec2(uSeed * 13.7, -uProgress * 3.2));
    float density = (1.0 - dist) + (n - 0.5) * 0.72;

    // 時間経過で輪郭が削れて消えていくマスク
    float threshold = mix(0.12, 0.86, uProgress);
    float alpha = smoothstep(threshold, threshold + 0.34, density);
    alpha *= (1.0 - smoothstep(0.6, 1.0, uProgress));

    // 黒体放射風のカラーランプ（深紅 → 鮮オレンジ → 金黄 → 白熱）
    vec3 col = mix(vec3(0.9, 0.12, 0.0), vec3(1.0, 0.48, 0.05), smoothstep(0.18, 0.52, density));
    col = mix(col, vec3(1.0, 0.95, 0.45), smoothstep(0.48, 0.82, density));
    col = mix(col, vec3(1.0, 1.0, 1.0), smoothstep(0.7, 1.0, density) * (1.0 - uProgress * 0.75));

    gl_FragColor = vec4(col * 2.0, alpha);
  }
`;

// (C) 衝撃波リングシェーダー
const SHOCKWAVE_FRAG = /* glsl */ `
  uniform float uProgress;
  uniform float uTintMix;
  varying vec2 vUv;

  void main() {
    float r = length(vUv * 2.0 - 1.0);
    float ring = smoothstep(0.48, 0.84, r) * (1.0 - smoothstep(0.84, 1.0, r));
    float alpha = ring * (1.0 - uProgress) * 1.0;
    vec3 outerCol = mix(vec3(1.0, 0.38, 0.05), vec3(1.0, 0.92, 0.55), ring);
    vec3 hotCol = mix(vec3(1.0, 0.65, 0.15), vec3(1.0, 1.0, 0.92), ring);
    vec3 col = mix(outerCol, hotCol, uTintMix) * 1.45;
    gl_FragColor = vec4(col, alpha);
  }
`;

// (D) 地面の照り返しグローシェーダー
const GLOW_FRAG = /* glsl */ `
  uniform float uProgress;
  varying vec2 vUv;

  void main() {
    float r = length(vUv * 2.0 - 1.0);
    float falloff = pow(max(0.0, 1.0 - r), 2.0);
    float alpha = falloff * max(0.0, 1.0 - uProgress * 1.15) * 0.95;
    vec3 col = mix(vec3(1.0, 0.32, 0.04), vec3(1.0, 0.82, 0.35), falloff) * 1.35;
    gl_FragColor = vec4(col, alpha);
  }
`;

// (E) GPU火花パーティクルシェーダー（空気抵抗をシェーダー内で解析計算）
const SPARK_VERT = /* glsl */ `
  attribute vec3 aVelocity;
  attribute float aSize;
  attribute float aLife;
  uniform float uTime;
  varying float vAlpha;

  void main() {
    float t = min(uTime, aLife);
    float drag = 4.2;
    // 空気抵抗による減速移動の解析解
    vec3 pos = position + aVelocity * (1.0 - exp(-t * drag)) / drag;

    vAlpha = max(0.0, 1.0 - uTime / aLife);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * (340.0 / max(1.0, -mvPosition.z)) * vAlpha;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const SPARK_FRAG = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float glow = smoothstep(0.5, 0.04, d);
    gl_FragColor = vec4(vec3(1.0, 0.86, 0.42) * 1.6, glow * vAlpha);
  }
`;

// ============================================================================
// 2. 爆発クラス別パラメータ定義
// ============================================================================

const FIREBALL_LAYER_COUNTS: Record<ExplosionClass, number> = {
  EXPLODE_SMALL: 6,
  EXPLODE_NORMAL: 10,
  EXPLODE_LARGE: 14,
  EXPLODE_NO_RING: 8,
};

const GPU_SPARK_COUNTS: Record<ExplosionClass, number> = {
  EXPLODE_SMALL: 32,
  EXPLODE_NORMAL: 56,
  EXPLODE_LARGE: 84,
  EXPLODE_NO_RING: 40,
};

interface FireballLayer {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  delay: number;
  life: number;
  maxScale: number;
  rotSpeed: number;
  velX: number;
  velZ: number;
}

interface ShockwaveLayer {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  delay: number;
  duration: number;
  maxScale: number;
}

/**
 * 爆発エフェクト生成オプション
 */
export interface ExplosionVfxOptions {
  /** 爆発規模クラス */
  explosionClass?: ExplosionClass;
  /** 爆風半径（メートル） */
  radius?: number;
  /** 共有 PlaneGeometry（指定時は dispose 対象外） */
  sharedPlaneGeo?: THREE.PlaneGeometry;
}

/**
 * テクスチャレス・プロシージャルGLSL爆発VFX単体インスタンス
 *
 * 中心閃光フレア・地面照り返しグロー・二重衝撃波リング・FBM多段拡散火球・GPU火花パーティクルを
 * `ShaderMaterial` + `THREE.AdditiveBlending` で描画し、`dispose()` で確実に解放する。
 */
export class ExplosionVFX {
  readonly group = new THREE.Group();
  private age = 0;
  private readonly duration = 1.05;
  private readonly radiusScale: number;
  private readonly hasRing: boolean;

  private readonly ownsPlaneGeo: boolean;
  private readonly planeGeo: THREE.PlaneGeometry;
  private readonly glowMat: THREE.ShaderMaterial;
  private readonly glowMesh: THREE.Mesh;
  private readonly flashMat: THREE.ShaderMaterial;
  private readonly flashMesh: THREE.Mesh;
  private readonly rings: ShockwaveLayer[] = [];
  private readonly fireballs: FireballLayer[] = [];
  private readonly sparksGeo: THREE.BufferGeometry;
  private readonly sparksMat: THREE.ShaderMaterial;
  private readonly sparksCount: number;

  /**
   * プロシージャル爆発VFXを初期化する。
   * @param position Three.js ワールド座標（`x, y=高さ, z`）
   * @param options 爆発規模クラス・半径・共有ジオメトリ等のオプション
   */
  constructor(position: THREE.Vector3, options: ExplosionVfxOptions = {}) {
    this.group.position.copy(position);

    const explosionClass: ExplosionClass = options.explosionClass ?? 'EXPLODE_NORMAL';
    const spec = EXPLOSION_SPECS[explosionClass];
    const rMax = Math.max(options.radius ?? 0, spec.radiusMeters * 0.8);
    this.radiusScale = Math.max(0.75, rMax / 7.5);
    this.hasRing = spec.hasRing;

    this.ownsPlaneGeo = !options.sharedPlaneGeo;
    this.planeGeo = options.sharedPlaneGeo ?? new THREE.PlaneGeometry(1, 1);

    // ① 地面の照り返し（XZ平面に寝かせる：見下ろしカメラ想定）
    this.glowMat = this.createAdditiveShader(GLOW_FRAG, { uProgress: { value: 0 } });
    this.glowMesh = this.createGroundPlane(this.glowMat, 0.02);
    this.group.add(this.glowMesh);

    // ② 中心白熱閃光・スターバーストフレア
    this.flashMat = this.createAdditiveShader(FLASH_FRAG, {
      uProgress: { value: 0 },
      uSeed: { value: Math.random() },
    });
    this.flashMesh = this.createGroundPlane(this.flashMat, 0.08);
    this.group.add(this.flashMesh);

    // ③ 二重衝撃波リング（高速白熱リング + 遅延熱波リング）
    if (this.hasRing) {
      this.rings.push(this.createShockwaveLayer(0, 0.42, 9.2, 1.0, 0.05));
      this.rings.push(this.createShockwaveLayer(0.06, 0.56, 7.6, 0.15, 0.04));
      for (const ring of this.rings) {
        this.group.add(ring.mesh);
      }
    }

    // ④ 多段拡散火球（クラス別枚数を位置・回転・タイミング・飛散方向をズラして重ねる）
    const fireballCount = FIREBALL_LAYER_COUNTS[explosionClass];
    for (let i = 0; i < fireballCount; i++) {
      const layer = this.createFireballLayer(i, fireballCount);
      this.fireballs.push(layer);
      this.group.add(layer.mesh);
    }

    // ⑤ 火花パーティクル（GPU計算）
    this.sparksCount = GPU_SPARK_COUNTS[explosionClass];
    this.sparksGeo = this.createSparksGeometry(this.sparksCount);
    this.sparksMat = new THREE.ShaderMaterial({
      vertexShader: SPARK_VERT,
      fragmentShader: SPARK_FRAG,
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sparks = new THREE.Points(this.sparksGeo, this.sparksMat);
    sparks.position.y = 0.25;
    sparks.renderOrder = RENDER_LAYERS.VFX.renderOrder;
    sparks.frustumCulled = false;
    this.group.add(sparks);
  }

  /**
   * 衝撃波リングが有効かどうかを返す。
   * @returns 衝撃波リングを持つ場合 true
   */
  get hasShockwave(): boolean {
    return this.hasRing;
  }

  /**
   * 多段火球レイヤー数を返す。
   * @returns 火球レイヤー数
   */
  get fireballCount(): number {
    return this.fireballs.length;
  }

  /**
   * GPU火花パーティクル数を返す。
   * @returns 火花パーティクル数
   */
  get sparkCount(): number {
    return this.sparksCount;
  }

  /**
   * 毎フレーム呼び出し、アニメーション進行を更新する。
   * @param dt 経過時間（秒）
   * @returns 再生継続中は true、再生終了で false
   */
  update(dt: number): boolean {
    this.age += dt;
    const t = Math.min(1, this.age / this.duration);

    // ① 照り返し更新
    this.glowMat.uniforms.uProgress.value = t;
    const glowScale = (9.0 + t * 4.5) * this.radiusScale;
    this.glowMesh.scale.set(glowScale, glowScale, 1);

    // ② 中心閃光更新（0〜0.26秒で強烈にフラッシュ）
    const flashT = Math.min(1, this.age / 0.26);
    this.flashMesh.visible = flashT < 1;
    if (flashT < 1) {
      const flashEase = 1 - (1 - flashT) ** 2;
      const flashScale = (3.0 + flashEase * 7.5) * this.radiusScale;
      this.flashMesh.scale.set(flashScale, flashScale, 1);
      this.flashMat.uniforms.uProgress.value = flashT;
    }

    // ③ 衝撃波リング更新
    for (const ring of this.rings) {
      this.updateShockwaveLayer(ring);
    }

    // ④ 火球レイヤー更新
    for (const fb of this.fireballs) {
      this.updateFireballLayer(fb, dt);
    }

    // ⑤ 火花更新
    this.sparksMat.uniforms.uTime.value = this.age;

    return this.age < this.duration;
  }

  /**
   * GPUメモリ（ジオメトリ・マテリアル）を解放する。
   */
  dispose(): void {
    if (this.ownsPlaneGeo) {
      this.planeGeo.dispose();
    }
    this.glowMat.dispose();
    this.flashMat.dispose();
    for (const ring of this.rings) {
      ring.material.dispose();
    }
    for (const fb of this.fireballs) {
      fb.material.dispose();
    }
    this.sparksGeo.dispose();
    this.sparksMat.dispose();
  }

  /**
   * 加算合成用の ShaderMaterial を生成する。
   * @param fragmentShader フラグメントシェーダー GLSL
   * @param uniforms ユニフォーム変数マップ
   * @returns 生成された ShaderMaterial
   */
  private createAdditiveShader(fragmentShader: string, uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      vertexShader: COMMON_VERT,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }

  /**
   * XZ平面に水平配置されたクワッドメッシュを生成する。
   * @param material 適用するマテリアル
   * @param yOffset Y高さオフセット
   * @returns 生成された Mesh
   */
  private createGroundPlane(material: THREE.ShaderMaterial, yOffset: number): THREE.Mesh {
    const mesh = new THREE.Mesh(this.planeGeo, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = yOffset;
    mesh.renderOrder = RENDER_LAYERS.VFX.renderOrder;
    mesh.frustumCulled = false;
    return mesh;
  }

  /**
   * 衝撃波リングレイヤーを生成する。
   * @param delay 開始遅延（秒）
   * @param duration 拡大再生時間（秒）
   * @param maxScale 最大スケール倍率
   * @param tintMix 白熱色ブレンド率（0..1）
   * @param yOffset Y高さオフセット
   * @returns 衝撃波レイヤー状態
   */
  private createShockwaveLayer(
    delay: number,
    duration: number,
    maxScale: number,
    tintMix: number,
    yOffset: number,
  ): ShockwaveLayer {
    const material = this.createAdditiveShader(SHOCKWAVE_FRAG, {
      uProgress: { value: 0 },
      uTintMix: { value: tintMix },
    });
    const mesh = this.createGroundPlane(material, yOffset);
    mesh.visible = false;
    return { mesh, material, delay, duration, maxScale };
  }

  /**
   * 衝撃波リングレイヤーを更新する。
   * @param ring 衝撃波レイヤー
   */
  private updateShockwaveLayer(ring: ShockwaveLayer): void {
    const localAge = this.age - ring.delay;
    if (localAge < 0 || localAge >= ring.duration) {
      ring.mesh.visible = false;
      return;
    }
    ring.mesh.visible = true;
    const ringT = localAge / ring.duration;
    const easeOut = 1 - (1 - ringT) ** 3;
    const ringScale = (1.0 + easeOut * ring.maxScale) * this.radiusScale;
    ring.mesh.scale.set(ringScale, ringScale, 1);
    ring.material.uniforms.uProgress.value = ringT;
  }

  /**
   * 個別の火球レイヤーを生成する。
   * @param index レイヤーインデックス
   * @param total 総火球数
   * @returns 火球レイヤー状態
   */
  private createFireballLayer(index: number, total: number): FireballLayer {
    const mat = this.createAdditiveShader(FIREBALL_FRAG, {
      uProgress: { value: 0 },
      uSeed: { value: Math.random() * 10 },
    });
    const mesh = this.createGroundPlane(mat, 0.1 + index * 0.025);
    mesh.rotation.z = Math.random() * Math.PI * 2;
    const angle = (index / Math.max(1, total)) * Math.PI * 2 + Math.random() * 0.6;
    const isCore = index < 2;
    const offsetDist = isCore ? 0.35 : 0.7 + Math.random() * 0.65;
    mesh.position.x = Math.cos(angle) * offsetDist * this.radiusScale;
    mesh.position.z = Math.sin(angle) * offsetDist * this.radiusScale;
    mesh.visible = false;

    const spreadSpeed = (isCore ? 0.6 : 2.2 + Math.random() * 2.4) * this.radiusScale;
    return {
      mesh,
      material: mat,
      delay: index * 0.028,
      life: 0.52 + Math.random() * 0.32,
      maxScale: (isCore ? 4.4 + Math.random() * 1.4 : 3.0 + Math.random() * 2.2) * this.radiusScale,
      rotSpeed: (Math.random() - 0.5) * 3.0,
      velX: Math.cos(angle) * spreadSpeed,
      velZ: Math.sin(angle) * spreadSpeed,
    };
  }

  /**
   * 単一の火球レイヤーを時間経過に応じて更新する。
   * @param fb 火球レイヤー
   * @param dt 経過時間（秒）
   */
  private updateFireballLayer(fb: FireballLayer, dt: number): void {
    const localAge = this.age - fb.delay;
    if (localAge < 0 || localAge > fb.life) {
      fb.mesh.visible = false;
      return;
    }
    fb.mesh.visible = true;
    const p = localAge / fb.life;
    const scale = (0.4 + Math.sin(p * Math.PI * 0.72) * 0.98) * fb.maxScale;
    fb.mesh.scale.set(scale, scale, 1);
    fb.mesh.rotation.z += fb.rotSpeed * dt;
    fb.mesh.position.x += fb.velX * dt * (1 - p * 0.6);
    fb.mesh.position.z += fb.velZ * dt * (1 - p * 0.6);
    fb.material.uniforms.uProgress.value = p;
  }

  /**
   * GPU火花パーティクル用の属性バッファを生成する。
   * @param sparkCount 火花パーティクル数
   * @returns 属性設定済み BufferGeometry
   */
  private createSparksGeometry(sparkCount: number): THREE.BufferGeometry {
    const positions = new Float32Array(sparkCount * 3);
    const velocities = new Float32Array(sparkCount * 3);
    const sizes = new Float32Array(sparkCount);
    const lives = new Float32Array(sparkCount);
    const speedScale = Math.sqrt(this.radiusScale);

    for (let i = 0; i < sparkCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (8 + Math.random() * 20) * speedScale;
      velocities[i * 3 + 0] = Math.cos(angle) * speed;
      velocities[i * 3 + 1] = (2.0 + Math.random() * 4.0) * speedScale;
      velocities[i * 3 + 2] = Math.sin(angle) * speed;
      sizes[i] = 0.35 + Math.random() * 0.55;
      lives[i] = 0.45 + Math.random() * 0.5;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aVelocity', new THREE.BufferAttribute(velocities, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aLife', new THREE.BufferAttribute(lives, 1));
    return geo;
  }
}

/**
 * 複数のプロシージャル爆発VFXインスタンスを統合管理するマネージャ
 *
 * `ExplosionEvent` の発生に応じて `ExplosionVFX` を生成し、毎フレームの更新と
 * 再生完了時の自動 `dispose()` による GPU メモリ解放を行う。
 */
export class ExplosionVfxManager {
  readonly group = new THREE.Group();
  private readonly active: ExplosionVFX[] = [];
  private readonly sharedPlaneGeo = new THREE.PlaneGeometry(1, 1);
  /**
   * 事前コンパイル用の爆発（非表示のまま保持する）。マテリアルを破棄しないことで、three.js がシェーダの
   * プログラムを解放せず、爆発のたびの再コンパイル（引っかかり）を防ぐ（visual_update_daytime_tokyo.md §2.2）
   */
  private warmDummy: ExplosionVFX | null = null;

  /**
   * 現在再生中の爆発VFX数を返す。
   * @returns アクティブな爆発VFX数
   */
  get activeCount(): number {
    return this.active.length;
  }

  /**
   * 爆発イベントからプロシージャル爆発VFXを生成・登録する。
   * @param evt 爆発イベントデータ
   * @returns 生成された ExplosionVFX インスタンス
   */
  spawn(evt: ExplosionEvent): ExplosionVFX {
    const pos = new THREE.Vector3(evt.x, RENDER_LAYERS.VFX.yOffset + evt.z, evt.y);
    const vfx = new ExplosionVFX(pos, {
      explosionClass: evt.explosionClass,
      radius: evt.radius,
      sharedPlaneGeo: this.sharedPlaneGeo,
    });
    this.group.add(vfx.group);
    this.active.push(vfx);
    return vfx;
  }

  /**
   * 再生中の全爆発VFXを更新し、終了したものをシーンから除去・解放する。
   * @param dt 経過時間（秒）
   */
  update(dt: number): void {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const vfx = this.active[i];
      if (!vfx.update(dt)) {
        this.group.remove(vfx.group);
        vfx.dispose();
        this.active.splice(i, 1);
      }
    }
  }

  /**
   * 爆発VFXの各種シェーダーおよびジオメトリを事前コンパイルするためのウォームアップを実行する。
   * 一時的なダミーインスタンスをグループに追加した状態で compileFn を呼び出し、完了後に即座に解放する。
   * @param compileFn シーンのシェーダーコンパイルを実行するコールバック
   */
  warmUp(compileFn: () => void): void {
    if (!this.warmDummy) {
      this.warmDummy = new ExplosionVFX(new THREE.Vector3(0, RENDER_LAYERS.VFX.yOffset, 0), {
        explosionClass: 'EXPLODE_NORMAL',
        radius: 5,
        sharedPlaneGeo: this.sharedPlaneGeo,
      });
      this.group.add(this.warmDummy.group);
    }
    const dummy = this.warmDummy;
    dummy.group.visible = true;
    try {
      compileFn();
    } finally {
      // 破棄せず非表示で残す（プログラムを保持する）
      dummy.group.visible = false;
    }
  }

  /**
   * 全ての爆発VFXと共有ジオメトリを解放する。
   */
  dispose(): void {
    for (const vfx of this.active) {
      this.group.remove(vfx.group);
      vfx.dispose();
    }
    this.active.length = 0;
    if (this.warmDummy) {
      this.group.remove(this.warmDummy.group);
      this.warmDummy.dispose();
      this.warmDummy = null;
    }
    this.sharedPlaneGeo.dispose();
  }
}
