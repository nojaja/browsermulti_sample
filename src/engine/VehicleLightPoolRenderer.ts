/**
 * ヘッドライト・テールランプの路面照射（visual_update_daytime_tokyo_spec §10.4）
 *
 * 車両ごとに前方の扇形（長さ 12m）と後方の赤い楕円の加算合成の板を路面に置く。
 * 車両ごとのメッシュは作らず、全車両で 2 つのインスタンス描画（2 ドローコール）にまとめる。
 * 夕方・夜だけ描き、昼（強さ 0）は描かない。路面シェーダでの車両ループは行わない。毎フレームの更新は割り当てなし。
 */

import * as THREE from 'three';
import {
  headlightPoolPose,
  type LightPoolPose,
  type LitVehicle,
  tailPoolPose,
  VEHICLE_LIGHT_RANGE,
} from '../../domain/vfx/nightLights';
import { createFalloffTexture } from '../map/FalloffTexture';

/** 照射を置く車両 */
export interface LightPoolVehicle {
  x: number;
  y: number;
  z: number;
  angle: number;
  readonly isAlive: boolean;
  readonly spec: { lengthMeters: number };
}

/** 路面から浮かせる高さ [m] */
const POOL_LIFT = 0.08;
/** 板の色・最大の不透明度 */
const HEAD_COLOR = 0xfff0c8;
const TAIL_COLOR = 0xff2a14;
const HEAD_OPACITY = 0.5;
const TAIL_OPACITY = 0.55;
/**
 * 前方の扇形（車体側 u = 0 が明るく、先へ行くほど広がって暗くなる）
 * @param u 長さ方向
 * @param v 幅方向
 * @returns 明るさ
 */
function fanFalloff(u: number, v: number): number {
  const half = 0.12 + 0.88 * u;
  const across = Math.max(0, 1 - Math.abs(v * 2 - 1) / half);
  return across * across * (1 - u) ** 1.3;
}

/**
 * 後方の楕円（中心が明るい）
 * @param u 長さ方向
 * @param v 幅方向
 * @returns 明るさ
 */
function tailFalloff(u: number, v: number): number {
  const f = Math.max(0, 1 - Math.hypot(u * 2 - 1, v * 2 - 1));
  return f * f;
}

/**
 * 板のインスタンス描画を作る（XZ 平面。ローカル +X が長さ方向）
 * @param tex 減衰のテクスチャ
 * @param color 色
 * @param capacity 上限
 * @param name 名前
 * @returns インスタンス描画
 */
function makePoolMesh(tex: THREE.Texture, color: number, capacity: number, name: string): THREE.InstancedMesh {
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, capacity);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.name = name;
  return mesh;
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

  /**
   * @param capacity 同時に照らす車両の上限
   */
  constructor(capacity = 96) {
    this.capacity = capacity;
    this.headMesh = makePoolMesh(createFalloffTexture(fanFalloff), HEAD_COLOR, capacity, 'headlightPools');
    this.tailMesh = makePoolMesh(createFalloffTexture(tailFalloff), TAIL_COLOR, capacity, 'tailLightPools');
    this.group.add(this.headMesh, this.tailMesh);
    this.group.visible = false;
  }

  /**
   * 1 フレーム分の照射を置く
   * @param vehicles 車両
   * @param strength 灯りの強さ（0 = 昼で描かない）
   * @param camX 注視点 X
   * @param camY 注視点 Y
   */
  update(vehicles: Iterable<LightPoolVehicle>, strength: number, camX: number, camY: number): void {
    this.group.visible = strength > 0.001;
    if (!this.group.visible) return;
    (this.headMesh.material as THREE.MeshBasicMaterial).opacity = HEAD_OPACITY * strength;
    (this.tailMesh.material as THREE.MeshBasicMaterial).opacity = TAIL_OPACITY * strength;
    const rangeSq = VEHICLE_LIGHT_RANGE * VEHICLE_LIGHT_RANGE;
    let n = 0;
    for (const v of vehicles) {
      if (n >= this.capacity) break;
      if (!v.isAlive || (v.x - camX) ** 2 + (v.y - camY) ** 2 > rangeSq) continue;
      const lit = this.lit;
      lit.x = v.x;
      lit.y = v.y;
      lit.angle = v.angle;
      lit.length = v.spec.lengthMeters;
      this.write(this.headMesh, n, headlightPoolPose(lit, this.pose), v.z);
      this.write(this.tailMesh, n, tailPoolPose(lit, this.pose), v.z);
      n++;
    }
    for (const m of [this.headMesh, this.tailMesh]) {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
    }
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
