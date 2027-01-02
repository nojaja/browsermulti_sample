/**
 * 境界の地面・レンガの縁・道路脇の斜面の、頂点の値（GroundEdgeMesh・RoadsideLayer）
 */
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { buildSurfaceKindGrid } from '../../../src/domain/placement/proceduralStructures';
import { paintGroundTriangle } from '../../../src/domain/placement/structures/GroundPatches';
import type { BrickCurbDescriptor, GroundEdgePadDescriptor } from '../../../src/domain/placement/structures/StructureTypes';
import type { WallGuardrail } from '../../../src/domain/road/network/WallGuardrails';
import { buildBrickCurbMesh, buildGroundEdgeMesh, buildGroundPatchMesh } from '../../../src/map/roads/GroundEdgeMesh';
import { addRoadside } from '../../../src/map/scene/RoadsideLayer';
import { addChunkBuildingLights, planChunkBuildingLights } from '../../../src/map/scene/SceneLights';
import type { V3ChunkRenderEntry } from '../../../src/map/scene/SceneTypes';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 頂点ごとの値（小数 3 桁）
 * @param mesh メッシュ
 * @param name 頂点属性の名前
 * @returns 頂点ごとの値
 */
function values(mesh: THREE.Mesh | null, name: string): number[][] {
  const attribute = (mesh as THREE.Mesh).geometry.getAttribute(name);
  return Array.from({ length: attribute.count }, (_, i) =>
    Array.from({ length: attribute.itemSize }, (__, k) => Math.round(attribute.getComponent(i, k) * 1000) / 1000 + 0),
  );
}

/** 中心 (52, 62)・4m 四方 の境界の地面。セルの中心は (50, 60) */
const PAD = {
  x: 52,
  y: 62,
  w: 4,
  d: 4,
  z: 2,
  cellX: 50,
  cellY: 60,
  parkMask: 5,
  waterMask: 8,
  parkColorHex: 0xff0000,
  plazaColorHex: 0x0000ff,
} as GroundEdgePadDescriptor;

describe('境界の地面の頂点', () => {
  it('四隅の高さで張り、模様の座標・セル内座標・種別・色を渡す', () => {
    const mesh = buildGroundEdgeMesh([{ ...PAD, zNE: 3, zSW: 4 }], null);
    const corners = [
      [50, 2, 60],
      [50, 4, 64],
      [54, 2, 64],
      [50, 2, 60],
      [54, 2, 64],
      [54, 3, 60],
    ];
    expect(values(mesh, 'position')).toEqual(corners);
    expect(values(mesh, 'uv')).toEqual(corners.map(([x, , y]) => [x / 4, y / 4]));
    // セルの半分（5m）で割る
    expect(values(mesh, 'aCell')).toEqual(corners.map(([x, , y]) => [(x - 50) / 5, (y - 60) / 5]));
    expect(values(mesh, 'aMasks')).toEqual(corners.map(() => [5, 8, 0, 0]));
    expect(values(mesh, 'aParkColor')).toEqual(corners.map(() => [1, 0, 0]));
    expect(values(mesh, 'aPlazaColor')).toEqual(corners.map(() => [0, 0, 1]));
    for (const n of values(mesh, 'normal')) expect(n[1]).toBeGreaterThan(0);
  });

  it('斜面の境は水の側も描き、混ざらない三角形は含めない', () => {
    const vertices = [50, 1, 60, 50, 1, 62, 52, 1, 60];
    const cell = { cellX: 50, cellY: 60, parkMask: 3, waterMask: 4 };
    const patch = { vertices, cell, isPark: false, parkColorHex: 0, plazaColorHex: 0 };
    const mesh = buildGroundPatchMesh([patch, { ...patch, cell: null }], null);
    expect(values(mesh, 'position')).toHaveLength(3);
    expect(values(mesh, 'aMasks')).toEqual([0, 1, 2].map(() => [3, 4, 1, 0]));
    expect(buildGroundPatchMesh([{ ...patch, cell: null }], null)).toBeNull();
  });

  it('境界の地面とレンガの縁は、別のプログラムとしてキャッシュする', () => {
    const keys = [buildGroundEdgeMesh([PAD], null), buildBrickCurbMesh([CURB])].map((mesh) =>
      ((mesh as THREE.Mesh).material as THREE.Material).customProgramCacheKey(),
    );
    expect(keys).toEqual(['ground-edge', 'brick-curb']);
  });
});

/** (10, 20) から (14, 20) への岸。水は南（+Y）側で、終点は少し東へ向く */
const CURB: BrickCurbDescriptor = {
  cx: 12,
  cy: 20,
  x0: 10,
  y0: 20,
  x1: 14,
  y1: 20,
  n0: [0, 1],
  n1: [0.6, 0.8],
  z0: 1,
  z1: 2,
  u0: 0,
  u1: 8,
};

describe('レンガの縁の頂点', () => {
  /**
   * 縁の頂点を、面ごと・頂点ごとの文字列にする
   * @param curb 縁
   * @returns 位置 | 法線 | レンガの位置
   */
  const rows = (curb: BrickCurbDescriptor): string[] => {
    const mesh = buildBrickCurbMesh([curb]);
    const [position, normal, brick] = ['position', 'normal', 'aBrick'].map((name) => values(mesh, name));
    return position.map((p, i) => [p, normal[i], brick[i]].map((v) => v.join(' ')).join(' | '));
  };

  it('上・水の側・陸の側の 3 面を、両端の高さと向きに合わせて張る', () => {
    expect(rows(CURB)).toMatchSnapshot();
  });

  it('両端を入れ替えて渡しても、同じ形になる', () => {
    const { x0, y0, x1, y1, n0, n1, z0, z1, u0, u1 } = CURB;
    const swapped = { ...CURB, x0: x1, y0: y1, x1: x0, y1: y0, n0: n1, n1: n0, z0: z1, z1: z0, u0: u1, u1: u0 };
    expect(rows(swapped)).toEqual(rows(CURB));
  });
});

describe('道路脇の斜面とガードレール', () => {
  /** 中央だけが公園の広場（2×1 チャンク） */
  const project = {
    ...createTestMapProject({ chunksX: 2, chunksY: 1 }),
    tileRoles: Object.fromEntries(
      Array.from({ length: 40 * 20 }, (_, i) => {
        const [x, y] = [i % 40, Math.floor(i / 40)];
        return [`${x},${y}`, x >= 5 && x < 12 && y >= 5 && y < 12 ? 'park' : 'plaza'];
      }),
    ),
  };
  /** 広場・公園・その境・隣のチャンクに 1 枚ずつ置いた三角形 */
  const triangles = [
    [20, 20],
    [80, 80],
    [49, 80],
    [300, 100],
  ].map(([x, y]) => [x, 1, y, x, 1, y + 3, x + 3, 1, y]);
  const line = [250, 260, 270].map((x) => ({ x, y: 50, z: 1, nx: 0, ny: 1 }));
  const desc = {
    slopeVertices: Float32Array.from(triangles.flat()),
    wallGuardrails: [{ line, posts: line, isEnd: [false, false] } as unknown as WallGuardrail],
  };

  /**
   * 道路脇を組み立てる
   * @param filter 対象のチャンク
   * @returns チャンクごとのメッシュ
   */
  const build = (filter?: ReadonlySet<string>): Map<string, V3ChunkRenderEntry> => {
    const entries = new Map<string, V3ChunkRenderEntry>();
    addRoadside(new THREE.Group(), desc as unknown as Parameters<typeof addRoadside>[1], project, entries, filter);
    return entries;
  };
  /**
   * 三角形の数
   * @param mesh メッシュ
   * @returns 数
   */
  const triangleCount = (mesh: THREE.Mesh): number =>
    (mesh.geometry.index ?? mesh.geometry.getAttribute('position')).count / 3;

  it('斜面を舗装・芝・境に分け、置かれた位置のチャンクへ加える', () => {
    const patches = triangles.slice(0, 3).flatMap(paintGroundTriangle(project, buildSurfaceKindGrid(project)));
    const expected = [
      patches.filter((p) => !p.cell && !p.isPark),
      patches.filter((p) => !p.cell && p.isPark),
      patches.filter((p) => p.cell),
    ].map((list) => list.reduce((sum, p) => sum + p.vertices.length / 9, 0));
    expect(expected.every((count) => count > 0)).toBe(true);
    const entries = build();
    expect([...entries.keys()].sort()).toEqual(['0,0', '1,0']);
    const meshes = entries.get('0,0')?.group.children as THREE.Mesh[];
    expect(meshes.map((m) => m.name)).toEqual(['roadsideSlope', 'roadsideSlope', 'roadsideSlope']);
    expect(meshes.map(triangleCount)).toEqual(expected);
    // 隣のチャンクには、斜面 1 枚とガードレールのビーム・支柱
    expect(entries.get('1,0')?.group.children.map((m) => m.name)).toEqual([
      'roadsideSlope',
      'wallGuardrailBeams',
      'wallGuardrailPosts',
    ]);
  });

  it('指定したチャンクだけを作る', () => {
    expect([...build(new Set(['1,0'])).keys()]).toEqual(['1,0']);
  });
});

describe('チャンクごとの建物の光の指定', () => {
  it('描く指定のあるものだけを用意する', async () => {
    const project = createTestMapProject({ chunksX: 1, chunksY: 1 });
    const ground = vi.fn(() => 0);
    /**
     * 用意された光
     * @param options 指定
     * @returns バイオーム・夜の光・航空障害灯があるか
     */
    const planned = (options: Parameters<typeof planChunkBuildingLights>[3]): boolean[] => {
      const lights = planChunkBuildingLights(new THREE.Group(), project, ground, options);
      return [lights.biomeAt !== null, lights.nightLights, lights.aviation !== undefined];
    };
    expect(planned({})).toEqual([false, false, false]);
    expect(planned({ nightLights: true })).toEqual([false, true, false]);
    type Rooftop = Parameters<typeof planned>[0]['rooftop'];
    expect(planned({ rooftop: { equipment: true, aviationLights: false } as Rooftop })).toEqual([true, false, false]);
    expect(planned({ rooftop: { equipment: false, aviationLights: true } as Rooftop })).toEqual([false, false, true]);

    // 何も描かない指定では、建物があってもメッシュを加えない
    const group = new THREE.Group();
    const pause = vi.fn(async () => {});
    const { buildProceduralEnvironment } = await import('../../../src/domain/placement/proceduralStructures');
    const { buildings } = buildProceduralEnvironment(project);
    expect(buildings.length).toBeGreaterThan(0);
    const none = planChunkBuildingLights(new THREE.Group(), project, ground, {});
    await addChunkBuildingLights(group, buildings, none, pause);
    expect(group.children).toEqual([]);
    expect(pause).toHaveBeenCalledTimes(1);
    const night = planChunkBuildingLights(new THREE.Group(), project, ground, { nightLights: true });
    await addChunkBuildingLights(group, buildings, night, pause);
    expect(group.children.map((m) => m.userData.v3TerrainOrEnv)).toEqual([true]);
  });
});
