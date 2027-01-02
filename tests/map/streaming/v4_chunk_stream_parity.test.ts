import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ShadowField } from '../../../src/domain/placement/projectedShadow';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { setV3AviationLightLook, updateV3AviationLights } from '../../../src/map/buildings/RooftopLayer';
import {
  extractTarGzToOpfs,
  InMemoryMapFsAdapter,
  resetV4MapStorageAdapter,
  setV4MapStorageAdapter,
} from '../../../src/map/storage/opfsMapStorage';
import { V4ChunkSceneStreamer } from '../../../src/map/storage/v4ChunkStreamer';
import { packV4MapTarGz } from '../../../src/map/storage/v4TarGz';
import {
  type PopulateV3SceneOptions,
  populateV3SceneGroup,
  type V3ChunkRenderEntry,
} from '../../../src/map/V3SceneBuilder';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

const MAP_ID = 'stream_parity_test';
const SCENE: PopulateV3SceneOptions = {
  streetDressing: true,
  streetLights: true,
  parkTrees: true,
  footprintAo: true,
  nightLights: true,
  crowRoosts: true,
  rooftop: { equipment: true, parapets: true, aviationLights: true, triangleBudget: 6000 },
};
/** 全域を一度に作るときはマップ全体で 1 つ、逐次読込では建物の分をチャンクごとに持つ光のメッシュ */
const LIGHT_MESHES = ['nightGlow', 'aviationLights'];

/**
 * チャンクごとに、道路から離れた 1 区画（5×4 タイル）だけを商業地にする
 * @returns タイルの用途
 */
function blocksPerChunk(): Record<string, string> {
  const tiles = [0, 1, 2, 3].flatMap((cx) =>
    Array.from({ length: 20 }, (_, i) => `${cx * 20 + 3 + (i % 5)},${14 + Math.floor(i / 5)}`),
  );
  return Object.fromEntries(tiles.map((tile) => [tile, 'commercial']));
}

/**
 * 緩い坂（斜面になる）と急な坂（擁壁とガードレールになる）を通り、東に信号のある十字路がある 4 チャンクのマップ
 * @param tileRoles タイルの用途（省略時は、チャンクごとに 1 区画だけ建物のある街。構築を速くするため）
 * @returns マップ
 */
function hillyTown(tileRoles: Record<string, string> = blocksPerChunk()): MapProject {
  return createTestMapProject({
    tileRoles,
    chunksX: 4,
    chunksY: 1,
    nodes: [
      gnode('W', 20, 100),
      gnode('J', 500, 100, { hasTrafficLight: true }),
      gnode('E', 780, 100),
      gnode('N', 500, 20),
      gnode('S', 500, 180),
    ],
    edges: [gedge('w', 'W', 'J'), gedge('e', 'J', 'E'), gedge('n', 'J', 'N'), gedge('s', 'J', 'S')],
    /**
     * 南へ上る地形（途中から急になる）
     * @param gx セルの列
     * @param gy セルの行
     * @returns 地形セル
     */
    configureCell: (gx, gy) => ({ z: gy * (gx < 24 ? 0.8 : 4), slopeEast: true, slopeSouth: true }),
  });
}

/**
 * 建物の代わりに、チャンク 0 と 1 の境目（タイル 20）をまたぐ森があるマップ
 * @returns マップ
 */
function forestAcrossChunks(): MapProject {
  const tiles = Array.from({ length: 12 * 6 }, (_, i) => `${14 + (i % 12)},${14 + Math.floor(i / 12)}`);
  const project = hillyTown(Object.fromEntries(tiles.map((tile) => [tile, 'park'])));
  project.spec.forestParks = true;
  return project;
}

/** 全域を一度に作ったシーン（マップごとに 1 度だけ作る。比べる相手として読むだけで、書き換えない） */
const wholeScenes = new Map<() => MapProject, Promise<{ project: MapProject; whole: THREE.Group }>>();

/**
 * マップと、全域を一度に作ったシーンを返す
 * @param build マップを作る関数
 * @returns マップとシーン
 */
function wholeSceneOf(build: () => MapProject): Promise<{ project: MapProject; whole: THREE.Group }> {
  const cached = wholeScenes.get(build);
  if (cached) return cached;
  const project = build();
  const whole = new THREE.Group();
  const scene = populateV3SceneGroup(whole, project, SCENE).then(() => ({ project, whole }));
  wholeScenes.set(build, scene);
  return scene;
}

/**
 * チャンクの中のメッシュを、名前・素材と頂点数の一覧にする（まとめ方の違う光のメッシュは除く）
 * @param group シーン
 * @param key チャンクキー
 * @returns 並べ替えた一覧
 */
function partsOf(group: THREE.Group, key: string): string[] {
  const entries = group.userData.v3ChunkEntries as V3ChunkRenderEntry[];
  const entry = entries.find((e) => `${e.cx},${e.cy}` === key);
  if (!entry) throw new Error(`チャンク ${key} が無い`);
  const out: string[] = [];
  entry.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || LIGHT_MESHES.includes(o.name)) return;
    const count = o instanceof THREE.InstancedMesh ? o.count : 1;
    out.push(`${o.name}/${(o.material as THREE.Material).type}:${o.geometry.getAttribute('position').count}x${count}`);
  });
  return out.sort();
}

/**
 * マップ全体で 1 つの信号の灯の数
 * @param group シーン
 * @returns 灯の数
 */
function lampCount(group: THREE.Group): number {
  return (group.getObjectByName('trafficSignalLamps') as THREE.InstancedMesh | undefined)?.count ?? 0;
}

/**
 * 光のメッシュの大きさ（航空障害灯は灯の数、夜の光は頂点数）の合計
 * @param root 数える範囲
 * @param name メッシュの名前
 * @returns 合計
 */
function lightSize(root: THREE.Object3D, name: string): number {
  let total = 0;
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.name !== name) return;
    total += o instanceof THREE.InstancedMesh ? o.count : o.geometry.getAttribute('position').count;
  });
  return total;
}

/**
 * 範囲を絞って読み込むストリーマーを作る（1 度に 1 チャンクだけ読み込む）
 * @param project マップ
 * @returns シーンとストリーマー
 */
async function startStreaming(project: MapProject): Promise<{ streamed: THREE.Group; streamer: V4ChunkSceneStreamer }> {
  await extractTarGzToOpfs(MAP_ID, packV4MapTarGz(project), 'cache');
  const streamed = new THREE.Group();
  const streamer = new V4ChunkSceneStreamer(streamed, MAP_ID, 'cache', {
    loadRadiusMeters: 100,
    unloadRadiusMeters: 150,
    wholeMap: project,
    sceneOptions: SCENE,
  });
  await streamer.initAt(100, 100);
  return { streamed, streamer };
}

describe('ゲーム本体の逐次読込と、全域を一度に作る描画の一致', () => {
  beforeEach(() => setV4MapStorageAdapter(new InMemoryMapFsAdapter()));
  afterEach(() => resetV4MapStorageAdapter());

  it.each([
    ['街', hillyTown, ['wallGuardrailBeams', 'wallGuardrailPosts', 'trafficSignalPoles']],
    ['森', forestAcrossChunks, ['parkTreeCanopy', 'parkTreeShadow']],
  ])(
    '%s: 最初に読み込むチャンクも、後から読み込むチャンクも、離れて戻ったチャンクも、同じ物を描く',
    async (_name, build, required) => {
      const { project, whole } = await wholeSceneOf(build);

      const { streamed, streamer } = await startStreaming(project);
      expect(streamer.getLoadedChunkKeys()).toEqual(['0,0']);
      expect(lampCount(streamed)).toBe(lampCount(whole));

      const seen = new Set<string>();
      for (const cx of [0, 1, 2, 3, 2, 1, 0]) {
        streamer.update({ x: cx * 200 + 100, y: 100 }, 1);
        await streamer.waitForPendingLoads();
        const parts = partsOf(streamed, `${cx},0`);
        expect(parts, `チャンク ${cx}`).toEqual(partsOf(whole, `${cx},0`));
        for (const part of parts) seen.add(part.split('/')[0]);
      }
      // 比べた中に、道路脇の部品・信号機・森の木が実際に入っている
      expect([...seen]).toEqual(expect.arrayContaining(['roadsideSlope', ...required]));
      streamer.dispose();
    },
  );

  it('影の場とカラスの止まり場は、最初に読み込む範囲の外の建物からも求める', async () => {
    const { project, whole } = await wholeSceneOf(hillyTown);
    const { streamed, streamer } = await startStreaming(project);

    const expected = whole.userData.shadowField as ShadowField;
    const actual = streamed.userData.shadowField as ShadowField;
    expect(expected.polygonCount).toBeGreaterThan(20);
    expect(actual.polygonCount).toBe(expected.polygonCount);
    expect(streamed.userData.crowRoostCandidates).toEqual(whole.userData.crowRoostCandidates);
    streamer.dispose();
  });

  it('建物の光と航空障害灯は、読み込んだチャンクの建物と一緒に現れて消え、合わせると全域の分になる', async () => {
    const { project, whole } = await wholeSceneOf(hillyTown);
    const { streamed, streamer } = await startStreaming(project);
    /**
     * 読み込み済みのチャンクが持つ光の大きさ
     * @param name メッシュの名前
     * @returns 合計
     */
    const inChunks = (name: string): number =>
      (streamed.userData.v3ChunkEntries as V3ChunkRenderEntry[]).reduce((sum, e) => sum + lightSize(e.group, name), 0);

    const total = new Map(LIGHT_MESHES.map((name) => [name, lightSize(streamed, name) - inChunks(name)]));
    for (const cx of [0, 1, 2, 3]) {
      streamer.update({ x: cx * 200 + 100, y: 100 }, 1);
      await streamer.waitForPendingLoads();
      expect(streamer.getLoadedChunkKeys()).toEqual([`${cx},0`]);
      for (const name of LIGHT_MESHES) total.set(name, (total.get(name) ?? 0) + inChunks(name));
    }
    for (const name of LIGHT_MESHES) {
      expect(lightSize(whole, name), name).toBeGreaterThan(0);
      expect(total.get(name), name).toBe(lightSize(whole, name));
    }
    streamer.dispose();
  });

  it('航空障害灯の大きさと点滅は、後から読み込んだチャンクの灯にも効く', async () => {
    const { streamed, streamer } = await startStreaming(hillyTown());
    setV3AviationLightLook(streamed, 7, 3);
    let checked = 0;
    for (const cx of [1, 2, 3]) {
      streamer.update({ x: cx * 200 + 100, y: 100 }, 1);
      await streamer.waitForPendingLoads();
      updateV3AviationLights(streamed, cx);
      const lights = streamed.getObjectByName('aviationLights') as THREE.InstancedMesh | undefined;
      // 高い建物の無いチャンクには灯が無い
      if (!lights) continue;
      const { uRadius, uIntensity, uTime } = (lights.material as THREE.ShaderMaterial).uniforms;
      expect([uRadius.value, uIntensity.value, uTime.value]).toEqual([7, 3, cx]);
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
    streamer.dispose();
  });
});
