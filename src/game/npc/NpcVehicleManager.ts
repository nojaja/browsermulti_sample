import { VehicleCategory, WeaponId } from '../constants';
import { GangZone, MapZone } from '../../map/MapData';
import type { VehicleEntity, WorldState } from '../WorldState';
import {
  NpcDriverRole,
  NpcPedestrian,
  NpcPedRole,
  ThreatReactionMode,
  ThreatSearchMode,
} from './NpcTypes';
import { PEDESTRIAN_CORPSE_DURATION_SEC } from '../config/npcConfig';
import { GangSystem } from './GangSystem';
import { EmergencyServiceManager } from './EmergencyServiceManager';
import { PoliceDispatchSystem } from './PoliceDispatchSystem';
import { NpcPedestrianManager } from './NpcPedestrianManager';
import { NpcTrafficManager } from './NpcTrafficManager';

export { PEDESTRIAN_CORPSE_DURATION_SEC };

/**
 * NPC 車両・歩行者・警察/軍・緊急車両・ギャングを統括するファサードクラス。
 */
export class NpcVehicleManager {
  readonly gangSystem: GangSystem;
  readonly emergencyManager: EmergencyServiceManager;
  readonly policeSystem: PoliceDispatchSystem;
  readonly pedManager: NpcPedestrianManager;
  readonly trafficManager: NpcTrafficManager;

  private seq = 1;

  constructor(world: WorldState) {
    this.gangSystem = new GangSystem(world);
    this.emergencyManager = new EmergencyServiceManager(world, this);
    this.policeSystem = new PoliceDispatchSystem(world, this);
    this.pedManager = new NpcPedestrianManager(world, this);
    this.trafficManager = new NpcTrafficManager(world, this);
  }

  get pedestrians(): NpcPedestrian[] {
    return this.pedManager.pedestrians;
  }

  get policeSpottingPlayer(): Map<string, boolean> {
    return this.policeSystem.policeSpottingPlayer;
  }

  allocateSeq(): number {
    return this.seq++;
  }

  peekSeq(): number {
    return this.seq;
  }

  spawnPedestrian(
    role: NpcPedRole,
    x: number,
    y: number,
    gangId?: string,
    weaponId: WeaponId = 'fist'
  ): NpcPedestrian {
    return this.pedManager.spawnPedestrian(role, x, y, gangId, weaponId);
  }

  damagePedestrian(ped: NpcPedestrian, amount: number, attackerId: string | null = null): void {
    this.pedManager.damagePedestrian(ped, amount, attackerId);
  }

  killPedestrian(ped: NpcPedestrian, corpseDurationSec = PEDESTRIAN_CORPSE_DURATION_SEC): void {
    this.pedManager.killPedestrian(ped, corpseDurationSec);
  }

  getRespect(playerId: string, gangId: string): number {
    return this.gangSystem.getRespect(playerId, gangId);
  }

  setRespect(playerId: string, gangId: string, value: number): void {
    this.gangSystem.setRespect(playerId, gangId, value);
  }

  getMapZoneAt(x: number, y: number): MapZone | null {
    return this.trafficManager.getMapZoneAt(x, y);
  }

  getGangZoneAt(x: number, y: number): GangZone | null {
    return this.gangSystem.getGangZoneAt(x, y);
  }

  pickCategoryForZone(zone: MapZone | null, roll: number): VehicleCategory {
    return this.trafficManager.pickCategoryForZone(zone, roll);
  }

  getSpawnAttemptsForCycle(density: number, maxPerCycle: number, cycleIndex: number): number {
    return this.trafficManager.getSpawnAttemptsForCycle(density, maxPerCycle, cycleIndex);
  }

  pickPedRoleForZone(zone: MapZone | null, roll: number): NpcPedRole {
    return this.pedManager.pickPedRoleForZone(zone, roll);
  }

  spawnNpcVehicle(
    category: VehicleCategory,
    x: number,
    y: number,
    angle: number,
    roleOverride?: NpcDriverRole
  ): VehicleEntity {
    return this.trafficManager.spawnNpcVehicle(category, x, y, angle, roleOverride);
  }

  getEffectiveMaxSpeed(v: VehicleEntity): number {
    return this.trafficManager.getEffectiveMaxSpeed(v);
  }

  notifyDangerEvent(x: number, y: number, kind: 'gunshot' | 'explosion' | 'fire', sourceId?: string | null): void {
    this.trafficManager.notifyDangerEvent(x, y, kind, sourceId);
  }

  handleCarjack(v: VehicleEntity, thiefId: string): void {
    this.trafficManager.handleCarjack(v, thiefId);
  }

  handleVehicleExploded(v: VehicleEntity): void {
    this.trafficManager.handleVehicleExploded(v);
  }

  step(dt: number): void {
    this.emergencyManager.tickCooldown(dt);
    this.trafficManager.stepTraffic(dt);
    this.pedManager.updatePedestrians(dt);
    this.pedManager.checkVehiclePedestrianCollisions();
  }

  updatePoliceAndMilitary(dt: number): void {
    this.policeSystem.updatePoliceAndMilitary(dt);
  }

  dispatchEmergencyVehicle(kind: 'ambulance' | 'firetruck', targetX: number, targetY: number): VehicleEntity {
    return this.emergencyManager.dispatchEmergencyVehicle(kind, targetX, targetY);
  }

  // --- エンジン側のNPC運転・行動AI制御コマンド群 ---

  gotoAreaInCar(vehicleId: string, x: number, y: number): void {
    this.trafficManager.gotoAreaInCar(vehicleId, x, y);
  }

  followCarInCar(vehicleId: string, targetVehicleId: string): void {
    this.trafficManager.followCarInCar(vehicleId, targetVehicleId);
  }

  setCharToStayInCar(vehicleId: string, stay: boolean): void {
    this.trafficManager.setCharToStayInCar(vehicleId, stay);
  }

  setCharDriveAggression(vehicleId: string, aggression: boolean): void {
    this.trafficManager.setCharDriveAggression(vehicleId, aggression);
  }

  setCharMaxDriveSpeed(vehicleId: string, maxSpeed: number | null): void {
    this.trafficManager.setCharMaxDriveSpeed(vehicleId, maxSpeed);
  }

  setCharToUseCarWeapon(vehicleId: string, enable: boolean): void {
    this.trafficManager.setCharToUseCarWeapon(vehicleId, enable);
  }

  makeCarADummy(vehicleId: string): void {
    this.trafficManager.makeCarADummy(vehicleId);
  }

  makeCarDriveAway(vehicleId: string): void {
    this.trafficManager.makeCarDriveAway(vehicleId);
  }

  giveDriverAndBrake(vehicleId: string): void {
    this.trafficManager.giveDriverAndBrake(vehicleId);
  }

  setCarJammedAccelerator(vehicleId: string, jammed: boolean): void {
    this.trafficManager.setCarJammedAccelerator(vehicleId, jammed);
  }

  setCharThreatSearch(
    vehicleId: string,
    searchMode: ThreatSearchMode,
    reactionMode: ThreatReactionMode
  ): void {
    this.trafficManager.setCharThreatSearch(vehicleId, searchMode, reactionMode);
  }
}
