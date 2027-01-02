import * as THREE from 'three';
import { findTopPriorityArea } from '../../domain/placement/placement';
import type { ProceduralBuildingDescriptor } from '../../domain/placement/proceduralStructures';
import { aviationLightPositions } from '../../domain/placement/rooftopMesh';
import type { RooftopPlan } from '../../domain/placement/rooftopPlan';
import type { MapProject } from '../../domain/schema/mapSchema';
import type { RooftopMeshInput } from '../geometry/ProceduralMeshBuilder';
import {
  type AviationLightUniforms,
  createAviationLightUniforms,
  createAviationLightsMesh,
  setAviationLightLook,
  setAviationLightTime,
} from '../lighting/AviationLights';
import { sharedRooftopPlan } from './RooftopPlans';

/**
 * 屋上設備・航空障害灯をシーンへ組み込む（visual_update_daytime_tokyo.md §5）
 */

/** 屋上の描画オプション（src/engine の RooftopFeatureOptions と同じ形） */
export interface RooftopOptions {
  /** 屋上設備・縁の帯を描くか */
  equipment: boolean;
  /** チャンクあたりの三角形の上限 */
  triangleBudget: number;
  /** パラペット・目地を描くか（Low は描かない） */
  parapets: boolean;
  /** 航空障害灯を描くか */
  aviationLights: boolean;
}

/** 航空障害灯の既定の見た目（昼） */
const DEFAULT_AVIATION_RADIUS = 1;
const DEFAULT_AVIATION_INTENSITY = 1;

/** ワールド座標のバイオーム ID */
export type BiomeLookup = (x: number, y: number) => string;

/**
 * マップのゾーニングからバイオームを引く関数を作る
 * @param project マッププロジェクト
 * @returns バイオームを引く関数（ゾーニング外は空文字）
 */
export function createBiomeLookup(project: MapProject): BiomeLookup {
  return (x, y) => findTopPriorityArea(project.zoningAreas, x, y)?.biome ?? '';
}

/**
 * チャンク内の建物の屋上設備を配置して、屋根メッシュへ渡す形にする
 * @param buildings チャンク内の建物
 * @param biomeAt バイオームを引く関数
 * @param triangleBudget チャンクあたりの三角形の上限
 * @param parapets パラペット・目地を描くか
 * @returns 屋根メッシュへの入力
 */
export function planChunkRooftops(
  buildings: ReadonlyArray<ProceduralBuildingDescriptor>,
  biomeAt: BiomeLookup,
  triangleBudget: number,
  parapets = true,
): RooftopMeshInput {
  const plans = buildings
    .map((b) => sharedRooftopPlan(b, biomeAt(b.x, b.y)))
    .filter((p): p is RooftopPlan => p !== null);
  return { plans, triangleBudget, parapets };
}

/**
 * 建物の航空障害灯のメッシュを作る
 * @param buildings 建物
 * @param biomeAt バイオームを引く関数（屋上設備を描かないときは null）
 * @param shared ほかの灯と大きさ・強さ・点滅をそろえる uniform（任意）
 * @returns メッシュ（灯が無ければ null）
 */
export function buildAviationLights(
  buildings: ReadonlyArray<ProceduralBuildingDescriptor>,
  biomeAt: BiomeLookup | null,
  shared?: AviationLightUniforms,
): THREE.InstancedMesh | null {
  return createAviationLightsMesh(
    buildings.flatMap((b) => aviationLightPositions(b, biomeAt ? sharedRooftopPlan(b, biomeAt(b.x, b.y)) : null)),
    DEFAULT_AVIATION_RADIUS,
    DEFAULT_AVIATION_INTENSITY,
    shared,
  );
}

/**
 * チャンクごとに作る航空障害灯がそろって使う uniform を用意し、大きさ・点滅の更新がワールドから届くようにする
 * @param worldGroup ワールド
 * @returns uniform
 */
export function shareAviationLightUniforms(worldGroup: THREE.Group): AviationLightUniforms {
  const uniforms = createAviationLightUniforms(DEFAULT_AVIATION_RADIUS, DEFAULT_AVIATION_INTENSITY);
  const holder = new THREE.Object3D();
  holder.userData.aviationUniforms = uniforms;
  worldGroup.userData.aviationLights = holder;
  return uniforms;
}

/**
 * 全建物の航空障害灯を 1 つの InstancedMesh にしてワールドへ加える
 * @param worldGroup ワールド
 * @param buildings 全建物
 * @param biomeAt バイオームを引く関数（屋上の配置を描画と同じにして、ヘリポートを探す。屋上設備を描かないときは null）
 * @returns 加えたメッシュ（灯が無ければ null）
 */
export function addAviationLights(
  worldGroup: THREE.Group,
  buildings: ReadonlyArray<ProceduralBuildingDescriptor>,
  biomeAt: BiomeLookup | null,
): THREE.InstancedMesh | null {
  const mesh = buildAviationLights(buildings, biomeAt);
  if (!mesh) return null;
  worldGroup.add(mesh);
  worldGroup.userData.aviationLights = mesh;
  return mesh;
}

/**
 * ワールドの航空障害灯の大きさ・強さを時間帯に合わせる
 * @param worldGroup ワールド
 * @param radius 半径 [m]
 * @param intensity 強さ
 */
export function setV3AviationLightLook(worldGroup: THREE.Object3D, radius: number, intensity: number): void {
  const mesh = worldGroup.userData.aviationLights as THREE.Object3D | undefined;
  if (mesh) setAviationLightLook(mesh, radius, intensity);
}

/**
 * ワールドの航空障害灯の点滅の時間を進める
 * @param worldGroup ワールド
 * @param elapsedSec 経過時間 [s]
 */
export function updateV3AviationLights(worldGroup: THREE.Object3D, elapsedSec: number): void {
  const mesh = worldGroup.userData.aviationLights as THREE.Object3D | undefined;
  if (mesh) setAviationLightTime(mesh, elapsedSec);
}
