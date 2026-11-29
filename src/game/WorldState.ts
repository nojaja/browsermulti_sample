import {
  CRIME_SCORE_WEIGHTS,
  EXPLOSION_SPECS,
  ExplosionClass,
  PLAYER_COLORS,
  PLAYER_CONFIG,
  PLAYER_VISIBILITY_RADIUS,
  VEHICLES,
  VehicleCategory,
  WANTED_LEVELS,
  WEAPONS,
  WeaponId,
} from './constants';
import {
  BIOME_LIST,
  BIOME_NAMES,
  BiomeId,
  CityMapData,
  ELEVATION_STEP_METERS,
  generateCityMap,
  TileType,
} from '../map/MapData';
import type { TireCoatCode } from '../engine/SkidMarkSystem';
import { InputAction, PlayerInputState } from '../input/InputManager';
import { CombatantState, KillCause, MatchConfig, MatchRulesEngine } from './rules/GameRules';
import { formatKillMessage } from './rules/KillMessageFormatter';
import { AiControlMode, NpcDriverAI } from './npc/NpcTypes';
import { NpcVehicleManager } from './npc/NpcVehicleManager';

export interface WeaponSlot {
  id: WeaponId;
  ammo: number;
}

export interface PlayerEntity extends CombatantState {
  colorIndex: number;
  x: number;
  y: number;
  z: number;
  vz: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  armor: number;
  alive: boolean;
  respawnTimer: number;
  invulnTimer: number;
  invisTimer: number;
  electroTimer: number;
  electroCooldown: number;
  doubleDamageTimer: number;
  fastReloadTimer: number;
  stunTimer: number;
  stunCooldown: number;
  throwChargeSec: number;
  pendingExit: boolean;
  wantedLevel: number;
  crimeScore: number;
  wantedCooldownTimer: number;
  vehicleId: string | null;
  weapons: WeaponSlot[];
  activeWeaponIndex: number;
  fireCooldown: number;
  lastEnterExitPressed: boolean;
  lastNextWeaponPressed: boolean;
  lastPrevWeaponPressed: boolean;
  lastWeaponSlotMask: number;
  lastJumpPressed: boolean;
  lastSpecialPressed: boolean;
  lastDamageBy: string | null;
  onFire?: boolean;
  fireTimer?: number;
  shockProgress?: number;
  isShockedThisTick?: boolean;
  isCharred?: boolean;
  botTargetId?: string | null;
  botTargetTimer?: number;
  botVehiclePhase?: 'ram' | 'exit_attack';
  botVehicleDecisionTimer?: number;
  vehicleRamCooldown?: number;
}

export interface VehicleEntity {
  id: string;
  numericId?: number;
  category: VehicleCategory;
  x: number;
  y: number;
  z: number;
  vz: number;
  vx: number;
  vy: number;
  angle: number;
  turretAngle: number;
  gear: 1 | 2 | 3;
  hp: number;
  maxHp: number;
  driverId: string | null;
  sirenActive: boolean;
  braking: boolean;
  handbraking: boolean;
  skidding: boolean;
  tireCoat: TireCoatCode;
  throttleActive: boolean;
  isSmoking: boolean;
  isBurning: boolean;
  onFire: boolean;
  burnTimer: number;
  burnGraceTimer: number;
  bombTimer: number;
  chainExplosionTimer: number;
  doorTimer: number;
  damageMask: number;
  hitFlashTimer: number;
  exploded: boolean;
  wreckTimer: number;
  isPoliceNpc: boolean;
  policeTargetId: string | null;
  vehicleWeapon: 'machine_gun' | 'oil_slick' | 'mine' | 'car_bomb' | null;
  vehicleWeaponAmmo: number;
  vehicleFireCooldown: number;
  isNpc?: boolean;
  aiControlMode?: AiControlMode;
  honking?: boolean;
  antennaAngle?: number;
  jammedAccelerator?: boolean;
  gangId?: string;
  isRoadblock?: boolean;
  passengersCount?: number;
  taxiFareTimer?: number;
  lastDamageBy?: string | null;
  collisionRecoilTimer?: number;
  aiDriver?: NpcDriverAI;
}

export interface HazardEntity {
  id: string;
  kind: 'oil' | 'mine';
  ownerId: string;
  x: number;
  y: number;
  armTimer: number;
  ttl: number;
}

export interface PickupEntity {
  id: string;
  x: number;
  y: number;
  kind: 'weapon' | 'armor' | 'health' | 'powerup' | 'vehicle_weapon' | 'bribe';
  weaponId?: WeaponId;
  vehicleWeapon?: 'machine_gun' | 'oil_slick' | 'mine';
  powerupType?: 'invuln' | 'invis' | 'electro' | 'gang' | 'double_damage' | 'fast_reload';
  respawnTimer: number;
}

export interface GuardEntity {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  hp: number;
  fireCooldown: number;
}

export interface ProjectileEntity {
  id: string;
  ownerId: string;
  weaponId: WeaponId;
  x: number;
  y: number;
  z?: number;
  vx: number;
  vy: number;
  vz?: number;
  ttl: number;
  damage: number;
  explosionRadius: number;
  isThrowable?: boolean;
  fuseTimer?: number;
  killCause?: KillCause;
}

export interface ExplosionEvent {
  eventId: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  explosionClass: ExplosionClass;
  attackerId: string | null;
}

export interface FireZone {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  ttl: number;
  maxTtl: number;
  ownerId: string | null;
  isWallFire: boolean;
}

export interface BloodSparkEvent {
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  isFatal: boolean;
  isCharred: boolean;
}

export interface SparkEvent {
  x: number;
  y: number;
  vx: number;
  vy: number;
  paintHex?: number;
  kind?: 'bullet_spark' | 'scrape_spark';
}

export interface LightningArc {
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
}

export interface WaterJetEvent {
  x: number;
  y: number;
  angle: number;
  rangeMeters: number;
}

export interface CollisionAudioEvent {
  x: number;
  y: number;
  speed: number;
}

export interface VehicleRunOverEvent {
  x: number;
  y: number;
  speed: number;
}

export interface ShotAudioEvent {
  playerId: string;
  weaponId: WeaponId;
  x: number;
  y: number;
  angle?: number;
  isSilenced?: boolean;
}

export interface MeleeHitEvent {
  attackerId: string;
  x: number;
  y: number;
}

export interface PickupAudioEvent {
  playerId: string;
  x: number;
  y: number;
}

export interface PlayerKillEvent {
  attackerId: string | null;
  victimId: string;
  x: number;
  y: number;
}

export type ScorePopupCategory =
  | 'kill_weapon'
  | 'kill_ram'
  | 'kill_bomb'
  | 'vehicle_destroy'
  | 'vehicle_hit'
  | 'carjack'
  | 'minor_hit';

export interface ScorePopupEvent {
  x: number;
  y: number;
  z: number;
  amount: number;
  category: ScorePopupCategory;
}

export interface HudNoticeEvent {
  playerId: string;
  kind: 'vehicle' | 'pickup' | 'kill' | 'busted' | 'biome';
  text: string;
}

export interface TrainState {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  waypointIndex: number;
  speed?: number;
  stationPhase?: 'cruise' | 'entry' | 'stop' | 'platform' | 'exit';
  stationTimer?: number;
  currentStationId?: string | null;
}

export type VehicleDamageStage = 0 | 1 | 2 | 3 | 4 | 5;

export interface VehicleObbContact {
  hit: boolean;
  nx: number;
  ny: number;
  damageNx: number;
  damageNy: number;
  penetration: number;
  surfaceDist: number;
}

/**
 * 車両の有向境界ボックス(OBB)と円(歩行者/プレイヤー)の接触・外向き法線・表面距離を算出する。
 */
export function computeVehicleObbContact(
  x: number,
  y: number,
  radius: number,
  v: Pick<VehicleEntity, 'x' | 'y' | 'angle' | 'category'>
): VehicleObbContact {
  const spec = VEHICLES[v.category];
  const halfL = spec.lengthMeters * 0.5;
  const halfW = spec.widthMeters * 0.5;
  const dx = x - v.x;
  const dy = y - v.y;
  const cosNeg = Math.cos(-v.angle);
  const sinNeg = Math.sin(-v.angle);
  const localX = dx * cosNeg - dy * sinNeg;
  const localY = dx * sinNeg + dy * cosNeg;

  const clampedX = Math.max(-halfL, Math.min(halfL, localX));
  const clampedY = Math.max(-halfW, Math.min(halfW, localY));
  const rx = localX - clampedX;
  const ry = localY - clampedY;
  const surfaceDist = Math.hypot(rx, ry);

  let lnx = 0;
  let lny = 0;
  let dmgLnx = 0;
  let dmgLny = 0;
  let penetration = 0;
  let hit = false;

  if (surfaceDist < radius) {
    hit = true;
    if (surfaceDist > 1e-5) {
      lnx = rx / surfaceDist;
      lny = ry / surfaceDist;
      dmgLnx = lnx;
      dmgLny = lny;
      penetration = radius - surfaceDist;
    } else {
      const penX = halfL - Math.abs(localX);
      const penY = halfW - Math.abs(localY);
      if (penX < penY) {
        lnx = localX >= 0 ? 1 : -1;
        lny = 0;
        penetration = penX + radius;
      } else {
        lnx = 0;
        lny = localY >= 0 ? 1 : -1;
        penetration = penY + radius;
      }
      const ex = localX / Math.max(0.1, halfL);
      const ey = localY / Math.max(0.1, halfW);
      const eLen = Math.hypot(ex, ey);
      if (eLen > 1e-5) {
        dmgLnx = ex / eLen;
        dmgLny = ey / eLen;
      } else {
        dmgLnx = lnx;
        dmgLny = lny;
      }
    }
  } else if (surfaceDist > 1e-5) {
    lnx = rx / surfaceDist;
    lny = ry / surfaceDist;
    dmgLnx = lnx;
    dmgLny = lny;
  }

  const cosA = Math.cos(v.angle);
  const sinA = Math.sin(v.angle);
  const nx = lnx * cosA - lny * sinA;
  const ny = lnx * sinA + lny * cosA;
  const damageNx = dmgLnx * cosA - dmgLny * sinA;
  const damageNy = dmgLnx * sinA + dmgLny * cosA;

  return { hit, nx, ny, damageNx, damageNy, penetration, surfaceDist };
}

export interface VehicleObbObbCollision {
  hit: boolean;
  nx: number;
  ny: number;
  penetration: number;
  contactX: number;
  contactY: number;
}

/**
 * 2台の車両の有向境界ボックス(OBB)同士のSAT(分離軸定理)衝突判定を行い、
 * 最小貫通深度・衝突法線(a -> b)・近似接触点を返す。
 */
export function computeVehicleObbObbCollision(
  a: Pick<VehicleEntity, 'x' | 'y' | 'angle' | 'category'>,
  b: Pick<VehicleEntity, 'x' | 'y' | 'angle' | 'category'>,
  relVx = 0,
  relVy = 0
): VehicleObbObbCollision {
  const specA = VEHICLES[a.category];
  const specB = VEHICLES[b.category];
  const halfLA = specA.lengthMeters * 0.5;
  const halfWA = specA.widthMeters * 0.5;
  const halfLB = specB.lengthMeters * 0.5;
  const halfWB = specB.widthMeters * 0.5;

  const cosA = Math.cos(a.angle);
  const sinA = Math.sin(a.angle);
  const cosB = Math.cos(b.angle);
  const sinB = Math.sin(b.angle);

  const a0x = cosA;
  const a0y = sinA;
  const a1x = -sinA;
  const a1y = cosA;

  const b0x = cosB;
  const b0y = sinB;
  const b1x = -sinB;
  const b1y = cosB;

  const dx = b.x - a.x;
  const dy = b.y - a.y;

  const axes: Array<[number, number]> = [
    [a0x, a0y],
    [a1x, a1y],
    [b0x, b0y],
    [b1x, b1y],
  ];

  let minOverlap = Infinity;
  let bestNx = 1;
  let bestNy = 0;

  let minApproachOverlap = Infinity;
  let bestApproachNx = 1;
  let bestApproachNy = 0;
  const hasRelVel = Math.hypot(relVx, relVy) > 0.5;

  for (const [ux, uy] of axes) {
    const rA = Math.abs(ux * a0x + uy * a0y) * halfLA + Math.abs(ux * a1x + uy * a1y) * halfWA;
    const rB = Math.abs(ux * b0x + uy * b0y) * halfLB + Math.abs(ux * b1x + uy * b1y) * halfWB;
    const projDist = Math.abs(dx * ux + dy * uy);
    const overlap = rA + rB - projDist;
    if (overlap <= 0) {
      return { hit: false, nx: 0, ny: 0, penetration: 0, contactX: 0, contactY: 0 };
    }
    const sign = dx * ux + dy * uy >= 0 ? 1 : -1;
    const nxCand = ux * sign;
    const nyCand = uy * sign;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      bestNx = nxCand;
      bestNy = nyCand;
    }
    if (hasRelVel) {
      const approachOnAxis = relVx * nxCand + relVy * nyCand;
      if (approachOnAxis > 0.5 && overlap < minApproachOverlap) {
        minApproachOverlap = overlap;
        bestApproachNx = nxCand;
        bestApproachNy = nyCand;
      }
    }
  }

  // 深くめり込んでいる初期接触等でも、接近速度のある衝突面法線を優先する
  if (hasRelVel && Number.isFinite(minApproachOverlap) && minApproachOverlap <= minOverlap * 1.8) {
    minOverlap = minApproachOverlap;
    bestNx = bestApproachNx;
    bestNy = bestApproachNy;
  }

  // AのOBB上でBの中心に最も近い点と、BのOBB上でAの中心に最も近い点の中点を近似接触点とする
  const localBx = dx * a0x + dy * a0y;
  const localBy = dx * a1x + dy * a1y;
  const cAx = Math.max(-halfLA, Math.min(halfLA, localBx));
  const cAy = Math.max(-halfWA, Math.min(halfWA, localBy));
  const pAx = a.x + cAx * a0x + cAy * a1x;
  const pAy = a.y + cAx * a0y + cAy * a1y;

  const localAx = -dx * b0x - dy * b0y;
  const localAy = -dx * b1x - dy * b1y;
  const cBx = Math.max(-halfLB, Math.min(halfLB, localAx));
  const cBy = Math.max(-halfWB, Math.min(halfWB, localAy));
  const pBx = b.x + cBx * b0x + cBy * b1x;
  const pBy = b.y + cBx * b0y + cBy * b1y;

  return {
    hit: true,
    nx: bestNx,
    ny: bestNy,
    penetration: minOverlap,
    contactX: (pAx + pBx) * 0.5,
    contactY: (pAy + pBy) * 0.5,
  };
}

/**
 * 移動中の車両が歩行者/プレイヤーへ与える衝突ダメージを移動速度と衝突角度(法線内積)から算出する。
 * 静止中および進行していない方向(cosθ <= 0)への接触は 0 となる。
 */
export function computeVehiclePedestrianImpactDamage(
  v: Pick<VehicleEntity, 'vx' | 'vy' | 'category'>,
  nx: number,
  ny: number,
  isDownedOrStunned: boolean
): number {
  const speed = Math.hypot(v.vx, v.vy);
  if (speed <= 0.001) return 0;
  const impactSpeed = v.vx * nx + v.vy * ny;
  const minImpactSpeed = 2.5;
  if (impactSpeed <= minImpactSpeed) return 0;
  if (isDownedOrStunned) return 100;
  const spec = VEHICLES[v.category];
  const massFactor = Math.max(0.85, Math.min(1.4, Math.sqrt(spec.massRatio)));
  return (impactSpeed - minImpactSpeed) * 6.5 * massFactor;
}

/**
 * 仕様 3.1節: 車両ダメージの 5 段階遷移 (Stage 0〜5)
 */
export function getVehicleDamageStage(v: VehicleEntity): VehicleDamageStage {
  if (v.exploded) return 5;
  if (v.hp <= 0 || v.burnGraceTimer > 0) return 4;
  if (!Number.isFinite(v.maxHp) || v.maxHp <= 0) return 0;
  const ratio = v.hp / v.maxHp;
  if (ratio <= 0.2) return 3;
  if (ratio <= 0.45) return 2;
  if (ratio <= 0.75) return 1;
  return 0;
}

export const PLAYER_CORPSE_DURATION_SEC = 20.0;
export const VEHICLE_WRECK_DURATION_SEC = 20.0;

export interface PlayerCorpse {
  id: string;
  playerId: string;
  x: number;
  y: number;
  angle: number;
  colorIndex: number;
  isCharred: boolean;
  timer: number;
}

/**
 * ゲーム全体の権威状態（プレイヤー、車両、銃弾、アイテム、警察、Bot AI）
 */
export class WorldState {
  readonly map: CityMapData;
  readonly rules: MatchRulesEngine;
  readonly players = new Map<string, PlayerEntity>();
  readonly vehicles = new Map<string, VehicleEntity>();
  readonly pickups: PickupEntity[] = [];
  readonly projectiles: ProjectileEntity[] = [];
  readonly hazards: HazardEntity[] = [];
  readonly fireZones: FireZone[] = [];
  readonly guards: GuardEntity[] = [];
  readonly playerCorpses: PlayerCorpse[] = [];
  readonly recentExplosions: ExplosionEvent[] = [];
  readonly recentSparks: SparkEvent[] = [];
  readonly recentBloodSparks: BloodSparkEvent[] = [];
  readonly recentCollisions: CollisionAudioEvent[] = [];
  readonly recentVehicleRunOvers: VehicleRunOverEvent[] = [];
  readonly recentShots: ShotAudioEvent[] = [];
  readonly recentMeleeHits: MeleeHitEvent[] = [];
  readonly recentPickups: PickupAudioEvent[] = [];
  readonly recentKills: PlayerKillEvent[] = [];
  readonly recentScorePopups: ScorePopupEvent[] = [];
  readonly recentHudNotices: HudNoticeEvent[] = [];
  readonly recentWantedIncreases: string[] = [];
  private readonly vehicleDamageCooldowns = new Map<string, number>();
  readonly activeLightningArcs: LightningArc[] = [];
  readonly recentWaterJets: WaterJetEvent[] = [];
  readonly train: TrainState = { active: false, x: 0, y: 0, angle: 0, waypointIndex: 0 };
  readonly npcManager: NpcVehicleManager;

  elapsedSec = 0;
  private latestInputs = new Map<string, PlayerInputState>();
  private lastPlayerBiome = new Map<string, BiomeId>();
  private nextEntitySeq = 1;

  constructor(config: MatchConfig) {
    this.map = generateCityMap(config.mapId);
    this.rules = new MatchRulesEngine(config, []);
    this.npcManager = new NpcVehicleManager(this);

    for (const ps of this.map.pickupSpawns) {
      this.pickups.push({
        id: ps.id,
        x: ps.x,
        y: ps.y,
        kind: ps.kind,
        weaponId: ps.weaponId,
        vehicleWeapon: ps.vehicleWeapon,
        powerupType: ps.powerupType,
        respawnTimer: 0,
      });
    }

    if (this.map.trainLoopWaypoints.length >= 2) {
      this.train.active = true;
      this.train.x = this.map.trainLoopWaypoints[0].x;
      this.train.y = this.map.trainLoopWaypoints[0].y;
      this.train.waypointIndex = 1;
    }
  }

  addPlayer(id: string, name: string, isBot: boolean, colorIndex?: number): PlayerEntity {
    const idx = this.players.size;
    const sp = this.selectSafeSpawnPoint();
    const paletteSize = PLAYER_COLORS.length;
    const usedColors = new Set(Array.from(this.players.values(), (pl) => pl.colorIndex % paletteSize));
    let resolvedColor = (((colorIndex ?? idx) % paletteSize) + paletteSize) % paletteSize;
    if (usedColors.has(resolvedColor) && usedColors.size < paletteSize) {
      for (let c = 0; c < paletteSize; c++) {
        if (!usedColors.has(c)) {
          resolvedColor = c;
          break;
        }
      }
    }
    const p: PlayerEntity = {
      id,
      name,
      isBot,
      colorIndex: resolvedColor,
      score: 0,
      kills: 0,
      deaths: 0,
      tagTimeSec: 0,
      isTagTarget: this.rules.config.mode === 'tag' && idx === 0,
      x: sp.x,
      y: sp.y,
      z: this.getGroundElevationAt(sp.x, sp.y),
      vz: 0,
      vx: 0,
      vy: 0,
      angle: 0,
      hp: PLAYER_CONFIG.maxHp,
      armor: 0,
      alive: true,
      respawnTimer: 0,
      invulnTimer: PLAYER_CONFIG.respawnInvulnSec,
      invisTimer: 0,
      electroTimer: 0,
      electroCooldown: 0,
      doubleDamageTimer: 0,
      fastReloadTimer: 0,
      stunTimer: 0,
      stunCooldown: 0,
      throwChargeSec: 0,
      pendingExit: false,
      wantedLevel: 0,
      crimeScore: 0,
      wantedCooldownTimer: 0,
      vehicleId: null,
      weapons: [{ id: 'fist', ammo: Infinity }],
      activeWeaponIndex: 0,
      fireCooldown: 0,
      lastEnterExitPressed: false,
      lastNextWeaponPressed: false,
      lastPrevWeaponPressed: false,
      lastWeaponSlotMask: 0,
      lastJumpPressed: false,
      lastSpecialPressed: false,
      lastDamageBy: null,
    };
    this.players.set(id, p);
    this.rules.combatants.push(p);
    return p;
  }

  spawnVehicle(category: VehicleCategory, x: number, y: number, angle: number, isPoliceNpc = false): VehicleEntity {
    const spec = VEHICLES[category];
    const seq = this.nextEntitySeq++;
    const id = `veh_${seq}`;
    const v: VehicleEntity = {
      id,
      numericId: 1000 + seq,
      category,
      x,
      y,
      z: this.getGroundElevationAt(x, y),
      vz: 0,
      vx: 0,
      vy: 0,
      angle,
      turretAngle: angle,
      gear: 1,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      driverId: null,
      sirenActive: false,
      honking: false,
      braking: false,
      handbraking: false,
      skidding: false,
      tireCoat: 0,
      throttleActive: false,
      isSmoking: false,
      isBurning: false,
      onFire: false,
      burnTimer: 0,
      burnGraceTimer: 0,
      bombTimer: 0,
      chainExplosionTimer: 0,
      doorTimer: 0,
      damageMask: 0,
      hitFlashTimer: 0,
      exploded: false,
      wreckTimer: 0,
      isPoliceNpc,
      policeTargetId: null,
      vehicleWeapon: null,
      vehicleWeaponAmmo: 0,
      vehicleFireCooldown: 0,
    };
    this.vehicles.set(id, v);
    return v;
  }

  applyInput(playerId: string, input: PlayerInputState): void {
    this.latestInputs.set(playerId, input);
  }

  step(dt: number): void {
    if (this.rules.isFinished()) return;
    this.elapsedSec += dt;
    this.recentExplosions.length = 0;
    this.recentSparks.length = 0;
    this.recentBloodSparks.length = 0;
    this.recentCollisions.length = 0;
    this.recentVehicleRunOvers.length = 0;
    this.recentShots.length = 0;
    this.recentMeleeHits.length = 0;
    this.recentPickups.length = 0;
    this.recentKills.length = 0;
    this.recentScorePopups.length = 0;
    this.recentHudNotices.length = 0;
    this.recentWantedIncreases.length = 0;
    this.activeLightningArcs.length = 0;
    this.recentWaterJets.length = 0;

    for (const p of this.players.values()) {
      p.isShockedThisTick = false;
    }
    for (const ped of this.npcManager.pedestrians) {
      ped.isShockedThisTick = false;
    }

    for (const p of this.players.values()) {
      if (p.isBot && p.alive) {
        this.latestInputs.set(p.id, this.computeBotInput(p, dt));
      }
    }

    for (const p of this.players.values()) {
      this.updatePlayer(p, dt);
    }

    for (const v of this.vehicles.values()) {
      this.updateVehicle(v, dt);
      if (v.exploded && v.wreckTimer <= 0) {
        this.vehicles.delete(v.id);
      }
    }

    // バイオーム進入判定: エリア境界を跨いだプレイヤーへバイオーム名を通知
    for (const p of this.players.values()) {
      if (!p.alive) continue;
      const biome = this.getBiomeAtWorld(p.x, p.y);
      if (this.lastPlayerBiome.get(p.id) !== biome) {
        this.lastPlayerBiome.set(p.id, biome);
        this.recentHudNotices.push({
          playerId: p.id,
          kind: 'biome',
          text: BIOME_NAMES[biome] ?? biome,
        });
      }
    }

    this.resolveVehicleCollisions();
    this.npcManager.step(dt);
    this.updatePoliceAI(dt);
    this.updateGuards(dt);
    this.resolveActorCollisions();
    this.updateHazards(dt);
    this.updateFireZones(dt);
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateTrain(dt);
    this.updatePlayerCorpses(dt);

    // 感電継続が途切れた歩行者・プレイヤーの感電蓄積をリセット
    for (const p of this.players.values()) {
      if (!p.isShockedThisTick && p.shockProgress) {
        p.shockProgress = 0;
      }
    }
    for (const ped of this.npcManager.pedestrians) {
      if (!ped.isShockedThisTick && ped.shockProgress) {
        ped.shockProgress = 0;
      }
    }

    this.updateBurningEntities(dt);

    this.rules.tick(dt);
  }

  private updatePlayer(p: PlayerEntity, dt: number): void {
    if (!p.alive) {
      p.respawnTimer -= dt;
      if (p.respawnTimer <= 0) {
        this.respawnPlayer(p);
      }
      return;
    }

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.invisTimer > 0) p.invisTimer = Math.max(0, p.invisTimer - dt);
    if (p.electroTimer > 0) p.electroTimer = Math.max(0, p.electroTimer - dt);
    if (p.electroCooldown > 0) p.electroCooldown = Math.max(0, p.electroCooldown - dt);
    if (p.doubleDamageTimer > 0) p.doubleDamageTimer = Math.max(0, p.doubleDamageTimer - dt);
    if (p.fastReloadTimer > 0) p.fastReloadTimer = Math.max(0, p.fastReloadTimer - dt);
    if (p.stunCooldown > 0) p.stunCooldown = Math.max(0, p.stunCooldown - dt);
    if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    if ((p.vehicleRamCooldown ?? 0) > 0) p.vehicleRamCooldown = Math.max(0, (p.vehicleRamCooldown ?? 0) - dt);

    // ElectroFingers 接触判定
    if (p.electroTimer > 0 && p.electroCooldown <= 0 && p.vehicleId === null) {
      for (const other of this.players.values()) {
        if (other.id === p.id || !other.alive || other.vehicleId !== null) continue;
        if (Math.hypot(other.x - p.x, other.y - p.y) <= 1.2) {
          this.damagePlayer(other.id, 50, p.id, KillCause.WEAPON, 'electro_gun');
          other.stunTimer = 1.5;
          p.electroCooldown = 1.0;
          break;
        }
      }
    }

    if (p.stunTimer > 0) {
      p.stunTimer = Math.max(0, p.stunTimer - dt);
      p.vx = 0;
      p.vy = 0;
      if (p.stunTimer === 0) {
        // スタン復帰直後の連続スタン（永久フリーズ）を防ぐ耐性時間
        p.stunCooldown = 1.5;
      }
      return;
    }

    if (p.wantedLevel === 1) {
      const spec = WANTED_LEVELS[0];
      const isSpotted = this.npcManager.policeSpottingPlayer.get(p.id) ?? false;
      if (isSpotted) {
        p.wantedCooldownTimer = 0;
      } else if (spec.cooldownSec > 0) {
        p.wantedCooldownTimer += dt;
        if (p.wantedCooldownTimer >= spec.cooldownSec) {
          this.clearWantedLevel(p.id);
        }
      }
    }

    const input = this.latestInputs.get(p.id);
    if (!input) return;

    // 武器双方向切替 (X / Z) および歩行時 1/2/3 ダイレクト切替
    const nextPressed = (input.actions & InputAction.NEXT_WEAPON) !== 0;
    const prevPressed = (input.actions & InputAction.PREV_WEAPON) !== 0;
    if (nextPressed && !p.lastNextWeaponPressed && p.weapons.length > 1) {
      p.activeWeaponIndex = (p.activeWeaponIndex + 1) % p.weapons.length;
      p.throwChargeSec = 0;
    }
    if (prevPressed && !p.lastPrevWeaponPressed && p.weapons.length > 1) {
      p.activeWeaponIndex = (p.activeWeaponIndex - 1 + p.weapons.length) % p.weapons.length;
      p.throwChargeSec = 0;
    }
    p.lastNextWeaponPressed = nextPressed;
    p.lastPrevWeaponPressed = prevPressed;

    const slotMask =
      input.actions & (InputAction.WEAPON_1 | InputAction.WEAPON_2 | InputAction.WEAPON_3);
    if (!p.vehicleId) {
      const rising = slotMask & ~p.lastWeaponSlotMask;
      const targetIndex =
        (rising & InputAction.WEAPON_1) !== 0
          ? 0
          : (rising & InputAction.WEAPON_2) !== 0
            ? 1
            : (rising & InputAction.WEAPON_3) !== 0
              ? 2
              : -1;
      if (targetIndex >= 0 && targetIndex < p.weapons.length) {
        p.activeWeaponIndex = targetIndex;
        p.throwChargeSec = 0;
      }
    }
    p.lastWeaponSlotMask = slotMask;

    // 車両乗降エッジ判定
    const enterPressed = (input.actions & InputAction.ENTER_EXIT) !== 0;
    if (enterPressed && !p.lastEnterExitPressed) {
      if (p.vehicleId) {
        this.exitVehicle(p);
      } else {
        this.tryEnterNearestVehicle(p);
      }
    }
    p.lastEnterExitPressed = enterPressed;

    if (p.vehicleId) {
      const v = this.vehicles.get(p.vehicleId);
      if (!v || v.exploded) {
        p.vehicleId = null;
        p.pendingExit = false;
      } else if (v.driverId !== p.id) {
        // 他のドライバーに運転権が移った場合は車内に取り残されないよう安全に降車させる
        this.placePlayerOutsideVehicle(p, v);
        p.vehicleId = null;
        p.pendingExit = false;
      } else {
        this.driveVehicle(p, v, input, dt);

        p.x = v.x;
        p.y = v.y;
        p.angle = v.angle;

        if (v.category === 'ambulance' && p.hp < PLAYER_CONFIG.maxHp) {
          p.hp = Math.min(PLAYER_CONFIG.maxHp, p.hp + 5 * dt);
        }
        // 緊急車両（パトカー・救急車・消防車・SWAT）は塗装・修理ショップ利用不可
        const isEmergency = ['police', 'ambulance', 'firetruck', 'swat'].includes(v.category);
        if (!isEmergency) {
          for (const shop of this.map.paintShops) {
            if (Math.hypot(v.x - shop.x, v.y - shop.y) < 4.5 && (p.wantedLevel > 0 || v.hp < v.maxHp)) {
              if (p.score >= 1000) {
                p.score -= 1000;
                v.hp = v.maxHp;
                v.burnTimer = 0;
                v.isSmoking = false;
                v.isBurning = false;
                this.clearWantedLevel(p.id);
              }
            }
          }
        }
        return;
      }
    }

    // カメラパン中はキャラクターの移動を止める
    const isCameraPan = (input.actions & InputAction.CAMERA_PAN) !== 0;

    const startGroundZ = this.getGroundElevationAt(p.x, p.y);
    const isGrounded = p.z <= startGroundZ + 0.05 && p.vz <= 0;

    // 徒歩移動（タンク操作 vs ダイレクト操作）
    if (!isCameraPan) {
      const isTank = (input.actions & InputAction.TANK_MODE) !== 0;
      const baseSpeed =
        (input.actions & InputAction.SPRINT) !== 0 ? PLAYER_CONFIG.sprintSpeed : PLAYER_CONFIG.walkSpeed;

      if (isTank) {
        p.angle += input.moveX * 4.2 * dt;
        const forwardInput = -input.moveY; // ArrowUp (-1) -> +1
        if (isGrounded) {
          const speed = forwardInput >= 0 ? baseSpeed : baseSpeed * 0.65;
          p.vx = Math.cos(p.angle) * forwardInput * speed;
          p.vy = Math.sin(p.angle) * forwardInput * speed;
        } else {
          // ジャンプ中も方向変換に追従して進行方向を変えられる
          const speed =
            forwardInput !== 0
              ? forwardInput * (forwardInput >= 0 ? baseSpeed : baseSpeed * 0.65)
              : Math.hypot(p.vx, p.vy);
          p.vx = Math.cos(p.angle) * speed;
          p.vy = Math.sin(p.angle) * speed;
        }
      } else {
        p.vx = input.moveX * baseSpeed;
        p.vy = input.moveY * baseSpeed;
        p.angle = input.aimAngle;
      }
    } else if (isCameraPan && isGrounded) {
      p.vx = 0;
      p.vy = 0;
    }

    // ジャンプ開始判定 (Space) - 全車両(最大高さ約2.9m)を飛び越えられる初速(最高高度約3.24m)
    const jumpPressed = (input.actions & InputAction.JUMP_HANDBRAKE) !== 0;
    if (jumpPressed && !p.lastJumpPressed && isGrounded) {
      p.vz = 10.8;
    }
    p.lastJumpPressed = jumpPressed;

    const nextX = p.x + p.vx * dt;
    const nextY = p.y + p.vy * dt;
    if (!this.isPointBlocked(nextX, p.y, 0.45, p.z)) p.x = nextX;
    if (!this.isPointBlocked(p.x, nextY, 0.45, p.z)) p.y = nextY;
    this.resolveActorVehicleBlocking(p, 0.45, p.z);

    // Z軸放物線運動＆地形高度追従（着地点に車両がある場合は着地せず車両上面でジャンプを延長する）
    const groundZ = this.getGroundElevationAt(p.x, p.y);
    if (p.z > groundZ || p.vz !== 0) {
      p.z += p.vz * dt;
      p.vz -= 18.0 * dt;
      const carTopZ = this.getVehicleTopAtPoint(p.x, p.y);
      if (carTopZ !== null && p.vz <= 0 && p.z <= carTopZ + 0.05) {
        p.z = carTopZ + 0.05;
        p.vz = 4.5;
      } else if (p.z <= groundZ) {
        if (carTopZ !== null && carTopZ >= groundZ) {
          p.z = carTopZ + 0.05;
          p.vz = 4.5;
        } else {
          p.z = groundZ;
          p.vz = 0;
        }
      }
    } else {
      p.z = groundZ;
    }

    if (p.z <= groundZ + 0.1 && this.getTileAtWorld(p.x, p.y) === TileType.WATER) {
      this.killPlayer(p, null, KillCause.SUICIDE_OR_COP, 'water');
      return;
    }

    // 攻撃 / 投擲チャージ処理
    const slot = p.weapons[p.activeWeaponIndex] ?? p.weapons[0];
    const spec = WEAPONS[slot.id];
    const firePressed = (input.actions & InputAction.FIRE) !== 0;

    if (spec.isThrowable) {
      if (firePressed && p.fireCooldown <= 0 && slot.ammo > 0) {
        p.throwChargeSec = Math.min(1.5, p.throwChargeSec + dt);
      } else if (!firePressed && p.throwChargeSec > 0) {
        this.fireWeapon(p, p.throwChargeSec);
        p.throwChargeSec = 0;
      }
    } else if (firePressed && p.fireCooldown <= 0) {
      this.fireWeapon(p, 0);
    }
  }

  private getVehicleTopAtPoint(x: number, y: number, radius = 0.4): number | null {
    let maxTop: number | null = null;
    for (const v of this.vehicles.values()) {
      if (v.category === 'train') continue;
      if (computeVehicleObbContact(x, y, radius, v).hit) {
        const topZ = v.z + VEHICLES[v.category].heightMeters;
        if (maxTop === null || topZ > maxTop) {
          maxTop = topZ;
        }
      }
    }
    return maxTop;
  }

  /**
   * 徒歩プレイヤーやNPCが車両(停止中・黒焦げ残骸含む)をすり抜けないよう車体OBB外周へ押し出す。
   */
  resolveActorVehicleBlocking(actor: { x: number; y: number }, radius: number, actorZ = 0): void {
    for (const v of this.vehicles.values()) {
      if (v.category === 'train') continue;
      const carTopZ = v.z + VEHICLES[v.category].heightMeters;
      if (actorZ >= carTopZ - 0.1) continue;
      const contact = computeVehicleObbContact(actor.x, actor.y, radius, v);
      if (!contact.hit) continue;
      const candX = actor.x + contact.nx * contact.penetration;
      const candY = actor.y + contact.ny * contact.penetration;
      if (!this.isPointBlocked(candX, candY, radius)) {
        actor.x = candX;
        actor.y = candY;
      } else {
        if (!this.isPointBlocked(candX, actor.y, radius)) actor.x = candX;
        if (!this.isPointBlocked(actor.x, candY, radius)) actor.y = candY;
      }
    }
  }

  private tryMoveActorWithBlocking(actor: { x: number; y: number }, radius: number, dx: number, dy: number): boolean {
    const candX = actor.x + dx;
    const candY = actor.y + dy;
    if (!this.isPointBlocked(candX, candY, radius)) {
      actor.x = candX;
      actor.y = candY;
      return true;
    }
    let moved = false;
    if (Math.abs(dx) > 1e-6 && !this.isPointBlocked(candX, actor.y, radius)) {
      actor.x = candX;
      moved = true;
    }
    if (Math.abs(dy) > 1e-6 && !this.isPointBlocked(actor.x, candY, radius)) {
      actor.y = candY;
      moved = true;
    }
    return moved;
  }

  /**
   * すべての徒歩プレイヤー・NPC・ガードがお互いに重ならないよう押し出し解決する。
   */
  resolveActorCollisions(): void {
    const actors: Array<{ ref: { x: number; y: number }; radius: number; z: number; id: string }> = [];

    for (const p of this.players.values()) {
      if (!p.alive || p.vehicleId !== null || p.z - this.getGroundElevationAt(p.x, p.y) >= 1.0) continue;
      actors.push({ ref: p, radius: 0.45, z: p.z, id: p.id });
    }
    for (const ped of this.npcManager.pedestrians) {
      if (!ped.alive) continue;
      actors.push({ ref: ped, radius: 0.4, z: 0, id: ped.id });
    }
    for (const g of this.guards) {
      if (g.hp <= 0) continue;
      actors.push({ ref: g, radius: 0.4, z: 0, id: g.id });
    }

    if (actors.length < 2) return;

    const iterations = 8;
    for (let iter = 0; iter < iterations; iter++) {
      let anyOverlap = false;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        for (let j = i + 1; j < actors.length; j++) {
          const b = actors[j];
          const minDist = a.radius + b.radius;
          const dx = b.ref.x - a.ref.x;
          const dy = b.ref.y - a.ref.y;
          if (Math.abs(dx) >= minDist || Math.abs(dy) >= minDist) continue;
          const dist = Math.hypot(dx, dy);
          if (dist >= minDist) continue;

          anyOverlap = true;
          let nx: number;
          let ny: number;
          if (dist > 1e-6) {
            nx = dx / dist;
            ny = dy / dist;
          } else {
            const fallbackAngle = ((i * 7 + j * 13) % 8) * (Math.PI / 4);
            nx = Math.cos(fallbackAngle);
            ny = Math.sin(fallbackAngle);
          }

          const overlap = minDist - dist;
          const halfPush = overlap * 0.5;
          const pushedA = this.tryMoveActorWithBlocking(a.ref, a.radius, -nx * halfPush, -ny * halfPush);
          const pushedB = this.tryMoveActorWithBlocking(b.ref, b.radius, nx * halfPush, ny * halfPush);

          // 片方が壁等で動けなかった場合、もう片方を追加で押し出す
          if (!pushedA && pushedB) {
            this.tryMoveActorWithBlocking(b.ref, b.radius, nx * halfPush, ny * halfPush);
          } else if (pushedA && !pushedB) {
            this.tryMoveActorWithBlocking(a.ref, a.radius, -nx * halfPush, -ny * halfPush);
          }
        }
      }
      if (!anyOverlap) break;
    }

    // 押し出しによって車両内部に入らないよう再補正
    for (const actor of actors) {
      this.resolveActorVehicleBlocking(actor.ref, actor.radius, actor.z);
    }
  }

  private hasNearbyPoliceWitness(x: number, y: number, excludeVehicleId: string, radius = 28): boolean {
    for (const ped of this.npcManager.pedestrians) {
      if (!ped.alive) continue;
      if (ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent' || ped.role === 'soldier') {
        if (Math.hypot(ped.x - x, ped.y - y) <= radius) {
          return true;
        }
      }
    }
    for (const v of this.vehicles.values()) {
      if (v.id === excludeVehicleId || v.exploded || v.category !== 'police') continue;
      const isNpcDriver = v.driverId !== null && !this.players.has(v.driverId);
      if (isNpcDriver && (v.isPoliceNpc || v.aiDriver?.role === 'police')) {
        if (Math.hypot(v.x - x, v.y - y) <= radius) {
          return true;
        }
      }
    }
    return false;
  }

  private tryEnterNearestVehicle(p: PlayerEntity): void {
    let best: VehicleEntity | null = null;
    let bestDist = 3.5;
    for (const v of this.vehicles.values()) {
      if (v.exploded || v.category === 'train') continue;
      const d = Math.hypot(v.x - p.x, v.y - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    if (best) {
      const wasNpcDriver = best.driverId !== null && !this.players.has(best.driverId);
      const wasCopOccupied =
        best.category === 'police' &&
        wasNpcDriver &&
        (best.isPoliceNpc || best.aiDriver?.role === 'police');
      if ((best.isNpc || wasNpcDriver) && best.driverId !== null) {
        this.npcManager.handleCarjack(best, p.id);
      } else if (best.driverId !== null && best.driverId !== p.id) {
        const prevDriver = this.players.get(best.driverId);
        if (prevDriver) {
          this.exitVehicle(prevDriver);
          prevDriver.stunTimer = Math.max(prevDriver.stunTimer, 2.0);
        }
      }
      best.isPoliceNpc = false;
      best.policeTargetId = null;
      best.driverId = p.id;
      best.doorTimer = 0.4;
      p.vehicleId = best.id;
      p.pendingExit = false;
      p.x = best.x;
      p.y = best.y;
      if (best.category === 'police' && p.wantedLevel < 1) {
        if (wasCopOccupied || this.hasNearbyPoliceWitness(p.x, p.y, best.id)) {
          this.addCrimeScore(p.id, WANTED_LEVELS[0].crimeScoreThreshold);
        }
      }
      this.rules.addActionPoints(p.id, 50);
      this.recentScorePopups.push({ x: best.x, y: best.y, z: best.z + 0.8, amount: 50, category: 'carjack' });
      this.recentHudNotices.push({
        playerId: p.id,
        kind: 'vehicle',
        text: VEHICLES[best.category].name.toUpperCase(),
      });
    }
  }

  private placePlayerOutsideVehicle(p: PlayerEntity, v: VehicleEntity): void {
    const sideX = v.x + Math.cos(v.angle + Math.PI / 2) * 2.0;
    const sideY = v.y + Math.sin(v.angle + Math.PI / 2) * 2.0;
    if (!this.isPointBlocked(sideX, sideY, 0.45)) {
      p.x = sideX;
      p.y = sideY;
      return;
    }
    // 運転席側が塞がれていれば反対側ドアへ回り込む
    const altX = v.x + Math.cos(v.angle - Math.PI / 2) * 2.0;
    const altY = v.y + Math.sin(v.angle - Math.PI / 2) * 2.0;
    if (!this.isPointBlocked(altX, altY, 0.45)) {
      p.x = altX;
      p.y = altY;
    }
  }

  private exitVehicle(p: PlayerEntity): void {
    const v = p.vehicleId ? this.vehicles.get(p.vehicleId) : null;
    if (v) {
      v.driverId = null;
      v.honking = false;
      v.doorTimer = 0.4;
      this.placePlayerOutsideVehicle(p, v);
      // カークラッシャー判定
      for (const cr of this.map.crushers) {
        if (Math.hypot(v.x - cr.x, v.y - cr.y) < 4.5 && !v.exploded) {
          v.exploded = true;
          v.wreckTimer = VEHICLE_WRECK_DURATION_SEC;
          v.hp = 0;
          const reward = Math.round(v.maxHp * 10);
          this.rules.addActionPoints(p.id, reward);
          break;
        }
      }
    }
    p.vehicleId = null;
    p.pendingExit = false;
  }

  private driveVehicle(p: PlayerEntity, v: VehicleEntity, input: PlayerInputState, dt: number): void {
    if ((input.actions & InputAction.CAMERA_PAN) !== 0) {
      v.honking = false;
      return;
    }
    // 滞空時はアクセル・ブレーキ・ステアリング操作無効 (vehicle_physics_spec 3.4節)
    if (v.z > this.getGroundElevationAt(v.x, v.y) + 0.1) {
      v.throttleActive = false;
      v.braking = false;
      v.honking = false;
      return;
    }

    const spec = VEHICLES[v.category];
    const specialHeld = (input.actions & InputAction.SPECIAL) !== 0;

    if (specialHeld && spec.specialAction === 'water_cannon') {
      v.turretAngle += input.moveX * 2.5 * dt;
    }

    const throttle = -input.moveY;
    const steer = specialHeld && spec.specialAction === 'water_cannon' ? 0 : input.moveX;
    const handbrake = (input.actions & InputAction.JUMP_HANDBRAKE) !== 0;

    const fwdX = Math.cos(v.angle);
    const fwdY = Math.sin(v.angle);
    const forwardSpeed = v.vx * fwdX + v.vy * fwdY;

    const stage = getVehicleDamageStage(v);
    const speedMult = stage >= 3 ? 0.78 : stage === 2 ? 0.9 : 1.0;
    const maxSpd = spec.maxSpeed * speedMult;
    const curSpd = Math.hypot(v.vx, v.vy);
    const ratio = curSpd / Math.max(1, maxSpd);
    v.gear = ratio < 0.35 ? 1 : ratio < 0.7 ? 2 : 3;
    const gearMult = v.gear === 1 ? 1.35 : v.gear === 2 ? 1.0 : 0.82;

    v.throttleActive = throttle > 0.05;
    v.handbraking = handbrake;
    v.braking = (forwardSpeed > 0.5 && throttle < -0.05) || handbrake;

    if (!handbrake && Math.abs(throttle) > 0.05) {
      const accelPower =
        throttle < 0 && forwardSpeed > 0.5
          ? spec.accel * (0.45 + spec.brakeFriction * 0.25)
          : spec.accel * gearMult;
      v.vx += fwdX * throttle * accelPower * dt;
      v.vy += fwdY * throttle * accelPower * dt;
    } else if (handbrake) {
      // ハンドブレーキ時は軽微な縦減速のみ与え、横滑りを維持する
      v.vx *= Math.max(0, 1 - 1.1 * dt);
      v.vy *= Math.max(0, 1 - 1.1 * dt);
    }

    const speedFactor = Math.min(1, Math.hypot(v.vx, v.vy) / 6);
    const dirSign = forwardSpeed >= -0.5 ? 1 : -1;
    const turnMult = handbrake ? 1.0 + spec.handbrakeSlide * 0.8 : 1.0;
    v.angle += steer * spec.turnRate * turnMult * speedFactor * dirSign * dt;

    const clampedSpd = Math.hypot(v.vx, v.vy);
    if (clampedSpd > maxSpd) {
      v.vx = (v.vx / clampedSpd) * maxSpd;
      v.vy = (v.vy / clampedSpd) * maxSpd;
    }

    if (specialHeld && !p.lastSpecialPressed && (spec.specialAction === 'siren' || spec.specialAction === 'siren_heal')) {
      v.sirenActive = !v.sirenActive;
    }
    if (spec.specialAction === 'siren' || spec.specialAction === 'siren_heal' || spec.specialAction === 'water_cannon') {
      v.honking = false;
    } else {
      v.honking = specialHeld;
    }
    p.lastSpecialPressed = specialHeld;

    if ((input.actions & InputAction.FIRE) !== 0 && spec.specialAction === 'water_cannon') {
      this.fireWaterCannon(v, dt);
    }

    if (v.vehicleFireCooldown > 0) {
      v.vehicleFireCooldown = Math.max(0, v.vehicleFireCooldown - dt);
    }
    if ((input.actions & InputAction.FIRE) !== 0 && v.vehicleWeapon && v.vehicleWeaponAmmo > 0 && v.vehicleFireCooldown <= 0) {
      v.vehicleWeaponAmmo -= 1;
      if (v.vehicleWeapon === 'car_bomb') {
        v.bombTimer = 5.0;
        v.vehicleFireCooldown = 1.0;
      } else if (v.vehicleWeapon === 'machine_gun') {
        v.vehicleFireCooldown = 0.1;
        this.projectiles.push({
          id: `prj_${this.nextEntitySeq++}`,
          ownerId: p.id,
          weaponId: 'smg',
          x: v.x + Math.cos(v.angle) * 2.4,
          y: v.y + Math.sin(v.angle) * 2.4,
          vx: Math.cos(v.angle) * 48,
          vy: Math.sin(v.angle) * 48,
          ttl: 0.6,
          damage: 18,
          explosionRadius: 0,
        });
      } else if (v.vehicleWeapon === 'oil_slick') {
        v.vehicleFireCooldown = 0.5;
        this.hazards.push({
          id: `haz_${this.nextEntitySeq++}`,
          kind: 'oil',
          ownerId: p.id,
          x: v.x - Math.cos(v.angle) * 2.6,
          y: v.y - Math.sin(v.angle) * 2.6,
          armTimer: 0.3,
          ttl: 20,
        });
      } else if (v.vehicleWeapon === 'mine') {
        v.vehicleFireCooldown = 0.6;
        this.hazards.push({
          id: `haz_${this.nextEntitySeq++}`,
          kind: 'mine',
          ownerId: p.id,
          x: v.x - Math.cos(v.angle) * 2.6,
          y: v.y - Math.sin(v.angle) * 2.6,
          armTimer: 1.0,
          ttl: 40,
        });
      }
      if (v.vehicleWeaponAmmo <= 0) {
        v.vehicleWeapon = null;
      }
    }

    if (spec.specialAction === 'water_cannon' && (input.actions & InputAction.FIRE) !== 0) {
      for (const other of this.players.values()) {
        if (other.id === p.id || !other.alive || other.vehicleId) continue;
        const dx = other.x - v.x;
        const dy = other.y - v.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 10 && dist > 0.1) {
          other.x += (dx / dist) * 12 * dt;
          other.y += (dy / dist) * 12 * dt;
        }
      }
    }
  }

  private updateVehicle(v: VehicleEntity, dt: number): void {
    if (v.exploded) {
      v.wreckTimer -= dt;
      v.honking = false;
      v.sirenActive = false;
      v.throttleActive = false;
      v.braking = false;
      v.handbraking = false;
      v.skidding = false;
      v.isSmoking = false;
      v.isBurning = false;
      v.onFire = false;
    } else if (!v.driverId && !v.isNpc) {
      v.honking = false;
    }
    const spec = VEHICLES[v.category];

    // ドア開閉・被弾フラッシュタイマー減算
    if (v.doorTimer > 0) {
      v.doorTimer = Math.max(0, v.doorTimer - dt);
    }
    if (v.hitFlashTimer > 0) {
      v.hitFlashTimer = Math.max(0, v.hitFlashTimer - dt);
    }
    if (v.collisionRecoilTimer && v.collisionRecoilTimer > 0) {
      v.collisionRecoilTimer = Math.max(0, v.collisionRecoilTimer - dt);
    }

    // 滞空重力落下 & 地形高度追従
    const vehGroundZ = this.getGroundElevationAt(v.x, v.y);
    if (v.z > vehGroundZ || v.vz !== 0) {
      v.z += v.vz * dt;
      v.vz -= 18.0 * dt;
      if (v.z <= vehGroundZ) {
        v.z = vehGroundZ;
        v.vz = 0;
      }
    } else {
      v.z = vehGroundZ;
    }

    if (!v.exploded) {
      // 連鎖爆破カウントダウン（120〜350ms の時間差）
      if (v.chainExplosionTimer > 0) {
        v.chainExplosionTimer -= dt;
        if (v.chainExplosionTimer <= 0) {
          v.chainExplosionTimer = 0;
          this.explodeVehicle(v);
          return;
        }
      }

      // 時限爆弾カウントダウン
      if (v.bombTimer > 0) {
        v.bombTimer -= dt;
        if (v.bombTimer <= 0) {
          this.explodeVehicle(v, 'EXPLODE_LARGE');
          return;
        }
      }
    }

    const fwdX = Math.cos(v.angle);
    const fwdY = Math.sin(v.angle);
    const rightX = -fwdY;
    const rightY = fwdX;
    const fwdVel = v.vx * fwdX + v.vy * fwdY;
    const latVel = v.vx * rightX + v.vy * rightY;
    const grip = v.handbraking
      ? Math.max(0.45, (1.0 - spec.handbrakeSlide) * 2.2)
      : Math.max(1.8, spec.rearEndStability * 2.0);
    const dampedLat = latVel * Math.max(0, 1 - grip * dt);
    // 黒焦げ状態はアクセルを離した運転状態 (0.55) と同じ減衰で惰性走行する
    const fwdDrag = v.driverId || v.exploded ? 0.55 : 2.5;
    const dampedFwd = fwdVel * Math.max(0, 1 - fwdDrag * dt);

    v.vx = fwdX * dampedFwd + rightX * dampedLat;
    v.vy = fwdY * dampedFwd + rightY * dampedLat;
    const curSpeed = Math.hypot(v.vx, v.vy);
    const wheelSpin = !v.exploded && v.throttleActive && curSpeed < 6.0 && spec.skidThreshold < 0.7;
    v.skidding =
      !v.exploded &&
      v.z <= vehGroundZ + 0.1 &&
      (Math.abs(latVel) > spec.skidThreshold * 4.5 ||
        (v.handbraking && curSpeed > 4.0) ||
        (v.braking && curSpeed > 6.0) ||
        wheelSpin);
    if (!v.driverId || v.exploded) {
      v.handbraking = false;
      v.braking = false;
    }

    const moveDist = Math.hypot(v.vx * dt, v.vy * dt);
    const subSteps = Math.min(8, Math.max(1, Math.ceil(moveDist / 0.5)));
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      v.x += v.vx * subDt;
      v.y += v.vy * subDt;
      if (v.vz === 0) {
        const subGroundZ = this.getGroundElevationAt(v.x, v.y);
        if (v.z <= subGroundZ + 0.05) {
          v.z = subGroundZ;
        }
      }
      this.resolveVehicleBuildingCollisions(v);
    }

    const tile = this.getTileAtWorld(v.x, v.y);
    if (tile === TileType.PARK) {
      v.tireCoat = 1;
    } else if (tile === TileType.WATER) {
      v.tireCoat = 3;
    } else if (v.tireCoat !== 2) {
      v.tireCoat = 0;
    }

    const speed = Math.hypot(v.vx, v.vy);
    const carTopZ = v.z + spec.heightMeters;
    let rammed = false;
    for (const target of this.players.values()) {
      if (!target.alive || target.vehicleId || target.id === v.driverId) continue;
      if (target.z >= carTopZ - 0.1) continue;
      const contact = computeVehicleObbContact(target.x, target.y, 0.45, v);
      if (!contact.hit) continue;

      // 車両(停止中含む)をすり抜けないよう外周へ押し出す
      const pushX = target.x + contact.nx * contact.penetration;
      const pushY = target.y + contact.ny * contact.penetration;
      if (!this.isPointBlocked(pushX, pushY, 0.45)) {
        target.x = pushX;
        target.y = pushY;
      }

      if (speed > 2.5 && (target.vehicleRamCooldown ?? 0) <= 0) {
        const dmg = computeVehiclePedestrianImpactDamage(v, contact.damageNx, contact.damageNy, target.stunTimer > 0);
        if (dmg > 0) {
          this.damagePlayer(target.id, dmg, v.driverId, KillCause.VEHICLE_RAM, 'vehicle_ram');
          this.recentVehicleRunOvers.push({ x: target.x, y: target.y, speed });
          target.vehicleRamCooldown = 0.45;
          const kbX = target.x + contact.nx * 0.6;
          const kbY = target.y + contact.ny * 0.6;
          if (!this.isPointBlocked(kbX, kbY, 0.45)) {
            target.x = kbX;
            target.y = kbY;
          }
          v.tireCoat = 2;
          rammed = true;
        }
      }
    }
    if (!rammed && v.tireCoat === 2 && speed > 0.5) {
      // 血痕は付着トリガー後、通常路面では SkidMarkSystem 側で距離減衰するため次ステップでクリア
      v.tireCoat = 0;
    }

    if (!v.exploded) {
      v.isSmoking = v.hp <= v.maxHp * 0.45;
      v.isBurning = v.hp <= v.maxHp * 0.2 || v.onFire;

      if (v.hp > 0 && v.isBurning) {
        v.hp -= 5 * dt;
      }
      if (v.hp <= 0 && v.chainExplosionTimer <= 0 && v.bombTimer <= 0) {
        // 仕様 3.1節 Stage 4: 炎上臨界 (2.5〜4.0秒の爆破猶予フェーズ)
        if (v.burnGraceTimer <= 0) {
          v.burnGraceTimer = 3.0;
          v.onFire = true;
          v.isBurning = true;
        } else {
          v.burnGraceTimer -= dt;
          if (v.burnGraceTimer <= 0) {
            this.explodeVehicle(v);
          }
        }
      }
    }
  }

  private applyVehicleQuadrantDamage(v: VehicleEntity, hitX: number, hitY: number): void {
    const dx = hitX - v.x;
    const dy = hitY - v.y;
    const cos = Math.cos(v.angle);
    const sin = Math.sin(v.angle);
    const localFwd = dx * cos + dy * sin;
    const localRight = -dx * sin + dy * cos;
    let bit = 0;
    if (localFwd >= 0) {
      bit = localRight < 0 ? 1 : 2; // bit0: 前左, bit1: 前右
    } else {
      bit = localRight < 0 ? 4 : 8; // bit2: 後左, bit3: 後右
    }
    v.damageMask |= bit;
    v.hitFlashTimer = 0.05;
  }

  private isBuildingTile(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) {
      return true;
    }
    const i = ty * this.map.width + tx;
    if (this.map.tiles[i] === TileType.BUILDING) return true;
    // 首都高の橋脚列 (medianTiles === 3) は破壊不能な障害物として扱う
    if (this.map.medianTiles && this.map.medianTiles[i] === 3) return true;
    return false;
  }

  private isSlopeExitConnected(tx: number, ty: number, refX: number, refY: number, radius: number): boolean {
    if (!this.map.slopeTiles) return false;
    const ts = this.map.tileSize;
    const w = this.map.width;
    const h = this.map.height;
    const checkSlopeTile = (sx: number, sy: number, expectedDir: number) => {
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) return false;
      if (this.map.slopeTiles[sy * w + sx] !== expectedDir) return false;
      // 車両・プレイヤーの領域がそのスロープタイルに重なっているか
      const minX = sx * ts - radius;
      const maxX = (sx + 1) * ts + radius;
      const minY = sy * ts - radius;
      const maxY = (sy + 1) * ts + radius;
      return refX >= minX && refX <= maxX && refY >= minY && refY <= maxY;
    };
    return (
      checkSlopeTile(tx - 1, ty, 2) ||
      checkSlopeTile(tx + 1, ty, 4) ||
      checkSlopeTile(tx, ty - 1, 3) ||
      checkSlopeTile(tx, ty + 1, 1)
    );
  }

  private isTileBlockedForZ(
    tx: number,
    ty: number,
    currentZ: number,
    refX?: number,
    refY?: number,
    radius = 0.5
  ): boolean {
    if (this.isBuildingTile(tx, ty)) return true;
    const i = ty * this.map.width + tx;
    const slope = this.map.slopeTiles ? this.map.slopeTiles[i] : 0;
    if (slope === 0 && this.map.baseElevations) {
      const tileZ = this.map.baseElevations[i] * ELEVATION_STEP_METERS;
      if (tileZ > currentZ + 0.65) {
        if (refX !== undefined && refY !== undefined && this.isSlopeExitConnected(tx, ty, refX, refY, radius)) {
          return false;
        }
        return true;
      }
    }
    return false;
  }

  /**
   * 車両の有向境界ボックス(OBB)と建物タイル(AABB)の衝突をSAT(分離軸定理)で解決し、
   * 建物内へのめり込み・スタックを防ぎつつ壁面擦過スライドと反発・火花・ダメージを適用する。
   */
  private resolveVehicleBuildingCollisions(v: VehicleEntity, emitEffects = true): void {
    const spec = VEHICLES[v.category];
    const halfL = spec.lengthMeters * 0.5;
    const halfW = spec.widthMeters * 0.5;
    const ts = this.map.tileSize;
    const halfTile = ts * 0.5;
    const fx = Math.cos(v.angle);
    const fy = Math.sin(v.angle);
    const rx = -fy;
    const ry = fx;
    const boundHalfX = Math.abs(fx) * halfL + Math.abs(rx) * halfW;
    const boundHalfY = Math.abs(fy) * halfL + Math.abs(ry) * halfW;

    const axes: ReadonlyArray<readonly [number, number]> = [
      [1, 0],
      [0, 1],
      [fx, fy],
      [rx, ry],
    ];

    let maxImpactThisStep = 0;
    let bestHitX = v.x;
    let bestHitY = v.y;
    let bestHitNx = 0;
    let bestHitNy = 0;

    for (let iter = 0; iter < 4; iter++) {
      const minTx = Math.floor((v.x - boundHalfX) / ts);
      const maxTx = Math.floor((v.x + boundHalfX) / ts);
      const minTy = Math.floor((v.y - boundHalfY) / ts);
      const maxTy = Math.floor((v.y + boundHalfY) / ts);

      let deepestOverlap = 0;
      let resolveNx = 0;
      let resolveNy = 0;

      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          if (!this.isTileBlockedForZ(tx, ty, v.z, v.x, v.y, Math.max(boundHalfX, boundHalfY))) continue;

          const tileCx = (tx + 0.5) * ts;
          const tileCy = (ty + 0.5) * ts;
          const dx = v.x - tileCx;
          const dy = v.y - tileCy;

          let separated = false;
          let minExteriorOverlap = Infinity;
          let extNx = 0;
          let extNy = 0;

          for (let a = 0; a < axes.length; a++) {
            const ax = axes[a][0];
            const ay = axes[a][1];
            const distProj = dx * ax + dy * ay;
            const projCar =
              Math.abs(fx * ax + fy * ay) * halfL + Math.abs(rx * ax + ry * ay) * halfW;
            const projTile = (Math.abs(ax) + Math.abs(ay)) * halfTile;
            const overlap = projCar + projTile - Math.abs(distProj);
            if (overlap <= 0) {
              separated = true;
              break;
            }

            const sign = distProj >= 0 ? 1 : -1;
            const nx = ax * sign;
            const ny = ay * sign;

            // 隣接する建物タイルへ向かう内部エッジ法線を除外し、壁沿い擦過での引っかかりを防ぐ
            let isInternalEdge = false;
            if (a === 0) {
              isInternalEdge = this.isBuildingTile(tx + (nx > 0 ? 1 : -1), ty);
            } else if (a === 1) {
              isInternalEdge = this.isBuildingTile(tx, ty + (ny > 0 ? 1 : -1));
            } else {
              if (Math.abs(nx) > 0.25 && this.isBuildingTile(tx + Math.sign(nx), ty)) {
                isInternalEdge = true;
              }
              if (Math.abs(ny) > 0.25 && this.isBuildingTile(tx, ty + Math.sign(ny))) {
                isInternalEdge = true;
              }
            }

            if (!isInternalEdge && overlap < minExteriorOverlap) {
              minExteriorOverlap = overlap;
              extNx = nx;
              extNy = ny;
            }
          }

          if (separated || minExteriorOverlap === Infinity) continue;

          if (minExteriorOverlap > deepestOverlap) {
            deepestOverlap = minExteriorOverlap;
            resolveNx = extNx;
            resolveNy = extNy;
          }
        }
      }

      if (deepestOverlap <= 1e-4) break;

      v.x += resolveNx * (deepestOverlap + 1e-3);
      v.y += resolveNy * (deepestOverlap + 1e-3);

      const vn = v.vx * resolveNx + v.vy * resolveNy;
      if (vn < 0) {
        const impact = -vn;
        if (impact > maxImpactThisStep) {
          maxImpactThisStep = impact;
          bestHitNx = resolveNx;
          bestHitNy = resolveNy;
          const contactOffset =
            Math.abs(fx * resolveNx + fy * resolveNy) * halfL +
            Math.abs(rx * resolveNx + ry * resolveNy) * halfW;
          bestHitX = v.x - resolveNx * contactOffset;
          bestHitY = v.y - resolveNy * contactOffset;
        }
        v.vx -= 1.3 * vn * resolveNx;
        v.vy -= 1.3 * vn * resolveNy;
      }
    }

    if (emitEffects && maxImpactThisStep > 3.0) {
      this.recentSparks.push({
        x: bestHitX,
        y: bestHitY,
        vx: bestHitNx * maxImpactThisStep * 0.35 + v.vx * 0.5,
        vy: bestHitNy * maxImpactThisStep * 0.35 + v.vy * 0.5,
        paintHex: spec.colorHex,
        kind: 'scrape_spark',
      });
      this.applyVehicleQuadrantDamage(v, bestHitX, bestHitY);
      if (maxImpactThisStep > 12) {
        v.hp -= maxImpactThisStep * 0.8 * spec.antiStrength;
      }
    }
  }

  private resolveVehicleCollisions(): void {
    const dtApprox = 1 / 60;
    for (const [key, cd] of this.vehicleDamageCooldowns.entries()) {
      if (cd <= dtApprox) this.vehicleDamageCooldowns.delete(key);
      else this.vehicleDamageCooldowns.set(key, cd - dtApprox);
    }

    const list = Array.from(this.vehicles.values()).filter((v) => v.category !== 'train');
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        // 広域カリング（2車の最大半対角線長より遠ければスキップ）
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (Math.hypot(dx, dy) > 9.0) continue;

        const col = computeVehicleObbObbCollision(a, b, a.vx - b.vx, a.vy - b.vy);
        if (!col.hit || col.penetration <= 0.0005) continue;

        const { nx, ny, penetration, contactX, contactY } = col;
        const relVx = a.vx - b.vx;
        const relVy = a.vy - b.vy;
        // 接近速度（離脱方向は <= 0 となりダメージなし）
        const approachSpeed = relVx * nx + relVy * ny;

        const specA = VEHICLES[a.category];
        const specB = VEHICLES[b.category];
        const totalMass = specA.massRatio + specB.massRatio;
        const ratioA = specB.massRatio / totalMass;
        const ratioB = specA.massRatio / totalMass;

        // 質量比に応じてOBB法線方向へ押し出し分離する
        a.x -= nx * penetration * ratioA;
        a.y -= ny * penetration * ratioA;
        b.x += nx * penetration * ratioB;
        b.y += ny * penetration * ratioB;
        this.resolveVehicleBuildingCollisions(a, false);
        this.resolveVehicleBuildingCollisions(b, false);

        if (approachSpeed > 0.05) {
          const restitution = 0.25;
          const impulse = approachSpeed * (1 + restitution);
          a.vx -= nx * impulse * ratioA;
          a.vy -= ny * impulse * ratioA;
          b.vx += nx * impulse * ratioB;
          b.vy += ny * impulse * ratioB;

          // 衝突角度・接触点オフセットに応じた車体回転反作用（トルク）
          if (approachSpeed > 2.0) {
            const rAx = contactX - a.x;
            const rAy = contactY - a.y;
            const rBx = contactX - b.x;
            const rBy = contactY - b.y;
            const torqueA = rAx * (-ny) - rAy * (-nx);
            const torqueB = rBx * ny - rBy * nx;
            const rotScale = 0.008;
            a.angle += Math.max(-0.08, Math.min(0.08, torqueA * impulse * ratioA * rotScale));
            b.angle += Math.max(-0.08, Math.min(0.08, torqueB * impulse * ratioB * rotScale));
          }

          if (approachSpeed > 0.8) {
            if (!a.exploded && a.isNpc) {
              a.collisionRecoilTimer = Math.max(a.collisionRecoilTimer ?? 0, 0.16);
            }
            if (!b.exploded && b.isNpc) {
              b.collisionRecoilTimer = Math.max(b.collisionRecoilTimer ?? 0, 0.16);
            }
          }
        }

        if (approachSpeed > 3) {
          if (!a.exploded && a.isNpc) a.aiControlMode = 'physics';
          if (!b.exploded && b.isNpc) b.aiControlMode = 'physics';

          // 衝突角度（進行方向と衝突法線の整合度）と戦車の特殊耐性を反映
          const spdA = Math.hypot(a.vx, a.vy);
          const spdB = Math.hypot(b.vx, b.vy);
          const alignA = spdA > 0.1 ? Math.max(0.25, (a.vx * nx + a.vy * ny) / spdA) : 1.0;
          const alignB = spdB > 0.1 ? Math.max(0.25, (-b.vx * nx - b.vy * ny) / spdB) : 1.0;

          if (!a.exploded && !b.exploded) {
            const pairKey = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
            if (!this.vehicleDamageCooldowns.has(pairKey)) {
              this.vehicleDamageCooldowns.set(pairKey, 0.25);
              if (a.category === 'tank' && b.category !== 'tank') {
                b.hp = 0;
              } else if (b.category === 'tank' && a.category !== 'tank') {
                a.hp = 0;
              } else {
                if (a.category !== 'tank') a.hp -= approachSpeed * 0.9 * alignA * ratioA * specA.antiStrength;
                if (b.category !== 'tank') b.hp -= approachSpeed * 0.9 * alignB * ratioB * specB.antiStrength;
              }
            }
          }
          this.recentCollisions.push({ x: contactX, y: contactY, speed: approachSpeed });
        }
      }
    }
  }

  explodeVehicle(
    v: VehicleEntity,
    explosionClass: ExplosionClass = 'EXPLODE_NORMAL',
    attackerId: string | null = null
  ): void {
    if (v.exploded) return;
    v.exploded = true;
    v.wreckTimer = VEHICLE_WRECK_DURATION_SEC;
    v.chainExplosionTimer = 0;
    v.bombTimer = 0;
    v.burnGraceTimer = 0;
    v.isSmoking = false;
    v.isBurning = false;
    v.onFire = false;
    v.honking = false;
    v.sirenActive = false;
    v.hp = 0;
    const culpritId = attackerId ?? v.lastDamageBy ?? null;
    const driverId = v.driverId;
    if (driverId) {
      const driver = this.players.get(driverId);
      if (driver && driver.alive) {
        driver.invulnTimer = 0;
        driver.armor = 0;
        driver.isCharred = true;
        const killAttacker = culpritId ?? driverId;
        const killCause = culpritId && culpritId !== driverId ? KillCause.WEAPON : KillCause.SUICIDE_OR_COP;
        this.damagePlayer(driver.id, 999, killAttacker, killCause, 'vehicle_explosion');
      }
    }
    this.npcManager.handleVehicleExploded(v);
    if (culpritId && culpritId !== driverId && this.rules.config.copsEnabled) {
      let score: number = CRIME_SCORE_WEIGHTS.civilianVehicleExplode;
      if (v.category === 'police') score = CRIME_SCORE_WEIGHTS.policeCarExplode;
      else if (v.category === 'swat') score = CRIME_SCORE_WEIGHTS.swatVehicleExplode;
      else if (v.category === 'agent_car') score = CRIME_SCORE_WEIGHTS.agentVehicleExplode;
      else if (
        v.category === 'tank' ||
        v.category === 'apc' ||
        v.category === 'land_roamer' ||
        v.category === 'armed_land_roamer'
      ) {
        score = CRIME_SCORE_WEIGHTS.militaryVehicleExplode;
      }
      this.addCrimeScore(culpritId, score);
    }
    const resolvedClass: ExplosionClass =
      v.category === 'tank' || v.category === 'truck' ? 'EXPLODE_LARGE' : explosionClass;
    this.triggerExplosionEvent(
      v.x,
      v.y,
      resolvedClass,
      120,
      culpritId ?? driverId,
      explosionClass === 'EXPLODE_LARGE' ? KillCause.CAR_BOMB : KillCause.WEAPON,
      v.z,
      undefined,
      explosionClass === 'EXPLODE_LARGE' ? 'car_bomb' : 'vehicle_explosion'
    );
  }

  private findAutoAimAngle(shooter: PlayerEntity, range: number): number {
    let bestAngle = shooter.angle;
    let bestDiff = 0.35; // 約20度以内
    for (const other of this.players.values()) {
      if (other.id === shooter.id || !other.alive) continue;
      const dx = other.x - shooter.x;
      const dy = other.y - shooter.y;
      const dist = Math.hypot(dx, dy);
      if (dist > range || dist < 0.1) continue;
      const targetAngle = Math.atan2(dy, dx);
      const diff = Math.abs(Math.atan2(Math.sin(targetAngle - shooter.angle), Math.cos(targetAngle - shooter.angle)));
      if (diff < bestDiff) {
        bestDiff = diff;
        bestAngle = targetAngle;
      }
    }
    return bestAngle;
  }

  private fireWeapon(p: PlayerEntity, chargeSec: number): void {
    const slot = p.weapons[p.activeWeaponIndex] ?? p.weapons[0];
    const spec = WEAPONS[slot.id];
    p.fireCooldown = p.fastReloadTimer > 0 ? spec.fireIntervalSec * 0.5 : spec.fireIntervalSec;
    p.invulnTimer = 0;

    if (slot.id === 'fist') {
      this.recentShots.push({
        playerId: p.id,
        weaponId: 'fist',
        x: p.x,
        y: p.y,
        isSilenced: true,
      });
      // 素手パンチは殺傷せず 3秒間ノックダウン（乗車中・無敵中・スタン中・耐性中は無効）
      for (const other of this.players.values()) {
        if (other.id === p.id || !other.alive || other.vehicleId !== null) continue;
        if (other.invulnTimer > 0 || other.stunTimer > 0 || other.stunCooldown > 0) continue;
        const d = Math.hypot(other.x - p.x, other.y - p.y);
        if (d <= spec.rangeMeters) {
          other.stunTimer = 3.0;
          const invD = d > 1e-4 ? 1 / d : 1;
          this.recordMeleeHit(
            p.id,
            other.x,
            other.y,
            d > 1e-4 ? (other.x - p.x) * invD : Math.cos(p.angle),
            d > 1e-4 ? (other.y - p.y) * invD : Math.sin(p.angle),
            false,
            false,
            false
          );
        }
      }
      for (const ped of this.npcManager.pedestrians) {
        if (!ped.alive || ped.downed) continue;
        const d = Math.hypot(ped.x - p.x, ped.y - p.y);
        if (d <= spec.rangeMeters) {
          this.npcManager.damagePedestrian(ped, spec.damage, p.id);
          const invD = d > 1e-4 ? 1 / d : 1;
          this.recordMeleeHit(
            p.id,
            ped.x,
            ped.y,
            d > 1e-4 ? (ped.x - p.x) * invD : Math.cos(p.angle),
            d > 1e-4 ? (ped.y - p.y) * invD : Math.sin(p.angle),
            true,
            !ped.alive,
            Boolean(ped.isCharred)
          );
        }
      }
      return;
    }

    if (slot.ammo <= 0) {
      p.activeWeaponIndex = 0;
      return;
    }

    const baseAngle = this.findAutoAimAngle(p, spec.rangeMeters);
    this.recentShots.push({
      playerId: p.id,
      weaponId: spec.id,
      x: p.x,
      y: p.y,
      isSilenced: Boolean(spec.isSilenced),
    });

    if (spec.id === 'electro_gun') {
      // 継続照射武器: 毎フレーム照射し、弾薬は秒間10発ペースで消費
      if (Number.isFinite(slot.ammo)) {
        slot.ammo = Math.max(0, slot.ammo - 10 * (1 / 60));
        if (slot.ammo <= 0) {
          p.weapons.splice(p.activeWeaponIndex, 1);
          p.activeWeaponIndex = 0;
        }
      }
      p.fireCooldown = 0;
      this.fireElectroGun(p, baseAngle, spec.rangeMeters);
      return;
    }

    if (Number.isFinite(slot.ammo)) {
      slot.ammo -= 1;
      if (slot.ammo <= 0) {
        p.weapons.splice(p.activeWeaponIndex, 1);
        p.activeWeaponIndex = 0;
      }
    }

    if (spec.isThrowable) {
      const throwSpeed = 8 + chargeSec * 12;
      const vx = Math.cos(baseAngle) * throwSpeed + p.vx * 0.65;
      const vy = Math.sin(baseAngle) * throwSpeed + p.vy * 0.65;
      this.projectiles.push({
        id: `prj_${this.nextEntitySeq++}`,
        ownerId: p.id,
        weaponId: spec.id,
        x: p.x + Math.cos(baseAngle) * 0.6,
        y: p.y + Math.sin(baseAngle) * 0.6,
        z: 0.6,
        vx,
        vy,
        vz: 4.2 + chargeSec * 3.0,
        ttl: spec.id === 'grenade' ? 2.2 : 3.0,
        damage: p.doubleDamageTimer > 0 ? spec.damage * 2 : spec.damage,
        explosionRadius: spec.explosionRadius,
        isThrowable: true,
        fuseTimer: spec.id === 'grenade' ? 2.2 : undefined,
      });
    } else {
      const speed = spec.id === 'rocket' ? 28 : spec.id === 'flamethrower' ? 16 : 45;
      for (let i = 0; i < spec.pellets; i++) {
        const spread = spec.pellets > 1 ? (i - (spec.pellets - 1) / 2) * 0.1 : 0;
        const a = baseAngle + spread;
        this.projectiles.push({
          id: `prj_${this.nextEntitySeq++}`,
          ownerId: p.id,
          weaponId: spec.id,
          x: p.x + Math.cos(a) * 0.8,
          y: p.y + Math.sin(a) * 0.8,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          ttl: spec.rangeMeters / speed,
          damage: p.doubleDamageTimer > 0 ? spec.damage * 2 : spec.damage,
          explosionRadius: spec.explosionRadius,
        });
      }
    }

    if (this.rules.config.copsEnabled && !spec.isSilenced) {
      this.addCrimeScore(p.id, 15);
    }
  }

  private fireElectroGun(shooter: PlayerEntity, aimAngle: number, range: number): void {
    const dt = 1 / 60; // 1ティック分の照射時間
    const maxAngle = Math.PI / 4; // ±45度コーン
    let connected = 0;
    const maxTargets = 4;

    for (const ped of this.npcManager.pedestrians) {
      if (!ped.alive || connected >= maxTargets) continue;
      const dx = ped.x - shooter.x;
      const dy = ped.y - shooter.y;
      const d = Math.hypot(dx, dy);
      if (d > range) continue;
      const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aimAngle), Math.cos(Math.atan2(dy, dx) - aimAngle)));
      if (diff <= maxAngle) {
        connected++;
        ped.isShockedThisTick = true;
        ped.shockProgress = (ped.shockProgress ?? 0) + dt;
        ped.vx *= 0.2;
        ped.vy *= 0.2;
        this.activeLightningArcs.push({
          startX: shooter.x,
          startY: shooter.y,
          startZ: shooter.z + 0.6,
          endX: ped.x,
          endY: ped.y,
          endZ: 0.6,
        });
        if (ped.shockProgress >= 2.0) {
          ped.isCharred = true;
          this.npcManager.damagePedestrian(ped, ped.hp + 999, shooter.id);
        }
      }
    }

    for (const other of this.players.values()) {
      if (!other.alive || other.id === shooter.id || other.vehicleId !== null || connected >= maxTargets) continue;
      const dx = other.x - shooter.x;
      const dy = other.y - shooter.y;
      const d = Math.hypot(dx, dy);
      if (d > range) continue;
      const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aimAngle), Math.cos(Math.atan2(dy, dx) - aimAngle)));
      if (diff <= maxAngle) {
        connected++;
        other.isShockedThisTick = true;
        other.shockProgress = (other.shockProgress ?? 0) + dt;
        other.vx *= 0.2;
        other.vy *= 0.2;
        this.activeLightningArcs.push({
          startX: shooter.x,
          startY: shooter.y,
          startZ: shooter.z + 0.6,
          endX: other.x,
          endY: other.y,
          endZ: other.z + 0.6,
        });
        if (other.shockProgress >= 2.0) {
          other.isCharred = true;
          this.damagePlayer(other.id, 999, shooter.id, KillCause.WEAPON, 'electro_gun');
        }
      }
    }

    for (const v of this.vehicles.values()) {
      if (v.exploded || connected >= maxTargets) continue;
      const dx = v.x - shooter.x;
      const dy = v.y - shooter.y;
      const d = Math.hypot(dx, dy);
      if (d > range) continue;
      const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aimAngle), Math.cos(Math.atan2(dy, dx) - aimAngle)));
      if (diff <= maxAngle) {
        connected++;
        v.hp = Math.max(1, v.hp - 3 * dt); // 車両へのダメージは極めて低い
        this.activeLightningArcs.push({
          startX: shooter.x,
          startY: shooter.y,
          startZ: shooter.z + 0.6,
          endX: v.x,
          endY: v.y,
          endZ: v.z + 0.5,
        });
      }
    }
  }

  private fireWaterCannon(v: VehicleEntity, dt: number): void {
    const range = 14;
    const coneHalfAngle = 0.4;
    this.recentWaterJets.push({ x: v.x, y: v.y, angle: v.angle, rangeMeters: range });
    const dirX = Math.cos(v.angle);
    const dirY = Math.sin(v.angle);

    // 炎上中の歩行者を消火＋押し戻し
    for (const ped of this.npcManager.pedestrians) {
      if (!ped.alive) continue;
      const dx = ped.x - v.x;
      const dy = ped.y - v.y;
      const d = Math.hypot(dx, dy);
      if (d > range || d < 0.5) continue;
      const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - v.angle), Math.cos(Math.atan2(dy, dx) - v.angle)));
      if (diff <= coneHalfAngle) {
        ped.onFire = false;
        ped.fireTimer = 0;
        ped.x += dirX * 12 * dt;
        ped.y += dirY * 12 * dt;
      }
    }

    // 炎上中の車両を消火・延命
    for (const other of this.vehicles.values()) {
      if (other.exploded || other.id === v.id) continue;
      const dx = other.x - v.x;
      const dy = other.y - v.y;
      const d = Math.hypot(dx, dy);
      if (d > range) continue;
      const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - v.angle), Math.cos(Math.atan2(dy, dx) - v.angle)));
      if (diff <= coneHalfAngle) {
        other.onFire = false;
        other.isBurning = false;
        other.burnGraceTimer = 0;
        if (other.hp <= other.maxHp * 0.2) {
          other.hp = Math.ceil(other.maxHp * 0.25);
        }
      }
    }

    // 路面火災ゾーンを消火
    for (let i = this.fireZones.length - 1; i >= 0; i--) {
      const fz = this.fireZones[i];
      const dx = fz.x - v.x;
      const dy = fz.y - v.y;
      const d = Math.hypot(dx, dy);
      if (d <= range) {
        const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - v.angle), Math.cos(Math.atan2(dy, dx) - v.angle)));
        if (diff <= coneHalfAngle) {
          this.fireZones.splice(i, 1);
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const prj = this.projectiles[i];
      const prevX = prj.x;
      const prevY = prj.y;
      prj.x += prj.vx * dt;
      prj.y += prj.vy * dt;
      prj.ttl -= dt;

      if (prj.isThrowable) {
        const z = (prj.z ?? 0.5) + (prj.vz ?? 0) * dt;
        let vz = (prj.vz ?? 0) - 16.0 * dt;
        if (z <= 0) {
          prj.z = 0;
          if (prj.weaponId === 'molotov') {
            this.detonateMolotov(prj.x, prj.y, prj.ownerId);
            this.projectiles.splice(i, 1);
            continue;
          }
          // 手榴弾は地面バウンド
          prj.vz = Math.abs(vz) * 0.45;
          prj.vx *= 0.72;
          prj.vy *= 0.72;
        } else {
          prj.z = z;
          prj.vz = vz;
        }
        if (prj.fuseTimer !== undefined) {
          prj.fuseTimer -= dt;
        }
      }

      let hit = false;
      let hitWall = false;
      if (this.isPointBlocked(prj.x, prj.y, 0.15)) {
        if (prj.weaponId === 'grenade') {
          // 手榴弾は壁反射して跳ね返る
          if (this.isPointBlocked(prj.x, prevY, 0.15)) prj.vx = -prj.vx * 0.65;
          if (this.isPointBlocked(prevX, prj.y, 0.15)) prj.vy = -prj.vy * 0.65;
          prj.x = prevX;
          prj.y = prevY;
        } else {
          hit = true;
          hitWall = true;
          this.recentSparks.push({
            x: prj.x,
            y: prj.y,
            vx: -prj.vx * 0.2,
            vy: -prj.vy * 0.2,
            kind: 'bullet_spark',
          });
        }
      } else if (!prj.isThrowable) {
        for (const p of this.players.values()) {
          if (!p.alive || p.id === prj.ownerId || p.vehicleId !== null) continue;
          if (this.isActorJumping(p.x, p.y, p.z, p.vz)) continue;
          if (Math.hypot(p.x - prj.x, p.y - prj.y) < 1.0) {
            if (prj.weaponId === 'flamethrower') {
              p.onFire = true;
              p.fireTimer = 5.0;
            }
            if (prj.explosionRadius === 0) {
              this.damagePlayer(p.id, prj.damage, prj.ownerId, prj.killCause ?? KillCause.WEAPON, prj.weaponId);
              const spd = Math.hypot(prj.vx, prj.vy) || 1;
              this.recentBloodSparks.push({
                x: p.x,
                y: p.y,
                dirX: prj.vx / spd,
                dirY: prj.vy / spd,
                isFatal: !p.alive,
                isCharred: Boolean(p.isCharred),
              });
            }
            hit = true;
            break;
          }
        }
        if (!hit) {
          for (const ped of this.npcManager.pedestrians) {
            if (!ped.alive || ped.downed || ped.id === prj.ownerId) continue;
            const pedGroundZ = this.getGroundElevationAt(ped.x, ped.y);
            if (this.isActorJumping(ped.x, ped.y, ped.z ?? pedGroundZ, ped.vz ?? 0)) continue;
            if (Math.hypot(ped.x - prj.x, ped.y - prj.y) < 0.9) {
              if (prj.weaponId === 'flamethrower') {
                ped.onFire = true;
                ped.fireTimer = 5.0;
              }
              if (prj.explosionRadius === 0) {
                this.npcManager.damagePedestrian(ped, prj.damage, prj.ownerId);
                const spd = Math.hypot(prj.vx, prj.vy) || 1;
                this.recentBloodSparks.push({
                  x: ped.x,
                  y: ped.y,
                  dirX: prj.vx / spd,
                  dirY: prj.vy / spd,
                  isFatal: !ped.alive,
                  isCharred: Boolean(ped.isCharred),
                });
              }
              hit = true;
              break;
            }
          }
        }
        if (!hit) {
          const segDx = prj.x - prevX;
          const segDy = prj.y - prevY;
          const segLen = Math.hypot(segDx, segDy);
          const steps = Math.max(1, Math.ceil(segLen / 0.4));
          for (let s = 1; s <= steps && !hit; s++) {
            const t = s / steps;
            const sx = prevX + segDx * t;
            const sy = prevY + segDy * t;
            for (const v of this.vehicles.values()) {
              if (v.category === 'train') continue;
              if (v.driverId === prj.ownerId) continue;
              if (computeVehicleObbContact(sx, sy, 0.12, v).hit) {
                prj.x = sx;
                prj.y = sy;
                this.recentSparks.push({
                  x: sx,
                  y: sy,
                  vx: -prj.vx * 0.2,
                  vy: -prj.vy * 0.2,
                  kind: 'bullet_spark',
                });
                if (!v.exploded) {
                  if (prj.weaponId === 'flamethrower') {
                    v.onFire = true;
                  }
                  this.applyVehicleQuadrantDamage(v, sx, sy);
                  v.hp -= prj.damage;
                  if (prj.ownerId) v.lastDamageBy = prj.ownerId;
                }
                hit = true;
                break;
              }
            }
          }
        }
      }

      const fuseExpired = prj.fuseTimer !== undefined ? prj.fuseTimer <= 0 : prj.ttl <= 0;
      if (hit || fuseExpired) {
        if (prj.weaponId === 'molotov') {
          this.detonateMolotov(prj.x, prj.y, prj.ownerId);
        } else if (hitWall && prj.weaponId === 'rocket') {
          this.spawnFireZone(prj.x, prj.y, 1.8, 4.0, prj.ownerId, true);
        } else if (prj.weaponId === 'flamethrower') {
          this.spawnFireZone(prj.x, prj.y, 1.2, 2.5, prj.ownerId, false);
        }
        if (prj.explosionRadius > 0 && prj.weaponId !== 'molotov') {
          this.triggerExplosionEvent(
            prj.x,
            prj.y,
            'EXPLODE_NORMAL',
            prj.damage,
            prj.ownerId,
            KillCause.WEAPON,
            0,
            prj.explosionRadius,
            prj.weaponId
          );
        }
        this.projectiles.splice(i, 1);
      }
    }
  }

  private detonateMolotov(x: number, y: number, ownerId: string | null): void {
    const radius = 3.5;
    this.spawnFireZone(x, y, radius, 5.0, ownerId, false);
    for (const v of this.vehicles.values()) {
      if (v.exploded) continue;
      if (Math.hypot(v.x - x, v.y - y) <= radius) {
        v.onFire = true;
      }
    }
    for (const ped of this.npcManager.pedestrians) {
      if (!ped.alive) continue;
      if (Math.hypot(ped.x - x, ped.y - y) <= radius) {
        ped.onFire = true;
        ped.fireTimer = 5.0;
      }
    }
    for (const p of this.players.values()) {
      if (!p.alive || p.vehicleId !== null) continue;
      if (Math.hypot(p.x - x, p.y - y) <= radius) {
        p.onFire = true;
        p.fireTimer = 5.0;
      }
    }
  }

  spawnFireZone(
    x: number,
    y: number,
    radius: number,
    durationSec: number,
    ownerId: string | null,
    isWallFire = false
  ): FireZone {
    const fz: FireZone = {
      id: `fire_${this.nextEntitySeq++}`,
      x,
      y,
      z: 0,
      radius,
      ttl: durationSec,
      maxTtl: durationSec,
      ownerId,
      isWallFire,
    };
    this.fireZones.push(fz);
    return fz;
  }

  private updateBurningEntities(dt: number): void {
    // 歩行者の炎上 DoT・パニック疾走・接触延焼・焼死
    const peds = this.npcManager.pedestrians;
    for (const ped of peds) {
      if (!ped.alive || !ped.onFire) continue;
      ped.state = 'flee';
      ped.hp -= 12 * dt;
      if (ped.fireTimer !== undefined) {
        ped.fireTimer -= dt;
        if (ped.fireTimer <= 0) ped.onFire = false;
      }
      // 接触延焼: 近接した他歩行者へ火を移す
      for (const other of peds) {
        if (!other.alive || other.id === ped.id || other.onFire) continue;
        if (Math.hypot(other.x - ped.x, other.y - ped.y) <= 1.1) {
          other.onFire = true;
          other.fireTimer = 5.0;
          other.state = 'flee';
        }
      }
      if (ped.hp <= 0) {
        ped.isCharred = true;
        ped.onFire = false;
        this.npcManager.damagePedestrian(ped, ped.hp + 10, null);
      }
    }

    // プレイヤーの炎上 DoT・接触延焼
    for (const p of this.players.values()) {
      if (!p.alive || !p.onFire || p.vehicleId !== null) continue;
      if (p.fireTimer !== undefined) {
        p.fireTimer -= dt;
        if (p.fireTimer <= 0) {
          p.onFire = false;
          continue;
        }
      }
      this.damagePlayer(p.id, 12 * dt, p.lastDamageBy, KillCause.WEAPON);
      if (!p.alive) {
        p.isCharred = true;
        p.onFire = false;
      }
    }
  }

  private updateFireZones(dt: number): void {
    for (let i = this.fireZones.length - 1; i >= 0; i--) {
      const fz = this.fireZones[i];
      fz.ttl -= dt;
      if (fz.ttl <= 0) {
        this.fireZones.splice(i, 1);
      }
    }
  }

  triggerExplosionEvent(
    x: number,
    y: number,
    explosionClass: ExplosionClass,
    maxDamage: number,
    ownerId: string | null,
    cause: KillCause = KillCause.WEAPON,
    z = 0,
    overrideRadius?: number,
    detail?: string
  ): ExplosionEvent {
    const spec = EXPLOSION_SPECS[explosionClass];
    const radius = overrideRadius ?? spec.radiusMeters;
    const evt: ExplosionEvent = {
      eventId: this.nextEntitySeq++,
      x,
      y,
      z,
      radius,
      explosionClass,
      attackerId: ownerId,
    };
    this.recentExplosions.push(evt);
    this.npcManager.notifyDangerEvent(x, y, 'explosion', ownerId);

    const impulseBase = explosionClass === 'EXPLODE_LARGE' ? 16 : explosionClass === 'EXPLODE_SMALL' ? 8 : 12;

    for (const p of this.players.values()) {
      if (!p.alive || p.vehicleId !== null) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy);
      if (d <= radius) {
        const falloff = 1 - d / (radius + 0.5);
        const dmg = maxDamage * falloff;
        this.damagePlayer(p.id, dmg, ownerId, cause, detail);
        const nx = d > 0.001 ? dx / d : 1;
        const ny = d > 0.001 ? dy / d : 0;
        p.vx += nx * impulseBase * falloff;
        p.vy += ny * impulseBase * falloff;
        p.vz = Math.max(p.vz, 4.0 + 4.5 * falloff);
      }
    }
    for (const ped of this.npcManager.pedestrians) {
      if (!ped.alive) continue;
      const d = Math.hypot(ped.x - x, ped.y - y);
      if (d <= radius) {
        const dmg = maxDamage * (1 - d / (radius + 0.5));
        this.npcManager.damagePedestrian(ped, dmg, ownerId);
      }
    }
    for (const v of this.vehicles.values()) {
      if (v.exploded) continue;
      const dx = v.x - x;
      const dy = v.y - y;
      const d = Math.hypot(dx, dy);
      if (d <= radius) {
        const falloff = 1 - d / (radius + 0.5);
        v.hp -= maxDamage * falloff;
        if (ownerId) v.lastDamageBy = ownerId;
        const nx = d > 0.001 ? dx / d : 1;
        const ny = d > 0.001 ? dy / d : 0;
        const vehMass = Math.max(0.5, VEHICLES[v.category].massRatio);
        v.vx += (nx * impulseBase * falloff) / vehMass;
        v.vy += (ny * impulseBase * falloff) / vehMass;
        v.vz = Math.max(v.vz, (3.2 + 4.0 * falloff) / vehMass);
        if (v.hp <= 0 && v.chainExplosionTimer <= 0) {
          // 仕様 1.3節: 連鎖爆発は 120〜350ms の時間差を挟む
          v.chainExplosionTimer = 0.12 + ((this.nextEntitySeq++ % 23) * 0.01);
        }
      }
    }
    return evt;
  }

  private triggerExplosion(
    x: number,
    y: number,
    radius: number,
    maxDamage: number,
    ownerId: string | null,
    cause: KillCause,
    explosionClass: ExplosionClass = 'EXPLODE_NORMAL',
    detail?: string
  ): void {
    this.triggerExplosionEvent(x, y, explosionClass, maxDamage, ownerId, cause, 0, radius, detail);
  }

  private updatePoliceAI(dt: number): void {
    this.npcManager.updatePoliceAndMilitary(dt);
  }

  summonGang(ownerId: string): void {
    const owner = this.players.get(ownerId);
    if (!owner || !owner.alive) return;
    const current = this.guards.filter((g) => g.ownerId === ownerId);
    const needed = 4 - current.length;
    for (let i = 0; i < needed; i++) {
      const a = (i / 4) * Math.PI * 2;
      this.guards.push({
        id: `grd_${this.nextEntitySeq++}`,
        ownerId,
        x: owner.x + Math.cos(a) * 1.8,
        y: owner.y + Math.sin(a) * 1.8,
        hp: 60,
        fireCooldown: 0,
      });
    }
  }

  private updateGuards(dt: number): void {
    for (let i = this.guards.length - 1; i >= 0; i--) {
      const g = this.guards[i];
      if (g.hp <= 0) {
        this.guards.splice(i, 1);
        continue;
      }
      const owner = this.players.get(g.ownerId);
      if (!owner || !owner.alive) {
        this.guards.splice(i, 1);
        continue;
      }
      if (g.fireCooldown > 0) g.fireCooldown = Math.max(0, g.fireCooldown - dt);

      // オーナー追従
      const dxO = owner.x - g.x;
      const dyO = owner.y - g.y;
      const distO = Math.hypot(dxO, dyO);
      if (distO > 3.5) {
        g.x += (dxO / distO) * 5.0 * dt;
        g.y += (dyO / distO) * 5.0 * dt;
      }
      this.resolveActorVehicleBlocking(g, 0.4, 0);

      // 最寄りの敵プレイヤーを自動攻撃
      if (g.fireCooldown <= 0) {
        let target: PlayerEntity | null = null;
        let bestDist = 18;
        for (const other of this.players.values()) {
          if (other.id === g.ownerId || !other.alive) continue;
          const d = Math.hypot(other.x - g.x, other.y - g.y);
          if (d < bestDist) {
            bestDist = d;
            target = other;
          }
        }
        if (target) {
          g.fireCooldown = 0.45;
          const a = Math.atan2(target.y - g.y, target.x - g.x);
          this.projectiles.push({
            id: `prj_${this.nextEntitySeq++}`,
            ownerId: g.ownerId,
            weaponId: 'pistol',
            x: g.x + Math.cos(a) * 0.6,
            y: g.y + Math.sin(a) * 0.6,
            vx: Math.cos(a) * 42,
            vy: Math.sin(a) * 42,
            ttl: 0.6,
            damage: 20,
            explosionRadius: 0,
          });
        }
      }
    }
  }

  private updateHazards(dt: number): void {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.ttl -= dt;
      if (h.armTimer > 0) h.armTimer = Math.max(0, h.armTimer - dt);
      if (h.ttl <= 0) {
        this.hazards.splice(i, 1);
        continue;
      }
      if (h.armTimer > 0) continue;

      let consumed = false;
      for (const v of this.vehicles.values()) {
        if (v.exploded) continue;
        if (Math.hypot(v.x - h.x, v.y - h.y) < 2.0) {
          if (h.kind === 'oil') {
            // アクセルを離して惰性通過していればスピン回避 (vehicle_physics_spec 4.3節)
            if (v.throttleActive) {
              v.angle += 0.45;
            }
            consumed = true;
            break;
          } else if (h.kind === 'mine') {
            this.triggerExplosion(h.x, h.y, 5.5, 110, h.ownerId, KillCause.WEAPON, 'EXPLODE_SMALL', 'mine');
            consumed = true;
            break;
          }
        }
      }
      if (consumed) {
        this.hazards.splice(i, 1);
      }
    }
  }

  private updatePickups(dt: number): void {
    for (const pk of this.pickups) {
      if (pk.respawnTimer > 0) {
        pk.respawnTimer = Math.max(0, pk.respawnTimer - dt);
        continue;
      }
      for (const p of this.players.values()) {
        if (!p.alive) continue;
        if (Math.hypot(p.x - pk.x, p.y - pk.y) < 1.8) {
          if (pk.kind === 'health') {
            p.hp = PLAYER_CONFIG.maxHp;
            pk.respawnTimer = 25;
            this.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Health' });
          } else if (pk.kind === 'armor') {
            p.armor = PLAYER_CONFIG.maxArmor;
            pk.respawnTimer = 25;
            this.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Armor' });
          } else if (pk.kind === 'bribe') {
            this.clearWantedLevel(p.id);
            pk.respawnTimer = 45;
            this.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Police Bribe' });
          } else if (pk.kind === 'powerup') {
            if (pk.powerupType === 'invuln') {
              p.invulnTimer = 15;
              this.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Invulnerability' });
            }
            if (pk.powerupType === 'invis') {
              p.invisTimer = 20;
              this.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Invisibility' });
            }
            if (pk.powerupType === 'electro') {
              p.electroTimer = 15;
              this.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'ElectroFingers' });
            }
            if (pk.powerupType === 'double_damage') {
              p.doubleDamageTimer = 15;
              this.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Double Damage' });
            }
            if (pk.powerupType === 'fast_reload') {
              p.fastReloadTimer = 15;
              this.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Fast Reload' });
            }
            if (pk.powerupType === 'gang') {
              this.summonGang(p.id);
              this.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Gang Support' });
            }
            pk.respawnTimer = 45;
          } else if (pk.kind === 'vehicle_weapon' && pk.vehicleWeapon && p.vehicleId) {
            const v = this.vehicles.get(p.vehicleId);
            if (v) {
              v.vehicleWeapon = pk.vehicleWeapon;
              v.vehicleWeaponAmmo = pk.vehicleWeapon === 'machine_gun' ? 50 : 10;
              pk.respawnTimer = 25;
              this.recentHudNotices.push({
                playerId: p.id,
                kind: 'pickup',
                text: pk.vehicleWeapon === 'machine_gun' ? 'Vehicle Machine Guns' : pk.vehicleWeapon,
              });
            }
          } else if (pk.kind === 'weapon' && pk.weaponId) {
            this.giveWeapon(p, pk.weaponId);
            pk.respawnTimer = 25;
            this.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: WEAPONS[pk.weaponId].name });
          }
          if (pk.respawnTimer > 0) {
            this.recentPickups.push({ playerId: p.id, x: p.x, y: p.y });
          }
          break;
        }
      }
    }
  }

  private giveWeapon(p: PlayerEntity, weaponId: WeaponId): void {
    const spec = WEAPONS[weaponId];
    const existing = p.weapons.find((w) => w.id === weaponId);
    if (existing) {
      existing.ammo = Math.min(spec.maxAmmo, existing.ammo + spec.pickupAmmo);
    } else {
      p.weapons.push({ id: weaponId, ammo: spec.pickupAmmo });
      p.activeWeaponIndex = p.weapons.length - 1;
    }
  }

  private updateTrain(dt: number): void {
    if (!this.train.active || this.map.trainLoopWaypoints.length < 2) return;
    const maxSpeed = VEHICLES.train.maxSpeed;
    if (this.train.speed === undefined) this.train.speed = maxSpeed;
    if (!this.train.stationPhase) this.train.stationPhase = 'cruise';
    if (this.train.stationTimer === undefined) this.train.stationTimer = 0;

    const inRect = (r: { x: number; y: number; w: number; h: number }) =>
      this.train.x >= r.x && this.train.x <= r.x + r.w && this.train.y >= r.y && this.train.y <= r.y + r.h;

    // 駅4段階ゾーン (Entry -> Stop -> Platform -> Exit) の処理
    for (const st of this.map.trainStations) {
      if (inRect(st.stop) && this.train.stationPhase === 'entry') {
        this.train.stationPhase = 'platform';
        this.train.stationTimer = 2.0;
        this.train.speed = 0;
        this.train.currentStationId = st.id;
      } else if (inRect(st.entry) && this.train.stationPhase === 'cruise') {
        this.train.stationPhase = 'entry';
        this.train.currentStationId = st.id;
      } else if (inRect(st.exit) && (this.train.stationPhase === 'exit' || this.train.stationPhase === 'entry')) {
        this.train.stationPhase = 'cruise';
        this.train.currentStationId = null;
      }
    }

    if (this.train.stationPhase === 'platform') {
      this.train.stationTimer -= dt;
      this.train.speed = 0;
      if (this.train.stationTimer <= 0) {
        this.train.stationPhase = 'exit';
      }
      return;
    }

    if (this.train.stationPhase === 'entry') {
      this.train.speed = Math.max(4, this.train.speed - 14 * dt);
    } else {
      this.train.speed = Math.min(maxSpeed, this.train.speed + 12 * dt);
    }

    const wp = this.map.trainLoopWaypoints[this.train.waypointIndex];
    const dx = wp.x - this.train.x;
    const dy = wp.y - this.train.y;
    const dist = Math.hypot(dx, dy);
    const speed = this.train.speed;
    if (dist < speed * dt) {
      this.train.x = wp.x;
      this.train.y = wp.y;
      this.train.waypointIndex = (this.train.waypointIndex + 1) % this.map.trainLoopWaypoints.length;
    } else {
      this.train.angle = Math.atan2(dy, dx);
      this.train.x += (dx / dist) * speed * dt;
      this.train.y += (dy / dist) * speed * dt;
    }
  }

  damagePlayer(
    victimId: string,
    amount: number,
    attackerId: string | null,
    cause: KillCause = KillCause.WEAPON,
    detail?: string
  ): void {
    const p = this.players.get(victimId);
    if (!p || !p.alive || p.invulnTimer > 0) return;

    // 車両乗車中はプレイヤーが直接ダメージを受けず、車両へダメージを転送する
    if (p.vehicleId) {
      const v = this.vehicles.get(p.vehicleId);
      if (v && !v.exploded) {
        if (v.category !== 'train') {
          v.hp -= amount;
          if (attackerId) v.lastDamageBy = attackerId;
        }
        return;
      }
    }

    p.lastDamageBy = attackerId;
    let remaining = amount;
    if (p.armor > 0) {
      const absorbed = Math.min(p.armor, remaining);
      p.armor -= absorbed;
      remaining -= absorbed;
    }
    p.hp = Math.max(0, p.hp - remaining);

    if (p.hp <= 0) {
      this.killPlayer(p, attackerId, cause, detail);
    }
  }

  private updatePlayerCorpses(dt: number): void {
    for (let i = this.playerCorpses.length - 1; i >= 0; i--) {
      this.playerCorpses[i].timer -= dt;
      if (this.playerCorpses[i].timer <= 0) {
        this.playerCorpses.splice(i, 1);
      }
    }
  }

  private killPlayer(
    victim: PlayerEntity,
    attackerId: string | null,
    cause: KillCause,
    detail?: string
  ): void {
    victim.alive = false;
    victim.respawnTimer = PLAYER_CONFIG.respawnWaitSec;
    victim.pendingExit = false;
    victim.throwChargeSec = 0;
    this.playerCorpses.push({
      id: `pcorpse_${this.nextEntitySeq++}`,
      playerId: victim.id,
      x: victim.x,
      y: victim.y,
      angle: victim.angle,
      colorIndex: victim.colorIndex,
      isCharred: Boolean(victim.isCharred),
      timer: PLAYER_CORPSE_DURATION_SEC,
    });
    if (victim.vehicleId) {
      const v = this.vehicles.get(victim.vehicleId);
      if (v) v.driverId = null;
      victim.vehicleId = null;
    }
    this.clearWantedLevel(victim.id);
    this.rules.recordKill(attackerId, victim.id, cause, detail);
    this.recentKills.push({ attackerId, victimId: victim.id, x: victim.x, y: victim.y });

    const attacker = attackerId ? this.players.get(attackerId) : undefined;
    let attackerName: string | null = attacker ? attacker.name : null;
    if (!attackerName && attackerId) {
      const npcPed = this.npcManager.pedestrians.find((ped) => ped.id === attackerId);
      if (npcPed) {
        if (npcPed.role === 'cop') attackerName = '警察';
        else if (npcPed.role === 'swat_trooper') attackerName = 'SWAT';
        else if (npcPed.role === 'agent') attackerName = '特殊エージェント';
        else if (npcPed.role === 'soldier') attackerName = '軍隊';
        else if (npcPed.role === 'gang_member') attackerName = 'ギャング';
        else attackerName = '市民';
      }
    }
    if (!attackerName && cause === KillCause.SUICIDE_OR_COP && attackerId !== victim.id && detail !== 'water' && detail !== 'suicide') {
      attackerName = '警察';
    }
    const message = formatKillMessage({
      attackerName,
      victimName: victim.name,
      cause,
      detail,
    });
    this.recentHudNotices.push({
      playerId: victim.id,
      kind: 'kill',
      text: message,
    });

    if (attackerId && attackerId !== victim.id && cause !== KillCause.SUICIDE_OR_COP) {
      const pts = cause === KillCause.VEHICLE_RAM ? 1000 : cause === KillCause.CAR_BOMB ? 3000 : 2000;
      const category =
        cause === KillCause.VEHICLE_RAM
          ? 'kill_ram'
          : cause === KillCause.CAR_BOMB
            ? 'kill_bomb'
            : 'kill_weapon';
      this.recentScorePopups.push({ x: victim.x, y: victim.y, z: victim.z + 1.0, amount: pts, category });
      if (this.rules.config.copsEnabled) {
        this.addCrimeScore(attackerId, 50);
      }
    }
  }

  /**
   * 指定座標から他プレイヤーまでの最小距離を返す（他プレイヤー不在時は Infinity）。
   */
  private minDistanceToPlayers(x: number, y: number, excludePlayerId?: string): number {
    let minDist = Infinity;
    for (const other of this.players.values()) {
      if (excludePlayerId && other.id === excludePlayerId) continue;
      const d = Math.hypot(other.x - x, other.y - y);
      if (d < minDist) minDist = d;
    }
    return minDist;
  }

  /**
   * 指定座標がすべてのプレイヤー（生存・リスポーン待機中を含む）の可視範囲外か判定する。
   */
  isOutsideAllPlayersVisibility(x: number, y: number, excludePlayerId?: string): boolean {
    return this.minDistanceToPlayers(x, y, excludePlayerId) > PLAYER_VISIBILITY_RADIUS;
  }

  /**
   * すべての他プレイヤーの可視範囲外（> PLAYER_VISIBILITY_RADIUS）かつ最も離れた安全スポーン地点を選択する。
   */
  private selectSafeSpawnPoint(excludePlayerId?: string): { x: number; y: number } {
    const hasOtherPlayers = Array.from(this.players.values()).some((other) => other.id !== excludePlayerId);
    if (!hasOtherPlayers) {
      return this.map.spawnPoints[0];
    }

    let bestOutside: { x: number; y: number; minDist: number } | null = null;
    let bestFallback: { x: number; y: number; minDist: number } | null = null;

    for (const sp of this.map.spawnPoints) {
      const minDist = this.minDistanceToPlayers(sp.x, sp.y, excludePlayerId);
      if (!bestFallback || minDist > bestFallback.minDist) {
        bestFallback = { x: sp.x, y: sp.y, minDist };
      }
      if (minDist > PLAYER_VISIBILITY_RADIUS && (!bestOutside || minDist > bestOutside.minDist)) {
        bestOutside = { x: sp.x, y: sp.y, minDist };
      }
    }

    if (bestOutside) {
      return { x: bestOutside.x, y: bestOutside.y };
    }

    // 固定スポーン候補がすべて可視範囲内の場合はマップ内の歩道・公園タイルから探索
    const { width, height, tileSize, tiles } = this.map;
    for (let ty = 2; ty < height - 2; ty++) {
      for (let tx = 2; tx < width - 2; tx++) {
        const tile = tiles[ty * width + tx];
        if (tile !== TileType.SIDEWALK && tile !== TileType.PARK) continue;
        const x = (tx + 0.5) * tileSize;
        const y = (ty + 0.5) * tileSize;
        const minDist = this.minDistanceToPlayers(x, y, excludePlayerId);
        if (!bestFallback || minDist > bestFallback.minDist) {
          bestFallback = { x, y, minDist };
        }
        if (minDist > PLAYER_VISIBILITY_RADIUS && (!bestOutside || minDist > bestOutside.minDist)) {
          bestOutside = { x, y, minDist };
        }
      }
    }

    if (bestOutside) {
      return { x: bestOutside.x, y: bestOutside.y };
    }
    return bestFallback ? { x: bestFallback.x, y: bestFallback.y } : this.map.spawnPoints[0];
  }

  private respawnPlayer(p: PlayerEntity): void {
    const sp = this.selectSafeSpawnPoint(p.id);
    p.x = sp.x;
    p.y = sp.y;
    p.z = this.getGroundElevationAt(sp.x, sp.y);
    p.vz = 0;
    p.vx = 0;
    p.vy = 0;
    p.stunTimer = 0;
    p.stunCooldown = 0;
    p.hp = PLAYER_CONFIG.maxHp;
    p.armor = 0;
    p.alive = true;
    p.invulnTimer = PLAYER_CONFIG.respawnInvulnSec;
    p.invisTimer = 0;
    p.electroTimer = 0;
    p.electroCooldown = 0;
    p.doubleDamageTimer = 0;
    p.fastReloadTimer = 0;
    p.weapons = [{ id: 'fist', ammo: Infinity }];
    p.activeWeaponIndex = 0;
    p.botTargetId = null;
    p.botTargetTimer = 0;
  }

  addCrimeScore(playerId: string, delta: number): void {
    const p = this.players.get(playerId);
    if (!p || !this.rules.config.copsEnabled) return;
    p.crimeScore += delta;
    p.wantedCooldownTimer = 0;
    let newLevel = 0;
    for (const wl of WANTED_LEVELS) {
      if (wl.level <= this.rules.config.maxWantedLevel && p.crimeScore >= wl.crimeScoreThreshold) {
        newLevel = wl.level;
      }
    }
    if (newLevel > p.wantedLevel) {
      this.recentWantedIncreases.push(playerId);
    }
    p.wantedLevel = newLevel;
  }

  clearWantedLevel(playerId: string): void {
    const p = this.players.get(playerId);
    if (!p) return;
    p.wantedLevel = 0;
    p.crimeScore = 0;
    p.wantedCooldownTimer = 0;
  }

  /**
   * 停止中の車両からプレイヤーを強制的に引きずり降ろす（SWAT / エージェント / 強奪用）。
   */
  forceExitVehicle(playerId: string, stunSec = 0): boolean {
    const p = this.players.get(playerId);
    if (!p || !p.alive || !p.vehicleId) return false;
    this.exitVehicle(p);
    if (stunSec > 0) {
      p.stunTimer = Math.max(p.stunTimer, stunSec);
    }
    return true;
  }

  /**
   * 近接攻撃（素手パンチ）ヒット時の打撃音イベント・スパーク・血しぶきを記録する。
   */
  recordMeleeHit(
    attackerId: string,
    targetX: number,
    targetY: number,
    dirX: number,
    dirY: number,
    withBlood: boolean,
    isFatal: boolean,
    isCharred: boolean
  ): void {
    this.recentMeleeHits.push({ attackerId, x: targetX, y: targetY });
    this.recentSparks.push({
      x: targetX,
      y: targetY,
      vx: dirX * 4.5,
      vy: dirY * 4.5,
      paintHex: 0xfef08a,
      kind: 'bullet_spark',
    });
    if (withBlood) {
      this.recentBloodSparks.push({
        x: targetX,
        y: targetY,
        dirX,
        dirY,
        isFatal,
        isCharred,
      });
    }
  }

  /**
   * NPCや外部システムから弾丸(Projectile)を生成して発射する。
   */
  spawnNpcProjectile(
    ownerId: string,
    weaponId: WeaponId,
    x: number,
    y: number,
    vx: number,
    vy: number,
    ttl: number,
    damage: number,
    killCause: KillCause = KillCause.WEAPON
  ): void {
    this.projectiles.push({
      id: `prj_${this.nextEntitySeq++}`,
      ownerId,
      weaponId,
      x,
      y,
      vx,
      vy,
      ttl,
      damage,
      explosionRadius: 0,
      killCause,
    });
  }

  /**
   * 警察による逮捕（BUSTED）処理。生存を終了し手配度を解除してリスポーン待機にする。
   */
  bustPlayer(playerId: string): void {
    const p = this.players.get(playerId);
    if (!p || !p.alive) return;
    if (p.vehicleId) {
      this.exitVehicle(p);
    }
    p.alive = false;
    p.respawnTimer = PLAYER_CONFIG.respawnWaitSec;
    p.pendingExit = false;
    p.throwChargeSec = 0;
    p.vx = 0;
    p.vy = 0;
    this.clearWantedLevel(playerId);
    this.recentHudNotices.push({
      playerId: p.id,
      kind: 'busted',
      text: 'BUSTED!',
    });
  }

  private findNearestAvailableVehicle(px: number, py: number, maxDist: number): VehicleEntity | null {
    let best: VehicleEntity | null = null;
    let bestDist = maxDist;
    for (const v of this.vehicles.values()) {
      if (v.exploded || v.category === 'train' || v.driverId !== null) continue;
      const d = Math.hypot(v.x - px, v.y - py);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  private driveBotTowards(bot: PlayerEntity, targetX: number, targetY: number, exitCar = false): PlayerInputState {
    const v = bot.vehicleId ? this.vehicles.get(bot.vehicleId) : null;
    const baseAngle = v ? v.angle : bot.angle;
    const desired = Math.atan2(targetY - bot.y, targetX - bot.x);
    const diff = Math.atan2(Math.sin(desired - baseAngle), Math.cos(desired - baseAngle));
    const moveX = Math.max(-1, Math.min(1, diff * 2.0));
    const actions = exitCar && !bot.lastEnterExitPressed ? InputAction.ENTER_EXIT : 0;
    return {
      seq: 0,
      moveX,
      moveY: exitCar ? 0 : -1,
      aimAngle: desired,
      actions,
    };
  }

  /**
   * 対象がジャンプ中（地上高度より浮いている、または上昇速度がある）か判定する。
   */
  private isActorJumping(x: number, y: number, z: number, vz: number): boolean {
    const groundZ = this.getGroundElevationAt(x, y);
    return z > groundZ + 0.05 || vz > 0;
  }

  private computeBotInput(bot: PlayerEntity, dt = 1 / 60): PlayerInputState {
    // 武器を所有しているか判定（素手以外で残弾がある武器）
    const weaponIdx = bot.weapons.findIndex((w) => w.id !== 'fist' && w.ammo > 0);
    const hasWeapon = weaponIdx >= 0;
    if (hasWeapon && bot.weapons[bot.activeWeaponIndex]?.id === 'fist') {
      bot.activeWeaponIndex = weaponIdx;
    }

    // 生存中の他プレイヤー（人間・BOT含む）を距離順に収集
    const others: Array<{ player: PlayerEntity; dist: number }> = [];
    for (const other of this.players.values()) {
      if (other.id === bot.id || !other.alive) continue;
      others.push({ player: other, dist: Math.hypot(other.x - bot.x, other.y - bot.y) });
    }
    others.sort((a, b) => a.dist - b.dist);

    // 車両に乗っている場合はまず他のプレイヤーを轢き殺そうとし、その後武器所持時は降車攻撃か轢き殺し継続かをランダム選定
    if (bot.vehicleId) {
      if (others.length === 0) {
        if (!hasWeapon) {
          return this.driveBotTowards(bot, bot.x, bot.y, true);
        }
        return { seq: 0, moveX: 0, moveY: 0, aimAngle: bot.angle, actions: 0 };
      }

      bot.botTargetTimer = Math.max(0, (bot.botTargetTimer ?? 0) - dt);
      const currentTarget = bot.botTargetId ? this.players.get(bot.botTargetId) : undefined;
      if (!currentTarget || !currentTarget.alive || bot.botTargetTimer <= 0) {
        const candidates = others.slice(0, Math.min(2, others.length));
        const chosen = candidates[Math.floor(Math.random() * candidates.length)].player;
        bot.botTargetId = chosen.id;
        bot.botTargetTimer = 4.0;
      }

      const target = this.players.get(bot.botTargetId!)!;
      const dist = Math.hypot(target.x - bot.x, target.y - bot.y);

      if (!bot.botVehiclePhase) {
        bot.botVehiclePhase = 'ram';
        bot.botVehicleDecisionTimer = 2.0;
      }

      // ターゲットへ十分接近して轢き殺しを試みた後に次の行動を決める
      if (dist <= 16.0) {
        bot.botVehicleDecisionTimer = Math.max(0, (bot.botVehicleDecisionTimer ?? 0) - dt);
        if (bot.botVehicleDecisionTimer <= 0) {
          if (hasWeapon) {
            if (Math.random() < 0.5) {
              bot.botVehiclePhase = 'exit_attack';
            } else {
              bot.botVehiclePhase = 'ram';
              bot.botVehicleDecisionTimer = 3.0;
            }
          } else {
            bot.botVehiclePhase = 'ram';
            bot.botVehicleDecisionTimer = 3.0;
          }
        }
      }

      const shouldExit = bot.botVehiclePhase === 'exit_attack' && dist <= 16.0;
      return this.driveBotTowards(bot, target.x, target.y, shouldExit);
    }

    // 徒歩時は車両用フェーズをリセット
    bot.botVehiclePhase = undefined;
    bot.botVehicleDecisionTimer = 0;

    // 1. 素手の場合: 近くの脅威から逃走（車があれば車で逃げる場合あり） or 武器を探すことを優先
    if (!hasWeapon) {
      const nearestThreat = others[0];
      const fleeThreshold = 12.0;
      if (nearestThreat && nearestThreat.dist <= fleeThreshold) {
        // 近くに空き車両があれば乗車する
        const escapeCar = this.findNearestAvailableVehicle(bot.x, bot.y, 8.0);
        if (escapeCar) {
          const carDist = Math.hypot(escapeCar.x - bot.x, escapeCar.y - bot.y);
          const angleToCar = Math.atan2(escapeCar.y - bot.y, escapeCar.x - bot.x);
          const enterAction = carDist <= 3.0 && !bot.lastEnterExitPressed ? InputAction.ENTER_EXIT : 0;
          return {
            seq: 0,
            moveX: Math.cos(angleToCar),
            moveY: Math.sin(angleToCar),
            aimAngle: angleToCar,
            actions: InputAction.SPRINT | enterAction,
          };
        }

        const fleeAngle = Math.atan2(bot.y - nearestThreat.player.y, bot.x - nearestThreat.player.x);
        return {
          seq: 0,
          moveX: Math.cos(fleeAngle),
          moveY: Math.sin(fleeAngle),
          aimAngle: fleeAngle,
          actions: InputAction.SPRINT,
        };
      }

      // 脅威が近くにいない場合は武器ピックアップを探すことを優先
      let nearestWeapon: PickupEntity | null = null;
      let bestPickDist = Infinity;
      for (const pk of this.pickups) {
        if (pk.kind !== 'weapon' || pk.respawnTimer > 0) continue;
        const d = Math.hypot(pk.x - bot.x, pk.y - bot.y);
        if (d < bestPickDist) {
          bestPickDist = d;
          nearestWeapon = pk;
        }
      }
      if (nearestWeapon) {
        const dx = nearestWeapon.x - bot.x;
        const dy = nearestWeapon.y - bot.y;
        const dist = Math.hypot(dx, dy) || 1;
        return {
          seq: 0,
          moveX: dx / dist,
          moveY: dy / dist,
          aimAngle: Math.atan2(dy, dx),
          actions: InputAction.SPRINT,
        };
      }

      return { seq: 0, moveX: 0, moveY: 0, aimAngle: bot.angle, actions: 0 };
    }

    // 2. 武器所有時: 一番近いプレイヤー (BOT含む) 2名からランダム選定
    if (others.length === 0) {
      return { seq: 0, moveX: 0, moveY: 0, aimAngle: bot.angle, actions: 0 };
    }

    bot.botTargetTimer = Math.max(0, (bot.botTargetTimer ?? 0) - dt);
    const currentTarget = bot.botTargetId ? this.players.get(bot.botTargetId) : undefined;
    if (!currentTarget || !currentTarget.alive || bot.botTargetTimer <= 0) {
      const candidates = others.slice(0, Math.min(2, others.length));
      const chosen = candidates[Math.floor(Math.random() * candidates.length)].player;
      bot.botTargetId = chosen.id;
      bot.botTargetTimer = 4.0;
    }

    const target = this.players.get(bot.botTargetId!)!;
    const dx = target.x - bot.x;
    const dy = target.y - bot.y;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    // ターゲットまで距離があるときは一番近い車に乗車して向かう
    if (dist > 26.0) {
      const nearCar = this.findNearestAvailableVehicle(bot.x, bot.y, Math.min(24.0, dist * 0.7));
      if (nearCar) {
        const carDist = Math.hypot(nearCar.x - bot.x, nearCar.y - bot.y);
        const angleToCar = Math.atan2(nearCar.y - bot.y, nearCar.x - bot.x);
        const enterAction = carDist <= 3.0 && !bot.lastEnterExitPressed ? InputAction.ENTER_EXIT : 0;
        return {
          seq: 0,
          moveX: Math.cos(angleToCar),
          moveY: Math.sin(angleToCar),
          aimAngle: angleToCar,
          actions: InputAction.SPRINT | enterAction,
        };
      }
    }

    // 徒歩で接近＆攻撃
    const activeSlot = bot.weapons[bot.activeWeaponIndex] ?? bot.weapons[0];
    const range = WEAPONS[activeSlot.id]?.rangeMeters ?? 18;
    const inRange = dist <= Math.min(22, range);
    const actions = inRange ? InputAction.FIRE : InputAction.SPRINT;
    return {
      seq: 0,
      moveX: dist > 4 ? dx / dist : 0,
      moveY: dist > 4 ? dy / dist : 0,
      aimAngle: angle,
      actions,
    };
  }

  getTileAtWorld(wx: number, wy: number): TileType {
    const tx = Math.floor(wx / this.map.tileSize);
    const ty = Math.floor(wy / this.map.tileSize);
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) {
      return TileType.BUILDING;
    }
    return this.map.tiles[ty * this.map.width + tx] as TileType;
  }

  getBiomeAtWorld(wx: number, wy: number): BiomeId {
    const tx = Math.floor(wx / this.map.tileSize);
    const ty = Math.floor(wy / this.map.tileSize);
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) {
      return 'shibuya_neon';
    }
    const bIdx = this.map.biomes ? this.map.biomes[ty * this.map.width + tx] : 2;
    return BIOME_LIST[bIdx] ?? 'shibuya_neon';
  }

  getGroundElevationAt(wx: number, wy: number): number {
    const ts = this.map.tileSize;
    const fx = wx / ts;
    const fy = wy / ts;
    const tx = Math.floor(fx);
    const ty = Math.floor(fy);
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) {
      return 0;
    }
    const i = ty * this.map.width + tx;
    const baseElev = this.map.baseElevations ? this.map.baseElevations[i] : 0;
    const slope = this.map.slopeTiles ? this.map.slopeTiles[i] : 0;
    if (slope === 0) {
      return baseElev * ELEVATION_STEP_METERS;
    }
    const u = Math.max(0, Math.min(1, fx - tx));
    const v = Math.max(0, Math.min(1, fy - ty));
    let t = 0;
    if (slope === 1) t = 1 - v;
    else if (slope === 2) t = u;
    else if (slope === 3) t = v;
    else if (slope === 4) t = 1 - u;
    return (baseElev + t) * ELEVATION_STEP_METERS;
  }

  isPointBlocked(wx: number, wy: number, radius: number, currentZ?: number): boolean {
    const samples = [
      [wx - radius, wy - radius],
      [wx + radius, wy - radius],
      [wx - radius, wy + radius],
      [wx + radius, wy + radius],
    ];
    for (const [sx, sy] of samples) {
      const tx = Math.floor(sx / this.map.tileSize);
      const ty = Math.floor(sy / this.map.tileSize);
      if (currentZ !== undefined) {
        if (this.isTileBlockedForZ(tx, ty, currentZ, wx, wy, radius)) return true;
        if (
          this.map.slopeTiles &&
          this.map.slopeTiles[ty * this.map.width + tx] > 0 &&
          this.getGroundElevationAt(sx, sy) > currentZ + 0.65
        ) {
          return true;
        }
      } else {
        if (this.isBuildingTile(tx, ty)) return true;
      }
    }
    return false;
  }
}
