import type { RoadSurfaceQuery } from '../../../../domain/road/walkSurface';
import type { MissionMarkerFrame } from './MissionMarkerFrame';

/** 立ち位置を探す刻み [m]（車道を横切る向き・車道に沿う向き） */
const ACROSS_STEP = 0.5;
const ALONG_STEP = 2;
/** 枠の外へ歩道を探す距離 [m] */
const SEARCH_BEYOND_FRAME = 8;
/** 車道に沿って前後へ歩道を探す距離 [m]（交差点の中の目的地でも、隣の歩道が見つかる距離） */
const SEARCH_ALONG = 24;
/** 縁石から離して立たせる距離 [m] */
const CURB_CLEARANCE = 0.6;
/** 歩道が無いときに、車道の外を探す向きの数 */
const OFF_ROAD_DIRECTIONS = 16;

/** 立ち位置を決めるのに使う情報 */
export interface WaitingSpotQuery {
  /** 描画と同じ車道・歩道の範囲 */
  surfaces: RoadSurfaceQuery;
  /** 立てる場所か（プレイ範囲の中で、障害物に当たらない） */
  canStand(x: number, y: number): boolean;
}

/** 立ち位置 */
export interface WaitingSpot {
  x: number;
  y: number;
}

/**
 * 近い順に前後へ振り分けた距離の一覧（0, +step, -step, …）
 * @param limit 最大の距離 [m]
 * @param step 刻み [m]
 * @returns 距離の一覧
 */
function alternatingOffsets(limit: number, step: number): number[] {
  const out = [0];
  for (let d = step; d <= limit; d += step) out.push(d, -d);
  return out;
}

/**
 * 枠の中心から車道を横切る向きへ進み、最初に立てる歩道の地点を返す
 * @param query 路面と障害物
 * @param frame 目的地の枠
 * @param along 車道に沿ったずれ [m]
 * @param side 進む側（1 または -1）
 * @param cos 車道の向きの余弦
 * @param sin 車道の向きの正弦
 * @returns 立ち位置（無ければ null）
 */
function scanAcross(
  query: WaitingSpotQuery,
  frame: MissionMarkerFrame,
  along: number,
  side: number,
  cos: number,
  sin: number,
): WaitingSpot | null {
  const { surfaces } = query;
  const x0 = frame.x + cos * along;
  const y0 = frame.y + sin * along;
  const acrossX = sin * side;
  const acrossY = cos * side;
  for (let d = CURB_CLEARANCE; d <= frame.size / 2 + SEARCH_BEYOND_FRAME; d += ACROSS_STEP) {
    const x = x0 - acrossX * d;
    const y = y0 + acrossY * d;
    if (!surfaces.isSidewalk(x, y)) continue;
    const inner = d - CURB_CLEARANCE;
    if (surfaces.isSidewalk(x0 - acrossX * inner, y0 + acrossY * inner) && query.canStand(x, y)) return { x, y };
  }
  return null;
}

/**
 * 目的地の近くの歩道から、NPC の立ち位置を探す（game_rules_and_master_data §4.6）
 * 車道を渡らずに済むよう、目的地の車線がある側を先に探す。
 * @param query 路面と障害物
 * @param frame 目的地の枠
 * @param dest 目的地
 * @param dest.x ワールド X
 * @param dest.y ワールド Y
 * @returns 立ち位置（近くに歩道が無ければ null）
 */
export function findSidewalkSpot(
  query: WaitingSpotQuery,
  frame: MissionMarkerFrame,
  dest: { x: number; y: number },
): WaitingSpot | null {
  const cos = Math.cos(frame.yaw);
  const sin = Math.sin(frame.yaw);
  const across = (dest.y - frame.y) * cos - (dest.x - frame.x) * sin;
  const nearSide = across < -0.01 ? -1 : 1;
  const offsets = alternatingOffsets(SEARCH_ALONG, ALONG_STEP);
  for (const side of [nearSide, -nearSide]) {
    for (const along of offsets) {
      const spot = scanAcross(query, frame, along, side, cos, sin);
      if (spot) return spot;
    }
  }
  return null;
}

/**
 * 歩道が無い道の目的地で、車道の外の立ち位置を近い順に探す
 * @param query 路面と障害物
 * @param frame 目的地の枠
 * @returns 立ち位置（無ければ null）
 */
export function findOffRoadSpot(query: WaitingSpotQuery, frame: MissionMarkerFrame): WaitingSpot | null {
  for (let r = ALONG_STEP; r <= frame.size / 2 + SEARCH_ALONG; r += ALONG_STEP) {
    for (let i = 0; i < OFF_ROAD_DIRECTIONS; i++) {
      const a = frame.yaw + Math.PI / 2 + (i / OFF_ROAD_DIRECTIONS) * Math.PI * 2;
      const x = frame.x + Math.cos(a) * r;
      const y = frame.y + Math.sin(a) * r;
      if (!query.surfaces.isRoad(x, y) && query.canStand(x, y)) return { x, y };
    }
  }
  return null;
}
