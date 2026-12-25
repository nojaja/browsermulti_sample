/**
 * 看板・縦ルーバー・窓なしの壁で、窓が隠れる向きの判定（building_variety §5）
 */
import { isBlindWall } from './blindSides';
import type { ProceduralBuildingDescriptor, WallPattern } from './StructureTypes';

type CoveredBuilding = Pick<ProceduralBuildingDescriptor, 'blindSides' | 'facingRad' | 'layers'>;

/** 壁が正面・背面を向くとみなす内積 */
export const FRONT_DIRECTION = 0.7;

/**
 * 建物の正面と壁の向きの近さ
 * @param facingRad 正面の向き
 * @param nx 壁の外向きの法線 X
 * @param ny 壁の外向きの法線 Y
 * @returns 内積（正面 1、背面 -1、側面 0）
 */
export function frontness(facingRad: number, nx: number, ny: number): number {
  return Math.cos(facingRad) * nx + Math.sin(facingRad) * ny;
}

/**
 * 壁の柄を持つ建物か
 * @param b 建物
 * @param pattern 柄
 * @returns 持つなら true
 */
function hasPattern(b: CoveredBuilding, pattern: WallPattern): boolean {
  return b.layers.some((l) => l.wallPattern === pattern);
}

/**
 * 看板で覆われた正面の壁か
 * @param b 建物
 * @param nx 壁の外向きの法線 X
 * @param ny 壁の外向きの法線 Y
 * @returns 覆われているなら true
 */
export function isSignWall(b: CoveredBuilding, nx: number, ny: number): boolean {
  return frontness(b.facingRad, nx, ny) > FRONT_DIRECTION && hasPattern(b, 'signs');
}

/**
 * 日光を鏡のように返す窓が、壁の表に出ていないか
 * @param b 建物
 * @param nx 壁の外向きの法線 X
 * @param ny 壁の外向きの法線 Y
 * @returns 出ていないなら true
 */
export function hidesGlass(b: CoveredBuilding, nx: number, ny: number): boolean {
  if (isBlindWall(b, nx, ny) || isSignWall(b, nx, ny)) return true;
  return Math.abs(frontness(b.facingRad, nx, ny)) > FRONT_DIRECTION && hasPattern(b, 'louver');
}
