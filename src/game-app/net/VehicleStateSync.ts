import { VEHICLE_SMOKE_HP_RATIO, vehicleHpRatio } from '../../domain/vfx/vehicleDamageVfx';
import { NpcPedestrianActor } from '../game/CharacterActor';
import type { VehicleActor } from '../game/VehicleActor';
import type { WorldState } from '../game/WorldState';
import type { NpcPedestrian } from '../game/WorldTypes';
import { getPedNumericId } from './SnapshotIds';

/** 車載武器と残弾数。非武装の車両は同期一覧から省く。 */
export interface SyncedVehicleWeapon {
  id: string;
  vehicleWeapon: VehicleActor['vehicleWeapon'];
  vehicleWeaponAmmo: number;
}

/** 車両の損傷状態（煤・凹み・火花・煙・炎の演出をゲスト側でも出すため。visual_update_daytime_tokyo_spec §8.4） */
export interface SyncedVehicleDamage {
  id: string;
  hp: number;
  maxHp: number;
  onFire: boolean;
  damageMask: number;
  burnGraceTimer: number;
}

/** 車外から見えるオープン車両（電動キックボード等）を運転している NPC の、外見を決める情報 */
export interface SyncedOpenRider {
  vehicleId: string;
  role: NpcPedestrian['role'];
  /** 歩行者の同期と同じ数値 ID（乗車中と降車後で同じ色違いになる） */
  numericId: number;
}

/**
 * 武装車両の搭載兵器と残弾数を抽出する。
 * @param world ホスト側のワールド状態
 * @returns 武装車両の同期情報
 */
export function buildSyncedVehicleWeapons(world: WorldState): SyncedVehicleWeapon[] {
  return Array.from(world.vehicles.values())
    .filter((v) => v.vehicleWeapon !== null)
    .map((v) => ({
      id: v.id,
      vehicleWeapon: v.vehicleWeapon,
      vehicleWeaponAmmo: v.vehicleWeaponAmmo,
    }));
}

/**
 * 車両武装状態の同期
 * 同期ペイロードから各車両の搭載兵器と残弾数を更新する。
 * applyWorldSyncPayloadの認知的複雑度を下げるために実装。
 * @param world ワールド状態
 * @param vehicleWeapons 同期車両武装配列
 */
export function syncVehicleWeapons(world: WorldState, vehicleWeapons: SyncedVehicleWeapon[]): void {
  const vwMap = new Map<string, SyncedVehicleWeapon>();
  for (const vw of vehicleWeapons) {
    vwMap.set(vw.id, vw);
  }
  for (const v of world.vehicles.values()) {
    const synced = vwMap.get(v.id);
    if (synced) {
      v.vehicleWeapon = synced.vehicleWeapon;
      v.vehicleWeaponAmmo = synced.vehicleWeaponAmmo;
    } else {
      v.vehicleWeapon = null;
      v.vehicleWeaponAmmo = 0;
    }
  }
}

/**
 * 損傷した（耐久度が減った・凹んだ・火が付いた）未爆発の車両の損傷状態を集める
 * @param world ホスト側のワールド状態
 * @returns 損傷状態の一覧
 */
export function buildSyncedVehicleDamage(world: WorldState): SyncedVehicleDamage[] {
  const out: SyncedVehicleDamage[] = [];
  for (const v of world.vehicles.values()) {
    if (v.exploded || (v.hp >= v.maxHp && v.damageMask === 0 && !v.onFire)) continue;
    out.push({
      id: v.id,
      hp: v.hp,
      maxHp: v.maxHp,
      onFire: v.onFire,
      damageMask: v.damageMask,
      burnGraceTimer: v.burnGraceTimer,
    });
  }
  return out;
}

/**
 * 車両の損傷状態の同期反映（載っていない未爆発の車両は無傷に戻す）
 * @param world ゲスト側のワールド状態
 * @param damage 同期された損傷状態（古いホストからは undefined）
 */
export function syncVehicleDamage(world: WorldState, damage: SyncedVehicleDamage[] | undefined): void {
  if (!Array.isArray(damage)) return;
  const byId = new Map<string, SyncedVehicleDamage>();
  for (const d of damage) byId.set(d.id, d);
  for (const v of world.vehicles.values()) {
    if (v.exploded) continue;
    const d = byId.get(v.id);
    v.maxHp = d?.maxHp ?? v.maxHp;
    v.hp = d ? d.hp : v.maxHp;
    v.onFire = d?.onFire ?? false;
    v.damageMask = d?.damageMask ?? 0;
    v.burnGraceTimer = d?.burnGraceTimer ?? 0;
    v.isSmoking = vehicleHpRatio(v.hp, v.maxHp) < VEHICLE_SMOKE_HP_RATIO;
    v.isBurning = v.onFire || v.hp <= 0;
  }
}

/**
 * オープン車両を運転している NPC の外見の情報を同期用配列へ抽出する
 * @param world ホスト側のワールド状態
 * @returns 同期用の一覧
 */
export function buildSyncedOpenRiders(world: WorldState): SyncedOpenRider[] {
  const out: SyncedOpenRider[] = [];
  for (const v of world.vehicles.values()) {
    if (!v.spec.openRider || !v.npcDriver) continue;
    out.push({ vehicleId: v.id, role: v.npcDriver.role, numericId: getPedNumericId(v.npcDriver) });
  }
  return out;
}

/**
 * オープン車両を運転している NPC を、ゲスト側の車両へ反映する（降りた後の歩行者と同じ ID にして、外見をそろえる）
 * @param world ゲスト側のワールド状態
 * @param riders 同期された NPC の一覧（いなければ undefined）
 */
export function syncOpenRiders(world: WorldState, riders: SyncedOpenRider[] | undefined): void {
  const byVehicle = new Map((riders ?? []).map((r) => [r.vehicleId, r]));
  for (const v of world.vehicles.values()) {
    const rider = byVehicle.get(v.id);
    if (!rider) v.npcDriver = null;
    else if (v.npcDriver?.numericId !== rider.numericId) {
      const { role, numericId } = rider;
      v.npcDriver = new NpcPedestrianActor({ id: `ped_${numericId}`, numericId, role, x: v.x, y: v.y });
    }
  }
}
