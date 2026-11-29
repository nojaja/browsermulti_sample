import * as THREE from 'three';
import { RENDER_LAYERS } from './LightingShadowSystem';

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
  outPoints: Vec3Like[]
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

/**
 * 仕様 4.2節: 15〜20Hz 間引き更新・2重リボン描画の ElectroGun レンダラ
 */
export class LightningRenderer {
  readonly group = new THREE.Group();
  private refreshAccum = 0;
  private readonly refreshInterval = 0.05; // 20Hz
  private cachedLines: THREE.Line[] = [];
  private pointsBuffer: Vec3Like[] = Array.from({ length: 9 }, () => ({ x: 0, y: 0, z: 0 }));

  /**
   * 電撃アーク同期描画
   *
   * アクティブな電撃アーク配列を 20Hz で間引き更新し、2重リボン線分としてシーンに反映する。
   * 高頻度な頂点再生成による負荷を抑えながら視認性の高い電撃エフェクトを維持するため。
   * @param arcs 描画対象の電撃アーク座標リスト
   * @param dt 経過時間（秒）
   */
  sync(
    arcs: Array<{ startX: number; startY: number; startZ: number; endX: number; endY: number; endZ: number }>,
    dt: number
  ): void {
    this.refreshAccum += dt;
    if (arcs.length === 0) {
      if (this.cachedLines.length > 0) {
        for (const l of this.cachedLines) this.group.remove(l);
        this.cachedLines.length = 0;
      }
      return;
    }

    if (this.refreshAccum < this.refreshInterval && this.cachedLines.length > 0) {
      return;
    }
    this.refreshAccum = 0;

    for (const l of this.cachedLines) this.group.remove(l);
    this.cachedLines.length = 0;

    for (const arc of arcs) {
      buildLightningBolt(
        { x: arc.startX, y: arc.startY, z: arc.startZ },
        { x: arc.endX, y: arc.endY, z: arc.endZ },
        8,
        0.28,
        this.pointsBuffer
      );

      const verts = this.pointsBuffer.map(
        (p) => new THREE.Vector3(p.x, RENDER_LAYERS.VFX.yOffset + p.z, p.y)
      );
      const geo = new THREE.BufferGeometry().setFromPoints(verts);

      // 太いシアン発光コア + 細い純白芯線
      const cyanLine = new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({
          color: 0x00ccff,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      cyanLine.renderOrder = RENDER_LAYERS.VFX.renderOrder;

      const whiteLine = new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      whiteLine.renderOrder = RENDER_LAYERS.VFX.renderOrder + 1;

      this.group.add(cyanLine, whiteLine);
      this.cachedLines.push(cyanLine, whiteLine);
    }
  }
}
