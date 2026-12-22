/**
 * ネオン看板・街灯の光（visual_update_daytime_tokyo_spec §10.3）
 *
 * 街灯の路面の光だまり・袖看板の発光面と真下の色の光だまり・屋上広告塔の表面を、加算合成の板として
 * マップ全体で 1 つのメッシュ（1 ドローコール）にまとめる。動的ポイントライトは使わない。
 * 強さは共有マテリアルの不透明度で、昼（0）は描かない。
 * 窓明かりのこぼれ光・店舗の 1 階の明かりは頂点属性 glowGroup で区別し、設定の倍率（共有 uniform）を頂点の色に掛ける（§10.11）。
 */

import * as THREE from 'three';
import type { ProceduralBuildingDescriptor } from '../domain/placement/proceduralStructures';
import { buildingShadowCasters } from '../domain/placement/projectedShadow';
import { planRooftop } from '../domain/placement/rooftopPlan';
import { type StreetLightPlacement, streetLightGlowQuads } from '../domain/placement/streetLights';
import type { MapProject } from '../domain/schema/mapSchema';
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
} from '../domain/vfx/nightLights';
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
    const s = f * f * (3 - 2 * f);
    return s * 0.65;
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

/** 区分（glowGroup）ごとの倍率を頂点の色に掛ける GLSL（加算時の白飛びを抑える） */
const GLOW_GAIN_GLSL =
  'vColor.rgb *= glowGroup < 0.5 ? 0.60 : (glowGroup < 1.5 ? 0.36 * uGlowGains.x : 0.42 * uGlowGains.y);';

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
  const out: GlowQuadWithUvs[] = [];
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

/** 光だまりのスロープ追従分割数 */
const POOL_DRAPE_DIVISIONS = 8;

/** 分割光だまり用の拡張 GlowQuad */
type GlowQuadWithUvs = GlowQuad & {
  uvs?: readonly [
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
  ];
};

/**
 * 水平な光だまりクワッドを地形起伏に沿った分割サブクワッド列へ展開する
 * @param q 元の光だまりクワッド
 * @param groundAt 地面高さ取得関数
 * @returns 分割後のクワッド配列
 */
function drapePoolQuad(q: GlowQuad, groundAt: (x: number, y: number) => number): GlowQuadWithUvs[] {
  const [c0, c1, c2, c3] = q.corners;
  const cx = (c0[0] + c2[0]) * 0.5;
  const cy = (c0[1] + c2[1]) * 0.5;
  const lift = Math.max(0.12, c0[2] - groundAt(cx, cy));
  const n = POOL_DRAPE_DIVISIONS;
  /**
   * 4隅の線形補間点を返す
   * @param u 横方向補間率 (0..1)
   * @param v 縦方向補間率 (0..1)
   * @returns [x, y, z]
   */
  const pt = (u: number, v: number): [number, number, number] => {
    const x = c0[0] + (c1[0] - c0[0]) * u + (c3[0] - c0[0]) * v;
    const y = c0[1] + (c1[1] - c0[1]) * u + (c3[1] - c0[1]) * v;
    return [x, y, groundAt(x, y) + lift];
  };
  const out: GlowQuadWithUvs[] = [];
  for (let iy = 0; iy < n; iy++) {
    for (let ix = 0; ix < n; ix++) {
      const u0 = ix / n;
      const u1 = (ix + 1) / n;
      const v0 = iy / n;
      const v1 = (iy + 1) / n;
      const q00 = pt(u0, v0);
      const q10 = pt(u1, v0);
      const q11 = pt(u1, v1);
      const q01 = pt(u0, v1);
      const subLift = computeSubQuadCrestLift(q00, q10, q11, q01, pt, u0, u1, v0, v1);
      if (subLift > 0) {
        q00[2] += subLift;
        q10[2] += subLift;
        q11[2] += subLift;
        q01[2] += subLift;
      }
      out.push({
        ...q,
        corners: [q00, q10, q11, q01],
        uvs: [
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1],
        ],
      });
    }
  }
  return out;
}

/**
 * サブクワッド内部の凸尾根による埋没を防ぐ持ち上げ量を算出する
 * @param q00 左下頂点
 * @param q10 右下頂点
 * @param q11 右上頂点
 * @param q01 左上頂点
 * @param pt 補間座標取得関数
 * @param u0 U始点
 * @param u1 U終点
 * @param v0 V始点
 * @param v1 V終点
 * @returns 持ち上げ量 (m)
 */
function computeSubQuadCrestLift(
  q00: [number, number, number],
  q10: [number, number, number],
  q11: [number, number, number],
  q01: [number, number, number],
  pt: (u: number, v: number) => [number, number, number],
  u0: number,
  u1: number,
  v0: number,
  v1: number,
): number {
  const um = (u0 + u1) * 0.5;
  const vm = (v0 + v1) * 0.5;
  const centerZ = pt(um, vm)[2];
  const diagMin = Math.min((q00[2] + q11[2]) * 0.5, (q10[2] + q01[2]) * 0.5);
  let subLift = Math.max(0, centerZ - diagMin);
  const edgeSamples: Array<[number, number, number]> = [
    [um, v0, (q00[2] + q10[2]) * 0.5],
    [u1, vm, (q10[2] + q11[2]) * 0.5],
    [um, v1, (q01[2] + q11[2]) * 0.5],
    [u0, vm, (q00[2] + q01[2]) * 0.5],
  ];
  for (const [eu, ev, eLineZ] of edgeSamples) {
    const diff = pt(eu, ev)[2] - eLineZ;
    if (diff > subLift) subLift = diff;
  }
  return subLift;
}

/**
 * 光る板の 1 頂点を書く
 * @param q 光る板（分割時は uvs を含む）
 * @param k 角
 * @param v 頂点の番号
 * @param pos 位置
 * @param col 色
 * @param uv UV
 * @param grp 区分
 */
function writeGlowVertex(
  q: GlowQuadWithUvs,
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
  const qUv = q.uvs ? q.uvs[k] : POOL_UV[k];
  uv[t] = q.pool ? qUv[0] : FACE_UV;
  uv[t + 1] = q.pool ? qUv[1] : FACE_UV;
}

/** 地面に沿わせた光だまりを 1 枚の板と見なす高さの誤差 [m] */
const POOL_PLANAR_TOLERANCE = 0.005;

/**
 * 4 隅の高さを双線形に補間する
 * @param z 4 隅の高さ（[0,0]・[1,0]・[1,1]・[0,1] の順）
 * @param u 横方向補間率 (0..1)
 * @param v 縦方向補間率 (0..1)
 * @returns 高さ
 */
function bilerpHeight(z: readonly [number, number, number, number], u: number, v: number): number {
  return z[0] * (1 - u) * (1 - v) + z[1] * u * (1 - v) + z[2] * u * v + z[3] * (1 - u) * v;
}

/**
 * 地面に沿わせた光だまりが 1 枚の平らな板と同じ面に収まるなら、その 1 枚を返す
 * （平地・一様な坂では分割しても形が変わらないため、頂点を 64 分の 1 にする）
 * @param q 元の光だまり
 * @param subs 地面に沿わせた分割板（drapePoolQuad の結果）
 * @returns 1 枚にまとめた板（起伏があれば null）
 */
function collapsePlanarPool(q: GlowQuad, subs: readonly GlowQuadWithUvs[]): GlowQuadWithUvs | null {
  const n = POOL_DRAPE_DIVISIONS;
  const corners = [
    subs[0].corners[0],
    subs[n - 1].corners[1],
    subs[n * n - 1].corners[2],
    subs[n * (n - 1)].corners[3],
  ];
  const z = [corners[0][2], corners[1][2], corners[2][2], corners[3][2]] as const;
  // 4 隅が同じ平面に無ければ、2 枚の三角形では分割板と同じ形にならない
  if (Math.abs(z[0] + z[2] - z[1] - z[3]) > POOL_PLANAR_TOLERANCE) return null;
  for (const sub of subs) {
    for (let k = 0; k < 4; k++) {
      const [u, v] = sub.uvs?.[k] ?? POOL_UV[k];
      if (Math.abs(sub.corners[k][2] - bilerpHeight(z, u, v)) > POOL_PLANAR_TOLERANCE) return null;
    }
  }
  return { ...q, corners: [corners[0], corners[1], corners[2], corners[3]] };
}

/**
 * 路面の光だまりを地面に沿わせる。起伏が無ければ 1 枚のまま、起伏があれば分割する。
 * @param quad 元の光る板
 * @param groundAt 地面の高さ
 * @returns 頂点を書き込む板
 */
function expandGlowQuad(quad: GlowQuad, groundAt?: (x: number, y: number) => number): readonly GlowQuadWithUvs[] {
  if (!groundAt || !quad.pool) return [quad];
  const subs = drapePoolQuad(quad, groundAt);
  const single = collapsePlanarPool(quad, subs);
  return single ? [single] : subs;
}

/**
 * 1 枚にまとめた板を残し、分割が要る光だまりは枚数だけを数える（分割板はチャンク全体分を同時に持たない）
 * @param quads 光る板
 * @param groundAt 地面高さ取得関数
 * @returns まとめた板（分割が要る光だまりは null）と、書き込む板の総数
 */
function* planGlowQuads(
  quads: readonly GlowQuad[],
  groundAt?: (x: number, y: number) => number,
): Generator<void, { planned: Array<readonly GlowQuadWithUvs[] | null>; quadCount: number }, void> {
  const planned: Array<readonly GlowQuadWithUvs[] | null> = [];
  let quadCount = 0;
  for (const quad of quads) {
    const expanded = expandGlowQuad(quad, groundAt);
    quadCount += expanded.length;
    planned.push(expanded.length === 1 ? expanded : null);
    yield;
  }
  return { planned, quadCount };
}

/**
 * 光る板を 1 つのメッシュにする（Three.js の座標: ワールド Y → Z、高さ → Y）
 * @param quads 光る板
 * @param groundAt 地面高さ取得関数（指定時は路面の光だまりを地形に沿わせ、起伏がある所だけ分割する）
 * @returns メッシュ（板が無ければ null）
 */
function* writeNightGlowMesh(
  quads: readonly GlowQuad[],
  groundAt?: (x: number, y: number) => number,
): Generator<void, THREE.Mesh, void> {
  const { planned, quadCount } = yield* planGlowQuads(quads, groundAt);
  const pos = new Float32Array(quadCount * 18);
  const col = new Float32Array(quadCount * 18);
  const uv = new Float32Array(quadCount * 12);
  const grp = new Float32Array(quadCount * 6);
  let v = 0;
  for (let i = 0; i < quads.length; i++) {
    for (const q of planned[i] ?? expandGlowQuad(quads[i], groundAt)) {
      for (const k of QUAD_CORNERS) writeGlowVertex(q, k, v++, pos, col, uv, grp);
    }
    yield;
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
 * 通常のシーン構築で夜間照明メッシュを同期生成する
 * @param quads 光る板
 * @param groundAt 地面の高さ
 * @returns 発光メッシュ（板が無ければ null）
 */
export function buildNightGlowMesh(
  quads: readonly GlowQuad[],
  groundAt?: (x: number, y: number) => number,
): THREE.Mesh | null {
  if (quads.length === 0) return null;
  const writer = writeNightGlowMesh(quads, groundAt);
  let step = writer.next();
  while (!step.done) step = writer.next();
  return step.value;
}

/**
 * 光だまりの間で入力と描画に制御を返しながら、夜間照明メッシュを作る
 * @param quads 光る板
 * @param groundAt 地面の高さ
 * @param signal プレビュー移動や終了による中断通知
 * @returns 発光メッシュ（板が無いか中断時は null）
 */
export async function buildNightGlowMeshInSlices(
  quads: readonly GlowQuad[],
  groundAt: (x: number, y: number) => number,
  signal: AbortSignal,
): Promise<THREE.Mesh | null> {
  if (quads.length === 0 || signal.aborted) return null;
  const writer = writeNightGlowMesh(quads, groundAt);
  let sliceStart = performance.now();
  let step = writer.next();
  while (!step.done) {
    if (performance.now() - sliceStart >= 6) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      if (signal.aborted) return null;
      sliceStart = performance.now();
    }
    step = writer.next();
  }
  return step.value;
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
  const groundAt = args[2];
  const mesh = buildNightGlowMesh(collectNightGlowQuads(...args), groundAt);
  if (mesh) worldGroup.add(mesh);
  return mesh;
}
