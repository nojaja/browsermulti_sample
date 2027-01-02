/**
 * 目印の建物の計画（敷地の切り出し・外形・向き・持ち主のチャンク）を、手計算と素朴な総当たりで確かめる
 */
import { describe, expect, it } from 'vitest';
import { distanceToPolyline, pointInPolygon } from '../../../src/domain/math/scalar';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import { createLandmarkDesign } from '../../../src/domain/placement/structures/buildings/landmarkDesigns';
import { planLandmarks } from '../../../src/domain/placement/structures/LandmarkSites';
import { hashInt } from '../../../src/domain/placement/structures/StructureCatalog';
import type { LandmarkPlan } from '../../../src/domain/placement/structures/StructureTypes';
import type { MapEdge, MapNode, MapProject, ZoningArea } from '../../../src/domain/schema/mapSchema';
import { createTestMapProject } from '../../helpers/world/testMapProject';

type Vec = [number, number];

/**
 * 長方形の外周
 * @param x0 左
 * @param y0 上
 * @param x1 右
 * @param y1 下
 * @returns 四隅
 */
const box = (x0: number, y0: number, x1: number, y1: number): Vec[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

/**
 * 1 棟にまとめる区画
 * @param polygon 外周
 * @param patch 上書きする項目
 * @returns 区画
 */
function zone(polygon: Vec[], patch: Partial<ZoningArea> = {}): ZoningArea {
  return {
    id: 'landmark',
    priority: 20,
    biome: 'test_biome',
    archetype: 'office',
    heightMultiplier: 1,
    density: 0.5,
    seed: 1,
    mergeDensity: 1,
    polygon,
    ...patch,
  };
}

/** 線 1 本（両端と、道路から変える項目） */
interface Line {
  from: Vec;
  to: Vec;
  patch?: Partial<MapEdge>;
  z?: number;
}

/**
 * 区画と線だけのマップ
 * @param zoningAreas 区画
 * @param lines 線
 * @param patch 上書きする項目
 * @returns マップ
 */
function mapOf(zoningAreas: ZoningArea[], lines: Line[] = [], patch: Partial<MapProject> = {}): MapProject {
  const nodes = lines.flatMap(({ from, to, z = 0 }, i): MapNode[] => [
    { id: `a${i}`, x: from[0], y: from[1], z, override: 'none' },
    { id: `b${i}`, x: to[0], y: to[1], z, override: 'none' },
  ]);
  const edges = lines.map((line, i): MapEdge => ({
    id: `e${i}`,
    kind: 'road',
    from: `a${i}`,
    to: `b${i}`,
    geometryType: 'line',
    controlPoints: [],
    elevationMode: 'ground',
    roadProfile: 'R1_2L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
    ...line.patch,
  }));
  return { ...createTestMapProject({ chunksX: 2, chunksY: 2, nodes, edges }), zoningAreas, ...patch };
}

/**
 * マップの計画（平らな地形）
 * @param project マップ
 * @returns 計画
 */
function planOf(project: MapProject): LandmarkPlan {
  const plan = planLandmarks(project, undefined);
  if (!plan) throw new Error('計画が無い');
  return plan;
}

/**
 * 計画の中の、ただ 1 つの建物
 * @param project マップ
 * @returns 建物
 */
function onlyBuilding(project: MapProject) {
  const buildings = [...planOf(project).chunks.values()].flatMap((c) => c.buildings);
  expect(buildings).toHaveLength(1);
  return buildings[0];
}

/**
 * 敷地のタイル（マップ全体の格子）
 * @param plan 計画
 * @returns タイルの一覧（並べ替え済み）
 */
function tilesOf(plan: LandmarkPlan): string[] {
  return [...plan.chunks]
    .flatMap(([key, { cells }]) => {
      const [cx, cy] = key.split(',').map(Number);
      return cells.map(([x, y]) => `${cx * 20 + x},${cy * 20 + y}`);
    })
    .sort();
}

/**
 * 長方形のタイルの一覧
 * @param x0 左の列
 * @param y0 上の行
 * @param x1 右の列（含まない）
 * @param y1 下の行（含まない）
 * @returns タイルの一覧（並べ替え済み）
 */
function tileRange(x0: number, y0: number, x1: number, y1: number): string[] {
  return Array.from({ length: (x1 - x0) * (y1 - y0) }, (_, i) => {
    const w = x1 - x0;
    return `${x0 + (i % w)},${y0 + Math.floor(i / w)}`;
  }).sort();
}

/**
 * 点の並びを比べる（計算の誤差は許す）
 * @param actual 実際
 * @param expected 期待
 */
function expectPoints(actual: readonly Vec[], expected: readonly Vec[]): void {
  expect(actual).toHaveLength(expected.length);
  for (const [i, [x, y]] of expected.entries()) {
    expect(actual[i][0]).toBeCloseTo(x, 6);
    expect(actual[i][1]).toBeCloseTo(y, 6);
  }
}

describe('目印の建物の敷地', () => {
  it('マップの外にはみ出した区画は、マップの中のタイルだけを使う', () => {
    expect(tilesOf(planOf(mapOf([zone(box(-40, -30, 50, 60))])))).toEqual(tileRange(0, 0, 5, 6));
    expect(tilesOf(planOf(mapOf([zone(box(330, 340, 430, 420))])))).toEqual(tileRange(33, 34, 40, 40));
  });

  it('水域のタイルと、優先する区画のタイルを除く', () => {
    const rival = zone(box(20, 20, 40, 80), { id: 'rival', priority: 30, mergeDensity: 0 });
    const plan = planOf(
      mapOf([zone(box(20, 20, 80, 80)), rival], [], { tileRoles: { '4,2': 'water', '5,2': 'park' } }),
    );
    expect(tilesOf(plan)).toEqual(tileRange(4, 2, 8, 8).filter((t) => t !== '4,2'));
  });

  it('900 タイルまでは 1 棟にし、超えた区画は建てずに報告する', () => {
    const fits = planOf(mapOf([zone(box(0, 0, 300, 300), { rotationDeg: 0 })]));
    expect(fits.built).toHaveLength(1);
    expect(fits.unbuilt).toEqual([]);
    const over = planOf(mapOf([zone(box(0, 0, 310, 300), { rotationDeg: 0 })]));
    expect(over.built).toEqual([]);
    expect(over.unbuilt).toEqual(['landmark']);
    expect(over.chunks.size).toBe(0);
  });

  it('離れた 2 つの塊には 1 棟ずつ建てる', () => {
    const middle = zone(box(60, 20, 80, 80), { id: 'rival', priority: 30, mergeDensity: 0 });
    const plan = planOf(mapOf([zone(box(20, 20, 120, 80), { rotationDeg: 0 }), middle]));
    expect(plan.built.map((b) => b.footprint)).toEqual([38 * 58, 38 * 58]);
  });

  it('同じ入力なら計画を使い回し、入力が変われば作り直す', () => {
    const project = mapOf([zone(box(20, 20, 80, 80))]);
    const first = planOf(project);
    expect(planOf(project)).toBe(first);
    const changed = planOf({ ...project, tileRoles: { '2,2': 'water' } });
    expect(changed).not.toBe(first);
    expect(tilesOf(changed)).not.toContain('2,2');
  });
});

describe('目印の建物の外形', () => {
  it('向き 0 の外形・中心・持ち主のタイル・色が、手計算と一致する', () => {
    // 敷地 x = 200〜270, y = 230〜270。右と下の縁の点は隣のタイルなので 1m 狭く、さらに四方を 0.5m 空ける
    const project = mapOf([zone(box(200, 230, 270, 270), { rotationDeg: 0 })]);
    const b = onlyBuilding(project);
    expect([b.x, b.y, b.cx, b.cy, b.bx, b.by, b.rotationRad]).toEqual([234.5, 249.5, 1, 1, 3, 4, 0]);
    const [built] = planOf(project).built;
    expect(built.footprint).toBe(68 * 38);
    expectPoints(built.outline, box(200.5, 230.5, 268.5, 268.5));
    const xs = (b.footprintPolygon ?? []).map((p) => p[0]);
    const ys = (b.footprintPolygon ?? []).map((p) => p[1]);
    expect([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]).toEqual([200.5, 230.5, 268.5, 268.5]);
    // 道路が無ければ、正面は +Y
    expect(b.facingRad).toBeCloseTo(Math.PI / 2);
    expect(b.collisionParts).toEqual([{ x: 234.5, y: 249.5, w: 38, d: 38 }]);
  });

  it('区画の色と模様は、マップ全体の格子のタイルから決まる', () => {
    for (const x of [200, 210, 220, 230, 240, 250]) {
      const area = zone(box(x, 230, x + 30, 270), { rotationDeg: 0, heightMeters: 90 });
      const project = mapOf([area]);
      const b = onlyBuilding(project);
      const hash = hashInt(x / 10 + 1, 24, 0x1a7d, project.spec.seed);
      const design = createLandmarkDesign(area, 'mega_tower');
      expect(b.colorHex).toBe(design.wallColor(hash));
      const site = { minZ: 0, baseZ: 0, heightMultiplier: 1, hash, shortSide: 28 };
      expect(b.layers).toEqual(design.buildLayers('flat_parapet', site));
    }
  });

  it('区画の向きを 90 度にすると、幅と奥行が入れ替わる', () => {
    const [built] = planOf(mapOf([zone(box(200, 230, 270, 270), { rotationDeg: 90 })])).built;
    const [a, b, c] = built.outline;
    expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeCloseTo(38, 0);
    expect(Math.hypot(c[0] - b[0], c[1] - b[1])).toBeCloseTo(68, 0);
  });

  it('鉄塔は、短い辺にそろえた正方形の中に立つ', () => {
    const plan = planOf(mapOf([zone(box(200, 230, 270, 270), { rotationDeg: 0, buildingDesign: 'lattice_tower' })]));
    expect(plan.chunks.get('1,1')?.towers).toEqual([
      { cx: 1, cy: 1, x: 234.5, y: 249.5, size: 38, height: 120, minZ: 0, baseZ: 0, rotationRad: 0 },
    ]);
    expect(plan.chunks.get('1,1')?.buildings).toEqual([]);
    expectPoints(plan.built[0].outline, box(215.5, 230.5, 253.5, 268.5));
  });

  it('短い辺がちょうど 8m なら建て、1 タイルの幅（8m に満たない回転）なら建てない', () => {
    // 1 タイル幅の敷地は 9 区切りしか取れず、余白を引くとちょうど 8m
    expect(planOf(mapOf([zone(box(40, 40, 110, 50), { rotationDeg: 0 })])).built[0].footprint).toBe(68 * 8);
    expect(planOf(mapOf([zone(box(40, 40, 110, 50), { rotationDeg: 20 })])).built).toEqual([]);
  });
});

describe('障害物を避けた外形', () => {
  /** 上下に長い線。右側が広いので、外形は線の右へ寄る */
  const CROSSING: Pick<Line, 'from' | 'to'> = { from: [75, 0], to: [75, 190] };

  /**
   * 線を避けた外形の左端
   * @param line 線
   * @returns 外形の左端の X
   */
  function leftEdge(line: Line): number {
    const plan = planOf(mapOf([zone(box(40, 40, 160, 110), { rotationDeg: 0 })], [line]));
    return Math.min(...plan.built[0].outline.map((p) => p[0]));
  }

  it.each<[string, Partial<MapEdge>]>([
    ['川', { kind: 'river', riverWidthMeters: 14 }],
    ['線路', { kind: 'rail' }],
    ['高架', { elevationMode: 'viaduct' }],
  ])('%s の上には建てない', (_, patch) => {
    const left = leftEdge({ ...CROSSING, patch, z: patch.elevationMode === 'viaduct' ? 8 : 0 });
    expect(left).toBeGreaterThan(75 + 2);
    expect(left).toBeLessThan(75 + 16);
  });

  it('川は、幅の半分と余白 2m だけを空ける', () => {
    // 75 + 7 + 2 = 84 が空きの端（ちょうどの点は使える）。そこから外形の余白 0.5m
    expect(leftEdge({ ...CROSSING, patch: { kind: 'river', riverWidthMeters: 14 } })).toBeCloseTo(84.5);
  });

  it('乗り入れる施設だけを避け、ほかの配置物は避けない', () => {
    /**
     * 配置物 1 つを置いた区画の、外形の面積
     * @param kind 種類
     * @param at 位置（X と Y）
     * @returns 面積 [m²]
     */
    const footprintWith = (kind: string, at = 70): number => {
      const objects = [{ id: 'o', kind, x: at, y: at, rotationDeg: 0 }] as unknown as MapProject['objects'];
      return planOf(mapOf([zone(box(40, 40, 100, 100), { rotationDeg: 0 })], [], { objects })).built[0].footprint;
    };
    expect(footprintWith('bench')).toBe(58 * 58);
    // 半径 3.8m を避けると、中心から 4m 離れた線までの半分になる
    expect(footprintWith('subway_entrance')).toBe(58 * 25);
    // 隣のタイルの角だけに掛かる位置でも、掛かった点は使わない
    expect(footprintWith('subway_entrance', 72)).toBe(58 * 27);
  });

  /**
   * 空いた点の並びから、長方形の最大の広さを総当たりで求める
   * @param ok 行ごとの、点が使えるか
   * @returns 広さ（1m の区切りの数。短い辺が 9 区切りに満たなければ数えない）
   */
  function largestOpenArea(ok: boolean[][]): number {
    const sizes = ok.flatMap((first, top) => {
      const clear = [...first];
      return ok.slice(top + 1).flatMap((row, below) => {
        let run = -1;
        return row.map((isOpen, c) => {
          clear[c] &&= isOpen;
          run = clear[c] ? run + 1 : -1;
          return Math.min(run, below + 1) >= 9 ? run * (below + 1) : 0;
        });
      });
    });
    return sizes.reduce((a, b) => Math.max(a, b), 0);
  }

  /**
   * 素朴な総当たりで求めた、最大の外形の広さ
   * @param size 格子の区切りの数（列・行）
   * @param center 敷地を囲む長方形の中心
   * @param angle 向き [rad]
   * @param isOpen 建ててよい点か
   * @returns 区切りの数
   */
  function bruteForce(size: Vec, center: Vec, angle: number, isOpen: (p: Vec) => boolean): number {
    const [cols, rows] = size;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    return largestOpenArea(
      Array.from({ length: rows + 1 }, (_, r) =>
        Array.from({ length: cols + 1 }, (__, c) => {
          const [u, v] = [c - cols / 2, r - rows / 2];
          return isOpen([center[0] + u * cos - v * sin, center[1] + u * sin + v * cos]);
        }),
      ),
    );
  }

  /** L 字の敷地（囲む長方形は 220〜300 × 210〜260） */
  const L_SHAPE: Vec[] = [
    [220, 210],
    [300, 210],
    [300, 230],
    [260, 230],
    [260, 260],
    [220, 260],
  ];

  it.each([
    [20, undefined],
    [-35, undefined],
    [70, undefined],
    [20, { from: [200, 215], to: [330, 225] }],
    [110, { from: [235, 200], to: [250, 280] }],
    [-10, { from: [285, 200], to: [285, 280] }],
  ] as Array<[number, Pick<Line, 'from' | 'to'> | undefined]>)(
    'L 字の敷地で、向き %d 度・川 %j の外形が総当たりの最大と一致する',
    (rotationDeg, river) => {
      const angle = (rotationDeg * Math.PI) / 180;
      const lines: Line[] = river ? [{ ...river, patch: { kind: 'river', riverWidthMeters: 6 } }] : [];
      const [built] = planOf(mapOf([zone(L_SHAPE, { rotationDeg })], lines)).built;
      const [cos, sin] = [Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle))];
      const size: Vec = [Math.ceil(80 * cos + 50 * sin), Math.ceil(80 * sin + 50 * cos)];
      /**
       * 敷地の中で、川と余白の外か
       * @param p 点
       * @returns 建ててよいなら true
       */
      const isOpen = (p: Vec): boolean =>
        pointInPolygon(p[0], p[1], L_SHAPE) && (!river || distanceToPolyline(p, [river.from, river.to]) >= 5);
      const [a, b, c] = built.outline;
      const cells = (Math.hypot(b[0] - a[0], b[1] - a[1]) + 1) * (Math.hypot(c[0] - b[0], c[1] - b[1]) + 1);
      expect(cells).toBeCloseTo(bruteForce(size, [260, 235], angle, isOpen), 4);
      expect(built.outline.every(isOpen)).toBe(true);
    },
  );
});

describe('目印の建物の向き', () => {
  it('向きの指定が無ければ、敷地の中心に最も近い道路に沿わせる', () => {
    const near: Line = { from: [195, 200], to: [330, 225] };
    const far: Line = { from: [10, 330], to: [180, 200] };
    for (const lines of [
      [near, far],
      [far, near],
    ]) {
      const b = onlyBuilding(mapOf([zone(box(230, 240, 300, 280))], lines));
      expect(b.rotationRad).toBeCloseTo(Math.atan2(25, 135));
    }
  });

  it.each([
    ['縦', 205, 210, Math.PI / 2],
    ['横', 200, 215, 0],
  ])('敷地の中心から近い、%s の道路を選ぶ', (_, x, y, expected) => {
    // 中心は (250, 260)。近い方は 45m、遠い方は 50m 離れている
    const lines: Line[] = [
      { from: [x, 100], to: [x, 390] },
      { from: [100, y], to: [390, y] },
    ];
    const b = onlyBuilding(mapOf([zone(box(230, 240, 270, 280))], lines));
    expect(b.rotationRad).toBeCloseTo(expected);
  });

  it('回した建物の外周は、計画の四隅の中に収まる', () => {
    const project = mapOf([zone(box(200, 230, 270, 270), { rotationDeg: 25, buildingDesign: 'slab_tower' })]);
    const { outline } = planOf(project).built[0];
    const [cx, cy] = [(outline[0][0] + outline[2][0]) / 2, (outline[0][1] + outline[2][1]) / 2];
    const grown = outline.map(([x, y]): Vec => [cx + (x - cx) * 1.001, cy + (y - cy) * 1.001]);
    const ring = onlyBuilding(project).footprintPolygon ?? [];
    expect(ring.length).toBeGreaterThanOrEqual(4);
    expect(ring.every(([x, y]) => pointInPolygon(x, y, grown))).toBe(true);
  });

  it.each<[string, Vec, Vec, number]>([
    ['右', [345, 200], [345, 320], 0],
    ['下', [200, 325], [330, 325], 90],
    ['左', [205, 200], [205, 320], 180],
    ['上', [200, 205], [330, 205], -90],
  ])('%s に道路があれば、その側の壁を正面にする', (_, from, to, facing) => {
    const project = mapOf([zone(box(230, 230, 310, 290), { rotationDeg: 40 })], [{ from, to }]);
    const diff = ((onlyBuilding(project).facingRad ?? 0) * 180) / Math.PI - facing - 40;
    expect(Math.abs(((((diff + 180) % 360) + 360) % 360) - 180)).toBeLessThan(1e-6);
  });
});

describe('目印の建物を置かない生成', () => {
  it('建物を省く生成でも、敷地は広場になる', () => {
    const plan = planOf(mapOf([zone(box(20, 20, 80, 80))]));
    expect(plan.chunks.get('0,0')?.cells).toHaveLength(36);
    expect(buildProceduralEnvironment(mapOf([zone(box(20, 20, 80, 80))])).plazaPads.length).toBeGreaterThan(0);
  });
});
