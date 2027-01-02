import { describe, expect, it } from 'vitest';
import type { ProceduralBuildingDescriptor } from '../../../src/domain/placement/proceduralStructures';
import {
  billboardSpan,
  emitRooftopItem,
  newRoofTriangles,
  rooftopItemTriangleCount,
} from '../../../src/domain/placement/rooftopEquipment';
import {
  AVIATION_LIGHT_MIN_HEIGHT,
  aviationLightPositions,
  clampToRoofClip,
  emitItemShadow,
  emitParapetShadows,
  emitParapets,
  PARAPET_HEIGHT,
  PARAPET_THICKNESS,
  type RoofTriangles,
  type RooftopShadow,
} from '../../../src/domain/placement/rooftopMesh';
import type { RooftopItem, RooftopPlan } from '../../../src/domain/placement/rooftopPlan';

/** 30×20m、標高 10m の屋上 */
const PLAN: RooftopPlan = {
  rings: [
    [
      [0, 0],
      [30, 0],
      [30, 20],
      [0, 20],
    ],
  ],
  z: 10,
  surface: 'sheet',
  surfaceColorHex: 0xc9cdcf,
  roofColorHex: 0x64748b,
  wallColorHex: 0x94a3b8,
  items: [],
};

/**
 * 設備
 * @param over 上書き
 * @returns 屋上の中央の設備
 */
const item = (over: Partial<RooftopItem>): RooftopItem => ({
  kind: 'cubicle',
  x: 15,
  y: 10,
  w: 4,
  d: 2,
  z: 10,
  h: 2,
  ring: 0,
  ...over,
});

/**
 * 決まった高さにある三角形の外接矩形を、つながった四角形ごとに返す
 * @param t 三角形
 * @param h 高さ
 * @returns [x0, y0, x1, y1] の列
 */
function rectsAt(t: RoofTriangles, h: number): number[][] {
  const rects: number[][] = [];
  for (let i = 0; i < t.positions.length; i += 18) {
    const quad = t.positions.slice(i, i + 18);
    if (!quad.every((v, k) => k % 3 !== 1 || Math.abs(v - h) < 1e-6)) continue;
    const xs = quad.filter((_, k) => k % 3 === 0);
    const ys = quad.filter((_, k) => k % 3 === 2);
    rects.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((v) => +v.toFixed(4)));
  }
  return rects;
}

/**
 * 設備 1 つの三角形
 * @param it 設備
 * @returns 三角形
 */
function emitted(it: RooftopItem): RoofTriangles {
  const out = newRoofTriangles();
  emitRooftopItem(it, PLAN, out);
  return out;
}

describe('屋上の設備の形', () => {
  it('キュービクルの換気口は、長い辺に沿って中央から 0.25m ずつ離れた 2 本', () => {
    expect(rectsAt(emitted(item({ w: 4, d: 2 })), 12.01)).toEqual([
      [13.2, 9.675, 16.8, 9.825],
      [13.2, 10.175, 16.8, 10.325],
    ]);
    expect(rectsAt(emitted(item({ w: 2, d: 4 })), 12.01)).toEqual([
      [14.675, 8.2, 14.825, 11.8],
      [15.175, 8.2, 15.325, 11.8],
    ]);
    // 正方形なら X 方向
    expect(rectsAt(emitted(item({ w: 2, d: 2 })), 12.01)[0]).toEqual([14.2, 9.675, 15.8, 9.825]);
  });

  it('見積もりの三角形数は、実際に描く数と一致する', () => {
    const items = [
      item({ kind: 'penthouse' }),
      item({ kind: 'penthouse', w: 10, d: 6, ventBank: true }),
      item({ kind: 'helipad', w: 12, d: 12, h: 0, mark: 'H' }),
      item({ kind: 'helipad', w: 12, d: 12, h: 0, mark: 'R' }),
      item({ kind: 'helipad', w: 12, d: 12, h: 0 }),
      item({ kind: 'mech_yard', w: 8, d: 6 }),
      item({ kind: 'green_roof' }),
      item({}),
    ];
    for (const it of items) expect(emitted(it).positions.length / 9).toBe(rooftopItemTriangleCount(it));
    // 文字の指定が無いヘリポートは R
    expect(emitted(items[4])).toEqual(emitted(items[3]));
  });

  it('向きの指定が無い広告塔は +Y を向く', () => {
    expect(billboardSpan({ w: 6, d: 2 })).toEqual({ facing: [0, 1], width: 6, depth: 2 });
    expect(billboardSpan({ w: 2, d: 6, facing: [1, 0] })).toEqual({ facing: [1, 0], width: 6, depth: 2 });
    const board = item({ kind: 'billboard', w: 6, d: 2, h: 6, colorHex: 0xff0000 });
    expect(emitted(board)).toEqual(emitted({ ...board, facing: [0, 1] }));
    expect(emitted(board)).not.toEqual(emitted({ ...board, facing: [0, -1] }));
  });

  it('塔屋の上の設備・緑化・ヘリポートは、屋上に影を落とさない', () => {
    const shadows: RooftopShadow[] = [];
    emitItemShadow(item({ z: 13.5 }), PLAN, shadows);
    emitItemShadow(item({ kind: 'green_roof' }), PLAN, shadows);
    emitItemShadow(item({ kind: 'helipad' }), PLAN, shadows);
    expect(shadows).toEqual([]);
    emitItemShadow(item({}), PLAN, shadows);
    expect(shadows).toHaveLength(1);
  });
});

describe('一部の壁だけに付けるパラペット', () => {
  it('指定した壁の上だけに、内側へ 0.3m の笠木を付け、影は描かない', () => {
    const plan: RooftopPlan = {
      ...PLAN,
      edges: [
        { from: [0, 0], to: [30, 0], normal: [0, -1] },
        { from: [30, 20], to: [30, 5], normal: [1, 0] },
      ],
    };
    const out = newRoofTriangles();
    emitParapets(plan, out);
    expect(rectsAt(out, PLAN.z + PARAPET_HEIGHT)).toEqual([
      [0, 0, 30, PARAPET_THICKNESS],
      [30 - PARAPET_THICKNESS, 5, 30, 20],
    ]);
    expect(out.positions).toHaveLength(2 * 18);
    expect(out.details).toHaveLength(2);
    const shadows: RooftopShadow[] = [];
    emitParapetShadows(plan, shadows);
    expect(shadows).toEqual([]);
  });
});

describe('斜めの屋上への収め方', () => {
  it('屋上の向きに沿って測り、はみ出した分だけ縁へ戻す', () => {
    const [ux, uy] = [0.8, 0.6];
    const clip = { cx: 50, cy: 40, hx: 10, hy: 4, ux, uy };
    /**
     * 屋上の向きに沿った座標をワールド座標にする
     * @param u 長手
     * @param v 短手
     * @returns ワールド座標
     */
    const at = (u: number, v: number): [number, number] => [50 + u * ux - v * uy, 40 + u * uy + v * ux];
    for (const [u, v, cu, cv] of [
      [3, -2, 3, -2],
      [15, 1, 10, 1],
      [-12, 9, -10, 4],
      [2, -7, 2, -4],
    ]) {
      const [x, y] = clampToRoofClip(...at(u, v), clip);
      const [ex, ey] = at(cu, cv);
      expect([x, y]).toEqual([expect.closeTo(ex, 9), expect.closeTo(ey, 9)]);
    }
  });
});

describe('航空障害灯の位置', () => {
  /**
   * 箱の建物
   * @param height 屋上までの高さ
   * @param over 上書き
   * @returns 建物記述子
   */
  const tower = (height: number, over: Partial<ProceduralBuildingDescriptor> = {}): ProceduralBuildingDescriptor => ({
    kind: 'office_building',
    footprintShape: 'box',
    cx: 0,
    cy: 0,
    bx: 0,
    by: 0,
    x: 100,
    y: 60,
    w: 30,
    d: 20,
    baseZ: 5,
    facingRad: 0,
    colorHex: 0x94a3b8,
    roofShape: 'flat_parapet',
    roofHeight: 0.4,
    roofColorHex: 0x64748b,
    layers: [{ role: 'mid', moduleId: 'mid_office', zBottom: 5, height, repeatY: 1, insetMeters: 0 }],
    collisionParts: [{ x: 100, y: 60, w: 30, d: 20 }],
    ...over,
  });

  it('屋上の 4 隅に 1 つずつ、左上・右上・左下・右下の順に置く', () => {
    const top = 5 + 40;
    const corners = aviationLightPositions(tower(40)).map(([x, h, y]) => [
      Math.round(x),
      +(h - top).toFixed(3),
      Math.round(y),
    ]);
    expect(corners).toEqual([
      [85, 0.3, 50],
      [115, 0.3, 50],
      [85, 0.3, 70],
      [115, 0.3, 70],
    ]);
  });

  it('地面からの高さがちょうど 35m なら付け、少しでも低ければ付けない', () => {
    expect(aviationLightPositions(tower(AVIATION_LIGHT_MIN_HEIGHT))).toHaveLength(4);
    expect(aviationLightPositions(tower(AVIATION_LIGHT_MIN_HEIGHT - 0.1))).toEqual([]);
  });

  it('低い建物でも、ヘリポートがあればその 4 隅にも付ける', () => {
    const pad = item({ kind: 'helipad', x: 100, y: 60, w: 12, d: 8, z: 15 });
    const lights = aviationLightPositions(tower(10), { ...PLAN, items: [item({}), pad] });
    expect(lights).toHaveLength(8);
    expect(lights.slice(4)).toEqual([
      [94, 15.3, 56],
      [106, 15.3, 56],
      [94, 15.3, 64],
      [106, 15.3, 64],
    ]);
  });
});
