import { describe, expect, it } from 'vitest';
import { planBuildingSignage } from '../../../src/domain/placement/buildingSignage';
import { planGlassGlare } from '../../../src/domain/placement/glassGlare';
import type { ProceduralBuildingDescriptor } from '../../../src/domain/placement/proceduralStructures';
import { buildingFloors } from '../../../src/domain/placement/roofRings';
import type { BuildingDesign } from '../../../src/domain/placement/structures/buildings/BuildingDesign';
import {
  ConcreteBuilding,
  LouverOffice,
  PencilBuilding,
  SetbackOffice,
  SignboardBuilding,
} from '../../../src/domain/placement/structures/buildings/downtownDesigns';
import { pickBuildingDesign } from '../../../src/domain/placement/structures/buildings/streetscapes';
import type { WallPattern } from '../../../src/domain/placement/structures/StructureTypes';
import { facadeStyle, wallStyle } from '../../../src/map/buildings/Facade';
import { PATTERN_KIND } from '../../../src/map/buildings/FacadePatterns';
import { planWallRelief, type WallRelief } from '../../../src/map/buildings/WallPanels';
import { buildProceduralBuildingsMesh } from '../../../src/map/geometry/ProceduralMeshBuilder';

const [LEFT, RIGHT, FRONT, BACK] = [94, 106, 105, 95];

/**
 * 南を向いた、幅 12m・奥行 10m、中層 3 階の建物
 * @param wallPattern 中層の柄
 * @param extra 上書きする項目
 * @returns 建物
 */
function building(
  wallPattern: WallPattern,
  extra: Partial<ProceduralBuildingDescriptor> = {},
): ProceduralBuildingDescriptor {
  return {
    kind: 'commercial_building',
    footprintShape: 'box',
    cx: 0,
    cy: 0,
    bx: 0,
    by: 0,
    x: 100,
    y: 100,
    w: 12,
    d: 10,
    baseZ: 0,
    facingRad: Math.PI / 2,
    colorHex: 0xffffff,
    roofShape: 'flat_parapet',
    roofHeight: 0.4,
    roofColorHex: 0x64748b,
    layers: [
      { role: 'ground', moduleId: 'ground_shop', zBottom: 0, height: 4, repeatY: 1, insetMeters: 0 },
      { role: 'lower', moduleId: 'lower_sign', zBottom: 4, height: 3.4, repeatY: 1, insetMeters: 0 },
      {
        role: 'mid',
        moduleId: 'mid_commercial_glass',
        zBottom: 7.4,
        height: 9.6,
        repeatY: 3,
        insetMeters: 0,
        wallPattern,
      },
      { role: 'crown', moduleId: 'crown_parapet', zBottom: 17, height: 1.2, repeatY: 1, insetMeters: 0 },
    ],
    collisionParts: [{ x: 100, y: 100, w: 12, d: 10 }],
    ...extra,
  };
}

/**
 * 中層の凹凸
 * @param b 建物
 * @returns 奥へ下げた壁と、手前に置く面
 */
function reliefOf(b: ProceduralBuildingDescriptor): WallRelief {
  return planWallRelief(b, b.layers[2], [
    [LEFT, FRONT],
    [RIGHT, FRONT],
    [RIGHT, BACK],
    [LEFT, BACK],
  ]);
}

/**
 * 壁の外装番号
 * @param wallPattern 柄
 * @param normal 壁の外向きの法線
 * @returns 外装番号
 */
function kindOf(wallPattern: WallPattern, normal: [number, number]): number | undefined {
  const b = building(wallPattern);
  return wallStyle(b, b.layers[2], facadeStyle(b, b.layers[2]), normal)?.kind;
}

describe('立体の柄に共通の決まり', () => {
  it.each<WallPattern>(['balcony', 'louver', 'signs', 'concrete'])('%s は元の外周と層の高さに収まる', (pattern) => {
    const { faces, wallRing } = reliefOf(building(pattern));
    expect(faces.length).toBeGreaterThan(0);
    for (const [x, z, y] of faces.flatMap((f) => f.points)) {
      expect(x).toBeGreaterThanOrEqual(LEFT - 1e-9);
      expect(x).toBeLessThanOrEqual(RIGHT + 1e-9);
      expect(y).toBeGreaterThanOrEqual(BACK - 1e-9);
      expect(y).toBeLessThanOrEqual(FRONT + 1e-9);
      expect(z).toBeGreaterThanOrEqual(7.4 - 1e-9);
      expect(z).toBeLessThanOrEqual(17 + 1e-9);
    }
    expect(Math.max(...wallRing.map(([, y]) => y))).toBeLessThan(FRONT - 0.25);
  });

  it('平らな柄は壁を下げない', () => {
    const { faces, wallRing } = reliefOf(building('tile'));
    expect(faces).toEqual([]);
    expect(wallRing).toHaveLength(4);
    expect(Math.max(...wallRing.map(([, y]) => y))).toBe(FRONT);
  });

  it('隣の棟に面した端は、窓のない壁で閉じる', () => {
    for (const pattern of ['louver', 'signs', 'concrete'] as const) {
      const { faces } = reliefOf(building(pattern, { blindSides: [[1, 0]] }));
      const blind = faces.filter((f) => f.kind === 'blind');
      expect(blind.length).toBeGreaterThan(0);
      expect(blind.every((f) => f.points.every(([x]) => Math.abs(x - RIGHT) < 1e-9))).toBe(true);
    }
  });
});

describe('縦ルーバー', () => {
  it('正面と背面のガラスの前に、層の下から上まで通る羽根を等間隔に並べる', () => {
    const { faces } = reliefOf(building('louver'));
    // 羽根の手前の面: 外周の上にある、幅 0.2m 未満の縦の面
    const tips = faces.filter(({ points }) => {
      const xs = points.map((p) => p[0]);
      return points.every((p) => Math.abs(p[2] - FRONT) < 1e-9) && Math.max(...xs) - Math.min(...xs) < 0.2;
    });
    expect(tips.length).toBeGreaterThanOrEqual(10);
    const centers = tips.map(({ points }) => (points[0][0] + points[1][0]) / 2).sort((p, q) => p - q);
    const gaps = centers.slice(1).map((c, i) => c - centers[i]);
    for (const gap of gaps) expect(gap).toBeCloseTo(gaps[0], 6);
    for (const { points } of tips) {
      expect(Math.min(...points.map((p) => p[1]))).toBeCloseTo(7.4, 9);
      expect(Math.max(...points.map((p) => p[1]))).toBeCloseTo(17, 9);
    }
  });

  it('奥の壁はどの向きもガラスにし、照り返しは羽根の無い側面からだけ出す', () => {
    expect([kindOf('louver', [0, 1]), kindOf('louver', [1, 0])]).toEqual([3, 3]);
    const glare = planGlassGlare(building('louver', { kind: 'office_building' }));
    expect(glare.length).toBeGreaterThan(0);
    expect(glare.every((q) => Math.abs(q.normal[0]) > 0.9)).toBe(true);
  });
});

describe('看板で覆われた壁', () => {
  it('看板は正面だけに付け、背面と側面は小窓の壁にする', () => {
    const { faces, wallRing } = reliefOf(building('signs'));
    const signs = faces.filter((f) => f.kind === 'sign');
    expect(signs.length).toBeGreaterThanOrEqual(3);
    expect(signs.every((f) => f.points.every((p) => p[2] > FRONT - 0.2))).toBe(true);
    expect(Math.min(...wallRing.map(([, y]) => y))).toBe(BACK);
    for (const n of [
      [0, 1],
      [0, -1],
      [1, 0],
    ] as const)
      expect(kindOf('signs', [...n])).toBe(PATTERN_KIND.tile);
  });

  it('看板どうしは重ならず、正面の半分以上を覆う', () => {
    for (const x of [100, 101.3, 102.7, 104.1]) {
      const signs = reliefOf(building('signs', { x })).faces.filter((f) => f.kind === 'sign');
      const rects = signs.map(({ points }) => ({
        x0: Math.min(points[0][0], points[1][0]),
        x1: Math.max(points[0][0], points[1][0]),
        z0: points[0][1],
        z1: points[2][1],
      }));
      const area = rects.reduce((sum, r) => sum + (r.x1 - r.x0) * (r.z1 - r.z0), 0);
      expect(area).toBeGreaterThan(12 * 9.6 * 0.5);
      for (const [i, p] of rects.entries()) {
        for (const q of rects.slice(i + 1)) {
          const overlap =
            Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0) > 1e-6 && Math.min(p.z1, q.z1) - Math.max(p.z0, q.z0) > 1e-6;
          expect(overlap).toBe(false);
        }
      }
    }
  });

  it('既存の巨大ビジョンと帯看板は、覆う看板に重ねない', () => {
    const surfaces = {
      /** @returns どこも歩道 */
      isSidewalk: () => true,
      /** @returns 車道なし */
      isRoad: () => false,
    };
    let others = 0;
    for (let x = 0; x < 60; x++) {
      const signage = planBuildingSignage([building('signs', { x: 100 + x })], surfaces);
      const flat = signage.filter((s) => !s.projecting);
      const front = flat.filter((s) => Math.sin(s.angleRad) > 0.9);
      expect(front.every((s) => s.kind === 'facade_banner' && s.zTop <= 7.4)).toBe(true);
      others += flat.length - front.length;
    }
    expect(others).toBeGreaterThan(0);
  });
});

describe('打ち放しコンクリート', () => {
  it('正面と背面は深い窓、側面は窓のないコンクリートにする', () => {
    expect([kindOf('concrete', [0, 1]), kindOf('concrete', [0, -1])]).toEqual([3, 3]);
    expect(kindOf('concrete', [1, 0])).toBe(PATTERN_KIND.concrete);
  });

  it('各階に腰壁を置き、窓の両脇に柱を立てる', () => {
    const { faces, wallRing } = reliefOf(building('concrete'));
    const front = faces.filter((f) => f.kind === 'concrete' && f.points.every((p) => Math.abs(p[2] - FRONT) < 1e-9));
    const bands = front.filter(({ points }) => Math.abs(points[0][0] - points[1][0]) > 11.9);
    expect(bands).toHaveLength(3);
    expect(front.length - bands.length).toBeGreaterThanOrEqual(6);
    expect(FRONT - Math.max(...wallRing.map(([, y]) => y))).toBeGreaterThanOrEqual(0.5);
  });
});

describe('型と階数', () => {
  const site = { minZ: 0, baseZ: 0, shortSide: 9 };

  it.each<[BuildingDesign, WallPattern, BuildingDesign]>([
    [new SignboardBuilding(), 'signs', new PencilBuilding()],
    [new ConcreteBuilding(), 'concrete', new PencilBuilding()],
  ])('細いビルの柄は地上 8 階建てまでに付け、高さは元の型と変えない', (design, pattern, base) => {
    const seen = new Set<boolean>();
    for (const heightMultiplier of [0.5, 1, 2.5]) {
      for (let hash = 0; hash < 64; hash++) {
        const at = { ...site, heightMultiplier, hash };
        const layers = design.buildLayers('flat_parapet', at);
        const floors = buildingFloors(building(pattern, { layers }));
        const hasPattern = layers.some((l) => l.wallPattern === pattern);
        expect(hasPattern).toBe(floors <= 8);
        seen.add(hasPattern);
        const heights = base.buildLayers('flat_parapet', at).map((l) => l.height);
        expect(layers.map((l) => l.height)).toEqual(heights);
      }
    }
    expect(seen.size).toBe(2);
  });

  it('縦ルーバーは後退する事務所ビルの全ての段に付ける', () => {
    const at = { ...site, heightMultiplier: 1.5, hash: 6 };
    const mids = new LouverOffice().buildLayers('flat_parapet', at).filter((l) => l.role === 'mid');
    expect(mids.length).toBeGreaterThan(1);
    expect(mids.every((l) => l.wallPattern === 'louver')).toBe(true);
    const plain = new SetbackOffice().buildLayers('flat_parapet', at).filter((l) => l.role === 'mid');
    expect(mids.map((l) => l.height)).toEqual(plain.map((l) => l.height));
  });

  it('看板で覆う型は電気街だけに建て、駿河台には建てない', () => {
    /**
     * 選ばれた型の名前
     * @param street 街並み
     * @returns 名前
     */
    const names = (street: 'electric_town' | 'hillside') =>
      new Set(
        Array.from(
          { length: 2000 },
          (_, i) =>
            pickBuildingDesign('commercial_building', street, { span: [2, 1], heightMultiplier: 1 }, i * 7919)
              .constructor.name,
        ),
      );
    const [town, hill] = [names('electric_town'), names('hillside')];
    for (const name of ['SignboardBuilding', 'ConcreteBuilding', 'LouverOffice']) expect(town).toContain(name);
    expect(hill).not.toContain('SignboardBuilding');
    for (const name of ['ConcreteBuilding', 'LouverOffice']) expect(hill).toContain(name);
  });
});

describe('メッシュ', () => {
  it.each<[WallPattern, number]>([
    ['signs', PATTERN_KIND.sign],
    ['concrete', PATTERN_KIND.concrete],
  ])('%s の面に専用の外装番号が付く', (pattern, kind) => {
    const facade = buildProceduralBuildingsMesh([building(pattern)], null, null)!.geometry.getAttribute('facade');
    const kinds = new Set(Array.from({ length: facade.count }, (_, i) => facade.getZ(i)));
    expect(kinds).toContain(kind);
  });
});

/**
 * 正面の、手前の面の範囲（面を除いた側面と水平な面は含まない）
 * @param b 建物
 * @param pick 面の条件
 * @returns [左端からの始点, 終点, 下端, 上端, 種]
 */
function frontSpans(
  b: ProceduralBuildingDescriptor,
  pick: (f: WallRelief['faces'][number]) => boolean,
): Array<[number, number, number, number, number | undefined]> {
  return reliefOf(b)
    .faces.filter(({ points, ...f }) => pick({ points, ...f }) && points.every((p) => Math.abs(p[2] - FRONT) < 1e-6))
    .filter(({ points }) => new Set(points.map((p) => p[1])).size === 2)
    .map(({ points, seed }) => {
      const [xs, zs] = [points.map((p) => p[0] - LEFT), points.map((p) => p[1])];
      const values = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      return [...values.map((v) => Number(v.toFixed(4))), seed] as [number, number, number, number, number | undefined];
    });
}

describe('正面を覆う看板・ルーバー・打ち放しの割り付け', () => {
  /**
   * 看板の面か
   * @param f 面
   * @returns 看板なら true
   */
  const isSign = (f: WallRelief['faces'][number]): boolean => f.kind === 'sign';

  it('左端に縦の看板、残りを階ごとに違う割合で 2 枚に分ける', () => {
    // 種は 20000。残りは 1.68〜12m で、看板の間は 0.18m
    const cut = [0.62, 0.38, 0.5].map((r) => 1.68 + 10.32 * r);
    const expected = cut.flatMap((middle, i) => {
      const z = 7.4 + 3.2 * i;
      return [
        [1.68, middle - 0.09, z + 0.3, z + 2.9, 1 + i * 2],
        [middle + 0.09, 12, z + 0.3, z + 2.9, 2 + i * 2],
        [0, 1.5, z, z + 3.2, 0],
      ].map((row) => row.map((v) => Number(v.toFixed(4))));
    });
    expect(frontSpans(building('signs'), isSign)).toEqual(expected);
  });

  it('建物の位置で決まる種が奇数なら、縦の看板は右端に付ける', () => {
    /**
     * 1 階分の看板の左右の端
     * @param b 上書きする値
     * @returns [始点, 終点] の列
     */
    const firstFloor = (b: Partial<ProceduralBuildingDescriptor>) =>
      frontSpans(building('signs', b), isSign)
        .slice(0, 3)
        .map(([from, to]) => [from, to]);
    // 種は 1001 × 7 + 1000 × 13 = 20007（割合 0.38）
    const left = 10.32 * 0.38;
    expect(firstFloor({ x: 100.1 })).toEqual([
      [0, Number((left - 0.09).toFixed(4))],
      [Number((left + 0.09).toFixed(4)), 10.32],
      [10.5, 12],
    ]);
    // 1000 × 7 + 1001 × 13 = 20013（割合 0.38）、1000 × 7 - 1002 × 13 の絶対値 = 6026（割合 0.62）
    expect(firstFloor({ y: 100.1 })[0][1]).toBeCloseTo(left - 0.09, 3);
    expect(firstFloor({ y: -100.2 })[0]).toEqual([1.68, Number((1.68 + 10.32 * 0.62 - 0.09).toFixed(4))]);
  });

  it.each([
    [4.9, [[0, 4.9]]],
    [
      5,
      [
        [1.68, 5],
        [0, 1.5],
      ],
    ],
    [
      7.6,
      [
        [1.68, 7.6],
        [0, 1.5],
      ],
    ],
  ])('間口 %fm の看板の分け方', (width, expected) => {
    const b = building('signs', { w: width });
    const ring: Array<[number, number]> = [
      [LEFT, FRONT],
      [LEFT + width, FRONT],
      [LEFT + width, BACK],
      [LEFT, BACK],
    ];
    const spans = planWallRelief(b, b.layers[2], ring)
      .faces.filter(isSign)
      .slice(0, expected.length)
      .map(({ points }) => [points[0][0] - LEFT, points[1][0] - LEFT].map((v) => Number(v.toFixed(4))));
    expect(spans).toEqual(expected);
  });

  it('ルーバーの羽根は約 0.9m おきに両端まで並び、階の境目に帯が通る', () => {
    const b = building('louver');
    const fins = frontSpans(b, (f) => f.kind === 'plain' && f.shade === 0.8);
    expect(fins).toEqual(
      Array.from({ length: 14 }, (_, i) => {
        const from = (11.88 * i) / 13;
        return [Number(from.toFixed(4)), Number((from + 0.12).toFixed(4)), 7.4, 17, undefined];
      }),
    );
    // 帯は、下げた量 0.5m の 7 割の奥にある
    const bands = reliefOf(b).faces.filter((f) => f.shade === 0.36 && f.points[0][2] > 100);
    expect(bands.map((f) => f.kind)).toEqual(['plain', 'plain', 'plain']);
    bands.forEach(({ points }, i) => {
      const z = 7.4 + 3.2 * i;
      const expected = [
        [LEFT, z, FRONT - 0.35],
        [RIGHT, z, FRONT - 0.35],
        [RIGHT, z + 0.3, FRONT - 0.35],
        [LEFT, z + 0.3, FRONT - 0.35],
      ];
      points.forEach((p, k) => p.forEach((v, axis) => expect(v).toBeCloseTo(expected[k][axis], 6)));
    });
  });

  it('打ち放しは、階ごとに腰壁と、約 2.8m おきの柱を両端まで並べる', () => {
    const spans = frontSpans(building('concrete'), (f) => f.kind === 'concrete');
    expect(spans.slice(0, 6)).toEqual([
      [0, 12, 7.4, 8.35, undefined],
      ...Array.from({ length: 5 }, (_, i) => [2.875 * i, 2.875 * i + 0.5, 8.35, 10.6, undefined]),
    ]);
    expect(spans).toHaveLength(18);
  });

  it('下げた範囲の端は柄に合う色でふさぎ、バルコニー以外は上もふさぐ', () => {
    const ends = (['louver', 'signs', 'concrete'] as const).map((pattern) =>
      reliefOf(building(pattern))
        .faces.filter((f) => f.shade === 0.62)
        .map((f) => f.kind),
    );
    expect(ends.map((kinds) => [...new Set(kinds)])).toEqual([['plain'], ['plain'], ['concrete']]);
    const tops = (['louver', 'signs', 'concrete', 'balcony'] as const).map(
      (pattern) =>
        reliefOf(building(pattern)).faces.filter((f) => f.shade === 0.7 && f.points.every((p) => p[1] === 17)).length,
    );
    expect(tops).toEqual([2, 1, 2, 0]);
  });
});
