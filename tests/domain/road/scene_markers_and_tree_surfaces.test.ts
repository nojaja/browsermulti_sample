import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { getProjectRoadSurfaces } from '../../../src/domain/road/walkSurface';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import {
  populateV3SceneGroup,
  releaseGpuGeometry,
  type V3ChunkRenderEntry,
  type V3PreviewSceneCache,
} from '../../../src/map/V3SceneBuilder';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { buildParkTileRoles, createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 2x2 チャンクの公園に、アイテムを 3 つ置いたマップ
 * @param extra 上書きする項目
 * @returns マップ
 */
function pickupPark(extra: Parameters<typeof createTestMapProject>[0] = {}): MapProject {
  const project = createTestMapProject({ chunksX: 2, chunksY: 2, tileRoles: buildParkTileRoles(2, 2), ...extra });
  const spots: Array<[string, number, number]> = [
    ['a', 50, 60],
    ['b', 250, 70],
    ['c', 260, 80],
  ];
  project.objects = spots.map(
    ([id, x, y]) => ({ id, kind: 'pickup_health', x, y, z: 3, heightMode: 'manual' }) as const,
  );
  return project;
}

/**
 * 印の平面の位置と高さ
 * @param parent 印の親
 * @returns [x, 高さ, y]
 */
function markersIn(parent: THREE.Object3D): number[][] {
  return parent.children.filter((o) => o.name === 'pickupMarker').map((o) => o.position.toArray());
}

describe('アイテムの印', () => {
  it('範囲を絞らなければ、ワールドの直下にすべて置く', async () => {
    const world = new THREE.Group();
    await populateV3SceneGroup(world, pickupPark(), { includePickupMarkers: true });
    expect(markersIn(world)).toEqual([
      [50, 4, 60],
      [250, 4, 70],
      [260, 4, 80],
    ]);
  });

  it('範囲を絞ったときは、範囲内のチャンクの印だけをそのチャンクの中に置く', async () => {
    const world = new THREE.Group();
    await populateV3SceneGroup(world, pickupPark(), {
      includePickupMarkers: true,
      chunkKeysFilter: new Set(['1,0']),
    });
    const entries = world.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    expect(entries.map((e) => [e.cx, e.cy])).toEqual([[1, 0]]);
    expect(markersIn(entries[0].group)).toEqual([
      [250, 4, 70],
      [260, 4, 80],
    ]);
    expect(markersIn(world)).toEqual([]);
  });
});

describe('街路樹へ渡す歩道の範囲', () => {
  /**
   * 並木道のあるマップのシーンを作り、植えた街路樹の数を数える
   * @param hasTerrain 地形セルを持たせるか
   * @param isSidewalk 歩道の判定の差し替え（省略時は元のまま）
   * @returns 街路樹の数
   */
  async function countTrees(hasTerrain: boolean, isSidewalk?: () => boolean): Promise<number> {
    const lined = { sidewalkLeft: 'S2_BOULEVARD', sidewalkRight: 'S2_BOULEVARD' } as const;
    const project = pickupPark({
      nodes: [gnode('W', 60, 200), gnode('E', 340, 200)],
      edges: [gedge('r', 'W', 'E', lined)],
    });
    if (!hasTerrain) project.terrainCells = [];
    if (isSidewalk) vi.spyOn(getProjectRoadSurfaces(project), 'isSidewalk').mockImplementation(isSidewalk);
    const cache: V3PreviewSceneCache = {};
    await populateV3SceneGroup(new THREE.Group(), project, {
      parkTrees: true,
      preview: { cache, append: false, signal: new AbortController().signal },
    });
    return cache.streetTrees?.length ?? -1;
  }

  it('地形セルのあるマップでは歩道の外の木を除き、無いマップでは範囲を使わずに植える', async () => {
    expect(await countTrees(true)).toBeGreaterThan(5);
    expect(await countTrees(true, () => false)).toBe(0);
    expect(await countTrees(false)).toBeGreaterThan(5);
  });
});

describe('releaseGpuGeometry', () => {
  it('形とインスタンスのデータだけを解放し、同じグループの光源は解放しない', () => {
    const root = new THREE.Group();
    const [mesh, instanced] = [new THREE.Mesh(), new THREE.InstancedMesh(new THREE.BoxGeometry(), undefined, 1)];
    const light = new THREE.PointLight();
    root.add(mesh, instanced, light);
    const spies = [mesh.geometry, instanced.geometry, instanced, light].map((o) => vi.spyOn(o, 'dispose'));
    releaseGpuGeometry(root);
    expect(spies.map((s) => s.mock.calls.length)).toEqual([1, 1, 1, 0]);
  });
});
