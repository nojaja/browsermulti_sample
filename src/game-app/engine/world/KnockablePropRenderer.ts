/**
 * 車両で吹き飛ばせる配置物の描画（Phase 7 フィードバック）
 *
 * 種類ごとに 1 つの InstancedMesh（全部で 4 ドローコール）。行列は配置物が動いたとき（dirty）だけ書き直し、
 * 毎フレームの割り当ては無い。バリケードの幅・仮囲いの板の長さはインスタンスの拡大で合わせる。
 * スタンド看板の色はインスタンスカラーで付ける。
 */

import * as THREE from 'three';
import { STAND_SIGN_COLORS } from '../../../domain/placement/streetDressing';
import { KNOCKABLE_SHAPES, type KnockableKind, type KnockableProp } from '../../../domain/props/knockableProps';
import { createKnockableGeometry, getKnockableMaterial } from '../../../map/roads/ConstructionSiteMesh';

const KINDS: readonly KnockableKind[] = ['cone', 'barricade', 'standSign'];
const WHITE = new THREE.Color(1, 1, 1);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

/** 地面の高さ */
export type KnockableGroundFn = (x: number, y: number) => number;

/** 吹き飛ばせる配置物の描画 */
export class KnockablePropRenderer {
  readonly group = new THREE.Group();
  private props: readonly KnockableProp[];
  private readonly meshes = new Map<KnockableKind, THREE.InstancedMesh>();
  /** 配置物の番号 → その種類の InstancedMesh の中の番号 */
  private readonly slot: Int32Array;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly qTilt = new THREE.Quaternion();
  private readonly pos = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();
  private readonly color = new THREE.Color();

  /**
   * @param props 配置物（WorldState.knockables.props）
   * @param groundAt 地面の高さ
   */
  constructor(
    props: readonly KnockableProp[],
    private readonly groundAt: KnockableGroundFn,
  ) {
    this.group.name = 'knockableProps';
    this.props = props;
    this.slot = new Int32Array(props.length);
    const counts = new Map<KnockableKind, number>();
    for (const p of props) {
      const n = counts.get(p.kind) ?? 0;
      this.slot[p.index] = n;
      counts.set(p.kind, n + 1);
    }
    for (const kind of KINDS) this.createMesh(kind, counts.get(kind) ?? 0);
    for (const p of props) this.initInstance(p);
    this.update(props);
  }

  /**
   * 1 種類の InstancedMesh を作る
   * @param kind 種類
   * @param n 数（0 なら作らない）
   */
  private createMesh(kind: KnockableKind, n: number): void {
    if (n === 0) return;
    const mesh = new THREE.InstancedMesh(createKnockableGeometry(kind), getKnockableMaterial(), n);
    mesh.name = `knockable_${kind}`;
    // 飛んだ配置物が元の範囲の外へ出るので、まとめた境界球で隠さない
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.meshes.set(kind, mesh);
    this.group.add(mesh);
  }

  /**
   * 1 つの配置物の色を付け、行列の書き込みを予約する（スタンド看板だけ色を付ける）
   * @param p 配置物
   */
  private initInstance(p: KnockableProp): void {
    const mesh = this.meshes.get(p.kind);
    if (!mesh) return;
    const hex = p.kind === 'standSign' ? STAND_SIGN_COLORS[p.color] : undefined;
    mesh.setColorAt(this.slot[p.index], hex === undefined ? WHITE : this.color.setHex(hex));
    p.dirty = true;
  }

  /**
   * 動いた配置物の行列を書き直す（ワールドが作り直されて一覧が変わったら全部書き直す）
   * @param props 配置物
   */
  update(props: readonly KnockableProp[]): void {
    if (props !== this.props && props.length === this.props.length) {
      this.props = props;
      for (const p of props) p.dirty = true;
    }
    let changed = false;
    for (const p of this.props) {
      if (!p.dirty) continue;
      p.dirty = false;
      this.writeMatrix(p);
      changed = true;
    }
    if (!changed) return;
    for (const mesh of this.meshes.values()) mesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * 1 つの配置物の行列を書く（足元を軸に倒し、倒れた分だけ厚みの半分を持ち上げる）
   * @param p 配置物
   */
  private writeMatrix(p: KnockableProp): void {
    const mesh = this.meshes.get(p.kind);
    if (!mesh) return;
    const shape = KNOCKABLE_SHAPES[p.kind];
    // どの種類も向きの方向（前後）へ倒れる
    const thickness = p.length;
    const raise = (thickness / 2) * Math.sin(p.tilt);
    // ワールドの向き θ は Three.js の Y 軸まわりの -θ
    this.q.setFromAxisAngle(Y_AXIS, -p.heading);
    this.qTilt.setFromAxisAngle(Z_AXIS, -p.tilt);
    this.q.multiply(this.qTilt);
    this.pos.set(p.x, this.groundAt(p.x, p.y) + p.lift + raise, p.y);
    this.scale.set(p.length / shape.length, 1, p.width / shape.width);
    this.m.compose(this.pos, this.q, this.scale);
    mesh.setMatrixAt(this.slot[p.index], this.m);
  }

  /** ジオメトリを解放する（マテリアルは共有） */
  dispose(): void {
    for (const mesh of this.meshes.values()) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.meshes.clear();
    this.group.clear();
  }
}
