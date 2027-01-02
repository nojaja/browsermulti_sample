/**
 * 高架・橋脚の影と、建物・高架が落とす影の場
 */
import * as THREE from 'three';
import { latticeTowerShadowCasters } from '../../domain/placement/latticeTower';
import {
  type ShadowCaster,
  type ShadowField,
  buildingShadowCasters,
  computeProjectedShadowPolygon,
  createShadowField,
  projectElevatedTrianglesToGround,
} from '../../domain/placement/projectedShadow';
import { createStreetGroundFn } from '../../domain/placement/streetFront';
import { createSunShadowField, elevatedTriangleCasters } from '../../domain/placement/sunShadowField';
import { createUnderDeckField, viaductPillarShadowCasters } from '../../domain/road/viaductShade';
import type { MapProject } from '../../domain/schema/mapSchema';
import { getLiveSun } from '../lighting/SunShadow';
import { type GroundHeightFn, buildShadowCastersMesh, buildShadowTrianglesMesh } from '../lighting/WorldShadowBuilder';
import { ensureChunkEntry, splitTrianglesByChunk, toChunkIdx, triangleOffsets } from './ChunkMeshes';
import type { PreviewSceneDescriptor, V3ChunkRenderEntry, V3PreviewRoadCache } from './SceneTypes';

/** 影を落とす高架とみなす地面からの高さ [m] */
export const ELEVATED_SHADOW_MIN_HEIGHT = 2;

/**
 * 影を落とす床版になりうる車道・歩道（地上の道路の路面は、急斜面で地面から離れていても除く）
 * @param desc シーン記述子
 * @returns 三角形頂点列（車道・歩道）
 */
function deckSurfaces(desc: PreviewSceneDescriptor): Float32Array[] {
  const layers = [
    { verts: desc.roadVertices, onGround: desc.roadOnGround },
    { verts: desc.sidewalkVertices, onGround: desc.sidewalkOnGround },
  ];
  return layers.map(({ verts, onGround }) =>
    onGround ? verts.filter((_v, i) => onGround[Math.floor(i / 9)] !== 1) : verts,
  );
}

/**
 * 高架の床版・高架歩道の投影シャドウ（地面から 2m 以上高い道路・歩道の三角形を地面へ投影）
 * @param worldGroup 追加先
 * @param desc シーン記述子
 * @param groundAt 地面の高さ
 * @param chunkEntries チャンクエントリ辞書
 */
export function addElevatedShadows(
  worldGroup: THREE.Group,
  desc: PreviewSceneDescriptor,
  groundAt: GroundHeightFn,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
): void {
  for (const verts of deckSurfaces(desc)) {
    // 頂点ごとの高さで今の太陽へずらす（visual_update_daytime_tokyo.md §10.6）
    const heights: number[] = [];
    const projected = projectElevatedTrianglesToGround(verts, groundAt, ELEVATED_SHADOW_MIN_HEIGHT, heights);
    for (const part of splitTrianglesByChunk(projected, heights)) {
      const mesh = buildShadowTrianglesMesh(part.verts, part.heights);
      if (!mesh) continue;
      mesh.userData.elevatedShadow = true;
      mesh.userData.noOcclusion = true;
      ensureChunkEntry(chunkEntries, worldGroup, part.cx, part.cy).group.add(mesh);
    }
  }
  addPillarShadows(worldGroup, desc, groundAt, chunkEntries);
}

/**
 * 高架の橋脚の影（チャンクごとに 1 メッシュ。床版の影と同じマテリアル。visual_update_daytime_tokyo.md §7.5）
 * @param worldGroup ワールドグループ
 * @param desc シーン記述子
 * @param groundAt 地面の高さ
 * @param chunkEntries チャンクごとの描画エントリ
 */
function addPillarShadows(
  worldGroup: THREE.Group,
  desc: PreviewSceneDescriptor,
  groundAt: GroundHeightFn,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
): void {
  const byChunk = new Map<string, { cx: number; cy: number; casters: ShadowCaster[] }>();
  for (const c of viaductPillarShadowCasters(desc.viaductPillars)) {
    const cx = toChunkIdx(c.polygon[0][0]);
    const cy = toChunkIdx(c.polygon[0][1]);
    const key = `${cx},${cy}`;
    let bucket = byChunk.get(key);
    if (!bucket) {
      bucket = { cx, cy, casters: [] };
      byChunk.set(key, bucket);
    }
    bucket.casters.push(c);
  }
  for (const b of byChunk.values()) {
    const mesh = buildShadowCastersMesh(b.casters, groundAt);
    if (!mesh) continue;
    mesh.name = 'viaductPillarShadow';
    mesh.userData.elevatedShadow = true;
    mesh.userData.noOcclusion = true;
    ensureChunkEntry(chunkEntries, worldGroup, b.cx, b.cy).group.add(mesh);
  }
}

/**
 * 建物と鉄塔の、影を落とす物体
 * @param desc シーン記述子
 * @returns 影を落とす物体
 */
function structureShadowCasters(desc: PreviewSceneDescriptor): ShadowCaster[] {
  const { buildings, latticeTowers = [] } = desc.proceduralEnv;
  return [...buildings.flatMap(buildingShadowCasters), ...latticeTowers.flatMap(latticeTowerShadowCasters)];
}

/**
 * 影の場を、建物の影と渡された影（橋脚・高架の床版）から作る
 * @param desc シーン記述子
 * @param others 建物以外の影の多角形
 * @returns 影の場
 */
function shadowFieldWithBuildings(
  desc: PreviewSceneDescriptor,
  others: ReadonlyArray<Array<[number, number]>>,
): ShadowField {
  const buildings = structureShadowCasters(desc).map((c) =>
    computeProjectedShadowPolygon(c.polygon, c.height, c.baseHeight),
  );
  return createShadowField([...buildings, ...others]);
}

/**
 * 地面へ投影した三角形列を、影の多角形へ直す
 * @param tris 投影済みの三角形頂点列（[x, 高さ, y]）
 * @returns 影の多角形
 */
export function shadowTrianglePolygons(tris: Float32Array): Array<Array<[number, number]>> {
  return triangleOffsets(tris).map((t) => [
    [tris[t], tris[t + 2]],
    [tris[t + 3], tris[t + 5]],
    [tris[t + 6], tris[t + 8]],
  ]);
}

/**
 * 建物と高架の影の場（影の中の草・車両・人物を暗くするため。shadow_sfx_and_casual_controls.md §1.4）
 * @param desc シーン記述子
 * @param groundAt 地面の高さ
 * @returns 影の場
 */
export function buildSceneShadowField(desc: PreviewSceneDescriptor, groundAt: GroundHeightFn): ShadowField {
  const pillars = viaductPillarShadowCasters(desc.viaductPillars).map((c) =>
    computeProjectedShadowPolygon(c.polygon, c.height, c.baseHeight),
  );
  const decks = deckSurfaces(desc).flatMap((verts) =>
    shadowTrianglePolygons(projectElevatedTrianglesToGround(verts, groundAt, ELEVATED_SHADOW_MIN_HEIGHT)),
  );
  return shadowFieldWithBuildings(desc, [...pillars, ...decks]);
}

/**
 * 今の太陽で判定する影の場（影の中の車両・人物を暗くする。visual_update_daytime_tokyo.md §10.6）
 * 建物・橋脚は柱、高架の床版・高架歩道は宙に浮いた板として登録し、太陽が動いても作り直さない。
 * @param desc シーン記述子
 * @param groundAt 地面の高さ
 * @returns 影の場（今の太陽 getLiveSun を参照する）
 */
function buildSceneSunShadowField(desc: PreviewSceneDescriptor, groundAt: GroundHeightFn): ShadowField {
  const casters = structureShadowCasters(desc);
  casters.push(...viaductPillarShadowCasters(desc.viaductPillars));
  for (const verts of deckSurfaces(desc)) {
    casters.push(...elevatedTriangleCasters(verts, groundAt, ELEVATED_SHADOW_MIN_HEIGHT));
  }
  return createSunShadowField(casters, getLiveSun());
}

/**
 * 影を貼る地面の高さ（地上の車道・歩道・道路脇の斜面の上ではその上面、ほかは地形。高架の床版は含まない）
 * @param project マッププロジェクト
 * @returns 地面の高さ
 */
export function createShadowGroundFn(project: MapProject): GroundHeightFn {
  return createStreetGroundFn(project);
}

/**
 * 草と樹木の接地陰影を用意する。
 * プレビューでは全域の建物を再生成せず、構築対象チャンクの記述子（desc）から影の場を作る。
 * @param worldGroup 影情報の格納先
 * @param desc マップの描画記述子
 * @param groundAt 地面の高さ
 * @param filter 対象チャンクキー集合（省略時は全チャンク。プレビューだけで使う）
 * @param roadCache 事前分割済み道路キャッシュ（編集プレビューだけが持つ）
 * @returns 固定太陽による影の場
 */
export function sceneShadows(
  worldGroup: THREE.Group,
  desc: PreviewSceneDescriptor,
  groundAt: GroundHeightFn,
  filter?: Set<string>,
  roadCache?: V3PreviewRoadCache,
): ShadowField {
  if (roadCache) {
    const keys = [...(filter ?? roadCache.chunks.keys())];
    return shadowFieldWithBuildings(
      desc,
      keys.flatMap((key) => roadCache.chunks.get(key)?.elevatedShadowPolygons ?? []),
    );
  }
  worldGroup.userData.shadowField = buildSceneSunShadowField(desc, groundAt);
  worldGroup.userData.underDeckField = createUnderDeckField(desc.viaductDecks);
  return buildSceneShadowField(desc, groundAt);
}
