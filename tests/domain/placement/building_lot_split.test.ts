import { describe, expect, it } from 'vitest';
import {
  buildRoundedBarrelPolygon,
  createBuildingsForSpan,
} from '../../../src/domain/placement/structures/BuildingFootprint';
import {
  BuildingDesign,
  type LayerSite,
  type PlanRect,
} from '../../../src/domain/placement/structures/buildings/BuildingDesign';
import { hashInt } from '../../../src/domain/placement/structures/StructureCatalog';
import type {
  BuildingKind,
  ProceduralBuildingDescriptor,
  ProceduralBuildingLayer,
  RoadSegmentRef,
  RoofShape,
} from '../../../src/domain/placement/structures/StructureTypes';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/** 平面と棟数を直接決められる、試験用の建物の型 */
class LotDesign extends BuildingDesign {
  readonly kind: BuildingKind = 'commercial_building';
  /** 層を積むときに受け取った短辺 */
  readonly shortSides: number[] = [];

  /**
   * @param rect 建物の平面
   * @param lots 敷地を分ける数
   * @param hasBlindSides 隣に面した壁を窓なしにするか
   */
  constructor(
    private readonly rect: PlanRect,
    private readonly lots: number,
    override readonly hasBlindSides = false,
  ) {
    super();
  }

  /**
   * 中層階のモジュール
   * @returns モジュール ID
   */
  protected midModuleId(): string {
    return 'mid';
  }

  /**
   * 中層階の階数
   * @returns 階数
   */
  protected midFloors(): number {
    return 1;
  }

  /**
   * 決めておいた平面
   * @returns 平面
   */
  override plan(): PlanRect {
    return this.rect;
  }

  /**
   * 決めておいた棟数
   * @returns 棟数
   */
  override lotCount(): number {
    return this.lots;
  }

  /**
   * 棟のハッシュを、そのまま色として返す
   * @param hash ハッシュ値
   * @returns 色
   */
  override wallColor(hash: number): number {
    return hash;
  }

  /**
   * 高さがちょうど 0.05m の層と、それより高い層を積む
   * @param _roof 屋根の形
   * @param site 条件
   * @returns 層
   */
  override buildLayers(_roof: RoofShape, site: LayerSite): ProceduralBuildingLayer[] {
    this.shortSides.push(site.shortSide);
    const layer = { role: 'mid' as const, moduleId: 'mid', zBottom: 0, repeatY: 1, insetMeters: 0 };
    return [
      { ...layer, height: 0.05 },
      { ...layer, height: 6 },
    ];
  }
}

const HASH = 77;

/**
 * チャンク (1, 2) のブロック (3, 4)（中心は (235, 445)）に建てる
 * @param design 建物の型
 * @param facingRad 正面の向き
 * @param roadSegments 周りの道路
 * @returns 建物
 */
function buildLots(
  design: BuildingDesign,
  facingRad: number,
  roadSegments: RoadSegmentRef[] = [],
): ProceduralBuildingDescriptor[] {
  const project = { ...createTestMapProject({ chunksX: 1, chunksY: 1 }), nodes: [], edges: [] };
  const at = { cx: 1, cy: 2, bx: 3, by: 4, span: [1, 1] as [number, number], heightMultiplier: 1 };
  const site = { project, nodeMap: new Map(), surface: undefined, ...at, facingRad };
  return createBuildingsForSpan({ ...site, hash: HASH, roadSegments, grassOut: undefined }, design);
}

/** 南向き（東西に並べる）・東向き（南北に並べる） */
const [SOUTH, EAST] = [Math.PI / 2, 0];

describe('敷地を表通りに沿って分ける', () => {
  it.each([
    ['東西', SOUTH, { w: 20.8, d: 9 }],
    ['南北', EAST, { w: 9, d: 20.8 }],
  ])('%sに、0.4m ずつ空けて同じ幅で 3 棟並べる', (_label, facing, size) => {
    const design = new LotDesign({ x: 235, y: 445, ...size }, 3);
    const lots = buildLots(design, facing);
    const alongX = facing === SOUTH;
    expect(lots).toHaveLength(3);
    lots.forEach((lot, i) => {
      const [along, across] = alongX ? [lot.x - 235, lot.y - 445] : [lot.y - 445, lot.x - 235];
      const [width, depth] = alongX ? [lot.w, lot.d] : [lot.d, lot.w];
      expect(along).toBeCloseTo((i - 1) * (20 / 3 + 0.4), 9);
      expect(across).toBeCloseTo(0, 9);
      expect(width).toBeCloseTo(20 / 3, 9);
      expect(depth).toBeCloseTo(9, 9);
      expect(lot).toMatchObject({ footprintShape: 'box', colorHex: hashInt(HASH, i, 1, 0) });
      expect(lot).not.toHaveProperty('footprintPolygon');
    });
    // 上の階の後退は、短い方の辺を基準にする
    expect(design.shortSides).toHaveLength(3);
    design.shortSides.forEach((side) => expect(side).toBeCloseTo(20 / 3, 9));
  });

  it.each([
    ['面積が 20 平方メートルに足りない', { w: 9.4, d: 4.2 }],
    ['幅が 4m に足りない', { w: 8.2, d: 9 }],
    ['奥行が 4m に足りない', { w: 16.4, d: 3.9 }],
  ])('分けた敷地の%sなら、分けずに 1 棟にする', (_label, size) => {
    const lots = buildLots(new LotDesign({ x: 235, y: 445, ...size }, 2), SOUTH);
    expect(lots).toHaveLength(1);
    expect(lots[0]).toMatchObject({ x: 235, y: 445, ...size, colorHex: HASH });
  });

  it('斜めの道路で角を落とした敷地は、角の形を残して分ける', () => {
    const road = { x0: 340, y0: 360, x1: 140, y1: 560 };
    const rect = { x: 235, y: 445, w: 12.4, d: 9 };
    const whole = buildLots(new LotDesign(rect, 1), SOUTH, [road])[0];
    const lots = buildLots(new LotDesign(rect, 2), SOUTH, [road]);
    expect(whole.footprintPolygon).toHaveLength(5);
    expect(lots.map((lot) => lot.footprintPolygon?.length)).toEqual([4, 5]);
    // 角を落とした頂点は、分けた後も同じ位置に残る
    const corners = (whole.footprintPolygon ?? []).filter(([x, y]) => x > 235.5 && y > 444);
    expect(corners).toHaveLength(2);
    for (const corner of corners) {
      expect(lots[1].footprintPolygon?.some(([x, y]) => Math.hypot(x - corner[0], y - corner[1]) < 1e-9)).toBe(true);
    }
  });
});

describe('建物の細部', () => {
  it('隣に面した壁を窓なしにする型だけ、その壁の一覧を用意する', () => {
    const rect = { x: 235, y: 445, w: 8, d: 8 };
    expect(buildLots(new LotDesign(rect, 1, true), SOUTH)[0].blindSides).toEqual([]);
    expect(buildLots(new LotDesign(rect, 1), SOUTH)[0]).not.toHaveProperty('blindSides');
  });

  it('高さが 0.05m 以下の層は作らない', () => {
    const [building] = buildLots(new LotDesign({ x: 235, y: 445, w: 8, d: 8 }, 1), SOUTH);
    expect(building.layers.map((layer) => layer.height)).toEqual([6]);
  });

  it('樽形の角は、短い辺の半分の 45% だけ落とす', () => {
    const expected = [
      [-7.75, 5],
      [7.75, 5],
      [10, 2.75],
      [10, -2.75],
      [7.75, -5],
      [-7.75, -5],
      [-10, -2.75],
      [-10, 2.75],
    ];
    expect(buildRoundedBarrelPolygon(0, 0, 20, 10)).toEqual(expected);
    expect(buildRoundedBarrelPolygon(30, 50, 20, 10)).toEqual(expected.map(([x, y]) => [30 + x, 50 + y]));
  });
});
