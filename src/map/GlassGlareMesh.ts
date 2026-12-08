import * as THREE from 'three';
import { type GlassGlareQuad, planGlassGlare } from '../../domain/placement/glassGlare';
import type { ProceduralBuildingDescriptor } from '../../domain/placement/proceduralStructures';
import { SHADOW_GROUND_OFFSET } from '../../domain/placement/projectedShadow';
import type { GroundHeightFn } from './WorldShadowBuilder';

/**
 * 窓ガラスの照り返しの描画（visual_update_daytime_tokyo_spec §7.3）
 *
 * 建物ごとの平行四辺形（planGlassGlare）をチャンクごとに 1 メッシュへ結合し、路面へ加算合成で貼る。
 * 昼だけ表示する（共有マテリアルの visible を時間帯で切り替えるため、メッシュを辿らない）。
 */

/** 照り返しの色（暖かい白） */
const GLARE_COLOR = 0xffe8c2;
/** 照り返しを貼る地面からの高さ [m]（影より上） */
const GLARE_GROUND_OFFSET = SHADOW_GROUND_OFFSET + 0.02;
/** 照り返しの描画順（影の後） */
export const GLARE_RENDER_ORDER = 3;

let sharedGlareMaterial: THREE.MeshBasicMaterial | null = null;

/**
 * 照り返しの共有マテリアル（加算合成。頂点カラーの A が不透明度）
 * @returns マテリアル
 */
export function getGlassGlareMaterial(): THREE.MeshBasicMaterial {
  sharedGlareMaterial ??= new THREE.MeshBasicMaterial({
    color: GLARE_COLOR,
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  });
  return sharedGlareMaterial;
}

/**
 * 時間帯に合わせて照り返しを表示する（昼だけ）
 * @param tod 時間帯
 */
export function setGlassGlareTimeOfDay(tod: string): void {
  setGlassGlareStrength(tod === 'noon' ? 1 : 0);
}

/**
 * 照り返しの強さ（時間帯の補間で昼の割合を渡す。visual_update_daytime_tokyo_spec §10.1）
 * @param strength 強さ（0〜1。0 なら描かない）
 */
export function setGlassGlareStrength(strength: number): void {
  const mat = getGlassGlareMaterial();
  mat.opacity = strength;
  mat.visible = strength > 0.001;
}

/** 平行四辺形 1 枚を 2 つの三角形にする隅の順 */
const QUAD_TRIANGLE_CORNERS = [0, 1, 2, 0, 2, 3] as const;

/**
 * 平行四辺形 1 枚の頂点を積む（壁側の隅 0・1 から遠い側の隅 2・3 へ薄くする）
 * @param q 平行四辺形
 * @param groundAt 地面の高さ
 * @param pos 位置の出力先
 * @param col RGBA 頂点カラーの出力先
 */
function pushGlareQuad(q: GlassGlareQuad, groundAt: GroundHeightFn, pos: number[], col: number[]): void {
  for (const k of QUAD_TRIANGLE_CORNERS) {
    const [x, y] = q.corners[k];
    pos.push(x, groundAt(x, y) + GLARE_GROUND_OFFSET, y);
    col.push(1, 1, 1, k < 2 ? q.opacity : q.farOpacity);
  }
}

/**
 * チャンク内の建物の照り返しを 1 メッシュへ結合する
 * @param buildings チャンク内の建物
 * @param groundAt 地面の高さ
 * @returns 照り返しのメッシュ（対象の壁が無ければ null）
 */
export function buildGlassGlareMesh(
  buildings: ReadonlyArray<ProceduralBuildingDescriptor>,
  groundAt: GroundHeightFn,
): THREE.Mesh | null {
  const pos: number[] = [];
  const col: number[] = [];
  for (const b of buildings) {
    for (const q of planGlassGlare(b)) pushGlareQuad(q, groundAt, pos, col);
  }
  if (pos.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 4));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, getGlassGlareMaterial());
  mesh.name = 'glassGlare';
  mesh.renderOrder = GLARE_RENDER_ORDER;
  mesh.userData.noOcclusion = true;
  return mesh;
}
