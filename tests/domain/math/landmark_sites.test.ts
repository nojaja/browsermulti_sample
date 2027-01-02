/**
 * 結合の密度と、区画を 1 棟にまとめる目印の建物（roppongi_plateau_map §6.2）
 */
import { describe, expect, it } from 'vitest';
import { pointsBounds, signedArea } from '../../../src/domain/math/bounds';
import { findLargestRectangle } from '../../../src/domain/math/largestRectangle';
import { distanceToPolyline, pointInPolygon } from '../../../src/domain/math/scalar';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import { mergeSpanLimit } from '../../../src/domain/placement/structures/BuildingFootprint';
import { planLandmarks } from '../../../src/domain/placement/structures/LandmarkSites';
import { getProjectTerrainSurface } from '../../../src/domain/road/roadCorridor';
import type { MapEdge, MapNode, MapProject, ZoningArea } from '../../../src/domain/schema/mapSchema';
import { buildBuildingCollisionBoxes } from '../../../src/map/runtime/BuildingTileRaster';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 事務所の区画
 * @param x0 左
 * @param y0 上
 * @param x1 右
 * @param y1 下
 * @param patch 上書きする項目
 * @returns 区画
 */
function office(x0: number, y0: number, x1: number, y1: number, patch: Partial<ZoningArea> = {}): ZoningArea {
  return {
    id: 'landmark',
    priority: 20,
    biome: 'test_biome',
    archetype: 'office',
    heightMultiplier: 1,
    density: 0.5,
    seed: 1,
    polygon: [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    ...patch,
  };
}

/**
 * 区画と道路だけのマップ
 * @param zoningAreas 区画
 * @param road 道路の両端（省略時は道路なし）
 * @returns マップ
 */
function projectWith(zoningAreas: ZoningArea[], road?: [[number, number], [number, number]]): MapProject {
  const nodes: MapNode[] = (road ?? []).map(([x, y], i) => ({ id: `n${i}`, x, y, z: 0, override: 'none' }));
  const edges: MapEdge[] = road
    ? [
        {
          id: 'e0',
          kind: 'road',
          from: 'n0',
          to: 'n1',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ]
    : [];
  return { ...createTestMapProject({ chunksX: 2, chunksY: 2, nodes, edges }), zoningAreas };
}

/**
 * マップの目印の建物
 * @param project マップ
 * @returns 目印の建物
 */
function landmarksOf(project: MapProject) {
  const plan = planLandmarks(project, getProjectTerrainSurface(project));
  return { plan, buildings: [...(plan?.chunks.values() ?? [])].flatMap((c) => c.buildings) };
}

describe('空いた格子の中の最大の長方形', () => {
  /**
   * 文字の並びを格子にする
   * @param rows 行（# が空き）
   * @returns 格子
   */
  const grid = (rows: string[]) => ({
    free: Uint8Array.from(rows.join(''), (c) => (c === '#' ? 1 : 0)),
    cols: rows[0].length,
    rows: rows.length,
  });

  it('欠けた角を避けて、面積が最大の長方形を選ぶ', () => {
    expect(findLargestRectangle(grid(['..##', '####', '####']), 1)).toEqual({ col: 0, row: 1, w: 4, h: 2 });
  });

  it('短い辺が下限に満たない長方形は選ばない', () => {
    expect(findLargestRectangle(grid(['######', '##....', '##....']), 2)).toEqual({ col: 0, row: 0, w: 2, h: 3 });
    expect(findLargestRectangle(grid(['######']), 2)).toBeUndefined();
  });
});

describe('結合の密度', () => {
  it('0 は結合せず、値が大きいほど大きな敷地まで結合する', () => {
    expect(mergeSpanLimit(0, 123)).toBe(1);
    /**
     * 広さの上限の合計
     * @param density 結合の密度
     * @returns ブロック数
     */
    const areaAt = (density: number): number =>
      Array.from({ length: 200 }, (_, i) => mergeSpanLimit(density, i * 7919)).reduce((a, b) => a + b, 0);
    expect(areaAt(0.3)).toBeLessThan(areaAt(0.6));
    expect(areaAt(0.6)).toBeLessThan(areaAt(0.95));
  });

  it('密度 0 の区画は、どの棟も 1 タイルに収まる', () => {
    const { buildings } = buildProceduralEnvironment(projectWith([office(0, 0, 200, 200, { mergeDensity: 0 })]), {
      chunkKeysFilter: new Set(['0,0']),
    });
    expect(buildings.length).toBeGreaterThan(50);
    expect(Math.max(...buildings.flatMap((b) => [b.w, b.d]))).toBeLessThanOrEqual(10);
  });
});

describe('密度 1 の区画', () => {
  it('つながったタイルを 1 棟にし、チャンクをまたいでも 1 回だけ出す', () => {
    const project = projectWith([office(170, 40, 240, 90, { mergeDensity: 1, rotationDeg: 0, heightMeters: 50 })]);
    const inArea = buildProceduralEnvironment(project).buildings.filter(
      (b) => b.x > 170 && b.x < 240 && b.y > 40 && b.y < 90,
    );
    expect(inArea).toHaveLength(1);
    expect(inArea[0].w).toBeGreaterThan(65);
    expect(inArea[0].d).toBeGreaterThan(45);
    const top = inArea[0].layers.at(-1);
    expect((top?.zBottom ?? 0) + (top?.height ?? 0) - inArea[0].baseZ).toBeCloseTo(50, -1);
  });

  it('チャンクを絞って生成しても、全体の生成と同じ形になる', () => {
    const project = projectWith([office(170, 40, 240, 90, { mergeDensity: 1, rotationDeg: 20 })]);
    const all = buildProceduralEnvironment(project).buildings.filter((b) => b.rotationRad !== undefined);
    const parts = ['0,0', '1,0'].flatMap(
      (key) => buildProceduralEnvironment(project, { chunkKeysFilter: new Set([key]) }).buildings,
    );
    expect(all).toHaveLength(1);
    expect(parts.filter((b) => b.rotationRad !== undefined)).toEqual(all);
  });

  it('指定した向きに回し、外形はすべて区画の中に収まる', () => {
    const { buildings } = landmarksOf(projectWith([office(40, 40, 110, 110, { mergeDensity: 1, rotationDeg: 30 })]));
    const ring = buildings[0].footprintPolygon ?? [];
    const angles = ring.map(([x, y], i) => {
      const [nx, ny] = ring[(i + 1) % ring.length];
      return { length: Math.hypot(nx - x, ny - y), angle: (Math.atan2(ny - y, nx - x) * 180) / Math.PI };
    });
    const longest = angles.reduce((a, b) => (b.length > a.length ? b : a));
    expect(((longest.angle % 90) + 90) % 90).toBeCloseTo(30, 3);
    expect(ring.every(([x, y]) => x > 40 && x < 110 && y > 40 && y < 110)).toBe(true);
  });

  it('道路が横切る区画では、道路・歩道と余白 2m を空けて片側だけに建てる', () => {
    const road: [[number, number], [number, number]] = [
      [75, 0],
      [75, 190],
    ];
    const { buildings } = landmarksOf(
      projectWith([office(40, 40, 160, 110, { mergeDensity: 1, rotationDeg: 0 })], road),
    );
    expect(buildings).toHaveLength(1);
    const ring = buildings[0].footprintPolygon ?? [];
    expect(pointsBounds(ring).minX).toBeGreaterThan(75);
    expect(Math.min(...ring.map((p) => distanceToPolyline(p, road)))).toBeGreaterThan(3 + 2 + 2);
    // 道路に一部が掛かるタイル（x = 80〜90）も敷地に使う
    expect(pointsBounds(ring).minX).toBeLessThan(90);
  });

  it('一辺 8m 未満にしかならない区画には建てず、区画の ID を報告する', () => {
    const { plan, buildings } = landmarksOf(
      projectWith([office(40, 40, 110, 50, { mergeDensity: 1, rotationDeg: 45 })]),
    );
    expect(buildings).toHaveLength(0);
    expect(plan?.unbuilt).toEqual(['landmark']);
  });

  it('残りの敷地は広場になり、ほかの建物は建たない', () => {
    const project = projectWith([office(20, 20, 120, 120, { mergeDensity: 1, rotationDeg: 45 })]);
    const { buildings, plazaPads, groundEdgePads = [] } = buildProceduralEnvironment(project);
    const inside = buildings.filter((b) => b.x > 20 && b.x < 120 && b.y > 20 && b.y < 120);
    expect(inside).toHaveLength(1);
    const paved = [...plazaPads, ...groundEdgePads].filter((p) => p.x > 20 && p.x < 120 && p.y > 20 && p.y < 120);
    expect(paved.reduce((sum, p) => sum + p.w * p.d, 0)).toBeCloseTo(10_000);
  });

  it('当たり判定は回転した外形と一致する', () => {
    const { buildings } = landmarksOf(
      projectWith([office(40, 40, 110, 110, { mergeDensity: 1, rotationDeg: 30, buildingDesign: 'slab_tower' })]),
    );
    const [box] = buildBuildingCollisionBoxes(buildings[0]);
    expect(box.polygon).toBeDefined();
    const area = Math.abs(signedArea(box.polygon ?? []));
    expect(area).toBeCloseTo(Math.abs(signedArea(buildings[0].footprintPolygon ?? [])), 3);
    // 止まり場などが使う長方形も、外形の中に収まる
    const [part] = buildings[0].collisionParts;
    expect(pointInPolygon(part.x + part.w / 2, part.y + part.d / 2, box.polygon ?? [])).toBe(true);
  });

  it.each([
    [200, 200],
    [900, 650],
  ])('高さの指定 %d m は %d m までの階数で建つ', (heightMeters, limit) => {
    const { buildings } = landmarksOf(projectWith([office(40, 40, 110, 110, { mergeDensity: 1, heightMeters })]));
    const top = buildings[0].layers.at(-1);
    const height = (top?.zBottom ?? 0) + (top?.height ?? 0) - buildings[0].baseZ;
    // 階の高さで丸めるので、指定からは半階分までずれる
    expect(Math.abs(height - limit)).toBeLessThan(2);
    expect(height).toBeLessThanOrEqual(650);
  });

  it('区画に新しい項目が無ければ、計画を作らない', () => {
    expect(landmarksOf(projectWith([office(40, 40, 110, 110)])).plan).toBeUndefined();
  });
});
