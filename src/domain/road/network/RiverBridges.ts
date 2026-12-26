/**
 * 川を渡る地上の道路・線路の橋と、橋を避けて立てる護岸（river_and_bridge §5・§6）
 */
import { isPavedEdge, isRailEdge } from '../../rail/railEdge';
import type { MapEdge, RetainingWallDescriptor } from '../../schema/mapSchema';
import type { TerrainSurface } from '../../terrain/terrainSurface';
import type { RiverReach } from '../../water/riverNetwork';
import { riverBedZ, type RiverLevels } from '../../water/riverSurface';
import { type DeckArea, visibleBarrierSpans } from '../barrierOpenings';
import { densifyPolyline, lerp, offsetPolyline, type Vec2 } from '../centerline';
import { roadHalfWidth, SIDEWALK_WIDTH_METERS } from '../profiles';
import type { RoadLayout } from '../roadLayout';
import {
  emitBarrierSide,
  emitDeckUnderside,
  emitViaductPillars,
  pushOrientedWall,
  VIADUCT_BARRIER_WIDTH,
} from '../viaductStructure';
import { computeRailBallastHalfWidth, type Sinks } from './NetworkTypes';

/** 護岸の壁の厚さの半分・岸からの立ち上がり [m]・高さを地形に合わせる間隔 [m] */
const WALL_HALF = 0.25;
const PARAPET_HEIGHT = 1;
const WALL_STEP = 5;
/** 橋脚を立てる、路面から川底までの最小の高さ [m] */
const PIER_MIN_HEIGHT = 2;

/** 橋になる道路の、中心線からの左右の端 */
interface DeckEdges {
  left: number;
  right: number;
}

/** 中心線の点と標高 */
interface ProfiledLine {
  pts: Vec2[];
  centerZs: number[];
}

/**
 * 橋になるエッジの左右の端（地上の道路・線路だけが対象）
 * @param edge エッジ
 * @returns 左右の端（対象外なら null）
 */
function deckEdgesOf(edge: MapEdge): DeckEdges | null {
  if (edge.elevationMode !== 'ground' || !isPavedEdge(edge)) return null;
  if (isRailEdge(edge)) {
    const half = computeRailBallastHalfWidth(edge.roadProfile);
    return { left: half, right: -half };
  }
  const half = roadHalfWidth(edge.roadProfile);
  return {
    left: half + SIDEWALK_WIDTH_METERS[edge.sidewalkLeft],
    right: -half - SIDEWALK_WIDTH_METERS[edge.sidewalkRight],
  };
}

/**
 * 地上の道路・線路の路面の範囲（護岸・壁高欄・水タイルを置かない所）
 * @param edges エッジ
 * @param layout 道路レイアウト
 * @returns エッジ ID → 路面の範囲
 */
export function collectGroundDecks(edges: readonly MapEdge[], layout: RoadLayout): Map<string, DeckArea> {
  const out = new Map<string, DeckArea>();
  for (const edge of edges) {
    const sides = deckEdgesOf(edge);
    const line = layout.edges.get(edge.id)?.centerline;
    if (!sides || !line) continue;
    out.set(edge.id, {
      pts: offsetPolyline(line, (sides.left + sides.right) / 2),
      halfWidth: (sides.left - sides.right) / 2 + VIADUCT_BARRIER_WIDTH,
    });
  }
  return out;
}

/**
 * 条件を満たす点の並びを、前後へ 1 点ずつ広げた範囲にする
 * @param flags 点ごとの判定
 * @returns 始点・終点の番号の組
 */
function widenedRuns(flags: readonly boolean[]): Array<[number, number]> {
  const wide = flags.map((flag, i) => flag || flags[i - 1] === true || flags[i + 1] === true);
  const runs: Array<[number, number]> = [];
  wide.forEach((flag, i) => {
    if (!flag) return;
    if (wide[i - 1]) runs[runs.length - 1][1] = i;
    else runs.push([i, i]);
  });
  return runs.filter(([a, b]) => b > a);
}

/**
 * 1 本の道路が川に掛かる区間に、床版・壁高欄・橋脚を出力する
 * @param sides 左右の端
 * @param profile 中心線
 * @param levels 川の高さ
 * @param openings 壁高欄を置かない、ほかの道路
 * @param sinks 出力先
 */
function emitBridge(
  sides: DeckEdges,
  profile: ProfiledLine,
  levels: RiverLevels,
  openings: readonly DeckArea[],
  sinks: Sinks,
): void {
  const { pts, centerZs } = profile;
  const { contains } = levels.network;
  /**
   * 線の各点が川に掛かるか
   * @param line 線
   * @returns 点ごとの判定
   */
  const over = (line: readonly Vec2[]): boolean[] => line.map(([x, y]) => contains(x, y));
  const outers = [sides.left + VIADUCT_BARRIER_WIDTH, sides.right - VIADUCT_BARRIER_WIDTH].map((d) =>
    offsetPolyline(pts, d),
  );
  const inners = [sides.left, sides.right].map((d) => offsetPolyline(pts, d));
  const [left, center, right] = [outers[0], pts, outers[1]].map(over);
  outers.forEach((outer, k) => {
    for (const [start, end] of widenedRuns(k === 0 ? left : right)) {
      for (let i = start; i < end; i++) {
        emitBarrierSide(
          [inners[k][i], inners[k][i + 1]],
          [outer[i], outer[i + 1]],
          [centerZs[i], centerZs[i + 1]],
          openings,
          k === 1,
          sinks.viaductVerts,
          sinks.viaductBarriers,
        );
      }
    }
  });
  for (const [start, end] of widenedRuns(center.map((c, i) => c || left[i] || right[i]))) {
    const zs = centerZs.slice(start, end + 1);
    const [l, r] = outers.map((outer) => outer.slice(start, end + 1));
    emitDeckUnderside(l, r, zs, sinks.viaductVerts);
    emitViaductPillars(
      offsetPolyline(pts, (sides.left + sides.right) / 2).slice(start, end + 1),
      (_p, i) => zs[i],
      // 川の外に当たる位置には橋脚を立てない
      ([x, y]) => levels.bedAt(x, y) ?? Infinity,
      [],
      sinks.viaductVerts,
      sinks.viaductPillars,
      PIER_MIN_HEIGHT,
    );
  }
}

/**
 * 川岸の線に沿って、橋と合流する川を避けて護岸の壁を立てる
 * @param line 壁の中心線
 * @param bedZ 川底の標高
 * @param landAt 岸の地面の標高
 * @param openings 壁を立てない範囲
 * @param verts 頂点の出力先
 * @returns 当たり判定の壁
 */
function emitBankWall(
  line: Vec2[],
  bedZ: number,
  landAt: (p: Vec2) => number,
  openings: readonly DeckArea[],
  verts: number[],
): RetainingWallDescriptor[] {
  const pts = densifyPolyline(line, WALL_STEP);
  return pts.slice(1).flatMap((end, i) =>
    visibleBarrierSpans(pts[i], end, openings).map((span): RetainingWallDescriptor => {
      const [a, b] = span.map((t) => lerp(pts[i], end, t));
      const [zTop, zTop1] = [landAt(a) + PARAPET_HEIGHT, landAt(b) + PARAPET_HEIGHT];
      pushOrientedWall(verts, a, b, WALL_HALF, bedZ, zTop, zTop1);
      return {
        x0: a[0],
        y0: a[1],
        x1: b[0],
        y1: b[1],
        zBottom: bedZ,
        zTop,
        zTop1,
        batterX: 0,
        batterY: 0,
        noRail: true,
      };
    }),
  );
}

/**
 * 川の両岸と行き止まりの端の、壁の中心線
 * @param reach 川
 * @returns 壁の線
 */
function bankLines(reach: RiverReach): Vec2[][] {
  const half = reach.halfWidth + WALL_HALF;
  const [left, right] = [offsetPolyline(reach.line, half), offsetPolyline(reach.line, -half)];
  const caps: Vec2[][] = [
    [left[0], right[0]],
    [left[left.length - 1], right[right.length - 1]],
  ];
  return [left, right, ...caps.filter((_, i) => reach.deadEnds[i])];
}

/**
 * 川を渡る橋と、川の護岸を出力する
 * @param edges エッジ
 * @param layout 道路レイアウト
 * @param centerlines エッジごとの中心線と路面の標高
 * @param levels 川の高さ（川が無ければ null で、何も出力しない）
 * @param surface 地形表面（無ければ平らな 0m）
 * @param sinks 出力先
 * @returns 護岸の当たり判定
 */
export function emitRiverBridgesAndBanks(
  edges: readonly MapEdge[],
  layout: RoadLayout,
  centerlines: ReadonlyMap<string, ProfiledLine>,
  levels: RiverLevels | null,
  surface: TerrainSurface | undefined,
  sinks: Sinks,
): RetainingWallDescriptor[] {
  if (!levels) return [];
  const decks = collectGroundDecks(edges, layout);
  for (const edge of edges) {
    const sides = deckEdgesOf(edge);
    const profile = centerlines.get(edge.id);
    if (!sides || !profile) continue;
    const others = [...decks].filter(([id]) => id !== edge.id).map(([, deck]) => deck);
    emitBridge(sides, profile, levels, others, sinks);
  }
  const { reaches } = levels.network;
  return reaches.flatMap((reach) => {
    const joined = reaches.filter((r) => r !== reach).map((r) => ({ pts: r.line, halfWidth: r.halfWidth }));
    const bedZ = riverBedZ(levels.waterZ(reach));
    return bankLines(reach).flatMap((line) =>
      emitBankWall(
        line,
        bedZ,
        ([x, y]) => surface?.meshHeightAt(x, y) ?? 0,
        [...decks.values(), ...joined],
        sinks.viaductVerts,
      ),
    );
  });
}
