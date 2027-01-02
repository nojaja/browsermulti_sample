import * as THREE from 'three';
import { RENDER_LAYERS } from '../../../shared/LightingShadowSystem';

/**
 * 共通GLSLノイズ関数（Value Noise + FBM）およびGTA2風ピクセル化ヘルパー
 */
const GLSL_NOISE = /* glsl */ `
float hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm4(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

vec2 pixelateUv(vec2 uv, float resolution) {
  return resolution > 0.0 ? floor(uv * resolution) / resolution : uv;
}
`;

// ============================================================================
// 1. 飛翔する火炎瓶シェーダー（SDFによる瓶本体＋導火線の炎）
// ============================================================================

const MOLOTOV_QUAD_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const BOTTLE_FRAG = /* glsl */ `
uniform float uTime;
uniform float uPixelRes;
varying vec2 vUv;
${GLSL_NOISE}

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

void main() {
  vec2 uv = pixelateUv(vUv, uPixelRes);
  vec2 p = (uv - 0.5) * 2.0;

  // 瓶の胴体と首（SDF）
  float body = sdBox(p - vec2(0.0, -0.15), vec2(0.18, 0.32)) - 0.08;
  float neck = sdBox(p - vec2(0.0, 0.30), vec2(0.07, 0.18)) - 0.02;
  float bottle = min(body, neck);

  // 瓶の口の炎（高輝度コア＋外周グロー）
  vec2 flameP = p - vec2(0.0, 0.54);
  float n = vnoise(flameP * 6.0 - vec2(0.0, uTime * 18.0));
  float flameDist = length(flameP * vec2(1.1, 0.78)) - (0.28 + n * 0.14);
  float glow = exp(-max(0.0, flameDist) * 6.5) * 0.65;

  vec4 col = vec4(0.0);
  if (glow > 0.02) {
    col = vec4(vec3(1.0, 0.45, 0.05) * glow * 1.5, glow);
  }
  if (bottle < 0.0) {
    float highlight = smoothstep(0.06, -0.05, p.x + 0.08) * 0.35;
    vec3 glass = vec3(0.42, 0.22, 0.08) + vec3(highlight);
    col = vec4(glass, 1.0);
  }
  if (flameDist < 0.0) {
    float t = clamp(-flameDist * 3.8, 0.0, 1.0);
    vec3 fireCol = mix(vec3(1.0, 0.32, 0.02), vec3(1.0, 0.96, 0.58), t) * 1.6;
    col = vec4(fireCol, 1.0);
  }

  if (col.a < 0.01) discard;
  gl_FragColor = col;
}
`;

// ============================================================================
// 2. 小爆発の火球シェーダー（加算合成用）
// ============================================================================

const EXPLOSION_FIRE_FRAG = /* glsl */ `
uniform float uProgress;
uniform float uSeed;
uniform float uPixelRes;
varying vec2 vUv;
${GLSL_NOISE}

void main() {
  vec2 uv = pixelateUv(vUv, uPixelRes);
  vec2 p = (uv - 0.5) * 2.0;
  float dist = length(p);

  float angle = atan(p.y, p.x);
  vec2 noiseCoord = p * 2.6 + vec2(uSeed * 13.7, -uProgress * 3.5);
  float n = fbm4(noiseCoord + vec2(cos(angle), sin(angle)) * uProgress * 1.5);

  float maxRadius = mix(0.25, 1.0, smoothstep(0.0, 0.35, uProgress));
  float edge = maxRadius - dist + (n - 0.5) * 0.55;

  float fadeOut = 1.0 - smoothstep(0.35, 1.0, uProgress);
  float alpha = smoothstep(0.0, 0.25, edge) * fadeOut;

  float heat = clamp(edge * 1.6 * (1.0 - uProgress * 0.7), 0.0, 1.0);
  vec3 col = mix(vec3(0.9, 0.15, 0.0), vec3(1.0, 0.55, 0.05), smoothstep(0.0, 0.5, heat));
  col = mix(col, vec3(1.0, 0.98, 0.8), smoothstep(0.5, 0.95, heat));

  float flash = (1.0 - smoothstep(0.0, 0.18, uProgress)) * smoothstep(0.9, 0.0, dist);
  col += vec3(1.0, 0.9, 0.6) * flash * 1.5;

  if (alpha < 0.02) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

// ============================================================================
// 3. 小爆発の黒煙シェーダー（通常ブレンド用）
// ============================================================================

const EXPLOSION_SMOKE_FRAG = /* glsl */ `
uniform float uProgress;
uniform float uSeed;
uniform float uPixelRes;
varying vec2 vUv;
${GLSL_NOISE}

void main() {
  vec2 uv = pixelateUv(vUv, uPixelRes);
  vec2 p = (uv - 0.5) * 2.0;
  float dist = length(p);

  float n = fbm4(p * 2.2 + vec2(uSeed * 5.3, uProgress * 1.2));
  float radius = mix(0.3, 1.05, smoothstep(0.05, 0.6, uProgress));
  float mask = smoothstep(radius, radius - 0.45, dist + (n - 0.5) * 0.5);

  float fadeIn = smoothstep(0.05, 0.25, uProgress);
  float fadeOut = 1.0 - smoothstep(0.45, 1.0, uProgress);
  float alpha = mask * fadeIn * fadeOut * 0.75;

  vec3 smokeCol = mix(vec3(0.06, 0.05, 0.05), vec3(0.18, 0.15, 0.14), n);
  if (alpha < 0.02) discard;
  gl_FragColor = vec4(smokeCol, alpha);
}
`;

// ============================================================================
// 4. 延焼する地面の炎シェーダー（加算合成用）
// ============================================================================

const LINGERING_FIRE_FRAG = /* glsl */ `
uniform float uTime;
uniform float uLifeRatio;
uniform float uSeed;
uniform float uPixelRes;
varying vec2 vUv;
${GLSL_NOISE}

void main() {
  vec2 uv = pixelateUv(vUv, uPixelRes);
  vec2 p = (uv - 0.5) * 2.0;

  float n1 = fbm4(p * 2.8 + vec2(uSeed * 7.1, -uTime * 4.5));
  float n2 = fbm4(p * 5.0 + vec2(-uTime * 2.2, uSeed * 3.3));
  float dist = length(p);

  float shrink = 1.0 - smoothstep(0.7, 1.0, uLifeRatio);
  float intensity = (0.85 * shrink) - dist + (n1 * 0.6 + n2 * 0.3 - 0.45);
  float alpha = smoothstep(0.0, 0.25, intensity);

  vec3 col = mix(vec3(0.95, 0.18, 0.0), vec3(1.0, 0.75, 0.15), smoothstep(0.1, 0.55, intensity));
  col = mix(col, vec3(1.0, 0.98, 0.75), smoothstep(0.55, 0.85, intensity));

  if (alpha < 0.02) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

// ============================================================================
// 5. 地面の焦げ跡（デカール）シェーダー
// ============================================================================

const SCORCH_FRAG = /* glsl */ `
uniform float uAlpha;
uniform float uSeed;
uniform float uPixelRes;
varying vec2 vUv;
${GLSL_NOISE}

void main() {
  vec2 uv = pixelateUv(vUv, uPixelRes);
  vec2 p = (uv - 0.5) * 2.0;
  float dist = length(p);
  float n = fbm4(p * 3.5 + vec2(uSeed * 11.1));
  float mask = smoothstep(0.85, 0.25, dist + (n - 0.5) * 0.45);
  float alpha = mask * uAlpha * 0.8;

  if (alpha < 0.01) discard;
  gl_FragColor = vec4(0.03, 0.02, 0.02, alpha);
}
`;

// ============================================================================
// 6. 飛び散る火花パーティクルシェーダー（Points用・テクスチャ不要）
// ============================================================================

const MOLOTOV_SPARK_VERT = /* glsl */ `
attribute float aSize;
attribute float aAlpha;
varying float vAlpha;

void main() {
  vAlpha = aAlpha;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * (200.0 / max(1.0, -mvPosition.z));
  gl_Position = projectionMatrix * mvPosition;
}
`;

const MOLOTOV_SPARK_FRAG = /* glsl */ `
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float core = smoothstep(0.5, 0.05, d);
  vec3 col = mix(vec3(1.0, 0.35, 0.0), vec3(1.0, 0.95, 0.6), core);
  gl_FragColor = vec4(col, core * vAlpha);
}
`;

// ============================================================================
// 公開型・VFXマネージャ本体
// ============================================================================

/**
 * 同期対象となる飛翔中の火炎瓶プロジェクタイル状態
 */
export interface MolotovProjectileSample {
  id: string;
  x: number;
  y: number;
  z: number;
  groundZ: number;
}

/**
 * 同期対象となる火炎瓶由来の延焼ゾーン状態
 */
export interface MolotovFireZoneSample {
  id: string;
  x: number;
  y: number;
  groundZ: number;
  radius: number;
  ttl: number;
  maxTtl: number;
}

/**
 * 火炎瓶VFX設定オプション
 */
export interface MolotovVfxOptions {
  /** GTA2風ドット量子化解像度（0で滑らかな現代的シェーダー、32〜48でレトロ風。既定 40） */
  pixelResolution?: number;
}

/**
 * 小爆発（火炎瓶着弾 / グレネード爆発共通）生成オプション
 */
export interface SmallExplosionOptions {
  x: number;
  y: number;
  groundZ: number;
  radius: number;
  zoneId?: string;
  lingerDuration?: number;
  withPatches?: boolean;
}

interface ActiveBottleVisual {
  bottleMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  shadowMesh: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;
}

interface FirePatch {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  velocity: THREE.Vector2;
}

interface SparkData {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface ActiveMolotovExplosion {
  zoneId: string;
  origin: THREE.Vector3;
  groundZ: number;
  elapsed: number;
  fireDuration: number;
  lingerDuration: number;
  scorchDuration: number;
  zoneLifeRatio: number;
  extinguished: boolean;
  fireballMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  smokeMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  scorchMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  patches: FirePatch[];
  sparksPoints: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  sparks: SparkData[];
}

const PATCH_COUNT = 6;
const SPARK_COUNT = 28;
const MAX_TRAIL_PARTICLES = 128;
const EXPLOSION_FIRE_DURATION = 0.65;
const SCORCH_FADE_DURATION = 4.5;

interface TrailParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
}

/**
 * GTA2風 火炎瓶（Molotov Cocktail）ゼロテクスチャ VFX マネージャ
 *
 * 飛翔中のガラス瓶＋導火線炎＋地面ドロップシャドウ、着弾時の小爆発（火球・黒煙・火花・焦げ跡）、
 * 放射状延焼クラスタ、および動的ポイントライトを一括管理する。
 */
export class MolotovVfxManager {
  readonly group = new THREE.Group();
  /**
   * シェーダープログラム常駐用の非表示グループ。
   * 爆発・瓶の各マテリアルを1組だけ破棄せず保持し、事前コンパイル済みプログラムが
   * 最後の利用者の dispose で解放されて次回生成時に再コンパイルされる（ラグ）のを防ぐ。
   */
  readonly warmGroup = new THREE.Group();

  private readonly pixelRes: number;
  private readonly planeGeo: THREE.PlaneGeometry;
  private readonly shadowGeo: THREE.CircleGeometry;
  private readonly projectileVisuals = new Map<string, ActiveBottleVisual>();
  private readonly explosions: ActiveMolotovExplosion[] = [];
  private readonly triggeredZoneIds = new Set<string>();
  private readonly trailPoints: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly trailParticles: TrailParticle[] = [];
  private trailCursor = 0;
  /** 使用中のトレイルの添字。描画属性は元のリング位置のままにする。 */
  private readonly liveTrails = new Uint8Array(MAX_TRAIL_PARTICLES);
  private trailCount = 0;
  private totalTime = 0;

  /**
   * 火炎瓶VFXマネージャを初期化する。
   * @param options ピクセル化解像度等のオプション
   */
  constructor(options: MolotovVfxOptions = {}) {
    this.pixelRes = options.pixelResolution ?? 40;
    this.planeGeo = new THREE.PlaneGeometry(1, 1);
    this.planeGeo.rotateX(-Math.PI / 2);
    this.shadowGeo = new THREE.CircleGeometry(0.32, 16);
    this.shadowGeo.rotateX(-Math.PI / 2);

    const positions = new Float32Array(MAX_TRAIL_PARTICLES * 3);
    const sizes = new Float32Array(MAX_TRAIL_PARTICLES);
    const alphas = new Float32Array(MAX_TRAIL_PARTICLES);
    for (let i = 0; i < MAX_TRAIL_PARTICLES; i++) {
      this.trailParticles.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 1, maxLife: 1, size: 0 });
    }
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    trailGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    trailGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    const trailMat = new THREE.ShaderMaterial({
      vertexShader: MOLOTOV_SPARK_VERT,
      fragmentShader: MOLOTOV_SPARK_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.trailPoints = new THREE.Points(trailGeo, trailMat);
    this.trailPoints.renderOrder = RENDER_LAYERS.VFX.renderOrder + 1;
    this.trailPoints.frustumCulled = false;
    this.trailPoints.visible = false;
    this.group.add(this.trailPoints);
    this.buildWarmGroup();
  }

  /**
   * 爆発（焦げ跡・黒煙・火球・延焼パッチ・火花）と瓶・影のマテリアルを1組生成し、
   * 非表示の常駐グループへ移す。warmUpSceneShaders で一括コンパイルされ、以後破棄しない。
   */
  private buildWarmGroup(): void {
    this.warmGroup.visible = false;
    this.group.add(this.warmGroup);
    const before = this.group.children.length;
    this.createBottleVisual();
    this.spawnExplosionInternal({ id: '', x: 0, y: 0, groundZ: 0, radius: 1, ttl: 0, maxTtl: 0 }, true);
    this.explosions.pop();
    const created = this.group.children.slice(before);
    for (const obj of created) this.warmGroup.add(obj);
  }

  /**
   * 現在描画中の飛翔中火炎瓶数を返す。
   * @returns アクティブな火炎瓶メッシュ数
   */
  get activeProjectileCount(): number {
    return this.projectileVisuals.size;
  }

  /**
   * 現在進行中の着弾爆発・延焼・焦げ跡エフェクト数を返す。
   * @returns アクティブな爆発エフェクト数
   */
  get activeExplosionCount(): number {
    return this.explosions.length;
  }

  /**
   * 延焼を伴わない単発の小爆発VFX（グレネード等）または延焼付き小爆発を生成する。
   * @param opts 小爆発パラメータ
   */
  spawnSmallExplosion(opts: SmallExplosionOptions): void {
    const fz: MolotovFireZoneSample = {
      id: opts.zoneId ?? '',
      x: opts.x,
      y: opts.y,
      groundZ: opts.groundZ,
      radius: opts.radius,
      ttl: opts.lingerDuration ?? 0,
      maxTtl: opts.lingerDuration ?? 0,
    };
    this.spawnExplosionInternal(fz, opts.withPatches ?? false);
  }

  /**
   * 飛翔中の火炎瓶プロジェクタイル群を同期し、瓶・導火線・ドロップシャドウを更新する。
   * @param projectiles 飛翔中の火炎瓶サンプル一覧
   * @param dt 経過時間（秒）
   */
  syncProjectiles(projectiles: readonly MolotovProjectileSample[], dt: number): void {
    const activeIds = new Set<string>();
    for (const sample of projectiles) {
      activeIds.add(sample.id);
      let vis = this.projectileVisuals.get(sample.id);
      if (!vis) {
        vis = this.createBottleVisual();
        this.projectileVisuals.set(sample.id, vis);
      }
      this.updateBottleVisual(vis, sample, dt);
    }

    for (const [id, vis] of this.projectileVisuals.entries()) {
      if (activeIds.has(id)) continue;
      this.disposeBottleVisual(vis);
      this.projectileVisuals.delete(id);
    }
  }

  /**
   * 火炎瓶由来の延焼ゾーン群を同期し、新規着弾に対して小爆発・延焼クラスタを生成する。
   * @param fireZones 火炎瓶由来の延焼ゾーンサンプル一覧
   */
  syncFireZones(fireZones: readonly MolotovFireZoneSample[]): void {
    const activeMap = new Map<string, MolotovFireZoneSample>();
    for (const fz of fireZones) {
      activeMap.set(fz.id, fz);
      if (!this.triggeredZoneIds.has(fz.id)) {
        this.triggeredZoneIds.add(fz.id);
        this.spawnExplosion(fz);
      }
    }

    for (const ex of this.explosions) {
      const fz = activeMap.get(ex.zoneId);
      if (fz) {
        const maxTtl = Math.max(0.001, fz.maxTtl);
        ex.zoneLifeRatio = THREE.MathUtils.clamp(1 - fz.ttl / maxTtl, 0, 1);
      } else {
        ex.extinguished = true;
        ex.zoneLifeRatio = 1;
      }
    }
  }

  /**
   * 全火炎瓶VFXのシェーダー時間・アニメーション・火花物理・ライトを更新する。
   * @param dt 経過時間（秒）
   */
  update(dt: number): void {
    if (dt <= 0) return;
    this.totalTime += dt;

    for (const vis of this.projectileVisuals.values()) {
      vis.bottleMesh.material.uniforms.uTime.value = this.totalTime;
    }

    this.updateTrailParticles(dt);

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.elapsed += dt;
      this.updateSingleExplosion(ex, dt);
      if (ex.elapsed >= ex.scorchDuration) {
        this.disposeExplosion(ex);
        this.explosions.splice(i, 1);
      }
    }
  }

  /**
   * 保持している全メッシュ・マテリアル・ジオメトリを破棄する。
   */
  dispose(): void {
    for (const vis of this.projectileVisuals.values()) {
      this.disposeBottleVisual(vis);
    }
    this.projectileVisuals.clear();

    for (const ex of this.explosions) {
      this.disposeExplosion(ex);
    }
    this.explosions.length = 0;
    this.triggeredZoneIds.clear();

    this.group.remove(this.trailPoints);
    this.trailPoints.geometry.dispose();
    this.trailPoints.material.dispose();

    this.disposeWarmGroup();
    this.planeGeo.dispose();
    this.shadowGeo.dispose();
  }

  /**
   * 常駐グループのマテリアル・火花ジオメトリを破棄する。
   */
  private disposeWarmGroup(): void {
    for (const obj of this.warmGroup.children) {
      const holder = obj as THREE.Mesh | THREE.Points;
      (holder.material as THREE.Material).dispose();
      if (holder instanceof THREE.Points) holder.geometry.dispose();
    }
    this.warmGroup.clear();
    this.group.remove(this.warmGroup);
  }

  /**
   * 飛翔中の火炎瓶メッシュと接地ドロップシャドウを生成する。
   * @returns 生成されたボトルと影のビジュアルセット
   */
  private createBottleVisual(): ActiveBottleVisual {
    const bottleMat = new THREE.ShaderMaterial({
      vertexShader: MOLOTOV_QUAD_VERT,
      fragmentShader: BOTTLE_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: this.totalTime },
        uPixelRes: { value: this.pixelRes },
      },
    });
    const bottleMesh = new THREE.Mesh(this.planeGeo, bottleMat);
    bottleMesh.scale.setScalar(1.45);
    bottleMesh.renderOrder = RENDER_LAYERS.VFX.renderOrder + 2;

    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(this.shadowGeo, shadowMat);
    shadowMesh.renderOrder = RENDER_LAYERS.SHADOW.renderOrder;

    this.group.add(bottleMesh, shadowMesh);
    return { bottleMesh, shadowMesh };
  }

  /**
   * 飛翔中の火炎瓶とドロップシャドウの位置・回転・影濃度を更新する。
   * @param vis 対象ビジュアルセット
   * @param sample 最新プロジェクタイル状態
   * @param dt 経過時間（秒）
   */
  private updateBottleVisual(vis: ActiveBottleVisual, sample: MolotovProjectileSample, dt: number): void {
    const height = Math.max(0.05, sample.z);
    const worldY = sample.groundZ + height;
    vis.bottleMesh.position.set(sample.x, worldY, sample.y);
    vis.bottleMesh.rotation.y += dt * 14.0;

    vis.shadowMesh.position.set(sample.x, sample.groundZ + RENDER_LAYERS.SHADOW.yOffset, sample.y);
    const heightRatio = THREE.MathUtils.clamp(height / 3.0, 0, 1);
    vis.shadowMesh.material.opacity = THREE.MathUtils.lerp(0.5, 0.16, heightRatio);
    vis.shadowMesh.scale.setScalar(THREE.MathUtils.lerp(1.0, 0.65, heightRatio));

    if (dt > 0) {
      this.emitBottleTrail(sample.x, worldY, sample.y);
    }
  }

  /**
   * 飛翔中の火炎瓶の位置から炎・火の粉トレイルパーティクルを放出する。
   * @param x Three.js ワールド X 座標
   * @param y Three.js ワールド Y 座標（高さ）
   * @param z Three.js ワールド Z 座標
   */
  private emitBottleTrail(x: number, y: number, z: number): void {
    for (let k = 0; k < 2; k++) {
      const p = this.trailParticles[this.trailCursor];
      // 一周して生存中の粒を上書きするときは二重に登録しない。
      if (p.life >= p.maxLife) this.liveTrails[this.trailCount++] = this.trailCursor;
      this.trailCursor = (this.trailCursor + 1) % MAX_TRAIL_PARTICLES;
      p.x = x + (Math.random() - 0.5) * 0.22;
      p.y = y + (Math.random() - 0.5) * 0.12;
      p.z = z + (Math.random() - 0.5) * 0.22;
      p.vx = (Math.random() - 0.5) * 1.4;
      p.vy = 0.9 + Math.random() * 1.6;
      p.vz = (Math.random() - 0.5) * 1.4;
      p.life = 0;
      p.maxLife = 0.22 + Math.random() * 0.18;
      p.size = 0.45 + Math.random() * 0.4;
    }
  }

  /**
   * 飛翔トレイルパーティクルの位置・サイズ・アルファを更新する。
   * @param dt 経過時間（秒）
   */
  private updateTrailParticles(dt: number): void {
    if (this.trailCount === 0) return;
    const posAttr = this.trailPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const sizeAttr = this.trailPoints.geometry.getAttribute('aSize') as THREE.BufferAttribute;
    const alphaAttr = this.trailPoints.geometry.getAttribute('aAlpha') as THREE.BufferAttribute;
    let kept = 0;

    for (let slot = 0; slot < this.trailCount; slot++) {
      const i = this.liveTrails[slot];
      const p = this.trailParticles[i];
      p.life += dt;
      if (p.life < p.maxLife) {
        this.liveTrails[kept++] = i;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const remain = 1 - p.life / p.maxLife;
        posAttr.setXYZ(i, p.x, p.y, p.z);
        sizeAttr.setX(i, p.size * (0.5 + 0.5 * remain));
        alphaAttr.setX(i, remain);
      } else {
        alphaAttr.setX(i, 0);
      }
    }
    posAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
    this.trailCount = kept;
    this.trailPoints.visible = kept > 0;
  }

  /**
   * 飛翔終了した火炎瓶ビジュアルをシーンから削除し破棄する。
   * @param vis 破棄対象ビジュアルセット
   */
  private disposeBottleVisual(vis: ActiveBottleVisual): void {
    this.group.remove(vis.bottleMesh, vis.shadowMesh);
    vis.bottleMesh.material.dispose();
    vis.shadowMesh.material.dispose();
  }

  /**
   * 着弾時の小爆発・延焼クラスタ・火花・動的ライトを生成する。
   * @param fz 着弾に紐づく延焼ゾーンサンプル
   */
  private spawnExplosion(fz: MolotovFireZoneSample): void {
    this.spawnExplosionInternal(fz, true);
  }

  /**
   * 小爆発VFX（焦げ跡・黒煙・加算火球・火花・動的ライト、任意で延焼クラスタ）を生成する。
   * @param fz 座標・半径・寿命情報
   * @param withPatches 延焼クラスタを生成する場合は true
   */
  private spawnExplosionInternal(fz: MolotovFireZoneSample, withPatches: boolean): void {
    const seed = Math.random() * 100;
    const scaleBase = Math.max(2.6, fz.radius * 1.05);

    const scorchMesh = this.createGroundQuadMesh({
      fz,
      fragmentShader: SCORCH_FRAG,
      uniforms: { uAlpha: { value: 1.0 }, uSeed: { value: seed }, uPixelRes: { value: this.pixelRes } },
      yOffset: RENDER_LAYERS.DECAL.yOffset,
      scale: scaleBase,
      renderOrder: RENDER_LAYERS.DECAL.renderOrder,
      polygonOffset: true,
    });
    const smokeMesh = this.createGroundQuadMesh({
      fz,
      fragmentShader: EXPLOSION_SMOKE_FRAG,
      uniforms: { uProgress: { value: 0 }, uSeed: { value: seed + 1.1 }, uPixelRes: { value: this.pixelRes } },
      yOffset: RENDER_LAYERS.VFX.yOffset - 0.04,
      scale: scaleBase * 1.15,
      renderOrder: RENDER_LAYERS.VFX.renderOrder,
    });
    const fireballMesh = this.createGroundQuadMesh({
      fz,
      fragmentShader: EXPLOSION_FIRE_FRAG,
      uniforms: { uProgress: { value: 0 }, uSeed: { value: seed }, uPixelRes: { value: this.pixelRes } },
      yOffset: RENDER_LAYERS.VFX.yOffset + 0.02,
      scale: scaleBase * 1.05,
      renderOrder: RENDER_LAYERS.VFX.renderOrder + 2,
      blending: THREE.AdditiveBlending,
    });
    const patches = withPatches ? this.createFirePatches(fz, seed) : [];
    const { sparksPoints, sparks } = this.createSparks(fz);

    // 照り返しは SpriteStackRenderer の DynamicLightPool が担う。爆発ごとに PointLight を
    // 追加するとライト数が変わり、全ライティングマテリアルが再コンパイルされる（ラグ）ため生成しない。
    this.group.add(scorchMesh, smokeMesh, fireballMesh, sparksPoints);

    const lingerDuration = withPatches ? Math.max(1.0, fz.maxTtl) : 0;
    const scorchFadeStart = withPatches ? lingerDuration : EXPLOSION_FIRE_DURATION;
    this.explosions.push({
      zoneId: fz.id,
      origin: new THREE.Vector3(fz.x, fz.groundZ, fz.y),
      groundZ: fz.groundZ,
      elapsed: 0,
      fireDuration: EXPLOSION_FIRE_DURATION,
      lingerDuration,
      scorchDuration: scorchFadeStart + SCORCH_FADE_DURATION,
      zoneLifeRatio: 0,
      extinguished: false,
      fireballMesh,
      smokeMesh,
      scorchMesh,
      patches,
      sparksPoints,
      sparks,
    });
  }

  /**
   * 地面水平クワッド用プロシージャルシェーダーメッシュを生成する。
   * @param opts メッシュ生成オプション
   * @param opts.fz 延焼ゾーンサンプル
   * @param opts.fragmentShader フラグメントシェーダー文字列
   * @param opts.uniforms シェーダーユニフォーム
   * @param opts.yOffset 地面からの高さオフセット
   * @param opts.scale 描画スケール
   * @param opts.renderOrder 描画順序
   * @param opts.blending ブレンドモード
   * @param opts.polygonOffset ポリゴンオフセット有効化フラグ
   * @returns 生成されたクワッドメッシュ
   */
  private createGroundQuadMesh(opts: {
    fz: MolotovFireZoneSample;
    fragmentShader: string;
    uniforms: Record<string, THREE.IUniform>;
    yOffset: number;
    scale: number;
    renderOrder: number;
    blending?: THREE.Blending;
    polygonOffset?: boolean;
  }): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
    const mat = new THREE.ShaderMaterial({
      vertexShader: MOLOTOV_QUAD_VERT,
      fragmentShader: opts.fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: opts.blending ?? THREE.NormalBlending,
      polygonOffset: opts.polygonOffset ?? false,
      polygonOffsetFactor: opts.polygonOffset ? -1 : 0,
      uniforms: opts.uniforms,
    });
    const mesh = new THREE.Mesh(this.planeGeo, mat);
    mesh.position.set(opts.fz.x, opts.fz.groundZ + opts.yOffset, opts.fz.y);
    mesh.scale.setScalar(opts.scale);
    mesh.renderOrder = opts.renderOrder;
    return mesh;
  }

  /**
   * 放射状に広がる延焼炎クラスタパッチを生成する。
   * @param fz 延焼ゾーンサンプル
   * @param seed 乱数シード
   * @returns 延焼パッチ配列
   */
  private createFirePatches(fz: MolotovFireZoneSample, seed: number): FirePatch[] {
    const patches: FirePatch[] = [];
    const patchPixelRes = this.pixelRes > 0 ? this.pixelRes * 0.75 : 0;
    for (let i = 0; i < PATCH_COUNT; i++) {
      const angle = (i / PATCH_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const speed = 1.6 + Math.random() * 2.2;
      const mat = new THREE.ShaderMaterial({
        vertexShader: MOLOTOV_QUAD_VERT,
        fragmentShader: LINGERING_FIRE_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: this.totalTime },
          uLifeRatio: { value: 0 },
          uSeed: { value: seed + i * 3.7 },
          uPixelRes: { value: patchPixelRes },
        },
      });
      const mesh = new THREE.Mesh(this.planeGeo, mat);
      const baseScale = 1.3 + Math.random() * 0.75;
      mesh.position.set(fz.x, fz.groundZ + RENDER_LAYERS.VFX.yOffset - 0.12 + i * 0.005, fz.y);
      mesh.scale.setScalar(baseScale);
      mesh.renderOrder = RENDER_LAYERS.VFX.renderOrder + 1;
      this.group.add(mesh);
      patches.push({
        mesh,
        velocity: new THREE.Vector2(Math.cos(angle) * speed, Math.sin(angle) * speed),
      });
    }
    return patches;
  }

  /**
   * 飛び散る火花パーティクル（Points）と物理状態配列を生成する。
   * @param fz 延焼ゾーンサンプル
   * @returns 火花 Points メッシュと状態配列
   */
  private createSparks(fz: MolotovFireZoneSample): {
    sparksPoints: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
    sparks: SparkData[];
  } {
    const sparks: SparkData[] = [];
    const positions = new Float32Array(SPARK_COUNT * 3);
    const sizes = new Float32Array(SPARK_COUNT);
    const alphas = new Float32Array(SPARK_COUNT);
    const startY = fz.groundZ + 0.2;

    for (let i = 0; i < SPARK_COUNT; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 5.0;
      const size = 0.25 + Math.random() * 0.35;
      sparks.push({
        pos: new THREE.Vector3(fz.x, startY, fz.y),
        vel: new THREE.Vector3(Math.cos(ang) * spd, 2.5 + Math.random() * 3.5, Math.sin(ang) * spd),
        life: 0,
        maxLife: 0.35 + Math.random() * 0.45,
      });
      positions[i * 3] = fz.x;
      positions[i * 3 + 1] = startY;
      positions[i * 3 + 2] = fz.y;
      sizes[i] = size;
      alphas[i] = 1.0;
    }

    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    sparkGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    sparkGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    const sparkMat = new THREE.ShaderMaterial({
      vertexShader: MOLOTOV_SPARK_VERT,
      fragmentShader: MOLOTOV_SPARK_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sparksPoints = new THREE.Points(sparkGeo, sparkMat);
    sparksPoints.renderOrder = RENDER_LAYERS.VFX.renderOrder + 3;
    sparksPoints.frustumCulled = false;

    return { sparksPoints, sparks };
  }

  /**
   * 単一の着弾爆発・延焼・焦げ跡エフェクトを時間進行で更新する。
   * @param ex 爆発エフェクト状態
   * @param dt 経過時間（秒）
   */
  private updateSingleExplosion(ex: ActiveMolotovExplosion, dt: number): void {
    const expProgress = Math.min(ex.elapsed / ex.fireDuration, 1.0);
    ex.fireballMesh.material.uniforms.uProgress.value = expProgress;
    ex.smokeMesh.material.uniforms.uProgress.value = expProgress;
    ex.fireballMesh.visible = expProgress < 1.0;
    ex.smokeMesh.visible = expProgress < 1.0;

    const lingerRatio =
      ex.lingerDuration <= 0 || ex.extinguished
        ? 1.0
        : Math.max(ex.zoneLifeRatio, Math.min(ex.elapsed / ex.lingerDuration, 1.0));
    this.updateExplosionPatches(ex, lingerRatio, dt);
    // 火花は爆発ごとに一度だけ発生し、全粒が消えた後は再発生しない。
    if (ex.sparksPoints.visible) this.updateExplosionSparks(ex, dt);

    const fadeStart = ex.lingerDuration > 0 ? ex.lingerDuration : ex.fireDuration;
    const scorchFade = 1.0 - THREE.MathUtils.smoothstep(ex.elapsed, fadeStart, ex.scorchDuration);
    ex.scorchMesh.material.uniforms.uAlpha.value = scorchFade;
  }

  /**
   * 延焼クラスタパッチの拡散減速と炎アニメーションを更新する。
   * @param ex 爆発エフェクト状態
   * @param lingerRatio 延焼寿命進行率 (0..1)
   * @param dt 経過時間（秒）
   */
  private updateExplosionPatches(ex: ActiveMolotovExplosion, lingerRatio: number, dt: number): void {
    const damping = Math.exp(-5.0 * dt);
    const visible = lingerRatio < 1.0;
    for (const patch of ex.patches) {
      patch.mesh.visible = visible;
      if (!visible) continue;
      patch.mesh.position.x += patch.velocity.x * dt;
      patch.mesh.position.z += patch.velocity.y * dt;
      patch.velocity.multiplyScalar(damping);
      patch.mesh.material.uniforms.uTime.value = this.totalTime;
      patch.mesh.material.uniforms.uLifeRatio.value = lingerRatio;
    }
  }

  /**
   * 火花パーティクルの重力落下・地面バウンド・アルファ減衰を更新する。
   * @param ex 爆発エフェクト状態
   * @param dt 経過時間（秒）
   */
  private updateExplosionSparks(ex: ActiveMolotovExplosion, dt: number): void {
    const posAttr = ex.sparksPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const alphaAttr = ex.sparksPoints.geometry.getAttribute('aAlpha') as THREE.BufferAttribute;
    const floorY = ex.groundZ + 0.05;
    let anyAlive = false;

    for (let s = 0; s < ex.sparks.length; s++) {
      const sp = ex.sparks[s];
      sp.life += dt;
      if (sp.life < sp.maxLife) {
        anyAlive = true;
        sp.vel.y -= 12.0 * dt;
        sp.pos.addScaledVector(sp.vel, dt);
        if (sp.pos.y < floorY) {
          sp.pos.y = floorY;
          sp.vel.y *= -0.35;
          sp.vel.x *= 0.7;
          sp.vel.z *= 0.7;
        }
        posAttr.setXYZ(s, sp.pos.x, sp.pos.y, sp.pos.z);
        alphaAttr.setX(s, 1.0 - sp.life / sp.maxLife);
      } else {
        alphaAttr.setX(s, 0.0);
      }
    }
    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
    ex.sparksPoints.visible = anyAlive;
  }

  /**
   * 寿命終了した爆発エフェクトの全リソースをシーンから削除し破棄する。
   * @param ex 破棄対象の爆発エフェクト状態
   */
  private disposeExplosion(ex: ActiveMolotovExplosion): void {
    this.group.remove(ex.fireballMesh, ex.smokeMesh, ex.scorchMesh, ex.sparksPoints);
    ex.fireballMesh.material.dispose();
    ex.smokeMesh.material.dispose();
    ex.scorchMesh.material.dispose();
    ex.sparksPoints.geometry.dispose();
    ex.sparksPoints.material.dispose();
    for (const p of ex.patches) {
      this.group.remove(p.mesh);
      p.mesh.material.dispose();
    }
  }
}
