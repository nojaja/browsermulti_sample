import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { projectElevatedTrianglesToGround } from '../../../src/domain/placement/projectedShadow';
import type { StreetDressingPlan } from '../../../src/domain/placement/streetDressing';
import type { StreetLightPlacement } from '../../../src/domain/placement/streetLights';
import type { TactileTile } from '../../../src/domain/placement/tactilePaving';
import { sleeperColors } from '../../../src/map/roads/RailFinish';
import { addSingleChunkMesh } from '../../../src/map/scene/ChunkMeshes';
import { createRoadLayerMaterials } from '../../../src/map/surfaces/RoadSurfaceLayers';
import type { buildPreviewSceneDescriptor } from '../../../src/map/V3RuntimeBridge';
import {
  addChunkedTintMesh,
  addChunkedTriangleMesh,
  addPickupMarkers,
  addTerrainMeshes,
  buildChunkGrassGroup,
  buildSceneShadowField,
  disposeV3ChunkEntry,
  ensureChunkEntry,
  maybeYieldToMain,
  pushByChunk,
  splitEnvByChunk,
  splitRoadTrianglesByElevation,
  splitTrianglesByChunk,
  strideOffsets,
  terrainHeightColors,
  toChunkIdx,
  triangleOffsets,
  updateV3SceneCulling,
  type V3ChunkRenderEntry,
} from '../../../src/map/V3SceneBuilder';

/**
 * どこでも高さ 0m の地面
 * @returns 地面の高さ
 */
function flatGround(): number {
  return 0;
}

type Desc = ReturnType<typeof buildPreviewSceneDescriptor>;
type Env = Desc['proceduralEnv'];

/**
 * 1 つの三角形の頂点（[x, 高さ, y] × 3）を、重心がチャンク内に収まる形で作る
 * @param x 3 頂点の X
 * @param y 3 頂点の Y（ワールドの奥行き）
 * @param h 3 頂点の高さ
 * @returns 9 要素
 */
function tri(x: [number, number, number], y: [number, number, number], h: [number, number, number]): number[] {
  return [x[0], h[0], y[0], x[1], h[1], y[1], x[2], h[2], y[2]];
}

/**
 * 空のチャンクエントリ辞書とワールドグループ
 * @returns 辞書とグループ
 */
function freshWorld(): { world: THREE.Group; entries: Map<string, V3ChunkRenderEntry> } {
  return { world: new THREE.Group(), entries: new Map() };
}

/**
 * エントリ辞書の (cx, cy) のグループに入っているメッシュ
 * @param entries エントリ辞書
 * @param key チャンクキー
 * @returns メッシュ一覧
 */
function meshesAt(entries: Map<string, V3ChunkRenderEntry>, key: string): THREE.Mesh[] {
  return (entries.get(key)?.group.children ?? []) as THREE.Mesh[];
}

/**
 * 空のプロシージャル環境
 * @param extra 上書きする項目
 * @returns 環境記述子
 */
function emptyEnv(extra: Partial<Env> = {}): Env {
  return {
    buildings: [],
    parkPads: [],
    plazaPads: [],
    waterShoreCurves: [],
    dualWaterCells: [],
    grassClumps: [],
    retainingWalls: [],
    ...extra,
  } as unknown as Env;
}

describe('三角形・頂点組のオフセット列挙', () => {
  it('末尾の端数を除いた組の先頭オフセットを返す', () => {
    expect(triangleOffsets(new Float32Array(20))).toEqual([0, 9]);
    expect(triangleOffsets(new Float32Array(8))).toEqual([]);
    expect(strideOffsets([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([0, 3]);
  });
});

describe('toChunkIdx / ensureChunkEntry / pushByChunk', () => {
  it('ワールド座標を 200m 単位のチャンク番号にし、負の座標は 0 に丸める', () => {
    expect(toChunkIdx(-50)).toBe(0);
    expect(toChunkIdx(0)).toBe(0);
    expect(toChunkIdx(199.9)).toBe(0);
    expect(toChunkIdx(399)).toBe(1);
    expect(toChunkIdx(400)).toBe(2);
  });

  it('未登録のチャンクはグループを作ってワールドへ足し、中心座標を持つ。2 回目は同じエントリを返す', () => {
    const { world, entries } = freshWorld();
    const e = ensureChunkEntry(entries, world, 2, 1);
    expect(e).toMatchObject({ cx: 2, cy: 1, centerX: 500, centerY: 300, grassGroup: null });
    expect(world.children).toEqual([e.group]);
    expect(entries.get('2,1')).toBe(e);
    expect(ensureChunkEntry(entries, world, 2, 1)).toBe(e);
    expect(world.children).toHaveLength(1);
  });

  it('位置を持つ物をチャンクごとの一覧へ追記する', () => {
    const byChunk = new Map<string, Array<{ x: number; y: number; id: number }>>();
    pushByChunk(byChunk, { x: 10, y: 450, id: 1 });
    pushByChunk(byChunk, { x: 20, y: 410, id: 2 });
    pushByChunk(byChunk, { x: 250, y: 10, id: 3 });
    expect([...byChunk.keys()]).toEqual(['0,2', '1,0']);
    expect(byChunk.get('0,2')?.map((p) => p.id)).toEqual([1, 2]);
  });
});

describe('splitTrianglesByChunk', () => {
  it('重心のチャンクごとに三角形と頂点ごとの高さを振り分ける', () => {
    const a = tri([390, 391, 392], [10, 11, 12], [1, 2, 3]);
    const b = tri([10, 20, 30], [450, 460, 470], [4, 5, 6]);
    const c = tri([395, 396, 397], [13, 14, 15], [7, 8, 9]);
    const verts = new Float32Array([...a, ...b, ...c]);
    const heights = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
    const parts = splitTrianglesByChunk(verts, heights);
    expect(parts.map((p) => [p.cx, p.cy])).toEqual([
      [1, 0],
      [0, 2],
    ]);
    expect(Array.from(parts[0].verts)).toEqual([...a, ...c]);
    expect(Array.from(parts[1].verts)).toEqual(b);
    expect(Array.from(parts[0].heights)).toEqual(Array.from(new Float32Array([0.1, 0.2, 0.3, 0.7, 0.8, 0.9])));
    expect(Array.from(parts[1].heights)).toEqual(Array.from(new Float32Array([0.4, 0.5, 0.6])));
  });

  it('高さの指定が無ければ 0、空の頂点列なら空', () => {
    const parts = splitTrianglesByChunk(new Float32Array(tri([1, 2, 3], [1, 2, 3], [1, 1, 1])));
    expect(Array.from(parts[0].heights)).toEqual([0, 0, 0]);
    expect(splitTrianglesByChunk(new Float32Array(0))).toEqual([]);
  });
});

describe('splitRoadTrianglesByElevation', () => {
  /**
   * X・Y とも 400〜1000m の範囲だけ地面 0m、それ以外は 100m の高さ関数
   * @param x X
   * @param z Y
   * @returns 地面の高さ
   */
  const groundAt = (x: number, z: number): number => (x > 400 && x < 1000 && z > 400 && z < 1000 ? 0 : 100);

  it('重心の高さが地面から最小高さ以上の三角形だけ高架側に分ける（ちょうど最小高さも高架）', () => {
    const elevated = tri([450, 450, 450], [450, 450, 450], [3, 3, 3]);
    const exact = tri([451, 452, 453], [454, 455, 456], [2, 2, 2]);
    const low = tri([460, 461, 462], [463, 464, 465], [1, 1.5, 1.75]);
    const out = splitRoadTrianglesByElevation(new Float32Array([...low, ...elevated, ...exact]), groundAt, 2);
    expect(Array.from(out.elevated)).toEqual([...elevated, ...exact]);
    expect(Array.from(out.ground)).toEqual(low);
  });
});

describe('地形メッシュ', () => {
  it('標高に応じた頂点カラー（-5m 以下と 20m 以上で頭打ち）', () => {
    const colors = terrainHeightColors(new Float32Array([0, -10, 0, 0, 5, 0, 0, 30, 0]));
    const expected = [0.14, 0.22, 0.25, 0.14 + 0.4 * 0.28, 0.22 + 0.4 * 0.32, 0.25 + 0.4 * 0.18, 0.42, 0.54, 0.43];
    expected.forEach((v, i) => {
      expect(colors[i]).toBeCloseTo(v, 5);
    });
  });

  it('行優先のチャンク番号からチャンク座標を求め、空のチャンクは飛ばす', () => {
    const { world, entries } = freshWorld();
    const v1 = new Float32Array(tri([210, 220, 230], [10, 20, 30], [0, 0, 1]));
    const v2 = new Float32Array(tri([10, 20, 30], [210, 220, 230], [0, 1, 0]));
    addTerrainMeshes(world, [new Float32Array(0), v1, v2], 2, entries);
    expect([...entries.keys()]).toEqual(['1,0', '0,1']);
    const [mesh] = meshesAt(entries, '1,0');
    expect(mesh.name).toBe('terrainMesh');
    expect(mesh.userData).toMatchObject({ noOcclusion: true, v3TerrainOrEnv: true });
    expect(mesh.geometry.getAttribute('position').array).toBe(v1);
    expect(mesh.geometry.getAttribute('color').count).toBe(3);
    expect(mesh.geometry.getAttribute('normal')).toBeDefined();
    const mat = mesh.material as THREE.MeshLambertMaterial;
    expect(mat).toMatchObject({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true });
    expect(mat.polygonOffsetFactor).toBe(2);
    expect(mat.polygonOffsetUnits).toBe(2);
    expect(meshesAt(entries, '0,1')[0].geometry.getAttribute('position').array).toBe(v2);
  });
});

describe('チャンク分割メッシュ', () => {
  it('三角形メッシュは名前・userData フラグ・法線を持ち、空なら何も足さない', () => {
    const { world, entries } = freshWorld();
    const mat = new THREE.MeshBasicMaterial();
    const verts = new Float32Array(tri([1, 2, 3], [1, 2, 3], [0, 0, 0]));
    addChunkedTriangleMesh(world, verts, mat, entries, 'noOcclusion', 'roadSurface', 'noSeeThrough');
    addChunkedTriangleMesh(world, new Float32Array(0), mat, entries, 'x');
    addChunkedTriangleMesh(world, verts, mat, entries);
    const [named, plain] = meshesAt(entries, '0,0');
    expect(named.name).toBe('roadSurface');
    expect(named.userData).toEqual({ noOcclusion: true, noSeeThrough: true });
    expect(named.material).toBe(mat);
    expect(Array.from(named.geometry.getAttribute('position').array)).toEqual(Array.from(verts));
    expect(named.geometry.getAttribute('normal')).toBeDefined();
    expect(plain.name).toBe('');
    expect(plain.userData).toEqual({});
    expect(meshesAt(entries, '0,0')).toHaveLength(2);
  });

  it('色付きメッシュは roadTint の名前・頂点色・法線・遮蔽除外を持つ', () => {
    const { world, entries } = freshWorld();
    const verts = new Float32Array(tri([210, 220, 230], [1, 2, 3], [0, 0, 0]));
    const colors = new Float32Array([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]);
    addChunkedTintMesh(world, verts, colors, new THREE.MeshBasicMaterial(), entries);
    const [mesh] = meshesAt(entries, '1,0');
    expect(mesh.name).toBe('roadTint');
    expect(mesh.userData.noOcclusion).toBe(true);
    expect(Array.from(mesh.geometry.getAttribute('color').array)).toEqual(Array.from(colors));
    expect(mesh.geometry.getAttribute('position').count).toBe(3);
    expect(mesh.geometry.getAttribute('normal')).toBeDefined();
  });
});

describe('buildSceneShadowField', () => {
  it('高架の三角形を地面へ投影した範囲が影になり、遠い所は影にならない', () => {
    const road = new Float32Array(tri([100, 160, 100], [100, 100, 160], [10, 10, 10]));
    const desc = {
      proceduralEnv: emptyEnv(),
      viaductPillars: [],
      roadVertices: road,
      sidewalkVertices: new Float32Array(0),
    } as unknown as Desc;
    const groundAt = flatGround;
    const field = buildSceneShadowField(desc, groundAt);
    expect(field.polygonCount).toBe(1);
    const p = projectElevatedTrianglesToGround(road, groundAt, 2);
    const cx = (p[0] + p[3] + p[6]) / 3;
    const cy = (p[2] + p[5] + p[8]) / 3;
    expect(field.isShadowedAt(cx, cy)).toBe(true);
    expect(field.isShadowedAt(cx + 300, cy + 300)).toBe(false);
  });

  it('投影した各三角形の 3 頂点の (x, 奥行き) をそのまま影の多角形の頂点にする', () => {
    const road = new Float32Array([
      ...tri([100, 160, 100], [100, 100, 160], [10, 10, 10]),
      ...tri([300, 360, 300], [100, 100, 160], [10, 10, 10]),
    ]);
    const desc = {
      proceduralEnv: emptyEnv(),
      viaductPillars: [],
      roadVertices: new Float32Array(0),
      sidewalkVertices: road,
    } as unknown as Desc;
    const field = buildSceneShadowField(desc, flatGround);
    expect(field.polygonCount).toBe(2);
    const p = projectElevatedTrianglesToGround(road, flatGround, 2);
    for (let t = 0; t < p.length; t += 9) {
      const cx = (p[t] + p[t + 3] + p[t + 6]) / 3;
      const cy = (p[t + 2] + p[t + 5] + p[t + 8]) / 3;
      // 各頂点から重心へ 1 割寄った点（頂点の近く）も影の中
      for (let v = 0; v < 9; v += 3) {
        expect(field.isShadowedAt(p[t + v] * 0.9 + cx * 0.1, p[t + v + 2] * 0.9 + cy * 0.1)).toBe(true);
      }
      // 1 頂点目の手前（奥行きが小さい側）は三角形の外なので影にならない
      expect(field.isShadowedAt(p[t] + 5, p[t + 2] - 20)).toBe(false);
    }
  });
});

describe('splitEnvByChunk（沿道の飾り）', () => {
  it('何も置くものが無ければチャンクを作らない', () => {
    expect(splitEnvByChunk(emptyEnv()).size).toBe(0);
  });

  it('日除けと同じ番号の入口だけを同じチャンクに入れ、公園の木が無い環境も扱える', () => {
    const dressing = {
      awnings: [
        { x: 10, y: 10 },
        { x: 250, y: 10 },
      ],
      entrances: [{ x: 11, y: 11 }],
      flags: [{ x: 450, y: 450 }],
      signs: [],
    } as unknown as StreetDressingPlan;
    const tactile = [{ x: 30, y: 230 }] as unknown as TactileTile[];
    const lights = [{ x: 230, y: 230 }] as unknown as StreetLightPlacement[];
    const buckets = splitEnvByChunk(emptyEnv(), dressing, tactile, lights);
    expect(buckets.get('0,0')?.awnings).toHaveLength(1);
    expect(buckets.get('0,0')?.entrances).toEqual([{ x: 11, y: 11 }]);
    expect(buckets.get('1,0')?.awnings).toHaveLength(1);
    expect(buckets.get('1,0')?.entrances).toEqual([]);
    expect(buckets.get('2,2')?.flags).toHaveLength(1);
    expect(buckets.get('0,1')?.tactile).toHaveLength(1);
    expect(buckets.get('1,1')?.streetLights).toHaveLength(1);
    for (const b of buckets.values()) expect(b.parkTrees).toEqual([]);
  });
});

describe('buildChunkGrassGroup', () => {
  it('草が無ければ null', () => {
    const assets = { grassTex: null, windUniform: { value: 0 } } as unknown as Parameters<
      typeof buildChunkGrassGroup
    >[1];
    expect(buildChunkGrassGroup([], assets)).toBeNull();
  });
});

describe('maybeYieldToMain', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('予算内ならフレームを譲らず、開始時刻も変えない', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(1005);
    const state = { sliceStart: 1000 };
    await maybeYieldToMain(state, 12);
    expect(state.sliceStart).toBe(1000);
  });

  it('予算ちょうどに達したらタイマーで譲り、譲った後に開始時刻を更新する', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    const now = vi.spyOn(performance, 'now').mockReturnValue(1012);
    const state = { sliceStart: 1000 };
    let done = false;
    const p = maybeYieldToMain(state, 12).then(() => {
      done = true;
    });
    await new Promise((r) => setImmediate(r));
    expect(done).toBe(false);
    expect(state.sliceStart).toBe(1000);
    now.mockReturnValue(2000);
    vi.advanceTimersByTime(0);
    await p;
    expect(state.sliceStart).toBe(2000);
  });
});

describe('updateV3SceneCulling', () => {
  /**
   * 草つきのチャンクエントリ
   * @param centerX 中心 X
   * @param centerY 中心 Y
   * @returns エントリと草サブセル
   */
  function grassEntry(centerX: number, centerY: number) {
    const grass = new THREE.Object3D();
    const shadow = new THREE.Object3D();
    const entry: V3ChunkRenderEntry = {
      cx: 0,
      cy: 0,
      centerX,
      centerY,
      group: new THREE.Group(),
      grassGroup: new THREE.Group(),
      grassSubCells: [{ centerX, centerY, grass, shadow }],
    };
    return { entry, grass, shadow };
  }

  it('風の時刻・境界壁のテクスチャのずれを更新し、チャンク・草をチェビシェフ距離で表示切替する', () => {
    const world = new THREE.Group();
    const wind = { value: 0 };
    const tex = new THREE.Texture();
    const near = grassEntry(1000, 1000);
    const mid = grassEntry(1000 - 380, 1000 + 100);
    const far = grassEntry(1000 + 381, 1000);
    const plain: V3ChunkRenderEntry = {
      cx: 1,
      cy: 1,
      centerX: 1000,
      centerY: 1150,
      group: new THREE.Group(),
      grassGroup: null,
    };
    world.userData = {
      gpuWindUniform: wind,
      worldBorderTexture: tex,
      v3ChunkEntries: [near.entry, mid.entry, far.entry, plain],
    };
    updateV3SceneCulling(world, 1000, 1000, 12.5);
    expect(wind.value).toBe(12.5);
    expect(tex.offset.x).toBeCloseTo((12.5 * 0.15) % 1, 6);
    expect(tex.offset.y).toBeCloseTo(-(12.5 * 0.1) % 1, 6);
    expect([near.entry.group.visible, mid.entry.group.visible, far.entry.group.visible]).toEqual([true, true, false]);
    expect([near.entry.grassGroup?.visible, mid.entry.grassGroup?.visible]).toEqual([true, false]);
    expect(plain.group.visible).toBe(true);
    expect([near.grass.visible, near.shadow.visible]).toEqual([true, true]);
  });

  it('草サブセルは 105m まで草、75m まで草の影を表示する', () => {
    const world = new THREE.Group();
    /**
     * カメラ注目点 (1000, 1000) からずらした草つきエントリ
     * @param dx X のずれ
     * @param dy Y のずれ
     * @returns エントリと草サブセル
     */
    function at(dx: number, dy: number) {
      return grassEntry(1000 + dx, 1000 + dy);
    }
    const cells = [at(105, -10), at(106, 0), at(-10, 75), at(0, -76), at(150, 0)];
    world.userData = { v3ChunkEntries: cells.map((c) => c.entry) };
    updateV3SceneCulling(world, 1000, 1000, 0);
    expect(cells.map((c) => c.grass.visible)).toEqual([true, false, true, true, false]);
    expect(cells.map((c) => c.shadow.visible)).toEqual([false, false, true, false, false]);
    expect(cells[4].entry.grassGroup?.visible).toBe(true);
    const beyond = at(151, 0);
    world.userData = { v3ChunkEntries: [beyond.entry] };
    updateV3SceneCulling(world, 1000, 1000, 0);
    expect(beyond.entry.grassGroup?.visible).toBe(false);
    expect(beyond.grass.visible).toBe(true);
  });
});

describe('近景ディテールの距離カリング', () => {
  it('チャンク中心から 360m までは細部を表示し、それより遠ければ隠す', () => {
    const details = [0, 1].map(() => new THREE.Object3D());
    const world = new THREE.Group();
    world.userData.v3ChunkEntries = [
      { cx: 5, cy: 5, centerX: 1100, centerY: 1100, group: new THREE.Group(), detailObjects: details },
    ];
    updateV3SceneCulling(world, 1100 - 360, 1100, 0);
    expect(details.map((d) => d.visible)).toEqual([true, true]);
    updateV3SceneCulling(world, 1100, 1100 + 361, 0);
    expect(details.map((d) => d.visible)).toEqual([false, false]);
  });

  it('描画範囲外のチャンクは丸ごと隠すだけで、中身の表示は書き換えない', () => {
    const detail = new THREE.Object3D();
    const group = new THREE.Group();
    const world = new THREE.Group();
    world.userData.v3ChunkEntries = [{ cx: 5, cy: 5, centerX: 1100, centerY: 1100, group, detailObjects: [detail] }];
    updateV3SceneCulling(world, 1100 + 381, 1100, 0);
    expect([group.visible, detail.visible]).toEqual([false, true]);
  });
});

describe('addSingleChunkMesh', () => {
  const verts = new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1]);

  it('頂点が無ければ何も足さない', () => {
    const group = new THREE.Group();
    addSingleChunkMesh(group, new Float32Array(0), new THREE.MeshBasicMaterial());
    addSingleChunkMesh(group, undefined, new THREE.MeshBasicMaterial());
    expect(group.children).toHaveLength(0);
  });

  it('枕木には木目の頂点色を、歩道には縁石の補間値を付け、ほかの路面には付けない', () => {
    const group = new THREE.Group();
    const sleeper = new THREE.MeshBasicMaterial({ name: 'railSleepers' });
    addSingleChunkMesh(group, verts, sleeper);
    addSingleChunkMesh(
      group,
      verts,
      new THREE.MeshBasicMaterial({ name: 'road' }),
      undefined,
      undefined,
      'roadSurface',
    );
    const { sidewalk } = createRoadLayerMaterials({ grain: true, mottle: false, sparkle: false }, verts);
    addSingleChunkMesh(group, verts, sidewalk, undefined, undefined, 'sidewalkSurface');
    const attributes = group.children.map((c) => Object.keys((c as THREE.Mesh).geometry.attributes));
    expect(attributes[0]).toContain('color');
    expect(attributes[1].sort()).toEqual(['normal', 'position']);
    expect(attributes[2]).toContain('curbEdge');
    const colors = (group.children[0] as THREE.Mesh).geometry.getAttribute('color').array;
    expect(Array.from(colors)).toEqual(Array.from(sleeperColors(verts)));
  });
});

describe('addPickupMarkers', () => {
  it('アイテム位置の 1m 上に緑の箱を置く', () => {
    const world = new THREE.Group();
    addPickupMarkers(world, [{ id: 'p', kind: 'pickup_cash', x: 10, y: 20, z: 3 }]);
    const [m] = world.children as THREE.Mesh[];
    expect(m.name).toBe('pickupMarker');
    expect(m.position.toArray()).toEqual([10, 4, 20]);
    expect((m.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0x22c55e);
  });
});

describe('disposeV3ChunkEntry', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('道路系（地形・環境でない）オブジェクトを退避し、退避する物も含めて GPU の頂点データを解放する', () => {
    const group = new THREE.Group();
    const envMesh = new THREE.Mesh(new THREE.BufferGeometry());
    envMesh.userData.v3TerrainOrEnv = true;
    const roadMesh = new THREE.Mesh(new THREE.BufferGeometry());
    const flagged = new THREE.Mesh(new THREE.BufferGeometry());
    flagged.userData.v3TerrainOrEnv = 'yes';
    const trees = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 1);
    trees.userData.v3TerrainOrEnv = true;
    group.add(envMesh, trees, roadMesh, flagged);
    const instancesDispose = vi.spyOn(trees, 'dispose');
    const envDispose = vi.spyOn(envMesh.geometry, 'dispose');
    const roadDispose = vi.spyOn(roadMesh.geometry, 'dispose');
    const entry: V3ChunkRenderEntry = { cx: 3, cy: 4, centerX: 0, centerY: 0, group, grassGroup: null };
    const standby = new Map<string, THREE.Object3D[]>();
    disposeV3ChunkEntry(entry, standby);
    expect(standby.get('3,4')).toEqual([roadMesh, flagged]);
    expect(group.children).toEqual([envMesh, trees]);
    expect(instancesDispose).toHaveBeenCalledTimes(1);
    expect(envDispose).toHaveBeenCalled();
    expect(roadDispose).toHaveBeenCalledTimes(1);
  });

  it('退避先が無ければ全て解放し、退避する物が無ければ退避先に鍵を作らない', () => {
    const group = new THREE.Group();
    const roadMesh = new THREE.Mesh(new THREE.BufferGeometry());
    group.add(roadMesh, new THREE.Object3D());
    const dispose = vi.spyOn(roadMesh.geometry, 'dispose');
    disposeV3ChunkEntry({ cx: 0, cy: 0, centerX: 0, centerY: 0, group, grassGroup: null });
    expect(dispose).toHaveBeenCalled();
    expect(group.children).toHaveLength(2);

    const envOnly = new THREE.Group();
    const env = new THREE.Mesh(new THREE.BufferGeometry());
    env.userData.v3TerrainOrEnv = true;
    envOnly.add(env);
    const standby = new Map<string, THREE.Object3D[]>();
    disposeV3ChunkEntry({ cx: 1, cy: 1, centerX: 0, centerY: 0, group: envOnly, grassGroup: null }, standby);
    expect(standby.has('1,1')).toBe(false);
  });
});
