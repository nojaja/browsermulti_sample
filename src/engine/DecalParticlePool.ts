import * as THREE from 'three';
import { RENDER_LAYERS } from './LightingShadowSystem';

export type SkidSize = 'small' | 'medium' | 'big' | 'huge';

const SKID_SIZE_SCALES: Record<SkidSize, { sx: number; sy: number }> = {
  small: { sx: 0.75, sy: 0.72 },
  medium: { sx: 1.0, sy: 1.0 },
  big: { sx: 1.3, sy: 1.35 },
  huge: { sx: 1.65, sy: 1.75 },
};

/**
 * 固定長リングバッファによる GC ゼロの路面デカールレンダラ（タイヤ痕・焦げ跡）
 * 仕様 3章: polygonOffset と depthWrite: false により Zファイティングを完全防止
 */
export class DecalParticlePool {
  readonly mesh: THREE.InstancedMesh;
  totalAdded = 0;
  private cursor = 0;
  private dummy = new THREE.Object3D();
  private color = new THREE.Color();

  constructor(private maxDecals = 2048) {
    const geo = new THREE.PlaneGeometry(1.15, 0.32);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      depthTest: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, maxDecals);
    this.mesh.renderOrder = RENDER_LAYERS.DECAL.renderOrder;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    // 初期状態はすべて非表示（スケール0）
    this.dummy.scale.set(0, 0, 0);
    this.dummy.updateMatrix();
    for (let i = 0; i < maxDecals; i++) {
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.color.setHex(0x05070a));
    }
  }

  addSkidMark(x: number, y: number, angle: number, size: SkidSize = 'medium'): void {
    const s = SKID_SIZE_SCALES[size];
    this.putDecal(x, y, angle, s.sx, s.sy, 0x05070a);
  }

  addMudSkidMark(x: number, y: number, angle: number, size: SkidSize = 'medium'): void {
    const s = SKID_SIZE_SCALES[size];
    this.putDecal(x, y, angle, s.sx * 1.05, s.sy * 1.1, 0x78350f);
  }

  addWhiteSkidMark(x: number, y: number, angle: number, size: SkidSize = 'medium'): void {
    const s = SKID_SIZE_SCALES[size];
    this.putDecal(x, y, angle, s.sx * 0.9, s.sy * 0.9, 0xe2e8f0);
  }

  addScorchMark(x: number, y: number, radius: number): void {
    this.putDecal(x, y, 0, radius * 1.4, radius * 4.5, 0x18181b);
  }

  addBloodPool(x: number, y: number): void {
    this.putDecal(x, y, (this.totalAdded * 0.7) % Math.PI, 0.9, 2.8, 0x991b1b);
  }

  private putDecal(x: number, y: number, angle: number, sx: number, sy: number, hex: number): void {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxDecals;
    this.totalAdded += 1;

    this.dummy.position.set(x, RENDER_LAYERS.DECAL.yOffset, y);
    this.dummy.rotation.set(-Math.PI / 2, 0, -angle);
    this.dummy.scale.set(sx, sy, 1);
    this.dummy.updateMatrix();

    this.mesh.setMatrixAt(i, this.dummy.matrix);
    this.mesh.setColorAt(i, this.color.setHex(hex));
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
