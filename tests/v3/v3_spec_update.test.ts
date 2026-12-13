import { describe, expect, it } from 'vitest';
import { evaluateEdgeCenterline, resolveWorldObjects } from '../../src/domain/index';
import type { MapEdge, MapNode, MapProject } from '../../src/domain/schema/mapSchema';
import { ELEVATION_STEP_METERS } from '../../src/map/MapTypes';
import { compileV3ProjectToCityMap } from '../../src/map/V3RuntimeBridge';

/**
 * 仕様更新テスト用の基本プロジェクトを生成する
 * @returns MapProject
 */
function createBaseProject(): MapProject {
  return {
    version: '3.0',
    spec: {
      id: 'test_spec',
      name: 'テストマップ',
      description: '仕様更新テスト',
      chunksX: 2,
      chunksY: 2,
      seed: 123,
      hasCircularTrain: false,
      biomes: [
        {
          id: 'shibuya_neon',
          name: '渋谷繁華街',
          color: '#ec4899',
          carDensity: 850,
          civilianCount: 24,
          policePedCount: 2,
        },
        {
          id: 'bunkyo_hill',
          name: '文京台地',
          color: '#22c55e',
          carDensity: 450,
          civilianCount: 12,
          policePedCount: 1,
        },
      ],
    },
    chunkBiomes: { '0,0': 'shibuya_neon', '1,0': 'bunkyo_hill' },
    nodes: [
      { id: 'n1', x: 0, y: 0, z: 0, hasTrafficLight: true },
      { id: 'n2', x: 200, y: 0, z: 0, hasTrafficLight: true },
    ],
    edges: [
      {
        id: 'e1',
        kind: 'road',
        from: 'n1',
        to: 'n2',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ],
    zoningAreas: [],
    terrainCells: Array.from({ length: 2 * 2 * 64 }, () => ({ z: 0, slopeEast: true, slopeSouth: true })),
    objects: [
      {
        id: 'obj1',
        kind: 'pickup_weapon',
        x: 50,
        y: 50,
        z: 0,
        rotationRad: Math.PI / 2,
        heightMode: 'terrain',
        weaponId: 'smg',
      },
    ],
  };
}

describe('v3 マップ仕様更新 (TDD)', () => {
  it('ELEVATION_STEP_METERS は 0.5m である', () => {
    expect(ELEVATION_STEP_METERS).toBe(0.5);
  });

  it('自動生成オブジェクトを廃止し、resolveWorldObjects は手動配置 objects のみ返す', () => {
    const project = createBaseProject();
    const resolved = resolveWorldObjects(project);
    expect(resolved).toHaveLength(1);
    expect(resolved[0].id).toBe('obj1');
    expect(resolved.some((o) => o.id.startsWith('auto_'))).toBe(false);
  });

  it('spline で複数制御点を指定した場合、始点・終点と一致する滑らかな曲線中心線を生成する', () => {
    const n1: MapNode = { id: 'n1', x: 0, y: 0, z: 0 };
    const n2: MapNode = { id: 'n2', x: 300, y: 0, z: 0 };
    const edge: MapEdge = {
      id: 'e_multi_spline',
      kind: 'road',
      from: 'n1',
      to: 'n2',
      geometryType: 'spline',
      controlPoints: [
        [100, -80],
        [200, 80],
      ],
      elevationMode: 'ground',
      roadProfile: 'R1_2L',
      medianStyle: 'none',
      sidewalkLeft: 'S1_STANDARD',
      sidewalkRight: 'S1_STANDARD',
    };
    const pts = evaluateEdgeCenterline(edge, n1, n2);
    expect(pts[0]).toEqual([0, 0]);
    expect(pts[pts.length - 1]).toEqual([300, 0]);
    // 中間アンカー (150, 0) 付近を通過し、上側(y<0)と下側(y>0)の両方に膨らむ
    expect(pts.some((p) => p[1] < -20)).toBe(true);
    expect(pts.some((p) => p[1] > 20)).toBe(true);
  });

  it('line で複数制御点を指定した場合、末端を固定した折れ線中心線を生成する', () => {
    const n1: MapNode = { id: 'n1', x: 0, y: 0, z: 0 };
    const n2: MapNode = { id: 'n2', x: 200, y: 200, z: 0 };
    const edge: MapEdge = {
      id: 'e_multi_line',
      kind: 'road',
      from: 'n1',
      to: 'n2',
      geometryType: 'line',
      controlPoints: [
        [100, 0],
        [100, 200],
      ],
      elevationMode: 'ground',
      roadProfile: 'R1_2L',
      medianStyle: 'none',
      sidewalkLeft: 'S1_STANDARD',
      sidewalkRight: 'S1_STANDARD',
    };
    const pts = evaluateEdgeCenterline(edge, n1, n2);
    expect(pts[0]).toEqual([0, 0]);
    expect(pts[pts.length - 1]).toEqual([200, 200]);
    expect(pts.length).toBeGreaterThan(4);
  });

  it('ゲーム本体コンパイル (compileV3ProjectToCityMap) で objects が空なら自動生成オブジェクトは一切配置されない', () => {
    const project = createBaseProject();
    project.objects = [];
    const cityMap = compileV3ProjectToCityMap(project, 'shibuya');
    expect(cityMap.pickupSpawns).toHaveLength(0);
    expect(cityMap.trafficLightZones).toHaveLength(0);
    expect(cityMap.paintShops).toHaveLength(0);
    expect(cityMap.crushers).toHaveLength(0);
  });
});
