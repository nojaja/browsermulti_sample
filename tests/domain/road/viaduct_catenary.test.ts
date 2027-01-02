import { describe, expect, it } from 'vitest';
import {
  buildViaductCatenaryVertices,
  CATENARY_POLE_HEIGHT,
  CATENARY_PORTAL_INTERVAL,
} from '../../../src/domain/road/viaductCatenary';
import type { ViaductDeckOutline } from '../../../src/domain/road/viaductStructure';

type P3 = [number, number, number];

/** 架線 2 本分の頂点の値の数（1 本 = 4 面 × 三角形 2 枚 × 9） */
const WIRES = 4 * 2 * 9 * 2;

/**
 * 線路の床版
 * @param left 左の縁
 * @param right 右の縁
 * @returns 床版
 */
const rail = (left: P3[], right: P3[]) => ({ left, right, rail: true }) as unknown as ViaductDeckOutline;

/**
 * 東向き・幅 10m（y = 10 が左、y = 0 が右）の床版
 * @param xs 点の X
 * @param z 標高
 * @returns 床版
 */
const straight = (xs: number[], z = 8) =>
  rail(
    xs.map((x): P3 => [x, 10, z]),
    xs.map((x): P3 => [x, 0, z]),
  );

/**
 * 頂点の範囲
 * @param v 頂点（x, 標高, y）の並び
 * @returns X・標高・Y の [最小, 最大]
 */
function bounds(v: Iterable<number>): number[][] {
  const list = [...v];
  return [0, 1, 2].map((k) => {
    const values = list.filter((_, i) => i % 3 === k);
    return [Math.min(...values), Math.max(...values)].map((n) => Math.round(n * 1e4) / 1e4 + 0);
  });
}

/**
 * 支柱の位置（架線柱の上端の高さに頂点がある所）の X
 * @param v 頂点
 * @param top 上端の標高
 * @returns 重複の無い、支柱の中心の X
 */
function poleXs(v: Float32Array, top: number): number[] {
  const xs = new Set<number>();
  for (let i = 0; i < v.length; i += 3) {
    // 支柱の側面は中心から 0.2m（梁は 0.18m）
    if (Math.abs(v[i + 1] - top) < 1e-3) xs.add(Math.round((v[i] + 0.2) * 100) / 100);
  }
  return [...xs].filter((x) => xs.has(Math.round((x + 0.4) * 100) / 100)).sort((a, b) => a - b);
}

describe('高架の架線', () => {
  it('短い床版には、中央から幅の 22% ずつ離れた 2 本の架線だけを張る', () => {
    const v = buildViaductCatenaryVertices([straight([0, 11])]);
    expect(v).toHaveLength(WIRES);
    // 床版の 5.4m 上、幅 16cm・厚み 8cm
    expect(bounds(v.slice(0, WIRES / 2))).toEqual([
      [0, 11],
      [13.4, 13.48],
      [7.12, 7.28],
    ]);
    expect(bounds(v.slice(WIRES / 2))).toEqual([
      [0, 11],
      [13.4, 13.48],
      [2.72, 2.88],
    ]);
  });

  it('架線は 4 面が閉じた帯で、面の向きがそろっている', () => {
    const wire = [...buildViaductCatenaryVertices([straight([0, 11])]).slice(0, WIRES / 2)];
    const center = [5.5, 13.44, 7.2];
    let area = 0;
    for (let i = 0; i < wire.length; i += 9) {
      const [a, b, c] = [0, 3, 6].map((k) => wire.slice(i + k, i + k + 3));
      const u = b.map((n, k) => n - a[k]);
      const w = c.map((n, k) => n - a[k]);
      const normal = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const mid = a.map((n, k) => (n + b[k] + c[k]) / 3 - center[k]);
      area += Math.hypot(...normal) / 2;
      expect(Math.sign(normal[0] * mid[0] + normal[1] * mid[1] + normal[2] * mid[2])).toBe(1);
    }
    // 上下 0.16m × 2 と左右 0.08m × 2 の 11m 分
    expect(area).toBeCloseTo((0.32 + 0.16) * 11, 4);
  });

  it('斜めの床版でも、架線は中央から幅の 22% の所を床版に沿って通る', () => {
    // 進行方向は (0.6, 0.8)、左は (-0.8, 0.6)。中央は (0, 0) → (6, 8)、幅 10m
    const deck = rail(
      [
        [-4, 3, 0],
        [2, 11, 0],
      ],
      [
        [4, -3, 0],
        [10, 5, 0],
      ],
    );
    const v = Array.from(buildViaductCatenaryVertices([deck]));
    /**
     * 架線 1 本の角の、上から見た位置（重複なし）
     * @param wire 架線の番号
     * @returns [x, y] の一覧
     */
    const corners = (wire: number) => {
      const values = v.slice((wire * WIRES) / 2, ((wire + 1) * WIRES) / 2);
      const points = values.flatMap((x, i) => (i % 3 === 0 ? [`${x.toFixed(3)},${values[i + 2].toFixed(3)}`] : []));
      return [...new Set(points)].sort();
    };
    // 中央から左右へ 2.2m、その前後に半幅 0.08m
    expect(corners(0)).toEqual(['-1.696,1.272', '-1.824,1.368', '4.176,9.368', '4.304,9.272']);
    expect(corners(1)).toEqual(['1.696,-1.272', '1.824,-1.368', '7.696,6.728', '7.824,6.632']);
  });

  it('同じ点が続く床版でも、支柱の位置は変わらない', () => {
    const top = 8 + CATENARY_POLE_HEIGHT;
    expect(poleXs(buildViaductCatenaryVertices([straight([0, 5, 5, 20, 20, 40])]), top)).toEqual([12, 36]);
  });

  it('坂では、架線も支柱も床版の高さに沿わせる', () => {
    const slope = rail(
      [
        [0, 10, 0],
        [24, 10, 12],
      ],
      [
        [0, 0, 2],
        [24, 0, 14],
      ],
    );
    const v = buildViaductCatenaryVertices([slope]);
    // 架線は左右の縁の高さの平均（1m → 13m）の 5.4m 上
    expect(bounds(v.slice(0, WIRES / 2))[1]).toEqual([6.4, 18.48]);
    // 支柱は 12m の所。足元は左 6m・右 8m
    const portal = v.slice(WIRES);
    expect(bounds(portal)).toEqual([
      [11.8, 12.2],
      [6, 14.2],
      [-0.2, 10.2],
    ]);
  });

  it('支柱は 24m ごとに置き、始点からは 12m の所に最初の 1 基を置く', () => {
    expect(CATENARY_PORTAL_INTERVAL).toBe(24);
    const top = 8 + CATENARY_POLE_HEIGHT;
    const want = [12, 36, 60, 84];
    expect(poleXs(buildViaductCatenaryVertices([straight([0, 100])]), top)).toEqual(want);
    // 点の刻み方が違っても、置く位置は変わらない
    expect(poleXs(buildViaductCatenaryVertices([straight([0, 7, 12, 12, 40, 61, 100])]), top)).toEqual(want);
    expect(poleXs(buildViaductCatenaryVertices([straight([0, 11.9])]), top)).toEqual([]);
    expect(poleXs(buildViaductCatenaryVertices([straight([0, 12])]), top)).toEqual([12]);
  });

  it('横梁は、左右の支柱の上端から 0.34m の厚みで渡す', () => {
    const v = buildViaductCatenaryVertices([straight([0, 12])]);
    const beam = v.slice(v.length - WIRES / 2);
    expect(bounds(beam)).toEqual([
      [11.82, 12.18],
      [13.86, 14.2],
      [0, 10],
    ]);
  });

  it('線路の床版にだけ張り、左右の縁の点の数が違えば短い方に合わせる', () => {
    const road = { ...straight([0, 50]), rail: false };
    expect(buildViaductCatenaryVertices([road])).toHaveLength(0);
    expect(buildViaductCatenaryVertices([road, straight([0, 11]), straight([20, 31])])).toHaveLength(WIRES * 2);
    const uneven = { ...straight([0, 5, 10]), right: straight([0, 5]).right };
    expect(buildViaductCatenaryVertices([uneven])).toHaveLength(WIRES);
    expect(buildViaductCatenaryVertices([straight([3])])).toHaveLength(0);
    // 幅の無い床版では、横梁を渡せない
    const thin = rail(
      [
        [0, 0, 0],
        [12, 0, 0],
      ],
      [
        [0, 0, 0],
        [12, 0, 0],
      ],
    );
    expect(bounds(buildViaductCatenaryVertices([thin]).slice(WIRES))[2]).toEqual([-0.2, 0.2]);
  });
});
