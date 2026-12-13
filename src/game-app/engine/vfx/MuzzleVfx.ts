import * as THREE from 'three';
import { RENDER_LAYERS } from '../../../shared/LightingShadowSystem';

const COMMON_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// ピストル=細長い涙型〜炎型 / マシンガン=毎発形状が変わる放射状スパイク
const MUZZLE_FLASH_FRAG = /* glsl */ `
  uniform float uWeaponType;
  uniform float uSeed;
  uniform float uAlpha;
  uniform float uPixelate;
  varying vec2 vUv;

  void main() {
    vec2 uv = uPixelate > 0.0 ? floor(vUv * uPixelate) / uPixelate : vUv;
    vec2 p = vec2((uv.x - 0.5) * 2.0, uv.y);
    float intensity = 0.0;

    if (uWeaponType < 0.5) {
      float yClamped = clamp(p.y, 0.0, 1.0);
      float width = sin(yClamped * 3.14159265) * (1.0 - yClamped * 0.45) * 0.55;
      float flameBody = 1.0 - smoothstep(width * 0.25, width + 0.08, abs(p.x));
      float yMask = smoothstep(0.0, 0.08, p.y) * (1.0 - smoothstep(0.72, 1.0, p.y));
      float core = exp(-length(vec2(p.x * 1.4, (p.y - 0.22) * 2.2)) * 3.2);
      intensity = clamp(flameBody * yMask * 0.85 + core * 0.9, 0.0, 1.0);
    } else {
      vec2 d = vec2(p.x, (p.y - 0.28) * 1.1);
      float r = length(d);
      float a = atan(d.y, d.x);
      float spikes = 0.5 + 0.5 * sin(a * 5.0 + uSeed * 19.3) * cos(a * 3.0 - uSeed * 11.7);
      float forwardJet = exp(-abs(p.x) * 4.5) * smoothstep(0.05, 0.35, p.y) * (1.0 - smoothstep(0.55, 1.0, p.y));
      float radius = 0.22 + spikes * 0.45;
      float star = smoothstep(radius, 0.04, r);
      float core = exp(-r * 4.5);
      intensity = clamp(star * 0.85 + forwardJet * 0.75 + core * 0.7, 0.0, 1.0);
    }

    if (intensity < 0.05) discard;

    vec3 orange = vec3(1.0, 0.32, 0.02);
    vec3 yellow = vec3(1.0, 0.86, 0.18);
    vec3 white = vec3(1.0, 1.0, 0.95);
    vec3 col = mix(orange, yellow, smoothstep(0.15, 0.65, intensity));
    col = mix(col, white, smoothstep(0.65, 0.95, intensity));

    gl_FragColor = vec4(col * 1.35, intensity * uAlpha);
  }
`;

// GTA2風の赤いドット〜進行方向に少し細長い曳光弾トレーサー
const BULLET_TRACER_FRAG = /* glsl */ `
  uniform float uPixelate;
  varying vec2 vUv;

  void main() {
    vec2 uv = uPixelate > 0.0 ? floor(vUv * uPixelate) / uPixelate : vUv;
    vec2 p = (uv - 0.5) * 2.0;
    float d = length(vec2(p.x * 1.65, p.y));
    float glow = exp(-d * 3.1);
    float core = smoothstep(0.55, 0.08, d);
    float alpha = clamp(glow * 1.25, 0.0, 1.0);
    if (alpha < 0.05) discard;

    vec3 redOuter = vec3(1.0, 0.08, 0.04);
    vec3 brightCore = vec3(1.0, 0.62, 0.26);
    vec3 col = redOuter * glow + brightCore * core * 0.65;
    gl_FragColor = vec4(col * 1.35, alpha);
  }
`;

// 微細なマズルスモーク / 残光シェーダー
const MUZZLE_SMOKE_FRAG = /* glsl */ `
  uniform float uAlpha;
  varying vec2 vUv;

  void main() {
    float d = length((vUv - 0.5) * 2.0);
    float mask = smoothstep(1.0, 0.15, d);
    if (mask < 0.02) discard;
    gl_FragColor = vec4(vec3(0.82, 0.80, 0.76), mask * uAlpha * 0.32);
  }
`;

export type MuzzleWeaponKind = 'pistol' | 'machinegun';

export interface MuzzleFlashSpawnOptions {
  x: number;
  y: number;
  z: number;
  angle: number;
  weaponKind: MuzzleWeaponKind;
  silenced?: boolean;
  scale?: number;
}

export interface TracerSample {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
}

interface FlashSlot {
  active: boolean;
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  age: number;
  ttl: number;
  startAlpha: number;
}

interface SmokeSlot {
  active: boolean;
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  vx: number;
  vy: number;
  age: number;
  ttl: number;
}

const FLASH_POOL_SIZE = 48;
const SMOKE_POOL_SIZE = 48;
const TRACER_POOL_SIZE = 128;
const MUZZLE_OFFSET_M = 0.68;

/**
 * GTA2風プロシージャル発砲VFXマネージャー（テクスチャ0枚）
 *
 * ピストル（涙型・シャープ単発）とマシンガン（放射状スパイク・毎発変化）のマズルフラッシュ、
 * 微細なマズルスモーク、および赤い楕円グロー弾丸トレーサーを固定長プールでゼロGC描画する。
 */
export class MuzzleVfxManager {
  readonly group = new THREE.Group();
  private readonly flashGeo: THREE.PlaneGeometry;
  private readonly smokeGeo: THREE.PlaneGeometry;
  private readonly tracerGeo: THREE.PlaneGeometry;
  private readonly tracerMat: THREE.ShaderMaterial;
  private readonly flashes: FlashSlot[] = [];
  private readonly smokes: SmokeSlot[] = [];
  private readonly tracers: THREE.Mesh[] = [];
  private flashCursor = 0;
  private smokeCursor = 0;

  /**
   * 固定長プールとプロシージャルシェーダーを初期化する。
   */
  constructor() {
    this.flashGeo = new THREE.PlaneGeometry(1, 1);
    this.flashGeo.translate(0, 0.5, 0);
    this.flashGeo.rotateX(-Math.PI / 2);

    this.smokeGeo = new THREE.PlaneGeometry(0.46, 0.46);
    this.smokeGeo.rotateX(-Math.PI / 2);

    this.tracerGeo = new THREE.PlaneGeometry(0.28, 0.62);
    this.tracerGeo.rotateX(-Math.PI / 2);

    this.tracerMat = new THREE.ShaderMaterial({
      vertexShader: COMMON_VERT,
      fragmentShader: BULLET_TRACER_FRAG,
      uniforms: {
        uPixelate: { value: 12.0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    for (let i = 0; i < FLASH_POOL_SIZE; i++) {
      const material = new THREE.ShaderMaterial({
        vertexShader: COMMON_VERT,
        fragmentShader: MUZZLE_FLASH_FRAG,
        uniforms: {
          uWeaponType: { value: 0.0 },
          uSeed: { value: 0.0 },
          uAlpha: { value: 0.0 },
          uPixelate: { value: 24.0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.flashGeo, material);
      mesh.renderOrder = RENDER_LAYERS.VFX.renderOrder + 1;
      mesh.visible = false;
      this.group.add(mesh);
      this.flashes.push({ active: false, mesh, material, age: 0, ttl: 0.045, startAlpha: 1.0 });
    }

    for (let i = 0; i < SMOKE_POOL_SIZE; i++) {
      const material = new THREE.ShaderMaterial({
        vertexShader: COMMON_VERT,
        fragmentShader: MUZZLE_SMOKE_FRAG,
        uniforms: {
          uAlpha: { value: 0.0 },
        },
        transparent: true,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.smokeGeo, material);
      mesh.renderOrder = RENDER_LAYERS.VFX.renderOrder;
      mesh.visible = false;
      this.group.add(mesh);
      this.smokes.push({ active: false, mesh, material, vx: 0, vy: 0, age: 0, ttl: 0.16 });
    }

    for (let i = 0; i < TRACER_POOL_SIZE; i++) {
      const mesh = new THREE.Mesh(this.tracerGeo, this.tracerMat);
      mesh.renderOrder = RENDER_LAYERS.VFX.renderOrder + 1;
      mesh.visible = false;
      this.group.add(mesh);
      this.tracers.push(mesh);
    }
  }

  /**
   * 発砲時のプロシージャルマズルフラッシュと微細マズルスモークを生成する。
   * サイレンサー付き武器（サイレントピストル・消音SMG）でも通常武器と同等の視認性・VFXを出力する。
   * @param opts 発砲パラメータ
   */
  spawnMuzzleFlash(opts: MuzzleFlashSpawnOptions): void {
    const scaleMul = opts.scale ?? 1.0;
    const isMachineGun = opts.weaponKind === 'machinegun';
    const mx = opts.x + Math.cos(opts.angle) * MUZZLE_OFFSET_M;
    const my = opts.y + Math.sin(opts.angle) * MUZZLE_OFFSET_M;

    const flashSlot = this.flashes[this.flashCursor];
    this.flashCursor = (this.flashCursor + 1) % this.flashes.length;

    const jitter = isMachineGun ? 0.8 + Math.random() * 0.45 : 0.92 + Math.random() * 0.16;
    const width = (isMachineGun ? 0.98 : 0.58) * scaleMul * jitter;
    const length = (isMachineGun ? 1.18 : 1.12) * scaleMul * jitter;
    const angleJitter = isMachineGun ? (Math.random() - 0.5) * 0.24 : 0;

    flashSlot.active = true;
    flashSlot.age = 0;
    flashSlot.ttl = isMachineGun ? 0.042 : 0.048;
    flashSlot.startAlpha = 1.0;
    flashSlot.material.uniforms.uWeaponType.value = isMachineGun ? 1.0 : 0.0;
    flashSlot.material.uniforms.uSeed.value = Math.random() * 100.0;
    flashSlot.material.uniforms.uAlpha.value = flashSlot.startAlpha;
    flashSlot.mesh.position.set(mx, opts.z, my);
    flashSlot.mesh.rotation.y = -(opts.angle + angleJitter) - Math.PI / 2;
    flashSlot.mesh.scale.set(width, 1, length);
    flashSlot.mesh.visible = true;

    this.spawnMuzzleSmoke(mx, my, opts.z, opts.angle, isMachineGun, scaleMul);
  }

  /**
   * 発砲時の微細マズルスモークをプールから確保して配置する。
   * @param mx 銃口ワールド X 座標
   * @param my 銃口ワールド Y 座標
   * @param z 銃口高さ
   * @param angle 発射角度（ラジアン）
   * @param isMachineGun マシンガン種別フラグ
   * @param scaleMul スケール倍率
   */
  private spawnMuzzleSmoke(
    mx: number,
    my: number,
    z: number,
    angle: number,
    isMachineGun: boolean,
    scaleMul: number,
  ): void {
    const smokeSlot = this.smokes[this.smokeCursor];
    this.smokeCursor = (this.smokeCursor + 1) % this.smokes.length;
    const smokeYaw = angle + (Math.random() - 0.5) * 0.45;
    const smokeSpeed = isMachineGun ? 1.9 : 1.4;
    smokeSlot.active = true;
    smokeSlot.age = 0;
    smokeSlot.ttl = isMachineGun ? 0.18 + Math.random() * 0.06 : 0.14 + Math.random() * 0.04;
    smokeSlot.vx = Math.cos(smokeYaw) * smokeSpeed;
    smokeSlot.vy = Math.sin(smokeYaw) * smokeSpeed;
    smokeSlot.mesh.position.set(mx, z - 0.02, my);
    smokeSlot.mesh.scale.setScalar(0.55 * scaleMul);
    smokeSlot.material.uniforms.uAlpha.value = 0.85;
    smokeSlot.mesh.visible = true;
  }

  /**
   * 飛翔中の銃弾トレーサーをプールメッシュへ同期する（ゼロGC）。
   * @param samples 飛翔中の弾丸サンプル配列
   */
  syncTracers(samples: ReadonlyArray<TracerSample>): void {
    const count = Math.min(samples.length, this.tracers.length);
    for (let i = 0; i < count; i++) {
      const s = samples[i];
      const mesh = this.tracers[i];
      const angle = Math.atan2(s.vy, s.vx);
      mesh.position.set(s.x, s.z, s.y);
      mesh.rotation.y = -angle - Math.PI / 2;
      mesh.visible = true;
    }
    for (let i = count; i < this.tracers.length; i++) {
      this.tracers[i].visible = false;
    }
  }

  /**
   * アクティブなフラッシュとスモークの寿命・減衰を更新する。
   * @param dt 経過時間（秒）
   */
  update(dt: number): void {
    for (const f of this.flashes) {
      if (!f.active) continue;
      f.age += dt;
      if (f.age >= f.ttl) {
        f.active = false;
        f.mesh.visible = false;
        continue;
      }
      const ratio = Math.max(0, 1 - f.age / f.ttl);
      f.material.uniforms.uAlpha.value = ratio * f.startAlpha;
    }

    for (const s of this.smokes) {
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.ttl) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      const t = s.age / s.ttl;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.z += s.vy * dt;
      s.mesh.scale.setScalar(0.55 + t * 1.15);
      s.material.uniforms.uAlpha.value = 1 - t;
    }
  }

  /**
   * 現在アクティブなマズルフラッシュ数を返す。
   * @returns アクティブフラッシュ数
   */
  get activeFlashCount(): number {
    let count = 0;
    for (const f of this.flashes) {
      if (f.active) count++;
    }
    return count;
  }

  /**
   * 現在表示中のトレーサー数を返す。
   * @returns 表示中トレーサー数
   */
  get activeTracerCount(): number {
    let count = 0;
    for (const t of this.tracers) {
      if (t.visible) count++;
    }
    return count;
  }

  /**
   * 使用中のジオメトリとマテリアルを解放する。
   */
  dispose(): void {
    this.flashGeo.dispose();
    this.smokeGeo.dispose();
    this.tracerGeo.dispose();
    this.tracerMat.dispose();
    for (const f of this.flashes) {
      f.material.dispose();
    }
    for (const s of this.smokes) {
      s.material.dispose();
    }
  }
}
