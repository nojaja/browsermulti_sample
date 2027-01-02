import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { ViaductDeckOutline } from '../../../src/domain/road/viaductStructure';
import { buildRailTrim, sleeperColors, sleeperMaterial, viaductFinish } from '../../../src/map/roads/RailFinish';

/** 鋼板 1 枚（6 頂点）の範囲 */
interface PlateBox {
  color: number;
  along: [number, number];
  depth: [number, number];
  height: [number, number];
}

const LEFT = 3;

/**
 * X 方向にまっすぐな鉄道の床版（左の縁 y=3・右の縁 y=-3・路面の高さ 10m）
 * @param xs 断面の X
 * @returns 床版
 */
function straightDeck(xs: number[]): ViaductDeckOutline {
  return {
    rail: true,
    left: xs.map((x): [number, number, number] => [x, LEFT, 10]),
    right: xs.map((x): [number, number, number] => [x, -LEFT, 10]),
  };
}

/**
 * 左の縁の鋼板を、延長方向・外向き・路面からの高さの範囲にする
 * @param xs 断面の X
 * @returns 鋼板の一覧（組み立て順）
 */
function leftPlates(xs: number[]): PlateBox[] {
  const { verts, colors } = buildRailTrim([straightDeck(xs)]);
  const plates: PlateBox[] = [];
  for (let i = 0; i < verts.length / 2; i += 18) {
    /**
     * 6 頂点の 1 軸の範囲
     * @param axis 軸（0 = X、1 = 高さ、2 = Y）
     * @param origin 引く値
     * @returns 最小・最大
     */
    const range = (axis: number, origin: number): [number, number] => {
      const values = Array.from({ length: 6 }, (_, k) => verts[i + k * 3 + axis] - origin);
      return [Math.min(...values), Math.max(...values)].map((v) => Number(v.toFixed(6)) + 0) as [number, number];
    };
    plates.push({ color: colors[i], along: range(0, 0), depth: range(2, LEFT), height: range(1, 10) });
  }
  return plates;
}

/** リブの正面・始点側の側面・終点側の側面の赤 */
const FRONT = 0.89;
const START_SIDE = 0.35;
const END_SIDE = 0.08;

/**
 * リブの鋼板だけを、色と延長方向の範囲にする
 * @param xs 断面の X
 * @returns 色・始点・終点
 */
function ribParts(xs: number[]): Array<[number, number, number]> {
  return leftPlates(xs)
    .filter((p) => [FRONT, START_SIDE, END_SIDE].includes(p.color))
    .map((p) => [p.color, ...p.along]);
}

describe('鉄道の高架に付ける鋼材の寸法', () => {
  it('腹板・下のフランジ・帯・笠木を、床版の下面から壁高欄の上端までに重ねる', () => {
    expect(leftPlates([1, 2]).slice(0, 4)).toEqual([
      { color: 0.29, along: [1, 2], depth: [0.035, 0.035], height: [-0.8, 1] },
      { color: 0.17, along: [1, 2], depth: [0.11, 0.11], height: [-0.8, -0.6] },
      { color: 0.095, along: [1, 2], depth: [0.055, 0.055], height: [0.64, 0.87] },
      { color: 0.79, along: [1, 2], depth: [0.11, 0.11], height: [0.87, 1] },
    ]);
  });

  it('リブは幅 0.18m の正面と、腹板から正面までの側面 2 枚でできている', () => {
    expect(leftPlates([0, 1]).slice(4)).toEqual([
      { color: FRONT, along: [0, 0.18], depth: [0.105, 0.105], height: [-0.6, 0.87] },
      { color: START_SIDE, along: [0, 0], depth: [0.035, 0.105], height: [-0.6, 0.87] },
      { color: END_SIDE, along: [0.18, 0.18], depth: [0.035, 0.105], height: [-0.6, 0.87] },
    ]);
  });

  it('リブは 2.4m ごとに並び、区間の境目では側面を付けずに次の区間へ続ける', () => {
    expect(ribParts([0, 2.5, 4])).toEqual([
      [FRONT, 0, 0.18],
      [START_SIDE, 0, 0],
      [END_SIDE, 0.18, 0.18],
      [FRONT, 2.4, 2.5],
      [START_SIDE, 2.4, 2.4],
      [FRONT, 2.5, 2.58],
      [END_SIDE, 2.58, 2.58],
    ]);
  });

  it('リブの終わりと区間の終わりが揃えば、その区間で側面を閉じる', () => {
    expect(ribParts([0, 0.18, 1])).toEqual([
      [FRONT, 0, 0.18],
      [START_SIDE, 0, 0],
      [END_SIDE, 0.18, 0.18],
    ]);
  });

  it('長さの無い区間は飛ばし、弧長も進めない', () => {
    expect(leftPlates([0, 0, 1])).toEqual(leftPlates([0, 1]));
  });

  it('鋼板は始点の下端から順に 2 三角形で張り、始点・終点の高さと向きに沿わせる', () => {
    // 進行方向 (0.8, 0.6)・左向き (-0.6, 0.8)・幅 10m・5m で 1m 上る
    const { verts } = buildRailTrim([
      {
        rail: true,
        left: [
          [0, 0, 10],
          [4, 3, 11],
        ],
        right: [
          [6, -8, 10],
          [10, -5, 11],
        ],
      },
    ]);
    const [x, y] = [-0.6 * 0.035, 0.8 * 0.035];
    const corners = [
      [0, -0.8],
      [1, -0.8],
      [1, 1],
      [0, -0.8],
      [1, 1],
      [0, 1],
    ];
    const expected = corners.map(([end, height]) => [x + 4 * end, 10 + end + height, y + 3 * end]);
    expected.flat().forEach((v, i) => expect(verts[i]).toBeCloseTo(v, 9));
    // 反対側の縁は逆向きに張り出す
    const other = verts.length / 2;
    expect(verts[other]).toBeCloseTo(6 - x, 9);
    expect(verts[other + 2]).toBeCloseTo(-8 - y, 9);
  });
});

describe('枕木の色', () => {
  /**
   * 枕木 1 本の 2 三角形（[x, 高さ, y]）
   * @param x 左下の X
   * @param y 左下の Y
   * @returns 頂点列
   */
  function sleeper(x: number, y: number): number[] {
    const [x1, y1] = [x + 2, y + 0.25];
    return [x, 0, y, x1, 0, y, x1, 0, y1, x, 0, y, x1, 0, y1, x, 0, y1];
  }

  it('位置から決まる明るさ（0.67〜1.42 倍）を木材の色に掛け、1 本の中は同じ色にする', () => {
    const at = [
      [0, 0],
      [3, 0.5],
      [3, 7],
      [-4, 2.5],
    ];
    const colors = sleeperColors(new Float32Array(at.flatMap(([x, y]) => sleeper(x, y))));
    const wood = new THREE.Color(0x644733);
    const base = sleeperMaterial().color;
    at.forEach(([x, y], k) => {
      // 対角線の両端の和を 50 倍した整数から種を作る
      const seed = (Math.round((2 * x + 2) * 50) * 73) ^ (Math.round((2 * y + 0.25) * 50) * 151);
      const shade = 0.67 + (seed & 255) / 340;
      for (let j = 0; j < 18; j += 3) {
        expect(colors[k * 18 + j]).toBeCloseTo((wood.r / base.r) * shade, 5);
        expect(colors[k * 18 + j + 1]).toBeCloseTo((wood.g / base.g) * shade, 5);
        expect(colors[k * 18 + j + 2]).toBeCloseTo((wood.b / base.b) * shade, 5);
      }
    });
  });

  it('枕木の材質は頂点の色を掛け、裏からも見える', () => {
    const m = sleeperMaterial();
    expect([m.name, m.vertexColors, m.side, m.color.getHex()]).toEqual([
      'railSleepers',
      true,
      THREE.DoubleSide,
      0x4a3328,
    ]);
  });
});

describe('高架の構造物と鋼材の結合', () => {
  it('元の構造物の後ろに鋼材をつなげ、鋼材が無ければ元の頂点をそのまま返す', () => {
    const vertices = new Float32Array([100, 0, 100, 101, 0, 100, 101, 0, 101]);
    const deck = straightDeck([0, 1]);
    const trim = buildRailTrim([deck]);
    const joined = viaductFinish(vertices, [deck]);
    expect(Array.from(joined.verts)).toEqual([...vertices, ...trim.verts.map(Math.fround)]);
    expect(Array.from(joined.colors)).toEqual([...Array<number>(9).fill(1), ...trim.colors.map(Math.fround)]);
    const plain = viaductFinish(vertices, [{ ...deck, rail: false }]);
    expect(plain.verts).toBe(vertices);
    expect(Array.from(plain.colors)).toEqual(Array<number>(9).fill(1));
  });
});
