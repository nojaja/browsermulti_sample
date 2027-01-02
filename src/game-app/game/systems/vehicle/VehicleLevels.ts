import type { GuardEntity, IWorldState } from '../../WorldTypes';

/**
 * 立体交差での段の違い（npc_vehicle_ai.md §7.7）
 * 高架の上と下は平面では重なるので、当たり・回避・攻撃の相手を高さで分ける。
 */

/** 高さがこれ以上違えば、立体交差の別の道にいるとみなす [m]（背の高い車の屋根に乗った人は同じ道にいる） */
export const OTHER_LEVEL_Z = 4.5;
/** 街の地面からこれ以上高ければ、高架の上にいるとみなす [m]（跳んでいる人・浮いた車は含めない高さ） */
const DECK_LIFT = 3.5;

/** 足元からこれ以上高ければ、跳んでいて地上の人と触れないとみなす [m] */
const OFF_FLOOR_LIFT = 1;
/** 床版と街の地面を別の面とみなす高さの差 [m] */
const DECK_EPSILON = 0.05;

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

/**
 * 足元が高架や屋上のとき、その床の高さを調べる（弾・炎・血を、起きた段に出すため）
 * @param world ワールド
 * @param at 位置と高さ
 * @returns 床の高さ [m]。街の地面に立っていれば undefined
 */
export function deckLevelOf(world: Pick<IWorldState, 'getGroundElevationAt'>, at: Positioned): number | undefined {
  const floor = world.getGroundElevationAt(at.x, at.y, at.z);
  return floor > world.getGroundElevationAt(at.x, at.y) + DECK_EPSILON ? floor : undefined;
}

/**
 * ある段で起きた攻撃が、相手のいる段に届くか（高架の上は上だけ、街は街だけ）
 * @param world ワールド
 * @param at 攻撃の位置
 * @param at.x X 座標
 * @param at.y Y 座標
 * @param deckZ 攻撃が起きた床の高さ [m]（街なら undefined）
 * @param target 相手の位置と高さ
 * @returns 届くなら true
 */
export function reachesLevel(
  world: Pick<IWorldState, 'getGroundElevationAt'>,
  at: { x: number; y: number },
  deckZ: number | undefined,
  target: Positioned,
): boolean {
  const upper = deckZ !== undefined && isAboveStreet(world, { x: at.x, y: at.y, z: deckZ });
  return isAboveStreet(world, target) === upper;
}

/**
 * 跳ぶ・吹き飛ぶなどで足元の床から離れているか（床はいる段で測る）
 * @param world ワールド
 * @param at 位置と高さ
 * @returns 離れていれば true
 */
export function isOffFloor(world: Pick<IWorldState, 'getGroundElevationAt'>, at: Positioned): boolean {
  if (at.z - world.getGroundElevationAt(at.x, at.y) < OFF_FLOOR_LIFT) return false;
  return at.z - world.getGroundElevationAt(at.x, at.y, at.z) >= OFF_FLOOR_LIFT;
}

/**
 * 護衛の足元の高さ（護衛は高さを持たないため、主のいる段の床で測る）
 * @param world ワールド
 * @param guard 護衛
 * @returns 高さ [m]
 */
export function guardFloorZ(
  world: Pick<IWorldState, 'getGroundElevationAt' | 'players'>,
  guard: Pick<GuardEntity, 'x' | 'y' | 'ownerId'>,
): number {
  return world.getGroundElevationAt(guard.x, guard.y, world.players.get(guard.ownerId)?.z);
}
