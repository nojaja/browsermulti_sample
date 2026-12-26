/**
 * 地形・道路・建物・アイテムのシーン記述子の生成
 */
import {
  type ProceduralEnvironmentResult,
  type TerrainSurface,
  buildProceduralEnvironment,
  buildTerrainChunkMeshVertices,
  getProjectTerrainSurface,
  resolveWorldObjects,
} from '../../domain/index';
import {
  buildGroundCarriagewayMask,
  buildProjectDualWaterCells,
  collectRetainingWalls,
  generateProceduralEnvironment,
} from '../../domain/placement/proceduralStructures';
import type { DeckFittings } from '../../domain/road/deckFittings';
import type { ExpresswaySign } from '../../domain/road/expressway';
import { type GroundFootprint, getRoadFootprint } from '../../domain/road/groundFootprint';
import type { WallGuardrail } from '../../domain/road/network/WallGuardrails';
import { buildProjectRoadGeometry } from '../../domain/road/projectRoads';
import type { ViaductDeckOutline, ViaductPillarBox } from '../../domain/road/viaductStructure';
import type { MapProject, RetainingWallDescriptor } from '../../domain/schema/mapSchema';

export interface PreviewSceneDescriptor {
  terrainVertices: Float32Array[];
  roadVertices: Float32Array;
  sidewalkVertices: Float32Array;
  /** 車道・歩道の三角形ごとに、地上の道路の路面なら 1（省略時は地面からの高さだけで高架を見分ける） */
  roadOnGround?: Uint8Array;
  sidewalkOnGround?: Uint8Array;
  lineVertices: Float32Array;
  decalVertices: Float32Array;
  /** 東京らしい白い路面標示（visual_update_daytime_tokyo_spec §4.2） */
  markingVertices: Float32Array;
  /** 路面の色付き層（同 §4.4） */
  tintVertices: Float32Array;
  tintColors: Float32Array;
  /** 中央分離帯の植栽帯（同 §4.3） */
  planterVertices: Float32Array;
  planterColors: Float32Array;
  railSleeperVertices?: Float32Array;
  railTrackVertices?: Float32Array;
  viaductPillarCapVertices?: Float32Array;
  viaductStructureVertices: Float32Array;
  /** 高架の床版の外形（桁の縞の影と高架下の判定。visual_update_daytime_tokyo_spec §7.5） */
  viaductDecks: ViaductDeckOutline[];
  /** 高架の橋脚（橋脚の影。visual_update_daytime_tokyo_spec §7.5） */
  viaductPillars: ViaductPillarBox[];
  /** 高速道路の標識（無ければ省略。road_geometry_and_junction §9.7） */
  expresswaySigns?: ExpresswaySign[];
  /** 高架道路の防音壁と照明柱（無ければ省略。同 §9.8） */
  deckFittings?: DeckFittings;
  /** 道路・歩道・道路脇の斜面が覆う範囲（地面をこの下へ下げる。terrain_elevation_and_road_draping §6.5） */
  footprint?: GroundFootprint;
  /** 道路脇の斜面（同 §6.5） */
  slopeVertices?: Float32Array;
  /** 擁壁の上の白いガードレール（同 §6.6） */
  wallGuardrails?: WallGuardrail[];
  crosswalkDecals: Array<{ kind: string; x: number; y: number; z: number; angle: number; width?: number }>;
  pickupMarkers: Array<{ id: string; kind: string; x: number; y: number; z: number }>;
  proceduralEnv: ProceduralEnvironmentResult;
}

/**
 * 配置オブジェクトのワールド標高 Z を解決する
 * @param project マッププロジェクト
 * @param obj 配置オブジェクト
 * @param hasTerrain 地形セルがあるか
 * @param surface 事前計算済みの地形表面（任意）
 * @returns 標高 (m)
 */
function resolveObjectZ(
  project: MapProject,
  obj: ReturnType<typeof resolveWorldObjects>[number],
  hasTerrain: boolean,
  surface?: TerrainSurface,
): number {
  if (obj.heightMode === 'manual' || !hasTerrain || project.precomputed?.objectZPrebaked) return obj.z;
  return (surface ?? getProjectTerrainSurface(project)).meshHeightAt(obj.x, obj.y);
}

/**
 * ワールドオブジェクトのうちアイテム位置マーカーを収集する
 * @param project マッププロジェクト
 * @param surface 事前計算済みの地形表面（任意）
 * @returns アイテム配置位置マーカー
 */
function collectPickupMarkers(project: MapProject, surface?: TerrainSurface): PreviewSceneDescriptor['pickupMarkers'] {
  const pickupMarkers: PreviewSceneDescriptor['pickupMarkers'] = [];
  const hasTerrain = project.terrainCells.length > 0;
  for (const obj of resolveWorldObjects(project)) {
    if (!obj.kind.startsWith('pickup')) continue;
    const resolvedZ = resolveObjectZ(project, obj, hasTerrain, surface);
    pickupMarkers.push({ id: obj.id, kind: obj.kind, x: obj.x, y: obj.y, z: resolvedZ });
  }
  return pickupMarkers;
}

/**
 * 地形メッシュ・道路・配置が共通で参照する地形表面を返す
 * @param project マッププロジェクト
 * @returns 地上道路の道路帯で崖をスロープ化した地形表面（地形セルが空なら undefined = 平坦）
 */
function resolveTerrainSurface(project: MapProject): TerrainSurface | undefined {
  return project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined;
}

/**
 * 全チャンクの地形メッシュ
 * @param project マッププロジェクト
 * @param surface 地形表面（地形セルが空なら undefined = 平坦）
 * @param footprint 道路が覆う範囲
 * @param chunkKeysFilter 構築対象チャンクキー集合
 * @returns チャンク（行優先）ごとの頂点
 */
function chunkTerrainVertices(
  project: MapProject,
  surface: TerrainSurface | undefined,
  footprint: GroundFootprint | undefined,
  chunkKeysFilter?: Set<string>,
): Float32Array[] {
  const out: Float32Array[] = [];
  const { chunksX, chunksY } = project.spec;
  for (let cy = 0; cy < chunksY; cy++) {
    for (let cx = 0; cx < chunksX; cx++) {
      if (chunkKeysFilter && !chunkKeysFilter.has(`${cx},${cy}`)) {
        out.push(new Float32Array(0));
      } else {
        out.push(buildTerrainChunkMeshVertices(project, cx, cy, surface, footprint));
      }
    }
  }
  return out;
}

/**
 * 道路脇の斜面に掛かる草と木を、斜面の高さに合わせる
 * @param env 生成済みの環境（草と木の高さを書き換える）
 * @param footprint 道路・歩道・道路脇の斜面が覆う範囲
 */
export function settlePlants(env: ProceduralEnvironmentResult, footprint: GroundFootprint | undefined): void {
  if (!footprint) return;
  for (const plants of [env.grassClumps, env.parkTrees ?? [], env.forestCrowns ?? []]) {
    for (const plant of plants) plant.z = footprint.heightAt(plant.x, plant.y) ?? plant.z;
  }
}

/** 同じ編集内容で再利用できる道路・水面・車道マスク・擁壁の記述子 */
export interface PreviewDescriptorCache {
  geometry?: ReturnType<typeof buildProjectRoadGeometry>;
  water?: ReturnType<typeof buildProjectDualWaterCells>;
  carriagewayMask?: ReturnType<typeof buildGroundCarriagewayMask>;
  retainingWalls?: RetainingWallDescriptor[];
}

/**
 * 実ゲームプレビュー用の 25m 地形・4レイヤー道路・建物・アイテム配置記述子を生成する
 * @param project マッププロジェクト
 * @param chunkKeysFilter 構築対象チャンクキー集合（省略時は全チャンク）
 * @returns シーン記述子
 */
export function buildPreviewSceneDescriptor(
  project: MapProject,
  chunkKeysFilter?: Set<string>,
): PreviewSceneDescriptor {
  const proceduralEnv = buildProceduralEnvironment(project, { chunkKeysFilter });
  return collectSceneDescriptor(project, proceduralEnv, chunkKeysFilter);
}

/**
 * 編集プレビューの環境をチャンクごとに生成し、入力処理に制御を返す
 * @param project マッププロジェクト
 * @param chunkKeysFilter 構築対象チャンク
 * @param cache 編集内容が変わるまで使う道路と水面のキャッシュ
 * @param yieldToMain スライスを終了して中断の有無を確認する処理
 * @returns シーン記述子
 */
export async function buildPreviewSceneDescriptorInSlices(
  project: MapProject,
  chunkKeysFilter: Set<string> | undefined,
  cache: PreviewDescriptorCache,
  yieldToMain: () => Promise<void>,
): Promise<PreviewSceneDescriptor> {
  const surface = resolveTerrainSurface(project);
  cache.water ??= buildProjectDualWaterCells(project);
  await yieldToMain();
  cache.carriagewayMask ??= buildGroundCarriagewayMask(project, surface);
  await yieldToMain();
  cache.retainingWalls ??= collectRetainingWalls(project, surface);
  await yieldToMain();
  const iterator = generateProceduralEnvironment(project, {
    chunkKeysFilter,
    cachedSurface: surface,
    cachedDualWaterCells: cache.water,
    cachedCarriagewayMask: cache.carriagewayMask,
    skipGlobalWaterAndWalls: true,
  });
  let step = iterator.next();
  while (!step.done) {
    await yieldToMain();
    step = iterator.next();
  }
  const env = step.value;
  // 道路側の擁壁を後で足すので、キャッシュの配列そのものは渡さない
  env.retainingWalls = cache.retainingWalls.slice();
  return collectSceneDescriptor(project, env, chunkKeysFilter, cache);
}

/**
 * 生成した環境と道路・地形を共通のシーン記述子へまとめる
 * @param project マッププロジェクト
 * @param proceduralEnv 生成済みの環境
 * @param chunkKeysFilter 構築対象チャンク
 * @param roadCache 編集プレビューの道路キャッシュ
 * @returns シーン記述子
 */
function collectSceneDescriptor(
  project: MapProject,
  proceduralEnv: ProceduralEnvironmentResult,
  chunkKeysFilter?: Set<string>,
  roadCache?: PreviewDescriptorCache,
): PreviewSceneDescriptor {
  const surface = resolveTerrainSurface(project);
  const road = roadCache?.geometry ?? buildProjectRoadGeometry(project, surface);
  if (roadCache) roadCache.geometry = road;
  const footprint = surface && getRoadFootprint(road);
  const terrainVertices = chunkTerrainVertices(project, surface, footprint, chunkKeysFilter);
  for (const wall of road.retainingWalls) proceduralEnv.retainingWalls.push(wall);
  settlePlants(proceduralEnv, footprint);
  const pickupMarkers = collectPickupMarkers(project, surface);
  return {
    terrainVertices,
    roadVertices: road.layer1RoadVertices,
    sidewalkVertices: road.layer1SidewalkVertices,
    roadOnGround: road.layer1RoadOnGround,
    sidewalkOnGround: road.layer1SidewalkOnGround,
    lineVertices: road.layer2LineVertices,
    decalVertices: road.layer3DecalVertices,
    markingVertices: road.layer3MarkingVertices,
    tintVertices: road.layer3TintVertices,
    tintColors: road.layer3TintColors,
    planterVertices: road.medianPlanterVertices,
    planterColors: road.medianPlanterColors,
    railSleeperVertices: road.railSleeperVertices,
    railTrackVertices: road.railTrackVertices,
    viaductPillarCapVertices: road.viaductPillarCapVertices,
    viaductStructureVertices: road.viaductStructureVertices,
    viaductDecks: road.viaductDecks,
    viaductPillars: road.viaductPillars,
    expresswaySigns: road.expresswaySigns,
    deckFittings: road.deckFittings,
    footprint,
    slopeVertices: road.roadsideSlopeVertices,
    wallGuardrails: road.wallGuardrails,
    crosswalkDecals: road.layer3DecalPlacements,
    pickupMarkers,
    proceduralEnv,
  };
}
