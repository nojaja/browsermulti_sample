import type { BusStopPlacement } from '../../../../domain/road/busStops';
import { CHUNK_METERS } from '../../../../domain/schema/mapSchema';
import type { VehicleActor } from '../../VehicleActor';
import { passengerCapacityOf, passengerRoomOf, takePassengers } from '../../VehicleOccupants';
import type { HudNoticeEvent } from '../../WorldTypes';
import { BUS_STOP_STOP_RADIUS_METERS, busStopDestination, MissionBusStops } from './MissionBusStops';
import { pickMissionDestination } from './MissionDestinations';
import { isAtMissionDestination } from './MissionMarkerFrame';
import { MISSION_NPC_BOARD_INTERVAL_SEC, MissionPassengers } from './MissionPassengers';
import { computeVehicleMissionReward } from './MissionRules';
import { MissionStopPlacement } from './MissionStopPlacement';
import type {
  BusPickupStop,
  MissionDestinationCandidate,
  MissionWorldPort,
  VehicleMissionEvent,
  VehicleMissionPhase,
  VehicleMissionState,
} from './MissionTypes';

/** タクシー・停車とみなす速度上限（m/s） */
export const TAXI_STOP_SPEED_MPS = 1.2;

/** バス乗車時にスポーン／合流させる乗客数の最小・最大 */
export const BUS_BOARDING_MIN_COUNT = 2;

export const BUS_BOARDING_MAX_COUNT = 4;

/** バス乗客探索半径（m） */
const BUS_NEARBY_NPC_RADIUS_METERS = 18.0;

/** 乗車マーカーを出している間に、もっと近い停留所が無いかを調べ直す間隔（秒） */
const BUS_PICKUP_SEARCH_INTERVAL_SEC = 0.5;

/** 乗客を降ろす地点が見つからなかったときに選び直すまでの秒数 */
export const DROPOFF_RETRY_SEC = 1.0;

/** 乗客を降ろす地点までの最小距離の候補（m）。狭いマップで見つからなければ順に縮める */
const PASSENGER_DESTINATION_MIN_DISTANCES_METERS = [CHUNK_METERS, CHUNK_METERS / 2, CHUNK_METERS / 4, 20] as const;

/** 一度巡回した停留所をしばらく目的地にしない履歴件数 */
export const BUS_RECENT_STOP_COOLDOWN_COUNT = 5;

/** タクシー乗客の降車完了所要時間（秒） */
export const TAXI_ALIGHT_DURATION_SEC = 1.2;

/** バスの乗降処理と車両ミッション共通の目的地・報酬管理。 */
export abstract class BusMissions {
  /** vehicleId -> ミッション状態 */
  readonly activeMissions = new Map<string, VehicleMissionState>();
  readonly recentEvents: VehicleMissionEvent[] = [];
  protected readonly passengers: MissionPassengers;
  /** タクシー・バスで降車した NPC の ID。再乗車防止の記録を乗降処理と共有する。 */
  readonly alightedTaxiNpcIds: Set<string>;
  /** 停留所の一覧と探索 */
  private readonly busStops: MissionBusStops;
  protected readonly placement: MissionStopPlacement;

  /**
   * @param port ワールド状態アクセスポート
   */
  constructor(protected readonly port: MissionWorldPort) {
    this.busStops = new MissionBusStops(port);
    this.placement = new MissionStopPlacement(port);
    this.passengers = new MissionPassengers(port);
    this.alightedTaxiNpcIds = this.passengers.alightedIds;
  }

  /**
   * ミッションの目的地（マーカー）を設定する。
   * @param mission ミッション状態
   * @param vehicle 対象車両
   * @param dest 目的地
   * @param destZ 目的地の高さ
   */
  protected setMissionDestination(
    mission: VehicleMissionState,
    vehicle: VehicleActor,
    dest: MissionDestinationCandidate,
    destZ: number,
  ): void {
    mission.startX = vehicle.x;
    mission.startY = vehicle.y;
    mission.destX = dest.x;
    mission.destY = dest.y;
    mission.destZ = destZ;
    mission.destYaw = dest.yaw;
    mission.destKind = dest.kind;
    mission.marker = this.placement.resolveMarkerFrame(vehicle, dest);
    mission.distanceMeters = Math.hypot(dest.x - vehicle.x, dest.y - vehicle.y);
    mission.phaseElapsedSec = 0;
    mission.hasDestination = true;
  }

  /**
   * 乗客を降ろす地点を選ぶ。1 チャンク以上離れた地点が無いマップでは、近い地点からも選ぶ。
   * @param vehicle 対象車両
   * @returns 降車地点（候補が無ければ null）
   */
  protected pickPassengerDestination(vehicle: VehicleActor): MissionDestinationCandidate | null {
    for (const minDistance of PASSENGER_DESTINATION_MIN_DISTANCES_METERS) {
      const dest = pickMissionDestination(this.port, vehicle.x, vehicle.y, minDistance);
      if (dest) return dest;
    }
    return null;
  }

  /**
   * タクシー目的地停車時の乗客降車フェーズ開始。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  /**
   * 降車フェーズへ遷移し、報酬対象と車両 HP 比率を記録する。
   * @param mission ミッション状態
   * @param vehicle 対象車両
   */
  protected enterAlightingPhase(mission: VehicleMissionState, vehicle: VehicleActor): void {
    mission.phase = 'alighting';
    mission.phaseElapsedSec = 0;
    mission.rewardPlayerId = mission.activePlayerId;
    mission.lockedHpRatio = vehicle.maxHp > 0 ? Math.max(0, Math.min(1, vehicle.hp / vehicle.maxHp)) : 0;
  }

  /**
   * バスミッションの1ティック更新（game_rules_and_master_data §4.7）。
   * - 乗車マーカーは進行方向の最寄りの停留所に置き、そこで停車している間は定員に達するまで市民を乗せ続ける。
   * - 乗客がいる間は降車マーカーも置き、そこで停車するとランダムな人数が降りて報酬が入る。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @param dt 経過時間（秒）
   */
  protected stepBusMission(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    if (mission.phase === 'waiting_passenger') this.stepBusWaitingPassenger(mission, vehicle, dt);
    else if (mission.phase === 'alighting') this.stepBusAlighting(mission, vehicle, dt);
    else this.stepBusCruise(mission, vehicle);
    this.refreshBusTargets(mission, vehicle, dt);
  }

  /**
   * 走行中・待機中のバスの停車を調べ、降車地点なら降車、乗車マーカーの停留所なら乗車を始める。
   * @param mission ミッション状態
   * @param vehicle バス車両
   */
  private stepBusCruise(mission: VehicleMissionState, vehicle: VehicleActor): void {
    if (!mission.activePlayerId || Math.hypot(vehicle.vx, vehicle.vy) > TAXI_STOP_SPEED_MPS) return;
    const canAlight = mission.hasDropoff && vehicle.passengers.length > 0;
    if (canAlight && isAtMissionDestination(mission, vehicle.x, vehicle.y, BUS_STOP_STOP_RADIUS_METERS)) {
      this.beginBusAlighting(mission, vehicle);
      return;
    }
    this.beginBusBoarding(mission, vehicle);
  }

  /**
   * バスの乗車マーカー・降車マーカー・段階を、今の位置と実際の乗客に合わせる。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @param dt 経過時間（秒）
   */
  protected refreshBusTargets(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    const onboard = vehicle.passengers.length;
    mission.passengerCapacity = passengerCapacityOf(vehicle);
    mission.onboardPassengerCount = onboard;
    if (!mission.activePlayerId) return;
    this.refreshBusPickupStop(mission, vehicle, dt);
    // 降車中は、報酬の計算が終わるまで目的地を変えない
    if (mission.phase === 'alighting') return;
    const { phaseElapsedSec } = mission;
    if (onboard > 0) this.ensureBusDropoff(mission, vehicle, dt);
    else this.pointBusToPickupStop(mission, vehicle);
    mission.phaseElapsedSec = phaseElapsedSec;
    if (mission.phase !== 'waiting_passenger') mission.phase = this.resolveBusCruisePhase(mission, vehicle);
  }

  /**
   * 乗り降りしていないバスの段階を返す。空のまま停留所で市民を待っている間と、目的地が無い間は待機とする。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @returns 段階
   */
  private resolveBusCruisePhase(mission: VehicleMissionState, vehicle: VehicleActor): VehicleMissionPhase {
    if (!mission.hasDestination) return 'idle_taxi';
    const { pickupStop } = mission;
    const hasVisited = pickupStop !== undefined && pickupStop.key === mission.currentBusStopKey;
    const isWaiting = !mission.hasDropoff && hasVisited && this.isAtBusStop(pickupStop, vehicle);
    return isWaiting ? 'idle_taxi' : 'driving';
  }

  /**
   * バスが停留所の停車範囲にいるか。
   * @param stop 停留所
   * @param vehicle バス車両
   * @returns 停車範囲にいれば true
   */
  private isAtBusStop(stop: BusPickupStop, vehicle: VehicleActor): boolean {
    const target = { destX: stop.x, destY: stop.y, destYaw: stop.yaw, marker: stop.marker };
    return isAtMissionDestination(target, vehicle.x, vehicle.y, BUS_STOP_STOP_RADIUS_METERS);
  }

  /**
   * 乗車マーカーの停留所を、進行方向の最寄りの停留所に保つ。
   * 停留所にいる間は変えず、満員なら消す。見つからない間は毎回探し、見つかり次第置く。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @param dt 経過時間（秒）
   */
  private refreshBusPickupStop(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    if (vehicle.passengers.length >= passengerCapacityOf(vehicle)) {
      mission.pickupStop = undefined;
      return;
    }
    const current = mission.pickupStop;
    if (current && this.isAtBusStop(current, vehicle)) return;
    mission.pickupSearchSec = Math.max(0, (mission.pickupSearchSec ?? 0) - dt);
    if (current && mission.pickupSearchSec > 0 && this.busStops.isBusStopAhead(current, vehicle)) return;
    mission.pickupSearchSec = BUS_PICKUP_SEARCH_INTERVAL_SEC;
    const stop = this.busStops.findPickupBusStop(vehicle);
    if (stop && this.busStops.busStopKey(stop) === current?.key) return;
    mission.pickupStop = stop ? this.toPickupStop(vehicle, stop) : undefined;
  }

  /**
   * 停留所を、乗車マーカーを置く形にする。
   * @param vehicle バス車両
   * @param stop 停留所
   * @returns 乗車マーカーの停留所
   */
  private toPickupStop(vehicle: VehicleActor, stop: BusStopPlacement): BusPickupStop {
    const dest = busStopDestination(stop);
    return {
      key: this.busStops.busStopKey(stop),
      x: dest.x,
      y: dest.y,
      z: this.port.getGroundElevationAt(dest.x, dest.y),
      yaw: dest.yaw,
      marker: this.placement.resolveMarkerFrame(vehicle, dest),
    };
  }

  /**
   * 空のバスの目的地を、乗車マーカーの停留所に合わせる。
   * @param mission ミッション状態
   * @param vehicle バス車両
   */
  private pointBusToPickupStop(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const stop = mission.pickupStop;
    mission.hasDropoff = false;
    if (!stop) {
      mission.hasDestination = false;
      return;
    }
    if (mission.hasDestination && mission.destX === stop.x && mission.destY === stop.y) return;
    this.setMissionDestination(mission, vehicle, { x: stop.x, y: stop.y, yaw: stop.yaw, kind: 'road' }, stop.z);
  }

  /**
   * 乗客のいるバスの降車地点を決める。進行方向の次の停留所、無ければ最寄りの別の停留所、それも無ければ道路などから選ぶ。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @param dt 経過時間（秒）
   */
  private ensureBusDropoff(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    if (mission.hasDropoff) return;
    mission.dropoffRetrySec = Math.max(0, (mission.dropoffRetrySec ?? 0) - dt);
    // 空のときの目的地（乗車マーカー）を、降車地点として見せない
    mission.hasDestination = false;
    if (mission.dropoffRetrySec > 0) return;
    const stop =
      this.busStops.pickNextBusStop(vehicle, mission.currentBusStopKey, mission.recentBusStopKeys) ??
      this.busStops.findNearestOtherBusStop(vehicle, mission.currentBusStopKey);
    const dest = stop ? busStopDestination(stop) : this.pickPassengerDestination(vehicle);
    if (!dest) {
      mission.dropoffRetrySec = DROPOFF_RETRY_SEC;
      return;
    }
    this.setMissionDestination(mission, vehicle, dest, this.port.getGroundElevationAt(dest.x, dest.y));
    mission.hasDropoff = true;
    mission.rewardPlayerId = mission.activePlayerId;
    this.pushEvent('started', mission);
  }

  /**
   * 巡回した停留所キーを直近履歴へ追加する（重複は末尾へ移動し、上限件数を維持する）。
   * @param mission ミッション状態
   * @param key 停留所キー
   */
  private recordRecentBusStop(mission: VehicleMissionState, key: string): void {
    const history = (mission.recentBusStopKeys ?? []).filter((k) => k !== key);
    history.push(key);
    // 末尾（新しい側）から上限件数だけ残す（ループを使わず件数を確定させる）
    mission.recentBusStopKeys = history.slice(-BUS_RECENT_STOP_COOLDOWN_COUNT);
    mission.currentBusStopKey = key;
  }

  /**
   * 乗車マーカーの停留所で停車していれば、付近にいる市民を定員の範囲で乗車待ちにする（新しい市民は出さない）。
   * 付近に乗れる市民がいなければ、そのまま待つ。
   * @param mission ミッション状態
   * @param vehicle バス車両
   */
  private beginBusBoarding(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const stop = mission.pickupStop;
    if (!stop || !this.isAtBusStop(stop, vehicle)) return;
    this.recordRecentBusStop(mission, stop.key);

    const limit = Math.min(BUS_BOARDING_MAX_COUNT, passengerRoomOf(vehicle, this.port.pedestrians));
    const maxSq = BUS_NEARBY_NPC_RADIUS_METERS * BUS_NEARBY_NPC_RADIUS_METERS;
    const boarders = this.port.pedestrians
      .filter((ped) => this.passengers.isEligibleBusPassenger(ped, vehicle, maxSq))
      .slice(0, limit);
    if (boarders.length === 0) return;

    for (const ped of boarders) ped.missionOwnerId = vehicle.id;
    mission.passengerNpcIds = boarders.map((ped) => ped.id);
    mission.npcId = boarders[0].id;
    mission.phase = 'waiting_passenger';
    mission.phaseElapsedSec = 0;
  }

  /**
   * バス乗車待ちの複数NPCを後部座席へ歩かせ、全員の乗車が済んだら走行へ戻す。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @param dt 経過時間（秒）
   */
  private stepBusWaitingPassenger(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    mission.phaseElapsedSec += dt;
    const remaining: string[] = [];
    for (const id of mission.passengerNpcIds ?? []) {
      const npc = this.passengers.findNpcById(id);
      if (!npc?.alive || npc.state === 'dead') continue;
      if (this.passengers.boardNpc(npc, vehicle, mission, dt, true)) this.passengers.seatMissionPassenger(vehicle, npc);
      else remaining.push(id);
    }
    mission.passengerNpcIds = remaining;
    if (remaining.length > 0) return;

    mission.npcId = null;
    mission.phase = 'driving';
    const count = vehicle.passengers.length;
    if (count > 0 && mission.activePlayerId) {
      this.pushNotice(mission.activePlayerId, 'pickup', `乗客${count}人乗車！次の停留所へ向かえ！`);
    }
  }

  /**
   * 降車地点に停車したバスから、乗っている乗客のうちランダムな人数を降ろし始める。
   * @param mission ミッション状態
   * @param vehicle バス車両
   */
  private beginBusAlighting(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const stop = this.busStops.findNearbyBusStop(mission.destX, mission.destY);
    if (stop) this.recordRecentBusStop(mission, this.busStops.busStopKey(stop));

    const alightCount = 1 + Math.floor(this.port.random.next() * vehicle.passengers.length);
    // 人数が多いほど間隔を詰め、停車時間が延びすぎないようにする
    const intervalSec = Math.min(MISSION_NPC_BOARD_INTERVAL_SEC, TAXI_ALIGHT_DURATION_SEC / alightCount);
    const leaving = takePassengers(vehicle, alightCount);
    leaving.forEach((npc, i) => this.passengers.letPassengerAlight(vehicle, npc, 2.8 + i * 0.55, i * intervalSec));

    mission.passengerNpcIds = leaving.map((npc) => npc.id);
    mission.npcId = mission.passengerNpcIds[0] ?? null;
    mission.alightCount = leaving.length;
    this.enterAlightingPhase(mission, vehicle);
  }

  /**
   * バス降車完了時に降車人数に応じた報酬を付与し、同じ停留所で新たなNPCを乗車させる。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @param dt 経過時間（秒）
   */
  private stepBusAlighting(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    mission.phaseElapsedSec += dt;
    const exitIds = mission.passengerNpcIds ?? [];
    let isExiting = false;
    for (const id of exitIds) {
      const npc = this.passengers.findNpcById(id);
      if (!npc?.alive || npc.state === 'dead') continue;
      isExiting ||= npc.boarding !== null;
      this.passengers.walkAlightingNpcAway(npc, dt);
    }
    if (mission.phaseElapsedSec < TAXI_ALIGHT_DURATION_SEC || isExiting) return;

    for (const id of exitIds) {
      const npc = this.passengers.findNpcById(id);
      if (npc) this.passengers.releaseAlightedNpc(npc);
    }

    const alightCount = Math.max(1, mission.alightCount ?? exitIds.length);
    const rewardPlayerId = mission.rewardPlayerId ?? mission.activePlayerId ?? mission.ownerId;
    this.grantReward(rewardPlayerId, mission, vehicle, `${alightCount}人降車完了！`, alightCount);

    mission.npcId = null;
    mission.passengerNpcIds = [];
    mission.hasDropoff = false;
    mission.hasDestination = false;
    mission.lockedHpRatio = null;
    mission.alightCount = 0;
    mission.phase = 'driving';

    // 降車完了後、同じ停留所で付近にいる新たなNPCを乗車させる（不在時はスポーンしない）
    if (mission.activePlayerId) this.beginBusBoarding(mission, vehicle);
  }

  /**
   * 報酬計算・加算・ポップアップ・通知・完了イベントを発行する。
   * @param playerId 受取プレイヤーID
   * @param mission 対象ミッション
   * @param vehicle 対象車両
   * @param label 通知見出し
   * @param passengerCountMultiplier 降車人数に応じた報酬倍率（バス以外は 1）
   */
  protected grantReward(
    playerId: string,
    mission: VehicleMissionState,
    vehicle: VehicleActor,
    label: string,
    passengerCountMultiplier = 1,
  ): void {
    const hpRatio =
      mission.lockedHpRatio ?? (vehicle.maxHp > 0 ? Math.max(0, Math.min(1, vehicle.hp / vehicle.maxHp)) : 0);
    const baseReward = computeVehicleMissionReward({
      category: mission.vehicleCategory,
      vehicleHpRatio: hpRatio,
      distanceMeters: mission.distanceMeters,
    });
    const mul = Math.max(1, Math.floor(passengerCountMultiplier));
    const reward = Math.max(100, Math.round((baseReward * mul) / 10) * 10);
    this.port.addActionPoints(playerId, reward);
    this.port.recentScorePopups.push({
      x: mission.destX,
      y: mission.destY,
      z: mission.destZ + 1.2,
      amount: reward,
      category: 'mission_complete',
    });
    this.pushNotice(playerId, 'pickup', `${label} +$${reward.toLocaleString()}`);
    this.recentEvents.push({
      ownerId: playerId,
      vehicleId: mission.vehicleId,
      missionId: mission.id,
      type: 'completed',
      x: mission.destX,
      y: mission.destY,
      z: mission.destZ,
      yaw: mission.destYaw,
      reward,
    });
  }

  /**
   * HUD通知を積むヘルパー。
   * @param playerId 対象プレイヤーID
   * @param kind 通知種別
   * @param text 表示テキスト
   */
  protected pushNotice(playerId: string, kind: HudNoticeEvent['kind'], text: string): void {
    this.port.recentHudNotices.push({ playerId, kind, text });
  }

  /**
   * ミッションイベントを積むヘルパー。
   * @param type イベント種別
   * @param mission ミッション状態
   */
  protected pushEvent(type: VehicleMissionEvent['type'], mission: VehicleMissionState): void {
    this.recentEvents.push({
      ownerId: mission.activePlayerId ?? mission.ownerId,
      vehicleId: mission.vehicleId,
      missionId: mission.id,
      type,
      x: mission.destX,
      y: mission.destY,
      z: mission.destZ,
      yaw: mission.destYaw,
    });
  }
}
