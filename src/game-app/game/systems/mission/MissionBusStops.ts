import { type BusStopPlacement, planBusStops } from '../../../../domain/road/busStops';
import type { MapProject } from '../../../../domain/schema/mapSchema';
import type { VehicleActor } from '../../VehicleActor';
import { isInsidePlayableArea, resolveMissionArea } from './MissionDestinations';
import type { BusPickupStop, MissionDestinationCandidate, MissionWorldPort } from './MissionTypes';

/** バス停での停車判定半径（m） */
export const BUS_STOP_STOP_RADIUS_METERS = 10.0;

/** 同一車線の進行方向停留所とみなす最大横方向ズレ（m） */
const BUS_SAME_LANE_MAX_LATERAL_METERS = 6.5;

/** バス停の次停留所候補の最小・最大距離（m） */
const BUS_NEXT_STOP_MIN_DIST_METERS = 40.0;

const BUS_NEXT_STOP_MAX_DIST_METERS = 420.0;

/** 同一進行方向の停留所とみなす方向ベクトル内積の最小値（約±60°以内） */
const BUS_SAME_DIR_COS_MIN = 0.5;

/**
 * 停留所を目的地の候補の形にする。
 * @param stop 停留所
 * @returns 停車位置を中心とした目的地
 */
export function busStopDestination(stop: BusStopPlacement): MissionDestinationCandidate {
  return { x: stop.bayCenterX, y: stop.bayCenterY, yaw: stop.headingRad, kind: 'road' };
}

/** バスのミッションで使う停留所の一覧と、次の停留所の探索 */
export class MissionBusStops {
  /** 停留所一覧を算出したプロジェクト */
  private cachedBusStopsProject: MapProject | null = null;
  private cachedBusStops: BusStopPlacement[] = [];

  /** @param port ワールド読み取りポート */
  constructor(private readonly port: MissionWorldPort) {}

  /**
   * 停留所が進行方向の前方にあり、同じ向きか。
   * @param stop 停留所
   * @param vehicle バス車両
   * @returns 前方なら true
   */
  isBusStopAhead(stop: BusPickupStop, vehicle: VehicleActor): boolean {
    const dirX = Math.cos(vehicle.angle);
    const dirY = Math.sin(vehicle.angle);
    if (Math.cos(stop.yaw) * dirX + Math.sin(stop.yaw) * dirY < BUS_SAME_DIR_COS_MIN) return false;
    return (stop.x - vehicle.x) * dirX + (stop.y - vehicle.y) * dirY >= 0;
  }

  /**
   * 乗車マーカーを置く停留所を探す。今いる停留所を優先し、無ければ進行方向の最寄りの停留所を選ぶ。
   * @param vehicle バス車両
   * @returns 停留所（無ければ null）
   */
  findPickupBusStop(vehicle: VehicleActor): BusStopPlacement | null {
    const here = this.findNearbyBusStop(vehicle.x, vehicle.y);
    if (here && this.isSameDirectionBusStop(here, Math.cos(vehicle.angle), Math.sin(vehicle.angle))) return here;
    return this.findNextBusStopByFilter(vehicle, () => true, 0);
  }

  /**
   * 向きを問わず、今の停留所以外で最も近い停留所を探す（終点で折り返すときの降車地点に使う）。
   * @param vehicle バス車両
   * @param excludeKey 除外する停留所キー
   * @returns 停留所（無ければ null）
   */
  findNearestOtherBusStop(vehicle: VehicleActor, excludeKey: string | undefined): BusStopPlacement | null {
    const { bounds, margin } = resolveMissionArea(this.port);
    let best: { stop: BusStopPlacement; dist: number } | null = null;
    for (const stop of this.getBusStops()) {
      const dist = Math.hypot(stop.bayCenterX - vehicle.x, stop.bayCenterY - vehicle.y);
      if (dist < BUS_NEXT_STOP_MIN_DIST_METERS || this.busStopKey(stop) === excludeKey) continue;
      if (!isInsidePlayableArea(stop.bayCenterX, stop.bayCenterY, bounds, margin)) continue;
      best = this.pickCloserBusStop(best, stop, dist);
    }
    return best?.stop ?? null;
  }

  /**
   * マップ上のバス停一覧をキャッシュ付きで取得する。
   * @returns バス停配置リスト
   */
  private getBusStops(): BusStopPlacement[] {
    if (!this.port.project) return [];
    if (this.cachedBusStopsProject !== this.port.project) {
      this.cachedBusStopsProject = this.port.project;
      this.cachedBusStops = planBusStops(this.port.project, (x, y) => this.port.getGroundElevationAt(x, y));
    }
    return this.cachedBusStops;
  }

  /**
   * バス停の一意キーを返す。
   * @param stop バス停
   * @returns キー文字列
   */
  busStopKey(stop: BusStopPlacement): string {
    return `${stop.edgeId}:${stop.dir}:${Math.round(stop.zoneCenterS)}`;
  }

  /**
   * 指定座標から停車判定半径内にある最寄りのバス停を探す。
   * @param x X座標
   * @param y Y座標
   * @returns 最寄りバス停（無ければ null）
   */
  findNearbyBusStop(x: number, y: number): BusStopPlacement | null {
    let best: BusStopPlacement | null = null;
    let bestDistSq = BUS_STOP_STOP_RADIUS_METERS * BUS_STOP_STOP_RADIUS_METERS;
    for (const stop of this.getBusStops()) {
      const dx = stop.bayCenterX - x;
      const dy = stop.bayCenterY - y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= bestDistSq) {
        bestDistSq = d2;
        best = stop;
      }
    }
    return best;
  }

  /**
   * バス停が進行方向と同じ向きかつ前方候補として適切か判定する。
   * @param dx 相対X
   * @param dy 相対Y
   * @param dist 距離 [m]
   * @param dirX 進行方向X
   * @param dirY 進行方向Y
   * @returns 前方候補なら true
   */
  private isForwardBusStopCandidate(dx: number, dy: number, dist: number, dirX: number, dirY: number): boolean {
    const dot = (dx * dirX + dy * dirY) / dist;
    return dot >= 0.25 && dist <= BUS_NEXT_STOP_MAX_DIST_METERS;
  }

  /**
   * バス停の向きが車両の進行方向と同じ向きかを判定する。
   * @param stop 停留所
   * @param dirX 車両進行方向X
   * @param dirY 車両進行方向Y
   * @returns 同じ進行方向の停留所なら true
   */
  private isSameDirectionBusStop(stop: BusStopPlacement, dirX: number, dirY: number): boolean {
    return Math.cos(stop.headingRad) * dirX + Math.sin(stop.headingRad) * dirY >= BUS_SAME_DIR_COS_MIN;
  }

  /**
   * 距離が短ければ最良候補を差し替える。
   * @param current 現在の最良候補
   * @param stop 候補バス停
   * @param dist 候補までの距離 [m]
   * @returns 更新後の最良候補
   */
  private pickCloserBusStop(
    current: { stop: BusStopPlacement; dist: number } | null,
    stop: BusStopPlacement,
    dist: number,
  ): { stop: BusStopPlacement; dist: number } {
    return !current || dist < current.dist ? { stop, dist } : current;
  }

  /**
   * 進行方向の次の停留所を選定する（直近巡回済みの停留所を除外し、同じ進行方向かつ前方優先で選ぶ）。
   * すべての停留所が履歴に入って候補が無い場合のみ、現在停留所だけ除外してフォールバックする。
   * @param vehicle バス車両
   * @param excludeKey 除外する現在停留所キー（無ければ undefined）
   * @param recentKeys 直近巡回済み停留所キー配列（無ければ undefined）
   * @returns 次の停留所（無ければ null）
   */
  pickNextBusStop(
    vehicle: VehicleActor,
    excludeKey: string | undefined,
    recentKeys: readonly string[] | undefined,
  ): BusStopPlacement | null {
    const recentSet = new Set(recentKeys);
    const nonRecent = this.findNextBusStopByFilter(
      vehicle,
      (key) => key !== excludeKey && !recentSet.has(key),
      BUS_NEXT_STOP_MIN_DIST_METERS,
    );
    if (nonRecent) return nonRecent;
    return this.findNextBusStopByFilter(vehicle, (key) => key !== excludeKey, BUS_NEXT_STOP_MIN_DIST_METERS);
  }

  /**
   * 同じ進行方向と判定済みのバス停が、同じ車線かつ進行方向前方に位置するかを判定する。
   * @param stop 停留所（呼び出し側で isSameDirectionBusStop を満たしたもの）
   * @param vehicle バス車両
   * @param dirX 車両進行方向X
   * @param dirY 車両進行方向Y
   * @returns 同じ車線の進行方向停留所なら true
   */
  private isSameLaneForwardBusStop(stop: BusStopPlacement, vehicle: VehicleActor, dirX: number, dirY: number): boolean {
    const dx = stop.bayCenterX - vehicle.x;
    const dy = stop.bayCenterY - vehicle.y;
    const forward = dx * dirX + dy * dirY;
    if (forward < 0) return false;
    const lateral = Math.abs(-dy * dirX + dx * dirY);
    return lateral <= BUS_SAME_LANE_MAX_LATERAL_METERS;
  }

  /**
   * 指定キーフィルタを満たす同じ車線・進行方向の停留所の中から最も近い停留所を探す。
   * @param vehicle バス車両
   * @param allowKey 停留所キー許可述語
   * @param minDist 最小距離 [m]
   * @returns 次の停留所（無ければ null）
   */
  private findNextBusStopByFilter(
    vehicle: VehicleActor,
    allowKey: (key: string) => boolean,
    minDist: number,
  ): BusStopPlacement | null {
    const { bounds, margin } = resolveMissionArea(this.port);
    const dirX = Math.cos(vehicle.angle);
    const dirY = Math.sin(vehicle.angle);
    let bestSameLane: { stop: BusStopPlacement; dist: number } | null = null;
    let bestSameDir: { stop: BusStopPlacement; dist: number } | null = null;

    for (const stop of this.getBusStops()) {
      const isValid =
        this.isSameDirectionBusStop(stop, dirX, dirY) &&
        isInsidePlayableArea(stop.bayCenterX, stop.bayCenterY, bounds, margin) &&
        // キーは文字列を組み立てるため、残った停留所だけで調べる
        allowKey(this.busStopKey(stop));
      if (!isValid) continue;
      const dx = stop.bayCenterX - vehicle.x;
      const dy = stop.bayCenterY - vehicle.y;
      const dist = Math.hypot(dx, dy);
      if (dist < minDist) continue;
      if (this.isSameLaneForwardBusStop(stop, vehicle, dirX, dirY)) {
        bestSameLane = this.pickCloserBusStop(bestSameLane, stop, dist);
      } else if (this.isForwardBusStopCandidate(dx, dy, dist, dirX, dirY)) {
        bestSameDir = this.pickCloserBusStop(bestSameDir, stop, dist);
      }
    }
    return bestSameLane?.stop ?? bestSameDir?.stop ?? null;
  }
}
