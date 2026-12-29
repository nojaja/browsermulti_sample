import { resolveStationSites } from '../domain/rail/railStations';
import { buildBarrierZones } from '../domain/road/barrierZones';
import { CHUNK_METERS, type MapProject, projectPlayableBounds } from '../domain/schema/mapSchema';
import { compileCityMap } from './MapCompiler';
import type { MapId } from './MapSpecs';
import { type BiomeId, type CityMapData, MAP_TILE_SIZE_METERS, type TopologyData, type TopologyZone } from './MapTypes';
import { applyChunkBiomes, buildBiomeSpawnsFromMeta } from './runtime/BiomeTables';
import { applyBlockCollisions, syncTerrainElevations } from './runtime/BuildingTileRaster';
import { buildElevatedNetworks, buildRailEdgePaths, buildRailEdgeTracks } from './runtime/RailNetworkRestore';
import { type TileGrid, type TopologyBuild, buildAnchors, pushEdgeRoads } from './runtime/RoadTopologyBuilder';
import { ensureSpawnPoints } from './runtime/SpawnPointPlacement';
import { applyWorldObjects } from './runtime/WorldObjectPlacement';

export {
  type AbstractLoopNpc,
  AbstractNpcRunner,
  type ChunkRingState,
  RegionStreamManager,
  canEntitiesCollideByLayer,
} from './runtime/RegionStreaming';
export {
  loadEditorDraftFromIndexedDb,
  receiveEditorPreviewSync,
  saveEditorDraftToIndexedDb,
} from './runtime/EditorDraftBridge';
export {
  type PreviewDescriptorCache,
  type PreviewSceneDescriptor,
  buildPreviewSceneDescriptor,
  buildPreviewSceneDescriptorInSlices,
  settlePlants,
} from './runtime/PreviewSceneDescriptor';
export {
  type LoadV4MapOptions,
  MapNotFoundError,
  getCachedV3MapProject,
  getV4MapOpfsScope,
  invalidateV3MapProjectCache,
  loadV3MapProject,
  loadV4MapProject,
  registerV3MapProject,
  releaseOtherLoadedMaps,
} from './runtime/MapProjectLoader';
export { buildElevatedNetworks, buildRailEdgePaths, buildRailEdgeTracks } from './runtime/RailNetworkRestore';
export {
  applyBlockCollisions,
  buildBuildingCollisionBoxes,
  computePolygonCentroid,
  markBuildingTileAtWorld,
  markPolygonTiles,
  markRectTiles,
} from './runtime/BuildingTileRaster';
export { applyWorldObjects } from './runtime/WorldObjectPlacement';
export { ensureSpawnPoints, isSafeSpawnTile } from './runtime/SpawnPointPlacement';

interface CompiledCityMapCacheEntry {
  nodesRef: MapProject['nodes'];
  edgesRef: MapProject['edges'];
  cellsRef: MapProject['terrainCells'];
  map: CityMapData;
}

const compiledCityMapCache = new WeakMap<MapProject, Map<MapId, CompiledCityMapCacheEntry>>();

/**
 * キャッシュ済みの CityMapData をテストやワールド間のミューテーションから隔離するため軽量複製する
 * @param base コンパイル済み CityMapData
 * @returns 複製された CityMapData
 */
function cloneCityMapData(base: CityMapData): CityMapData {
  return {
    ...base,
    tiles: base.tiles.slice(),
    buildingBoxes: base.buildingBoxes?.slice(),
    heights: base.heights.slice(),
    baseElevations: base.baseElevations.slice(),
    slopeTiles: base.slopeTiles.slice(),
    elevatedTiles: base.elevatedTiles.slice(),
    elevatedHeights: base.elevatedHeights.slice(),
    medianTiles: base.medianTiles.slice(),
    sidewalkStyles: base.sidewalkStyles.slice(),
    biomes: base.biomes.slice(),
    biomeIds: base.biomeIds?.slice(),
    crosswalks: base.crosswalks.slice(),
    roadMask: base.roadMask.slice(),
    roadArrows: base.roadArrows.slice(),
    stopLines: base.stopLines.slice(),
    tunnelBlockers: base.tunnelBlockers.slice(),
    spawnPoints: base.spawnPoints.slice(),
    vehicleSpawns: base.vehicleSpawns.slice(),
    pickupSpawns: base.pickupSpawns.map((p) => ({ ...p })),
    paintShops: base.paintShops.slice(),
    crushers: base.crushers.slice(),
    mapZones: base.mapZones.map((z) => ({ ...z })),
    facilityZones: base.facilityZones.map((f) => ({ ...f })),
  };
}

/**
 * キャッシュからコンパイル済み CityMapData の複製を取得する
 * @param project マッププロジェクト
 * @param mapId マップ ID
 * @returns キャッシュヒット時は複製された CityMapData、未登録・変更時は undefined
 */
function getCachedCompiledCityMap(project: MapProject, mapId: MapId): CityMapData | undefined {
  const cached = compiledCityMapCache.get(project)?.get(mapId);
  if (!cached) return undefined;
  if (
    cached.nodesRef !== project.nodes ||
    cached.edgesRef !== project.edges ||
    cached.cellsRef !== project.terrainCells
  ) {
    return undefined;
  }
  return cloneCityMapData(cached.map);
}

/**
 * コンパイル済み CityMapData を WeakMap キャッシュへ保存する
 * @param project マッププロジェクト
 * @param mapId マップ ID
 * @param cityMap コンパイル済み CityMapData
 */
function storeCompiledCityMap(project: MapProject, mapId: MapId, cityMap: CityMapData): void {
  let byMapId = compiledCityMapCache.get(project);
  if (!byMapId) {
    byMapId = new Map();
    compiledCityMapCache.set(project, byMapId);
  }
  byMapId.set(mapId, {
    nodesRef: project.nodes,
    edgesRef: project.edges,
    cellsRef: project.terrainCells,
    map: cityMap,
  });
}

/**
 * v3 MapProject を本体ランタイム用 CityMapData へコンパイルする
 * 同一 MapProject（かつ主要配列参照が一致）に対しては WeakMap キャッシュから複製を返す。
 * @param project マッププロジェクト
 * @param mapId マップ ID
 * @returns ランタイム用マップ
 */
export function compileV3ProjectToCityMap(project: MapProject, mapId: MapId): CityMapData {
  const cached = getCachedCompiledCityMap(project, mapId);
  if (cached) return cached;
  const ts = MAP_TILE_SIZE_METERS;
  const g: TileGrid = {
    ts,
    width: Math.max(32, Math.round((project.spec.chunksX * CHUNK_METERS) / ts)),
    height: Math.max(32, Math.round((project.spec.chunksY * CHUNK_METERS) / ts)),
  };
  const build: TopologyBuild = { g, anchors: buildAnchors(project, g), roads: [] };
  pushEdgeRoads(project, build);

  const zones: TopologyZone[] = project.zoningAreas.map((z) => ({
    id: z.id,
    biome: (z.biome as BiomeId) || 'shibuya_neon',
    baseElevation: 1,
    polygon: z.polygon.map(([px, py]): [number, number] => [Math.round(px / ts), Math.round(py / ts)]),
  }));
  const topology: TopologyData = {
    version: '2.0',
    gridSize: { width: g.width, height: g.height },
    chunkSize: 16,
    tileMeters: ts,
    anchors: build.anchors,
    roads: build.roads,
    elevatedNetworks: buildElevatedNetworks(project, ts),
    zones,
    biomeSpawns: buildBiomeSpawnsFromMeta(project),
    railPaths: buildRailEdgePaths(project),
    railTracks: buildRailEdgeTracks(project),
    stationSites: resolveStationSites(project),
  };
  // 乱数の種はマップファイルの spec を正とする（組み込みのマップ一覧に無い ID でも同じに動く）
  const cityMap = compileCityMap(topology, { blocks: {} }, { patches: [] }, mapId, { seed: project.spec.seed });
  const pb = projectPlayableBounds(project);
  cityMap.playableBounds = pb;
  cityMap.barriers = buildBarrierZones(project.nodes, project.edges);
  if (pb.hasBorder) {
    const pw = pb.maxX - pb.minX;
    const ph = pb.maxY - pb.minY;
    for (const f of cityMap.facilityZones) {
      if (f.kind === 'police_station') {
        f.x = pb.minX + pw * 0.25;
        f.y = pb.minY + ph * 0.25;
      } else if (f.kind === 'fire_station') {
        f.x = pb.minX + pw * 0.75;
        f.y = pb.minY + ph * 0.25;
      } else if (f.kind === 'hospital') {
        f.x = pb.minX + pw * 0.25;
        f.y = pb.minY + ph * 0.75;
      }
    }
  }

  // 10m 配置ブロック (placeChunkBlocks) の建物・公園・水域と、25m 地形標高 (terrainCells) を物理マップへ同期する
  syncTerrainElevations(cityMap, project, ts);
  cityMap.biomeSpawns = buildBiomeSpawnsFromMeta(project);
  applyChunkBiomes(cityMap, project, ts);
  applyBlockCollisions(cityMap, project, ts);
  applyWorldObjects(cityMap, project, ts);
  ensureSpawnPoints(cityMap, project, ts);
  storeCompiledCityMap(project, mapId, cityMap);
  return cloneCityMapData(cityMap);
}
