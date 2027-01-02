/**
 * 大きな超高層ビルの区画への取り込み（roppongi_plateau_map §6.2）
 */
import { describe, expect, it } from 'vitest';
import {
  buildLandmarkZones,
  buildTowerZone,
  landmarkHeight,
  minimumRectangle,
  reportLandmarks,
} from '../../../scripts/area/landmarks';
import { signedArea } from '../../../src/domain/math/bounds';
import { traceCells } from '../../../src/domain/placement/zoneTiles';
import type { PlateauBuilding } from '../../../src/domain/plateau/plateauZoning';
import { createTestMapProject } from '../../helpers/world/testMapProject';

type Vec = [number, number];

/**
 * 回した長方形の建物
 * @param at 中心
 * @param size 幅と奥行
 * @param deg 向き [度]
 * @param patch 上書きする項目
 * @returns 建物
 */
function tower(at: Vec, size: Vec, deg: number, patch: Partial<PlateauBuilding> = {}): PlateauBuilding {
  const [cos, sin] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  const corners: Vec[] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const footprint = corners.map(([sx, sy]): Vec => {
    const [u, v] = [(sx * size[0]) / 2, (sy * size[1]) / 2];
    return [at[0] + u * cos - v * sin, at[1] + u * sin + v * cos];
  });
  return { footprint, height: 150, usage: '401', ...patch };
}

const LIMITS = { minHeight: 100, minArea: 700 };
const project = createTestMapProject({ chunksX: 2, chunksY: 2 });

describe('外形を囲む最小の長方形', () => {
  it('向きと面積を求める', () => {
    const { angleDeg, area } = minimumRectangle(tower([100, 100], [60, 30], 25).footprint);
    expect(angleDeg).toBeCloseTo(25);
    expect(area).toBeCloseTo(1800);
  });
});

describe('タイルの外周', () => {
  it.each([
    [
      'L 字',
      [
        [0, 0],
        [0, 1],
        [1, 1],
      ],
      6,
    ],
    [
      '角だけで接する塊を含む形',
      [
        [0, 0],
        [1, 0],
        [2, 0],
        [0, 1],
        [0, 2],
        [1, 2],
        [2, 2],
      ],
      8,
    ],
    ['1 タイル', [[3, 4]], 4],
  ] as Array<[string, Vec[], number]>)('%s の角と面積が一致する', (_, cells, corners) => {
    const ring = traceCells(cells);
    expect(ring).toHaveLength(corners);
    expect(Math.abs(signedArea(ring))).toBe(cells.length * 100);
  });
});

describe('区画への変換', () => {
  it('下限を満たす建物だけを、向き・高さ・密度 1 の区画にする', () => {
    const { zones } = buildLandmarkZones(
      project,
      [tower([100, 100], [60, 30], 25), tower([300, 100], [60, 30], 0, { height: 80 }), tower([300, 300], [20, 20], 0)],
      LIMITS,
    );
    expect(zones).toHaveLength(1);
    expect(zones[0]).toMatchObject({
      mergeDensity: 1,
      rotationDeg: 25,
      heightMeters: landmarkHeight(150),
      archetype: 'office',
      buildingDesign: 'mega_tower',
      biome: 'test_biome',
    });
  });

  it('住宅とホテルは板状にする', () => {
    /**
     * 用途から決まる型
     * @param usage 用途コード
     * @returns 型
     */
    const design = (usage: string) =>
      buildLandmarkZones(project, [tower([100, 100], [60, 30], 0, { usage })], LIMITS).zones[0].buildingDesign;
    expect(['412', '403', '401'].map(design)).toEqual(['slab_tower', 'slab_tower', 'mega_tower']);
  });

  it('同じタイルに重なる 2 棟では、重なる面積の大きいほうに割り当てる', () => {
    const { zones } = buildLandmarkZones(
      project,
      [tower([100, 100], [40, 40], 0), tower([137, 100], [40, 40], 0)],
      LIMITS,
    );
    const total = zones.reduce((sum, z) => sum + Math.abs(signedArea(z.polygon)), 0);
    // 1 棟目は x=80〜120、2 棟目は 117〜157。境目のタイル（110〜120）は 1 棟目が取る
    expect(zones).toHaveLength(2);
    expect(total).toBe(4 * 4 * 100 + 4 * 4 * 100);
  });

  it('凹んだ外形では、外接長方形のタイルまで敷地に含める', () => {
    const footprint: Vec[] = [
      [80, 80],
      [140, 80],
      [140, 100],
      [100, 100],
      [100, 140],
      [80, 140],
    ];
    const { zones } = buildLandmarkZones(project, [{ footprint, height: 150, usage: '401' }], LIMITS);
    expect(Math.abs(signedArea(zones[0].polygon))).toBe(3600);
  });

  it('中心がマップの外にある建物と、鉄塔の敷地にある建物は除く', () => {
    const inside = tower([100, 100], [40, 40], 0);
    expect(buildLandmarkZones(project, [tower([-5, 100], [40, 40], 0)], LIMITS).zones).toEqual([]);
    expect(buildLandmarkZones(project, [inside], LIMITS, ([x]) => x > 90).zones).toEqual([]);
  });

  it('池のタイルは区画に入れない', () => {
    const pond = { ...project, tileRoles: { '8,8': 'water' } };
    const { zones } = buildLandmarkZones(pond, [tower([100, 100], [40, 40], 0)], LIMITS);
    expect(Math.abs(signedArea(zones[0].polygon))).toBe(1500);
  });
});

describe('高さの写し方', () => {
  it('実物の高さのままにし、下限の 45m と上限の 650m だけを守る', () => {
    expect([30, 130.4, 325, 900].map(landmarkHeight)).toEqual([45, 130, 325, 650]);
  });
});

describe('報告', () => {
  it('建てた棟数と、実物より小さくなった区画と、建てられなかった区画を返す', () => {
    const { zones, areas } = buildLandmarkZones(
      project,
      [tower([100, 100], [60, 40], 0), tower([300, 100], [60, 40], 0)],
      LIMITS,
    );
    areas.set(zones[0].id, 10_000);
    const narrow = { ...zones[0], id: 'narrow', polygon: traceCells([[5, 30]]), rotationDeg: 45 };
    const report = reportLandmarks({ ...project, zoningAreas: [...zones, narrow] }, areas);
    expect(report.built).toBe(2);
    expect(Object.keys(report.shrunk)).toEqual([zones[0].id]);
    expect(report.unbuilt).toEqual(['narrow']);
  });

  it('鉄塔の区画は、中心のまわりの正方形にする', () => {
    const zone = buildTowerZone(project, { id: 'tower', at: [102, 98], tiles: 6, rotationDeg: 10 });
    expect(zone).toMatchObject({ id: 'landmark_tower', buildingDesign: 'lattice_tower', rotationDeg: 10 });
    expect(zone.polygon).toEqual([
      [70, 70],
      [130, 70],
      [130, 130],
      [70, 130],
    ]);
  });
});
