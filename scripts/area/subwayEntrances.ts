/**
 * 地下鉄の出入口を、OSM の実際の位置の近くの歩道の裏に置く（roppongi_plateau_map §6.4）
 */
import { entranceFootprint, SUBWAY_ENTRANCE_WIDTH } from '../../src/domain/placement/subwayEntrances';
import { planLandmarks } from '../../src/domain/placement/structures/LandmarkSites';
import { SUBWAY_ENTRANCE_CLEARANCE_METERS } from '../../src/domain/placement/structures/driveInFacilities';
import { type Bounds } from '../../src/domain/math/bounds';
import { roadHalfWidth, SIDEWALK_WIDTH_METERS } from '../../src/domain/road/profiles';
import { getProjectTerrainSurface } from '../../src/domain/road/roadCorridor';
import {
  type MapEdge,
  type MapObjectPlacement,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
} from '../../src/domain/schema/mapSchema';
import { isInside } from './osmBuildings';
import { lineDistance, type Vec } from './roadGeneralize';

/** 名前の付いた地点 */
export interface NamedPoint {
  name: string;
  at: Vec;
}

/** 道路の中心線と、歩道の外側までの距離 */
interface RoadLine {
  edge: MapEdge;
  line: Vec[];
  reach: number;
}

/** 歩道の外側から出入口の壁までの空き [m] */
const SIDEWALK_GAP = 0.4;
/** 実際の位置から、道路に沿ってずらす最大の距離と刻み [m] */
const SLIDE_MAX = 40;
const SLIDE_STEP = 4;
/** 実際の位置から道路までの最大の距離（これより遠ければ置かない）[m] */
const ROAD_REACH = 60;
/** 出入口どうしの最小の間隔・ほかの配置物・範囲の端からの空き [m] */
const ENTRANCE_SPACING = 20;
const OBJECT_GAP = 6;
const EDGE_GAP = 10;
/** 高架・取付道路の縁からの空き [m] */
const DECK_GAP = 2;
/** 足元の地面の高低差の上限 [m] */
const MAX_SLOPE_DROP = 1;

const round2 = (v: number): number => Math.round(v * 100) / 100;
/** 駅名の表記のゆれ（「駅」・大小の「ケ」）をそろえる */
const plainName = (name: string): string => name.replace(/駅$/, '').replace(/[ヶケ]/g, 'ケ');
const distance = (a: Vec, b: Vec): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/**
 * 出入口の駅名を決める（出入口の名前に含まれる駅のうち最も長い名前。無ければ最も近い駅）
 */
export function stationNameOf(entrance: NamedPoint, stations: readonly NamedPoint[]): string {
  const label = plainName(entrance.name);
  const named = stations.filter((s) => label.includes(plainName(s.name)));
  const [best] =
    named.length > 0
      ? named.sort((a, b) => b.name.length - a.name.length)
      : [...stations].sort((a, b) => distance(a.at, entrance.at) - distance(b.at, entrance.at));
  return best?.name.replace(/駅$/, '') ?? '';
}

/** 折れ線の上の、点に最も近い位置から沿ってずらした位置と、その向き */
function slideAlong(line: readonly Vec[], from: Vec, shift: number): { point: Vec; tangent: Vec } | undefined {
  let along = 0;
  let best = { d: Number.POSITIVE_INFINITY, s: 0 };
  const parts = line.slice(1).map((b, i) => {
    const a = line[i];
    const length = distance(a, b);
    const t = [(b[0] - a[0]) / length, (b[1] - a[1]) / length] as Vec;
    const s = Math.max(0, Math.min(length, (from[0] - a[0]) * t[0] + (from[1] - a[1]) * t[1]));
    const d = distance(from, [a[0] + t[0] * s, a[1] + t[1] * s]);
    if (d < best.d) best = { d, s: along + s };
    const part = { a, t, length, start: along };
    along += length;
    return part;
  });
  const target = best.s + shift;
  const part = parts.find((p) => target >= p.start && target <= p.start + p.length);
  if (!part) return undefined;
  const s = target - part.start;
  return { point: [part.a[0] + part.t[0] * s, part.a[1] + part.t[1] * s], tangent: part.t };
}

/** 出入口を置けない場所の判定 */
type SiteCheck = (at: { x: number; y: number; angle: number }) => boolean;

/** 道路・高架・目印の建物・池・急な斜面・ほかの配置物に掛からないかを調べる処理を作る */
function createSiteCheck(project: MapProject, roads: readonly RoadLine[], playable: Bounds): SiteCheck {
  const surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined;
  const outlines = planLandmarks(project, surface)?.built.map((b) => b.outline as Vec[]) ?? [];
  const isWater = ([x, y]: Vec): boolean =>
    project.tileRoles?.[`${Math.floor(x / PLACEMENT_BLOCK_METERS)},${Math.floor(y / PLACEMENT_BLOCK_METERS)}`] ===
    'water';
  return (at) => {
    const center: Vec = [at.x, at.y];
    const points = [center, ...entranceFootprint(at)];
    const isInArea = points.every(
      ([x, y]) =>
        x > playable.minX + EDGE_GAP &&
        x < playable.maxX - EDGE_GAP &&
        y > playable.minY + EDGE_GAP &&
        y < playable.maxY - EDGE_GAP,
    );
    if (!isInArea || points.some(isWater)) return false;
    if (points.some((p) => roads.some((r) => lineDistance(p, r.line) < r.reach))) return false;
    const reach = SUBWAY_ENTRANCE_CLEARANCE_METERS + 1;
    if (outlines.some((o) => isInside(center, o) || lineDistance(center, [...o, o[0]]) < reach)) return false;
    if (project.objects?.some((o) => distance([o.x, o.y], center) < OBJECT_GAP)) return false;
    const heights = points.map(([x, y]) => surface?.meshHeightAt(x, y) ?? 0);
    return Math.max(...heights) - Math.min(...heights) <= MAX_SLOPE_DROP;
  };
}

/** 道路の中心線を、端の接続点を含めて集める */
function collectRoadLines(project: MapProject): RoadLine[] {
  const nodes = new Map(project.nodes.map((n) => [n.id, n]));
  return project.edges.flatMap((edge): RoadLine[] => {
    const [a, b] = [nodes.get(edge.from), nodes.get(edge.to)];
    if (edge.kind !== 'road' || !a || !b) return [];
    const isGround = edge.elevationMode === 'ground';
    const sidewalk = Math.max(SIDEWALK_WIDTH_METERS[edge.sidewalkLeft], SIDEWALK_WIDTH_METERS[edge.sidewalkRight]);
    const reach = roadHalfWidth(edge.roadProfile) + (isGround ? sidewalk : DECK_GAP);
    return [{ edge, line: [[a.x, a.y], ...edge.controlPoints, [b.x, b.y]], reach }];
  });
}

/** ずらす距離を、近い順に並べる */
const SLIDES = Array.from({ length: SLIDE_MAX / SLIDE_STEP + 1 }, (_, i) => i * SLIDE_STEP).flatMap((s) =>
  s === 0 ? [0] : [s, -s],
);

/** 実際の位置に最も近い、置ける場所を探す（同じ側の歩道を先に、無ければ反対側） */
function findSite(at: Vec, roads: readonly RoadLine[], isClear: SiteCheck): { x: number; y: number; angle: number } | undefined {
  const [road] = roads
    .filter((r) => r.edge.elevationMode === 'ground')
    .map((r) => ({ ...r, d: lineDistance(at, r.line) }))
    .sort((a, b) => a.d - b.d);
  if (!road || road.d > ROAD_REACH) return undefined;
  const offset = road.reach + SIDEWALK_GAP + SUBWAY_ENTRANCE_WIDTH / 2;
  for (const isOpposite of [false, true]) {
    for (const shift of SLIDES) {
      const spot = slideAlong(road.line, at, shift);
      if (!spot) continue;
      const { point, tangent } = spot;
      const isLeft = tangent[0] * (at[1] - point[1]) - tangent[1] * (at[0] - point[0]) >= 0;
      const side = isLeft === isOpposite ? -offset : offset;
      const site = {
        x: round2(point[0] - tangent[1] * side),
        y: round2(point[1] + tangent[0] * side),
        angle: round2(Math.atan2(tangent[1], tangent[0])),
      };
      if (isClear(site)) return site;
    }
  }
  return undefined;
}

/**
 * 地下鉄の出入口の配置物を作る
 * @param project マップ（目印の建物と、ほかの配置物を含む）
 * @param entrances OSM の出入口（ワールド座標）
 * @param stations OSM の駅（ワールド座標）
 * @param playable 走れる範囲
 * @returns 配置物と、置ける場所が無かった数
 */
export function placeSubwayEntrances(
  project: MapProject,
  entrances: readonly NamedPoint[],
  stations: readonly NamedPoint[],
  playable: Bounds,
): { objects: MapObjectPlacement[]; skipped: number } {
  const roads = collectRoadLines(project);
  const isClear = createSiteCheck(project, roads, playable);
  const objects: MapObjectPlacement[] = [];
  let skipped = 0;
  const inside = entrances.filter(
    ({ at: [x, y] }) => x > playable.minX && x < playable.maxX && y > playable.minY && y < playable.maxY,
  );
  for (const entrance of inside) {
    const site = findSite(entrance.at, roads, isClear);
    if (!site || objects.some((o) => distance([o.x, o.y], [site.x, site.y]) < ENTRANCE_SPACING)) {
      skipped++;
      continue;
    }
    const { x, y, angle } = site;
    objects.push({
      id: `area_subway_${objects.length}`,
      kind: 'subway_entrance',
      x,
      y,
      z: 0,
      rotationRad: angle,
      heightMode: 'terrain',
      stationName: stationNameOf(entrance, stations),
    });
  }
  return { objects, skipped };
}
