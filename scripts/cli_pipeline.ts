import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { unzipSync } from 'fflate';
import {
  buildRoadNetworkGeometry,
  findEdgeCrossings,
  getProjectTerrainSurface,
  placeChunkBlocks,
  roadWarningSeverity,
} from '../domain/index';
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

function buildBoxGlb(w: number, h: number, d: number, rgb: [number, number, number]): Uint8Array {
  const hw = w * 0.5;
  const hd = d * 0.5;
  // 8 corners of a box grounded at y=0..h
  const positions = new Float32Array([
    -hw, 0, -hd, hw, 0, -hd, hw, h, -hd, -hw, h, -hd,
    -hw, 0, hd, hw, 0, hd, hw, h, hd, -hw, h, hd,
  ]);
  const indices = new Uint16Array([
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7,
    0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6,
    0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5,
  ]);
  const binLen = positions.byteLength + indices.byteLength;
  const binPad = (4 - (binLen % 4)) % 4;
  const binChunkLen = binLen + binPad;

  const gltfJson = JSON.stringify({
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [rgb[0], rgb[1], rgb[2], 1] } }],
    buffers: [{ byteLength: binLen }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: positions.byteLength, target: 34962 },
      { buffer: 0, byteOffset: positions.byteLength, byteLength: indices.byteLength, target: 34963 },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 8,
        type: 'VEC3',
        min: [-hw, 0, -hd],
        max: [hw, h, hd],
      },
      { bufferView: 1, componentType: 5123, count: 36, type: 'SCALAR' },
    ],
  });
  const jsonBytesRaw = new TextEncoder().encode(gltfJson);
  const jsonPad = (4 - (jsonBytesRaw.byteLength % 4)) % 4;
  const jsonChunkLen = jsonBytesRaw.byteLength + jsonPad;
  const totalLen = 12 + 8 + jsonChunkLen + 8 + binChunkLen;

  const out = new Uint8Array(totalLen);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x46546c67, true); // glTF
  view.setUint32(4, 2, true);
  view.setUint32(8, totalLen, true);
  view.setUint32(12, jsonChunkLen, true);
  view.setUint32(16, 0x4e4f534a, true); // JSON
  out.set(jsonBytesRaw, 20);
  for (let i = 0; i < jsonPad; i++) out[20 + jsonBytesRaw.byteLength + i] = 0x20;

  const binHeaderOffset = 20 + jsonChunkLen;
  view.setUint32(binHeaderOffset, binChunkLen, true);
  view.setUint32(binHeaderOffset + 4, 0x004e4942, true); // BIN
  out.set(new Uint8Array(positions.buffer), binHeaderOffset + 8);
  out.set(new Uint8Array(indices.buffer), binHeaderOffset + 8 + positions.byteLength);
  return out;
}

/** Kenney ZIP 内の GLB モデルの格納パス */
const GLB_ENTRY_PREFIX = 'Models/GLB format/';
/** GLB が相対参照する外部テクスチャの格納パス */
const GLB_TEXTURE_PREFIX = `${GLB_ENTRY_PREFIX}Textures/`;

/**
 * キットの外部テクスチャ展開
 * GLB が相対 URI (Textures/colormap.png) で参照するテクスチャを、そのキットの GLB と同じディレクトリ配下へ書き出す。
 * GLB 本体だけを出力すると実行時にテクスチャが 404 になり、モデルが無地で描画されるため。
 * @param entries ZIP の展開結果
 * @param kitOutDir キットの GLB 出力ディレクトリ
 */
function writeKitTextures(entries: Record<string, Uint8Array>, kitOutDir: string): void {
  fs.mkdirSync(kitOutDir, { recursive: true });
  for (const [entryPath, bytes] of Object.entries(entries)) {
    if (!entryPath.startsWith(GLB_TEXTURE_PREFIX) || entryPath.endsWith('/')) continue;
    const outPath = path.join(kitOutDir, 'Textures', entryPath.slice(GLB_TEXTURE_PREFIX.length));
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, bytes);
  }
}

/**
 * 古いモデルファイルの削除
 * models/ 配下のうち、manifest が参照する GLB とキットのテクスチャ (models/<kit>/Textures/) 以外を削除する。
 * 出力レイアウトの変更（キット別サブディレクトリ化）などで参照されなくなったファイルが残り続けないようにするため。
 * @param outDir 出力ディレクトリ
 * @param manifest 生成した manifest
 * @param kitDirs キットのサブディレクトリ名
 */
function pruneStaleModels(outDir: string, manifest: AssetManifest, kitDirs: string[]): void {
  const keep = new Set(Object.values(manifest.items).flatMap((item) => (item.modelPath ? [path.normalize(item.modelPath)] : [])));
  const textureDirs = kitDirs.map((kit) => path.normalize(path.join('models', kit, 'Textures')) + path.sep);
  /**
   * ディレクトリを再帰的に走査し、不要ファイルと空ディレクトリを削除する
   * @param dir 走査するディレクトリ
   */
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(outDir, full);
      if (entry.isDirectory()) {
        walk(full);
        if (fs.readdirSync(full).length === 0) fs.rmdirSync(full);
      } else if (!keep.has(rel) && !textureDirs.some((d) => rel.startsWith(d))) {
        fs.unlinkSync(full);
      }
    }
  };
  walk(path.join(outDir, 'models'));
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

  // キットごとにサブディレクトリへ出力する。両キットの GLB は同じ相対パス Textures/colormap.png で
  // 中身の異なるテクスチャを参照するため、同じディレクトリに置くと一方のテクスチャで上書きされる
  const zipSources = [
    { zipPath: options.roadZipPath, category: 'road_prop', kitDir: 'roads' },
    { zipPath: options.commercialZipPath, category: 'building', kitDir: 'commercial' },
  ];

  for (const src of zipSources) {
    const zipBuffer = fs.readFileSync(src.zipPath);
    const entries = unzipSync(new Uint8Array(zipBuffer));

    const kitOutDir = path.join(modelsOutDir, src.kitDir);
    writeKitTextures(entries, kitOutDir);

    for (const [entryPath, bytes] of Object.entries(entries)) {
      if (!entryPath.startsWith(GLB_ENTRY_PREFIX) || !entryPath.endsWith('.glb')) {
        continue;
      }
      const assetId = path.basename(entryPath, '.glb');
      const sourceHash = crypto.createHash('sha256').update(bytes).digest('hex');

      const modelPath = `models/${src.kitDir}/${assetId}.glb`;
      const outGlbPath = path.join(options.outDir, modelPath);
      const cached = cache[assetId];
      if (cached && cached.sourceHash === sourceHash && cached.modelPath === modelPath && fs.existsSync(outGlbPath)) {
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

      fs.writeFileSync(outGlbPath, bytes);

      const item: AssetManifestItem = {
        assetId,
        renderMode: 'mesh_3d',
        modelPath,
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

  // v2 固有 3D プロップ（自販機・信号機・施設ゲート・クラッシャー）を有効な GLB ファイルとして出力
  const v2CustomProps: Array<{
    assetId: string;
    bounds: [number, number, number];
    color: [number, number, number];
    previewColor: string;
  }> = [
    { assetId: 'vending_machine', bounds: [1.4, 2.2, 1.0], color: [0.15, 0.55, 0.95], previewColor: '#2563eb' },
    { assetId: 'traffic_light_standard', bounds: [0.6, 4.5, 0.6], color: [0.25, 0.3, 0.38], previewColor: '#475569' },
    { assetId: 'paint_shop_gate', bounds: [8.0, 5.0, 8.0], color: [0.95, 0.65, 0.1], previewColor: '#f59e0b' },
    { assetId: 'car_crusher_unit', bounds: [8.0, 4.5, 8.0], color: [0.85, 0.25, 0.25], previewColor: '#ef4444' },
  ];

  for (const prop of v2CustomProps) {
    const glbBytes = buildBoxGlb(prop.bounds[0], prop.bounds[1], prop.bounds[2], prop.color);
    const sourceHash = crypto.createHash('sha256').update(glbBytes).digest('hex');
    const cached = cache[prop.assetId];
    if (cached && cached.sourceHash === sourceHash) {
      items[prop.assetId] = cached;
      skippedCount++;
      continue;
    }
    fs.writeFileSync(path.join(modelsOutDir, `${prop.assetId}.glb`), glbBytes);
    const item: AssetManifestItem = {
      assetId: prop.assetId,
      renderMode: 'mesh_3d',
      modelPath: `models/${prop.assetId}.glb`,
      boundsMeters: prop.bounds,
      spanBlocks: [
        Math.max(1, Math.ceil(prop.bounds[0] / PLACEMENT_BLOCK_METERS)),
        Math.max(1, Math.ceil(prop.bounds[2] / PLACEMENT_BLOCK_METERS)),
      ],
      previewColor: prop.previewColor,
      alignToRoad: false,
      foundationSkirtMeters: 0,
      scaleFactor: 1.0,
      sourceHash,
    };
    items[prop.assetId] = item;
    cache[prop.assetId] = item;
    processedCount++;
  }

  const manifest: AssetManifest = { version: '1.0', items };
  pruneStaleModels(options.outDir, manifest, zipSources.map((src) => src.kitDir));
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
  severity: 'error' | 'warning' | 'info';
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

  // ノード無しの平面交差（エディタでは確定時に自動ノード化される。road_geometry_and_junction_spec §7）
  for (const x of findEdgeCrossings(project.nodes, project.edges)) {
    issues.push({
      severity: 'warning',
      code: 'UNNODED_CROSSING',
      message: `Edges ${x.edgeA} and ${x.edgeB} cross without a junction node`,
      x: x.point[0],
      y: x.point[1],
    });
  }

  // 地形がある場合は地形表面（崖のスロープ化を含む）で生成し、CLIFF_RAMP / STEEP_CLIFF_RAMP も報告する
  const hasTerrain = project.terrainCells.length > 0;
  const roadMesh = hasTerrain
    ? buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, project.chunksX, getProjectTerrainSurface(project))
    : buildRoadNetworkGeometry(project.nodes, project.edges);
  for (const w of roadMesh.warnings) {
    issues.push({
      severity: roadWarningSeverity(w.code),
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

interface V2MapJson {
  id: string;
  spec?: {
    id?: string;
    name?: string;
    description?: string;
    width?: number;
    height?: number;
    seed?: number;
    hasCircularTrain?: boolean;
  };
  topology: {
    gridSize: { width: number; height: number };
    tileMeters?: number;
    anchors: Array<{
      id: string;
      gridPos: { x: number; y: number };
      elevation: number;
      biome: string;
      hasTrafficLight: boolean;
    }>;
    roads: Array<{
      id: string;
      from: string;
      to: string;
      roadProfile: RoadProfileId;
      medianStyle: 'none' | 'planted_trees' | 'guardrail_lights' | 'expressway_pillars';
      sidewalkLeft: 'S1_STANDARD' | 'S2_BOULEVARD' | 'S3_COMMERCIAL' | 'S4_ARCADE' | 'S5_WATERFRONT';
      sidewalkRight: 'S1_STANDARD' | 'S2_BOULEVARD' | 'S3_COMMERCIAL' | 'S4_ARCADE' | 'S5_WATERFRONT';
      routingStyle?: string;
    }>;
    elevatedNetworks?: Array<{
      id: string;
      type: string;
      elevationOffset: number;
      waypoints: Array<[number, number]>;
    }>;
    zones?: Array<{
      id: string;
      biome: string;
      baseElevation: number;
      polygon: Array<[number, number]>;
    }>;
  };
}

/**
 * 既存 v2 マップ JSON (TopologyData) を v3 MapProject (200mチャンク/メートル座標) へ変換する
 */
export function convertV2MapToV3Project(v2: V2MapJson): MapProject {
  const topo = v2.topology;
  const tileMeters = topo.tileMeters ?? 4;
  const worldW = topo.gridSize.width * tileMeters;
  const worldH = topo.gridSize.height * tileMeters;
  const chunksX = Math.max(1, Math.ceil(worldW / CHUNK_METERS));
  const chunksY = Math.max(1, Math.ceil(worldH / CHUNK_METERS));

  const nodes: MapNode[] = topo.anchors.map((a) => ({
    id: a.id,
    x: Math.round(a.gridPos.x * tileMeters),
    y: Math.round(a.gridPos.y * tileMeters),
    z: a.elevation * 1.5,
    hasTrafficLight: a.hasTrafficLight,
  }));

  const edges: MapEdge[] = topo.roads.map((r) => ({
    id: r.id,
    kind: 'road',
    from: r.from,
    to: r.to,
    geometryType: r.routingStyle === 'diagonal_allowed' ? 'line' : 'orthogonal',
    controlPoints: [],
    elevationMode: 'ground',
    roadProfile: r.roadProfile,
    medianStyle: r.medianStyle,
    sidewalkLeft: r.sidewalkLeft,
    sidewalkRight: r.sidewalkRight,
  }));

  for (const elev of topo.elevatedNetworks ?? []) {
    if (elev.waypoints.length < 2) continue;
    const isRail = elev.type.includes('railway');
    for (let i = 0; i < elev.waypoints.length; i++) {
      const [wx, wy] = elev.waypoints[i];
      nodes.push({
        id: `${elev.id}_wp_${i}`,
        x: Math.round(wx * tileMeters),
        y: Math.round(wy * tileMeters),
        z: elev.elevationOffset * 1.5,
      });
      if (i > 0) {
        edges.push({
          id: `${elev.id}_seg_${i - 1}`,
          kind: isRail ? 'rail' : 'road',
          from: `${elev.id}_wp_${i - 1}`,
          to: `${elev.id}_wp_${i}`,
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        });
      }
    }
  }

  const zoningAreas = (topo.zones ?? []).map((z, idx) => ({
    id: z.id,
    priority: 10 + idx,
    biome: z.biome,
    archetype: 'commercial',
    heightMultiplier: 1.2,
    density: 0.85,
    seed: (v2.spec?.seed ?? 100) + idx,
    polygon: z.polygon.map(([px, py]): [number, number] => [
      Math.round(px * tileMeters),
      Math.round(py * tileMeters),
    ]),
  }));

  if (zoningAreas.length === 0) {
    const defaultBiome = topo.anchors[0]?.biome ?? 'shibuya_neon';
    zoningAreas.push({
      id: 'default_world_zone',
      priority: 1,
      biome: defaultBiome,
      archetype: 'commercial',
      heightMultiplier: 1.2,
      density: 0.85,
      seed: v2.spec?.seed ?? 101,
      polygon: [
        [0, 0],
        [chunksX * CHUNK_METERS, 0],
        [chunksX * CHUNK_METERS, chunksY * CHUNK_METERS],
        [0, chunksY * CHUNK_METERS],
      ],
    });
  }

  const cols = chunksX * TERRAIN_CELLS_PER_CHUNK;
  const rows = chunksY * TERRAIN_CELLS_PER_CHUNK;
  const terrainCells = Array.from({ length: cols * rows }, (_, idx) => {
    const rx = idx % cols;
    const ry = Math.floor(idx / cols);
    const wx = (rx + 0.5) * TERRAIN_CELL_METERS;
    const wy = (ry + 0.5) * TERRAIN_CELL_METERS;
    let nearestZ = 0;
    let bestDist = Infinity;
    for (const n of nodes) {
      const d = Math.hypot(n.x - wx, n.y - wy);
      if (d < bestDist) {
        bestDist = d;
        nearestZ = n.z;
      }
    }
    return {
      z: nearestZ,
      slopeEast: true,
      slopeSouth: true,
    };
  });

  const resolvedId = v2.id ?? v2.spec?.id ?? 'converted_map';
  const resolvedSpec = v2.spec
    ? {
        name: v2.spec.name ?? resolvedId,
        description: v2.spec.description ?? '',
        width: v2.spec.width ?? topo.gridSize.width,
        height: v2.spec.height ?? topo.gridSize.height,
        seed: v2.spec.seed ?? 101,
        hasCircularTrain: Boolean(v2.spec.hasCircularTrain),
      }
    : undefined;

  return {
    version: '3.0',
    id: resolvedId,
    ...(resolvedSpec ? { spec: resolvedSpec } : {}),
    seed: v2.spec?.seed ?? 101,
    chunksX,
    chunksY,
    style: { buildingStyle: 'v2_window_box' },
    nodes,
    edges,
    zoningAreas,
    terrainCells,
    manualStamps: [],
  };
}
