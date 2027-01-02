import { describe, expect, it } from 'vitest';
import type { ProceduralBuildingDescriptor } from '../../../src/domain/placement/proceduralStructures';
import { straighten, turnPoint, turnShadows, turnTriangles } from '../../../src/domain/placement/rooftopRotation';

/** (10, 20) を中心に、+X を +Y へ向ける 90 度の回転 */
const QUARTER = { x: 10, y: 20, angle: Math.PI / 2 };

/**
 * 数の列を小数 6 桁に丸める（-0 は 0 にする）
 * @param values 数の列
 * @returns 丸めた列
 */
function round(values: readonly number[]): number[] {
  return values.map((v) => Math.round(v * 1e6) / 1e6 + 0);
}

/**
 * 影を 1 つ作る
 * @returns 影
 */
function shadowFixture(): { poly: Array<[number, number]>; clip: { cx: number; cy: number; ux: number; uy: number } } {
  return { poly: [[13, 24]], clip: { cx: 12, cy: 21, ux: 1, uy: 0 } };
}

describe('点の回転', () => {
  it('中心のまわりに回し、-1 を渡すと元へ戻る', () => {
    const turned = turnPoint(QUARTER, [13, 24]);
    expect(round(turned)).toEqual([6, 23]);
    expect(round(turnPoint(QUARTER, turned, -1))).toEqual([13, 24]);
  });

  it('回転が無ければ、同じ位置の新しい点を返す', () => {
    const point: [number, number] = [3, 4];
    const same = turnPoint(undefined, point);
    expect(same).toEqual([3, 4]);
    expect(same).not.toBe(point);
  });
});

describe('建物の向きを戻す', () => {
  const building = {
    x: 10,
    y: 20,
    facingRad: 2,
    rotationRad: Math.PI / 2,
    footprintPolygon: [
      [6, 23],
      [10, 20],
    ],
  } as unknown as ProceduralBuildingDescriptor;

  it('外形と正面の向きを回転の分だけ戻し、元の建物は変えない', () => {
    const { b, turn } = straighten(building);
    expect(turn).toEqual({ x: 10, y: 20, angle: Math.PI / 2 });
    expect(b.facingRad).toBeCloseTo(2 - Math.PI / 2, 12);
    expect(b.footprintPolygon?.map((p) => round(p))).toEqual([
      [13, 24],
      [10, 20],
    ]);
    expect(building.facingRad).toBe(2);
    expect(building.footprintPolygon?.[0]).toEqual([6, 23]);
  });

  it.each([
    ['回していない', { rotationRad: undefined }],
    ['角度が 0 の', { rotationRad: 0 }],
    ['外形の多角形が無い', { footprintPolygon: undefined }],
  ])('%s建物は、そのまま返して回転を付けない', (_label, patch) => {
    const plain = { ...building, ...patch };
    const result = straighten(plain);
    expect(result.b).toBe(plain);
    expect(result.turn).toBeUndefined();
  });
});

describe('三角形の出力の回転', () => {
  it('指定した位置から後ろの頂点だけを、高さを変えずに回す', () => {
    const out = { positions: [13, 7, 24, 13, 8, 24, 10, 9, 20] };
    turnTriangles(QUARTER, out, 3);
    expect(round(out.positions)).toEqual([13, 7, 24, 6, 8, 23, 10, 9, 20]);
  });

  it('回した三角形の模様にだけ、同じ角度を渡す', () => {
    const out = { positions: [], details: [{ first: 0 }, { first: 1 }, { first: 2 }] };
    turnTriangles(QUARTER, out, 9);
    expect(out.details).toEqual([{ first: 0 }, { first: 1, angle: Math.PI / 2 }, { first: 2, angle: Math.PI / 2 }]);
  });

  it('回転が無ければ何も変えない', () => {
    const out = { positions: [13, 7, 24], details: [{ first: 0 }] };
    turnTriangles(undefined, out, 0);
    expect(out).toEqual({ positions: [13, 7, 24], details: [{ first: 0 }] });
  });
});

describe('影の回転', () => {
  it('指定した番号から後ろの影の外形・矩形の中心・矩形の向きを回す', () => {
    const shadows = [shadowFixture(), shadowFixture()];
    turnShadows(QUARTER, shadows, 1);
    expect(shadows[0]).toEqual(shadowFixture());
    const [, { poly, clip }] = shadows;
    expect(round(poly[0])).toEqual([6, 23]);
    expect(round([clip.cx, clip.cy, clip.ux, clip.uy])).toEqual([9, 22, 0, 1]);
  });

  it('ほかの影と共有している矩形そのものは書き換えない', () => {
    const [shadow] = [shadowFixture()];
    const { clip } = shadow;
    turnShadows(QUARTER, [shadow], 0);
    expect(shadow.clip).not.toBe(clip);
    expect(clip).toEqual(shadowFixture().clip);
  });

  it('回転が無ければ何も変えない', () => {
    const shadows = [shadowFixture()];
    turnShadows(undefined, shadows, 0);
    expect(shadows).toEqual([shadowFixture()]);
  });
});
