import {
  geoRectForPlayable,
  type GeoBounds,
  projectGeoPoint,
  unprojectGeoPoint,
} from '../../src/domain/geo/geoProjection';
import { generateDefaultWorldObjects } from '../../src/domain/index';
/**
 * 実在の地域からゲーム用マップを作る（OSM の道路・線路・水域、PLATEAU の建物・地形）
 */
import { type Bounds, signedArea } from '../../src/domain/math/bounds';
import { closestPointOnSegment } from '../../src/domain/math/scalar';
import {
  applyPlateauZoning,
  type PlateauBuilding,
  type PlateauZoningReport,
} from '../../src/domain/plateau/plateauZoning';
import { buildBarrierZones } from '../../src/domain/road/barrierZones';
import { roadHalfWidth, SIDEWALK_WIDTH_METERS } from '../../src/domain/road/profiles';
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
import type { LandUseLot } from './citygml';
import { addExpressway, type ExpresswayPlan } from './expressway';
import {
  areaSize,
  barrierGraph,
  buildEstateFences,
  createArea,
  findEstates,
  findMoats,
  GREENERY_DEFAULTS,
  type GreenArea,
  type GreeneryConfig,
  isInArea,
  LAND_USE_WOOD,
  type Moat,
} from './greenery';
import {
  type AreaLandmarks,
  buildLandmarkZones,
  buildTowerZone,
  type LandmarkReport,
  reportLandmarks,
} from './landmarks';
import { fillMissingBuildings, isInside, joinRing, joinRings, toBuilding } from './osmBuildings';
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
import { cutStations, type StationSection } from './stationSection';
import { type NamedPoint, placeSubwayEntrances } from './subwayEntrances';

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
  /** 地区。標高による台地・低地の区分より優先し、先に書いた地区を使う（roppongi_plateau_map §4.2） */
  districts?: AreaDistrict[];
  /** 池を水域の区画として取り込むか */
  ponds?: boolean;
  /** PLATEAU にない建物を OSM の建物で補うか */
  osmBuildings?: boolean;
  /** 首都高。取付道路の位置は [緯度, 経度]（省略時は取り込まない。roppongi_plateau_map §5） */
  expressway?: ExpresswayPlan;
  /** 1 棟の区画にする大型ビルと鉄塔（省略時は作らない。roppongi_plateau_map §6.2） */
  landmarks?: AreaLandmarks;
  /** 地下鉄の出入口を OSM の位置の近くに置くか（省略時は置かない。同 §6.4） */
  subwayEntrances?: boolean;
  /** 森・堀・立入禁止の柵を特徴から作る設定（省略時は作らない。akihabara_plateau_map §6） */
  greenery?: GreeneryConfig;
  /** 入力ファイル（リポジトリのルートから） */
  inputs: { osm: string | string[]; buildings: string[]; terrain: string | string[]; landUse?: string[] };
}

/** バイオームを指定する地区 */
export interface AreaDistrict {
  name: string;
  /** 範囲（[緯度, 経度]） */
  polygon: Array<[number, number]>;
  biome: string;
}

const ROAD_RANKS: Readonly<Record<string, number>> = { trunk: 0, primary: 1, secondary: 2, tertiary: 3 };
const MINOR_ROADS = new Set(['unclassified', 'residential']);
const DEFAULT_LANES = [4, 4, 2, 2];
const TERRAIN_STEP = 10;
/** 川岸の低い標高を地形に使わない幅 [m] */
const RIVER_BANK = 8;

/** 取り込む池の最小の面積 [m²]（ワールド座標） */
const MIN_POND_AREA = 400;

/** 取付道路の縁から配置物まで空ける距離 [m] */
const OBJECT_RAMP_CLEARANCE = 2;
/** 柵から配置物まで空ける距離 [m] */
const OBJECT_FENCE_CLEARANCE = 1;

/** 運輸倉庫施設の用途コード */
const TRANSPORT_USAGE = '431';
/** 線路沿いとみなす距離 [m] */
const RAILSIDE_DISTANCE = 45;
/** 高架の外側の縁から、建物を建てないタイルの中心までの余裕 [m]（タイルの対角線の半分 + 壁高欄） */
const DECK_TILE_MARGIN = 7.5;
/** 駅の位置と、駅の線にする線路の最大の距離 [m] */
const STATION_RAIL_REACH = 60;

/** 投影の設定 */
export interface AreaFrame {
  geo: GeoBounds;
  rect: Bounds;
  /** 境界チャンクを含むマップ全体 */
  world: Extent;
}

/** 設定から投影の枠を作る */
export function createAreaFrame(config: Pick<AreaConfig, 'bounds' | 'playable'>): AreaFrame {
  const rect = geoRectForPlayable(config.playable[0], config.playable[1]);
  const margin = BORDER_CHUNKS * CHUNK_METERS;
  return {
    geo: config.bounds,
    rect,
    world: { minX: 0, minY: 0, maxX: rect.maxX + margin, maxY: rect.maxY + margin },
  };
}

/** OSM の線をワールド座標の折れ線として取り出す */
class OsmLines {
  private readonly points = new Map<number | string, Vec>();
  readonly ways: Array<{ id: number; tags: Record<string, string>; points: Vec[] }> = [];
  readonly nodes: Array<{ tags: Record<string, string>; point: Vec }> = [];
  /** 建物（複数の線でできた外形は 1 つの輪にする） */
  readonly buildings: PlateauBuilding[] = [];
  /** 面として使える要素（閉じた線と、複数の線でできた範囲） */
  readonly areas: Array<{ tags: Record<string, string>; area: GreenArea }> = [];

  constructor(elements: readonly OverpassElement[], frame: AreaFrame) {
    for (const e of elements) {
      if (e.type !== 'node' || e.lat === undefined || e.lon === undefined) continue;
      const point = projectGeoPoint(frame.geo, frame.rect, e.lat, e.lon);
      this.points.set(e.id, point);
      if (e.tags) this.nodes.push({ tags: e.tags, point });
    }
    const lines = new Map<number | string, Vec[]>();
    for (const e of elements) {
      if (e.type !== 'way') continue;
      const points = (e.nodes ?? []).map((n) => this.points.get(n)).filter((p): p is Vec => p !== undefined);
      if (points.length < 2) continue;
      lines.set(e.id, points);
      if (!e.tags) continue;
      this.ways.push({ id: Number(e.id), tags: e.tags, points });
      this.addBuilding(e.tags, [points]);
      this.addArea(e.tags, [points]);
    }
    for (const { type, tags, members = [] } of elements) {
      if (type !== 'relation' || !tags) continue;
      const linesOf = (role: string): Vec[][] =>
        members
          .filter((m) => m.type === 'way' && m.role === role)
          .map((m) => lines.get(m.ref))
          .filter((p): p is Vec[] => p !== undefined);
      this.addBuilding(tags, linesOf('outer'));
      this.addArea(tags, linesOf('outer'), linesOf('inner'));
    }
  }

  /** 面として使える要素を加える */
  private addArea(tags: Record<string, string>, outer: Vec[][], inner: Vec[][] = []): void {
    const rings = [...joinRings(outer), ...joinRings(inner)].filter((ring) => ring.length >= 3);
    if (rings.length > 0) this.areas.push({ tags, area: createArea(rings) });
  }

  /** 建物の線なら、外形を加える */
  private addBuilding(tags: Record<string, string>, lines: Vec[][]): void {
    if (!tags.building || tags.building === 'roof') return;
    const ring = joinRing(lines);
    if (ring.length >= 3) this.buildings.push(toBuilding(tags, ring));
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

/** 首都高を加える（設定が無ければそのまま返す） */
function withExpressway(
  graph: Pick<MapProject, 'nodes' | 'edges'>,
  osm: OsmLines,
  config: AreaConfig,
  frame: AreaFrame,
): Pick<MapProject, 'nodes' | 'edges'> {
  const { expressway } = config;
  if (!expressway) return graph;
  const toWorld = ([lat, lon]: Vec): Vec => projectGeoPoint(frame.geo, frame.rect, lat, lon);
  const ways = new Map(
    osm.ways.filter(({ tags }) => tags.highway?.startsWith('motorway')).map((w) => [w.id, w.points]),
  );
  const ramps = expressway.ramps.map((r) => ({ ...r, path: r.path.map(toWorld) }));
  return addExpressway(graph, ways, { ...expressway, ramps }, frame.world);
}

/** エッジの折れ線 */
function edgeLines(graph: Pick<MapProject, 'nodes' | 'edges'>, edges: readonly MapEdge[]): Vec[][] {
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  return edges.map((e): Vec[] => {
    const [a, b] = [nodes.get(e.from), nodes.get(e.to)];
    return [[a?.x ?? 0, a?.y ?? 0], ...e.controlPoints, [b?.x ?? 0, b?.y ?? 0]];
  });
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
  const graph = buildRoadGraph(majors, minors, frame.world, frame.rect);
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
    const line = buildTrunkLine(lines, frame.world, frame.rect);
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
  return {
    bounds: { minLat, maxLat, minLon, maxLon },
    cols,
    rows,
    elevations: z.map((v) => Math.round(v * 100) / 100),
  };
}

/** 特徴から決めた森と堀 */
interface Greenery {
  woods: GreenArea[];
  estates: GreenArea[];
  moats: Moat[];
}

/** 森にする樹林か */
const isWood = (tags: Record<string, string>): boolean =>
  tags.natural === 'wood' || tags.natural === 'scrub' || tags.landuse === 'forest';

/** 緑のある所か（樹林・公園・庭園・草地） */
const isGreen = (tags: Record<string, string>): boolean =>
  isWood(tags) || tags.leisure === 'park' || tags.leisure === 'garden' || tags.landuse === 'grass';

/** 森と堀を決める（設定が無ければ何も作らない） */
function buildGreenery(
  osm: OsmLines,
  config: AreaConfig,
  frame: AreaFrame,
  landUse: readonly LandUseLot[],
): Greenery | undefined {
  if (!config.greenery) return undefined;
  const limits = { ...GREENERY_DEFAULTS, ...config.greenery };
  const toWorld = ([lat, lon]: Vec): Vec => projectGeoPoint(frame.geo, frame.rect, lat, lon);
  const lots = landUse.map((lot) => ({ landUse: lot.landUse, area: createArea(lot.rings) }));
  const areasOf = (test: (tags: Record<string, string>) => boolean): GreenArea[] =>
    osm.areas.filter(({ tags }) => test(tags)).map(({ area }) => area);
  const woodLots = lots.filter((lot) => lot.landUse === LAND_USE_WOOD).map((lot) => lot.area);
  return {
    woods: [...areasOf(isWood), ...woodLots].filter((area) => areaSize(area) >= limits.woodMinArea),
    estates: findEstates(lots, [...areasOf(isGreen), ...woodLots], frame.world, {
      minArea: limits.estateMinArea,
      minGreen: limits.estateMinGreen,
      include: (limits.estates?.include ?? []).map(toWorld),
      exclude: (limits.estates?.exclude ?? []).map(toWorld),
    }),
    moats: findMoats(
      areasOf((tags) => tags.natural === 'water'),
      collectRivers(osm),
      frame.world,
      limits.moatMinRatio,
    ),
  };
}

/** 緑の敷地を囲む柵（道路の歩道に掛からないようにする） */
function buildFences(
  graph: Pick<MapProject, 'nodes' | 'edges'>,
  greenery: Greenery | undefined,
  frame: AreaFrame,
): Vec[][] {
  if (!greenery) return [];
  const streets = graph.edges.filter((e) => e.kind === 'road' && e.elevationMode !== 'viaduct');
  const roads = edgeLines(graph, streets).map((line, i) => {
    const { roadProfile, sidewalkLeft, sidewalkRight } = streets[i];
    const sidewalk = Math.max(SIDEWALK_WIDTH_METERS[sidewalkLeft], SIDEWALK_WIDTH_METERS[sidewalkRight]);
    return { line, reach: roadHalfWidth(roadProfile) + sidewalk };
  });
  return buildEstateFences(greenery.estates, roads, frame.rect);
}

/** 公園・池・駅と、首都高の下の空き地のブロックを決める */
function buildFeatureRoles(
  osm: OsmLines,
  config: AreaConfig,
  frame: AreaFrame,
  rails: readonly Vec[][],
  decks: readonly Vec[][],
  { woods, estates, moats }: Greenery = { woods: [], estates: [], moats: [] },
): Record<string, string> {
  const roles: Record<string, string> = {};
  const paint = (role: string, test: (p: Vec) => boolean): void => {
    for (let by = 0; by < frame.world.maxY / PLACEMENT_BLOCK_METERS; by++) {
      for (let bx = 0; bx < frame.world.maxX / PLACEMENT_BLOCK_METERS; bx++) {
        if (test([(bx + 0.5) * PLACEMENT_BLOCK_METERS, (by + 0.5) * PLACEMENT_BLOCK_METERS]))
          roles[`${bx},${by}`] = role;
      }
    }
  };
  const banks = moats.map((m) => m.area);
  const forests = [...woods, ...estates, ...banks];
  if (forests.length > 0) paint('park', (p) => forests.some((area) => isInArea(p, area)));
  for (const { tags, points } of osm.ways) {
    if (tags.leisure === 'park' && Math.abs(signedArea(points)) >= 600) paint('park', (p) => isInside(p, points));
  }
  // 建物や木が床版を突き抜けないようにする
  const reach = config.expressway ? roadHalfWidth('R1_2L') + DECK_TILE_MARGIN : 0;
  if (decks.length > 0) paint('plaza', (p) => decks.some((line) => lineDistance(p, line) < reach));
  for (const { tags, points } of config.ponds ? osm.ways : []) {
    if (tags.natural === 'water' && Math.abs(signedArea(points)) >= MIN_POND_AREA)
      paint('water', (p) => isInside(p, points) && !banks.some((area) => isInArea(p, area)));
  }
  for (const { name, operator } of config.stations) {
    const site = findStation(osm, name, operator);
    const rail = [...rails].sort((a, b) => lineDistance(site, a) - lineDistance(site, b))[0];
    paint('station', (p) => Math.hypot(p[0] - site[0], p[1] - site[1]) < 32 && lineDistance(p, rail) < 14);
  }
  return roles;
}

/** 地区に入るチャンクのバイオームを決める（境界チャンクは最も近いプレイ可能チャンクに合わせる） */
function buildDistrictBiomes(config: AreaConfig, frame: AreaFrame): Record<string, string> {
  const districts = (config.districts ?? []).map(({ polygon, biome }) => ({
    biome,
    polygon: polygon.map(([lat, lon]) => projectGeoPoint(frame.geo, frame.rect, lat, lon)),
  }));
  const [playableX, playableY] = config.playable;
  /** プレイ可能チャンクの中心の座標 */
  const center = (c: number, playable: number): number =>
    (Math.max(BORDER_CHUNKS, Math.min(BORDER_CHUNKS + playable - 1, c)) + 0.5) * CHUNK_METERS;
  const biomes: Record<string, string> = {};
  for (let cy = 0; cy < playableY + BORDER_CHUNKS * 2; cy++) {
    for (let cx = 0; cx < playableX + BORDER_CHUNKS * 2; cx++) {
      const at: Vec = [center(cx, playableX), center(cy, playableY)];
      const district = districts.find((d) => isInside(at, d.polygon));
      if (district) biomes[`${cx},${cy}`] = district.biome;
    }
  }
  return biomes;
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
  const site = osm.nodes.find(
    (n) => n.tags.railway === 'station' && n.tags.name === name && n.tags.operator === operator,
  );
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

/** 川と堀の中心線を、グラフの河川エッジにする（端の座標が同じ川はノードを共有する） */
function buildRiverGraph(
  osm: OsmLines,
  config: AreaConfig,
  frame: AreaFrame,
  moats: readonly Moat[],
): Pick<MapProject, 'nodes' | 'edges'> {
  const nodes = new Map<string, MapNode>();
  const nodeAt = ([x, y]: Vec): string => {
    const [px, py] = [round2(x), round2(y)];
    const key = `${px},${py}`;
    const node = nodes.get(key) ?? { id: `river_n${nodes.size}`, x: px, y: py, z: 0, override: 'none' as const };
    nodes.set(key, node);
    return node.id;
  };
  const rivers = collectRivers(osm).flatMap((line) => clipToExtent(line, frame.world));
  const lines = [
    ...rivers.map((line, i) => ({ id: `river_${i}`, line, width: config.riverHalfWidth * 2 })),
    ...moats.map(({ line, width }, i) => ({ id: `moat_${i}`, line, width })),
  ];
  const edges = lines.map(({ id, line, width }): MapEdge => {
    const points = simplifyLine(line, 1);
    return {
      id,
      kind: 'river',
      from: nodeAt(points[0]),
      to: nodeAt(points[points.length - 1]),
      geometryType: 'line',
      controlPoints: points.slice(1, -1).map(([x, y]) => [round2(x), round2(y)]),
      elevationMode: 'ground',
      riverWidthMeters: width,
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
    const isRailside =
      b.usage === TRANSPORT_USAGE && b.footprint.some((p) => rails.some((r) => lineDistance(p, r) < RAILSIDE_DISTANCE));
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
      return {
        x: Math.round((p.x + q.x) / 2 - ((q.y - p.y) / len) * 16),
        y: Math.round((p.y + q.y) / 2 + ((q.x - p.x) / len) * 16),
      };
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
  /** 土地利用の区画（ワールド座標へ投影済み。`greenery` で使う） */
  landUse?: LandUseLot[];
}

/** 大型ビルと鉄塔の区画を加え、そのタイルの用途の指定を消す（池は残す） */
function withLandmarks(
  project: MapProject,
  buildings: readonly PlateauBuilding[],
  config: AreaConfig,
  frame: AreaFrame,
): { project: MapProject; areas: Map<string, number> } {
  const { landmarks } = config;
  if (!landmarks) return { project, areas: new Map() };
  // 面積の下限は実物の値なので、縮尺の 2 乗を掛ける
  const { bounds } = config;
  const metersPerLat = 111_132;
  const scale = (frame.rect.maxY - frame.rect.minY) / ((bounds.maxLat - bounds.minLat) * metersPerLat);
  const limits = { minHeight: landmarks.minHeight, minArea: landmarks.minArea * scale ** 2 };
  const towers = (landmarks.towers ?? []).map((t) =>
    buildTowerZone(project, { ...t, at: projectGeoPoint(frame.geo, frame.rect, ...t.at) }),
  );
  const isTower = (center: Vec): boolean => towers.some((t) => isInside(center, t.polygon));
  const { zones, areas } = buildLandmarkZones(project, buildings, limits, isTower);
  const added = [...zones, ...towers];
  const isCovered = (key: string): boolean => {
    const [x, y] = key.split(',').map((v) => (Number(v) + 0.5) * PLACEMENT_BLOCK_METERS);
    return added.some((z) => isInside([x, y], z.polygon));
  };
  const tileRoles = Object.fromEntries(
    Object.entries(project.tileRoles ?? {}).filter(([key, role]) => role === 'water' || !isCovered(key)),
  );
  return { project: { ...project, tileRoles, zoningAreas: [...project.zoningAreas, ...added] }, areas };
}

/** 地下鉄の出入口を加える（設定が無ければそのまま返す） */
function withSubwayEntrances(
  project: MapProject,
  osm: OsmLines,
  config: AreaConfig,
  frame: AreaFrame,
): { project: MapProject; subway?: { placed: number; skipped: number } } {
  if (!config.subwayEntrances) return { project };
  const pointsOf = (kind: string): NamedPoint[] =>
    osm.nodes.filter(({ tags }) => tags.railway === kind).map((n) => ({ name: n.tags.name ?? '', at: n.point }));
  const stations = pointsOf('station').filter((s) => s.name !== '');
  const { objects, skipped } = placeSubwayEntrances(project, pointsOf('subway_entrance'), stations, frame.rect);
  return {
    project: { ...project, objects: [...(project.objects ?? []), ...objects] },
    subway: { placed: objects.length, skipped },
  };
}

/** 取り込みの報告 */
export interface AreaImportReport extends PlateauZoningReport {
  landmarks?: LandmarkReport;
  /** 置いた地下鉄の出入口の数と、置ける場所が無かった数 */
  subway?: { placed: number; skipped: number };
  /** 森にした樹林と敷地、柵、堀の数 */
  greenery?: { woods: number; estates: number; fences: number; moats: number };
}

/** 設定と入力データから地域マップを作る */
export async function importArea(input: AreaImportInput): Promise<{ project: MapProject; report: AreaImportReport }> {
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
  const railOf = (id: string): AreaRailConfig | undefined => config.rails.find((r) => id.startsWith(`${r.id}_`));
  const edges = base.edges.map((source) => {
    // 曲線への当てはめは交差点の近くで膨らむため、間引き済みの折れ線（角は描画時に丸まる）を使う
    const controlPoints = source.geometryType === 'spline' ? (wayPoints.get(source.id) ?? []) : source.controlPoints;
    const e = { ...source, geometryType: 'line' as const, controlPoints };
    const rail = railOf(e.id);
    return rail
      ? {
          ...e,
          roadProfile: rail.roadProfile,
          medianStyle: 'none' as const,
          viaductHeightMeters: rail.viaductHeightMeters,
        }
      : e;
  });
  const railEdges = edges.filter((e) => e.kind === 'rail');
  const railLines = edgeLines(base, railEdges);
  const streets = railEdges.reduce<Pick<MapProject, 'nodes' | 'edges'>>(
    (g, edge, i) => cutStations(g, edge.id, buildRailStations(osm, config, edge, railLines[i])),
    { nodes: base.nodes, edges },
  );
  const graph = withExpressway(streets, osm, config, frame);
  const elevated = graph.edges.filter((e) => e.kind === 'road' && e.elevationMode !== 'ground');
  const decks = elevated.filter((e) => e.elevationMode === 'viaduct');
  const greenery = buildGreenery(osm, config, frame, input.landUse ?? []);
  const rivers = buildRiverGraph(osm, config, frame, greenery?.moats ?? []);
  const rings = buildFences(graph, greenery, frame);
  const fences = barrierGraph(rings);
  const withRoads: MapProject = {
    ...base,
    nodes: [...graph.nodes, ...rivers.nodes, ...fences.nodes],
    spec: {
      ...base.spec,
      name: config.name,
      description: config.description,
      seed: config.seed,
      // 周回列車ではなく、端から端まで走る路線
      hasCircularTrain: false,
      biomes: input.biomes,
      ...(greenery && { forestParks: true }),
    },
    edges: [...graph.edges, ...rivers.edges, ...fences.edges],
    zoningAreas: [],
    chunkBiomes: buildDistrictBiomes(config, frame),
    tileRoles: buildFeatureRoles(osm, config, frame, railLines, edgeLines(graph, decks), greenery),
  };
  const buildings = config.osmBuildings ? fillMissingBuildings(input.buildings, osm.buildings) : input.buildings;
  const { project: zoned, report } = applyPlateauZoning(withRoads, dropRailsideUsage(buildings, railLines), {
    hillElevation: config.hillElevation * config.elevationScale,
    hillBiome: config.hillBiome,
    lowlandBiome: config.lowlandBiome,
    streetscapes: config.streetscapes,
  });
  const { project, areas } = withLandmarks(zoned, buildings, config, frame);
  // 街灯やアイテムは地上の道路だけを基準に置き、取付道路の上に掛かるものは除く
  const ramps = elevated
    .filter((e) => e.elevationMode === 'ramp')
    .map((e) => ({ line: edgeLines(graph, [e])[0], half: roadHalfWidth(e.roadProfile) }));
  const objects = placeObjects(
    { ...project, edges: project.edges.filter((e) => !elevated.some((x) => x.id === e.id)) },
    frame.rect,
  );
  const zones = buildBarrierZones(fences.nodes, fences.edges);
  const isClear = (o: MapObjectPlacement): boolean =>
    !zones?.blocks(o.x, o.y, OBJECT_FENCE_CLEARANCE) &&
    ramps.every((r) => lineDistance([o.x, o.y], r.line) > r.half + OBJECT_RAMP_CLEARANCE);
  const cleared = { ...project, objects: objects.filter(isClear) };
  const { project: result, subway } = withSubwayEntrances(cleared, osm, config, frame);
  return {
    project: result,
    report: {
      ...report,
      ...(config.landmarks && { landmarks: reportLandmarks(result, areas) }),
      ...(subway && { subway }),
      ...(greenery && {
        greenery: {
          woods: greenery.woods.length,
          estates: greenery.estates.length,
          fences: rings.length,
          moats: greenery.moats.length,
        },
      }),
    },
  };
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
