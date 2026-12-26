/**
 * 車で乗り入れる施設と、その周りに空ける範囲
 */

/** 乗り入れる施設（建物を重ねない配置オブジェクト）の種類 */
export const DRIVE_IN_FACILITY_KINDS: ReadonlySet<string> = new Set(['paint_shop', 'crusher']);

/** 施設の周りに建物を生成しない半径 [m] */
export const FACILITY_CLEARANCE_METERS = 6;

/** 地下鉄の出入口の中心から、建物を生成しない半径 [m] */
export const SUBWAY_ENTRANCE_CLEARANCE_METERS = 3.8;

/**
 * 配置オブジェクトの周りに建物を生成しない半径
 * @param kind 種類
 * @returns 半径 [m]（建物と重なってよい種類なら undefined）
 */
export function buildingClearanceOf(kind: string): number | undefined {
  if (kind === 'subway_entrance') return SUBWAY_ENTRANCE_CLEARANCE_METERS;
  return DRIVE_IN_FACILITY_KINDS.has(kind) ? FACILITY_CLEARANCE_METERS : undefined;
}
