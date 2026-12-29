import { networkKind } from '../rail/railEdge';
import type { MapEdge, MapNode } from '../schema/mapSchema';
import type { Vec2 } from './centerline';
import { findEdgeCrossings } from './graphNormalize';
import { VIADUCT_HEIGHT_STEP_METERS, normalizeViaductHeight } from './viaductLevel';

export {
  MAX_VIADUCT_HEIGHT_METERS,
  MIN_VIADUCT_HEIGHT_METERS,
  VIADUCT_HEIGHT_STEP_METERS,
  normalizeViaductHeight,
} from './viaductLevel';

const CROSSING_RAISE_METERS = 10;
const CROSSING_FLAT_RADIUS_METERS = 20;
const CROSSING_RAMP_LENGTH_METERS = 80;

const KIND_PRIORITY: Record<ReturnType<typeof networkKind>, number> = {
  rail: 0,
  river: 1,
  road: 2,
  sidewalk: 3,
  barrier: 4,
  guardrail: 5,
};

/** 立体交差の嵩上げ交点情報 */
export interface ViaductCrossingRaise {
  point: Vec2;
}

/**
 * 異種・同高度の高架橋交差ペア判定
 * @param a エッジ A
 * @param b エッジ B
 * @returns 異種かつ高さ差 10m 未満の高架橋ペアなら true
 */
function isDifferentKindSameLevelViaduct(a: MapEdge, b: MapEdge): boolean {
  return (
    a.elevationMode === 'viaduct' &&
    b.elevationMode === 'viaduct' &&
    networkKind(a.kind) !== networkKind(b.kind) &&
    Math.abs(normalizeViaductHeight(a.viaductHeightMeters) - normalizeViaductHeight(b.viaductHeightMeters)) <
      VIADUCT_HEIGHT_STEP_METERS
  );
}

/**
 * 処理名: 異種高架交差の嵩上げ交点算出
 *
 * 処理概要:
 * 線種（kind）が異なり同じ高さ帯で平面交差する高架橋ペアを検出し、優先度の高い側の交点に +10m 嵩上げ点を登録する。
 *
 * 実装理由:
 * 高架道路と高架鉄道など線種が異なる高架橋が同一高度で衝突・干渉するのを防ぎ立体交差させるため。
 * @param nodes ノード配列
 * @param edges エッジ配列
 * @returns エッジ ID ごとの嵩上げ交点一覧
 */
export function computeViaductCrossingRaises(nodes: MapNode[], edges: MapEdge[]): Map<string, ViaductCrossingRaise[]> {
  const edgeMap = new Map(edges.map((e) => [e.id, e]));
  const crossings = findEdgeCrossings(nodes, edges, { pairFilter: isDifferentKindSameLevelViaduct });
  const raises = new Map<string, ViaductCrossingRaise[]>();
  for (const c of crossings) {
    const a = edgeMap.get(c.edgeA);
    const b = edgeMap.get(c.edgeB);
    if (!a || !b) continue;
    const raiseEdgeId = KIND_PRIORITY[networkKind(a.kind)] > KIND_PRIORITY[networkKind(b.kind)] ? a.id : b.id;
    const list = raises.get(raiseEdgeId);
    if (list) list.push({ point: c.point });
    else raises.set(raiseEdgeId, [{ point: c.point }]);
  }
  return raises;
}

/**
 * 処理名: 指定地点での立体交差嵩上げ量算出
 *
 * 処理概要:
 * 交点から平坦部 20m・すり付け 80m の台形プロファイルで追加高さ（0〜10m）を返す。
 *
 * 実装理由:
 * 異種高架との交差部のみ滑らかに +10m 持ち上げて立体交差させるため。
 * @param raises 対象エッジの嵩上げ交点一覧
 * @param p 評価座標 [x, y]
 * @returns 追加高さ (m)
 */
export function viaductCrossingRaiseAt(raises: ReadonlyArray<ViaductCrossingRaise> | undefined, p: Vec2): number {
  if (!raises || raises.length === 0) return 0;
  let maxRaise = 0;
  for (const r of raises) {
    const d = Math.hypot(p[0] - r.point[0], p[1] - r.point[1]);
    const t = Math.max(0, Math.min(1, 1 - (d - CROSSING_FLAT_RADIUS_METERS) / CROSSING_RAMP_LENGTH_METERS));
    const val = CROSSING_RAISE_METERS * t;
    if (val > maxRaise) maxRaise = val;
  }
  return maxRaise;
}
