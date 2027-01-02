import { describe, expect, it } from 'vitest';
import {
  floorFade,
  GLARE_FAR_FADE,
  GLARE_MAX_FLOORS,
  GLARE_OPACITY_MAX,
  GLARE_OPACITY_MIN,
  GLARE_TOP_FLOOR_FADE,
  GLARE_WINDOW_FROM,
  GLARE_WINDOW_TO,
  glassGlareCorners,
  glassGlareFacing,
  glassGlareOpacity,
  type GlassGlareQuad,
  glassGlareWindowBands,
  isGlassGlareBuilding,
  planGlassGlare,
} from '../../../src/domain/placement/glassGlare';
import type {
  ProceduralBuildingDescriptor,
  ProceduralBuildingLayer,
} from '../../../src/domain/placement/proceduralStructures';
import { SHADOW_DIR, SHADOW_LENGTH_PER_METER, type ShadowSunLike } from '../../../src/domain/placement/projectedShadow';
import { FIXED_SUN, type SunState, sunStateAt } from '../../../src/domain/vfx/sunPath';

/**
 * 固定の太陽で光る帯（従来の太陽側の壁だけ）
 * @param quads 帯
 * @returns 光る帯と、その固定の太陽での 4 隅
 */
function litFixed(quads: GlassGlareQuad[]): Array<{ q: GlassGlareQuad; corners: Array<[number, number]> }> {
  return quads
    .filter((q) => glassGlareFacing(q.normal, FIXED_SUN) > 0)
    .map((q) => ({ q, corners: glassGlareCorners(q, FIXED_SUN) }));
}

/**
 * 階数 floors の層（1 階 4m + 中層 3.2m）
 * @param floors 階数
 * @returns 層の列
 */
function layers(floors: number): ProceduralBuildingLayer[] {
  const mid = floors - 1;
  return [
    { role: 'ground', moduleId: 'ground_shop', zBottom: 0, height: 4, repeatY: 1, insetMeters: 0 },
    { role: 'mid', moduleId: 'mid_office', zBottom: 4, height: mid * 3.2, repeatY: mid, insetMeters: 0.1 },
    { role: 'crown', moduleId: 'crown_parapet', zBottom: 4 + mid * 3.2, height: 1.2, repeatY: 1, insetMeters: 0.15 },
  ];
}

/**
 * 試験用の箱ビル（中心 (100, 100)・幅 30・奥行 20）
 * @param kind 種類
 * @param floors 階数
 * @returns 建物記述子
 */
function building(kind: ProceduralBuildingDescriptor['kind'], floors: number): ProceduralBuildingDescriptor {
  return {
    kind,
    footprintShape: 'box',
    cx: 0,
    cy: 0,
    bx: 0,
    by: 0,
    x: 100,
    y: 100,
    w: 30,
    d: 20,
    baseZ: 0,
    facingRad: 0,
    colorHex: 0x94a3b8,
    roofShape: 'flat_parapet',
    roofHeight: 0.4,
    roofColorHex: 0x64748b,
    layers: layers(floors),
    collisionParts: [{ x: 100, y: 100, w: 30, d: 20 }],
  };
}

describe('窓ガラスの照り返し（visual_update_daytime_tokyo_spec §7.3）', () => {
  it.each([
    ['office_building', 3, true],
    ['apartment_building', 10, true],
    ['apartment_building', 9, false],
    ['detached_house', 2, false],
  ] as const)('%s・%d 階 → 対象 %s', (kind, floors, expected) => {
    expect(isGlassGlareBuilding(building(kind, floors))).toBe(expected);
    expect(planGlassGlare(building(kind, floors)).length > 0).toBe(expected);
  });

  it('窓の帯は低層階から最大 6 階分で、階の高さの 25〜85% の範囲（階の境目は空ける）', () => {
    const bands = glassGlareWindowBands(building('office_building', 12));
    expect(bands).toHaveLength(GLARE_MAX_FLOORS);
    expect(bands[0][0]).toBeCloseTo(4 * GLARE_WINDOW_FROM, 6);
    expect(bands[0][1]).toBeCloseTo(4 * GLARE_WINDOW_TO, 6);
    expect(bands[1][0]).toBeCloseTo(4 + 3.2 * GLARE_WINDOW_FROM, 6);
    for (let i = 1; i < bands.length; i++) expect(bands[i][0]).toBeGreaterThan(bands[i - 1][1]);
    expect(glassGlareWindowBands(building('office_building', 3))).toHaveLength(3);
  });

  it('全ての壁の帯を作り（時刻で光る壁が変わる。§10.6）、固定の太陽では南東を向く東面・南面だけが壁の前へ鏡映した向きで光る', () => {
    const quads = planGlassGlare(building('office_building', 4));
    expect(quads).toHaveLength(4 * 4);
    const lit = litFixed(quads);
    expect(lit).toHaveLength(2 * 4);
    for (const { corners } of lit) {
      const cx = corners.reduce((s, p) => s + p[0], 0) / 4;
      const cy = corners.reduce((s, p) => s + p[1], 0) / 4;
      // 東面（x = 115）の前（東）か、南面（y = 110）の前（南）にある
      expect(cx > 115 || cy > 110).toBe(true);
      // 建物の中には落ちない
      expect(cx > 85 && cx < 115 && cy > 90 && cy < 110).toBe(false);
    }
  });

  it('東面の照り返しは太陽光の水平成分を東面で鏡映した向き（+X・−Y）へ、高さ × 0.55 の距離に落ちる', () => {
    const lit = litFixed(planGlassGlare(building('office_building', 2)));
    const east = lit.filter(({ corners }) => corners[0][0] >= 115 - 1e-6 && corners[1][0] >= 115 - 1e-6);
    expect(east).toHaveLength(2);
    const [z0, z1] = glassGlareWindowBands(building('office_building', 2))[0];
    const q = east.find((e) => Math.abs(e.corners[0][0] - 115 - -SHADOW_DIR.x * z0 * SHADOW_LENGTH_PER_METER) < 1e-6);
    expect(q).toBeDefined();
    const wall = q!.corners[0];
    const far = q!.corners[3];
    expect(far[0] - wall[0]).toBeCloseTo(-SHADOW_DIR.x * (z1 - z0) * SHADOW_LENGTH_PER_METER, 6);
    expect(far[1] - wall[1]).toBeCloseTo(SHADOW_DIR.y * (z1 - z0) * SHADOW_LENGTH_PER_METER, 6);
  });

  it('帯は壁の両端の柱（0.3m ずつ）を除いた幅に作り、2m より短い壁には作らない', () => {
    /**
     * 向きごとの、帯の両端の座標（壁に沿う向き）
     * @param d 奥行 [m]
     * @returns 東西の壁の Y の範囲と、南北の壁の X の範囲
     */
    const spans = (d: number): [string[], string[]] => {
      const quads = planGlassGlare({
        ...building('office_building', 5),
        d,
        collisionParts: [{ x: 100, y: 100, w: 30, d }],
      });
      /**
       * 壁に沿う向きの範囲を重複なく並べる
       * @param axis 壁に沿う軸（0 = X、1 = Y）
       * @returns 範囲
       */
      const along = (axis: 0 | 1): string[] => {
        const walls = quads.filter((q) => Math.abs(q.normal[axis]) < 0.5).map((q) => q.wall.map((p) => p[axis]));
        return [...new Set(walls.map(([p, q]) => `${Math.min(p, q).toFixed(3)}-${Math.max(p, q).toFixed(3)}`))];
      };
      return [along(1), along(0)];
    };
    expect(spans(20)).toEqual([['90.300-109.700'], ['85.300-114.700']]);
    expect(spans(2)[0]).toEqual(['99.300-100.700']);
    expect(spans(1.9)).toEqual([[], ['85.300-114.700']]);
  });

  it('窓の帯は地面からの高さで、低い階から並べる（層の並び順と建物の標高によらない）', () => {
    const base = building('office_building', 5);
    const bands = glassGlareWindowBands(base);
    const raised = base.layers.map((l) => ({ ...l, zBottom: l.zBottom + 50 }));
    expect(glassGlareWindowBands({ ...base, layers: [...base.layers].reverse() })).toEqual(bands);
    glassGlareWindowBands({ ...base, baseZ: 50, layers: raised }).forEach(([z0, z1], i) => {
      expect(z0).toBeCloseTo(bands[i][0], 9);
      expect(z1).toBeCloseTo(bands[i][1], 9);
    });
    const lower = base.layers.map((l) => (l.role === 'mid' ? { ...l, role: 'lower' as const } : l));
    expect(glassGlareWindowBands({ ...base, layers: lower })).toEqual(bands);
    expect(planGlassGlare({ ...base, layers: base.layers.filter((l) => l.role === 'crown') })).toEqual([]);
  });

  it('不透明度は 0.1m ずれた建物どうしでも変わり、範囲の全体に散らばる', () => {
    for (const axis of ['x', 'y'] as const) {
      const values = Array.from({ length: 60 }, (_, i) =>
        glassGlareOpacity({ ...building('office_building', 5), [axis]: 100 + i * 0.1 }),
      );
      expect(new Set(values).size).toBe(60);
      expect(Math.min(...values)).toBeGreaterThanOrEqual(GLARE_OPACITY_MIN);
      expect(Math.max(...values)).toBeLessThanOrEqual(GLARE_OPACITY_MAX);
      expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.03);
    }
  });

  it('不透明度は建物ごとに 0.06〜0.1 で決定論的（低層階の壁際の値）', () => {
    const a = planGlassGlare(building('office_building', 5));
    const b = planGlassGlare(building('office_building', 5));
    expect(a).toEqual(b);
    const base = a[0].opacity;
    expect(base).toBeGreaterThanOrEqual(GLARE_OPACITY_MIN);
    expect(base).toBeLessThanOrEqual(GLARE_OPACITY_MAX);
    for (const q of a) expect(q.opacity).toBeLessThanOrEqual(base);
  });

  it('白い路面標示と見分けるため、壁際から遠くへ・上の階ほど薄くする', () => {
    const quads = planGlassGlare(building('office_building', 6));
    const base = quads[0].opacity;
    for (const q of quads) expect(q.farOpacity).toBeCloseTo(q.opacity * GLARE_FAR_FADE, 9);
    expect(floorFade(0, 6)).toBe(1);
    expect(floorFade(5, 6)).toBeCloseTo(GLARE_TOP_FLOOR_FADE, 9);
    expect(floorFade(2, 6)).toBeLessThan(floorFade(1, 6));
    expect(floorFade(0, 1)).toBe(1);
    // 1 面 6 階のうち最も上の階は低層階の半分
    expect(Math.min(...quads.map((q) => q.opacity))).toBeCloseTo(base * GLARE_TOP_FLOOR_FADE, 9);
  });
});

describe('照り返しの向きを時刻で動かす（§10.6）', () => {
  const quads = planGlassGlare(building('office_building', 3));
  const east = quads.find((q) => q.normal[0] > 0.9);
  const west = quads.find((q) => q.normal[0] < -0.9);
  if (!east || !west) throw new Error('東面・西面が無い');

  it('太陽側の壁だけ光る係数: 影の向きと外向き法線の内積が -0.25 以上なら 0、-0.45 以下なら 1', () => {
    const sun: ShadowSunLike = { dirX: -1, dirY: 0, lengthPerMeter: 1 };
    expect(glassGlareFacing([1, 0], sun)).toBe(1);
    expect(glassGlareFacing([-1, 0], sun)).toBe(0);
    expect(glassGlareFacing([Math.cos(1.4), Math.sin(1.4)], sun)).toBe(0);
  });

  it('朝は東面、夕方は西面が光り、壁の前へ今の影の長さで鏡映した向きに落ちる', () => {
    const morning: SunState = sunStateAt(8, { ...FIXED_SUN });
    const evening: SunState = sunStateAt(16, { ...FIXED_SUN });
    expect(glassGlareFacing(east.normal, morning)).toBeGreaterThan(0.5);
    expect(glassGlareFacing(west.normal, morning)).toBe(0);
    expect(glassGlareFacing(west.normal, evening)).toBeGreaterThan(0.5);
    expect(glassGlareFacing(east.normal, evening)).toBe(0);
    const c = glassGlareCorners(east, morning);
    // 東面の前（東）に、高さ × 今の影の長さだけ離れて落ちる
    const d = c[0][0] - east.wall[0][0];
    const rx = morning.dirX - 2 * (morning.dirX * east.normal[0] + morning.dirY * east.normal[1]) * east.normal[0];
    expect(d).toBeCloseTo(rx * east.z0 * morning.lengthPerMeter, 9);
    expect(c[0][0]).toBeGreaterThan(115);
  });

  it('固定の太陽では従来と同じ位置（高さ × 0.55 を鏡映した向き）', () => {
    const c = glassGlareCorners(east, FIXED_SUN);
    expect(c[0][0] - east.wall[0][0]).toBeCloseTo(-SHADOW_DIR.x * east.z0 * SHADOW_LENGTH_PER_METER, 9);
    expect(c[0][1] - east.wall[0][1]).toBeCloseTo(SHADOW_DIR.y * east.z0 * SHADOW_LENGTH_PER_METER, 9);
  });
});

describe('照り返しの帯の 4 隅', () => {
  it('斜めの壁でも、影の向きを壁で鏡映した向きへ、高さ × 影の長さだけずれる', () => {
    const [sunAngle, normalAngle] = [2.4, 0.5];
    const sun = { dirX: Math.cos(sunAngle), dirY: Math.sin(sunAngle), lengthPerMeter: 1.7 } as ShadowSunLike;
    const quad: GlassGlareQuad = {
      wall: [
        [110, 40],
        [104, 51],
      ],
      z0: 2,
      z1: 5,
      normal: [Math.cos(normalAngle), Math.sin(normalAngle)],
      opacity: 1,
      farOpacity: 1,
    };
    // 法線を軸に折り返した向きの角度
    const out = 2 * normalAngle + Math.PI - sunAngle;
    /**
     * 壁の点を照り返しの向きへずらした点
     * @param p 壁の点
     * @param z 高さ [m]
     * @returns 地面の点
     */
    const at = (p: [number, number], z: number) => [p[0] + Math.cos(out) * z * 1.7, p[1] + Math.sin(out) * z * 1.7];
    const [a, b] = quad.wall;
    const expected = [at(a, 2), at(b, 2), at(b, 5), at(a, 5)];
    glassGlareCorners(quad, sun).forEach((p, i) => {
      expect(p[0]).toBeCloseTo(expected[i][0], 9);
      expect(p[1]).toBeCloseTo(expected[i][1], 9);
    });
  });
});
