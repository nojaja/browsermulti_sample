import { describe, expect, it } from 'vitest';
import {
  boxCap,
  boxFaces,
  type Edge,
  flat,
  pointAt,
  type ReliefStrip,
  recessWalls,
  upright,
  type Vec2,
} from '../../../src/map/buildings/WallRelief';

const SOUTH = Math.PI / 2;

/**
 * 原点から広がる長方形の外周
 * @param w 幅
 * @param d 奥行
 * @returns 外周
 */
function rect(w: number, d: number): Vec2[] {
  return [
    [0, 0],
    [w, 0],
    [w, d],
    [0, d],
  ];
}

/**
 * 点の並びの範囲
 * @param ring 外周
 * @returns [最小 X, 最大 X, 最小 Y, 最大 Y]（1mm 単位に丸める）
 */
function extent(ring: readonly Vec2[]): number[] {
  const [xs, ys] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map((v) => Math.round(v * 1000) / 1000);
}

/**
 * 空いた範囲の要点
 * @param strip 空いた範囲
 * @returns 範囲・正面の辺の長さ・端の辺の向き
 */
function digest(strip: ReliefStrip) {
  return {
    ring: extent(strip.ring),
    fronts: strip.fronts.map((e) => e.length),
    ends: strip.ends.map((e) => Math.round(e.normal[0])).sort((p, q) => p - q),
  };
}

describe('recessWalls: 正面と背面の壁を下げる', () => {
  it('正面と背面を指定の深さだけ下げ、空いた範囲の正面と両端を分けて返す', () => {
    const ring = rect(12, 10);
    const { wallRing, strips } = recessWalls(ring, SOUTH, 1);
    expect(extent(wallRing)).toEqual([0, 12, 1, 9]);
    expect(strips.map((s) => s.depth)).toEqual([1, 1]);
    expect(strips.map(digest)).toEqual([
      { ring: [0, 12, 0, 1], fronts: [12], ends: [-1, 1] },
      { ring: [0, 12, 9, 10], fronts: [12], ends: [-1, 1] },
    ]);
    expect(strips.map((s) => s.normal[1])).toEqual([-1, 1]);
    expect(ring).toEqual(rect(12, 10));
  });

  it('原点から離れた建物でも、正面と端の辺の長さは変わらない', () => {
    const ring = rect(12, 10).map(([x, y]): Vec2 => [x + 100, y + 200]);
    const [front] = recessWalls(ring, SOUTH, 1).strips;
    expect([...front.fronts, ...front.ends].map((e) => e.length)).toEqual([12, 1, 1]);
  });

  it('外周の並び順が逆でも同じ範囲を下げる', () => {
    const { wallRing, strips } = recessWalls(rect(12, 10).reverse(), SOUTH, 1);
    expect(extent(wallRing)).toEqual([0, 12, 1, 9]);
    expect(strips.map((s) => extent(s.ring)).sort((p, q) => p[2] - q[2])).toEqual([
      [0, 12, 0, 1],
      [0, 12, 9, 10],
    ]);
  });

  it('背面を下げない指定では正面だけを下げる', () => {
    const { wallRing, strips } = recessWalls(rect(12, 10), SOUTH, 1, true);
    expect(extent(wallRing)).toEqual([0, 12, 0, 9]);
    expect(strips.map((s) => extent(s.ring))).toEqual([[0, 12, 9, 10]]);
  });

  it('下げる深さは建物の奥行の 18% までにする', () => {
    const { wallRing, strips } = recessWalls(rect(12, 5), SOUTH, 3);
    for (const { depth } of strips) expect(depth).toBeCloseTo(0.9, 9);
    expect(extent(wallRing)).toEqual([0, 12, 0.9, 4.1]);
  });

  it.each([
    [2.4, 2],
    [2.3, 0],
  ])('幅 %f m の壁で下げる面は %i つ（2.4m 未満は下げない）', (width, count) => {
    expect(recessWalls(rect(width, 10), SOUTH, 1).strips).toHaveLength(count);
  });

  it('斜め 45 度を向いた建物は、正面とみなす 4 面をすべて下げ、角の隣の範囲とは端を共有しない', () => {
    const { wallRing, strips } = recessWalls(rect(10, 10), Math.PI / 4, 1);
    expect(extent(wallRing)).toEqual([1, 9, 1, 9]);
    expect(strips.map((s) => [s.fronts.length, s.ends.length])).toEqual([
      [1, 2],
      [1, 1],
      [1, 1],
      [1, 0],
    ]);
  });
});

describe('面と箱の座標', () => {
  /** (10, 20) から X の正の向きへ 4m、外向きは Y の正 */
  const edge: Edge = { a: [10, 20], b: [14, 20], normal: [0, 1], length: 4 };
  /** 縦横の両方に傾いた辺 */
  const slanted: Edge = { a: [0, 0], b: [3, 4], normal: [0.8, -0.6], length: 5 };
  const range = { from: 1, to: 3, zBottom: 5, zTop: 7, near: 0.5, far: 1.5 };

  it('辺の上の点を内側へ移す', () => {
    expect(pointAt(edge, 1, 0.5)).toEqual([11, 19.5]);
    const [x, y] = pointAt(slanted, 2.5, 2);
    expect(x).toBeCloseTo(-0.1, 9);
    expect(y).toBeCloseTo(3.2, 9);
  });

  it('縦の面は下の 2 点から上の 2 点へ回り、明るさを省くと 1 になる', () => {
    expect(upright([1, 2], [3, 4], 5, 6, 'rail')).toEqual({
      points: [
        [1, 5, 2],
        [3, 5, 4],
        [3, 6, 4],
        [1, 6, 2],
      ],
      kind: 'rail',
      shade: 1,
    });
  });

  it('水平な面は外周を高さ z に置いた単色になる', () => {
    const points = [
      [0, 3, 0],
      [2, 3, 0],
      [2, 3, 1],
      [0, 3, 1],
    ];
    expect(flat(rect(2, 1), 3, 0.4)).toEqual({ points, kind: 'plain', shade: 0.4 });
  });

  it('箱の手前は指定の塗り方、両側は単色で奥まで続く', () => {
    const faces = boxFaces(edge, range, { kind: 'sign', shade: 0.9, seed: 7 }, 0.6);
    expect(faces.map(({ kind, shade, seed }) => [kind, shade, seed])).toEqual([
      ['sign', 0.9, 7],
      ['plain', 0.6, undefined],
      ['plain', 0.6, undefined],
    ]);
    expect(faces.map((f) => [f.points[0], f.points[2]])).toEqual([
      [
        [11, 5, 19.5],
        [13, 7, 19.5],
      ],
      [
        [11, 5, 18.5],
        [11, 7, 19.5],
      ],
      [
        [13, 5, 19.5],
        [13, 7, 18.5],
      ],
    ]);
  });

  it('箱のふたは手前から奥までの 4 隅を結ぶ', () => {
    expect(boxCap(edge, range, 7, 0.8)).toEqual({
      points: [
        [11, 7, 19.5],
        [13, 7, 19.5],
        [13, 7, 18.5],
        [11, 7, 18.5],
      ],
      kind: 'plain',
      shade: 0.8,
    });
  });
});
