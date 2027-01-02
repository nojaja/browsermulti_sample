import { describe, expect, it } from 'vitest';
import { planBuildingSignage } from '../../../src/domain/placement/buildingSignage';
import { collectCrowRoostCandidates } from '../../../src/domain/placement/crowRoosts';
import { glassGlareWindowBands } from '../../../src/domain/placement/glassGlare';
import { buildProceduralEnvironment, MAX_BUILDING_HEIGHT } from '../../../src/domain/placement/proceduralStructures';
import { buildingShadowCasters } from '../../../src/domain/placement/projectedShadow';
import { roofTopRings, roofTopZ } from '../../../src/domain/placement/roofRings';
import { insideDistance, roofFinishOf } from '../../../src/domain/placement/rooftopPlan';
import { createBuildingsForSpan } from '../../../src/domain/placement/structures/BuildingFootprint';
import type { BuildingDesign } from '../../../src/domain/placement/structures/buildings/BuildingDesign';
import {
  BalconyMansion,
  LowRiseShop,
  PencilBuilding,
  PodiumTower,
  SetbackOffice,
  SteppedOffice,
} from '../../../src/domain/placement/structures/buildings/downtownDesigns';
import { standardDesign } from '../../../src/domain/placement/structures/buildings/standardDesigns';
import { pickBuildingDesign } from '../../../src/domain/placement/structures/buildings/streetscapes';
import type { ProceduralBuildingDescriptor, RoadSegmentRef } from '../../../src/domain/placement/structures/StructureTypes';
import { srgbHexToLinear } from '../../../src/domain/road/roadMarkings';
import type { Streetscape } from '../../../src/domain/schema/mapSchema';
import { buildProceduralBuildingsMesh } from '../../../src/map/geometry/ProceduralMeshBuilder';
import { buildBuildingCollisionBoxes } from '../../../src/map/runtime/BuildingTileRaster';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/** 建物の条件 */
interface SiteCase {
  span?: [number, number];
  hash?: number;
  mult?: number;
  facing?: number;
  roads?: RoadSegmentRef[];
}

/**
 * チャンク (0, 0) のブロック (3, 4) を左上とする敷地に建物を作る
 * @param design 建物の型
 * @param c 条件
 * @returns 建物
 */
function build(design: BuildingDesign, c: SiteCase = {}): ProceduralBuildingDescriptor[] {
  const { span = [2, 2], hash = 0, mult = 1.5, facing = Math.PI / 2, roads = [] } = c;
  return createBuildingsForSpan(
    {
      project: { ...createTestMapProject({ chunksX: 1, chunksY: 1 }), nodes: [], edges: [] },
      nodeMap: new Map(),
      surface: undefined,
      cx: 0,
      cy: 0,
      bx: 3,
      by: 4,
      span,
      heightMultiplier: mult,
      facingRad: facing,
      hash,
      roadSegments: roads,
      grassOut: undefined,
    },
    design,
  );
}

/**
 * 地面から最上層までの高さ
 * @param b 建物
 * @returns 高さ [m]
 */
const heightOf = (b: ProceduralBuildingDescriptor): number => roofTopZ(b) - b.baseZ;

/**
 * 最も奥まった層の後退量
 * @param b 建物
 * @returns 後退量 [m]
 */
const setbackOf = (b: ProceduralBuildingDescriptor): number => Math.max(...b.layers.map((l) => l.setbackMeters ?? 0));

const HASHES = Array.from({ length: 60 }, (_, i) => i * 7919 + 13);

describe('建物の型の継承関係', () => {
  it('派生した型は元の種別を引き継ぐ', () => {
    expect(new PencilBuilding().kind).toBe(standardDesign('commercial_building').kind);
    expect(new LowRiseShop().kind).toBe('commercial_building');
    for (const design of [new SetbackOffice(), new PodiumTower()]) {
      expect(design).toBeInstanceOf(SteppedOffice);
      expect(design.kind).toBe('office_building');
    }
  });
});

describe('ペンシルビル', () => {
  it('表通りに沿って敷地を分け、棟の間を 0.4m 空ける', () => {
    const lots = build(new PencilBuilding(), { span: [2, 1] });
    expect(lots.length).toBeGreaterThan(1);
    for (const [i, lot] of lots.entries()) {
      expect(lot.d).toBeCloseTo(8, 9);
      expect(lot.w).toBeGreaterThanOrEqual(4.4 - 1e-9);
      expect(lot.collisionParts).toEqual([{ x: lot.x, y: lot.y, w: lot.w, d: lot.d }]);
      if (i > 0) {
        expect(lot.x - lot.w / 2 - (lots[i - 1].x + lots[i - 1].w / 2)).toBeCloseTo(0.4, 9);
      }
    }
    expect(lots[0].x - lots[0].w / 2).toBeCloseTo(31, 9);
    const last = lots[lots.length - 1];
    expect(last.x + last.w / 2).toBeCloseTo(49, 9);
  });

  it('東西を向く敷地は南北に分ける', () => {
    const lots = build(new PencilBuilding(), { span: [1, 2], facing: 0 });
    expect(lots.length).toBeGreaterThan(1);
    expect(new Set(lots.map((l) => l.x)).size).toBe(1);
    expect(new Set(lots.map((l) => l.y)).size).toBe(lots.length);
  });

  it('間口が足りなければ分けない', () => {
    expect(build(new PencilBuilding(), { span: [1, 1] })).toHaveLength(1);
    expect(build(new PencilBuilding(), { span: [1, 2] })).toHaveLength(1);
  });

  it('斜めの道路で切った敷地も、はみ出さず重ならないように分ける', () => {
    const roads: RoadSegmentRef[] = [{ x0: 140, y0: -30, x1: -60, y1: 170 }];
    const whole = build(standardDesign('warehouse'), { span: [3, 2], roads })[0];
    const ring = whole.footprintPolygon ?? [];
    expect(ring.length).toBeGreaterThan(4);
    const lots = build(new PencilBuilding(), { span: [3, 2], roads });
    expect(lots.length).toBeGreaterThan(1);
    for (const [i, lot] of lots.entries()) {
      for (const p of lot.footprintPolygon ?? []) expect(insideDistance(ring, p)).toBeGreaterThan(-1e-6);
      if (i > 0) expect(lot.x - lot.w / 2).toBeGreaterThan(lots[i - 1].x + lots[i - 1].w / 2);
    }
  });

  it('壁は 4 種類、隣り合う棟の高さも変わる', () => {
    const all = HASHES.flatMap((hash) => build(new PencilBuilding(), { hash }));
    expect(new Set(all.map((b) => b.layers.find((l) => l.role === 'mid')?.moduleId)).size).toBe(4);
    expect(new Set(all.map(heightOf)).size).toBeGreaterThan(4);
  });
});

describe('低層店舗', () => {
  it('2〜3 階建てで、看板階を持たない', () => {
    for (const b of HASHES.flatMap((hash) => build(new LowRiseShop(), { hash, mult: 1.25 }))) {
      expect(b.layers.some((l) => l.role === 'lower')).toBe(false);
      expect(heightOf(b)).toBeGreaterThan(7);
      expect(heightOf(b)).toBeLessThan(12);
    }
  });
});

describe('上階が後退するビル', () => {
  it.each([new SetbackOffice(), new PodiumTower()])('後退量は短辺の 22%% 以下で、上へ行くほど細くなる', (design) => {
    for (const mult of [0.5, 1, 2.5]) {
      for (const b of HASHES.flatMap((hash) => build(design, { hash, mult }))) {
        expect(setbackOf(b)).toBeLessThanOrEqual(Math.min(b.w, b.d) * 0.22 + 1e-9);
        expect(heightOf(b)).toBeLessThanOrEqual(MAX_BUILDING_HEIGHT + 1e-9);
        const setbacks = b.layers.map((l) => l.setbackMeters ?? 0);
        expect(setbacks).toEqual([...setbacks].sort((p, q) => p - q));
        for (const [i, l] of b.layers.slice(1).entries()) {
          expect(l.zBottom).toBeCloseTo(b.layers[i].zBottom + b.layers[i].height, 9);
        }
      }
    }
  });

  it('階数があれば必ず後退し、低層部＋塔は塔のほうが高い', () => {
    for (const b of HASHES.flatMap((hash) => build(new SetbackOffice(), { hash }))) {
      expect(setbackOf(b)).toBeGreaterThan(0);
    }
    for (const b of HASHES.flatMap((hash) => build(new PodiumTower(), { hash, mult: 2 }))) {
      const mids = b.layers.filter((l) => l.role === 'mid');
      expect(mids).toHaveLength(2);
      expect(mids[1].repeatY).toBeGreaterThan(mids[0].repeatY);
    }
  });

  const [tower] = build(new PodiumTower(), { hash: 13, mult: 2 });
  const setback = setbackOf(tower);
  const step = tower.layers.find((l) => (l.setbackMeters ?? 0) > 0)?.zBottom ?? 0;

  it('影は段ごとに落とす', () => {
    const [base, upper, ...rest] = buildingShadowCasters(tower);
    expect(rest).toEqual([]);
    expect(base.height).toBeCloseTo(step, 9);
    expect(upper.baseHeight).toBeCloseTo(step, 9);
    expect(upper.height).toBeCloseTo(roofTopZ(tower) + tower.roofHeight, 9);
  });

  it('当たり判定も段ごとに持ち、塔の範囲だけを高くする', () => {
    const [base, upper, ...rest] = buildBuildingCollisionBoxes(tower);
    expect(rest).toEqual([]);
    expect(base.maxX - base.minX).toBeCloseTo(tower.w, 9);
    expect(base.topZ).toBeCloseTo(step, 9);
    expect(upper.maxX - upper.minX).toBeCloseTo(tower.w - setback * 2, 9);
    expect(upper.topZ).toBeCloseTo(roofTopZ(tower) + tower.roofHeight, 9);
  });

  it('壁の看板と窓の照り返しは、後退していない段にだけ付ける', () => {
    const surfaces = {
      /** @returns どこも歩道 */
      isSidewalk: () => true,
      /** @returns 車道なし */
      isRoad: () => false,
    };
    for (const b of HASHES.flatMap((hash) => build(new PodiumTower(), { hash, mult: 2 }))) {
      const top = b.layers.find((l) => (l.setbackMeters ?? 0) > 0)?.zBottom ?? 0;
      for (const sign of planBuildingSignage([b], surfaces)) expect(sign.zTop).toBeLessThanOrEqual(top + 1e-9);
      for (const [, z] of glassGlareWindowBands(b)) expect(z).toBeLessThanOrEqual(top - b.baseZ + 1e-9);
    }
  });

  it('後退した段の床も、屋上と同じ防水面の色で描く', () => {
    const geometry = buildProceduralBuildingsMesh([tower], null, null, { roofFinish: true })?.geometry;
    const [pos, color] = [geometry?.getAttribute('position'), geometry?.getAttribute('color')];
    const want = srgbHexToLinear(roofFinishOf(tower).colorHex);
    let terrace = 0;
    for (let i = 0; i < (pos?.count ?? 0); i += 3) {
      if (![0, 1, 2].every((k) => Math.abs((pos?.getY(i + k) ?? 0) - step) < 1e-4)) continue;
      expect(color?.getX(i)).toBeCloseTo(want[0], 4);
      expect(color?.getZ(i)).toBeCloseTo(want[2], 4);
      terrace++;
    }
    expect(terrace).toBeGreaterThan(0);
  });

  it('カラスは塔の屋上に止まり、60m を超える屋上には止まらない', () => {
    const [low] = build(new PodiumTower(), { hash: 13, mult: 1 });
    const [roost] = collectCrowRoostCandidates([low], [], () => 0);
    expect(insideDistance(roofTopRings(low)[0], [roost.x, roost.y])).toBeGreaterThan(0);
    expect(heightOf(tower)).toBeGreaterThan(60);
    expect(collectCrowRoostCandidates([tower], [], () => 0)).toEqual([]);
  });
});

describe('街並みごとの型の選び方', () => {
  /**
   * 選ばれた型の名前と回数
   * @param streetscape 街並み
   * @param mult 高さ倍率
   * @param span 敷地
   * @returns 名前ごとの回数
   */
  const tally = (streetscape: Streetscape | undefined, mult = 1, span: [number, number] = [2, 2]) => {
    const out: Record<string, number> = {};
    for (let i = 0; i < 2000; i++) {
      const { name } = pickBuildingDesign(
        'office_building',
        streetscape,
        { span, heightMultiplier: mult },
        i * 7919,
      ).constructor;
      out[name] = (out[name] ?? 0) + 1;
    }
    return out;
  };

  it('街並みの指定が無いか未知なら、従来の型だけを使う', () => {
    expect(tally(undefined)).toEqual({ OfficeBuilding: 2000 });
    expect(tally('unknown' as Streetscape)).toEqual({ OfficeBuilding: 2000 });
  });

  it('指定した街並みでは全ての型が現れ、多い型が街ごとに違う', () => {
    const [town, hill] = [tally('electric_town'), tally('hillside')];
    for (const street of ['electric_town', 'hillside'] as const) {
      const names = [tally(street), tally(street, 1, [1, 1])].flatMap((t) => Object.keys(t));
      const expected = [
        'ConcreteBuilding',
        'LouverOffice',
        'LowRiseShop',
        'OfficeBuilding',
        'PencilBuilding',
        'PodiumTower',
        'SetbackOffice',
        ...(street === 'electric_town' ? ['SignboardBuilding'] : []),
      ];
      expect([...new Set(names)].sort()).toEqual(expected);
    }
    expect(town.PencilBuilding).toBeGreaterThan(hill.PencilBuilding);
    expect(hill.SetbackOffice + hill.PodiumTower).toBeGreaterThan(town.SetbackOffice + town.PodiumTower);
  });

  it('繁華街は看板の壁とペンシルビルが多く、オフィス街には低層店舗と看板が出ない', () => {
    const [night, office, town] = [tally('nightlife'), tally('business_tower'), tally('electric_town')];
    expect(night.SignboardBuilding).toBeGreaterThan(town.SignboardBuilding);
    expect(night.PencilBuilding).toBeGreaterThan(town.PencilBuilding);
    for (const span of [
      [1, 1],
      [2, 2],
      [3, 3],
    ] as Array<[number, number]>) {
      const names = Object.keys(tally('business_tower', 1, span));
      expect(names.filter((n) => /LowRise|Signboard|Pencil/.test(n))).toEqual([]);
    }
    expect(office.PodiumTower).toBeGreaterThan(office.OfficeBuilding);
  });

  it('条件に合わない型は選ばない', () => {
    expect(tally('hillside', 2, [1, 1])).not.toHaveProperty('LowRiseShop');
    expect(tally('hillside', 1, [2, 2])).not.toHaveProperty('LowRiseShop');
    expect(tally('hillside', 1, [3, 2])).not.toHaveProperty('PencilBuilding');
    expect(tally('hillside', 0.5)).not.toHaveProperty('SetbackOffice');
    expect(tally('hillside', 2, [2, 1])).not.toHaveProperty('PodiumTower');
  });

  it('マンションはバルコニーの付く型にし、戸建て・倉庫・駅は変えない', () => {
    const at = { span: [1, 1] as [number, number], heightMultiplier: 1 };
    expect(pickBuildingDesign('mansion_building', 'electric_town', at, 5)).toBeInstanceOf(BalconyMansion);
    expect(pickBuildingDesign('mansion_building', undefined, at, 5)).toBe(standardDesign('mansion_building'));
    const site = { span: [1, 1] as [number, number], heightMultiplier: 1 };
    for (const kind of ['detached_house', 'warehouse', 'station_complex'] as const) {
      expect(pickBuildingDesign(kind, 'electric_town', site, 5)).toBe(standardDesign(kind));
    }
  });
});

describe('マップへの適用', () => {
  /**
   * 1 つの区域が全体を覆うマップの建物
   * @param streetscape 街並み
   * @returns 建物
   */
  const buildingsWith = (streetscape?: Streetscape) =>
    buildProceduralEnvironment({
      ...createTestMapProject({ chunksX: 2, chunksY: 2 }),
      nodes: [],
      edges: [],
      zoningAreas: [
        {
          id: 'z',
          priority: 1,
          biome: 'b',
          archetype: 'office',
          heightMultiplier: 1,
          density: 1,
          seed: 1,
          polygon: [
            [0, 0],
            [400, 0],
            [400, 400],
            [0, 400],
          ],
          ...(streetscape ? { streetscape } : {}),
        },
      ],
    }).buildings;

  it('街並みを指定した区域は小さな建物が増え、2 回作っても同じになる', () => {
    const [plain, town] = [buildingsWith(), buildingsWith('electric_town')];
    expect(town.length).toBeGreaterThan(plain.length);
    expect(buildingsWith('electric_town')).toEqual(town);
    expect(plain.every((b) => setbackOf(b) === 0)).toBe(true);
    expect(town.some((b) => setbackOf(b) > 0)).toBe(true);
  });
});
