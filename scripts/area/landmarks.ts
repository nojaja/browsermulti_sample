/**
 * 大きな超高層ビルを、タイルを 1 棟にまとめる区画にする（roppongi_plateau_map §6.2）
 */
import { pointsBounds, signedArea } from '../../src/domain/math/bounds';
import { cellSpan } from '../../src/domain/math/cellGrid';
import { type GridCell, groupAdjacentCells } from '../../src/domain/math/gridClusters';
import { convexHull2D } from '../../src/domain/placement/projectedShadow';
import { MAX_BUILDING_HEIGHT } from '../../src/domain/placement/proceduralStructures';
import { planLandmarks } from '../../src/domain/placement/structures/LandmarkSites';
import { clipPolygonHalfPlane } from '../../src/domain/placement/structures/PolygonOps';
import { traceCells } from '../../src/domain/placement/zoneTiles';
import type { PlateauBuilding } from '../../src/domain/plateau/plateauZoning';
import { getProjectTerrainSurface } from '../../src/domain/road/roadCorridor';
import {
  type LandmarkDesignId,
  type MapProject,
  PLACEMENT_BLOCKS_PER_CHUNK,
  PLACEMENT_BLOCK_METERS,
  type ZoningArea,
} from '../../src/domain/schema/mapSchema';
import type { Vec } from './roadGeneralize';

/** 目印の建物の設定 */
export interface AreaLandmarks {
  /** 対象にする建物の高さ・外形の面積の下限（実物の m・m²） */
  minHeight: number;
  minArea: number;
  /** 鉄塔（位置は [緯度, 経度]、一辺はタイル数、高さは実物の m） */
  towers?: Array<{
    id: string;
    name: string;
    at: [number, number];
    tiles: number;
    rotationDeg: number;
    heightMeters?: number;
  }>;
}

/** 目印の建物の報告 */
export interface LandmarkReport {
  /** 建てた棟数 */
  built: number;
  /** 敷地が狭くて建てられなかった区画 */
  unbuilt: string[];
  /** 実物の外接長方形の 7 割未満に縮んだ区画と、その割合 */
  shrunk: Record<string, number>;
}

/** 1 棟にまとめる区画の優先度（街区の区画は 10） */
const LANDMARK_PRIORITY = 20;
const TOWER_PRIORITY = 30;
const LANDMARK_PREFIX = 'landmark_';
/** 目印の建物の高さの下限 [m] */
const MIN_LANDMARK_HEIGHT = 45;
/** 縮んだと報告する、面積の割合 */
const SHRUNK_RATIO = 0.7;
/** 板状の高層住宅・ホテルにする用途コード */
const SLAB_USAGES: Readonly<Record<string, string>> = {
  '403': 'commercial',
  '411': 'residential',
  '412': 'residential',
  '413': 'residential',
};
const B = PLACEMENT_BLOCK_METERS;

/**
 * 目印の建物の高さ（実物のまま。下限と、ゲームの建物の高さの上限だけを守る）
 * @param height 実物の高さ [m]
 * @returns ゲームの高さ [m]
 */
export function landmarkHeight(height: number): number {
  return Math.round(Math.min(MAX_BUILDING_HEIGHT, Math.max(MIN_LANDMARK_HEIGHT, height)));
}

/**
 * 外形を囲む、面積が最小の長方形
 * @param footprint 外形
 * @returns 向き [度]（0〜90）・面積 [m²]・四隅
 */
export function minimumRectangle(footprint: readonly Vec[]): { angleDeg: number; area: number; ring: Vec[] } {
  const hull = convexHull2D(footprint);
  const candidates = hull.map(([x, y], i) => {
    const [nx, ny] = hull[(i + 1) % hull.length];
    const angle = Math.atan2(ny - y, nx - x);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const box = pointsBounds(hull.map(([px, py]): Vec => [px * cos + py * sin, py * cos - px * sin]));
    const angleDeg = ((((angle * 180) / Math.PI) % 90) + 90) % 90;
    const corners: Vec[] = [
      [box.minX, box.minY],
      [box.maxX, box.minY],
      [box.maxX, box.maxY],
      [box.minX, box.maxY],
    ];
    const ring = corners.map(([u, v]): Vec => [u * cos - v * sin, u * sin + v * cos]);
    return { angleDeg, area: (box.maxX - box.minX) * (box.maxY - box.minY), ring };
  });
  return candidates.reduce((a, b) => (b.area < a.area - 1e-6 ? b : a));
}

/** 外形の凹みを埋めたタイルの重み（外形が直接重なる建物を優先する） */
const FILLED_WEIGHT = 1e-3;

/** 外形のうち、タイル 1 枚に重なる面積 */
function overlapArea(footprint: readonly Vec[], [gx, gy]: GridCell): number {
  const sides: Array<[number, number, number, number]> = [
    [gx * B, gy * B, -1, 0],
    [(gx + 1) * B, gy * B, 1, 0],
    [gx * B, gy * B, 0, -1],
    [gx * B, (gy + 1) * B, 0, 1],
  ];
  const clipped = sides.reduce<Vec[]>(
    (ring, [x, y, nx, ny]) => (ring.length < 3 ? [] : clipPolygonHalfPlane(ring, x, y, nx, ny, 0)),
    [...footprint],
  );
  return clipped.length < 3 ? 0 : Math.abs(signedArea(clipped));
}

/** 区画にする建物 */
interface Candidate {
  building: PlateauBuilding;
  index: number;
  /** 重なるタイルと面積 */
  tiles: Array<{ cell: GridCell; area: number }>;
}

/** 重なる面積の大きい建物へ、タイルを割り当てる */
function assignTiles(candidates: readonly Candidate[]): Map<number, GridCell[]> {
  const owners = new Map<string, { index: number; area: number; cell: GridCell }>();
  for (const { index, tiles } of candidates) {
    for (const { cell, area } of tiles) {
      const owner = owners.get(cell.join());
      if (!owner || area > owner.area) owners.set(cell.join(), { index, area, cell });
    }
  }
  const byBuilding = new Map<number, GridCell[]>();
  for (const { index, cell } of owners.values()) byBuilding.set(index, [...(byBuilding.get(index) ?? []), cell]);
  return byBuilding;
}

/** 区画の共通部分を作る */
function landmarkZone(
  project: MapProject,
  cells: readonly GridCell[],
  patch: Partial<ZoningArea> & { id: string },
): ZoningArea {
  const [gx, gy] = cells[Math.floor(cells.length / 2)];
  const chunk = [gx, gy].map((g) => Math.floor(g / PLACEMENT_BLOCKS_PER_CHUNK)).join();
  return {
    priority: LANDMARK_PRIORITY,
    biome: project.chunkBiomes?.[chunk] ?? '',
    archetype: 'office',
    heightMultiplier: 2.5,
    density: 1,
    seed: project.spec.seed,
    polygon: traceCells(cells),
    mergeDensity: 1,
    ...patch,
  };
}

/** 建物 1 棟の区画の、用途と型 */
function usageOf(building: PlateauBuilding): { archetype: string; buildingDesign: LandmarkDesignId } {
  const slab = SLAB_USAGES[building.usage ?? ''];
  return slab
    ? { archetype: slab, buildingDesign: 'slab_tower' }
    : { archetype: 'office', buildingDesign: 'mega_tower' };
}

/**
 * 高さと面積の下限を満たす建物を、1 棟ずつの区画にする
 * @param project 街区まで決めたマップ
 * @param buildings 建物（ワールド座標）
 * @param limits 高さ [m] と、外形の面積の下限 [m²]（ワールド座標）
 * @param isReserved 中心がほかの区画（鉄塔）に入る建物を除く判定
 * @returns 区画と、実物の外接長方形の面積
 */
export function buildLandmarkZones(
  project: MapProject,
  buildings: readonly PlateauBuilding[],
  limits: { minHeight: number; minArea: number },
  isReserved: (center: Vec) => boolean = () => false,
): { zones: ZoningArea[]; areas: Map<string, number> } {
  const [cols, rows] = [project.spec.chunksX, project.spec.chunksY].map((n) => n * PLACEMENT_BLOCKS_PER_CHUNK);
  const isUsable = ([gx, gy]: GridCell): boolean =>
    gx >= 0 && gy >= 0 && gx < cols && gy < rows && project.tileRoles?.[`${gx},${gy}`] !== 'water';
  const candidates = buildings
    .filter((b) => (b.height ?? 0) >= limits.minHeight && Math.abs(signedArea(b.footprint)) >= limits.minArea)
    .filter(({ footprint }) => {
      const { minX, maxX, minY, maxY } = pointsBounds(footprint);
      const center: Vec = [(minX + maxX) / 2, (minY + maxY) / 2];
      return isUsable([Math.floor(center[0] / B), Math.floor(center[1] / B)]) && !isReserved(center);
    })
    .map((building, index): Candidate => {
      // 凹んだ外形でも大きな長方形が収まるように、外接長方形に重なるタイルを敷地にする
      const { ring } = minimumRectangle(building.footprint);
      const box = pointsBounds(ring);
      const cells = cellSpan(box.minX, box.maxX, B).flatMap((gx) =>
        cellSpan(box.minY, box.maxY, B).map((gy): GridCell => [gx, gy]),
      );
      const tiles = cells.filter(isUsable).map((cell) => ({
        cell,
        area: overlapArea(building.footprint, cell) + FILLED_WEIGHT * overlapArea(ring, cell),
      }));
      return { building, index, tiles: tiles.filter((t) => t.area > 0) };
    });
  const areas = new Map<string, number>();
  const zones = [...assignTiles(candidates)].map(([index, cells]): ZoningArea => {
    const { building } = candidates[index];
    // ほかの建物に分断されたら、いちばん広い塊だけを使う
    const main = groupAdjacentCells(cells).reduce((a, b) => (b.length > a.length ? b : a));
    const { angleDeg, area } = minimumRectangle(building.footprint);
    const [gx, gy] = main.reduce((a, b) => (b[1] < a[1] || (b[1] === a[1] && b[0] < a[0]) ? b : a));
    const id = `${LANDMARK_PREFIX}${gx}_${gy}`;
    areas.set(id, area);
    return landmarkZone(project, main, {
      id,
      ...usageOf(building),
      density: Math.min(1, Math.round((Math.abs(signedArea(building.footprint)) / (main.length * B * B)) * 100) / 100),
      rotationDeg: Math.round(angleDeg * 10) / 10,
      heightMeters: landmarkHeight(building.height ?? 0),
    });
  });
  return { zones: zones.sort((a, b) => a.id.localeCompare(b.id)), areas };
}

/**
 * 鉄塔の区画を作る
 * @param project マップ
 * @param tower 鉄塔（中心はワールド座標）
 * @returns 区画
 */
export function buildTowerZone(
  project: MapProject,
  tower: { id: string; at: Vec; tiles: number; rotationDeg: number; heightMeters?: number },
): ZoningArea {
  const [left, top] = tower.at.map((v) => Math.round(v / B - tower.tiles / 2));
  const cells = Array.from({ length: tower.tiles ** 2 }, (_, i): GridCell => [
    left + (i % tower.tiles),
    top + Math.floor(i / tower.tiles),
  ]);
  return landmarkZone(project, cells, {
    id: `${LANDMARK_PREFIX}${tower.id}`,
    priority: TOWER_PRIORITY,
    archetype: 'plaza',
    density: 0,
    rotationDeg: tower.rotationDeg,
    buildingDesign: 'lattice_tower',
    ...(tower.heightMeters === undefined ? {} : { heightMeters: tower.heightMeters }),
  });
}

/**
 * 実際に建つ外形を、実物と比べて報告する
 * @param project 区画を加えたマップ
 * @param areas 区画ごとの、実物の外接長方形の面積
 * @returns 報告
 */
export function reportLandmarks(project: MapProject, areas: ReadonlyMap<string, number>): LandmarkReport {
  const plan = planLandmarks(project, getProjectTerrainSurface(project));
  const shrunk: Record<string, number> = {};
  let built = 0;
  for (const { id, footprint } of plan?.built ?? []) {
    built++;
    const ratio = footprint / (areas.get(id) ?? footprint);
    if (ratio < SHRUNK_RATIO) shrunk[id] = Math.round(ratio * 100) / 100;
  }
  return { built, unbuilt: plan?.unbuilt ?? [], shrunk };
}
