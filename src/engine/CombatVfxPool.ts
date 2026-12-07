import * as THREE from 'three';
import { crashDebrisCount, debrisScatter, debrisSpeedFactor } from '../../domain/vfx/collisionDebris';
import { CRASH_SPARK_SPREAD, crashSparkCount, crashSparkSpeed } from '../../domain/vfx/vehicleDamageVfx';
import { EXPLOSION_SPECS } from '../game/constants';
import type { ExplosionEvent } from '../game/WorldState';
import { RENDER_LAYERS } from './LightingShadowSystem';
import { getSmokeShadingUniforms, SMOKE_SHADING_FRAGMENT_FUNCS } from './SmokeShading';

export type VfxKind =
  | 'core_flash'
  | 'blast_ring'
  | 'fireball'
  | 'smoke_plume'
  | 'spark'
  | 'debris'
  | 'muzzle_flash'
  | 'blood_spark'
  | 'fire_puff'
  | 'fire_plume'
  | 'water_splash';

const ATLAS_COLS = 8;
const ATLAS_ROWS = 4;

const ATLAS_CELL_MAP: Record<VfxKind, { row: number; col: number; frames: number }> = {
  fire_plume: { row: 0, col: 0, frames: 8 },
  fireball: { row: 1, col: 0, frames: 6 },
  core_flash: { row: 1, col: 6, frames: 1 },
  blast_ring: { row: 1, col: 7, frames: 1 },
  smoke_plume: { row: 2, col: 0, frames: 4 },
  fire_puff: { row: 2, col: 4, frames: 1 },
  muzzle_flash: { row: 2, col: 5, frames: 1 },
  spark: { row: 2, col: 6, frames: 1 },
  blood_spark: { row: 2, col: 7, frames: 1 },
  debris: { row: 3, col: 0, frames: 1 },
  water_splash: { row: 3, col: 1, frames: 1 },
};

/**
 * VFX種別と寿命進行度 t (0..1) に対応するアトラス UV 矩形 [u, v, w, h] を返す。
 * @param kind VFX種別
 * @param t 寿命進行度 (0..1)
 * @returns [u, v, w, h] 矩形配列
 */
function getAtlasUvRect(kind: VfxKind, t: number): [number, number, number, number] {
  const entry = ATLAS_CELL_MAP[kind];
  const frameOffset = entry.frames > 1 ? Math.min(entry.frames - 1, Math.floor(t * entry.frames)) : 0;
  const col = entry.col + frameOffset;
  const w = 1 / ATLAS_COLS;
  const h = 1 / ATLAS_ROWS;
  const u = col * w;
  const v = 1 - (entry.row + 1) * h;
  return [u, v, w, h];
}

/** 煙の板の印（aGpuExtra.w。0 = その他、1 = 炎柱、2 = 煙） */
const GPU_KIND_FIRE_PLUME = 1;
const GPU_KIND_SMOKE = 2;

// 煙のノイズ溶解と片側からの光（visual_update_daytime_tokyo_spec §8.1）。SMOKE_SHADING が定義されたプールだけで有効
const SMOKE_VARYINGS = `varying float vSmoke;
varying vec2 vSmokeQ;
varying vec2 vSmokeSeed;
varying vec3 vSmokeAxX;
varying vec3 vSmokeAxY;
varying vec3 vSmokeAxZ;`;
const SMOKE_VERTEX_HEADER = `#ifdef SMOKE_SHADING
${SMOKE_VARYINGS}
#endif`;
// 板の座標（−1〜1）を回転（spin）後の向きで渡し、板のローカル軸をワールドの向きで渡す
const SMOKE_VERTEX_BODY = `#ifdef SMOKE_SHADING
vSmoke = (isGpu && aGpuExtra.w > 1.5) ? 1.0 : 0.0;
float smokeAng = isGpu ? aGpuExtra.x * gpuAge : 0.0;
float smokeCs = cos(smokeAng);
float smokeSn = sin(smokeAng);
vSmokeQ = mat2(smokeCs, smokeSn, -smokeSn, smokeCs) * (position.xy * 2.0);
vSmokeSeed = fract(aPosScale.xy * vec2(0.1373, 0.0917));
#ifdef USE_INSTANCING
mat3 smokeBasis = mat3(modelMatrix) * mat3(instanceMatrix);
#else
mat3 smokeBasis = mat3(modelMatrix);
#endif
vSmokeAxX = normalize(smokeBasis[0]);
vSmokeAxY = normalize(smokeBasis[1]);
vSmokeAxZ = normalize(smokeBasis[2]);
#endif`;
const SMOKE_FRAGMENT_HEADER = `#ifdef SMOKE_SHADING
varying float vGpuT;
${SMOKE_VARYINGS}
${SMOKE_SHADING_FRAGMENT_FUNCS}
#endif`;
const SMOKE_FRAGMENT_BODY = `#ifdef SMOKE_SHADING
if (vSmoke > 0.5) {
  diffuseColor.a *= smokeShadeAlpha(vSmokeQ, vSmokeSeed, vGpuT);
  diffuseColor.rgb *= smokeShadeLight(vSmokeQ, vSmokeAxX, vSmokeAxY, vSmokeAxZ);
}
#endif`;

/**
 * GPU に渡す板の種類の印
 * @param kind VFX種別
 * @returns 0 = その他、1 = 炎柱、2 = 煙
 */
function gpuKindFlag(kind: VfxKind): number {
  if (kind === 'fire_plume') return GPU_KIND_FIRE_PLUME;
  return kind === 'smoke_plume' ? GPU_KIND_SMOKE : 0;
}

/**
 * VFX の高さの基準（地面標高）を共有する文脈。
 * 渋谷など路面が高さ0でないマップでも、粒子を路面から出して路面で跳ねさせるため。
 */
export interface VfxHeightContext {
  /** 地点の地面標高を返す関数（未設定なら 0） */
  at: ((x: number, y: number) => number) | null;
  /** 設定中は at の代わりにこの標高を使う（車両由来の粒子は車両の高さを基準にする） */
  override: number | null;
}

/**
 * 粒子の基準標高を求める
 * @param ctx 高さ文脈
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 基準標高（m）
 */
export function resolveVfxBaseHeight(ctx: VfxHeightContext, x: number, y: number): number {
  if (ctx.override !== null) return ctx.override;
  return ctx.at ? ctx.at(x, y) : 0;
}

interface ParticleSlot {
  active: boolean;
  gpuDriven: boolean;
  kind: VfxKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  delay: number;
  age: number;
  ttl: number;
  startScale: number;
  endScale: number;
  rotation: number;
  spin: number;
  startAlpha: number;
  horizontal: boolean;
  gravity: number;
  bounce: number;
  colorHex: number;
  /** 基準標高（床）。z はここからの相対高さ */
  groundY: number;
}

/**
 * パーティクルプールバッファ
 *
 * InstancedMesh ベースの固定長リングバッファにより、1種類のブレンディングモードのパーティクル群を管理する。
 * 加算合成と通常アルファ合成で描画ステートを分離し、ゼロ GC で高速描画するため。
 */
class ParticlePoolBuffer {
  readonly mesh: THREE.InstancedMesh;
  readonly material: THREE.MeshBasicMaterial;
  readonly posScaleAttr: THREE.InstancedBufferAttribute;
  readonly rotAlphaAttr: THREE.InstancedBufferAttribute;
  readonly uvRectAttr: THREE.InstancedBufferAttribute;
  readonly velGravAttr: THREE.InstancedBufferAttribute;
  readonly timingAttr: THREE.InstancedBufferAttribute;
  readonly gpuExtraAttr: THREE.InstancedBufferAttribute;
  readonly slots: ParticleSlot[];
  private cursor = 0;
  private activeCount = 0;
  private gpuTime = 0;
  private readonly timeUniform = { value: 0 };
  private dummy = new THREE.Object3D();
  private color = new THREE.Color();

  /**
   * プールバッファ初期化
   *
   * 指定インスタンス数分の属性バッファと InstancedMesh を事前確保し、全スロットを非表示で初期化する。
   * 戦闘中の大量エフェクト発生時にメモリ割り当てやシェーダー再コンパイルを起こさないため。
   * @param maxInstances 最大同時インスタンス数
   * @param additive 加算合成を使用するか（false の場合は通常アルファ合成）
   * @param heightCtx 粒子の基準標高（地面標高）の文脈。2 つのプールで共有する
   */
  constructor(
    maxInstances: number,
    additive: boolean,
    private readonly heightCtx: VfxHeightContext = { at: null, override: null },
  ) {
    const geo = new THREE.PlaneGeometry(1, 1);
    const posScale = new Float32Array(maxInstances * 4);
    const rotAlpha = new Float32Array(maxInstances * 4);
    const uvRect = new Float32Array(maxInstances * 4);

    this.posScaleAttr = new THREE.InstancedBufferAttribute(posScale, 4);
    this.rotAlphaAttr = new THREE.InstancedBufferAttribute(rotAlpha, 4);
    this.uvRectAttr = new THREE.InstancedBufferAttribute(uvRect, 4);
    this.velGravAttr = new THREE.InstancedBufferAttribute(new Float32Array(maxInstances * 4), 4);
    this.timingAttr = new THREE.InstancedBufferAttribute(new Float32Array(maxInstances * 4), 4);
    this.gpuExtraAttr = new THREE.InstancedBufferAttribute(new Float32Array(maxInstances * 4), 4);
    this.posScaleAttr.setUsage(THREE.DynamicDrawUsage);
    this.rotAlphaAttr.setUsage(THREE.DynamicDrawUsage);
    this.uvRectAttr.setUsage(THREE.DynamicDrawUsage);
    this.velGravAttr.setUsage(THREE.DynamicDrawUsage);
    this.timingAttr.setUsage(THREE.DynamicDrawUsage);
    this.gpuExtraAttr.setUsage(THREE.DynamicDrawUsage);

    geo.setAttribute('aPosScale', this.posScaleAttr);
    geo.setAttribute('aRotAlpha', this.rotAlphaAttr);
    geo.setAttribute('aUvRect', this.uvRectAttr);
    geo.setAttribute('aVelGrav', this.velGravAttr);
    geo.setAttribute('aTiming', this.timingAttr);
    geo.setAttribute('aGpuExtra', this.gpuExtraAttr);

    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: additive ? 0.95 : 0.82,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const timeUniform = this.timeUniform;
    /**
     * インスタンス単位の UV 矩形・フェードアルファ・GPU 物理アニメーションをシェーダへ組み込む。
     * @param shader Three.js シェーダパラメータ
     */
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = timeUniform;
      Object.assign(shader.uniforms, getSmokeShadingUniforms());
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uTime;
attribute vec4 aPosScale;
attribute vec4 aUvRect;
attribute vec4 aRotAlpha;
attribute vec4 aVelGrav;
attribute vec4 aTiming;
attribute vec4 aGpuExtra;
varying float vInstanceAlpha;
varying float vGpuT;
${SMOKE_VERTEX_HEADER}`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
float gpuAge = uTime - aTiming.x;
bool isGpu = aTiming.y > 0.0;
float gpuT = isGpu ? clamp(gpuAge / max(0.001, aTiming.y), 0.0, 1.0) : aRotAlpha.z;
vGpuT = gpuT;
if (isGpu) {
  if (gpuAge < 0.0 || gpuAge >= aTiming.y) {
    transformed = vec3(0.0);
    vInstanceAlpha = 0.0;
  } else {
    float blastFlag = floor(aGpuExtra.z / 10.0);
    float eased = blastFlag > 0.5 ? (1.0 - pow(1.0 - gpuT, 3.0)) : gpuT;
    float sc = mix(aTiming.z, aTiming.w, eased);
    bool isFirePlume = abs(aGpuExtra.w - 1.0) < 0.5;
    float ax = isFirePlume ? 0.92 : 1.0;
    float ay = isFirePlume ? 1.45 : 1.0;
    float ang = aGpuExtra.x * gpuAge;
    float cs = cos(ang);
    float sn = sin(ang);
    vec2 p2 = vec2(transformed.x * sc * ax, transformed.y * sc * ay);
    transformed.x = p2.x * cs - p2.y * sn;
    transformed.y = p2.x * sn + p2.y * cs;
    vInstanceAlpha = aGpuExtra.y * (1.0 - gpuT);
  }
} else {
  vInstanceAlpha = aRotAlpha.y;
}
${SMOKE_VERTEX_BODY}`,
        )
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>
#ifdef USE_MAP
float fCount = max(1.0, aRotAlpha.w);
float fOff = fCount > 1.5 ? min(fCount - 1.0, floor(vGpuT * fCount)) : 0.0;
vMapUv = vec2(aUvRect.x + fOff * aUvRect.z, aUvRect.y) + uv * aUvRect.zw;
#endif`,
        )
        .replace(
          '#include <project_vertex>',
          `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
if (aTiming.y > 0.0 && uTime >= aTiming.x && (uTime - aTiming.x) < aTiming.y) {
  float a = uTime - aTiming.x;
  float dy = aVelGrav.y * a - 0.5 * aVelGrav.w * a * a;
  float dx = aVelGrav.x * a;
  float dz = aVelGrav.z * a;
  float gpuBounce = mod(aGpuExtra.z, 10.0);
  float floorY = aPosScale.z;
  if (mvPosition.y + dy < floorY && gpuBounce > 0.0) {
    dy = floorY - mvPosition.y + abs(mvPosition.y + dy - floorY) * gpuBounce;
    dx *= 0.75;
    dz *= 0.75;
  }
  mvPosition.xyz += vec3(dx, dy, dz);
}
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying float vInstanceAlpha;\n${SMOKE_FRAGMENT_HEADER}`)
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>\ndiffuseColor.a *= vInstanceAlpha;\n${SMOKE_FRAGMENT_BODY}`,
        );
    };
    this.material = mat;

    this.mesh = new THREE.InstancedMesh(geo, mat, maxInstances);
    this.mesh.renderOrder = RENDER_LAYERS.VFX.renderOrder;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    this.slots = new Array<ParticleSlot>(maxInstances);
    this.dummy.scale.set(0, 0, 0);
    this.dummy.updateMatrix();
    for (let i = 0; i < maxInstances; i++) {
      this.slots[i] = {
        active: false,
        gpuDriven: false,
        kind: 'spark',
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        delay: 0,
        age: 0,
        ttl: 0.1,
        startScale: 1,
        endScale: 1,
        rotation: 0,
        spin: 0,
        startAlpha: 1,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0xffffff,
        groundY: 0,
      };
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.color.setHex(0xffffff));
    }
  }

  /**
   * パーティクルスロット割当
   *
   * リングバッファの次カーソル位置のスロットを上書き再利用して新規パーティクルを有効化する。
   * オブジェクト生成・破棄を完全に排除した O(1) 割り当てを実現するため。
   * @param init 初期パラメータ（active と age を除く全フィールド）
   */
  allocate(init: Omit<ParticleSlot, 'active' | 'age' | 'gpuDriven' | 'groundY'>): void {
    const max = this.slots.length;
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % max;
    const s = this.slots[idx];
    s.active = true;
    s.gpuDriven = true;
    s.kind = init.kind;
    s.x = init.x;
    s.y = init.y;
    s.z = init.z;
    s.vx = init.vx;
    s.vy = init.vy;
    s.vz = init.vz;
    s.delay = init.delay;
    s.age = 0;
    s.ttl = init.ttl;
    s.startScale = init.startScale;
    s.endScale = init.endScale;
    s.rotation = init.rotation;
    s.spin = init.spin;
    s.startAlpha = init.startAlpha;
    s.horizontal = init.horizontal;
    s.gravity = init.gravity;
    s.bounce = init.bounce;
    s.colorHex = init.colorHex;
    s.groundY = resolveVfxBaseHeight(this.heightCtx, init.x, init.y);
    if (s.gpuDriven) {
      this.writeGpuSpawnAttributes(s, idx);
    } else {
      (this.timingAttr.array as Float32Array)[idx * 4 + 1] = -1;
      this.timingAttr.needsUpdate = true;
    }
  }

  /**
   * GPU 駆動パーティクルの初期属性をスポーン時に 1 回だけ書き込む
   * @param s スロット
   * @param index スロットインデックス
   */
  private writeGpuSpawnAttributes(s: ParticleSlot, index: number): void {
    const base = index * 4;
    this.dummy.position.set(s.x, s.groundY + RENDER_LAYERS.VFX.yOffset + s.z, s.y);
    this.dummy.rotation.set(s.horizontal ? -Math.PI / 2 : -Math.PI / 3, 0, s.rotation);
    this.dummy.scale.set(1, 1, 1);
    this.dummy.updateMatrix();
    this.mesh.setMatrixAt(index, this.dummy.matrix);
    this.mesh.setColorAt(index, this.color.setHex(s.colorHex));
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    const vgArr = this.velGravAttr.array as Float32Array;
    vgArr[base + 0] = s.vx;
    vgArr[base + 1] = s.vz;
    vgArr[base + 2] = s.vy;
    vgArr[base + 3] = s.gravity;
    this.velGravAttr.needsUpdate = true;

    const tArr = this.timingAttr.array as Float32Array;
    tArr[base + 0] = this.gpuTime + s.delay;
    tArr[base + 1] = Math.max(0.001, s.ttl);
    tArr[base + 2] = s.startScale;
    tArr[base + 3] = s.endScale;
    this.timingAttr.needsUpdate = true;

    const exArr = this.gpuExtraAttr.array as Float32Array;
    exArr[base + 0] = s.spin;
    exArr[base + 1] = s.startAlpha;
    exArr[base + 2] = (s.kind === 'blast_ring' ? 10 : 0) + Math.min(9.9, s.bounce);
    exArr[base + 3] = gpuKindFlag(s.kind);
    this.gpuExtraAttr.needsUpdate = true;

    const raArr = this.rotAlphaAttr.array as Float32Array;
    raArr[base + 3] = ATLAS_CELL_MAP[s.kind].frames;
    this.rotAlphaAttr.needsUpdate = true;

    const psArr = this.posScaleAttr.array as Float32Array;
    psArr[base + 0] = s.x;
    psArr[base + 1] = s.y;
    // z 成分は床の標高（GPU のバウンド判定に使う）
    psArr[base + 2] = s.groundY;
    psArr[base + 3] = Math.max(s.startScale, s.endScale);
    this.posScaleAttr.needsUpdate = true;

    const [u, v, w, h] = getAtlasUvRect(s.kind, 0);
    const uvArr = this.uvRectAttr.array as Float32Array;
    uvArr[base + 0] = u;
    uvArr[base + 1] = v;
    uvArr[base + 2] = w;
    uvArr[base + 3] = h;
    this.uvRectAttr.needsUpdate = true;
  }

  /**
   * パーティクルプール更新
   * @param dt 経過時間（秒）
   * @description GPU 駆動スロットは uTime のみ更新し、CPU バウンド粒子のみ物理積分を行う。
   */
  update(dt: number): void {
    this.gpuTime += dt;
    this.timeUniform.value = this.gpuTime;
    let count = 0;
    let dirty = false;
    const psArr = this.posScaleAttr.array as Float32Array;
    const raArr = this.rotAlphaAttr.array as Float32Array;
    const uvArr = this.uvRectAttr.array as Float32Array;

    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      const result = this.updateSlot(slot, i, dt, psArr, raArr, uvArr);
      if (result === 'active') count++;
      if (!slot.gpuDriven && result !== 'skip') dirty = true;
    }

    this.activeCount = count;
    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
      this.posScaleAttr.needsUpdate = true;
      this.rotAlphaAttr.needsUpdate = true;
      this.uvRectAttr.needsUpdate = true;
    }
  }

  /**
   * 単一パーティクルスロット更新
   * @param s 更新対象スロット
   * @param index スロットインデックス
   * @param dt 経過時間（秒）
   * @param psArr 位置・スケール属性配列
   * @param raArr 回転・アルファ属性配列
   * @param uvArr UV矩形属性配列
   * @returns 更新後の状態（'skip' | 'expired' | 'active'）
   * @description 1つのパーティクルスロットの遅延・寿命・物理積分・インスタンス属性を更新する。
   */
  private updateSlot(
    s: ParticleSlot,
    index: number,
    dt: number,
    psArr: Float32Array,
    raArr: Float32Array,
    uvArr: Float32Array,
  ): 'skip' | 'expired' | 'active' {
    if (!s.active) return 'skip';

    if (s.delay > 0) {
      s.delay -= dt;
      return 'skip';
    }

    s.age += dt;
    if (s.age >= s.ttl) {
      s.active = false;
      if (!s.gpuDriven) {
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(index, this.dummy.matrix);
      }
      return 'expired';
    }

    if (s.gpuDriven) return 'active';
    this.stepSlotPhysics(s, dt);
    this.writeSlotAttributes(s, index, psArr, raArr, uvArr);
    return 'active';
  }

  /**
   * パーティクル物理ステップ更新
   * @param s 更新対象スロット
   * @param dt 経過時間（秒）
   * @description 速度積分・重力・地面バウンドおよび回転角を更新する。
   */
  private stepSlotPhysics(s: ParticleSlot, dt: number): void {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;
    if (s.gravity !== 0) {
      s.vz -= s.gravity * dt;
      if (s.z <= 0) {
        s.z = 0;
        s.vz = Math.abs(s.vz) * s.bounce;
        s.vx *= 0.75;
        s.vy *= 0.75;
      }
    }
    s.rotation += s.spin * dt;
  }

  /**
   * パーティクル描画属性書き込み
   * @param s 対象スロット
   * @param index スロットインデックス
   * @param psArr 位置・スケール属性配列
   * @param raArr 回転・アルファ属性配列
   * @param uvArr UV矩形属性配列
   * @description 経過時間に応じたイージングと透明度を計算し、InstancedMesh と属性配列へ書き込む。
   */
  private writeSlotAttributes(
    s: ParticleSlot,
    index: number,
    psArr: Float32Array,
    raArr: Float32Array,
    uvArr: Float32Array,
  ): void {
    const t = Math.min(1, s.age / Math.max(0.001, s.ttl));
    const eased = s.kind === 'blast_ring' ? 1 - (1 - t) ** 3 : t;
    const scale = s.startScale + (s.endScale - s.startScale) * eased;
    const alpha = s.startAlpha * (1 - t);

    this.dummy.position.set(s.x, s.groundY + RENDER_LAYERS.VFX.yOffset + s.z, s.y);
    const tiltX = s.horizontal ? -Math.PI / 2 : -Math.PI / 3;
    this.dummy.rotation.set(tiltX, 0, s.rotation);
    const aspectY = s.kind === 'fire_plume' ? 1.45 : 1.0;
    const aspectX = s.kind === 'fire_plume' ? 0.92 : 1.0;
    this.dummy.scale.set(scale * aspectX, scale * aspectY, 1);
    this.dummy.updateMatrix();
    this.mesh.setMatrixAt(index, this.dummy.matrix);
    this.mesh.setColorAt(index, this.color.setHex(s.colorHex));

    const base = index * 4;
    psArr[base + 0] = s.x;
    psArr[base + 1] = s.y;
    psArr[base + 2] = s.groundY;
    psArr[base + 3] = scale;

    raArr[base + 0] = s.rotation;
    raArr[base + 1] = alpha;
    raArr[base + 2] = t;
    raArr[base + 3] = ATLAS_CELL_MAP[s.kind].frames;

    const [u, v, w, h] = getAtlasUvRect(s.kind, t);
    uvArr[base + 0] = u;
    uvArr[base + 1] = v;
    uvArr[base + 2] = w;
    uvArr[base + 3] = h;
  }

  /**
   * 煙のノイズ溶解と片側からの光を有効・無効にする（define の切り替え。最初の描画より前に呼ぶ）
   * @param enabled 有効にするか
   */
  setSmokeShading(enabled: boolean): void {
    if (!this.material.defines) this.material.defines = {};
    const defines = this.material.defines;
    const current = 'SMOKE_SHADING' in defines;
    if (enabled === current) return;
    if (enabled) defines.SMOKE_SHADING = '';
    else delete defines.SMOKE_SHADING;
    this.material.needsUpdate = true;
  }

  /**
   * プールマテリアルへ VFX テクスチャアトラスを適用する。
   * @param tex VFX テクスチャアトラス
   */
  setTexture(tex: THREE.Texture | undefined): void {
    const mat = this.mesh.material as THREE.MeshBasicMaterial;
    const next = tex ?? null;
    if (mat.map !== next) {
      mat.map = next;
      mat.needsUpdate = true;
    }
  }

  /**
   * アクティブパーティクル数取得
   *
   * 直近の update() でアクティブと判定されたパーティクル数を返す。
   * パフォーマンス監視やテストでのエフェクト発生検証に利用するため。
   * @returns アクティブなパーティクル数
   */
  getActiveCount(): number {
    return this.activeCount;
  }

  /**
   * 指定種別アクティブ判定
   *
   * プール内に指定された VFX 種別のアクティブパーティクルが存在するかを判定する。
   * 特定エフェクトの発生有無をテストや制御ロジックから確認するため。
   * @param kind 判定対象の VFX 種別
   * @returns 1つ以上アクティブな場合は true
   */
  hasActiveKind(kind: VfxKind): boolean {
    for (let i = 0; i < this.slots.length; i++) {
      if (this.slots[i].active && this.slots[i].kind === kind) return true;
    }
    return false;
  }
}

/** 破片の飛ぶ向きの書き込み先（毎回のアロケーションを避ける） */
const debrisDir = { x: 0, y: 0 };

const EXPLOSION_FIREBALL_COUNTS: Record<ExplosionEvent['explosionClass'], number> = {
  EXPLODE_SMALL: 4,
  EXPLODE_NORMAL: 8,
  EXPLODE_LARGE: 12,
  EXPLODE_NO_RING: 6,
};

const EXPLOSION_SPARK_COUNTS: Record<ExplosionEvent['explosionClass'], number> = {
  EXPLODE_SMALL: 14,
  EXPLODE_NORMAL: 26,
  EXPLODE_LARGE: 36,
  EXPLODE_NO_RING: 16,
};

const EXPLOSION_DEBRIS_COUNTS: Record<ExplosionEvent['explosionClass'], number> = {
  EXPLODE_SMALL: 5,
  EXPLODE_NORMAL: 9,
  EXPLODE_LARGE: 12,
  EXPLODE_NO_RING: 6,
};

/**
 * 仕様 4.1節: 2プール分離型 InstancedMesh ゼロGC VFX パーティクルエンジン
 */
export class CombatVfxPool {
  readonly group = new THREE.Group();
  readonly additivePool: ParticlePoolBuffer;
  readonly alphaPool: ParticlePoolBuffer;
  /** 両プールで共有する高さの基準 */
  private readonly heightCtx: VfxHeightContext = { at: null, override: null };
  /** 生成中の爆発の、地面からの高さ */
  private explosionZ = 0;

  /**
   * 加算合成メッシュ取得
   *
   * 閃光・火花・炎などの加算合成パーティクル用 InstancedMesh を返す。
   * 外部からの描画設定確認やテスト参照を簡潔にするため。
   * @returns 加算合成用 InstancedMesh
   */
  get additiveMesh(): THREE.InstancedMesh {
    return this.additivePool.mesh;
  }

  /**
   * アルファ合成メッシュ取得
   *
   * 煙・破片・水しぶきなどの通常アルファ合成パーティクル用 InstancedMesh を返す。
   * 外部からの描画設定確認やテスト参照を簡潔にするため。
   * @returns アルファ合成用 InstancedMesh
   */
  get alphaMesh(): THREE.InstancedMesh {
    return this.alphaPool.mesh;
  }

  /**
   * VFX プール初期化
   *
   * 加算合成用・通常アルファ合成用の2つのプールバッファを生成し、グループへ登録する。
   * 全エフェクトの描画管理を1つの THREE.Group にまとめるため。
   * @param maxPerPool 各プールの最大パーティクル数
   */
  constructor(maxPerPool = 2048) {
    this.additivePool = new ParticlePoolBuffer(maxPerPool, true, this.heightCtx);
    this.alphaPool = new ParticlePoolBuffer(maxPerPool, false, this.heightCtx);
    this.group.add(this.additivePool.mesh, this.alphaPool.mesh);
  }

  /**
   * 地面標高の取得元を設定する（渋谷など路面が高さ0でないマップ用）
   * @param fn 地点の地面標高を返す関数。null で常に 0
   */
  setGroundHeightSource(fn: ((x: number, y: number) => number) | null): void {
    this.heightCtx.at = fn;
  }

  /**
   * 以後の生成で使う基準標高を固定する（車両由来の粒子を車両の高さから出すため）
   * @param z 基準標高（m）。null で地面標高に戻す
   */
  setSpawnBaseHeight(z: number | null): void {
    this.heightCtx.override = z;
  }

  /**
   * 爆発の高さを地面からの相対値にする（イベントの z は絶対標高、地面より下は地面に揃える）
   * @param evt 爆発イベント
   */
  private beginExplosion(evt: ExplosionEvent): void {
    const ground = resolveVfxBaseHeight(this.heightCtx, evt.x, evt.y);
    this.explosionZ = Math.max(0, evt.z - ground);
  }

  /**
   * 爆発エフェクト生成
   *
   * 中心白閃光・爆風リング・火炎・煙・破片を組み合わせた多層爆発エフェクトを生成する。
   * 爆発クラスと半径に応じた迫力ある段階的ビジュアルをゼロ GC で再生するため。
   * @param evt 爆発イベントデータ
   */
  spawnExplosion(evt: ExplosionEvent): void {
    this.beginExplosion(evt);
    const spec = EXPLOSION_SPECS[evt.explosionClass];
    const rMax = Math.max(evt.radius || 0, spec.radiusMeters * 0.8);

    // ① 中心白閃光 (0〜120ms, 2倍派手化)
    this.additivePool.allocate({
      kind: 'core_flash',
      x: evt.x,
      y: evt.y,
      z: this.explosionZ + 0.3,
      vx: 0,
      vy: 0,
      vz: 0,
      delay: 0,
      ttl: 0.12,
      startScale: 4.0,
      endScale: Math.max(6.8, rMax * 0.98),
      rotation: 0,
      spin: 0,
      startAlpha: 1.0,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xfffbeb,
    });

    // ② 衝撃波リング (0〜320ms, 2倍派手化)
    if (spec.hasRing) {
      this.additivePool.allocate({
        kind: 'blast_ring',
        x: evt.x,
        y: evt.y,
        z: this.explosionZ + 0.05,
        vx: 0,
        vy: 0,
        vz: 0,
        delay: 0,
        ttl: 0.32,
        startScale: 1.2,
        endScale: rMax * 2.2,
        rotation: 0,
        spin: 0,
        startAlpha: 0.98,
        horizontal: true,
        gravity: 0,
        bounce: 0,
        colorHex: 0xfef9c3,
      });
    }

    // ③ 多層火球スプライト群 (20〜580ms)
    this.spawnExplosionFireballs(evt, rMax);

    // ④ 黒煙プルーム (120〜1500ms, 2倍派手化)
    this.spawnExplosionSmokePlumes(evt);

    // ⑤ 飛散破片・火花 (0〜950ms)
    this.spawnExplosionSparksAndDebris(evt);
  }

  /**
   * 爆発の二次エフェクト（黒煙プルーム・飛散破片・バウンス火花）を生成する。
   *
   * プロシージャルGLSL爆発VFX（火球・衝撃波・GPU火花・照り返し）と併用し、
   * 物理バウンスする破片と黒煙プルームのみをプールから発行するため。
   * @param evt 爆発イベントデータ
   */
  spawnExplosionSecondary(evt: ExplosionEvent): void {
    this.beginExplosion(evt);
    this.spawnExplosionSmokePlumes(evt);
    this.spawnExplosionDebris(evt);
    // 地面バウンス表現用の少数の物理火花を補助発行する
    const bounceSparks = Math.min(6, EXPLOSION_SPARK_COUNTS[evt.explosionClass]);
    this.spawnExplosionSparks(evt, bounceSparks);
  }

  /**
   * 爆発の黒煙プルーム群を生成する。
   * @param evt 爆発イベントデータ
   */
  private spawnExplosionSmokePlumes(evt: ExplosionEvent): void {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      this.alphaPool.allocate({
        kind: 'smoke_plume',
        x: evt.x + Math.cos(a) * 1.4,
        y: evt.y + Math.sin(a) * 1.4,
        z: this.explosionZ + 0.45,
        vx: Math.cos(a) * 1.8 + 0.4,
        vy: Math.sin(a) * 1.8,
        vz: 2.6 + (i % 3) * 0.6,
        delay: 0.12 + (i % 4) * 0.03,
        ttl: 1.4,
        startScale: 2.2,
        endScale: 6.8,
        rotation: a,
        spin: 0.6,
        startAlpha: 0.8,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0x1e293b,
      });
    }
  }

  /**
   * 爆発の多層火球スプライト群を生成する（2倍派手化）。
   * @param evt 爆発イベントデータ
   * @param rMax 最大爆風半径
   */
  private spawnExplosionFireballs(evt: ExplosionEvent, rMax: number): void {
    this.additivePool.allocate({
      kind: 'fireball',
      x: evt.x,
      y: evt.y,
      z: this.explosionZ + 0.45,
      vx: 0,
      vy: 0,
      vz: 1.1,
      delay: 0.015,
      ttl: 0.56,
      startScale: 3.6,
      endScale: Math.max(6.4, rMax * 1.15),
      rotation: 0,
      spin: 1.2,
      startAlpha: 1.0,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xfef08a,
    });
    const subFireballCount = EXPLOSION_FIREBALL_COUNTS[evt.explosionClass];
    for (let i = 0; i < subFireballCount; i++) {
      const a = (i / subFireballCount) * Math.PI * 2 + 0.3;
      const dist = rMax * (i % 2 === 0 ? 0.24 : 0.36);
      this.additivePool.allocate({
        kind: 'fireball',
        x: evt.x + Math.cos(a) * dist,
        y: evt.y + Math.sin(a) * dist,
        z: this.explosionZ + 0.3 + (i % 2) * 0.25,
        vx: Math.cos(a) * 2.4,
        vy: Math.sin(a) * 2.4,
        vz: 1.5 + (i % 3) * 0.35,
        delay: 0.015 + i * 0.012,
        ttl: 0.48,
        startScale: 2.4,
        endScale: Math.max(4.4, rMax * 0.85),
        rotation: a,
        spin: i % 2 === 0 ? 1.5 : -1.6,
        startAlpha: 0.98,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: i % 2 === 0 ? 0xfacc15 : 0xf97316,
      });
    }
  }

  /**
   * 爆発の飛散火花と金属破片を生成する（2倍派手化）。
   * @param evt 爆発イベントデータ
   */
  private spawnExplosionSparksAndDebris(evt: ExplosionEvent): void {
    this.spawnExplosionSparks(evt, EXPLOSION_SPARK_COUNTS[evt.explosionClass]);
    this.spawnExplosionDebris(evt);
  }

  /**
   * 爆発の飛散火花を生成する。
   * @param evt 爆発イベントデータ
   * @param sparkCount 生成数
   */
  private spawnExplosionSparks(evt: ExplosionEvent, sparkCount: number): void {
    for (let i = 0; i < sparkCount; i++) {
      const a = (i / sparkCount) * Math.PI * 2;
      const spd = 7.5 + (i % 4) * 3.0;
      this.additivePool.allocate({
        kind: 'spark',
        x: evt.x,
        y: evt.y,
        z: this.explosionZ + 0.35,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 5.5 + (i % 3) * 2.0,
        delay: 0,
        ttl: 0.78,
        startScale: 0.58,
        endScale: 0.16,
        rotation: a,
        spin: 0,
        startAlpha: 1.0,
        horizontal: false,
        gravity: 16,
        bounce: 0.4,
        colorHex: i % 2 === 0 ? 0xfde047 : 0xfb923c,
      });
    }
  }

  /**
   * 爆発の金属破片を生成する。
   * @param evt 爆発イベントデータ
   */
  private spawnExplosionDebris(evt: ExplosionEvent): void {
    const debrisCount = EXPLOSION_DEBRIS_COUNTS[evt.explosionClass];
    for (let i = 0; i < debrisCount; i++) {
      const a = (i / debrisCount) * Math.PI * 2 + 0.2;
      const spd = 5.5 + (i % 4) * 1.4;
      this.alphaPool.allocate({
        kind: 'debris',
        x: evt.x,
        y: evt.y,
        z: this.explosionZ + 0.4,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 7.2,
        delay: 0,
        ttl: 0.95,
        startScale: 0.56,
        endScale: 0.42,
        rotation: a,
        spin: 6.5,
        startAlpha: 0.98,
        horizontal: false,
        gravity: 18,
        bounce: 0.4,
        colorHex: 0x334155,
      });
    }
  }

  /**
   * 素手パンチスイング衝撃エフェクト生成
   * @param x 攻撃者 X 座標
   * @param y 攻撃者 Y 座標
   * @param angle パンチ方向（ラジアン）
   */
  spawnPunchSwing(x: number, y: number, angle: number): void {
    this.additivePool.allocate({
      kind: 'spark',
      x: x + Math.cos(angle) * 0.75,
      y: y + Math.sin(angle) * 0.75,
      z: 0.65,
      vx: Math.cos(angle) * 2.5,
      vy: Math.sin(angle) * 2.5,
      vz: 0,
      delay: 0,
      ttl: 0.14,
      startScale: 0.55,
      endScale: 0.12,
      rotation: angle,
      spin: 0,
      startAlpha: 0.85,
      horizontal: true,
      gravity: 0,
      bounce: 0,
      colorHex: 0xfef9c3,
    });
  }

  /**
   * マズルフラッシュ生成
   *
   * 銃口前方位置に短寿命の発砲閃光パーティクルを配置する。
   * 消音武器の有無に応じてフラッシュの大きさと透明度を切り替えるため。
   * @param x 発射元 X 座標
   * @param y 発射元 Y 座標
   * @param angle 発射角度（ラジアン）
   * @param silenced サイレンサー装備中かどうか
   * @param scaleMultiplier フラッシュサイズ倍率
   */
  spawnMuzzleFlash(x: number, y: number, angle: number, silenced = false, scaleMultiplier = 1.0): void {
    this.additivePool.allocate({
      kind: 'muzzle_flash',
      x: x + Math.cos(angle) * 0.7,
      y: y + Math.sin(angle) * 0.7,
      z: 0.65,
      vx: 0,
      vy: 0,
      vz: 0,
      delay: 0,
      ttl: 0.055,
      startScale: (silenced ? 0.28 : 0.75) * scaleMultiplier,
      endScale: (silenced ? 0.15 : 0.35) * scaleMultiplier,
      rotation: angle,
      spin: 0,
      startAlpha: silenced ? 0.25 : 0.95,
      horizontal: true,
      gravity: 0,
      bounce: 0,
      colorHex: scaleMultiplier > 1.2 ? 0xfb923c : 0xfef08a,
    });
  }

  /**
   * ロケットランチャー後方バックブラスト煙生成
   * @param x 発射元 X 座標
   * @param y 発射元 Y 座標
   * @param angle 発射角度（ラジアン）
   */
  spawnRocketBackblast(x: number, y: number, angle: number): void {
    const backAngle = angle + Math.PI;
    for (let i = -2; i <= 2; i++) {
      const spreadAngle = backAngle + i * 0.22;
      this.alphaPool.allocate({
        kind: 'smoke_plume',
        x: x + Math.cos(backAngle) * 0.65,
        y: y + Math.sin(backAngle) * 0.65,
        z: 0.72,
        vx: Math.cos(spreadAngle) * (4.2 + Math.abs(i) * 0.6),
        vy: Math.sin(spreadAngle) * (4.2 + Math.abs(i) * 0.6),
        vz: 1.1,
        delay: 0,
        ttl: 0.62,
        startScale: 0.75,
        endScale: 2.5,
        rotation: spreadAngle,
        spin: i * 1.4,
        startAlpha: 0.85,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0xe2e8f0,
      });
    }
    this.additivePool.allocate({
      kind: 'core_flash',
      x: x + Math.cos(backAngle) * 0.5,
      y: y + Math.sin(backAngle) * 0.5,
      z: 0.75,
      vx: Math.cos(backAngle) * 1.5,
      vy: Math.sin(backAngle) * 1.5,
      vz: 0.2,
      delay: 0,
      ttl: 0.14,
      startScale: 1.35,
      endScale: 2.2,
      rotation: backAngle,
      spin: 0,
      startAlpha: 0.95,
      horizontal: true,
      gravity: 0,
      bounce: 0,
      colorHex: 0xfef08a,
    });
    for (let i = -2; i <= 2; i++) {
      const sparkAngle = backAngle + i * 0.16;
      this.additivePool.allocate({
        kind: 'spark',
        x: x + Math.cos(backAngle) * 0.45,
        y: y + Math.sin(backAngle) * 0.45,
        z: 0.7,
        vx: Math.cos(sparkAngle) * (6.5 + Math.abs(i) * 0.8),
        vy: Math.sin(sparkAngle) * (6.5 + Math.abs(i) * 0.8),
        vz: 0.7,
        delay: 0,
        ttl: 0.22,
        startScale: 0.62,
        endScale: 0.16,
        rotation: sparkAngle,
        spin: 0,
        startAlpha: 1.0,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: i === 0 ? 0xfef08a : 0xf97316,
      });
    }
  }

  /**
   * ロケット弾飛翔中の煙トレイル・尾部火花生成
   * @param x ロケット現在 X 座標
   * @param y ロケット現在 Y 座標
   * @param z ロケット現在 Z 高度
   * @param vx ロケット X 速度
   * @param vy ロケット Y 速度
   */
  spawnRocketTrail(x: number, y: number, z: number, vx: number, vy: number): void {
    const speed = Math.hypot(vx, vy) || 1;
    const dirX = vx / speed;
    const dirY = vy / speed;
    const tailX = x - dirX * 0.35;
    const tailY = y - dirY * 0.35;
    this.alphaPool.allocate({
      kind: 'smoke_plume',
      x: tailX,
      y: tailY,
      z,
      vx: -dirX * 1.2 + (Math.random() - 0.5) * 0.5,
      vy: -dirY * 1.2 + (Math.random() - 0.5) * 0.5,
      vz: 0.45,
      delay: 0,
      ttl: 0.38,
      startScale: 0.35,
      endScale: 1.15,
      rotation: Math.random() * Math.PI * 2,
      spin: 1.4,
      startAlpha: 0.68,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xe2e8f0,
    });
    this.additivePool.allocate({
      kind: 'spark',
      x: tailX,
      y: tailY,
      z,
      vx: -dirX * 2.5,
      vy: -dirY * 2.5,
      vz: 0,
      delay: 0,
      ttl: 0.08,
      startScale: 0.28,
      endScale: 0.08,
      rotation: Math.atan2(dirY, dirX),
      spin: 0,
      startAlpha: 0.95,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xf97316,
    });
  }

  /**
   * 火花・塗装片生成
   *
   * 弾丸着弾や車両衝突時に飛び散る火花と、必要に応じた車体塗装片パーティクルを生成する。
   * 金属衝突と車両ダメージの視覚的フィードバックを強化するため。
   * @param x 発生 X 座標
   * @param y 発生 Y 座標
   * @param vx 初速 X 成分
   * @param vy 初速 Y 成分
   * @param paintHex 車体塗装片の色コード（省略時は塗装片なし）
   */
  spawnSpark(x: number, y: number, vx: number, vy: number, paintHex?: number): void {
    this.additivePool.allocate({
      kind: 'spark',
      x,
      y,
      z: 0.45,
      vx,
      vy,
      vz: 2.2,
      delay: 0,
      ttl: 0.18,
      startScale: 0.35,
      endScale: 0.1,
      rotation: Math.atan2(vy, vx),
      spin: 0,
      startAlpha: 0.95,
      horizontal: false,
      gravity: 14,
      bounce: 0.4,
      colorHex: 0xe0f2fe,
    });
    if (paintHex !== undefined) {
      this.alphaPool.allocate({
        kind: 'debris',
        x,
        y,
        z: 0.35,
        vx: vx * 0.7,
        vy: vy * 0.7,
        vz: 2.5,
        delay: 0,
        ttl: 0.32,
        startScale: 0.16,
        endScale: 0.12,
        rotation: 0,
        spin: 8,
        startAlpha: 0.9,
        horizontal: false,
        gravity: 16,
        bounce: 0.4,
        colorHex: paintHex,
      });
    }
  }

  /**
   * 衝突の強さに応じた数の火花を衝突箇所に散らす（visual_update_daytime_tokyo_spec §8.4）
   * @param x 衝突 X 座標
   * @param y 衝突 Y 座標
   * @param dirX 飛ばす向き X（長さは問わない。0 なら全方向）
   * @param dirY 飛ばす向き Y
   * @param impact 衝突速度 [m/秒]
   * @param paintHex 車体塗装片の色（省略時は塗装片なし）
   * @returns 散らした火花の数
   */
  spawnImpactSparks(x: number, y: number, dirX: number, dirY: number, impact: number, paintHex?: number): number {
    const count = crashSparkCount(impact);
    const hasDir = dirX !== 0 || dirY !== 0;
    const base = hasDir ? Math.atan2(dirY, dirX) : 0;
    const spread = hasDir ? CRASH_SPARK_SPREAD : Math.PI;
    for (let i = 0; i < count; i++) {
      const ang = base + (Math.random() * 2 - 1) * spread;
      const speed = crashSparkSpeed(impact, Math.random());
      this.additivePool.allocate({
        kind: 'spark',
        x,
        y,
        z: 0.3 + Math.random() * 0.4,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        vz: 1.5 + Math.random() * 3,
        delay: 0,
        ttl: 0.3 + Math.random() * 0.3,
        startScale: 0.5 + Math.random() * 0.3,
        endScale: 0.12,
        rotation: ang,
        spin: 0,
        startAlpha: 1,
        horizontal: false,
        gravity: 14,
        bounce: 0.4,
        colorHex: i % 3 === 0 ? 0xfff3c4 : 0xffa53d,
      });
    }
    if (count > 0 && paintHex !== undefined) this.spawnSpark(x, y, dirX * 0.3, dirY * 0.3, paintHex);
    return count;
  }

  /**
   * 耐久度の低い車両のタイヤ付近から擦れた火花を 1 つ出す（visual_update_daytime_tokyo_spec §8.4）
   * 車体に隠れないよう、車体の側面の外側から外向き（nx, ny）に飛ばす。
   * @param x 出す X 座標（車体の側面の外側）
   * @param y 出す Y 座標
   * @param vx 車両の速度 X
   * @param vy 車両の速度 Y
   * @param nx 外向き X（単位ベクトル）
   * @param ny 外向き Y
   */
  spawnTireSpark(x: number, y: number, vx: number, vy: number, nx: number, ny: number): void {
    const ang = Math.atan2(ny, nx) + (Math.random() - 0.5) * 1.6;
    const side = 1.5 + Math.random() * 2;
    this.additivePool.allocate({
      kind: 'spark',
      x,
      y,
      z: 0.12,
      vx: -vx * 0.25 + Math.cos(ang) * side,
      vy: -vy * 0.25 + Math.sin(ang) * side,
      vz: 1 + Math.random() * 1.6,
      delay: 0,
      ttl: 0.22 + Math.random() * 0.18,
      startScale: 0.42 + Math.random() * 0.2,
      endScale: 0.1,
      rotation: ang,
      spin: 0,
      startAlpha: 1,
      horizontal: false,
      gravity: 12,
      bounce: 0.35,
      colorHex: 0xffb347,
    });
  }

  /**
   * 血しぶきスパーク生成
   *
   * 人物被弾時に進行方向へ飛散する3方向の血しぶきパーティクルを生成する。
   * 銃撃の命中方向とヒット感を視認しやすくするため。
   * @param x 被弾 X 座標
   * @param y 被弾 Y 座標
   * @param dirX 飛散基準 X 方向単位ベクトル
   * @param dirY 飛散基準 Y 方向単位ベクトル
   */
  spawnBloodSpark(x: number, y: number, dirX: number, dirY: number): void {
    for (let k = -1; k <= 1; k++) {
      this.alphaPool.allocate({
        kind: 'blood_spark',
        x,
        y,
        z: 0.5,
        vx: dirX * 4.0 + k * 1.4,
        vy: dirY * 4.0 - k * 1.4,
        vz: 1.8,
        delay: 0,
        ttl: 0.25,
        startScale: 0.28,
        endScale: 0.12,
        rotation: Math.atan2(dirY, dirX),
        spin: 0,
        startAlpha: 0.92,
        horizontal: false,
        gravity: 12,
        bounce: 0.1,
        colorHex: 0xdc2626,
      });
    }
  }

  /**
   * 煙プルーム生成
   *
   * 上昇しながら拡散する白煙または黒煙パーティクルを生成する。
   * 車両の損傷度合いに応じて白煙と黒煙を使い分けるため。
   * @param x 発生 X 座標
   * @param y 発生 Y 座標
   * @param dark 黒煙にする場合は true
   */
  spawnSmoke(x: number, y: number, dark = false): void {
    // 明るい昼の路面でも見えるよう、濃い灰色で大きく長く立ち上らせる（§8.4）。
    // 不透明度は寿命に比例して下がるため、初期値を 1 より大きくして寿命の半ばまで濃さを保つ
    this.alphaPool.allocate({
      kind: 'smoke_plume',
      x,
      y,
      z: 1.2,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      vz: 1.5,
      delay: 0,
      ttl: 1.6,
      startScale: 0.9,
      endScale: 2.8,
      rotation: Math.random() * Math.PI * 2,
      spin: 0.8,
      startAlpha: dark ? 2 : 1.7,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: dark ? 0x1f1f23 : 0x5f646b,
    });
  }

  /**
   * 炎パフ生成
   *
   * 炎上中の車両や火炎放射向けに短寿命の火炎パーティクルを生成する。
   * 継続的な燃焼状態を視覚的に表現するため。
   * @param x 発生 X 座標
   * @param y 発生 Y 座標
   */
  spawnFirePuff(x: number, y: number): void {
    this.additivePool.allocate({
      kind: 'fire_puff',
      x,
      y,
      z: 0.55,
      vx: 0,
      vy: 0,
      vz: 1.6,
      delay: 0,
      ttl: 0.28,
      startScale: 0.75,
      endScale: 1.25,
      rotation: 0,
      spin: 1.5,
      startAlpha: 0.92,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xffffff,
    });
  }

  /**
   * 車両炎上多層エフェクト生成
   *
   * 参考動画のように、ボンネットから白〜黄の高輝度コアと立ち昇る大型8フレーム炎柱、
   * 随伴黒煙・火の粉を複合生成し、車両速度に応じた後流ドリフトを付与する。
   * @param x ボンネット X 座標
   * @param y ボンネット Y 座標
   * @param vx 車両 X 速度
   * @param vy 車両 Y 速度
   * @param emitSmoke 随伴黒煙を同時発生させる場合は true
   */
  spawnVehicleFire(x: number, y: number, vx = 0, vy = 0, emitSmoke = false): void {
    const jitterX = (Math.random() - 0.5) * 0.45;
    const jitterY = (Math.random() - 0.5) * 0.45;

    // 1. ボンネット直上の高輝度コア炎（2倍ボリューム）
    this.additivePool.allocate({
      kind: 'fire_puff',
      x: x + jitterX * 0.4,
      y: y + jitterY * 0.4,
      z: 0.65,
      vx: vx * 0.25,
      vy: vy * 0.25,
      vz: 1.2,
      delay: 0,
      ttl: 0.24,
      startScale: 1.75,
      endScale: 2.55,
      rotation: (Math.random() - 0.5) * 0.5,
      spin: 0.8,
      startAlpha: 0.98,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xfff8dc,
    });

    // 2. 立ち昇る大型 8 フレームアニメーション主炎柱
    this.additivePool.allocate({
      kind: 'fire_plume',
      x: x + jitterX,
      y: y + jitterY,
      z: 1.05,
      vx: -vx * 0.16 + (Math.random() - 0.5) * 0.9,
      vy: -vy * 0.16 + (Math.random() - 0.5) * 0.9,
      vz: 4.2 + Math.random() * 1.2,
      delay: 0,
      ttl: 0.42,
      startScale: 2.3,
      endScale: 3.6,
      rotation: (Math.random() - 0.5) * 0.3,
      spin: (Math.random() - 0.5) * 0.5,
      startAlpha: 0.98,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xffffff,
    });

    // 3. 厚みを出す副炎柱
    this.additivePool.allocate({
      kind: 'fire_plume',
      x: x - jitterX * 0.8 + (Math.random() - 0.5) * 0.4,
      y: y - jitterY * 0.8 + (Math.random() - 0.5) * 0.4,
      z: 0.9,
      vx: -vx * 0.18 + (Math.random() - 0.5) * 1.1,
      vy: -vy * 0.18 + (Math.random() - 0.5) * 1.1,
      vz: 3.5 + Math.random() * 1.0,
      delay: 0,
      ttl: 0.36,
      startScale: 1.75,
      endScale: 2.8,
      rotation: (Math.random() - 0.5) * 0.42,
      spin: (Math.random() - 0.5) * 0.6,
      startAlpha: 0.92,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xffedd5,
    });

    // 4. 先端から勢いよく散る火の粉
    for (let i = 0; i < 2; i++) {
      if (Math.random() < 0.7) {
        this.additivePool.allocate({
          kind: 'spark',
          x: x + (Math.random() - 0.5) * 0.6,
          y: y + (Math.random() - 0.5) * 0.6,
          z: 1.25,
          vx: -vx * 0.22 + (Math.random() - 0.5) * 2.8,
          vy: -vy * 0.22 + (Math.random() - 0.5) * 2.8,
          vz: 3.8 + Math.random() * 2.0,
          delay: 0,
          ttl: 0.34,
          startScale: 0.38,
          endScale: 0.1,
          rotation: Math.random() * Math.PI,
          spin: 2.5,
          startAlpha: 0.98,
          horizontal: false,
          gravity: 2.5,
          bounce: 0,
          colorHex: 0xfde047,
        });
      }
    }

    // 5. 炎の輪郭を引き立てる随伴黒煙
    if (emitSmoke) {
      this.alphaPool.allocate({
        kind: 'smoke_plume',
        x: x + jitterX,
        y: y + jitterY,
        z: 1.6,
        vx: -vx * 0.24 + (Math.random() - 0.5) * 0.8,
        vy: -vy * 0.24 + (Math.random() - 0.5) * 0.8,
        vz: 2.8,
        delay: 0,
        ttl: 0.72,
        startScale: 1.1,
        endScale: 2.8,
        rotation: Math.random() * Math.PI * 2,
        spin: 0.7,
        startAlpha: 0.62,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0x1e293b,
      });
    }
  }

  /**
   * 火炎瓶・路面延焼ゾーン (FireZone) 向け多層炎エフェクト生成
   *
   * 延焼半径内の複数点から車両炎上と同様の高輝度コア炎・8フレーム炎柱・火の粉・黒煙を立ち昇らせる。
   * @param x ゾーン中心 X 座標
   * @param y ゾーン中心 Y 座標
   * @param radius 延焼半径（メートル）
   * @param emitSmoke 随伴黒煙を発生させる場合は true
   */
  spawnFireZoneFlame(x: number, y: number, radius: number, emitSmoke = false): void {
    const spread = Math.max(0.4, radius * 0.65);
    for (let i = 0; i < 2; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.random() * spread;
      const fx = x + Math.cos(ang) * dist;
      const fy = y + Math.sin(ang) * dist;

      this.additivePool.allocate({
        kind: 'fire_puff',
        x: fx,
        y: fy,
        z: 0.35,
        vx: 0,
        vy: 0,
        vz: 0.9,
        delay: 0,
        ttl: 0.24,
        startScale: 1.45,
        endScale: 2.1,
        rotation: (Math.random() - 0.5) * 0.5,
        spin: 0.8,
        startAlpha: 0.95,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0xfff8dc,
      });

      this.additivePool.allocate({
        kind: 'fire_plume',
        x: fx,
        y: fy,
        z: 0.65,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        vz: 3.6 + Math.random() * 1.1,
        delay: 0,
        ttl: 0.4,
        startScale: 1.95,
        endScale: 3.1,
        rotation: (Math.random() - 0.5) * 0.32,
        spin: (Math.random() - 0.5) * 0.5,
        startAlpha: 0.96,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0xffffff,
      });
    }

    if (Math.random() < 0.6) {
      this.additivePool.allocate({
        kind: 'spark',
        x: x + (Math.random() - 0.5) * spread,
        y: y + (Math.random() - 0.5) * spread,
        z: 0.8,
        vx: (Math.random() - 0.5) * 2.4,
        vy: (Math.random() - 0.5) * 2.4,
        vz: 3.4 + Math.random() * 1.6,
        delay: 0,
        ttl: 0.32,
        startScale: 0.34,
        endScale: 0.1,
        rotation: Math.random() * Math.PI,
        spin: 2.2,
        startAlpha: 0.95,
        horizontal: false,
        gravity: 2.4,
        bounce: 0,
        colorHex: 0xfde047,
      });
    }

    if (emitSmoke) {
      this.alphaPool.allocate({
        kind: 'smoke_plume',
        x: x + (Math.random() - 0.5) * spread,
        y: y + (Math.random() - 0.5) * spread,
        z: 1.25,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        vz: 2.4,
        delay: 0,
        ttl: 0.65,
        startScale: 0.95,
        endScale: 2.3,
        rotation: Math.random() * Math.PI * 2,
        spin: 0.6,
        startAlpha: 0.52,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0x1e293b,
      });
    }
  }

  /**
   * 煙のノイズ溶解と片側からの光を有効・無効にする（visual_update_daytime_tokyo_spec §8.1。煙はアルファ合成プールだけ）
   * @param enabled 有効にするか
   */
  setSmokeShading(enabled: boolean): void {
    this.alphaPool.setSmokeShading(enabled);
  }

  /**
   * 衝突時の破片（車体色の小片）を衝突の向きへ扇形に散らす（visual_update_daytime_tokyo_spec §8.3）
   * @param x 衝突点 X
   * @param y 衝突点 Y
   * @param dirX 飛ばす向き X（大きさは問わない。0 なら全方向）
   * @param dirY 飛ばす向き Y
   * @param impactSpeed 衝突速度 [m/秒]（弱い衝突では出さない）
   * @param paintHex 車体色
   * @returns 出した破片の数
   */
  spawnCrashDebris(x: number, y: number, dirX: number, dirY: number, impactSpeed: number, paintHex: number): number {
    const count = crashDebrisCount(impactSpeed);
    const speed = Math.min(7, 2.5 + impactSpeed * 0.18);
    const seed = Math.floor(x * 7 + y * 13);
    for (let i = 0; i < count; i++) {
      debrisScatter(i, count, dirX, dirY, seed, debrisDir);
      const k = debrisSpeedFactor(i, seed);
      this.alphaPool.allocate({
        kind: 'debris',
        x,
        y,
        z: 0.45,
        vx: debrisDir.x * speed * k,
        vy: debrisDir.y * speed * k,
        vz: 2.4 + (i % 3) * 0.5,
        delay: 0,
        ttl: 0.75,
        startScale: 0.5,
        endScale: 0.42,
        rotation: i * 1.7,
        spin: i % 2 === 0 ? 9 : -9,
        startAlpha: 1,
        horizontal: false,
        gravity: 16,
        bounce: 0.35,
        colorHex: paintHex,
      });
    }
    return count;
  }

  /**
   * 両プールへ VFX テクスチャアトラスを適用する。
   * @param tex VFX テクスチャアトラス
   */
  setAtlasTexture(tex: THREE.Texture | undefined): void {
    this.additivePool.setTexture(tex);
    this.alphaPool.setTexture(tex);
  }

  /**
   * 放水スプラッシュ生成
   *
   * 消防車の放水ノズルから勢いよく噴射される水しぶきパーティクルを生成する。
   * 消火放水や吹き飛ばし攻撃の軌道を視認可能にするため。
   * @param x 放水元 X 座標
   * @param y 放水元 Y 座標
   * @param angle 放水角度（ラジアン）
   */
  spawnWaterSplash(x: number, y: number, angle: number): void {
    this.alphaPool.allocate({
      kind: 'water_splash',
      x: x + Math.cos(angle) * 2.5,
      y: y + Math.sin(angle) * 2.5,
      z: 0.5,
      vx: Math.cos(angle) * 14,
      vy: Math.sin(angle) * 14,
      vz: 0.4,
      delay: 0,
      ttl: 0.35,
      startScale: 0.4,
      endScale: 1.1,
      rotation: angle,
      spin: 0,
      startAlpha: 0.8,
      horizontal: false,
      gravity: 2,
      bounce: 0,
      colorHex: 0x7dd3fc,
    });
  }

  /**
   * 全 VFX プール更新
   *
   * 加算合成プールと通常アルファ合成プールの両方を経過時間分だけ更新する。
   * 呼び出し側が1回の update() で全エフェクトを進められるようにするため。
   * @param dt 経過時間（秒）
   */
  update(dt: number): void {
    this.additivePool.update(dt);
    this.alphaPool.update(dt);
  }

  /**
   * プール別アクティブ数取得
   *
   * 指定されたブレンディングプールの現在アクティブなパーティクル数を返す。
   * 描画統計やテスト検証のため。
   * @param pool 取得対象プール種別（'additive' または 'alpha'）
   * @returns アクティブパーティクル数
   */
  getActiveCount(pool: 'additive' | 'alpha'): number {
    return pool === 'additive' ? this.additivePool.getActiveCount() : this.alphaPool.getActiveCount();
  }

  /**
   * 指定 VFX 種別アクティブ判定
   *
   * 両プールのいずれかに指定種別のアクティブパーティクルが存在するかを返す。
   * エフェクトの再生状態を外部から簡易判定するため。
   * @param kind 判定対象の VFX 種別
   * @returns 1つ以上アクティブな場合は true
   */
  hasActiveKind(kind: VfxKind): boolean {
    return this.additivePool.hasActiveKind(kind) || this.alphaPool.hasActiveKind(kind);
  }
}
