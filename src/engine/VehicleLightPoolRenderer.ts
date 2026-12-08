/**
 * ヘッドライト・テールランプの路面照射（visual_update_daytime_tokyo_spec §10.4）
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
} from '../../domain/vfx/nightLights';
import { HEADLIGHT_MODE_LOOK, type HeadlightVehicle, vehicleHeadlightMode } from '../../domain/vfx/vehicleHeadlights';
import { createFalloffTexture } from '../map/FalloffTexture';

/** 照射を置く車両（運転者・クラクション・番号で点灯状態を決める） */
export interface LightPoolVehicle extends HeadlightVehicle {
  x: number;
  y: number;
  z: number;
  angle: number;
  readonly isAlive: boolean;
  readonly spec: { lengthMeters: number };
}

/** 路面から浮かせる高さ [m] */
const POOL_LIFT = 0.08;

/**
 * 板のインスタンス描画を作る（XZ 平面。ローカル +X が長さ方向）
 * @param tex 減衰のテクスチャ
 * @param capacity 上限
 * @param name 名前
 * @returns インスタンス描画
 */
function makePoolMesh(tex: THREE.Texture, capacity: number, name: string): THREE.InstancedMesh {
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  // テクスチャの u = 0（光の原点）は板のローカル -X の端。板の +X を光の伸びる向きに置く
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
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
 * インスタンスの行列と色を送り直す印を付ける
 * @param m インスタンス描画
 */
function markInstancesDirty(m: THREE.InstancedMesh): void {
  m.instanceMatrix.needsUpdate = true;
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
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

  /**
   * @param capacity 同時に照らす車両の上限
   */
  constructor(capacity = 96) {
    this.capacity = capacity;
    this.headMesh = makePoolMesh(createFalloffTexture(headlightPoolFalloff), capacity, 'headlightPools');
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
   */
  update(
    vehicles: Iterable<LightPoolVehicle>,
    strength: number,
    camX: number,
    camY: number,
    hours: number | null,
    timeSec: number,
  ): void {
    this.group.visible = strength > 0.001;
    if (!this.group.visible) return;
    this.setStrength(strength);
    const rangeSq = VEHICLE_LIGHT_RANGE * VEHICLE_LIGHT_RANGE;
    let nh = 0;
    let nt = 0;
    for (const v of vehicles) {
      if (nt >= this.capacity) break;
      if (!v.isAlive || (v.x - camX) ** 2 + (v.y - camY) ** 2 > rangeSq) continue;
      const look = HEADLIGHT_MODE_LOOK[vehicleHeadlightMode(v, hours, timeSec)];
      if (look.tail <= 0) continue;
      const lit = this.lit;
      lit.x = v.x;
      lit.y = v.y;
      lit.angle = v.angle;
      lit.length = v.spec.lengthMeters;
      if (look.head) {
        this.write(this.headMesh, nh, headlightPoolPose(lit, this.pose, look.headLength), v.z);
        this.headMesh.setColorAt(nh++, this.gain.setScalar(look.headGain));
      }
      this.write(this.tailMesh, nt, tailPoolPose(lit, this.pose), v.z);
      this.tailMesh.setColorAt(nt++, this.gain.setScalar(look.tail));
    }
    this.headMesh.count = nh;
    this.tailMesh.count = nt;
    markInstancesDirty(this.headMesh);
    markInstancesDirty(this.tailMesh);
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
   */
  private write(mesh: THREE.InstancedMesh, i: number, p: LightPoolPose, z: number): void {
    this.dummy.position.set(p.x, z + POOL_LIFT, p.y);
    // ワールドの向き（X 右・Y 奥）→ Three.js の Y 回転
    this.dummy.rotation.set(0, -p.heading, 0);
    this.dummy.scale.set(p.length, 1, p.width);
    this.dummy.updateMatrix();
    mesh.setMatrixAt(i, this.dummy.matrix);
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
