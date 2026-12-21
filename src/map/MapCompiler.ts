import type { RailTrack } from '../domain/rail/trainTracks';
import { compileCityBlocks } from './compiler/BlockArchetypeBuilder';
import { type CompileContext, createRng, pointInPolygon } from './compiler/CompilerTypes';
import {
  applyElevatedNetworks,
  applyManualPatches,
  buildTrainStations,
  placeFacilitiesAndSpawns,
} from './compiler/FacilityAndSpawnPlacer';
import { rasterizeAllRoads, resolveRoadsAndNodeBoxes } from './compiler/RoadRasterizer';
import {
  applyTopologyZones,
  assignBaseElevationsAndBiomes,
  buildIntersectionsAndTrafficLights,
  computeRoadMasksAndSlopes,
} from './compiler/TopologyZoneAndIntersection';
import { MAPS, type MapId, type MapSpec } from './MapSpecs';
import { DEFAULT_BIOME_SPAWNS } from './MapTopology';
import {
  BIOME_LIST,
  type BiomeId,
  type BiomeSpawnConfig,
  type BlockOverrides,
  type CityMapData,
  type FacilityZone,
  type HansyaZone,
  type ManualPatches,
  type MapZone,
  type TopologyAnchor,
  type TopologyData,
} from './MapTypes';

export { pointInPolygon };

/**
 * 都市マップコンパイル
 *
 * Layer 1 (Topology) + Layer 2 (BlockOverrides) + Layer 3 (ManualPatches) を
 * コンパイルして実行用の CityMapData を生成する。
 * トポロジー定義からゲームエンジンが直接参照できる高速なタイル配列・ゾーン・スポーン情報を構築するため。
 * @param topology Layer 1 都市トポロジーデータ
 * @param blockOverrides Layer 2 街区オーバーライド設定
 * @param manualPatches Layer 3 手動パッチデータ
 * @param mapId マップ識別子
 * @param specOverride マップファイル側の乱数の種（v3 マップ。省略時は組み込みのマップ一覧から引く）
 * @returns コンパイル済みの都市マップデータ
 */
export function compileCityMap(
  topology: TopologyData,
  blockOverrides: BlockOverrides = { blocks: {} },
  manualPatches: ManualPatches = { patches: [] },
  mapId?: MapId,
  specOverride?: Pick<MapSpec, 'seed'>,
): CityMapData {
  const builtin = MAPS.find((m) => m.id === mapId) ?? MAPS[0];
  const spec = specOverride ? { ...builtin, ...specOverride } : builtin;
  const resolvedMapId = mapId ?? spec.id;
  const width = topology.gridSize.width;
  const height = topology.gridSize.height;
  const chunkSize = topology.chunkSize || 16;
  const tileSize = topology.tileMeters || 4;
  const rng = createRng(spec.seed);

  const totalTiles = width * height;
  const ctx: CompileContext = {
    width,
    height,
    tileSize,
    tiles: new Uint8Array(totalTiles),
    heights: new Uint8Array(totalTiles),
    baseElevations: new Uint8Array(totalTiles),
    slopeTiles: new Uint8Array(totalTiles),
    elevatedTiles: new Uint8Array(totalTiles),
    elevatedHeights: new Uint8Array(totalTiles),
    medianTiles: new Uint8Array(totalTiles),
    sidewalkStyles: new Uint8Array(totalTiles),
    biomes: new Uint8Array(totalTiles),
    crosswalks: new Uint8Array(totalTiles),
    roadMask: new Uint8Array(totalTiles),
    roadArrows: new Uint8Array(totalTiles),
    stopLines: new Uint8Array(totalTiles),
    tunnelBlockers: new Uint8Array(totalTiles),
  };

  assignBaseElevationsAndBiomes(ctx, topology.anchors);
  applyTopologyZones(ctx, topology.zones);

  const anchorById = new Map<string, TopologyAnchor>();
  for (const a of topology.anchors) anchorById.set(a.id, a);

  const { resolvedRoads, nodeBox } = resolveRoadsAndNodeBoxes(topology, anchorById);
  rasterizeAllRoads(ctx, resolvedRoads, anchorById, nodeBox);
  const trafficLightZones = buildIntersectionsAndTrafficLights(ctx, topology.anchors, nodeBox);
  computeRoadMasksAndSlopes(ctx);

  const blocks = compileCityBlocks(ctx, topology.anchors, blockOverrides, spec.seed, resolvedMapId);
  const trainLoopWaypoints = applyElevatedNetworks(ctx, topology.elevatedNetworks);
  applyManualPatches(ctx, manualPatches);

  const { paintShops, crushers, spawnPoints, vehicleSpawns, pickupSpawns } = placeFacilitiesAndSpawns(ctx, blocks, rng);

  const worldW = width * tileSize;
  const worldH = height * tileSize;
  const halfW = worldW / 2;
  const halfH = worldH / 2;

  const mapZones: MapZone[] = [
    {
      id: 'zone_nw',
      name: '商業・繁華街北西',
      rect: { x: 0, y: 0, w: halfW, h: halfH },
      car_density: 650,
      good_car_ratio: 350,
      bad_car_ratio: 400,
      police_car_ratio: 100,
      hansya_car_ratio: 100,
      carthief_ratio: 50,
      ped_density: 600,
      mugger_ratio: 50,
      side_by_side_walker_ratio: 20,
      hansya_char_ratio: 100,
      police_ped_ratio: 80,
      hansyaId: 'hansya_alpha',
    },
    {
      id: 'zone_ne',
      name: 'オフィス・高級街北東',
      rect: { x: halfW, y: 0, w: halfW, h: halfH },
      car_density: 700,
      good_car_ratio: 500,
      bad_car_ratio: 300,
      police_car_ratio: 120,
      hansya_car_ratio: 30,
      carthief_ratio: 50,
      ped_density: 500,
      mugger_ratio: 30,
      side_by_side_walker_ratio: 30,
      hansya_char_ratio: 50,
      police_ped_ratio: 120,
    },
    {
      id: 'zone_sw',
      name: '下町・工業南西',
      rect: { x: 0, y: halfH, w: halfW, h: halfH },
      car_density: 550,
      good_car_ratio: 150,
      bad_car_ratio: 550,
      police_car_ratio: 60,
      hansya_car_ratio: 160,
      carthief_ratio: 80,
      ped_density: 550,
      mugger_ratio: 100,
      side_by_side_walker_ratio: 20,
      hansya_char_ratio: 180,
      police_ped_ratio: 50,
      hansyaId: 'hansya_beta',
    },
    {
      id: 'zone_se',
      name: '歓楽・湾岸南東',
      rect: { x: halfW, y: halfH, w: halfW, h: halfH },
      car_density: 600,
      good_car_ratio: 300,
      bad_car_ratio: 400,
      police_car_ratio: 80,
      hansya_car_ratio: 140,
      carthief_ratio: 80,
      ped_density: 650,
      mugger_ratio: 80,
      side_by_side_walker_ratio: 40,
      hansya_char_ratio: 140,
      police_ped_ratio: 60,
      hansyaId: 'hansya_gamma',
    },
  ];

  const facilityZones: FacilityZone[] = [
    { id: 'fac_police_1', kind: 'police_station', x: worldW * 0.25, y: worldH * 0.25, radius: 40 },
    { id: 'fac_fire_1', kind: 'fire_station', x: worldW * 0.75, y: worldH * 0.25, radius: 40 },
    { id: 'fac_hospital_1', kind: 'hospital', x: worldW * 0.25, y: worldH * 0.75, radius: 40 },
    { id: 'fac_church_1', kind: 'church', x: worldW * 0.5, y: worldH * 0.5, radius: 24 },
  ];
  for (let bIdx = 0; bIdx < Math.min(4, trafficLightZones.length); bIdx++) {
    const tl = trafficLightZones[bIdx];
    facilityZones.push({
      id: `fac_bus_${bIdx}`,
      kind: 'bus_stop',
      x: tl.x + tileSize * 2,
      y: tl.y,
      radius: 24,
    });
  }

  const hansyaZones: HansyaZone[] = [
    {
      id: 'hansya_alpha',
      name: 'ザイバツ・コーポレーション',
      rect: { x: 0, y: 0, w: halfW, h: halfH },
      colorHex: 0x9333ea,
      hostileHansyaIds: ['hansya_beta'],
      weapons: { basic: 'pistol', angry: 'smg', hate: 'rocket' },
    },
    {
      id: 'hansya_beta',
      name: 'ヤクザ・シンジケート',
      rect: { x: 0, y: halfH, w: halfW, h: halfH },
      colorHex: 0x2563eb,
      hostileHansyaIds: ['hansya_alpha', 'hansya_gamma'],
      weapons: { basic: 'pistol', angry: 'shotgun', hate: 'flamethrower' },
    },
    {
      id: 'hansya_gamma',
      name: 'ルーニー・反社勢',
      rect: { x: halfW, y: halfH, w: halfW, h: halfH },
      colorHex: 0x16a34a,
      hostileHansyaIds: ['hansya_beta'],
      weapons: { basic: 'pistol', angry: 'dual_pistol', hate: 'molotov' },
    },
  ];

  const trainStations = buildTrainStations(ctx, topology, trainLoopWaypoints);
  const railTracks: RailTrack[] = (topology.railTracks ?? []).filter((t) => t.points.length >= 2);
  if (railTracks.length === 0 && trainLoopWaypoints.length >= 2) {
    railTracks.push({
      id: 'loop_main',
      points: trainLoopWaypoints.map((p) => ({ x: p.x, y: p.y })),
      closed: trainLoopWaypoints.length >= 4,
    });
  }

  const biomeSpawns = {} as Record<BiomeId, BiomeSpawnConfig>;
  for (const bId of BIOME_LIST) {
    biomeSpawns[bId] = {
      ...DEFAULT_BIOME_SPAWNS[bId],
      ...(topology.biomeSpawns?.[bId] ?? {}),
    };
  }

  const {
    tiles,
    heights,
    baseElevations,
    slopeTiles,
    elevatedTiles,
    elevatedHeights,
    medianTiles,
    sidewalkStyles,
    biomes,
    crosswalks,
    roadMask,
    roadArrows,
    stopLines,
    tunnelBlockers,
  } = ctx;

  return {
    id: resolvedMapId,
    width,
    height,
    chunkSize,
    tileSize,
    tiles,
    heights,
    baseElevations,
    slopeTiles,
    elevatedTiles,
    elevatedHeights,
    medianTiles,
    sidewalkStyles,
    biomes,
    crosswalks,
    roadMask,
    roadArrows,
    stopLines,
    tunnelBlockers,
    blocks,
    topology,
    blockOverrides,
    manualPatches,
    spawnPoints,
    vehicleSpawns,
    pickupSpawns,
    paintShops,
    crushers,
    trainLoopWaypoints,
    mapZones,
    biomeSpawns,
    facilityZones,
    trafficLightZones,
    hansyaZones,
    trainStations,
    railTracks,
  };
}
