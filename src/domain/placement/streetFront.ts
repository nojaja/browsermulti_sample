/**
 * マップの通り沿いの配置（日除け・のぼり旗・入口・スタンド看板）およびパーキング記述子をマップごとに 1 度だけ求める
 *
 * ワールド（スタンド看板の当たり判定・入口からの NPC の出現・パーキング駐車車両の配置）と描画（日除け・パーキングの静的メッシュ）が
 * 同じ配置を使うため、環境生成の結果をマップごとにキャッシュする。
 */

import { getProjectTerrainSurface } from '../road/roadCorridor';
import { getProjectRoadSurfaces, getProjectWalkSurface, standingHeight } from '../road/walkSurface';
import type { MapProject } from '../schema/mapSchema';
import { getProjectGroundSurface } from '../water/riverSurface';
import type { ParkingLotDescriptor } from './parkingLots';
import { buildGroundCarriagewayMask, buildProceduralEnvironment } from './proceduralStructures';
import { planStreetDressing, type StreetDressingPlan } from './streetDressing';

/** 地面の高さ */
export type StreetGroundFn = (x: number, y: number) => number;

/**
 * 地面の高さ（地上の車道・歩道・道路脇の斜面の上ではその上面、ほかは地形。高架の床版は含まない）
 * @param project マップ
 * @returns 地面の高さ
 */
export function createStreetGroundFn(project: MapProject): StreetGroundFn {
  if (project.terrainCells.length === 0) return () => 0;
  const surface = getProjectGroundSurface(project);
  const walk = getProjectWalkSurface(project);
  return (x, y) => standingHeight(walk, x, y, walk.heightAt(x, y), surface.meshHeightAt(x, y));
}

interface StreetFrontCacheEntry {
  plan: StreetDressingPlan;
  parkingLots: readonly ParkingLotDescriptor[];
  structures?: ProjectStructures;
}

/** マップ全域の建物と鉄塔 */
export type ProjectStructures = Pick<ReturnType<typeof buildProceduralEnvironment>, 'buildings' | 'latticeTowers'>;

/** 地形セルの無いマップの配置 */
const EMPTY_ENTRY: StreetFrontCacheEntry = {
  plan: { awnings: [], flags: [], entrances: [], signs: [], kickboards: [] },
  parkingLots: [],
};
const entryCache = new WeakMap<MapProject, StreetFrontCacheEntry>();

/**
 * マップごとの通り沿い配置とパーキング記述子を取得または生成する（地形セルの無いマップは空）
 * @param project マップ
 * @returns キャッシュエントリ
 */
function getOrBuildStreetFrontEntry(project: MapProject): StreetFrontCacheEntry {
  if (project.terrainCells.length === 0) return EMPTY_ENTRY;
  const cached = entryCache.get(project);
  if (cached) return cached;
  const surface = getProjectTerrainSurface(project);
  // 描画側（includeVisualDetails: true）とパーキングの車道重なり判定を一致させるため carriagewayMask を渡す
  const { buildings, latticeTowers, parkingLots } = buildProceduralEnvironment(project, {
    includeVisualDetails: false,
    cachedSurface: surface,
    cachedCarriagewayMask: buildGroundCarriagewayMask(project, surface),
  });
  const plan = planStreetDressing(buildings, getProjectRoadSurfaces(project), createStreetGroundFn(project));
  const entry: StreetFrontCacheEntry = { plan, parkingLots, structures: { buildings, latticeTowers } };
  entryCache.set(project, entry);
  return entry;
}

/**
 * マップの通り沿いの配置（地形セルの無いマップは空）
 * @param project マップ
 * @returns 配置（同じマップには同じオブジェクトを返す）
 */
export function getProjectStreetFront(project: MapProject): StreetDressingPlan {
  return getOrBuildStreetFrontEntry(project).plan;
}

/**
 * マップ上のパーキング記述子一覧（地形セルの無いマップは空）
 * 描画側（V3SceneBuilder）と同じ条件で生成・キャッシュされた配置を返す。
 * @param project マップ
 * @returns パーキング記述子配列
 */
export function getProjectParkingLots(project: MapProject): readonly ParkingLotDescriptor[] {
  return getOrBuildStreetFrontEntry(project).parkingLots;
}

/**
 * マップ全域の建物と鉄塔（描画の範囲を絞っていても、影・カラスの止まり場を全域から求めるため）
 *
 * 描画側の建物と同じ配置だが、外壁の柄にだけ使う「窓のない側面」は求めない
 * @param project マップ
 * @returns 建物と鉄塔（地形セルの無いマップは undefined）
 */
export function getProjectStructures(project: MapProject): ProjectStructures | undefined {
  return getOrBuildStreetFrontEntry(project).structures;
}
