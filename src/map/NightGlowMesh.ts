/**
 * ネオン看板・街灯の光（visual_update_daytime_tokyo_spec §10.3）
 *
 * 街灯の路面の光だまり・袖看板の発光面と真下の色の光だまり・屋上広告塔の表面を、加算合成の板として
 * マップ全体で 1 つのメッシュ（1 ドローコール）にまとめる。動的ポイントライトは使わない。
 * 強さは共有マテリアルの不透明度で、昼（0）は描かない。
 * 窓明かりのこぼれ光・店舗の 1 階の明かりは頂点属性 glowGroup で区別し、設定の倍率（共有 uniform）を頂点の色に掛ける（§10.11）。
 */

import * as THREE from 'three';
import type { ProceduralBuildingDescriptor } from '../../domain/placement/proceduralStructures';
import { buildingShadowCasters } from '../../domain/placement/projectedShadow';
import { planRooftop } from '../../domain/placement/rooftopPlan';
import { type StreetLightPlacement, streetLightGlowQuads } from '../../domain/placement/streetLights';
import type { MapProject } from '../../domain/schema/mapSchema';
import {
  awningShopLight,
  billboardGlowQuad,
  entranceShopLight,
  type GlowQuad,
  lampPool,
  type ShopAwning,
  type ShopEntrance,
  signGlowQuads,
  windowSpillPools,
} from '../../domain/vfx/nightLights';
import { createFalloffTexture } from './FalloffTexture';
import { chainShaderInjection } from './ShaderChain';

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

/** 設定の倍率（x = こぼれ光、y = 1 階の明かり。§10.11） */
const glowUniforms = { uGlowGains: { value: new THREE.Vector2(1, 1) } };

/**
 * 共有 uniform（設定の倍率）
 * @returns uniform
 */
export function getNightGlowUniforms(): typeof glowUniforms {
  return glowUniforms;
}

/**
 * 設定の倍率（スライダーを動かしても作り直さない）
 * @param spill 窓明かりのこぼれ光
 * @param shop 店舗の 1 階の明かり
 */
export function setNightGlowGains(spill: number, shop: number): void {
  glowUniforms.uGlowGains.value.set(spill, shop);
}

/** 区分（glowGroup）ごとの倍率を頂点の色に掛ける GLSL（0 = ネオン・街灯は 1） */
const GLOW_GAIN_GLSL = 'vColor.rgb *= glowGroup < 0.5 ? 1.0 : (glowGroup < 1.5 ? uGlowGains.x : uGlowGains.y);';

/**
 * 設定の倍率を差し込む
 * @param shader コンパイル前のシェーダ
 */
function injectGlowGains(shader: THREE.WebGLProgramParametersWithUniforms): void {
  shader.uniforms.uGlowGains = glowUniforms.uGlowGains;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float glowGroup;\nuniform vec2 uGlowGains;')
    .replace('#include <color_vertex>', `#include <color_vertex>\n${GLOW_GAIN_GLSL}`);
}

/**
 * 共有マテリアル（加算合成・深度を書かない・霧を掛けない。加算に霧の色を足さないため）
 * @returns マテリアル
 */
export function getNightGlowMaterial(): THREE.MeshBasicMaterial {
  if (material) return material;
  material = new THREE.MeshBasicMaterial({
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
  chainShaderInjection(material, 'nightGlowGains', 'nightGlowGains', injectGlowGains);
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

/** 光る板の追加の指定 */
export interface NightGlowExtra {
  /** 道路沿いの街灯（§10.8） */
  streetLights?: readonly StreetLightPlacement[];
  /** 窓明かりのこぼれ光（§10.10） */
  windowSpill?: boolean;
  /** 店舗の 1 階の明かり（§10.11。通り沿いの日除けと入口。日除けを描くなら日除けの下、描かないなら入口の前） */
  shopFront?: {
    awnings: readonly ShopAwning[];
    entrances: readonly ShopEntrance[];
    underAwnings: boolean;
  };
}

/**
 * マップの光る板を集める
 * @param project マップ（街灯の配置物）
 * @param buildings 建物（袖看板・屋上広告塔・こぼれ光）
 * @param groundAt 地面の高さ
 * @param biomeAt バイオームを引く関数（屋上設備を描かないなら null = 広告塔なし）
 * @param extra 道路沿いの街灯・こぼれ光・1 階の明かり
 * @returns 光る板
 */
export function collectNightGlowQuads(
  project: MapProject,
  buildings: readonly ProceduralBuildingDescriptor[],
  groundAt: (x: number, y: number) => number,
  biomeAt: ((x: number, y: number) => string) | null,
  extra: NightGlowExtra = {},
): GlowQuad[] {
  const out: GlowQuad[] = [];
  for (const o of project.objects ?? []) {
    if (o.kind === 'lamp')
      out.push(lampPool({ x: o.x, y: o.y, z: o.z ?? 0, rotationRad: o.rotationRad ?? 0 }, groundAt));
  }
  for (const l of extra.streetLights ?? []) out.push(...streetLightGlowQuads(l, groundAt));
  for (const b of buildings) pushBuildingGlows(b, groundAt, biomeAt, extra, out);
  if (extra.shopFront) pushShopFront(extra.shopFront, groundAt, out);
  return out;
}

/** 入口の前の地面を引く、壁からの距離 [m] */
const ENTRANCE_GROUND_PROBE = 1;

/**
 * 店舗の 1 階の明かりを加える（日除けの下、または入口の前の壁に沿った四角形）
 * @param front 日除けと入口
 * @param groundAt 地面の高さ
 * @param out 出力先
 */
function pushShopFront(
  front: NonNullable<NightGlowExtra['shopFront']>,
  groundAt: (x: number, y: number) => number,
  out: GlowQuad[],
): void {
  if (front.underAwnings) {
    for (const a of front.awnings) out.push(...awningShopLight(a));
    return;
  }
  for (const e of front.entrances) {
    const gx = e.x + Math.cos(e.angle) * ENTRANCE_GROUND_PROBE;
    const gy = e.y + Math.sin(e.angle) * ENTRANCE_GROUND_PROBE;
    out.push(...entranceShopLight(e, groundAt(gx, gy)));
  }
}

/**
 * 建物 1 棟の光る板（袖看板・屋上広告塔・こぼれ光）を加える
 * @param b 建物
 * @param groundAt 地面の高さ
 * @param biomeAt バイオームを引く関数（null = 広告塔なし）
 * @param extra こぼれ光の指定
 * @param out 出力先
 */
function pushBuildingGlows(
  b: ProceduralBuildingDescriptor,
  groundAt: (x: number, y: number) => number,
  biomeAt: ((x: number, y: number) => string) | null,
  extra: NightGlowExtra,
  out: GlowQuad[],
): void {
  for (const s of b.projectingSigns ?? []) out.push(...signGlowQuads(s, groundAt));
  if (biomeAt) pushBillboardGlows(b, biomeAt, out);
  if (extra.windowSpill) pushWindowSpill(b, groundAt, out);
}

/**
 * 建物の足元のこぼれ光を加える（地面から立つ影を落とす物体の足元ごと）
 * @param b 建物
 * @param groundAt 地面の高さ
 * @param out 出力先
 */
function pushWindowSpill(
  b: ProceduralBuildingDescriptor,
  groundAt: (x: number, y: number) => number,
  out: GlowQuad[],
): void {
  for (const c of buildingShadowCasters(b)) {
    if ((c.baseHeight ?? 0) > 0) continue;
    out.push(...windowSpillPools(c.polygon, groundAt));
  }
}

/** 区分ごとの頂点属性の値 */
const GLOW_GROUP_VALUE = { spill: 1, shop: 2 } as const;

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

/** 板の 2 三角形の角の順 */
const QUAD_CORNERS = [0, 1, 2, 0, 2, 3] as const;

/**
 * 光る板の 1 頂点を書く
 * @param q 光る板
 * @param k 角
 * @param v 頂点の番号
 * @param pos 位置
 * @param col 色
 * @param uv UV
 * @param grp 区分
 */
function writeGlowVertex(
  q: GlowQuad,
  k: number,
  v: number,
  pos: Float32Array,
  col: Float32Array,
  uv: Float32Array,
  grp: Float32Array,
): void {
  grp[v] = q.group ? GLOW_GROUP_VALUE[q.group] : 0;
  const c = q.corners[k];
  const scale = q.cornerScale ? q.cornerScale[k] : 1;
  const p = v * 3;
  pos[p] = c[0];
  pos[p + 1] = c[2];
  pos[p + 2] = c[1];
  col[p] = q.rgb[0] * scale;
  col[p + 1] = q.rgb[1] * scale;
  col[p + 2] = q.rgb[2] * scale;
  const t = v * 2;
  uv[t] = q.pool ? POOL_UV[k][0] : FACE_UV;
  uv[t + 1] = q.pool ? POOL_UV[k][1] : FACE_UV;
}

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
  const grp = new Float32Array(quads.length * 6);
  let v = 0;
  for (const q of quads) {
    for (const k of QUAD_CORNERS) writeGlowVertex(q, k, v++, pos, col, uv, grp);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('glowGroup', new THREE.BufferAttribute(grp, 1));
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
 * @param args collectNightGlowQuads の引数（マップ・建物・地面の高さ・バイオーム・道路沿いの街灯・こぼれ光・1 階の明かり）
 * @returns 加えたメッシュ（板が無ければ null）
 */
export function addNightGlow(
  worldGroup: THREE.Group,
  ...args: Parameters<typeof collectNightGlowQuads>
): THREE.Mesh | null {
  const mesh = buildNightGlowMesh(collectNightGlowQuads(...args));
  if (mesh) worldGroup.add(mesh);
  return mesh;
}
