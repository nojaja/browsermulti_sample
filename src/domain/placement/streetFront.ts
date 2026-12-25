/**
 * マップの通り沿いの配置（日除け・のぼり旗・入口・スタンド看板）およびパーキング記述子をマップごとに 1 度だけ求める
 *
 * ワールド（スタンド看板の当たり判定・入口からの NPC の出現・パーキング駐車車両の配置）と描画（日除け・パーキングの静的メッシュ）が
 * 同じ配置を使うため、環境生成の結果をマップごとにキャッシュする。
 */

import { getProjectTerrainSurface } from '../road/roadCorridor';
import { getProjectRoadSurfaces, getProjectWalkSurface } from '../road/walkSurface';
import type { MapProject } from '../schema/mapSchema';
import { getProjectGroundSurface } from '../water/riverSurface';
import type { ParkingLotDescriptor } from './parkingLots';
import { buildGroundCarriagewayMask, buildProceduralEnvironment } from './proceduralStructures';
import { planStreetDressing, type StreetDressingPlan } from './streetDressing';

/** 地面の高さ */
export type StreetGroundFn = (x: number, y: number) => number;

/**
 * 地面の高さ（地形と地上の車道・歩道の上面の高い方。高架の床版は含まない）
 * @param project マップ
 * @returns 地面の高さ
 */
export function createStreetGroundFn(project: MapProject): StreetGroundFn {
  const surface = project.terrainCells.length > 0 ? getProjectGroundSurface(project) : undefined;
  const walk = project.terrainCells.length > 0 ? getProjectWalkSurface(project) : null;
  return (x, y) => {
    const ground = surface ? surface.meshHeightAt(x, y) : 0;
    const paved = walk?.heightAt(x, y) ?? null;
    return paved !== null && paved > ground ? paved : ground;
  };
}

interface StreetFrontCacheEntry {
  plan: StreetDressingPlan;
  parkingLots: readonly ParkingLotDescriptor[];
}

const EMPTY_PLAN: StreetDressingPlan = { awnings: [], flags: [], entrances: [], signs: [], kickboards: [] };
const EMPTY_PARKING_LOTS: readonly ParkingLotDescriptor[] = [];
const entryCache = new WeakMap<MapProject, StreetFrontCacheEntry>();

/**
 * マップごとの通り沿い配置とパーキング記述子を取得または生成する
 * @param project マップ
 * @returns キャッシュエントリ
 */
function getOrBuildStreetFrontEntry(project: MapProject): StreetFrontCacheEntry {
  const cached = entryCache.get(project);
  if (cached) return cached;
  const surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined;
  // 描画側（includeVisualDetails: true）とパーキングの車道重なり判定を一致させるため carriagewayMask を渡す
  const { buildings, parkingLots } = buildProceduralEnvironment(project, {
    includeVisualDetails: false,
    cachedSurface: surface,
    cachedCarriagewayMask: buildGroundCarriagewayMask(project, surface),
  });
  const plan = planStreetDressing(buildings, getProjectRoadSurfaces(project), createStreetGroundFn(project));
  const entry: StreetFrontCacheEntry = { plan, parkingLots };
  entryCache.set(project, entry);
  return entry;
}

/**
 * マップの通り沿いの配置（地形セルの無いマップは空）
 * @param project マップ
 * @returns 配置（同じマップには同じオブジェクトを返す）
 */
export function getProjectStreetFront(project: MapProject): StreetDressingPlan {
  if (project.terrainCells.length === 0) return EMPTY_PLAN;
  return getOrBuildStreetFrontEntry(project).plan;
}

/**
 * マップ上のパーキング記述子一覧（地形セルの無いマップは空）
 * 描画側（V3SceneBuilder）と同じ条件で生成・キャッシュされた配置を返す。
 * @param project マップ
 * @returns パーキング記述子配列
 */
export function getProjectParkingLots(project: MapProject): readonly ParkingLotDescriptor[] {
  if (project.terrainCells.length === 0) return EMPTY_PARKING_LOTS;
  return getOrBuildStreetFrontEntry(project).parkingLots;
}
