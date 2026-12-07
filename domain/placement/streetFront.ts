/**
 * マップの通り沿いの配置（日除け・のぼり旗・入口・スタンド看板）をマップごとに 1 度だけ求める（Phase 7 フィードバック）
 *
 * ワールド（スタンド看板の当たり判定・入口からの NPC の出現）と描画（日除けの静的メッシュ）が同じ配置を使うため、
 * 建物の配置（見た目の細部を除いた生成。建物の位置・形は細部の有無で変わらない）からマップごとにキャッシュする。
 */

import { getProjectRoadSurfaces, getProjectWalkSurface } from '../road/walkSurface';
import { getProjectTerrainSurface } from '../road/roadCorridor';
import type { MapProject } from '../schema/mapSchema';
import { buildProceduralEnvironment } from './proceduralStructures';
import { planStreetDressing, type StreetDressingPlan } from './streetDressing';

/** 地面の高さ */
export type StreetGroundFn = (x: number, y: number) => number;

/**
 * 地面の高さ（地形と地上の車道・歩道の上面の高い方。高架の床版は含まない）
 * @param project マップ
 * @returns 地面の高さ
 */
export function createStreetGroundFn(project: MapProject): StreetGroundFn {
  const surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined;
  const walk = project.terrainCells.length > 0 ? getProjectWalkSurface(project) : null;
  return (x, y) => {
    const ground = surface ? surface.meshHeightAt(x, y) : 0;
    const paved = walk?.heightAt(x, y) ?? null;
    return paved !== null && paved > ground ? paved : ground;
  };
}

const EMPTY_PLAN: StreetDressingPlan = { awnings: [], flags: [], entrances: [], signs: [] };
const planCache = new WeakMap<MapProject, StreetDressingPlan>();

/**
 * マップの通り沿いの配置（地形セルの無いマップは空）
 * @param project マップ
 * @returns 配置（同じマップには同じオブジェクトを返す）
 */
export function getProjectStreetFront(project: MapProject): StreetDressingPlan {
  if (project.terrainCells.length === 0) return EMPTY_PLAN;
  const cached = planCache.get(project);
  if (cached) return cached;
  const { buildings } = buildProceduralEnvironment(project, { includeVisualDetails: false });
  const plan = planStreetDressing(buildings, getProjectRoadSurfaces(project), createStreetGroundFn(project));
  planCache.set(project, plan);
  return plan;
}
