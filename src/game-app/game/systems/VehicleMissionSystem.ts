import type { BusStopPlacement } from '../../../domain/road/busStops';
import { CHUNK_METERS } from '../../../domain/schema/mapSchema';
import { boardingWorldToLocal } from '../../../domain/vfx/vehicleBoardingMotion';
import { resolveVehicleDoors } from '../../../domain/vfx/vehicleDoors';
import { NpcPedestrianActor } from '../CharacterActor';
import type { VehicleActor } from '../VehicleActor';
import {
  passengerCapacityOf,
  passengerRoomOf,
  placeOutside,
  removePedestrian,
  seatNpcDriver,
  seatPassenger,
  takePassengers,
} from '../VehicleOccupants';
import type { HudNoticeEvent, NpcPedestrian, PlayerEntity } from '../WorldTypes';
import { BUS_STOP_STOP_RADIUS_METERS, busStopDestination, MissionBusStops } from './MissionBusStops';
import {
  isInsidePlayableArea,
  MISSION_MIN_DISTANCE_METERS,
  pickForwardRoadDestination,
  pickMissionDestination,
  pickTaxiPickupPoint,
  resolvePlayableBounds,
  resolveSafeSidePosition,
} from './MissionDestinations';
import {
  isAtMissionDestination,
  type MissionMarkerFrame,
  missionVehicleLength,
  resolveMissionMarkerFrame,
} from './MissionMarkerFrame';
import { computeVehicleMissionReward, resolveMissionModeForVehicle } from './MissionRules';
import type {
  BusPickupStop,
  MissionDestinationCandidate,
  MissionWorldPort,
  VehicleMissionEvent,
  VehicleMissionMode,
  VehicleMissionPhase,
  VehicleMissionState,
} from './MissionTypes';
import { findOffRoadSpot, findSidewalkSpot, type WaitingSpotQuery } from './MissionWaitingSpot';
import { beginEnter, beginExit, stepBoarding } from './vehicle/VehicleBoarding';
import { vehicleObbSurfaceDist } from './vehicle/VehicleObbGeometry';

/** 通常車両の目的地到達とみなす判定半径（m） */
export const MISSION_ARRIVAL_RADIUS_METERS = 5.5;

/** タクシーの目的地停車判定半径（m） */
export const TAXI_ARRIVAL_RADIUS_METERS = 6.5;

/** ADトラックの通過判定半径（m） */
export const ADTRUCK_PASS_RADIUS_METERS = 7.5;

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
const DROPOFF_RETRY_SEC = 1.0;

/** 乗客を降ろす地点までの最小距離の候補（m）。狭いマップで見つからなければ順に縮める */
const PASSENGER_DESTINATION_MIN_DISTANCES_METERS = [CHUNK_METERS, CHUNK_METERS / 2, CHUNK_METERS / 4, 20] as const;

/** 一度巡回した停留所をしばらく目的地にしない履歴件数 */
export const BUS_RECENT_STOP_COOLDOWN_COUNT = 5;

/** NPCが車両へ乗り込む/降りる際の歩行速度（m/s） */
const MISSION_NPC_WALK_SPEED = 4.2;

/** NPCが車両へ到着したとみなす距離（m） */
const MISSION_NPC_BOARD_DISTANCE = 1.8;
/** 車体の表面からこの距離まで近づいたら乗り込む動作を始める（m） */
const MISSION_NPC_BOARD_SURFACE_DISTANCE = 0.9;
/** 複数の乗客が順に乗り込む・降りる間隔（秒） */
const MISSION_NPC_BOARD_INTERVAL_SEC = 0.3;

/** NPC乗り込み/乗客迎車の安全タイムアウト（秒） */
const MISSION_NPC_BOARD_TIMEOUT_SEC = 4.5;

/** タクシー乗客の降車完了所要時間（秒） */
const TAXI_ALIGHT_DURATION_SEC = 1.2;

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
export class VehicleMissionSystem {
  /** vehicleId -> ミッション状態 */
  readonly activeMissions = new Map<string, VehicleMissionState>();
  readonly recentEvents: VehicleMissionEvent[] = [];
  /** タクシーで一度降車したNPC ID（再度乗車させない） */
  readonly alightedTaxiNpcIds = new Set<string>();
  /** 停留所の一覧と探索 */
  private readonly busStops: MissionBusStops;

  /**
   * @param port ワールド状態アクセスポート
   */
  constructor(private readonly port: MissionWorldPort) {
    this.busStops = new MissionBusStops(port);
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

    this.cleanupMissionNpcs(mission, reason);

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
    const standPos = this.resolveWaitingPosition(vehicle, dest);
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
      marker: this.resolveMarkerFrame(vehicle, dest),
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
   * 席から外した乗客本人を、車両側方へ降ろしてワールドへ戻す。
   * @param vehicle 対象車両
   * @param npc 降りる乗客
   * @param sideOffset 車両側方オフセット距離（m）
   * @param delaySec 降り始めるまでの待ち時間（秒）
   */
  private letPassengerAlight(vehicle: VehicleActor, npc: NpcPedestrian, sideOffset: number, delaySec = 0): void {
    // 乗り込んだ扉の側（無ければ左側通行の歩道側の左）を優先し、境界の外や障害物に当たるなら反対側へ降ろす
    const door = resolveVehicleDoors(vehicle.spec)[vehicle.passengerDoor ?? -1];
    const yaw = vehicle.angle + (door?.side === 1 ? 0 : Math.PI);
    const exitPos = resolveSafeSidePosition(this.port, vehicle.x, vehicle.y, yaw, sideOffset);
    const exitZ = this.port.getGroundElevationAt(exitPos.x, exitPos.y, vehicle.z);
    placeOutside(npc, {
      x: exitPos.x,
      y: exitPos.y,
      z: exitZ,
      angle: Math.atan2(exitPos.y - vehicle.y, exitPos.x - vehicle.x),
    });
    npc.missionOwnerId = vehicle.id;
    npc.noTaxiBoarding = true;
    this.alightedTaxiNpcIds.add(npc.id);
    this.port.pedestrians.push(npc);
    const lateral = boardingWorldToLocal(vehicle, 1, exitPos.x, exitPos.y).ly;
    // 左右とも降りられず前後へ逃がしたときは、扉からの動作を付けない
    if (Math.abs(lateral) > 0.5) {
      beginExit(this.port, npc, vehicle, { side: lateral < 0 ? -1 : 1, asPassenger: true, hurried: true, delaySec });
    }
  }

  /**
   * 降車完了した NPC を通常市民として解放し再乗車を禁止する（降車済みIDは降ろすときに記録済み）。
   * @param npc 対象 NPC
   */
  private releaseAlightedNpc(npc: NpcPedestrianActor): void {
    npc.missionOwnerId = null;
    npc.noTaxiBoarding = true;
  }

  /**
   * 降車中の NPC を進行方向へ歩かせる。
   * @param npc 対象 NPC
   * @param dt 経過時間（秒）
   */
  private walkAlightingNpcAway(npc: NpcPedestrianActor, dt: number): void {
    if (npc.boarding) return;
    const awayX = npc.x + Math.cos(npc.angle) * 4.0;
    const awayY = npc.y + Math.sin(npc.angle) * 4.0;
    this.walkNpcToward(npc, awayX, awayY, dt, 0.2);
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
    const npc = this.findNpcById(mission.npcId);
    if (!npc?.alive || npc.state === 'dead') {
      this.cancelMission(mission.vehicleId, 'npc_dead');
      return;
    }

    if (mission.phase !== 'boarding') return;

    mission.phaseElapsedSec += dt;
    if (!this.boardNpc(npc, vehicle, mission, dt, false)) return;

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
    if (mission.npcId) this.releaseWaitingNpc(mission.npcId);
    this.resetTaxiToIdle(mission, 0);
    return true;
  }

  /**
   * 乗せないことになった待ち客を、通常の市民へ戻す。
   * @param npcId 待ち客の NPC ID
   */
  private releaseWaitingNpc(npcId: string): void {
    const npc = this.findNpcById(npcId);
    if (!npc) return;
    npc.missionOwnerId = null;
    npc.boarding = null;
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
    const npc = mission.npcId ? this.findNpcById(mission.npcId) : null;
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
    const standPos = this.resolveWaitingPosition(vehicle, pick);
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
   * 目的地マーカーの枠を決める。
   * @param vehicle 対象車両
   * @param dest 目的地
   * @returns 枠
   */
  private resolveMarkerFrame(vehicle: VehicleActor, dest: MissionDestinationCandidate): MissionMarkerFrame {
    return resolveMissionMarkerFrame(this.port, dest, missionVehicleLength(vehicle, this.port.vehicles));
  }

  /**
   * 待機NPCの立ち位置を決める。車道の目的地では近くの歩道、それ以外は枠のすぐ外にし、車道の上には立たせない。
   * @param vehicle 対象車両
   * @param dest 目的地
   * @returns 立ち位置
   */
  private resolveWaitingPosition(vehicle: VehicleActor, dest: MissionDestinationCandidate): { x: number; y: number } {
    const frame = this.resolveMarkerFrame(vehicle, dest);
    const query = this.waitingSpotQuery();
    if (!query) return this.resolveBesideFrame(frame, dest);
    if (dest.kind !== 'road') {
      const beside = this.resolveBesideFrame(frame, dest);
      if (!query.surfaces.isRoad(beside.x, beside.y)) return beside;
    }
    return (
      findSidewalkSpot(query, frame, dest) ?? findOffRoadSpot(query, frame) ?? this.resolveBesideFrame(frame, dest)
    );
  }

  /**
   * NPC の立ち位置を探すための、路面と障害物の情報を返す。
   * @returns 路面と障害物（路面の情報が無いマップでは null）
   */
  private waitingSpotQuery(): WaitingSpotQuery | null {
    const surfaces = this.port.roadSurfaces;
    if (!surfaces) return null;
    const bounds = resolvePlayableBounds(this.port);
    const margin = bounds?.hasBorder ? 1.5 : 0;
    return {
      surfaces,
      /**
       * プレイ範囲の中で、障害物に当たらない地点か
       * @param x X座標
       * @param y Y座標
       * @returns 立てるなら true
       */
      canStand: (x, y) => isInsidePlayableArea(x, y, bounds, margin) && !this.port.isPointBlocked(x, y, 0.5),
    };
  }

  /**
   * 目的地マーカーの枠のすぐ外（目的地に近い側）の地点を返す。
   * @param frame 枠
   * @param dest 目的地
   * @returns 地点
   */
  private resolveBesideFrame(frame: MissionMarkerFrame, dest: MissionDestinationCandidate): { x: number; y: number } {
    const { x, y, yaw, size } = frame;
    // 車道いっぱいの枠では、目的地の車線がある側の歩道で待たせる（反対側だと車道を渡り切れない）
    const across = (dest.y - y) * Math.cos(yaw) - (dest.x - x) * Math.sin(yaw);
    return resolveSafeSidePosition(this.port, x, y, across < -0.01 ? yaw + Math.PI : yaw, size * 0.5 + 1.2);
  }

  /**
   * ミッションの目的地（マーカー）を設定する。
   * @param mission ミッション状態
   * @param vehicle 対象車両
   * @param dest 目的地
   * @param destZ 目的地の高さ
   */
  private setMissionDestination(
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
    mission.marker = this.resolveMarkerFrame(vehicle, dest);
    mission.distanceMeters = Math.hypot(dest.x - vehicle.x, dest.y - vehicle.y);
    mission.phaseElapsedSec = 0;
    mission.hasDestination = true;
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
    if (!this.boardNpc(npc, vehicle, mission, dt, true)) return;

    // 乗客乗車完了：目的地を設定・表示する（マーカー脇にNPCは置かない）
    this.seatMissionPassenger(vehicle, npc);
    mission.npcId = null;
    this.assignNextTaxiStop(mission, vehicle);
  }

  /**
   * 乗り込み終えた乗客本人を席に着かせる。定員に達していれば乗せずに通常の市民へ戻す。
   * @param vehicle 対象車両
   * @param npc 乗り込み終えた乗客
   */
  private seatMissionPassenger(vehicle: VehicleActor, npc: NpcPedestrian): void {
    if (seatPassenger(vehicle, npc)) removePedestrian(this.port.pedestrians, npc);
    else this.releaseWaitingNpc(npc.id);
  }

  /**
   * 乗客を降ろす地点を選ぶ。1 チャンク以上離れた地点が無いマップでは、近い地点からも選ぶ。
   * @param vehicle 対象車両
   * @returns 降車地点（候補が無ければ null）
   */
  private pickPassengerDestination(vehicle: VehicleActor): MissionDestinationCandidate | null {
    for (const minDistance of PASSENGER_DESTINATION_MIN_DISTANCES_METERS) {
      const dest = pickMissionDestination(this.port, vehicle.x, vehicle.y, minDistance);
      if (dest) return dest;
    }
    return null;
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
   * タクシー目的地停車時の乗客降車フェーズ開始。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  /**
   * 降車フェーズへ遷移し、報酬対象と車両 HP 比率を記録する。
   * @param mission ミッション状態
   * @param vehicle 対象車両
   */
  private enterAlightingPhase(mission: VehicleMissionState, vehicle: VehicleActor): void {
    mission.phase = 'alighting';
    mission.phaseElapsedSec = 0;
    mission.rewardPlayerId = mission.activePlayerId;
    mission.lockedHpRatio = vehicle.maxHp > 0 ? Math.max(0, Math.min(1, vehicle.hp / vehicle.maxHp)) : 0;
  }

  /**
   * タクシー乗客の降車処理を開始する。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  private beginTaxiAlighting(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const [npc] = takePassengers(vehicle, 1);
    this.letPassengerAlight(vehicle, npc, 2.6);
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
    const npc = mission.npcId ? this.findNpcById(mission.npcId) : null;
    if (!npc?.alive || npc.state === 'dead') {
      mission.npcId = null;
      mission.hasDestination = false;
      mission.phase = 'idle_taxi';
      if (mission.rewardPlayerId) this.pushNotice(mission.rewardPlayerId, 'busted', 'ミッション失敗！');
      return;
    }

    mission.phaseElapsedSec += dt;
    this.walkAlightingNpcAway(npc, dt);

    if (mission.phaseElapsedSec < TAXI_ALIGHT_DURATION_SEC || npc.boarding) return;

    // 降車完了：報酬を付与し、NPCを通常市民へ解放（再乗車不可）、次の乗客待ちへ戻る
    this.releaseAlightedNpc(npc);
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
   * バスミッションの1ティック更新（game_rules_and_master_data §4.7）。
   * - 乗車マーカーは進行方向の最寄りの停留所に置き、そこで停車している間は定員に達するまで市民を乗せ続ける。
   * - 乗客がいる間は降車マーカーも置き、そこで停車するとランダムな人数が降りて報酬が入る。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @param dt 経過時間（秒）
   */
  private stepBusMission(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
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
  private refreshBusTargets(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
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
      marker: this.resolveMarkerFrame(vehicle, dest),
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
   * 終了・キャンセルされたミッションに紐づく単一／複数NPCを後始末する。
   * @param mission 対象ミッション
   * @param reason 終了理由
   */
  private cleanupMissionNpcs(mission: VehicleMissionState, reason: 'npc_dead' | 'cancelled'): void {
    const ids = new Set<string>(mission.passengerNpcIds ?? []);
    if (mission.npcId) ids.add(mission.npcId);
    for (const id of ids) {
      if (reason === 'cancelled') this.removeNpcById(id);
      else this.releaseNpcMissionOwner(id);
    }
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
   * 歩行NPCがバスへ乗車可能かどうかを判定する。
   * @param ped 対象歩行NPC
   * @param vehicle バス車両
   * @param maxSq 探索半径の2乗
   * @returns 乗車可能なら true
   */
  private isEligibleBusPassenger(ped: NpcPedestrian, vehicle: VehicleActor, maxSq: number): boolean {
    if (!ped.alive || ped.state === 'dead' || ped.role !== 'civilian') return false;
    if (ped.missionOwnerId || ped.noTaxiBoarding || this.alightedTaxiNpcIds.has(ped.id)) return false;
    const dx = ped.x - vehicle.x;
    const dy = ped.y - vehicle.y;
    return dx * dx + dy * dy <= maxSq;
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
      .filter((ped) => this.isEligibleBusPassenger(ped, vehicle, maxSq))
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
      const npc = this.findNpcById(id);
      if (!npc?.alive || npc.state === 'dead') continue;
      if (this.boardNpc(npc, vehicle, mission, dt, true)) this.seatMissionPassenger(vehicle, npc);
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
    leaving.forEach((npc, i) => this.letPassengerAlight(vehicle, npc, 2.8 + i * 0.55, i * intervalSec));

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
      const npc = this.findNpcById(id);
      if (!npc?.alive || npc.state === 'dead') continue;
      isExiting ||= npc.boarding !== null;
      this.walkAlightingNpcAway(npc, dt);
    }
    if (mission.phaseElapsedSec < TAXI_ALIGHT_DURATION_SEC || isExiting) return;

    for (const id of exitIds) {
      const npc = this.findNpcById(id);
      if (npc) this.releaseAlightedNpc(npc);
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

  /**
   * NPCを車両のそばまで歩かせ、扉を開けて乗り込ませる。先に乗り込み中のNPCがいれば少しずつ遅らせて順に乗せる。
   * @param npc 乗り込むNPC
   * @param vehicle 対象車両
   * @param mission ミッション状態
   * @param dt 経過時間（秒）
   * @param asPassenger 乗客として乗るか（false なら運転席）
   * @returns 乗り終えたら true（たどり着けないまま時間切れになった場合も乗ったものとして扱う）
   */
  private boardNpc(
    npc: NpcPedestrian,
    vehicle: VehicleActor,
    mission: VehicleMissionState,
    dt: number,
    asPassenger: boolean,
  ): boolean {
    if (npc.boarding) return stepBoarding(this.port, npc, dt) === 'seated';
    if (mission.phaseElapsedSec >= MISSION_NPC_BOARD_TIMEOUT_SEC) return true;
    const near = vehicleObbSurfaceDist(npc.x, npc.y, vehicle) <= MISSION_NPC_BOARD_SURFACE_DISTANCE;
    if (!near && !this.walkNpcToward(npc, vehicle.x, vehicle.y, dt, MISSION_NPC_BOARD_DISTANCE)) return false;
    const ahead = this.port.pedestrians.filter((p) => p.boarding?.vehicleId === vehicle.id).length;
    const delaySec = ahead * MISSION_NPC_BOARD_INTERVAL_SEC;
    return !beginEnter(this.port, npc, vehicle, { asPassenger, side: asPassenger ? -1 : 1, delaySec });
  }

  /**
   * NPCを目標座標へ向けて歩行させる共通ヘルパー。
   * @param npc 対象NPC
   * @param tx 目標X座標
   * @param ty 目標Y座標
   * @param dt 経過時間（秒）
   * @param arriveDist 到達判定距離（m）
   * @returns 到達したら true
   */
  private walkNpcToward(npc: NpcPedestrian, tx: number, ty: number, dt: number, arriveDist: number): boolean {
    const dx = tx - npc.x;
    const dy = ty - npc.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= arriveDist) return true;

    const stepDist = Math.min(dist, MISSION_NPC_WALK_SPEED * dt);
    const nx = dx / Math.max(1e-6, dist);
    const ny = dy / Math.max(1e-6, dist);
    npc.x += nx * stepDist;
    npc.y += ny * stepDist;
    npc.z = this.port.getGroundElevationAt(npc.x, npc.y, npc.z);
    npc.angle = Math.atan2(dy, dx);
    npc.vx = nx * MISSION_NPC_WALK_SPEED;
    npc.vy = ny * MISSION_NPC_WALK_SPEED;
    return dist - stepDist <= arriveDist;
  }

  /**
   * 報酬計算・加算・ポップアップ・通知・完了イベントを発行する。
   * @param playerId 受取プレイヤーID
   * @param mission 対象ミッション
   * @param vehicle 対象車両
   * @param label 通知見出し
   * @param passengerCountMultiplier 降車人数に応じた報酬倍率（バス以外は 1）
   */
  private grantReward(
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
  private pushNotice(playerId: string, kind: HudNoticeEvent['kind'], text: string): void {
    this.port.recentHudNotices.push({ playerId, kind, text });
  }

  /**
   * ミッションイベントを積むヘルパー。
   * @param type イベント種別
   * @param mission ミッション状態
   */
  private pushEvent(type: VehicleMissionEvent['type'], mission: VehicleMissionState): void {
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

  /**
   * 指定IDの歩行NPCを検索する。
   * @param npcId 検索対象NPC ID
   * @returns 該当NPC（無ければ null）
   */
  private findNpcById(npcId: string): NpcPedestrian | null {
    for (const ped of this.port.pedestrians) {
      if (ped.id === npcId) return ped;
    }
    return null;
  }

  /**
   * 指定IDの歩行NPCを配列から削除する。
   * @param npcId 削除対象NPC ID
   */
  private removeNpcById(npcId: string): void {
    const idx = this.port.pedestrians.findIndex((p) => p.id === npcId);
    if (idx >= 0) {
      this.port.pedestrians.splice(idx, 1);
    }
  }

  /**
   * 死亡したミッションNPCの専用フラグを解除する（死体は通常どおり一定時間で消滅させる）。
   * @param npcId 対象NPC ID
   */
  private releaseNpcMissionOwner(npcId: string): void {
    const npc = this.findNpcById(npcId);
    if (npc) {
      npc.missionOwnerId = null;
    }
  }
}
