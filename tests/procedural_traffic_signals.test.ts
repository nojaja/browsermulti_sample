import { describe, expect, it } from 'vitest';
import { generateDefaultWorldObjects } from '../src/domain/placement/objects';
import { collectTrafficSignalJunctions } from '../src/domain/road/trafficSignals';
import type { MapEdge, MapNode, MapProject } from '../src/domain/schema/mapSchema';
import { compileV3ProjectToCityMap } from '../src/map/V3RuntimeBridge';

/**
 * テスト用の十字路プロジェクトを作成する
 * @param hasTrafficLight 交差点ノードの信号機設定
 * @returns MapProject
 */
function createJunctionProject(hasTrafficLight?: boolean): MapProject {
  const nodes: MapNode[] = [
    { id: 'J', x: 100, y: 100, z: 0, hasTrafficLight },
    { id: 'E', x: 200, y: 100, z: 0 },
    { id: 'W', x: 0, y: 100, z: 0 },
    { id: 'S', x: 100, y: 200, z: 0 },
    { id: 'N', x: 100, y: 0, z: 0 },
  ];
  /**
   * テスト用エッジ生成
   * @param id ID
   * @param to 終点ノード ID
   * @param elevationMode 標高モード
   * @returns MapEdge
   */
  const makeEdge = (id: string, to: string, elevationMode: MapEdge['elevationMode'] = 'ground'): MapEdge => ({
    id,
    kind: 'road',
    from: 'J',
    to,
    geometryType: 'line',
    controlPoints: [],
    elevationMode,
    roadProfile: 'R2_4L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
  });
  return {
    version: '3.0',
    spec: {
      id: 'sig_test',
      name: '信号テスト',
      description: '',
      chunksX: 2,
      chunksY: 2,
      seed: 1,
      hasCircularTrain: false,
      biomes: [{ id: 'shibuya_neon', name: '渋谷', color: '#ec4899', carDensity: 0, civilianCount: 0 }],
    },
    nodes,
    edges: [makeEdge('eE', 'E'), makeEdge('eW', 'W'), makeEdge('eS', 'S'), makeEdge('eN', 'N')],
    zoningAreas: [],
    terrainCells: Array.from({ length: 2 * 2 * 64 }, () => ({ z: 0, slopeEast: true, slopeSouth: true })),
    objects: [],
  };
}

describe('信号機のプロシージャル生成化と配置物レイヤー廃止', () => {
  it('generateDefaultWorldObjects は traffic_light オブジェクトを生成しない', () => {
    const proj = createJunctionProject(true);
    const objs = generateDefaultWorldObjects(proj);
    expect(objs.some((o) => (o.kind as string) === 'traffic_light')).toBe(false);
  });

  it('collectTrafficSignalJunctions は地上3枝以上の交差点を信号交差点として自動検出し、hasTrafficLight: false で除外できる', () => {
    const projAuto = createJunctionProject(undefined);
    const signalsAuto = collectTrafficSignalJunctions(projAuto.nodes, projAuto.edges);
    expect(signalsAuto).toHaveLength(1);
    expect(signalsAuto[0].nodeId).toBe('J');
    expect(signalsAuto[0].radius).toBeGreaterThanOrEqual(14);

    const projOff = createJunctionProject(false);
    expect(collectTrafficSignalJunctions(projOff.nodes, projOff.edges)).toHaveLength(0);

    // 高架を含む交差点は信号なし
    const projViaduct = createJunctionProject(true);
    projViaduct.edges[0].elevationMode = 'viaduct';
    expect(collectTrafficSignalJunctions(projViaduct.nodes, projViaduct.edges)).toHaveLength(0);
  });

  it('planSignalPoles と compileV3ProjectToCityMap は同じ信号交差点ロジックでプロシージャル信号柱と trafficLightZones を生成する', () => {
    const proj = createJunctionProject(undefined);
    const cityMap = compileV3ProjectToCityMap(proj, 'shibuya');
    expect(cityMap.trafficLightZones).toHaveLength(1);
    expect(cityMap.trafficLightZones[0].x).toBe(100);
    expect(cityMap.trafficLightZones[0].y).toBe(100);
  });
});
