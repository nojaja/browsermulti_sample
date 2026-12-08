/**
 * ネオン看板・街灯の光（visual_update_daytime_tokyo_spec §10.3）
 *
 * 街灯の路面の光だまり・袖看板の発光面と真下の色の光だまり・屋上広告塔の表面を、加算合成の板として
 * マップ全体で 1 つのメッシュ（1 ドローコール）にまとめる。動的ポイントライトは使わない。
 * 強さは共有マテリアルの不透明度で、昼（0）は描かない。
 */

import * as THREE from 'three';
import type { ProceduralBuildingDescriptor } from '../../domain/placement/proceduralStructures';
import { planRooftop } from '../../domain/placement/rooftopPlan';
import type { MapProject } from '../../domain/schema/mapSchema';
import { billboardGlowQuad, type GlowQuad, lampPool, signGlowQuads } from '../../domain/vfx/nightLights';
import { createFalloffTexture } from './FalloffTexture';

let poolTexture: THREE.DataTexture | null = null;

/**
 * 光だまりのテクスチャ（中心 1 から縁 0 へ滑らかに消える）
 * @returns テクスチャ
 */
function getPoolTexture(): THREE.DataTexture {
  poolTexture ??= createFalloffTexture((u, v) => {
    const f = Math.max(0, 1 - Math.hypot(u * 2 - 1, v * 2 - 1));
    return f * f * (3 - 2 * f);
  });
  return poolTexture;
}

let material: THREE.MeshBasicMaterial | null = null;

/**
 * 共有マテリアル（加算合成・深度を書かない・霧を掛けない。加算に霧の色を足さないため）
 * @returns マテリアル
 */
export function getNightGlowMaterial(): THREE.MeshBasicMaterial {
  material ??= new THREE.MeshBasicMaterial({
    map: getPoolTexture(),
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    visible: false,
  });
  return material;
}

/**
 * 灯りの強さ（時間帯の補間から。昼 0 は描かない）
 * @param strength 0〜1
 */
export function setNightGlowStrength(strength: number): void {
  const mat = getNightGlowMaterial();
  mat.opacity = strength;
  mat.visible = strength > 0.001;
}

/**
 * マップの光る板を集める
 * @param project マップ（街灯の配置物）
 * @param buildings 建物（袖看板・屋上広告塔）
 * @param groundAt 地面の高さ
 * @param biomeAt バイオームを引く関数（屋上設備を描かないなら null = 広告塔なし）
 * @returns 光る板
 */
export function collectNightGlowQuads(
  project: MapProject,
  buildings: readonly ProceduralBuildingDescriptor[],
  groundAt: (x: number, y: number) => number,
  biomeAt: ((x: number, y: number) => string) | null,
): GlowQuad[] {
  const out: GlowQuad[] = [];
  for (const o of project.objects ?? []) {
    if (o.kind === 'lamp')
      out.push(lampPool({ x: o.x, y: o.y, z: o.z ?? 0, rotationRad: o.rotationRad ?? 0 }, groundAt));
  }
  for (const b of buildings) {
    for (const s of b.projectingSigns ?? []) out.push(...signGlowQuads(s, groundAt));
    if (biomeAt) pushBillboardGlows(b, biomeAt, out);
  }
  return out;
}

/**
 * 屋上広告塔の発光面を加える（広告塔は商業ビルにだけ置かれる）
 * @param b 建物
 * @param biomeAt バイオームを引く関数
 * @param out 出力先
 */
function pushBillboardGlows(
  b: ProceduralBuildingDescriptor,
  biomeAt: (x: number, y: number) => string,
  out: GlowQuad[],
): void {
  if (b.kind !== 'commercial_building') return;
  const plan = planRooftop(b, { biome: biomeAt(b.x, b.y) });
  for (const it of plan?.items ?? []) {
    if (it.kind === 'billboard') out.push(billboardGlowQuad(it));
  }
}

/** 発光面が引くテクスチャの位置（中心 = 1） */
const FACE_UV = 0.5;
/** 光だまりの 4 隅の UV */
const POOL_UV: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

/**
 * 光る板を 1 つのメッシュにする（Three.js の座標: ワールド Y → Z、高さ → Y）
 * @param quads 光る板
 * @returns メッシュ（板が無ければ null）
 */
export function buildNightGlowMesh(quads: readonly GlowQuad[]): THREE.Mesh | null {
  if (quads.length === 0) return null;
  const pos = new Float32Array(quads.length * 18);
  const col = new Float32Array(quads.length * 18);
  const uv = new Float32Array(quads.length * 12);
  let p = 0;
  let t = 0;
  for (const q of quads) {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const c = q.corners[k];
      pos[p] = c[0];
      pos[p + 1] = c[2];
      pos[p + 2] = c[1];
      col[p] = q.rgb[0];
      col[p + 1] = q.rgb[1];
      col[p + 2] = q.rgb[2];
      p += 3;
      uv[t] = q.pool ? POOL_UV[k][0] : FACE_UV;
      uv[t + 1] = q.pool ? POOL_UV[k][1] : FACE_UV;
      t += 2;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, getNightGlowMaterial());
  mesh.name = 'nightGlow';
  mesh.renderOrder = 6;
  mesh.userData.noOcclusion = true;
  return mesh;
}

/**
 * マップの光る板をワールドへ加える
 * @param worldGroup ワールド
 * @param project マップ
 * @param buildings 建物
 * @param groundAt 地面の高さ
 * @param biomeAt バイオームを引く関数（屋上設備を描かないなら null）
 * @returns 加えたメッシュ（板が無ければ null）
 */
export function addNightGlow(
  worldGroup: THREE.Group,
  project: MapProject,
  buildings: readonly ProceduralBuildingDescriptor[],
  groundAt: (x: number, y: number) => number,
  biomeAt: ((x: number, y: number) => string) | null,
): THREE.Mesh | null {
  const mesh = buildNightGlowMesh(collectNightGlowQuads(project, buildings, groundAt, biomeAt));
  if (mesh) worldGroup.add(mesh);
  return mesh;
}
