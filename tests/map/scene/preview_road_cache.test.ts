import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { ShadowField } from '../../../src/domain/placement/projectedShadow';
import { buildSceneShadowField, createShadowGroundFn, sceneShadows } from '../../../src/map/scene/SceneShadows';
import type { V3PreviewSceneCache } from '../../../src/map/scene/SceneTypes';
import type { RoadSurfaceOptions } from '../../../src/map/surfaces/RoadSurfaceLayers';
import { buildPreviewSceneDescriptor } from '../../../src/map/V3RuntimeBridge';
import { populateV3SceneGroup, type V3ChunkRenderEntry } from '../../../src/map/V3SceneBuilder';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { buildParkTileRoles, createTestMapProject } from '../../helpers/world/testMapProject';

/** 高架の道路・高架の線路・植栽のある地上の道路が 1 本ずつある 2×2 チャンクのマップ */
const roads = {
  nodes: [
    gnode('A', 20, 150),
    gnode('B', 380, 150),
    gnode('C', 20, 260),
    gnode('D', 380, 260),
    gnode('E', 300, 20),
    gnode('F', 300, 380),
  ],
  edges: [
    gedge('road', 'A', 'B', { elevationMode: 'viaduct', viaductHeightMeters: 10 }),
    gedge('rail', 'C', 'D', { kind: 'rail', elevationMode: 'viaduct', viaductHeightMeters: 20 }),
    gedge('ground', 'E', 'F', { roadProfile: 'R3_4L_MED', medianStyle: 'planted_trees' }),
  ],
};
const project = createTestMapProject({ chunksX: 2, chunksY: 2, tileRoles: buildParkTileRoles(2, 2), ...roads });
/** 同じ道路の周りに建物が建つマップ */
const cityProject = createTestMapProject({ chunksX: 2, chunksY: 2, ...roads });

/** 道路メッシュ 1 つの要約 */
interface RoadMeshSummary {
  chunk: string;
  name: string;
  flags: Record<string, unknown>;
  color: string;
  side: THREE.Side;
  vertexColors: boolean;
  positions: number[];
}

/**
 * 道路設定を反映してシーンを組み立てる
 * @param roadSurface 路面描画設定
 * @param cache プレビューのキャッシュ（省略時は実ゲームの経路で組み立てる）
 * @param chunkKeysFilter 対象チャンク
 * @returns 構築したシーン
 */
async function buildRoadScene(
  roadSurface: RoadSurfaceOptions,
  cache?: V3PreviewSceneCache,
  chunkKeysFilter?: Set<string>,
): Promise<THREE.Group> {
  const world = new THREE.Group();
  await populateV3SceneGroup(world, project, {
    roadSurface,
    chunkKeysFilter,
    preview: cache && { cache, append: false, signal: new AbortController().signal },
  });
  return world;
}

/**
 * 道路の頂点まで比較するケース向けにメッシュを要約する。
 * @param roadSurface 路面設定
 * @param cache プレビューキャッシュ
 * @param chunkKeysFilter 対象チャンク
 * @returns 道路メッシュの要約
 */
async function roadMeshes(
  roadSurface: RoadSurfaceOptions,
  cache?: V3PreviewSceneCache,
  chunkKeysFilter?: Set<string>,
): Promise<RoadMeshSummary[]> {
  const world = await buildRoadScene(roadSurface, cache, chunkKeysFilter);
  const entries = world.userData.v3ChunkEntries as V3ChunkRenderEntry[];
  const summaries = entries.flatMap((entry) =>
    entry.group.children
      .filter((child) => !child.userData.v3TerrainOrEnv)
      .map((child) => {
        const { geometry, material } = child as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
        return {
          chunk: `${entry.cx},${entry.cy}`,
          name: child.name,
          flags: child.userData,
          color: material.color.getHexString(),
          side: material.side,
          vertexColors: material.vertexColors,
          positions: Array.from(geometry.getAttribute('position').array),
        };
      }),
  );
  return summaries
    .map((mesh) => ({ mesh, key: JSON.stringify(mesh) }))
    .sort((a, b) => a.key.localeCompare(b.key))
    .map(({ mesh }) => mesh);
}

describe('編集プレビューの道路キャッシュ', () => {
  const full: RoadSurfaceOptions = { markings: true, medianPlanting: true };

  it.each([
    ['全チャンク', undefined],
    ['一部のチャンク', new Set(['1,0', '0,1'])],
  ])('%sの道路・線路・標示・影は、実ゲームの経路で組み立てたものと一致する', async (_label, filter) => {
    const game = await roadMeshes(full, undefined, filter);
    const preview = await roadMeshes(full, {}, filter);
    expect(new Set(preview.map((m) => m.chunk))).toEqual(filter ?? new Set(['0,0', '1,0', '0,1', '1,1']));
    expect(preview).toEqual(game);
  });

  it('架線と高架の構造物は、どちらも遮蔽の対象外にする', async () => {
    const looks = new Set((await roadMeshes(full, {})).map((m) => `${m.color} ${m.name} ${JSON.stringify(m.flags)}`));
    expect(looks).toContain('64748b  {"noOcclusion":true}');
    expect(looks).toContain('9aa3ad roadTint {"noOcclusion":true}');
  });

  it('路面の設定が同じ間は分割済みの道路を使い回し、どれか 1 つでも変われば作り直す', async () => {
    const cache: V3PreviewSceneCache = {};
    await buildRoadScene({}, cache);
    const first = cache.roadCache;
    expect(first).toBeDefined();
    await buildRoadScene({}, cache);
    expect(cache.roadCache).toBe(first);

    const seen = new Set([first]);
    const detail = { grain: true, mottle: false, sparkle: false };
    for (const surface of [{ markings: true }, { medianPlanting: true }, { detail }]) {
      await buildRoadScene(surface, cache);
      seen.add(cache.roadCache);
    }
    expect(seen.size).toBe(4);
  });
});

describe('草・木の影の場', () => {
  /**
   * 範囲の中で影になっている点を 4m 間隔で集める
   * @param field 影の場
   * @param range 調べる範囲 [minX, maxX, minY, maxY]
   * @returns 影になっている点
   */
  function shadowedPoints(field: ShadowField, range = [2, 400, 2, 400]): string[] {
    const [minX, maxX, minY, maxY] = range;
    const out: string[] = [];
    for (let y = minY; y < maxY; y += 4) {
      for (let x = minX; x < maxX; x += 4) if (field.isShadowedAt(x, y)) out.push(`${x},${y}`);
    }
    return out;
  }

  /**
   * プレビュー用に分割した道路のキャッシュを作る
   * @param target マップ
   * @returns 道路のキャッシュ
   */
  async function roadCacheOf(target: typeof project) {
    const cache: V3PreviewSceneCache = {};
    await populateV3SceneGroup(new THREE.Group(), target, {
      preview: { cache, append: false, signal: new AbortController().signal },
    });
    return cache.roadCache;
  }

  it.each([
    ['高架だけ', project],
    ['高架と建物', cityProject],
  ])('%sのマップで、キャッシュから作った影の場は直接作ったものと同じ', async (_label, target) => {
    const desc = buildPreviewSceneDescriptor(target);
    const groundAt = createShadowGroundFn(target);
    const world = new THREE.Group();
    const preview = sceneShadows(world, desc, groundAt, undefined, await roadCacheOf(target));
    const expected = shadowedPoints(buildSceneShadowField(desc, groundAt));
    expect(expected.length).toBeGreaterThan(100);
    expect(shadowedPoints(preview)).toEqual(expected);
    // 今の太陽の影と高架下の判定は、実ゲームだけが使う
    expect(world.userData).toEqual({});
    expect(shadowedPoints(sceneShadows(world, desc, groundAt))).toEqual(expected);
    expect(Object.keys(world.userData).sort()).toEqual(['shadowField', 'underDeckField']);
  });

  it('対象チャンクを絞ると、そのチャンクの高架の影だけが残る', async () => {
    const desc = buildPreviewSceneDescriptor(project);
    const groundAt = createShadowGroundFn(project);
    // 道路の無いチャンク（9,9）を指定しても落ちない
    const filter = new Set(['1,0', '9,9']);
    const partial = sceneShadows(new THREE.Group(), desc, groundAt, filter, await roadCacheOf(project));
    const inside = [230, 370, 30, 170];
    expect(shadowedPoints(partial, inside).length).toBeGreaterThan(0);
    expect(shadowedPoints(partial, inside)).toEqual(shadowedPoints(buildSceneShadowField(desc, groundAt), inside));
    expect(shadowedPoints(partial, [2, 170, 2, 400])).toEqual([]);
  });
});
