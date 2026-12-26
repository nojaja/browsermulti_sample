import * as THREE from 'three';
import { buildGroundCarriagewayMask, buildProceduralEnvironment, buildTerrainChunkMeshVertices } from '../domain/index';
import { collectCrowRoostCandidates, collectGapRoosts, createCrowPerchFn } from '../domain/placement/crowRoosts';
import { sampleSidewalkFrontage } from '../domain/placement/sidewalkFrontage';
import { planStreetDressing } from '../domain/placement/streetDressing';
import { type ProjectStructures, getProjectStructures } from '../domain/placement/streetFront';
import { type StreetLightPlacement, planStreetLights } from '../domain/placement/streetLights';
import { type StreetTreePlacement, planStreetTrees } from '../domain/placement/streetTrees';
import { planSubwayEntrances } from '../domain/placement/subwayEntrances';
import { type BusStopPlacement, planBusStops } from '../domain/road/busStops';
import { getProjectRoadSurfaces } from '../domain/road/walkSurface';
import { type MapProject, projectPlayableBounds } from '../domain/schema/mapSchema';
import type { CrowRoost } from '../domain/vfx/crows';
import {
  addProceduralEnvironment,
  buildChunkEnvGroup,
  maybeYieldToMain,
  proceduralEnvExtra,
  splitEnvByChunk,
} from './scene/ChunkEnvironment';
import {
  addTerrainChunkMesh,
  addTerrainMeshes,
  createTerrainMaterial,
  ensureChunkEntry,
  pushByChunk,
  reusableChunkFilter,
} from './scene/ChunkMeshes';
import { addSceneRoads } from './scene/RoadLayers';
import { addRoadside } from './scene/RoadsideLayer';
import {
  addChunkBuildingLights,
  addDeckFittings,
  addExpresswaySigns,
  addSceneLights,
  addSubwayEntrances,
  addTrafficSignals,
  planChunkBuildingLights,
} from './scene/SceneLights';
import { createShadowGroundFn, sceneShadows } from './scene/SceneShadows';
import type {
  ChunkBuildingLights,
  PopulateV3SceneOptions,
  PreviewSceneDescriptor,
  V3ChunkRenderEntry,
  V3StreamSceneCache,
} from './scene/SceneTypes';
import { addWorldBorderWalls } from './scene/WorldBorder';
import { buildPreviewSceneDescriptor, buildPreviewSceneDescriptorInSlices, settlePlants } from './V3RuntimeBridge';
import type { GroundHeightFn } from './WorldShadowBuilder';

export {
  type GrassSubCellEntry,
  type PopulateV3SceneOptions,
  type V3ChunkRenderEntry,
  type V3PreviewSceneCache,
  type V3StreamSceneCache,
} from './scene/SceneTypes';
export {
  addChunkedTintMesh,
  addChunkedTriangleMesh,
  addTerrainChunkMesh,
  addTerrainMeshes,
  createTerrainMaterial,
  ensureChunkEntry,
  pushByChunk,
  splitRoadTrianglesByElevation,
  splitTrianglesByChunk,
  strideOffsets,
  terrainHeightColors,
  toChunkIdx,
  triangleOffsets,
} from './scene/ChunkMeshes';
export { addElevatedShadows, buildSceneShadowField } from './scene/SceneShadows';
export { addRoadLayers } from './scene/RoadLayers';
export {
  CHUNK_CULL_RADIUS_METERS,
  DETAIL_CULL_RADIUS_METERS,
  GRASS_CULL_RADIUS_METERS,
  updateV3SceneCulling,
} from './scene/ChunkCulling';
export {
  addProceduralEnvironment,
  buildChunkGrassGroup,
  maybeYieldToMain,
  proceduralEnvExtra,
  splitEnvByChunk,
} from './scene/ChunkEnvironment';
export { addSceneLights } from './scene/SceneLights';
export { addWorldBorderWalls, createWorldBorderTexture } from './scene/WorldBorder';

/** カラスの街路の止まり場の候補の間隔と交差点側の空き [m] */
const CROW_STREET_SPACING_METERS = 40;

const CROW_STREET_END_MARGIN_METERS = 10;

/**
 * アイテム配置位置マーカー（プレビュー用、実ゲームでは SpriteStackRenderer が描画）
 * @param worldGroup 追加先
 * @param markers マーカー位置
 */
export function addPickupMarkers(worldGroup: THREE.Group, markers: PreviewSceneDescriptor['pickupMarkers']): void {
  const pickupGeo = new THREE.BoxGeometry(1.5, 1.5, 1.5);
  const pickupMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  for (const pk of markers) {
    const marker = new THREE.Mesh(pickupGeo, pickupMat);
    marker.name = 'pickupMarker';
    marker.position.set(pk.x, pk.z + 1.0, pk.y);
    worldGroup.add(marker);
  }
}

/**
 * アイテムマーカーを描画対象チャンクへ追加し、地形と一緒にカリングする
 * @param worldGroup ワールド
 * @param entries チャンクエントリ辞書
 * @param markers アイテム位置
 * @param filter 描画対象のチャンク
 */
function addScenePickupMarkers(
  worldGroup: THREE.Group,
  entries: Map<string, V3ChunkRenderEntry>,
  markers: PreviewSceneDescriptor['pickupMarkers'],
  filter?: Set<string>,
): void {
  if (!filter) {
    addPickupMarkers(worldGroup, markers);
    return;
  }
  const byChunk = new Map<string, PreviewSceneDescriptor['pickupMarkers']>();
  for (const marker of markers) pushByChunk(byChunk, marker);
  for (const [key, list] of byChunk) {
    if (!filter.has(key)) continue;
    const [cx, cy] = key.split(',').map(Number);
    addPickupMarkers(ensureChunkEntry(entries, worldGroup, cx, cy).group, list);
  }
}

/**
 * マップ全域の街灯位置を求め、編集内容が変わるまで再利用する
 * @param project マップ
 * @param options シーン構築の指定
 * @param groundAt 地面の高さ
 * @returns 街灯位置
 */
function sceneStreetLights(
  project: MapProject,
  options: PopulateV3SceneOptions,
  groundAt: GroundHeightFn,
): StreetLightPlacement[] {
  if (!options.streetLights) return [];
  const cache = options.preview?.cache;
  if (!cache) return planStreetLights(project, groundAt);
  cache.streetLights ??= planStreetLights(project, groundAt);
  return cache.streetLights;
}

/**
 * マップ全域の4車線道路上のバス停位置を求め、編集内容が変わるまで再利用する
 * @param project マップ
 * @param options シーン構築の指定
 * @param groundAt 地面の高さ
 * @returns バス停位置
 */
function sceneBusStops(
  project: MapProject,
  options: PopulateV3SceneOptions,
  groundAt: GroundHeightFn,
): BusStopPlacement[] {
  const cache = options.preview?.cache;
  if (!cache) return planBusStops(project, groundAt);
  cache.busStops ??= planBusStops(project, groundAt);
  return cache.busStops;
}

/**
 * マップ全域の街路樹の位置を求め、編集内容が変わるまで再利用する
 * @param project マップ
 * @param options シーン構築の指定
 * @param groundAt 地面の高さ
 * @param busStops バス停（標識柱を避ける）
 * @returns 街路樹（公園の木を描かない設定なら空）
 */
function sceneStreetTrees(
  project: MapProject,
  options: PopulateV3SceneOptions,
  groundAt: GroundHeightFn,
  busStops: readonly BusStopPlacement[],
): StreetTreePlacement[] {
  if (!options.parkTrees) return [];
  const cached = options.preview?.cache.streetTrees;
  if (cached) return cached;
  const poles = busStops.map((b) => ({ x: b.poleX, y: b.poleY }));
  const surfaces = project.terrainCells.length > 0 ? getProjectRoadSurfaces(project) : undefined;
  const trees = planStreetTrees(project, groundAt, poles, surfaces);
  if (options.preview) options.preview.cache.streetTrees = trees;
  return trees;
}

/**
 * カラスの止まり場の候補（陸屋根の屋上・歩道・ビルの間の空き地。visual_update_daytime_tokyo_spec §9.1）
 * @param project マッププロジェクト
 * @param buildings 建物
 * @param groundAt 地面の高さ
 * @returns 候補
 */
export function collectSceneCrowRoosts(
  project: MapProject,
  buildings: PreviewSceneDescriptor['proceduralEnv']['buildings'],
  groundAt: GroundHeightFn,
): CrowRoost[] {
  const frontage = sampleSidewalkFrontage(project, CROW_STREET_SPACING_METERS, CROW_STREET_END_MARGIN_METERS);
  const area = projectPlayableBounds(project);
  const candidates = collectCrowRoostCandidates(buildings, frontage, groundAt, area);
  // ビルの間の空き地（路地）にも止まらせる（歩道の範囲は地形セルのあるマップでだけ求まる）
  if (project.terrainCells.length > 0) {
    candidates.push(...collectGapRoosts(buildings, getProjectRoadSurfaces(project), groundAt, area));
  }
  return candidates;
}

/**
 * カラスの止まり場の候補と、1 羽ずつの止まる面の高さをワールドへ置く
 * @param worldGroup ワールド
 * @param project マッププロジェクト
 * @param buildings 建物
 * @param groundAt 地面の高さ
 */
function addSceneCrowRoosts(
  worldGroup: THREE.Group,
  project: MapProject,
  buildings: PreviewSceneDescriptor['proceduralEnv']['buildings'],
  groundAt: GroundHeightFn,
): void {
  worldGroup.userData.crowRoostCandidates = collectSceneCrowRoosts(project, buildings, groundAt);
  if (project.terrainCells.length === 0) return;
  worldGroup.userData.crowPerchAt = createCrowPerchFn(groundAt, getProjectRoadSurfaces(project));
}

/**
 * 影の場とカラスの止まり場を求める建物と鉄塔。
 * チャンクの読み込みを続ける場合は、後から読み込む範囲も含むマップ全域を使う（作り直さないため）
 * @param project マッププロジェクト
 * @param desc シーン記述子（構築する範囲の建物を持つ）
 * @param options 構築する範囲の指定
 * @returns 建物と鉄塔
 */
function sceneStructures(
  project: MapProject,
  desc: PreviewSceneDescriptor,
  options: PopulateV3SceneOptions,
): ProjectStructures {
  const { buildings, latticeTowers } = desc.proceduralEnv;
  const whole = options.enableStreamCache ? getProjectStructures(project) : undefined;
  return whole ?? { buildings, latticeTowers };
}

/**
 * 逐次読込の最初のチャンクへ、建物の光を付ける
 * @param worldGroup ワールド
 * @param project マッププロジェクト
 * @param desc シーン記述子
 * @param groundAt 地面の高さ
 * @param chunkEntries チャンクエントリ辞書
 * @param options シーン構築の指定
 * @param pause 入力と描画に制御を返す処理
 * @returns 後から読み込むチャンクにも使う、建物の光の指定
 */
async function addInitialBuildingLights(
  worldGroup: THREE.Group,
  project: MapProject,
  desc: PreviewSceneDescriptor,
  groundAt: GroundHeightFn,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  options: PopulateV3SceneOptions,
  pause: () => Promise<void>,
): Promise<ChunkBuildingLights> {
  const lights = planChunkBuildingLights(worldGroup, project, groundAt, options);
  const byChunk = new Map<string, typeof desc.proceduralEnv.buildings>();
  for (const building of desc.proceduralEnv.buildings) pushByChunk(byChunk, building);
  for (const [key, buildings] of byChunk) {
    const entry = chunkEntries.get(key);
    if (entry) await addChunkBuildingLights(entry.group, buildings, lights, pause);
  }
  return lights;
}

/**
 * 共通ドメイン (buildPreviewSceneDescriptor) を使って Three.js グループに
 * 25m連続地形メッシュ・4レイヤープロシージャル道路・横断歩道・停止線・v2/v3ビル・GLB 3Dアセットを構築する。
 * 実ゲーム (GameApp) と実ゲームプレビュー (V3PreviewRunner) で完全に同一の描画結果を生成する。
 * @param worldGroup 構築先（既存の子は取り除く）
 * @param project マッププロジェクト
 * @param options アイテム配置マーカーを描くか等
 */
export async function populateV3SceneGroup(
  worldGroup: THREE.Group,
  project: MapProject,
  options: PopulateV3SceneOptions = {},
): Promise<void> {
  worldGroup.clear();
  const sliceState = { sliceStart: performance.now() };
  const chunkEntries = new Map<string, V3ChunkRenderEntry>();
  const signal = options.preview?.signal;
  /**
   * 生成の区切りで入力を処理し、取り消された範囲の構築を止める
   * @param budgetMs 許容スライス時間 (ms)。省略時は既定の予算
   * @returns 制御を返した後、中断要求がなければ完了
   */
  const pause = async (budgetMs?: number) => {
    await maybeYieldToMain(sliceState, budgetMs);
    signal?.throwIfAborted();
  };
  const desc = options.preview
    ? await buildPreviewSceneDescriptorInSlices(project, options.chunkKeysFilter, options.preview.cache, () => pause(6))
    : buildPreviewSceneDescriptor(project, options.chunkKeysFilter);
  await pause();
  addTerrainMeshes(worldGroup, desc.terrainVertices, project.spec.chunksX, chunkEntries);
  await pause();
  const groundAt = createShadowGroundFn(project);
  addSceneRoads(worldGroup, desc, chunkEntries, groundAt, options);
  addExpresswaySigns(worldGroup, desc.expresswaySigns ?? [], chunkEntries, options);
  const deckLights = addDeckFittings(worldGroup, desc.deckFittings, chunkEntries, options);
  addSubwayEntrances(worldGroup, planSubwayEntrances(project, groundAt), groundAt, chunkEntries, options);
  await pause();
  const streetLights = sceneStreetLights(project, options, groundAt);
  const busStops = sceneBusStops(project, options, groundAt);
  const streetTrees = sceneStreetTrees(project, options, groundAt, busStops);
  // 草・公園の木の影の中の暗さは固定の太陽で焼き、車両・人物の減光は今の太陽で判定する（§10.6）
  const structures = sceneStructures(project, desc, options);
  const shadowField = sceneShadows(
    worldGroup,
    { ...desc, proceduralEnv: { ...desc.proceduralEnv, ...structures } },
    groundAt,
    options.chunkKeysFilter,
    options.preview?.cache.roadCache,
  );
  await pause();
  const previewStreetDressing =
    options.preview && project.terrainCells.length > 0 && (options.streetDressing || options.nightLights)
      ? planStreetDressing(desc.proceduralEnv.buildings, getProjectRoadSurfaces(project), groundAt)
      : undefined;
  const envExtra = proceduralEnvExtra(project, options, groundAt, streetLights, previewStreetDressing, busStops);
  const envAssets = await addProceduralEnvironment(
    worldGroup,
    desc.proceduralEnv,
    groundAt,
    shadowField,
    chunkEntries,
    sliceState,
    { ...envExtra, streetTrees, footprint: desc.footprint },
  );
  addRoadside(worldGroup, desc, project, chunkEntries, reusableChunkFilter(options));
  addSceneLights(
    worldGroup,
    project,
    desc.proceduralEnv.buildings,
    groundAt,
    options,
    [...streetLights, ...deckLights],
    chunkEntries,
    previewStreetDressing,
  );
  if (options.crowRoosts) addSceneCrowRoosts(worldGroup, project, structures.buildings, groundAt);
  addTrafficSignals(worldGroup, project, groundAt, chunkEntries, options);
  // 工事現場のカラーコーン・バリケードは車両で吹き飛ばせる配置物として KnockablePropRenderer が描く
  if (!options.skipWorldBorder) {
    addWorldBorderWalls(worldGroup, project, groundAt);
  }
  const buildingLights = options.enableStreamCache
    ? await addInitialBuildingLights(worldGroup, project, desc, groundAt, chunkEntries, options, pause)
    : undefined;
  const standbyRoadObjects = new Map<string, THREE.Object3D[]>();
  pruneOutOfFilterChunks(
    worldGroup,
    chunkEntries,
    options.chunkKeysFilter,
    options.enableStreamCache ? standbyRoadObjects : undefined,
  );
  if (options.includePickupMarkers) {
    addScenePickupMarkers(worldGroup, chunkEntries, desc.pickupMarkers, options.chunkKeysFilter);
  }
  if (buildingLights) {
    worldGroup.userData.v3StreamCache = {
      surface: envExtra?.surface,
      footprint: desc.footprint,
      carriagewayMask: buildGroundCarriagewayMask(project, envExtra?.surface),
      terrainMaterial: createTerrainMaterial(),
      groundAt,
      shadowField,
      assets: envAssets,
      streetDressing: envExtra?.streetDressing,
      tactile: envExtra?.tactile,
      streetLights,
      busStops,
      streetTrees,
      standbyRoadObjects,
      buildingLights,
    } satisfies V3StreamSceneCache;
  }
  worldGroup.userData.v3ChunkEntries = Array.from(chunkEntries.values());
}

/**
 * チャンクエントリから再利用可能な道路・信号オブジェクトを待機マップへ退避する
 * @param entry チャンクエントリ
 * @param standbyRoadObjects 退避先マップ
 */
function stashReusableRoadObjects(entry: V3ChunkRenderEntry, standbyRoadObjects?: Map<string, THREE.Object3D[]>): void {
  if (!standbyRoadObjects) return;
  const key = `${entry.cx},${entry.cy}`;
  const reusable: THREE.Object3D[] = [];
  for (const child of [...entry.group.children]) {
    if (child.userData.v3TerrainOrEnv !== true) {
      entry.group.remove(child);
      reusable.push(child);
    }
  }
  if (reusable.length > 0) {
    standbyRoadObjects.set(key, reusable);
  }
}

/**
 * フィルタ対象外のチャンクエントリをワールドグループから取り除きジオメトリを解放する
 * @param worldGroup ワールドグループ
 * @param chunkEntries チャンクエントリ辞書
 * @param filter 許可するチャンクキー集合
 * @param standbyRoadObjects ストリーミング再利用時に道路メッシュを退避する先
 */
function pruneOutOfFilterChunks(
  worldGroup: THREE.Group,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  filter?: Set<string>,
  standbyRoadObjects?: Map<string, THREE.Object3D[]>,
): void {
  if (!filter) return;
  for (const [key, entry] of chunkEntries) {
    if (filter.has(key)) continue;
    worldGroup.remove(entry.group);
    disposeV3ChunkEntry(entry, standbyRoadObjects);
    chunkEntries.delete(key);
  }
}

/**
 * オブジェクト配下の頂点データとインスタンスのデータを、GPU から解放する
 * CPU 側の配列は残るため、もう一度描けば自動で送り直される。
 * @param root 解放対象
 */
export function releaseGpuGeometry(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as Partial<THREE.InstancedMesh>;
    mesh.geometry?.dispose();
    if (mesh.isInstancedMesh) mesh.dispose?.();
  });
}

/**
 * チャンクエントリ配下のジオメトリを解放する（道路系オブジェクトは、再利用のため CPU 側の配列を残して退避できる）
 * @param entry 解放対象のチャンクエントリ
 * @param standbyRoadObjects 道路メッシュを退避する場合はそのマップ
 */
export function disposeV3ChunkEntry(
  entry: V3ChunkRenderEntry,
  standbyRoadObjects?: Map<string, THREE.Object3D[]>,
): void {
  releaseGpuGeometry(entry.group);
  stashReusableRoadObjects(entry, standbyRoadObjects);
}

/** 増分チャンクロード用のフレーム予算 (ms) */
const STREAM_YIELD_BUDGET_MS = 3;

/**
 * キャッシュを利用して1チャンク分の地形・環境・道路メッシュを非ブロッキング構築する
 * @param worldGroup 追加先ワールドグループ
 * @param cache 事前構築済みキャッシュ
 * @param project 対象プロジェクト
 * @param key チャンクキー (`"cx,cy"`)
 * @param entries チャンクエントリ辞書
 * @param sliceState スライス状態
 * @param sliceState.sliceStart スライス開始時刻 (ms)
 * @returns 構築されたチャンクエントリ
 */
async function buildSingleChunkFromCache(
  worldGroup: THREE.Group,
  cache: V3StreamSceneCache,
  project: MapProject,
  key: string,
  entries: Map<string, V3ChunkRenderEntry>,
  sliceState: { sliceStart: number },
): Promise<V3ChunkRenderEntry> {
  const [cxStr, cyStr] = key.split(',');
  const cx = Number(cxStr);
  const cy = Number(cyStr);
  const entry = ensureChunkEntry(entries, worldGroup, cx, cy);

  if (project.terrainCells.length > 0) {
    const verts = buildTerrainChunkMeshVertices(project, cx, cy, cache.surface, cache.footprint);
    addTerrainChunkMesh(worldGroup, verts, cache.terrainMaterial, cx, cy, entries);
  }
  await maybeYieldToMain(sliceState, STREAM_YIELD_BUDGET_MS);

  const env = buildProceduralEnvironment(project, {
    chunkKeysFilter: new Set([key]),
    cachedSurface: cache.surface,
    cachedCarriagewayMask: cache.carriagewayMask,
    skipGlobalWaterAndWalls: true,
  });
  settlePlants(env, cache.footprint);
  await maybeYieldToMain(sliceState, STREAM_YIELD_BUDGET_MS);
  const bucket = splitEnvByChunk(
    env,
    cache.streetDressing,
    cache.tactile,
    cache.streetLights,
    cache.busStops,
    cache.streetTrees,
  ).get(key);
  if (bucket) buildChunkEnvGroup(bucket, cache.assets, entry);
  await maybeYieldToMain(sliceState, STREAM_YIELD_BUDGET_MS);
  await addChunkBuildingLights(entry.group, env.buildings, cache.buildingLights, () =>
    maybeYieldToMain(sliceState, STREAM_YIELD_BUDGET_MS),
  );
  for (const child of entry.group.children) {
    child.userData.v3TerrainOrEnv = true;
  }

  for (const obj of cache.standbyRoadObjects.get(key) ?? []) {
    entry.group.add(obj);
  }
  cache.standbyRoadObjects.delete(key);
  return entry;
}

/**
 * キャッシュ済みの道路・影・アセットを再利用し、1チャンク分だけを非ブロッキング構築して追加する
 * @param worldGroup 追加先ワールドグループ
 * @param cache 事前構築済みキャッシュ
 * @param project 対象チャンクを含むプロジェクト
 * @param targetChunkKeys 追加対象チャンクキー集合
 * @returns 新規追加されたチャンクエントリ配列
 */
async function appendChunksUsingStreamCache(
  worldGroup: THREE.Group,
  cache: V3StreamSceneCache,
  project: MapProject,
  targetChunkKeys: Set<string>,
): Promise<V3ChunkRenderEntry[]> {
  const existing = (worldGroup.userData.v3ChunkEntries as V3ChunkRenderEntry[] | undefined) ?? [];
  const existingKeys = new Set(existing.map((e) => `${e.cx},${e.cy}`));
  const entries = new Map<string, V3ChunkRenderEntry>();
  const sliceState = { sliceStart: performance.now() };
  const added: V3ChunkRenderEntry[] = [];

  for (const key of targetChunkKeys) {
    if (existingKeys.has(key)) continue;
    const entry = await buildSingleChunkFromCache(worldGroup, cache, project, key, entries, sliceState);
    existing.push(entry);
    added.push(entry);
    await maybeYieldToMain(sliceState, STREAM_YIELD_BUDGET_MS);
  }

  worldGroup.userData.v3ChunkEntries = existing;
  return added;
}

/**
 * 既存のワールドグループへ指定チャンク群の 3D メッシュを増分追加する（OPFS ストリーミング用）
 * @param worldGroup 追加先のワールドグループ
 * @param project 対象チャンクを含む（部分的）マッププロジェクト
 * @param targetChunkKeys 追加対象チャンクキー（`"cx,cy"`）
 * @param options シーン構築オプション
 * @returns 新規に追加されたチャンクエントリ配列
 */
export async function appendV3SceneChunks(
  worldGroup: THREE.Group,
  project: MapProject,
  targetChunkKeys: Set<string>,
  options: PopulateV3SceneOptions = {},
): Promise<V3ChunkRenderEntry[]> {
  if (targetChunkKeys.size === 0) return [];
  const cache = worldGroup.userData.v3StreamCache as V3StreamSceneCache | undefined;
  if (cache) {
    return appendChunksUsingStreamCache(worldGroup, cache, project, targetChunkKeys);
  }
  const tempGroup = new THREE.Group();
  await populateV3SceneGroup(tempGroup, project, {
    ...options,
    chunkKeysFilter: targetChunkKeys,
    skipWorldBorder: true,
  });
  const built = (tempGroup.userData.v3ChunkEntries as V3ChunkRenderEntry[] | undefined) ?? [];
  const existing = (worldGroup.userData.v3ChunkEntries as V3ChunkRenderEntry[] | undefined) ?? [];
  const existingKeys = new Set(existing.map((e) => `${e.cx},${e.cy}`));
  const added: V3ChunkRenderEntry[] = [];
  for (const entry of built) {
    const key = `${entry.cx},${entry.cy}`;
    if (existingKeys.has(key)) {
      disposeV3ChunkEntry(entry);
      continue;
    }
    // add は元の親（一時グループ）から自動で外す
    worldGroup.add(entry.group);
    existing.push(entry);
    added.push(entry);
  }
  worldGroup.userData.v3ChunkEntries = existing;
  return added;
}
