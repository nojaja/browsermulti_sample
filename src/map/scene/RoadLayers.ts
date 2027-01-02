/**
 * 路面・歩道・標示・線路のメッシュと、編集中に使い回す道路キャッシュ
 */
import * as THREE from 'three';
import {
  computeProjectedShadowPolygon,
  projectElevatedTrianglesToGround,
} from '../../domain/placement/projectedShadow';
import { buildViaductCatenaryVertices } from '../../domain/road/viaductCatenary';
import { viaductPillarShadowCasters } from '../../domain/road/viaductShade';
import { type GroundHeightFn, buildShadowCastersMesh, buildShadowTrianglesMesh } from '../lighting/WorldShadowBuilder';
import { sleeperMaterial, viaductFinish } from '../roads/RailFinish';
import { getRoadDecalMaterial, getRoadLineMaterial } from '../surfaces/RoadMarkingMaterial';
import {
  type RoadSurfaceOptions,
  composeRoadLayerArrays,
  createRoadLayerMaterials,
  splitColoredTrianglesByChunk,
} from '../surfaces/RoadSurfaceLayers';
import {
  EMPTY_VERTICES,
  addChunkedTintMesh,
  addChunkedTriangleMesh,
  addSingleChunkMesh,
  ensureChunkEntry,
  splitRoadTrianglesByElevation,
  splitTrianglesByChunk,
  toChunkIdx,
} from './ChunkMeshes';
import { ELEVATED_SHADOW_MIN_HEIGHT, addElevatedShadows, shadowTrianglePolygons } from './SceneShadows';
import type {
  PopulateV3SceneOptions,
  PreviewSceneDescriptor,
  V3ChunkRenderEntry,
  V3PreviewRoadCache,
  V3PreviewRoadChunkData,
} from './SceneTypes';

/**
 * 高架の構造物・架線・レールの素材を作る（実ゲームと編集プレビューで同じ見た目にするため、ここだけで決める）
 * @returns 素材
 */
function createViaductMaterials(): Pick<
  V3PreviewRoadCache,
  'viaductMat' | 'catenaryMat' | 'sleeperMat' | 'pillarCapMat' | 'railTrackMat'
> {
  return {
    viaductMat: new THREE.MeshLambertMaterial({ color: 0x9aa3ad, vertexColors: true, side: THREE.DoubleSide }),
    catenaryMat: new THREE.MeshLambertMaterial({ color: 0x64748b, side: THREE.DoubleSide }),
    sleeperMat: sleeperMaterial(),
    pillarCapMat: new THREE.MeshLambertMaterial({ color: 0x9aa3ad, side: THREE.DoubleSide }),
    railTrackMat: new THREE.MeshLambertMaterial({ color: 0xe5e7eb, side: THREE.DoubleSide }),
  };
}

/**
 * 4 レイヤー道路（車道・歩道・区画線）と路面標示（横断歩道・停止線・スクランブル表示）
 * @param worldGroup 追加先
 * @param desc シーン記述子
 * @param chunkEntries チャンクエントリ辞書
 * @param roadSurface 路面ディテール・路面標示・植栽（visual_update_daytime_tokyo.md §4）
 * @param groundAt 地面高さ取得関数（地上・スロープ面と高架面の分離に使用）
 */
export function addRoadLayers(
  worldGroup: THREE.Group,
  desc: PreviewSceneDescriptor,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  roadSurface: RoadSurfaceOptions,
  groundAt?: GroundHeightFn,
): void {
  const mats = createRoadLayerMaterials(roadSurface.detail, desc.roadVertices);
  const layers = composeRoadLayerArrays(desc, roadSurface);
  if (groundAt) {
    const roadSplit = splitRoadTrianglesByElevation(
      desc.roadVertices,
      groundAt,
      ELEVATED_SHADOW_MIN_HEIGHT,
      desc.roadOnGround,
    );
    const swSplit = splitRoadTrianglesByElevation(
      desc.sidewalkVertices,
      groundAt,
      ELEVATED_SHADOW_MIN_HEIGHT,
      desc.sidewalkOnGround,
    );
    addChunkedTriangleMesh(
      worldGroup,
      roadSplit.ground,
      mats.road,
      chunkEntries,
      'noOcclusion',
      'roadSurface',
      'noSeeThrough',
    );
    addChunkedTriangleMesh(worldGroup, roadSplit.elevated, mats.roadElevated, chunkEntries, undefined, 'roadSurface');
    addChunkedTriangleMesh(
      worldGroup,
      swSplit.ground,
      mats.sidewalk,
      chunkEntries,
      'noOcclusion',
      'sidewalkSurface',
      'noSeeThrough',
    );
    addChunkedTriangleMesh(
      worldGroup,
      swSplit.elevated,
      mats.sidewalkElevated,
      chunkEntries,
      undefined,
      'sidewalkSurface',
    );
  } else {
    addChunkedTriangleMesh(worldGroup, desc.roadVertices, mats.road, chunkEntries, undefined, 'roadSurface');
    addChunkedTriangleMesh(
      worldGroup,
      desc.sidewalkVertices,
      mats.sidewalk,
      chunkEntries,
      undefined,
      'sidewalkSurface',
    );
  }
  addChunkedTintMesh(worldGroup, layers.tintVertices, layers.tintColors, mats.tint, chunkEntries);
  addChunkedTriangleMesh(worldGroup, desc.lineVertices, getRoadLineMaterial(), chunkEntries, 'noOcclusion');
  // 坂で片側が沈まないよう、ドメインが地形に密着させたメッシュをそのまま描く（terrain_elevation_and_road_draping.md §7）
  addChunkedTriangleMesh(worldGroup, layers.decalVertices, getRoadDecalMaterial(), chunkEntries, 'noOcclusion');
  // 床版の陰の橋脚は暗くする（visual_update_daytime_tokyo.md §7.5）
  const finish = viaductFinish(desc.viaductStructureVertices, desc.viaductDecks);
  const viaductMats = createViaductMaterials();
  addChunkedTintMesh(worldGroup, finish.verts, finish.colors, viaductMats.viaductMat, chunkEntries);
  addChunkedTriangleMesh(
    worldGroup,
    buildViaductCatenaryVertices(desc.viaductDecks),
    viaductMats.catenaryMat,
    chunkEntries,
    'noOcclusion',
  );
  addChunkedTriangleMesh(worldGroup, desc.railSleeperVertices ?? EMPTY_VERTICES, viaductMats.sleeperMat, chunkEntries);
  addChunkedTriangleMesh(
    worldGroup,
    desc.viaductPillarCapVertices ?? EMPTY_VERTICES,
    viaductMats.pillarCapMat,
    chunkEntries,
    'noSeeThrough',
  );
  addChunkedTriangleMesh(
    worldGroup,
    desc.railTrackVertices ?? EMPTY_VERTICES,
    viaductMats.railTrackMat,
    chunkEntries,
    'noOcclusion',
  );
}

/**
 * 道路キャッシュのチャンクデータエントリを取得・作成する
 * @param chunks チャンク辞書
 * @param cx チャンク X
 * @param cy チャンク Y
 * @returns チャンクデータ
 */
function ensureRoadChunk(chunks: Map<string, V3PreviewRoadChunkData>, cx: number, cy: number): V3PreviewRoadChunkData {
  const key = `${cx},${cy}`;
  let data = chunks.get(key);
  if (!data) {
    data = { cx, cy, elevatedShadows: [], pillarCasters: [], elevatedShadowPolygons: [] };
    chunks.set(key, data);
  }
  return data;
}

/**
 * 道路キャッシュへ投影済みの高架床版・橋脚シャドウを登録する
 * @param chunks チャンク辞書
 * @param elevatedVerts 高架頂点列配列
 * @param pillars 高架橋脚一覧
 * @param groundAt 地面高さ取得関数
 */
function populateRoadCacheShadows(
  chunks: Map<string, V3PreviewRoadChunkData>,
  elevatedVerts: Float32Array[],
  pillars: PreviewSceneDescriptor['viaductPillars'],
  groundAt: GroundHeightFn,
): void {
  for (const verts of elevatedVerts) {
    const heights: number[] = [];
    const projected = projectElevatedTrianglesToGround(verts, groundAt, ELEVATED_SHADOW_MIN_HEIGHT, heights);
    for (const p of splitTrianglesByChunk(projected, heights)) {
      const target = ensureRoadChunk(chunks, p.cx, p.cy);
      target.elevatedShadows.push({ verts: p.verts, heights: p.heights });
      target.elevatedShadowPolygons.push(...shadowTrianglePolygons(p.verts));
    }
  }
  for (const c of viaductPillarShadowCasters(pillars)) {
    const target = ensureRoadChunk(chunks, toChunkIdx(c.polygon[0][0]), toChunkIdx(c.polygon[0][1]));
    target.pillarCasters.push(c);
    target.elevatedShadowPolygons.push(computeProjectedShadowPolygon(c.polygon, c.height, c.baseHeight));
  }
}

/**
 * 頂点列をチャンク分割してキャッシュの各フィールドへ格納する
 * @param chunks チャンク辞書
 * @param verts 三角形頂点列
 * @param field 格納先フィールド名
 */
function assignChunkVerts(
  chunks: Map<string, V3PreviewRoadChunkData>,
  verts: Float32Array,
  field:
    | 'roadGround'
    | 'roadElevated'
    | 'sidewalkGround'
    | 'sidewalkElevated'
    | 'line'
    | 'decal'
    | 'viaductCatenary'
    | 'railSleeper'
    | 'viaductPillarCap'
    | 'railTrack',
): void {
  for (const p of splitTrianglesByChunk(verts)) ensureRoadChunk(chunks, p.cx, p.cy)[field] = p.verts;
}

/**
 * 路面描画設定をキャッシュの照合に使う文字列へ直す
 * @param roadSurface 路面描画設定
 * @returns 照合キー
 */
function roadSurfaceKey(roadSurface: RoadSurfaceOptions): string {
  return JSON.stringify([roadSurface.detail, roadSurface.markings, roadSurface.medianPlanting]);
}

/**
 * 道路・高架・レール・投影影を初回に1度だけチャンク別へ分割してキャッシュする
 * @param desc シーン記述子
 * @param roadSurface 路面描画設定
 * @param groundAt 地面高さ取得関数
 * @returns チャンク別道路キャッシュ
 */
function buildPreviewRoadCache(
  desc: PreviewSceneDescriptor,
  roadSurface: RoadSurfaceOptions,
  groundAt: GroundHeightFn,
): V3PreviewRoadCache {
  const chunks = new Map<string, V3PreviewRoadChunkData>();
  const mats = createRoadLayerMaterials(roadSurface.detail, desc.roadVertices);
  const layers = composeRoadLayerArrays(desc, roadSurface);
  const roadSplit = splitRoadTrianglesByElevation(
    desc.roadVertices,
    groundAt,
    ELEVATED_SHADOW_MIN_HEIGHT,
    desc.roadOnGround,
  );
  const swSplit = splitRoadTrianglesByElevation(
    desc.sidewalkVertices,
    groundAt,
    ELEVATED_SHADOW_MIN_HEIGHT,
    desc.sidewalkOnGround,
  );
  assignChunkVerts(chunks, roadSplit.ground, 'roadGround');
  assignChunkVerts(chunks, roadSplit.elevated, 'roadElevated');
  assignChunkVerts(chunks, swSplit.ground, 'sidewalkGround');
  assignChunkVerts(chunks, swSplit.elevated, 'sidewalkElevated');
  for (const p of splitColoredTrianglesByChunk(layers.tintVertices, layers.tintColors)) {
    ensureRoadChunk(chunks, p.cx, p.cy).tint = p;
  }
  assignChunkVerts(chunks, desc.lineVertices, 'line');
  assignChunkVerts(chunks, layers.decalVertices, 'decal');
  const finish = viaductFinish(desc.viaductStructureVertices, desc.viaductDecks);
  for (const p of splitColoredTrianglesByChunk(finish.verts, finish.colors)) {
    ensureRoadChunk(chunks, p.cx, p.cy).viaductStructure = p;
  }
  assignChunkVerts(chunks, buildViaductCatenaryVertices(desc.viaductDecks), 'viaductCatenary');
  assignChunkVerts(chunks, desc.railSleeperVertices ?? EMPTY_VERTICES, 'railSleeper');
  assignChunkVerts(chunks, desc.viaductPillarCapVertices ?? EMPTY_VERTICES, 'viaductPillarCap');
  assignChunkVerts(chunks, desc.railTrackVertices ?? EMPTY_VERTICES, 'railTrack');
  populateRoadCacheShadows(chunks, [roadSplit.elevated, swSplit.elevated], desc.viaductPillars, groundAt);
  return {
    surfaceKey: roadSurfaceKey(roadSurface),
    chunks,
    mats,
    ...createViaductMaterials(),
  };
}

/**
 * 1チャンク分の高架床版・橋脚シャドウメッシュを追加する
 * @param group 親チャンクグループ
 * @param data チャンクデータ
 * @param groundAt 地面高さ取得関数
 */
function addCachedChunkShadows(group: THREE.Group, data: V3PreviewRoadChunkData, groundAt: GroundHeightFn): void {
  for (const sh of data.elevatedShadows) {
    const mesh = buildShadowTrianglesMesh(sh.verts, sh.heights);
    if (!mesh) continue;
    mesh.userData.elevatedShadow = true;
    mesh.userData.noOcclusion = true;
    group.add(mesh);
  }
  const pillars = buildShadowCastersMesh(data.pillarCasters, groundAt);
  if (!pillars) return;
  pillars.name = 'viaductPillarShadow';
  pillars.userData.elevatedShadow = true;
  pillars.userData.noOcclusion = true;
  group.add(pillars);
}

/**
 * キャッシュ済みの道路・高架・影から対象チャンク分だけを取り出してシーンへ追加する
 * @param worldGroup 追加先
 * @param roadCache 事前分割済み道路キャッシュ
 * @param entries 構築中のチャンク
 * @param groundAt 地面高さ取得関数
 * @param filter 対象チャンクキー集合
 */
function mountCachedRoadChunks(
  worldGroup: THREE.Group,
  roadCache: V3PreviewRoadCache,
  entries: Map<string, V3ChunkRenderEntry>,
  groundAt: GroundHeightFn,
  filter?: Set<string>,
): void {
  const keys = filter ?? roadCache.chunks.keys();
  const { mats, viaductMat } = roadCache;
  for (const key of keys) {
    const data = roadCache.chunks.get(key);
    if (!data) continue;
    const group = ensureChunkEntry(entries, worldGroup, data.cx, data.cy).group;
    addSingleChunkMesh(group, data.roadGround, mats.road, undefined, 'noOcclusion', 'roadSurface', 'noSeeThrough');
    addSingleChunkMesh(group, data.roadElevated, mats.roadElevated, undefined, undefined, 'roadSurface');
    addSingleChunkMesh(
      group,
      data.sidewalkGround,
      mats.sidewalk,
      undefined,
      'noOcclusion',
      'sidewalkSurface',
      'noSeeThrough',
    );
    addSingleChunkMesh(group, data.sidewalkElevated, mats.sidewalkElevated, undefined, undefined, 'sidewalkSurface');
    addSingleChunkMesh(group, data.tint?.verts, mats.tint, data.tint?.colors, 'noOcclusion', 'roadTint');
    addSingleChunkMesh(group, data.line, getRoadLineMaterial(), undefined, 'noOcclusion');
    addSingleChunkMesh(group, data.decal, getRoadDecalMaterial(), undefined, 'noOcclusion');
    const structure = data.viaductStructure;
    addSingleChunkMesh(group, structure?.verts, viaductMat, structure?.colors, 'noOcclusion', 'roadTint');
    addSingleChunkMesh(group, data.viaductCatenary, roadCache.catenaryMat, undefined, 'noOcclusion');
    addSingleChunkMesh(group, data.railSleeper, roadCache.sleeperMat);
    addSingleChunkMesh(group, data.viaductPillarCap, roadCache.pillarCapMat, undefined, 'noSeeThrough');
    addSingleChunkMesh(group, data.railTrack, roadCache.railTrackMat, undefined, 'noOcclusion');
    addCachedChunkShadows(group, data, groundAt);
  }
}

/**
 * 地面を覆う道路と高架の影を構築する。範囲外チャンクは後段の pruneOutOfFilterChunks で解放する
 * @param worldGroup 追加先
 * @param desc マップの描画記述子
 * @param entries 構築中のチャンク
 * @param groundAt 地面の高さ
 * @param options シーン構築の指定
 */
export function addSceneRoads(
  worldGroup: THREE.Group,
  desc: PreviewSceneDescriptor,
  entries: Map<string, V3ChunkRenderEntry>,
  groundAt: GroundHeightFn,
  options: PopulateV3SceneOptions,
): void {
  const roadSurface = options.roadSurface ?? {};
  const previewCache = options.preview?.cache;
  if (previewCache) {
    if (previewCache.roadCache?.surfaceKey !== roadSurfaceKey(roadSurface)) {
      previewCache.roadCache = buildPreviewRoadCache(desc, roadSurface, groundAt);
    }
    mountCachedRoadChunks(worldGroup, previewCache.roadCache, entries, groundAt, options.chunkKeysFilter);
    return;
  }
  addRoadLayers(worldGroup, desc, entries, roadSurface, groundAt);
  addElevatedShadows(worldGroup, desc, groundAt, entries);
}
