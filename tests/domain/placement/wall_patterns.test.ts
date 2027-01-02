import { describe, expect, it } from 'vitest';
import { planGlassGlare } from '../../../src/domain/placement/glassGlare';
import type {
  ProceduralBuildingDescriptor,
  ProceduralBuildingLayer,
} from '../../../src/domain/placement/proceduralStructures';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import { buildingFloors } from '../../../src/domain/placement/roofRings';
import { isBlindWall, markBlindSides } from '../../../src/domain/placement/structures/blindSides';
import type { BuildingDesign } from '../../../src/domain/placement/structures/buildings/BuildingDesign';
import {
  BalconyMansion,
  LowRiseShop,
  PencilBuilding,
  SetbackOffice,
} from '../../../src/domain/placement/structures/buildings/downtownDesigns';
import { standardDesign } from '../../../src/domain/placement/structures/buildings/standardDesigns';
import type { Streetscape } from '../../../src/domain/schema/mapSchema';
import { balconyFaces, recessBalconies } from '../../../src/map/buildings/BalconyMesh';
import { facadeStyle, patternStyle, wallStyle } from '../../../src/map/buildings/Facade';
import { PATTERN_FRAGMENT, PATTERN_KIND } from '../../../src/map/buildings/FacadePatterns';
import { buildProceduralBuildingsMesh } from '../../../src/map/geometry/ProceduralMeshBuilder';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 南を向いた、幅 6m・奥行 8m の建物
 * @param extra 上書きする項目
 * @returns 建物
 */
function building(extra: Partial<ProceduralBuildingDescriptor> = {}): ProceduralBuildingDescriptor {
  const { x = 100, y = 100, w = 6, d = 8 } = extra;
  return {
    kind: 'commercial_building',
    footprintShape: 'box',
    cx: 0,
    cy: 0,
    bx: 0,
    by: 0,
    x,
    y,
    w,
    d,
    baseZ: 0,
    facingRad: Math.PI / 2,
    colorHex: 0xffffff,
    roofShape: 'flat_parapet',
    roofHeight: 0.4,
    roofColorHex: 0x64748b,
    layers: [
      { role: 'base', moduleId: 'base_concrete', zBottom: -2, height: 2, repeatY: 1, insetMeters: 0 },
      { role: 'ground', moduleId: 'ground_shop', zBottom: 0, height: 4, repeatY: 1, insetMeters: 0 },
      { role: 'lower', moduleId: 'lower_sign', zBottom: 4, height: 3.4, repeatY: 1, insetMeters: 0 },
      {
        role: 'mid',
        moduleId: 'mid_apartment',
        zBottom: 7.4,
        height: 6.4,
        repeatY: 2,
        insetMeters: 0,
        wallPattern: 'balcony',
      },
      { role: 'crown', moduleId: 'crown_parapet', zBottom: 13.8, height: 1.2, repeatY: 1, insetMeters: 0 },
    ],
    collisionParts: [{ x, y, w, d }],
    blindSides: [],
    ...extra,
  };
}

/**
 * 隣の棟を置いたときの、窓のない側面
 * @param others ほかの棟
 * @param facingRad 正面の向き
 * @returns 側面の向き
 */
function blindSidesWith(others: Array<Partial<ProceduralBuildingDescriptor>>, facingRad = Math.PI / 2) {
  const b = building({ facingRad });
  markBlindSides([b, ...others.map((o) => building({ blindSides: undefined, ...o }))]);
  return b.blindSides;
}

describe('窓のない側面', () => {
  it.each<[string, Array<Partial<ProceduralBuildingDescriptor>>, Array<[number, number]>]>([
    ['隣が無い', [], []],
    ['東の 0.4m 先に棟がある', [{ x: 106.4 }], [[1, 0]]],
    [
      '両隣に棟がある',
      [{ x: 106.4 }, { x: 92 }],
      [
        [-1, 0],
        [1, 0],
      ],
    ],
    ['隣まで 2.6m を超える', [{ x: 108.7 }], []],
    ['隣が側面の 6 割も隠さない', [{ x: 106.4, y: 104 }], []],
    ['背面にだけ棟がある', [{ y: 91 }], []],
    ['奥行の短い隣が、南へずれて半分だけ隠す', [{ x: 106.4, y: 97, d: 6 }], []],
    ['奥行の長い隣が、南へずれて半分だけ隠す', [{ x: 106.4, y: 90, d: 20 }], []],
  ])('%s', (_label, others, expected) => {
    expect(blindSidesWith(others)).toEqual(expected);
  });

  it('東西を向く建物では、南北の側面を見る', () => {
    expect(blindSidesWith([{ y: 108.4 }, { x: 106.4 }], 0)).toEqual([[0, 1]]);
  });

  it('ちょうど 6 割を隠す隣は、側面をふさいでいるとみなす', () => {
    const b = building({ d: 10 });
    markBlindSides([b, building({ x: 106.4, y: 104, d: 10 })]);
    expect(b.blindSides).toEqual([[1, 0]]);
  });

  it('幅が隣との間隔より狭い建物でも、自分自身を隣と数えない', () => {
    const b = building({ w: 2 });
    markBlindSides([b]);
    expect(b.blindSides).toEqual([]);
  });

  it('対象外の型には記録しない', () => {
    const pair = [building({ blindSides: undefined }), building({ x: 106.4, blindSides: undefined })];
    markBlindSides(pair);
    expect(pair.every((b) => b.blindSides === undefined)).toBe(true);
  });

  it('正面からそれた斜めの壁は、窓のない側面とみなさない', () => {
    const b = { blindSides: [[1, 0]] as Array<[number, number]> };
    expect(isBlindWall(b, 1, 0)).toBe(true);
    expect(isBlindWall(b, Math.SQRT1_2, Math.SQRT1_2)).toBe(false);
    expect(isBlindWall({}, 1, 0)).toBe(false);
    expect(isBlindWall({ blindSides: [[0, 1]] }, 0, 1)).toBe(true);
  });
});

describe('型ごとの柄', () => {
  const site = { minZ: 0, baseZ: 0, heightMultiplier: 1, shortSide: 8 };

  /**
   * ハッシュを変えて現れる、中層のモジュールと柄の組
   * @param design 型
   * @returns 組の一覧
   */
  const patternsOf = (design: BuildingDesign): string[] => {
    const layers = Array.from({ length: 64 }, (_, hash) =>
      design.buildLayers('flat_parapet', { ...site, hash }),
    ).flat();
    return [...new Set(layers.filter((l) => l.role === 'mid').map((l) => `${l.moduleId}:${l.wallPattern}`))].sort();
  };

  it('小さなビルは窓の種類に応じて、マンションは階数に応じて柄を選ぶ', () => {
    expect(patternsOf(new PencilBuilding())).toEqual([
      'mid_apartment:balcony',
      'mid_apartment:tile',
      'mid_commercial_glass:undefined',
      'mid_office:tile',
      'mid_office_ribbon:undefined',
    ]);
    expect(patternsOf(new LowRiseShop())).toEqual(['mid_commercial_glass:undefined', 'mid_office:tile']);
    expect(patternsOf(new BalconyMansion())).toEqual(['mid_apartment:balcony', 'mid_apartment:tile']);
    expect(patternsOf(new SetbackOffice()).every((p) => p.endsWith('undefined'))).toBe(true);
  });

  it.each([new BalconyMansion(), new PencilBuilding()])(
    'バルコニーは地上 5 階建てまでに付け、それより高いと小窓にする',
    (design) => {
      const seen = new Set<number>();
      for (const heightMultiplier of [0.5, 1, 1.5, 2.5]) {
        for (let hash = 0; hash < 64; hash++) {
          const layers = design.buildLayers('flat_parapet', { ...site, heightMultiplier, hash });
          const mid = layers.find((l) => l.role === 'mid')!;
          if (mid.moduleId !== 'mid_apartment') continue;
          const floors = buildingFloors(building({ layers }));
          seen.add(floors);
          expect(mid.wallPattern).toBe(floors <= 5 ? 'balcony' : 'tile');
        }
      }
      expect(seen.has(5) && seen.has(6)).toBe(true);
    },
  );

  it('標準の型の層には、柄の項目を付けない', () => {
    const layers = standardDesign('mansion_building').buildLayers('flat_parapet', { ...site, hash: 1 });
    expect(layers.some((l) => 'wallPattern' in l)).toBe(false);
  });
});

describe('柄の番号とシェーダの対応', () => {
  const kinds = Object.keys(PATTERN_KIND) as Array<keyof typeof PATTERN_KIND>;

  it('柱間は柄の見た目に合う実寸にする', () => {
    expect(Object.fromEntries(kinds.map((k) => [k, patternStyle(k, 9)]))).toEqual({
      balcony: { kind: 7, pitch: 3, tint: 9 },
      tile: { kind: 8, pitch: 2.2, tint: 9 },
      blind: { kind: 9, pitch: 2.5, tint: 9 },
      rail: { kind: 10, pitch: 1.5, tint: 9 },
      concrete: { kind: 11, pitch: 1.8, tint: 9 },
      sign: { kind: 12, pitch: 1.2, tint: 9 },
    });
  });

  it('シェーダは柄の番号ごとに別の描き方をし、どの柄でも窓の範囲を書き込む', () => {
    const [entry, ...branches] = [...PATTERN_FRAGMENT.matchAll(/if\(vFacade\.z ([<>]) ([\d.]+)\)/g)].map(
      ([, op, limit]) =>
        (kind: number): boolean =>
          op === '<' ? kind < Number(limit) : kind > Number(limit),
    );
    const numbers = kinds.map((k) => PATTERN_KIND[k]);
    expect([6, ...numbers].map(entry)).toEqual([false, ...numbers.map(() => true)]);
    expect(new Set(numbers.map((n) => branches.findIndex((matches) => matches(n)))).size).toBe(numbers.length);
    expect(PATTERN_FRAGMENT).toContain('facadeMask = window;');
    expect(PATTERN_FRAGMENT.split('{')).toHaveLength(PATTERN_FRAGMENT.split('}').length);
  });
});

describe('壁ごとの外装', () => {
  const b = building({ blindSides: [[1, 0]] });

  /**
   * 壁の外装番号
   * @param role 層
   * @param normal 壁の外向きの法線
   * @returns 外装番号
   */
  const kindOf = (role: ProceduralBuildingLayer['role'], normal: [number, number]) => {
    const layer = b.layers.find((l) => l.role === role)!;
    return wallStyle(b, layer, facadeStyle(b, layer), normal)?.kind;
  };

  it('バルコニーは正面と背面、側面は小窓、隣に面した側面は窓なしにする', () => {
    expect(kindOf('mid', [0, 1])).toBe(PATTERN_KIND.balcony);
    expect(kindOf('mid', [0, -1])).toBe(PATTERN_KIND.balcony);
    expect(kindOf('mid', [-1, 0])).toBe(PATTERN_KIND.tile);
    expect(kindOf('mid', [1, 0])).toBe(PATTERN_KIND.blind);
  });

  it('窓のない側面は店頭と看板階にも及び、基礎と屋上の縁は変えない', () => {
    expect([kindOf('ground', [1, 0]), kindOf('lower', [1, 0])]).toEqual([PATTERN_KIND.blind, PATTERN_KIND.blind]);
    expect([kindOf('ground', [0, 1]), kindOf('lower', [0, 1])]).toEqual([5, undefined]);
    expect([kindOf('base', [1, 0]), kindOf('crown', [1, 0])]).toEqual([undefined, undefined]);
  });

  it('メッシュの東の壁だけに、窓のない側面の番号が付く', () => {
    const geometry = buildProceduralBuildingsMesh([b], null, null)!.geometry;
    const [pos, facade] = [geometry.getAttribute('position'), geometry.getAttribute('facade')];
    const blind = Array.from({ length: pos.count }, (_, i) => i).filter((i) => facade.getZ(i) === PATTERN_KIND.blind);
    // 1 階・看板階・中層 2 階の 4 枚と、中層 2 階の正面・背面のバルコニーの袖壁 4 枚
    expect(blind).toHaveLength(8 * 6);
    expect(blind.every((i) => Math.abs(pos.getX(i) - 103) < 1e-4)).toBe(true);
  });

  it('窓のない側面からは、窓の照り返しを出さない', () => {
    /**
     * 12 階建ての建物の照り返しの数
     * @param blindSides 窓のない側面
     * @returns 数
     */
    const glare = (blindSides: Array<[number, number]>) => {
      const layers = b.layers.map((l) => (l.role === 'mid' ? { ...l, height: 32, repeatY: 10 } : l));
      return planGlassGlare(building({ layers, blindSides })).length;
    };
    expect(glare([])).toBeGreaterThan(0);
    expect(glare([[1, 0]])).toBe((glare([]) * 3) / 4);
  });
});

describe('バルコニーの立体', () => {
  const ring: Array<[number, number]> = [
    [97, 104],
    [103, 104],
    [103, 96],
    [97, 96],
  ];

  it('正面と背面の壁だけを 1.2m 奥へ下げる', () => {
    const { wallRing, strips } = recessBalconies(ring, Math.PI / 2);
    const ys = wallRing.map(([, y]) => y);
    expect(Math.max(...ys)).toBeCloseTo(102.8, 9);
    expect(Math.min(...ys)).toBeCloseTo(97.2, 9);
    expect(wallRing.map(([x]) => x).sort((p, q) => p - q)).toEqual([97, 97, 103, 103]);
    expect(strips).toHaveLength(2);
  });

  it('頂点の並びが逆でも、東西を向いていても同じように下げる', () => {
    expect(recessBalconies(ring.slice().reverse(), Math.PI / 2).strips).toHaveLength(2);
    const xs = recessBalconies(ring, 0).wallRing.map(([x]) => x);
    expect(Math.max(...xs)).toBeCloseTo(103 - 6 * 0.18, 9);
  });

  it('奥行の浅い建物では、下げる量を奥行の 18% に抑える', () => {
    const shallow = ring.map(([x, y]): [number, number] => [x, 100 + (y - 100) / 2]);
    const ys = recessBalconies(shallow, Math.PI / 2).wallRing.map(([, y]) => y);
    expect(Math.max(...ys)).toBeCloseTo(102 - 4 * 0.18, 9);
  });

  it('床・手すり・天井は元の外周からはみ出さず、その階の高さに収まる', () => {
    const { strips } = recessBalconies(ring, Math.PI / 2);
    const faces = strips.flatMap((s) => balconyFaces(s, 10, 3.2, () => false));
    for (const [x, z, y] of faces.flatMap((f) => f.points)) {
      expect(x).toBeGreaterThanOrEqual(97 - 1e-9);
      expect(x).toBeLessThanOrEqual(103 + 1e-9);
      expect(Math.abs(y - 100)).toBeLessThanOrEqual(4 + 1e-9);
      expect(z).toBeGreaterThanOrEqual(10);
      expect(z).toBeLessThanOrEqual(13.2 + 1e-9);
    }
    // 手すりの外面は、バルコニーごとに正面と両端の 3 枚
    expect(faces.filter((f) => f.kind === 'rail')).toHaveLength(6);
  });

  it('隣の棟に面した端は、手すりの代わりに階の高さの袖壁にする', () => {
    const [strip] = recessBalconies(ring, Math.PI / 2).strips;
    const faces = balconyFaces(strip, 10, 3.2, ([nx]) => nx > 0.9);
    const wing = faces.filter((f) => f.kind === 'blind');
    expect(wing).toHaveLength(1);
    expect(Math.max(...wing[0].points.map((p) => p[1]))).toBeCloseTo(13.2, 9);
    expect(faces.filter((f) => f.kind === 'rail')).toHaveLength(2);
  });

  it('角を落とした建物では、隣り合うバルコニーの境目に手すりを立てない', () => {
    const clipped: Array<[number, number]> = [
      [91, 104],
      [100, 104],
      [109, 99],
      [109, 90],
      [91, 90],
    ];
    const rails = recessBalconies(clipped, Math.PI / 2)
      .strips.flatMap((s) => balconyFaces(s, 10, 3.2, () => false))
      .filter((f) => f.kind === 'rail');
    /**
     * 外周のどれかの辺の上にあるか
     * @param x X 座標
     * @param y Y 座標
     * @returns 外周の上なら true
     */
    const isOnOutline = (x: number, y: number) =>
      clipped.some(([ax, ay], i) => {
        const [bx, by] = clipped[(i + 1) % clipped.length];
        return Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / Math.hypot(bx - ax, by - ay) < 1e-6;
      });
    // 正面 1 枚・斜めの正面 2 枚続き・背面 1 枚と、両側面の端 4 枚
    expect(rails).toHaveLength(8);
    for (const { points } of rails) {
      expect(isOnOutline((points[0][0] + points[1][0]) / 2, (points[0][2] + points[1][2]) / 2)).toBe(true);
    }
  });

  it('間口が広いと、2 戸ごとに仕切り板を立てる', () => {
    const wide = ring.map(([x, y]): [number, number] => [100 + (x - 100) * 3, y]);
    /**
     * 正面のバルコニー 1 階分の面の数
     * @param r 外周
     * @returns 数
     */
    const count = (r: Array<[number, number]>) =>
      balconyFaces(recessBalconies(r, Math.PI / 2).strips[0], 10, 3.2, () => false).length;
    // 18m = 6 戸 → 仕切り 2 か所 × 3 面
    expect(count(wide) - count(ring)).toBe(6);
  });

  it('仕切り板は戸の境目に厚さ 10cm で立て、手すりの内側から窓の壁まで、床から天井まで届く', () => {
    const wide = ring.map(([x, y]): [number, number] => [100 + (x - 100) * 3, y]);
    const [strip] = recessBalconies(wide, Math.PI / 2).strips;
    const faces = balconyFaces(strip, 10, 3.2, () => false).slice(-6);
    const range = [0, 1, 2].map((axis) => {
      const values = faces.flatMap((f) => f.points.map((p) => Number(p[axis].toFixed(3))));
      return [...new Set(values)].sort((p, q) => p - q);
    });
    // 18m を 6 戸に分けた、2 戸目と 4 戸目の境目
    expect(range).toEqual([
      [96.95, 97.05, 102.95, 103.05],
      [10.16, 13.2],
      [102.8, 103.86],
    ]);
    expect(faces.map((f) => [f.kind, f.shade])).toEqual([
      ['plain', 0.86],
      ['plain', 0.46],
      ['plain', 0.46],
      ['plain', 0.86],
      ['plain', 0.46],
      ['plain', 0.46],
    ]);
    const shallow = { ...strip, depth: 0.05 };
    const ys = balconyFaces(shallow, 10, 3.2, () => false)
      .slice(-6)
      .flatMap((f) => f.points.map((p) => p[2]));
    expect(Math.min(...ys)).toBeCloseTo(103.86, 9);
  });

  it('床と天井は奥まった面として暗くし、手すりは床の厚さより上だけ内側を描く', () => {
    const [strip] = recessBalconies(ring, Math.PI / 2).strips;
    const [floor, ceiling, outer, cap, inner] = balconyFaces(strip, 10, 3.2, () => false);
    /**
     * 面の高さの範囲・塗り方・明るさ
     * @param f 面
     * @returns 並べた値
     */
    const summary = (f: typeof floor) => {
      const zs = f.points.map((p) => Number(p[1].toFixed(3)));
      return [Math.min(...zs), Math.max(...zs), f.kind, f.shade];
    };
    expect([floor, ceiling, outer, cap, inner].map(summary)).toEqual([
      [10.16, 10.16, 'plain', 0.34],
      [13.2, 13.2, 'plain', 0.2],
      [10, 11.15, 'rail', 1],
      [11.15, 11.15, 'plain', 0.86],
      [10.16, 11.15, 'plain', 0.3],
    ]);
  });

  it('メッシュの窓の壁は奥へ下がり、手すりは元の外周に残る', () => {
    const geometry = buildProceduralBuildingsMesh([building()], null, null)!.geometry;
    const [pos, facade] = [geometry.getAttribute('position'), geometry.getAttribute('facade')];
    /**
     * 外装番号ごとの、中心からの奥行方向の距離
     * @param kind 外装番号
     * @returns 距離の最大
     */
    const reach = (kind: number) =>
      Math.max(
        ...Array.from({ length: pos.count }, (_, i) => (facade.getZ(i) === kind ? Math.abs(pos.getZ(i) - 100) : 0)),
      );
    expect(reach(PATTERN_KIND.balcony)).toBeCloseTo(2.8, 4);
    expect(reach(PATTERN_KIND.rail)).toBeCloseTo(4, 4);
  });
});

describe('マップへの適用', () => {
  /**
   * 全体が 1 つの区域のマップの建物
   * @param streetscape 街並み
   * @returns 建物
   */
  const buildingsWith = (streetscape?: Streetscape) =>
    buildProceduralEnvironment({
      ...createTestMapProject({ chunksX: 1, chunksY: 1 }),
      nodes: [],
      edges: [],
      zoningAreas: [
        {
          id: 'z',
          priority: 1,
          biome: 'b',
          archetype: 'commercial',
          heightMultiplier: 1,
          density: 1,
          seed: 1,
          polygon: [
            [0, 0],
            [200, 0],
            [200, 200],
            [0, 200],
          ],
          streetscape,
        },
      ],
    }).buildings;

  it('街並みを指定した区域にだけ、柄と窓のない側面が現れる', () => {
    const [plain, town] = [buildingsWith(), buildingsWith('electric_town')];
    expect(plain.some((b) => b.blindSides || b.layers.some((l) => l.wallPattern))).toBe(false);
    expect(town.some((b) => (b.blindSides?.length ?? 0) > 0)).toBe(true);
    const patterns = new Set(town.flatMap((b) => b.layers.map((l) => l.wallPattern)));
    expect(patterns).toEqual(new Set([undefined, 'balcony', 'tile', 'louver', 'signs', 'concrete']));
  });
});
