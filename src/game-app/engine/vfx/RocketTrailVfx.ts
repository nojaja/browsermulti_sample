import * as THREE from 'three';
import { RENDER_LAYERS } from '../../../shared/LightingShadowSystem';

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
uniform float uTime;
attribute vec3 aStartPos;
attribute vec3 aVelocity;
attribute vec2 aTiming;
attribute float aSeed;
attribute float aSize;
varying vec2 vUv;
varying float vAge;
varying float vSeed;

void main() {
  vUv = uv;
  vSeed = aSeed;
  float spawnTime = aTiming.x;
  float lifetime = aTiming.y;
  float elapsed = uTime - spawnTime;
  float age = lifetime > 0.0 ? elapsed / lifetime : 1.0;
  vAge = age;

  if (spawnTime < 0.0 || age < 0.0 || age >= 1.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  // 空気抵抗 drag = exp(-4.0 * t) の解析積分による GPU 位置計算
  float dragIntegral = (1.0 - exp(-4.0 * elapsed)) * 0.25;
  vec3 worldPos = vec3(
    aStartPos.x + aVelocity.x * dragIntegral,
    aStartPos.y + aVelocity.y * elapsed,
    aStartPos.z + aVelocity.z * dragIntegral
  );

  float scale = aSize * (0.55 + age * 1.35);
  float angle = aSeed * 6.2831853;
  float c = cos(angle);
  float s = sin(angle);
  vec3 scaled = position * scale;
  vec3 rotated = vec3(scaled.x * c + scaled.z * s, scaled.y, -scaled.x * s + scaled.z * c);

  gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos + rotated, 1.0);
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
  coreFlame: THREE.Mesh;
  coreFlameMat: THREE.ShaderMaterial;
  pointLight: THREE.PointLight;
}

interface TrackedRocketState {
  x: number;
  y: number;
  z: number;
  /** 現れてから飛んだ距離 [m] */
  traveled: number;
}

/** 推進炎の後端の、弾の中心からの距離 [m] */
const FLAME_REACH = 3.35;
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

  private readonly startPositions: Float32Array;
  private readonly velocities: Float32Array;
  private readonly timings: Float32Array;
  private readonly ages: Float32Array;
  private readonly seeds: Float32Array;
  private readonly sizes: Float32Array;

  private readonly startPosAttr: THREE.InstancedBufferAttribute;
  private readonly velocityAttr: THREE.InstancedBufferAttribute;
  private readonly timingAttr: THREE.InstancedBufferAttribute;
  private readonly ageAttr: THREE.InstancedBufferAttribute;
  private readonly seedAttr: THREE.InstancedBufferAttribute;
  private readonly sizeAttr: THREE.InstancedBufferAttribute;
  private readonly trailMat: THREE.ShaderMaterial;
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

    this.startPositions = new Float32Array(maxParticles * 3);
    this.velocities = new Float32Array(maxParticles * 3);
    this.timings = new Float32Array(maxParticles * 2);
    for (let i = 0; i < maxParticles; i++) {
      this.timings[i * 2] = -1.0;
      this.timings[i * 2 + 1] = 0.42;
    }
    this.ages = new Float32Array(maxParticles).fill(1.0);
    this.seeds = new Float32Array(maxParticles);
    this.sizes = new Float32Array(maxParticles).fill(1.0);

    const quadGeo = new THREE.PlaneGeometry(1, 1);
    quadGeo.rotateX(-Math.PI / 2);

    this.startPosAttr = new THREE.InstancedBufferAttribute(this.startPositions, 3);
    this.velocityAttr = new THREE.InstancedBufferAttribute(this.velocities, 3);
    this.timingAttr = new THREE.InstancedBufferAttribute(this.timings, 2);
    this.ageAttr = new THREE.InstancedBufferAttribute(this.ages, 1);
    this.seedAttr = new THREE.InstancedBufferAttribute(this.seeds, 1);
    this.sizeAttr = new THREE.InstancedBufferAttribute(this.sizes, 1);

    this.startPosAttr.setUsage(THREE.DynamicDrawUsage);
    this.velocityAttr.setUsage(THREE.DynamicDrawUsage);
    this.timingAttr.setUsage(THREE.DynamicDrawUsage);
    this.seedAttr.setUsage(THREE.DynamicDrawUsage);
    this.sizeAttr.setUsage(THREE.DynamicDrawUsage);

    quadGeo.setAttribute('aStartPos', this.startPosAttr);
    quadGeo.setAttribute('aVelocity', this.velocityAttr);
    quadGeo.setAttribute('aTiming', this.timingAttr);
    quadGeo.setAttribute('aAge', this.ageAttr);
    quadGeo.setAttribute('aSeed', this.seedAttr);
    quadGeo.setAttribute('aSize', this.sizeAttr);

    this.trailMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: TRAIL_VERTEX_SHADER,
      fragmentShader: TRAIL_FRAGMENT_SHADER,
    });

    this.particleMesh = new THREE.InstancedMesh(quadGeo, this.trailMat, maxParticles);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.renderOrder = RENDER_LAYERS.VFX.renderOrder;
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
      this.group.add(slot.pointLight);
    }
  }

  /**
   * 初期状態の全パーティクル行列をゼロスケールで初期化する。
   */
  private initParticleMatrices(): void {
    this.dummy.position.set(0, 0, 0);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.setScalar(1);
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

    // PointLight は常時 visible に保ち NUM_POINT_LIGHTS 変化による再コンパイルを防ぐため group 直下へ配置する
    root.add(body, nose, coreFlame);
    return { root, coreFlame, coreFlameMat, pointLight };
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

      const prev = this.trackedRockets.get(r.id);
      const traveled = prev ? prev.traveled + Math.hypot(r.x - prev.x, r.y - prev.y) : 0;

      if (slotIdx < this.rocketSlots.length) {
        this.updateRocketSlot(this.rocketSlots[slotIdx], r, dirX, dirZ, traveled);
        slotIdx++;
      }

      this.spawnInterpolatedTrail(r, dirX, dirZ);
      this.trackedRockets.set(r.id, { x: r.x, y: r.y, z: r.z, traveled });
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
   * @param traveled 現れてから飛んだ距離 [m]（推進炎は、発射口より後ろへ伸びないようこの長さまでにする）
   */
  private updateRocketSlot(
    slot: RocketVisualSlot,
    rocket: RocketProjectileSample,
    dirX: number,
    dirZ: number,
    traveled: number,
  ): void {
    slot.root.visible = true;
    slot.root.position.set(rocket.x, rocket.z, rocket.y);
    slot.root.rotation.y = Math.atan2(dirX, dirZ);
    slot.coreFlameMat.uniforms.uTime.value = this.elapsedTime;
    slot.coreFlame.scale.z = Math.max(0.01, Math.min(1, traveled / FLAME_REACH));
    slot.pointLight.position.set(rocket.x, rocket.z + 0.8, rocket.y);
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
    const idx2 = i * 2;

    const jitter = 0.14;
    this.startPositions[idx3] = worldX - dirX * 0.42 + (Math.random() - 0.5) * jitter;
    this.startPositions[idx3 + 1] = worldY + 0.02 + Math.random() * 0.06;
    this.startPositions[idx3 + 2] = worldZ - dirZ * 0.42 + (Math.random() - 0.5) * jitter;

    const kick = 1.8 + Math.random() * 1.1;
    this.velocities[idx3] = -dirX * kick + (Math.random() - 0.5) * 0.85;
    this.velocities[idx3 + 1] = 0.48;
    this.velocities[idx3 + 2] = -dirZ * kick + (Math.random() - 0.5) * 0.85;

    this.timings[idx2] = this.elapsedTime;
    this.timings[idx2 + 1] = 0.48 + Math.random() * 0.22;
    this.seeds[i] = Math.random();
    this.sizes[i] = 0.95 + Math.random() * 0.45;

    this.startPosAttr.needsUpdate = true;
    this.velocityAttr.needsUpdate = true;
    this.timingAttr.needsUpdate = true;
    this.seedAttr.needsUpdate = true;
    this.sizeAttr.needsUpdate = true;
  }

  /**
   * 経過時間を更新して GPU シェーダへ渡す（毎フレームの CPU 行列再計算・転送ゼロ）。
   * @param dt 経過時間（秒）
   */
  update(dt: number): void {
    this.elapsedTime += dt;
    this.trailMat.uniforms.uTime.value = this.elapsedTime;
  }

  /**
   * アクティブなトレイルパーティクル数を返す。
   * @returns アクティブパーティクル数
   */
  getActiveParticleCount(): number {
    let count = 0;
    for (let i = 0; i < this.maxParticles; i++) {
      const spawnTime = this.timings[i * 2];
      const life = this.timings[i * 2 + 1];
      if (spawnTime >= 0 && this.elapsedTime - spawnTime < life) {
        count++;
      }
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
