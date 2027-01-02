import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { collectCrowRoostCandidates, collectGapRoosts } from '../../../src/domain/placement/crowRoosts';
import type { ShadowCaster, ShadowField } from '../../../src/domain/placement/projectedShadow';
import { sampleSidewalkFrontage } from '../../../src/domain/placement/sidewalkFrontage';
import type { StreetDressingPlan } from '../../../src/domain/placement/streetDressing';
import { elevatedTriangleCasters } from '../../../src/domain/placement/sunShadowField';
import { viaductPillarShadowCasters } from '../../../src/domain/road/viaductShade';
import { getProjectRoadSurfaces } from '../../../src/domain/road/walkSurface';
import { type MapProject, projectPlayableBounds } from '../../../src/domain/schema/mapSchema';
import { compactStaticGeometry } from '../../../src/map/geometry/CompactGeometry';
import { buildProceduralBuildingsMesh } from '../../../src/map/geometry/ProceduralMeshBuilder';
import { buildShadowCastersMesh } from '../../../src/map/lighting/WorldShadowBuilder';
import { applySeeThroughToGroup, createSeeThroughUniforms } from '../../../src/map/shaders/SeeThroughShader';
import { getRoadDecalMaterial, getRoadLineMaterial } from '../../../src/map/surfaces/RoadMarkingMaterial';
import { buildPreviewSceneDescriptor } from '../../../src/map/V3RuntimeBridge';
import {
  addElevatedShadows,
  addProceduralEnvironment,
  addRoadLayers,
  addSceneLights,
  addWorldBorderWalls,
  appendV3SceneChunks,
  buildSceneShadowField,
  collectSceneCrowRoosts,
  ensureChunkEntry,
  type PopulateV3SceneOptions,
  populateV3SceneGroup,
  proceduralEnvExtra,
  type V3ChunkRenderEntry,
  type V3StreamSceneCache,
} from '../../../src/map/V3SceneBuilder';
import { crossRoads, gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { buildParkTileRoles, buildPlazaTileRoles, createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 建物の無い公園だけの小さなプロジェクト
 * @param n 縦横のチャンク数
 * @param extra 追加の指定
 * @returns MapProject
 */
function parkProject(n: number, extra: Parameters<typeof createTestMapProject>[0] = {}): MapProject {
  return createTestMapProject({ chunksX: n, chunksY: n, tileRoles: buildParkTileRoles(n, n), ...extra });
}

/**
 * 東西 360m の高架（高さ 10m）1 本の公園プロジェクト
 * @returns MapProject
 */
function viaductProject(): MapProject {
  return parkProject(2, {
    nodes: [gnode('A', 20, 200, { z: 10 }), gnode('B', 380, 200, { z: 10 })],
    edges: [gedge('v', 'A', 'B', { elevationMode: 'viaduct' })],
  });
}

/**
 * どこでも高さ 0m の地面
 * @returns 地面の高さ
 */
function flatGround(): number {
  return 0;
}

/**
 * メッシュのマテリアルの色
 * @param o メッシュ
 * @returns 色（16 進）
 */
function materialColor(o: THREE.Object3D): number {
  return ((o as THREE.Mesh).material as THREE.MeshLambertMaterial).color.getHex();
}

/**
 * 常に同じ値を返す関数
 * @param value 返す値
 * @returns 関数
 */
function always<T>(value: T): () => T {
  return () => value;
}

/**
 * 呼び出しと代入を文字列で記録する 2D コンテキストの偽物
 * @param calls 記録先
 * @returns 偽のコンテキスト
 */
function recordingContext(calls: string[]): object {
  return new Proxy(
    {},
    {
      /**
       * メソッド呼び出しを記録する関数を返す
       * @param _t 対象
       * @param key メソッド名
       * @returns 記録する関数
       */
      get(_t, key: string) {
        return (...args: unknown[]) => calls.push(`${key}(${args.join(',')})`);
      },
      /**
       * 代入を記録する
       * @param _t 対象
       * @param key プロパティ名
       * @param value 値
       * @returns 常に成功
       */
      set(_t, key: string, value: unknown) {
        calls.push(`${key}=${String(value)}`);
        return true;
      },
    },
  );
}

/**
 * グループ配下の名前ごとの個数
 * @param root 根
 * @returns 名前 → 個数
 */
function countNames(root: THREE.Object3D): Record<string, number> {
  const out: Record<string, number> = {};
  root.traverse((o) => {
    if (o.name) out[o.name] = (out[o.name] ?? 0) + 1;
  });
  return out;
}

/**
 * グループ配下のメッシュを条件で集める
 * @param root 根
 * @param pred 条件
 * @returns メッシュ
 */
function collect(root: THREE.Object3D, pred: (o: THREE.Object3D) => boolean): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  root.traverse((o) => {
    if (pred(o)) out.push(o);
  });
  return out;
}

/**
 * 処理をフレームの譲渡ごとに 1 歩ずつ進め、譲った回数を数える（setTimeout だけ偽のタイマーにする）
 * @param run 対象の非同期処理
 * @returns 譲った回数
 */
async function countYields(run: () => Promise<unknown>): Promise<number> {
  let t = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => {
    t += 1000;
    return t;
  });
  vi.useFakeTimers({ toFake: ['setTimeout'] });
  let finished = false;
  const p = run().then(() => {
    finished = true;
  });
  let pauses = 0;
  for (let guard = 0; guard < 500 && !finished; guard++) {
    await new Promise((r) => setImmediate(r));
    if (finished || vi.getTimerCount() === 0) continue;
    pauses++;
    vi.advanceTimersToNextTimer();
  }
  await p;
  return pauses;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('populateV3SceneGroup の構築', () => {
  it('既存の子を取り除き、チャンクエントリを userData に置く', async () => {
    const world = new THREE.Group();
    const stale = new THREE.Object3D();
    world.add(stale);
    await populateV3SceneGroup(world, parkProject(1));
    expect(world.children).not.toContain(stale);
    const entries = world.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    expect(entries.map((e) => [e.cx, e.cy])).toEqual([[0, 0]]);
    expect(world.children).toContain(entries[0].group);
    expect(world.userData.crowRoostCandidates).toBeUndefined();
    expect(world.userData.crowPerchAt).toBeUndefined();
    expect(world.userData.v3StreamCache).toBeUndefined();
  });

  it('構築の区切りごとにフレームを譲る（固定 4 か所 + 環境のあるチャンクのメッシュの種類ごと）', async () => {
    const project = parkProject(1);
    const pauses = await countYields(() => populateV3SceneGroup(new THREE.Group(), project));
    expect(pauses).toBe(23);
  });

  it('環境のメッシュには v3TerrainOrEnv を付け、道路のメッシュには付けない', async () => {
    const world = new THREE.Group();
    await populateV3SceneGroup(world, parkProject(2, crossRoads(false)));
    const entries = world.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    const children = entries.flatMap((e) => e.group.children);
    const roads = children.filter((c) => c.name === 'roadSurface');
    expect(roads.length).toBeGreaterThan(0);
    for (const r of roads) expect(r.userData.v3TerrainOrEnv).toBeUndefined();
    const env = children.filter(
      (c) => c.name !== 'roadSurface' && c.name !== 'sidewalkSurface' && c.name !== 'terrainMesh',
    );
    const flagged = env.filter((c) => c.userData.v3TerrainOrEnv === true);
    expect(flagged.length).toBeGreaterThan(0);
    for (const e of entries) {
      const grass = e.grassGroup;
      if (grass) expect(grass.userData.v3TerrainOrEnv).toBe(true);
    }
  });

  it('草はサブセル（100m）ごとに分け、サブセル中心はチャンクの内側', async () => {
    const world = new THREE.Group();
    await populateV3SceneGroup(world, parkProject(1));
    const [entry] = world.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    expect(entry.grassGroup?.userData.noOcclusion).toBe(true);
    const centers = (entry.grassSubCells ?? []).map((s) => [s.centerX, s.centerY]);
    expect(centers.length).toBeGreaterThan(0);
    for (const [x, y] of centers) {
      expect([50, 150]).toContain(x);
      expect([50, 150]).toContain(y);
    }
  });

  it('屋上設備を描くときは陸屋根の上面を防水面の色で描く', async () => {
    const project = createTestMapProject({ chunksX: 1, chunksY: 1 });
    const buildings = buildPreviewSceneDescriptor(project).proceduralEnv.buildings;
    /**
     * メッシュの頂点色
     * @param mesh メッシュ
     * @returns 頂点色
     */
    const colorsOf = (mesh: THREE.Mesh): number[] =>
      Array.from((mesh.geometry.getAttribute('color') as THREE.InterleavedBufferAttribute).data.array);
    /**
     * 建物メッシュと同じ頂点数のメッシュの頂点色
     * @param rooftop 屋上設備を描くか
     * @returns 頂点色
     */
    const buildingColors = async (rooftop: boolean): Promise<number[]> => {
      const world = new THREE.Group();
      await populateV3SceneGroup(
        world,
        project,
        rooftop ? { rooftop: { equipment: true, triangleBudget: 6000, parapets: true, aviationLights: false } } : {},
      );
      const expected = buildProceduralBuildingsMesh(buildings, null, null, { roofFinish: rooftop }) as THREE.Mesh;
      compactStaticGeometry(expected);
      const count = expected.geometry.getAttribute('position').count;
      const found = collect(
        world,
        (o) => o instanceof THREE.Mesh && o.geometry.getAttribute('position')?.count === count,
      ) as THREE.Mesh[];
      expect(found.length).toBeGreaterThan(0);
      return colorsOf(found[0]);
    };
    const finished = await buildingColors(true);
    expect(finished).not.toEqual(await buildingColors(false));
    const expected = buildProceduralBuildingsMesh(buildings, null, null, { roofFinish: true }) as THREE.Mesh;
    compactStaticGeometry(expected);
    expect(finished).toEqual(colorsOf(expected));
  });

  it('公園の木は指定したときだけ描く', async () => {
    const off = new THREE.Group();
    await populateV3SceneGroup(off, parkProject(1));
    expect(countNames(off).parkTreeCanopy).toBeUndefined();
    const on = new THREE.Group();
    await populateV3SceneGroup(on, parkProject(1), { parkTrees: true });
    expect(countNames(on).parkTreeCanopy).toBeGreaterThan(0);
  });

  it('カラスの止まり場・アイテムのマーカー・街灯は指定したときだけ置く', async () => {
    const project = parkProject(2, {
      ...crossRoads(false),
      objects: [{ id: 'p1', kind: 'pickup_health', x: 120, y: 130, z: 0 }],
    });
    const off = new THREE.Group();
    await populateV3SceneGroup(off, project, { enableStreamCache: true });
    expect(countNames(off).pickupMarker).toBeUndefined();
    expect((off.userData.v3StreamCache as V3StreamSceneCache).streetLights).toEqual([]);

    const on = new THREE.Group();
    await populateV3SceneGroup(on, project, {
      crowRoosts: true,
      includePickupMarkers: true,
      streetLights: true,
      enableStreamCache: true,
    });
    expect(countNames(on).pickupMarker).toBe(1);
    expect(Array.isArray(on.userData.crowRoostCandidates)).toBe(true);
    expect(typeof on.userData.crowPerchAt).toBe('function');
    expect((on.userData.v3StreamCache as V3StreamSceneCache).streetLights.length).toBeGreaterThan(0);
  });

  it('今の太陽の影の場に、橋脚と高架の車道・歩道を影を落とす物体として登録する', async () => {
    const project = viaductProject();
    const desc = buildPreviewSceneDescriptor(project);
    const world = new THREE.Group();
    await populateV3SceneGroup(world, project);
    const pillars = viaductPillarShadowCasters(desc.viaductPillars ?? []).length;
    const decks =
      elevatedTriangleCasters(desc.roadVertices, flatGround, 2).length +
      elevatedTriangleCasters(desc.sidewalkVertices, flatGround, 2).length;
    expect(pillars).toBeGreaterThan(0);
    expect(decks).toBeGreaterThan(0);
    expect((world.userData.shadowField as ShadowField).polygonCount).toBe(pillars + decks);
  });

  it('地形セルの無いマップでは街灯・止まる面の高さを置かない', async () => {
    const project = { ...parkProject(1), terrainCells: [] };
    const world = new THREE.Group();
    await populateV3SceneGroup(world, project, { crowRoosts: true, streetLights: true, enableStreamCache: true });
    expect(world.userData.crowPerchAt).toBeUndefined();
    const cache = world.userData.v3StreamCache as V3StreamSceneCache;
    expect(cache.streetLights).toEqual([]);
    expect(cache.surface).toBeUndefined();
    expect(cache.tactile).toBeUndefined();
  });

  it('境界のあるマップでは境界壁を置き、skipWorldBorder で省く', async () => {
    const project = parkProject(3, { tileRoles: buildPlazaTileRoles(3, 3) });
    project.spec.hasBorderPadding = true;
    const withBorder = new THREE.Group();
    await populateV3SceneGroup(withBorder, project);
    expect(countNames(withBorder).worldBorderWall).toBe(4);
    const skipped = new THREE.Group();
    await populateV3SceneGroup(skipped, project, { skipWorldBorder: true });
    expect(countNames(skipped).worldBorderWall).toBeUndefined();
  });
});

describe('チャンクの絞り込みとストリーミング', () => {
  it('対象外チャンクを取り除き、キャッシュ有効時は道路メッシュを待機させる', async () => {
    const project = parkProject(2, crossRoads(false));
    const plain = new THREE.Group();
    await populateV3SceneGroup(plain, project, { chunkKeysFilter: new Set(['0,0']) });
    expect((plain.userData.v3ChunkEntries as V3ChunkRenderEntry[]).map((e) => `${e.cx},${e.cy}`)).toEqual(['0,0']);
    expect(plain.children).toHaveLength(1);

    const cached = new THREE.Group();
    await populateV3SceneGroup(cached, project, { chunkKeysFilter: new Set(['0,0']), enableStreamCache: true });
    const cache = cached.userData.v3StreamCache as V3StreamSceneCache;
    expect(cache.standbyRoadObjects.size).toBeGreaterThan(0);
    expect(cache.assets.windUniform).toBe(cached.userData.gpuWindUniform);
    expect(cache.groundAt).toBeTypeOf('function');
    expect(cache.surface).toBeDefined();
    expect(cache.carriagewayMask).toBeDefined();
    expect(cache.terrainMaterial).toBeDefined();
    expect(cache.tactile).toBeDefined();
  });

  it('キャッシュを使って 1 チャンクずつ追加し、待機していた道路メッシュを戻す', async () => {
    const project = parkProject(2, crossRoads(false));
    const world = new THREE.Group();
    await populateV3SceneGroup(world, project, { chunkKeysFilter: new Set(['1,0']), enableStreamCache: true });
    const cache = world.userData.v3StreamCache as V3StreamSceneCache;
    const standby = cache.standbyRoadObjects.get('1,1') ?? [];
    expect(standby.length).toBeGreaterThan(0);

    const added = await appendV3SceneChunks(world, project, new Set(['1,0', '0,0', '1,1']));
    expect(added.map((e) => `${e.cx},${e.cy}`)).toEqual(['0,0', '1,1']);
    const entries = world.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    expect(entries.map((e) => `${e.cx},${e.cy}`)).toEqual(['1,0', '0,0', '1,1']);
    const [origin, diag] = added;
    expect(world.children).toContain(origin.group);
    expect(origin.centerX).toBe(100);
    expect(diag.centerY).toBe(300);
    for (const e of added) {
      const terrain = e.group.children.filter((c) => c.name === 'terrainMesh');
      expect(terrain).toHaveLength(1);
      const pos = (terrain[0] as THREE.Mesh).geometry.getAttribute('position');
      expect(Math.floor(pos.getX(0) / 200)).toBe(e.cx);
      expect(Math.floor(pos.getZ(0) / 200)).toBe(e.cy);
      expect(e.group.children.some((c) => c.name === 'parkPads' || c.userData.v3TerrainOrEnv === true)).toBe(true);
    }
    for (const obj of standby) {
      expect(diag.group.children).toContain(obj);
      expect(obj.userData.v3TerrainOrEnv).toBeUndefined();
    }
    const envChildren = diag.group.children.filter((c) => !standby.includes(c));
    for (const c of envChildren) expect(c.userData.v3TerrainOrEnv).toBe(true);
    expect(cache.standbyRoadObjects.has('1,1')).toBe(false);
  });

  it('キャッシュの有無によらず、対象外チャンクの道路メッシュも GPU から解放する', async () => {
    const project = parkProject(2, crossRoads(false));
    const dispose = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose');
    await populateV3SceneGroup(new THREE.Group(), project, { chunkKeysFilter: new Set(['0,0']) });
    const plain = dispose.mock.calls.length;
    dispose.mockClear();
    await populateV3SceneGroup(new THREE.Group(), project, {
      chunkKeysFilter: new Set(['0,0']),
      enableStreamCache: true,
    });
    expect(plain).toBeGreaterThan(0);
    // キャッシュがあると、後から読み込むチャンクの分（道路脇の斜面など）も作って待機させるので、解放する数は減らない
    expect(dispose.mock.calls.length).toBeGreaterThanOrEqual(plain);
  });

  it('キャッシュ経由の追加では対象チャンクの公園の草を描き、地形セルの無いマップには地形を描かない', async () => {
    const withCells = parkProject(2);
    const world = new THREE.Group();
    await populateV3SceneGroup(world, withCells, { chunkKeysFilter: new Set(['0,0']), enableStreamCache: true });
    const [added] = await appendV3SceneChunks(world, withCells, new Set(['1,1']));
    expect(added.grassGroup?.parent).toBe(added.group);

    const noCells = { ...parkProject(2), terrainCells: [] };
    const bare = new THREE.Group();
    await populateV3SceneGroup(bare, noCells, { chunkKeysFilter: new Set(['0,0']), enableStreamCache: true });
    const [bareAdded] = await appendV3SceneChunks(bare, noCells, new Set(['1,1']));
    expect(countNames(bareAdded.group).terrainMesh).toBeUndefined();
  });

  it('キャッシュが無い追加では、既にあるチャンクの作り直しを解放し、境界壁を作らない', async () => {
    // 外周 1 チャンクの内側に境界壁を置くため、3×3 以上で確かめる
    const project = parkProject(3);
    project.spec.hasBorderPadding = true;
    const world = new THREE.Group();
    await populateV3SceneGroup(world, project, { chunkKeysFilter: new Set(['0,0']) });
    const createElement = vi.fn(always({ getContext: always(null) }));
    vi.stubGlobal('document', { createElement });
    const dispose = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose');
    expect(await appendV3SceneChunks(world, project, new Set(['0,0']))).toEqual([]);
    expect(dispose).toHaveBeenCalled();
    expect(createElement).not.toHaveBeenCalled();
  });

  it('キャッシュ経由の追加はメッシュの種類ごとにフレームを譲る（建物の光を作る前と途中の 2 回を含む）', async () => {
    const project = parkProject(2);
    const world = new THREE.Group();
    await populateV3SceneGroup(world, project, { chunkKeysFilter: new Set(['0,0']), enableStreamCache: true });
    const pauses = await countYields(() => appendV3SceneChunks(world, project, new Set(['1,0'])));
    expect(pauses).toBe(23);
  });

  it('キャッシュが無ければ一時グループで構築し、未追加のチャンクだけ移す。空の指定は何もしない', async () => {
    const project = parkProject(2);
    const world = new THREE.Group();
    expect(await appendV3SceneChunks(world, project, new Set())).toEqual([]);
    expect(world.userData.v3ChunkEntries).toBeUndefined();

    await populateV3SceneGroup(world, project, { chunkKeysFilter: new Set(['0,0']) });
    const before = (world.userData.v3ChunkEntries as V3ChunkRenderEntry[])[0];
    const added = await appendV3SceneChunks(world, project, new Set(['0,0', '0,1']));
    expect(added.map((e) => `${e.cx},${e.cy}`)).toEqual(['0,1']);
    expect(world.children).toContain(added[0].group);
    expect(added[0].group.parent).toBe(world);
    const entries = world.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    expect(entries).toEqual([before, added[0]]);
    expect(world.children.filter((c) => c.name === 'worldBorderWall')).toHaveLength(0);
  });
});

describe('道路の層', () => {
  it('地上の車道・歩道は遮蔽と透過の対象外、高架の車道は対象（地面関数あり）', () => {
    const project = viaductProject();
    const desc = buildPreviewSceneDescriptor(project);
    const world = new THREE.Group();
    const entries = new Map<string, V3ChunkRenderEntry>();
    addRoadLayers(world, desc, entries, {}, () => 0);
    const roads = collect(world, (o) => o.name === 'roadSurface');
    const elevated = roads.filter((r) => !r.userData.noOcclusion);
    expect(elevated.length).toBeGreaterThan(0);
    for (const r of elevated) expect(r.userData.noSeeThrough).toBeUndefined();
    const flat = new THREE.Group();
    addRoadLayers(flat, desc, new Map(), {}, () => 100);
    const groundRoads = collect(flat, (o) => o.name === 'roadSurface');
    expect(groundRoads.length).toBeGreaterThan(0);
    for (const r of groundRoads) expect(r.userData).toMatchObject({ noOcclusion: true, noSeeThrough: true });
    const caps = collect(world, (o) => o.userData.noSeeThrough === true && o.name === '');
    expect(caps.length).toBeGreaterThan(0);
    const capColor = ((caps[0] as THREE.Mesh).material as THREE.MeshLambertMaterial).color.getHex();
    expect(capColor).toBe(0x9aa3ad);
  });

  it('坂道の地面が消えないよう、地上と高架の車道・歩道でマテリアルを分ける', () => {
    const desc = buildPreviewSceneDescriptor(viaductProject());
    const world = new THREE.Group();
    addRoadLayers(world, desc, new Map(), {}, (x) => (x < 200 ? 0 : 100));
    applySeeThroughToGroup(world, createSeeThroughUniforms());
    const surfaces = collect(world, (o) => o.name === 'roadSurface' || o.name === 'sidewalkSurface');
    const grounds = surfaces.filter((o) => o.userData.noSeeThrough);
    expect(grounds.length).toBeGreaterThan(0);
    expect(grounds.length).toBeLessThan(surfaces.length);
    for (const o of surfaces) {
      const key = ((o as THREE.Mesh).material as THREE.Material).customProgramCacheKey();
      expect(key.includes('see-through'), o.name).toBe(!o.userData.noSeeThrough);
    }
  });

  it('地面関数が無ければ車道・歩道を分けずに名前だけ付ける。線路・枕木・橋脚の頂部も色で描く', () => {
    const t = new Float32Array([10, 0, 10, 20, 0, 10, 10, 0, 20]);
    const desc = {
      ...buildPreviewSceneDescriptor(parkProject(1, crossRoads(false))),
      railSleeperVertices: t,
      railTrackVertices: t,
      viaductPillarCapVertices: t,
    };
    const world = new THREE.Group();
    addRoadLayers(world, desc, new Map(), {});
    const names = countNames(world);
    expect(names.roadSurface).toBeGreaterThan(0);
    expect(names.sidewalkSurface).toBeGreaterThan(0);
    for (const r of collect(world, (o) => o.name === 'roadSurface' || o.name === 'sidewalkSurface'))
      expect(r.userData).toEqual({});
    const unnamed = collect(world, (o) => o instanceof THREE.Mesh && o.name === '');
    const byColor = new Map(unnamed.map((o) => [materialColor(o), o]));
    expect(byColor.get(0x4a3328)?.userData).toEqual({});
    expect(byColor.get(0xe5e7eb)?.userData).toEqual({ noOcclusion: true });
    expect(byColor.get(0x9aa3ad)?.userData).toEqual({ noSeeThrough: true });
    for (const c of [0x4a3328, 0xe5e7eb, 0x9aa3ad])
      expect(((byColor.get(c) as THREE.Mesh).material as THREE.Material).side).toBe(THREE.DoubleSide);
  });

  it('地上の歩道も名前と遮蔽・透過の除外を持ち、高架の歩道は名前だけ持つ', () => {
    const desc = buildPreviewSceneDescriptor(parkProject(2, crossRoads(false)));
    const ground = new THREE.Group();
    addRoadLayers(ground, desc, new Map(), {}, () => 100);
    const groundWalks = collect(ground, (o) => o.name === 'sidewalkSurface');
    expect(groundWalks.length).toBeGreaterThan(0);
    for (const w of groundWalks) expect(w.userData).toEqual({ noOcclusion: true, noSeeThrough: true });
    // 地上の道路は、地面からどれだけ離れていても高架にしない
    const steep = new THREE.Group();
    addRoadLayers(steep, desc, new Map(), {}, () => -100);
    for (const w of collect(steep, (o) => o.name === 'sidewalkSurface')) expect(w.userData.noSeeThrough).toBe(true);
    const roads = crossRoads(false);
    const raised = roads.edges.map((e): typeof e => ({ ...e, elevationMode: 'custom', customHeightMeters: 8 }));
    const elevated = new THREE.Group();
    const raisedDesc = buildPreviewSceneDescriptor(parkProject(2, { ...roads, edges: raised }));
    addRoadLayers(elevated, raisedDesc, new Map(), {}, flatGround);
    const elevatedWalks = collect(elevated, (o) => o.name === 'sidewalkSurface');
    expect(elevatedWalks.length).toBeGreaterThan(0);
    for (const w of elevatedWalks) expect(w.userData).toEqual({});
  });

  it('区画線・路面標示は遮蔽の対象外', () => {
    const desc = buildPreviewSceneDescriptor(parkProject(2, crossRoads(true)));
    const world = new THREE.Group();
    addRoadLayers(world, desc, new Map(), {}, flatGround);
    for (const mat of [getRoadLineMaterial(), getRoadDecalMaterial()]) {
      const meshes = collect(world, (o) => (o as THREE.Mesh).material === mat);
      expect(meshes.length).toBeGreaterThan(0);
      for (const m of meshes) expect(m.userData).toEqual({ noOcclusion: true });
    }
  });

  it('高架の構造は両面・頂点色で描き、床版の下を暗くする', () => {
    const desc = buildPreviewSceneDescriptor(viaductProject());
    /**
     * 高架の構造（頂点色の色付きメッシュ）の頂点色
     * @param d シーン記述子
     * @returns メッシュと頂点色
     */
    const structure = (d: typeof desc): { mesh: THREE.Mesh; colors: number[] } => {
      const world = new THREE.Group();
      addRoadLayers(world, d, new Map(), {}, flatGround);
      const meshes = collect(world, (o) => o.name === 'roadTint' && materialColor(o) === 0x9aa3ad) as THREE.Mesh[];
      expect(meshes.length).toBeGreaterThan(0);
      const colors = meshes.flatMap((m) => Array.from(m.geometry.getAttribute('color').array));
      return { mesh: meshes[0], colors };
    };
    const shaded = structure(desc);
    const mat = shaded.mesh.material as THREE.MeshLambertMaterial;
    expect(mat).toMatchObject({ vertexColors: true, side: THREE.DoubleSide });
    const plain = structure({ ...desc, viaductDecks: [] });
    expect(Math.min(...shaded.colors)).toBeLessThan(Math.min(...plain.colors));
  });

  it('橋脚の影はチャンクごとにまとめ、同じチャンクの橋脚の影を全て含む', () => {
    const desc = buildPreviewSceneDescriptor(viaductProject());
    const casters = viaductPillarShadowCasters(desc.viaductPillars ?? []);
    const entries = new Map<string, V3ChunkRenderEntry>();
    addElevatedShadows(new THREE.Group(), desc, flatGround, entries);
    const byChunk = new Map<string, ShadowCaster[]>();
    for (const c of casters) {
      const key = `${Math.floor(c.polygon[0][0] / 200)},${Math.floor(c.polygon[0][1] / 200)}`;
      byChunk.set(key, [...(byChunk.get(key) ?? []), c]);
    }
    expect(byChunk.size).toBeGreaterThan(1);
    for (const [key, list] of byChunk) {
      expect(list.length).toBeGreaterThan(1);
      const mesh = entries.get(key)?.group.children.find((c) => c.name === 'viaductPillarShadow') as THREE.Mesh;
      const expected = buildShadowCastersMesh(list, flatGround) as THREE.Mesh;
      expect(mesh.geometry.getAttribute('position').count).toBe(expected.geometry.getAttribute('position').count);
    }
  });

  it('高架の床版の影と橋脚の影を、影フラグ付きでチャンクへ置く', () => {
    const project = viaductProject();
    const desc = buildPreviewSceneDescriptor(project);
    const world = new THREE.Group();
    const entries = new Map<string, V3ChunkRenderEntry>();
    addElevatedShadows(world, desc, () => 0, entries);
    const shadows = collect(world, (o) => o.userData.elevatedShadow === true);
    const pillars = shadows.filter((s) => s.name === 'viaductPillarShadow');
    expect(pillars.length).toBeGreaterThan(0);
    expect(shadows.length).toBeGreaterThan(pillars.length);
    for (const s of shadows) expect(s.userData.noOcclusion).toBe(true);
  });
});

describe('信号機', () => {
  it('信号のある交差点だけ柱・灯・路面の光を置き、柱はチャンクに入れる', async () => {
    const none = new THREE.Group();
    await populateV3SceneGroup(none, parkProject(2, crossRoads(false)));
    expect(countNames(none).trafficSignalLamps).toBeUndefined();
    expect(none.userData.trafficSignalLights).toBeUndefined();

    const world = new THREE.Group();
    await populateV3SceneGroup(world, parkProject(2, crossRoads(true)));
    const names = countNames(world);
    expect(names.trafficSignalLamps).toBe(1);
    expect(names.trafficSignalGlow).toBe(1);
    expect(world.userData.trafficSignalLights).toBeDefined();
    const entries = world.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    const poleChunks = entries.filter((e) => e.group.children.some((c) => c.name === 'trafficSignalPoles'));
    expect(poleChunks.map((e) => `${e.cx},${e.cy}`).sort()).toEqual(['0,0', '0,1', '1,0', '1,1']);
    const lamps = collect(world, (o) => o.name === 'trafficSignalLamps')[0] as THREE.InstancedMesh;
    expect(lamps.parent).toBe(world);
    expect(lamps.userData.noOcclusion).toBe(true);
    // 置いた時点で 0 秒の灯火を点け、全て消灯の色のままにしない
    const lampColors = Array.from(lamps.instanceColor?.array ?? []);
    const distinct = new Set(lampColors.map((_v, i) => (i % 3 === 0 ? lampColors.slice(i, i + 3).join() : '')));
    distinct.delete('');
    expect(distinct.size).toBeGreaterThan(1);
  });
});

describe('範囲を絞った信号機・夜の光・環境', () => {
  /**
   * 指定チャンクだけを構築したワールドと、チャンクのキーごとのエントリ
   * @param project マップ
   * @param key 対象チャンク
   * @param options 追加の指定
   * @returns ワールドと対象チャンクのエントリ
   */
  async function onlyChunk(project: MapProject, key: string, options: PopulateV3SceneOptions = {}) {
    const world = new THREE.Group();
    await populateV3SceneGroup(world, project, { ...options, chunkKeysFilter: new Set([key]) });
    const [entry] = world.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    return { world, entry };
  }

  /**
   * 編集プレビューの指定
   * @returns 空のキャッシュを持つ指定
   */
  function previewOptions(): NonNullable<PopulateV3SceneOptions['preview']> {
    return { cache: {}, append: false, signal: new AbortController().signal };
  }

  /**
   * 灯火の数
   * @param world ワールド
   * @returns 灯火のインスタンス数の合計
   */
  function lampCount(world: THREE.Object3D): number {
    const lamps = collect(world, (o) => o.name === 'trafficSignalLamps') as THREE.InstancedMesh[];
    return lamps.reduce((sum, mesh) => sum + mesh.count, 0);
  }

  it('信号の灯は対象チャンクの柱の分だけ置き、信号の無いチャンクだけなら置かない', async () => {
    const project = parkProject(3, { ...crossRoads(true), tileRoles: buildPlazaTileRoles(3, 3) });
    const full = new THREE.Group();
    await populateV3SceneGroup(full, project);
    const parts = await Promise.all(['0,0', '1,0', '0,1', '1,1'].map((key) => onlyChunk(project, key)));
    for (const { world } of parts) expect(lampCount(world)).toBeGreaterThan(0);
    expect(parts.reduce((sum, { world }) => sum + lampCount(world), 0)).toBe(lampCount(full));

    const { world: far } = await onlyChunk(project, '2,2');
    expect(far.userData.trafficSignalLights).toBeUndefined();
    expect(lampCount(far)).toBe(0);
  });

  it('編集プレビューの信号の灯はチャンクの中に置き、ワールドには置かない', async () => {
    const { world, entry } = await onlyChunk(parkProject(2, crossRoads(true)), '1,1', { preview: previewOptions() });
    expect(world.userData.trafficSignalLights).toBeUndefined();
    const lamps = collect(world, (o) => o.name === 'trafficSignalLamps');
    expect(lamps.map((o) => o.parent)).toEqual([entry.group]);
  });

  it('夜の光は光の中心があるチャンクに置く（編集プレビューでは配置だけを持つ）', async () => {
    const project = parkProject(2, crossRoads(false));
    const night = { nightLights: true, streetLights: true };
    const game = await onlyChunk(project, '1,1', night);
    const glow = game.entry.group.getObjectByName('nightGlow') as THREE.Mesh;
    glow.geometry.computeBoundingBox();
    const box = glow.geometry.boundingBox as THREE.Box3;
    // 道路沿いの街灯の光だまりは半径が大きいので、中心で確かめる
    expect(box.getCenter(new THREE.Vector3()).x).toBeGreaterThan(200);
    expect(box.getCenter(new THREE.Vector3()).z).toBeGreaterThan(200);

    const preview = await onlyChunk(project, '1,1', { ...night, preview: previewOptions() });
    expect(preview.entry.group.getObjectByName('nightGlow')).toBeUndefined();
    const centers = (preview.entry.nightGlow?.quads ?? []).map(({ corners: [a, , c] }) => [a[0] + c[0], a[1] + c[1]]);
    expect(centers.length).toBeGreaterThan(0);
    expect(centers.flat().every((sum) => sum / 2 >= 200)).toBe(true);
  });

  it('光る板の無いチャンクには、編集プレビューの夜の光を持たせない', () => {
    const project = createTestMapProject({ chunksX: 1, chunksY: 1, ...crossRoads(false) });
    const [building] = buildPreviewSceneDescriptor(project).proceduralEnv.buildings;
    const world = new THREE.Group();
    const entries = new Map<string, V3ChunkRenderEntry>();
    const lit = ensureChunkEntry(entries, world, 0, 0);
    const dark = ensureChunkEntry(entries, world, 1, 0);
    const buildings = [
      { ...building, cx: 0, cy: 0 },
      // 足元の形を持たない建物は、こぼれ光を出さない
      {
        ...building,
        cx: 1,
        cy: 0,
        footprintPolygon: undefined,
        footprintShape: 'box' as const,
        collisionParts: [],
        projectingSigns: [],
      },
    ];
    const front = { awnings: [], flags: [], entrances: [], signs: [], kickboards: [] };
    const options = { nightLights: true, chunkKeysFilter: new Set(['0,0', '1,0']), preview: previewOptions() };
    addSceneLights(world, project, buildings, flatGround, options, [], entries, front);
    expect(lit.nightGlow?.quads.length).toBeGreaterThan(0);
    expect(dark.nightGlow).toBeUndefined();
  });

  it('店先の明かりは、日除けを描くなら日除けの数だけ、描かないなら入口の数だけ置く', () => {
    const project = parkProject(1);
    const at = { x: 50, y: 50, angle: 0, width: 3 };
    const awning = { ...at, depth: 1, groundZ: 0 } as StreetDressingPlan['awnings'][number];
    const entrance = at as StreetDressingPlan['entrances'][number];
    const front = { awnings: [awning, awning, awning], entrances: [entrance], flags: [], signs: [], kickboards: [] };
    /**
     * 光る板の頂点の数を数える
     * @param plan 通り沿いの配置
     * @param streetDressing 日除けを描くか
     * @returns 頂点の数
     */
    function glowVertices(plan: StreetDressingPlan, streetDressing: boolean): number {
      const world = new THREE.Group();
      addSceneLights(world, project, [], flatGround, { nightLights: true, streetDressing }, [], undefined, plan);
      const glow = world.getObjectByName('nightGlow') as THREE.Mesh | undefined;
      return glow?.geometry.getAttribute('position').count ?? 0;
    }
    const perEntrance = glowVertices(front, false);
    expect(perEntrance).toBeGreaterThan(0);
    expect(glowVertices(front, true)).toBe(perEntrance * 3);
    expect(glowVertices({ ...front, awnings: [] }, true)).toBe(0);
  });

  it('環境は対象チャンクにだけ作り、中断済みなら何も作らない', async () => {
    const project = parkProject(2);
    const desc = buildPreviewSceneDescriptor(project);
    const { proceduralEnv } = desc;
    const field = buildSceneShadowField(desc, flatGround);
    /**
     * 環境だけを構築する
     * @param extra 追加の指定
     * @returns 作られたチャンクのキー
     */
    async function build(extra: Parameters<typeof addProceduralEnvironment>[6]): Promise<string[]> {
      const entries = new Map<string, V3ChunkRenderEntry>();
      const slice = { sliceStart: performance.now() };
      await addProceduralEnvironment(new THREE.Group(), proceduralEnv, flatGround, field, entries, slice, extra);
      return [...entries.keys()];
    }
    expect(await build({ chunkKeysFilter: new Set(['1,0']) })).toEqual(['1,0']);
    expect(await build({})).toHaveLength(4);
    await expect(build({ signal: AbortSignal.abort() })).rejects.toThrow();
  });

  it('中断済みの編集プレビューは、地形を置く前に構築を止める', async () => {
    const world = new THREE.Group();
    const preview = { ...previewOptions(), signal: AbortSignal.abort() };
    await expect(populateV3SceneGroup(world, parkProject(1), { preview })).rejects.toThrow();
    expect(world.children).toHaveLength(0);
  });

  it('近景ディテールとして、建物と店先の細かいメッシュだけを距離で隠す', async () => {
    const world = new THREE.Group();
    await populateV3SceneGroup(world, createTestMapProject({ chunksX: 2, chunksY: 2, ...crossRoads(false) }), {
      footprintAo: true,
      glassGlare: true,
      streetDressing: true,
      rooftop: { equipment: true, aviationLights: false, triangleBudget: 5000, parapets: true },
    });
    const entries = world.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    const names = new Set(entries.flatMap((e) => (e.detailObjects ?? []).map((o) => o.name)));
    expect(names).toEqual(new Set(['rooftopShadows', 'streetAwnings', 'footprintAo', 'glassGlare', 'noboriFlags']));
  });
});

describe('プロシージャル環境の追加の指定・カラスの止まり場', () => {
  it('地形セルがあれば地形表面・点字ブロックを求め、屋上設備の指定を引き継ぐ', () => {
    const project = parkProject(1, crossRoads(false));
    const extra = proceduralEnvExtra(
      project,
      { rooftop: { equipment: true, aviationLights: false, triangleBudget: 77, parapets: true }, streetDressing: true },
      () => 0,
      [],
    );
    if (!extra) throw new Error('追加の指定が無い');
    expect(extra.surface).toBeDefined();
    expect(extra.tactile).toBeDefined();
    expect(extra.roadSurfaces).toBe(getProjectRoadSurfaces(project));
    expect(extra.streetDressing).toBeDefined();
    expect(extra.rooftop).toMatchObject({ triangleBudget: 77, parapets: true });
    const flat = proceduralEnvExtra({ ...project, terrainCells: [] }, { streetDressing: true }, () => 0, []);
    expect(flat).toMatchObject({
      surface: undefined,
      tactile: undefined,
      streetDressing: undefined,
      rooftop: undefined,
    });
  });

  it('地形セルがあれば路地の止まり場も加える', () => {
    const project = createTestMapProject({ chunksX: 1, chunksY: 1, ...crossRoads(false) });
    const buildings = buildPreviewSceneDescriptor(project).proceduralEnv.buildings;
    const groundAt = flatGround;
    const area = projectPlayableBounds(project);
    const base = collectCrowRoostCandidates(buildings, sampleSidewalkFrontage(project, 40, 10), groundAt, area);
    const gaps = collectGapRoosts(buildings, getProjectRoadSurfaces(project), groundAt, area);
    expect(gaps.length).toBeGreaterThan(0);
    expect(collectSceneCrowRoosts(project, buildings, groundAt)).toEqual([...base, ...gaps]);
    const flat = { ...project, terrainCells: [] };
    expect(collectSceneCrowRoosts(flat, buildings, groundAt)).toHaveLength(
      collectCrowRoostCandidates(buildings, sampleSidewalkFrontage(flat, 40, 10), groundAt, area).length,
    );
  });
});

describe('境界壁', () => {
  it('プレイ可能範囲の 4 辺に半透明の壁を置き、境界の無いマップには置かない', () => {
    const none = new THREE.Group();
    addWorldBorderWalls(none, parkProject(2));
    expect(none.children).toHaveLength(0);

    const project = parkProject(4);
    project.spec.chunksX = 5;
    project.spec.hasBorderPadding = true;
    const b = projectPlayableBounds(project);
    const world = new THREE.Group();
    addWorldBorderWalls(world, project);
    const walls = world.children as THREE.Mesh[];
    expect(walls).toHaveLength(4);
    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.maxY) / 2;
    expect(walls.map((w) => w.position.toArray())).toEqual([
      [cx, 14, b.minY],
      [cx, 14, b.maxY],
      [b.minX, 14, cy],
      [b.maxX, 14, cy],
    ]);
    expect(walls.map((w) => w.rotation.y)).toEqual([0, 0, Math.PI / 2, Math.PI / 2]);
    const widths = walls.map((w) => (w.geometry as THREE.PlaneGeometry).parameters);
    expect(widths[0]).toMatchObject({ width: b.maxX - b.minX, height: 36 });
    expect(widths[2]).toMatchObject({ width: b.maxY - b.minY, height: 36 });
    const mat = walls[0].material as THREE.MeshBasicMaterial;
    expect(mat).toMatchObject({ transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false });
    expect(mat.color.getHex()).toBe(0x38bdf8);
    expect(walls.every((w) => w.userData.noOcclusion === true)).toBe(true);
    expect(world.userData.worldBorderTexture).toBeUndefined();
  });

  it('ブラウザではストライプのテクスチャを作り、壁の長さに応じて繰り返す', () => {
    const calls: string[] = [];
    const canvas = { width: 0, height: 0, getContext: always(recordingContext(calls)) };
    vi.stubGlobal('document', { createElement: always(canvas) });
    const project = parkProject(3);
    project.spec.chunksX = 12;
    project.spec.hasBorderPadding = true;
    const world = new THREE.Group();
    addWorldBorderWalls(world, project);
    const tex = world.userData.worldBorderTexture as THREE.CanvasTexture;
    expect(tex).toBeInstanceOf(THREE.CanvasTexture);
    expect([tex.wrapS, tex.wrapT]).toEqual([THREE.RepeatWrapping, THREE.RepeatWrapping]);
    expect([canvas.width, canvas.height]).toEqual([64, 64]);
    expect(tex.repeat.toArray()).toEqual([Math.round(2000 / 8), 4]);
    expect(((world.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).map).toBe(tex);
    expect(calls.slice(0, 5)).toEqual([
      'clearRect(0,0,64,64)',
      'fillStyle=rgba(56, 189, 248, 0.18)',
      'fillRect(0,0,64,64)',
      'strokeStyle=rgba(125, 211, 252, 0.78)',
      'lineWidth=10',
    ]);
    const strokes = calls.slice(5);
    expect(strokes.filter((c) => c === 'stroke()')).toHaveLength(7);
    expect(strokes.slice(0, 4)).toEqual(['beginPath()', 'moveTo(-64,0)', 'lineTo(0,64)', 'stroke()']);
    expect(strokes.slice(-3)).toEqual(['moveTo(128,0)', 'lineTo(192,64)', 'stroke()']);

    const small = parkProject(3);
    small.spec.hasBorderPadding = true;
    const smallWorld = new THREE.Group();
    addWorldBorderWalls(smallWorld, small);
    expect((smallWorld.userData.worldBorderTexture as THREE.Texture).repeat.toArray()).toEqual([25, 4]);
  });

  it('2D コンテキストが取れなければテクスチャ無しで壁を置く', () => {
    vi.stubGlobal('document', { createElement: always({ getContext: always(null) }) });
    const project = parkProject(3);
    project.spec.hasBorderPadding = true;
    const world = new THREE.Group();
    addWorldBorderWalls(world, project);
    expect(world.children).toHaveLength(4);
    expect(world.userData.worldBorderTexture).toBeUndefined();
  });
});
