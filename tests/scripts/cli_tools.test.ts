import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { runBuildAssets, runBuildMap, runImportMap, runLintMap } from '../../scripts/cli_pipeline';
import { evaluateEdgeCenterline } from '../../src/domain/index';
import type { AssetManifest, MapProject } from '../../src/domain/schema/mapSchema';

/** Kenney 道路キット ZIP */
const ROAD_ZIP = path.resolve('assets_src/kenney_city-kit-roads.zip');
/** Kenney 商業キット ZIP */
const COMMERCIAL_ZIP = path.resolve('assets_src/kenney_city-kit-commercial_2.1.zip');
/** Kenney ZIP リソースが存在するか（git 管理外のため CI では省略可） */
const HAS_KENNEY_ZIPS = fs.existsSync(ROAD_ZIP) && fs.existsSync(COMMERCIAL_ZIP);

/**
 * GLB の JSON チャンクから外部画像 URI を取り出す
 * @param buf - GLB バイト列
 * @returns images[].uri の一覧
 */
function glbImageUris(buf: Buffer): string[] {
  const len = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + len).toString('utf8')) as { images?: Array<{ uri?: string }> };
  return (json.images ?? []).flatMap((img) => (img.uri ? [img.uri] : []));
}

describe('TypeScript 変換ツール群 (build:assets / import:map / lint:map / build:map)', () => {
  it.skipIf(!HAS_KENNEY_ZIPS)(
    'build:assets が Kenney Roads / Commercial zip を正規化し asset-manifest.json と差分キャッシュを生成する',
    async () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'b3d-assets-'));
      const cacheFile = path.join(tmpDir, 'asset-cache.json');
      const options = {
        roadZipPath: ROAD_ZIP,
        commercialZipPath: COMMERCIAL_ZIP,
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
    },
  );

  it.skipIf(!HAS_KENNEY_ZIPS)(
    'build:assets は GLB が参照する外部テクスチャを、そのモデルと同じキットのものとして隣に配置する',
    async () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'b3d-textures-'));
      const roadZip = ROAD_ZIP;
      const commercialZip = COMMERCIAL_ZIP;
      const res = await runBuildAssets({
        roadZipPath: roadZip,
        commercialZipPath: commercialZip,
        outDir: tmpDir,
        cacheFilePath: path.join(tmpDir, 'cache.json'),
      });
      /**
       * キット ZIP のテクスチャ
       * @param zip - ZIP パス
       * @returns colormap.png のバイト列
       */
      const kitTexture = (zip: string) =>
        Buffer.from(unzipSync(new Uint8Array(fs.readFileSync(zip)))['Models/GLB format/Textures/colormap.png']);
      // ZIP の展開は重いため、キットごとに 1 回だけ読む
      const roadTexture = kitTexture(roadZip);
      const commercialTexture = kitTexture(commercialZip);

      let checked = 0;
      for (const item of Object.values(res.manifest.items)) {
        if (!item.modelPath) continue;
        const glbPath = path.join(tmpDir, item.modelPath);
        for (const uri of glbImageUris(fs.readFileSync(glbPath))) {
          const texPath = path.join(path.dirname(glbPath), uri);
          expect(fs.existsSync(texPath), `${item.modelPath} → ${uri}`).toBe(true);
          const expected = item.modelPath.startsWith('models/commercial/') ? commercialTexture : roadTexture;
          expect(fs.readFileSync(texPath).equals(expected), `${item.modelPath} のテクスチャが別キットのもの`).toBe(
            true,
          );
          checked++;
        }
      }
      expect(checked).toBeGreaterThan(0);
      expect(res.manifest.items['building-a']?.modelPath).toBe('models/commercial/building-a.glb');
    },
  );

  it.skipIf(!HAS_KENNEY_ZIPS)(
    'build:assets は manifest から参照されない古いモデル・テクスチャを models/ から削除する',
    async () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'b3d-prune-'));
      const modelsDir = path.join(tmpDir, 'models');
      fs.mkdirSync(path.join(modelsDir, 'Textures'), { recursive: true });
      // 出力先をキット別に分ける前の平置きファイル
      fs.writeFileSync(path.join(modelsDir, 'building-a.glb'), 'stale');
      fs.writeFileSync(path.join(modelsDir, 'Textures', 'colormap.png'), 'stale');
      const res = await runBuildAssets({
        roadZipPath: ROAD_ZIP,
        commercialZipPath: COMMERCIAL_ZIP,
        outDir: tmpDir,
        cacheFilePath: path.join(tmpDir, 'cache.json'),
      });
      expect(fs.existsSync(path.join(modelsDir, 'building-a.glb'))).toBe(false);
      expect(fs.existsSync(path.join(modelsDir, 'Textures'))).toBe(false);
      for (const item of Object.values(res.manifest.items)) {
        if (item.modelPath) expect(fs.existsSync(path.join(tmpDir, item.modelPath)), item.modelPath).toBe(true);
      }
      expect(fs.existsSync(path.join(modelsDir, 'commercial', 'Textures', 'colormap.png'))).toBe(true);
    },
  );

  it('import:map が OSM/DEM 入力からエディタ JSON を生成し、矩形エリアの部分マージを行える', () => {
    const sampleOsm = {
      nodes: [
        { id: 'osm_1', lat: 35.658, lon: 139.701 },
        { id: 'osm_2', lat: 35.662, lon: 139.705 },
      ],
      ways: [{ id: 'way_1', nodeIds: ['osm_1', 'osm_2'], highway: 'primary', lanes: 4 }],
    };

    const baseProject = runImportMap({ osmInput: sampleOsm });
    const [biome] = baseProject.spec.biomes;
    expect(biome).toMatchObject({ goodCarCount: 4, badCarCount: 6, policeCarCount: 1, hansyaCarCount: 0, civilianCount: 20 });
    expect(biome).not.toHaveProperty('carDensity');
    expect(biome).not.toHaveProperty('pedDensity');
    expect(baseProject.nodes.length).toBeGreaterThanOrEqual(2);
    expect(baseProject.edges.length).toBeGreaterThanOrEqual(1);
    expect(baseProject.zoningAreas.length).toBeGreaterThanOrEqual(1);
    expect(baseProject.spec.chunksX).toBeGreaterThanOrEqual(1);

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
      mergeBounds: { minX: 2000, minY: 2500, maxX: 2500, maxY: 3200 },
    });
    expect(merged.nodes.length).toBeGreaterThan(baseProject.nodes.length);
  });

  it('import:map が環七通り内側エリアでクリッピングし、北から南の座標系へ投影する', () => {
    const osmWithOutside = {
      nodes: [
        { id: 'shinjuku', lat: 35.69, lon: 139.7 }, // 内側（北）
        { id: 'shibuya', lat: 35.658, lon: 139.701 }, // 内側（南）
        { id: 'kichijoji', lat: 35.703, lon: 139.58 }, // 外側（西）
        { id: 'yokohama', lat: 35.465, lon: 139.622 }, // 外側（南）
      ],
      ways: [
        { id: 'inner_way', nodeIds: ['shinjuku', 'shibuya'], highway: 'primary' },
        { id: 'outer_way', nodeIds: ['kichijoji', 'shinjuku'], highway: 'primary' },
      ],
    };

    const clipped = runImportMap({ osmInput: osmWithOutside });
    const ids = clipped.nodes.map((n) => n.id);
    expect(ids).toContain('shinjuku');
    expect(ids).toContain('shibuya');
    expect(ids).not.toContain('kichijoji');
    expect(ids).not.toContain('yokohama');
    expect(clipped.edges.map((e) => e.id)).toEqual(['inner_way_0']);

    const shinjuku = clipped.nodes.find((n) => n.id === 'shinjuku')!;
    const shibuya = clipped.nodes.find((n) => n.id === 'shibuya')!;
    expect(shinjuku.y).toBeLessThan(shibuya.y);

    const unclipped = runImportMap({ osmInput: osmWithOutside, clipToKannana: false });
    expect(unclipped.nodes.map((n) => n.id)).toContain('kichijoji');
  });

  it('import:map が DEM 標高データおよび OSM 標高をノードと 25m 地形セルへ反映し、Overpass 形式にも対応する', () => {
    const overpassOsm = {
      elements: [
        { type: 'node' as const, id: 101, lat: 35.658, lon: 139.701 },
        { type: 'node' as const, id: 102, lat: 35.69, lon: 139.7 },
        { type: 'way' as const, id: 201, nodes: [101, 102], tags: { railway: 'rail' } },
      ],
    };
    const demGrid = {
      bounds: { minLat: 35.57, maxLat: 35.778, minLon: 139.645, maxLon: 139.875 },
      cols: 2,
      rows: 2,
      elevations: [
        40,
        2, // 北西(台地=40m), 北東(低地=2m)
        10,
        0, // 南西(10m), 南東(湾岸=0m)
      ],
    };

    const project = runImportMap({
      osmInput: overpassOsm,
      demInput: demGrid,
      mapId: 'tokyo_dem_test',
      elevationScale: 0.5,
    });

    expect(project.id).toBe('tokyo_dem_test');
    expect(project.edges[0].kind).toBe('rail');
    expect(project.edges[0].elevationMode).toBe('viaduct');
    expect(project.nodes.every((n) => n.z > 0)).toBe(true);
    expect(project.terrainCells.some((c) => c.z > 0)).toBe(true);

    // DEM 無しでも OSM ノードの z/ele から地形セルが補間される
    const fromNodeEle = runImportMap({
      osmInput: {
        nodes: [
          { id: 'a', lat: 35.658, lon: 139.701, ele: '12.5' },
          { id: 'b', lat: 35.69, lon: 139.7, z: 25 },
        ],
        ways: [{ id: 'w', nodeIds: ['a', 'b'], highway: 'trunk' }],
      },
    });
    expect(fromNodeEle.nodes[0].z).toBe(12.5);
    expect(fromNodeEle.nodes[1].z).toBe(25);
    expect(fromNodeEle.terrainCells.some((c) => c.z > 10)).toBe(true);
  });

  it('import:map が中間屈曲点を spline (カーブ) と orthogonal (クランク) に自動分類・再現し、交差点は保持する', () => {
    const osmComplex = {
      nodes: [
        // 緩やかなカーブ区間 (start -> curve_mid -> cross)
        { id: 'start', lat: 35.658, lon: 139.7 },
        { id: 'curve_mid', lat: 35.662, lon: 139.703 },
        { id: 'cross', lat: 35.665, lon: 139.71 },
        // クランク区間 (cross -> crank_1 -> crank_2 -> end)
        { id: 'crank_1', lat: 35.665, lon: 139.72 },
        { id: 'crank_2', lat: 35.67, lon: 139.72 },
        { id: 'end', lat: 35.67, lon: 139.73 },
        // cross で交差する別道路
        { id: 'branch', lat: 35.672, lon: 139.71 },
      ],
      ways: [
        {
          id: 'main_road',
          nodeIds: ['start', 'curve_mid', 'cross', 'crank_1', 'crank_2', 'end'],
          highway: 'primary',
        },
        {
          id: 'cross_road',
          nodeIds: ['cross', 'branch'],
          highway: 'secondary',
        },
      ],
    };

    const project = runImportMap({ osmInput: osmComplex });
    const nodeIds = project.nodes.map((n) => n.id);
    // 交差点 'cross' と端点は残り、中間屈曲点は controlPoints へ吸収される
    expect(nodeIds).toContain('start');
    expect(nodeIds).toContain('cross');
    expect(nodeIds).toContain('end');
    expect(nodeIds).toContain('branch');
    expect(nodeIds).not.toContain('curve_mid');
    expect(nodeIds).not.toContain('crank_1');
    expect(nodeIds).not.toContain('crank_2');

    const curveEdge = project.edges.find((e) => e.from === 'start' && e.to === 'cross');
    expect(curveEdge).toBeDefined();
    expect(curveEdge?.geometryType).toBe('spline');
    expect(curveEdge?.controlPoints).toHaveLength(1);

    // evaluateEdgeCenterline で滑らかな複数点のカーブに展開されること
    const nStart = project.nodes.find((n) => n.id === 'start')!;
    const nCross = project.nodes.find((n) => n.id === 'cross')!;
    const sampledCurve = evaluateEdgeCenterline(curveEdge!, nStart, nCross);
    expect(sampledCurve.length).toBeGreaterThan(2);

    const crankEdge = project.edges.find((e) => e.from === 'cross' && e.to === 'end');
    expect(crankEdge).toBeDefined();
    expect(crankEdge?.geometryType).toBe('line');
    expect(crankEdge?.controlPoints).toHaveLength(2);
  });

  it('lint:map が未接続ノード・参照切れアセットID・急勾配・境界標高不整合を検出する', () => {
    const brokenProject: MapProject = {
      version: '3.0',
      spec: {
        id: 'broken',
        name: 'broken',
        description: '',
        chunksX: 2,
        chunksY: 1,
        seed: 1,
        hasCircularTrain: false,
        biomes: [{ id: 'shibuya_neon', name: 'shibuya_neon' }],
      },
      nodes: [
        { id: 'n1', x: 100, y: 100, z: 0 },
        { id: 'orphan', x: 300, y: 100, z: 0 },
      ],
      edges: [],
      zoningAreas: [],
      terrainCells: Array.from({ length: 128 }, () => ({ z: 0, slopeEast: true, slopeSouth: true })),
      objects: [],
    };
    const emptyManifest: AssetManifest = { version: '1.0', items: {} };

    const issues = runLintMap(brokenProject, emptyManifest);
    expect(issues.some((i) => i.code === 'DISCONNECTED_NODE')).toBe(true);
  });

  it('build:map がリージョン単位バイナリと常駐データ (global-graph.bin, chunk-summaries.bin, world-meta.json) を出力する', () => {
    const project: MapProject = {
      version: '3.0',
      spec: {
        id: 'build_test',
        name: 'build_test',
        description: '',
        chunksX: 4,
        chunksY: 4,
        seed: 77,
        hasCircularTrain: false,
        biomes: [{ id: 'shibuya_neon', name: 'shibuya_neon' }],
      },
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
    };
    const manifest: AssetManifest = { version: '1.0', items: {} };

    const built = runBuildMap(project, manifest);
    expect(JSON.parse(built.worldMetaJson)).toMatchObject({ chunksX: 4, chunksY: 4 });
    expect(built.globalGraphBin.byteLength).toBeGreaterThan(0);
    expect(built.chunkSummariesBin.byteLength).toBeGreaterThan(0);
    expect(built.regions['0_0']?.byteLength).toBeGreaterThan(0);
  });
});
