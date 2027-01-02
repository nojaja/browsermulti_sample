import { type LaneNetwork, lanePointAt } from '../../../../domain/road/laneNetwork';
import { ROAD_WIDTH_METERS, roadHalfWidth } from '../../../../domain/road/profiles';
import { laneCenters } from '../../../../domain/road/roadLanes';
import type { MapProject, RoadProfileId } from '../../../../domain/schema/mapSchema';
import type { VehicleActor } from '../../VehicleActor';

/** 目的地マーカーの枠の最小の大きさ（一辺 m） */
export const MISSION_MARKER_SIZE_METERS = 7.0;

/** 目的地マーカーの枠（正方形） */
export interface MissionMarkerFrame {
  /** 枠の中心（車道上の目的地では車道の中心線上） */
  x: number;
  y: number;
  /** 枠の向き [rad] */
  yaw: number;
  /** 一辺 [m] */
  size: number;
}

/** 枠を決めるのに使う目的地 */
export interface MissionFrameTarget {
  destX: number;
  destY: number;
  destYaw: number;
  /** 決めてある枠（古いリプレイには無い） */
  marker?: MissionMarkerFrame;
}

/** 道路の幅を調べるのに使うマップの情報 */
export interface MissionRoadSource {
  readonly project: Pick<MapProject, 'edges'> | null;
  readonly laneNetwork: LaneNetwork | null;
}

/** 目的地がある車道の、その地点での中心・向き・幅 */
interface RoadCrossSection {
  x: number;
  y: number;
  yaw: number;
  width: number;
}

/**
 * 地点がある車道の中心・向き・幅を求める
 * @param source マップの情報
 * @param x ワールド X
 * @param y ワールド Y
 * @param yaw 目的地の向き [rad]
 * @returns 車道の断面（車道の上でなければ null）
 */
function findRoadCrossSection(source: MissionRoadSource, x: number, y: number, yaw: number): RoadCrossSection | null {
  const hit = source.laneNetwork?.nearestLane(x, y, yaw) ?? source.laneNetwork?.nearestLane(x, y);
  if (!hit) return null;
  const profile: RoadProfileId | undefined = source.project?.edges.find((e) => e.id === hit.path.edgeId)?.roadProfile;
  if (!profile || hit.dist > roadHalfWidth(profile)) return null;
  const lane = lanePointAt(hit.path, hit.s);
  // 車線は進行方向の左へずらしてあるので、右へ戻すと中心線になる
  const offset = laneCenters(profile)[hit.path.laneIndex] ?? 0;
  return {
    x: lane.x - Math.sin(lane.heading) * offset,
    y: lane.y + Math.cos(lane.heading) * offset,
    yaw: lane.heading,
    width: ROAD_WIDTH_METERS[profile],
  };
}

/**
 * 牽引中のトレーラーを含む車両の全長を返す
 * @param vehicle 対象車両
 * @param vehicles 全車両
 * @returns 全長 [m]
 */
export function missionVehicleLength(vehicle: VehicleActor, vehicles: ReadonlyMap<string, VehicleActor>): number {
  const trailer = vehicle.attachedTrailerId ? vehicles.get(vehicle.attachedTrailerId) : undefined;
  return vehicle.spec.lengthMeters + (trailer?.spec.lengthMeters ?? 0);
}

/**
 * 目的地マーカーの枠を決める（game_rules_and_master_data §4.6）
 * 車道の上なら車道いっぱいの幅、車体が長い車両なら全長が収まる大きさにする（最小 7m）。
 * @param source マップの情報
 * @param dest 目的地
 * @param dest.x ワールド X
 * @param dest.y ワールド Y
 * @param dest.yaw 向き [rad]
 * @param dest.kind 目的地の種別
 * @param vehicleLength 車両の全長 [m]
 * @returns 枠
 */
export function resolveMissionMarkerFrame(
  source: MissionRoadSource,
  dest: { x: number; y: number; yaw: number; kind: string },
  vehicleLength: number,
): MissionMarkerFrame {
  const road = dest.kind === 'road' ? findRoadCrossSection(source, dest.x, dest.y, dest.yaw) : null;
  const { x, y, yaw } = road ?? dest;
  return { x, y, yaw, size: Math.max(MISSION_MARKER_SIZE_METERS, road?.width ?? 0, vehicleLength) };
}

/** 目的地の種類（車を売る・NPC を乗せる・NPC を降ろす） */
export type MissionMarkerKind = 'sell' | 'pickup' | 'dropoff';

/**
 * ミッションの目的地の種類を返す（マーカーと矢印の色分けに使う）
 * タクシーは段階で、バスは乗客が乗っているかで、乗せる・降ろすを分ける。それ以外の車両は車を売る場所とみなす。
 * @param mission ミッション
 * @param mission.mode ミッション種別
 * @param mission.phase ミッションの段階
 * @param mission.onboardPassengerCount バスに乗っている人数
 * @returns 目的地の種類
 */
export function missionMarkerKindOf(mission: {
  mode: string;
  phase: string;
  onboardPassengerCount?: number;
}): MissionMarkerKind {
  const { mode, phase, onboardPassengerCount = 0 } = mission;
  if (mode === 'taxi') return phase === 'driving' || phase === 'alighting' ? 'dropoff' : 'pickup';
  if (mode === 'bus') return onboardPassengerCount > 0 ? 'dropoff' : 'pickup';
  return 'sell';
}

/**
 * ミッションの目的地マーカーの枠を返す
 * @param mission 目的地
 * @returns 枠（決めていなければ目的地を中心とした最小の枠）
 */
export function missionMarkerFrameOf(mission: MissionFrameTarget): MissionMarkerFrame {
  return (
    mission.marker ?? {
      x: mission.destX,
      y: mission.destY,
      yaw: mission.destYaw,
      size: MISSION_MARKER_SIZE_METERS,
    }
  );
}

/** 画面に出す目的地マーカー 1 つ分 */
export interface MissionMarkerView {
  /** 同じマーカーかを見分けるキー（場所が変わると別のマーカーになる） */
  key: string;
  kind: MissionMarkerKind;
  frame: MissionMarkerFrame;
  /** 高さ [m] */
  z: number;
  /** マーカーに添える文字（バスの「乗車数/上限」。無ければ null） */
  label: string | null;
}

/** 表示するマーカーを決めるのに使うミッション */
export interface MissionMarkerSource extends MissionFrameTarget {
  id: string;
  mode: string;
  phase: string;
  destZ: number;
  hasDestination: boolean;
  onboardPassengerCount?: number;
  passengerCapacity?: number;
  /** バスの乗車マーカーを置く停留所 */
  pickupStop?: { x: number; y: number; z: number; marker: MissionMarkerFrame };
}

/**
 * 画面上の矢印で指す目的地を返す（目的地が無く乗車マーカーだけ出ているバスでは、その停留所）
 * @param mission ミッション
 * @returns 指す場所と種類（無ければ null）
 */
export function missionArrowTargetOf(
  mission: MissionMarkerSource,
): { x: number; y: number; z: number; kind: MissionMarkerKind } | null {
  const { destX, destY, destZ, pickupStop } = mission;
  if (mission.hasDestination) return { x: destX, y: destY, z: destZ, kind: missionMarkerKindOf(mission) };
  return pickupStop ? { x: pickupStop.x, y: pickupStop.y, z: pickupStop.z, kind: 'pickup' } : null;
}

/**
 * ミッションで表示する目的地マーカーの一覧を返す（game_rules_and_master_data §4.7）
 * 乗客のいるバスは降車マーカーと乗車マーカーを同時に出し、同じ停留所なら降車マーカー 1 つにまとめる。
 * @param mission ミッション
 * @returns マーカーの一覧
 */
export function missionMarkersOf(mission: MissionMarkerSource): MissionMarkerView[] {
  const { pickupStop, passengerCapacity, onboardPassengerCount = 0 } = mission;
  const label = passengerCapacity === undefined ? null : `${onboardPassengerCount}/${passengerCapacity}`;
  const isPickupSeparate =
    pickupStop !== undefined &&
    !(mission.hasDestination && pickupStop.x === mission.destX && pickupStop.y === mission.destY);
  const views: MissionMarkerView[] = [];
  if (mission.hasDestination) {
    views.push({
      key: `${mission.id}:${mission.destX}:${mission.destY}`,
      kind: missionMarkerKindOf(mission),
      frame: missionMarkerFrameOf(mission),
      z: mission.destZ,
      label: isPickupSeparate ? null : label,
    });
  }
  if (isPickupSeparate) {
    views.push({
      key: `${mission.id}:${pickupStop.x}:${pickupStop.y}`,
      kind: 'pickup',
      frame: pickupStop.marker,
      z: pickupStop.z,
      label,
    });
  }
  return views;
}

/**
 * 地点が目的地に着いたとみなせる範囲にあるか（目的地からの半径内、または枠の中）
 * @param mission 目的地
 * @param x ワールド X
 * @param y ワールド Y
 * @param radius 目的地からの到着半径 [m]
 * @returns 着いたとみなせるなら true
 */
export function isAtMissionDestination(mission: MissionFrameTarget, x: number, y: number, radius: number): boolean {
  if (Math.hypot(x - mission.destX, y - mission.destY) <= radius) return true;
  const { marker } = mission;
  if (!marker) return false;
  const dx = x - marker.x;
  const dy = y - marker.y;
  const along = dx * Math.cos(marker.yaw) + dy * Math.sin(marker.yaw);
  const across = dy * Math.cos(marker.yaw) - dx * Math.sin(marker.yaw);
  return Math.max(Math.abs(along), Math.abs(across)) <= marker.size / 2;
}
