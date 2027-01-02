import { NpcPedestrianActor } from '../../CharacterActor';
import type { VehicleActor } from '../../VehicleActor';
import type { PlayerEntity } from '../../WorldTypes';
import { stepAdTruckMission } from './AdTruckMission';
import { BusMissions } from './BusMissions';
import { stepDeliveryMission } from './DeliveryMission';
import { MISSION_MIN_DISTANCE_METERS, pickForwardRoadDestination, pickMissionDestination } from './MissionDestinations';
import { isAtMissionDestination } from './MissionMarkerFrame';
import { MissionProgress } from './MissionProgress';
import { resolveMissionModeForVehicle } from './MissionRules';
import type {
  MissionDestinationCandidate,
  VehicleMissionMode,
  VehicleMissionPhase,
  VehicleMissionState,
} from './MissionTypes';
import type { MissionWorldPort } from './MissionTypes';
import { TaxiMissions } from './TaxiMissions';
export { ADTRUCK_PASS_RADIUS_METERS } from './AdTruckMission';
export { TAXI_ARRIVAL_RADIUS_METERS } from './TaxiMissions';
export { TAXI_STOP_SPEED_MPS } from './MissionProgress';
export { BUS_BOARDING_MAX_COUNT, BUS_BOARDING_MIN_COUNT, BUS_RECENT_STOP_COOLDOWN_COUNT } from './BusMissions';
/** 通常車両の目的地到達とみなす判定半径（m） */
export const MISSION_ARRIVAL_RADIUS_METERS = 5.5;

/**
 * 車両ごとの乗車ミッションを管理するシステム。
 * - 通常車両（delivery）: 初回乗車で目的地確定・以降は乗り降りしても固定。降車後に脇のNPCが乗り込み、以降はプレイヤーを踏まない通常のNPC乗車車両になる。
 * - タクシー（taxi）: 乗車マーカーで待つ乗客 1 組を乗せ、降車マーカーで降ろすと報酬付与。乗客がいる間は他の人を乗せない。
 * - バス（bus）: 進行方向の最寄りの停留所で定員まで乗せ、次の停留所で降ろすと人数に応じて報酬付与。
 * - ADトラック（adtruck）: 進行方向の道路上に目的地が設定され、通過すると報酬付与＋次の進行方向目的地を連続生成。
 */
export class VehicleMissionSystem {
  /** vehicleId -> ミッション状態 */
  readonly activeMissions = new Map<string, VehicleMissionState>();

  private readonly progress: MissionProgress;
  private readonly cancelDelivery = this.cancelMission.bind(this);
  private readonly bus: BusMissions;
  private readonly taxi: TaxiMissions;
  readonly recentEvents: MissionProgress['recentEvents'];
  readonly alightedTaxiNpcIds: Set<string>;
  /** @param port ワールドへのアクセス */
  constructor(port: MissionWorldPort) {
    this.progress = new MissionProgress(port);
    this.bus = new BusMissions(this.progress);
    this.taxi = new TaxiMissions(this.progress);
    this.recentEvents = this.progress.recentEvents;
    this.alightedTaxiNpcIds = this.progress.passengers.alightedIds;
  }
  /**
   * ティック冒頭で前フレームのミッションイベントをクリアする。
   */
  clearTickEvents(): void {
    this.recentEvents.length = 0;
  }

  /**
   * 指定プレイヤーが現在乗車中で表示すべき目的地ミッションを取得する。
   * 目的地未確定（タクシーの乗客待ち等）は null を返す。
   * @param playerId プレイヤーID
   * @returns 表示対象のミッション（無ければ null）
   */
  getMission(playerId: string): VehicleMissionState | null {
    const player = this.progress.port.players.get(playerId);
    if (!player?.vehicleId) return null;
    const mission = this.activeMissions.get(player.vehicleId);
    if (!mission?.hasDestination && !mission?.pickupStop) return null;
    return mission;
  }

  /**
   * 指定車両に紐づくミッション状態を取得する（テスト・管理用）。
   * @param vehicleId 車両ID
   * @returns 車両ミッション（無ければ null）
   */
  getMissionByVehicle(vehicleId: string): VehicleMissionState | null {
    return this.activeMissions.get(vehicleId) ?? null;
  }

  /**
   * Bot AI 向けに指定車両のミッション要約を返す。
   * 停留所で乗客を待っている間は、そこに留まり続けないよう目的地なしとして返す。
   * @param vehicleId 車両ID
   * @returns ミッション要約（無ければ null）
   */
  getMissionSummaryForVehicle(vehicleId: string): {
    mode: VehicleMissionMode;
    phase: VehicleMissionPhase;
    hasDestination: boolean;
    destX: number;
    destY: number;
  } | null {
    const m = this.activeMissions.get(vehicleId);
    if (!m) return null;
    return {
      mode: m.mode,
      phase: m.phase,
      hasDestination: m.hasDestination && m.phase !== 'idle_taxi',
      destX: m.destX,
      destY: m.destY,
    };
  }

  /**
   * プレイヤーが車両に乗車した際のミッション処理。
   * 既に車両に目的地が設定済みの場合は変更せず、乗車プレイヤー参照だけを更新する。
   * @param player 乗車したプレイヤー
   * @param vehicle 乗車した車両
   */
  onPlayerEnterVehicle(player: PlayerEntity, vehicle: VehicleActor): void {
    const mode = resolveMissionModeForVehicle(vehicle.category);
    if (!mode) return;

    const existing = this.activeMissions.get(vehicle.id);
    if (existing) {
      existing.activePlayerId = player.id;
      existing.ownerId = player.id;
      if (existing.hasDestination) {
        this.progress.pushNotice(player.id, 'pickup', '目的地へ向かえ！');
      }
      return;
    }

    if (mode === 'taxi') {
      this.createIdlePassengerMission(player, vehicle, 'taxi');
      return;
    }
    if (mode === 'bus') {
      this.createIdlePassengerMission(player, vehicle, 'bus');
      return;
    }
    if (mode === 'adtruck') {
      this.createAdTruckMission(player, vehicle);
      return;
    }
    this.createDeliveryMission(player, vehicle);
  }

  /**
   * プレイヤーが車両から降車した際の到達判定。
   * @param player 降車したプレイヤー
   * @param vehicle 降車した車両
   */
  onPlayerExitVehicle(player: PlayerEntity, vehicle: VehicleActor): void {
    const mission = this.activeMissions.get(vehicle.id);
    if (!mission) return;
    if (mission.activePlayerId === player.id) {
      mission.activePlayerId = null;
    }

    if (mission.mode !== 'delivery' || mission.phase !== 'driving') return;
    if (!isAtMissionDestination(mission, vehicle.x, vehicle.y, MISSION_ARRIVAL_RADIUS_METERS)) return;

    mission.phase = 'boarding';
    mission.phaseElapsedSec = 0;
    mission.rewardPlayerId = player.id;
    // 届けた車両を記録する（Bot は再び乗らない。game_rules_and_master_data §5.2 5.）
    player.deliveredVehicleIds ??= new Set();
    player.deliveredVehicleIds.add(vehicle.id);
    mission.avoidPlayerX = player.x;
    mission.avoidPlayerY = player.y;
    mission.lockedHpRatio = vehicle.maxHp > 0 ? Math.max(0, Math.min(1, vehicle.hp / vehicle.maxHp)) : 0;
  }

  /**
   * 車両IDまたはプレイヤーIDから対象ミッションのマップキーを解決する。
   * @param vehicleIdOrPlayerId 車両IDまたはプレイヤーID
   * @returns 該当キーとミッション（無ければ null）
   */
  private resolveMissionEntry(vehicleIdOrPlayerId: string): [string, VehicleMissionState] | null {
    const direct = this.activeMissions.get(vehicleIdOrPlayerId);
    if (direct) return [vehicleIdOrPlayerId, direct];
    for (const [vid, m] of this.activeMissions.entries()) {
      if (m.activePlayerId === vehicleIdOrPlayerId || m.ownerId === vehicleIdOrPlayerId) {
        return [vid, m];
      }
    }
    return null;
  }

  /**
   * 車両ミッションをキャンセルまたは失敗終了する。
   * @param vehicleIdOrPlayerId 車両ID（または旧API互換でプレイヤーID）
   * @param reason 終了理由
   */
  cancelMission(vehicleIdOrPlayerId: string, reason: 'npc_dead' | 'cancelled'): void {
    const entry = this.resolveMissionEntry(vehicleIdOrPlayerId);
    if (!entry) return;
    const [key, mission] = entry;
    this.activeMissions.delete(key);

    this.progress.passengers.cleanupMissionNpcs(mission, reason);

    const targetPlayerId = mission.rewardPlayerId ?? mission.activePlayerId ?? mission.ownerId;
    this.recentEvents.push({
      ownerId: targetPlayerId,
      vehicleId: mission.vehicleId,
      missionId: mission.id,
      type: reason === 'npc_dead' ? 'failed' : 'cancelled',
      x: mission.destX,
      y: mission.destY,
      z: mission.destZ,
      yaw: mission.destYaw,
    });
    if (reason === 'npc_dead') {
      this.progress.pushNotice(targetPlayerId, 'busted', 'ミッション失敗！');
    }
  }

  /**
   * 毎ティック更新。
   * @param dt 経過時間（秒）
   */
  step(dt: number): void {
    for (const [vehicleId, mission] of [...this.activeMissions.entries()]) {
      const vehicle = this.progress.port.vehicles.get(vehicleId);
      if (!vehicle || vehicle.exploded) {
        this.cancelMission(vehicleId, 'cancelled');
        continue;
      }
      if (mission.mode === 'delivery') {
        stepDeliveryMission(this.progress, this.activeMissions, mission, vehicle, this.cancelDelivery, dt);
      } else if (mission.mode === 'taxi') {
        this.taxi.stepTaxiMission(mission, vehicle, dt);
      } else if (mission.mode === 'bus') {
        this.bus.stepBusMission(mission, vehicle, dt);
      } else {
        stepAdTruckMission(this.progress, this.activeMissions, mission, vehicle);
      }
    }
  }

  /**
   * 通常車両のミッションを作成する（初回乗車時のみ呼ばれる）。
   * @param player 乗車プレイヤー
   * @param vehicle 対象車両
   */
  private createDeliveryMission(player: PlayerEntity, vehicle: VehicleActor): void {
    const dest = pickMissionDestination(this.progress.port, vehicle.x, vehicle.y, MISSION_MIN_DISTANCE_METERS);
    if (!dest) return;

    const destZ = this.progress.port.getGroundElevationAt(dest.x, dest.y);
    const standPos = this.progress.placement.resolveWaitingPosition(vehicle, dest);
    const standZ = this.progress.port.getGroundElevationAt(standPos.x, standPos.y, destZ);
    const npcId = this.progress.port.nextEntityId('mission_npc');
    const npc = new NpcPedestrianActor({
      id: npcId,
      numericId: this.progress.port.nextPedestrianNumericId(),
      role: 'civilian',
      state: 'walk',
      x: standPos.x,
      y: standPos.y,
      z: standZ,
      angle: Math.atan2(dest.y - standPos.y, dest.x - standPos.x),
      hp: 50,
      maxHp: 50,
      missionOwnerId: vehicle.id,
    });
    this.progress.port.pedestrians.push(npc);

    const mission = this.buildDestinationMission('delivery', player, vehicle, dest, destZ, npcId, null);
    this.activeMissions.set(vehicle.id, mission);
    this.progress.pushEvent('started', mission);
    this.progress.pushNotice(player.id, 'pickup', '目的地へ向かえ！');
  }

  /**
   * タクシー・バスの初期待機ミッションを作成する（目的地なし・停車で乗客待ち）。
   * @param player 乗車プレイヤー
   * @param vehicle 対象車両
   * @param mode ミッションモード（'taxi' または 'bus'）
   */
  private createIdlePassengerMission(player: PlayerEntity, vehicle: VehicleActor, mode: 'taxi' | 'bus'): void {
    const mission: VehicleMissionState = {
      id: this.progress.port.nextEntityId('mission'),
      mode,
      vehicleId: vehicle.id,
      vehicleCategory: vehicle.category,
      activePlayerId: player.id,
      rewardPlayerId: null,
      ownerId: player.id,
      startX: vehicle.x,
      startY: vehicle.y,
      destX: vehicle.x,
      destY: vehicle.y,
      destZ: vehicle.z,
      destYaw: vehicle.angle,
      destKind: 'road',
      distanceMeters: 0,
      npcId: null,
      phase: 'idle_taxi',
      phaseElapsedSec: 0,
      lockedHpRatio: null,
      hasDestination: false,
      avoidPlayerX: null,
      avoidPlayerY: null,
      checkpointsCleared: 0,
      ...(mode === 'bus' ? { passengerNpcIds: [], alightCount: 0, recentBusStopKeys: [], hasDropoff: false } : {}),
    };
    this.activeMissions.set(vehicle.id, mission);
    if (mode === 'taxi') {
      this.taxi.assignNextTaxiStop(mission, vehicle);
      return;
    }
    this.bus.refreshBusTargets(mission, vehicle, 0);
    if (mission.hasDropoff) {
      this.progress.pushNotice(player.id, 'pickup', '乗客を次の停留所まで運べ！');
    } else if (mission.hasDestination) {
      this.progress.pushEvent('started', mission);
      this.progress.pushNotice(player.id, 'pickup', '最初の停留所へ向かえ！');
    }
  }

  /**
   * 目的地付きミッションの共通状態オブジェクトを生成する。
   * @param mode ミッションモード
   * @param player 乗車プレイヤー
   * @param vehicle 対象車両
   * @param dest 目的地候補
   * @param destZ 目的地高度
   * @param npcId 関連 NPC ID
   * @param rewardPlayerId 報酬対象プレイヤーID
   * @returns 初期化済みミッション状態
   */
  private buildDestinationMission(
    mode: VehicleMissionState['mode'],
    player: PlayerEntity,
    vehicle: VehicleActor,
    dest: MissionDestinationCandidate,
    destZ: number,
    npcId: string | null,
    rewardPlayerId: string | null,
  ): VehicleMissionState {
    return {
      id: this.progress.port.nextEntityId('mission'),
      mode,
      vehicleId: vehicle.id,
      vehicleCategory: vehicle.category,
      activePlayerId: player.id,
      rewardPlayerId,
      ownerId: player.id,
      startX: vehicle.x,
      startY: vehicle.y,
      destX: dest.x,
      destY: dest.y,
      destZ,
      destYaw: dest.yaw,
      destKind: dest.kind,
      marker: this.progress.placement.resolveMarkerFrame(vehicle, dest),
      distanceMeters: Math.hypot(dest.x - vehicle.x, dest.y - vehicle.y),
      npcId,
      phase: 'driving',
      phaseElapsedSec: 0,
      lockedHpRatio: null,
      hasDestination: true,
      avoidPlayerX: null,
      avoidPlayerY: null,
      checkpointsCleared: 0,
    };
  }

  /**
   * ADトラックの初期巡回ミッションを作成する。
   * @param player 乗車プレイヤー
   * @param vehicle ADトラック車両
   */
  private createAdTruckMission(player: PlayerEntity, vehicle: VehicleActor): void {
    const dest = pickForwardRoadDestination(this.progress.port, vehicle.x, vehicle.y, vehicle.angle);
    if (!dest) return;
    const destZ = this.progress.port.getGroundElevationAt(dest.x, dest.y);
    const mission = this.buildDestinationMission('adtruck', player, vehicle, dest, destZ, null, player.id);
    this.activeMissions.set(vehicle.id, mission);
    this.progress.pushEvent('started', mission);
    this.progress.pushNotice(player.id, 'pickup', '進行方向のチェックポイントを通過しろ！');
  }
}
