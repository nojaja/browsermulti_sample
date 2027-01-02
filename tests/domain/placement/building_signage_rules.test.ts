import { describe, expect, it, vi } from 'vitest';
import {
  type BuildingSignagePlacement,
  LED_VISION_COLORS,
  planBuildingSignage,
  VERTICAL_SIGN_COLORS,
} from '../../../src/domain/placement/buildingSignage';
import type { ProceduralBuildingDescriptor } from '../../../src/domain/placement/proceduralStructures';

type Kind = ProceduralBuildingDescriptor['kind'];

const BASE_Z = 2;
const COMMERCIAL: Kind = 'commercial_building';
const OFFICE: Kind = 'office_building';
const SURFACES = { isRoad: vi.fn(() => false), isSidewalk: vi.fn(() => true) };

/**
 * 幅だけが看板の対象になる、奥行 4m の箱形の建物を並べる
 * @param kind 建物の種別
 * @param w 幅（±Y 側の 2 枚の壁の長さ）
 * @param height 地面からの高さ
 * @param count 棟数
 * @returns 建物
 */
function rowOfBuildings(kind: Kind, w: number, height: number, count = 500): ProceduralBuildingDescriptor[] {
  return Array.from({ length: count }, (_, i) => {
    const x = 100 + (i % 25) * 40;
    const y = 100 + Math.floor(i / 25) * 40;
    return {
      kind,
      footprintShape: 'box',
      cx: 3,
      cy: 5,
      bx: 0,
      by: 0,
      x,
      y,
      w,
      d: 4,
      baseZ: BASE_Z,
      facingRad: 0,
      colorHex: 0,
      roofShape: 'flat_parapet',
      roofHeight: 0.6,
      roofColorHex: 0,
      layers: [
        { role: 'mid', moduleId: 'a', zBottom: BASE_Z, height, repeatY: 1, insetMeters: 0 },
        { role: 'base', moduleId: 'b', zBottom: BASE_Z, height: 3, repeatY: 1, insetMeters: 0 },
      ],
      collisionParts: [{ x, y, w, d: 4 }],
    };
  });
}

/**
 * 指定した種別の看板だけを、建物ごとに計画する
 * @param sign 看板の種別
 * @param buildings 建物
 * @returns 看板と、それが付いた建物の組
 */
function signsOf(
  sign: BuildingSignagePlacement['kind'],
  buildings: ProceduralBuildingDescriptor[],
): Array<{ s: BuildingSignagePlacement; b: ProceduralBuildingDescriptor }> {
  return buildings.flatMap((b) =>
    planBuildingSignage([b], SURFACES)
      .filter((s) => s.kind === sign)
      .map((s) => ({ s, b })),
  );
}

/**
 * 小数の誤差を落とした値の種類を小さい順に返す
 * @param values 値
 * @returns 重複のない値
 */
function distinct(values: number[]): number[] {
  return [...new Set(values.map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b);
}

/**
 * 看板を、付いている壁ごとにまとめる
 * @param signs 看板と建物の組
 * @returns 壁ごとの看板
 */
function byWall(signs: ReturnType<typeof signsOf>): BuildingSignagePlacement[][] {
  const walls = new Map<string, BuildingSignagePlacement[]>();
  for (const { s, b } of signs) {
    const key = `${b.x},${b.y},${s.y > b.y}`;
    walls.set(key, [...(walls.get(key) ?? []), s]);
  }
  return [...walls.values()];
}

describe('壁面看板を付ける建物の条件', () => {
  it('商業・オフィス・駅ビルだけに付ける', () => {
    expect(planBuildingSignage(rowOfBuildings('residential_house' as Kind, 20, 30), SURFACES)).toEqual([]);
    for (const kind of [COMMERCIAL, OFFICE, 'station_complex' as Kind]) {
      expect(planBuildingSignage(rowOfBuildings(kind, 20, 30, 20), SURFACES).length).toBeGreaterThan(0);
    }
  });

  it('高さ 8m 未満の建物と、歩道に面さない壁には付けない', () => {
    expect(planBuildingSignage(rowOfBuildings(COMMERCIAL, 20, 7.9), SURFACES)).toEqual([]);
    expect(planBuildingSignage(rowOfBuildings(COMMERCIAL, 20, 8), SURFACES).length).toBeGreaterThan(0);
    const noSidewalk = { ...SURFACES, isSidewalk: vi.fn(() => false) };
    expect(planBuildingSignage(rowOfBuildings(COMMERCIAL, 20, 30), noSidewalk)).toEqual([]);
  });

  it('壁の長さと建物の高さの下限は、看板の種類ごとに決まっている', () => {
    expect(signsOf('led_vision', rowOfBuildings(COMMERCIAL, 8.4, 30))).toEqual([]);
    expect(signsOf('led_vision', rowOfBuildings(COMMERCIAL, 8.5, 30)).length).toBeGreaterThan(0);
    expect(signsOf('led_vision', rowOfBuildings(COMMERCIAL, 20, 8.9))).toEqual([]);
    expect(signsOf('led_vision', rowOfBuildings(COMMERCIAL, 20, 9)).length).toBeGreaterThan(0);
    expect(signsOf('vertical_sign', rowOfBuildings(COMMERCIAL, 4.1, 30))).toEqual([]);
    expect(signsOf('vertical_sign', rowOfBuildings(COMMERCIAL, 4.25, 30)).length).toBeGreaterThan(0);
    expect(signsOf('vertical_sign', rowOfBuildings(COMMERCIAL, 20, 9.4))).toEqual([]);
    expect(signsOf('vertical_sign', rowOfBuildings(COMMERCIAL, 20, 9.5)).length).toBeGreaterThan(0);
    expect(signsOf('facade_banner', rowOfBuildings(COMMERCIAL, 5.4, 30))).toEqual([]);
    expect(signsOf('facade_banner', rowOfBuildings(COMMERCIAL, 5.5, 30)).length).toBeGreaterThan(0);
  });
});

describe('大型ビジョン', () => {
  it('種別ごとの割合で壁 1 枚に 1 つ付く', () => {
    const rates: Array<[Kind, number]> = [
      [COMMERCIAL, 0.65],
      ['station_complex' as Kind, 0.72],
      [OFFICE, 0.3],
    ];
    for (const [kind, rate] of rates) {
      const count = signsOf('led_vision', rowOfBuildings(kind, 20, 40)).length;
      expect(Math.abs(count / 1000 - rate)).toBeLessThan(0.05);
    }
  });

  it('壁の中央に、壁から 24cm 離して外向きに付く', () => {
    const signs = signsOf('led_vision', rowOfBuildings(COMMERCIAL, 20, 40));
    for (const { s, b } of signs) {
      const side = Math.sign(s.y - b.y);
      expect(s.x).toBeCloseTo(b.x, 6);
      expect(s.y - b.y).toBeCloseTo(side * 2.24, 6);
      expect(s.angleRad).toBeCloseTo((side * Math.PI) / 2, 6);
      expect([s.cx, s.cy, s.projecting, s.depth]).toEqual([3, 5, undefined, undefined]);
      expect(s.colorHex).toBe(LED_VISION_COLORS[s.variant]);
    }
    expect(distinct(signs.map(({ s }) => s.variant))).toEqual([0, 1, 2, 3]);
  });

  it('幅は 6.8〜12m（壁の 72% まで）、高さは 4.8〜8.2m の範囲でばらつく', () => {
    const signs = signsOf('led_vision', rowOfBuildings(COMMERCIAL, 20, 40)).map(({ s }) => s);
    const widths = signs.map((s) => s.width);
    const heights = signs.map((s) => s.zTop - s.zBottom);
    expect(Math.min(...widths)).toBeGreaterThanOrEqual(6.8);
    expect(Math.min(...widths)).toBeLessThan(7);
    expect(Math.max(...widths)).toBeGreaterThan(11.8);
    expect(Math.max(...widths)).toBeLessThan(12);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(4.8 - 1e-9);
    expect(Math.min(...heights)).toBeLessThan(4.95);
    expect(Math.max(...heights)).toBeGreaterThan(8.05);
    expect(Math.max(...heights)).toBeLessThan(8.2);
    // 使える高さは 40-4-1=35m。その 1/4 の 8.75m だけ、4m の位置から上げる
    expect(distinct(signs.map((s) => s.zBottom))).toEqual([BASE_Z + 12.75]);
    const narrow = signsOf('led_vision', rowOfBuildings(COMMERCIAL, 8.5, 40)).map(({ s }) => s.width);
    expect(distinct(narrow)).toEqual([6.12]);
  });

  it('低い建物では、使える高さいっぱいに収める', () => {
    const signs = signsOf('led_vision', rowOfBuildings(COMMERCIAL, 20, 9)).map(({ s }) => s);
    expect(distinct(signs.map((s) => s.zBottom))).toEqual([BASE_Z + 4]);
    expect(distinct(signs.map((s) => s.zTop))).toEqual([BASE_Z + 8]);
  });
});

describe('巨大ビジョンと重なる看板', () => {
  it('画面の前には、袖看板も帯看板も置かない', () => {
    for (const height of [12, 20, 40]) {
      const signs = planBuildingSignage(rowOfBuildings(COMMERCIAL, 20, height, 200), SURFACES);
      const visions = signs.filter((s) => s.kind === 'led_vision');
      expect(visions.length).toBeGreaterThan(0);
      for (const v of visions) {
        const covering = signs.filter(
          (s) =>
            s !== v &&
            Math.sign(Math.sin(s.angleRad)) === Math.sign(Math.sin(v.angleRad)) &&
            Math.abs(s.y - v.y) < 2 &&
            Math.abs(s.x - v.x) < (s.width + v.width) / 2 - 0.11 &&
            Math.min(s.zTop, v.zTop) - Math.max(s.zBottom, v.zBottom) > 0.11,
        );
        expect(covering).toEqual([]);
      }
    }
  });

  it('壁の両端の袖看板と、画面の上下に収まる看板は残す', () => {
    const signs = planBuildingSignage(rowOfBuildings(COMMERCIAL, 20, 40, 200), SURFACES);
    const vision = signs.filter((s) => s.kind === 'led_vision');
    const near = signs.filter((s) =>
      vision.some((v) => v !== s && Math.abs(v.y - s.y) < 2 && Math.abs(v.x - s.x) < 10),
    );
    expect(near.some((s) => s.kind === 'facade_banner')).toBe(true);
    expect(near.some((s) => s.kind === 'vertical_sign' && vision.some((v) => Math.abs(v.x - s.x) > 8))).toBe(true);
    const middleBelow = near.filter((s) => s.kind === 'vertical_sign' && vision.some((v) => Math.abs(v.x - s.x) < 1));
    expect(middleBelow.length).toBeGreaterThan(0);
  });
});

describe('縦長の袖看板', () => {
  it('種別ごとの割合の壁に付く', () => {
    const rates: Array<[Kind, number]> = [
      [COMMERCIAL, 0.9],
      ['station_complex' as Kind, 0.55],
      [OFFICE, 0.62],
    ];
    for (const [kind, rate] of rates) {
      const walls = byWall(signsOf('vertical_sign', rowOfBuildings(kind, 20, 40)));
      expect(Math.abs(walls.length / 1000 - rate)).toBeLessThan(0.05);
    }
  });

  it('列の位置は、壁の長さと種別で決まる', () => {
    const columns = vi.fn((kind: Kind, w: number): number[] =>
      distinct(signsOf('vertical_sign', rowOfBuildings(kind, w, 30)).map(({ s, b }) => (s.x - b.x) / w + 0.5)),
    );
    expect(columns(COMMERCIAL, 16)).toEqual([0.06, 0.5, 0.94]);
    expect(columns(COMMERCIAL, 15.5)).toEqual([0.08, 0.92]);
    expect(columns(OFFICE, 16)).toEqual([0.08, 0.92]);
    expect(columns(COMMERCIAL, 9.5)).toEqual([0.08, 0.92]);
    expect(columns(COMMERCIAL, 9.25)).toEqual([0.12, 0.88]);
  });

  it('短い壁では、両端のどちらか片方だけに、ほぼ半々で付く', () => {
    const signs = signsOf('vertical_sign', rowOfBuildings(COMMERCIAL, 9.25, 9.5));
    for (const wall of byWall(signs)) expect(distinct(wall.map((s) => s.x))).toHaveLength(1);
    const left = signs.filter(({ s, b }) => s.x < b.x).length / signs.length;
    expect(Math.abs(left - 0.5)).toBeLessThan(0.06);
  });

  it('4m の高さから、28cm の隙間を空けて使える高さいっぱいまで積む', () => {
    // 高さ 9.5m: 使える高さ 4.5m を 2 段（(4.5-0.28)/2 = 2.11m）
    const low = signsOf('vertical_sign', rowOfBuildings(COMMERCIAL, 8, 9.5)).map(({ s }) => s);
    expect(distinct(low.map((s) => s.zBottom - BASE_Z))).toEqual([4, 6.39]);
    expect(distinct(low.map((s) => s.zTop - BASE_Z))).toEqual([6.11, 8.5]);
    // 高さ 15m: 使える高さ 10m を 3 段（(10-0.56)/3 = 3.147m）
    const mid = signsOf('vertical_sign', rowOfBuildings(COMMERCIAL, 8, 15)).map(({ s }) => s);
    expect(distinct(mid.map((s) => s.zBottom - BASE_Z))).toEqual([4, 7.427, 10.853]);
    expect(Math.max(...mid.map((s) => s.zTop - BASE_Z))).toBeCloseTo(14, 6);
  });

  it('高い建物では全体の高さが 10〜24m、段数は商業 5 段・その他 4 段まで', () => {
    const limits: Array<[Kind, number[]]> = [
      [COMMERCIAL, [3, 4, 5]],
      [OFFICE, [3, 4]],
    ];
    for (const [kind, expected] of limits) {
      const signs = signsOf('vertical_sign', rowOfBuildings(kind, 8, 60));
      const stacks = byWall(signs);
      expect(distinct(stacks.map((stack) => stack.length))).toEqual(expected);
      const heights = stacks.map((stack) => Math.max(...stack.map((s) => s.zTop)) - BASE_Z - 4);
      expect(Math.min(...heights)).toBeGreaterThanOrEqual(10 - 1e-9);
      expect(Math.min(...heights)).toBeLessThan(10.5);
      expect(Math.max(...heights)).toBeGreaterThan(23.5);
      expect(Math.max(...heights)).toBeLessThan(24);
    }
  });

  it('壁から直角に、商業は 1.15〜1.8m・その他は 0.95〜1.6m 突き出す', () => {
    const ranges: Array<[Kind, number]> = [
      [COMMERCIAL, 1.15],
      [OFFICE, 0.95],
    ];
    for (const [kind, min] of ranges) {
      const signs = signsOf('vertical_sign', rowOfBuildings(kind, 8, 30));
      const depths = signs.map(({ s }) => s.depth ?? 0);
      expect(Math.min(...depths)).toBeGreaterThanOrEqual(min);
      expect(Math.min(...depths)).toBeLessThan(min + 0.02);
      expect(Math.max(...depths)).toBeGreaterThan(min + 0.63);
      expect(Math.max(...depths)).toBeLessThan(min + 0.65);
      for (const { s, b } of signs) {
        expect(Math.abs(s.y - b.y)).toBeCloseTo(2.24 + (s.depth ?? 0) / 2, 6);
        expect([s.width, s.projecting]).toEqual([0.42, true]);
        expect(s.colorHex).toBe(VERTICAL_SIGN_COLORS[s.variant]);
      }
      expect(distinct(signs.map(({ s }) => s.variant))).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    }
  });
});

describe('店舗の帯看板', () => {
  it('商業ビルは 3 つの階、その他は 1 階の上だけに、階ごとの割合で付く', () => {
    const commercial = signsOf('facade_banner', rowOfBuildings(COMMERCIAL, 20, 40)).map(({ s }) => s);
    const floors: Array<[number, number, number]> = [
      [3.35, 1.35, 0.82],
      [6.2, 1.15, 0.42],
      [9.1, 1.15, 0.42],
    ];
    expect(distinct(commercial.map((s) => s.zBottom - BASE_Z))).toEqual([3.35, 6.2, 9.1]);
    for (const [bottom, height, rate] of floors) {
      const onFloor = commercial.filter((s) => Math.abs(s.zBottom - BASE_Z - bottom) < 1e-6);
      expect(distinct(onFloor.map((s) => s.zTop - s.zBottom))).toEqual([height]);
      expect(Math.abs(onFloor.length / 1000 - rate)).toBeLessThan(0.05);
    }
    const office = signsOf('facade_banner', rowOfBuildings(OFFICE, 20, 40)).map(({ s }) => s);
    expect(distinct(office.map((s) => s.zBottom - BASE_Z))).toEqual([3.4]);
  });

  it('屋上まで 80cm 空けられない階には付けない', () => {
    const bottoms = vi.fn((height: number): number[] =>
      distinct(signsOf('facade_banner', rowOfBuildings(COMMERCIAL, 20, height)).map(({ s }) => s.zBottom - BASE_Z)),
    );
    expect(bottoms(8.1)).toEqual([3.35]);
    expect(bottoms(8.2)).toEqual([3.35, 6.2]);
    expect(bottoms(11)).toEqual([3.35, 6.2]);
    expect(bottoms(11.1)).toEqual([3.35, 6.2, 9.1]);
  });

  it('幅は 5.2〜10.4m（壁の 82% まで）で、壁の中央に付く', () => {
    const signs = signsOf('facade_banner', rowOfBuildings(COMMERCIAL, 20, 40));
    const widths = signs.map(({ s }) => s.width);
    expect(Math.min(...widths)).toBeGreaterThanOrEqual(5.2);
    expect(Math.min(...widths)).toBeLessThan(5.4);
    expect(Math.max(...widths)).toBeGreaterThan(10.2);
    expect(Math.max(...widths)).toBeLessThan(10.4);
    for (const { s, b } of signs) {
      expect(s.x).toBeCloseTo(b.x, 6);
      expect(Math.abs(s.y - b.y)).toBeCloseTo(2.24, 6);
      expect(s.colorHex).toBe(VERTICAL_SIGN_COLORS[s.variant]);
    }
    expect(distinct(signs.map(({ s }) => s.variant))).toHaveLength(VERTICAL_SIGN_COLORS.length);
    const narrow = signsOf('facade_banner', rowOfBuildings(COMMERCIAL, 5.5, 40)).map(({ s }) => s.width);
    expect(distinct(narrow)).toEqual([4.51]);
  });
});

describe('看板の決まり方', () => {
  it.each([
    ['広い商業', COMMERCIAL, 30, 30],
    ['中くらいの商業', COMMERCIAL, 12, 18],
    ['狭い商業', COMMERCIAL, 7, 14],
    ['事務所', OFFICE, 18, 26],
  ] as const)('%s: 種類・位置・大きさ・柄は、建物の位置と壁の番号だけで決まる', (_, kind, w, height) => {
    const rows = rowOfBuildings(kind, w, height, 14).flatMap((b, i) =>
      planBuildingSignage([{ ...b, x: b.x + i * 0.7, y: b.y + i * 1.3 }], SURFACES).map((s) =>
        [s.kind, s.x - b.x, s.y - b.y, s.zBottom, s.zTop, s.width, s.variant]
          .map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 + 0 : v))
          .join(' '),
      ),
    );
    expect(rows).toMatchSnapshot();
  });

  it('中層を看板で覆った正面には、画面も、覆った所に掛かる帯看板も付けない', () => {
    const covered = rowOfBuildings(COMMERCIAL, 20, 24, 80).map((b) => ({
      ...b,
      facingRad: Math.PI / 2,
      layers: [{ ...b.layers[1] }, { ...b.layers[0], zBottom: BASE_Z + 6, height: 18, wallPattern: 'signs' as const }],
    }));
    const front = covered.flatMap((b) => planBuildingSignage([b], SURFACES).filter((s) => s.y > b.y));
    expect(front.filter((s) => s.kind === 'led_vision')).toEqual([]);
    const banners = front.filter((s) => s.kind === 'facade_banner');
    expect(banners.length).toBeGreaterThan(30);
    for (const s of banners) expect(s.zTop).toBeLessThanOrEqual(BASE_Z + 6);
    // 反対側の壁は覆われていないので、画面が付く
    const back = covered.flatMap((b) => planBuildingSignage([b], SURFACES).filter((s) => s.y < b.y));
    expect(back.some((s) => s.kind === 'led_vision')).toBe(true);
  });
});
