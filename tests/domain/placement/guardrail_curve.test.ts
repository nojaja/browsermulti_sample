import { describe, expect, it } from 'vitest';
import { planGuardrails } from '../../../src/domain/placement/streetFurniture';
import type { StreetLightPlacement } from '../../../src/domain/placement/streetLights';
import type { Vec2 } from '../../../src/domain/road/centerline';
import { buildGuardrailMesh } from '../../../src/map/environment/StreetDressingMesh';

/** 街灯の、中心線からの距離 [m] */
const LIGHT_OFFSET = 6.5;
/** 柵の、中心線からの距離 [m]（街灯より 20cm 車道側） */
const RAIL_OFFSET = 6.3;

/**
 * 原点を中心に反時計回りへ回る円弧の中心線
 * @param radius 半径 [m]
 * @returns 中心線
 */
function arc(radius: number): Vec2[] {
  return Array.from({ length: 181 }, (_, i): Vec2 => {
    const a = (i * Math.PI) / 180;
    return [radius * Math.cos(a), radius * Math.sin(a)];
  });
}

/**
 * 円弧の中ほどに立つ街灯
 * @param radius 中心線の半径 [m]
 * @param side 道路の左右（反時計回りでは左が内側）
 * @returns 街灯
 */
function lightOn(radius: number, side: 'left' | 'right'): StreetLightPlacement {
  const [a, inward] = [Math.PI / 2, side === 'left'];
  const r = radius + (inward ? -LIGHT_OFFSET : LIGHT_OFFSET);
  return {
    edgeId: 'curve',
    side,
    along: radius * a,
    x: r * Math.cos(a),
    y: r * Math.sin(a),
    angle: inward ? a : a + Math.PI,
  } as StreetLightPlacement;
}

describe('カーブの防護柵', () => {
  it.each([
    [20, 'left'],
    [20, 'right'],
    [60, 'left'],
    [60, 'right'],
  ] as const)('半径 %fm のカーブの %s 側で、柵の両端が縁石の線に乗り、途中も 6cm 以上離れない', (radius, side) => {
    const rails = planGuardrails(
      [lightOn(radius, side)],
      () => 0,
      undefined,
      () => arc(radius),
    );
    const curb = radius + (side === 'left' ? -RAIL_OFFSET : RAIL_OFFSET);
    expect(rails.length).toBeGreaterThanOrEqual(4);
    for (const r of rails) {
      const [tx, ty] = [Math.cos(r.angleRad), Math.sin(r.angleRad)];
      for (const k of [-0.5, 0, 0.5]) {
        const d = Math.hypot(r.x + tx * r.length * k, r.y + ty * r.length * k);
        expect(Math.abs(d - curb)).toBeLessThan(0.06);
      }
    }
    // 街灯の前後 4 か所すべてに置く（分けた柵の長さの合計で確かめる）
    const total = rails.reduce((n, r) => n + r.length, 0);
    expect(total).toBeCloseTo((4 * 4.8 * curb) / radius, 0);
  });

  it('まっすぐな道では、中心線を渡しても 4.8m の柵 4 枚のままにする', () => {
    const light = { edgeId: 'e', side: 'left', along: 50, x: 50, y: 6.5, angle: -Math.PI / 2 } as StreetLightPlacement;
    const line: Vec2[] = [
      [0, 0],
      [55, 0],
    ];
    const [withLine, without] = [
      planGuardrails(
        [light],
        () => 0,
        undefined,
        () => line,
      ),
      planGuardrails([light], () => 0),
    ];
    expect(withLine).toHaveLength(4);
    withLine.forEach((r, i) => {
      for (const key of ['x', 'y', 'z', 'length'] as const) expect(r[key]).toBeCloseTo(without[i][key], 6);
      expect(Math.sin(r.angleRad - without[i].angleRad)).toBeCloseTo(0, 6);
    });
  });

  it('分けた柵の 1 枚でも歩道から外れるなら、その 1 本を置かない', () => {
    const light = lightOn(20, 'right');
    const all = planGuardrails(
      [light],
      () => 0,
      undefined,
      () => arc(20),
    );
    const right = planGuardrails(
      [light],
      () => 0,
      (x) => x > 0.5,
      () => arc(20),
    );
    expect(right.length).toBe(all.length / 2);
    expect(right.every((r) => r.x > 0.5)).toBe(true);
  });

  it('短く分けた柵は支柱を減らし、支柱の間隔を詰めすぎない', () => {
    /**
     * 長さごとの頂点数
     * @param length 柵の長さ [m]
     * @returns 頂点数
     */
    const count = (length: number): number =>
      buildGuardrailMesh([{ x: 0, y: 0, z: 0, angleRad: 0, length, slope: 0 }])?.geometry.getAttribute('position')
        .count ?? 0;
    const perBox = count(4.8) / 7;
    expect(count(2.4)).toBe(perBox * 5);
    expect(count(1.6)).toBe(perBox * 4);
  });
});
