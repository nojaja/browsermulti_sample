import type { RoadProfileId, SidewalkPatternId } from '../schema/mapSchema';

/** 道路断面プロファイルごとの車道全幅（m） */
export const ROAD_WIDTH_METERS: Record<RoadProfileId, number> = {
  R1_1L: 3.5,
  R1_2L: 6.5,
  R2_4L: 13.0,
  R3_4L_MED: 16.0,
  R4_6L_MED: 22.5,
};

/** 歩道パターンごとの歩道幅（m） */
export const SIDEWALK_WIDTH_METERS: Record<SidewalkPatternId, number> = {
  S1_STANDARD: 2.5,
  S2_BOULEVARD: 4.5,
  S3_COMMERCIAL: 4.5,
  S4_ARCADE: 3.5,
  S5_WATERFRONT: 3.0,
};

/** 道路断面プロファイルごとの車線数（浅角度交差点で曲げる枝の選択に使う） */
export const ROAD_LANE_COUNT: Record<RoadProfileId, number> = {
  R1_1L: 1,
  R1_2L: 2,
  R2_4L: 4,
  R3_4L_MED: 4,
  R4_6L_MED: 6,
};

/**
 * 車道半幅
 * @param profile 道路断面プロファイル
 * @returns 車道半幅（m）
 */
export function roadHalfWidth(profile: RoadProfileId): number {
  return ROAD_WIDTH_METERS[profile] * 0.5;
}
