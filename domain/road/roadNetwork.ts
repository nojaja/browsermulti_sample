import { edgeLineOffset, laneDashOffsets } from './roadLanes';
import type { MapEdge, MapNode, TerrainCell } from '../schema/mapSchema';
import { isSignalizedJunction } from './trafficSignals';
import {
  computeViaductCrossingRaises,
  normalizeViaductHeight,
  type ViaductCrossingRaise,
  viaductCrossingRaiseAt,
} from './viaductHeight';
import { evaluateTerrainElevation } from '../terrain/terrain';
import { drapeTriangle } from '../terrain/terrainDrape';
import { buildTerrainSurface, type TerrainSurface } from '../terrain/terrainSurface';
import { densifyPolyline, offsetPolyline, pointAtDistance, polylineLength, trimPolyline, type Vec2 } from './centerline';
import { ROAD_LANE_COUNT, ROAD_WIDTH_METERS, SIDEWALK_WIDTH_METERS } from './profiles';
import { collectGroundCorridors } from './roadCorridor';
import { emitDecalMesh } from './roadDecals';
import { type EdgeEndContext, type EdgeMarkingMeshes, emitEdgeMarkings, planEdgeMarkings } from './roadMarkings';
import {
  type JunctionKind,
  type LayoutArm,
  type LayoutEdge,
  type LayoutNode,
  resolveRoadLayout,
  STRAIGHT_TOLERANCE,
} from './roadLayout';

import {
  emitRampSkirts,
  emitViaductCornerBarrier,
  emitViaductDeckAndBarriers,
  emitViaductPillars,
  type GroundRoadRef,
  type ViaductBarrierSegment,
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
  layer4PropPlacements: Array<{ assetId: string; x: number; y: number; z: number; angle: number }>;
  intersectionCores: Array<{ nodeId: string; polygon: Array<[number, number]> }>;
  junctions: Array<{
    nodeId: string;
    kind: JunctionKind;
    arms: Array<{ edgeId: string; trim: number; angle: number; bent: boolean }>;
  }>;
  warnings: Array<{ code: string; nodeId?: string; edgeId?: string; x: number; y: number }>;
}

type Decal = ProceduralRoadMeshData['layer3DecalPlacements'][number];
type Prop = ProceduralRoadMeshData['layer4PropPlacements'][number];

export const VIADUCT_HEIGHT_OFFSET_METERS = 10.0;

/** 層の高さ（road_geometry_and_junction_spec §3） */
const ROAD_SURFACE_OFFSET = 0.05;
const SIDEWALK_SURFACE_OFFSET = 0.12;
const LINE_SURFACE_OFFSET = 0.15;
/** 地形追従のための細分化間隔（m） */
const TERRAIN_FOLLOW_STEP = 6;
/** 横断歩道中心・停止線の口元からの距離（§5） */
const CROSSWALK_FROM_MOUTH = 2.0;
const STOP_LINE_FROM_CROSSWALK = 3.2;
/** 横断歩道・停止線を置くのに必要なトリム後の残り長（m） */
const MIN_MARKED_LENGTH = 8;
/** 横断歩道・停止線を置く端で、車線破線・進路実線を始める距離（停止線位置, 口元から 5.2m） */
const DASH_SETBACK_FROM_MOUTH = CROSSWALK_FROM_MOUTH + STOP_LINE_FROM_CROSSWALK;
/** 停止線手前で車線境界を実線にする区間長（m） */
const SOLID_APPROACH_METERS = 3.0;
export const TRAFFIC_LIGHT_ASSET_ID = 'traffic_light_standard';
const PEDESTRIAN_SIGNAL_ASSET_ID = 'traffic-light-object-vertical';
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
  return terrain.cells && terrain.chunksX ? evaluateTerrainElevation(terrain.cells, terrain.chunksX, x, y).z : fallbackZ;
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
  ribbon(pts: Vec2[], o0: number, o1: number, zOffset: number, z: (p: Vec2, i: number) => number, drape?: TerrainSurface): void {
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
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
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
function addDashedLine(sink: TriangleSink, pts: Vec2[], off: number, halfW: number, z: (p: Vec2) => number, drape?: TerrainSurface): void {
  const dash = 3;
  const gap = 3;
  const line = offsetPolyline(pts, off);
  const cum = cumulativeLengths(line);
  const len = cum[cum.length - 1];
  for (let s = 0; s + 0.05 < len; s += dash + gap) {
    sink.ribbon(sliceByDistance(line, cum, s, Math.min(len, s + dash)), -halfW, halfW, LINE_SURFACE_OFFSET, (p) => z(p), drape);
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
 * 鉄道エッジ（kind === 'rail'）の道床・高架床版・枕木・車線数に応じたレール群を生成する
 * @param edge 鉄道エッジ
 * @param ends 始点・終点ノード
 * @param pts 細分化済み中心線
 * @param zAt 路面標高取得関数
 * @param terrain 地形参照
 * @param groundRoads 地上道路参照一覧
 * @param sinks 出力先シンク
 */
function buildRailEdgeRibbons(
  edge: MapEdge,
  ends: [MapNode, MapNode],
  pts: Vec2[],
  zAt: (p: Vec2, i: number) => number,
  terrain: TerrainRef,
  groundRoads: GroundRoadRef[],
  sinks: Sinks,
): void {
  const [a] = ends;
  const drape = edge.elevationMode === 'ground' ? terrain.surface : undefined;
  const trackCount = Math.max(1, ROAD_LANE_COUNT[edge.roadProfile]);
  const railBallastHalf = computeRailBallastHalfWidth(edge.roadProfile);
  sinks.road.ribbon(pts, -railBallastHalf, railBallastHalf, ROAD_SURFACE_OFFSET, zAt, drape);
  const isViaductOrRamp = edge.elevationMode === 'viaduct' || edge.elevationMode === 'ramp';
  if (isViaductOrRamp) {
    emitViaductDeckAndBarriers(pts, railBallastHalf, zAt, sinks.viaductVerts, sinks.viaductBarriers, sinks.viaductDecks);
    if (edge.elevationMode === 'viaduct') {
      emitViaductPillars(pts, zAt, (p) => groundZ(terrain, p[0], p[1], a.z), groundRoads, sinks.viaductVerts, sinks.viaductPillars);
    } else {
      emitRampSkirts(pts, railBallastHalf, zAt, (p) => groundZ(terrain, p[0], p[1], a.z), sinks.viaductVerts, sinks.viaductBarriers);
      emitViaductPillars(pts, zAt, (p) => groundZ(terrain, p[0], p[1], a.z), groundRoads, sinks.viaductVerts, sinks.viaductPillars, 5.0);
    }
  }
  const trackOffsets = Array.from({ length: trackCount }, (_, i) => (i - (trackCount - 1) * 0.5) * RAIL_TRACK_SPACING);
  const cum = cumulativeLengths(pts);
  const total = cum[cum.length - 1];
  for (let s = RAIL_SLEEPER_STEP * 0.5; s < total; s += RAIL_SLEEPER_STEP) {
    const at = pointAtDistance(pts, s);
    const nx = -at.tangent[1];
    const ny = at.tangent[0];
    const p0: Vec2 = [at.point[0] - at.tangent[0] * RAIL_SLEEPER_THICK_HALF, at.point[1] - at.tangent[1] * RAIL_SLEEPER_THICK_HALF];
    const p1: Vec2 = [at.point[0] + at.tangent[0] * RAIL_SLEEPER_THICK_HALF, at.point[1] + at.tangent[1] * RAIL_SLEEPER_THICK_HALF];
    const idx = Math.min(pts.length - 1, Math.max(0, Math.round((s / Math.max(1e-4, total)) * (pts.length - 1))));
    const z = zAt(at.point, idx) + SIDEWALK_SURFACE_OFFSET * 0.85;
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
    sinks.railTracks.ribbon(pts, off - RAIL_GAUGE_HALF - RAIL_HALF_WIDTH, off - RAIL_GAUGE_HALF + RAIL_HALF_WIDTH, LINE_SURFACE_OFFSET, zAt, drape);
    sinks.railTracks.ribbon(pts, off + RAIL_GAUGE_HALF - RAIL_HALF_WIDTH, off + RAIL_GAUGE_HALF + RAIL_HALF_WIDTH, LINE_SURFACE_OFFSET, zAt, drape);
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
 * 枝の車道・歩道・区画線を口元から口元まで連続帯で生成する
 * @param edge エッジ
 * @param ends 始点・終点ノード
 * @param le レイアウトエッジ
 * @param terrain 地形
 * @param sinks 出力先
 * @param dashSetback 始点側・終点側で車線破線を口元から後退させる距離
 * @param edgesByNode ノードID → 接続エッジ配列
 * @param groundRoads 地上道路参照一覧
 * @param crossingRaises 異種高架交差による嵩上げ交点一覧
 */
function buildEdgeRibbons(
  edge: MapEdge,
  ends: [MapNode, MapNode],
  le: LayoutEdge,
  terrain: TerrainRef,
  sinks: Sinks,
  dashSetback: [number, number],
  edgesByNode: Map<string, MapEdge[]>,
  groundRoads: GroundRoadRef[],
  crossingRaises?: ReadonlyArray<ViaductCrossingRaise>,
): void {
  const [a, b] = ends;
  const pts = densifyPolyline(le.base, TERRAIN_FOLLOW_STEP);
  if (polylineLength(pts) < 0.05) return;
  const cum = cumulativeLengths(pts);
  const totalLen = polylineLength(le.centerline) || 1;
  const rampOffsets = edge.elevationMode === 'ramp' ? computeRampOffsets(edge, edgesByNode) : ([0, 0] as [number, number]);
  /**
   * 中心線の i 番目に対応する路面標高（地形が無い場合は両端ノード標高を全長比で補間）
   * @param p 位置
   * @param i 中心線上のインデックス
   * @returns 路面標高
   */
  const zAt = (p: Vec2, i: number): number => {
    const t = Math.min(1, (le.trimStart + cum[i]) / totalLen);
    return edgeSurfaceZ(edge, terrain, p, a.z + (b.z - a.z) * t, t, rampOffsets, crossingRaises);
  };
  /**
   * 任意位置の路面標高（最寄りの中心線点で補間値を取る）
   * @param p 位置
   * @returns 路面標高
   */
  const nearestZ = (p: Vec2): number => {
    let best = 0;
    pts.forEach((q, i) => {
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(pts[best][0] - p[0], pts[best][1] - p[1])) best = i;
    });
    return zAt(p, best);
  };

  if (edge.kind === 'rail') {
    buildRailEdgeRibbons(edge, ends, pts, zAt, terrain, groundRoads, sinks);
    return;
  }

  // 地上エッジは地形メッシュに密着させる（高架・取付道路・指定高さは標高モードの高さのまま）
  const drape = edge.elevationMode === 'ground' ? terrain.surface : undefined;
  const h = ROAD_WIDTH_METERS[edge.roadProfile] * 0.5;
  sinks.road.ribbon(pts, -h, h, ROAD_SURFACE_OFFSET, zAt, drape);
  const isViaductOrRamp = edge.elevationMode === 'viaduct' || edge.elevationMode === 'ramp';
  if (!isViaductOrRamp) {
    sinks.sidewalk.ribbon(pts, h, h + SIDEWALK_WIDTH_METERS[edge.sidewalkLeft], SIDEWALK_SURFACE_OFFSET, zAt, drape);
    sinks.sidewalk.ribbon(pts, -(h + SIDEWALK_WIDTH_METERS[edge.sidewalkRight]), -h, SIDEWALK_SURFACE_OFFSET, zAt, drape);
  } else {
    emitViaductDeckAndBarriers(pts, h, zAt, sinks.viaductVerts, sinks.viaductBarriers, sinks.viaductDecks);
    if (edge.elevationMode === 'viaduct') {
      emitViaductPillars(pts, zAt, (p) => groundZ(terrain, p[0], p[1], a.z), groundRoads, sinks.viaductVerts, sinks.viaductPillars);
    } else {
      emitRampSkirts(pts, h, zAt, (p) => groundZ(terrain, p[0], p[1], a.z), sinks.viaductVerts, sinks.viaductBarriers);
      emitViaductPillars(pts, zAt, (p) => groundZ(terrain, p[0], p[1], a.z), groundRoads, sinks.viaductVerts, sinks.viaductPillars, 5.0);
    }
  }

  const edgeLine = edgeLineOffset(edge.roadProfile);
  sinks.lines.ribbon(pts, edgeLine - 0.09, edgeLine + 0.09, LINE_SURFACE_OFFSET, zAt, drape);
  sinks.lines.ribbon(pts, -edgeLine - 0.09, -edgeLine + 0.09, LINE_SURFACE_OFFSET, zAt, drape);
  if (MEDIAN_PROFILES.has(edge.roadProfile)) {
    sinks.lines.ribbon(pts, 0.45, 0.65, LINE_SURFACE_OFFSET, zAt, drape);
    sinks.lines.ribbon(pts, -0.65, -0.45, LINE_SURFACE_OFFSET, zAt, drape);
  }
  // 横断歩道のある端では、車線破線が縞の下から覗かないよう横断歩道の先から始める
  const len = cum[cum.length - 1];
  emitLaneAndCenterMarkings(edge, pts, len, dashSetback, nearestZ, drape, sinks);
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
 * @param le レイアウトエッジ
 * @param terrain 地形
 * @param ends 始点側・終点側の端の情報
 * @param out 出力先
 * @param baseZ 地形が無い場合の地面の高さ
 */
function buildEdgeMarkings(
  edge: MapEdge,
  le: LayoutEdge,
  terrain: TerrainRef,
  ends: [EdgeEndContext, EdgeEndContext],
  out: EdgeMarkingMeshes,
  baseZ: number,
): void {
  if (edge.kind === 'rail' || edge.elevationMode !== 'ground') return;
  const pts = densifyPolyline(le.base, TERRAIN_FOLLOW_STEP);
  const length = polylineLength(pts);
  if (length < 1) return;
  const plan = planEdgeMarkings({
    edgeId: edge.id,
    profile: edge.roadProfile,
    length,
    onewayDirection: edge.onewayDirection,
    medianStyle: edge.medianStyle,
    ground: true,
    sidewalkWidths: [SIDEWALK_WIDTH_METERS[edge.sidewalkLeft], SIDEWALK_WIDTH_METERS[edge.sidewalkRight]],
    ends,
  });
  emitEdgeMarkings(plan, pts, (p) => groundZ(terrain, p[0], p[1], baseZ), terrain.surface, out);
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
 * 交差点の車道舗装（三角形分割）と隅の歩道（高架時は壁高欄）を生成する
 * @param ln レイアウトノード
 * @param jz 位置 → 交差点の路面標高
 * @param sinks 出力先
 * @param drape 指定すると地形メッシュに密着させる（内部にも頂点ができる）
 * @param viaductMode 高架レベルの交差点か
 */
function buildJunctionSurfaces(
  ln: LayoutNode,
  jz: (p: Vec2) => number,
  sinks: Sinks,
  drape?: TerrainSurface,
  viaductMode = false,
): void {
  if (drape && !viaductMode) {
    drapeJunctionSurfaces(ln, drape, sinks);
    return;
  }
  const poly = ln.carriageway;
  for (const [i0, i1, i2] of triangulate(poly)) {
    const z: [number, number, number] = [poly[i0], poly[i1], poly[i2]].map((p) => jz(p) + ROAD_SURFACE_OFFSET) as [
      number,
      number,
      number,
    ];
    sinks.road.tri(poly[i0], poly[i1], poly[i2], z);
  }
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
 * 交差点の車道舗装と隅の歩道を地形メッシュに密着させる（terrain_elevation_and_road_draping_spec §6.2）
 * @param ln レイアウトノード
 * @param drape 地形表面
 * @param sinks 出力先
 */
function drapeJunctionSurfaces(ln: LayoutNode, drape: TerrainSurface, sinks: Sinks): void {
  const poly = ln.carriageway;
  for (const [i0, i1, i2] of triangulate(poly)) drapeTriangle(drape, poly[i0], poly[i1], poly[i2], ROAD_SURFACE_OFFSET, sinks.road.data);
  for (const corner of ln.sidewalkCorners) {
    for (let k = 0; k < corner.inner.length - 1; k++) {
      const [i0, i1, o0, o1] = [corner.inner[k], corner.inner[k + 1], corner.outer[k], corner.outer[k + 1]];
      drapeTriangle(drape, i0, o0, i1, SIDEWALK_SURFACE_OFFSET, sinks.sidewalk.data);
      drapeTriangle(drape, o0, o1, i1, SIDEWALK_SURFACE_OFFSET, sinks.sidewalk.data);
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

/**
 * 横断歩道・停止線を口元基準で配置する（§5）
 * @param ln レイアウトノード
 * @param node ノード
 * @param layoutEdges レイアウトエッジ
 * @param edgeMap エッジ辞書
 * @param jz 位置 → 路面標高
 * @returns デカール
 */
function junctionDecals(
  ln: LayoutNode,
  node: MapNode,
  layoutEdges: Map<string, LayoutEdge>,
  edgeMap: Map<string, MapEdge>,
  jz: (p: Vec2) => number,
): Decal[] {
  if (ln.kind === 'dead_end' || ln.kind === 'waypoint' || ln.kind === 'none' || node.override === 'no_crosswalk' || node.override === 'none') return [];
  const roomy = ln.arms.filter((arm) => polylineLength(layoutEdges.get(arm.edgeId)?.base ?? []) >= MIN_MARKED_LENGTH);
  const straight = ln.kind === 'pedestrian_crossing' && armAngleDiff(ln.arms[0], ln.arms[1]) >= Math.PI - STRAIGHT_TOLERANCE;
  if (straight) {
    // 単路の歩行者横断はノード中心に 1 本、停止線は対象枝のみ
    if (roomy.length < ln.arms.length) return [];
    const maxH = Math.max(...ln.arms.map((a) => a.halfWidth));
    const center: Vec2 = [node.x, node.y];
    const stops = ln.arms
      .map((arm) => stopLineAt(arm, STOP_LINE_FROM_CROSSWALK, node.id, edgeMap.get(arm.edgeId), jz))
      .filter((s): s is Decal => s !== null);
    return [{ kind: 'crosswalk', x: node.x, y: node.y, z: jz(center), angle: ln.arms[0].angle, width: maxH * 1.9 }, ...stops];
  }
  return roomy.flatMap((arm) => {
    const cw = alongArm(arm, arm.trim + CROSSWALK_FROM_MOUTH);
    const out: Decal[] = [
      { kind: 'crosswalk', x: cw.p[0], y: cw.p[1], z: jz(cw.p), angle: cw.angle, width: arm.halfWidth * 1.9 },
    ];
    const stop = stopLineAt(arm, arm.trim + CROSSWALK_FROM_MOUTH + STOP_LINE_FROM_CROSSWALK, node.id, edgeMap.get(arm.edgeId), jz);
    if (stop) out.push(stop);
    return out;
  });
}

/**
 * 信号機（交差点 + isSignalizedJunction）・歩行者用信号（歩行者横断）を各枝の口元 +n 側歩道に置く
 * @param ln レイアウトノード
 * @param node ノード
 * @param edgeMap エッジ ID からエッジへのマップ
 * @param jz 位置 → 路面標高
 * @returns プロップ
 */
function junctionSignals(
  ln: LayoutNode,
  node: MapNode,
  edgeMap: Map<string, MapEdge>,
  jz: (p: Vec2) => number,
): Prop[] {
  let assetId: string | null = null;
  if (ln.kind === 'pedestrian_crossing' && node.override !== 'no_crosswalk') assetId = PEDESTRIAN_SIGNAL_ASSET_ID;
  if (isSignalizedJunction(node, ln, edgeMap)) assetId = TRAFFIC_LIGHT_ASSET_ID;
  if (!assetId) return [];
  const id = assetId;
  return ln.arms.map((arm) => {
    const off = arm.halfWidth + arm.sidewalkPlus * 0.5;
    const p: Vec2 = [arm.mouth[0] - arm.dir[1] * off, arm.mouth[1] + arm.dir[0] * off];
    return { assetId: id, x: p[0], y: p[1], z: jz(p), angle: Math.atan2(arm.dir[1], arm.dir[0]) };
  });
}

/**
 * ノード 1 つ分の交差点舗装・隅の歩道・デカール・信号を生成する
 * @param ln レイアウトノード
 * @param node ノード
 * @param edgeMap エッジ ID → エッジ
 * @param layoutEdges レイアウトエッジ
 * @param terrain 地形
 * @param sinks メッシュ出力先
 * @returns 交差点コア・デカール・プロップ
 */
function buildNodeOutputs(
  ln: LayoutNode,
  node: MapNode,
  edgeMap: Map<string, MapEdge>,
  layoutEdges: Map<string, LayoutEdge>,
  terrain: TerrainRef,
  sinks: Sinks,
): { core: ProceduralRoadMeshData['intersectionCores'][number] | null; decals: Decal[]; props: Prop[] } {
  const armEdges = ln.arms.map((arm) => edgeMap.get(arm.edgeId)).filter((e): e is MapEdge => !!e);
  if (armEdges.length > 0 && armEdges.every((e) => e.kind === 'rail')) {
    return { core: null, decals: [], props: [] };
  }
  /**
   * 交差点の路面標高
   * @param p 位置
   * @returns 標高
   */
  const jz = (p: Vec2): number => junctionSurfaceZ(armEdges, terrain, p, node.z);
  const isViaductJunc = isElevatedJunction(armEdges);
  // 全枝が高架・全枝が指定高さ以外の交差点は地形を基準にするので、地形メッシュに密着させる
  const elevated =
    isViaductJunc || (armEdges.length > 0 && armEdges.every((e) => e.elevationMode === 'custom'));
  const drape = elevated ? undefined : terrain.surface;
  let core: ProceduralRoadMeshData['intersectionCores'][number] | null = null;
  if (ln.carriageway.length >= 3) {
    core = { nodeId: node.id, polygon: ln.carriageway };
    buildJunctionSurfaces(ln, jz, sinks, drape, isViaductJunc);
  }
  const decals = isViaductJunc ? [] : junctionDecals(ln, node, layoutEdges, edgeMap, jz);
  if (node.override === 'scramble' && !elevated) {
    const baseAngle = ln.arms[0]?.angle ?? 0;
    const maxMouthDist = ln.arms.reduce((m, a) => Math.max(m, Math.hypot(a.mouth[0] - node.x, a.mouth[1] - node.y)), 8);
    const diagWidth = Math.max(6, maxMouthDist * 1.35);
    const centerZ = jz([node.x, node.y]);
    decals.unshift(
      { kind: 'scramble_crosswalk', x: node.x, y: node.y, z: centerZ, angle: baseAngle + Math.PI / 4, width: diagWidth },
      { kind: 'scramble_crosswalk', x: node.x, y: node.y, z: centerZ, angle: baseAngle - Math.PI / 4, width: diagWidth },
    );
  }
  emitDecalMesh(decals, sinks.decals.data, drape);
  return { core, decals, props: isViaductJunc ? [] : junctionSignals(ln, node, edgeMap, jz) };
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
function collectGroundRoadRefs(layout: ReturnType<typeof resolveRoadLayout>, edgeMap: Map<string, MapEdge>): GroundRoadRef[] {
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
  const terrain: TerrainRef = { cells: terrainCells, chunksX, surface: surface ?? ownSurface(nodes, edges, layout, terrainCells, chunksX) };
  const warnings: ProceduralRoadMeshData['warnings'] = [...layout.warnings, ...cliffRampWarnings(terrain.surface, nodes, edges)];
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
  };
  const edgesByNode = groupEdgesByNode(edges);
  const groundRoads = collectGroundRoadRefs(layout, edgeMap);
  const crossingRaises = computeViaductCrossingRaises(nodes, edges);
  const decals: Decal[] = [];
  const props: Prop[] = [];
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
    buildEdgeRibbons(edge, [a, b], le, terrain, sinks, setback, edgesByNode, groundRoads, crossingRaises.get(edgeId));
    const ends: [EdgeEndContext, EdgeEndContext] = [
      edgeEndContext(layout.nodes.get(edge.from), a, setback[0], edgeMap),
      edgeEndContext(layout.nodes.get(edge.to), b, setback[1], edgeMap),
    ];
    buildEdgeMarkings(edge, le, terrain, ends, sinks.markings, (a.z + b.z) / 2);
  }

  for (const [nodeId, ln] of layout.nodes) {
    const node = nodeMap.get(nodeId);
    if (!node) continue;
    const out = buildNodeOutputs(ln, node, edgeMap, layout.edges, terrain, sinks);
    if (out.core) intersectionCores.push(out.core);
    decals.push(...out.decals);
    props.push(...out.props);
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
    layer4PropPlacements: props,
    intersectionCores,
    junctions: [...layout.nodes.values()].map((ln) => ({
      nodeId: ln.nodeId,
      kind: ln.kind,
      arms: ln.arms.map((arm) => ({ edgeId: arm.edgeId, trim: arm.trim, angle: arm.angle, bent: arm.bent })),
    })),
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
function cliffRampWarnings(surface: TerrainSurface | undefined, nodes: MapNode[], edges: MapEdge[]): ProceduralRoadMeshData['warnings'] {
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
