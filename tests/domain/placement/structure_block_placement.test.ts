import { describe, expect, it } from 'vitest';
import {
  buildGroundCarriagewayMask,
  buildProceduralEnvironment,
  buildProjectDualWaterCells,
  buildSurfaceKindGrid,
  generateProceduralEnvironment,
  type ProceduralEnvironmentOptions,
  precomputeMapProject,
} from '../../../src/domain/placement/proceduralStructures';
import {
  type MapObjectPlacement,
  type MapProject,
  PLACEMENT_BLOCKS_PER_CHUNK as N,
} from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { gridRoads } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject, type TestProjectOptions } from '../../helpers/world/testMapProject';

/**
 * すべてのブロックを同じ用途にしたマップ
 * @param role 用途
 * @param extra マップの指定
 * @returns マップ
 */
function mapOf(role: string, extra: TestProjectOptions = {}): MapProject {
  const { chunksX = 1, chunksY = 1 } = extra;
  const tileRoles: Record<string, string> = {};
  for (let i = 0; i < chunksX * chunksY * N * N; i++) {
    tileRoles[`${i % (chunksX * N)},${Math.floor(i / (chunksX * N))}`] = role;
  }
  return createTestMapProject({ chunksX, chunksY, tileRoles, ...extra });
}

/**
 * 配置オブジェクト
 * @param kind 種類
 * @param x X
 * @param y Y
 * @param extra 追加の指定
 * @returns 配置
 */
function objectAt(kind: string, x: number, y: number, extra: Partial<MapObjectPlacement> = {}): MapObjectPlacement {
  return { id: `${kind}-${x}-${y}`, kind, x, y, z: 0, ...extra } as MapObjectPlacement;
}

describe('乗り入れる施設の周り', () => {
  /**
   * すべて水域のマップで、広場になったブロック
   * @param objects 配置オブジェクト
   * @returns ブロックの [列, 行]
   */
  function plazas(objects: MapObjectPlacement[]): number[][] {
    const grid = buildSurfaceKindGrid(mapOf('water', { chunksX: 2, chunksY: 2, objects }));
    return grid.flatMap((row, y) => row.flatMap((kind, x) => (kind === 'plaza' ? [[x, y]] : [])));
  }

  /**
   * 長方形に並ぶブロック
   * @param x0 左端
   * @param x1 右端
   * @param y0 上端
   * @param y1 下端
   * @returns ブロックの [列, 行]
   */
  function blocks(x0: number, x1: number, y0: number, y1: number): number[][] {
    const xs = Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i);
    return Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i).flatMap((y) => xs.map((x) => [x, y]));
  }

  it.each(['paint_shop', 'crusher'])('%s から 6m 以内に掛かるブロックを広場にする', (kind) => {
    // 62 ± 6 → 56〜68、35 ± 6 → 29〜41
    expect(plazas([objectAt(kind, 62, 35)])).toEqual(blocks(5, 6, 2, 4));
  });

  it('チャンクの境やマップの端をまたいでも、範囲のブロックだけを広場にする', () => {
    expect(plazas([objectAt('crusher', 201, 198)])).toEqual(blocks(19, 20, 19, 20));
    expect(plazas([objectAt('crusher', 2, 3)])).toEqual([[0, 0]]);
    expect(plazas([objectAt('crusher', 398, 397)])).toEqual([[39, 39]]);
  });

  it('ほかの配置オブジェクトの周りは変えない', () => {
    expect(plazas([objectAt('hospital', 62, 35)])).toEqual([]);
  });
});

describe('急な斜面', () => {
  /**
   * 斜面の上のマップを作る
   * @param role 用途
   * @param slopeRadians 地形の傾き
   * @param grade X 方向の描画メッシュの勾配
   * @returns 生成結果
   */
  function onSlope(role: string, slopeRadians: number, grade: number) {
    /**
     * 地面の高さ
     * @param x X
     * @returns 高さ
     */
    const height = (x: number): number => x * grade;
    /**
     * 傾きの評価
     * @returns 傾き
     */
    const evaluate = () => ({ slopeRadians });
    const cachedSurface = { evaluate, heightAt: height, meshHeightAt: height } as unknown as TerrainSurface;
    const empty = { edges: [], junctions: [] };
    const options = { cachedSurface, cachedCarriagewayMask: empty, skipGlobalWaterAndWalls: true };
    const env = buildProceduralEnvironment(mapOf(role), options);
    return { buildings: env.buildings.length, trees: env.parkTrees.length, water: env.waterPads.length > 0 };
  }

  it('傾きが 0.25 を超えるか、ブロックの中の高低差が 1.5m 以上なら、建物の代わりに公園にする', () => {
    expect(onSlope('industrial', 0.25, 0).buildings).toBeGreaterThan(0);
    expect(onSlope('industrial', 0.26, 0).buildings).toBe(0);
    expect(onSlope('industrial', 0, 0.16).buildings).toBeGreaterThan(0);
    expect(onSlope('industrial', 0, 0.17).buildings).toBe(0);
    expect(onSlope('industrial', 0.26, 0).trees).toBeGreaterThan(onSlope('industrial', 0.25, 0).trees);
  });

  it('平らなブロックの建物を、隣の急な斜面のブロックまで広げない', () => {
    /**
     * 3 列に 1 列（10m 幅）だけ急な地形の傾き
     * @param x X
     * @returns 傾き
     */
    const evaluate = (x: number) => ({ slopeRadians: Math.floor(x / 10) % 3 === 2 ? 0.3 : 0 });
    /**
     * 平らな地面
     * @returns 高さ
     */
    const flat = () => 0;
    const cachedSurface = { evaluate, heightAt: flat, meshHeightAt: flat } as unknown as TerrainSurface;
    const { buildings } = buildProceduralEnvironment(mapOf('office'), {
      cachedSurface,
      cachedCarriagewayMask: { edges: [], junctions: [] },
      skipGlobalWaterAndWalls: true,
    });
    expect(buildings.some((b) => b.w > 10)).toBe(true);
    for (const b of buildings) {
      // 建物の左端が入る 2 列組の右側は、急な列
      const steepFrom = (Math.floor((b.x - b.w / 2) / 30) * 3 + 2) * 10;
      expect(b.x + b.w / 2).toBeLessThanOrEqual(steepFrom);
    }
  });

  it('水域と広場は、急な斜面でも水域・公園として扱う', () => {
    expect(onSlope('water', 0.26, 0)).toEqual({ buildings: 0, trees: 0, water: true });
    expect(onSlope('plaza', 0, 0).trees).toBe(0);
    expect(onSlope('plaza', 0.26, 0).trees).toBeGreaterThan(0);
  });
});

describe('生成する範囲と項目', () => {
  const city = mapOf('residential', { chunksX: 2, chunksY: 2, ...gridRoads() });

  /**
   * 環境を作る
   * @param options 生成オプション
   * @returns 生成結果
   */
  const build = (options?: ProceduralEnvironmentOptions) => buildProceduralEnvironment(city, options);

  it('チャンクごとに 1 度ずつ手を止め、対象のチャンクだけを作る', () => {
    const chunkKeysFilter = new Set(['1,0', '1,1']);
    expect([...generateProceduralEnvironment(city)]).toHaveLength(4);
    expect([...generateProceduralEnvironment(city, { chunkKeysFilter })]).toHaveLength(2);
    const all = build();
    const part = build({ chunkKeysFilter });
    expect(part.buildings).toEqual(all.buildings.filter((b) => b.cx === 1));
    expect(part.buildings.length).toBeGreaterThan(0);
    expect(part.plazaPads.length + part.parkPads.length).toBeLessThan(all.plazaPads.length + all.parkPads.length);
  });

  it('見た目の要素を省いても、建物の並びは変えない', () => {
    const bare = build({ includeVisualDetails: false });
    expect([bare.plazaPads, bare.parkPads, bare.grassClumps, bare.parkTrees, bare.retainingWalls]).toEqual([
      [],
      [],
      [],
      [],
      [],
    ]);
    const full = build();
    expect(bare.buildings.length).toBeGreaterThan(0);
    expect(bare.buildings.map((b) => [b.x, b.y, b.kind])).toEqual(full.buildings.map((b) => [b.x, b.y, b.kind]));
    expect([full.plazaPads, full.parkPads, full.grassClumps, full.parkTrees].map((v) => v.length > 0)).toEqual([
      true,
      true,
      true,
      true,
    ]);
  });

  it('渡された車道の範囲を、作り直さずに使う', () => {
    const everywhere = { points: [[0, 200] as [number, number], [400, 200] as [number, number]], halfWidth: 999 };
    const bounds = { minX: -999, maxX: 999, minY: -999, maxY: 999 };
    const covered = build({ cachedCarriagewayMask: { edges: [{ ...everywhere, ...bounds }], junctions: [] } });
    expect([covered.plazaPads, covered.parkPads, covered.parkingLots]).toEqual([[], [], []]);
    const mask = buildGroundCarriagewayMask(city, undefined);
    expect(build({ cachedCarriagewayMask: mask }).plazaPads).toEqual(build().plazaPads);
  });

  /**
   * 全体を 1 つの街並みにしたときの建物
   * @param streetscape 街並み
   * @param options 生成オプション
   * @returns 建物
   */
  const buildingsIn = (streetscape: 'nightlife' | 'electric_town', options?: ProceduralEnvironmentOptions) => {
    const zone = { id: 'z', priority: 1, biome: 'test_biome', archetype: 'commercial', heightMultiplier: 1 };
    const polygon: Array<[number, number]> = [
      [0, 0],
      [400, 0],
      [400, 400],
      [0, 400],
    ];
    const zoningAreas = [{ ...zone, density: 1, seed: 1, polygon, streetscape }];
    return buildProceduralEnvironment({ ...city, zoningAreas }, options).buildings;
  };

  it('窓のない側面は見た目だけに使うので、見た目を省いたときは求めない', () => {
    const hasBlind = [false, true].map((includeVisualDetails) =>
      buildingsIn('nightlife', { includeVisualDetails }).some((b) => (b.blindSides ?? []).length > 0),
    );
    expect(hasBlind).toEqual([false, true]);
  });

  it('歓楽街の袖看板だけをネオンにし、看板の無い建物には付けない', () => {
    /**
     * 袖看板のある建物と無い建物の、ネオンの指定
     * @param streetscape 街並み
     * @returns 看板あり・看板なしのそれぞれの指定（重複を除く）
     */
    const neon = (streetscape: 'nightlife' | 'electric_town') => {
      const buildings = buildingsIn(streetscape);
      return [true, false].map((signed) => [
        ...new Set(buildings.filter((b) => Boolean(b.projectingSigns) === signed).map((b) => b.neonSigns)),
      ]);
    };
    expect(neon('nightlife')).toEqual([[true], [undefined]]);
    expect(neon('electric_town')).toEqual([[undefined], [undefined]]);
  });

  it('駐車場は道路に面した低い建物の代わりに置き、ほかの建物と重ねない', () => {
    const { parkingLots, buildings } = build();
    expect(parkingLots.length).toBeGreaterThan(0);
    const covered = build({
      cachedCarriagewayMask: {
        edges: [],
        junctions: [
          {
            polygon: [
              [-9, -9],
              [999, -9],
              [999, 999],
              [-9, 999],
            ],
            minX: -9,
            maxX: 999,
            minY: -9,
            maxY: 999,
          },
        ],
      },
    });
    expect(covered.buildings).toHaveLength(buildings.length + parkingLots.length);
    for (const lot of parkingLots) {
      const replaced = covered.buildings.find((b) => b.x === lot.x && b.y === lot.y);
      expect(replaced).toMatchObject({ cx: lot.cx, cy: lot.cy, w: lot.w, d: lot.d, baseZ: lot.baseZ });
      expect(Math.max(...(replaced?.layers ?? []).map((l) => l.zBottom + l.height))).toBeLessThan(22);
      const hits = [...buildings.flatMap((b) => b.collisionParts), ...parkingLots.filter((p) => p !== lot)].filter(
        (o) => Math.abs(o.x - lot.x) < (o.w + lot.w) / 2 && Math.abs(o.y - lot.y) < (o.d + lot.d) / 2,
      );
      expect(hits).toEqual([]);
    }
  });
});

describe('水面と擁壁の全体処理', () => {
  /** 中央に池と、1 マスだけの崖がある町 */
  const pond = createTestMapProject({
    chunksX: 1,
    chunksY: 1,
    tileRoles: { '3,5': 'water' },
    /**
     * 崖のある地形
     * @param gx 列
     * @param gy 行
     * @returns セル
     */
    configureCell: (gx, gy) => ({ z: gx === 5 && gy === 5 ? 6 : 0, slopeEast: false, slopeSouth: false }),
  });

  it('水面と擁壁は、全体処理を省くときと見た目を省くときには作らない', () => {
    const full = buildProceduralEnvironment(pond);
    expect([full.dualWaterCells.length, full.retainingWalls.length > 0]).toEqual([4, true]);
    const skipped = buildProceduralEnvironment(pond, { skipGlobalWaterAndWalls: true });
    expect([skipped.dualWaterCells, skipped.retainingWalls]).toEqual([[], []]);
    expect(skipped.waterPads).toEqual(full.waterPads);
    const bare = buildProceduralEnvironment(pond, { includeVisualDetails: false });
    expect([bare.dualWaterCells, bare.retainingWalls]).toEqual([[], []]);
  });

  it('渡された水面・事前計算の水面があれば、写しを使う', () => {
    const cells = buildProjectDualWaterCells(pond);
    expect(cells).toEqual(buildProceduralEnvironment(pond).dualWaterCells);
    const [first, second] = [[cells[0]], [cells[1]]];
    const baked: MapProject = { ...pond, precomputed: { objectZPrebaked: true, dualWaterCells: second } };
    expect(buildProjectDualWaterCells(baked)).toBe(second);
    expect(buildProceduralEnvironment(baked).dualWaterCells).toEqual(second);
    const given = buildProceduralEnvironment(baked, { cachedDualWaterCells: first }).dualWaterCells;
    expect(given).toEqual(first);
    expect(given).not.toBe(first);
  });

  it('保存用の事前計算では、手動の高さを除いてオブジェクトを地面に載せ、水面を作り直す', () => {
    const objects = [
      objectAt('hospital', 137, 137, { z: 99 }),
      objectAt('hospital', 138, 138, { z: 99, heightMode: 'manual' }),
    ];
    const stale: MapProject = { ...pond, objects, precomputed: { objectZPrebaked: true, dualWaterCells: [] } };
    const baked = precomputeMapProject(stale);
    expect(baked.objects?.map((o) => o.z)).toEqual([6, 99]);
    expect(baked.precomputed).toEqual({ objectZPrebaked: true, dualWaterCells: buildProjectDualWaterCells(pond) });
    const flat = precomputeMapProject({ ...stale, terrainCells: [] });
    expect(flat.objects?.map((o) => o.z)).toEqual([99, 99]);
    const without = { ...stale, objects: undefined } as unknown as MapProject;
    expect(precomputeMapProject(without).objects).toBeUndefined();
  });
});
