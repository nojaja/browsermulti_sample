/**
 * 2 階建ての高速道路で、上段を支える門型の橋脚（road_geometry_and_junction §9.7）
 *
 * 下段の床版と地上の道路・歩道をよけた位置に、左右 1 本ずつ脚を立てる。
 */
import { segmentProjectionT } from '../math/scalar';
import type { MapEdge } from '../schema/mapSchema';
import { type Vec2, shiftAlongTangent } from './centerline';
import { roadHalfWidth } from './profiles';
import type { RoadLayout } from './roadLayout';
import { normalizeViaductHeight } from './viaductHeight';
import { type GroundRoadRef, type PillarSite, VIADUCT_BARRIER_WIDTH } from './viaductStructure';

/** 脚の中心から、道路や床版の縁まで空ける距離 [m]（脚の対角線の半分を含む） */
const LEG_CLEARANCE = 1;
/** 脚を立てる位置を探す範囲と刻み [m] */
const LEG_REACH = 24;
const LEG_STEP = 0.5;
/** 脚が届かない道路を除くときの余裕 [m]（計算の丸めで、縁にある道路を落とさないため） */
const REACH_MARGIN = 1;
/** 下段とみなす高さの差 [m] */
const LOWER_DECK_DROP = 1.5;

/** 高速道路の床版（下段をよけるための参照） */
export interface DeckRef {
  pts: Vec2[];
  /** 壁高欄の外側までの半幅 [m] */
  halfWidth: number;
  /** 始点側・終点側の、地面からの高さ [m] */
  heights: [number, number];
}

/**
 * 高速道路の床版を集める
 * @param edges 線
 * @param layout 道路レイアウト
 * @param rampOffsets 取付道路の両端の高さ
 * @returns 線の ID → 床版
 */
export function collectDeckRefs(
  edges: readonly MapEdge[],
  layout: RoadLayout,
  rampOffsets: (edge: MapEdge) => [number, number],
): Map<string, DeckRef> {
  const refs = new Map<string, DeckRef>();
  for (const edge of edges) {
    const line = layout.edges.get(edge.id);
    if (!line || edge.roadClass !== 'expressway') continue;
    const isRamp = edge.elevationMode === 'ramp';
    if (!isRamp && edge.elevationMode !== 'viaduct') continue;
    const height = normalizeViaductHeight(edge.viaductHeightMeters);
    refs.set(edge.id, {
      pts: line.centerline,
      halfWidth: roadHalfWidth(edge.roadProfile) + VIADUCT_BARRIER_WIDTH,
      heights: isRamp ? rampOffsets(edge) : [height, height],
    });
  }
  return refs;
}

/**
 * 折れ線の最も近い点までの距離と、全長に対する位置
 * @param p 点
 * @param pts 折れ線
 * @returns 距離と位置（0〜1）
 */
function nearestOnLine(p: Vec2, pts: readonly Vec2[]): { distance: number; t: number } {
  let nearest = Infinity;
  let at = 0;
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const t = segmentProjectionT(p[0], p[1], a[0], a[1], b[0], b[1], 1e-8);
    const distance = Math.hypot(a[0] + (b[0] - a[0]) * t - p[0], a[1] + (b[1] - a[1]) * t - p[1]);
    if (distance < nearest) {
      nearest = distance;
      at = total + length * t;
    }
    total += length;
  }
  return { distance: nearest, t: at / (total || 1) };
}

/**
 * 点の近くにある、指定の高さより低い床版か
 * @param p 点
 * @param height 支える床版の、地面からの高さ [m]
 * @param reach 床版の縁からの距離 [m]
 * @param deck 調べる床版
 * @returns 低い床版が近くにあれば true
 */
function isLowerDeckNear(p: Vec2, height: number, reach: number, deck: DeckRef): boolean {
  const { distance, t } = nearestOnLine(p, deck.pts);
  const [from, to] = deck.heights;
  return distance < deck.halfWidth + reach && from + (to - from) * t < height - LOWER_DECK_DROP;
}

/**
 * 脚の中心から、道路の中心線まで空ける距離
 * @param road 地上の道路
 * @returns 距離 [m]
 */
function roadClearance(road: GroundRoadRef): number {
  return road.halfWidth + road.sidewalkWidth + LEG_CLEARANCE;
}

/**
 * 上段の橋脚の脚の位置を決める
 * @param site 橋脚の位置
 * @param roads 地上の道路
 * @param decks ほかの床版
 * @returns 近くに下段が無ければ undefined、立てる場所が無ければ null、あれば左右の脚の中心
 */
export function planPortalLegs(
  site: PillarSite,
  roads: readonly GroundRoadRef[],
  decks: readonly DeckRef[],
): [Vec2, Vec2] | null | undefined {
  const near = decks.filter((d) => isLowerDeckNear(site.point, site.height, LEG_REACH, d));
  if (near.length === 0) return undefined;
  // 脚を探す範囲に掛からない道路は、候補の点ごとに調べない
  const reachable = roads.filter(
    (r) => nearestOnLine(site.point, r.pts).distance < roadClearance(r) + LEG_REACH + REACH_MARGIN,
  );
  /**
   * 脚を立てられる位置か
   * @param p 脚の中心
   * @returns 立てられるなら true
   */
  const isClear = (p: Vec2): boolean =>
    reachable.every((r) => nearestOnLine(p, r.pts).distance >= roadClearance(r)) &&
    near.every((d) => !isLowerDeckNear(p, site.height, LEG_CLEARANCE, d));
  const legs = [-1, 1].map((side) => {
    for (let d = LEG_STEP * 2; d <= LEG_REACH; d += LEG_STEP) {
      const p = shiftAlongTangent(site, 0, side * d);
      if (isClear(p)) return p;
    }
    return null;
  });
  const [left, right] = legs;
  return left && right ? [left, right] : null;
}
