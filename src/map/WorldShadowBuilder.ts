import * as THREE from 'three';
import type { GrassClumpPlacement } from '../../domain/index';
import {
  computeProjectedShadowPolygon,
  SHADOW_DIR,
  SHADOW_GROUND_OFFSET,
  SHADOW_LENGTH_PER_METER,
  type ShadowCaster,
} from '../../domain/placement/projectedShadow';
import { selectGrassInstancesForBudget } from './ProceduralMeshBuilder';
import { createRadialAlphaTexture } from './ProceduralTextures';

/**
 * ワールドの投影シャドウの描画（collision_dent_shadow_and_vehicle_tuning_spec §3）
 *
 * 建物・高架・草・配置物の影を、地面に貼った半透明の黒いポリゴンで描く。
 * 全ての影のマテリアルはステンシルで 1 画素 1 回だけ描き、重なった影が二重に濃くならないようにする
 * （WebGLRenderer は stencil: true で生成すること）。
 */

/** 影の不透明度 */
export const WORLD_SHADOW_OPACITY = 0.3;
/** 影の描画順（地面・道路の後、車両・人物の前） */
const WORLD_SHADOW_RENDER_ORDER = 2;

/** 地面の高さ（地形と地上の車道・歩道の上面の高い方） */
export type GroundHeightFn = (x: number, y: number) => number;

/**
 * 影マテリアル共通のパラメータ（ステンシルで 1 回だけ描く半透明の黒）
 * @returns マテリアルパラメータ
 */
function shadowMaterialParams(): THREE.MeshBasicMaterialParameters {
  return {
    color: 0x000000,
    transparent: true,
    opacity: WORLD_SHADOW_OPACITY,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.NotEqualStencilFunc,
    stencilZPass: THREE.ReplaceStencilOp,
  };
}

let sharedShadowMaterial: THREE.MeshBasicMaterial | null = null;
let sharedGrassShadowMaterial: THREE.MeshBasicMaterial | null = null;

/**
 * 建物・高架・配置物の影の共有マテリアル
 * @returns マテリアル
 */
export function getWorldShadowMaterial(): THREE.MeshBasicMaterial {
  sharedShadowMaterial ??= new THREE.MeshBasicMaterial(shadowMaterialParams());
  return sharedShadowMaterial;
}

/**
 * 草の影の共有マテリアル（円形の alphaTest で縁を切る。半透明の縁はステンシルを汚すため使わない）
 * @returns マテリアル
 */
function getGrassShadowMaterial(): THREE.MeshBasicMaterial {
  if (sharedGrassShadowMaterial) return sharedGrassShadowMaterial;
  const tex = createRadialAlphaTexture(16, (r) => (r < 1 ? 1 : 0));
  sharedGrassShadowMaterial = new THREE.MeshBasicMaterial({ ...shadowMaterialParams(), map: tex, alphaTest: 0.5 });
  return sharedGrassShadowMaterial;
}

/**
 * 三角形頂点列から影メッシュを作る
 * @param verts 三角形頂点列（[x, 高さ, y]）
 * @returns 影メッシュ（空なら null）
 */
export function buildShadowTrianglesMesh(verts: Float32Array): THREE.Mesh | null {
  if (verts.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, getWorldShadowMaterial());
  mesh.renderOrder = WORLD_SHADOW_RENDER_ORDER;
  return mesh;
}

/**
 * 影を落とす物体（建物・配置物）の影メッシュ（凸包を扇形に三角形分割して地面に貼る）
 * @param casters 影を落とす物体
 * @param groundAt 地面の高さ
 * @returns 影メッシュ（空なら null）
 */
export function buildShadowCastersMesh(casters: ShadowCaster[], groundAt: GroundHeightFn): THREE.Mesh | null {
  const out: number[] = [];
  for (const c of casters) {
    const poly = computeProjectedShadowPolygon(c.polygon, c.height);
    if (poly.length < 3) continue;
    const ys = poly.map(([x, y]) => groundAt(x, y) + SHADOW_GROUND_OFFSET);
    for (let i = 1; i + 1 < poly.length; i++) {
      out.push(poly[0][0], ys[0], poly[0][1]);
      out.push(poly[i][0], ys[i], poly[i][1]);
      out.push(poly[i + 1][0], ys[i + 1], poly[i + 1][1]);
    }
  }
  return buildShadowTrianglesMesh(new Float32Array(out));
}

/**
 * 草パッチごとの円形の影（草の高さに応じて太陽と反対へずらす）
 * @param clumps 草パッチ
 * @param widthMeters 草パッチの幅 [m]
 * @param heightMeters 草の高さ [m]
 * @param maxInstances 描画上限（草本体と同じ間引きを使う）
 * @returns 影の InstancedMesh（0 件なら null）
 */
export function buildGrassShadowMesh(
  clumps: GrassClumpPlacement[],
  widthMeters: number,
  heightMeters: number,
  maxInstances = Number.POSITIVE_INFINITY,
): THREE.InstancedMesh | null {
  const selected = selectGrassInstancesForBudget(clumps, maxInstances);
  if (selected.length === 0) return null;
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const inst = new THREE.InstancedMesh(geo, getGrassShadowMaterial(), selected.length);
  const dummy = new THREE.Object3D();
  selected.forEach((c, i) => {
    // 草本体に隠れないよう、草の高さいっぱいの長さでずらす（shadow_sfx_and_casual_controls_spec §1.3）
    const len = heightMeters * (c.scaleY ?? c.scale) * SHADOW_LENGTH_PER_METER;
    const size = widthMeters * c.scale * 0.9;
    dummy.position.set(c.x + SHADOW_DIR.x * len, c.z + SHADOW_GROUND_OFFSET, c.y + SHADOW_DIR.y * len);
    dummy.scale.set(size, 1, size);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  });
  inst.instanceMatrix.needsUpdate = true;
  inst.computeBoundingSphere();
  inst.renderOrder = WORLD_SHADOW_RENDER_ORDER;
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
