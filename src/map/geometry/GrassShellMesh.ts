import * as THREE from 'three';
import type { GrassClumpPlacement } from '../../domain/index';
import { IN_SHADOW_BRIGHTNESS, type ShadowField } from '../../domain/placement/projectedShadow';
import { createTexturedMat } from './ProceduralMaterial';
import { attachShellWindShader, type ShellSway, type WindUniform } from './ShellWindShader';

/** 草スタック/シェル設定 */
export interface GrassSliceOptions {
  /** 描画するシェル層数 */
  sliceCount: number;
  widthMeters: number;
  heightMeters: number;
  /** 断面テクスチャに並ぶ断面の枚数（既定 16） */
  textureSliceCount?: number;
  /** 描画する草パッチの上限（省略時は無制限） */
  maxInstances?: number;
  /** 建物・高架の影の場（影の中の草パッチを暗くする。shadow_sfx_and_casual_controls.md §1.4） */
  shadowField?: ShadowField;
}

/** 草シェルの層数（collision_dent_shadow_and_vehicle_tuning.md §4） */
export const GRASS_SHELL_LAYERS = 4;
/** 1 チャンクで描く草パッチの上限（超過分は決定論的に間引く） */
export const GRASS_MAX_INSTANCES_PER_CHUNK = 1500;
/**
 * 草パッチのうち、実際に草が見えている範囲（板の幅・草の高さを 1 とし、位置は板の中心から）。
 * grass_shells.png の葉は断面の左上に寄り、上の 2 層はほぼ空なので、板の大きさより小さい。影はこの範囲に合わせる。
 */
export const GRASS_VISIBLE_SHAPE = {
  centerX: -0.22,
  centerZ: -0.21,
  diameter: 0.55,
  topRatio: 0.05 + 0.95 / 3,
} as const;
/** grass_shells.png に並ぶ断面の枚数 */
const GRASS_TEXTURE_SLICES = 16;
/** 間引いたときの水平スケール補正の上限 */
const GRASS_THINNING_MAX_SCALE = 1.6;

/**
 * 1 チャンクの草パッチを描画上限まで決定論的に間引く
 * 配列順に n / max 間隔で選び（乱数を使わず全体から均等に選ぶ）、被覆率の低下を和らげるため水平スケールを
 * min(1.6, sqrt(n / max)) 倍する。上限以下なら入力をそのまま返す。
 * @param clumps 草パッチ配置
 * @param maxCount 上限
 * @returns 描画する草パッチ（入力は書き換えない）
 */
export function selectGrassInstancesForBudget(clumps: GrassClumpPlacement[], maxCount: number): GrassClumpPlacement[] {
  const n = clumps.length;
  if (n <= maxCount || maxCount <= 0) return clumps;
  const step = n / maxCount;
  const scaleFix = Math.min(GRASS_THINNING_MAX_SCALE, Math.sqrt(step));
  const out: GrassClumpPlacement[] = [];
  // ここに来るのは n > maxCount のときだけなので回数は maxCount と同じ。上限 Infinity でも必ず n 回で止まる
  const count = Math.min(n, maxCount);
  for (let i = 0; i < count; i++) {
    const c = clumps[Math.floor(i * step)];
    out.push({ ...c, scale: c.scale * scaleFix });
  }
  return out;
}

/**
 * 全シェル層を 1 つにまとめたジオメトリ（層ごとの UV 断面・暗化カラー・高さ比 aShellT を頂点に持つ）
 * @param opts シェル層設定
 * @param textured 断面テクスチャを貼るか（無ければ緑の単色で暗化）
 * @returns 結合ジオメトリ
 */
function createMergedGrassShellGeometry(opts: GrassSliceOptions, textured: boolean): THREE.BufferGeometry {
  const layers = Math.max(1, opts.sliceCount);
  const texSlices = opts.textureSliceCount ?? GRASS_TEXTURE_SLICES;
  const hw = opts.widthMeters * 0.5;
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const shellT: number[] = [];
  const index: number[] = [];
  for (let l = 0; l < layers; l++) {
    const t = layers <= 1 ? 0 : l / (layers - 1);
    const y = (0.05 + t * 0.95) * opts.heightMeters;
    const slice = Math.round(t * (texSlices - 1));
    const u0 = slice / texSlices;
    const u1 = (slice + 1) / texSlices;
    // 根元に影を残すため下層ほど暗くする
    const shade = 0.35 + 0.65 * t;
    const rgb: [number, number, number] = textured ? [shade, shade, shade] : [0.25 * shade, 0.72 * shade, 0.25 * shade];
    const base = l * 4;
    pos.push(-hw, y, hw, hw, y, hw, hw, y, -hw, -hw, y, -hw);
    uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
    for (let k = 0; k < 4; k++) {
      col.push(rgb[0], rgb[1], rgb[2]);
      shellT.push(t);
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // 水平な層の法線はすべて上向き
  const normal = new Float32Array(pos.length);
  for (let i = 1; i < normal.length; i += 3) normal[i] = 1;
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aShellT', new THREE.Float32BufferAttribute(shellT, 1));
  geo.setIndex(index);
  return geo;
}

/** 草の風揺れ */
const GRASS_SWAY: ShellSway = {
  phaseX: 0.15,
  phaseZ: 0.15,
  speed: 2.2,
  amp: 0.14,
  zRatio: 0.85,
  cacheKey: 'grass-shell',
};

const grassMaterialCache = new WeakMap<WindUniform, Map<THREE.Texture | null, THREE.MeshLambertMaterial>>();

/**
 * 風 uniform とテクスチャごとに 1 個の草シェルマテリアルを共有して返す（全チャンクで 1 プログラム）
 * @param shellTex 断面テクスチャ（無ければ null）
 * @param windUniform 共有経過時間 uniform
 * @returns マテリアル
 */
function getSharedGrassMaterial(shellTex: THREE.Texture | null, windUniform: WindUniform): THREE.MeshLambertMaterial {
  let byTex = grassMaterialCache.get(windUniform);
  if (!byTex) {
    byTex = new Map();
    grassMaterialCache.set(windUniform, byTex);
  }
  let mat = byTex.get(shellTex);
  if (!mat) {
    mat = createTexturedMat(shellTex, { vertexColors: true, alphaTest: 0.35, transparent: false });
    attachShellWindShader(mat, windUniform, GRASS_SWAY);
    byTex.set(shellTex, mat);
  }
  return mat;
}

/**
 * 建物・高架の影の中にある草パッチのインスタンスカラーを暗くする（影の外は白 = 元の色）
 * @param inst 草の InstancedMesh
 * @param clumps インスタンスと同じ順の草パッチ
 * @param field 影の場
 */
function applyGrassShadowShade(inst: THREE.InstancedMesh, clumps: GrassClumpPlacement[], field: ShadowField): void {
  const lit = new THREE.Color(1, 1, 1);
  const shaded = new THREE.Color(IN_SHADOW_BRIGHTNESS, IN_SHADOW_BRIGHTNESS, IN_SHADOW_BRIGHTNESS);
  clumps.forEach((c, i) => {
    inst.setColorAt(i, field.isShadowedAt(c.x, c.y) ? shaded : lit);
  });
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
}

/**
 * 多層シェルテクスチャリングによる草パッチを、全層を結合した InstancedMesh 1 個（1 ドローコール）で生成する
 * 根元ほど暗くし、葉先に向かって t^2 で GPU 頂点シェーダにより風になびく。パッチ数は opts.maxInstances まで間引く。
 * @param clumps 草パッチ配置配列
 * @param shellTex grass_shells.png テクスチャ（未ロード時は null）
 * @param opts シェル層設定
 * @param sharedWindUniform チャンク間で共有する風時間 uniform（省略時は新規作成）
 * @returns InstancedMesh を 1 個持つ Group（0 件時は null）
 */
export function buildGrassClumpGroup(
  clumps: GrassClumpPlacement[],
  shellTex: THREE.Texture | null,
  opts: GrassSliceOptions,
  sharedWindUniform?: WindUniform,
): THREE.Group | null {
  if (clumps.length === 0 || opts.sliceCount <= 0) return null;
  const selected = selectGrassInstancesForBudget(clumps, opts.maxInstances ?? Number.POSITIVE_INFINITY);
  const group = new THREE.Group();
  const windUniform = sharedWindUniform ?? { value: 0 };
  group.userData.gpuWindUniform = windUniform;
  const geo = createMergedGrassShellGeometry(opts, shellTex !== null);
  const inst = new THREE.InstancedMesh(geo, getSharedGrassMaterial(shellTex, windUniform), selected.length);
  const dummy = new THREE.Object3D();
  for (let idx = 0; idx < selected.length; idx++) {
    const c = selected[idx];
    dummy.position.set(c.x, c.z, c.y);
    dummy.rotation.set(0, c.rotationRad, 0);
    dummy.scale.set(c.scale, c.scaleY ?? c.scale, c.scale);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (opts.shadowField) applyGrassShadowShade(inst, selected, opts.shadowField);
  inst.computeBoundingSphere();
  group.add(inst);
  return group;
}
