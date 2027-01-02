import type { EntrancePlacement } from '../../domain/placement/streetDressing';
import type { LaneClosure } from '../../domain/road/constructionSites';
import type { ExpresswayLanes } from '../../domain/road/expresswayLanes';
import type { LaneNetwork } from '../../domain/road/laneNetwork';
import type { RoadSurfaceQuery } from '../../domain/road/walkSurface';
import type { BiomeId, BiomeSpawnConfig, CityMapData, HansyaZone, MapZone, TileType } from '../../map/MapData';
import type { CharacterActor, NpcPedestrianActor, PlayerActor } from './CharacterActor';
import type { GameRandom } from './GameRandom';
import type { ExplosionClass, VehicleCategory, WeaponId } from './GameTypes';
import type { NpcDriverRole, NpcPedRole, NpcPedState } from './npc/NpcTypes';
import type { WorldObserver } from './PopulationAnchors';
import type { KillCause, MatchRulesEngine } from './rules/GameRules';
import type { MapCollisionQuery } from './systems/collision/MapCollisionQuery';
import type { RailVehicle, VehicleActor } from './VehicleActor';

export type { RailVehicle, VehicleActor };

export type PlayerEntity = PlayerActor;
export type NpcPedestrian = NpcPedestrianActor;

export interface INpcVehicleManager {
  readonly pedestrians: NpcPedestrian[];
  /** スクランブル交差点の群衆の波（visual_update_daytime_tokyo.md §9.3） */
  readonly scrambleCrowd: {
    updateWaiting(ped: NpcPedestrian, dt: number): boolean;
    steerWalker(ped: NpcPedestrian, surfaces: RoadSurfaceQuery | null, dt: number): boolean;
    ambientReserve(): number;
  };
  readonly policeSpottingPlayer: Map<string, boolean>;
  readonly emergencyManager: {
    dispatchEmergencyVehicle(kind: 'ambulance' | 'firetruck', targetX: number, targetY: number): VehicleActor | null;
    tryDispatchAmbulance(x: number, y: number): void;
    tryDispatchFiretruck(x: number, y: number): void;
    findNearestRevivablePatient(x: number, y: number, maxDist: number): NpcPedestrian | undefined;
  };
  readonly pedManager: {
    ejectDriverAsPedestrian(v: VehicleActor, state: NpcPedState, targetId: string | null): NpcPedestrian | null;
    ejectDriverForCarjack(v: VehicleActor, thiefId: string, targetId: string | null): NpcPedestrian | null;
    pickPedRoleForZone(zone: MapZone | null, roll: number, biomeSpawn?: BiomeSpawnConfig): NpcPedRole;
    pickSidewalkWalkAngle(tx: number, ty: number, seed: number): number;
  };
  readonly trafficManager: {
    tryObstacleAvoidance(
      v: VehicleActor,
      dt: number,
      maxSpd: number,
      ignoreEntityId?: string | null,
      allowReversing?: boolean,
    ): boolean;
  };
  allocateSeq(): number;
  peekSeq(): number;
  spawnPedestrian(role: NpcPedRole, x: number, y: number, hansyaId?: string, weaponId?: WeaponId): NpcPedestrian;
  damagePedestrian(ped: NpcPedestrian, amount: number, attackerId?: string | null): void;
  killPedestrian(ped: NpcPedestrian, corpseDurationSec?: number): void;
  getRespect(playerId: string, hansyaId: string): number;
  setRespect(playerId: string, hansyaId: string, value: number): void;
  getMapZoneAt(x: number, y: number): MapZone | null;
  getHansyaZoneAt(x: number, y: number): HansyaZone | null;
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
  ): VehicleActor;
  getEffectiveMaxSpeed(v: VehicleActor): number;
  notifyDangerEvent(
    x: number,
    y: number,
    kind: 'gunshot' | 'explosion' | 'fire',
    sourceId?: string | null,
    onDeck?: boolean,
  ): void;
  handleCarjack(v: VehicleActor, thiefId: string): void;
  /** 衝突されたオープン車両（電動キックボード等）から NPC の乗員を降ろす */
  knockOffRider(v: VehicleActor): void;
  handleVehicleExploded(v: VehicleActor): void;
}

export interface HazardEntity {
  id: string;
  kind: 'oil' | 'mine';
  ownerId: string;
  x: number;
  y: number;
  /** 設置した高さ（高架の上に置いたとき、下の道路と区別する。古いリプレイには無い） */
  z?: number;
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
  powerupType?: 'invuln' | 'invis' | 'electro' | 'hansya' | 'double_damage' | 'fast_reload';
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
  /** 飛んでいる段の床からの高さ [m]（標高は含めない） */
  z?: number;
  /** 高架の上から撃った・投げたときの床版の標高 [m]。床版の坂に沿って変わる（街の地面から撃ったものは無し） */
  deckZ?: number;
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
  /** 起きた段の床版の高さ [m]（街で起きたものは無し） */
  deckZ?: number;
}

export interface BloodSparkEvent {
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  isFatal: boolean;
  isCharred: boolean;
  /** 起きた段の床版の高さ [m]（街で起きたものは無し） */
  deckZ?: number;
}

export interface SparkEvent {
  x: number;
  y: number;
  vx: number;
  vy: number;
  paintHex?: number;
  /** crash_debris: 車両同士の衝突の破片（vx・vy は飛ばす向き。visual_update_daytime_tokyo.md §8.3） */
  kind?: 'bullet_spark' | 'scrape_spark' | 'crash_debris';
  /** 衝突速度 [m/秒]（火花・破片の数を決める。衝突の火花・破片だけ） */
  impact?: number;
  /** 発生した車両の高さ（路面標高）。省略時は地点の地面標高 */
  z?: number;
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
  /** 起きた段の床版の高さ [m]（街で起きたものは無し） */
  deckZ?: number;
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
  /** 車載砲の砲口の、足元の床からの高さ [m]（手持ちの武器では省略） */
  muzzleHeight?: number;
  /** 起きた段の床版の高さ [m]（街で起きたものは無し） */
  deckZ?: number;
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
  | 'mission_complete'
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

/** 地図・道路と、地面・壁の問い合わせ */
export interface WorldMapView {
  readonly map: CityMapData;
  readonly mapQuery: MapCollisionQuery;
  /** v3 マップの車線ネットワーク（旧タイルマップは null） */
  readonly laneNetwork: LaneNetwork | null;
  /** 高速道路（高架）の車線網（高速道路の無いマップは null。npc_vehicle_ai.md §7.7） */
  readonly expresswayLanes?: ExpresswayLanes | null;
  /** 工事で塞いだ車線の区間（車線 ID → 弧長の区間） */
  readonly laneClosures?: Map<string, LaneClosure[]>;
  /** 店の入口（日除けの下の扉。歩行者 NPC が出てくる。Phase 7 フィードバック） */
  readonly streetEntrances?: readonly EntrancePlacement[];
  /** v3 マップの地上の車道・歩道の範囲（歩行者の判定。旧タイルマップは null） */
  readonly roadSurfaces: RoadSurfaceQuery | null;
  getTileAtWorld(wx: number, wy: number): TileType;
  getBiomeAtWorld(wx: number, wy: number): BiomeId;
  getGroundElevationAt(wx: number, wy: number, actorZ?: number): number;
  isPointBlocked(wx: number, wy: number, radius: number, currentZ?: number): boolean;
  isGuardrailBlocked?(wx: number, wy: number, radius: number, currentZ: number): boolean;
}

/** ワールドに居るもの（人・車両・落とし物・弾など）と、番号の発行 */
export interface WorldEntityStore {
  readonly players: Map<string, PlayerEntity>;
  readonly vehicles: Map<string, VehicleActor>;
  readonly pickups: PickupEntity[];
  readonly projectiles: ProjectileEntity[];
  readonly hazards: HazardEntity[];
  readonly fireZones: FireZone[];
  readonly guards: GuardEntity[];
  readonly playerCorpses: PlayerCorpse[];
  readonly npcManager: INpcVehicleManager;
  allocateNumericSeq(): number;
  allocateEntityId(prefix: string): string;
  getRailVehicle(): RailVehicle | null;
  getRailVehicles(): RailVehicle[];
  getVehicleTopAtPoint(x: number, y: number, radius?: number): number | null;
}

/** そのティックに起きた出来事（描画・音声・HUD・同期が読む） */
export interface WorldTickEvents {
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
}

/** 試合の規則・時刻・乱数・進行 */
export interface WorldMatchContext {
  /** 観測点（プレイヤーのいない実ゲームプレビューで NPC の補充の基準にする。試合では null） */
  readonly observer?: WorldObserver | null;
  /** 操作プリセット（Bot の操作性同期に使用） */
  controlPreset?: 'type1' | 'casual';
  /** ワールド専用のシード付き乱数 */
  readonly random: GameRandom;
  /** 交通（車線の選択・交差点の進路）専用のシード付き乱数（戦闘・蘇生などの乱数の並びを乱さないため分ける） */
  readonly trafficRandom: GameRandom;
  readonly rules: MatchRulesEngine;
  /** スクランブル交差点の群衆の波を作るか */
  readonly crowdWaveEnabled?: boolean;
  elapsedSec: number;
  isOutsideAllPlayersVisibility(x: number, y: number, excludePlayerId?: string): boolean;
  addCrimeScore(playerId: string, delta: number, crimeX?: number, crimeY?: number): void;
  clearWantedLevel(playerId: string): void;
  readonly tutorial?: { isEnabled(): boolean } | null;
  vehicleMissions?: {
    onPlayerEnterVehicle(player: PlayerEntity, vehicle: VehicleActor): void;
    onPlayerExitVehicle(player: PlayerEntity, vehicle: VehicleActor): void;
    getMissionSummaryForVehicle?(vehicleId: string): {
      mode: 'delivery' | 'taxi' | 'adtruck' | 'bus';
      phase: string;
      hasDestination: boolean;
      destX: number;
      destY: number;
    } | null;
  };
}

/** ワールドへの働きかけ（出現・移動・損傷・爆発・乗降） */
export interface WorldActions {
  readonly vehiclePhysics: {
    applyVehicleQuadrantDamage(v: VehicleActor, hitX: number, hitY: number): void;
    exitVehicle(p: PlayerEntity): void;
  };
  readonly combat: {
    fireWaterCannon(v: VehicleActor, dt: number): void;
  };
  spawnVehicle(
    category: VehicleCategory,
    x: number,
    y: number,
    angle: number,
    isPoliceNpc?: boolean,
    spawnWithTrailer?: boolean,
  ): VehicleActor;
  despawnVehicle(id: string): void;
  moveActorOnFoot(actor: CharacterActor, dx: number, dy: number, resolveVehicles?: boolean): boolean;
  resolveActorVehicleBlocking(actor: { x: number; y: number }, radius: number, actorZ?: number): void;
  explodeVehicle(v: VehicleActor, explosionClass?: ExplosionClass, attackerId?: string | null, carBomb?: boolean): void;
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
  summonHansya(ownerId: string): void;
  damagePlayer(victimId: string, amount: number, attackerId: string | null, cause?: KillCause, detail?: string): void;
  recordMeleeHit(
    attackerId: string,
    targetX: number,
    targetY: number,
    dirX: number,
    dirY: number,
    withBlood: boolean,
    isFatal: boolean,
    isCharred: boolean,
    deckZ?: number,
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
    deckZ?: number,
  ): void;
  bustPlayer(playerId: string): void;
}

/**
 * ワールドのすべての口。実装（WorldEntities）と組み立て役だけが使う。
 * 各処理は、使う項目だけを Pick した型（〇〇World）を自分のファイルに宣言して受け取る。
 */
export interface IWorldState extends WorldMapView, WorldEntityStore, WorldTickEvents, WorldMatchContext, WorldActions {}
