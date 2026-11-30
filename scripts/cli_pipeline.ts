import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { unzipSync } from 'fflate';
import { buildRoadNetworkGeometry, placeChunkBlocks } from '../domain/index';
import {
  type AssetManifest,
  type AssetManifestItem,
  type BlueprintSlot,
  CHUNK_METERS,
  DEFAULT_WORLD_CHUNKS_X,
  DEFAULT_WORLD_CHUNKS_Y,
  type MapEdge,
  type MapNode,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  REGION_CHUNKS,
  type RoadProfileId,
  TERRAIN_CELL_METERS,
  TERRAIN_CELLS_PER_CHUNK,
} from '../domain/schema/mapSchema';

export interface BuildAssetsOptions {
  roadZipPath: string;
  commercialZipPath: string;
  outDir: string;
  cacheFilePath: string;
}

export interface BuildAssetsResult {
  manifest: AssetManifest;
  processedCount: number;
  skippedCount: number;
}

interface GlbMetadata {
  boundsMeters: [number, number, number];
  previewColor: string;
}

function parseGlbMetadata(glbBytes: Uint8Array): GlbMetadata {
  if (glbBytes.byteLength < 20) {
    throw new Error('Invalid GLB binary: too short');
  }
  const view = new DataView(glbBytes.buffer, glbBytes.byteOffset, glbBytes.byteLength);
  const magic = view.getUint32(0, true);
  if (magic !== 0x46546c67) {
    throw new Error('Invalid GLB magic header');
  }
  const chunkLength = view.getUint32(12, true);
  const chunkType = view.getUint32(16, true);
  if (chunkType !== 0x4e4f534a) {
    throw new Error('Invalid GLB first chunk: expected JSON');
  }
  const jsonBytes = glbBytes.subarray(20, 20 + chunkLength);
  const gltf = JSON.parse(new TextDecoder().decode(jsonBytes)) as {
    accessors?: Array<{ type?: string; min?: number[]; max?: number[] }>;
    materials?: Array<{ pbrMetallicRoughness?: { baseColorFactor?: number[] } }>;
  };

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (const acc of gltf.accessors ?? []) {
    if (acc.type === 'VEC3' && acc.min && acc.max && acc.min.length >= 3 && acc.max.length >= 3) {
      minX = Math.min(minX, acc.min[0]);
      minY = Math.min(minY, acc.min[1]);
      minZ = Math.min(minZ, acc.min[2]);
      maxX = Math.max(maxX, acc.max[0]);
      maxY = Math.max(maxY, acc.max[1]);
      maxZ = Math.max(maxZ, acc.max[2]);
    }
  }

  const w = Number.isFinite(maxX - minX) && maxX > minX ? maxX - minX : 10;
  const h = Number.isFinite(maxY - minY) && maxY > minY ? maxY - minY : 10;
  const d = Number.isFinite(maxZ - minZ) && maxZ > minZ ? maxZ - minZ : 10;

  let previewColor = '#64748b';
  const baseColor = gltf.materials?.[0]?.pbrMetallicRoughness?.baseColorFactor;
  if (baseColor && baseColor.length >= 3) {
    const toHex = (v: number) =>
      Math.max(0, Math.min(255, Math.round(v * 255)))
        .toString(16)
        .padStart(2, '0');
    previewColor = `#${toHex(baseColor[0])}${toHex(baseColor[1])}${toHex(baseColor[2])}`;
  }

  return {
    boundsMeters: [Number(w.toFixed(2)), Number(h.toFixed(2)), Number(d.toFixed(2))],
    previewColor,
  };
}

/**
 * 外部アセット事前変換ツール (`build:assets`)
 * Kenney ZIP 内の GLB モデルを正規化し、基礎スカート・AABB計測・ハッシュキャッシュ付きで asset-manifest.json を出力する。
 */
export async function runBuildAssets(options: BuildAssetsOptions): Promise<BuildAssetsResult> {
  if (!fs.existsSync(options.roadZipPath)) {
    throw new Error(`Road zip not found: ${options.roadZipPath}`);
  }
  if (!fs.existsSync(options.commercialZipPath)) {
    throw new Error(`Commercial zip not found: ${options.commercialZipPath}`);
  }

  fs.mkdirSync(options.outDir, { recursive: true });
  const modelsOutDir = path.join(options.outDir, 'models');
  fs.mkdirSync(modelsOutDir, { recursive: true });

  let cache: Record<string, AssetManifestItem> = {};
  if (fs.existsSync(options.cacheFilePath)) {
    cache = JSON.parse(fs.readFileSync(options.cacheFilePath, 'utf8')) as Record<string, AssetManifestItem>;
  }

  const items: Record<string, AssetManifestItem> = {};
  let processedCount = 0;
  let skippedCount = 0;

  const zipSources = [
    { zipPath: options.roadZipPath, category: 'road_prop' },
    { zipPath: options.commercialZipPath, category: 'building' },
  ];

  for (const src of zipSources) {
    const zipBuffer = fs.readFileSync(src.zipPath);
    const entries = unzipSync(new Uint8Array(zipBuffer));

    for (const [entryPath, bytes] of Object.entries(entries)) {
      if (!entryPath.startsWith('Models/GLB format/') || !entryPath.endsWith('.glb')) {
        continue;
      }
      const assetId = path.basename(entryPath, '.glb');
      const sourceHash = crypto.createHash('sha256').update(bytes).digest('hex');

      const cached = cache[assetId];
      if (cached && cached.sourceHash === sourceHash) {
        items[assetId] = cached;
        skippedCount++;
        continue;
      }

      const meta = parseGlbMetadata(bytes);
      const isBuilding = assetId.startsWith('building') || assetId.startsWith('low-detail-building');
      const scaleFactor = isBuilding ? 5.0 : 2.5;
      const scaledBounds: [number, number, number] = [
        Number((meta.boundsMeters[0] * scaleFactor).toFixed(2)),
        Number((meta.boundsMeters[1] * scaleFactor).toFixed(2)),
        Number((meta.boundsMeters[2] * scaleFactor).toFixed(2)),
      ];
      const spanW = Math.max(1, Math.ceil(scaledBounds[0] / PLACEMENT_BLOCK_METERS));
      const spanD = Math.max(1, Math.ceil(scaledBounds[2] / PLACEMENT_BLOCK_METERS));

      const outGlbPath = path.join(modelsOutDir, `${assetId}.glb`);
      fs.writeFileSync(outGlbPath, bytes);

      const item: AssetManifestItem = {
        assetId,
        renderMode: 'mesh_3d',
        modelPath: `models/${assetId}.glb`,
        boundsMeters: scaledBounds,
        spanBlocks: [spanW, spanD],
        previewColor: meta.previewColor,
        alignToRoad: isBuilding,
        foundationSkirtMeters: isBuilding ? 4.0 : 0,
        scaleFactor,
        sourceHash,
      };

      items[assetId] = item;
      cache[assetId] = item;
      processedCount++;
    }
  }

  const manifest: AssetManifest = { version: '1.0', items };
  fs.writeFileSync(path.join(options.outDir, 'asset-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  fs.writeFileSync(options.cacheFilePath, JSON.stringify(cache, null, 2), 'utf8');

  return { manifest, processedCount, skippedCount };
}

export interface OsmInputData {
  nodes: Array<{ id: string; lat: number; lon: number; z?: number }>;
  ways: Array<{ id: string; nodeIds: string[]; highway?: string; lanes?: number }>;
}

export interface ImportMapOptions {
  osmInput: OsmInputData;
  demInput?: unknown;
  existingProject?: MapProject;
  mergeBounds?: { minX: number; minY: number; maxX: number; maxY: number };
}

function projectLatLonToWorldMeters(lat: number, lon: number): [number, number] {
  // 渋谷付近 (35.658, 139.701) を基準にした簡易メルカトル投影（環七スケール圧縮）
  const originLat = 35.65;
  const originLon = 139.69;
  const metersPerDegLat = 111000 * 0.45;
  const metersPerDegLon = 91000 * 0.45;
  const x = Math.round((lon - originLon) * metersPerDegLon * 100) / 100;
  const y = Math.round((lat - originLat) * metersPerDegLat * 100) / 100;
  return [x, y];
}

function inferRoadProfile(highway?: string, lanes?: number): RoadProfileId {
  if ((lanes && lanes >= 6) || highway === 'trunk') return 'R4_6L_MED';
  if ((lanes && lanes >= 4) || highway === 'primary') return 'R2_4L';
  return 'R1_2L';
}

/**
 * 外部地図インポート変換ツール (`import:map`)
 * OSM データを環七圧縮座標系へ投影し、既存プロジェクトへの矩形部分マージに対応する。
 */
export function runImportMap(options: ImportMapOptions): MapProject {
  const { osmInput, existingProject, mergeBounds } = options;
  if (!osmInput || !Array.isArray(osmInput.nodes) || !Array.isArray(osmInput.ways)) {
    throw new Error('runImportMap: invalid osmInput');
  }

  const importedNodes: MapNode[] = [];
  const nodeCoordMap = new Map<string, [number, number]>();
  for (const n of osmInput.nodes) {
    const [wx, wy] = projectLatLonToWorldMeters(n.lat, n.lon);
    if (mergeBounds) {
      const inBounds =
        wx >= mergeBounds.minX &&
        wx <= mergeBounds.maxX &&
        wy >= mergeBounds.minY &&
        wy <= mergeBounds.maxY;
      if (!inBounds) continue;
    }
    nodeCoordMap.set(n.id, [wx, wy]);
    importedNodes.push({ id: n.id, x: wx, y: wy, z: n.z ?? 0 });
  }

  const importedEdges: MapEdge[] = [];
  for (const w of osmInput.ways) {
    for (let i = 0; i < w.nodeIds.length - 1; i++) {
      const from = w.nodeIds[i];
      const to = w.nodeIds[i + 1];
      if (!nodeCoordMap.has(from) || !nodeCoordMap.has(to)) continue;
      importedEdges.push({
        id: `${w.id}_${i}`,
        kind: 'road',
        from,
        to,
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: inferRoadProfile(w.highway, w.lanes),
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      });
    }
  }

  if (existingProject) {
    const existingIds = new Set(existingProject.nodes.map((n) => n.id));
    const mergedNodes = [
      ...existingProject.nodes,
      ...importedNodes.filter((n) => !existingIds.has(n.id)),
    ];
    const existingEdgeIds = new Set(existingProject.edges.map((e) => e.id));
    const mergedEdges = [
      ...existingProject.edges,
      ...importedEdges.filter((e) => !existingEdgeIds.has(e.id)),
    ];
    return {
      ...existingProject,
      nodes: mergedNodes,
      edges: mergedEdges,
    };
  }

  const chunksX = DEFAULT_WORLD_CHUNKS_X;
  const chunksY = DEFAULT_WORLD_CHUNKS_Y;
  const totalCells = chunksX * TERRAIN_CELLS_PER_CHUNK * (chunksY * TERRAIN_CELLS_PER_CHUNK);

  return {
    version: '3.0',
    seed: 1,
    chunksX,
    chunksY,
    nodes: importedNodes,
    edges: importedEdges,
    zoningAreas: [],
    terrainCells: Array.from({ length: totalCells }, () => ({
      z: 0,
      slopeEast: true,
      slopeSouth: true,
    })),
    manualStamps: [],
  };
}

export interface LintIssue {
  severity: 'error' | 'warning';
  code: string;
  message: string;
  x: number;
  y: number;
}

/**
 * マップ静的検証ツール (`lint:map`)
 */
export function runLintMap(project: MapProject, manifest: AssetManifest): LintIssue[] {
  const issues: LintIssue[] = [];
  const connectedIds = new Set<string>();
  for (const edge of project.edges) {
    connectedIds.add(edge.from);
    connectedIds.add(edge.to);
  }

  for (const node of project.nodes) {
    if (!connectedIds.has(node.id)) {
      issues.push({
        severity: 'warning',
        code: 'DISCONNECTED_NODE',
        message: `Node ${node.id} is not connected to any edge`,
        x: node.x,
        y: node.y,
      });
    }
  }

  for (const stamp of project.manualStamps) {
    if (!manifest.items[stamp.assetId]) {
      issues.push({
        severity: 'error',
        code: 'MISSING_ASSET_ID',
        message: `Manual stamp ${stamp.id} references missing assetId ${stamp.assetId}`,
        x: stamp.x,
        y: stamp.y,
      });
    }
  }

  const roadMesh = buildRoadNetworkGeometry(project.nodes, project.edges);
  for (const w of roadMesh.warnings) {
    issues.push({
      severity: 'warning',
      code: w.code,
      message: `Road geometry warning (${w.code})`,
      x: w.x,
      y: w.y,
    });
  }

  return issues;
}

export interface BuildMapOutput {
  worldMetaJson: string;
  globalGraphBin: Uint8Array;
  chunkSummariesBin: Uint8Array;
  regions: Record<string, Uint8Array>;
}

/**
 * ゲーム用マップビルドツール (`build:map`)
 * 常駐データ (world-meta.json, global-graph.bin, chunk-summaries.bin) とリージョン分割バイナリを生成する。
 */
export function runBuildMap(project: MapProject, manifest: AssetManifest): BuildMapOutput {
  const worldMetaJson = JSON.stringify({
    version: project.version,
    seed: project.seed,
    chunksX: project.chunksX,
    chunksY: project.chunksY,
    chunkMeters: CHUNK_METERS,
    regionChunks: REGION_CHUNKS,
    terrainCellMeters: TERRAIN_CELL_METERS,
    placementBlockMeters: PLACEMENT_BLOCK_METERS,
  });

  // global-graph.bin: [nodeCount(u32), edgeCount(u32), nodes..., edges...]
  const graphBytes = new TextEncoder().encode(
    JSON.stringify({ nodes: project.nodes, edges: project.edges }),
  );
  const globalGraphBin = new Uint8Array(8 + graphBytes.byteLength);
  const gView = new DataView(globalGraphBin.buffer);
  gView.setUint32(0, project.nodes.length, true);
  gView.setUint32(4, project.edges.length, true);
  globalGraphBin.set(graphBytes, 8);

  // chunk-summaries.bin: 16 bytes per chunk (cx u16, cy u16, avgElev f32, congestion f32, flags u32)
  const totalChunks = project.chunksX * project.chunksY;
  const chunkSummariesBin = new Uint8Array(totalChunks * 16);
  const sView = new DataView(chunkSummariesBin.buffer);
  for (let cy = 0; cy < project.chunksY; cy++) {
    for (let cx = 0; cx < project.chunksX; cx++) {
      const idx = cy * project.chunksX + cx;
      const off = idx * 16;
      sView.setUint16(off, cx, true);
      sView.setUint16(off + 2, cy, true);
      sView.setFloat32(off + 4, 0, true);
      sView.setFloat32(off + 8, 1.0, true);
      sView.setUint32(off + 12, 0, true);
    }
  }

  const blueprintPool: BlueprintSlot[] = Object.values(manifest.items).map((item) => ({
    assetId: item.assetId,
    weight: 1,
    span: item.spanBlocks,
    alignToRoad: Boolean(item.alignToRoad),
  }));

  const regions: Record<string, Uint8Array> = {};
  const regionsX = Math.ceil(project.chunksX / REGION_CHUNKS);
  const regionsY = Math.ceil(project.chunksY / REGION_CHUNKS);

  for (let ry = 0; ry < regionsY; ry++) {
    for (let rx = 0; rx < regionsX; rx++) {
      const chunkPayloads: Array<{ cx: number; cy: number; placements: unknown[] }> = [];
      for (let dy = 0; dy < REGION_CHUNKS; dy++) {
        for (let dx = 0; dx < REGION_CHUNKS; dx++) {
          const cx = rx * REGION_CHUNKS + dx;
          const cy = ry * REGION_CHUNKS + dy;
          if (cx >= project.chunksX || cy >= project.chunksY) continue;
          const placements =
            blueprintPool.length > 0 ? placeChunkBlocks(project, cx, cy, blueprintPool) : [];
          chunkPayloads.push({ cx, cy, placements });
        }
      }
      const payloadBytes = new TextEncoder().encode(JSON.stringify(chunkPayloads));
      regions[`${rx}_${ry}`] = payloadBytes;
    }
  }

  return {
    worldMetaJson,
    globalGraphBin,
    chunkSummariesBin,
    regions,
  };
}
