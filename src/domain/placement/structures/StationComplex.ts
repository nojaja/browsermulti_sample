import { type GridCell, groupAdjacentCells } from '../../math/gridClusters';
import { closestPointOnSegment } from '../../math/scalar';
/**
 * 線路をまたぐ駅ビル
 */
import { isRailEdge } from '../../rail/railEdge';
import { computeRailBallastHalfWidth } from '../../road/roadNetwork';
import { normalizeViaductHeight } from '../../road/viaductHeight';
import {
  CHUNK_METERS,
  type MapEdge,
  type MapNode,
  type MapProject,
  PLACEMENT_BLOCKS_PER_CHUNK,
  PLACEMENT_BLOCK_METERS,
} from '../../schema/mapSchema';
import type { TerrainSurface } from '../../terrain/terrainSurface';
import { blockCenter } from '../placement';
import { standardDesign } from './buildings/standardDesigns';
import { markSpanOccupied, placePlazaSpan } from './OpenBlocks';
import { setbackBuildingFromSidewalk } from './RoadClearance';
import { hashInt } from './StructureCatalog';
import type {
  BuildingCollisionPart,
  ChunkGridContext,
  EnvOutputAccumulator,
  ProceduralBuildingDescriptor,
  ProceduralBuildingLayer,
  RoadSegmentRef,
} from './StructureTypes';

/** 駅ビルを通る線路 */
interface StationRail {
  /** 地面から線路までの高さ [m] */
  offset: number;
  /** 東西に通るか */
  alongX: boolean;
  /** 道床の半幅 [m] */
  halfWidth: number;
  /** 駅のブロックに最も近い線路上の点 */
  center: { x: number; y: number };
}

/** 平面の長方形（中心と大きさ） */
type Box = BuildingCollisionPart;

/** 高さの決まっていない線路の高さ [m] */
const DEFAULT_RAIL_OFFSET = 8.0;
/** 線路が駅のブロックを通るとみなす、ブロックの中心からの距離 [m] */
const RAIL_REACH = 9;
/** 線路の道床と、トンネルの側壁の間 [m] */
const TUNNEL_MARGIN = 1.2;
/** トンネルの側壁の最小の厚さ [m] */
const MIN_TUNNEL_WALL = 1.8;
/** トンネルの床の厚さ・天井までの高さ・天井の厚さ [m] */
const TUNNEL_FLOOR = 0.8;
const TUNNEL_HEIGHT = 5.2;
const TUNNEL_ROOF = 1.4;
/** 敷地の両端に空ける余白の合計 [m] */
const STATION_MARGIN = 1.2;

/**
 * 線路の、地面からの高さ
 * @param edge 線路
 * @returns 高さ [m]
 */
function railOffsetOf(edge: MapEdge): number {
  if (edge.elevationMode === 'viaduct') return normalizeViaductHeight(edge.viaductHeightMeters);
  if (edge.elevationMode === 'custom') return edge.customHeightMeters ?? DEFAULT_RAIL_OFFSET;
  return DEFAULT_RAIL_OFFSET;
}

/**
 * 駅ブロック上またはごく近傍を通る線路を探す
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param wx ブロック中心 X
 * @param wy ブロック中心 Y
 * @returns 線路（通らなければ null）
 */
function findRailOnStationBlock(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  wx: number,
  wy: number,
): StationRail | null {
  for (const edge of project.edges) {
    if (!isRailEdge(edge)) continue;
    const a = nodeMap.get(edge.from);
    const b = nodeMap.get(edge.to);
    if (!a || !b) continue;
    const { x, y, dist } = closestPointOnSegment(wx, wy, a.x, a.y, b.x, b.y);
    if (dist > RAIL_REACH) continue;
    return {
      offset: railOffsetOf(edge),
      alongX: Math.abs(b.x - a.x) >= Math.abs(b.y - a.y),
      halfWidth: computeRailBallastHalfWidth(edge.roadProfile),
      center: { x, y },
    };
  }
  return null;
}

/**
 * 線路の両脇の側壁
 * @param box 駅ビルの平面
 * @param rail 線路
 * @returns 側壁（線路の北・西側、南・東側の順）
 */
function tunnelWalls(box: Box, rail: StationRail): [Box, Box] {
  const { x, y, w, d } = box;
  const inner = rail.halfWidth + TUNNEL_MARGIN;
  const thick = Math.max(MIN_TUNNEL_WALL, (rail.alongX ? d : w) * 0.5 - inner);
  const off = inner + thick * 0.5;
  return rail.alongX
    ? [
        { x, y: y - off, w, d: thick },
        { x, y: y + off, w, d: thick },
      ]
    : [
        { x: x - off, y, w: thick, d },
        { x: x + off, y, w: thick, d },
      ];
}

/**
 * 線路貫通型の駅ビル層構成（基礎・1F共有＋四角トンネル＋上層商業ビル）を構築する
 * @param baseZ 接地標高
 * @param baseLayers 線路の無い駅ビルの層（基礎と 1F を使う）
 * @param railOffset 地面から線路までの高さ
 * @param walls トンネルの側壁
 * @param hash ハッシュ値
 * @returns 駅ビル層配列
 */
function buildRailStationLayers(
  baseZ: number,
  baseLayers: ProceduralBuildingLayer[],
  railOffset: number,
  walls: [Box, Box],
  hash: number,
): ProceduralBuildingLayer[] {
  const [base, ground] = baseLayers;
  const groundTop = ground.zBottom + ground.height;
  const tunnelZ = baseZ + railOffset;
  const floorBottom = tunnelZ - TUNNEL_FLOOR;
  const roofBottom = tunnelZ + TUNNEL_HEIGHT;
  const topZ = roofBottom + TUNNEL_ROOF;
  const mallFloors = 2 + (hash % 4);
  const mallH = mallFloors * 3.2;
  const lower = { role: 'lower', repeatY: 1 } as const;
  const sign = { ...lower, moduleId: 'lower_sign' };
  const office = { role: 'mid', moduleId: 'mid_office' } as const;
  const underTunnel = {
    ...sign,
    zBottom: groundTop,
    height: floorBottom - groundTop,
    insetMeters: 0.12,
  };
  return [
    base,
    ground,
    ...(underTunnel.height > 0.1 ? [underTunnel] : []),
    { ...lower, moduleId: 'base_stone', zBottom: floorBottom, height: TUNNEL_FLOOR, insetMeters: 0.05 },
    ...walls.map((customBox) => ({
      ...office,
      zBottom: tunnelZ,
      height: TUNNEL_HEIGHT,
      repeatY: 1,
      insetMeters: 0,
      customBox,
    })),
    { ...sign, zBottom: roofBottom, height: TUNNEL_ROOF, insetMeters: 0.05 },
    { ...office, zBottom: topZ, height: mallH, repeatY: mallFloors, insetMeters: 0.3 },
    { role: 'crown', moduleId: 'crown_parapet', zBottom: topZ + mallH, height: 1.2, repeatY: 1, insetMeters: 0.35 },
  ];
}

/**
 * 線路をまたぐように、駅ビルの平面を線路の中心へ寄せて広げる
 * @param box 線路が無いときの平面
 * @param rail 線路
 * @param roadSegments 道路線分列
 * @returns 平面
 */
function coverRail(box: Box, rail: StationRail, roadSegments: ReadonlyArray<RoadSegmentRef>): Box {
  const minSpan = (rail.halfWidth + TUNNEL_MARGIN + MIN_TUNNEL_WALL) * 2;
  return rail.alongX
    ? setbackBuildingFromSidewalk(box.x, rail.center.y, box.w, Math.max(box.d, minSpan), roadSegments)
    : setbackBuildingFromSidewalk(rail.center.x, box.y, Math.max(box.w, minSpan), box.d, roadSegments);
}

/**
 * 隣接駅タイル群（連結成分）から統合された 1 つの駅ビル（`station_complex`）を生成する
 * @param surface 地形表面
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param comp 連結ブロック
 * @param rail 線路（通らなければ null）
 * @param seed シード値
 * @param roadSegments 道路線分列
 * @returns 統合駅ビル記述子
 */
function createMergedStationBuilding(
  surface: TerrainSurface | undefined,
  cx: number,
  cy: number,
  comp: readonly GridCell[],
  rail: StationRail | null,
  seed: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): ProceduralBuildingDescriptor {
  const B = PLACEMENT_BLOCK_METERS;
  const [bxs, bys] = [comp.map(([bx]) => bx), comp.map(([, by]) => by)];
  const [bx, by] = [Math.min(...bxs), Math.min(...bys)];
  const [endX, endY] = [Math.max(...bxs) + 1, Math.max(...bys) + 1];
  const site = setbackBuildingFromSidewalk(
    cx * CHUNK_METERS + (bx + endX) * 0.5 * B,
    cy * CHUNK_METERS + (by + endY) * 0.5 * B,
    (endX - bx) * B - STATION_MARGIN,
    (endY - by) * B - STATION_MARGIN,
    roadSegments,
  );
  const baseZ = surface ? surface.meshHeightAt(site.x, site.y) : 0;
  const hash = hashInt(cx * 31 + bx, cy * 31 + by, comp.length, seed);
  const layers = standardDesign('station_complex').buildLayers('flat_parapet', {
    minZ: baseZ,
    baseZ,
    heightMultiplier: 1.0,
    hash,
    shortSide: Math.min(site.w, site.d),
  });
  const box = rail ? coverRail(site, rail, roadSegments) : site;
  const station: ProceduralBuildingDescriptor = {
    kind: 'station_complex',
    footprintShape: 'box',
    cx,
    cy,
    bx,
    by,
    ...box,
    baseZ,
    facingRad: 0,
    colorHex: 0xe2e8f0,
    roofShape: 'flat_parapet',
    roofHeight: 0.4,
    roofColorHex: 0x475569,
    layers,
    collisionParts: [{ ...box }],
  };
  if (!rail) return station;
  const walls = tunnelWalls(box, rail);
  return {
    ...station,
    layers: buildRailStationLayers(baseZ, layers, rail.offset, walls, hash),
    // 線路の床が低ければ、トンネルの中を通れるように側壁だけを当たり判定にする
    collisionParts: rail.offset - TUNNEL_FLOOR > 3.0 ? station.collisionParts : walls,
  };
}

/**
 * チャンク内の隣接 station ブロックを連結成分ごとに 1 つの統合駅ビルへまとめる
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param surface 地形表面
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param out 出力先アキュムレータ
 */
export function placeMergedStationComplexes(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  surface: TerrainSurface | undefined,
  ctx: ChunkGridContext,
  cx: number,
  cy: number,
  out: EnvOutputAccumulator,
): void {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  /**
   * ブロックの近くを通る線路
   * @param cell ブロック
   * @returns 線路（通らなければ null）
   */
  const railAt = (cell: GridCell): StationRail | null =>
    findRailOnStationBlock(project, nodeMap, ...blockCenter(cx, cy, ...cell));
  const cells = ctx.roles.flatMap((role, i): GridCell[] => {
    if (role !== 'station' || ctx.occupied[i] || ctx.steepSlope[i]) return [];
    const cell: GridCell = [i % N, Math.floor(i / N)];
    // 道路や線路の通るブロックは、線路をまたぐときだけ駅ビルに含める
    return ctx.graphBlocked[i] && !railAt(cell) ? [] : [cell];
  });
  for (const comp of groupAdjacentCells(cells)) {
    for (const [bx, by] of comp) {
      markSpanOccupied(ctx, bx, by, [1, 1], 'plaza');
      placePlazaSpan(project, surface, cx, cy, bx, by, [1, 1], out);
    }
    if (out.skipBuildings) continue;
    // 線路が何本も近くを通るときは、たどった順で最初のブロックの線路に合わせる
    const rail = comp.map(railAt).find((r) => r !== null) ?? null;
    out.buildings.push(createMergedStationBuilding(surface, cx, cy, comp, rail, project.spec.seed, out.roadSegments));
  }
}
