import { describe, expect, it } from 'vitest';
import {
  BUS_STOP_BASE_HEIGHT,
  BUS_STOP_BASE_SIZE,
  BUS_STOP_BAY_LENGTH,
  BUS_STOP_BAY_WIDTH,
  BUS_STOP_CHAR_LENGTH,
  BUS_STOP_CHAR_WIDTH,
  BUS_STOP_END_MARGIN,
  BUS_STOP_LINE_WIDTH,
  BUS_STOP_POLE_DIAMETER,
  BUS_STOP_POLE_TOTAL_HEIGHT,
  BUS_STOP_SIGN_WIDTH,
  BUS_STOP_SPACING,
  BUS_STOP_TAPER_LENGTH,
  BUS_STOP_TOTAL_LENGTH,
  busStopCurbStrips,
  busStopMarkingPolygons,
  busStopMarkingShape,
  isFourLaneRoadProfile,
  overlapsBusStopDiamond,
  planBusStops,
  planEdgeBusStopSlots,
} from '../../../src/domain/road/busStops';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { buildBusStopPolesGroup, busStopShadowCasters } from '../../../src/map/roads/BusStopMesh';

/**
 * テスト用の直線エッジを持つ最小プロジェクトを生成する
 * @param profile 道路断面プロファイル
 * @param length エッジ長 [m]
 * @param options オプション
 * @param options.elevationMode 高度モード
 * @param options.onewayDirection 一方通行の向き
 * @returns マッププロジェクト
 */
function makeProject(
  profile: MapProject['edges'][number]['roadProfile'],
  length: number,
  options?: {
    elevationMode?: MapProject['edges'][number]['elevationMode'];
    onewayDirection?: 'forward' | 'backward';
  },
): MapProject {
  return {
    version: '3.0',
    spec: {
      name: 'test',
      description: 'bus stop test',
      chunksX: 2,
      chunksY: 2,
      seed: 1,
      hasCircularTrain: false,
      biomes: [],
    },
    nodes: [
      { id: 'n0', x: 0, y: 100, z: 0 },
      { id: 'n1', x: length, y: 100, z: 0 },
    ],
    edges: [
      {
        id: 'e0',
        kind: 'road',
        from: 'n0',
        to: 'n1',
        geometryType: 'line',
        roadProfile: profile,
        elevationMode: options?.elevationMode ?? 'ground',
        onewayDirection: options?.onewayDirection,
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
        controlPoints: [],
      },
    ],
    zoningAreas: [],
    terrainCells: [],
    objects: [],
  };
}

describe('busStops domain specs (パーツ1 & パーツ2)', () => {
  it('規格三面図の寸法（mm → m）が一致する', () => {
    expect(BUS_STOP_BAY_WIDTH).toBeCloseTo(2.2, 6);
    expect(BUS_STOP_BAY_LENGTH).toBeCloseTo(12.0, 6);
    expect(BUS_STOP_TAPER_LENGTH).toBeCloseTo(3.5, 6);
    expect(BUS_STOP_TOTAL_LENGTH).toBeCloseTo(15.5, 6);
    expect(BUS_STOP_LINE_WIDTH).toBeCloseTo(0.15, 6);
    expect(BUS_STOP_CHAR_LENGTH).toBeCloseTo(2.0, 6);
    expect(BUS_STOP_CHAR_WIDTH).toBeCloseTo(1.2, 6);

    expect(BUS_STOP_POLE_TOTAL_HEIGHT).toBeCloseTo(2.3, 6);
    expect(BUS_STOP_BASE_SIZE).toBeCloseTo(0.4, 6);
    expect(BUS_STOP_BASE_HEIGHT).toBeCloseTo(0.3, 6);
    expect(BUS_STOP_POLE_DIAMETER).toBeCloseTo(0.1, 6);
    expect(BUS_STOP_SIGN_WIDTH).toBeCloseTo(0.4, 6);
  });

  it('4車線以上の道路（R2_4L / R3_4L_MED / R4_6L_MED）のみを対象にする', () => {
    expect(isFourLaneRoadProfile('R1_1L')).toBe(false);
    expect(isFourLaneRoadProfile('R1_2L')).toBe(false);
    expect(isFourLaneRoadProfile('R2_4L')).toBe(true);
    expect(isFourLaneRoadProfile('R3_4L_MED')).toBe(true);
    expect(isFourLaneRoadProfile('R4_6L_MED')).toBe(true);

    expect(planEdgeBusStopSlots('e0', 'R1_2L', 300, true, undefined, [2.5, 2.5])).toEqual([]);
    expect(planEdgeBusStopSlots('e0', 'R4_6L_MED', 300, true, undefined, [2.5, 2.5]).length).toBeGreaterThan(0);
    expect(planEdgeBusStopSlots('e0', 'R2_4L', 300, false, undefined, [2.5, 2.5])).toEqual([]);
  });

  it('バス停と重複するひし形標示はバス停優先で除外される', () => {
    const [slot] = planEdgeBusStopSlots('e0', 'R2_4L', 200, true, 'forward', [2.5, 2.5]);
    const overlapping = {
      kind: 'diamond' as const,
      s: slot.zoneCenterS,
      offset: slot.bayCenterOffset,
      dir: slot.dir,
      polys: [],
    };
    const farAway = {
      kind: 'diamond' as const,
      s: slot.zoneCenterS + 50,
      offset: slot.bayCenterOffset,
      dir: slot.dir,
      polys: [],
    };
    const oppositeDir = {
      kind: 'diamond' as const,
      s: slot.zoneCenterS,
      offset: -slot.bayCenterOffset,
      dir: -slot.dir as 1 | -1,
      polys: [],
    };
    expect(overlapsBusStopDiamond(overlapping, [slot])).toBe(true);
    expect(overlapsBusStopDiamond(farAway, [slot])).toBe(false);
    expect(overlapsBusStopDiamond(oppositeDir, [slot])).toBe(false);
  });

  it('一定間隔で両側に配置され、交差点余白を確保する', () => {
    const length = 340;
    const slots = planEdgeBusStopSlots('e0', 'R2_4L', length, true, undefined, [2.5, 2.5]);
    const forward = slots.filter((s) => s.dir === 1);
    const backward = slots.filter((s) => s.dir === -1);

    expect(forward.length).toBeGreaterThanOrEqual(2);
    expect(backward.length).toBeGreaterThanOrEqual(2);

    // 同一方向の間隔が BUS_STOP_SPACING
    for (let i = 1; i < forward.length; i++) {
      expect(forward[i].zoneCenterS - forward[i - 1].zoneCenterS).toBeCloseTo(BUS_STOP_SPACING, 5);
    }

    // すべてのバス停（本体12m＋テーパー3.5m）が端から BUS_STOP_END_MARGIN 内側にある
    for (const s of slots) {
      const bayStart = s.zoneCenterS - s.dir * (BUS_STOP_BAY_LENGTH * 0.5 + BUS_STOP_TAPER_LENGTH);
      const bayEnd = s.zoneCenterS + s.dir * (BUS_STOP_BAY_LENGTH * 0.5);
      expect(Math.min(bayStart, bayEnd)).toBeGreaterThanOrEqual(BUS_STOP_END_MARGIN - 1e-6);
      expect(Math.max(bayStart, bayEnd)).toBeLessThanOrEqual(length - BUS_STOP_END_MARGIN + 1e-6);
    }
  });

  it('一方通行道路では進行方向側のみに配置する', () => {
    const fwd = planEdgeBusStopSlots('e0', 'R2_4L', 200, true, 'forward', [2.5, 2.5]);
    expect(fwd.length).toBeGreaterThan(0);
    expect(fwd.every((s) => s.dir === 1)).toBe(true);

    const bwd = planEdgeBusStopSlots('e0', 'R2_4L', 200, true, 'backward', [2.5, 2.5]);
    expect(bwd.length).toBeGreaterThan(0);
    expect(bwd.every((s) => s.dir === -1)).toBe(true);
  });

  it('短いエッジや歩道幅不足の側には配置しない', () => {
    expect(planEdgeBusStopSlots('e0', 'R2_4L', 40, true, undefined, [2.5, 2.5])).toEqual([]);
    const oneSide = planEdgeBusStopSlots('e0', 'R2_4L', 200, true, undefined, [0.5, 2.5]);
    expect(oneSide.length).toBeGreaterThan(0);
    expect(oneSide.every((s) => s.dir === 1)).toBe(true);
  });

  it('パーツ1路面標示ポリゴンが全幅2.2m・総延長15.5mに収まる', () => {
    const polys = busStopMarkingPolygons();
    expect(polys.length).toBeGreaterThan(15);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const poly of polys) {
      expect(poly.length).toBeGreaterThanOrEqual(3);
      for (const [x, y] of poly) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
    expect(maxX - minX).toBeCloseTo(BUS_STOP_BAY_WIDTH, 2);
    expect(maxY - minY).toBeCloseTo(BUS_STOP_TOTAL_LENGTH, 2);

    const [slot] = planEdgeBusStopSlots('e0', 'R3_4L_MED', 200, true, 'forward', [2.5, 2.5]);
    const shape = busStopMarkingShape(slot);
    expect(shape.kind).toBe('bus_stop');
    expect(shape.polys).toHaveLength(polys.length);

    const curbStrips = busStopCurbStrips(slot);
    expect(curbStrips).toHaveLength(6);
    expect(curbStrips.every((st) => st.kind === 'bus_stop_curb')).toBe(true);
  });

  it('planBusStops と BusStopMesh（パーツ2）が標識柱グループと影を返す', () => {
    const project = makeProject('R2_4L', 240);
    const stops = planBusStops(project, () => 0);
    expect(stops.length).toBeGreaterThanOrEqual(2);

    const group = buildBusStopPolesGroup(stops);
    expect(group).not.toBeNull();
    expect(group?.name).toBe('busStopPoles');
    expect(group?.children.length).toBe(3);

    const casters = busStopShadowCasters(stops[0]);
    expect(casters).toHaveLength(2);
    expect(casters[0].height).toBeCloseTo(BUS_STOP_BASE_HEIGHT, 6);
    expect(casters[1].height).toBeCloseTo(BUS_STOP_POLE_TOTAL_HEIGHT, 6);

    expect(buildBusStopPolesGroup([])).toBeNull();
  });

  it('高架の4車線道路にはバス停を生成しない', () => {
    const project = makeProject('R2_4L', 240, { elevationMode: 'viaduct' });
    expect(planBusStops(project, () => 0)).toEqual([]);
  });

  it('カーブしている区間にはバス停を生成しない', () => {
    const curved: Array<[number, number]> = [
      [0, 0],
      [25, 0],
      [38, 12],
      [50, 35],
      [80, 55],
    ];
    const slots = planEdgeBusStopSlots('e_curve', 'R2_4L', 100, true, 'forward', [2.5, 2.5], curved);
    expect(slots).toEqual([]);
  });
});
