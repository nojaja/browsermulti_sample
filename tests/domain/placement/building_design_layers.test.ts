import { describe, expect, it } from 'vitest';
import {
  BuildingDesign,
  type FloorBlock,
  type LayerSite,
} from '../../../src/domain/placement/structures/buildings/BuildingDesign';
import { BUILDING_PALETTES } from '../../../src/domain/placement/structures/StructureCatalog';
import type { BuildingKind, WallPattern } from '../../../src/domain/placement/structures/StructureTypes';

/** 必要な所だけを決めた型（それ以外は基底クラスのまま） */
class PlainDesign extends BuildingDesign {
  readonly kind: BuildingKind = 'office_building';
  /** 階数の計算に渡された高さ倍率 */
  multipliers: number[] = [];

  /**
   * 中層階の階数を決めた型を作る
   * @param floors 階数
   */
  constructor(private readonly floors: number) {
    super();
  }

  /**
   * 中層階のモジュール
   * @returns モジュール
   */
  protected midModuleId(): string {
    return 'mid_test';
  }

  /**
   * 中層階の階数
   * @param heightMultiplier 高さ倍率
   * @returns 階数
   */
  protected midFloors(heightMultiplier: number): number {
    this.multipliers.push(heightMultiplier);
    return this.floors;
  }
}

/** 看板階を持ち、上半分が 2m 後退する型 */
class SignTowerDesign extends PlainDesign {
  protected override readonly hasSignFloors = true;
  /** 壁の柄を決めるときに渡された階数 */
  totals: number[] = [];

  /**
   * 下 2 階と、残り（2m 後退）に分ける
   * @param floors 階数
   * @returns まとまり
   */
  protected override floorBlocks(floors: number): FloorBlock[] {
    return [
      { floors: 2, setback: 0 },
      { floors: floors - 2, setback: 2 },
    ];
  }

  /**
   * 壁の柄
   * @param _moduleId モジュール
   * @param totalFloors 地上の階数
   * @returns 柄
   */
  protected override wallPattern(_moduleId: string, totalFloors: number): WallPattern {
    this.totals.push(totalFloors);
    return 'balcony';
  }
}

/** 標高 10m の平らな敷地 */
const SITE: LayerSite = { minZ: 10, baseZ: 10, heightMultiplier: 1, hash: 1, shortSide: 20 };

describe('建物の層を積む手順', () => {
  it('基礎・1 階・中層階・パラペットを、隙間なく下から積む', () => {
    expect(new PlainDesign(3).buildLayers('flat_parapet', SITE)).toEqual([
      { role: 'base', moduleId: 'base_concrete', zBottom: 8, height: 2, repeatY: 1, insetMeters: 0 },
      { role: 'ground', moduleId: 'ground_shop', zBottom: 10, height: 4, repeatY: 1, insetMeters: 0 },
      { role: 'mid', moduleId: 'mid_test', zBottom: 14, height: expect.closeTo(9.6, 9), repeatY: 3, insetMeters: 0.1 },
      {
        role: 'crown',
        moduleId: 'crown_parapet',
        zBottom: expect.closeTo(23.6, 9),
        height: 1.2,
        repeatY: 1,
        insetMeters: 0.15,
      },
    ]);
  });

  it('基礎は、敷地の最も低い所の 2m 下か、接地面の 1.2m 下の低い方から始める', () => {
    /**
     * 基礎の底と高さ
     * @param minZ 敷地の最低標高
     * @returns [底, 高さ]
     */
    const baseOf = (minZ: number): number[] => {
      const [base] = new PlainDesign(1).buildLayers('flat_parapet', { ...SITE, minZ });
      return [base.zBottom, base.height];
    };
    expect(baseOf(6)).toEqual([4, 6]);
    expect(baseOf(11.5)).toEqual([8.8, expect.closeTo(1.2, 9)]);
  });

  it('後退した段は、その分だけ内側に寄せ、最上段のパラペットも同じだけ後退する', () => {
    const design = new SignTowerDesign(5);
    const layers = design.buildLayers('stepped_crown', SITE);
    expect(layers.slice(2)).toEqual([
      { role: 'lower', moduleId: 'lower_sign', zBottom: 14, height: 3.4, repeatY: 1, insetMeters: 0.12 },
      {
        role: 'mid',
        moduleId: 'mid_test',
        zBottom: 17.4,
        height: 6.4,
        repeatY: 2,
        insetMeters: 0.1,
        wallPattern: 'balcony',
      },
      {
        role: 'mid',
        moduleId: 'mid_test',
        zBottom: expect.closeTo(23.8, 9),
        height: expect.closeTo(9.6, 9),
        repeatY: 3,
        insetMeters: 2.1,
        setbackMeters: 2,
        wallPattern: 'balcony',
      },
      {
        role: 'crown',
        moduleId: 'crown_parapet',
        zBottom: expect.closeTo(33.4, 9),
        height: 1.2,
        repeatY: 1,
        insetMeters: 2.65,
        setbackMeters: 2,
      },
    ]);
    // 柄を選ぶ階数は、1 階 + 看板階 + 中層階
    expect(design.totals).toEqual([1 + 1 + 5]);
  });

  it('看板階は、ハッシュが 3 の倍数なら 2 階分、それ以外は 1 階分', () => {
    const floors = [3, 4, 5, 6].map((hash) => {
      const lower = new SignTowerDesign(4)
        .buildLayers('flat_parapet', { ...SITE, hash })
        .find((l) => l.role === 'lower');
      return [lower?.repeatY, lower?.height];
    });
    expect(floors).toEqual([
      [2, 6.8],
      [1, 3.4],
      [1, 3.4],
      [2, 6.8],
    ]);
  });

  it('パラペットは、平らな屋根と段のある屋根にだけ付ける', () => {
    for (const [shape, hasCrown] of [
      ['flat_parapet', true],
      ['stepped_crown', true],
      ['gable', false],
      ['hip', false],
    ] as const) {
      const roles = new PlainDesign(1).buildLayers(shape, SITE).map((l) => l.role);
      expect(roles.includes('crown')).toBe(hasCrown);
    }
  });

  it('全体の高さは 650m に収め、パラペットが無ければその分も階に使う', () => {
    /**
     * 上限まで積んだ建物の、中層階の数と高さ
     * @param shape 屋根の形
     * @returns [階数, 接地面からの高さ]
     */
    const tallest = (shape: 'flat_parapet' | 'gable'): number[] => {
      const layers = new PlainDesign(300).buildLayers(shape, SITE);
      const top = layers[layers.length - 1];
      return [layers[2].repeatY, top.zBottom + top.height - SITE.baseZ];
    };
    // (650 - 4 - 1.2) / 3.2 = 201.5、(650 - 4) / 3.2 = 201.9
    expect(tallest('flat_parapet')).toEqual([201, expect.closeTo(648.4, 9)]);
    expect(tallest('gable')).toEqual([201, expect.closeTo(647.2, 9)]);
  });

  it('高さ倍率は 0.5〜2.5 に収めて階数を決める', () => {
    const design = new PlainDesign(1);
    for (const heightMultiplier of [0.1, 0.5, 1.7, 2.5, 9]) design.buildLayers('gable', { ...SITE, heightMultiplier });
    expect(design.multipliers).toEqual([0.5, 0.5, 1.7, 2.5, 2.5]);
  });
});

describe('建物の型の既定値', () => {
  const design = new PlainDesign(1);

  it('どの敷地にも、敷地いっぱいの箱形で 1 棟だけ建てる', () => {
    const lot = { x: 1, y: 2, w: 30, d: 20 };
    expect(design.fits({ span: [1, 1], heightMultiplier: 1 })).toBe(true);
    expect(design.footprintShape([2, 1], 7)).toBe('box');
    expect(design.plan(lot, 7)).toBe(lot);
    expect(design.lotCount(100, 7)).toBe(1);
    expect([design.hasGarden, design.followsRoadAngle, design.hasBlindSides]).toEqual([false, true, false]);
  });

  it('壁の色は、種別の色をハッシュの順に使う', () => {
    const palette = BUILDING_PALETTES.office_building;
    const colors = Array.from({ length: palette.length * 2 }, (_, hash) => design.wallColor(hash));
    expect(colors).toEqual([...palette, ...palette]);
    expect(palette.length).toBeGreaterThan(1);
  });
});
