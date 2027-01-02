import { describe, expect, it } from 'vitest';
import { standardDesign } from '../../../src/domain/placement/structures/buildings/standardDesigns';
import {
  BUILDING_PALETTES,
  hashInt,
  pickWeighted,
  resolveZoneRole,
  ROLE_STRUCTURE_WEIGHTS,
  ROOF_COLORS,
  ROOF_WEIGHTS,
} from '../../../src/domain/placement/structures/StructureCatalog';
import type {
  BuildingKind,
  ProceduralBuildingLayer,
  RoofShape,
} from '../../../src/domain/placement/structures/StructureTypes';
import type { MapProject, ZoningArea } from '../../../src/domain/schema/mapSchema';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 小数 6 桁に丸める
 * @param v 値
 * @returns 丸めた値
 */
const r6 = (v: number): number => Math.round(v * 1e6) / 1e6;

describe('決定論的な選択', () => {
  it('ハッシュは、入力のどれが変わっても変わる 32bit の値にする', () => {
    const base = hashInt(3, 5, 7, 11);
    expect(hashInt(3, 5, 7, 11)).toBe(base);
    const others = [hashInt(4, 5, 7, 11), hashInt(3, 6, 7, 11), hashInt(3, 5, 8, 11), hashInt(3, 5, 7, 12)];
    expect(new Set([base, ...others]).size).toBe(5);
    for (const h of [base, ...others]) {
      expect(Number.isInteger(h)).toBe(true);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThan(2 ** 32);
    }
  });

  it('同じ入力なら、いつも決まった値になる（変わると既存のマップの街並みがすべて変わる）', () => {
    expect([
      hashInt(1, 0, 0, 0),
      hashInt(0, 1, 0, 0),
      hashInt(0, 0, 1, 0),
      hashInt(0, 0, 0, 1),
      hashInt(3, 5, 7, 11),
      hashInt(-4, 9, 2, 1234),
    ]).toEqual([2112582100, 995271725, 220368418, 41681532, 370946716, 155736759]);
  });

  it('重みの合計で割った余りが、どの候補の幅に入るかで選ぶ', () => {
    const options = [
      { value: 'a', weight: 2 },
      { value: 'b', weight: 1 },
      { value: 'c', weight: 3 },
    ];
    expect([0, 1, 2, 3, 4, 5, 6, 8].map((h) => pickWeighted(options, h)).join('')).toBe('aabcccab');
  });
});

describe('建物の種類・屋根・色の出方', () => {
  /**
   * 重みの表から 100 回続けて選んだときの、選ばれた回数
   * @param table 用途や種類ごとの候補
   * @returns 用途や種類ごとの、候補と回数
   */
  function percentages<K extends string, T extends string>(
    table: Record<K, Array<{ value: T; weight: number }>>,
  ): Record<string, string> {
    return Object.fromEntries(
      Object.keys(table).map((key) => {
        const counts = new Map<T, number>();
        for (let hash = 0; hash < 100; hash++) {
          const picked = pickWeighted(table[key as K], hash);
          counts.set(picked, (counts.get(picked) ?? 0) + 1);
        }
        return [key, [...counts].map(([value, n]) => `${value} ${n}`).join(', ')];
      }),
    );
  }

  it('区域の用途ごとに、建物・広場・緑地を決めた割合で建てる', () => {
    expect(percentages(ROLE_STRUCTURE_WEIGHTS)).toEqual({
      office: 'office_building 62, commercial_building 23, plaza_pavement 8, park_greenery 7',
      commercial: 'commercial_building 58, office_building 18, mansion_building 10, plaza_pavement 7, park_greenery 7',
      residential: 'detached_house 50, apartment_building 25, mansion_building 15, park_greenery 10',
      industrial: 'warehouse 70, office_building 20, park_greenery 10',
      park: 'park_greenery 100',
      plaza: 'plaza_pavement 100',
      station: 'station_complex 100',
    });
  });

  it('ビルは陸屋根を中心に、住宅と倉庫は傾いた屋根にする', () => {
    expect(percentages(ROOF_WEIGHTS)).toEqual({
      office_building: 'flat_parapet 75, stepped_crown 25',
      commercial_building: 'flat_parapet 85, shed 15',
      apartment_building: 'gable 50, hip 30, shed 20',
      mansion_building: 'flat_parapet 85, stepped_crown 15',
      warehouse: 'gable 55, shed 45',
      detached_house: 'gable 45, hip 35, shed 20',
      station_complex: 'flat_parapet 65, stepped_crown 35',
    });
  });

  it('壁は種類ごとに 4 色以上、屋根は形ごとに 2 色以上から、重ならない色を選べる', () => {
    for (const colors of Object.values(BUILDING_PALETTES)) expect(new Set(colors).size).toBeGreaterThanOrEqual(4);
    for (const colors of Object.values(ROOF_COLORS)) expect(new Set(colors).size).toBeGreaterThanOrEqual(2);
    for (const colors of [...Object.values(BUILDING_PALETTES), ...Object.values(ROOF_COLORS)]) {
      expect(new Set(colors).size).toBe(colors.length);
    }
  });
});

describe('街区の用途', () => {
  /**
   * 1 チャンク全体を覆う区域
   * @param extra 区域の指定
   * @returns 区域
   */
  function area(extra: Partial<ZoningArea>): ZoningArea {
    const polygon: ZoningArea['polygon'] = [
      [200, 0],
      [400, 0],
      [400, 200],
      [200, 200],
    ];
    const base = { id: 'zone', priority: 0, biome: '', archetype: 'office', heightMultiplier: 1, density: 1, seed: 0 };
    return { ...base, polygon, ...extra };
  }

  /**
   * チャンク (1, 2) のブロック (3, 4)（全体では (23, 44)）の用途
   * @param extra マップの指定
   * @param at 位置
   * @returns 用途
   */
  const roleOf = (extra: Partial<MapProject>, at: [number, number] = [235, 45]) =>
    resolveZoneRole({ ...createTestMapProject({ chunksX: 1, chunksY: 1 }), ...extra }, 1, 2, 3, 4, ...at);

  it.each([
    ['station_front', 'station'],
    ['Plaza', 'plaza'],
    ['town_square', 'plaza'],
    ['park', 'park'],
    ['greenbelt', 'park'],
    ['water', 'water'],
    ['riverside', 'water'],
    ['residential', 'residential'],
    ['row_house', 'residential'],
    ['suburb', 'residential'],
    ['industrial', 'industrial'],
    ['warehouse', 'residential'],
    ['software', 'industrial'],
    ['factory', 'industrial'],
    ['commercial', 'commercial'],
    ['shopping', 'commercial'],
    ['retail', 'commercial'],
    ['office', 'office'],
    ['downtown', 'office'],
    ['cbd', 'office'],
    ['community_cbd', 'commercial'],
    ['retail_cbd', 'commercial'],
    ['shop_office', 'commercial'],
    ['unknown', 'commercial'],
    ['', 'commercial'],
  ])('「%s」は %s とみなす', (raw, role) => {
    expect(roleOf({ tileRoles: { '23,44': raw } }).role).toBe(role);
  });

  it('ブロックの指定、区域の指定、広場（ブロックの指定があるマップ）、商業地の順に決める', () => {
    const zoningAreas = [area({ heightMultiplier: 1.5 })];
    const zone = { zoneId: 'zone', heightMultiplier: 1.5 };
    expect(roleOf({ tileRoles: { '23,44': 'park' }, zoningAreas })).toEqual({ role: 'park', ...zone });
    expect(roleOf({ tileRoles: { '3,4': 'park' }, zoningAreas })).toEqual({ role: 'office', ...zone });
    const none = { zoneId: '', heightMultiplier: 1 };
    expect(roleOf({ tileRoles: {}, zoningAreas }, [150, 45])).toEqual({ role: 'plaza', ...none });
    expect(roleOf({ tileRoles: undefined, zoningAreas }, [150, 45])).toEqual({ role: 'commercial', ...none });
  });

  it('高さの倍率は 0.4 を下回らない', () => {
    expect(roleOf({ zoningAreas: [area({ heightMultiplier: 0.1 })] }).heightMultiplier).toBe(0.4);
  });
});

describe('建物の層', () => {
  /**
   * 接地面 10m の建物の層
   * @param kind 種別
   * @param hash ハッシュ
   * @param mult 高さの倍率
   * @param roof 屋根
   * @param minZ 敷地の最低標高
   * @returns 層
   */
  function layersOf(kind: BuildingKind, hash = 1, mult = 1, roof: RoofShape = 'gable', minZ = 10) {
    return standardDesign(kind).buildLayers(roof, { minZ, baseZ: 10, heightMultiplier: mult, hash, shortSide: 8 });
  }

  /**
   * 役割で層を探す
   * @param layers 層
   * @param role 役割
   * @returns 層
   */
  const find = (layers: ProceduralBuildingLayer[], role: ProceduralBuildingLayer['role']) =>
    layers.find((l) => l.role === role);

  it('層は下から隙間なく積み、基礎は敷地の最低標高より 2m 下まで延ばす', () => {
    const layers = layersOf('office_building', 3, 1, 'flat_parapet', 8);
    expect(layers.map((l) => l.role)).toEqual(['base', 'ground', 'lower', 'mid', 'crown']);
    expect(layers[0]).toMatchObject({ zBottom: 6, height: 4, repeatY: 1, insetMeters: 0 });
    for (const [i, l] of layers.slice(1).entries()) {
      expect(l.zBottom).toBeCloseTo(layers[i].zBottom + layers[i].height, 9);
    }
    // 敷地の最低標高が接地面より高くても、1.2m は埋める
    expect(layersOf('warehouse', 1, 1, 'gable', 12)[0]).toMatchObject({ zBottom: 8.8 });
  });

  it.each<[BuildingKind, string, string, number, string, number | null]>([
    ['office_building', 'base_concrete', 'ground_lobby', 4, 'mid_office_ribbon', 1],
    ['commercial_building', 'base_concrete', 'ground_shop', 4, 'mid_commercial_glass', 1],
    ['station_complex', 'base_concrete', 'ground_shop', 4, 'mid_office', 1],
    ['mansion_building', 'base_stone', 'ground_shop', 4, 'mid_apartment', null],
    ['apartment_building', 'base_stone', 'ground_house', 3.2, 'mid_apartment', null],
    ['detached_house', 'base_stone', 'ground_house', 3.2, 'mid_house', null],
    ['warehouse', 'base_concrete', 'ground_shop', 4, 'mid_warehouse', null],
  ])('%s の層の種類', (kind, base, ground, groundH, mid, lower) => {
    const layers = layersOf(kind, 1);
    expect(find(layers, 'base')?.moduleId).toBe(base);
    expect(find(layers, 'ground')).toMatchObject({ moduleId: ground, height: groundH, repeatY: 1, insetMeters: 0 });
    expect(find(layers, 'mid')).toMatchObject({
      moduleId: mid,
      insetMeters: kind === 'office_building' ? 0.2 : 0.1,
    });
    expect(find(layers, 'lower')?.repeatY ?? null).toBe(lower);
    expect(find(layers, 'crown')).toBeUndefined();
  });

  it('事務所と商業ビルの中層の窓は、ハッシュで変える', () => {
    /**
     * 中層の種類
     * @param kind 種別
     * @param step ハッシュの上位の値
     * @returns モジュール ID
     */
    const mid = (kind: BuildingKind, step: number) => find(layersOf(kind, step * 8), 'mid')?.moduleId;
    expect([0, 1, 2, 3].map((s) => mid('office_building', s))).toEqual([
      'mid_office_ribbon',
      'mid_office',
      'mid_office',
      'mid_office_ribbon',
    ]);
    expect([0, 1, 2].map((s) => mid('commercial_building', s))).toEqual([
      'mid_commercial_glass',
      'mid_office',
      'mid_commercial_glass',
    ]);
  });

  it('看板のある低層は、3 回に 1 回だけ 2 階分にする', () => {
    const lowers = [3, 4, 5].map((hash) => find(layersOf('commercial_building', hash), 'lower'));
    expect(lowers.map((l) => [l?.repeatY, l?.height, l?.moduleId, l?.insetMeters])).toEqual([
      [2, 6.8, 'lower_sign', 0.12],
      [1, 3.4, 'lower_sign', 0.12],
      [1, 3.4, 'lower_sign', 0.12],
    ]);
  });

  it.each<[BuildingKind, number, number, number]>([
    // 事務所: (3 + ハッシュ % 7) × 倍率。5 棟に 1 棟は 4 階高い
    ['office_building', 7, 1, 3],
    ['office_building', 13, 1, 9],
    ['office_building', 0, 1, 7],
    ['office_building', 35, 1, 7],
    ['office_building', 7, 0.5, 2],
    ['office_building', 9, 2, 10],
    ['office_building', 7, 9, 8],
    // 商業・駅・マンション: (2 + ハッシュ % 4) × 倍率
    ['commercial_building', 4, 1, 2],
    ['commercial_building', 7, 1, 5],
    ['station_complex', 6, 1, 4],
    ['mansion_building', 7, 2, 10],
    ['mansion_building', 4, 0.1, 2],
    ['mansion_building', 7, 0.1, 3],
    ['apartment_building', 7, 2, 1],
    ['warehouse', 7, 2, 1],
    ['detached_house', 2, 2, 1],
    ['detached_house', 3, 2, 0],
  ])('%s（ハッシュ %i、倍率 %f）の中層は %i 階', (kind, hash, mult, floors) => {
    const mid = find(layersOf(kind, hash, mult), 'mid');
    expect(mid?.repeatY).toBe(floors);
    expect(mid?.height).toBeCloseTo(floors * 3.2, 9);
  });

  it('屋上の縁は、陸屋根と段付きの屋根にだけ付ける', () => {
    /**
     * 屋上の縁
     * @param roof 屋根
     * @returns 層
     */
    const crown = (roof: RoofShape) => find(layersOf('mansion_building', 4, 1, roof), 'crown');
    const base = { moduleId: 'crown_parapet', height: 1.2, repeatY: 1, zBottom: 20.4 };
    expect(crown('flat_parapet')).toMatchObject({ ...base, insetMeters: 0.15 });
    expect(crown('stepped_crown')).toMatchObject({ ...base, insetMeters: 0.65 });
    expect([crown('gable'), crown('hip'), crown('shed')]).toEqual([undefined, undefined, undefined]);
  });

  it('高さ倍率が最大の高層棟も、上限の 650m に届かないので階数を減らさない', () => {
    // ハッシュ 6: 9 階 × 2.5 倍 + 4 階 = 27 階、低層は 2 階分（6.8m）
    /**
     * 中層の階数と、地面から頂上までの高さ
     * @param roof 屋根
     * @returns [階数, 高さ]
     */
    const top = (roof: RoofShape) => {
      const layers = layersOf('office_building', 6, 2.5, roof);
      const last = layers[layers.length - 1];
      return [find(layers, 'mid')?.repeatY, r6(last.zBottom + last.height - 10)];
    };
    expect(top('flat_parapet')).toEqual([27, 98.4]);
    expect(top('gable')).toEqual([27, 97.2]);
  });
});
