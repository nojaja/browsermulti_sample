import { describe, expect, it } from 'vitest';
import {
  buildParkingLotDescriptor,
  computeBuildingHeightAboveBase,
  hasSufficientParkingSpace,
  isReplaceableByParking,
  PARKING_HIGH_RISE_HEIGHT_METERS,
  PARKING_REPLACE_PROBABILITY_MOD,
  parkingLocalToWorld,
  parkingRectsOverlap,
  resolveParkingRoadFacing,
  shouldReplaceBuildingWithParking,
} from '../../../src/domain/placement/parkingLots';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import { getProjectParkingLots } from '../../../src/domain/placement/streetFront';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { buildParkingLotsMesh } from '../../../src/map/roads/ParkingLotMesh';
import { readTestMapProject } from '../../helpers/map/testMaps';

describe('parkingLots', () => {
  it('computes building height above baseZ accurately', () => {
    const h = computeBuildingHeightAboveBase({
      kind: 'office_building',
      baseZ: 10,
      layers: [
        { zBottom: 8, height: 2 },
        { zBottom: 10, height: 4 },
        { zBottom: 14, height: 12.8 },
      ],
    });
    expect(h).toBeCloseTo(16.8, 5);
  });

  it('excludes high-rise buildings and station complexes from parking replacement', () => {
    const lowRise = {
      kind: 'commercial_building',
      baseZ: 0,
      layers: [{ zBottom: 0, height: PARKING_HIGH_RISE_HEIGHT_METERS - 2 }],
    };
    const highRise = {
      kind: 'office_building',
      baseZ: 0,
      layers: [{ zBottom: 0, height: PARKING_HIGH_RISE_HEIGHT_METERS }],
    };
    const station = {
      kind: 'station_complex',
      baseZ: 0,
      layers: [{ zBottom: 0, height: 10 }],
    };

    expect(isReplaceableByParking(lowRise)).toBe(true);
    expect(isReplaceableByParking(highRise)).toBe(false);
    expect(isReplaceableByParking(station)).toBe(false);
    expect(shouldReplaceBuildingWithParking(highRise, 0)).toBe(false);
    expect(shouldReplaceBuildingWithParking(station, 0)).toBe(false);
  });

  it('replaces eligible buildings deterministically at a low probability', () => {
    const eligible = {
      kind: 'commercial_building',
      baseZ: 0,
      layers: [{ zBottom: 0, height: 12 }],
    };
    let replaced = 0;
    const total = PARKING_REPLACE_PROBABILITY_MOD * 10;
    for (let h = 0; h < total; h++) {
      if (shouldReplaceBuildingWithParking(eligible, h)) replaced++;
    }
    expect(replaced).toBe(10);
    expect(replaced / total).toBeGreaterThan(0);
    expect(replaced / total).toBeLessThanOrEqual(0.1);
  });

  it('transforms local coordinates (+Y facing road) to world coordinates', () => {
    // facingRad = π/2 -> 道路側は +Y
    const [wx1, wy1] = parkingLocalToWorld(100, 200, Math.PI / 2, 0, 5);
    expect(wx1).toBeCloseTo(100, 5);
    expect(wy1).toBeCloseTo(205, 5);

    // facingRad = 0 -> 道路側は +X
    const [wx2, wy2] = parkingLocalToWorld(100, 200, 0, 0, 5);
    expect(wx2).toBeCloseTo(105, 5);
    expect(wy2).toBeCloseTo(200, 5);
  });

  it('builds parking lot descriptors with stalls, sign, pay machine, and lights', () => {
    const lot = buildParkingLotDescriptor({
      cx: 0,
      cy: 0,
      bx: 2,
      by: 3,
      x: 20,
      y: 30,
      w: 18,
      d: 8,
      baseZ: 1.5,
      facingRad: Math.PI / 2,
      hash: 128,
    });
    expect(lot.stalls.length).toBeGreaterThanOrEqual(5);
    expect(lot.lightPositions).toHaveLength(2);
    expect(lot.signPos.localY).toBeGreaterThan(0);
    expect(lot.payMachinePos.localY).toBeLessThan(lot.signPos.localY);
  });

  it('replaces some non-high-rise buildings in buildProceduralEnvironment without emitting building collisions', () => {
    const base = readTestMapProject('shibuya');
    const project = { ...base, spec: { ...base.spec, seed: 1 } };
    const env = buildProceduralEnvironment(project, { includeVisualDetails: true });
    expect(env.parkingLots.length).toBeGreaterThan(0);
    // 高層ビルは残っており、パーキングは建物の総数より少ない（低確率）
    expect(env.parkingLots.length).toBeLessThan(env.buildings.length);

    // 同じブロック (cx, cy, bx, by) に建物とパーキングが同時に存在しないこと
    const buildingKeys = new Set(env.buildings.map((b) => `${b.cx},${b.cy},${b.bx},${b.by}`));
    for (const p of env.parkingLots) {
      expect(buildingKeys.has(`${p.cx},${p.cy},${p.bx},${p.by}`)).toBe(false);
    }
  });

  it('builds a combined vertex-colored mesh for parking lots and returns null for empty list', () => {
    expect(buildParkingLotsMesh([])).toBeNull();
    const lot = buildParkingLotDescriptor({
      cx: 0,
      cy: 0,
      bx: 1,
      by: 1,
      x: 10,
      y: 10,
      w: 16,
      d: 8,
      baseZ: 0,
      facingRad: Math.PI / 2,
      hash: 16,
    });
    const mesh = buildParkingLotsMesh([lot]);
    expect(mesh).not.toBeNull();
    expect(mesh?.name).toBe('parkingLots');
    expect(mesh?.userData.noOcclusion).toBe(true);
    const posAttr = mesh?.geometry.getAttribute('position');
    expect(posAttr?.count ?? 0).toBeGreaterThan(0);
    expect(mesh?.geometry.getAttribute('color')?.count).toBe(posAttr?.count);
    expect(mesh?.geometry.getAttribute('normal')?.count).toBe(posAttr?.count);

    // 中心座標 (lot.x, lot.y) を基準としてフットプリント範囲内に収まっていること
    let minX = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let minZ = Number.POSITIVE_INFINITY;
    let maxZ = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < (posAttr?.count ?? 0); i++) {
      const vx = posAttr?.getX(i) ?? 0;
      const vz = posAttr?.getZ(i) ?? 0; // Three.js Z = ワールド Y
      if (vx < minX) minX = vx;
      if (vx > maxX) maxX = vx;
      if (vz < minZ) minZ = vz;
      if (vz > maxZ) maxZ = vz;
    }
    expect(minX).toBeGreaterThanOrEqual(lot.x - lot.w * 0.5 - 0.15);
    expect(maxX).toBeLessThanOrEqual(lot.x + lot.w * 0.5 + 0.15);
    expect(minZ).toBeGreaterThanOrEqual(lot.y - lot.d * 0.5 - 0.15);
    expect(maxZ).toBeLessThanOrEqual(lot.y + lot.d * 0.5 + 0.15);
  });

  it('excludes non-box and road-clipped polygon buildings from parking replacement', () => {
    expect(
      isReplaceableByParking({
        kind: 'commercial_building',
        baseZ: 0,
        layers: [{ zBottom: 0, height: 10 }],
        footprintShape: 'tetromino_l',
      }),
    ).toBe(false);
    expect(
      isReplaceableByParking({
        kind: 'commercial_building',
        baseZ: 0,
        layers: [{ zBottom: 0, height: 10 }],
        footprintShape: 'box',
        footprintPolygon: [
          [0, 0],
          [10, 0],
          [10, 8],
          [0, 10],
        ],
      }),
    ).toBe(false);
  });

  it('enforces road adjacency, non-overlap, minimum space, and entrance facing toward road', () => {
    // 水平道路: y = 0, clearanceHalf = 8
    const road = [{ x0: -100, y0: 0, x1: 100, y1: 0, clearanceHalf: 8 }];
    // 北側に隣接する矩形（中心 y = 13, d = 8 -> 南端 y = 9 -> 道路側 facingRad = -π/2）
    const northFacing = resolveParkingRoadFacing({ x: 0, y: 13, w: 12, d: 8 }, road);
    expect(northFacing).toBeCloseTo(-Math.PI * 0.5, 5);

    // 道路に重なっている矩形 -> null
    expect(resolveParkingRoadFacing({ x: 0, y: 5, w: 12, d: 8 }, road)).toBeNull();

    // 道路から遠い内陸矩形 -> null
    expect(resolveParkingRoadFacing({ x: 0, y: 40, w: 12, d: 8 }, road)).toBeNull();

    // 高架道路（clearanceHalf 未定義）のみ -> null
    expect(resolveParkingRoadFacing({ x: 0, y: 13, w: 12, d: 8 }, [{ x0: -100, y0: 0, x1: 100, y1: 0 }])).toBeNull();

    // スペース不足 -> null
    expect(hasSufficientParkingSpace(4.0, 8.0, -Math.PI * 0.5)).toBe(false);
    expect(resolveParkingRoadFacing({ x: 0, y: 13, w: 4.0, d: 8.0 }, road)).toBeNull();
  });

  it('ensures no generated parking lot overlaps any building collision part', () => {
    const project = readTestMapProject('shibuya');
    const env = buildProceduralEnvironment(project, { includeVisualDetails: true });
    for (const p of env.parkingLots) {
      for (const b of env.buildings) {
        for (const part of b.collisionParts) {
          expect(parkingRectsOverlap(p, part, 0)).toBe(false);
        }
      }
    }
  });

  it('caches project parking lots matching visual procedural environment', () => {
    const project = readTestMapProject('shibuya');
    const env = buildProceduralEnvironment(project, { includeVisualDetails: true });
    const cached1 = getProjectParkingLots(project);
    const cached2 = getProjectParkingLots(project);

    expect(cached1).toBe(cached2);
    expect(cached1).toHaveLength(env.parkingLots.length);
    for (let i = 0; i < cached1.length; i++) {
      expect(cached1[i].x).toBeCloseTo(env.parkingLots[i].x, 5);
      expect(cached1[i].y).toBeCloseTo(env.parkingLots[i].y, 5);
      expect(cached1[i].facingRad).toBeCloseTo(env.parkingLots[i].facingRad, 5);
      expect(cached1[i].stalls).toHaveLength(env.parkingLots[i].stalls.length);
    }
  });

  it('spawns 0 to 2 unoccupied parked vehicles per parking lot deterministically', () => {
    const base = readTestMapProject('shibuya');
    const project = { ...base, spec: { ...base.spec, seed: 1 } };
    const lots = getProjectParkingLots(project);
    expect(lots.length).toBeGreaterThan(0);

    const config = {
      mapId: 'shibuya' as const,
      mode: 'points' as const,
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    };

    const worldA = new WorldState(config, { project, seed: 12345 });
    const worldB = new WorldState(config, { project, seed: 12345 });

    const parkedA = Array.from(worldA.vehicles.values()).filter((v) => v.category !== 'train');
    const parkedB = Array.from(worldB.vehicles.values()).filter((v) => v.category !== 'train');

    // 同じシードでは完全に同一の配置になる
    expect(parkedA.map((v) => ({ category: v.category, x: v.x, y: v.y, angle: v.angle }))).toEqual(
      parkedB.map((v) => ({ category: v.category, x: v.x, y: v.y, angle: v.angle })),
    );

    // 乱数で種類がばらけ、警察車両にはならない
    expect(new Set(parkedA.map((v) => v.category)).size).toBeGreaterThan(1);
    expect(parkedA.every((v) => !v.isPoliceNpc)).toBe(true);

    const countsSeen = new Set<number>();
    const matchedIds = new Set<string>();

    for (const lot of lots) {
      const stallCenters = lot.stalls.map((s) => parkingLocalToWorld(lot.x, lot.y, lot.facingRad, s.localX, s.localY));
      const inLot = parkedA.filter((v) => stallCenters.some(([sx, sy]) => Math.hypot(v.x - sx, v.y - sy) < 0.05));

      const maxExpected = Math.min(2, lot.stalls.length);
      expect(inLot.length).toBeGreaterThanOrEqual(0);
      expect(inLot.length).toBeLessThanOrEqual(maxExpected);
      countsSeen.add(inLot.length);

      const usedStallIndices = new Set<number>();
      for (const v of inLot) {
        matchedIds.add(v.id);
        expect(v.driverId).toBeNull();
        expect(v.isNpc).toBe(false);
        expect(v.aiDriver).toBeUndefined();
        expect(v.vx).toBe(0);
        expect(v.vy).toBe(0);
        expect(v.omega).toBe(0);
        expect(v.angle).toBeCloseTo(lot.facingRad, 5);

        const stallIdx = stallCenters.findIndex(([sx, sy]) => Math.hypot(v.x - sx, v.y - sy) < 0.05);
        expect(stallIdx).toBeGreaterThanOrEqual(0);
        expect(usedStallIndices.has(stallIdx)).toBe(false);
        usedStallIndices.add(stallIdx);
      }
    }

    // すべての駐車車両がいずれかのパーキングの枠に収まっていること
    expect(matchedIds.size).toBe(parkedA.length);
    // パーキング全体で 0・1・2 台のバリエーションが発生していること
    expect(countsSeen.has(0)).toBe(true);
    expect(countsSeen.has(1)).toBe(true);
    expect(countsSeen.has(2)).toBe(true);
  });
});
