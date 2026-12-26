import type { IWorldState } from '../../WorldTypes';

/**
 * 立体交差での段の違い（npc_vehicle_ai.md §7.7）
 * 高架の上と下は平面では重なるので、当たり・回避・攻撃の相手を高さで分ける。
 */

/** 高さがこれ以上違えば、立体交差の別の道にいるとみなす [m]（背の高い車の屋根に乗った人は同じ道にいる） */
export const OTHER_LEVEL_Z = 4.5;
/** 街の地面からこれ以上高ければ、高架の上にいるとみなす [m]（跳んでいる人・浮いた車は含めない高さ） */
const DECK_LIFT = 3.5;

/** 位置と高さ */
interface Positioned {
  x: number;
  y: number;
  z: number;
}

/**
 * 2 つの高さが立体交差の別の段か
 * @param a 高さ [m]
 * @param b 高さ [m]
 * @returns 別の段なら true
 */
export function isOtherLevel(a: number, b: number): boolean {
  return Math.abs(a - b) >= OTHER_LEVEL_Z;
}

/**
 * 高架の上にいるか（地面の起伏に左右されないよう、真下の街の地面からの高さで見る）
 * @param world ワールド
 * @param at 位置と高さ
 * @returns 高架の上なら true
 */
export function isAboveStreet(world: Pick<IWorldState, 'getGroundElevationAt'>, at: Positioned): boolean {
  return at.z - world.getGroundElevationAt(at.x, at.y) >= DECK_LIFT;
}
