/**
 * ヘッドライト・テールランプの路面照射（visual_update_daytime_tokyo.md §10.4）
 *
 * 車両ごとに前方の配光コーンと後方の赤い照り返しの加算合成の板を路面に置く（光の形は参考デモの式。nightLights）。
 * 車両ごとのメッシュは作らず、全車両で 2 つのインスタンス描画（2 ドローコール）にまとめる。
 * 夕方・夜だけ描き、昼（強さ 0）は描かない。路面シェーダでの車両ループは行わない。毎フレームの更新は割り当てなし。
 * 車両ごとの点灯状態（OFF・スモール・ロービーム・ハイビーム）で置く板と長さ・強さ（インスタンスの色）を変える（§10.4）。
 */

import * as THREE from 'three';
import {
  HEAD_LIGHT_GAIN,
  HEAD_LIGHT_RGB,
  headlightPoolFalloff,
  headlightPoolPose,
  type LightPoolPose,
  type LitVehicle,
  TAIL_LIGHT_GAIN,
  TAIL_LIGHT_RGB,
  tailPoolFalloff,
  tailPoolPose,
  VEHICLE_LIGHT_RANGE,
} from '../../../domain/vfx/nightLights';
import {
  HEADLIGHT_MODE_LOOK,
  type HeadlightVehicle,
  vehicleHeadlightMode,
} from '../../../domain/vfx/vehicleHeadlights';
import { createFalloffTexture } from '../../../map/environment/FalloffTexture';

/** 照射を置く車両（運転者・クラクション・番号で点灯状態を決める） */
export interface LightPoolVehicle extends HeadlightVehicle {
  x: number;
  y: number;
  z: number;
  angle: number;
  readonly isAlive: boolean;
  readonly spec: { lengthMeters: number; widthMeters?: number };
}

/** 車両の路面照射用に地面高さを問い合わせる関数 */
export type LightPoolGroundAt = (x: number, y: number, refZ: number) => number;

/** 路面から浮かせる高さ [m] */
const POOL_LIFT = 0.08;
/** 歩道・路面標示の段差 (+0.12m..+0.17m) を確実に上回る追加クリアランス [m] */
const CURVE_SURFACE_CLEARANCE = 0.12;
/** 車両基準高さからライト根元で許容する段差の上限 [m]（+10mの高架・建物などの不連続段差を除外しつつ急スロープを許容） */
const MAX_ROOT_GROUND_STEP = 8.0;
/** 連続スロープで許容する最大勾配（標高差36以上の急スロープでも追従） */
const MAX_SLOPE_GRADE = 2.5;
/** 車両幅に対する左右ヘッドライト位置の片側比率 */
const HEADLIGHT_LATERAL_RATIO = 0.3;
/** widthMeters 省略時の既定車幅 [m] */
const DEFAULT_VEHICLE_WIDTH = 1.8;
/** 照射板の長さ方向分割数（8サンプル点＝7区間） */
const POOL_SEGMENTS_X = 7;

/**
 * 照射板の頂点シェーダへ長さ方向8点の高さオフセット（aCurve0, aCurve1）を注入する
 * @param mat 対象マテリアル
 */
/**
 * 照射板の頂点シェーダへ長さ方向8点の高さオフセット（aCurve0, aCurve1）と垂直補正属性を注入する
 * @param mat 対象マテリアル
 */
function installPoolCurveShader(mat: THREE.MeshBasicMaterial): void {
  /**
   * 頂点シェーダへ長さ方向カーブと垂直補正を注入する
   * @param shader Three.js シェーダソース
   */
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec4 aCurve0;
attribute vec4 aCurve1;
attribute vec2 aCurvePitchLen;
float samplePoolCurve(float u) {
  float idx = clamp(floor(u * 7.0 + 0.5), 0.0, 7.0);
  if (idx < 0.5) return aCurve0.x;
  if (idx < 1.5) return aCurve0.y;
  if (idx < 2.5) return aCurve0.z;
  if (idx < 3.5) return aCurve0.w;
  if (idx < 4.5) return aCurve1.x;
  if (idx < 5.5) return aCurve1.y;
  if (idx < 6.5) return aCurve1.z;
  return aCurve1.w;
}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
float poolOff = samplePoolCurve(position.x + 0.5);
transformed.x += aCurvePitchLen.x * poolOff;
transformed.y += aCurvePitchLen.y * poolOff;`,
      );
  };
}

/**
 * 板のインスタンス描画を作る（XZ 平面。ローカル +X が長さ方向）
 * @param tex 減衰のテクスチャ
 * @param capacity 上限
 * @param name 名前
 * @returns インスタンス描画
 */
function makePoolMesh(tex: THREE.Texture, capacity: number, name: string): THREE.InstancedMesh {
  const geo = new THREE.PlaneGeometry(1, 1, POOL_SEGMENTS_X, 1);
  geo.rotateX(-Math.PI / 2);
  const curve0 = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  const curve1 = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  const curvePitchLen = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2);
  curve0.setUsage(THREE.DynamicDrawUsage);
  curve1.setUsage(THREE.DynamicDrawUsage);
  curvePitchLen.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aCurve0', curve0);
  geo.setAttribute('aCurve1', curve1);
  geo.setAttribute('aCurvePitchLen', curvePitchLen);
  // テクスチャの u = 0（光の原点）は板のローカル -X の端。板の +X を光の伸びる向きに置く
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  installPoolCurveShader(mat);
  const mesh = new THREE.InstancedMesh(geo, mat, capacity);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // インスタンスの色（点灯状態ごとの強さ）を先に確保する
  const white = new THREE.Color(1, 1, 1);
  for (let i = 0; i < capacity; i++) mesh.setColorAt(i, white);
  mesh.instanceColor?.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.name = name;
  return mesh;
}

/**
 * 車両基準高さから極端に乖離しない範囲で地面高さをサンプルする
 * @param groundAt 地面高さ取得関数
 * @param x ワールド X 座標
 * @param y ワールド Y 座標
 * @param refZ 車両の基準高さ
 * @param maxStep 許容する標高差上限 [m]
 * @returns クランプ済みの地面高さ
 */
function sampleGroundHeight(groundAt: LightPoolGroundAt, x: number, y: number, refZ: number, maxStep: number): number {
  const gz = groundAt(x, y, refZ);
  return Math.abs(gz - refZ) <= maxStep ? gz : refZ;
}

/**
 * 照射板の中心高さと進行方向ピッチ角を地面の起伏・段差に合わせて算出する
 * @param p 照射板の平面配置
 * @param baseZ 車両の基準高さ
 * @param groundAt 地面高さ取得関数（省略時は水平）
 * @returns 算出された高さとピッチ角
 */
function resolvePoolHeightAndPitch(
  p: LightPoolPose,
  baseZ: number,
  groundAt?: LightPoolGroundAt,
): { z: number; pitch: number } {
  if (!groundAt) return { z: baseZ, pitch: 0 };
  const c = Math.cos(p.heading);
  const s = Math.sin(p.heading);
  const half = p.length * 0.4;
  // ライト根元が不連続な段差（高架・建物等）なら追従せず車両高さ基準を維持する
  const rawZ0 = groundAt(p.x - c * half, p.y - s * half, baseZ);
  if (Math.abs(rawZ0 - baseZ) > MAX_ROOT_GROUND_STEP) return { z: baseZ, pitch: 0 };
  const stepLimit = Math.max(MAX_ROOT_GROUND_STEP, half * MAX_SLOPE_GRADE);
  const zc = sampleGroundHeight(groundAt, p.x, p.y, rawZ0, stepLimit);
  const z1 = sampleGroundHeight(groundAt, p.x + c * half, p.y + s * half, zc, stepLimit);
  const pitch = half > 0 ? Math.atan2(z1 - rawZ0, half * 2) : 0;
  return { z: Math.max(zc, (rawZ0 + z1) * 0.5), pitch };
}

/**
 * 照射板の1断面（ローカルX=lx, 垂直持ち上げ時は水平座標固定）の横幅3点の最大地面高さを返す
 * @param groundAt 地面高さ取得関数
 * @param p 照射板配置
 * @param lx ローカルX (-0.5..0.5)
 * @param cosP cos(pitch)
 * @param refZ 基準標高
 * @param stepLimit 許容段差
 * @returns 最大地面高さ
 */
function samplePoolTransformedSlice(
  groundAt: LightPoolGroundAt,
  p: LightPoolPose,
  lx: number,
  cosP: number,
  refZ: number,
  stepLimit: number,
): number {
  const c = Math.cos(p.heading);
  const s = Math.sin(p.heading);
  const xRot = lx * p.length * cosP;
  let maxZ = -Infinity;
  for (const lz of [-0.5, 0, 0.5]) {
    const zRot = lz * p.width;
    const wx = p.x + c * xRot - s * zRot;
    const wy = p.y + s * xRot + c * zRot;
    const gz = sampleGroundHeight(groundAt, wx, wy, refZ, stepLimit);
    if (gz > maxZ) maxZ = gz;
  }
  return maxZ;
}

/**
 * 8分割点の地形追従垂直オフセットを計算し、区間中間の凸尾根も持ち上げる
 * @param p 照射板配置
 * @param baseZ 平面中心標高
 * @param pitch 平面ピッチ角
 * @param vehicleZ 車両基準標高
 * @param groundAt 地面高さ取得関数
 * @param out 長さ8の出力配列
 */
function computePoolCurveOffsets(
  p: LightPoolPose,
  baseZ: number,
  pitch: number,
  vehicleZ: number,
  groundAt: LightPoolGroundAt | undefined,
  out: Float32Array,
): void {
  if (!groundAt) {
    out.fill(0);
    return;
  }
  const sinP = Math.sin(pitch);
  const cosP = Math.cos(pitch);
  const stepLimit = Math.max(MAX_ROOT_GROUND_STEP, p.length * MAX_SLOPE_GRADE * 2);
  let prevRefZ = vehicleZ;
  for (let k = 0; k <= POOL_SEGMENTS_X; k++) {
    const lx = -0.5 + k / POOL_SEGMENTS_X;
    const planeZ = baseZ + POOL_LIFT + lx * p.length * sinP;
    const gz = samplePoolTransformedSlice(groundAt, p, lx, cosP, prevRefZ, stepLimit);
    prevRefZ = gz;
    out[k] = gz + POOL_LIFT + CURVE_SURFACE_CLEARANCE - planeZ;
  }
  for (let k = 0; k < POOL_SEGMENTS_X; k++) {
    for (const frac of [0.25, 0.5, 0.75]) {
      const lxm = -0.5 + (k + frac) / POOL_SEGMENTS_X;
      const gzMid = samplePoolTransformedSlice(groundAt, p, lxm, cosP, prevRefZ, stepLimit);
      const lineMid = baseZ + POOL_LIFT + lxm * p.length * sinP + out[k] * (1 - frac) + out[k + 1] * frac;
      const crestDiff = gzMid + POOL_LIFT + CURVE_SURFACE_CLEARANCE - lineMid;
      if (crestDiff > 0) {
        out[k] += crestDiff;
        out[k + 1] += crestDiff;
      }
    }
  }
}

/**
 * インスタンスの行列と色を送り直す印を付ける
 * @param m インスタンス描画
 */
function markInstancesDirty(m: THREE.InstancedMesh): void {
  m.instanceMatrix.needsUpdate = true;
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  const c0 = m.geometry.getAttribute('aCurve0');
  const c1 = m.geometry.getAttribute('aCurve1');
  const cp = m.geometry.getAttribute('aCurvePitchLen');
  if (c0 instanceof THREE.InstancedBufferAttribute) c0.needsUpdate = true;
  if (c1 instanceof THREE.InstancedBufferAttribute) c1.needsUpdate = true;
  if (cp instanceof THREE.InstancedBufferAttribute) cp.needsUpdate = true;
}

/**
 * 車両の路面照射の描画
 */
export class VehicleLightPoolRenderer {
  readonly group = new THREE.Group();
  readonly headMesh: THREE.InstancedMesh;
  readonly tailMesh: THREE.InstancedMesh;
  private readonly capacity: number;
  private readonly pose: LightPoolPose = { x: 0, y: 0, heading: 0, length: 0, width: 0 };
  private readonly dummy = new THREE.Object3D();
  private readonly lit: LitVehicle = { x: 0, y: 0, angle: 0, length: 0 };
  private readonly gain = new THREE.Color();
  private readonly curveScratch = new Float32Array(POOL_SEGMENTS_X + 1);

  /**
   * @param capacity 同時に照らす車両の上限
   */
  constructor(capacity = 96) {
    this.capacity = capacity;
    this.dummy.rotation.order = 'YXZ';
    // 前照灯は左右 2 灯をそれぞれ配置するため 2 倍のインスタンスを確保する
    this.headMesh = makePoolMesh(createFalloffTexture(headlightPoolFalloff), capacity * 2, 'headlightPools');
    this.tailMesh = makePoolMesh(createFalloffTexture(tailPoolFalloff), capacity, 'tailLightPools');
    this.setStrength(1);
    this.group.add(this.headMesh, this.tailMesh);
    this.group.visible = false;
  }

  /**
   * 1 フレーム分の照射を置く
   * @param vehicles 車両
   * @param strength 灯りの強さ（0 = 昼で描かない）
   * @param camX 注視点 X
   * @param camY 注視点 Y
   * @param hours 時刻 [時]（null = 開始時間「なし」の昼固定。点灯状態に使う）
   * @param timeSec 経過時間 [s]（パッシングの切り替え）
   * @param groundAt 地面高さ取得関数（道路外の段差・坂道追従用）
   */
  update(
    vehicles: Iterable<LightPoolVehicle>,
    strength: number,
    camX: number,
    camY: number,
    hours: number | null,
    timeSec: number,
    groundAt?: LightPoolGroundAt,
  ): void {
    this.group.visible = strength > 0.001;
    if (!this.group.visible) return;
    this.setStrength(strength);
    const rangeSq = VEHICLE_LIGHT_RANGE * VEHICLE_LIGHT_RANGE;
    let nh = 0;
    let nt = 0;
    for (const v of vehicles) {
      if (nt >= this.capacity) break;
      const counts = this.appendVehiclePools(v, rangeSq, camX, camY, hours, timeSec, nh, nt, groundAt);
      nh = counts.nh;
      nt = counts.nt;
    }
    this.headMesh.count = nh;
    this.tailMesh.count = nt;
    markInstancesDirty(this.headMesh);
    markInstancesDirty(this.tailMesh);
  }

  /**
   * 1 台分の可視判定と路面照射プール書き込みを行う
   * @param v 車両
   * @param rangeSq 描画距離の 2 乗
   * @param camX 注視点 X
   * @param camY 注視点 Y
   * @param hours 時刻 [時]
   * @param timeSec 経過時間 [s]
   * @param nh 前照灯インスタンス数
   * @param nt テールランプインスタンス数
   * @param groundAt 地面高さ取得関数
   * @returns 更新後のインスタンス数
   */
  private appendVehiclePools(
    v: LightPoolVehicle,
    rangeSq: number,
    camX: number,
    camY: number,
    hours: number | null,
    timeSec: number,
    nh: number,
    nt: number,
    groundAt?: LightPoolGroundAt,
  ): { nh: number; nt: number } {
    if (!v.isAlive || (v.x - camX) ** 2 + (v.y - camY) ** 2 > rangeSq) return { nh, nt };
    const look = HEADLIGHT_MODE_LOOK[vehicleHeadlightMode(v, hours, timeSec)];
    const nextNh = look.head ? this.writeHeadlightPair(v, look, nh, groundAt) : nh;
    const nextNt = look.tail > 0 ? this.writeTaillightPool(v, look.tail, nt, groundAt) : nt;
    return { nh: nextNh, nt: nextNt };
  }

  /**
   * 1 台分の左右前照灯プールを書き込む
   * @param v 車両
   * @param look 点灯状態見た目
   * @param nh 現在の前照灯インスタンスインデックス
   * @param groundAt 地面高さ取得関数
   * @returns 更新後の前照灯インスタンスインデックス
   */
  private writeHeadlightPair(
    v: LightPoolVehicle,
    look: (typeof HEADLIGHT_MODE_LOOK)['low'],
    nh: number,
    groundAt?: LightPoolGroundAt,
  ): number {
    const lit = this.lit;
    lit.x = v.x;
    lit.y = v.y;
    lit.angle = v.angle;
    lit.length = v.spec.lengthMeters;
    const halfTrack = (v.spec.widthMeters ?? DEFAULT_VEHICLE_WIDTH) * HEADLIGHT_LATERAL_RATIO;
    for (const offset of [-halfTrack, halfTrack]) {
      this.write(
        this.headMesh,
        nh,
        headlightPoolPose(lit, this.pose, look.headLength, look.headWidth, offset),
        v.z,
        groundAt,
      );
      this.headMesh.setColorAt(nh++, this.gain.setScalar(look.headGain));
    }
    return nh;
  }

  /**
   * 1 台分のテールランプ路面照り返しプールを書き込む
   * @param v 車両
   * @param tailGain テール強さ
   * @param nt 現在のテールランプインスタンスインデックス
   * @param groundAt 地面高さ取得関数
   * @returns 更新後のテールランプインスタンスインデックス
   */
  private writeTaillightPool(v: LightPoolVehicle, tailGain: number, nt: number, groundAt?: LightPoolGroundAt): number {
    const lit = this.lit;
    lit.x = v.x;
    lit.y = v.y;
    lit.angle = v.angle;
    lit.length = v.spec.lengthMeters;
    this.write(this.tailMesh, nt, tailPoolPose(lit, this.pose), v.z, groundAt);
    this.tailMesh.setColorAt(nt++, this.gain.setScalar(tailGain));
    return nt;
  }

  /**
   * 色と強さ（参考デモの夜の値 × 灯りの強さ。1 を超えてよい）
   * @param strength 灯りの強さ
   */
  private setStrength(strength: number): void {
    const h = HEAD_LIGHT_GAIN * strength;
    const t = TAIL_LIGHT_GAIN * strength;
    (this.headMesh.material as THREE.MeshBasicMaterial).color.setRGB(
      HEAD_LIGHT_RGB[0] * h,
      HEAD_LIGHT_RGB[1] * h,
      HEAD_LIGHT_RGB[2] * h,
    );
    (this.tailMesh.material as THREE.MeshBasicMaterial).color.setRGB(
      TAIL_LIGHT_RGB[0] * t,
      TAIL_LIGHT_RGB[1] * t,
      TAIL_LIGHT_RGB[2] * t,
    );
  }

  /**
   * 1 枚の板の行列を書く
   * @param mesh 対象
   * @param i 番号
   * @param p 置き方
   * @param z 路面の高さ
   * @param groundAt 地面高さ取得関数
   */
  private write(mesh: THREE.InstancedMesh, i: number, p: LightPoolPose, z: number, groundAt?: LightPoolGroundAt): void {
    const resolved = resolvePoolHeightAndPitch(p, z, groundAt);
    this.dummy.position.set(p.x, resolved.z + POOL_LIFT, p.y);
    // ワールドの向き（X 右・Y 奥）→ Three.js の Y 回転後に進行方向ピッチを掛ける
    this.dummy.rotation.set(0, -p.heading, resolved.pitch);
    this.dummy.scale.set(p.length, 1, p.width);
    this.dummy.updateMatrix();
    mesh.setMatrixAt(i, this.dummy.matrix);
    computePoolCurveOffsets(p, resolved.z, resolved.pitch, z, groundAt, this.curveScratch);
    const c0 = mesh.geometry.getAttribute('aCurve0') as THREE.InstancedBufferAttribute;
    const c1 = mesh.geometry.getAttribute('aCurve1') as THREE.InstancedBufferAttribute;
    const cp = mesh.geometry.getAttribute('aCurvePitchLen') as THREE.InstancedBufferAttribute;
    c0.setXYZW(i, this.curveScratch[0], this.curveScratch[1], this.curveScratch[2], this.curveScratch[3]);
    c1.setXYZW(i, this.curveScratch[4], this.curveScratch[5], this.curveScratch[6], this.curveScratch[7]);
    const lenInv = p.length > 1e-4 ? 1 / p.length : 0;
    cp.setXY(i, Math.sin(resolved.pitch) * lenInv, Math.cos(resolved.pitch));
  }

  /** 破棄 */
  dispose(): void {
    for (const m of [this.headMesh, this.tailMesh]) {
      m.geometry.dispose();
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.map?.dispose();
      mat.dispose();
    }
  }
}
