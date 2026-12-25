/**
 * 隣の棟に面した、窓のない側面（building_variety §5）
 */
import type { ProceduralBuildingDescriptor } from './StructureTypes';

/** 隣の棟とみなす間隔の上限 [m]（配置ブロックどうしの間は 2m） */
const NEIGHBOR_GAP = 2.6;
/** 隣の棟が側面をふさいでいるとみなす割合 */
const COVER_RATIO = 0.6;
/** 壁の向きが側面と一致するとみなす内積 */
const SAME_DIRECTION = 0.95;

/**
 * 側面のすぐ隣に、側面の大半を隠す棟があるか
 * @param b 建物
 * @param other ほかの建物
 * @param alongX 側面が東西を向くか
 * @param sign 側面の向き（+1 / -1）
 * @returns あれば true
 */
function isCovered(
  b: ProceduralBuildingDescriptor,
  other: ProceduralBuildingDescriptor,
  alongX: boolean,
  sign: number,
): boolean {
  const [distance, reach] = alongX
    ? [(other.x - b.x) * sign, (b.w + other.w) / 2]
    : [(other.y - b.y) * sign, (b.d + other.d) / 2];
  if (distance <= 0 || Math.abs(distance - reach) > NEIGHBOR_GAP) return false;
  const [offset, size, otherSize] = alongX ? [other.y - b.y, b.d, other.d] : [other.x - b.x, b.w, other.w];
  const overlap = Math.min(size / 2, offset + otherSize / 2) - Math.max(-size / 2, offset - otherSize / 2);
  return overlap >= size * COVER_RATIO;
}

/**
 * 側面に窓を持たない型の建物へ、窓のない側面の向きを記録する（正面と背面は対象外）
 * @param buildings 同じチャンクの建物（対象の建物は blindSides が空の配列）
 */
export function markBlindSides(buildings: readonly ProceduralBuildingDescriptor[]): void {
  for (const b of buildings) {
    if (!b.blindSides) continue;
    const alongX = Math.abs(Math.sin(b.facingRad)) > Math.abs(Math.cos(b.facingRad));
    const covered = [-1, 1].filter((sign) => buildings.some((other) => isCovered(b, other, alongX, sign)));
    b.blindSides.push(...covered.map((sign): [number, number] => (alongX ? [sign, 0] : [0, sign])));
  }
}

/**
 * 壁が、窓のない側面か
 * @param b 建物
 * @param nx 壁の外向きの法線 X
 * @param ny 壁の外向きの法線 Y
 * @returns 窓のない側面なら true
 */
export function isBlindWall(b: Pick<ProceduralBuildingDescriptor, 'blindSides'>, nx: number, ny: number): boolean {
  return b.blindSides?.some(([sx, sy]) => sx * nx + sy * ny > SAME_DIRECTION) ?? false;
}
