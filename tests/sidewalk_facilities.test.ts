import { describe, expect, it, vi } from 'vitest';
import { generateDefaultWorldObjects, resolveWorldObjects } from '../src/domain/placement/objects';
import { canopySliceRadius, type ParkTreePlacement, pushParkTreeInBlock } from '../src/domain/placement/parkTrees';
import { frontagePoint, sampleSidewalkFrontage } from '../src/domain/placement/sidewalkFrontage';
import { planGuardrails } from '../src/domain/placement/streetFurniture';
import type { StreetLightPlacement } from '../src/domain/placement/streetLights';
import { planTactilePaving, type TactileSurfaces, tactileCorners } from '../src/domain/placement/tactilePaving';
import type { MapEdge, MapProject } from '../src/domain/schema/mapSchema';
import { gedge, gnode } from './helpers/roadGraphWorld';
import { createTestMapProject } from './helpers/testMapProject';

const FLAT = vi.fn(() => 2);

/**
 * 東西にまっすぐな道路（y = 100、4 車線）が 1 本のマップ
 * @param x0 西の端
 * @param x1 東の端
 * @param extra 道路の指定
 * @returns マップ
 */
function eastWest(x0: number, x1: number, extra: Partial<MapEdge> = {}): MapProject {
  return createTestMapProject({
    nodes: [gnode('W', x0, 100), gnode('E', x1, 100)],
    edges: [gedge('r', 'W', 'E', extra)],
  });
}

/**
 * 小数の誤差を落とす
 * @param v 値
 * @returns 小数 3 桁の値
 */
function near(v: number): number {
  return Math.round(v * 1000) / 1000 + 0;
}

describe('歩道に沿った位置の抽出', () => {
  it('両端の余白を除いた範囲を等間隔に分け、左右の歩道に点を取る', () => {
    const samples = sampleSidewalkFrontage(eastWest(0, 100, { sidewalkRight: 'S4_ARCADE' }), 40, 10);
    // 使える長さ 80m を 40m おき（両端を含む 3 点）
    expect(samples.map((s) => [s.side, near(s.cx), near(s.cy)])).toEqual([
      ['left', 10, 100],
      ['left', 50, 100],
      ['left', 90, 100],
      ['right', 10, 100],
      ['right', 50, 100],
      ['right', 90, 100],
    ]);
    expect(samples[0]).toMatchObject({ edgeId: 'r', tx: 1, ny: 1, curbOffset: 6.5, sidewalkWidth: 2.5 });
    expect(samples[3]).toMatchObject({ ny: -1, sidewalkWidth: 3.5, pattern: 'S4_ARCADE' });
  });

  it('割り切れない長さでは間隔を広げ、短い道路では中央の 1 点だけにする', () => {
    const xs = vi.fn((length: number, spacing: number, margin: number) =>
      sampleSidewalkFrontage(eastWest(0, length), spacing, margin)
        .filter((s) => s.side === 'left')
        .map((s) => near(s.cx)),
    );
    expect(xs(20, 12, 2)).toEqual([2, 18]);
    expect(xs(20, 30, 2)).toEqual([10]);
    expect(xs(20, 5, 10)).toEqual([10]);
    expect(xs(20, 5, 10.1)).toEqual([]);
  });

  it('地上の道路だけを対象にする', () => {
    const excluded: Array<Partial<MapEdge>> = [{ kind: 'rail' }, { elevationMode: 'viaduct' }];
    for (const extra of excluded) expect(sampleSidewalkFrontage(eastWest(0, 100, extra), 10, 1)).toEqual([]);
  });

  it('縁石からの距離と、道路に沿ったずれで位置を求める', () => {
    const [left] = sampleSidewalkFrontage(eastWest(0, 100), 40, 10);
    const right = sampleSidewalkFrontage(eastWest(0, 100), 40, 10)[3];
    const at = vi.fn((p: { x: number; y: number }) => [near(p.x), near(p.y)]);
    expect(at(frontagePoint(left, 1.5, 3))).toEqual([13, 108]);
    expect(at(frontagePoint(right, 1.5))).toEqual([10, 92]);
  });
});

describe('点字ブロックの並べ方', () => {
  /**
   * 左側（南）の歩道の点字ブロックを並べる
   * @param project マップ
   * @param allowed 歩道とみなす位置
   * @param extra 上書きする判定
   * @returns ブロックの位置と種類
   */
  function southTiles(project: MapProject, allowed: (x: number) => boolean, extra: Partial<TactileSurfaces> = {}) {
    const surfaces = { isSidewalk: vi.fn((x: number, y: number) => y > 100 && allowed(x)), ...extra };
    return planTactilePaving(project, surfaces, FLAT);
  }

  it('歩道の中央に 1m おきに並べ、両端だけを点状にする', () => {
    const tiles = planTactilePaving(eastWest(0, 20), { isSidewalk: vi.fn(() => true) }, FLAT);
    expect(tiles).toHaveLength(38);
    expect(tiles.map((t) => near(t.x)).slice(0, 19)).toEqual(Array.from({ length: 19 }, (_, i) => i + 1));
    expect(new Set(tiles.map((t) => near(t.y)))).toEqual(new Set([107.75, 92.25]));
    expect(tiles.flatMap((t, i) => (t.kind === 'dot' ? [i] : []))).toEqual([0, 18, 19, 37]);
    expect(tiles[0]).toMatchObject({ length: 0.6, width: 0.9, z: 2.132 });
    expect([near(tiles[1].length), tiles[1].width]).toEqual([1.02, 0.3]);
  });

  it('歩道が切れた所で並びを分け、3 枚に満たない並びは置かない', () => {
    const tiles = southTiles(eastWest(0, 20), (x) => x < 2.5 || (x > 3.5 && x < 9.5) || (x > 11.5 && x < 14.5));
    expect(tiles.map((t) => [near(t.x), t.kind])).toEqual([
      [4, 'dot'],
      [5, 'line'],
      [6, 'line'],
      [7, 'line'],
      [8, 'line'],
      [9, 'dot'],
      [12, 'dot'],
      [13, 'line'],
      [14, 'dot'],
    ]);
  });

  it.each([
    ['2 枚なら置かない', 17.5, []],
    ['3 枚なら置く', 16.5, [17, 18, 19]],
  ])('いちばん最後の並びも、%s', (_label, from, expected) => {
    // 右側（北）の歩道の東の端だけを歩道とみなす。ここが全体の最後の並びになる
    const surfaces = { isSidewalk: vi.fn((x: number, y: number) => y < 100 && x > from) };
    expect(planTactilePaving(eastWest(0, 20), surfaces, FLAT).map((t) => near(t.x))).toEqual(expected);
  });

  it('車道に少しでも掛かるブロックだけを抜く', () => {
    const isRoad = vi.fn((x: number, y: number) => x > 5.45 && x < 5.6 && y < 107.62);
    const tiles = southTiles(eastWest(0, 10), () => true, { isRoad });
    expect(tiles.map((t) => near(t.x))).toEqual([1, 2, 3, 4, 7, 8, 9]);
  });

  it('高さは歩道の面から取り、隅が歩道の外なら中央の高さを使う', () => {
    const sidewalkHeightAt = vi.fn((x: number) => (x < 1 ? null : 5));
    const [first, second] = southTiles(eastWest(0, 10), () => true, { sidewalkHeightAt });
    expect(first.zCorners?.map(near)).toEqual([5.012, 5.012, 5.012, 5.012]);
    expect(near(second.z)).toBe(5.012);
    const outside = southTiles(eastWest(0, 10), () => true, { sidewalkHeightAt: vi.fn(() => null) });
    expect(near(outside[0].z)).toBe(2.132);
  });

  it('対象のチャンクのブロックだけを作る', () => {
    const surfaces = { isSidewalk: vi.fn(() => true) };
    const tiles = planTactilePaving(eastWest(190, 210), surfaces, FLAT, new Set(['1,0']));
    expect([...new Set(tiles.map((t) => near(t.x)))]).toEqual([200, 201, 202, 203, 204, 205, 206, 207, 208, 209]);
  });

  it('斜めの道路でも、四隅は中心から長さと幅の半分ずつ離れる', () => {
    // 向き (0.8, 0.6)、横 (-0.6, 0.8)
    const corners = tactileCorners({ x: 100, y: 200, angle: Math.atan2(3, 4), length: 20, width: 10 });
    expect(corners.map(([x, y]) => [near(x), near(y)])).toEqual([
      [95, 190],
      [111, 202],
      [105, 210],
      [89, 198],
    ]);
  });

  it('四隅は、向きに合わせて左後ろから反時計回りに並べる', () => {
    const corners = tactileCorners({ x: 10, y: 20, angle: Math.PI / 2, length: 4, width: 2 });
    expect(corners.map(([x, y]) => [near(x), near(y)])).toEqual([
      [11, 18],
      [11, 22],
      [9, 22],
      [9, 18],
    ]);
  });
});

describe('防護柵', () => {
  /**
   * 東を向いた街灯
   * @param x X
   * @param y Y
   * @returns 街灯
   */
  function lightAt(x: number, y: number): StreetLightPlacement {
    return { x, y, angle: 0 } as StreetLightPlacement;
  }

  it('街灯の前後に 4 枚、車道側へ 20cm 寄せて、道路に沿って置く', () => {
    const rails = planGuardrails([lightAt(100, 50)], (x, y) => x + y);
    expect(rails.map((r) => [near(r.x), near(r.y), near(r.z)])).toEqual([
      [100.2, 41.6, 141.8],
      [100.2, 46.8, 147],
      [100.2, 53.2, 153.4],
      [100.2, 58.4, 158.6],
    ]);
    expect(rails.every((r) => near(r.angleRad) === 1.571 && r.length === 4.8)).toBe(true);
  });

  it('中心と両端のどれかが歩道から外れる柵は置かない', () => {
    const ys = vi.fn((isSidewalk: (y: number) => boolean) =>
      planGuardrails([lightAt(100, 50)], FLAT, (_x, y) => isSidewalk(y)).map((r) => near(r.y)),
    );
    // 46.8 の柵は 44.4〜49.2、53.2 の柵は 50.8〜55.6
    expect(ys((y) => y > 44.3 && y < 55.7)).toEqual([46.8, 53.2]);
    expect(ys((y) => y > 44.5 && y < 55.7)).toEqual([53.2]);
    expect(ys((y) => y > 44.3 && y < 55.5)).toEqual([46.8]);
    expect(ys((y) => y > 44.3 && y < 55.7 && Math.abs(y - 53.2) > 0.1)).toEqual([46.8]);
  });

  it('斜めの道でも、道路に沿って並べ、中心と両端が歩道にあるかを確かめる', () => {
    const angle = 0.5;
    const light = { ...lightAt(100, 50), angle };
    const seen = new Set<string>();
    const rails = planGuardrails([light], FLAT, (x, y) => {
      seen.add(`${near(x)},${near(y)}`);
      return true;
    });
    /**
     * 街灯から道路に沿って進み、車道側へ 0.2m 寄せた点
     * @param along 道路に沿った距離 [m]
     * @returns 座標
     */
    const at = (along: number): string =>
      `${near(100 - Math.sin(angle) * along + Math.cos(angle) * 0.2)},${near(50 + Math.cos(angle) * along + Math.sin(angle) * 0.2)}`;
    const offsets = [-8.4, -3.2, 3.2, 8.4];
    expect(rails.map((r) => `${near(r.x)},${near(r.y)}`)).toEqual(offsets.map(at));
    expect([...seen].sort()).toEqual(offsets.flatMap((d) => [d - 2.4, d, d + 2.4].map(at)).sort());
  });

  it('すでにある柵の中心から 4.6m 以内には重ねない', () => {
    const rails = planGuardrails([lightAt(100, 50), lightAt(100, 55.2), lightAt(104.7, 50)], FLAT);
    expect(rails.map((r) => near(r.y))).toEqual([41.6, 46.8, 53.2, 58.4, 63.6, 41.6, 46.8, 53.2, 58.4]);
  });

  it('街灯のおよそ 8% には柵を置かない', () => {
    const lights = Array.from({ length: 2000 }, (_, i) => lightAt((i % 50) * 40, Math.floor(i / 50) * 40));
    const skipped = 1 - planGuardrails(lights, FLAT).length / 8000;
    expect(Math.abs(skipped - 0.08)).toBeLessThan(0.025);
  });
});

describe('道路ごとの既定の配置物', () => {
  it('道路の中央の両脇に、街灯・自動販売機・武器を置く', () => {
    const project = createTestMapProject({
      nodes: [gnode('W', 0, 100), gnode('E', 100, 100)],
      edges: [gedge('r', 'W', 'E')],
      configureCell: vi.fn(() => ({ z: 3, slopeEast: true, slopeSouth: true })),
    });
    const base = { x: 50, z: 3, heightMode: 'terrain' };
    // 道路の半幅 6.5m + 2m（武器はさらに 2.5m 外）
    expect(generateDefaultWorldObjects(project)).toEqual([
      { ...base, id: 'bulk_lamp_r', kind: 'lamp', y: 109, rotationRad: expect.closeTo(-Math.PI / 2, 9) },
      { ...base, id: 'bulk_vend_r', kind: 'vending', y: 92, rotationRad: expect.closeTo(Math.PI / 2, 9) },
      { ...base, id: 'bulk_pk_r', kind: 'pickup_weapon', y: 111, rotationRad: 0, weaponId: 'pistol' },
    ]);
    expect(generateDefaultWorldObjects({ ...project, terrainCells: [] }).map((o) => o.z)).toEqual([0, 0, 0]);
  });

  it('線路・高架・15m 未満の道路・端の無い道路には置かない', () => {
    expect(generateDefaultWorldObjects(eastWest(0, 15))).toHaveLength(3);
    expect(generateDefaultWorldObjects(eastWest(0, 14.9))).toEqual([]);
    expect(generateDefaultWorldObjects(eastWest(0, 100, { kind: 'rail' }))).toEqual([]);
    expect(generateDefaultWorldObjects(eastWest(0, 100, { elevationMode: 'viaduct' }))).toEqual([]);
    for (const missing of ['W', 'E']) {
      const project = eastWest(0, 100);
      const nodes = project.nodes.filter((n) => n.id !== missing);
      expect(generateDefaultWorldObjects({ ...project, nodes })).toEqual([]);
    }
  });

  it('マップの配置物は、写しを返す', () => {
    const project = createTestMapProject({ objects: generateDefaultWorldObjects(eastWest(0, 100)) });
    const resolved = resolveWorldObjects(project);
    expect(resolved).toEqual(project.objects);
    expect(resolved).not.toBe(project.objects);
    expect(resolveWorldObjects({ ...project, objects: undefined } as unknown as MapProject)).toEqual([]);
  });
});

describe('公園の木', () => {
  /**
   * 10m おきに並べたブロックへ木を植える
   * @param size ブロックの一辺
   * @returns ブロックの中心からの位置を付けた木
   */
  function plant(size: number): Array<ParkTreePlacement & { dx: number; dy: number }> {
    return Array.from({ length: 2000 }, (_, i) => ({ cx: (i % 50) * 10 + 5, cy: Math.floor(i / 50) * 10 + 5 })).flatMap(
      ({ cx, cy }) => {
        const out: ParkTreePlacement[] = [];
        pushParkTreeInBlock(
          { cx, cy, size, seed: 42, isClear: vi.fn(() => true), groundAt: vi.fn((x: number, y: number) => x - y) },
          out,
        );
        return out.map((t) => ({ ...t, dx: t.x - cx, dy: t.y - cy }));
      },
    );
  }

  it('65% のブロックへ、縁から 1.5m 内側の範囲いっぱいに散らす', () => {
    const trees = plant(10);
    expect(Math.abs(trees.length / 2000 - 0.65)).toBeLessThan(0.04);
    const spans: Array<[keyof (typeof trees)[number], number, number]> = [
      ['dx', -3.5, 3.5],
      ['dy', -3.5, 3.5],
      ['canopyRadius', 2.4, 3.4],
      ['rotationRad', 0, Math.PI * 2],
      ['tint', 0, 1],
    ];
    for (const [key, min, max] of spans) {
      const values = trees.map((t) => t[key]);
      const slack = (max - min) * 0.02;
      expect(Math.min(...values)).toBeGreaterThanOrEqual(min);
      expect(Math.min(...values)).toBeLessThan(min + slack);
      expect(Math.max(...values)).toBeLessThanOrEqual(max);
      expect(Math.max(...values)).toBeGreaterThan(max - slack);
    }
    expect(trees.every((t) => near(t.z) === near(t.x - t.y))).toBe(true);
  });

  it('高さは、半分を樹冠の大きさに合わせ、半分を独立にばらつかせる', () => {
    const rest = plant(10).map((t) => (t.height - 6.5) / 3 - 0.5 * (t.canopyRadius - 2.4));
    expect(Math.min(...rest)).toBeGreaterThanOrEqual(-1e-9);
    expect(Math.min(...rest)).toBeLessThan(0.01);
    expect(Math.max(...rest)).toBeGreaterThan(0.49);
    expect(Math.max(...rest)).toBeLessThan(0.5);
  });

  it('余白を引くと残らない小さいブロックでは、中心に植える', () => {
    const trees = plant(2);
    expect(trees.length).toBeGreaterThan(0);
    expect(trees.every((t) => t.dx === 0 && t.dy === 0)).toBe(true);
  });

  it('樹冠の断面は、下から 35% の高さが最も太く、上下へ丸く細くなる', () => {
    expect(canopySliceRadius(0.35)).toBe(1);
    expect(canopySliceRadius(0.7)).toBeCloseTo(Math.sqrt(0.75), 9);
    expect(canopySliceRadius(0)).toBeCloseTo(Math.sqrt(0.75), 9);
    expect(canopySliceRadius(1.05)).toBeCloseTo(Math.sqrt(0.08), 9);
  });
});
