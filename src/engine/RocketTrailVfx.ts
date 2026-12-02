import * as THREE from 'three';
import { RENDER_LAYERS } from './LightingShadowSystem';

const CORE_FLAME_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const CORE_FLAME_FRAGMENT_SHADER = /* glsl */ `
uniform float uTime;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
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

void main() {
  float along = vUv.y;
  float across = abs(vUv.x - 0.5) * 2.0;

  float n = noise(vec2(vUv.x * 4.0, vUv.y * 8.0 + uTime * 35.0));
  float width = mix(0.15, 0.85, pow(along, 0.6)) * (0.85 + 0.3 * n);
  float shape = smoothstep(width, 0.0, across) * smoothstep(0.0, 0.35, along);

  vec3 coreCol = vec3(1.0, 0.98, 0.9);
  vec3 midCol = vec3(1.0, 0.72, 0.15);
  vec3 edgeCol = vec3(1.0, 0.25, 0.02);

  vec3 col = mix(edgeCol, midCol, smoothstep(0.1, 0.55, shape));
  col = mix(col, coreCol, smoothstep(0.5, 0.85, shape));

  float nozzleBoost = smoothstep(0.6, 1.0, along) * 0.6;
  float intensity = shape * 2.1 + nozzleBoost * shape;
  gl_FragColor = vec4(col * intensity, intensity);
}
`;

const TRAIL_VERTEX_SHADER = /* glsl */ `
attribute float aAge;
attribute float aSeed;
varying vec2 vUv;
varying float vAge;
varying float vSeed;

void main() {
  vUv = uv;
  vAge = aAge;
  vSeed = aSeed;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}
`;

const TRAIL_FRAGMENT_SHADER = /* glsl */ `
varying vec2 vUv;
varying float vAge;
varying float vSeed;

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
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p *= 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  if (vAge >= 1.0) discard;

  vec2 centered = vUv - 0.5;
  float dist = length(centered) * 2.0;

  float n = fbm(vUv * 4.0 + vec2(vSeed * 17.3, vSeed * 9.1));
  float puff = smoothstep(0.95, 0.15, dist + (n - 0.5) * 0.45);
  if (puff < 0.01) discard;

  float fireMask = 1.0 - smoothstep(0.06, 0.38, vAge);
  vec3 fireColor = mix(vec3(1.0, 0.42, 0.04), vec3(1.0, 0.98, 0.88), puff);
  vec3 smokeColor = mix(vec3(0.68, 0.68, 0.66), vec3(0.96, 0.95, 0.92), puff);
  vec3 col = mix(smokeColor, fireColor * 1.95, fireMask);

  float fade = smoothstep(0.0, 0.05, vAge) * (1.0 - smoothstep(0.32, 1.0, vAge));
  float density = puff * fade;
  float outAlpha = density * mix(0.78, 0.12, fireMask);

  gl_FragColor = vec4(col * density, outAlpha);
}
`;

/**
 * 同期対象となる飛翔中ロケット弾の状態
 */
export interface RocketProjectileSample {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
}

interface RocketVisualSlot {
  root: THREE.Group;
  coreFlameMat: THREE.ShaderMaterial;
  pointLight: THREE.PointLight;
}

interface TrackedRocketState {
  x: number;
  y: number;
  z: number;
}

const SPAWN_STEP_DISTANCE = 0.13;
const MAX_SPAWN_PER_ROCKET_FRAME = 16;

/**
 * GTA2風ロケット噴射VFX（完全テクスチャレス / Premultiplied Alpha 1パス描画）
 *
 * 弾頭プリミティブ・プロシージャル推進炎・高密度数珠つなぎトレイル・追従ポイントライトを
 * 事前確保プールでゼロGC・最小ドローコール描画する。
 */
export class RocketTrailVfx {
  readonly group = new THREE.Group();
  readonly particleMesh: THREE.InstancedMesh;
  readonly maxParticles: number;
  readonly maxRockets: number;

  private readonly positions: Float32Array;
  private readonly velocities: Float32Array;
  private readonly ages: Float32Array;
  private readonly lifetimes: Float32Array;
  private readonly seeds: Float32Array;
  private readonly sizes: Float32Array;

  private readonly ageAttr: THREE.InstancedBufferAttribute;
  private readonly seedAttr: THREE.InstancedBufferAttribute;
  private readonly dummy = new THREE.Object3D();

  private readonly bodyGeo: THREE.CylinderGeometry;
  private readonly noseGeo: THREE.ConeGeometry;
  private readonly flameGeo: THREE.PlaneGeometry;
  private readonly bodyMat: THREE.MeshStandardMaterial;
  private readonly noseMat: THREE.MeshStandardMaterial;
  private readonly rocketSlots: RocketVisualSlot[] = [];
  private readonly trackedRockets = new Map<string, TrackedRocketState>();
  private readonly activeIdsBuffer = new Set<string>();

  private cursor = 0;
  private elapsedTime = 0;
  private activeRocketCount = 0;

  /**
   * ロケットVFXシステム初期化
   * @param maxParticles トレイルパーティクル最大数
   * @param maxRockets 同時表示ロケット弾最大数
   */
  constructor(maxParticles = 480, maxRockets = 12) {
    this.maxParticles = maxParticles;
    this.maxRockets = maxRockets;

    this.positions = new Float32Array(maxParticles * 3);
    this.velocities = new Float32Array(maxParticles * 3);
    this.ages = new Float32Array(maxParticles).fill(1.0);
    this.lifetimes = new Float32Array(maxParticles).fill(0.42);
    this.seeds = new Float32Array(maxParticles);
    this.sizes = new Float32Array(maxParticles).fill(1.0);

    const quadGeo = new THREE.PlaneGeometry(1, 1);
    quadGeo.rotateX(-Math.PI / 2);

    this.ageAttr = new THREE.InstancedBufferAttribute(this.ages, 1);
    this.seedAttr = new THREE.InstancedBufferAttribute(this.seeds, 1);
    this.ageAttr.setUsage(THREE.DynamicDrawUsage);
    this.seedAttr.setUsage(THREE.DynamicDrawUsage);
    quadGeo.setAttribute('aAge', this.ageAttr);
    quadGeo.setAttribute('aSeed', this.seedAttr);

    const trailMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: TRAIL_VERTEX_SHADER,
      fragmentShader: TRAIL_FRAGMENT_SHADER,
    });

    this.particleMesh = new THREE.InstancedMesh(quadGeo, trailMat, maxParticles);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.renderOrder = RENDER_LAYERS.VFX.renderOrder;
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.initParticleMatrices();
    this.group.add(this.particleMesh);

    this.bodyGeo = new THREE.CylinderGeometry(0.1, 0.11, 0.65, 8);
    this.bodyGeo.rotateX(Math.PI / 2);
    this.noseGeo = new THREE.ConeGeometry(0.1, 0.26, 8);
    this.noseGeo.rotateX(Math.PI / 2);
    this.noseGeo.translate(0, 0, 0.44);

    this.flameGeo = new THREE.PlaneGeometry(1.15, 3.2);
    this.flameGeo.rotateX(-Math.PI / 2);
    this.flameGeo.translate(0, 0, -1.75);

    this.bodyMat = new THREE.MeshStandardMaterial({
      color: 0x555b50,
      roughness: 0.4,
      metalness: 0.6,
    });
    this.noseMat = new THREE.MeshStandardMaterial({
      color: 0xcc3322,
      roughness: 0.3,
      metalness: 0.3,
    });

    for (let i = 0; i < maxRockets; i++) {
      const slot = this.createRocketSlot();
      this.rocketSlots.push(slot);
      this.group.add(slot.root);
    }
  }

  /**
   * 初期状態の全パーティクル行列をゼロスケールで初期化する。
   */
  private initParticleMatrices(): void {
    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (let i = 0; i < this.maxParticles; i++) {
      this.particleMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * 弾頭・推進炎・追従ポイントライトを含む単一ロケットビジュアルスロットを生成する。
   * @returns 初期化されたロケットビジュアルスロット
   */
  private createRocketSlot(): RocketVisualSlot {
    const root = new THREE.Group();
    root.visible = false;

    const body = new THREE.Mesh(this.bodyGeo, this.bodyMat);
    const nose = new THREE.Mesh(this.noseGeo, this.noseMat);

    const coreFlameMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: CORE_FLAME_VERTEX_SHADER,
      fragmentShader: CORE_FLAME_FRAGMENT_SHADER,
    });
    const coreFlame = new THREE.Mesh(this.flameGeo, coreFlameMat);
    coreFlame.renderOrder = RENDER_LAYERS.VFX.renderOrder;

    const pointLight = new THREE.PointLight(0xff8822, 0, 14.0, 1.4);
    pointLight.position.set(0, 0.8, 0);

    root.add(body, nose, coreFlame, pointLight);
    return { root, coreFlameMat, pointLight };
  }

  /**
   * 飛翔中ロケット一覧を同期し、弾頭姿勢・ライト・高密度トレイルを更新する。
   * @param rockets 飛翔中ロケット弾配列
   * @param dt 経過時間（秒）
   */
  syncRockets(rockets: readonly RocketProjectileSample[], dt: number): void {
    this.elapsedTime += dt;
    this.activeIdsBuffer.clear();
    let slotIdx = 0;

    for (const r of rockets) {
      this.activeIdsBuffer.add(r.id);
      const speed = Math.hypot(r.vx, r.vy) || 1;
      const dirX = r.vx / speed;
      const dirZ = r.vy / speed;

      if (slotIdx < this.rocketSlots.length) {
        this.updateRocketSlot(this.rocketSlots[slotIdx], r, dirX, dirZ);
        slotIdx++;
      }

      this.spawnInterpolatedTrail(r, dirX, dirZ);
      this.trackedRockets.set(r.id, { x: r.x, y: r.y, z: r.z });
    }

    this.activeRocketCount = slotIdx;
    this.hideUnusedRocketSlots(slotIdx);
    this.pruneDisappearedRockets();
  }

  /**
   * アクティブなロケットビジュアルスロットの位置・姿勢・ライト強度を更新する。
   * @param slot 更新対象スロット
   * @param rocket ロケット状態
   * @param dirX 進行方向単位ベクトル X
   * @param dirZ 進行方向単位ベクトル Z（ワールド Y）
   */
  private updateRocketSlot(slot: RocketVisualSlot, rocket: RocketProjectileSample, dirX: number, dirZ: number): void {
    slot.root.visible = true;
    slot.root.position.set(rocket.x, rocket.z, rocket.y);
    slot.root.rotation.y = Math.atan2(dirX, dirZ);
    slot.coreFlameMat.uniforms.uTime.value = this.elapsedTime;
    slot.pointLight.intensity = 9.0 + Math.sin(this.elapsedTime * 60.0) * 2.2;
  }

  /**
   * 未使用ロケットスロットを非表示・消灯状態へ戻す。
   * @param startIdx 非表示開始スロットインデックス
   */
  private hideUnusedRocketSlots(startIdx: number): void {
    for (let i = startIdx; i < this.rocketSlots.length; i++) {
      const slot = this.rocketSlots[i];
      slot.root.visible = false;
      slot.pointLight.intensity = 0;
    }
  }

  /**
   * ワールドから消滅したロケットの前回位置キャッシュを削除する。
   */
  private pruneDisappearedRockets(): void {
    for (const id of this.trackedRockets.keys()) {
      if (!this.activeIdsBuffer.has(id)) {
        this.trackedRockets.delete(id);
      }
    }
  }

  /**
   * 前フレーム位置から現在位置までを補間し、途切れない高密度トレイルを生成する。
   * @param rocket 現在のロケット状態
   * @param dirX 進行方向単位ベクトル X
   * @param dirZ 進行方向単位ベクトル Z（ワールド Y）
   */
  private spawnInterpolatedTrail(rocket: RocketProjectileSample, dirX: number, dirZ: number): void {
    const prev = this.trackedRockets.get(rocket.id);
    if (!prev) {
      this.spawnParticle(rocket.x, rocket.z, rocket.y, dirX, dirZ);
      return;
    }

    const dist = Math.hypot(rocket.x - prev.x, rocket.y - prev.y);
    const steps = Math.min(MAX_SPAWN_PER_ROCKET_FRAME, Math.max(1, Math.ceil(dist / SPAWN_STEP_DISTANCE)));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const px = prev.x + (rocket.x - prev.x) * t;
      const py = prev.y + (rocket.y - prev.y) * t;
      const pz = prev.z + (rocket.z - prev.z) * t;
      this.spawnParticle(px, pz, py, dirX, dirZ);
    }
  }

  /**
   * 単一ロケットトレイルパーティクルをリングバッファへ登録する。
   * @param worldX Three.js X 座標
   * @param worldY Three.js Y 座標（高さ）
   * @param worldZ Three.js Z 座標
   * @param dirX 進行方向単位ベクトル X
   * @param dirZ 進行方向単位ベクトル Z
   */
  private spawnParticle(worldX: number, worldY: number, worldZ: number, dirX: number, dirZ: number): void {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxParticles;
    const idx3 = i * 3;

    const jitter = 0.14;
    this.positions[idx3] = worldX - dirX * 0.42 + (Math.random() - 0.5) * jitter;
    this.positions[idx3 + 1] = worldY + 0.02 + Math.random() * 0.06;
    this.positions[idx3 + 2] = worldZ - dirZ * 0.42 + (Math.random() - 0.5) * jitter;

    const kick = 1.8 + Math.random() * 1.1;
    this.velocities[idx3] = -dirX * kick + (Math.random() - 0.5) * 0.85;
    this.velocities[idx3 + 1] = 0.48;
    this.velocities[idx3 + 2] = -dirZ * kick + (Math.random() - 0.5) * 0.85;

    this.ages[i] = 0.0;
    this.lifetimes[i] = 0.48 + Math.random() * 0.22;
    this.seeds[i] = Math.random();
    this.sizes[i] = 0.95 + Math.random() * 0.45;
    this.seedAttr.needsUpdate = true;
  }

  /**
   * 全トレイルパーティクルの寿命・位置・膨張スケールを更新し GPU バッファへ転送する。
   * @param dt 経過時間（秒）
   */
  update(dt: number): void {
    let dirty = false;
    const drag = Math.max(0, 1.0 - dt * 4.0);

    for (let i = 0; i < this.maxParticles; i++) {
      if (this.ages[i] >= 1.0) continue;

      dirty = true;
      this.ages[i] += dt / this.lifetimes[i];
      if (this.ages[i] >= 1.0) {
        this.ages[i] = 1.0;
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }

      this.stepParticle(i, dt, drag);
    }

    if (dirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      this.ageAttr.needsUpdate = true;
    }
  }

  /**
   * 単一パーティクルの移動・減速・膨張と変換行列を更新する。
   * @param index パーティクルインデックス
   * @param dt 経過時間（秒）
   * @param drag 空気抵抗減衰係数
   */
  private stepParticle(index: number, dt: number, drag: number): void {
    const idx3 = index * 3;
    this.positions[idx3] += this.velocities[idx3] * dt;
    this.positions[idx3 + 1] += this.velocities[idx3 + 1] * dt;
    this.positions[idx3 + 2] += this.velocities[idx3 + 2] * dt;

    this.velocities[idx3] *= drag;
    this.velocities[idx3 + 2] *= drag;

    const scale = this.sizes[index] * (0.55 + this.ages[index] * 1.35);
    this.dummy.position.set(this.positions[idx3], this.positions[idx3 + 1], this.positions[idx3 + 2]);
    this.dummy.rotation.set(0, this.seeds[index] * Math.PI * 2, 0);
    this.dummy.scale.setScalar(scale);
    this.dummy.updateMatrix();
    this.particleMesh.setMatrixAt(index, this.dummy.matrix);
  }

  /**
   * アクティブなトレイルパーティクル数を返す。
   * @returns アクティブパーティクル数
   */
  getActiveParticleCount(): number {
    let count = 0;
    for (let i = 0; i < this.maxParticles; i++) {
      if (this.ages[i] < 1.0) count++;
    }
    return count;
  }

  /**
   * 現在表示中のロケットビジュアル数を返す。
   * @returns アクティブロケット数
   */
  getActiveRocketCount(): number {
    return this.activeRocketCount;
  }

  /**
   * 割り当て済み GPU リソースを破棄する。
   */
  dispose(): void {
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.bodyGeo.dispose();
    this.noseGeo.dispose();
    this.flameGeo.dispose();
    this.bodyMat.dispose();
    this.noseMat.dispose();
    for (const slot of this.rocketSlots) {
      slot.coreFlameMat.dispose();
    }
  }
}
