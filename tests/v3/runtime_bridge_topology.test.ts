import { describe, expect, it } from 'vitest';
import { buildRoadNetworkGeometry, evaluateEdgeCenterline, getProjectTerrainSurface } from '../../src/domain/index';
import type { MapEdge, MapNode, MapProject } from '../../src/domain/schema/mapSchema';
import {
  buildPreviewSceneDescriptor,
  buildRailEdgePaths,
  compileV3ProjectToCityMap,
} from '../../src/map/V3RuntimeBridge';
import { pickCase } from '../road_patterns/roadPatternFixture';
import { buildSlopePatternProject } from '../slope_patterns/slopePatternFixture';

/**
 * 1 チャンク（50x50 タイル）の検証用プロジェクト
 * @param parts ノード・エッジ・地形
 * @returns プロジェクト
 */
function tinyProject(parts: Partial<Pick<MapProject, 'nodes' | 'edges' | 'terrainCells'>>): MapProject {
  return {
    version: '3.0.0',
    spec: { name: 'topology', description: '', chunksX: 1, chunksY: 1, seed: 5, hasCircularTrain: false, biomes: [] },
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells: [],
    objects: [],
    ...parts,
  };
}

/**
 * 地上道路エッジ
 * @param id エッジ ID
 * @param from 始点ノード ID
 * @param to 終点ノード ID
 * @param extra 上書き属性
 * @returns エッジ
 */
function roadEdge(id: string, from: string, to: string, extra: Partial<MapEdge> = {}): MapEdge {
  return {
    id,
    from,
    to,
    kind: 'road',
    geometryType: 'line',
    controlPoints: [],
    elevationMode: 'ground',
    roadProfile: 'R1_2L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
    ...extra,
  };
}

/** 25m セル (0,0) だけ標高 4m、ほかは 0m の 8x8 地形 */
const STEP_TERRAIN = Array.from({ length: 64 }, (_, i) => ({
  z: i === 0 ? 4 : 0,
  slopeEast: false,
  slopeSouth: false,
}));

/** 全面標高 0m の 8x8 地形（ノードを置くプロジェクトは地形セルが必須） */
const FLAT_TERRAIN = Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false }));

/** タイルサイズ（m） */
const TS = 4;

describe('V3 グラフ → タイルトポロジー変換', () => {
  it('スプラインは中心線を 8 区間に分け、途中点アンカーを連結した道路列にする', () => {
    const a: MapNode = { id: 'a', x: 20, y: 20, z: 0 };
    const b: MapNode = { id: 'b', x: 100, y: 60, z: 0 };
    const edge = roadEdge('s', 'a', 'b', {
      geometryType: 'spline',
      controlPoints: [
        [40, 20],
        [60, 60],
      ],
    });
    const map = compileV3ProjectToCityMap(
      tinyProject({ nodes: [a, b], edges: [edge], terrainCells: FLAT_TERRAIN }),
      'shibuya',
    );

    const centerline = evaluateEdgeCenterline(edge, a, b);
    const ids = Array.from({ length: 7 }, (_, i) => `s_cp_${i + 1}`);
    const anchors = map.topology.anchors.filter((anchor) => anchor.id.startsWith('s_cp_'));
    expect(anchors.map((anchor) => anchor.id)).toEqual(ids);
    anchors.forEach((anchor, i) => {
      const [x, y] = centerline[Math.floor(((i + 1) * (centerline.length - 1)) / 8)];
      expect(anchor).toMatchObject({
        gridPos: { x: Math.round(x / TS), y: Math.round(y / TS) },
        elevation: 0,
        biome: 'shibuya_neon',
        hasTrafficLight: false,
      });
    });
    expect(map.topology.roads.map((road) => [road.id, road.from, road.to])).toEqual([
      ['s_seg_0', 'a', 's_cp_1'],
      ...ids.slice(1).map((id, i) => [`s_seg_${i + 1}`, ids[i], id]),
      ['s_seg_last', 's_cp_7', 'b'],
    ]);
  });

  it('高架と、中点の地形より 2m 以上低い指定高さ（トンネル）は道路にしない', () => {
    const nodes: MapNode[] = [
      { id: 'p', x: 5, y: 5, z: 0 },
      { id: 'q', x: 15, y: 15, z: 0 },
    ];
    const edges = [
      roadEdge('tunnel', 'p', 'q', { elevationMode: 'custom', customHeightMeters: 2 }),
      roadEdge('shallow', 'p', 'q', { elevationMode: 'custom', customHeightMeters: 2.1 }),
      roadEdge('viaduct', 'p', 'q', { elevationMode: 'viaduct' }),
    ];
    const map = compileV3ProjectToCityMap(tinyProject({ nodes, edges, terrainCells: STEP_TERRAIN }), 'shibuya');
    expect(map.topology.roads.map((road) => road.id)).toEqual(['shallow']);
  });

  it('アンカーは外周 1 タイル内側へ丸め、ノード標高を 0.5m 段へ変換する', () => {
    const nodes: MapNode[] = [
      { id: 'far', x: 10000, y: -50, z: 0 },
      { id: 'raised', x: 40, y: 40, z: 1 },
    ];
    const map = compileV3ProjectToCityMap(tinyProject({ nodes, terrainCells: FLAT_TERRAIN }), 'shibuya');
    expect(map.topology.anchors).toEqual([
      expect.objectContaining({ id: 'far', gridPos: { x: 48, y: 1 }, elevation: 0 }),
      expect.objectContaining({ id: 'raised', gridPos: { x: 10, y: 10 }, elevation: 2 }),
    ]);
  });

  it('タイルの基本標高はタイル中心の地形標高から決める', () => {
    const map = compileV3ProjectToCityMap(tinyProject({ terrainCells: STEP_TERRAIN }), 'shibuya');
    /**
     * @param tx タイル X
     * @param ty タイル Y
     * @returns タイルの基本標高（段）
     */
    const at = (tx: number, ty: number) => map.baseElevations[ty * map.width + tx];
    expect([at(5, 0), at(6, 0), at(0, 5), at(0, 6)]).toEqual([8, 0, 8, 0]);
  });
});

describe('buildRailEdgePaths: 単独の線路エッジ', () => {
  it('道路は対象外とし、制御点の無い線路は両端だけを結ぶ', () => {
    const nodes: MapNode[] = [
      { id: 'u', x: 1, y: 2, z: 0 },
      { id: 'v', x: 30, y: 40, z: 0 },
    ];
    const bareRail = { ...roadEdge('rail', 'u', 'v', { kind: 'rail' }), controlPoints: undefined };
    const project = tinyProject({ nodes, edges: [roadEdge('road', 'u', 'v'), bareRail as unknown as MapEdge] });
    expect(buildRailEdgePaths(project)).toEqual([
      {
        points: [
          { x: 1, y: 2 },
          { x: 30, y: 40 },
        ],
        closed: false,
      },
    ]);
  });
});

describe('buildPreviewSceneDescriptor: プレビュー記述子', () => {
  it('チャンク絞り込み外の地形は空配列にし、対象チャンクだけ頂点を作る', () => {
    const project = tinyProject({});
    project.spec = { ...project.spec, chunksX: 3 };
    const descriptor = buildPreviewSceneDescriptor(project, new Set(['1,0']));
    expect(descriptor.terrainVertices.map((v) => v.length > 0)).toEqual([false, true, false]);
  });

  it('道路の擁壁をプロシージャル環境の擁壁へ加える', () => {
    const full = buildSlopePatternProject();
    const project = { ...full, ...pickCase(full, 'S04_straight_along_ridge') };
    const road = buildRoadNetworkGeometry(
      project.nodes,
      project.edges,
      project.terrainCells,
      project.spec.chunksX,
      getProjectTerrainSurface(project),
    );
    expect(road.retainingWalls.length).toBeGreaterThan(0);
    const descriptor = buildPreviewSceneDescriptor(project, new Set(['0,0']));
    expect(descriptor.proceduralEnv.retainingWalls).toEqual(expect.arrayContaining(road.retainingWalls));
  });
});
