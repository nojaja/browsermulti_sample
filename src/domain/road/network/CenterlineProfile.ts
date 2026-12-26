import { segmentProjectionT, smoothstep } from '../../math/scalar';
/**
 * 中心線に沿った路面の高さ（地形の山の持ち上げ・交差点へのすり付け・横断方向）
 */
import { isRailEdge } from '../../rail/railEdge';
import type { MapEdge, MapNode } from '../../schema/mapSchema';
import { type Vec2, densifyPolyline, lerp, pointAtDistance, polylineLength } from '../centerline';
import { ROAD_WIDTH_METERS, SIDEWALK_WIDTH_METERS } from '../profiles';
import type { LayoutEdge } from '../roadLayout';
import type { ViaductCrossingRaise } from '../viaductHeight';
import { computeRampOffsets, edgeSurfaceZ, terrainHeightMax } from './EdgeElevation';
import { type GroundNodeLevel, type TerrainRef, computeRailBallastHalfWidth } from './NetworkTypes';
import { type SurfaceBand, liftLineOverTerrain } from './TerrainClearance';

/** 地形追従のための細分化間隔（m） */
const TERRAIN_FOLLOW_STEP = 6;

/** 交差点の水平標高から枝の地形標高へ滑らかに繋ぐ距離（m） */
const JUNCTION_Z_BLEND_METERS = 16;

/**
 * ポリラインの累積弧長
 * @param pts ポリライン
 * @returns 各点までの弧長
 */
export function cumulativeLengths(pts: Vec2[]): number[] {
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
export function sliceByDistance(pts: Vec2[], cum: number[], s0: number, s1: number): Vec2[] {
  const out: Vec2[] = [pointAtDistance(pts, s0).point];
  for (let i = 1; i < pts.length - 1; i++) if (cum[i] > s0 + 0.05 && cum[i] < s1 - 0.05) out.push(pts[i]);
  out.push(pointAtDistance(pts, s1).point);
  return out;
}

/** 中心線のうち、ある点に最も近い所 */
interface CenterlinePoint {
  /** 区間の番号 */
  idx: number;
  /** 区間の中での割合 (0..1) */
  t: number;
  /** 中心線上の位置 */
  point: Vec2;
}

/**
 * 中心線のうち、点 p に最も近い所を求める
 * @param pts 中心線（2 点以上）
 * @param p 問い合わせ点
 * @returns 最も近い所
 */
function closestOnCenterline(pts: Vec2[], p: Vec2): CenterlinePoint {
  // 路面の頂点ごとに全区間を調べるので、途中で配列を作らず、距離は 2 乗のまま比べる
  let bestSq = Infinity;
  let idx = 0;
  let bestT = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const t = segmentProjectionT(p[0], p[1], a[0], a[1], b[0], b[1], 1e-8);
    const dx = a[0] + (b[0] - a[0]) * t - p[0];
    const dy = a[1] + (b[1] - a[1]) * t - p[1];
    const sq = dx * dx + dy * dy;
    if (sq < bestSq) {
      bestSq = sq;
      idx = i;
      bestT = t;
    }
  }
  return { idx, t: bestT, point: lerp(pts[idx], pts[idx + 1], bestT) };
}

/**
 * 中心線の各点の値（標高・弧長）を、中心線上の位置で線形補間する
 * @param values 各点の値
 * @param at 中心線上の位置
 * @returns 補間した値
 */
function valueOnCenterline(values: number[], at: CenterlinePoint): number {
  return values[at.idx] + (values[at.idx + 1] - values[at.idx]) * at.t;
}

/**
 * 点 p を中心線ポリライン上の最寄り線分へ射影し、中心線標高を線形補間して返す
 * @param pts 中心線ポリライン（2 点以上）
 * @param centerZs 各点に対応する中心線標高
 * @param p 対象座標
 * @returns 補間された中心線標高
 */
export function projectCenterlineZ(pts: Vec2[], centerZs: number[], p: Vec2): number {
  return valueOnCenterline(centerZs, closestOnCenterline(pts, p));
}

/**
 * 口元で交差点の高さに合わせる区間の長さ（道路の半分まで）
 * @param cum 累積弧長
 * @returns 長さ [m]
 */
function junctionBlendLength(cum: number[]): number {
  return Math.min(JUNCTION_Z_BLEND_METERS, cum[cum.length - 1] * 0.5);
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
  if (junctionZ === undefined) return baseZ;
  const s = smoothstep(0, blendLen, distFromEnd);
  return Math.max(baseZ, junctionZ * (1 - s) + baseZ * s);
}

/**
 * 交差点の面を道路の下まで延ばした高さ（下り側だけ面に沿わせ、上り側は口元の高さで止めて浮き上がりを防ぐ）
 * @param level 交差点の路面標高モデル
 * @param p 中心線上の点
 * @param mouth 口元
 * @returns 標高（交差点でなければ undefined）
 */
function extendedLevelZ(level: GroundNodeLevel | undefined, p: Vec2, mouth: Vec2): number | undefined {
  return level && Math.min(level.zAt(p), level.zAt(mouth));
}

/** 道路の中心から左右の外縁までの距離 [m] */
interface RoadSpans {
  left: number;
  right: number;
}

/**
 * 道路の中心から、歩道（線路は道床）の外縁までの距離
 * @param edge エッジ
 * @returns 左右の距離
 */
function edgeSpans(edge: MapEdge): RoadSpans {
  if (isRailEdge(edge)) {
    const half = computeRailBallastHalfWidth(edge.roadProfile);
    return { left: half, right: half };
  }
  const half = ROAD_WIDTH_METERS[edge.roadProfile] * 0.5;
  return {
    left: half + SIDEWALK_WIDTH_METERS[edge.sidewalkLeft],
    right: half + SIDEWALK_WIDTH_METERS[edge.sidewalkRight],
  };
}

/**
 * 路面として描く帯（車道と左右の歩道。線路は道床 1 本）
 * @param edge エッジ
 * @param spans 外縁までの距離
 * @returns 帯
 */
function surfaceBands(edge: MapEdge, spans: RoadSpans): SurfaceBand[] {
  if (isRailEdge(edge)) return [[-spans.right, spans.left]];
  const half = ROAD_WIDTH_METERS[edge.roadProfile] * 0.5;
  return [
    [-half, half],
    [half, spans.left],
    [-spans.right, -half],
  ];
}

/**
 * 点 p を通り進行方向に直交する横断面（左外縁〜右外縁）が地形に潜らない、最も低い中心の標高を返す
 * @param terrain 地形参照
 * @param p 中心点
 * @param along 進行方向の始点と終点
 * @param spans 外縁までの距離
 * @param fallbackZ 地形が無い場合の標高
 * @param tiltAt 中心の標高に足す、横方向の傾き（省略時は水平）
 * @returns 中心の標高
 */
function crossSectionMaxZ(
  terrain: TerrainRef,
  p: Vec2,
  along: [Vec2, Vec2],
  spans: RoadSpans,
  fallbackZ: number,
  tiltAt: (q: Vec2) => number = () => 0,
): number {
  const [prev, next] = along;
  const dx = next[0] - prev[0];
  const dy = next[1] - prev[1];
  const len = Math.hypot(dx, dy) || 1;
  const heights = [0, -spans.right, -spans.right * 0.5, spans.left * 0.5, spans.left].map((off) => {
    const q: Vec2 = [p[0] - (dy / len) * off, p[1] + (dx / len) * off];
    return terrainHeightMax(terrain, q, fallbackZ) - tiltAt(q);
  });
  return Math.max(...heights);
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
export function edgeParamAt(edge: MapEdge, le: LayoutEdge, cumI: number, totalLen: number, clippedLen: number): number {
  if (edge.elevationMode === 'ramp') return clippedLen > 1e-6 ? cumI / clippedLen : 0;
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
  const clippedLen = cum[cum.length - 1];
  const rampOffsets = computeRampOffsets(edge, edgesByNode);
  const last = pts.length - 1;
  const ts = cum.map((c) => edgeParamAt(edge, le, c, totalLen, clippedLen));
  const nodeZs = ts.map((t) => a.z + (b.z - a.z) * t);
  if (edge.elevationMode !== 'ground' || !terrain.surface) {
    return pts.map((p, i) => edgeSurfaceZ(edge, terrain, p, nodeZs[i], ts[i], rampOffsets, crossingRaises));
  }

  const blendLen = junctionBlendLength(cum);
  const [from, to] = [junctionLevelZ.get(edge.from), junctionLevelZ.get(edge.to)];
  /**
   * 交差点の傾いた面に合わせて足す、横方向の傾き（線路は水平）
   * @param q 位置
   * @param i 中心線の点の番号
   * @returns 中心線からの高さの差
   */
  const tiltAt = (q: Vec2, i: number): number =>
    isRailEdge(edge) ? 0 : applyJunctionCrossTilt(0, cum[i], cum, q, pts[i], [from, to]);
  const spans = edgeSpans(edge);
  const zs = pts.map((p, i) => {
    const along: [Vec2, Vec2] = [pts[Math.max(0, i - 1)], pts[Math.min(last, i + 1)]];
    const z = crossSectionMaxZ(terrain, p, along, spans, nodeZs[i], (q) => tiltAt(q, i));
    const fromStart = blendWithJunctionZ(z, cum[i], blendLen, extendedLevelZ(from, p, pts[0]));
    return blendWithJunctionZ(fromStart, clippedLen - cum[i], blendLen, extendedLevelZ(to, p, pts[last]));
  });
  // 点と点の間の凸部（尾根・崖角）でも地形に潜らないよう引き上げる。交差点の口元は動かさない
  liftLineOverTerrain(terrain.surface, { pts, zs, tiltAt, fixed: [!!from, !!to] }, surfaceBands(edge, spans));
  return zs;
}

/** 道路の両端がつながる交差点の標高モデル（交差点でなければ undefined） */
type EndLevels = [from: GroundNodeLevel | undefined, to: GroundNodeLevel | undefined];

/**
 * 交差点傾斜平面の純粋な横断方向オフセットを中心線標高へ滑らかに合成する
 * @param baseZ 中心線標高
 * @param dist 始点からの弧長
 * @param cum 累積弧長配列
 * @param p 対象座標
 * @param centerPt 対象座標の中心線上の射影点
 * @param levels 両端の交差点標高モデル
 * @returns 合成後の標高
 */
function applyJunctionCrossTilt(
  baseZ: number,
  dist: number,
  cum: number[],
  p: Vec2,
  centerPt: Vec2,
  levels: EndLevels,
): number {
  const blendLen = junctionBlendLength(cum);
  const fromEnds = [dist, cum[cum.length - 1] - dist];
  return levels.reduce((z, level, end) => {
    if (!level) return z;
    return z + (1 - smoothstep(0, blendLen, fromEnds[end])) * (level.zAt(p) - level.zAt(centerPt));
  }, baseZ);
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
export function buildGroundEdgeZAt(
  pts: Vec2[],
  cum: number[],
  centerZs: number[],
  fromLevel: GroundNodeLevel | undefined,
  toLevel: GroundNodeLevel | undefined,
): (p: Vec2, i: number) => number {
  return (p, i) => applyJunctionCrossTilt(centerZs[i], cum[i], cum, p, pts[i], [fromLevel, toLevel]);
}

/**
 * 地上道路の任意の位置の路面標高を返す関数を作る（デカール・路面標示・区画線用）
 * @param pts 細分化済み中心線
 * @param cum 累積弧長配列
 * @param centerZs 中心線各点の標高
 * @param fromLevel 始点側交差点標高モデル
 * @param toLevel 終点側交差点標高モデル
 * @returns 位置 → 標高
 */
export function groundSurfaceAt(
  pts: Vec2[],
  cum: number[],
  centerZs: number[],
  fromLevel: GroundNodeLevel | undefined,
  toLevel: GroundNodeLevel | undefined,
): (p: Vec2) => number {
  return (p) => {
    const at = closestOnCenterline(pts, p);
    const dist = valueOnCenterline(cum, at);
    return applyJunctionCrossTilt(valueOnCenterline(centerZs, at), dist, cum, p, at.point, [fromLevel, toLevel]);
  };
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
export function buildEdgeCenterlineEntry(
  edge: MapEdge,
  ends: [MapNode, MapNode],
  le: LayoutEdge,
  terrain: TerrainRef,
  edgesByNode: Map<string, MapEdge[]>,
  junctionLevelZ: Map<string, GroundNodeLevel>,
  crossingRaises?: ReadonlyArray<ViaductCrossingRaise>,
): { pts: Vec2[]; cum: number[]; centerZs: number[]; surfaceAt?: (p: Vec2) => number } {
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
  if (edge.elevationMode !== 'ground') return { pts, cum, centerZs };
  const levels: EndLevels = terrain.surface
    ? [junctionLevelZ.get(edge.from), junctionLevelZ.get(edge.to)]
    : [undefined, undefined];
  return { pts, cum, centerZs, surfaceAt: groundSurfaceAt(pts, cum, centerZs, ...levels) };
}
