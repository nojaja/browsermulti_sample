import * as THREE from 'three';
import { RENDER_LAYERS } from '../../../shared/LightingShadowSystem';
import { type GroundHeightFn, groundTiltQuaternion, sampleGroundSlope } from './groundSlope';

export type SkidSize = 'small' | 'medium' | 'big' | 'huge';

const SKID_SIZE_SCALES: Record<SkidSize, { sx: number; sy: number }> = {
  small: { sx: 0.75, sy: 0.72 },
  medium: { sx: 1.0, sy: 1.0 },
  big: { sx: 1.3, sy: 1.35 },
  huge: { sx: 1.65, sy: 1.75 },
};

/** 倍率 1 のデカールの長さと幅 [m] */
const DECAL_LENGTH = 1.15;
const DECAL_WIDTH = 0.32;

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
  private groundAt: GroundHeightFn | null = null;
  private readonly tilt = new THREE.Quaternion();

  /**
   * デカールプール初期化
   *
   * 固定長の InstancedMesh を生成し、全インスタンスを非表示スケールで初期化する。
   * 路面デカールの動的生成による GC やドローコール増加を防ぐため。
   * @param maxDecals リングバッファの最大デカール保持数
   */
  constructor(private maxDecals = 2048) {
    const geo = new THREE.PlaneGeometry(DECAL_LENGTH, DECAL_WIDTH);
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

  /**
   * 接地面の高さの参照元を設定する（設定すると痕を坂の傾きに沿わせる）
   * @param fn 接地面の高さ
   */
  setGroundHeightSource(fn: GroundHeightFn): void {
    this.groundAt = fn;
  }

  /**
   * 黒タイヤ痕追加
   *
   * 指定位置・角度に通常タイヤのスリップ痕デカールを配置する。
   * 急ブレーキやドリフト走行の視覚的フィードバックを路面に残すため。
   * @param x ワールド X 座標
   * @param y ワールド Y 座標
   * @param angle 進行角度（ラジアン）
   * @param size タイヤ痕サイズ区分
   */
  addSkidMark(x: number, y: number, angle: number, size: SkidSize = 'medium'): void {
    const s = SKID_SIZE_SCALES[size];
    this.putDecal(x, y, angle, s.sx, s.sy, 0x05070a);
  }

  /**
   * 泥タイヤ痕追加
   *
   * 公園や未舗装路での走行時に茶色の泥スリップ痕デカールを配置する。
   * 路面材質の違いをタイヤ痕の色と幅で直感的に表現するため。
   * @param x ワールド X 座標
   * @param y ワールド Y 座標
   * @param angle 進行角度（ラジアン）
   * @param size タイヤ痕サイズ区分
   */
  addMudSkidMark(x: number, y: number, angle: number, size: SkidSize = 'medium'): void {
    const s = SKID_SIZE_SCALES[size];
    this.putDecal(x, y, angle, s.sx * 1.05, s.sy * 1.1, 0x78350f);
  }

  /**
   * 白タイヤ痕追加
   *
   * 高速ブレーキや特殊路面向けの白っぽいタイヤ痕デカールを配置する。
   * スキッド挙動のバリエーションを視覚的に区別するため。
   * @param x ワールド X 座標
   * @param y ワールド Y 座標
   * @param angle 進行角度（ラジアン）
   * @param size タイヤ痕サイズ区分
   */
  addWhiteSkidMark(x: number, y: number, angle: number, size: SkidSize = 'medium'): void {
    const s = SKID_SIZE_SCALES[size];
    this.putDecal(x, y, angle, s.sx * 0.9, s.sy * 0.9, 0xe2e8f0);
  }

  /**
   * 爆風焦げ跡追加
   *
   * 爆発地点に半径に応じた黒焦げデカールを配置する。
   * 戦闘や爆発の痕跡を街路に残し臨場感を高めるため。
   * @param x ワールド X 座標
   * @param y ワールド Y 座標
   * @param radius 爆発半径（メートル）
   * @param groundZ 接地面の高さ（メートル。車道・歩道の上面を含む）
   */
  addScorchMark(x: number, y: number, radius: number, groundZ = 0): void {
    this.putDecal(x, y, 0, radius * 1.4, radius * 4.5, 0x18181b, groundZ);
  }

  /**
   * 血痕デカール追加
   *
   * キャラクター被弾・撃破地点に赤色の血痕デカールを配置する。
   * 戦闘結果の視覚的フィードバックを路面に残すため。
   * @param x ワールド X 座標
   * @param y ワールド Y 座標
   * @param groundZ 接地面の高さ（メートル。車道・歩道の上面を含む）
   */
  addBloodPool(x: number, y: number, groundZ = 0): void {
    this.putDecal(x, y, (this.totalAdded * 0.7) % Math.PI, 0.9, 2.8, 0x991b1b, groundZ);
  }

  /**
   * デカールインスタンス書き込み
   *
   * リングバッファの現在カーソル位置にトランスフォームと色を設定してカーソルを進める。
   * すべてのデカール種別で共通のインスタンス更新処理を一元化するため。
   * @param x ワールド X 座標
   * @param y ワールド Y 座標
   * @param angle 回転角度（ラジアン）
   * @param sx X スケール倍率
   * @param sy Y スケール倍率
   * @param hex カラーコード（16進数）
   * @param groundZ 接地面の高さ（メートル）
   */
  private putDecal(x: number, y: number, angle: number, sx: number, sy: number, hex: number, groundZ = 0): void {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxDecals;
    this.totalAdded += 1;

    this.dummy.position.set(x, groundZ + RENDER_LAYERS.DECAL.yOffset, y);
    this.dummy.rotation.set(-Math.PI / 2, 0, -angle);
    if (this.groundAt) {
      const half = Math.max(0.5, Math.max(sx * DECAL_LENGTH, sy * DECAL_WIDTH) / 2);
      const slope = sampleGroundSlope(this.groundAt, x, y, half, groundZ);
      this.dummy.quaternion.premultiply(groundTiltQuaternion(slope, this.tilt));
    }
    this.dummy.scale.set(sx, sy, 1);
    this.dummy.updateMatrix();

    this.mesh.setMatrixAt(i, this.dummy.matrix);
    this.mesh.setColorAt(i, this.color.setHex(hex));
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
