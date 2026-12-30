import { type LaneNetwork, lanePointAt } from '../../../../domain/road/laneNetwork';
import { VEHICLES } from '../../constants';
import type { VehicleActor } from '../../VehicleActor';
import type { IWorldState } from '../../WorldTypes';
import { wheelbaseOf } from './FrontWheelSteering';
import { isAboveStreet } from './VehicleLevels';

/**
 * 車線維持の軽い補正（vehicle_physics §3.3.2）
 * 少し先の位置が車線の中央に来るよう、運転者の舵へ弱い舵を足す。
 */

/** 補正を始める速さ [m/s]（駐車・切り返しの邪魔をしない） */
const MIN_SPEED = 4;
/** 先を見る時間 [s] と最短距離 [m] */
const LOOKAHEAD_SEC = 0.6;
const MIN_LOOKAHEAD = 5;
/** 車線の中央からこれ以上離れていれば、車線を走っていないとみなす [m] */
const MAX_LANE_OFFSET = 2.2;
/** 車線との向きの差がこれ以上なら、曲がる・横切るつもりとみなす [rad] */
const MAX_HEADING_DIFF = Math.PI / 6;
/** 補正で車体が向きを変える速さの上限 [rad/s] */
const MAX_YAW_RATE = 0.45;
/** 運転者の舵がこの大きさになると補正をやめる（そこまでは比例して弱める） */
const DRIVER_STEER_FULL = 0.5;

/** 補正に使うワールドの参照 */
type LaneAssistWorld = Pick<IWorldState, 'laneNetwork' | 'expresswayLanes' | 'getGroundElevationAt'>;

/**
 * 車のいる段の車線網
 * @param world ワールド
 * @param v 車両
 * @returns 車線網（無ければ null）
 */
function laneNetworkFor(world: LaneAssistWorld, v: VehicleActor): LaneNetwork | null {
  if (world.expresswayLanes && isAboveStreet(world, v)) return world.expresswayLanes.deck;
  return world.laneNetwork ?? null;
}

/**
 * 少し先の位置から見た、車線の中央までの横のずれ
 * @param net 車線網
 * @param v 車両
 * @param ahead 先を見る距離 [m]
 * @returns ずれ [m]（正なら右へ寄せる）。車線を走っていなければ 0
 */
function lateralErrorAhead(net: LaneNetwork, v: VehicleActor, ahead: number): number {
  const x = v.x + Math.cos(v.angle) * ahead;
  const y = v.y + Math.sin(v.angle) * ahead;
  const hit = net.nearestLane(x, y, v.angle);
  if (!hit || hit.dist > MAX_LANE_OFFSET) return 0;
  const lane = lanePointAt(hit.path, hit.s);
  if (Math.cos(lane.heading - v.angle) < Math.cos(MAX_HEADING_DIFF)) return 0;
  return (lane.y - y) * Math.cos(lane.heading) - (lane.x - x) * Math.sin(lane.heading);
}

/**
 * 車線の中央へ寄せるために足す舵
 * @param world ワールド
 * @param v 運転中の車両
 * @param steer 運転者の舵（-1〜1）
 * @param forwardSpeed 前進の速さ [m/s]
 * @returns 足す舵（-1〜1 の単位。補正しないときは 0）
 */
export function laneAssistSteer(world: LaneAssistWorld, v: VehicleActor, steer: number, forwardSpeed: number): number {
  const weight = 1 - Math.abs(steer) / DRIVER_STEER_FULL;
  if (forwardSpeed < MIN_SPEED || weight <= 0) return 0;
  const net = laneNetworkFor(world, v);
  if (!net) return 0;
  const ahead = Math.max(MIN_LOOKAHEAD, forwardSpeed * LOOKAHEAD_SEC);
  const wanted = (2 * forwardSpeed * lateralErrorAhead(net, v, ahead)) / (ahead * ahead);
  const yawRate = Math.max(-MAX_YAW_RATE, Math.min(MAX_YAW_RATE, wanted));
  const { lengthMeters, turnRate } = VEHICLES[v.category];
  // 舵いっぱいのときに車体が向きを変える速さ（frontWheelAngle と同じ上限）で割り、舵の大きさへ直す
  return (weight * yawRate) / Math.min(turnRate, forwardSpeed / wheelbaseOf(lengthMeters));
}
