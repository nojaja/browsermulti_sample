import { describe, expect, it } from 'vitest';
import {
  latticeTowerDecks,
  latticeTowerHull,
  latticeTowerLegs,
  latticeTowerMembers,
  latticeTowerShadowCasters,
} from '../../../src/domain/placement/latticeTower';
import type { LatticeTowerDescriptor, Vec2 } from '../../../src/domain/placement/structures/StructureTypes';

/** 底面の半幅 50m・高さ 100m の塔（割合がそのまま読める大きさ） */
const TOWER: LatticeTowerDescriptor = {
  cx: 0,
  cy: 0,
  x: 200,
  y: 300,
  size: 100,
  height: 100,
  minZ: 3,
  baseZ: 5,
  rotationRad: 0,
};

/**
 * 小数 3 桁の文字列にする（-0 は 0 にする）
 * @param values 数の列
 * @returns 空白区切りの文字列
 */
function text(values: readonly number[]): string {
  return values.map((v) => Math.round(v * 1000) / 1000 + 0).join(' ');
}

/**
 * 多角形を文字列にする
 * @param polygon 多角形
 * @returns 頂点ごとに区切った文字列
 */
function polygonText(polygon: readonly Vec2[]): string {
  return polygon.map((p) => text(p)).join(', ');
}

/**
 * 点を塔の中心のまわりに 90 度回す
 * @param x X 座標
 * @param y Y 座標
 * @returns 回した点
 */
function quarterTurn(x: number, y: number): [number, number] {
  return [TOWER.x - (y - TOWER.y), TOWER.y + (x - TOWER.x)];
}

describe('鉄塔の形', () => {
  it('鋼材の位置・太さ・色（4 つに分けたうちの 1 つ分）', () => {
    const members = latticeTowerMembers(TOWER);
    const quarter = members.slice(0, members.length / 4);
    expect(
      quarter.map((m) => `${text(m.from)} -> ${text(m.to)} | ${text([m.width])} #${m.colorHex.toString(16)}`),
    ).toMatchSnapshot();
  });

  it('残りの 3 つは、1 つ目を 90 度ずつ回したもの', () => {
    const members = latticeTowerMembers(TOWER);
    const count = members.length / 4;
    expect(Number.isInteger(count)).toBe(true);
    for (const [i, m] of members.slice(count).entries()) {
      const before = members[i];
      const [fx, fy] = quarterTurn(before.from[0], before.from[2]);
      const [tx, ty] = quarterTurn(before.to[0], before.to[2]);
      expect(text([...m.from, ...m.to, m.width, m.colorHex])).toBe(
        text([fx, before.from[1], fy, tx, before.to[1], ty, before.width, before.colorHex]),
      );
    }
  });

  it('根元だけを地面の最も低い所まで埋め、細い塔でも鋼材は 0.28m より細くしない', () => {
    const heights = latticeTowerMembers(TOWER).flatMap((m) => [m.from[1], m.to[1]]);
    expect(Math.min(...heights)).toBe(3);
    expect(heights.filter((z) => z < 5).every((z) => z === 3)).toBe(true);
    expect(Math.max(...heights)).toBe(105);
    const thin = latticeTowerMembers({ ...TOWER, size: 10 });
    expect(new Set(thin.map((m) => m.width))).toEqual(new Set([0.28]));
  });

  it('台座と展望台の外形・高さ・色', () => {
    expect(
      latticeTowerDecks(TOWER).map(
        (d) =>
          `${text([d.z0, d.z1])} #${d.colorHex.toString(16)} #${d.roofHex.toString(16)} | ${polygonText(d.low)}${
            d.low === d.high || polygonText(d.low) === polygonText(d.high) ? '' : ` => ${polygonText(d.high)}`
          }`,
      ),
    ).toMatchSnapshot();
  });

  it('遮蔽判定に使う外形の立体', () => {
    expect(
      latticeTowerHull(TOWER).map((s) => `${text([s.z0, s.z1])} | ${polygonText(s.low)} => ${polygonText(s.high)}`),
    ).toMatchSnapshot();
  });

  it('影を落とす物体の外形と高さの範囲', () => {
    expect(
      latticeTowerShadowCasters(TOWER).map(
        (c) => `${text([c.baseHeight ?? -1, c.height])} | ${polygonText(c.polygon as Vec2[])}`,
      ),
    ).toMatchSnapshot();
  });
});

describe('鉄塔の脚の当たり判定', () => {
  it('底面の幅の 11% 四方の柱を、外側の面を底面の縁にそろえて四隅に置く', () => {
    const { parts, topZ } = latticeTowerLegs(TOWER);
    expect(parts.map((p) => text([p.x, p.y]))).toEqual(['244.5 344.5', '155.5 344.5', '155.5 255.5', '244.5 255.5']);
    expect(polygonText(parts[0].polygon)).toBe('239 339, 250 339, 250 350, 239 350');
    expect(topZ).toBeCloseTo(5 + 12.6, 9);
  });

  it('小さい塔でも一辺を 2m より細くしない', () => {
    const [leg] = latticeTowerLegs({ ...TOWER, size: 10 }).parts;
    expect(polygonText(leg.polygon)).toBe('203 303, 205 303, 205 305, 203 305');
  });

  it('塔の向きに合わせて、中心も外形も回る', () => {
    const [leg] = latticeTowerLegs({ ...TOWER, rotationRad: Math.PI / 6 }).parts;
    const [cos, sin] = [Math.cos(Math.PI / 6), 0.5];
    expect(leg.x).toBeCloseTo(200 + 44.5 * cos - 44.5 * sin, 9);
    expect(leg.y).toBeCloseTo(300 + 44.5 * sin + 44.5 * cos, 9);
    expect(leg.polygon[0][0]).toBeCloseTo(200 + 39 * cos - 39 * sin, 9);
    expect(leg.polygon[0][1]).toBeCloseTo(300 + 39 * sin + 39 * cos, 9);
  });
});
