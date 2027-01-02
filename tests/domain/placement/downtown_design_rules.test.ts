import { describe, expect, it } from 'vitest';
import type { BuildingDesign, LayerSite } from '../../../src/domain/placement/structures/buildings/BuildingDesign';
import {
  BalconyMansion,
  ConcreteBuilding,
  LouverOffice,
  LowRiseShop,
  PencilBuilding,
  PodiumTower,
  SetbackOffice,
  SignboardBuilding,
} from '../../../src/domain/placement/structures/buildings/downtownDesigns';
import { standardDesign } from '../../../src/domain/placement/structures/buildings/standardDesigns';

const SITE: LayerSite = { minZ: 0, baseZ: 0, heightMultiplier: 1, hash: 1, shortSide: 20 };

/**
 * 中層階の層
 * @param design 建物の型
 * @param over 条件の上書き
 * @returns 中層階の層
 */
const midsOf = (design: BuildingDesign, over: Partial<LayerSite> = {}) =>
  design.buildLayers('flat_parapet', { ...SITE, ...over }).filter((l) => l.role === 'mid');

/**
 * 中層階の数
 * @param design 建物の型
 * @param over 条件の上書き
 * @returns 階数
 */
const floorsOf = (design: BuildingDesign, over: Partial<LayerSite> = {}): number =>
  midsOf(design, over).reduce((n, l) => n + l.repeatY, 0);

/**
 * 地上の階数（1 階・看板階を含む）ごとの、壁の柄
 * @param design 建物の型
 * @param moduleId 調べる中層階のモジュール
 * @returns 階数 → 柄
 */
function patternsOf(design: BuildingDesign, moduleId: string): Map<number, string | undefined> {
  const out = new Map<number, string | undefined>();
  for (let hash = 0; hash < 240; hash++) {
    for (const heightMultiplier of [0.5, 1, 1.5, 2.5]) {
      const layers = design.buildLayers('flat_parapet', { ...SITE, hash, heightMultiplier });
      const mid = layers.find((l) => l.role === 'mid');
      if (mid?.moduleId !== moduleId) continue;
      const total = layers.filter((l) => l.role !== 'base' && l.role !== 'crown').reduce((n, l) => n + l.repeatY, 0);
      out.set(total, mid.wallPattern);
    }
  }
  return out;
}

/**
 * 使われる壁の色
 * @param design 建物の型
 * @returns 色の一覧
 */
const colorsOf = (design: BuildingDesign): Set<number> =>
  new Set(Array.from({ length: 64 }, (_, hash) => design.wallColor(hash)));

describe('都心の建物の型: 建てられる敷地', () => {
  /**
   * 敷地に建てられるか
   * @param design 建物の型
   * @param span ブロック数
   * @param heightMultiplier 高さ倍率
   * @returns 建てられるなら true
   */
  const fits = (design: BuildingDesign, span: [number, number], heightMultiplier: number): boolean =>
    design.fits({ span, heightMultiplier });

  it('ペンシルビルは 4 ブロックまで、低層店舗は 2 ブロックまでの低い区域に建つ', () => {
    expect([fits(new PencilBuilding(), [2, 2], 2), fits(new PencilBuilding(), [5, 1], 2)]).toEqual([true, false]);
    const shop = new LowRiseShop();
    expect([fits(shop, [2, 1], 1.25), fits(shop, [2, 1], 1.26), fits(shop, [3, 1], 1)]).toEqual([true, false, false]);
  });

  it('後退するビルは高さ倍率 0.75 以上、基壇と塔のビルは 2×2 ブロック以上かつ 1 以上に建つ', () => {
    expect([fits(new SetbackOffice(), [1, 1], 0.75), fits(new SetbackOffice(), [1, 1], 0.74)]).toEqual([true, false]);
    const tower = new PodiumTower();
    expect([fits(tower, [2, 2], 1), fits(tower, [2, 2], 0.99), fits(tower, [1, 3], 1), fits(tower, [3, 1], 1)]).toEqual(
      [true, false, false, false],
    );
  });
});

describe('都心の建物の型: 平面と色', () => {
  it('細いビルと低層店舗は箱形、後退するビルは 4 棟に 1 棟が樽形', () => {
    const boxes: BuildingDesign[] = [new PencilBuilding(), new LowRiseShop()];
    for (let hash = 0; hash < 512; hash += 17) {
      for (const design of boxes) expect(design.footprintShape([2, 2], hash)).toBe('box');
      const isBarrel = Math.floor(hash / 64) % 4 === 0;
      expect(new PodiumTower().footprintShape([2, 2], hash)).toBe(isBarrel ? 'rounded_barrel' : 'box');
    }
  });

  it('ペンシルビルは、間口の目安 4.8・5.6・6.8m に近い数に分け、4.4m より狭くはしない', () => {
    const design = new PencilBuilding();
    const lots = [0, 1, 2].map((k) => [30, 19, 10, 9.1, 4, 0.5].map((w) => design.lotCount(w, k * 512)));
    expect(lots).toEqual([
      [6, 4, 2, 1, 1, 1],
      [5, 3, 2, 1, 1, 1],
      [4, 3, 1, 1, 1, 1],
    ]);
  });

  it('隣の棟に面した壁に窓を付けないのは、敷地いっぱいに建つ細いビル・店舗・マンションだけ', () => {
    const blind = [new PencilBuilding(), new LowRiseShop(), new BalconyMansion(), new SetbackOffice()];
    expect(blind.map((d) => d.hasBlindSides)).toEqual([true, true, true, false]);
  });

  it('細いビルと店舗は 8 色、打ち放しは無彩色に近い 4 色', () => {
    expect(colorsOf(new PencilBuilding()).size).toBe(8);
    expect(colorsOf(new LowRiseShop())).toEqual(colorsOf(new PencilBuilding()));
    const concrete = [...colorsOf(new ConcreteBuilding())];
    expect(concrete).toHaveLength(4);
    for (const c of concrete) expect(Math.abs((c >> 16) - (c & 0xff))).toBeLessThan(12);
  });

  it('屋根はすべて平ら', () => {
    for (const design of [new PencilBuilding(), new SetbackOffice(), new PodiumTower()])
      for (let hash = 0; hash < 400; hash += 7) expect(design.roofShape(hash)).toBe('flat_parapet');
  });
});

describe('都心の建物の型: 階数と後退', () => {
  it('ペンシルビルは 1〜5 階に高さ倍率を掛け、1 階は残す。店舗は 1〜2 階', () => {
    const hashes = [0, 1, 2, 3, 4, 5];
    expect(hashes.map((hash) => floorsOf(new PencilBuilding(), { hash }))).toEqual([1, 2, 3, 4, 5, 1]);
    expect(hashes.map((hash) => floorsOf(new PencilBuilding(), { hash, heightMultiplier: 2 }))).toEqual([
      2, 4, 6, 8, 10, 2,
    ]);
    expect(floorsOf(new PencilBuilding(), { hash: 0, heightMultiplier: 0.4 })).toBe(1);
    expect(hashes.map((hash) => floorsOf(new LowRiseShop(), { hash, heightMultiplier: 2.5 }))).toEqual([
      1, 2, 1, 2, 1, 2,
    ]);
  });

  it('後退するビルは普通の事務所より 2 階、基壇と塔のビルは 5 階高い', () => {
    const office = standardDesign('office_building');
    for (const hash of [8, 9, 10, 11]) {
      const base = floorsOf(office, { hash });
      expect(floorsOf(new SetbackOffice(), { hash })).toBe(base + 2);
      expect(floorsOf(new PodiumTower(), { hash })).toBe(base + 5);
    }
  });

  it('7 階未満は 1 段、7 階以上は 2 段に分けて、短辺の 11%（2.6m まで）を単位に後退する', () => {
    /**
     * 段ごとの [階数, 後退量]
     * @param hash ハッシュ
     * @param shortSide 敷地の短辺
     * @returns 段
     */
    const steps = (hash: number, shortSide: number) =>
      midsOf(new SetbackOffice(), { hash, shortSide }).map((l) => [l.repeatY, l.setbackMeters ?? 0]);
    // 3 + 0 + 2 = 5 階 / 3 + 1 + 2 = 6 階 / 3 + 2 + 2 = 7 階 / 3 + 6 + 2 = 11 階
    expect(steps(14, 20)).toEqual([
      [3, 0],
      [2, expect.closeTo(3.3, 9)],
    ]);
    expect(steps(15, 20)).toEqual([
      [4, 0],
      [2, expect.closeTo(3.3, 9)],
    ]);
    expect(steps(9, 20)).toEqual([
      [4, 0],
      [2, expect.closeTo(2.2, 9)],
      [1, expect.closeTo(4.4, 9)],
    ]);
    expect(steps(13, 40)).toEqual([
      [7, 0],
      [3, 2.6],
      [1, 5.2],
    ]);
  });

  it('基壇は 1〜2 階で、塔は短辺の 16〜22% 後退する', () => {
    const found = [8, 24, 40, 56, 72, 104].map((hash) => {
      const [podium, tower] = midsOf(new PodiumTower(), { hash });
      return [podium.repeatY, podium.setbackMeters, Math.round((tower.setbackMeters ?? 0) * 1000) / 1000];
    });
    expect(found).toEqual(
      [8, 24, 40, 56, 72, 104].map((hash) => [
        1 + (Math.floor(hash / 16) % 2),
        undefined,
        Math.round(20 * (0.16 + (Math.floor(hash / 32) % 4) * 0.02) * 1000) / 1000,
      ]),
    );
  });
});

describe('都心の建物の型: 壁の柄', () => {
  it('集合住宅の壁は、5 階建てまでバルコニー、それより高ければタイル', () => {
    for (const [design, moduleId] of [
      [new PencilBuilding(), 'mid_apartment'],
      [new BalconyMansion(), midsOf(new BalconyMansion())[0].moduleId],
    ] as const) {
      const patterns = patternsOf(design, moduleId);
      expect(patterns.has(5) && patterns.has(6)).toBe(true);
      for (const [total, pattern] of patterns) expect(pattern).toBe(total <= 5 ? 'balcony' : 'tile');
    }
  });

  it('細いビルの事務所の壁はタイル、ガラスと連窓は柄なし', () => {
    const pencil = new PencilBuilding();
    expect(new Set(patternsOf(pencil, 'mid_office').values())).toEqual(new Set(['tile']));
    expect(new Set(patternsOf(pencil, 'mid_commercial_glass').values())).toEqual(new Set([undefined]));
    expect(new Set(patternsOf(pencil, 'mid_office_ribbon').values())).toEqual(new Set([undefined]));
    expect(new Set(patternsOf(new LowRiseShop(), 'mid_office').values())).toEqual(new Set(['tile']));
  });

  it('看板の壁と打ち放しは 8 階建てまでで、それより高ければ普通の細いビルと同じ', () => {
    for (const [design, own] of [
      [new SignboardBuilding(), 'signs'],
      [new ConcreteBuilding(), 'concrete'],
    ] as const) {
      const patterns = patternsOf(design, 'mid_office');
      expect(patterns.has(8) && patterns.has(9)).toBe(true);
      for (const [total, pattern] of patterns) expect(pattern).toBe(total <= 8 ? own : 'tile');
    }
  });

  it('ルーバーのビルは、どの階数でもガラスの前にルーバーを並べる', () => {
    for (const hash of [0, 8, 16, 33]) {
      for (const mid of midsOf(new LouverOffice(), { hash }))
        expect([mid.moduleId, mid.wallPattern]).toEqual(['mid_commercial_glass', 'louver']);
    }
  });
});
