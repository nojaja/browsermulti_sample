/**
 * 実在の地域からゲーム用マップを作る（OSM の道路・線路・水域、PLATEAU の建物・地形）
 */
import { type Bounds, signedArea } from '../../src/domain/math/bounds';
import { geoRectForPlayable, type GeoBounds, projectGeoPoint, unprojectGeoPoint } from '../../src/domain/geo/geoProjection';
import { closestPointOnSegment } from '../../src/domain/math/scalar';
import { generateDefaultWorldObjects } from '../../src/domain/index';
import { cutStations, type StationSection } from './stationSection';
import { applyPlateauZoning, type PlateauBuilding, type PlateauZoningReport } from '../../src/domain/plateau/plateauZoning';
import {
  BORDER_CHUNKS,
  type BiomeDefinition,
  CHUNK_METERS,
  type MapEdge,
  type MapNode,
  type MapObjectPlacement,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  type RailStationForm,
  type RoadProfileId,
  type Streetscape,
} from '../../src/domain/schema/mapSchema';
import {
  type DemGridInput,
  type OsmInputData,
  type OsmNodeInput,
  type OverpassElement,
  type OverpassOsmInput,
  runImportMap,
} from '../cli_pipeline';
import {
  buildRoadGraph,
  buildTrunkLine,
  classifyEdge,
  clipToExtent,
  type Extent,
  lineDistance,
  lineLength,
  simplifyLine,
  type SourceLine,
  type Vec,
} from './roadGeneralize';

/** 線路 1 路線の設定 */
export interface AreaRailConfig {
  id: string;
  /** 1 本にまとめる OSM の路線名（部分一致） */
  names: string[];
  roadProfile: RoadProfileId;
  viaductHeightMeters: number;
}

/** 地域マップの設定（assets/map/areas/<id>.json） */
export interface AreaConfig {
  id: string;
  name: string;
  description: string;
  seed: number;
  bounds: GeoBounds;
  playable: [number, number];
  /** 出現設定を写すマップの ID */
  biomesFrom: string;
  /** 標高の縮尺 */
  elevationScale: number;
  /** 台地とみなす標高（実際の海抜 m） */
  hillElevation: number;
  hillBiome: string;
  lowlandBiome: string;
  /** バイオームごとの街並み（省略時は標準の建物） */
  streetscapes?: Record<string, Streetscape>;
  rails: AreaRailConfig[];
  /** 駅ビルを置く駅（OSM の駅名と事業者名） */
  stations: Array<{
    name: string;
    operator: string;
    /** 駅の線にする線路と、その長さ・形（rail_station §6） */
    platforms?: Array<{ rail: string; lengthMeters: number; form: RailStationForm }>;
  }>;
  /** 川幅の半分 [m]（ワールド座標） */
  riverHalfWidth: number;
  /** 入力ファイル（リポジトリのルートから） */
  inputs: { osm: string; buildings: string[]; terrain: string };
}

const ROAD_RANKS: Readonly<Record<string, number>> = { trunk: 0, primary: 1, secondary: 2, tertiary: 3 };
const MINOR_ROADS = new Set(['unclassified', 'residential']);
const DEFAULT_LANES = [4, 4, 2, 2];
const TERRAIN_STEP = 10;
/** 川岸の低い標高を地形に使わない幅 [m] */
const RIVER_BANK = 8;

/** 運輸倉庫施設の用途コード */
const TRANSPORT_USAGE = '431';
/** 線路沿いとみなす距離 [m] */
const RAILSIDE_DISTANCE = 45;
/** 駅の位置と、駅の線にする線路の最大の距離 [m] */
const STATION_RAIL_REACH = 60;

/** 投影の設定 */
export interface AreaFrame {
  geo: GeoBounds;
  rect: Bounds;
  /** 境界チャンクを含むマップ全体 */
  world: Extent;
  /** 線を取り込む範囲（プレイ可能エリアの少し外まで） */
  extent: Extent;
}

/** 設定から投影の枠を作る */
export function createAreaFrame(config: Pick<AreaConfig, 'bounds' | 'playable'>): AreaFrame {
  const rect = geoRectForPlayable(config.playable[0], config.playable[1]);
  const margin = BORDER_CHUNKS * CHUNK_METERS;
  return {
    geo: config.bounds,
    rect,
    world: { minX: 0, minY: 0, maxX: rect.maxX + margin, maxY: rect.maxY + margin },
    extent: { minX: rect.minX - 90, minY: rect.minY - 90, maxX: rect.maxX + 90, maxY: rect.maxY + 90 },
  };
}

/** OSM の線をワールド座標の折れ線として取り出す */
class OsmLines {
  private readonly points = new Map<number | string, Vec>();
  readonly ways: Array<{ tags: Record<string, string>; points: Vec[] }> = [];
  readonly nodes: Array<{ tags: Record<string, string>; point: Vec }> = [];

  constructor(elements: readonly OverpassElement[], frame: AreaFrame) {
    for (const e of elements) {
      if (e.type !== 'node' || e.lat === undefined || e.lon === undefined) continue;
      const point = projectGeoPoint(frame.geo, frame.rect, e.lat, e.lon);
      this.points.set(e.id, point);
      if (e.tags) this.nodes.push({ tags: e.tags, point });
    }
    for (const e of elements) {
      if (e.type !== 'way' || !e.tags) continue;
      const points = (e.nodes ?? []).map((n) => this.points.get(n)).filter((p): p is Vec => p !== undefined);
      if (points.length >= 2) this.ways.push({ tags: e.tags, points });
    }
  }
}

/** 道路の線を、幹線と細街路に分けて取り出す（高速道路・トンネルは使わない） */
function collectRoads(osm: OsmLines): { majors: SourceLine[]; minors: SourceLine[] } {
  const majors: SourceLine[] = [];
  const minors: SourceLine[] = [];
  for (const { tags, points } of osm.ways) {
    if (!tags.highway || tags.tunnel) continue;
    const rank = ROAD_RANKS[tags.highway];
    const lanes = Number.parseFloat(tags.lanes ?? '');
    if (rank !== undefined) {
      const fallback = tags.oneway === 'yes' ? DEFAULT_LANES[rank] / 2 : DEFAULT_LANES[rank];
      majors.push({ points, rank, lanes: Number.isFinite(lanes) ? lanes : fallback });
    } else if (MINOR_ROADS.has(tags.highway)) minors.push({ points, rank: 4, lanes: 1 });
  }
  return { majors, minors };
}

/** まとめた道路・線路を、import:map の入力形式にする */
function toImportInput(osm: OsmLines, config: AreaConfig, frame: AreaFrame): OsmInputData {
  const nodes: OsmNodeInput[] = [];
  const ways: OsmInputData['ways'] = [];
  const addNode = (id: string, [x, y]: Vec): string => {
    const [lat, lon] = unprojectGeoPoint(frame.geo, frame.rect, x, y);
    nodes.push({ id, lat, lon });
    return id;
  };
  const { majors, minors } = collectRoads(osm);
  const graph = buildRoadGraph(majors, minors, frame.extent, frame.rect);
  graph.nodes.forEach((p, i) => addNode(`n${i}`, p));
  graph.edges.forEach((e, i) => {
    const { rank, lanes } = classifyEdge(e.points, majors);
    // 分離帯に高速道路の橋脚が付かないよう、国道も primary として渡す
    const highway = rank <= 1 ? 'primary' : rank === 2 || lanes >= 3 ? 'secondary' : 'residential';
    ways.push({
      id: `road_${i}`,
      nodeIds: [`n${e.from}`, ...e.points.slice(1, -1).map((p, k) => addNode(`road_${i}_p${k}`, p)), `n${e.to}`],
      highway,
      lanes: lanes >= 4 ? lanes : undefined,
    });
  });
  for (const rail of config.rails) {
    const lines = osm.ways
      .filter(({ tags }) => tags.railway === 'rail' && !tags.tunnel && rail.names.some((n) => tags.name?.includes(n)))
      .map((w) => w.points);
    const line = buildTrunkLine(lines, frame.extent, frame.rect);
    if (line.length < 2) throw new Error(`線路が見つかりません: ${rail.id}`);
    ways.push({ id: rail.id, nodeIds: line.map((p, k) => addNode(`${rail.id}_p${k}`, p)), railway: 'rail' });
  }
  return { nodes, ways };
}

/** 地形の点を 10m 格子の標高へまとめる（川の中と岸は周囲の地面から補う） */
export async function buildTerrainGrid(
  points: AsyncIterable<[number, number, number]>,
  frame: AreaFrame,
  rivers: readonly Vec[][],
  riverHalfWidth: number,
): Promise<DemGridInput> {
  const cols = Math.round(frame.world.maxX / TERRAIN_STEP) + 1;
  const rows = Math.round(frame.world.maxY / TERRAIN_STEP) + 1;
  const sum = new Float64Array(cols * rows);
  const count = new Uint32Array(cols * rows);
  for await (const [lat, lon, z] of points) {
    const [x, y] = projectGeoPoint(frame.geo, frame.rect, lat, lon);
    const c = Math.round(x / TERRAIN_STEP);
    const r = Math.round(y / TERRAIN_STEP);
    if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
    sum[r * cols + c] += z;
    count[r * cols + c]++;
  }
  const isLand = (i: number): boolean => {
    const p: Vec = [(i % cols) * TERRAIN_STEP, Math.floor(i / cols) * TERRAIN_STEP];
    return count[i] > 0 && rivers.every((line) => lineDistance(p, line) > riverHalfWidth + RIVER_BANK);
  };
  const known = Array.from(sum, (_, i) => isLand(i));
  let z = Array.from(sum, (v, i) => (known[i] ? v / count[i] : Number.NaN));
  if (!known.includes(true)) throw new Error('対象範囲の地形データがありません');
  /** 上下左右と自身のうち、値が分かっているものの平均 */
  const average = (i: number): number => {
    const c = i % cols;
    const near = [i, c > 0 ? i - 1 : -1, c < cols - 1 ? i + 1 : -1, i - cols, i + cols]
      .map((j) => z[j])
      .filter((v) => v !== undefined && !Number.isNaN(v));
    return near.length > 0 ? near.reduce((a, b) => a + b, 0) / near.length : Number.NaN;
  };
  while (z.some(Number.isNaN)) z = z.map((v, i) => (Number.isNaN(v) ? average(i) : v));
  // 補った場所は繰り返しならして、両岸をなだらかにつなぐ
  for (let k = 0; k < 60; k++) z = z.map((v, i) => (known[i] ? v : average(i)));
  for (let k = 0; k < 2; k++) z = z.map((_, i) => average(i));
  const [maxLat, minLon] = unprojectGeoPoint(frame.geo, frame.rect, 0, 0);
  const [minLat, maxLon] = unprojectGeoPoint(frame.geo, frame.rect, frame.world.maxX, frame.world.maxY);
  return { bounds: { minLat, maxLat, minLon, maxLon }, cols, rows, elevations: z.map((v) => Math.round(v * 100) / 100) };
}

/** 点が多角形の中にあるか */
function isInside([x, y]: Vec, polygon: readonly Vec[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[i];
    const [bx, by] = polygon[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** 公園・駅のブロックを決める */
function buildFeatureRoles(osm: OsmLines, config: AreaConfig, frame: AreaFrame, rails: readonly Vec[][]): Record<string, string> {
  const roles: Record<string, string> = {};
  const paint = (role: string, test: (p: Vec) => boolean): void => {
    for (let by = 0; by < frame.world.maxY / PLACEMENT_BLOCK_METERS; by++) {
      for (let bx = 0; bx < frame.world.maxX / PLACEMENT_BLOCK_METERS; bx++) {
        if (test([(bx + 0.5) * PLACEMENT_BLOCK_METERS, (by + 0.5) * PLACEMENT_BLOCK_METERS])) roles[`${bx},${by}`] = role;
      }
    }
  };
  for (const { tags, points } of osm.ways) {
    if (tags.leisure === 'park' && Math.abs(signedArea(points)) >= 600) paint('park', (p) => isInside(p, points));
  }
  for (const { name, operator } of config.stations) {
    const site = findStation(osm, name, operator);
    const rail = [...rails].sort((a, b) => lineDistance(site, a) - lineDistance(site, b))[0];
    paint('station', (p) => Math.hypot(p[0] - site[0], p[1] - site[1]) < 32 && lineDistance(p, rail) < 14);
  }
  return roles;
}

/** 線路に並ぶ駅の、始点からの割合で表した位置と長さ */
function buildRailStations(osm: OsmLines, config: AreaConfig, edge: MapEdge, line: readonly Vec[]): StationSection[] {
  const total = lineLength(line);
  return config.stations.flatMap(({ name, operator, platforms = [] }) =>
    platforms
      .filter(({ rail }) => edge.id.startsWith(`${rail}_`))
      .flatMap(({ rail, lengthMeters, form }) => {
        const { distance, along } = projectOnLine(findStation(osm, name, operator), line);
        if (distance > STATION_RAIL_REACH) return [];
        const at = Math.round((along / total) * 1000) / 1000;
        return [{ id: `${rail}_${name}`, name, at, lengthMeters, form }];
      }),
  );
}

/** 駅の位置（OSM の駅のノード） */
function findStation(osm: OsmLines, name: string, operator: string): Vec {
  const site = osm.nodes.find((n) => n.tags.railway === 'station' && n.tags.name === name && n.tags.operator === operator);
  if (!site) throw new Error(`駅が見つかりません: ${name}`);
  return site.point;
}

/** 折れ線の上の、点にいちばん近い位置 */
function projectOnLine([px, py]: Vec, line: readonly Vec[]): { distance: number; along: number } {
  let best = { distance: Infinity, along: 0 };
  let start = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const hit = closestPointOnSegment(px, py, a[0], a[1], b[0], b[1]);
    if (hit.dist < best.distance) best = { distance: hit.dist, along: start + Math.hypot(hit.x - a[0], hit.y - a[1]) };
    start += lineLength([a, b]);
  }
  return best;
}

/** 地上の川の中心線 */
function collectRivers(osm: OsmLines): Vec[][] {
  return osm.ways.filter(({ tags }) => tags.waterway === 'river' && !tags.tunnel).map((w) => w.points);
}

/** 川の中心線を、グラフの河川エッジにする（端の座標が同じ川はノードを共有する） */
function buildRiverGraph(osm: OsmLines, config: AreaConfig, frame: AreaFrame): Pick<MapProject, 'nodes' | 'edges'> {
  const nodes = new Map<string, MapNode>();
  const nodeAt = ([x, y]: Vec): string => {
    const [px, py] = [round2(x), round2(y)];
    const key = `${px},${py}`;
    const node = nodes.get(key) ?? { id: `river_n${nodes.size}`, x: px, y: py, z: 0, override: 'none' as const };
    nodes.set(key, node);
    return node.id;
  };
  const lines = collectRivers(osm).flatMap((line) => clipToExtent(line, frame.world));
  const edges = lines.map((line, i): MapEdge => {
    const points = simplifyLine(line, 1);
    return {
      id: `river_${i}`,
      kind: 'river',
      from: nodeAt(points[0]),
      to: nodeAt(points[points.length - 1]),
      geometryType: 'line',
      controlPoints: points.slice(1, -1).map(([x, y]) => [round2(x), round2(y)]),
      elevationMode: 'ground',
      riverWidthMeters: config.riverHalfWidth * 2,
      roadProfile: 'R1_2L',
      medianStyle: 'none',
      sidewalkLeft: 'S1_STANDARD',
      sidewalkRight: 'S1_STANDARD',
    };
  });
  return { nodes: [...nodes.values()], edges };
}

/** 小数第 2 位に丸める */
const round2 = (v: number): number => Math.round(v * 100) / 100;

/** 線路沿いの運輸施設（駅・高架下）は倉庫ではないため、用途を不明として扱う */
function dropRailsideUsage(buildings: readonly PlateauBuilding[], rails: readonly Vec[][]): PlateauBuilding[] {
  return buildings.map((b) => {
    const isRailside = b.usage === TRANSPORT_USAGE && b.footprint.some((p) => rails.some((r) => lineDistance(p, r) < RAILSIDE_DISTANCE));
    return isRailside ? { ...b, usage: undefined } : b;
  });
}

/** 街灯・自販機・アイテム・施設を置く */
function placeObjects(project: MapProject, rect: Bounds): MapObjectPlacement[] {
  const inside = generateDefaultWorldObjects(project).filter(
    (o) => o.x > rect.minX + 5 && o.x < rect.maxX - 5 && o.y > rect.minY + 5 && o.y < rect.maxY - 5,
  );
  let pickups = 0;
  const objects = inside.map((o): MapObjectPlacement => {
    if (o.kind !== 'pickup_weapon') return o;
    pickups++;
    const { weaponId: _weaponId, ...base } = o;
    if (pickups % 12 === 0) return { ...base, kind: 'pickup_armor' };
    if (pickups % 5 === 0) return { ...base, kind: 'pickup_health' };
    if (pickups % 14 === 0) return { ...o, weaponId: 'rocket' };
    return o;
  });
  // 整備場とスクラップ場は、中心に近い細い道の脇へ離して置く
  const nodes = new Map(project.nodes.map((n) => [n.id, n]));
  const narrow = project.edges
    .filter((e) => e.kind === 'road' && e.roadProfile === 'R1_2L' && e.controlPoints.length === 0)
    .map((e) => ({ a: nodes.get(e.from), b: nodes.get(e.to) }))
    .filter(({ a, b }) => a && b && Math.hypot(a.x - b.x, a.y - b.y) >= 60);
  const sites: Array<{ kind: 'paint_shop' | 'crusher'; at: Vec }> = [
    { kind: 'paint_shop', at: [rect.minX * 0.7 + rect.maxX * 0.3, (rect.minY + rect.maxY) / 2] },
    { kind: 'crusher', at: [rect.minX * 0.25 + rect.maxX * 0.75, (rect.minY + rect.maxY) / 2] },
  ];
  for (const { kind, at } of sites) {
    const spots = narrow.map(({ a, b }) => {
      const [p, q] = [a as { x: number; y: number }, b as { x: number; y: number }];
      const len = Math.hypot(q.x - p.x, q.y - p.y);
      return { x: Math.round((p.x + q.x) / 2 - ((q.y - p.y) / len) * 16), y: Math.round((p.y + q.y) / 2 + ((q.x - p.x) / len) * 16) };
    });
    spots.sort((a, b) => Math.hypot(a.x - at[0], a.y - at[1]) - Math.hypot(b.x - at[0], b.y - at[1]));
    if (spots[0]) objects.push({ id: `area_${kind}`, kind, ...spots[0], z: 0, rotationRad: 0, heightMode: 'terrain' });
  }
  return objects;
}

/** 取り込みの入力 */
export interface AreaImportInput {
  config: AreaConfig;
  osm: OverpassOsmInput;
  /** 建物（ワールド座標へ投影済み） */
  buildings: PlateauBuilding[];
  terrainPoints: AsyncIterable<[number, number, number]>;
  biomes: BiomeDefinition[];
}

/** 設定と入力データから地域マップを作る */
export async function importArea(input: AreaImportInput): Promise<{ project: MapProject; report: PlateauZoningReport }> {
  const { config } = input;
  const frame = createAreaFrame(config);
  const osm = new OsmLines(input.osm.elements, frame);
  const demInput = await buildTerrainGrid(input.terrainPoints, frame, collectRivers(osm), config.riverHalfWidth);
  const osmInput = toImportInput(osm, config, frame);
  const positions = new Map(osmInput.nodes.map((n) => [n.id, projectGeoPoint(frame.geo, frame.rect, n.lat, n.lon)]));
  const wayPoints = new Map(
    osmInput.ways.map((w) => [`${w.id}_0`, w.nodeIds.slice(1, -1).map((id) => positions.get(id) as Vec)]),
  );
  const base = runImportMap({
    osmInput,
    demInput,
    mapId: config.id,
    elevationScale: config.elevationScale,
    geoArea: { bounds: config.bounds, playable: config.playable },
  });
  const nodes = new Map(base.nodes.map((n) => [n.id, n]));
  const railOf = (id: string): AreaRailConfig | undefined => config.rails.find((r) => id.startsWith(`${r.id}_`));
  const edges = base.edges.map((source) => {
    // 曲線への当てはめは交差点の近くで膨らむため、間引き済みの折れ線（角は描画時に丸まる）を使う
    const controlPoints = source.geometryType === 'spline' ? (wayPoints.get(source.id) ?? []) : source.controlPoints;
    const e = { ...source, geometryType: 'line' as const, controlPoints };
    const rail = railOf(e.id);
    return rail ? { ...e, roadProfile: rail.roadProfile, medianStyle: 'none' as const, viaductHeightMeters: rail.viaductHeightMeters } : e;
  });
  const railEdges = edges.filter((e) => e.kind === 'rail');
  const railLines = railEdges.map((e): Vec[] => {
    const [a, b] = [nodes.get(e.from), nodes.get(e.to)];
    return [[a?.x ?? 0, a?.y ?? 0], ...e.controlPoints, [b?.x ?? 0, b?.y ?? 0]];
  });
  const graph = railEdges.reduce<Pick<MapProject, 'nodes' | 'edges'>>(
    (g, edge, i) => cutStations(g, edge.id, buildRailStations(osm, config, edge, railLines[i])),
    { nodes: base.nodes, edges },
  );
  const rivers = buildRiverGraph(osm, config, frame);
  const withRoads: MapProject = {
    ...base,
    nodes: [...graph.nodes, ...rivers.nodes],
    spec: {
      ...base.spec,
      name: config.name,
      description: config.description,
      seed: config.seed,
      // 周回列車ではなく、端から端まで走る路線
      hasCircularTrain: false,
      biomes: input.biomes,
    },
    edges: [...graph.edges, ...rivers.edges],
    zoningAreas: [],
    chunkBiomes: {},
    tileRoles: buildFeatureRoles(osm, config, frame, railLines),
  };
  const { project, report } = applyPlateauZoning(withRoads, dropRailsideUsage(input.buildings, railLines), {
    hillElevation: config.hillElevation * config.elevationScale,
    hillBiome: config.hillBiome,
    lowlandBiome: config.lowlandBiome,
    streetscapes: config.streetscapes,
  });
  return { project: { ...project, objects: placeObjects(project, frame.rect) }, report };
}

/** 道路の総延長 [m] */
export function totalRoadLength(project: MapProject): number {
  const nodes = new Map(project.nodes.map((n) => [n.id, n]));
  return project.edges
    .filter((e) => e.kind === 'road')
    .reduce((sum, e) => {
      const [a, b] = [nodes.get(e.from), nodes.get(e.to)];
      return a && b ? sum + lineLength([[a.x, a.y], ...e.controlPoints, [b.x, b.y]]) : sum;
    }, 0);
}
