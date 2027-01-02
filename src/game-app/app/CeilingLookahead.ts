import * as THREE from 'three';
import {
  CEILING_LANE_STEP_METERS,
  CEILING_LANE_STEPS,
  type CeilingSamples,
  detectCameraOcclusion,
} from '../../map/shaders/SeeThroughShader';

/**
 * 進行方向と左右の天井（高架の床版など）の先読み（graphics_shadow_and_occlusion §2.3）
 *
 * 高架の下へ入る前から、道が覆われている所の真上だけを抜いておき、行き先と曲がる先の道を見えるようにする。
 */

/** 判定点の、足元からの高さ [m]（自機の判定点と同じ） */
const HEAD_HEIGHT = 0.8;
/** この速さより遅いときは、移動の向きではなく体・車体の向きを進行方向とみなす [m/s] */
const HEADING_MIN_SPEED = 0.5;

/** 路面が途切れたとみなす、1 点先での下がり [m]（高架の端の外は、道なりに進める先ではない） */
const LEVEL_BREAK_DROP = 3;

/** 調べる向き（進行方向からの角度 [rad]。前・左・右） */
const LOOKAHEAD_TURNS = [0, -Math.PI / 2, Math.PI / 2] as const;

/** 進行方向を決めるための動き */
interface Motion {
  vx: number;
  vy: number;
  angle: number;
}

/** 先読みに使うワールドの参照 */
export interface CeilingWorld {
  /** 地面・床版の高さ（hintZ に近い段を選ぶ） */
  getGroundElevationAt(x: number, y: number, hintZ?: number): number;
  /** 建物の中か（道なりに進めないので、その先は調べない） */
  isInsideBuilding(x: number, y: number): boolean;
}

const aheadPoint = new THREE.Vector3();
const abovePoint = new THREE.Vector3();

/**
 * 進行方向
 * @param motion 動き（車に乗っていれば車、徒歩なら自機）
 * @param motion.vx 速度の X 成分 [m/s]
 * @param motion.vy 速度の Y 成分 [m/s]
 * @param motion.angle 体・車体の向き [rad]
 * @returns 向き [rad]
 */
export function travelHeading({ vx, vy, angle }: Motion): number {
  return Math.hypot(vx, vy) > HEADING_MIN_SPEED ? Math.atan2(vy, vx) : angle;
}

/**
 * 進行方向と左右の、道を覆う天井を調べる
 * @param head 自機の頭の位置（ワールド座標）
 * @param heading 進行方向 [rad]
 * @param cameraY カメラの高さ [m]
 * @param world ワールドの参照
 * @param occluders 遮蔽物の候補
 * @returns 点ごとの路面と天井の有無
 */
export function sampleCeilings(
  head: THREE.Vector3,
  heading: number,
  cameraY: number,
  world: CeilingWorld,
  occluders: THREE.Object3D,
): CeilingSamples {
  const lanes = LOOKAHEAD_TURNS.map((turn) => sampleLane(head, heading + turn, cameraY, world, occluders));
  const steps = Array.from({ length: CEILING_LANE_STEPS }, (_, i) => i);
  return {
    heading,
    floors: steps.flatMap((i) => lanes.map((lane) => lane.floors[i])),
    covered: steps.flatMap((i) => lanes.map((lane) => isInRun(lane.covered, i))),
  };
}

/**
 * 隣の点も覆われているか（1 点だけなら信号機や街灯の腕とみなす）
 * @param covered 点ごとの、覆われているか
 * @param i 点の番号
 * @returns 天井とみなすなら true
 */
function isInRun(covered: readonly boolean[], i: number): boolean {
  return covered[i] && (covered[i - 1] || covered[i + 1] || false);
}

/**
 * 1 つの向きの点を調べる（建物に突き当たるか路面が途切れたら、その先は天井なしとする）
 * @param head 自機の頭の位置（ワールド座標）
 * @param heading 調べる向き [rad]
 * @param cameraY カメラの高さ [m]（これより上の物は画面に映らないので天井とみなさない）
 * @param world ワールドの参照
 * @param occluders 遮蔽物の候補
 * @returns 点に立ったときの頭の高さと、真上が覆われているか
 */
function sampleLane(
  head: THREE.Vector3,
  heading: number,
  cameraY: number,
  world: CeilingWorld,
  occluders: THREE.Object3D,
): Pick<CeilingSamples, 'floors' | 'covered'> {
  const [dx, dy] = [Math.cos(heading), Math.sin(heading)];
  const floors = Array.from({ length: CEILING_LANE_STEPS }, () => head.y);
  const covered = Array.from({ length: CEILING_LANE_STEPS }, () => false);
  let headY = head.y;
  for (let i = 0; i < CEILING_LANE_STEPS; i++) {
    const d = (i + 1) * CEILING_LANE_STEP_METERS;
    const [x, y] = [head.x + dx * d, head.z + dy * d];
    if (world.isInsideBuilding(x, y)) return { floors: floors.fill(headY, i), covered };
    const nextY = world.getGroundElevationAt(x, y, headY) + HEAD_HEIGHT;
    // 高い高架の端の外を地上の高さで調べると、自機より低い高架まで天井とみなしてしまう
    if (headY - nextY > LEVEL_BREAK_DROP) return { floors: floors.fill(headY, i), covered };
    headY = nextY;
    floors[i] = headY;
    aheadPoint.set(x, headY, y);
    // 真上から見下ろして調べる（カメラからの斜めの視線では、道の脇の建物にも当たる）
    covered[i] = detectCameraOcclusion(abovePoint.set(x, cameraY, y), aheadPoint, occluders, true);
  }
  return { floors, covered };
}
