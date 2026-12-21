import { segmentProjectionT } from '../math/scalar';
import type { MapEdge, MapNode, RetainingWallDescriptor, TerrainCell } from '../schema/mapSchema';
import { evaluateTerrainElevation } from '../terrain/terrain';
import { drapeTriangle } from '../terrain/terrainDrape';
import { buildTerrainSurface, type TerrainSurface } from '../terrain/terrainSurface';
import { busStopCurbStrips, busStopMarkingShape, overlapsBusStopDiamond, planEdgeBusStopSlots } from './busStops';
import {
  densifyPolyline,
  offsetPolyline,
  pointAtDistance,
  polylineLength,
  trimPolyline,
  type Vec2,
} from './centerline';
import { ROAD_LANE_COUNT, ROAD_WIDTH_METERS, SIDEWALK_WIDTH_METERS } from './profiles';
import { collectGroundCorridors } from './roadCorridor';
import { emitDecalMesh } from './roadDecals';
import { edgeLineOffset, laneDashOffsets } from './roadLanes';
import {
  type JunctionKind,
  type LayoutArm,
  type LayoutEdge,
  type LayoutNode,
  resolveRoadLayout,
  STRAIGHT_TOLERANCE,
} from './roadLayout';
import { type EdgeEndContext, type EdgeMarkingMeshes, emitEdgeMarkings, planEdgeMarkings } from './roadMarkings';
import { isSignalizedJunction } from './trafficSignals';
import {
  computeViaductCrossingRaises,
  normalizeViaductHeight,
  type ViaductCrossingRaise,
  viaductCrossingRaiseAt,
} from './viaductHeight';
import {
  emitRampSkirts,
  emitViaductCornerBarrier,
  emitViaductDeckAndBarriers,
  emitViaductPillars,
  type GroundRoadRef,
  type ViaductBarrierSegment,
  VIADUCT_DECK_THICKNESS,
  type ViaductDeckOutline,
  type ViaductPillarBox,
} from './viaductStructure';

export interface ProceduralRoadMeshData {
  layer1RoadVertices: Float32Array;
  layer1SidewalkVertices: Float32Array;
  layer2LineVertices: Float32Array;
  /** 鉄道の枕木メッシュ頂点 */
  railSleeperVertices?: Float32Array;
  /** 鉄道の2本のレールメッシュ頂点 */
  railTrackVertices?: Float32Array;
  /** X-Ray透過時も橋脚位置を示すプレイヤー高さ付近の断面キャップ頂点 */
  viaductPillarCapVertices?: Float32Array;
  /** 地形に密着させた路面標示メッシュ（terrain_elevation_and_road_draping_spec §7） */
  layer3DecalVertices: Float32Array;
  /** 東京らしい白い路面標示（止まれ・矢印・菱形・ゼブラ。visual_update_daytime_tokyo_spec §4.2） */
  layer3MarkingVertices: Float32Array;
  /** 路面の色付き層（黒ずみ・マンホール・バス専用レーン。同 §4.4） */
  layer3TintVertices: Float32Array;
  /** 色付き層の頂点ごとの線形 RGB */
  layer3TintColors: Float32Array;
  /** 中央分離帯の植栽帯（同 §4.3） */
  medianPlanterVertices: Float32Array;
  /** 植栽帯の頂点ごとの線形 RGB */
  medianPlanterColors: Float32Array;
  /** 高架橋・取付道路の床版側面/裏面・壁高欄・橋脚メッシュ */
  viaductStructureVertices: Float32Array;
  viaductBarriers: ViaductBarrierSegment[];
  viaductPillars: ViaductPillarBox[];
  /** 高架・取付道路の床版の外形（visual_update_daytime_tokyo_spec §7.5） */
  viaductDecks: ViaductDeckOutline[];
  layer3DecalPlacements: Array<{ kind: string; x: number; y: number; z: number; angle: number; width?: number }>;
  intersectionCores: Array<{ nodeId: string; polygon: Array<[number, number]> }>;
  junctions: Array<{
    nodeId: string;
    kind: JunctionKind;
    arms: Array<{ edgeId: string; trim: number; angle: number; bent: boolean }>;
  }>;
  /** 道路横断面水平化により外縁と地形の間に生じたギャップを埋める擁壁 */
  retainingWalls: RetainingWallDescriptor[];
  warnings: Array<{ code: string; nodeId?: string; edgeId?: string; x: number; y: number }>;
}

type Decal = ProceduralRoadMeshData['layer3DecalPlacements'][number];

export const VIADUCT_HEIGHT_OFFSET_METERS = 10.0;

/** 層の高さ（road_geometry_and_junction_spec §3） */
const ROAD_SURFACE_OFFSET = 0.05;
const SIDEWALK_SURFACE_OFFSET = 0.12;
const LINE_SURFACE_OFFSET = 0.15;
/** 地形追従のための細分化間隔（m） */
const TERRAIN_FOLLOW_STEP = 6;
/** 交差点で水平化からスロープ平面フィットへ切り替える高低差閾値（m） */
const JUNCTION_SLOPE_FIT_MIN_SPAN = 6.5;
/** 交差点の水平標高から枝の地形標高へ滑らかに繋ぐ距離（m） */
const JUNCTION_Z_BLEND_METERS = 16;
/** 道路外縁と地形のギャップを擁壁で埋める最小標高差（m） */
const GAP_WALL_MIN_DIFF = 0.03;
/** 横断歩道中心・停止線の口元からの距離（§5） */
const CROSSWALK_FROM_MOUTH = 2.0;
const STOP_LINE_FROM_CROSSWALK = 3.2;
/** 横断歩道・停止線を置くのに必要なトリム後の残り長（m） */
const MIN_MARKED_LENGTH = 8;
/** 横断歩道・停止線を置く端で、車線破線・進路実線を始める距離（停止線位置, 口元から 5.2m） */
const DASH_SETBACK_FROM_MOUTH = CROSSWALK_FROM_MOUTH + STOP_LINE_FROM_CROSSWALK;
/** 停止線手前で車線境界を実線にする区間長（m） */
const SOLID_APPROACH_METERS = 3.0;
const MEDIAN_PROFILES = new Set(['R3_4L_MED', 'R4_6L_MED']);

/**
 * エッジの標高モードと各地点のタイル標高から実効モード（ground / viaduct / tunnel / cliff）を判定する
 * @param edge エッジの標高設定
 * @param groundZ その地点の地形標高
 * @returns 実効モード
 */
export function resolveEdgeEffectiveMode(
  edge: Pick<MapEdge, 'elevationMode' | 'customHeightMeters'>,
  groundZ: number,
): 'ground' | 'viaduct' | 'ramp' | 'tunnel' | 'cliff' {
  if (edge.elevationMode === 'viaduct') return 'viaduct';
  if (edge.elevationMode === 'ramp') return 'ramp';
  if (edge.elevationMode === 'custom') {
    const diff = (edge.customHeightMeters ?? 0) - groundZ;
    if (diff <= -2.0) return 'tunnel';
    if (diff >= 2.0) return 'cliff';
    return 'ground';
  }
  return 'ground';
}

/** 地形の参照情報（省略時は平坦＝ノード標高補間） */
interface TerrainRef {
  cells?: TerrainCell[];
  chunksX?: number;
  /** 地形表面（地上の層はこれに密着させる。terrain_elevation_and_road_draping_spec §6） */
  surface?: TerrainSurface;
}

/** 崖のスロープ化を急勾配として警告する勾配（terrain_elevation_and_road_draping_spec §5.4、暫定値） */
const STEEP_CLIFF_RAMP_GRADE = 0.15;

/**
 * 地形標高
 * @param terrain 地形
 * @param x ワールド X
 * @param y ワールド Y
 * @param fallbackZ 地形が無い場合の標高
 * @returns 標高
 */
function groundZ(terrain: TerrainRef, x: number, y: number, fallbackZ: number): number {
  if (terrain.surface) return terrain.surface.heightAt(x, y);
  return terrain.cells && terrain.chunksX
    ? evaluateTerrainElevation(terrain.cells, terrain.chunksX, x, y).z
    : fallbackZ;
}

/**
 * 取付道路 (ramp) の始点・終点の高架オフセット [startOff, endOff] を隣接エッジから算出する
 * @param edge 対象エッジ
 * @param edgesByNode ノードID → 接続エッジ配列
 * @returns [始点オフセット, 終点オフセット]
 */
/**
 * 指定ノードに接続する高架エッジの最大オフセット高さを求める
 * @param edges ノードに接続するエッジ配列
 * @param excludeId 除外するエッジ ID
 * @returns 最大高架オフセット (m)。高架接続なし時は 0
 */
function nodeViaductOffset(edges: MapEdge[] | undefined, excludeId: string): number {
  let maxH = 0;
  for (const e of edges ?? []) {
    if (e.id !== excludeId && e.elevationMode === 'viaduct') {
      maxH = Math.max(maxH, normalizeViaductHeight(e.viaductHeightMeters));
    }
  }
  return maxH;
}

/**
 * 取付道路 (ramp) の始点・終点の高架オフセット [startOff, endOff] を隣接エッジから算出する
 * @param edge 対象エッジ
 * @param edgesByNode ノードID → 接続エッジ配列
 * @returns [始点オフセット, 終点オフセット]
 */
function computeRampOffsets(edge: MapEdge, edgesByNode: Map<string, MapEdge[]>): [number, number] {
  const fromOff = nodeViaductOffset(edgesByNode.get(edge.from), edge.id);
  const toOff = nodeViaductOffset(edgesByNode.get(edge.to), edge.id);
  if (fromOff === 0 && toOff === 0) return [0, VIADUCT_HEIGHT_OFFSET_METERS];
  return [fromOff, toOff];
}

/**
 * エッジの路面標高（標高モードを反映）
 * @param edge エッジ
 * @param terrain 地形
 * @param p 位置
 * @param fallbackZ 地形が無い場合の標高
 * @param t 始点→終点の割合 (0..1)
 * @param rampOffsets 取付道路の両端オフセット
 * @param crossingRaises 異種高架交差による嵩上げ交点一覧
 * @returns 路面標高
 */
function edgeSurfaceZ(
  edge: MapEdge,
  terrain: TerrainRef,
  p: Vec2,
  fallbackZ: number,
  t = 0,
  rampOffsets: [number, number] = [0, VIADUCT_HEIGHT_OFFSET_METERS],
  crossingRaises?: ReadonlyArray<ViaductCrossingRaise>,
): number {
  if (edge.elevationMode === 'viaduct') {
    return (
      groundZ(terrain, p[0], p[1], fallbackZ) +
      normalizeViaductHeight(edge.viaductHeightMeters) +
      viaductCrossingRaiseAt(crossingRaises, p)
    );
  }
  if (edge.elevationMode === 'ramp') {
    const off = rampOffsets[0] + (rampOffsets[1] - rampOffsets[0]) * Math.max(0, Math.min(1, t));
    return groundZ(terrain, p[0], p[1], fallbackZ) + off;
  }
  if (edge.elevationMode === 'custom') return edge.customHeightMeters ?? fallbackZ;
  return groundZ(terrain, p[0], p[1], fallbackZ);
}

/**
 * ノードに接続する枝が高架レベルの交差点か（全枝が高架、または高架+取付道路のみで構成）
 * @param armEdges 交差点に接続するエッジ
 * @returns 高架レベルなら true
 */
function isElevatedJunction(armEdges: MapEdge[]): boolean {
  if (armEdges.length === 0) return false;
  const hasViaduct = armEdges.some((e) => e.elevationMode === 'viaduct');
  if (!hasViaduct) return false;
  return armEdges.every((e) => e.elevationMode === 'viaduct' || e.elevationMode === 'ramp');
}

/**
 * 交差点舗装の路面標高（高架交差点なら高架、全枝が指定高さなら平均、それ以外は地形）
 * @param armEdges 交差点に接続するエッジ
 * @param terrain 地形
 * @param p 位置
 * @param fallbackZ 地形が無い場合の標高
 * @returns 路面標高
 */
function junctionSurfaceZ(armEdges: MapEdge[], terrain: TerrainRef, p: Vec2, fallbackZ: number): number {
  if (isElevatedJunction(armEdges)) {
    let maxOffset = VIADUCT_HEIGHT_OFFSET_METERS;
    for (const e of armEdges) {
      if (e.elevationMode === 'viaduct') {
        maxOffset = Math.max(maxOffset, normalizeViaductHeight(e.viaductHeightMeters));
      }
    }
    return groundZ(terrain, p[0], p[1], fallbackZ) + maxOffset;
  }
  if (armEdges.length > 0 && armEdges.every((e) => e.elevationMode === 'custom')) {
    return armEdges.reduce((s, e) => s + (e.customHeightMeters ?? fallbackZ), 0) / armEdges.length;
  }
  return groundZ(terrain, p[0], p[1], fallbackZ);
}

/**
 * 中心線と逆向きに進んだオフセット点を直前の点に留める（急カーブ内側の折り返し防止）
 * @param center 中心線
 * @param edge オフセット線
 * @returns 補正後のオフセット線
 */
function holdBackwards(center: Vec2[], edge: Vec2[]): Vec2[] {
  const out = edge.map((p): Vec2 => [p[0], p[1]]);
  for (let i = 1; i < out.length; i++) {
    const dx = out[i][0] - out[i - 1][0];
    const dy = out[i][1] - out[i - 1][1];
    const cx = center[i][0] - center[i - 1][0];
    const cy = center[i][1] - center[i - 1][1];
    if (dx * cx + dy * cy < 0) out[i] = out[i - 1];
  }
  return out;
}

/** 三角形頂点を [x, 高さ, y] で積むバッファ */
class TriangleSink {
  readonly data: number[] = [];

  /**
   * 三角形を 1 枚追加する
   * @param a 頂点 A
   * @param b 頂点 B
   * @param c 頂点 C
   * @param z 各頂点の高さ [A, B, C]
   */
  tri(a: Vec2, b: Vec2, c: Vec2, z: [number, number, number]): void {
    this.data.push(a[0], z[0], a[1], b[0], z[1], b[1], c[0], z[2], c[1]);
  }

  /**
   * 中心線の左右オフセット o0〜o1 の間を連続帯で埋める（§3）
   * @param pts 中心線
   * @param o0 一方の境界のオフセット
   * @param o1 他方の境界のオフセット
   * @param zOffset 路面からの高さ
   * @param z 境界点 p（中心線の i 番目に対応）の路面標高
   * @param drape 指定すると z を使わず地形メッシュに密着させる
   */
  ribbon(
    pts: Vec2[],
    o0: number,
    o1: number,
    zOffset: number,
    z: (p: Vec2, i: number) => number,
    drape?: TerrainSurface,
  ): void {
    if (pts.length < 2) return;
    const l = holdBackwards(pts, offsetPolyline(pts, o0));
    const r = holdBackwards(pts, offsetPolyline(pts, o1));
    for (let i = 0; i < pts.length - 1; i++) {
      if (drape) {
        drapeTriangle(drape, l[i], r[i], l[i + 1], zOffset, this.data);
        drapeTriangle(drape, r[i], r[i + 1], l[i + 1], zOffset, this.data);
        continue;
      }
      const zl0 = z(l[i], i) + zOffset;
      const zl1 = z(l[i + 1], i + 1) + zOffset;
      const zr0 = z(r[i], i) + zOffset;
      const zr1 = z(r[i + 1], i + 1) + zOffset;
      this.tri(l[i], r[i], l[i + 1], [zl0, zr0, zl1]);
      this.tri(r[i], r[i + 1], l[i + 1], [zr0, zr1, zl1]);
    }
  }
}

/**
 * ポリラインの累積弧長
 * @param pts ポリライン
 * @returns 各点までの弧長
 */
function cumulativeLengths(pts: Vec2[]): number[] {
  const cum = [0];
  for (let i = 1; i < pts.length; i++)
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return cum;
}

/**
 * ポリラインを弧長 [s0, s1] で切り出す
 * @param pts ポリライン
 * @param cum 累積弧長
 * @param s0 開始弧長
 * @param s1 終了弧長
 * @returns 切り出したポリライン
 */
function sliceByDistance(pts: Vec2[], cum: number[], s0: number, s1: number): Vec2[] {
  const out: Vec2[] = [pointAtDistance(pts, s0).point];
  for (let i = 1; i < pts.length - 1; i++) if (cum[i] > s0 + 0.05 && cum[i] < s1 - 0.05) out.push(pts[i]);
  out.push(pointAtDistance(pts, s1).point);
  return out;
}

/**
 * 破線（実距離基準 3m 塗り / 3m 空白）。オフセット後の線に沿って弧長で切り出す
 * @param sink 出力先
 * @param pts 中心線
 * @param off 線の中心オフセット
 * @param halfW 線の半幅
 * @param z 位置 → 路面標高
 * @param drape 指定すると地形メッシュに密着させる
 */
function addDashedLine(
  sink: TriangleSink,
  pts: Vec2[],
  off: number,
  halfW: number,
  z: (p: Vec2) => number,
  drape?: TerrainSurface,
): void {
  const dash = 3;
  const gap = 3;
  const line = offsetPolyline(pts, off);
  const cum = cumulativeLengths(line);
  const len = cum[cum.length - 1];
  for (let s = 0; s + 0.05 < len; s += dash + gap) {
    sink.ribbon(
      sliceByDistance(line, cum, s, Math.min(len, s + dash)),
      -halfW,
      halfW,
      LINE_SURFACE_OFFSET,
      (p) => z(p),
      drape,
    );
  }
}

/**
 * 外積 (b−a)×(c−a)
 * @param a 点 A
 * @param b 点 B
 * @param c 点 C
 * @returns 外積
 */
function cross(a: Vec2, b: Vec2, c: Vec2): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

/**
 * 多角形の向き（反時計回りなら +1）
 * @param poly 多角形
 * @returns +1 / −1
 */
function orientation(poly: Vec2[]): number {
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    area += p[0] * q[1] - q[0] * p[1];
  }
  return area >= 0 ? 1 : -1;
}

/**
 * 残り頂点列の k 番目が耳か
 * @param poly 多角形
 * @param idx 残り頂点のインデックス列
 * @param k 判定位置
 * @param sign 多角形の向き
 * @returns 耳なら true
 */
function isEar(poly: Vec2[], idx: number[], k: number, sign: number): boolean {
  const i0 = idx[(k + idx.length - 1) % idx.length];
  const i1 = idx[k];
  const i2 = idx[(k + 1) % idx.length];
  const [a, b, c] = [poly[i0], poly[i1], poly[i2]];
  if (cross(a, b, c) * sign <= 1e-12) return false;
  return !idx.some(
    (j) =>
      j !== i0 &&
      j !== i1 &&
      j !== i2 &&
      cross(a, b, poly[j]) * sign >= -1e-9 &&
      cross(b, c, poly[j]) * sign >= -1e-9 &&
      cross(c, a, poly[j]) * sign >= -1e-9,
  );
}

/**
 * 単純多角形を耳刈り法で三角形分割する（耳が見つからない場合は扇形分割）
 * @param poly 多角形
 * @returns 三角形の頂点インデックス
 */
function triangulate(poly: Vec2[]): Array<[number, number, number]> {
  const n = poly.length;
  if (n < 3) return [];
  const sign = orientation(poly);
  const idx = poly.map((_, i) => i);
  const tris: Array<[number, number, number]> = [];
  while (idx.length > 3) {
    const k = idx.findIndex((_, kk) => isEar(poly, idx, kk, sign));
    if (k < 0) break;
    tris.push([idx[(k + idx.length - 1) % idx.length], idx[k], idx[(k + 1) % idx.length]]);
    idx.splice(k, 1);
  }
  if (idx.length === 3) return [...tris, [idx[0], idx[1], idx[2]]];
  return Array.from({ length: n - 2 }, (_, i): [number, number, number] => [0, i + 1, i + 2]);
}

/** メッシュ出力先 */
interface Sinks {
  road: TriangleSink;
  sidewalk: TriangleSink;
  lines: TriangleSink;
  decals: TriangleSink;
  markings: EdgeMarkingMeshes;
  railSleepers: TriangleSink;
  railTracks: TriangleSink;
  viaductVerts: number[];
  viaductBarriers: ViaductBarrierSegment[];
  viaductPillars: ViaductPillarBox[];
  viaductDecks: ViaductDeckOutline[];
  retainingWalls: RetainingWallDescriptor[];
}

const RAIL_TRACK_SPACING = 3.2;
const RAIL_GAUGE_HALF = 0.72;
const RAIL_HALF_WIDTH = 0.08;
const RAIL_SLEEPER_HALF = 1.25;
const RAIL_SLEEPER_THICK_HALF = 0.14;
const RAIL_SLEEPER_STEP = 1.2;

/**
 * 鉄道エッジの車線プロファイルに応じた道床半幅を算出する
 * @param roadProfile 道路/線路プロファイル
 * @returns 道床半幅 (m)
 */
export function computeRailBallastHalfWidth(roadProfile: MapEdge['roadProfile']): number {
  const trackCount = Math.max(1, ROAD_LANE_COUNT[roadProfile]);
  return Math.max(2.0, trackCount * RAIL_TRACK_SPACING * 0.5 + 0.4);
}

/**
 * 中心線ポリラインへの最寄り射影区間・パラメータ・二乗距離を求める
 * @param pts 中心線頂点列
 * @param p 問い合わせ点
 * @returns 最寄り区間情報（見つからない場合は null）
 */
function closestCenterlineSegment(pts: Vec2[], p: Vec2): { idx: number; t: number; cx: number; cy: number } | null {
  let bestDistSq = Infinity;
  let best: { idx: number; t: number; cx: number; cy: number } | null = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const t = segmentProjectionT(p[0], p[1], a[0], a[1], b[0], b[1], 1e-8);
    const cx = a[0] + (b[0] - a[0]) * t;
    const cy = a[1] + (b[1] - a[1]) * t;
    const dSq = (cx - p[0]) ** 2 + (cy - p[1]) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = { idx: i, t, cx, cy };
    }
  }
  return best;
}

/**
 * 点 p を中心線ポリライン上の最寄り線分へ射影し、中心線標高を線形補間して返す
 * @param pts 中心線ポリライン
 * @param centerZs 各点に対応する中心線標高
 * @param p 対象座標
 * @returns 補間された中心線標高
 */
function projectCenterlineZ(pts: Vec2[], centerZs: number[], p: Vec2): number {
  if (pts.length === 0) return 0;
  if (pts.length === 1) return centerZs[0];
  const seg = closestCenterlineSegment(pts, p);
  if (!seg) return centerZs[0];
  return centerZs[seg.idx] + (centerZs[seg.idx + 1] - centerZs[seg.idx]) * seg.t;
}

/**
 * 交差点口元からの距離に応じて交差点水平標高と地形標高を smoothstep 補間する
 * @param baseZ 地形標高
 * @param distFromEnd 口元からの距離 (m)
 * @param blendLen ブレンド区間長 (m)
 * @param junctionZ 交差点の水平標高（交差点でなければ undefined）
 * @returns 補間後の標高
 */
function blendWithJunctionZ(
  baseZ: number,
  distFromEnd: number,
  blendLen: number,
  junctionZ: number | undefined,
): number {
  if (junctionZ === undefined || blendLen <= 1e-4 || distFromEnd >= blendLen) return baseZ;
  const u = Math.max(0, Math.min(1, distFromEnd / blendLen));
  const s = u * u * (3 - 2 * u);
  return Math.max(baseZ, junctionZ * (1 - s) + baseZ * s);
}

/**
 * 地形の連続評価と描画メッシュ上面のうち高い方を返す（道路が地形メッシュに埋まらないようにする）
 * @param terrain 地形参照
 * @param p 座標
 * @param fallbackZ 地形が無い場合の標高
 * @returns 地形標高
 */
function terrainHeightMax(terrain: TerrainRef, p: Vec2, fallbackZ: number): number {
  const g = groundZ(terrain, p[0], p[1], fallbackZ);
  return terrain.surface ? Math.max(g, terrain.surface.meshHeightAt(p[0], p[1])) : g;
}

/**
 * 単一セグメント pts[i]..pts[i+1] の中間に地形の凸部があれば両端標高を引き上げる
 * @param pts 中心線ポリライン
 * @param zs 中心線標高配列
 * @param i セグメント開始インデックス
 * @param terrain 地形参照
 * @param leftSpan 左外縁までの距離 (m)
 * @param rightSpan 右外縁までの距離 (m)
 * @param fix0 始点側が固定か
 * @param fix1 終点側が固定か
 */
function liftSegmentTerrainCrests(
  pts: Vec2[],
  zs: number[],
  i: number,
  terrain: TerrainRef,
  leftSpan: number,
  rightSpan: number,
  fix0: boolean,
  fix1: boolean,
): void {
  const segLen = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  const steps = Math.max(2, Math.ceil(segLen / 2.0));
  for (let k = 1; k < steps; k++) {
    const t = k / steps;
    const mx = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t;
    const my = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
    const zMid = crossSectionMaxAtPoint(terrain, [mx, my], pts[i], pts[i + 1], leftSpan, rightSpan, zs[i]);
    const zLine = zs[i] + (zs[i + 1] - zs[i]) * t;
    if (zMid <= zLine) continue;
    const diff = zMid - zLine;
    if (fix0 && !fix1) zs[i + 1] += Math.min(diff * 2, diff / Math.max(0.5, t));
    else if (fix1 && !fix0) zs[i] += Math.min(diff * 2, diff / Math.max(0.5, 1 - t));
    else if (!fix0 && !fix1) {
      zs[i] += diff;
      zs[i + 1] += diff;
    }
  }
}

/**
 * 区間 pts[i]..pts[i+1] の中間に地形の凸部（尾根・崖角）がある場合、道路辺が地形を潜らないよう両端標高を引き上げる
 * @param pts 中心線ポリライン
 * @param zs 中心線標高配列（破壊的に更新）
 * @param terrain 地形参照
 * @param leftSpan 左外縁までの距離 (m)
 * @param rightSpan 右外縁までの距離 (m)
 * @param pinStart 始点側が交差点に接続し標高固定か
 * @param pinEnd 終点側が交差点に接続し標高固定か
 */
function liftEnvelopeOverTerrainCrests(
  pts: Vec2[],
  zs: number[],
  terrain: TerrainRef,
  leftSpan: number,
  rightSpan: number,
  pinStart: boolean,
  pinEnd: boolean,
): void {
  for (let i = 0; i < pts.length - 1; i++) {
    liftSegmentTerrainCrests(
      pts,
      zs,
      i,
      terrain,
      leftSpan,
      rightSpan,
      pinStart && i === 0,
      pinEnd && i + 1 === pts.length - 1,
    );
  }
}

/**
 * 指定点 p と進行方向ベクトル (prev -> next) に直交する横断面内の最大地形標高を返す
 * @param terrain 地形参照
 * @param p 中心点
 * @param prev 進行方向始点
 * @param next 進行方向終点
 * @param leftSpan 左外縁までの距離 (m)
 * @param rightSpan 右外縁までの距離 (m)
 * @param fallbackZ 地形が無い場合の標高
 * @returns 横断面内の最大地形標高
 */
function crossSectionMaxAtPoint(
  terrain: TerrainRef,
  p: Vec2,
  prev: Vec2,
  next: Vec2,
  leftSpan: number,
  rightSpan: number,
  fallbackZ: number,
): number {
  const dx = next[0] - prev[0];
  const dy = next[1] - prev[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return terrainHeightMax(terrain, p, fallbackZ);
  const nx = -dy / len;
  const ny = dx / len;
  let maxZ = terrainHeightMax(terrain, p, fallbackZ);
  for (const off of [-rightSpan, -rightSpan * 0.5, leftSpan * 0.5, leftSpan]) {
    const z = terrainHeightMax(terrain, [p[0] + nx * off, p[1] + ny * off], fallbackZ);
    if (z > maxZ) maxZ = z;
  }
  return maxZ;
}

/**
 * 中心線点 pts[i] の法線方向（左外縁〜右外縁）に複数点サンプルし、最大地形標高を返す
 * @param terrain 地形参照
 * @param pts 中心線ポリライン
 * @param i 対象インデックス
 * @param leftSpan 左外縁までの距離 (m)
 * @param rightSpan 右外縁までの距離 (m)
 * @param fallbackZ 地形が無い場合の標高
 * @returns 横断面内の最大地形標高
 */
function crossSectionMaxZ(
  terrain: TerrainRef,
  pts: Vec2[],
  i: number,
  leftSpan: number,
  rightSpan: number,
  fallbackZ: number,
): number {
  return crossSectionMaxAtPoint(
    terrain,
    pts[i],
    pts[Math.max(0, i - 1)],
    pts[Math.min(pts.length - 1, i + 1)],
    leftSpan,
    rightSpan,
    fallbackZ,
  );
}

/** 地上交差点の路面標高モデル */
interface GroundNodeLevel {
  /** 任意XY座標における交差点路面標高を返す */
  zAt: (p: Vec2) => number;
}

/** 座標と地形標高のサンプル点 */
interface TerrainSamplePoint {
  x: number;
  y: number;
  z: number;
}

/**
 * 交差点領域内の地形標高サンプル点一覧を収集する
 * @param ln レイアウトノード
 * @param node ノード
 * @param edgeMap エッジ辞書
 * @param terrain 地形参照
 * @returns サンプル点配列
 */
function collectJunctionTerrainSamples(
  ln: LayoutNode,
  node: MapNode,
  edgeMap: Map<string, MapEdge>,
  terrain: TerrainRef,
): TerrainSamplePoint[] {
  const samples: TerrainSamplePoint[] = [];
  /**
   * サンプル点を1つ追加する
   * @param p XY座標
   */
  const pushSample = (p: Vec2): void => {
    samples.push({ x: p[0], y: p[1], z: terrainHeightMax(terrain, p, node.z) });
  };
  pushSample([node.x, node.y]);
  for (const arm of ln.arms) {
    const e = edgeMap.get(arm.edgeId);
    if (!e || e.elevationMode !== 'ground') continue;
    const hw = ROAD_WIDTH_METERS[e.roadProfile] * 0.5;
    const leftSpan = hw + SIDEWALK_WIDTH_METERS[e.sidewalkLeft];
    const rightSpan = hw + SIDEWALK_WIDTH_METERS[e.sidewalkRight];
    const nx = -Math.sin(arm.angle);
    const ny = Math.cos(arm.angle);
    pushSample(arm.mouth);
    pushSample([arm.mouth[0] + nx * leftSpan, arm.mouth[1] + ny * leftSpan]);
    pushSample([arm.mouth[0] - nx * rightSpan, arm.mouth[1] - ny * rightSpan]);
  }
  for (const p of ln.carriageway) {
    pushSample(p);
    pushSample([(p[0] + node.x) * 0.5, (p[1] + node.y) * 0.5]);
  }
  for (const c of ln.sidewalkCorners) {
    for (const p of c.outer) pushSample(p);
  }
  return samples;
}

/**
 * 3x3 拡大係数行列の指定列についてピボット選択と行消去を行う
 * @param a 3x4 拡大係数行列
 * @param col 対象列 (0..2)
 * @returns ピボットが非零で消去成功なら true
 */
function eliminateLinearColumn(a: number[][], col: number): boolean {
  let pivot = col;
  for (let r = col + 1; r < 3; r++) {
    if (Math.abs(a[r][col]) > Math.abs(a[pivot][col])) pivot = r;
  }
  if (Math.abs(a[pivot][col]) < 1e-8) return false;
  [a[col], a[pivot]] = [a[pivot], a[col]];
  const inv = 1 / a[col][col];
  for (let c = col; c < 4; c++) a[col][c] *= inv;
  for (let r = 0; r < 3; r++) {
    if (r === col) continue;
    const factor = a[r][col];
    for (let c = col; c < 4; c++) a[r][c] -= factor * a[col][c];
  }
  return true;
}

/**
 * 3x3 連立一次方程式を部分ピボット選択付きガウス消去法で解く
 * @param mat 3x3 係数行列
 * @param vec 3要素右辺ベクトル
 * @returns 解ベクトル（特異行列時は null）
 */
function solveLinear3x3(mat: number[][], vec: number[]): [number, number, number] | null {
  const a = mat.map((row, idx) => [...row, vec[idx]]);
  for (let col = 0; col < 3; col++) {
    if (!eliminateLinearColumn(a, col)) return null;
  }
  return [a[0][3], a[1][3], a[2][3]];
}

/**
 * サンプル点群を包含する最小持ち上げ傾斜平面をフィットする（全サンプル点で地形以上を保証）
 * @param samples 地形サンプル点群
 * @param cx 基準中心 X
 * @param cy 基準中心 Y
 * @param fallbackZ フォールバック標高
 * @returns 任意座標での標高取得関数
 */
function fitJunctionPlane(
  samples: ReadonlyArray<TerrainSamplePoint>,
  cx: number,
  cy: number,
  fallbackZ: number,
): (p: Vec2) => number {
  const m = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const rhs = [0, 0, 0];
  for (const s of samples) {
    const dx = s.x - cx;
    const dy = s.y - cy;
    m[0][0] += 1;
    m[0][1] += dx;
    m[0][2] += dy;
    m[1][1] += dx * dx;
    m[1][2] += dx * dy;
    m[2][2] += dy * dy;
    rhs[0] += s.z;
    rhs[1] += dx * s.z;
    rhs[2] += dy * s.z;
  }
  m[1][0] = m[0][1];
  m[2][0] = m[0][2];
  m[2][1] = m[1][2];
  const sol = solveLinear3x3(m, rhs);
  if (!sol) return () => fallbackZ;
  const [z0Base, gx, gy] = sol;
  let z0 = z0Base;
  let lift = 0;
  for (const s of samples) {
    const pz = z0 + gx * (s.x - cx) + gy * (s.y - cy);
    if (s.z - pz > lift) lift = s.z - pz;
  }
  z0 += lift;
  return (p: Vec2) => z0 + gx * (p[0] - cx) + gy * (p[1] - cy);
}

/**
 * 単一の地上交差点ノードの路面標高モデルを求める（緩斜面は水平、急斜面は最小持ち上げ傾斜平面）
 * @param ln レイアウトノード
 * @param node ノード
 * @param edgeMap エッジ辞書
 * @param terrain 地形参照
 * @returns 路面標高モデル（対象外なら null）
 */
/**
 * サンプル点群の最小・最大標高を求める
 * @param samples 地形サンプル点群
 * @returns minZ と maxZ
 */
function computeSampleElevationSpan(samples: ReadonlyArray<TerrainSamplePoint>): { minZ: number; maxZ: number } {
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const s of samples) {
    if (s.z < minZ) minZ = s.z;
    if (s.z > maxZ) maxZ = s.z;
  }
  return { minZ, maxZ };
}

/**
 * 水平な路面標高モデルを生成する
 * @param flatZ 水平標高 [m]
 * @returns GroundNodeLevel
 */
function createFlatGroundNodeLevel(flatZ: number): GroundNodeLevel {
  return {
    /**
     * 固定水平標高を返す
     * @returns 水平標高 [m]
     */
    zAt: () => flatZ,
  };
}

/**
 * 単一の地上交差点ノードの路面標高モデルを求める（緩斜面は水平、急斜面は最小持ち上げ傾斜平面）
 * @param ln レイアウトノード
 * @param node ノード
 * @param edgeMap エッジ辞書
 * @param terrain 地形参照
 * @returns 路面標高モデル（高架・単路横断歩道は null）
 */
function computeGroundNodeLevel(
  ln: LayoutNode,
  node: MapNode | undefined,
  edgeMap: Map<string, MapEdge>,
  terrain: TerrainRef,
): GroundNodeLevel | null {
  if (ln.carriageway.length < 3 || !node) return null;
  if (
    ln.kind === 'pedestrian_crossing' &&
    ln.arms.length === 2 &&
    armAngleDiff(ln.arms[0], ln.arms[1]) >= Math.PI - STRAIGHT_TOLERANCE
  ) {
    return null;
  }
  const armEdges = ln.arms.map((arm) => edgeMap.get(arm.edgeId)).filter((e): e is MapEdge => !!e);
  if (isElevatedJunction(armEdges)) return null;
  if (armEdges.length > 0 && armEdges.every((e) => e.elevationMode === 'custom')) return null;
  const samples = collectJunctionTerrainSamples(ln, node, edgeMap, terrain);
  const { minZ, maxZ } = computeSampleElevationSpan(samples);
  if (maxZ - minZ <= JUNCTION_SLOPE_FIT_MIN_SPAN) {
    return createFlatGroundNodeLevel(maxZ);
  }
  return { zAt: fitJunctionPlane(samples, node.x, node.y, maxZ) };
}

/**
 * 地上交差点ノードの路面標高マップを構築する
 * @param layout 道路レイアウト
 * @param nodeMap ノード辞書
 * @param edgeMap エッジ辞書
 * @param terrain 地形参照
 * @returns ノード ID → 路面標高モデル
 */
function buildGroundNodeLevelMap(
  layout: ReturnType<typeof resolveRoadLayout>,
  nodeMap: Map<string, MapNode>,
  edgeMap: Map<string, MapEdge>,
  terrain: TerrainRef,
): Map<string, GroundNodeLevel> {
  const levels = new Map<string, GroundNodeLevel>();
  for (const [nodeId, ln] of layout.nodes) {
    const level = computeGroundNodeLevel(ln, nodeMap.get(nodeId), edgeMap, terrain);
    if (level !== null) levels.set(nodeId, level);
  }
  return levels;
}

/**
 * 地上エッジ端の交差点接続標高を取得する
 * @param edge エッジ
 * @param nodeId 端ノードID
 * @param endPt 端口元XY座標
 * @param terrain 地形参照
 * @param junctionLevelZ 地上交差点路面標高マップ
 * @returns 接続標高（非地上・未登録なら undefined）
 */
function resolveJunctionEndZ(
  edge: MapEdge,
  nodeId: string,
  endPt: Vec2 | undefined,
  terrain: TerrainRef,
  junctionLevelZ: Map<string, GroundNodeLevel>,
): number | undefined {
  if (edge.elevationMode !== 'ground' || !terrain.surface || !endPt) return undefined;
  return junctionLevelZ.get(nodeId)?.zAt(endPt);
}

/**
 * 中心線上の点の、始点→終点の割合（標高補間用）を返す
 * 取付道路（ramp）は交差点トリム後の区間（口元〜口元）で 0〜1 とし、両端の口元を交差点舗装の高さ（地上 / 高架の高さ）に一致させる。
 * それ以外はトリム前の全長に対する割合（ノード標高の補間用）とする。
 * @param edge エッジ
 * @param le レイアウトエッジ
 * @param cumI 細分化済み中心線上の弧長 [m]
 * @param totalLen トリム前の中心線長 [m]
 * @param clippedLen トリム後の中心線長 [m]
 * @returns 割合 (0..1)
 */
function edgeParamAt(edge: MapEdge, le: LayoutEdge, cumI: number, totalLen: number, clippedLen: number): number {
  if (edge.elevationMode === 'ramp') return clippedLen > 1e-6 ? Math.min(1, Math.max(0, cumI / clippedLen)) : 0;
  return Math.min(1, (le.trimStart + cumI) / totalLen);
}

/**
 * 細分化された中心線各点の標高配列を算出する（地上道路は横断面最大地形標高と交差点路面モデルで接続）
 * @param edge エッジ
 * @param ends 始点・終点ノード
 * @param le レイアウトエッジ
 * @param pts 細分化済み中心線
 * @param cum 累積弧長
 * @param terrain 地形参照
 * @param edgesByNode ノードID → 接続エッジ配列
 * @param junctionLevelZ 地上交差点路面標高マップ
 * @param crossingRaises 異種高架交差嵩上げ一覧
 * @returns 中心線各点の標高配列
 */
function computeEdgeCenterlineZs(
  edge: MapEdge,
  ends: [MapNode, MapNode],
  le: LayoutEdge,
  pts: Vec2[],
  cum: number[],
  terrain: TerrainRef,
  edgesByNode: Map<string, MapEdge[]>,
  junctionLevelZ: Map<string, GroundNodeLevel>,
  crossingRaises?: ReadonlyArray<ViaductCrossingRaise>,
): number[] {
  const [a, b] = ends;
  const totalLen = polylineLength(le.centerline) || 1;
  const clippedLen = cum[cum.length - 1] ?? 0;
  const blendLen = Math.min(JUNCTION_Z_BLEND_METERS, clippedLen * 0.5);
  const rampOffsets =
    edge.elevationMode === 'ramp' ? computeRampOffsets(edge, edgesByNode) : ([0, 0] as [number, number]);
  const fromJZ = resolveJunctionEndZ(edge, edge.from, pts[0], terrain, junctionLevelZ);
  const toJZ = resolveJunctionEndZ(edge, edge.to, pts[pts.length - 1], terrain, junctionLevelZ);
  const isGround = edge.elevationMode === 'ground';
  const leftSpan =
    edge.kind === 'rail'
      ? computeRailBallastHalfWidth(edge.roadProfile)
      : ROAD_WIDTH_METERS[edge.roadProfile] * 0.5 + SIDEWALK_WIDTH_METERS[edge.sidewalkLeft];
  const rightSpan =
    edge.kind === 'rail'
      ? computeRailBallastHalfWidth(edge.roadProfile)
      : ROAD_WIDTH_METERS[edge.roadProfile] * 0.5 + SIDEWALK_WIDTH_METERS[edge.sidewalkRight];
  const zs = pts.map((p, i) => {
    const t = edgeParamAt(edge, le, cum[i], totalLen, clippedLen);
    const fb = a.z + (b.z - a.z) * t;
    if (!isGround || !terrain.surface) {
      return edgeSurfaceZ(edge, terrain, p, fb, t, rampOffsets, crossingRaises);
    }
    let z = crossSectionMaxZ(terrain, pts, i, leftSpan, rightSpan, fb);
    z = blendWithJunctionZ(z, cum[i], blendLen, fromJZ);
    z = blendWithJunctionZ(z, clippedLen - cum[i], blendLen, toJZ);
    return z;
  });
  if (isGround && terrain.surface) {
    liftEnvelopeOverTerrainCrests(pts, zs, terrain, leftSpan, rightSpan, fromJZ !== undefined, toJZ !== undefined);
  }
  return zs;
}

/**
 * 道路外縁と地形のギャップが最小閾値以上なら擁壁記述子を 1 本追加する
 * @param walls 擁壁出力先
 * @param p0 始点座標
 * @param p1 終点座標
 * @param zr0 始点の道路外縁高さ
 * @param zr1 終点の道路外縁高さ
 * @param zg0 始点の地形高さ
 * @param zg1 終点の地形高さ
 */
function pushFlatGapWall(
  walls: RetainingWallDescriptor[],
  p0: Vec2,
  p1: Vec2,
  zr0: number,
  zr1: number,
  zg0: number,
  zg1: number,
): void {
  if (Math.max(Math.abs(zr0 - zg0), Math.abs(zr1 - zg1)) < GAP_WALL_MIN_DIFF) return;
  walls.push({
    x0: p0[0],
    y0: p0[1],
    x1: p1[0],
    y1: p1[1],
    zBottom: Math.min(zr0, zg0),
    zTop: Math.max(zr0, zg0),
    zBottom1: Math.min(zr1, zg1),
    zTop1: Math.max(zr1, zg1),
    batterX: 0,
    batterY: 0,
    noRail: true,
  });
}

/**
 * 1 区間分の道路外縁と地形表面の間のギャップ擁壁を生成する（盛土・切土反転時は零点で分割）
 * @param walls 擁壁出力先
 * @param surface 地形表面
 * @param p0 始点座標
 * @param p1 終点座標
 * @param zr0 始点の道路外縁高さ
 * @param zr1 終点の道路外縁高さ
 */
function emitGapWallSegment(
  walls: RetainingWallDescriptor[],
  surface: TerrainSurface,
  p0: Vec2,
  p1: Vec2,
  zr0: number,
  zr1: number,
): void {
  const zg0 = surface.meshHeightAt(p0[0], p0[1]);
  const zg1 = surface.meshHeightAt(p1[0], p1[1]);
  const d0 = zr0 - zg0;
  const d1 = zr1 - zg1;
  if (d0 * d1 < 0) {
    const t = d0 / (d0 - d1);
    const pm: Vec2 = [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t];
    const zrm = zr0 + (zr1 - zr0) * t;
    const zgm = zg0 + (zg1 - zg0) * t;
    pushFlatGapWall(walls, p0, pm, zr0, zrm, zg0, zgm);
    pushFlatGapWall(walls, pm, p1, zrm, zr1, zgm, zg1);
    return;
  }
  pushFlatGapWall(walls, p0, p1, zr0, zr1, zg0, zg1);
}

/**
 * 中心線から指定オフセットした道路外縁ポリラインに沿って地形とのギャップ擁壁を生成する
 * @param walls 擁壁出力先
 * @param surface 地形表面
 * @param pts 細分化済み中心線
 * @param centerZs 中心線標高配列
 * @param offset 中心線からのオフセット (m)
 * @param zSurfaceOffset 外縁上面の高さオフセット (m)
 */
function emitEdgeOuterGapWalls(
  walls: RetainingWallDescriptor[],
  surface: TerrainSurface,
  pts: Vec2[],
  centerZs: number[],
  offset: number,
  zSurfaceOffset: number,
): void {
  if (pts.length < 2) return;
  const outer = holdBackwards(pts, offsetPolyline(pts, offset));
  for (let i = 0; i < outer.length - 1; i++) {
    emitGapWallSegment(
      walls,
      surface,
      outer[i],
      outer[i + 1],
      centerZs[i] + zSurfaceOffset,
      centerZs[i + 1] + zSurfaceOffset,
    );
  }
}

/**
 * 高架・ランプの床版・壁高欄・橋脚・スロープスカートを出力する
 * @param edge エッジ
 * @param halfWidth 半幅
 * @param pts 細分化済み中心線
 * @param zAt 標高取得関数
 * @param groundAt 地面標高取得関数
 * @param groundRoads 地上道路参照一覧
 * @param sinks 出力先シンク
 */
function emitElevatedOrRampStructures(
  edge: MapEdge,
  halfWidth: number,
  pts: Vec2[],
  zAt: (p: Vec2, i: number) => number,
  groundAt: (p: Vec2) => number,
  groundRoads: GroundRoadRef[],
  sinks: Sinks,
): void {
  const deckIndex = sinks.viaductDecks.length;
  emitViaductDeckAndBarriers(pts, halfWidth, zAt, sinks.viaductVerts, sinks.viaductBarriers, sinks.viaductDecks);
  if (edge.kind === 'rail' && sinks.viaductDecks[deckIndex]) sinks.viaductDecks[deckIndex].rail = true;
  if (edge.elevationMode === 'viaduct') {
    emitViaductPillars(pts, zAt, groundAt, groundRoads, sinks.viaductVerts, sinks.viaductPillars);
    return;
  }
  emitRampSkirts(pts, halfWidth, zAt, groundAt, sinks.viaductVerts, sinks.viaductBarriers);
  emitViaductPillars(pts, zAt, groundAt, groundRoads, sinks.viaductVerts, sinks.viaductPillars, 5.0);
}

/**
 * 鉄道エッジ（kind === 'rail'）の道床・高架床版・枕木・車線数に応じたレール群を生成する
 * @param edge 鉄道エッジ
 * @param ends 始点・終点ノード
 * @param pts 細分化済み中心線
 * @param cum 累積弧長配列
 * @param centerZs 中心線各点の標高
 * @param zAtSurface 表面標高取得関数
 * @param terrain 地形参照
 * @param groundRoads 地上道路参照一覧
 * @param sinks 出力先シンク
 */
function buildRailEdgeRibbons(
  edge: MapEdge,
  ends: [MapNode, MapNode],
  pts: Vec2[],
  cum: number[],
  centerZs: number[],
  zAtSurface: (p: Vec2, i: number) => number,
  terrain: TerrainRef,
  groundRoads: GroundRoadRef[],
  sinks: Sinks,
): void {
  const [a] = ends;
  const zAt = edge.elevationMode === 'ground' ? (_p: Vec2, i: number): number => centerZs[i] : zAtSurface;
  const trackCount = Math.max(1, ROAD_LANE_COUNT[edge.roadProfile]);
  const railBallastHalf = computeRailBallastHalfWidth(edge.roadProfile);
  sinks.road.ribbon(pts, -railBallastHalf, railBallastHalf, ROAD_SURFACE_OFFSET, zAt);
  if (edge.elevationMode === 'ground' && terrain.surface) {
    emitEdgeOuterGapWalls(sinks.retainingWalls, terrain.surface, pts, centerZs, railBallastHalf, ROAD_SURFACE_OFFSET);
    emitEdgeOuterGapWalls(sinks.retainingWalls, terrain.surface, pts, centerZs, -railBallastHalf, ROAD_SURFACE_OFFSET);
  }
  if (edge.elevationMode === 'viaduct' || edge.elevationMode === 'ramp') {
    emitElevatedOrRampStructures(
      edge,
      railBallastHalf,
      pts,
      zAt,
      (p) => groundZ(terrain, p[0], p[1], a.z),
      groundRoads,
      sinks,
    );
  }
  const trackOffsets = Array.from({ length: trackCount }, (_, i) => (i - (trackCount - 1) * 0.5) * RAIL_TRACK_SPACING);
  const total = cum[cum.length - 1];
  for (let s = RAIL_SLEEPER_STEP * 0.5; s < total; s += RAIL_SLEEPER_STEP) {
    const at = pointAtDistance(pts, s);
    const nx = -at.tangent[1];
    const ny = at.tangent[0];
    const p0: Vec2 = [
      at.point[0] - at.tangent[0] * RAIL_SLEEPER_THICK_HALF,
      at.point[1] - at.tangent[1] * RAIL_SLEEPER_THICK_HALF,
    ];
    const p1: Vec2 = [
      at.point[0] + at.tangent[0] * RAIL_SLEEPER_THICK_HALF,
      at.point[1] + at.tangent[1] * RAIL_SLEEPER_THICK_HALF,
    ];
    const z = projectCenterlineZ(pts, centerZs, at.point) + SIDEWALK_SURFACE_OFFSET * 0.85;
    for (const off of trackOffsets) {
      const cx0 = p0[0] + nx * off;
      const cy0 = p0[1] + ny * off;
      const cx1 = p1[0] + nx * off;
      const cy1 = p1[1] + ny * off;
      const a0: Vec2 = [cx0 + nx * RAIL_SLEEPER_HALF, cy0 + ny * RAIL_SLEEPER_HALF];
      const a1: Vec2 = [cx0 - nx * RAIL_SLEEPER_HALF, cy0 - ny * RAIL_SLEEPER_HALF];
      const b0: Vec2 = [cx1 + nx * RAIL_SLEEPER_HALF, cy1 + ny * RAIL_SLEEPER_HALF];
      const b1: Vec2 = [cx1 - nx * RAIL_SLEEPER_HALF, cy1 - ny * RAIL_SLEEPER_HALF];
      sinks.railSleepers.tri(a0, a1, b0, [z, z, z]);
      sinks.railSleepers.tri(a1, b1, b0, [z, z, z]);
    }
  }
  for (const off of trackOffsets) {
    sinks.railTracks.ribbon(
      pts,
      off - RAIL_GAUGE_HALF - RAIL_HALF_WIDTH,
      off - RAIL_GAUGE_HALF + RAIL_HALF_WIDTH,
      LINE_SURFACE_OFFSET,
      zAt,
    );
    sinks.railTracks.ribbon(
      pts,
      off + RAIL_GAUGE_HALF - RAIL_HALF_WIDTH,
      off + RAIL_GAUGE_HALF + RAIL_HALF_WIDTH,
      LINE_SURFACE_OFFSET,
      zAt,
    );
  }
}

/**
 * エッジ単位の形状警告（短い分離帯・急カーブ）
 * @param edge エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @param warnings 警告の出力先
 */
function pushEdgeWarnings(edge: MapEdge, a: MapNode, b: MapNode, warnings: ProceduralRoadMeshData['warnings']): void {
  if (MEDIAN_PROFILES.has(edge.roadProfile) && edge.medianStyle !== 'none' && Math.hypot(b.x - a.x, b.y - a.y) < 20) {
    warnings.push({ code: 'SHORT_MEDIAN_FALLBACK', edgeId: edge.id, x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 });
  }
  if (edge.geometryType !== 'spline' || edge.controlPoints.length === 0) return;
  const ctrl = edge.controlPoints[0];
  const minRadius = ROAD_WIDTH_METERS[edge.roadProfile] * 0.5 + 3.0;
  if (Math.hypot(ctrl[0] - a.x, ctrl[1] - a.y) < minRadius || Math.hypot(b.x - ctrl[0], b.y - ctrl[1]) < minRadius) {
    warnings.push({ code: 'SHARP_CURVE', edgeId: edge.id, x: ctrl[0], y: ctrl[1] });
  }
}

/**
 * 道路エッジの歩道帯・外縁擁壁または高架・ランプ構造物を出力する
 * @param edge エッジ
 * @param h 車道半幅
 * @param pts 細分化済み中心線
 * @param centerZs 中心線各点の標高
 * @param zAt 標高取得関数
 * @param groundAt 地面標高取得関数
 * @param terrain 地形
 * @param groundRoads 地上道路参照一覧
 * @param sinks 出力先
 */
function emitRoadSidewalksOrStructures(
  edge: MapEdge,
  h: number,
  pts: Vec2[],
  centerZs: number[],
  zAt: (p: Vec2, i: number) => number,
  groundAt: (p: Vec2) => number,
  terrain: TerrainRef,
  groundRoads: GroundRoadRef[],
  sinks: Sinks,
): void {
  if (edge.elevationMode === 'viaduct' || edge.elevationMode === 'ramp') {
    emitElevatedOrRampStructures(edge, h, pts, zAt, groundAt, groundRoads, sinks);
    return;
  }
  const swLeft = SIDEWALK_WIDTH_METERS[edge.sidewalkLeft];
  const swRight = SIDEWALK_WIDTH_METERS[edge.sidewalkRight];
  sinks.sidewalk.ribbon(pts, h, h + swLeft, SIDEWALK_SURFACE_OFFSET, zAt);
  sinks.sidewalk.ribbon(pts, -(h + swRight), -h, SIDEWALK_SURFACE_OFFSET, zAt);
  if (edge.elevationMode === 'ground' && terrain.surface) {
    const leftOffset = swLeft > 0 ? SIDEWALK_SURFACE_OFFSET : ROAD_SURFACE_OFFSET;
    const rightOffset = swRight > 0 ? SIDEWALK_SURFACE_OFFSET : ROAD_SURFACE_OFFSET;
    emitEdgeOuterGapWalls(sinks.retainingWalls, terrain.surface, pts, centerZs, h + swLeft, leftOffset);
    emitEdgeOuterGapWalls(sinks.retainingWalls, terrain.surface, pts, centerZs, -(h + swRight), rightOffset);
  }
}

/**
 * 地上道路エッジの任意横断面座標における標高取得関数を構築する（口元では交差点傾斜平面へ滑らかに接続）
 * @param pts 細分化済み中心線
 * @param cum 累積弧長配列
 * @param centerZs 中心線各点の標高
 * @param fromLevel 始点側交差点標高モデル
 * @param toLevel 終点側交差点標高モデル
 * @returns (p, i) => 標高
 */
/**
 * 任意座標に最も近い中心線上の標高と累積弧長を求める
 * @param pts 中心線ポリライン
 * @param cum 累積弧長配列
 * @param centerZs 中心線標高配列
 * @param p 対象 XY 座標
 * @returns 補間標高と始点からの弧長
 */
function projectCenterlineAt(
  pts: Vec2[],
  cum: number[],
  centerZs: number[],
  p: Vec2,
): { z: number; dist: number; centerPt: Vec2 } {
  const seg = closestCenterlineSegment(pts, p);
  if (!seg) {
    return { z: centerZs[0] ?? 0, dist: 0, centerPt: pts[0] ?? p };
  }
  return {
    z: centerZs[seg.idx] + (centerZs[seg.idx + 1] - centerZs[seg.idx]) * seg.t,
    dist: cum[seg.idx] + (cum[seg.idx + 1] - cum[seg.idx]) * seg.t,
    centerPt: [seg.cx, seg.cy],
  };
}

/**
 * 交差点傾斜平面の純粋な横断方向オフセットを中心線標高へ滑らかに合成する
 * @param baseZ 中心線標高
 * @param dist 始点からの弧長
 * @param clippedLen エッジ全長
 * @param blendLen ブレンド区間長
 * @param p 対象座標
 * @param centerPt 対象座標の中心線上の射影点
 * @param fromLevel 始点側交差点標高モデル
 * @param toLevel 終点側交差点標高モデル
 * @returns 合成後の標高
 */
function applyJunctionCrossTilt(
  baseZ: number,
  dist: number,
  clippedLen: number,
  blendLen: number,
  p: Vec2,
  centerPt: Vec2,
  fromLevel: GroundNodeLevel | undefined,
  toLevel: GroundNodeLevel | undefined,
): number {
  if (blendLen <= 1e-4) return baseZ;
  let z = baseZ;
  if (fromLevel && dist < blendLen) {
    const u = Math.max(0, Math.min(1, dist / blendLen));
    const w = 1 - u * u * (3 - 2 * u);
    z += w * (fromLevel.zAt(p) - fromLevel.zAt(centerPt));
  }
  const distEnd = clippedLen - dist;
  if (toLevel && distEnd < blendLen) {
    const u = Math.max(0, Math.min(1, distEnd / blendLen));
    const w = 1 - u * u * (3 - 2 * u);
    z += w * (toLevel.zAt(p) - toLevel.zAt(centerPt));
  }
  return z;
}

/**
 * 地上道路エッジの任意XY座標における表面標高関数（デカール・路面標示用）を構築する
 * @param pts 細分化済み中心線
 * @param cum 累積弧長配列
 * @param centerZs 中心線各点の標高
 * @param fromLevel 始点側交差点標高モデル
 * @param toLevel 終点側交差点標高モデル
 * @returns 位置 → 路面標高
 */
function buildGroundEdgeSurfaceFn(
  pts: Vec2[],
  cum: number[],
  centerZs: number[],
  fromLevel: GroundNodeLevel | undefined,
  toLevel: GroundNodeLevel | undefined,
): (p: Vec2) => number {
  if ((!fromLevel && !toLevel) || pts.length === 0) {
    return (p: Vec2) => projectCenterlineZ(pts, centerZs, p);
  }
  const clippedLen = cum[cum.length - 1] ?? 0;
  const blendLen = Math.min(JUNCTION_Z_BLEND_METERS, clippedLen * 0.5);
  return (p: Vec2): number => {
    const proj = projectCenterlineAt(pts, cum, centerZs, p);
    return applyJunctionCrossTilt(proj.z, proj.dist, clippedLen, blendLen, p, proj.centerPt, fromLevel, toLevel);
  };
}

/**
 * 地上道路エッジの細分化点ごとの横断標高関数を構築する（口元では交差点傾斜平面へ滑らかに接続）
 * @param pts 細分化済み中心線
 * @param cum 累積弧長配列
 * @param centerZs 中心線各点の標高
 * @param fromLevel 始点側交差点標高モデル
 * @param toLevel 終点側交差点標高モデル
 * @returns (p, i) => 標高
 */
function buildGroundEdgeZAt(
  pts: Vec2[],
  cum: number[],
  centerZs: number[],
  fromLevel: GroundNodeLevel | undefined,
  toLevel: GroundNodeLevel | undefined,
): (p: Vec2, i: number) => number {
  if ((!fromLevel && !toLevel) || pts.length === 0) {
    return (_p: Vec2, i: number) => centerZs[i];
  }
  const clippedLen = cum[cum.length - 1] ?? 0;
  const blendLen = Math.min(JUNCTION_Z_BLEND_METERS, clippedLen * 0.5);
  return (p: Vec2, i: number): number =>
    applyJunctionCrossTilt(centerZs[i], cum[i], clippedLen, blendLen, p, pts[i], fromLevel, toLevel);
}

/**
 * 枝の車道・歩道・区画線を口元から口元まで連続帯で生成する
 * @param edge エッジ
 * @param ends 始点・終点ノード
 * @param le レイアウトエッジ
 * @param pts 細分化済み中心線
 * @param cum 累積弧長配列
 * @param centerZs 中心線各点の標高
 * @param terrain 地形
 * @param sinks 出力先
 * @param dashSetback 始点側・終点側で車線破線を口元から後退させる距離
 * @param edgesByNode ノードID → 接続エッジ配列
 * @param groundRoads 地上道路参照一覧
 * @param junctionLevelZ 地上交差点路面標高マップ
 * @param crossingRaises 異種高架交差による嵩上げ交点一覧
 */
function buildEdgeRibbons(
  edge: MapEdge,
  ends: [MapNode, MapNode],
  le: LayoutEdge,
  pts: Vec2[],
  cum: number[],
  centerZs: number[],
  terrain: TerrainRef,
  sinks: Sinks,
  dashSetback: [number, number],
  edgesByNode: Map<string, MapEdge[]>,
  groundRoads: GroundRoadRef[],
  junctionLevelZ: Map<string, GroundNodeLevel>,
  crossingRaises?: ReadonlyArray<ViaductCrossingRaise>,
): void {
  if (polylineLength(pts) < 0.05) return;
  const [a, b] = ends;
  const totalLen = polylineLength(le.centerline) || 1;
  const rampOffsets =
    edge.elevationMode === 'ramp' ? computeRampOffsets(edge, edgesByNode) : ([0, 0] as [number, number]);
  const clippedLen = cum[cum.length - 1] ?? 0;
  /**
   * 中心線インデックス位置の表面標高を返す
   * @param p 座標
   * @param i インデックス
   * @returns 標高
   */
  const zAtSurface = (p: Vec2, i: number): number => {
    const t = edgeParamAt(edge, le, cum[i], totalLen, clippedLen);
    return edgeSurfaceZ(edge, terrain, p, a.z + (b.z - a.z) * t, t, rampOffsets, crossingRaises);
  };
  const fromLevel = edge.elevationMode === 'ground' && terrain.surface ? junctionLevelZ.get(edge.from) : undefined;
  const toLevel = edge.elevationMode === 'ground' && terrain.surface ? junctionLevelZ.get(edge.to) : undefined;
  const zAt = edge.elevationMode === 'ground' ? buildGroundEdgeZAt(pts, cum, centerZs, fromLevel, toLevel) : zAtSurface;
  /**
   * 任意座標に最も近い中心線標高を返す
   * @param p 座標
   * @returns 標高
   */
  const nearestZ = (p: Vec2): number => projectCenterlineZ(pts, centerZs, p);

  if (edge.kind === 'rail') {
    buildRailEdgeRibbons(edge, ends, pts, cum, centerZs, zAtSurface, terrain, groundRoads, sinks);
    return;
  }

  // 地上道路も中心線標高を基準に横断面を水平化し、ねじれを防ぐ
  const h = ROAD_WIDTH_METERS[edge.roadProfile] * 0.5;
  sinks.road.ribbon(pts, -h, h, ROAD_SURFACE_OFFSET, zAt);
  emitRoadSidewalksOrStructures(
    edge,
    h,
    pts,
    centerZs,
    zAt,
    (p) => groundZ(terrain, p[0], p[1], a.z),
    terrain,
    groundRoads,
    sinks,
  );

  const edgeLine = edgeLineOffset(edge.roadProfile);
  sinks.lines.ribbon(pts, edgeLine - 0.09, edgeLine + 0.09, LINE_SURFACE_OFFSET, zAt);
  sinks.lines.ribbon(pts, -edgeLine - 0.09, -edgeLine + 0.09, LINE_SURFACE_OFFSET, zAt);
  if (MEDIAN_PROFILES.has(edge.roadProfile)) {
    sinks.lines.ribbon(pts, 0.45, 0.65, LINE_SURFACE_OFFSET, zAt);
    sinks.lines.ribbon(pts, -0.65, -0.45, LINE_SURFACE_OFFSET, zAt);
  }
  // 横断歩道のある端では、車線破線が縞の下から覗かないよう横断歩道の先から始める
  const len = cum[cum.length - 1];
  emitLaneAndCenterMarkings(edge, pts, len, dashSetback, nearestZ, undefined, sinks);
}

/**
 * 1 本の線（オフセット位置）に対して停止線手前 3m の実線と以降の破線を出力する
 * @param sinks 出力先シンク
 * @param solidSegments 停止線手前実線区間列
 * @param dashPts 破線区間ポリライン
 * @param offset 中心線からの横オフセット (m)
 * @param halfWidth 線幅の半分 (m)
 * @param nearestZ 最近傍標高取得関数
 * @param drape 地形表面
 */
function emitSolidAndDashedLine(
  sinks: Sinks,
  solidSegments: Vec2[][],
  dashPts: Vec2[] | null,
  offset: number,
  halfWidth: number,
  nearestZ: (p: Vec2) => number,
  drape: TerrainSurface | undefined,
): void {
  for (const seg of solidSegments) {
    sinks.lines.ribbon(seg, offset - halfWidth, offset + halfWidth, LINE_SURFACE_OFFSET, nearestZ, drape);
  }
  if (dashPts) addDashedLine(sinks.lines, dashPts, offset, halfWidth, nearestZ, drape);
}

/**
 * 道路の中央線と車線境界線（停止線〜横断歩道間は非描画、停止線手前 3m は実線、4 車線中央線は実線）を出力する
 * @param edge 道路エッジ
 * @param pts 細分化済み中心線
 * @param len 中心線全長 (m)
 * @param dashSetback 始点・終点のセットバック距離 (m)
 * @param nearestZ 最近傍標高取得関数
 * @param drape 地形ドレープ関数
 * @param sinks 出力先シンク
 */
function emitLaneAndCenterMarkings(
  edge: MapEdge,
  pts: Vec2[],
  len: number,
  dashSetback: [number, number],
  nearestZ: (p: Vec2) => number,
  drape: TerrainSurface | undefined,
  sinks: Sinks,
): void {
  if (edge.roadProfile === 'R1_1L') return;
  if (len - dashSetback[0] - dashSetback[1] < 1) return;
  const laneOffsets = laneDashOffsets(edge.roadProfile);
  const solidSegments = buildApproachSolidSegments(pts, len, dashSetback);
  const dashTrim0 = dashSetback[0] > 0 ? dashSetback[0] + SOLID_APPROACH_METERS : 0;
  const dashTrim1 = dashSetback[1] > 0 ? dashSetback[1] + SOLID_APPROACH_METERS : 0;
  const dashPts = len - dashTrim0 - dashTrim1 >= 1 ? trimPolyline(pts, dashTrim0, dashTrim1) : null;

  if (!MEDIAN_PROFILES.has(edge.roadProfile)) {
    if (laneOffsets.length === 1) {
      const centerPts = trimPolyline(pts, dashSetback[0], dashSetback[1]);
      sinks.lines.ribbon(centerPts, -0.1, 0.1, LINE_SURFACE_OFFSET, nearestZ, drape);
    } else {
      emitSolidAndDashedLine(sinks, solidSegments, dashPts, 0, 0.1, nearestZ, drape);
    }
  }
  // 車線破線は車線の境界に引く（npc_vehicle_ai_spec.md §7.1。6 車線は片側 2 本）
  for (const d of laneOffsets) {
    emitSolidAndDashedLine(sinks, solidSegments, dashPts, d, 0.08, nearestZ, drape);
    emitSolidAndDashedLine(sinks, solidSegments, dashPts, -d, 0.08, nearestZ, drape);
  }
}

/**
 * 停止線手前 3m の実線区間ポリライン列を切り出す
 * @param pts 中心線ポリライン
 * @param len 全長 (m)
 * @param dashSetback 始点・終点のセットバック距離 (m)
 * @returns 実線区間のポリライン配列
 */
function buildApproachSolidSegments(pts: Vec2[], len: number, dashSetback: [number, number]): Vec2[][] {
  const segs: Vec2[][] = [];
  if (dashSetback[0] > 0) {
    const e0 = Math.min(len - dashSetback[1], dashSetback[0] + SOLID_APPROACH_METERS);
    if (e0 - dashSetback[0] >= 0.5) segs.push(trimPolyline(pts, dashSetback[0], len - e0));
  }
  if (dashSetback[1] > 0) {
    const s1 = Math.max(dashSetback[0] + SOLID_APPROACH_METERS, len - dashSetback[1] - SOLID_APPROACH_METERS);
    const e1 = len - dashSetback[1];
    if (e1 - s1 >= 0.5) segs.push(trimPolyline(pts, s1, dashSetback[1]));
  }
  return segs;
}

/**
 * 路面標示の計画に渡す端の情報（visual_update_daytime_tokyo_spec §4.2）
 * @param ln 端のレイアウトノード
 * @param node 端のノード
 * @param setback 口元から停止線までの距離（横断歩道・停止線が無い端は 0）
 * @param edgeMap エッジ辞書
 * @returns 端の情報
 */
function edgeEndContext(
  ln: LayoutNode | undefined,
  node: MapNode,
  setback: number,
  edgeMap: Map<string, MapEdge>,
): EdgeEndContext {
  return {
    hasStopLine: setback > 0,
    stopLineFromMouth: setback,
    crosswalkFromMouth: CROSSWALK_FROM_MOUTH,
    signalized: ln ? isSignalizedJunction(node, ln, edgeMap) : false,
    isJunction: ln?.kind === 'junction',
  };
}

/**
 * 地上の道路エッジに、東京らしい路面標示・色付き層・中央分離帯の植栽を出す（visual_update_daytime_tokyo_spec §4）
 * @param edge エッジ
 * @param pts 細分化済み中心線
 * @param centerZs 中心線各点の標高
 * @param ends 始点側・終点側の端の情報
 * @param out 出力先
 */
function buildEdgeMarkings(
  edge: MapEdge,
  pts: Vec2[],
  centerZs: number[],
  ends: [EdgeEndContext, EdgeEndContext],
  out: EdgeMarkingMeshes,
): void {
  if (edge.kind === 'rail' || edge.elevationMode !== 'ground') return;
  const length = polylineLength(pts);
  if (length < 1) return;
  const sidewalkWidths: [number, number] = [
    SIDEWALK_WIDTH_METERS[edge.sidewalkLeft],
    SIDEWALK_WIDTH_METERS[edge.sidewalkRight],
  ];
  const plan = planEdgeMarkings({
    edgeId: edge.id,
    profile: edge.roadProfile,
    length,
    onewayDirection: edge.onewayDirection,
    medianStyle: edge.medianStyle,
    ground: true,
    sidewalkWidths,
    ends,
  });
  const busStopSlots = planEdgeBusStopSlots(
    edge.id,
    edge.roadProfile,
    length,
    true,
    edge.onewayDirection,
    sidewalkWidths,
    pts,
  );
  if (busStopSlots.length > 0) {
    // 信号アリのひし形標示とバス停が重複する場合はバス停を優先してひし形を除外する
    plan.shapes = plan.shapes.filter((s) => !overlapsBusStopDiamond(s, busStopSlots));
    for (const slot of busStopSlots) {
      plan.shapes.push(busStopMarkingShape(slot));
      plan.strips.push(...busStopCurbStrips(slot));
    }
  }
  emitEdgeMarkings(plan, pts, (p) => projectCenterlineZ(pts, centerZs, p), undefined, out);
}

/**
 * 端の車線破線を口元からどれだけ後退させるか（横断歩道を置く端のみ）
 * @param ln 端のレイアウトノード
 * @param node 端のノード
 * @param edgesByNode ノードID → 接続エッジ配列
 * @returns 後退量（m）
 */
function dashSetbackAt(ln: LayoutNode | undefined, node: MapNode, edgesByNode: Map<string, MapEdge[]>): number {
  if (!ln || node.override === 'no_crosswalk') return 0;
  if (isElevatedJunction(edgesByNode.get(node.id) ?? [])) return 0;
  return ln.kind === 'junction' || ln.kind === 'pedestrian_crossing' ? DASH_SETBACK_FROM_MOUTH : 0;
}

/**
 * 交差点の車道多角形を三角形分割して出力する（fanCenter 指定時は中心から扇形分割）
 * @param poly 車道多角形
 * @param jz 位置 → 路面標高
 * @param roadSink 車道メッシュ出力先
 * @param fanCenter 扇形分割の中心座標
 */
function emitJunctionCarriageway(
  poly: Vec2[],
  jz: (p: Vec2) => number,
  roadSink: TriangleSink,
  fanCenter?: Vec2,
): void {
  if (fanCenter && poly.length >= 3) {
    const zc = jz(fanCenter) + ROAD_SURFACE_OFFSET;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      roadSink.tri(fanCenter, a, b, [zc, jz(a) + ROAD_SURFACE_OFFSET, jz(b) + ROAD_SURFACE_OFFSET]);
    }
    return;
  }
  for (const [i0, i1, i2] of triangulate(poly)) {
    const z: [number, number, number] = [poly[i0], poly[i1], poly[i2]].map((p) => jz(p) + ROAD_SURFACE_OFFSET) as [
      number,
      number,
      number,
    ];
    roadSink.tri(poly[i0], poly[i1], poly[i2], z);
  }
}

/**
 * 交差点の車道舗装（三角形分割）と隅の歩道（高架時は壁高欄）を生成する
 * @param ln レイアウトノード
 * @param jz 位置 → 交差点の路面標高
 * @param sinks 出力先
 * @param viaductMode 高架レベルの交差点か
 * @param fanCenter 扇形分割の中心座標（指定時は外周頂点と中心で三角形分割する）
 */
function buildJunctionSurfaces(
  ln: LayoutNode,
  jz: (p: Vec2) => number,
  sinks: Sinks,
  viaductMode = false,
  fanCenter?: Vec2,
): void {
  emitJunctionCarriageway(ln.carriageway, jz, sinks.road, fanCenter);
  if (viaductMode) {
    for (const corner of ln.sidewalkCorners) {
      emitViaductCornerBarrier(corner.inner, jz, sinks.viaductVerts, sinks.viaductBarriers);
    }
    return;
  }
  for (const corner of ln.sidewalkCorners) {
    for (let k = 0; k < corner.inner.length - 1; k++) {
      const [i0, i1, o0, o1] = [corner.inner[k], corner.inner[k + 1], corner.outer[k], corner.outer[k + 1]];
      const [zi0, zi1, zo0, zo1] = [i0, i1, o0, o1].map((p) => jz(p) + SIDEWALK_SURFACE_OFFSET);
      sinks.sidewalk.tri(i0, o0, i1, [zi0, zo0, zi1]);
      sinks.sidewalk.tri(o0, o1, i1, [zo0, zo1, zi1]);
    }
  }
}

/**
 * 2 枝の向きの差（0〜π）
 * @param a 枝 A
 * @param b 枝 B
 * @returns 差（rad）
 */
function armAngleDiff(a: LayoutArm, b: LayoutArm): number {
  const d = Math.abs(a.angle - b.angle) % (Math.PI * 2);
  return d > Math.PI ? Math.PI * 2 - d : d;
}

/**
 * 枝上でノードから弧長 d の位置・向き・+n 法線
 * @param arm 枝
 * @param d ノードからの弧長
 * @returns 位置・角度・法線
 */
function alongArm(arm: LayoutArm, d: number): { p: Vec2; angle: number; n: Vec2 } {
  const at = pointAtDistance(arm.outward, d);
  return { p: at.point, angle: Math.atan2(at.tangent[1], at.tangent[0]), n: [-at.tangent[1], at.tangent[0]] };
}

/**
 * 停止線デカール（枝上 d、+n 側 = 左側通行の進入車線の側へ 0.48h）
 * @param arm 枝
 * @param d ノードからの弧長
 * @param jz 位置 → 路面標高
 * @returns デカール
 */
/**
 * 停止線デカール 1 本を生成する（1車線道路の入り口側は null、出口側は道路中央に配置）
 * @param arm 枝
 * @param d ノードからの弧長
 * @param nodeId 交差点ノード ID
 * @param edge 対象エッジ
 * @param jz 位置 → 路面標高
 * @returns デカール（不要時は null）
 */
function stopLineAt(
  arm: LayoutArm,
  d: number,
  nodeId: string,
  edge: MapEdge | undefined,
  jz: (p: Vec2) => number,
): Decal | null {
  const at = alongArm(arm, d);
  if (edge?.roadProfile === 'R1_1L') {
    const dirFrom = edge.onewayDirection === 'backward' ? edge.to : edge.from;
    // 1車線道路の入り口側（交差点からの流出側）は停止線を描画しない
    if (dirFrom === nodeId) return null;
    // 1車線道路の出口側（交差点への流入側）は道路真ん中に停止線を描画する
    return { kind: 'stop_line', x: at.p[0], y: at.p[1], z: jz(at.p), angle: at.angle, width: arm.halfWidth * 1.5 };
  }
  const off = arm.halfWidth * 0.48;
  // 左側通行: ノードへ進入する車線は枝の +n 側（npc_vehicle_ai_spec.md §7.2）
  const p: Vec2 = [at.p[0] + at.n[0] * off, at.p[1] + at.n[1] * off];
  return { kind: 'stop_line', x: p[0], y: p[1], z: jz(p), angle: at.angle, width: arm.halfWidth * 0.85 };
}

/** 枝の中心線標高参照情報 */
type EdgeCenterlineEntry = { pts: Vec2[]; centerZs: number[]; surfaceAt?: (p: Vec2) => number };

/**
 * 枝上の座標の路面標高を取得する（中心線標高情報があれば水平化済み高さ、無ければ jz を返す）
 * @param edgeId エッジ ID
 * @param edgeCenterlines エッジ中心線標高マップ
 * @param jz フォールバック標高関数
 * @returns 位置 → 路面標高
 */
function armSurfaceZ(
  edgeId: string,
  edgeCenterlines: Map<string, EdgeCenterlineEntry>,
  jz: (p: Vec2) => number,
): (p: Vec2) => number {
  const entry = edgeCenterlines.get(edgeId);
  if (!entry) return jz;
  return entry.surfaceAt ?? ((p: Vec2) => projectCenterlineZ(entry.pts, entry.centerZs, p));
}

/** デカール配置と頂点標高関数のペア */
type DecalWithSurface = { decal: Decal; surfaceAt?: (p: Vec2) => number };

/**
 * 一直線の地上横断歩道ノード上で、座標 p を中心線軸へ射影した横断面最大標高を返す
 * @param ln レイアウトノード
 * @param node ノード
 * @param armEdges 接続エッジ配列
 * @param terrain 地形参照
 * @param p 対象座標
 * @returns 横断面水平標高
 */
function straightCrossingZ(ln: LayoutNode, node: MapNode, armEdges: MapEdge[], terrain: TerrainRef, p: Vec2): number {
  const a0 = ln.arms[0];
  const dirX = Math.cos(a0.angle);
  const dirY = Math.sin(a0.angle);
  const s = (p[0] - node.x) * dirX + (p[1] - node.y) * dirY;
  const cx = node.x + dirX * s;
  const cy = node.y + dirY * s;
  const nx = -dirY;
  const ny = dirX;
  const halfSpan = Math.max(
    a0.halfWidth + Math.max(a0.sidewalkPlus, a0.sidewalkMinus),
    ...armEdges.map(
      (e) =>
        ROAD_WIDTH_METERS[e.roadProfile] * 0.5 +
        Math.max(SIDEWALK_WIDTH_METERS[e.sidewalkLeft], SIDEWALK_WIDTH_METERS[e.sidewalkRight]),
    ),
  );
  let maxZ = terrainHeightMax(terrain, [cx, cy], node.z);
  for (const off of [-halfSpan, -halfSpan * 0.5, halfSpan * 0.5, halfSpan]) {
    maxZ = Math.max(maxZ, terrainHeightMax(terrain, [cx + nx * off, cy + ny * off], node.z));
  }
  return maxZ;
}

/**
 * 横断歩道・停止線を口元基準で配置する（§5）
 * @param ln レイアウトノード
 * @param node ノード
 * @param layoutEdges レイアウトエッジ
 * @param edgeMap エッジ辞書
 * @param jz 位置 → 交差点路面標高
 * @param edgeCenterlines エッジ中心線標高マップ
 * @returns デカールと標高関数の組配列
 */
function junctionDecals(
  ln: LayoutNode,
  node: MapNode,
  layoutEdges: Map<string, LayoutEdge>,
  edgeMap: Map<string, MapEdge>,
  jz: (p: Vec2) => number,
  edgeCenterlines: Map<string, EdgeCenterlineEntry>,
): DecalWithSurface[] {
  if (
    ln.kind === 'dead_end' ||
    ln.kind === 'waypoint' ||
    ln.kind === 'none' ||
    node.override === 'no_crosswalk' ||
    node.override === 'none'
  )
    return [];
  const roomy = ln.arms.filter((arm) => polylineLength(layoutEdges.get(arm.edgeId)?.base ?? []) >= MIN_MARKED_LENGTH);
  const straight =
    ln.kind === 'pedestrian_crossing' && armAngleDiff(ln.arms[0], ln.arms[1]) >= Math.PI - STRAIGHT_TOLERANCE;
  if (straight) {
    // 単路の歩行者横断はノード中心に 1 本、停止線は対象枝のみ
    if (roomy.length < ln.arms.length) return [];
    const maxH = Math.max(...ln.arms.map((a) => a.halfWidth));
    const center: Vec2 = [node.x, node.y];
    const centerZ = jz(center);
    const stops: DecalWithSurface[] = [];
    for (const arm of ln.arms) {
      const armZ = armSurfaceZ(arm.edgeId, edgeCenterlines, jz);
      const stop = stopLineAt(arm, STOP_LINE_FROM_CROSSWALK, node.id, edgeMap.get(arm.edgeId), armZ);
      if (stop) stops.push({ decal: stop, surfaceAt: armZ });
    }
    /**
     * 単路横断歩道上の各頂点標高（中心高さ以上を保ち埋没を防ぐ）
     * @param p 頂点座標
     * @returns 標高
     */
    const straightCrosswalkZ = (p: Vec2): number => Math.max(jz(p), centerZ);
    return [
      {
        decal: { kind: 'crosswalk', x: node.x, y: node.y, z: centerZ, angle: ln.arms[0].angle, width: maxH * 1.9 },
        surfaceAt: straightCrosswalkZ,
      },
      ...stops,
    ];
  }
  return roomy.flatMap((arm) => {
    const armZ = armSurfaceZ(arm.edgeId, edgeCenterlines, jz);
    const out: DecalWithSurface[] = [];
    // 取付道路の枝は口元から上り始めるため、横断歩道を置くと宙に浮いた歩道橋に見える（§5）
    if (edgeMap.get(arm.edgeId)?.elevationMode !== 'ramp') {
      const cw = alongArm(arm, arm.trim + CROSSWALK_FROM_MOUTH);
      out.push({
        decal: {
          kind: 'crosswalk',
          x: cw.p[0],
          y: cw.p[1],
          z: armZ(cw.p),
          angle: cw.angle,
          width: arm.halfWidth * 1.9,
        },
        surfaceAt: armZ,
      });
    }
    const stop = stopLineAt(
      arm,
      arm.trim + CROSSWALK_FROM_MOUTH + STOP_LINE_FROM_CROSSWALK,
      node.id,
      edgeMap.get(arm.edgeId),
      armZ,
    );
    if (stop) out.push({ decal: stop, surfaceAt: armZ });
    return out;
  });
}

/**
 * 交差点隅歩道の外縁と地形のギャップを擁壁で埋める
 * @param ln レイアウトノード
 * @param surface 地形表面
 * @param level 交差点路面標高モデル
 * @param sinks 出力先
 */
function emitJunctionCornerGapWalls(
  ln: LayoutNode,
  surface: TerrainSurface,
  level: GroundNodeLevel,
  sinks: Sinks,
): void {
  for (const corner of ln.sidewalkCorners) {
    for (let k = 0; k < corner.outer.length - 1; k++) {
      const p0 = corner.outer[k];
      const p1 = corner.outer[k + 1];
      emitGapWallSegment(
        sinks.retainingWalls,
        surface,
        p0,
        p1,
        level.zAt(p0) + SIDEWALK_SURFACE_OFFSET,
        level.zAt(p1) + SIDEWALK_SURFACE_OFFSET,
      );
    }
  }
}

/**
 * スクランブル交差点の対角線横断歩道デカールを先頭へ追加する
 * @param ln レイアウトノード
 * @param node ノード
 * @param centerZ 交差点中心の標高
 * @param decals デカール配列
 */
function prependScrambleDecals(ln: LayoutNode, node: MapNode, centerZ: number, decals: Decal[]): void {
  const baseAngle = ln.arms[0]?.angle ?? 0;
  const maxMouthDist = ln.arms.reduce((m, a) => Math.max(m, Math.hypot(a.mouth[0] - node.x, a.mouth[1] - node.y)), 8);
  const diagWidth = Math.max(6, maxMouthDist * 1.35);
  decals.unshift(
    { kind: 'scramble_crosswalk', x: node.x, y: node.y, z: centerZ, angle: baseAngle + Math.PI / 4, width: diagWidth },
    { kind: 'scramble_crosswalk', x: node.x, y: node.y, z: centerZ, angle: baseAngle - Math.PI / 4, width: diagWidth },
  );
}

/**
 * 交差点ノードの路面標高関数を構築する
 * @param ln レイアウトノード
 * @param node ノード
 * @param armEdges 接続エッジ配列
 * @param terrain 地形参照
 * @param level 路面標高モデル（存在する場合）
 * @param isElevated 高架・指定高さ交差点か
 * @returns 位置 → 路面標高
 */
function createJunctionZFn(
  ln: LayoutNode,
  node: MapNode,
  armEdges: MapEdge[],
  terrain: TerrainRef,
  level: GroundNodeLevel | undefined,
  isElevated: boolean,
): (p: Vec2) => number {
  if (!isElevated && level !== undefined) return level.zAt;
  const isStraightGround =
    !isElevated &&
    ln.kind === 'pedestrian_crossing' &&
    ln.arms.length === 2 &&
    armAngleDiff(ln.arms[0], ln.arms[1]) >= Math.PI - STRAIGHT_TOLERANCE &&
    Boolean(terrain.surface);
  if (isStraightGround) return (p) => straightCrossingZ(ln, node, armEdges, terrain, p);
  return (p) => junctionSurfaceZ(armEdges, terrain, p, node.z);
}

/**
 * 交差点ノードのデカール一覧を構築してメッシュへ出力する
 * @param ln レイアウトノード
 * @param node ノード
 * @param layoutEdges レイアウトエッジ
 * @param edgeMap エッジ辞書
 * @param jz 位置 → 交差点路面標高
 * @param edgeCenterlines エッジ中心線標高マップ
 * @param isElevated 高架・指定高さ交差点か
 * @param isViaduct 高架交差点か
 * @param outDecalsMesh デカールメッシュ出力先
 * @returns デカール配置一覧
 */
function emitNodeDecals(
  ln: LayoutNode,
  node: MapNode,
  layoutEdges: Map<string, LayoutEdge>,
  edgeMap: Map<string, MapEdge>,
  jz: (p: Vec2) => number,
  edgeCenterlines: Map<string, EdgeCenterlineEntry>,
  isElevated: boolean,
  isViaduct: boolean,
  outDecalsMesh: number[],
): Decal[] {
  const decalEntries = isViaduct ? [] : junctionDecals(ln, node, layoutEdges, edgeMap, jz, edgeCenterlines);
  const decals = decalEntries.map((e) => e.decal);
  if (node.override === 'scramble' && !isElevated) {
    const before = decals.length;
    prependScrambleDecals(ln, node, jz([node.x, node.y]), decals);
    for (let k = 0; k < decals.length - before; k++) decalEntries.unshift({ decal: decals[k], surfaceAt: jz });
  }
  for (const entry of decalEntries) {
    emitDecalMesh([entry.decal], outDecalsMesh, undefined, entry.surfaceAt);
  }
  return decals;
}

/**
 * 鉄道のみ接続するノード（接続・分岐点）の隣接アーム間で道床・高架床版・壁高欄の隙間を埋める。
 * @param ln レイアウトノード
 * @param node 対象ノード
 * @param armEdges 接続する鉄道エッジ一覧
 * @param edgeMap エッジ ID → エッジ
 * @param terrain 地形参照
 * @param sinks メッシュ出力先
 */
function emitRailNodeJoint(
  ln: LayoutNode,
  node: MapNode,
  armEdges: MapEdge[],
  edgeMap: Map<string, MapEdge>,
  terrain: TerrainRef,
  sinks: Sinks,
): void {
  const n = ln.arms.length;
  if (n < 2) return;
  const center: Vec2 = [node.x, node.y];
  const isViaductJunc = isElevatedJunction(armEdges);
  const z = junctionSurfaceZ(armEdges, terrain, center, node.z);
  /** @returns 接続ノードの路面標高 */
  const zAt = (): number => z;

  for (let i = 0; i < n; i++) {
    emitRailArmGapCap(ln.arms[i], ln.arms[(i + 1) % n], center, z, isViaductJunc, zAt, edgeMap, sinks);
  }
}

/**
 * 隣接する 2 本の鉄道アーム端部の隙間を埋める道床三角形・高架床版底面・壁高欄を出力する。
 * @param a アーム A
 * @param b アーム B（反時計回り側）
 * @param center ノード中心座標
 * @param z 路面標高
 * @param isViaductJunc 高架ノードか否か
 * @param zAt 標高関数
 * @param edgeMap エッジ辞書
 * @param sinks メッシュ出力先
 */
function emitRailArmGapCap(
  a: LayoutNode['arms'][number],
  b: LayoutNode['arms'][number],
  center: Vec2,
  z: number,
  isViaductJunc: boolean,
  zAt: () => number,
  edgeMap: Map<string, MapEdge>,
  sinks: Sinks,
): void {
  const edgeA = edgeMap.get(a.edgeId);
  const edgeB = edgeMap.get(b.edgeId);
  if (!edgeA || !edgeB) return;
  const hwA = computeRailBallastHalfWidth(edgeA.roadProfile);
  const hwB = computeRailBallastHalfWidth(edgeB.roadProfile);
  const pA: Vec2 = [center[0] - a.dir[1] * hwA, center[1] + a.dir[0] * hwA];
  const pB: Vec2 = [center[0] + b.dir[1] * hwB, center[1] - b.dir[0] * hwB];
  if (Math.hypot(pB[0] - pA[0], pB[1] - pA[1]) < 0.05) return;

  const surfaceZ = z + ROAD_SURFACE_OFFSET;
  sinks.road.tri(center, pA, pB, [surfaceZ, surfaceZ, surfaceZ]);
  if (!isViaductJunc) return;

  const botZ = z - VIADUCT_DECK_THICKNESS;
  sinks.viaductVerts.push(center[0], botZ, center[1], pB[0], botZ, pB[1], pA[0], botZ, pA[1]);
  emitViaductCornerBarrier([pA, pB], zAt, sinks.viaductVerts, sinks.viaductBarriers);
}

/**
 * ノード 1 つ分の交差点舗装・隅の歩道・デカールを生成する
 * @param ln レイアウトノード
 * @param node ノード
 * @param edgeMap エッジ ID → エッジ
 * @param layoutEdges レイアウトエッジ
 * @param terrain 地形
 * @param junctionLevelZ 地上交差点路面標高マップ
 * @param edgeCenterlines エッジ中心線標高マップ
 * @param sinks メッシュ出力先
 * @returns 交差点コア・デカール
 */
function buildNodeOutputs(
  ln: LayoutNode,
  node: MapNode,
  edgeMap: Map<string, MapEdge>,
  layoutEdges: Map<string, LayoutEdge>,
  terrain: TerrainRef,
  junctionLevelZ: Map<string, GroundNodeLevel>,
  edgeCenterlines: Map<string, EdgeCenterlineEntry>,
  sinks: Sinks,
): { core: ProceduralRoadMeshData['intersectionCores'][number] | null; decals: Decal[] } {
  const armEdges = ln.arms.map((arm) => edgeMap.get(arm.edgeId)).filter((e): e is MapEdge => !!e);
  if (armEdges.length > 0 && armEdges.every((e) => e.kind === 'rail')) {
    emitRailNodeJoint(ln, node, armEdges, edgeMap, terrain, sinks);
    return { core: null, decals: [] };
  }
  const level = junctionLevelZ.get(node.id);
  const isViaductJunc = isElevatedJunction(armEdges);
  const isElevated = isViaductJunc || (armEdges.length > 0 && armEdges.every((e) => e.elevationMode === 'custom'));
  const jz = createJunctionZFn(ln, node, armEdges, terrain, level, isElevated);
  let core: ProceduralRoadMeshData['intersectionCores'][number] | null = null;
  if (ln.carriageway.length >= 3) {
    core = { nodeId: node.id, polygon: ln.carriageway };
    const fanCenter: Vec2 | undefined = !isElevated && level === undefined ? [node.x, node.y] : undefined;
    buildJunctionSurfaces(ln, jz, sinks, isViaductJunc, fanCenter);
    if (!isElevated && terrain.surface && level !== undefined) {
      emitJunctionCornerGapWalls(ln, terrain.surface, level, sinks);
    }
  }
  const decals = emitNodeDecals(
    ln,
    node,
    layoutEdges,
    edgeMap,
    jz,
    edgeCenterlines,
    isElevated,
    isViaductJunc,
    sinks.decals.data,
  );
  return { core, decals };
}

/**
 * 地形表面が渡されなかったときに、地形セルとこのグラフの地上道路の道路帯から地形表面を作る
 * @param nodes ノード
 * @param edges エッジ
 * @param layout 道路レイアウト
 * @param terrainCells 地形セル
 * @param chunksX 地形の横チャンク数
 * @returns 地形表面（地形セルが無ければ undefined = 平坦・ノード標高補間）
 */
function ownSurface(
  nodes: MapNode[],
  edges: MapEdge[],
  layout: ReturnType<typeof resolveRoadLayout>,
  terrainCells?: TerrainCell[],
  chunksX?: number,
): TerrainSurface | undefined {
  if (!terrainCells || terrainCells.length === 0 || !chunksX) return undefined;
  return buildTerrainSurface({ cells: terrainCells, chunksX, corridors: collectGroundCorridors(nodes, edges, layout) });
}

/**
 * ノードIDごとの接続エッジ辞書を構築する
 * @param edges 全エッジ
 * @returns ノードID → 接続エッジ配列
 */
function groupEdgesByNode(edges: MapEdge[]): Map<string, MapEdge[]> {
  const map = new Map<string, MapEdge[]>();
  for (const e of edges) {
    const f = map.get(e.from) ?? [];
    f.push(e);
    map.set(e.from, f);
    const t = map.get(e.to) ?? [];
    t.push(e);
    map.set(e.to, t);
  }
  return map;
}

/**
 * 橋脚判定用の地上道路参照配列を収集する
 * @param layout 道路レイアウト
 * @param edgeMap エッジ辞書
 * @returns 地上道路参照配列
 */
function collectGroundRoadRefs(
  layout: ReturnType<typeof resolveRoadLayout>,
  edgeMap: Map<string, MapEdge>,
): GroundRoadRef[] {
  const out: GroundRoadRef[] = [];
  for (const [edgeId, le] of layout.edges) {
    const e = edgeMap.get(edgeId);
    if (!e || e.kind !== 'road' || e.elevationMode !== 'ground') continue;
    out.push({
      pts: le.centerline,
      halfWidth: ROAD_WIDTH_METERS[e.roadProfile] * 0.5,
      hasMedian: MEDIAN_PROFILES.has(e.roadProfile),
      sidewalkWidth: Math.max(SIDEWALK_WIDTH_METERS[e.sidewalkLeft], SIDEWALK_WIDTH_METERS[e.sidewalkRight]),
    });
  }
  return out;
}

/**
 * 1本の道路エッジに対する細分化中心線・標高・表面標高関数を構築する
 * @param edge エッジ
 * @param ends 始点・終点ノード
 * @param le レイアウトエッジ
 * @param terrain 地形参照
 * @param edgesByNode ノードID → 接続エッジ配列
 * @param junctionLevelZ 地上交差点路面標高マップ
 * @param crossingRaises 異種高架交差嵩上げ一覧
 * @returns 細分化済み中心線・累積弧長・中心線標高・表面標高関数
 */
function buildEdgeCenterlineEntry(
  edge: MapEdge,
  ends: [MapNode, MapNode],
  le: LayoutEdge,
  terrain: TerrainRef,
  edgesByNode: Map<string, MapEdge[]>,
  junctionLevelZ: Map<string, GroundNodeLevel>,
  crossingRaises?: ReadonlyArray<ViaductCrossingRaise>,
): { pts: Vec2[]; cum: number[]; centerZs: number[]; surfaceAt?: (p: Vec2) => number } {
  const isGroundWithSurface = edge.elevationMode === 'ground' && Boolean(terrain.surface);
  const pts = densifyPolyline(le.base, TERRAIN_FOLLOW_STEP);
  const cum = cumulativeLengths(pts);
  const centerZs = computeEdgeCenterlineZs(
    edge,
    ends,
    le,
    pts,
    cum,
    terrain,
    edgesByNode,
    junctionLevelZ,
    crossingRaises,
  );
  const fromLevel = isGroundWithSurface ? junctionLevelZ.get(edge.from) : undefined;
  const toLevel = isGroundWithSurface ? junctionLevelZ.get(edge.to) : undefined;
  const surfaceAt =
    edge.elevationMode === 'ground' ? buildGroundEdgeSurfaceFn(pts, cum, centerZs, fromLevel, toLevel) : undefined;
  return { pts, cum, centerZs, surfaceAt };
}

/**
 * ベクター道路グラフから 4 レイヤープロシージャル道路メッシュと交差点コアを生成する
 * （road_geometry_and_junction_spec.md）
 * @param nodes 交差点ノード配列
 * @param edges 道路エッジ配列
 * @param terrainCells 地形セル（省略時は平坦＝ノード標高補間）
 * @param chunksX 地形の横チャンク数
 * @param surface 地形表面（省略時は terrainCells と、このグラフの地上道路の道路帯から構築する）
 * @returns 4レイヤーメッシュ・デカール・プロップ・交差点コア・警告一覧
 */
export function buildRoadNetworkGeometry(
  nodes: MapNode[],
  edges: MapEdge[],
  terrainCells?: TerrainCell[],
  chunksX?: number,
  surface?: TerrainSurface,
): ProceduralRoadMeshData {
  const nodeMap = new Map<string, MapNode>(nodes.map((n) => [n.id, n]));
  const edgeMap = new Map<string, MapEdge>(edges.map((e) => [e.id, e]));
  const layout = resolveRoadLayout(nodes, edges);
  const terrain: TerrainRef = {
    cells: terrainCells,
    chunksX,
    surface: surface ?? ownSurface(nodes, edges, layout, terrainCells, chunksX),
  };
  const warnings: ProceduralRoadMeshData['warnings'] = [
    ...layout.warnings,
    ...cliffRampWarnings(terrain.surface, nodes, edges),
  ];
  const sinks: Sinks = {
    road: new TriangleSink(),
    sidewalk: new TriangleSink(),
    lines: new TriangleSink(),
    decals: new TriangleSink(),
    markings: { white: [], tintVertices: [], tintColors: [], planterVertices: [], planterColors: [] },
    railSleepers: new TriangleSink(),
    railTracks: new TriangleSink(),
    viaductVerts: [],
    viaductBarriers: [],
    viaductPillars: [],
    viaductDecks: [],
    retainingWalls: [],
  };
  const edgesByNode = groupEdgesByNode(edges);
  const groundRoads = collectGroundRoadRefs(layout, edgeMap);
  const crossingRaises = computeViaductCrossingRaises(nodes, edges);
  const junctionLevelZ = buildGroundNodeLevelMap(layout, nodeMap, edgeMap, terrain);
  const edgeCenterlines = new Map<string, EdgeCenterlineEntry>();
  const decals: Decal[] = [];
  const intersectionCores: ProceduralRoadMeshData['intersectionCores'] = [];

  for (const [edgeId, le] of layout.edges) {
    const edge = edgeMap.get(edgeId);
    const a = edge && nodeMap.get(edge.from);
    const b = edge && nodeMap.get(edge.to);
    if (!edge || !a || !b) continue;
    pushEdgeWarnings(edge, a, b, warnings);
    const setback: [number, number] = [
      dashSetbackAt(layout.nodes.get(edge.from), a, edgesByNode),
      dashSetbackAt(layout.nodes.get(edge.to), b, edgesByNode),
    ];
    const entry = buildEdgeCenterlineEntry(
      edge,
      [a, b],
      le,
      terrain,
      edgesByNode,
      junctionLevelZ,
      crossingRaises.get(edgeId),
    );
    const { pts, cum, centerZs, surfaceAt } = entry;
    edgeCenterlines.set(edgeId, { pts, centerZs, surfaceAt });
    buildEdgeRibbons(
      edge,
      [a, b],
      le,
      pts,
      cum,
      centerZs,
      terrain,
      sinks,
      setback,
      edgesByNode,
      groundRoads,
      junctionLevelZ,
      crossingRaises.get(edgeId),
    );
    const ends: [EdgeEndContext, EdgeEndContext] = [
      edgeEndContext(layout.nodes.get(edge.from), a, setback[0], edgeMap),
      edgeEndContext(layout.nodes.get(edge.to), b, setback[1], edgeMap),
    ];
    buildEdgeMarkings(edge, pts, centerZs, ends, sinks.markings);
  }

  for (const [nodeId, ln] of layout.nodes) {
    const node = nodeMap.get(nodeId);
    if (!node) continue;
    const out = buildNodeOutputs(ln, node, edgeMap, layout.edges, terrain, junctionLevelZ, edgeCenterlines, sinks);
    if (out.core) intersectionCores.push(out.core);
    decals.push(...out.decals);
  }

  const pillarCapVerts = buildPillarCapVertices(sinks.viaductPillars);

  return {
    layer1RoadVertices: new Float32Array(sinks.road.data),
    layer1SidewalkVertices: new Float32Array(sinks.sidewalk.data),
    layer2LineVertices: new Float32Array(sinks.lines.data),
    layer3DecalVertices: new Float32Array(sinks.decals.data),
    layer3MarkingVertices: new Float32Array(sinks.markings.white),
    layer3TintVertices: new Float32Array(sinks.markings.tintVertices),
    layer3TintColors: new Float32Array(sinks.markings.tintColors),
    medianPlanterVertices: new Float32Array(sinks.markings.planterVertices),
    medianPlanterColors: new Float32Array(sinks.markings.planterColors),
    railSleeperVertices: new Float32Array(sinks.railSleepers.data),
    railTrackVertices: new Float32Array(sinks.railTracks.data),
    viaductPillarCapVertices: new Float32Array(pillarCapVerts),
    viaductStructureVertices: new Float32Array(sinks.viaductVerts),
    viaductBarriers: sinks.viaductBarriers,
    viaductPillars: sinks.viaductPillars,
    viaductDecks: sinks.viaductDecks,
    layer3DecalPlacements: decals,
    intersectionCores,
    junctions: [...layout.nodes.values()].map((ln) => ({
      nodeId: ln.nodeId,
      kind: ln.kind,
      arms: ln.arms.map((arm) => ({ edgeId: arm.edgeId, trim: arm.trim, angle: arm.angle, bent: arm.bent })),
    })),
    retainingWalls: sinks.retainingWalls,
    warnings,
  };
}

/**
 * X-Ray透過時にも橋脚位置を視認できるよう、各橋脚のプレイヤー高さ付近に断面キャップ頂点を生成する
 * @param pillars 橋脚矩形配列
 * @returns 断面キャップ三角形頂点配列
 */
function buildPillarCapVertices(pillars: ViaductPillarBox[]): number[] {
  const out: number[] = [];
  for (const p of pillars) {
    const capZ = Math.min(p.zTop - 0.15, p.zBottom + 1.85);
    const x0 = p.x - p.w * 0.5;
    const x1 = p.x + p.w * 0.5;
    const y0 = p.y - p.d * 0.5;
    const y1 = p.y + p.d * 0.5;
    out.push(x0, capZ, y0, x1, capZ, y0, x1, capZ, y1);
    out.push(x0, capZ, y0, x1, capZ, y1, x0, capZ, y1);
  }
  return out;
}

/**
 * 道路生成警告の重大度（CLIFF_RAMP は情報、それ以外は警告）
 * @param code 警告コード
 * @returns 重大度
 */
export function roadWarningSeverity(code: string): 'info' | 'warning' {
  return code === 'CLIFF_RAMP' ? 'info' : 'warning';
}

/**
 * 地形表面の崖スロープ化のうち、このグラフの道路帯が原因のものを警告にする（§5.4）
 * @param surface 地形表面
 * @param nodes ノード
 * @param edges エッジ
 * @returns 警告
 */
function cliffRampWarnings(
  surface: TerrainSurface | undefined,
  nodes: MapNode[],
  edges: MapEdge[],
): ProceduralRoadMeshData['warnings'] {
  if (!surface) return [];
  const ids = new Set<string>([...nodes.map((n) => n.id), ...edges.map((e) => e.id)]);
  const out: ProceduralRoadMeshData['warnings'] = [];
  for (const r of surface.cliffRamps) {
    if (!r.sourceIds.some((id) => ids.has(id))) continue;
    out.push({ code: 'CLIFF_RAMP', x: r.x, y: r.y });
    if (r.grade > STEEP_CLIFF_RAMP_GRADE) out.push({ code: 'STEEP_CLIFF_RAMP', x: r.x, y: r.y });
  }
  return out;
}
