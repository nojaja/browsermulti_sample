/**
 * 地下鉄の出入口（roppongi_plateau_map §6.4）
 *
 * 歩道のすぐ裏に置く、上屋と下り階段の小さな構造物。中へは入れず、全体を 1 つの箱として当たり判定にする。
 */
import type { MapProject } from '../schema/mapSchema';
import { type GlowQuad, poolQuad } from '../vfx/nightLights';
import type { ShadowCaster } from './projectedShadow';

/** 出入口の長さ（階段の向き）・幅・上屋の上端の高さ [m] */
export const SUBWAY_ENTRANCE_LENGTH = 6.4;
export const SUBWAY_ENTRANCE_WIDTH = 2.6;
export const SUBWAY_ENTRANCE_HEIGHT = 2.8;
/** 上屋の長さ（奥側）[m]。残りは空が見える階段になる */
export const SUBWAY_ROOF_LENGTH = 3.4;
/** 夜に出入口の前を照らす光の、口からの距離・半径・色 */
const POOL_REACH = 0.8;
const POOL_RADIUS = 4;
const POOL_LIFT = 0.12;
const POOL_RGB: readonly [number, number, number] = [0.3, 0.31, 0.32];

/** 出入口 1 か所 */
export interface SubwayEntrance {
  /** 平面の中心 */
  x: number;
  y: number;
  /** 床の高さ（足元の地面のうち最も高い所）[m] */
  z: number;
  /** 足元の地面のうち最も低い所 [m]（坂で浮かないよう、ここまで基礎を下ろす） */
  footZ: number;
  /** 口の向き [rad] */
  angle: number;
  stationName: string;
}

/**
 * 出入口の中の位置を、ワールド座標にする
 * @param e 中心と口の向き
 * @param along 口の向きの距離 [m]
 * @param across 横の距離 [m]
 * @returns 位置
 */
export function entrancePoint(
  e: Pick<SubwayEntrance, 'x' | 'y' | 'angle'>,
  along: number,
  across: number,
): [number, number] {
  const [ux, uy] = [Math.cos(e.angle), Math.sin(e.angle)];
  return [e.x + ux * along - uy * across, e.y + uy * along + ux * across];
}

/**
 * 出入口の平面の四隅
 * @param e 中心と口の向き
 * @returns 四隅
 */
export function entranceFootprint(e: Pick<SubwayEntrance, 'x' | 'y' | 'angle'>): Array<[number, number]> {
  const [l, w] = [SUBWAY_ENTRANCE_LENGTH / 2, SUBWAY_ENTRANCE_WIDTH / 2];
  return [entrancePoint(e, -l, -w), entrancePoint(e, l, -w), entrancePoint(e, l, w), entrancePoint(e, -l, w)];
}

/**
 * マップの配置物から、地下鉄の出入口を取り出す
 * @param project マップ
 * @param groundAt 地面の高さ
 * @returns 出入口
 */
export function planSubwayEntrances(
  project: Pick<MapProject, 'objects'>,
  groundAt: (x: number, y: number) => number,
): SubwayEntrance[] {
  return (project.objects ?? [])
    .filter((o) => o.kind === 'subway_entrance')
    .map((o): SubwayEntrance => {
      const at = { x: o.x, y: o.y, angle: o.rotationRad ?? 0 };
      const ground = entranceFootprint(at).map(([x, y]) => groundAt(x, y));
      const z = o.heightMode === 'manual' ? o.z : Math.max(...ground);
      return { ...at, z, footZ: Math.min(z, ...ground), stationName: o.stationName ?? '' };
    });
}

/**
 * 出入口の影を落とす物体（奥の上屋の下は壁で囲まれているため、上屋の長さの箱として扱う）
 * @param e 出入口
 * @returns 影を落とす物体
 */
export function subwayEntranceShadowCaster(e: SubwayEntrance): ShadowCaster {
  const [back, front] = [-SUBWAY_ENTRANCE_LENGTH / 2, SUBWAY_ROOF_LENGTH - SUBWAY_ENTRANCE_LENGTH / 2];
  const w = SUBWAY_ENTRANCE_WIDTH / 2;
  return {
    polygon: [
      entrancePoint(e, back, -w),
      entrancePoint(e, front, -w),
      entrancePoint(e, front, w),
      entrancePoint(e, back, w),
    ],
    height: SUBWAY_ENTRANCE_HEIGHT,
  };
}

/**
 * 夜に出入口の前の路面を照らす光
 * @param e 出入口
 * @param groundAt 地面の高さ
 * @returns 光だまり
 */
export function subwayEntranceGlow(e: SubwayEntrance, groundAt: (x: number, y: number) => number): GlowQuad {
  const [x, y] = entrancePoint(e, SUBWAY_ENTRANCE_LENGTH / 2 + POOL_REACH, 0);
  return poolQuad(x, y, groundAt(x, y) + POOL_LIFT, POOL_RADIUS, POOL_RGB);
}
