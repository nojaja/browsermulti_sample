/**
 * 警察ヘリのサーチライト（visual_update_daytime_tokyo.md §10.5）
 *
 * 手配度 4 以上で、夕方・夜だけ自機の周りを追う円形の光（地面への加算合成の円板 + 薄い光の柱）を出す。
 * ヘリ本体は描かない。2 枚のメッシュ（最大 2 ドローコール）で、毎フレームの更新は割り当てなし。
 */

import * as THREE from 'three';
import {
  isSearchlightActive,
  SEARCHLIGHT_BEAM_HEIGHT,
  SEARCHLIGHT_RADIUS,
  searchlightOffset,
} from '../../../domain/vfx/nightLights';
import { createFalloffTexture } from '../../../map/environment/FalloffTexture';

/** 円板を地面から浮かせる高さ [m] */
const DISC_LIFT = 0.1;
/** 円板・光の柱の色と不透明度 */
const LIGHT_COLOR = 0xe8f4ff;
const DISC_OPACITY = 0.55;
const BEAM_OPACITY = 0.12;
/** 光の柱の太さ（上端・下端の半径）[m] */
const BEAM_TOP_RADIUS = 1.2;
const BEAM_BOTTOM_RADIUS = 0.35;

/**
 * 円板の減衰（縁がはっきりした丸い光）
 * @param u 横
 * @param v 縦
 * @returns 明るさ
 */
function discFalloff(u: number, v: number): number {
  const r = Math.hypot(u * 2 - 1, v * 2 - 1);
  const edge = Math.min(1, Math.max(0, (1 - r) / 0.18));
  return edge * (0.75 + 0.25 * (1 - r));
}

/**
 * サーチライトの描画
 */
export class SearchlightRenderer {
  readonly group = new THREE.Group();
  readonly disc: THREE.Mesh;
  readonly beam: THREE.Mesh;
  private readonly offset = { x: 0, y: 0 };

  constructor() {
    const discGeo = new THREE.PlaneGeometry(1, 1);
    discGeo.rotateX(-Math.PI / 2);
    this.disc = new THREE.Mesh(
      discGeo,
      new THREE.MeshBasicMaterial({
        map: createFalloffTexture(discFalloff),
        color: LIGHT_COLOR,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    this.disc.scale.set(SEARCHLIGHT_RADIUS * 2, 1, SEARCHLIGHT_RADIUS * 2);
    this.disc.renderOrder = 6;
    const beamGeo = new THREE.CylinderGeometry(
      BEAM_TOP_RADIUS,
      BEAM_BOTTOM_RADIUS,
      SEARCHLIGHT_BEAM_HEIGHT,
      12,
      1,
      true,
    );
    this.beam = new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({
        color: LIGHT_COLOR,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
        forceSinglePass: true,
      }),
    );
    this.beam.renderOrder = 6;
    for (const m of [this.disc, this.beam]) m.frustumCulled = false;
    this.group.add(this.disc, this.beam);
    this.group.visible = false;
    this.group.name = 'policeSearchlight';
  }

  /**
   * 1 フレーム分の位置と強さを決める
   * @param timeSec 時刻 [s]（さまよう動き）
   * @param x 自機 X
   * @param y 自機 Y
   * @param groundZ 自機の足元の高さ
   * @param wantedLevel 手配度
   * @param strength 灯りの強さ（0 = 昼で出さない）
   */
  update(timeSec: number, x: number, y: number, groundZ: number, wantedLevel: number, strength: number): void {
    this.group.visible = isSearchlightActive(wantedLevel, strength);
    if (!this.group.visible) return;
    const o = searchlightOffset(timeSec, this.offset);
    const cx = x + o.x;
    const cy = y + o.y;
    this.disc.position.set(cx, groundZ + DISC_LIFT, cy);
    this.beam.position.set(cx, groundZ + DISC_LIFT + SEARCHLIGHT_BEAM_HEIGHT / 2, cy);
    (this.disc.material as THREE.MeshBasicMaterial).opacity = DISC_OPACITY * strength;
    (this.beam.material as THREE.MeshBasicMaterial).opacity = BEAM_OPACITY * strength;
  }

  /** 破棄 */
  dispose(): void {
    for (const m of [this.disc, this.beam]) {
      m.geometry.dispose();
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.map?.dispose();
      mat.dispose();
    }
  }
}
