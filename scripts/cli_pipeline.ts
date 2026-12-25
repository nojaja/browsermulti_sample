import { isRailEdge } from '../src/domain/rail/railEdge';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { unzipSync } from 'fflate';
import { type GeoBounds, geoRectForPlayable, projectGeoPoint, unprojectGeoPoint } from '../src/domain/geo/geoProjection';
import {
  buildRoadNetworkGeometry,
  findEdgeCrossings,
  getProjectTerrainSurface,
  placeChunkBlocks,
  roadWarningSeverity,
} from '../src/domain/index';
import {
  type AssetManifest,
  type AssetManifestItem,
  BORDER_CHUNKS,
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
} from '../src/domain/schema/mapSchema';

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

export interface OsmNodeInput {
  id: string;
  lat: number;
  lon: number;
  z?: number;
  ele?: number | string;
}

export interface OsmWayInput {
  id: string;
  nodeIds: string[];
  highway?: string;
  railway?: string;
  lanes?: number | string;
  bridge?: string;
  tunnel?: string;
}

export interface OsmInputData {
  nodes: OsmNodeInput[];
  ways: OsmWayInput[];
}

/** Overpass API 等の標準 OSM JSON 形式 */
export interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number | string;
  lat?: number;
  lon?: number;
  nodes?: Array<number | string>;
  tags?: Record<string, string>;
}

export interface OverpassOsmInput {
  elements: OverpassElement[];
}

export interface DemGridInput {
  bounds: { minLat: number; maxLat: number; minLon: number; maxLon: number };
  cols: number;
  rows: number;
  elevations: number[];
}

export interface DemPointInput {
  lat: number;
  lon: number;
  elevation: number;
}

export interface DemPointsInput {
  points: DemPointInput[];
}

export type DemInputData = DemGridInput | DemPointsInput;

export interface ImportMapOptions {
  osmInput: OsmInputData | OverpassOsmInput;
  demInput?: DemInputData;
  existingProject?: MapProject;
  mergeBounds?: { minX: number; minY: number; maxX: number; maxY: number };
  /** 環七通り内側エリアでクリッピングするか（デフォルト: true） */
  clipToKannana?: boolean;
  /** 出力マップ ID（デフォルト: 'imported_map'） */
  mapId?: string;
  /** 標高スケール係数（デフォルト: 1.0） */
  elevationScale?: number;
  /** 標高の離散化ステップ（メートル、省略時は連続値） */
  elevationStep?: number;
  /** 次数2の中間ノードを spline (カーブ) / orthogonal (クランク) / line へ縮約するか（デフォルト: true） */
  simplifyCurves?: boolean;
  /** 投影元の範囲とプレイ可能エリアの大きさ（省略時は環七全域）。外周に境界チャンクを加える */
  geoArea?: { bounds: GeoBounds; playable: [number, number] };
}

/**
 * 環七通り（都道318号）内側エリアの概略ポリゴン（[lat, lon]）
 * 平和島・馬込・世田谷代田・高円寺・板橋本町・王子神谷・西新井・青砥・葛西・湾岸を結ぶ閉領域
 */
export const KANNANA_INNER_POLYGON: ReadonlyArray<readonly [number, number]> = [
  [35.573, 139.742], // 平和島・大森南
  [35.595, 139.695], // 馬込・洗足池
  [35.648, 139.655], // 若林・世田谷代田
  [35.706, 139.649], // 高円寺・大和町
  [35.758, 139.695], // 小竹向原・板橋本町
  [35.774, 139.745], // 王子神谷・鹿浜橋
  [35.772, 139.805], // 西新井・青井
  [35.742, 139.856], // 青砥・奥戸
  [35.675, 139.872], // 一之江・葛西
  [35.625, 139.845], // 葛西臨海・お台場南
  [35.595, 139.775], // 大井埠頭
];

const KANNANA_BOUNDS = {
  minLat: 35.57,
  maxLat: 35.778,
  minLon: 139.645,
  maxLon: 139.875,
};

function isPointInPolygon(lat: number, lon: number, polygon: ReadonlyArray<readonly [number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [yi, xi] = polygon[i];
    const [yj, xj] = polygon[j];
    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function projectLatLonToWorldMeters(
  lat: number,
  lon: number,
  chunksX = DEFAULT_WORLD_CHUNKS_X,
  chunksY = DEFAULT_WORLD_CHUNKS_Y,
): [number, number] {
  const worldW = chunksX * CHUNK_METERS;
  const worldH = chunksY * CHUNK_METERS;
  const xNorm = (lon - KANNANA_BOUNDS.minLon) / (KANNANA_BOUNDS.maxLon - KANNANA_BOUNDS.minLon);
  // ゲーム内座標は +x が東、+y が南（北端が y=0、南端が y=worldH）
  const yNorm = (KANNANA_BOUNDS.maxLat - lat) / (KANNANA_BOUNDS.maxLat - KANNANA_BOUNDS.minLat);
  return [Math.round(xNorm * worldW * 100) / 100, Math.round(yNorm * worldH * 100) / 100];
}

function unprojectWorldMetersToLatLon(
  wx: number,
  wy: number,
  chunksX = DEFAULT_WORLD_CHUNKS_X,
  chunksY = DEFAULT_WORLD_CHUNKS_Y,
): [number, number] {
  const worldW = chunksX * CHUNK_METERS;
  const worldH = chunksY * CHUNK_METERS;
  const lon = KANNANA_BOUNDS.minLon + (wx / worldW) * (KANNANA_BOUNDS.maxLon - KANNANA_BOUNDS.minLon);
  const lat = KANNANA_BOUNDS.maxLat - (wy / worldH) * (KANNANA_BOUNDS.maxLat - KANNANA_BOUNDS.minLat);
  return [lat, lon];
}

function parseNumericTag(val: number | string | undefined): number | undefined {
  if (typeof val === 'number') return Number.isFinite(val) ? val : undefined;
  if (typeof val === 'string') {
    const parsed = Number.parseFloat(val);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function normalizeOsmInput(input: OsmInputData | OverpassOsmInput): OsmInputData {
  if ('elements' in input && Array.isArray(input.elements)) {
    const nodes: OsmNodeInput[] = [];
    const ways: OsmWayInput[] = [];
    for (const el of input.elements) {
      if (el.type === 'node' && typeof el.lat === 'number' && typeof el.lon === 'number') {
        nodes.push({
          id: String(el.id),
          lat: el.lat,
          lon: el.lon,
          ele: el.tags?.ele,
        });
      } else if (el.type === 'way' && Array.isArray(el.nodes) && el.nodes.length >= 2) {
        ways.push({
          id: String(el.id),
          nodeIds: el.nodes.map((nid) => String(nid)),
          highway: el.tags?.highway,
          railway: el.tags?.railway,
          lanes: el.tags?.lanes,
          bridge: el.tags?.bridge,
          tunnel: el.tags?.tunnel,
        });
      }
    }
    return { nodes, ways };
  }
  if ('nodes' in input && Array.isArray(input.nodes) && 'ways' in input && Array.isArray(input.ways)) {
    return input;
  }
  throw new Error('runImportMap: invalid osmInput');
}

function sampleDemElevation(lat: number, lon: number, demInput: DemInputData): number {
  if ('elevations' in demInput) {
    const { bounds, cols, rows, elevations } = demInput;
    if (cols <= 0 || rows <= 0 || elevations.length === 0) return 0;
    const u = Math.max(0, Math.min(1, (lon - bounds.minLon) / Math.max(1e-9, bounds.maxLon - bounds.minLon)));
    const v = Math.max(0, Math.min(1, (bounds.maxLat - lat) / Math.max(1e-9, bounds.maxLat - bounds.minLat)));
    const fx = u * (cols - 1);
    const fy = v * (rows - 1);
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(cols - 1, x0 + 1);
    const y1 = Math.min(rows - 1, y0 + 1);
    const tx = fx - x0;
    const ty = fy - y0;
    const z00 = elevations[y0 * cols + x0] ?? 0;
    const z10 = elevations[y0 * cols + x1] ?? z00;
    const z01 = elevations[y1 * cols + x0] ?? z00;
    const z11 = elevations[y1 * cols + x1] ?? z00;
    const zTop = z00 + (z10 - z00) * tx;
    const zBot = z01 + (z11 - z01) * tx;
    return zTop + (zBot - zTop) * ty;
  }

  const pts = demInput.points;
  if (!pts || pts.length === 0) return 0;
  let weightSum = 0;
  let valSum = 0;
  for (const p of pts) {
    const d2 = (lat - p.lat) ** 2 + (lon - p.lon) ** 2;
    if (d2 < 1e-12) return p.elevation;
    const w = 1 / d2;
    weightSum += w;
    valSum += w * p.elevation;
  }
  return weightSum > 0 ? valSum / weightSum : 0;
}

function interpolateElevationFromNodes(wx: number, wy: number, nodes: MapNode[]): number {
  if (nodes.length === 0) return 0;
  let weightSum = 0;
  let valSum = 0;
  for (const n of nodes) {
    const d2 = (wx - n.x) ** 2 + (wy - n.y) ** 2;
    if (d2 < 1e-6) return n.z;
    const w = 1 / d2;
    weightSum += w;
    valSum += w * n.z;
  }
  return weightSum > 0 ? valSum / weightSum : 0;
}

function formatElevation(rawZ: number, scale: number, step?: number): number {
  const scaled = Math.max(0, rawZ * scale);
  const quantized = step && step > 0 ? Math.round(scaled / step) * step : scaled;
  return Math.round(quantized * 100) / 100;
}

function inferRoadProfile(highway?: string, lanes?: number): RoadProfileId {
  if ((lanes && lanes >= 6) || highway === 'trunk' || highway === 'motorway') return 'R4_6L_MED';
  if ((lanes && lanes >= 4) || highway === 'primary') return 'R3_4L_MED';
  if (highway === 'secondary') return 'R2_4L';
  return 'R1_2L';
}

function inferMedianStyle(profile: RoadProfileId, highway?: string): MapEdge['medianStyle'] {
  if (profile !== 'R3_4L_MED' && profile !== 'R4_6L_MED') return 'none';
  if (highway === 'motorway' || highway === 'trunk') return 'expressway_pillars';
  return 'planted_trees';
}

function pointToSegmentDist(p: [number, number], a: [number, number], b: [number, number]): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-9) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function simplifyControlPoints(pts: Array<[number, number]>, minDist = 1.0, colinearTol = 0.5): Array<[number, number]> {
  if (pts.length <= 2) return pts.slice(1, -1);
  const kept: Array<[number, number]> = [];
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = kept.length > 0 ? kept[kept.length - 1] : pts[0];
    const curr = pts[i];
    const next = pts[i + 1];
    if (Math.hypot(curr[0] - prev[0], curr[1] - prev[1]) < minDist) continue;
    if (pointToSegmentDist(curr, prev, next) < colinearTol) continue;
    kept.push([Math.round(curr[0] * 100) / 100, Math.round(curr[1] * 100) / 100]);
  }
  return kept;
}

function maxBezierFitError(
  a: [number, number],
  c: [number, number],
  b: [number, number],
  intermediates: Array<[number, number]>,
): number {
  const samples = 16;
  const curvePts: Array<[number, number]> = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const u = 1 - t;
    curvePts.push([
      u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
      u * u * a[1] + 2 * u * t * c[1] + t * t * b[1],
    ]);
  }
  let maxErr = 0;
  for (const p of intermediates) {
    let best = Infinity;
    for (let i = 0; i < curvePts.length - 1; i++) {
      best = Math.min(best, pointToSegmentDist(p, curvePts[i], curvePts[i + 1]));
    }
    if (best > maxErr) maxErr = best;
  }
  return maxErr;
}

/**
 * 連続する中間屈曲点列から、v3 仕様の直線 (line)・カーブ (spline)・クランク/折れ線 (orthogonal) を判定し制御点を算出する
 */
function classifyChainGeometry(
  pts: Array<[number, number]>,
): { geometryType: MapEdge['geometryType']; controlPoints: Array<[number, number]> } {
  if (pts.length <= 2) {
    return { geometryType: 'line', controlPoints: [] };
  }

  const a = pts[0];
  const b = pts[pts.length - 1];
  const intermediates = pts.slice(1, -1);

  let maxLineDev = 0;
  for (const p of intermediates) {
    maxLineDev = Math.max(maxLineDev, pointToSegmentDist(p, a, b));
  }
  if (maxLineDev < 1.5) {
    return { geometryType: 'line', controlPoints: [] };
  }

  // 各折れ点の角度 (dot) と曲がり向き (cross) を調べる
  let hasSharpTurn = false;
  let signSum = 0;
  let hasSignFlip = false;
  let prevSign = 0;

  for (let i = 1; i < pts.length - 1; i++) {
    const dx1 = pts[i][0] - pts[i - 1][0];
    const dy1 = pts[i][1] - pts[i - 1][1];
    const dx2 = pts[i + 1][0] - pts[i][0];
    const dy2 = pts[i + 1][1] - pts[i][1];
    const l1 = Math.hypot(dx1, dy1);
    const l2 = Math.hypot(dx2, dy2);
    if (l1 < 1e-6 || l2 < 1e-6) continue;
    const dot = (dx1 * dx2 + dy1 * dy2) / (l1 * l2);
    const cross = (dx1 * dy2 - dy1 * dx2) / (l1 * l2);
    // 約56度以上の急折れ（直角クランク等）は orthogonal 扱い
    if (dot < 0.55) {
      hasSharpTurn = true;
    }
    if (Math.abs(cross) > 0.05) {
      const s = cross > 0 ? 1 : -1;
      if (prevSign !== 0 && prevSign !== s) hasSignFlip = true;
      prevSign = s;
      signSum += s;
    }
  }

  // 単一方向の緩やかなカーブは 2次ベジェ (spline) 近似を試みる
  if (!hasSharpTurn && !hasSignFlip && signSum !== 0) {
    const midIdx = Math.floor(pts.length / 2);
    const m = pts[midIdx];
    const ctrl: [number, number] = [
      Math.round((2 * m[0] - 0.5 * (a[0] + b[0])) * 100) / 100,
      Math.round((2 * m[1] - 0.5 * (a[1] + b[1])) * 100) / 100,
    ];
    const minCtrlDist = Math.min(Math.hypot(ctrl[0] - a[0], ctrl[1] - a[1]), Math.hypot(b[0] - ctrl[0], b[1] - ctrl[1]));
    if (minCtrlDist >= 12.0 && maxBezierFitError(a, ctrl, b, intermediates) <= 4.0) {
      return { geometryType: 'spline', controlPoints: [ctrl] };
    }
  }

  // クランク・S字・多段カーブは line（角丸め付き制御点折れ線）として再現
  const simplified = simplifyControlPoints(pts);
  if (simplified.length === 0) {
    return { geometryType: 'line', controlPoints: [] };
  }
  return { geometryType: 'line', controlPoints: simplified };
}

/**
 * 外部地図インポート変換ツール (`import:map`)
 * OSM/Overpass データと DEM 標高データを環七通り内側エリアでクリッピング・投影し、
 * 現行 v3 仕様の MapProject JSON を生成する（既存プロジェクトへの矩形部分マージ対応）。
 */
export function runImportMap(options: ImportMapOptions): MapProject {
  const {
    osmInput,
    demInput,
    existingProject,
    mergeBounds,
    clipToKannana = true,
    mapId = 'imported_map',
    elevationScale = 1.0,
    elevationStep,
    simplifyCurves = true,
    geoArea,
  } = options;
  const normalized = normalizeOsmInput(osmInput);

  const defaultX = geoArea ? geoArea.playable[0] + BORDER_CHUNKS * 2 : DEFAULT_WORLD_CHUNKS_X;
  const defaultY = geoArea ? geoArea.playable[1] + BORDER_CHUNKS * 2 : DEFAULT_WORLD_CHUNKS_Y;
  const chunksX = existingProject?.spec.chunksX ?? defaultX;
  const chunksY = existingProject?.spec.chunksY ?? defaultY;
  const geoRect = geoArea && geoRectForPlayable(geoArea.playable[0], geoArea.playable[1]);
  const project = (lat: number, lon: number): [number, number] =>
    geoArea && geoRect
      ? projectGeoPoint(geoArea.bounds, geoRect, lat, lon)
      : projectLatLonToWorldMeters(lat, lon, chunksX, chunksY);
  const unproject = (wx: number, wy: number): [number, number] =>
    geoArea && geoRect
      ? unprojectGeoPoint(geoArea.bounds, geoRect, wx, wy)
      : unprojectWorldMetersToLatLon(wx, wy, chunksX, chunksY);

  const rawNodes: MapNode[] = [];
  const nodeCoordMap = new Map<string, [number, number]>();
  for (const n of normalized.nodes) {
    if (!geoArea && clipToKannana && !isPointInPolygon(n.lat, n.lon, KANNANA_INNER_POLYGON)) {
      continue;
    }
    const [wx, wy] = project(n.lat, n.lon);
    if (mergeBounds) {
      const inBounds =
        wx >= mergeBounds.minX &&
        wx <= mergeBounds.maxX &&
        wy >= mergeBounds.minY &&
        wy <= mergeBounds.maxY;
      if (!inBounds) continue;
    }
    const explicitZ = n.z ?? parseNumericTag(n.ele);
    const rawZ = explicitZ ?? (demInput ? sampleDemElevation(n.lat, n.lon, demInput) : 0);
    const z = formatElevation(rawZ, elevationScale, elevationStep);
    nodeCoordMap.set(n.id, [wx, wy]);
    rawNodes.push({ id: n.id, x: wx, y: wy, z });
  }

  // 複数の way で共有される交差点・自己ループ・端点をアンカーノードとして識別
  const wayRefCount = new Map<string, number>();
  for (const w of normalized.ways) {
    const seenInWay = new Set<string>();
    for (const nid of w.nodeIds) {
      if (!nodeCoordMap.has(nid)) continue;
      if (seenInWay.has(nid)) {
        wayRefCount.set(nid, (wayRefCount.get(nid) ?? 0) + 2);
      } else {
        seenInWay.add(nid);
        wayRefCount.set(nid, (wayRefCount.get(nid) ?? 0) + 1);
      }
    }
  }

  const importedEdges: MapEdge[] = [];
  const absorbedNodeIds = new Set<string>();

  for (const w of normalized.ways) {
    const isRail = Boolean(w.railway);
    const isViaduct = isRail || w.bridge === 'yes' || w.highway === 'motorway' || w.highway === 'motorway_link';
    const lanes = parseNumericTag(w.lanes);
    const roadProfile = inferRoadProfile(w.highway, lanes);
    const medianStyle = inferMedianStyle(roadProfile, w.highway);

    // 範囲外ノードで途切れた場合は連続サブパスに分割
    const subPaths: string[][] = [];
    let currentPath: string[] = [];
    for (const nid of w.nodeIds) {
      if (nodeCoordMap.has(nid)) {
        if (currentPath[currentPath.length - 1] !== nid) {
          currentPath.push(nid);
        }
      } else if (currentPath.length >= 2) {
        subPaths.push(currentPath);
        currentPath = [];
      } else {
        currentPath = [];
      }
    }
    if (currentPath.length >= 2) {
      subPaths.push(currentPath);
    }

    let edgeSeq = 0;
    for (const pathIds of subPaths) {
      if (!simplifyCurves) {
        for (let i = 0; i < pathIds.length - 1; i++) {
          importedEdges.push({
            id: `${w.id}_${edgeSeq++}`,
            kind: isRail ? 'rail' : 'road',
            from: pathIds[i],
            to: pathIds[i + 1],
            geometryType: 'line',
            controlPoints: [],
            elevationMode: isViaduct ? 'viaduct' : 'ground',
            roadProfile,
            medianStyle,
            sidewalkLeft: 'S1_STANDARD',
            sidewalkRight: 'S1_STANDARD',
          });
        }
        continue;
      }

      // アンカーノード（始終点・交差点）ごとに区間を区切り、中間屈曲点を spline/orthogonal/line へ縮約
      let segStart = 0;
      for (let i = 1; i < pathIds.length; i++) {
        const isLast = i === pathIds.length - 1;
        const isAnchor = (wayRefCount.get(pathIds[i]) ?? 0) >= 2;
        if (!isLast && !isAnchor) continue;

        const chainIds = pathIds.slice(segStart, i + 1);
        const chainCoords = chainIds.map((id) => nodeCoordMap.get(id)!);
        const { geometryType, controlPoints } = classifyChainGeometry(chainCoords);

        for (let k = 1; k < chainIds.length - 1; k++) {
          absorbedNodeIds.add(chainIds[k]);
        }

        importedEdges.push({
          id: `${w.id}_${edgeSeq++}`,
          kind: isRail ? 'rail' : 'road',
          from: chainIds[0],
          to: chainIds[chainIds.length - 1],
          geometryType,
          controlPoints,
          elevationMode: isViaduct ? 'viaduct' : 'ground',
          roadProfile,
          medianStyle,
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        });
        segStart = i;
      }
    }
  }

  const importedNodes = rawNodes.filter((n) => !absorbedNodeIds.has(n.id));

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

  const cols = chunksX * TERRAIN_CELLS_PER_CHUNK;
  const rows = chunksY * TERRAIN_CELLS_PER_CHUNK;
  const hasNodeElevation = importedNodes.some((n) => n.z !== 0);
  const terrainCells = Array.from({ length: cols * rows }, (_, idx) => {
    const rx = idx % cols;
    const ry = Math.floor(idx / cols);
    const wx = (rx + 0.5) * TERRAIN_CELL_METERS;
    const wy = (ry + 0.5) * TERRAIN_CELL_METERS;
    let rawZ = 0;
    if (demInput) {
      const [lat, lon] = unproject(wx, wy);
      rawZ = sampleDemElevation(lat, lon, demInput);
    } else if (hasNodeElevation) {
      rawZ = interpolateElevationFromNodes(wx, wy, importedNodes);
    }
    return {
      z: formatElevation(rawZ, elevationScale, elevationStep),
      slopeEast: true,
      slopeSouth: true,
    };
  });

  const worldW = chunksX * CHUNK_METERS;
  const worldH = chunksY * CHUNK_METERS;

  const defaultBiomes = [
    { id: 'shibuya_neon', name: '渋谷・原宿繁華街', color: '#ec4899', carDensity: 850, pedDensity: 950, carMultiplier: 1.0, pedMultiplier: 1.0 },
  ];

  return {
    version: '3.0',
    id: mapId,
    spec: {
      id: mapId,
      name: mapId,
      description: 'Imported Kannana Inner Area Map (v3)',
      chunksX,
      chunksY,
      seed: 1,
      hasCircularTrain: importedEdges.some((e) => isRailEdge(e)),
      ...(geoArea ? { hasBorderPadding: true } : {}),
      biomes: defaultBiomes,
    },
    nodes: importedNodes,
    edges: importedEdges,
    zoningAreas: [
      {
        id: 'default_world_zone',
        priority: 1,
        biome: 'shibuya_neon',
        archetype: 'commercial',
        heightMultiplier: 1.2,
        density: 0.85,
        seed: 1,
        polygon: [
          [0, 0],
          [worldW, 0],
          [worldW, worldH],
          [0, worldH],
        ],
      },
    ],
    terrainCells,
    chunkBiomes: {},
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
export function runLintMap(project: MapProject, _manifest: AssetManifest): LintIssue[] {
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
    ? buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, project.spec.chunksX, getProjectTerrainSurface(project))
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
  const { chunksX, chunksY, seed } = project.spec;
  const worldMetaJson = JSON.stringify({
    version: project.version,
    seed,
    chunksX,
    chunksY,
    chunkMeters: CHUNK_METERS,
    regionChunks: REGION_CHUNKS,
    terrainCellMeters: TERRAIN_CELL_METERS,
    placementBlockMeters: PLACEMENT_BLOCK_METERS,
    biomes: project.spec.biomes,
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
  const totalChunks = chunksX * chunksY;
  const chunkSummariesBin = new Uint8Array(totalChunks * 16);
  const sView = new DataView(chunkSummariesBin.buffer);
  for (let cy = 0; cy < chunksY; cy++) {
    for (let cx = 0; cx < chunksX; cx++) {
      const idx = cy * chunksX + cx;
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
  const regionsX = Math.ceil(chunksX / REGION_CHUNKS);
  const regionsY = Math.ceil(chunksY / REGION_CHUNKS);

  for (let ry = 0; ry < regionsY; ry++) {
    for (let rx = 0; rx < regionsX; rx++) {
      const chunkPayloads: Array<{ cx: number; cy: number; placements: unknown[] }> = [];
      for (let dy = 0; dy < REGION_CHUNKS; dy++) {
        for (let dx = 0; dx < REGION_CHUNKS; dx++) {
          const cx = rx * REGION_CHUNKS + dx;
          const cy = ry * REGION_CHUNKS + dy;
          if (cx >= chunksX || cy >= chunksY) continue;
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
 * 既に v3 MapProject 形式である場合はそのまま返す。
 * @param v2 - v2 マップ JSON または v3 MapProject
 * @returns v3 MapProject
 */
export function convertV2MapToV3Project(v2: V2MapJson | MapProject): MapProject {
  if ('version' in v2 && v2.version === '3.0' && !('topology' in v2 && v2.topology)) {
    return v2;
  }
  const v2Map = v2 as V2MapJson;
  const topo = v2Map.topology;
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
    geometryType: 'line',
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
  const defaultBiome = topo.anchors[0]?.biome ?? 'shibuya_neon';
  const biomeSet = new Set<string>([defaultBiome]);
  for (const a of topo.anchors) biomeSet.add(a.biome);
  for (const z of topo.zones ?? []) biomeSet.add(z.biome);

  return {
    version: '3.0',
    id: resolvedId,
    spec: {
      id: resolvedId,
      name: v2.spec?.name ?? resolvedId,
      description: v2.spec?.description ?? '',
      chunksX,
      chunksY,
      seed: v2.spec?.seed ?? 101,
      hasCircularTrain: Boolean(v2.spec?.hasCircularTrain),
      biomes: Array.from(biomeSet).map((id) => ({
        id,
        name: id,
        color: '#64748b',
        carDensity: 650,
        pedDensity: 650,
        carMultiplier: 1.0,
        pedMultiplier: 1.0,
      })),
    },
    nodes,
    edges,
    zoningAreas,
    terrainCells,
    chunkBiomes: {},
  };
}
