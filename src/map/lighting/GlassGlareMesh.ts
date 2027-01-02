import * as THREE from 'three';
import {
  GLARE_FULL_FACING,
  GLARE_MIN_FACING,
  type GlassGlareQuad,
  glassGlareCorners,
  planGlassGlare,
} from '../../domain/placement/glassGlare';
import type { ProceduralBuildingDescriptor } from '../../domain/placement/proceduralStructures';
import { FIXED_SHADOW_SUN, SHADOW_GROUND_OFFSET } from '../../domain/placement/projectedShadow';
import { MAX_SHADOW_LENGTH_PER_METER } from '../../domain/vfx/sunPath';
import { chainShaderInjection } from '../shaders/ShaderChain';
import { getSunShadowUniforms } from './SunShadow';
import type { GroundHeightFn } from './WorldShadowBuilder';

/**
 * 窓ガラスの照り返しの描画（visual_update_daytime_tokyo.md §7.3）
 *
 * 建物ごとの平行四辺形（planGlassGlare）をチャンクごとに 1 メッシュへ結合し、路面へ加算合成で貼る。
 * 昼だけ表示する（共有マテリアルの visible を時間帯で切り替えるため、メッシュを辿らない）。
 * 頂点は壁の上の点に置き、頂点シェーダで今の太陽の影の向きを壁で鏡映した向きへ、
 * 窓の帯の高さ × 今の影の長さだけずらす。太陽側の壁だけを光らせる（§10.6。式は glassGlareCorners・glassGlareFacing と同じ）。
 */

/** 照り返しの色（暖かい白） */
const GLARE_COLOR = 0xffe8c2;
/** 照り返しを貼る地面からの高さ [m]（影より上） */
const GLARE_GROUND_OFFSET = SHADOW_GROUND_OFFSET + 0.02;
/** 照り返しの描画順（影の後） */
export const GLARE_RENDER_ORDER = 3;

let sharedGlareMaterial: THREE.MeshBasicMaterial | null = null;

/** 頂点シェーダの宣言 */
const GLARE_VERTEX_HEADER = `attribute vec3 glare;
uniform vec2 uSunDir;
uniform float uSunLength;
uniform float uSunStrength;
varying float vGlareFacing;
`;
/** 頂点を今の太陽へずらす（glare.x = 窓の帯の高さ、glare.yz = 壁の外向き法線） */
const GLARE_VERTEX_SHIFT = `#include <begin_vertex>
vec2 glareR = reflect(uSunDir, glare.yz);
transformed.xz += glareR * glare.x * uSunLength;
vGlareFacing = smoothstep(${GLARE_MIN_FACING.toFixed(2)}, ${GLARE_FULL_FACING.toFixed(2)}, -dot(uSunDir, glare.yz)) * uSunStrength;
`;

/**
 * 照り返しのマテリアルへ、今の太陽へずらす差し込みを足す
 * @param mat マテリアル
 */
function attachGlareSun(mat: THREE.Material): void {
  chainShaderInjection(mat, 'glareSunAttached', 'glareSun', (shader) => {
    const u = getSunShadowUniforms();
    shader.uniforms.uSunDir = u.uSunDir;
    shader.uniforms.uSunLength = u.uSunLength;
    shader.uniforms.uSunStrength = u.uSunStrength;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${GLARE_VERTEX_HEADER}`)
      .replace('#include <begin_vertex>', GLARE_VERTEX_SHIFT);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlareFacing;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vGlareFacing;');
  });
}

/**
 * 照り返しの共有マテリアル（加算合成。頂点カラーの A が不透明度）
 * @returns マテリアル
 */
export function getGlassGlareMaterial(): THREE.MeshBasicMaterial {
  if (sharedGlareMaterial) return sharedGlareMaterial;
  sharedGlareMaterial = new THREE.MeshBasicMaterial({
    color: GLARE_COLOR,
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  });
  attachGlareSun(sharedGlareMaterial);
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
 * 照り返しの強さ（時間帯の補間で昼の割合を渡す。visual_update_daytime_tokyo.md §10.1）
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
 * 帯 1 枚の頂点を積む（壁側の隅 0・1 から遠い側の隅 2・3 へ薄くする）。
 * 位置は壁の上の点、高さは固定の太陽で落ちる位置の地面、属性 glare は (窓の帯の高さ, 外向き法線)
 * @param q 帯
 * @param groundAt 地面の高さ
 * @param out 出力先
 * @param out.pos 位置
 * @param out.col RGBA 頂点カラー
 * @param out.glare 窓の帯の高さと法線
 */
function pushGlareQuad(
  q: GlassGlareQuad,
  groundAt: GroundHeightFn,
  out: { pos: number[]; col: number[]; glare: number[] },
): void {
  const landed = glassGlareCorners(q, FIXED_SHADOW_SUN);
  for (const k of QUAD_TRIANGLE_CORNERS) {
    const w = q.wall[k === 0 || k === 3 ? 0 : 1];
    const [lx, ly] = landed[k];
    out.pos.push(w[0], groundAt(lx, ly) + GLARE_GROUND_OFFSET, w[1]);
    out.col.push(1, 1, 1, k < 2 ? q.opacity : q.farOpacity);
    out.glare.push(k < 2 ? q.z0 : q.z1, q.normal[0], q.normal[1]);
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
  const out = { pos: [] as number[], col: [] as number[], glare: [] as number[] };
  let maxZ = 0;
  for (const b of buildings) {
    for (const q of planGlassGlare(b)) {
      pushGlareQuad(q, groundAt, out);
      maxZ = Math.max(maxZ, q.z1);
    }
  }
  if (out.pos.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(out.pos), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(out.col), 4));
  geo.setAttribute('glare', new THREE.BufferAttribute(new Float32Array(out.glare), 3));
  geo.computeBoundingSphere();
  // 頂点は今の太陽で最大「窓の高さ × 影の長さの上限」だけ動く
  if (geo.boundingSphere) geo.boundingSphere.radius += maxZ * MAX_SHADOW_LENGTH_PER_METER;
  const mesh = new THREE.Mesh(geo, getGlassGlareMaterial());
  mesh.name = 'glassGlare';
  mesh.renderOrder = GLARE_RENDER_ORDER;
  mesh.userData.noOcclusion = true;
  return mesh;
}
