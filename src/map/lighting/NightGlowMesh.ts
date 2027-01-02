/**
 * ネオン看板・街灯の光（visual_update_daytime_tokyo.md §10.3）
 *
 * 街灯の路面の光だまり・袖看板の発光面と真下の色の光だまり・屋上広告塔の表面を、加算合成の板として
 * マップ全体で 1 つのメッシュ（1 ドローコール）にまとめる。動的ポイントライトは使わない。
 * 強さは共有マテリアルの不透明度で、昼（0）は描かない。
 * 窓明かりのこぼれ光・店舗の 1 階の明かりは頂点属性 glowGroup で区別し、設定の倍率（共有 uniform）を頂点の色に掛ける（§10.11）。
 */

import * as THREE from 'three';
import type { ProceduralBuildingDescriptor } from '../../domain/placement/proceduralStructures';
import { buildingShadowCasters } from '../../domain/placement/projectedShadow';
import { type StreetLightPlacement, streetLightGlowQuads } from '../../domain/placement/streetLights';
import { planSubwayEntrances, subwayEntranceGlow } from '../../domain/placement/subwayEntrances';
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
import { sharedRooftopPlan } from '../buildings/RooftopPlans';
import { createFalloffTexture } from '../environment/FalloffTexture';
import { chainShaderInjection } from '../shaders/ShaderChain';

let poolTexture: THREE.DataTexture | null = null;

/**
 * 光だまりのテクスチャ（中心 1 から縁 0 へ滑らかに消える）
 * @returns テクスチャ
 */
export function getPoolTexture(): THREE.DataTexture {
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
    forceSinglePass: true,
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
  out.push(...planSubwayEntrances(project, groundAt).map((e) => subwayEntranceGlow(e, groundAt)));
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
  for (const s of b.projectingSigns ?? []) out.push(...signGlowQuads(s, groundAt, b.neonSigns));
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
  const plan = sharedRooftopPlan(b, biomeAt(b.x, b.y));
  for (const it of plan?.items ?? []) {
    if (it.kind === 'billboard') out.push(billboardGlowQuad(it));
  }
}

/** 発光面が引くテクスチャの位置（中心 = 1） */
const FACE_UV = 0.5;

/** 地面に沿わせる光だまりの 1 辺の分割数の候補（粗い順。地面に沿う最も粗いものを使う） */
const POOL_DIVISIONS = [1, 2, 4, 8] as const;
/** 光だまりの最も細かい 1 辺の分割数 */
const MAX_POOL_DIVISIONS = 8;
/** 地面の高さを調べる 1 辺の区間数（最も細かい板の頂点と、その中点） */
const POOL_SAMPLES = MAX_POOL_DIVISIONS * 2;
/** 調べる点の 1 辺の数 */
const POOL_SAMPLE_ROW = POOL_SAMPLES + 1;
/** 光だまりが地面に沿っていると見なす高さの誤差 [m]（持ち上げる高さ 0.12m より十分小さく、地面に埋まらない） */
const POOL_HEIGHT_TOLERANCE = 0.02;
/** 光だまりを地面から持ち上げる最小の高さ [m] */
const POOL_MIN_LIFT = 0.12;

/** 書き出す 1 枚の板（1 辺 n 分割の格子。頂点は隣の区画と共有する） */
interface GlowPatch {
  /** 元の光る板 */
  quad: GlowQuad;
  /** 1 辺の分割数 */
  n: number;
  /** 格子点の高さ（行ごと。地面に沿わせない板は null = 元の 4 隅のまま） */
  heights: Float32Array | null;
}

/**
 * 光だまりの 4 隅の線形補間で、平面上の位置を求める
 * @param q 光だまり
 * @param u 横方向補間率 (0..1)
 * @param v 縦方向補間率 (0..1)
 * @returns [x, y]
 */
function poolPointAt(q: GlowQuad, u: number, v: number): [number, number] {
  const [c0, c1, , c3] = q.corners;
  return [c0[0] + (c1[0] - c0[0]) * u + (c3[0] - c0[0]) * v, c0[1] + (c1[1] - c0[1]) * u + (c3[1] - c0[1]) * v];
}

/**
 * 光だまりの下の地面の高さを、格子状に調べる
 * @param q 光だまり
 * @param groundAt 地面の高さ
 * @returns 高さ（行ごと）
 */
function samplePoolGround(q: GlowQuad, groundAt: (x: number, y: number) => number): Float32Array {
  const out = new Float32Array(POOL_SAMPLE_ROW * POOL_SAMPLE_ROW);
  const [c0, c1, , c3] = q.corners;
  const [ux, uy] = [c1[0] - c0[0], c1[1] - c0[1]];
  const [vx, vy] = [c3[0] - c0[0], c3[1] - c0[1]];
  // 1 枚で 289 点を調べるので、点ごとの配列を作らず poolPointAt と同じ式をここで計算する
  for (let j = 0; j < POOL_SAMPLE_ROW; j++) {
    const v = j / POOL_SAMPLES;
    for (let i = 0; i < POOL_SAMPLE_ROW; i++) {
      const u = i / POOL_SAMPLES;
      out[j * POOL_SAMPLE_ROW + i] = groundAt(c0[0] + ux * u + vx * v, c0[1] + uy * u + vy * v);
    }
  }
  return out;
}

/**
 * 格子の 1 区画（対角線で分けた三角形 2 枚）と、その下の地面との高さの差を調べる
 * @param ground 地面の高さ（samplePoolGround の結果）
 * @param first 区画の始まりの点の番号
 * @param step 区画の 1 辺の区間数
 * @returns 地面が板より上に出る最大の高さと、板が地面から浮く最大の高さ [m]
 */
function measureCell(ground: Float32Array, first: number, step: number): { above: number; below: number } {
  const down = step * POOL_SAMPLE_ROW;
  const [z00, z10, z11, z01] = [ground[first], ground[first + step], ground[first + down + step], ground[first + down]];
  let above = 0;
  let below = 0;
  for (let j = 0; j <= step; j++) {
    const v = j / step;
    for (let i = 0; i <= step; i++) {
      const u = i / step;
      const plane = u >= v ? z00 + (z10 - z00) * u + (z11 - z10) * v : z00 + (z11 - z01) * u + (z01 - z00) * v;
      const diff = ground[first + j * POOL_SAMPLE_ROW + i] - plane;
      above = Math.max(above, diff);
      below = Math.max(below, -diff);
    }
  }
  return { above, below };
}

/**
 * 光だまりを 1 辺 n 分割の板にしたときの、格子点の高さを求める
 * 凸の尾根が板の上に出る区画は、その分だけ 4 隅を持ち上げて埋もれないようにする。
 * @param ground 地面の高さ（samplePoolGround の結果）
 * @param n 1 辺の分割数
 * @param lift 地面から持ち上げる高さ [m]
 * @returns 格子点の高さ（最も細かい分割でなく、地面との差が大きい場合は null）
 */
function fitPoolHeights(ground: Float32Array, n: number, lift: number): Float32Array | null {
  const step = POOL_SAMPLES / n;
  const row = n + 1;
  const raise = new Float32Array(row * row);
  for (let cell = 0; cell < n * n; cell++) {
    const cx = cell % n;
    const cy = Math.floor(cell / n);
    const { above, below } = measureCell(ground, (cy * POOL_SAMPLE_ROW + cx) * step, step);
    if (n < MAX_POOL_DIVISIONS && Math.max(above, below) > POOL_HEIGHT_TOLERANCE) return null;
    const p = cy * row + cx;
    for (const k of [p, p + 1, p + row, p + row + 1]) raise[k] = Math.max(raise[k], above);
  }
  return raise.map((r, i) => ground[(Math.floor(i / row) * POOL_SAMPLE_ROW + (i % row)) * step] + lift + r);
}

/**
 * 光る板の書き出し方を決める（路面の光だまりは、地面に沿う最も粗い分割にする）
 * @param quad 光る板
 * @param groundAt 地面の高さ（省略時は沿わせない）
 * @returns 書き出す板
 */
function planGlowPatch(quad: GlowQuad, groundAt?: (x: number, y: number) => number): GlowPatch {
  if (!groundAt || !quad.pool || quad.fixed) return { quad, n: 1, heights: null };
  const ground = samplePoolGround(quad, groundAt);
  const centre = ground[(ground.length - 1) / 2];
  const lift = Math.max(POOL_MIN_LIFT, quad.corners[0][2] - centre);
  for (const n of POOL_DIVISIONS) {
    const heights = fitPoolHeights(ground, n, lift);
    if (heights) return { quad, n, heights };
  }
  return { quad, n: 1, heights: null };
}

/** 光る板の頂点配列（1 頂点 24 バイト。GPU が扱いやすいよう、どの属性も 4 バイト単位にそろえる） */
interface GlowArrays {
  position: Float32Array;
  /** 色と不透明度（不透明度は常に 1）。色の成分に番号を入れる板（巨大ビジョンの照り返し）だけは、1 を超えるため小数で持つ */
  color: Uint8Array | Float32Array;
  uv: Uint16Array;
  /** 不透明度 1 を表す値 */
  opaque: number;
  /** 区分（1 つ目の成分だけを使う） */
  group: Uint8Array;
  index: Uint16Array | Uint32Array;
}

/** 16bit の添字で指せる頂点の数 */
const UINT16_VERTEX_LIMIT = 65536;

/**
 * 板の格子点の位置
 * @param patch 書き出す板
 * @param ix 横の番号
 * @param iy 縦の番号
 * @returns [x, y, 高さ]
 */
function patchPoint(patch: GlowPatch, ix: number, iy: number): readonly [number, number, number] {
  const { quad, n, heights } = patch;
  if (!heights) return quad.corners[cornerOf(ix, iy)];
  const [x, y] = poolPointAt(quad, ix / n, iy / n);
  return [x, y, heights[iy * (n + 1) + ix]];
}

/**
 * 格子の端の点に当たる、元の板の角の番号（[0,0]・[1,0]・[1,1]・[0,1] の順）
 * @param right 右側か（0 / 1）
 * @param far 奥側か（0 / 1）
 * @returns 角の番号
 */
function cornerOf(right: number, far: number): number {
  return far ? 3 - right : right;
}

/**
 * 角ごとの明るさの係数を、板の中の位置で補間する
 * @param q 光る板
 * @param u 横方向補間率 (0..1)
 * @param v 縦方向補間率 (0..1)
 * @returns 係数
 */
function glowScaleAt(q: GlowQuad, u: number, v: number): number {
  if (!q.cornerScale) return 1;
  const [s0, s1, s2, s3] = q.cornerScale;
  return (s0 * (1 - u) + s1 * u) * (1 - v) + (s3 * (1 - u) + s2 * u) * v;
}

/**
 * 板の頂点を書く
 * @param patch 書き出す板
 * @param first 始めの頂点の番号
 * @param out 出力先
 */
function writePatchVertices(patch: GlowPatch, first: number, out: GlowArrays): void {
  const { quad, n } = patch;
  const row = n + 1;
  for (let i = 0; i < row * row; i++) {
    const [ix, iy] = [i % row, Math.floor(i / row)];
    const [u, v] = [ix / n, iy / n];
    const [x, y, z] = patchPoint(patch, ix, iy);
    const scale = glowScaleAt(quad, u, v);
    const p = first + i;
    out.position.set([x, z, y], p * 3);
    out.color.set([...quad.rgb.map((c) => THREE.MathUtils.normalize(c * scale, out.color)), out.opaque], p * 4);
    const uv = quad.pool ? [u, v] : [FACE_UV, FACE_UV];
    out.uv.set([THREE.MathUtils.normalize(uv[0], out.uv), THREE.MathUtils.normalize(uv[1], out.uv)], p * 2);
    out.group[p * 4] = quad.group ? GLOW_GROUP_VALUE[quad.group] : 0;
  }
}

/**
 * 板の三角形を書く
 * @param n 1 辺の分割数
 * @param first 始めの頂点の番号
 * @param at 書き始める添字の位置
 * @param index 出力先
 */
function writePatchIndices(n: number, first: number, at: number, index: GlowArrays['index']): void {
  for (let cell = 0; cell < n * n; cell++) {
    const p = first + Math.floor(cell / n) * (n + 1) + (cell % n);
    const q = p + n + 1;
    index.set([p, p + 1, q + 1, p, q + 1, q], at + cell * 6);
  }
}

/**
 * 頂点配列を確保する
 * @param vertexCount 頂点の数
 * @param indexCount 添字の数
 * @param hasLargeColor 1 を超える色の成分があるか
 * @returns 頂点配列
 */
function allocateGlowArrays(vertexCount: number, indexCount: number, hasLargeColor: boolean): GlowArrays {
  return {
    position: new Float32Array(vertexCount * 3),
    color: hasLargeColor ? new Float32Array(vertexCount * 4) : new Uint8Array(vertexCount * 4),
    opaque: hasLargeColor ? 1 : 255,
    uv: new Uint16Array(vertexCount * 2),
    group: new Uint8Array(vertexCount * 4),
    index: vertexCount <= UINT16_VERTEX_LIMIT ? new Uint16Array(indexCount) : new Uint32Array(indexCount),
  };
}

/**
 * 光る板を 1 つのメッシュにする（Three.js の座標: ワールド Y → Z、高さ → Y）
 * @param quads 光る板
 * @param groundAt 地面高さ取得関数（指定時は路面の光だまりを地形に沿わせ、起伏がある所だけ分割する）
 * @returns メッシュ
 */
function* writeNightGlowMesh(
  quads: readonly GlowQuad[],
  groundAt?: (x: number, y: number) => number,
): Generator<void, THREE.Mesh, void> {
  const patches: GlowPatch[] = [];
  let vertexCount = 0;
  let indexCount = 0;
  for (const quad of quads) {
    const patch = planGlowPatch(quad, groundAt);
    patches.push(patch);
    vertexCount += (patch.n + 1) ** 2;
    indexCount += patch.n ** 2 * 6;
    yield;
  }
  const hasLargeColor = quads.some((q) => q.rgb.some((c) => c > 1));
  const arrays = allocateGlowArrays(vertexCount, indexCount, hasLargeColor);
  let vertex = 0;
  let at = 0;
  for (const patch of patches) {
    writePatchVertices(patch, vertex, arrays);
    writePatchIndices(patch.n, vertex, at, arrays.index);
    vertex += (patch.n + 1) ** 2;
    at += patch.n ** 2 * 6;
    yield;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(arrays.position, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(arrays.color, 4, true));
  geo.setAttribute('uv', new THREE.BufferAttribute(arrays.uv, 2, true));
  geo.setAttribute('glowGroup', new THREE.BufferAttribute(arrays.group, 4));
  geo.setIndex(new THREE.BufferAttribute(arrays.index, 1));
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
 * @param signal プレビュー移動や終了による中断通知（省略時は最後まで作る）
 * @returns 発光メッシュ（板が無いか中断時は null）
 */
export async function buildNightGlowMeshInSlices(
  quads: readonly GlowQuad[],
  groundAt: (x: number, y: number) => number,
  signal?: AbortSignal,
): Promise<THREE.Mesh | null> {
  if (quads.length === 0 || signal?.aborted) return null;
  const writer = writeNightGlowMesh(quads, groundAt);
  let sliceStart = performance.now();
  let step = writer.next();
  while (!step.done) {
    if (performance.now() - sliceStart >= 6) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      if (signal?.aborted) return null;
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
