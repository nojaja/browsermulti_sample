import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  collectRailSharpAngleWarnings,
  minRailAngleAroundNode,
  RAIL_MIN_INTERIOR_ANGLE_DEG,
} from '../../../src/domain/rail/railAngle';
import { resolveRoadLayout } from '../../../src/domain/road/roadLayout';
import type { MapEdge, MapNode, MapProject } from '../../../src/domain/schema/mapSchema';
import { collectLinterIssues } from '../../../src/editor/GraphEditOps';
import { buildRailEdgeTracks } from '../../../src/map/V3RuntimeBridge';

const TEST_LAYERS_PATH = 'assets/map/v3/test_layers.json';

/**
 * テスト用鉄道エッジを作成する。
 * @param id エッジ ID
 * @param from 始点ノード ID
 * @param to 終点ノード ID
 * @returns 鉄道エッジ
 */
function makeRailEdge(id: string, from: string, to: string): MapEdge {
  return {
    id,
    kind: 'rail',
    from,
    to,
    geometryType: 'line',
    controlPoints: [],
    elevationMode: 'viaduct',
    roadProfile: 'R1_2L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
  };
}

describe('rail elevation on multi-height viaducts', () => {
  it('preserves distinct viaduct heights (10m and 20m) across open and closed rail tracks', () => {
    const project = {
      version: '3.0',
      id: 'multi_height',
      spec: {
        id: 'multi_height',
        name: 'multi',
        description: '',
        chunksX: 4,
        chunksY: 4,
        seed: 1,
        hasCircularTrain: false,
        biomes: [],
      },
      style: { theme: 'day' },
      nodes: [
        { id: 'l0', x: 100, y: 100, z: 0 },
        { id: 'l1', x: 400, y: 100, z: 0 },
        { id: 'l2', x: 400, y: 400, z: 0 },
        { id: 'l3', x: 100, y: 400, z: 0 },
        { id: 'c0', x: 0, y: 250, z: 0 },
        { id: 'c1', x: 500, y: 250, z: 0 },
      ],
      edges: [
        { ...makeRailEdge('loop0', 'l0', 'l1'), viaductHeightMeters: 20 },
        { ...makeRailEdge('loop1', 'l1', 'l2'), viaductHeightMeters: 20 },
        { ...makeRailEdge('loop2', 'l2', 'l3'), viaductHeightMeters: 20 },
        { ...makeRailEdge('loop3', 'l3', 'l0'), viaductHeightMeters: 20 },
        { ...makeRailEdge('open0', 'c0', 'c1'), viaductHeightMeters: 10 },
      ],
      zoningAreas: [],
      terrainCells: [],
      objects: [],
      tileRoles: {},
      chunkBiomes: {},
    } as unknown as MapProject;

    const tracks = buildRailEdgeTracks(project);
    // 複線なので、環状線と直線に上り・下りが 1 本ずつある
    expect(tracks.map((t) => t.id).sort()).toEqual(['loop0#1', 'loop0#2', 'open0#1', 'open0#2']);
    const loopTrack = tracks.find((t) => t.closed);
    const openTrack = tracks.find((t) => !t.closed);
    expect(loopTrack).toBeDefined();
    expect(openTrack).toBeDefined();

    const loopMinZ = Math.min(...(loopTrack?.points ?? []).map((p) => p.z ?? 0));
    const openMaxZ = Math.max(...(openTrack?.points ?? []).map((p) => p.z ?? 0));
    expect(loopMinZ).toBeCloseTo(20, 5);
    expect(openMaxZ).toBeCloseTo(10, 5);
  });
});

describe('rail curve angle limit and editor lint', () => {
  it('flags right-angle (90 deg) rail corners and allows gentle curves (>= 120 deg)', () => {
    const rightAngleNodes: MapNode[] = [
      { id: 'a', x: 0, y: 0, z: 0 },
      { id: 'b', x: 100, y: 0, z: 0 },
      { id: 'c', x: 100, y: 100, z: 0 },
    ];
    const edges = [makeRailEdge('e1', 'a', 'b'), makeRailEdge('e2', 'b', 'c')];
    const warnings = collectRailSharpAngleWarnings(rightAngleNodes, edges);

    expect(warnings).toHaveLength(1);
    expect(warnings[0].code).toBe('RAIL_SHARP_ANGLE');
    expect(warnings[0].nodeId).toBe('b');
    expect(warnings[0].angleDeg).toBeCloseTo(90, 2);

    // 緩やかなカーブ（内角 約 135°）へ移動すれば違反解消
    const gentleNodes: MapNode[] = [
      { id: 'a', x: 0, y: 0, z: 0 },
      { id: 'b', x: 100, y: 0, z: 0 },
      { id: 'c', x: 200, y: 100, z: 0 },
    ];
    expect(collectRailSharpAngleWarnings(gentleNodes, edges)).toHaveLength(0);
    expect(minRailAngleAroundNode(gentleNodes, edges, 'b')).toBeGreaterThanOrEqual(RAIL_MIN_INTERIOR_ANGLE_DEG);
  });

  it('detects sharp rail corners as errors in editor linter', () => {
    const project = {
      version: '3.0',
      id: 'sharp_corner',
      spec: {
        id: 'sharp_corner',
        name: 'sharp',
        description: '',
        chunksX: 1,
        chunksY: 1,
        seed: 1,
        hasCircularTrain: false,
        biomes: [],
      },
      style: { theme: 'day' },
      nodes: [
        { id: 'a', x: 0, y: 0, z: 0 },
        { id: 'b', x: 100, y: 0, z: 0 },
        { id: 'c', x: 100, y: 100, z: 0 },
      ],
      edges: [makeRailEdge('e1', 'a', 'b'), makeRailEdge('e2', 'b', 'c')],
      zoningAreas: [],
      terrainCells: [],
      objects: [],
      tileRoles: {},
      chunkBiomes: {},
    } as unknown as MapProject;

    const issues = collectLinterIssues(project);
    const railIssues = issues.filter((i) => i.code === 'RAIL_SHARP_ANGLE');

    expect(railIssues).toHaveLength(1);
    expect(railIssues[0].target?.id).toBe('b');
    expect(railIssues[0].severity).toBe('error');
  });

  it('treats rail-only nodes as none (no trim, no junction slab) in resolveRoadLayout', () => {
    const raw = fs.readFileSync(path.join(process.cwd(), TEST_LAYERS_PATH), 'utf8');
    const project = JSON.parse(raw) as MapProject;
    const layout = resolveRoadLayout(project.nodes, project.edges);
    const wp2 = layout.nodes.get('jr_yamanote_loop_wp_2');

    expect(wp2).toBeDefined();
    expect(wp2?.kind).toBe('none');
    expect(wp2?.carriageway).toHaveLength(0);
    for (const arm of wp2?.arms ?? []) {
      expect(arm.trim).toBe(0);
    }
  });

  it('warns in editor linter when a rail node override is not none', () => {
    const nodes: MapNode[] = [
      { id: 'r0', x: 0, y: 0, z: 0, override: 'scramble' },
      { id: 'r1', x: 100, y: 0, z: 0, override: 'none' },
    ];
    const project = {
      version: '3.0',
      id: 'test',
      spec: {
        id: 'test',
        name: 'test',
        description: '',
        chunksX: 1,
        chunksY: 1,
        seed: 1,
        hasCircularTrain: false,
        biomes: [],
      },
      style: { theme: 'day' },
      nodes,
      edges: [makeRailEdge('e0', 'r0', 'r1')],
      zoningAreas: [],
      terrainCells: [],
      objects: [],
      tileRoles: {},
      chunkBiomes: {},
    } as unknown as MapProject;

    const issues = collectLinterIssues(project);
    expect(issues.some((i) => i.code === 'RAIL_JUNCTION_NOT_NONE' && i.target?.id === 'r0')).toBe(true);
  });
});
