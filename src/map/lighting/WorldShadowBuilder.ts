import * as THREE from 'three';
import type { GrassClumpPlacement } from '../../domain/index';
import { computeFootprintAoRing } from '../../domain/placement/footprintAo';
import { PARK_TREE_CANOPY_BASE, type ParkTreePlacement } from '../../domain/placement/parkTrees';
import {
  SHADOW_DIR,
  SHADOW_GROUND_OFFSET,
  SHADOW_LENGTH_PER_METER,
  type ShadowCaster,
} from '../../domain/placement/projectedShadow';
import { ROOFTOP_SHADOW_OPACITY, type RooftopShadow } from '../../domain/placement/rooftopMesh';
import { MAX_SHADOW_LENGTH_PER_METER } from '../../domain/vfx/sunPath';
import { GRASS_VISIBLE_SHAPE, selectGrassInstancesForBudget } from '../geometry/GrassShellMesh';
import { chainShaderInjection } from '../shaders/ShaderChain';
import { createRadialAlphaTexture } from '../surfaces/ProceduralTextures';
import { applySunShadow, getSunShadowUniforms, registerSunStrength } from './SunShadow';

/**
 * ワールドの投影シャドウの描画（collision_dent_shadow_and_vehicle_tuning.md §3）
 *
 * 建物・高架・草・配置物の影を、地面に貼った半透明の黒いポリゴンで描く。
 * 影のマテリアルはステンシルで 1 画素 1 回だけ描き、重なった影が二重に濃くならないようにする
 * （WebGLRenderer は stencil: true で生成すること）。
 * 建物・高架の影と植物（草・公園の木）の影はステンシルのビットを分ける。同じ種類どうしは二重に濃くならず、
 * 建物の影の中に落ちた木の影は建物の影に重なってさらに暗くなる（同じビットだと先に描いた側だけが残り、
 * 木漏れ日で薄くした木の影が建物の影を打ち消して明るく見えていた）。
 * 影の頂点は固定の太陽で投影した位置に置き、頂点（植物はインスタンス）ごとに影を落とす高さ shadowH を持たせて、
 * シェーダで今の太陽へずらす（visual_update_daytime_tokyo.md §10.6。SunShadow）。
 */

/** 影をずらしうる最大の量（高さ 1m あたり。境界球を広げる量） */
const MAX_SHADOW_SHIFT_PER_METER = MAX_SHADOW_LENGTH_PER_METER + SHADOW_LENGTH_PER_METER;

/** 影の不透明度 */
export const WORLD_SHADOW_OPACITY = 0.48;
/** 影の描画順（地面・道路の後、車両・人物の前） */
const WORLD_SHADOW_RENDER_ORDER = 2;

/** 建物・高架・配置物の影のステンシルのビット */
export const BUILDING_SHADOW_STENCIL_BIT = 1;
/** 植物（草・公園の木）の影のステンシルのビット */
export const VEGETATION_SHADOW_STENCIL_BIT = 2;

/** 地面の高さ（地形と地上の車道・歩道の上面の高い方） */
export type GroundHeightFn = (x: number, y: number) => number;

/**
 * 影マテリアル共通のパラメータ（ステンシルのビットごとに 1 回だけ描く半透明の黒）
 * @param stencilBit この影の種類のステンシルのビット（ほかの種類のビットは見ない・書かない）
 * @returns マテリアルパラメータ
 */
function shadowMaterialParams(stencilBit: number): THREE.MeshBasicMaterialParameters {
  return {
    color: 0x1e293b,
    transparent: true,
    opacity: WORLD_SHADOW_OPACITY,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    stencilWrite: true,
    stencilRef: stencilBit,
    stencilFuncMask: stencilBit,
    stencilWriteMask: stencilBit,
    stencilFunc: THREE.NotEqualStencilFunc,
    stencilZPass: THREE.ReplaceStencilOp,
  };
}

let sharedShadowMaterial: THREE.MeshBasicMaterial | null = null;
/** 植物の影の alphaTest（不透明度 × テクスチャのアルファと比べる。0.5 にすると不透明度 0.3 の影が全部捨てられる） */
export const VEGETATION_SHADOW_ALPHA_TEST = WORLD_SHADOW_OPACITY * 0.5;

let sharedGrassShadowMaterial: THREE.MeshBasicMaterial | null = null;

/**
 * 建物・高架・配置物の影の共有マテリアル
 * @returns マテリアル
 */
export function getWorldShadowMaterial(): THREE.MeshBasicMaterial {
  if (!sharedShadowMaterial) {
    sharedShadowMaterial = new THREE.MeshBasicMaterial(shadowMaterialParams(BUILDING_SHADOW_STENCIL_BIT));
    applySunShadow(sharedShadowMaterial);
  }
  return sharedShadowMaterial;
}

/** 切り抜きの判定の後に、残った画素の濃さを一定にするチャンク */
const ALPHA_TEST_CHUNK = '#include <alphatest_fragment>';

/**
 * 円の縁の半透明を切り抜きの判定だけに使い、残った画素はすべて同じ濃さにする。
 * 1 画素 1 回しか描かないため、薄い縁が先に描かれると、重なった影の中に縁の線が明るく残る。
 * @param material 植物の影のマテリアル
 */
function attachFlatShadowAlpha(material: THREE.Material): void {
  chainShaderInjection(material, 'flatShadowAlphaAttached', 'flatShadowAlpha', (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      ALPHA_TEST_CHUNK,
      `${ALPHA_TEST_CHUNK}\ndiffuseColor.a = opacity;`,
    );
  });
}

/**
 * 植物（草むら）の影の共有マテリアル（円形の alphaTest で縁を切る。半透明の縁はステンシルを汚すため使わない）
 * 建物影と別のマテリアルにして、木漏れ日（visual_update_daytime_tokyo.md §7.2）の変調をこの影だけに掛ける。
 * @returns マテリアル
 */
export function getVegetationShadowMaterial(): THREE.MeshBasicMaterial {
  if (sharedGrassShadowMaterial) return sharedGrassShadowMaterial;
  // 縁をなだらかにして線形補間し、alphaTest で切ると拡大しても円の縁が階段状にならない（公園の木の大きな影で目立つ）
  const tex = createRadialAlphaTexture(32, (r) => Math.min(1, Math.max(0, 0.5 + (1 - r) * 4)));
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  // alphaTest は不透明度を掛けた後のアルファと比べるため、円の内外の中間（不透明度の半分）で切る
  sharedGrassShadowMaterial = new THREE.MeshBasicMaterial({
    ...shadowMaterialParams(VEGETATION_SHADOW_STENCIL_BIT),
    map: tex,
    alphaTest: VEGETATION_SHADOW_ALPHA_TEST,
  });
  attachFlatShadowAlpha(sharedGrassShadowMaterial);
  applySunShadow(sharedGrassShadowMaterial, true);
  return sharedGrassShadowMaterial;
}

/**
 * 境界球を、影をずらしうる最大の量だけ広げる
 * @param sphere 境界球
 * @param maxHeight 影を落とす最大の高さ [m]
 */
function expandForSunShift(sphere: THREE.Sphere | null, maxHeight: number): void {
  if (sphere) sphere.radius += maxHeight * MAX_SHADOW_SHIFT_PER_METER;
}

/**
 * 三角形頂点列から影メッシュを作る
 * @param verts 三角形頂点列（[x, 高さ, y]。固定の太陽で投影した位置）
 * @param heights 頂点ごとの影を落とす高さ [m]（省略時は 0 = ずらさない）
 * @returns 影メッシュ（空なら null）
 */
export function buildShadowTrianglesMesh(verts: Float32Array, heights?: Float32Array): THREE.Mesh | null {
  if (verts.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  const h = heights ?? new Float32Array(verts.length / 3);
  geo.setAttribute('shadowH', new THREE.BufferAttribute(h, 1));
  geo.computeBoundingSphere();
  let maxH = 0;
  for (const v of h) maxH = Math.max(maxH, v);
  expandForSunShift(geo.boundingSphere, maxH);
  const mesh = new THREE.Mesh(geo, getWorldShadowMaterial());
  mesh.renderOrder = WORLD_SHADOW_RENDER_ORDER;
  return mesh;
}

/** 柱の影の頂点を積む先（頂点の数は足元の角の数で決まるため、先に確保する） */
interface PrismSink {
  pos: Float32Array;
  h: Float32Array;
  /** 積んだ頂点の数 */
  count: number;
}

/**
 * 柱 1 つの影の頂点の数（下端・上端の多角形と、各辺の側面の四角形）
 * @param corners 足元の角の数
 * @returns 頂点の数（多角形にならなければ 0）
 */
function prismVertexCount(corners: number): number {
  return corners < 3 ? 0 : (corners - 2) * 3 * 2 + corners * 6;
}

/**
 * 柱の影の積む先を作る
 * @param polys 足元の多角形
 * @returns 空の積む先
 */
function createPrismSink(polys: ReadonlyArray<ReadonlyArray<unknown>>): PrismSink {
  const vertices = polys.reduce((n, poly) => n + prismVertexCount(poly.length), 0);
  return { pos: new Float32Array(vertices * 3), h: new Float32Array(vertices), count: 0 };
}

/** 積んでいる柱の角の影の位置（[x, 高さ, y]。下端の角、上端の角の順）。柱ごとに使い回す */
const cornerTmp: number[] = [];

/**
 * 柱の角を固定の太陽で影の位置へ投影する（地面の高さは重いので、角ごとに 1 度だけ調べる）
 * @param poly 足元の多角形
 * @param h 角の高さ [m]
 * @param first 書き込む最初の角の番号
 * @param groundAt 地面の高さ
 */
function projectCorners(
  poly: ReadonlyArray<[number, number]>,
  h: number,
  first: number,
  groundAt: GroundHeightFn,
): void {
  const len = h * SHADOW_LENGTH_PER_METER;
  for (let i = 0; i < poly.length; i++) {
    const o = (first + i) * 3;
    const px = poly[i][0] + SHADOW_DIR.x * len;
    const py = poly[i][1] + SHADOW_DIR.y * len;
    cornerTmp[o] = px;
    cornerTmp[o + 1] = groundAt(px, py) + SHADOW_GROUND_OFFSET;
    cornerTmp[o + 2] = py;
  }
}

/**
 * 投影済みの角を頂点として積む
 * @param sink 積む先
 * @param corner 角の番号
 * @param h 角の高さ [m]
 */
function pushCorner(sink: PrismSink, corner: number, h: number): void {
  const o = sink.count * 3;
  sink.pos[o] = cornerTmp[corner * 3];
  sink.pos[o + 1] = cornerTmp[corner * 3 + 1];
  sink.pos[o + 2] = cornerTmp[corner * 3 + 2];
  sink.h[sink.count++] = h;
}

/**
 * 投影済みの多角形 1 枚を三角形に分けて積む
 * @param sink 積む先
 * @param corners 角の数
 * @param first 最初の角の番号
 * @param h 角の高さ [m]
 */
function pushCap(sink: PrismSink, corners: number, first: number, h: number): void {
  for (let i = 1; i + 1 < corners; i++) {
    pushCorner(sink, first, h);
    pushCorner(sink, first + i, h);
    pushCorner(sink, first + i + 1, h);
  }
}

/**
 * 凸な柱（足元の多角形を下端〜上端の高さで掃引した形）の影の三角形を積む
 * 下端の多角形 + 上端の多角形 + 各辺の側面の四角形。太陽の向きが変わっても柱の掃引の形のままになる
 * （凸包は向きで形が変わるため使わない。重なりはステンシルで 1 回だけ描く）。
 * @param sink 積む先
 * @param poly 足元の多角形
 * @param base 下端の高さ [m]
 * @param top 上端の高さ [m]
 * @param groundAt 地面の高さ
 */
function pushPrismShadow(
  sink: PrismSink,
  poly: ReadonlyArray<[number, number]>,
  base: number,
  top: number,
  groundAt: GroundHeightFn,
): void {
  const n = poly.length;
  projectCorners(poly, base, 0, groundAt);
  projectCorners(poly, top, n, groundAt);
  pushCap(sink, n, 0, base);
  pushCap(sink, n, n, top);
  for (let a = 0; a < n; a++) {
    const b = (a + 1) % n;
    pushCorner(sink, a, base);
    pushCorner(sink, b, base);
    pushCorner(sink, n + b, top);
    pushCorner(sink, a, base);
    pushCorner(sink, n + b, top);
    pushCorner(sink, n + a, top);
  }
}

/**
 * 影を落とす物体（建物・配置物）の影メッシュ（柱の掃引を地面に貼り、頂点ごとに高さを持たせる）
 * @param casters 影を落とす物体
 * @param groundAt 地面の高さ
 * @returns 影メッシュ（空なら null）
 */
export function buildShadowCastersMesh(casters: ShadowCaster[], groundAt: GroundHeightFn): THREE.Mesh | null {
  const sink = createPrismSink(casters.map((c) => c.polygon));
  for (const c of casters) {
    if (c.polygon.length < 3) continue;
    pushPrismShadow(sink, c.polygon, Math.max(0, c.baseHeight ?? 0), Math.max(0, c.height), groundAt);
  }
  return buildShadowTrianglesMesh(sink.pos, sink.h);
}

/** 屋上の影の頂点シェーダの宣言（visual_update_daytime_tokyo.md §10.6） */
const ROOFTOP_SHADOW_HEADER = `attribute float shadowH;
attribute vec4 roofClip;
attribute vec2 roofAxis;
uniform vec2 uShadowDelta;
`;
/** 今の太陽へずらした後、屋上の矩形（中心 roofClip.xy・半幅 roofClip.zw・向き roofAxis）の中へ収める（clampToRoofClip と同じ計算） */
const ROOFTOP_SHADOW_SHIFT = `#include <begin_vertex>
transformed.xz += uShadowDelta * shadowH;
vec2 roofSide = vec2(-roofAxis.y, roofAxis.x);
vec2 roofD = transformed.xz - roofClip.xy;
vec2 roofUv = clamp(vec2(dot(roofD, roofAxis), dot(roofD, roofSide)), -roofClip.zw, roofClip.zw);
transformed.xz = roofClip.xy + roofUv.x * roofAxis + roofUv.y * roofSide;
`;

let sharedRooftopShadowMaterial: THREE.MeshBasicMaterial | null = null;

/**
 * 屋上設備・パラペットの影の共有マテリアル（黒・不透明度 0.5 × 太陽の濃さ・建物の影と同じステンシルのビット。§10.6）
 * @returns マテリアル
 */
export function getRooftopShadowMaterial(): THREE.MeshBasicMaterial {
  if (sharedRooftopShadowMaterial) return sharedRooftopShadowMaterial;
  const mat = new THREE.MeshBasicMaterial({
    ...shadowMaterialParams(BUILDING_SHADOW_STENCIL_BIT),
    color: 0x000000,
    opacity: ROOFTOP_SHADOW_OPACITY,
  });
  chainShaderInjection(mat, 'rooftopShadowAttached', 'rooftopShadow', (shader) => {
    shader.uniforms.uShadowDelta = getSunShadowUniforms().uShadowDelta;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${ROOFTOP_SHADOW_HEADER}`)
      .replace('#include <begin_vertex>', ROOFTOP_SHADOW_SHIFT);
  });
  registerSunStrength(mat);
  sharedRooftopShadowMaterial = mat;
  return mat;
}

/**
 * チャンクの屋上設備・パラペットの影メッシュ（柱の掃引を屋上面の上に置き、頂点ごとに高さと屋上の矩形を持たせる。§10.6）
 * @param shadows 屋上の影
 * @returns 影メッシュ（空なら null）
 */
export function buildRooftopShadowMesh(shadows: ReadonlyArray<RooftopShadow>): THREE.Mesh | null {
  const sink = createPrismSink(shadows.map((s) => s.poly));
  const clip = new Float32Array(sink.h.length * 4);
  const axis = new Float32Array(sink.h.length * 2);
  let maxH = 0;
  for (const s of shadows) {
    if (s.poly.length < 3) continue;
    const before = sink.count;
    const lift = s.z - SHADOW_GROUND_OFFSET;
    pushPrismShadow(sink, s.poly, 0, s.h, () => lift);
    const { cx, cy, hx, hy, ux, uy } = s.clip;
    const [rect, direction] = [
      [cx, cy, hx, hy],
      [ux, uy],
    ];
    for (let i = before; i < sink.count; i++) {
      clip.set(rect, i * 4);
      axis.set(direction, i * 2);
    }
    maxH = Math.max(maxH, s.h);
  }
  if (sink.count === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(sink.pos, 3));
  geo.setAttribute('shadowH', new THREE.BufferAttribute(sink.h, 1));
  geo.setAttribute('roofClip', new THREE.BufferAttribute(clip, 4));
  geo.setAttribute('roofAxis', new THREE.BufferAttribute(axis, 2));
  geo.computeBoundingSphere();
  expandForSunShift(geo.boundingSphere, maxH);
  const mesh = new THREE.Mesh(geo, getRooftopShadowMaterial());
  mesh.name = 'rooftopShadows';
  mesh.renderOrder = WORLD_SHADOW_RENDER_ORDER;
  return mesh;
}

let sharedFootprintAoMaterial: THREE.MeshBasicMaterial | null = null;

/**
 * 建物の足元の AO 帯の共有マテリアル（RGBA 頂点カラーの黒。ステンシルは使わない）
 * 帯の重なりで段差が出ないよう、ワールド影のステンシル（1 画素 1 回）には関与させない（visual_update_daytime_tokyo.md §3.4）。
 * @returns マテリアル
 */
function getFootprintAoMaterial(): THREE.MeshBasicMaterial {
  sharedFootprintAoMaterial ??= new THREE.MeshBasicMaterial({
    color: 0xffffff,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -2,
  });
  return sharedFootprintAoMaterial;
}

/**
 * 建物の足元の接地 AO 帯メッシュ（フットプリント外周から外へ減衰する暗い帯。visual_update_daytime_tokyo.md §3.4）
 * 影と同じ描画順で、影より先に追加すること（帯の上に影が重なる）。
 * @param casters 影を落とす物体（フットプリントだけを使う）
 * @param groundAt 地面の高さ
 * @returns AO 帯メッシュ（空なら null）
 */
export function buildFootprintAoMesh(casters: ShadowCaster[], groundAt: GroundHeightFn): THREE.Mesh | null {
  // 同じ平面形の多層構造は一度だけ描く。隣接する別棟の帯は段差が出ないよう連続合成する。
  const unique = new Map(casters.map((c) => [c.polygon.join(';'), c.polygon]));
  const rings = Array.from(unique.values(), (polygon) => computeFootprintAoRing(polygon));
  const vertCount = rings.reduce((n, r) => n + r.length / 3, 0);
  if (vertCount === 0) return null;
  const pos = new Float32Array(vertCount * 3);
  const col = new Float32Array(vertCount * 4);
  let v = 0;
  for (const r of rings) {
    for (let i = 0; i < r.length; i += 3, v++) {
      pos[v * 3] = r[i];
      pos[v * 3 + 1] = groundAt(r[i], r[i + 1]) + SHADOW_GROUND_OFFSET;
      pos[v * 3 + 2] = r[i + 1];
      col[v * 4 + 3] = r[i + 2];
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, getFootprintAoMaterial());
  mesh.renderOrder = WORLD_SHADOW_RENDER_ORDER;
  return mesh;
}

/** 植物の円い影 1 つ */
interface DiscShadow {
  x: number;
  y: number;
  /** 根元の高さ [m] */
  z: number;
  /** 影を落とす高さ [m]（この高さ × SHADOW_LENGTH_PER_METER だけ太陽と反対へずらす） */
  casterHeight: number;
  /** 円の直径 [m] */
  size: number;
}

/**
 * 地面の高さと傾きに応じて円板影の座標・回転を適用する
 * @param dummy 変換対象 Object3D
 * @param sx 影中心 X
 * @param sy 影中心 Y
 * @param fallbackZ groundAt 未指定時の高さ
 * @param size 円板の直径 [m]
 * @param groundAt 地面高さ取得関数（省略時は水平）
 * @returns 影中心付近の斜面勾配
 */
function applyDiscShadowPose(
  dummy: THREE.Object3D,
  sx: number,
  sy: number,
  fallbackZ: number,
  size: number,
  groundAt?: GroundHeightFn,
): { slopeX: number; slopeY: number } {
  dummy.rotation.order = 'YZX';
  if (!groundAt) {
    dummy.position.set(sx, fallbackZ + SHADOW_GROUND_OFFSET, sy);
    dummy.rotation.set(0, 0, 0);
    return { slopeX: 0, slopeY: 0 };
  }
  const hr = Math.max(0.25, size * 0.5);
  const gx0 = groundAt(sx - hr, sy);
  const gx1 = groundAt(sx + hr, sy);
  const gy0 = groundAt(sx, sy - hr);
  const gy1 = groundAt(sx, sy + hr);
  const avg = (gx0 + gx1 + gy0 + gy1) * 0.25;
  const slopeX = (gx1 - gx0) / (hr * 2);
  const slopeY = (gy1 - gy0) / (hr * 2);
  const pitch = Math.atan2(gx1 - gx0, hr * 2);
  const roll = -Math.atan2(gy1 - gy0, hr * 2);
  const sinP = Math.sin(pitch);
  const cosP = Math.cos(pitch);
  const sinR = Math.sin(roll);
  const cosR = Math.cos(roll);
  let lift = 0;
  for (const fx of [-1, -0.5, 0, 0.5, 1]) {
    for (const fy of [-1, -0.5, 0, 0.5, 1]) {
      // YZX 回転 (roll -> pitch) 後のローカル投影位置と高さに一致させて端が地面に潜らないようにする
      const dx = fx * hr * cosP + fy * hr * sinR * sinP;
      const dy = fy * hr * cosR;
      const z = groundAt(sx + dx, sy + dy);
      const planeZ = avg + fx * hr * sinP - fy * hr * sinR * cosP;
      if (z - planeZ > lift) lift = z - planeZ;
    }
  }
  dummy.position.set(sx, avg + lift + SHADOW_GROUND_OFFSET, sy);
  dummy.rotation.set(roll, 0, pitch);
  return { slopeX, slopeY };
}

/**
 * 植物の円い影を植生の影のマテリアルの InstancedMesh 1 個にする
 * @param discs 円い影
 * @param groundAt 地面高さ取得関数（スロープ追従用、省略時は水平）
 * @returns 影の InstancedMesh（0 件なら null）
 */
function buildDiscShadowInstances(discs: DiscShadow[], groundAt?: GroundHeightFn): THREE.InstancedMesh | null {
  if (discs.length === 0) return null;
  const geo = new THREE.PlaneGeometry(1, 1, 4, 4);
  geo.rotateX(-Math.PI / 2);
  const inst = new THREE.InstancedMesh(geo, getVegetationShadowMaterial(), discs.length);
  const dummy = new THREE.Object3D();
  const heights = new Float32Array(discs.length);
  const slopes = new Float32Array(discs.length * 2);
  let maxH = 0;
  discs.forEach((d, i) => {
    heights[i] = d.casterHeight;
    maxH = Math.max(maxH, d.casterHeight);
    const len = d.casterHeight * SHADOW_LENGTH_PER_METER;
    const slope = applyDiscShadowPose(dummy, d.x + SHADOW_DIR.x * len, d.y + SHADOW_DIR.y * len, d.z, d.size, groundAt);
    slopes[i * 2] = slope.slopeX;
    slopes[i * 2 + 1] = slope.slopeY;
    dummy.scale.set(d.size, 1, d.size);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  });
  inst.instanceMatrix.needsUpdate = true;
  geo.setAttribute('shadowH', new THREE.InstancedBufferAttribute(heights, 1));
  geo.setAttribute('shadowSlope', new THREE.InstancedBufferAttribute(slopes, 2));
  inst.computeBoundingSphere();
  expandForSunShift(inst.boundingSphere, maxH);
  inst.renderOrder = WORLD_SHADOW_RENDER_ORDER;
  return inst;
}

/**
 * 草パッチ 1 つの円い影（見えている草の真下に、見えている高さの分だけずらして置く。shadow_sfx_and_casual_controls.md §1.3）
 * @param c 草パッチ
 * @param widthMeters 草パッチの幅 [m]
 * @param heightMeters 草の高さ [m]
 * @returns 円い影
 */
function grassDiscShadow(c: GrassClumpPlacement, widthMeters: number, heightMeters: number): DiscShadow {
  const { centerX, centerZ, diameter, topRatio } = GRASS_VISIBLE_SHAPE;
  const width = widthMeters * c.scale;
  const [cos, sin] = [Math.cos(c.rotationRad), Math.sin(c.rotationRad)];
  return {
    x: c.x + (centerX * cos + centerZ * sin) * width,
    y: c.y + (centerZ * cos - centerX * sin) * width,
    z: c.z,
    casterHeight: heightMeters * (c.scaleY ?? c.scale) * topRatio,
    size: width * diameter,
  };
}

/**
 * 草パッチごとの円形の影（草の高さに応じて太陽と反対へずらす）
 * @param clumps 草パッチ
 * @param widthMeters 草パッチの幅 [m]
 * @param heightMeters 草の高さ [m]
 * @param maxInstances 描画上限（草本体と同じ間引きを使う）
 * @param groundAt 地面高さ取得関数（スロープ追従用）
 * @returns 影の InstancedMesh（0 件なら null）
 */
export function buildGrassShadowMesh(
  clumps: GrassClumpPlacement[],
  widthMeters: number,
  heightMeters: number,
  maxInstances = Number.POSITIVE_INFINITY,
  groundAt?: GroundHeightFn,
): THREE.InstancedMesh | null {
  const selected = selectGrassInstancesForBudget(clumps, maxInstances);
  return buildDiscShadowInstances(
    selected.map((c) => grassDiscShadow(c, widthMeters, heightMeters)),
    groundAt,
  );
}

/** 樹冠の影の中心とみなす高さ（樹冠の下端からの比） */
const TREE_SHADOW_CANOPY_T = 0.35;

/**
 * 公園の木の円い影（樹冠の中ほどの高さに応じて太陽と反対へずらす。visual_update_daytime_tokyo.md §7.2）
 * 草と同じ植生の影のマテリアルを使うため、木漏れ日（§7.2）がこの影に入る。
 * @param trees 木の配置
 * @param groundAt 地面高さ取得関数（スロープ追従用）
 * @returns 影の InstancedMesh（0 本なら null）
 */
export function buildParkTreeShadowMesh(
  trees: ParkTreePlacement[],
  groundAt?: GroundHeightFn,
): THREE.InstancedMesh | null {
  const inst = buildDiscShadowInstances(
    trees.map((t) => ({
      x: t.x,
      y: t.y,
      z: t.z,
      casterHeight: t.height * (PARK_TREE_CANOPY_BASE + (1 - PARK_TREE_CANOPY_BASE) * TREE_SHADOW_CANOPY_T),
      size: t.canopyRadius * 2 * 0.95,
    })),
    groundAt,
  );
  if (inst) {
    inst.name = 'parkTreeShadow';
    inst.userData.noOcclusion = true;
  }
  return inst;
}

/**
 * 配置オブジェクト（3D モデル）の影を落とす物体（外接箱の底面と高さ）
 * @param obj ワールド行列更新済みのモデル
 * @param baseZ 設置面の高さ [m]
 * @returns 影を落とす物体
 */
export function computeModelShadowCaster(obj: THREE.Object3D, baseZ: number): ShadowCaster {
  const box = new THREE.Box3().setFromObject(obj);
  return {
    polygon: [
      [box.min.x, box.min.z],
      [box.max.x, box.min.z],
      [box.max.x, box.max.z],
      [box.min.x, box.max.z],
    ],
    height: Math.max(0, box.max.y - baseZ),
  };
}
