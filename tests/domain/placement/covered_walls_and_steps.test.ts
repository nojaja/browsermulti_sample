import { describe, expect, it } from 'vitest';
import { buildRoundedBarrelPolygon } from '../../../src/domain/placement/structures/BuildingFootprint';
import { buildingSteps, stepOutline } from '../../../src/domain/placement/structures/buildingSteps';
import { frontness, hidesGlass, isSignWall } from '../../../src/domain/placement/structures/coveredWalls';
import { insetPolygonRingUniform } from '../../../src/domain/placement/structures/PolygonOps';
import type { ProceduralBuildingLayer, WallPattern } from '../../../src/domain/placement/structures/StructureTypes';

type Direction = readonly [number, number];

/** 正面（南）・背面・側面と、正面から約 43 度・約 45.6 度ずれた向き */
const FRONT: Direction = [0, 1];
const BACK: Direction = [0, -1];
const SIDE: Direction = [1, 0];
const [NEAR, OFF] = [0.73, 0.7].map((c): Direction => [Math.sqrt(1 - c * c), c]);

/**
 * 南向きの建物
 * @param patterns 層ごとの壁の柄
 * @returns 建物
 */
function facingSouth(...patterns: Array<WallPattern | undefined>): Parameters<typeof hidesGlass>[0] {
  const layers = patterns.map((wallPattern) => ({ wallPattern }) as ProceduralBuildingLayer);
  return { facingRad: Math.PI / 2, layers };
}

describe('窓が隠れる壁', () => {
  it('正面からの向きの近さは、正面 1・背面 -1・側面 0', () => {
    const values = [FRONT, BACK, SIDE].map(([x, y]) => frontness(Math.PI / 2, x, y));
    for (const [i, want] of [1, -1, 0].entries()) expect(values[i]).toBeCloseTo(want, 12);
    expect(frontness(0, 1, 0)).toBe(1);
  });

  it('看板の柄の層があれば、正面だけが看板の壁になり、窓が隠れる', () => {
    const b = facingSouth(undefined, 'signs');
    expect([FRONT, NEAR, OFF, SIDE, BACK].map((d) => isSignWall(b, ...d))).toEqual([true, true, false, false, false]);
    expect([FRONT, BACK].map((d) => hidesGlass(b, ...d))).toEqual([true, false]);
    expect(isSignWall(facingSouth('louver', undefined), ...FRONT)).toBe(false);
  });

  it('縦ルーバーの層があれば、正面と背面の窓が隠れる', () => {
    const b = facingSouth(undefined, 'louver');
    expect([FRONT, NEAR, OFF, SIDE, BACK].map((d) => hidesGlass(b, ...d))).toEqual([true, true, false, false, true]);
    expect([FRONT, SIDE, BACK].map((d) => hidesGlass(facingSouth(undefined), ...d))).toEqual([false, false, false]);
  });

  it('隣の棟に隠れて窓のない側面も、窓が隠れる', () => {
    const b = { ...facingSouth(undefined), blindSides: [SIDE] as Array<[number, number]> };
    expect([SIDE, [-1, 0] as const, FRONT].map((d) => hidesGlass(b, ...d))).toEqual([true, false, false]);
  });
});

describe('上階が後退する建物の段', () => {
  it('後退量が同じ層をまとめ、変わるところで段を分ける', () => {
    expect(
      buildingSteps([
        { zBottom: 0, height: 4 },
        { zBottom: 4, height: 10, setbackMeters: 0 },
        { zBottom: 5, height: 2, setbackMeters: 0 },
        { zBottom: 14, height: 6, setbackMeters: 2 },
        { zBottom: 20, height: 3, setbackMeters: 0 },
      ]),
    ).toEqual([
      { setback: 0, zBottom: 0, zTop: 14 },
      { setback: 2, zBottom: 14, zTop: 20 },
      { setback: 0, zBottom: 20, zTop: 23 },
    ]);
    expect(buildingSteps([])).toEqual([]);
  });

  const part = { x: 50, y: 40, w: 20, d: 12 };
  const box = { ...part, footprintShape: 'box', collisionParts: [part, { x: 70, y: 40, w: 10, d: 8 }] };

  it('長方形の建物は、部分ごとに四方から縮める', () => {
    const expected = {
      parts: [
        { x: 50, y: 40, w: 17, d: 9 },
        { x: 70, y: 40, w: 7, d: 5 },
      ],
    };
    expect(stepOutline(box, 1.5)).toEqual(expected);
    // 2 点では多角形にならない
    const line = [
      [0, 0],
      [9, 0],
    ] as const;
    expect(stepOutline({ ...box, footprintPolygon: line }, 1.5)).toEqual(expected);
  });

  it('角の丸い建物は縮めた大きさで作り直し、多角形の建物は多角形のまま縮める', () => {
    expect(stepOutline({ ...box, footprintShape: 'rounded_barrel' }, 1.5)).toEqual({
      polygon: buildRoundedBarrelPolygon(50, 40, 17, 9),
    });
    const triangle = [
      [0, 0],
      [30, 0],
      [0, 40],
    ] as const;
    const ring = triangle.map(([x, y]): [number, number] => [x, y]);
    expect(stepOutline({ ...box, footprintShape: 'rounded_barrel', footprintPolygon: triangle }, 2)).toEqual({
      polygon: insetPolygonRingUniform(ring, 2),
    });
  });
});
