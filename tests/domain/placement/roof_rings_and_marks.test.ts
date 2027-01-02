import { describe, expect, it } from 'vitest';
import { glassGlareFacing, glassGlareWindowBands, planGlassGlare } from '../../../src/domain/placement/glassGlare';
import type {
  ProceduralBuildingDescriptor,
  ProceduralBuildingLayer,
} from '../../../src/domain/placement/proceduralStructures';
import {
  buildFootprintRing,
  buildingFloors,
  resolveLayerParts,
  resolvePartRing,
  roofTopRings,
  roofTopZ,
} from '../../../src/domain/placement/roofRings';
import { helipadLetterPolygons, helipadRingQuads } from '../../../src/domain/placement/rooftopMarks';

/**
 * 建物の 1 層
 * @param extra 上書きする項目
 * @returns 層
 */
function layerOf(extra: Partial<ProceduralBuildingLayer> = {}): ProceduralBuildingLayer {
  return { role: 'mid', moduleId: 'mid_office', zBottom: 5, height: 10, repeatY: 3, insetMeters: 0, ...extra };
}

/**
 * 中心 (10, 20)・幅 8・奥行 6 のオフィスビル
 * @param extra 上書きする項目
 * @returns 建物
 */
function office(extra: Partial<ProceduralBuildingDescriptor> = {}): ProceduralBuildingDescriptor {
  return {
    kind: 'office_building',
    footprintShape: 'box',
    cx: 0,
    cy: 0,
    bx: 0,
    by: 0,
    x: 10,
    y: 20,
    w: 8,
    d: 6,
    baseZ: 5,
    facingRad: 0,
    colorHex: 0,
    roofShape: 'flat_parapet',
    roofHeight: 0.4,
    roofColorHex: 0,
    layers: [layerOf()],
    collisionParts: [{ x: 10, y: 20, w: 8, d: 6 }],
    ...extra,
  };
}

describe('層と屋上の外形', () => {
  const RECT = [
    [6, 23],
    [14, 23],
    [14, 17],
    [6, 17],
  ];

  it('箱形は 4 隅、角を落とした形は 8 角になる', () => {
    expect(buildFootprintRing(10, 20, 8, 6, 'box')).toEqual(RECT);
    expect(buildFootprintRing(10, 20, 8, 6, 'rounded_barrel')).toHaveLength(8);
  });

  it('層の矩形は、独自の箱・テトリス形の各部・全体の順に選ぶ', () => {
    const parts = [
      { x: 1, y: 2, w: 3, d: 4 },
      { x: 5, y: 6, w: 7, d: 8 },
    ];
    const customBox = { x: 9, y: 9, w: 9, d: 9 };
    const tetromino = office({ footprintShape: 'tetromino_l', collisionParts: parts });
    expect(resolveLayerParts(tetromino, layerOf({ customBox }))).toEqual([customBox]);
    expect(resolveLayerParts(tetromino, layerOf())).toEqual(parts);
    const whole = [{ x: 10, y: 20, w: 8, d: 6 }];
    expect(resolveLayerParts({ ...tetromino, collisionParts: [] }, layerOf())).toEqual(whole);
    expect(resolveLayerParts(office({ collisionParts: parts }), layerOf())).toEqual(whole);
  });

  it('引っ込みの分だけ両側を狭め、1.2m 四方より小さくしない', () => {
    const part = { x: 10, y: 20, w: 8, d: 6 };
    expect(resolvePartRing(office(), layerOf({ insetMeters: 1 }), part)).toEqual([
      [7, 22],
      [13, 22],
      [13, 18],
      [7, 18],
    ]);
    expect(resolvePartRing(office(), layerOf({ insetMeters: 5 }), part)).toEqual([
      [9.4, 20.6],
      [10.6, 20.6],
      [10.6, 19.4],
      [9.4, 19.4],
    ]);
  });

  it('敷地の多角形があればそれを使い、独自の箱は多角形・丸い形より優先する', () => {
    const triangle: Array<[number, number]> = [
      [0, 0],
      [6, 0],
      [0, 6],
    ];
    const part = { x: 10, y: 20, w: 8, d: 6 };
    const b = office({ footprintPolygon: triangle, footprintShape: 'rounded_barrel' });
    expect(resolvePartRing(b, layerOf(), part)).toEqual(triangle);
    expect(resolvePartRing({ ...b, footprintPolygon: triangle.slice(1) }, layerOf(), part)).toHaveLength(8);
    expect(resolvePartRing(b, layerOf({ customBox: part }), part)).toEqual(RECT);
  });

  it('屋上は最後の層の上に取り、層が無ければ地面とする', () => {
    const b = office({ layers: [layerOf({ height: 50 }), layerOf({ zBottom: 15, height: 2, insetMeters: 1 })] });
    expect(roofTopZ(b)).toBe(17);
    expect(roofTopRings(b)).toEqual([resolvePartRing(office(), layerOf({ insetMeters: 1 }), b.collisionParts[0])]);
    expect(roofTopZ(office({ layers: [] }))).toBe(5);
    expect(roofTopRings(office({ layers: [] }))).toEqual([]);
  });

  it('階数は、1 階・低層・中層の繰り返しだけを数える', () => {
    const roles = ['foundation', 'ground', 'lower', 'mid', 'crown'] as const;
    const layers = roles.map((role, i) => layerOf({ role: role as ProceduralBuildingLayer['role'], repeatY: 10 ** i }));
    expect(buildingFloors(office({ layers }))).toBe(1110);
  });
});

describe('窓の照り返しの細かい規則', () => {
  it('窓の帯は、地面から測った階ごとの高さの 25〜85% に付ける', () => {
    const layers = [
      layerOf({ role: 'mid', zBottom: 9, height: 8, repeatY: 2 }),
      layerOf({ role: 'ground', zBottom: 5, height: 4, repeatY: 0 }),
      layerOf({ role: 'crown', zBottom: 17, height: 4, repeatY: 1 }),
    ];
    const bands = glassGlareWindowBands(office({ layers })).flat();
    [1, 3.4, 5, 7.4, 9, 11.4].forEach((z, i) => expect(bands[i]).toBeCloseTo(z, 9));
    expect(bands).toHaveLength(6);
    expect(planGlassGlare(office({ layers: layers.slice(2) }))).toEqual([]);
  });

  it('壁の角から 30cm 内側に付け、2m 未満の壁には付けない', () => {
    const b = office({ layers: [layerOf({ repeatY: 1 })] });
    const quads = planGlassGlare(b);
    const north = quads.find((q) => q.normal[1] < -0.5);
    expect(quads).toHaveLength(4);
    expect(north?.wall.flat().sort((p, q) => p - q)).toEqual([6.3, 13.7, 17, 17]);
    const shallow = [{ x: 10, y: 20, w: 8, d: 1.9 }];
    expect(planGlassGlare({ ...b, d: 1.9, collisionParts: shallow })).toHaveLength(2);
    expect(planGlassGlare({ ...b, d: 2, collisionParts: [{ ...shallow[0], d: 2 }] })).toHaveLength(4);
  });

  it('壁が太陽に向くほど強く光り、内積 0.35 でちょうど半分になる', () => {
    expect(glassGlareFacing([1, 0], { dirX: -0.35, dirY: 0.9, lengthPerMeter: 1 })).toBeCloseTo(0.5, 9);
    expect(glassGlareFacing([0, 1], { dirX: 0.9, dirY: -0.35, lengthPerMeter: 1 })).toBeCloseTo(0.5, 9);
  });
});

describe('屋上のヘリポートの印', () => {
  it('輪は、一辺の 36% から 32.5% の太さの 16 枚の四角形でつなぐ', () => {
    const quads = helipadRingQuads(5, 7, 100);
    expect(quads).toHaveLength(16);
    quads.forEach((quad, i) => {
      const radii = quad.map(([x, y]) => Math.hypot(x - 5, y - 7));
      [36, 36, 32.5, 32.5].forEach((r, k) => expect(radii[k]).toBeCloseTo(r, 9));
      const next = quads[(i + 1) % 16];
      expect(quad[1][0]).toBeCloseTo(next[0][0], 9);
      expect(quad[1][1]).toBeCloseTo(next[0][1], 9);
      expect(quad[2][1]).toBeCloseTo(next[3][1], 9);
    });
    expect(quads[0][0]).toEqual([41, 7]);
    expect(quads[4][0][1]).toBeCloseTo(43, 9);
  });

  it('文字は、一辺の 40% の高さで中央に置く', () => {
    for (const [mark, count] of [['H', 3] as const, ['R', 5] as const]) {
      const polygons = helipadLetterPolygons(mark, 5, 7, 100);
      const xs = polygons.flat().map(([x]) => x);
      const ys = polygons.flat().map(([, y]) => y);
      expect(polygons).toHaveLength(count);
      expect([Math.min(...xs), Math.max(...xs)]).toEqual([expect.closeTo(-7, 9), expect.closeTo(17, 9)]);
      expect([Math.min(...ys), Math.max(...ys)]).toEqual([expect.closeTo(-13, 9), expect.closeTo(27, 9)]);
    }
    // H の横棒は、上から 43.5〜56.5% の高さで 2 本の縦棒をつなぐ
    const bar = helipadLetterPolygons('H', 0, 0, 100)[2];
    const expected = [-6.8, -2.6, 6.8, 2.6];
    const box = [bar.map((p) => p[0]), bar.map((p) => p[1])];
    const actual = [Math.min(...box[0]), Math.min(...box[1]), Math.max(...box[0]), Math.max(...box[1])];
    actual.forEach((v, i) => expect(v).toBeCloseTo(expected[i], 9));
  });
});
