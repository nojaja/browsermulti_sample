/**
 * カメラからの距離によるチャンク・草・細部の表示切り替え
 */
import * as THREE from 'three';
import { updateGiantVisions } from '../buildings/GiantVisionMesh';
import { updateV3AviationLights } from '../buildings/RooftopLayer';
import type { GrassSubCellEntry, V3ChunkRenderEntry } from './SceneTypes';

/** チャンク中心と注視点のチェビシェフ距離による描画上限 [m] */
export const CHUNK_CULL_RADIUS_METERS = 380;

/** 草を描くチャンクの距離 [m]（チャンク中心とのチェビシェフ距離。collision_dent_shadow_and_vehicle_tuning.md §4） */
export const GRASS_CULL_RADIUS_METERS = 150;

/** 草パッチを細分化カリングするサブセル幅 [m]（2x2分割でドローコール増を抑えつつカリング） */
export const GRASS_SUB_CELL_METERS = 100;

/** カメラ注目点から草サブセルを表示する距離 [m] */
const GRASS_SUB_CULL_RADIUS_METERS = 105;

/** カメラ注目点から草の影サブセルを表示する距離 [m] */
const GRASS_SHADOW_CULL_RADIUS_METERS = 75;

/** 近景ディテール（屋上影・日除け・足元AO・ガラス照り返し・のぼり旗）を表示する距離 [m] */
export const DETAIL_CULL_RADIUS_METERS = 360;

/** 近景ディテール距離カリングの対象メッシュ名 */
export const DETAIL_CULL_NAMES = new Set([
  'rooftopShadows',
  'streetAwnings',
  'footprintAo',
  'glassGlare',
  'noboriFlags',
]);

/**
 * チャンク内の草・草影サブセルの可視状態をカメラ距離に応じて更新する。
 * @param subCells 草サブセル一覧
 * @param camX カメラ注目 X (m)
 * @param camY カメラ注目 Y (m)
 */
function updateGrassSubCellsCulling(subCells: GrassSubCellEntry[], camX: number, camY: number): void {
  for (let i = 0; i < subCells.length; i++) {
    const sub = subCells[i];
    const subDist = Math.max(Math.abs(sub.centerX - camX), Math.abs(sub.centerY - camY));
    if (sub.grass) sub.grass.visible = subDist <= GRASS_SUB_CULL_RADIUS_METERS;
    if (sub.shadow) sub.shadow.visible = subDist <= GRASS_SHADOW_CULL_RADIUS_METERS;
  }
}

/**
 * 近景ディテールメッシュの可視状態を距離に応じて切り替える
 * @param objects 対象メッシュ一覧
 * @param dist チャンク中心と注視点のチェビシェフ距離 (m)
 */
function updateDetailObjectsCulling(objects: THREE.Object3D[] | undefined, dist: number): void {
  if (!objects) return;
  const visible = dist <= DETAIL_CULL_RADIUS_METERS;
  for (const obj of objects) obj.visible = visible;
}

/**
 * チャンク内の草グループおよびサブセルの可視状態を更新する
 * @param entry 対象チャンク
 * @param camX カメラ注目 X (m)
 * @param camY カメラ注目 Y (m)
 * @param dist チャンク中心と注視点のチェビシェフ距離 (m)
 */
function updateChunkGrassCulling(entry: V3ChunkRenderEntry, camX: number, camY: number, dist: number): void {
  if (!entry.grassGroup) return;
  const grassVisible = dist <= GRASS_CULL_RADIUS_METERS;
  entry.grassGroup.visible = grassVisible;
  if (grassVisible && entry.grassSubCells) {
    updateGrassSubCellsCulling(entry.grassSubCells, camX, camY);
  }
}

/**
 * カメラ位置に応じて描画範囲外の v3 チャンク・草グループを非表示カリングし、GPU 風時間を更新する
 * @param worldGroup v3 ワールドグループ
 * @param camX カメラ注目 X (m)
 * @param camY カメラ注目 Y (m)
 * @param elapsedSec 経過時間（秒）
 */
export function updateV3SceneCulling(worldGroup: THREE.Group, camX: number, camY: number, elapsedSec: number): void {
  const windUniform = worldGroup.userData.gpuWindUniform as { value: number } | undefined;
  if (windUniform) windUniform.value = elapsedSec;
  updateV3AviationLights(worldGroup, elapsedSec);
  updateGiantVisions(elapsedSec);
  const borderTex = worldGroup.userData.worldBorderTexture as THREE.Texture | undefined;
  if (borderTex) {
    borderTex.offset.x = (elapsedSec * 0.15) % 1;
    borderTex.offset.y = -(elapsedSec * 0.1) % 1;
  }
  const entries = worldGroup.userData.v3ChunkEntries as V3ChunkRenderEntry[] | undefined;
  if (!entries) return;
  for (const entry of entries) {
    const dist = Math.max(Math.abs(entry.centerX - camX), Math.abs(entry.centerY - camY));
    const chunkVisible = dist <= CHUNK_CULL_RADIUS_METERS;
    entry.group.visible = chunkVisible;
    if (!chunkVisible) continue;
    updateDetailObjectsCulling(entry.detailObjects, dist);
    updateChunkGrassCulling(entry, camX, camY, dist);
  }
}
