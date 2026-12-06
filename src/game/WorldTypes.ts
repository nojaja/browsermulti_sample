import type { LaneNetwork } from '../../domain/road/laneNetwork';
import type { RoadSurfaceQuery } from '../../domain/road/walkSurface';
import type { BiomeId, BiomeSpawnConfig, CityMapData, GangZone, MapZone, TileType } from '../map/MapData';
import type { CharacterActor, NpcPedestrianActor, PlayerActor } from './CharacterActor';
import type { GameRandom } from './GameRandom';
import type { ExplosionClass, TireCoatCode, VehicleCategory, WeaponId } from './GameTypes';
import type { AiControlMode, NpcDriverAI, NpcDriverRole, NpcPedRole, NpcPedState } from './npc/NpcTypes';
import type { KillCause, MatchRulesEngine } from './rules/GameRules';
import type { MapCollisionQuery } from './systems/MapCollisionQuery';

export type PlayerEntity = PlayerActor;
export type NpcPedestrian = NpcPedestrianActor;

export interface INpcVehicleManager {
  readonly pedestrians: NpcPedestrian[];
  readonly policeSpottingPlayer: Map<string, boolean>;
  readonly emergencyManager: {
    dispatchEmergencyVehicle(kind: 'ambulance' | 'firetruck', targetX: number, targetY: number): VehicleEntity | null;
    tryDispatchAmbulance(x: number, y: number): void;
    tryDispatchFiretruck(x: number, y: number): void;
    findNearestRevivablePatient(x: number, y: number, maxDist: number): NpcPedestrian | undefined;
  };
  readonly pedManager: {
    ejectDriverAsPedestrian(v: VehicleEntity, state: NpcPedState, targetId: string | null): NpcPedestrian | null;
    ejectDriverForCarjack(v: VehicleEntity, thiefId: string, targetId: string): NpcPedestrian | null;
    pickPedRoleForZone(zone: MapZone | null, roll: number, biomeSpawn?: BiomeSpawnConfig): NpcPedRole;
    pickSidewalkWalkAngle(tx: number, ty: number, seed: number): number;
  };
  readonly trafficManager: {
    tryObstacleAvoidance(
      v: VehicleEntity,
      dt: number,
      maxSpd: number,
      ignoreEntityId?: string | null,
      allowReversing?: boolean,
    ): boolean;
  };
  allocateSeq(): number;
  peekSeq(): number;
  spawnPedestrian(role: NpcPedRole, x: number, y: number, gangId?: string, weaponId?: WeaponId): NpcPedestrian;
  damagePedestrian(ped: NpcPedestrian, amount: number, attackerId?: string | null): void;
  killPedestrian(ped: NpcPedestrian, corpseDurationSec?: number): void;
  getRespect(playerId: string, gangId: string): number;
  setRespect(playerId: string, gangId: string, value: number): void;
  getMapZoneAt(x: number, y: number): MapZone | null;
  getGangZoneAt(x: number, y: number): GangZone | null;
  pickCategoryForZone(zone: MapZone | null, roll: number): VehicleCategory;
  getSpawnAttemptsForCycle(density: number, maxPerCycle: number, cycleIndex: number): number;
  pickPedRoleForZone(zone: MapZone | null, roll: number, biomeSpawn?: BiomeSpawnConfig): NpcPedRole;
  spawnNpcVehicle(
    category: VehicleCategory,
    x: number,
    y: number,
    angle: number,
    roleOverride?: NpcDriverRole,
    placeOnLane?: boolean,
  ): VehicleEntity;
  getEffectiveMaxSpeed(v: VehicleEntity): number;
  notifyDangerEvent(x: number, y: number, kind: 'gunshot' | 'explosion' | 'fire', sourceId?: string | null): void;
  handleCarjack(v: VehicleEntity, thiefId: string): void;
  handleVehicleExploded(v: VehicleEntity): void;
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
  omega: number;
  turretAngle: number;
  gear: 1 | 2 | 3;
  hp: number;
  maxHp: number;
  driverId: string | null;
  sirenActive: boolean;
  braking: boolean;
  handbraking: boolean;
  drifting?: boolean;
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
  isAnchorPinning?: boolean;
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
  detail?: string;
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
  source?: 'molotov' | 'rocket' | 'flamethrower' | 'fire';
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

export interface PlayerCorpse {
  id: string;
  playerId: string;
  x: number;
  y: number;
  z?: number;
  angle: number;
  colorIndex: number;
  isCharred: boolean;
  timer: number;
}

export interface IWorldState {
  readonly map: CityMapData;
  /** 操作プリセット（Bot の操作性同期に使用） */
  controlPreset?: 'type1' | 'casual';
  /** ワールド専用のシード付き乱数 */
  readonly random: GameRandom;
  /** 交通（車線の選択・交差点の進路）専用のシード付き乱数（戦闘・蘇生などの乱数の並びを乱さないため分ける） */
  readonly trafficRandom: GameRandom;
  readonly rules: MatchRulesEngine;
  readonly players: Map<string, PlayerEntity>;
  readonly vehicles: Map<string, VehicleEntity>;
  readonly pickups: PickupEntity[];
  readonly projectiles: ProjectileEntity[];
  readonly hazards: HazardEntity[];
  readonly fireZones: FireZone[];
  readonly guards: GuardEntity[];
  readonly playerCorpses: PlayerCorpse[];
  readonly recentExplosions: ExplosionEvent[];
  readonly recentMolotovImpacts: Array<{ x: number; y: number }>;
  readonly recentSparks: SparkEvent[];
  readonly recentBloodSparks: BloodSparkEvent[];
  readonly recentCollisions: CollisionAudioEvent[];
  readonly recentVehicleRunOvers: VehicleRunOverEvent[];
  readonly recentShots: ShotAudioEvent[];
  readonly recentMeleeHits: MeleeHitEvent[];
  readonly recentPickups: PickupAudioEvent[];
  readonly recentKills: PlayerKillEvent[];
  readonly recentScorePopups: ScorePopupEvent[];
  readonly recentHudNotices: HudNoticeEvent[];
  readonly recentWantedIncreases: string[];
  readonly activeLightningArcs: LightningArc[];
  readonly recentWaterJets: WaterJetEvent[];
  readonly train: TrainState;
  readonly mapQuery: MapCollisionQuery;
  /** v3 マップの車線ネットワーク（旧タイルマップは null） */
  readonly laneNetwork: LaneNetwork | null;
  /** v3 マップの地上の車道・歩道の範囲（歩行者の判定。旧タイルマップは null） */
  readonly roadSurfaces: RoadSurfaceQuery | null;
  readonly npcManager: INpcVehicleManager;
  readonly vehiclePhysics: {
    applyVehicleQuadrantDamage(v: VehicleEntity, hitX: number, hitY: number): void;
    exitVehicle(p: PlayerEntity): void;
  };
  readonly combat: {
    fireWaterCannon(v: VehicleEntity, dt: number): void;
  };
  elapsedSec: number;

  allocateNumericSeq(): number;
  allocateEntityId(prefix: string): string;
  spawnVehicle(category: VehicleCategory, x: number, y: number, angle: number, isPoliceNpc?: boolean): VehicleEntity;
  moveActorOnFoot(actor: CharacterActor, dx: number, dy: number, resolveVehicles?: boolean): boolean;
  getVehicleTopAtPoint(x: number, y: number, radius?: number): number | null;
  resolveActorVehicleBlocking(actor: { x: number; y: number }, radius: number, actorZ?: number): void;
  explodeVehicle(v: VehicleEntity, explosionClass?: ExplosionClass, attackerId?: string | null): void;
  forceExitVehicle(playerId: string, stunSec?: number): boolean;
  spawnFireZone(
    x: number,
    y: number,
    radius: number,
    durationSec: number,
    ownerId: string | null,
    isWallFire?: boolean,
  ): FireZone;
  triggerExplosionEvent(
    x: number,
    y: number,
    explosionClass: ExplosionClass,
    maxDamage: number,
    ownerId: string | null,
    cause?: KillCause,
    z?: number,
    overrideRadius?: number,
    detail?: string,
  ): ExplosionEvent;
  summonGang(ownerId: string): void;
  damagePlayer(victimId: string, amount: number, attackerId: string | null, cause?: KillCause, detail?: string): void;
  isOutsideAllPlayersVisibility(x: number, y: number, excludePlayerId?: string): boolean;
  addCrimeScore(playerId: string, delta: number): void;
  clearWantedLevel(playerId: string): void;
  recordMeleeHit(
    attackerId: string,
    targetX: number,
    targetY: number,
    dirX: number,
    dirY: number,
    withBlood: boolean,
    isFatal: boolean,
    isCharred: boolean,
  ): void;
  spawnNpcProjectile(
    ownerId: string,
    weaponId: WeaponId,
    x: number,
    y: number,
    vx: number,
    vy: number,
    ttl: number,
    damage: number,
    killCause?: KillCause,
  ): void;
  bustPlayer(playerId: string): void;
  getTileAtWorld(wx: number, wy: number): TileType;
  getBiomeAtWorld(wx: number, wy: number): BiomeId;
  getGroundElevationAt(wx: number, wy: number, actorZ?: number): number;
  isPointBlocked(wx: number, wy: number, radius: number, currentZ?: number): boolean;
}
