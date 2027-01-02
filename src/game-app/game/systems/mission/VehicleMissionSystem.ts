import { NpcPedestrianActor } from '../../CharacterActor';
import type { VehicleActor } from '../../VehicleActor';
import { removePedestrian, seatNpcDriver, takePassengers } from '../../VehicleOccupants';
import type { NpcPedestrian, PlayerEntity } from '../../WorldTypes';
import { DROPOFF_RETRY_SEC, TAXI_ALIGHT_DURATION_SEC, TAXI_STOP_SPEED_MPS } from './BusMissions';
import {
  MISSION_MIN_DISTANCE_METERS,
  pickForwardRoadDestination,
  pickMissionDestination,
  pickTaxiPickupPoint,
} from './MissionDestinations';
import { isAtMissionDestination } from './MissionMarkerFrame';
import { resolveMissionModeForVehicle } from './MissionRules';
import type {
  MissionDestinationCandidate,
  VehicleMissionMode,
  VehicleMissionPhase,
  VehicleMissionState,
} from './MissionTypes';
export {
  BUS_BOARDING_MAX_COUNT,
  BUS_BOARDING_MIN_COUNT,
  BUS_RECENT_STOP_COOLDOWN_COUNT,
  TAXI_STOP_SPEED_MPS,
} from './BusMissions';
import { BusMissions } from './BusMissions';

/** 通常車両の目的地到達とみなす判定半径（m） */
export const MISSION_ARRIVAL_RADIUS_METERS = 5.5;

/** タクシーの目的地停車判定半径（m） */
export const TAXI_ARRIVAL_RADIUS_METERS = 6.5;

/** ADトラックの通過判定半径（m） */
export const ADTRUCK_PASS_RADIUS_METERS = 7.5;

/** タクシーの乗車地点が見つからなかったときに選び直すまでの秒数 */
const TAXI_PICKUP_RETRY_SEC = 1.0;

/** 乗車地点で待つ乗客が居なくなってから、次の乗車地点を選ぶまでの待機時間（秒） */
const TAXI_PASSENGER_LOST_COOLDOWN_SEC = 2.0;

/** タクシー降車完了後、次の乗車地点を選ぶまでの待機時間（秒） */
const TAXI_NEXT_PASSENGER_COOLDOWN_SEC = 3.0;

/**
 * NPCが発進する際、降車したプレイヤーが車両正面にいる場合に踏まない向きへ角度を補正する。
 * @param vehicle 対象車両
 * @param avoidX 避ける対象プレイヤーX座標
 * @param avoidY 避ける対象プレイヤーY座標
 */
function orientAwayFromPlayer(vehicle: VehicleActor, avoidX: number | null, avoidY: number | null): void {
  if (avoidX === null || avoidY === null) return;
  const dx = avoidX - vehicle.x;
  const dy = avoidY - vehicle.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.01 || dist > 8.0) return;
  const toPlayerAngle = Math.atan2(dy, dx);
  const diff = Math.atan2(Math.sin(toPlayerAngle - vehicle.angle), Math.cos(toPlayerAngle - vehicle.angle));
  // プレイヤーが前方±65度以内にいるなら横〜反対方向へ逃がす
  if (Math.abs(diff) < (65 * Math.PI) / 180) {
    const turnSign = diff >= 0 ? -1 : 1;
    vehicle.angle = toPlayerAngle + turnSign * (Math.PI * 0.65);
  }
}

/**
 * 車両ごとの乗車ミッションを管理するシステム。
 * - 通常車両（delivery）: 初回乗車で目的地確定・以降は乗り降りしても固定。降車後に脇のNPCが乗り込み、以降はプレイヤーを踏まない通常のNPC乗車車両になる。
 * - タクシー（taxi）: 乗車マーカーで待つ乗客 1 組を乗せ、降車マーカーで降ろすと報酬付与。乗客がいる間は他の人を乗せない。
 * - バス（bus）: 進行方向の最寄りの停留所で定員まで乗せ、次の停留所で降ろすと人数に応じて報酬付与。
 * - ADトラック（adtruck）: 進行方向の道路上に目的地が設定され、通過すると報酬付与＋次の進行方向目的地を連続生成。
 */
export class VehicleMissionSystem extends BusMissions {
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
    const player = this.port.players.get(playerId);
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
        this.pushNotice(player.id, 'pickup', '目的地へ向かえ！');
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

    this.passengers.cleanupMissionNpcs(mission, reason);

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
      this.pushNotice(targetPlayerId, 'busted', 'ミッション失敗！');
    }
  }

  /**
   * 毎ティック更新。
   * @param dt 経過時間（秒）
   */
  step(dt: number): void {
    for (const [vehicleId, mission] of [...this.activeMissions.entries()]) {
      const vehicle = this.port.vehicles.get(vehicleId);
      if (!vehicle || vehicle.exploded) {
        this.cancelMission(vehicleId, 'cancelled');
        continue;
      }
      if (mission.mode === 'delivery') {
        this.stepDeliveryMission(mission, vehicle, dt);
      } else if (mission.mode === 'taxi') {
        this.stepTaxiMission(mission, vehicle, dt);
      } else if (mission.mode === 'bus') {
        this.stepBusMission(mission, vehicle, dt);
      } else {
        this.stepAdTruckMission(mission, vehicle);
      }
    }
  }

  /**
   * 通常車両のミッションを作成する（初回乗車時のみ呼ばれる）。
   * @param player 乗車プレイヤー
   * @param vehicle 対象車両
   */
  private createDeliveryMission(player: PlayerEntity, vehicle: VehicleActor): void {
    const dest = pickMissionDestination(this.port, vehicle.x, vehicle.y, MISSION_MIN_DISTANCE_METERS);
    if (!dest) return;

    const destZ = this.port.getGroundElevationAt(dest.x, dest.y);
    const standPos = this.placement.resolveWaitingPosition(vehicle, dest);
    const standZ = this.port.getGroundElevationAt(standPos.x, standPos.y, destZ);
    const npcId = this.port.nextEntityId('mission_npc');
    const npc = new NpcPedestrianActor({
      id: npcId,
      numericId: this.port.nextPedestrianNumericId(),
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
    this.port.pedestrians.push(npc);

    const mission = this.buildDestinationMission('delivery', player, vehicle, dest, destZ, npcId, null);
    this.activeMissions.set(vehicle.id, mission);
    this.pushEvent('started', mission);
    this.pushNotice(player.id, 'pickup', '目的地へ向かえ！');
  }

  /**
   * タクシー・バスの初期待機ミッションを作成する（目的地なし・停車で乗客待ち）。
   * @param player 乗車プレイヤー
   * @param vehicle 対象車両
   * @param mode ミッションモード（'taxi' または 'bus'）
   */
  private createIdlePassengerMission(player: PlayerEntity, vehicle: VehicleActor, mode: 'taxi' | 'bus'): void {
    const mission: VehicleMissionState = {
      id: this.port.nextEntityId('mission'),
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
      this.assignNextTaxiStop(mission, vehicle);
      return;
    }
    this.refreshBusTargets(mission, vehicle, 0);
    if (mission.hasDropoff) {
      this.pushNotice(player.id, 'pickup', '乗客を次の停留所まで運べ！');
    } else if (mission.hasDestination) {
      this.pushEvent('started', mission);
      this.pushNotice(player.id, 'pickup', '最初の停留所へ向かえ！');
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
      id: this.port.nextEntityId('mission'),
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
      marker: this.placement.resolveMarkerFrame(vehicle, dest),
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
    const dest = pickForwardRoadDestination(this.port, vehicle.x, vehicle.y, vehicle.angle);
    if (!dest) return;
    const destZ = this.port.getGroundElevationAt(dest.x, dest.y);
    const mission = this.buildDestinationMission('adtruck', player, vehicle, dest, destZ, null, player.id);
    this.activeMissions.set(vehicle.id, mission);
    this.pushEvent('started', mission);
    this.pushNotice(player.id, 'pickup', '進行方向のチェックポイントを通過しろ！');
  }

  /**
   * 通常車両ミッションの1ティック更新。
   * @param mission ミッション状態
   * @param vehicle 対象車両
   * @param dt 経過時間（秒）
   */
  private stepDeliveryMission(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    if (!mission.npcId) return;
    const npc = this.passengers.findNpcById(mission.npcId);
    if (!npc?.alive || npc.state === 'dead') {
      this.cancelMission(mission.vehicleId, 'npc_dead');
      return;
    }

    if (mission.phase !== 'boarding') return;

    mission.phaseElapsedSec += dt;
    if (!this.passengers.boardNpc(npc, vehicle, mission, dt, false)) return;

    // NPC乗り込み完了：車両をNPC運転車両へ切り替えて発進させる
    const npcId = mission.npcId;
    this.activeMissions.delete(mission.vehicleId);
    removePedestrian(this.port.pedestrians, npc);
    seatNpcDriver(vehicle, npc);

    const rewardPlayerId = mission.rewardPlayerId ?? mission.activePlayerId ?? mission.ownerId;
    this.grantReward(rewardPlayerId, mission, vehicle, 'ミッションクリア！');
    orientAwayFromPlayer(vehicle, mission.avoidPlayerX, mission.avoidPlayerY);
    this.port.assignNpcDriver(vehicle, npcId);
  }

  /**
   * タクシーの次の地点を選ぶまでのクールダウンを進め、明けたら乗車地点（乗客がいれば降車地点）を選ぶ（運転中のプレイヤーがいるときだけ）。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param dt 経過時間（秒）
   */
  private stepTaxiIdle(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    if ((mission.passengerCooldownSec ?? 0) > 0) {
      mission.passengerCooldownSec = Math.max(0, (mission.passengerCooldownSec ?? 0) - dt);
      return;
    }
    if (mission.activePlayerId) this.assignNextTaxiStop(mission, vehicle);
  }

  /**
   * タクシーの次の地点を決める。乗客が乗っていれば降車地点、空車なら乗車地点を選ぶ。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  private assignNextTaxiStop(mission: VehicleMissionState, vehicle: VehicleActor): void {
    if (vehicle.passengers.length > 0) this.assignTaxiDropoff(mission, vehicle);
    else this.assignTaxiPickup(mission, vehicle);
  }

  /**
   * タクシーを目的地なしの状態に戻し、待ってから次の地点を選ばせる。
   * @param mission ミッション状態
   * @param cooldownSec 次の地点を選ぶまでの秒数
   */
  private resetTaxiToIdle(mission: VehicleMissionState, cooldownSec: number): void {
    mission.npcId = null;
    mission.hasDestination = false;
    mission.phase = 'idle_taxi';
    mission.phaseElapsedSec = 0;
    mission.passengerCooldownSec = cooldownSec;
  }

  /**
   * タクシーの段階が実際の乗客と食い違っていれば、選び直しへ戻す。
   * 迎えに行く途中で別の乗客が乗っていた場合と、運んでいるはずの乗客が居ない場合（NPC が運転して降ろした等）がある。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @returns 選び直しへ戻したら true
   */
  private reconcileTaxiPassengers(mission: VehicleMissionState, vehicle: VehicleActor): boolean {
    const hasPassenger = vehicle.passengers.length > 0;
    const isPickingUp = mission.phase === 'pickup' || mission.phase === 'waiting_passenger';
    const isMismatched = hasPassenger ? isPickingUp : mission.phase === 'driving';
    if (!isMismatched) return false;
    if (mission.npcId) this.passengers.releaseWaitingNpc(mission.npcId);
    this.resetTaxiToIdle(mission, 0);
    return true;
  }

  /**
   * タクシーの乗車マーカーへの到着を待つ。乗車マーカー内で停車したら乗客の乗り込みへ進む。
   * 待つ乗客が死亡するなどして居なくなったらマーカーを消し、2 秒後に新しい乗車地点を選ぶ。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param isStopped 停車中かどうか
   */
  private stepTaxiPickup(mission: VehicleMissionState, vehicle: VehicleActor, isStopped: boolean): void {
    if (!this.findWaitingTaxiPassenger(mission)) return;
    if (!mission.activePlayerId || !isStopped) return;
    if (!isAtMissionDestination(mission, vehicle.x, vehicle.y, TAXI_ARRIVAL_RADIUS_METERS)) return;
    mission.phase = 'waiting_passenger';
    mission.phaseElapsedSec = 0;
  }

  /**
   * タクシーを待っている乗客を返す。居なくなっていれば（死亡・消滅）マーカーを消し、2 秒後に選び直させる。
   * @param mission ミッション状態
   * @returns 待っている乗客（居なくなっていれば null）
   */
  private findWaitingTaxiPassenger(mission: VehicleMissionState): NpcPedestrian | null {
    const npc = mission.npcId ? this.passengers.findNpcById(mission.npcId) : null;
    if (npc?.alive && npc.state !== 'dead') return npc;
    if (npc) npc.missionOwnerId = null;
    this.resetTaxiToIdle(mission, TAXI_PASSENGER_LOST_COOLDOWN_SEC);
    return null;
  }

  /**
   * タクシーミッションの1ティック更新。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param dt 経過時間（秒）
   */
  private stepTaxiMission(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    if (this.reconcileTaxiPassengers(mission, vehicle)) return;
    const isStopped = Math.hypot(vehicle.vx, vehicle.vy) <= TAXI_STOP_SPEED_MPS;
    switch (mission.phase) {
      case 'idle_taxi':
        this.stepTaxiIdle(mission, vehicle, dt);
        return;
      case 'pickup':
        this.stepTaxiPickup(mission, vehicle, isStopped);
        return;
      case 'waiting_passenger':
        this.stepTaxiWaitingPassenger(mission, vehicle, dt);
        return;
      case 'driving': {
        const arrived = isAtMissionDestination(mission, vehicle.x, vehicle.y, TAXI_ARRIVAL_RADIUS_METERS);
        if (mission.activePlayerId && isStopped && arrived) {
          this.beginTaxiAlighting(mission, vehicle);
        }
        return;
      }
      case 'alighting':
        this.stepTaxiAlighting(mission, vehicle, dt);
        return;
      default:
        return;
    }
  }

  /**
   * タクシーの次の乗車地点を選び、そこで乗客 NPC を待たせて乗車マーカーを置く（game_rules_and_master_data §4.5）。
   * 乗車地点が見つからなければ、目的地なしで少し待って選び直す。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  private assignTaxiPickup(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const pick = pickTaxiPickupPoint(this.port, vehicle.x, vehicle.y);
    if (!pick) {
      this.resetTaxiToIdle(mission, TAXI_PICKUP_RETRY_SEC);
      return;
    }
    const destZ = this.port.getGroundElevationAt(pick.x, pick.y);
    const standPos = this.placement.resolveWaitingPosition(vehicle, pick);
    const npcId = this.port.nextEntityId('taxi_passenger');
    this.port.pedestrians.push(
      new NpcPedestrianActor({
        id: npcId,
        numericId: this.port.nextPedestrianNumericId(),
        role: 'civilian',
        state: 'walk',
        x: standPos.x,
        y: standPos.y,
        z: this.port.getGroundElevationAt(standPos.x, standPos.y, destZ),
        angle: Math.atan2(pick.y - standPos.y, pick.x - standPos.x),
        hp: 50,
        maxHp: 50,
        missionOwnerId: vehicle.id,
      }),
    );
    this.setMissionDestination(mission, vehicle, pick, destZ);
    mission.npcId = npcId;
    mission.phase = 'pickup';
    this.pushEvent('started', mission);
    if (mission.activePlayerId) this.pushNotice(mission.activePlayerId, 'pickup', '乗客を迎えに行け！');
  }

  /**
   * タクシー乗客NPCが後部座席に乗り込むまでの更新。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param dt 経過時間（秒）
   */
  private stepTaxiWaitingPassenger(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    const npc = this.findWaitingTaxiPassenger(mission);
    if (!npc) return;

    mission.phaseElapsedSec += dt;
    if (!this.passengers.boardNpc(npc, vehicle, mission, dt, true)) return;

    // 乗客乗車完了：目的地を設定・表示する（マーカー脇にNPCは置かない）
    this.passengers.seatMissionPassenger(vehicle, npc);
    mission.npcId = null;
    this.assignNextTaxiStop(mission, vehicle);
  }

  /**
   * タクシーの乗客を降ろす地点を選び、降車マーカーを置く。見つからなければ少し待って選び直す。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  private assignTaxiDropoff(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const dest = this.pickPassengerDestination(vehicle);
    if (!dest) {
      this.resetTaxiToIdle(mission, DROPOFF_RETRY_SEC);
      return;
    }

    this.setMissionDestination(mission, vehicle, dest, this.port.getGroundElevationAt(dest.x, dest.y));
    mission.phase = 'driving';
    mission.rewardPlayerId = mission.activePlayerId;
    this.pushEvent('started', mission);
    if (mission.activePlayerId) {
      this.pushNotice(mission.activePlayerId, 'pickup', '乗客を目的地まで運べ！');
    }
  }

  /**
   * タクシー乗客の降車処理を開始する。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  private beginTaxiAlighting(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const [npc] = takePassengers(vehicle, 1);
    this.passengers.letPassengerAlight(vehicle, npc, 2.6);
    mission.npcId = npc.id;
    this.enterAlightingPhase(mission, vehicle);
  }

  /**
   * タクシー乗客の降車完了判定と報酬付与。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param dt 経過時間（秒）
   */
  private stepTaxiAlighting(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    const npc = mission.npcId ? this.passengers.findNpcById(mission.npcId) : null;
    if (!npc?.alive || npc.state === 'dead') {
      mission.npcId = null;
      mission.hasDestination = false;
      mission.phase = 'idle_taxi';
      if (mission.rewardPlayerId) this.pushNotice(mission.rewardPlayerId, 'busted', 'ミッション失敗！');
      return;
    }

    mission.phaseElapsedSec += dt;
    this.passengers.walkAlightingNpcAway(npc, dt);

    if (mission.phaseElapsedSec < TAXI_ALIGHT_DURATION_SEC || npc.boarding) return;

    // 降車完了：報酬を付与し、NPCを通常市民へ解放（再乗車不可）、次の乗客待ちへ戻る
    this.passengers.releaseAlightedNpc(npc);
    mission.npcId = null;
    const rewardPlayerId = mission.rewardPlayerId ?? mission.activePlayerId ?? mission.ownerId;
    this.grantReward(rewardPlayerId, mission, vehicle, '降車完了！');

    mission.hasDestination = false;
    mission.phase = 'idle_taxi';
    mission.phaseElapsedSec = 0;
    mission.lockedHpRatio = null;
    mission.passengerCooldownSec = TAXI_NEXT_PASSENGER_COOLDOWN_SEC;
  }

  /**
   * ADトラックの通過判定と次チェックポイント生成。
   * @param mission ミッション状態
   * @param vehicle ADトラック車両
   */
  private stepAdTruckMission(mission: VehicleMissionState, vehicle: VehicleActor): void {
    if (!mission.activePlayerId) return;
    if (!isAtMissionDestination(mission, vehicle.x, vehicle.y, ADTRUCK_PASS_RADIUS_METERS)) return;

    this.grantReward(mission.activePlayerId, mission, vehicle, '宣伝通過！');
    mission.checkpointsCleared += 1;

    const next = pickForwardRoadDestination(this.port, vehicle.x, vehicle.y, vehicle.angle);
    if (!next) {
      this.activeMissions.delete(mission.vehicleId);
      return;
    }
    mission.id = this.port.nextEntityId('mission');
    this.setMissionDestination(mission, vehicle, next, this.port.getGroundElevationAt(next.x, next.y));
    this.pushEvent('started', mission);
  }
}
