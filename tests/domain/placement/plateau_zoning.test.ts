import { describe, expect, it } from 'vitest';
import { geoRectForPlayable, projectGeoPoint, unprojectGeoPoint } from '../../../src/domain/geo/geoProjection';
import { standardDesign } from '../../../src/domain/placement/structures/buildings/standardDesigns';
import { hashInt } from '../../../src/domain/placement/structures/StructureCatalog';
import {
  applyPlateauZoning,
  type PlateauBuilding,
  resolveUsageRole,
  solveHeightMultiplier,
} from '../../../src/domain/plateau/plateauZoning';
import type { MapProject } from '../../../src/domain/schema/mapSchema';

const BOUNDS = { minLat: 35.69, minLon: 139.76, maxLat: 35.7, maxLon: 139.77 };

/**
 * 3×3 チャンク（プレイ可能 1 チャンク＋境界）の空マップを作る
 * @param z 地形の標高
 * @returns マップ
 */
function emptyProject(z = 0): MapProject {
  return {
    version: '3.0',
    id: 'fixture',
    spec: {
      id: 'fixture',
      name: 'fixture',
      description: '',
      chunksX: 3,
      chunksY: 3,
      seed: 1,
      hasCircularTrain: false,
      hasBorderPadding: true,
      biomes: [],
    },
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells: Array.from({ length: 24 * 24 }, () => ({ z, slopeEast: true, slopeSouth: true })),
  };
}

/**
 * 軸平行の矩形建物を作る
 * @param x 左上 X
 * @param y 左上 Y
 * @param w 幅
 * @param d 奥行
 * @param over 上書きする値
 * @returns 建物
 */
function box(x: number, y: number, w: number, d: number, over: Partial<PlateauBuilding> = {}): PlateauBuilding {
  return {
    footprint: [
      [x, y],
      [x + w, y],
      [x + w, y + d],
      [x, y + d],
    ],
    height: 30,
    usage: '402',
    ...over,
  };
}

const OPTIONS = { hillElevation: 8, hillBiome: 'bunkyo_hill', lowlandBiome: 'akiba_rail' };

describe('範囲指定の投影', () => {
  it('四隅がプレイ可能エリアの四隅へ写り、北が y の小さい側になる', () => {
    const rect = geoRectForPlayable(5, 5);
    expect(rect).toEqual({ minX: 200, minY: 200, maxX: 1200, maxY: 1200 });
    expect(projectGeoPoint(BOUNDS, rect, 35.7, 139.76)).toEqual([200, 200]);
    expect(projectGeoPoint(BOUNDS, rect, 35.69, 139.77)).toEqual([1200, 1200]);
  });

  it('逆投影で元の緯度経度に戻る', () => {
    const rect = geoRectForPlayable(5, 5);
    const [lat, lon] = unprojectGeoPoint(BOUNDS, rect, 450, 950);
    const [x, y] = projectGeoPoint(BOUNDS, rect, lat, lon);
    expect(x).toBeCloseTo(450, 2);
    expect(y).toBeCloseTo(950, 2);
  });
});

describe('用途コードの対応', () => {
  it.each([
    ['401', 30, 'office'],
    ['421', 30, 'office'],
    ['422', 30, 'office'],
    ['402', 5, 'commercial'],
    ['403', 5, 'commercial'],
    ['404', 5, 'commercial'],
    ['411', 30, 'residential'],
    ['412', 12, 'commercial'],
    ['412', 11.99, 'residential'],
    ['413', 12, 'commercial'],
    ['414', 11, 'residential'],
    ['415', 12, 'commercial'],
    ['431', 5, 'industrial'],
    ['441', 5, 'industrial'],
    ['461', 30, undefined],
    [undefined, 30, undefined],
  ])('用途 %s・高さ %s m は %s', (usage, height, role) => {
    expect(resolveUsageRole(usage, height)).toBe(role);
  });
});

describe('高さ倍率', () => {
  it('0.25 刻みで 0.5〜2.5 に収まり、戸建て・倉庫は 1.0 になる', () => {
    expect(solveHeightMultiplier('commercial', 1)).toBe(0.5);
    expect(solveHeightMultiplier('commercial', 500)).toBe(2.5);
    expect(solveHeightMultiplier('commercial', 30) % 0.25).toBe(0);
    expect(solveHeightMultiplier('residential', 30)).toBe(1);
    expect(solveHeightMultiplier('industrial', 30)).toBe(1);
    expect(solveHeightMultiplier('commercial', undefined)).toBe(1);
  });

  it.each([20, 25, 30, 35, 40])('商業ビルの生成高さの平均が目標 %s m の ±20%% に入る', (target) => {
    const design = standardDesign('commercial_building');
    const mult = solveHeightMultiplier('commercial', target);
    let sum = 0;
    for (let i = 0; i < 400; i++) {
      const layers = design.buildLayers('flat_parapet', {
        minZ: 0,
        baseZ: 0,
        heightMultiplier: mult,
        hash: hashInt(i, 3, 5, 7),
        shortSide: 8,
      });
      const top = layers[layers.length - 1];
      sum += top.zBottom + top.height;
    }
    expect(Math.abs(sum / 400 - target) / target).toBeLessThan(0.2);
  });
});

describe('PLATEAU 建物の集計', () => {
  it('街並みは、指定したバイオームの区域にだけ付く', () => {
    const list = [box(200, 200, 90, 90)];
    /**
     * 街並みを割り当てた区域
     * @param streetscapes バイオームごとの街並み
     * @returns 区域
     */
    const zonesOf = (streetscapes?: Record<string, 'electric_town'>) =>
      applyPlateauZoning(emptyProject(), list, { ...OPTIONS, streetscapes }).project.zoningAreas;
    expect(zonesOf({ akiba_rail: 'electric_town' }).every((z) => z.streetscape === 'electric_town')).toBe(true);
    expect(zonesOf({ bunkyo_hill: 'electric_town' }).some((z) => 'streetscape' in z)).toBe(false);
    expect(zonesOf().some((z) => 'streetscape' in z)).toBe(false);
  });

  it('全ブロックに役割があり、ゾーンは重なりと隙間なく全域を覆う', () => {
    const { project } = applyPlateauZoning(emptyProject(), [box(200, 200, 90, 90)], OPTIONS);
    expect(Object.keys(project.tileRoles ?? {})).toHaveLength(60 * 60);
    /**
     * 矩形の面積
     * @param p 頂点
     * @returns 面積
     */
    const areaOf = (p: Array<[number, number]>) => (p[2][0] - p[0][0]) * (p[2][1] - p[0][1]);
    expect(project.zoningAreas.reduce((s, z) => s + areaOf(z.polygon), 0)).toBe(600 * 600);
    for (let x = 50; x < 600; x += 100) {
      for (let y = 50; y < 600; y += 100) {
        const hits = project.zoningAreas.filter(
          (z) => x > z.polygon[0][0] && x < z.polygon[2][0] && y > z.polygon[0][1] && y < z.polygon[2][1],
        );
        expect(hits).toHaveLength(1);
      }
    }
  });

  it('建ぺい率 15% を境に空き地と建物用地を分ける', () => {
    // 中央ブロック (250,250) の 30m 四方 = 900m²。15% = 135m²
    /**
     * 指定した建築面積のときの中央ブロックの役割
     * @param area 建築面積
     * @returns 役割
     */
    const roleWith = (area: number) =>
      applyPlateauZoning(emptyProject(), [box(250, 250, 10, area / 10)], OPTIONS).project.tileRoles?.['25,25'];
    expect(roleWith(134)).toBe('plaza');
    expect(roleWith(135)).toBe('commercial');
  });

  it('外形面積×高さが最大の用途を選び、同点は商業を優先する', () => {
    /**
     * 事務所の高さを変えたときの役割
     * @param officeHeight 事務所の高さ
     * @returns 役割
     */
    const roleOf = (officeHeight: number) =>
      applyPlateauZoning(
        emptyProject(),
        [box(250, 250, 10, 10, { height: 20 }), box(250, 240, 10, 10, { usage: '401', height: officeHeight })],
        OPTIONS,
      ).project.tileRoles?.['25,25'];
    expect(roleOf(20)).toBe('commercial');
    expect(roleOf(21)).toBe('office');
  });

  it('用途が分からない建物だけなら商業とし、未知コードを報告する', () => {
    const { project, report } = applyPlateauZoning(emptyProject(), [box(240, 240, 30, 30, { usage: '999' })], OPTIONS);
    expect(project.tileRoles?.['25,25']).toBe('commercial');
    expect(report.unknownUsages).toEqual({ '999': 1 });
  });

  it('高さがなければ階数から補い、どちらもない建物は中央値に影響しない', () => {
    /**
     * 建物群から決まる高さ倍率
     * @param list 建物
     * @returns 高さ倍率
     */
    const multOf = (list: PlateauBuilding[]) =>
      applyPlateauZoning(emptyProject(), list, OPTIONS).project.zoningAreas.find(
        (z) => z.polygon[0][0] <= 250 && z.polygon[2][0] > 250 && z.polygon[0][1] <= 250 && z.polygon[2][1] > 250,
      )?.heightMultiplier;
    const byHeight = multOf([box(200, 200, 90, 40, { height: 32 })]);
    expect(multOf([box(200, 200, 90, 40, { height: undefined, storeys: 10 })])).toBe(byHeight);
    expect(
      multOf([box(200, 200, 90, 40, { height: 32 }), box(200, 245, 90, 50, { height: undefined, storeys: undefined })]),
    ).toBe(byHeight);
  });

  it('標高でバイオームを分ける', () => {
    /**
     * 標高から決まるバイオーム
     * @param z 標高
     * @returns バイオーム
     */
    const biomeAt = (z: number) => applyPlateauZoning(emptyProject(z), [], OPTIONS).project.chunkBiomes?.['1,1'];
    expect(biomeAt(8)).toBe('bunkyo_hill');
    expect(biomeAt(7.9)).toBe('akiba_rail');
  });

  it('入力順に依存せず、再実行しても結果が変わらない', () => {
    const list = Array.from({ length: 40 }, (_, i) =>
      box(200 + (i % 8) * 23.3, 200 + Math.floor(i / 8) * 31.7, 17.1, 19.3, {
        height: 10 + ((i * 7) % 31),
        usage: ['401', '402', '411', '431'][i % 4],
      }),
    );
    const first = applyPlateauZoning(emptyProject(), list, OPTIONS).project;
    expect(applyPlateauZoning(emptyProject(), [...list].reverse(), OPTIONS).project).toEqual(first);
    expect(applyPlateauZoning(first, list, OPTIONS).project).toEqual(first);
  });

  it('手作業の役割・バイオーム・ゾーンを残し、overwrite で置き換える', () => {
    const base: MapProject = {
      ...emptyProject(),
      tileRoles: { '25,25': 'water' },
      chunkBiomes: { '1,1': 'ueno_shitamachi' },
      zoningAreas: [
        {
          id: 'manual',
          priority: 99,
          biome: 'akiba_rail',
          archetype: 'park',
          heightMultiplier: 1,
          density: 1,
          seed: 1,
          polygon: [],
        },
        {
          id: 'plateau_old',
          priority: 1,
          biome: 'akiba_rail',
          archetype: 'park',
          heightMultiplier: 1,
          density: 1,
          seed: 1,
          polygon: [],
        },
      ],
    };
    const kept = applyPlateauZoning(base, [box(200, 200, 90, 90)], OPTIONS).project;
    expect(kept.tileRoles?.['25,25']).toBe('water');
    expect(kept.chunkBiomes?.['1,1']).toBe('ueno_shitamachi');
    expect(kept.zoningAreas.map((z) => z.id)).toContain('manual');
    expect(kept.zoningAreas.map((z) => z.id)).not.toContain('plateau_old');
    const replaced = applyPlateauZoning(base, [box(200, 200, 90, 90)], { ...OPTIONS, overwrite: true }).project;
    expect(replaced.tileRoles?.['25,25']).toBe('commercial');
    expect(replaced.chunkBiomes?.['1,1']).toBe('akiba_rail');
  });
});
