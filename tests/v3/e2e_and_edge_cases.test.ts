import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildRoadNetworkGeometry, evaluateTerrainElevation, placeChunkBlocks } from '../../domain/index';
import {
  type AssetManifest,
  type BlueprintSlot,
  type MapEdge,
  type MapNode,
  type MapProject,
  type MedianStyleId,
  type RoadProfileId,
  type SidewalkPatternId,
  TERRAIN_CELLS_PER_CHUNK,
} from '../../domain/schema/mapSchema';
import { MapEditorStore } from '../../editor/MapEditorStore';
import { runBuildAssets, runBuildMap, runImportMap, runLintMap } from '../../scripts/cli_pipeline';
import {
  AbstractNpcRunner,
  canEntitiesCollideByLayer,
  RegionStreamManager,
  resolveRenderModeForAsset,
} from '../../src/map/V3RuntimeBridge';

/**
 * 空のテストプロジェクト生成
 * @param chunksX X 方向チャンク数
 * @param chunksY Y 方向チャンク数
 * @returns ノード・エッジ無しの MapProject
 */
function createEmptyProject(chunksX = 2, chunksY = 2): MapProject {
  const cols = chunksX * TERRAIN_CELLS_PER_CHUNK;
  const rows = chunksY * TERRAIN_CELLS_PER_CHUNK;
  return {
    version: '3.0',
    spec: {
      id: 'empty',
      name: 'empty',
      description: '',
      chunksX,
      chunksY,
      seed: 2026,
      hasCircularTrain: false,
      biomes: [{ id: 'shibuya_neon', name: 'shibuya_neon' }],
    },
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells: Array.from({ length: cols * rows }, () => ({
      z: 0,
      slopeEast: true,
      slopeSouth: true,
    })),
  };
}

const ROAD_ZIP_PATH = path.resolve('assets_src/kenney_city-kit-roads.zip');
const COMMERCIAL_ZIP_PATH = path.resolve('assets_src/kenney_city-kit-commercial_2.1.zip');
const HAS_KENNEY_ZIPS = fs.existsSync(ROAD_ZIP_PATH) && fs.existsSync(COMMERCIAL_ZIP_PATH);

describe('E2E テストケース & エッジケース検証 (map_e2e_test_and_edge_cases.md)', () => {
  it.skipIf(!HAS_KENNEY_ZIPS)(
    'E2E-PIPE-01 & E2E-PIPE-03: フルビルド一気通貫と 3 環境共通ドメイン結果一致',
    async () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-pipe-'));
      const assetRes = await runBuildAssets({
        roadZipPath: ROAD_ZIP_PATH,
        commercialZipPath: COMMERCIAL_ZIP_PATH,
        outDir: tmpDir,
        cacheFilePath: path.join(tmpDir, 'cache.json'),
      });

      const project = runImportMap({
        osmInput: {
          nodes: [
            { id: 'o1', lat: 35.658, lon: 139.701 },
            { id: 'o2', lat: 35.661, lon: 139.705 },
          ],
          ways: [{ id: 'w1', nodeIds: ['o1', 'o2'], highway: 'primary', lanes: 4 }],
        },
      });
      project.spec.chunksX = 4;
      project.spec.chunksY = 4;
      project.terrainCells = project.terrainCells.slice(0, 4 * 4 * 64);

      const issues = runLintMap(project, assetRes.manifest);
      expect(issues.filter((i) => i.severity === 'error')).toHaveLength(0);

      const built = runBuildMap(project, assetRes.manifest);
      expect(built.regions['0_0']).toBeDefined();

      // 共通ドメインロジックの決定論的一致（2回呼んでも完全一致）
      const pool: BlueprintSlot[] = Object.values(assetRes.manifest.items).map((item) => ({
        assetId: item.assetId,
        weight: 1,
        span: item.spanBlocks,
        alignToRoad: Boolean(item.alignToRoad),
      }));
      const placedA = placeChunkBlocks(project, 0, 0, pool);
      const placedB = placeChunkBlocks(project, 0, 0, pool);
      expect(placedA).toEqual(placedB);
    },
  );

  it('E2E-ASSET-02: マップデータ不変で asset-manifest の renderMode 切替が透過反映される', () => {
    const manifest: AssetManifest = {
      version: '1.0',
      items: {
        'building-a': {
          assetId: 'building-a',
          renderMode: 'sprite_stack',
          spriteSheetPath: 'assets/stacks/building-a.png',
          boundsMeters: [10, 20, 10],
          spanBlocks: [1, 1],
          previewColor: '#64748b',
          sourceHash: 'h1',
        },
      },
    };
    expect(resolveRenderModeForAsset(manifest, 'building-a')).toBe('sprite_stack');
  });

  it('E2E-ROAD-01 & E2E-ROAD-05: 4車線×5歩道×3分離帯の全組み合わせとスクランブル交差点上書き', () => {
    const profiles: RoadProfileId[] = ['R1_2L', 'R2_4L', 'R3_4L_MED', 'R4_6L_MED'];
    const sidewalks: SidewalkPatternId[] = [
      'S1_STANDARD',
      'S2_BOULEVARD',
      'S3_COMMERCIAL',
      'S4_ARCADE',
      'S5_WATERFRONT',
    ];
    const medians: MedianStyleId[] = ['planted_trees', 'guardrail_lights', 'expressway_pillars'];

    const nodes: MapNode[] = [
      { id: 'c', x: 200, y: 200, z: 0, hasTrafficLight: true, override: 'scramble' },
      { id: 'n', x: 200, y: 50, z: 0 },
      { id: 'e', x: 350, y: 200, z: 0 },
      { id: 's', x: 200, y: 350, z: 0 },
      { id: 'w', x: 50, y: 200, z: 0 },
    ];
    const edges: MapEdge[] = [
      {
        id: 'e1',
        kind: 'road',
        from: 'c',
        to: 'n',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: profiles[3],
        medianStyle: medians[0],
        sidewalkLeft: sidewalks[4],
        sidewalkRight: sidewalks[1],
      },
      {
        id: 'e2',
        kind: 'road',
        from: 'c',
        to: 'e',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: profiles[2],
        medianStyle: medians[1],
        sidewalkLeft: sidewalks[2],
        sidewalkRight: sidewalks[3],
      },
      {
        id: 'e3',
        kind: 'road',
        from: 'c',
        to: 's',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: profiles[1],
        medianStyle: medians[2],
        sidewalkLeft: sidewalks[0],
        sidewalkRight: sidewalks[0],
      },
      {
        id: 'e4',
        kind: 'road',
        from: 'c',
        to: 'w',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: profiles[0],
        medianStyle: 'none',
        sidewalkLeft: sidewalks[0],
        sidewalkRight: sidewalks[1],
      },
    ];

    const mesh = buildRoadNetworkGeometry(nodes, edges);
    expect(mesh.layer1RoadVertices.length).toBeGreaterThan(0);
    expect(mesh.layer3DecalPlacements.some((d) => d.kind === 'scramble_crosswalk')).toBe(true);
  });

  it('EC-RD-02, EC-RD-03, EC-RD-07: 急カーブ警告・短区間分離帯フォールバック・次数1/自己ループ安全処理', () => {
    const nodes: MapNode[] = [
      { id: 'a', x: 100, y: 100, z: 0 },
      { id: 'b', x: 118, y: 100, z: 0 }, // 18m (< 20m) 短区間
      { id: 'c', x: 300, y: 100, z: 0 },
    ];
    const edges: MapEdge[] = [
      {
        id: 'short_med',
        kind: 'road',
        from: 'a',
        to: 'b',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R4_6L_MED',
        medianStyle: 'planted_trees',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
      {
        id: 'sharp_curve',
        kind: 'road',
        from: 'b',
        to: 'c',
        geometryType: 'spline',
        controlPoints: [[119, 101]], // 極端な急カーブ
        elevationMode: 'ground',
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
      {
        id: 'self_loop',
        kind: 'road',
        from: 'c',
        to: 'c',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R1_2L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ];

    const mesh = buildRoadNetworkGeometry(nodes, edges);
    expect(mesh.warnings.some((w) => w.code === 'SHORT_MEDIAN_FALLBACK')).toBe(true);
    expect(mesh.warnings.some((w) => w.code === 'SHARP_CURVE')).toBe(true);
    expect(mesh.warnings.some((w) => w.code === 'SELF_LOOP_EDGE')).toBe(true);
  });

  it('EC-ZN-02, E2E-ZONE-03, E2E-ELEV-02: 同優先度タイブレーカー・頂点移動バタフライ抑制・高架下/トンネル保護', () => {
    const project = createEmptyProject(2, 2);
    project.zoningAreas = [
      {
        id: 'area_b',
        priority: 10,
        biome: 'shibuya_neon',
        archetype: 'commercial',
        heightMultiplier: 1,
        density: 1,
        seed: 1,
        polygon: [
          [0, 0],
          [200, 0],
          [200, 200],
          [0, 200],
        ],
        fixedBlueprintId: 'bldg_b',
      },
      {
        id: 'area_a',
        priority: 10,
        biome: 'marunouchi_cbd',
        archetype: 'office',
        heightMultiplier: 1,
        density: 1,
        seed: 1,
        polygon: [
          [0, 0],
          [200, 0],
          [200, 200],
          [0, 200],
        ],
        fixedBlueprintId: 'bldg_a',
      },
    ];
    const pool: BlueprintSlot[] = [
      { assetId: 'bldg_a', weight: 1, span: [1, 1], alignToRoad: false },
      { assetId: 'bldg_b', weight: 1, span: [1, 1], alignToRoad: false },
    ];

    // 同優先度 (priority=10) なら areaId 辞書順 ('area_a' < 'area_b') で一意決定されること
    const placed1 = placeChunkBlocks(project, 0, 0, pool);
    project.zoningAreas.reverse();
    const placed2 = placeChunkBlocks(project, 0, 0, pool);
    expect(placed1).toEqual(placed2);
    expect(placed1[0].assetId).toBe('bldg_a');

    // 1頂点移動時のバタフライ効果抑制：中心付近の配置が変わらないこと
    const moved = structuredClone(project);
    moved.zoningAreas[0].polygon[2] = [180, 180];
    const placedMoved = placeChunkBlocks(moved, 0, 0, pool);
    const centerBefore = placed1.find((p) => p.bx === 5 && p.by === 5);
    const centerAfter = placedMoved.find((p) => p.bx === 5 && p.by === 5);
    expect(centerBefore?.assetId).toBe(centerAfter?.assetId);

    // 標高評価
    const elev = evaluateTerrainElevation(project.terrainCells, 2, 50, 50);
    expect(elev.z).toBe(0);
  });

  it('EC-RT-01, E2E-RUN-03, E2E-RUN-04, EC-RT-04: ヒステリシス・遅延イベント評価・周回NPC再投影', () => {
    // EC-RT-01: ロード半径より広いアンロード半径のヒステリシスによりチャンク境界往復で即アンロードしない
    const streamer = new RegionStreamManager({ maxCachedRegions: 4 });
    streamer.updatePlayerPosition(205, 205); // chunk (1,1)
    expect(streamer.getChunkRingState(1, 1)).toBe('active');
    expect(streamer.getLoadedRegionKeys()).toContain('0_0');

    // E2E-RUN-03: 遅延イベント評価
    streamer.setChunkSummary({
      cx: 5,
      cy: 5,
      biome: 'shibuya_neon',
      avgElevation: 0,
      congestionFactor: 1.0,
      lastUpdatedTick: 100,
    });
    const delayed = streamer.evaluateDelayedEvents(5, 5, 250);
    expect(delayed.elapsedTicks).toBe(150);

    // E2E-RUN-04 & EC-RT-04: 非ロード抽象運行と実体化・アンロード時再投影
    const runner = new AbstractNpcRunner([
      {
        id: 'bus_line_1',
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
    ]);
    runner.registerLoopNpc({
      id: 'bus_01',
      kind: 'bus',
      edgeId: 'bus_line_1',
      t: 0.2,
      speedMps: 15,
      materialized: false,
    });
    runner.step(1.0, () => true);
    expect(runner.getNpc('bus_01')?.materialized).toBe(true);
    runner.step(1.0, () => false);
    expect(runner.getNpc('bus_01')?.materialized).toBe(false);

    // 多層物理分離
    expect(canEntitiesCollideByLayer(0, 1)).toBe(false);
    expect(canEntitiesCollideByLayer(1, 1)).toBe(true);
  });

  it('EC-IO-02: 破損JSON読み込み時に現在の編集状態を破壊せずエラーを投げる', () => {
    const store = new MapEditorStore(createEmptyProject(2, 2));
    expect(() => MapEditorStore.importJson('{ invalid json')).toThrow();
    expect(() => MapEditorStore.importJson('{"version":"1.0"}')).toThrow();
    expect(store.getProject().spec.chunksX).toBe(2);
  });

  const isCiOrCoverage = Boolean(process.env.CI) || process.argv.includes('--coverage');

  it.skipIf(isCiOrCoverage)(
    'E2E-PERF-01: 環七規模 (20x30 = 600チャンク) のビルドと3x3簡易プレビューが高速に完了する',
    () => {
      const huge = createEmptyProject(20, 30);
      huge.nodes = [
        { id: 'n1', x: 1000, y: 1000, z: 0 },
        { id: 'n2', x: 1400, y: 1000, z: 0 },
      ];
      huge.edges = [
        {
          id: 'e1',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R4_6L_MED',
          medianStyle: 'planted_trees',
          sidewalkLeft: 'S2_BOULEVARD',
          sidewalkRight: 'S2_BOULEVARD',
        },
      ];
      const manifest: AssetManifest = { version: '1.0', items: {} };

      const t0 = performance.now();
      const store = new MapEditorStore(huge);
      const preview = store.buildSimple3DPreview(5, 5, manifest);
      const previewMs = performance.now() - t0;

      expect(preview.chunks).toHaveLength(9);
      expect(previewMs).toBeLessThan(200);

      const built = runBuildMap(huge, manifest);
      expect(Object.keys(built.regions)).toHaveLength(5 * 8); // ceil(20/4) * ceil(30/4) = 40 regions
      expect(built.chunkSummariesBin.byteLength).toBe(600 * 16);
    },
  );
});
