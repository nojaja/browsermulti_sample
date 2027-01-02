import { vectorLength } from '../../../../../domain/math/scalar';
import type { NpcPedestrianActor as NpcPedestrian } from '../../../CharacterActor';
import { beginEnter } from '../../../systems/vehicle/VehicleBoarding';
import { TransitVehicle, type VehicleActor } from '../../../VehicleActor';
import {
  createOccupant,
  passengerRoomOf,
  removePedestrian,
  seatPassenger,
  takePassengers,
} from '../../../VehicleOccupants';
import type { INpcVehicleManager, IWorldState } from '../../../WorldTypes';
import { letPassengerOut } from '../../OccupantExit';
import { applyBrakingStop } from './TrafficSteering';

/** {@link TransitService} がワールドに求めるもの（直接使う項目） */
export type TransitServiceWorld = Pick<IWorldState, 'getGroundElevationAt' | 'isPointBlocked' | 'map' | 'vehicles'>;
/** AI 運転者が乗っている車両（updateNpcVehicle の入口で aiDriver の存在を確認した後の型） */
export type AiDrivenVehicle = VehicleActor & { aiDriver: NonNullable<VehicleActor['aiDriver']> };
/** 複数の乗客が順に乗り込む間隔（秒） */
const PASSENGER_BOARD_INTERVAL_SEC = 0.3;
/** NPCバス停停車後の再停車クールダウン（秒） */
const NPC_BUS_STOP_COOLDOWN_SEC = 14.0;
/** NPCバス停での乗降停車時間（秒） */
const NPC_BUS_STOP_DWELL_SEC = 3.0;
/** NPCタクシーの停車周期（秒） */
const NPC_TAXI_STOP_INTERVAL_SEC = 16.0;
/** NPCタクシーの乗降停車時間（秒） */
const NPC_TAXI_STOP_DWELL_SEC = 2.2;
/** NPCタクシーが一度に運ぶ乗客の人数 */
const NPC_TAXI_MAX_PASSENGERS = 1;
/** バス停で乗る市民がいないときに乗せる乗客の人数 */
const NPC_BUS_REFILL_COUNT = 2;
/**
 * 路線バス・タクシーの乗客になれる市民か（ミッションの待ち客と、降りたばかりの乗客は除く）
 * @param ped - 歩行NPC
 * @returns 乗客になれるなら true
 */
function isBoardableCivilian(ped: NpcPedestrian): boolean {
  if (!ped.alive || ped.downed || ped.role !== 'civilian') return false;
  return !ped.boarding && !ped.missionOwnerId && !ped.noTaxiBoarding;
}

/** NPCバスとタクシーの停車間隔、乗客の乗降と補充を管理する。 */
export class TransitService {
  /** NPCバス・タクシーごとの乗降再停車クールダウン（秒） */
  private readonly npcTransitCooldowns = new Map<string, number>();

  /**
   * 乗客を乗降させるワールドと歩行者管理を保持する。
   * @param world 走行中のワールド
   * @param manager NPC管理
   */
  constructor(
    private readonly world: TransitServiceWorld,
    private readonly manager: INpcVehicleManager,
  ) {}
  /**
   * NPCのバス・タクシーがミッションと同様の乗降停車動作を行う。
   * バスはバス停付近で停車して複数人の乗降を行い、タクシーは一定間隔で停車して1人の乗降を行う。
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   * @returns 停車処理を開始したフレームなら true
   */
  updateNpcTransitServiceStop(v: AiDrivenVehicle, dt: number): boolean {
    // 旅客運送車両クラス（TransitVehicle）はバスとタクシーだけ（vehicles.json の classKey: transit）
    if (!(v instanceof TransitVehicle)) {
      return false;
    }
    const prev = this.npcTransitCooldowns.get(v.id);
    if (prev === undefined) {
      this.npcTransitCooldowns.set(v.id, v.category === 'bus' ? 2.0 : NPC_TAXI_STOP_INTERVAL_SEC);
      return false;
    }
    const next = Math.max(0, prev - dt);
    this.npcTransitCooldowns.set(v.id, next);
    if (next > 0) return false;

    if (v.category === 'bus') {
      return this.tryTriggerNpcBusStop(v, dt);
    }
    return this.tryTriggerNpcTaxiStop(v, dt);
  }

  /**
   * NPCバスがバス停ゾーン付近に到達した際に停車・乗降処理を開始する。
   * @param v - NPCバス車両
   * @param dt - 経過時間（秒）
   * @returns 停車開始したなら true
   */
  private tryTriggerNpcBusStop(v: TransitVehicle & AiDrivenVehicle, dt: number): boolean {
    const atBusStop = this.world.map.facilityZones.some(
      (f) => f.kind === 'bus_stop' && vectorLength(f.x - v.x, f.y - v.y) <= f.radius + 4.0,
    );
    if (!atBusStop) return false;

    this.dropPassengers(v, Math.ceil(v.passengers.length * 0.5));
    if (this.boardNearbyCivilians(v, 3) === 0) this.refillPassengers(v, NPC_BUS_REFILL_COUNT);
    v.aiDriver.boardingDoorTimer = NPC_BUS_STOP_DWELL_SEC;
    this.npcTransitCooldowns.set(v.id, NPC_BUS_STOP_COOLDOWN_SEC);
    applyBrakingStop(v, dt);
    return true;
  }

  /**
   * NPCタクシーが一定間隔で停車し、空車なら乗車・乗車中なら降車を行う。
   * @param v - NPCタクシー車両
   * @param dt - 経過時間（秒）
   * @returns 停車開始したなら true
   */
  private tryTriggerNpcTaxiStop(v: TransitVehicle & AiDrivenVehicle, dt: number): boolean {
    if (v.passengers.length > 0) {
      this.dropPassengers(v, v.passengers.length);
    } else if (this.boardNearbyCivilians(v, NPC_TAXI_MAX_PASSENGERS, NPC_TAXI_MAX_PASSENGERS) === 0) {
      this.refillPassengers(v, NPC_TAXI_MAX_PASSENGERS, NPC_TAXI_MAX_PASSENGERS);
    }
    v.aiDriver.boardingDoorTimer = NPC_TAXI_STOP_DWELL_SEC;
    this.npcTransitCooldowns.set(v.id, NPC_TAXI_STOP_INTERVAL_SEC);
    applyBrakingStop(v, dt);
    return true;
  }

  /**
   * 乗客本人を、先に乗った人から順に歩道側（左）の扉から降ろす（降りた人は続けて乗らない）。
   * @param v - 対象車両
   * @param count - 降ろす人数
   */
  private dropPassengers(v: TransitVehicle, count: number): void {
    takePassengers(v, count).forEach((ped, i) => {
      ped.noTaxiBoarding = true;
      letPassengerOut(this.world, this.manager.pedestrians, v, ped, {
        side: -1,
        delaySec: i * PASSENGER_BOARD_INTERVAL_SEC,
      });
    });
  }

  /**
   * 乗る市民が近くにいないとき、乗客が乗っている状態を定員の範囲で作る。
   * @param v - 対象車両
   * @param count - 増やす人数
   * @param limit - 乗客の人数の上限（省略時は車両の定員）
   */
  private refillPassengers(v: TransitVehicle, count: number, limit?: number): void {
    const room = passengerRoomOf(v, this.manager.pedestrians, limit);
    for (let i = 0; i < Math.min(count, room); i++) {
      seatPassenger(v, createOccupant(v, this.manager.allocateSeq(), 'passenger'));
    }
  }

  /**
   * 付近の乗車可能な市民NPCを、定員を超えない範囲で車両へ乗せる。
   * @param v - 対象車両
   * @param maxBoard - 今回乗車させる最大人数
   * @param limit - 乗客の人数の上限（省略時は車両の定員）
   * @returns 実際に応答した市民NPC人数
   */
  private boardNearbyCivilians(v: TransitVehicle, maxBoard: number, limit?: number): number {
    const count = Math.min(maxBoard, passengerRoomOf(v, this.manager.pedestrians, limit));
    let boarded = 0;
    while (boarded < count) {
      const ped = this.findNearbyBoardableCivilian(v.x, v.y, 6.5);
      if (!ped) break;
      this.boardPassenger(ped, v, boarded * PASSENGER_BOARD_INTERVAL_SEC);
      boarded += 1;
    }
    return boarded;
  }
  /**
   * バス停付近で停車・徐行中のバスに待機市民を乗車させる
   * 概要: バス停ゾーン内で定員に空きがあり、6m以内に生存一般NPCがいれば乗り込ませる
   * 理由: バス乗車処理を分離し updateSpecialVehicleFeatures の複雑度を下げるため
   * @param v - バス車両
   */
  tryBoardBusPassenger(v: VehicleActor): void {
    if (passengerRoomOf(v, this.manager.pedestrians) <= 0) return;
    const atBusStop = this.world.map.facilityZones.some(
      (f) => f.kind === 'bus_stop' && Math.hypot(f.x - v.x, f.y - v.y) <= f.radius,
    );
    if (!atBusStop) return;
    const ped = this.findNearbyBoardableCivilian(v.x, v.y, 6.0);
    if (ped) this.boardPassenger(ped, v);
  }

  /**
   * 市民を乗客として乗り込ませる（扉の前に立てなければその場で乗ったことにする）
   * @param ped - 乗る市民
   * @param v - 対象車両
   * @param delaySec - 乗り込み始めるまでの待ち時間（秒）
   */
  private boardPassenger(ped: NpcPedestrian, v: VehicleActor, delaySec = 0): void {
    const opts = { asPassenger: true, autonomous: true, side: -1, delaySec } as const;
    if (beginEnter(this.world, ped, v, opts)) return;
    if (seatPassenger(v, ped)) removePedestrian(this.manager.pedestrians, ped);
  }

  /**
   * 指定座標の近くにいる乗車可能な一般市民NPCを検索する
   * 概要: 乗客になれる一般市民のうち、距離以内の最初の歩行NPCを返す
   * 理由: バスとタクシーの市民探索ループを共通化し重複と複雑度を排除するため
   * @param x - 基準X座標
   * @param y - 基準Y座標
   * @param maxDist - 最大距離
   * @returns 見つかった一般市民NPC（なければ null）
   */
  private findNearbyBoardableCivilian(x: number, y: number, maxDist: number) {
    for (const ped of this.manager.pedestrians) {
      if (!isBoardableCivilian(ped)) continue;
      if (vectorLength(ped.x - x, ped.y - y) < maxDist) {
        return ped;
      }
    }
    return null;
  }
}
