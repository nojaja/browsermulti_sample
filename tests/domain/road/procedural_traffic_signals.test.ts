import { describe, expect, it } from 'vitest';
import { generateDefaultWorldObjects } from '../../../src/domain/placement/objects';
import { getCachedRoadLayout, type LayoutNode } from '../../../src/domain/road/roadLayout';
import { collectTrafficSignalJunctions, isSignalizedJunction } from '../../../src/domain/road/trafficSignals';
import type { MapEdge, MapNode, MapProject } from '../../../src/domain/schema/mapSchema';
import { compileV3ProjectToCityMap } from '../../../src/map/V3RuntimeBridge';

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

describe('信号を置く交差点の決まり', () => {
  /**
   * 十字路のうち、残す道の本数と種類を変えて信号の交差点を求める
   * @param change プロジェクトの変更
   * @returns 信号の交差点
   */
  function junctionsOf(change: (p: MapProject) => void) {
    const p = createJunctionProject(true);
    change(p);
    return collectTrafficSignalJunctions(p.nodes, p.edges);
  }

  it('車道が 3 本以上つながり、どれも地上の交差点だけに置く', () => {
    /**
     * 1 本の道の種類を変えた交差点に信号を置くか
     * @param elevationMode 1 本目の高さの決め方
     * @param kind 1 本目の種類
     * @returns [4 本の交差点, 3 本の交差点]
     */
    const arm = (elevationMode: MapEdge['elevationMode'], kind: MapEdge['kind'] = 'road') => {
      const node = createJunctionProject(true).nodes[0];
      const { edges } = createJunctionProject(true);
      edges[0] = { ...edges[0], elevationMode, kind };
      const layoutNode = { kind: 'junction', arms: edges.map((e) => ({ edgeId: e.id })) } as unknown as LayoutNode;
      const map = new Map(edges.map((e) => [e.id, e]));
      return [
        isSignalizedJunction(node, layoutNode, map),
        isSignalizedJunction(node, { ...layoutNode, arms: layoutNode.arms.slice(0, 3) }, map),
      ];
    };
    expect(arm('ground')).toEqual([true, true]);
    expect(arm('viaduct')).toEqual([false, false]);
    expect(arm('ramp')).toEqual([false, false]);
    expect(arm('custom')).toEqual([true, true]);
    // 1 本が線路なら、残りの車道の本数で決める
    expect(arm('viaduct', 'rail')).toEqual([true, false]);
  });

  it('信号の範囲は、交差点の口までの距離 + 6m（通常 14m、スクランブル 22m 以上）', () => {
    const [normal] = junctionsOf(() => undefined);
    const [scramble] = junctionsOf((p) => {
      p.nodes[0].override = 'scramble';
    });
    const [far] = junctionsOf((p) => {
      p.nodes[0].override = 'scramble';
      for (const e of p.edges) e.roadProfile = 'R4_6L_MED';
    });
    /**
     * 交差点の口までの最大の距離に 6m を足した半径
     * @param p プロジェクト
     * @returns 半径 [m]
     */
    const layoutRadius = (p: MapProject) => {
      const arms = getCachedRoadLayout(p.nodes, p.edges).nodes.get('J')?.arms ?? [];
      return Math.ceil(Math.max(...arms.map((a) => Math.hypot(a.mouth[0] - 100, a.mouth[1] - 100))) + 6);
    };
    const plain = createJunctionProject(true);
    expect(normal).toMatchObject({ nodeId: 'J', x: 100, y: 100, isScramble: false });
    expect(normal.radius).toBe(Math.max(14, layoutRadius(plain)));
    expect(normal.radius).toBeGreaterThan(14);
    expect(scramble).toMatchObject({ isScramble: true });
    expect(scramble.radius).toBeGreaterThanOrEqual(22);
    expect(far.radius).toBeGreaterThanOrEqual(scramble.radius);
  });

  it('環状交差点・曲がり角・信号なしの指定には置かず、位相はノードの並び順で 0 秒と 6 秒を交互にする', () => {
    expect(junctionsOf((p) => (p.nodes[0].override = 'roundabout'))).toEqual([]);
    expect(junctionsOf((p) => (p.nodes[0].hasTrafficLight = false))).toEqual([]);
    const { nodes, edges } = createJunctionProject(true);
    const arms = edges.map((e) => ({ edgeId: e.id }));
    const corner = { kind: 'dead_end', arms } as unknown as LayoutNode;
    expect(isSignalizedJunction(nodes[0], corner, new Map(edges.map((e) => [e.id, e])))).toBe(false);
    const phases = [0, 1, 2, 3].map(
      (index) =>
        junctionsOf((p) => {
          const [junction] = p.nodes.splice(0, 1);
          p.nodes.splice(index, 0, junction);
        })[0].phaseOffsetSec,
    );
    expect(phases).toEqual([0, 6, 0, 6]);
  });
});
