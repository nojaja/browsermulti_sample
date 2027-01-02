/**
 * 区画を 1 棟にまとめる大型ビルの型（roppongi_plateau_map §6.2）と、地面に重ねる三角形の塗り分け
 */
import { describe, expect, it } from 'vitest';
import { createLandmarkDesign, landmarkDesignId } from '../../../src/domain/placement/structures/buildings/landmarkDesigns';
import { paintGroundTriangle } from '../../../src/domain/placement/structures/GroundPatches';
import type { SurfaceKind } from '../../../src/domain/placement/structures/StructureTypes';
import type { LandmarkDesignId, ZoningArea } from '../../../src/domain/schema/mapSchema';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 区画
 * @param patch 高さや型
 * @returns 区画
 */
const area = (patch: Partial<ZoningArea>): ZoningArea => ({
  id: 'a',
  priority: 1,
  biome: 'test_biome',
  archetype: 'office',
  heightMultiplier: 1,
  density: 1,
  seed: 1,
  polygon: [],
  ...patch,
});

/**
 * 型の中層階（階数と、外形からの後退量）
 * @param id 型
 * @param patch 高さ
 * @param shortSide 短い辺 [m]
 * @param hash ハッシュ値
 * @returns 中層階のまとまり
 */
function midLayers(id: LandmarkDesignId, patch: Partial<ZoningArea>, shortSide = 40, hash = 0) {
  const site = { minZ: 0, baseZ: 0, heightMultiplier: 1, hash, shortSide };
  return createLandmarkDesign(area(patch), id)
    .buildLayers('flat_parapet', site)
    .filter((l) => l.role === 'mid');
}

describe('大型ビルの外形', () => {
  it.each([
    // 角は短い辺の 16%。ただし 5.5m まで
    [20, 30, 3.2],
    [30, 20, 3.2],
    [60, 50, 5.5],
  ])('塔は %d × %d m の四隅を %d m ずつ落とした八角形になる', (w, d, cut) => {
    const [x, y] = [w / 2, d / 2];
    const outline = createLandmarkDesign(area({}), 'mega_tower').outline(w, d);
    expect(outline.map(([a, b]) => [Math.round(a * 1e6) / 1e6, Math.round(b * 1e6) / 1e6])).toEqual([
      [cut - x, y],
      [x - cut, y],
      [x, y - cut],
      [x, cut - y],
      [x - cut, -y],
      [cut - x, -y],
      [-x, cut - y],
      [-x, y - cut],
    ]);
  });

  it('板状の棟は長方形になる', () => {
    const outline = createLandmarkDesign(area({}), 'slab_tower').outline(40, 12);
    expect(outline).toHaveLength(4);
    expect(outline.every(([x, y]) => Math.abs(x) === 20 && Math.abs(y) === 6)).toBe(true);
  });
});

describe('大型ビルの型の選び方', () => {
  it('指定が無ければ、住宅の区画だけ板状の棟にする', () => {
    expect(landmarkDesignId(area({}), 'residential')).toBe('slab_tower');
    expect(landmarkDesignId(area({}), 'office')).toBe('mega_tower');
    expect(landmarkDesignId(area({ buildingDesign: 'lattice_tower' }), 'residential')).toBe('lattice_tower');
  });
});

describe('大型ビルの階数と低層部', () => {
  /** 1 階の高さ [m] */
  const ground = createLandmarkDesign(area({}), 'mega_tower')
    .buildLayers('flat_parapet', { minZ: 0, baseZ: 0, heightMultiplier: 1, hash: 0, shortSide: 40 })
    .find((l) => l.role === 'ground')?.height;

  /**
   * 中層階がちょうど指定の階数になる高さ
   * @param floors 階数
   * @returns 高さ [m]
   */
  const heightOf = (floors: number): number => (ground ?? NaN) + 1.2 + floors * 3.2;

  it('高さの指定が無ければ、倍率 1 あたり 24m で建てる', () => {
    /**
     * 塔の中層階の階数
     * @param patch 高さ
     * @returns 階数
     */
    const floorsAt = (patch: Partial<ZoningArea>): number =>
      midLayers('mega_tower', patch).reduce((sum, l) => sum + l.repeatY, 0);
    expect(floorsAt({ heightMultiplier: 3 })).toBe(floorsAt({ heightMeters: 72 }));
    expect(floorsAt({ heightMultiplier: 3, heightMeters: heightOf(30) })).toBe(30);
    expect(floorsAt({ heightMeters: 1 })).toBe(2);
  });

  it.each([
    // 8 階以上かつ短い辺 18m 以上なら、下の 3 階を低層部にする
    [7, 40, [[7, undefined]]],
    [
      8,
      40,
      [
        [3, undefined],
        [5, 5.6],
      ],
    ],
    [20, 17.9, [[20, undefined]]],
    [
      20,
      18,
      [
        [3, undefined],
        [17, 2.52],
      ],
    ],
    // 後退は短い辺の 14%。ただし 7m まで
    [
      20,
      80,
      [
        [3, undefined],
        [17, 7],
      ],
    ],
    [7, 10, [[7, undefined]]],
  ] as Array<[number, number, Array<[number, number | undefined]>]>)(
    '%d 階・短い辺 %d m の塔のまとまりは %j',
    (floors, shortSide, expected) => {
      const layers = midLayers('mega_tower', { heightMeters: heightOf(floors) }, shortSide);
      expect(layers.map((l) => l.repeatY)).toEqual(expected.map(([n]) => n));
      for (const [i, [, setback]] of expected.entries()) {
        if (setback === undefined) expect(layers[i].setbackMeters).toBeUndefined();
        else expect(layers[i].setbackMeters).toBeCloseTo(setback, 6);
      }
    },
  );

  it('板状の棟は低層部を分けず、タイルの柄にする', () => {
    const layers = midLayers('slab_tower', { heightMeters: 100 });
    expect(layers).toHaveLength(1);
    expect(layers[0].wallPattern).toBe('tile');
  });

  it('塔の外装は、ハッシュ値の 8 ごとに 4 種類を順に使う', () => {
    const modules = [0, 7, 8, 16, 24, 32].map(
      (hash) => midLayers('mega_tower', { heightMeters: 100 }, 40, hash)[0].moduleId,
    );
    expect(modules).toEqual([
      'mid_commercial_glass',
      'mid_commercial_glass',
      'mid_office_ribbon',
      'mid_commercial_glass',
      'mid_office',
      'mid_commercial_glass',
    ]);
  });
});

describe('セルの境目に接する三角形', () => {
  const project = createTestMapProject({ chunksX: 1, chunksY: 1 });
  const grid = Array.from({ length: 20 }, () => Array.from({ length: 20 }, (): SurfaceKind => 'plaza'));
  const paint = paintGroundTriangle(project, grid);

  it.each([
    // 塗り分けのセルの境目は x・y = 5, 15, 25, …
    ['左の辺', [25, 1, 28, 25, 1, 33, 31, 1, 30]],
    ['右の辺', [35, 1, 28, 35, 1, 33, 27, 1, 30]],
    ['上の辺', [28, 1, 25, 33, 1, 25, 30, 1, 31]],
    ['下の辺', [28, 1, 35, 33, 1, 35, 30, 1, 27]],
    // 角の先だけが、隣のセルへ 0.1mm はみ出したもの
    ['右へはみ出した角', [27, 1, 27, 27, 1, 33, 35.0001, 1, 30]],
    ['左へはみ出した角', [33, 1, 27, 33, 1, 33, 24.9999, 1, 30]],
    ['下へはみ出した角', [27, 1, 27, 33, 1, 28, 30, 1, 35.0001]],
    ['上へはみ出した角', [27, 1, 33, 33, 1, 32, 30, 1, 24.9999]],
    ['角の 1 点', [35, 1, 35, 28, 1, 33, 33, 1, 28]],
    ['斜めにまたぐ', [22, 1, 22, 38, 1, 27, 27, 1, 38]],
  ])('%s が境目にあっても、面積の無い切れ端を残さず、全体の面積は変えない', (_, triangle) => {
    /**
     * 三角形の並びの、1 枚ごとの面積
     * @param v 頂点の並び
     * @returns 面積 [m²]
     */
    const areas = (v: number[]): number[] =>
      Array.from({ length: v.length / 9 }, (__, i) => {
        const [ax, , ay, bx, , by, cx, , cy] = v.slice(i * 9, i * 9 + 9);
        return Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
      });
    const pieces = paint(triangle).flatMap((p) => areas(p.vertices));
    expect(Math.min(...pieces)).toBeGreaterThan(1e-6);
    expect(pieces.reduce((a, b) => a + b, 0)).toBeCloseTo(areas(triangle)[0], 5);
  });
});
