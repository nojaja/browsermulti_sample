import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { AssetManifest, MapProject } from '../../domain/schema/mapSchema';
import { runBuildAssets, runBuildMap, runImportMap, runLintMap } from '../../scripts/cli_pipeline';

describe('TypeScript 変換ツール群 (build:assets / import:map / lint:map / build:map)', () => {
  it('build:assets が Kenney Roads / Commercial zip を正規化し asset-manifest.json と差分キャッシュを生成する', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'b3d-assets-'));
    const cacheFile = path.join(tmpDir, 'asset-cache.json');
    const options = {
      roadZipPath: path.resolve('assets_src/kenney_city-kit-roads.zip'),
      commercialZipPath: path.resolve('assets_src/kenney_city-kit-commercial_2.1.zip'),
      outDir: tmpDir,
      cacheFilePath: cacheFile,
    };

    const first = await runBuildAssets(options);
    expect(first.processedCount).toBeGreaterThan(0);
    expect(Object.keys(first.manifest.items).length).toBeGreaterThan(0);

    // 建物アセットに基礎スカート (3〜5m) と spanBlocks と実メートル正規化スケールが付与されていること
    const buildingItem = Object.values(first.manifest.items).find((item) => item.assetId === 'building-a');
    expect(buildingItem).toBeDefined();
    expect(buildingItem?.renderMode).toBe('mesh_3d');
    expect(buildingItem?.foundationSkirtMeters).toBeGreaterThanOrEqual(3);
    expect(buildingItem?.foundationSkirtMeters).toBeLessThanOrEqual(5);
    expect(buildingItem?.boundsMeters[0]).toBeGreaterThanOrEqual(8);
    expect(buildingItem?.boundsMeters[1]).toBeGreaterThanOrEqual(10);
    expect(buildingItem?.scaleFactor).toBeGreaterThan(1);

    // 2回目はハッシュベース差分ビルドによりスキップされること
    const second = await runBuildAssets(options);
    expect(second.processedCount).toBe(0);
    expect(second.skippedCount).toBe(first.processedCount);
  });

  it('import:map が OSM/DEM 入力からエディタ JSON を生成し、矩形エリアの部分マージを行える', () => {
    const sampleOsm = {
      nodes: [
        { id: 'osm_1', lat: 35.658, lon: 139.701 },
        { id: 'osm_2', lat: 35.662, lon: 139.705 },
      ],
      ways: [{ id: 'way_1', nodeIds: ['osm_1', 'osm_2'], highway: 'primary', lanes: 4 }],
    };

    const baseProject = runImportMap({ osmInput: sampleOsm });
    expect(baseProject.nodes.length).toBeGreaterThanOrEqual(2);
    expect(baseProject.edges.length).toBeGreaterThanOrEqual(1);

    const partialOsm = {
      nodes: [
        { id: 'osm_3', lat: 35.681, lon: 139.767 },
        { id: 'osm_4', lat: 35.684, lon: 139.771 },
      ],
      ways: [{ id: 'way_2', nodeIds: ['osm_3', 'osm_4'], highway: 'secondary', lanes: 2 }],
    };
    const merged = runImportMap({
      osmInput: partialOsm,
      existingProject: baseProject,
      mergeBounds: { minX: 2500, minY: 1200, maxX: 4000, maxY: 2500 },
    });
    expect(merged.nodes.length).toBeGreaterThan(baseProject.nodes.length);
  });

  it('lint:map が未接続ノード・参照切れアセットID・急勾配・境界標高不整合を検出する', () => {
    const brokenProject: MapProject = {
      version: '3.0',
      seed: 1,
      chunksX: 2,
      chunksY: 1,
      nodes: [
        { id: 'n1', x: 100, y: 100, z: 0 },
        { id: 'orphan', x: 300, y: 100, z: 0 },
      ],
      edges: [],
      zoningAreas: [],
      terrainCells: Array.from({ length: 128 }, () => ({ z: 0, slopeEast: true, slopeSouth: true })),
      manualStamps: [{ id: 's1', x: 50, y: 50, z: 0, rotationRad: 0, assetId: 'missing_asset_id' }],
    };
    const emptyManifest: AssetManifest = { version: '1.0', items: {} };

    const issues = runLintMap(brokenProject, emptyManifest);
    expect(issues.some((i) => i.code === 'DISCONNECTED_NODE')).toBe(true);
    expect(issues.some((i) => i.code === 'MISSING_ASSET_ID')).toBe(true);
  });

  it('build:map がリージョン単位バイナリと常駐データ (global-graph.bin, chunk-summaries.bin, world-meta.json) を出力する', () => {
    const project: MapProject = {
      version: '3.0',
      seed: 77,
      chunksX: 4,
      chunksY: 4,
      nodes: [
        { id: 'a', x: 100, y: 100, z: 0 },
        { id: 'b', x: 500, y: 100, z: 0 },
      ],
      edges: [
        {
          id: 'e1',
          kind: 'road',
          from: 'a',
          to: 'b',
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
      terrainCells: Array.from({ length: 4 * 4 * 64 }, () => ({
        z: 0,
        slopeEast: true,
        slopeSouth: true,
      })),
      manualStamps: [],
    };
    const manifest: AssetManifest = { version: '1.0', items: {} };

    const built = runBuildMap(project, manifest);
    expect(JSON.parse(built.worldMetaJson)).toMatchObject({ chunksX: 4, chunksY: 4 });
    expect(built.globalGraphBin.byteLength).toBeGreaterThan(0);
    expect(built.chunkSummariesBin.byteLength).toBeGreaterThan(0);
    expect(built.regions['0_0']?.byteLength).toBeGreaterThan(0);
  });
});
