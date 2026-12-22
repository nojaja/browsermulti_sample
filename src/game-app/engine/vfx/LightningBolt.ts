import * as THREE from 'three';
import { RENDER_LAYERS } from '../../../shared/LightingShadowSystem';

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

/**
 * 電撃アーク頂点生成
 *
 * 仕様 4.2節に基づき、ミッドポイント変位法で ElectroGun のプロシージャル電撃アークを生成する。
 * 毎フレームの GC 負荷を抑えつつ有機的な稲妻の揺らぎを表現するため。
 * @param start 始点ワールド座標
 * @param end 終点ワールド座標
 * @param segments 分割セグメント数
 * @param jitterAmp 横方向ジッター振幅（メートル）
 * @param outPoints 結果を書き込む事前確保済み頂点バッファ
 */
export function buildLightningBolt(
  start: Vec3Like,
  end: Vec3Like,
  segments = 8,
  jitterAmp = 0.28,
  outPoints: Vec3Like[],
): void {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const envelope = Math.sin(t * Math.PI);
    const offset = i === 0 || i === segments ? 0 : (Math.random() * 2 - 1) * jitterAmp * envelope;
    outPoints[i].x = start.x + dx * t + nx * offset;
    outPoints[i].y = start.y + dy * t + ny * offset;
    outPoints[i].z = start.z + (end.z - start.z) * t + 0.25;
  }
}

const LIGHTNING_SEGMENTS = 8;
const LIGHTNING_VERTS = LIGHTNING_SEGMENTS + 1;

export interface LightningArc {
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
}

interface LightningArcSlot {
  geo: THREE.BufferGeometry;
  posArr: Float32Array;
  posAttr: THREE.BufferAttribute;
  cyanLine: THREE.Line;
  whiteLine: THREE.Line;
}

/**
 * 仕様 4.2節: 15〜20Hz 間引き更新・2重リボン描画の ElectroGun レンダラ（バッファ再利用・ゼロGC）
 */
export class LightningRenderer {
  readonly group = new THREE.Group();
  private refreshAccum = 0;
  private readonly refreshInterval = 0.05; // 20Hz
  private readonly slots: LightningArcSlot[] = [];
  private readonly cyanMat: THREE.LineBasicMaterial;
  private readonly whiteMat: THREE.LineBasicMaterial;
  private activeSlotCount = 0;
  private readonly startBuf: Vec3Like = { x: 0, y: 0, z: 0 };
  private readonly endBuf: Vec3Like = { x: 0, y: 0, z: 0 };
  private readonly pointsBuffer: Vec3Like[] = Array.from({ length: LIGHTNING_VERTS }, () => ({ x: 0, y: 0, z: 0 }));

  /**
   * 共有マテリアルを初期化してプール利用に備える
   */
  constructor() {
    this.cyanMat = new THREE.LineBasicMaterial({
      color: 0x00ccff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.whiteMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }

  /**
   * 電撃アーク用スロットをプールから取得または拡張する
   * @param index スロットインデックス
   * @returns 電撃アークスロット
   */
  private ensureSlot(index: number): LightningArcSlot {
    // 不足数ぶんだけ回す（追加処理が欠けても回数が決まっているので無限ループにならない）
    for (let i = this.slots.length; i <= index; i++) this.slots.push(this.createSlot());
    return this.slots[index];
  }

  /**
   * 非表示の電撃アークスロット（シアン外周線＋白芯線で頂点バッファを共有）を作り、グループへ追加する
   * @returns 作成したスロット
   */
  private createSlot(): LightningArcSlot {
    const posArr = new Float32Array(LIGHTNING_VERTS * 3);
    const posAttr = new THREE.BufferAttribute(posArr, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', posAttr);

    const cyanLine = new THREE.Line(geo, this.cyanMat);
    cyanLine.renderOrder = RENDER_LAYERS.VFX.renderOrder;
    cyanLine.frustumCulled = false;
    cyanLine.visible = false;

    const whiteLine = new THREE.Line(geo, this.whiteMat);
    whiteLine.renderOrder = RENDER_LAYERS.VFX.renderOrder + 1;
    whiteLine.frustumCulled = false;
    whiteLine.visible = false;

    this.group.add(cyanLine, whiteLine);
    return { geo, posArr, posAttr, cyanLine, whiteLine };
  }

  /**
   * 単一電撃アークスロットの頂点座標を更新して表示状態にする
   * @param idx スロットインデックス
   * @param arc 電撃アーク座標
   */
  private updateArcSlot(idx: number, arc: LightningArc): void {
    this.startBuf.x = arc.startX;
    this.startBuf.y = arc.startY;
    this.startBuf.z = arc.startZ;
    this.endBuf.x = arc.endX;
    this.endBuf.y = arc.endY;
    this.endBuf.z = arc.endZ;
    buildLightningBolt(this.startBuf, this.endBuf, LIGHTNING_SEGMENTS, 0.28, this.pointsBuffer);

    const slot = this.ensureSlot(idx);
    for (let i = 0; i < LIGHTNING_VERTS; i++) {
      const p = this.pointsBuffer[i];
      slot.posArr[i * 3] = p.x;
      slot.posArr[i * 3 + 1] = RENDER_LAYERS.VFX.yOffset + p.z;
      slot.posArr[i * 3 + 2] = p.y;
    }
    slot.posAttr.needsUpdate = true;
    slot.cyanLine.visible = true;
    slot.whiteLine.visible = true;
  }

  /**
   * 余剰スロットを非表示にする
   * @param fromIdx 非表示開始インデックス
   */
  private hideSlotsFrom(fromIdx: number): void {
    for (let i = fromIdx; i < this.activeSlotCount; i++) {
      this.slots[i].cyanLine.visible = false;
      this.slots[i].whiteLine.visible = false;
    }
  }

  /**
   * 電撃アーク同期描画
   *
   * アクティブな電撃アーク配列を 20Hz で間引き更新し、2重リボン線分としてシーンに反映する。
   * 事前確保スロットと共有マテリアルを再利用し、高頻度なオブジェクト生成とリークを排除する。
   * @param arcs 描画対象の電撃アーク座標リスト
   * @param dt 経過時間（秒）
   */
  sync(arcs: LightningArc[], dt: number): void {
    this.refreshAccum += dt;
    if (arcs.length === 0) {
      this.hideSlotsFrom(0);
      this.activeSlotCount = 0;
      return;
    }

    if (this.refreshAccum < this.refreshInterval && this.activeSlotCount > 0) {
      return;
    }
    this.refreshAccum = 0;

    for (let idx = 0; idx < arcs.length; idx++) {
      this.updateArcSlot(idx, arcs[idx]);
    }
    this.hideSlotsFrom(arcs.length);
    this.activeSlotCount = arcs.length;
  }

  /**
   * 使用中のジオメトリとマテリアルを解放する
   */
  dispose(): void {
    for (const slot of this.slots) {
      slot.geo.dispose();
    }
    this.cyanMat.dispose();
    this.whiteMat.dispose();
  }
}
