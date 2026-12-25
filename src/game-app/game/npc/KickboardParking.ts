/**
 * 商業ビルの入口の横に停めたキックボード（無人）の出し入れ
 *
 * 配置（StreetDressingPlan.kickboards）はマップ全体で決まっているが、広いマップでは千台を超えるため、
 * 車両の実体はプレイヤー（観測点）の近くの分だけ作り、離れたら片付ける。
 */

import type { KickboardPlacement } from '../../../domain/placement/streetDressing';
import type { VehicleCategory } from '../constants';
import { distanceToPopulationAnchor, type PopulationWorld } from '../PopulationAnchors';
import type { VehicleActor } from '../VehicleActor';

/** キックボードを出す距離 [m]（画面に入るより手前で出す） */
export const KICKBOARD_ACTIVATE_DISTANCE = 80;
/** 無人のキックボードを片付ける距離 [m] */
export const KICKBOARD_RELEASE_DISTANCE = 100;
/** 出し入れを確かめる周期 [秒] */
const KICKBOARD_CHECK_INTERVAL_SEC = 0.6;

/** キックボードを出し入れするワールド */
interface KickboardParkingWorld extends PopulationWorld {
  readonly vehicles: ReadonlyMap<string, VehicleActor>;
  spawnVehicle(category: VehicleCategory, x: number, y: number, angle: number): VehicleActor;
  despawnVehicle(id: string): void;
  isPointBlocked(x: number, y: number, radius: number): boolean;
  isOutsideAllPlayersVisibility(x: number, y: number): boolean;
}

/** キックボード 1 台分の停め場所 */
interface KickboardSlot {
  readonly placement: KickboardPlacement;
  /** この場所から出した車両（出していなければ null） */
  vehicleId: string | null;
  /** 壊されるなどして無くなった後か（見えている所へ急に出し直さない） */
  lost: boolean;
}

/** 入口の横のキックボードを、プレイヤーの近くの分だけ出しておく */
export class KickboardParking {
  private readonly slots: KickboardSlot[];
  private timer = 0;

  /**
   * @param world ワールド
   * @param placements マップ全体の配置
   */
  constructor(
    private readonly world: KickboardParkingWorld,
    placements: readonly KickboardPlacement[],
  ) {
    this.slots = placements.map((placement) => ({ placement, vehicleId: null, lost: false }));
  }

  /**
   * 一定の周期で、近くの停め場所に出し、遠くの無人の車両を片付ける
   * @param dt 経過時間（秒）
   */
  step(dt: number): void {
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = KICKBOARD_CHECK_INTERVAL_SEC;
    for (const slot of this.slots) {
      if (slot.vehicleId === null) this.trySpawn(slot);
      else this.updateSpawned(slot, slot.vehicleId);
    }
  }

  /**
   * 停め場所がプレイヤーに近ければキックボードを出す
   * @param slot 停め場所
   */
  private trySpawn(slot: KickboardSlot): void {
    const { x, y, angle } = slot.placement;
    if (distanceToPopulationAnchor(this.world, x, y) > KICKBOARD_ACTIVATE_DISTANCE) return;
    if (slot.lost && !this.world.isOutsideAllPlayersVisibility(x, y)) return;
    if (this.world.isPointBlocked(x, y, 0.3)) return;
    slot.vehicleId = this.world.spawnVehicle('kickboard', x, y, angle).id;
    slot.lost = false;
  }

  /**
   * 出したキックボードが無くなっていれば記録し、誰からも離れた無人のものは片付ける
   * @param slot 停め場所
   * @param vehicleId 出した車両の ID
   */
  private updateSpawned(slot: KickboardSlot, vehicleId: string): void {
    const v = this.world.vehicles.get(vehicleId);
    if (!v) {
      slot.vehicleId = null;
      slot.lost = true;
      return;
    }
    // 爆発した車両の片付けはワールドの残骸の規則に任せる
    if (v.driverId || v.exploded) return;
    if (distanceToPopulationAnchor(this.world, v.x, v.y) <= KICKBOARD_RELEASE_DISTANCE) return;
    this.world.despawnVehicle(vehicleId);
    slot.vehicleId = null;
  }
}
