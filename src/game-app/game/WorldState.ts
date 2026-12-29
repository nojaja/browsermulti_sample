import { CoherentXSorter, sortNearlySortedByX } from '../../domain/math/coherentSort';
import { parkingLocalToWorld } from '../../domain/placement/parkingLots';
import type { EntrancePlacement } from '../../domain/placement/streetDressing';
import { getProjectParkingLots, getProjectStreetFront } from '../../domain/placement/streetFront';
import { type RailTrack, resolveRailSpawn } from '../../domain/rail/trainTracks';
import { getConstructionSites, type LaneClosure } from '../../domain/road/constructionSites';
import { type ExpresswayLanes, getProjectExpresswayLanes } from '../../domain/road/expresswayLanes';
import { getProjectLaneNetwork, type LaneNetwork } from '../../domain/road/laneNetwork';
import { getProjectRoadSurfaces, getProjectWalkSurface, type RoadSurfaceQuery } from '../../domain/road/walkSurface';
import {
  type MapProject,
  projectPlayableBounds,
  type TutorialEnemyNpcSpawn,
  type TutorialVehicleSpawn,
} from '../../domain/schema/mapSchema';
import { getProjectGroundSurface } from '../../domain/water/riverSurface';
import { BIOME_NAMES, type BiomeId, type CityMapData, generateCityMap, TileType } from '../../map/MapData';
import { compileV3ProjectToCityMap, getCachedV3MapProject } from '../../map/V3RuntimeBridge';
import { InputAction, type PlayerInputState } from '../input/InputManager';
import {
  type CharacterActor,
  moveWithSliding,
  NpcPedestrianActor,
  PlayerActor,
  type WeaponSlot,
} from './CharacterActor';
import { ACTOR_COLLISION_RADIUS } from './config/actorConfig';
import { DESPAWN_DISTANCE } from './config/npcConfig';
import {
  type ExplosionClass,
  PLAYER_COLORS,
  PLAYER_CONFIG,
  PLAYER_VISIBILITY_RADIUS,
  VEHICLES,
  type VehicleCategory,
  WANTED_LEVELS,
  WEAPONS,
  type WeaponId,
} from './constants';
import { DEFAULT_WORLD_SEED, GameRandom } from './GameRandom';
import { createCivilianDriverAi } from './npc/civilianDriverAi';
import { KickboardParking } from './npc/KickboardParking';
import { NpcVehicleManager } from './npc/NpcVehicleManager';
import { distanceToPopulationAnchor, type WorldObserver } from './PopulationAnchors';
import { KillCause, type MatchConfig, MatchRulesEngine } from './rules/GameRules';
import { BotAiController } from './systems/BotAiController';
import { CombatSystem, PLAYER_CORPSE_DURATION_SEC } from './systems/CombatSystem';
import { MapCollisionQuery } from './systems/MapCollisionQuery';
import { TutorialSystem } from './systems/TutorialSystem';
import { attachTrailerPair, computeInitialTrailerPose, detachTrailerPair } from './systems/vehicle/TrailerArticulation';
import { isOffFloor, isOtherLevel } from './systems/vehicle/VehicleLevels';
import { VehicleMissionSystem } from './systems/VehicleMissionSystem';
import {
  computeVehicleObbContact,
  computeVehicleObbObbCollision,
  computeVehiclePedestrianImpactDamage,
  getVehicleDamageStage,
  VEHICLE_WRECK_DURATION_SEC,
  type VehicleDamageStage,
  type VehicleObbContact,
  type VehicleObbObbCollision,
  VehiclePhysicsSystem,
} from './systems/VehiclePhysicsSystem';
import { RailVehicle, VehicleActor } from './VehicleActor';
import { createOccupant, pedNumericIdOf, seatNpcDriver } from './VehicleOccupants';
import { VehiclePool } from './VehiclePool';

export type { WeaponSlot };

import type {
  BloodSparkEvent,
  CollisionAudioEvent,
  ExplosionEvent,
  FireZone,
  GuardEntity,
  HazardEntity,
  HudNoticeEvent,
  IWorldState,
  LightningArc,
  MeleeHitEvent,
  PickupAudioEvent,
  PickupEntity,
  PlayerCorpse,
  PlayerEntity,
  PlayerKillEvent,
  ProjectileEntity,
  ScorePopupEvent,
  ShotAudioEvent,
  SparkEvent,
  VehicleRunOverEvent,
  WaterJetEvent,
} from './WorldTypes';

export type {
  BloodSparkEvent,
  CollisionAudioEvent,
  ExplosionEvent,
  FireZone,
  GuardEntity,
  HazardEntity,
  HudNoticeEvent,
  IWorldState,
  LightningArc,
  MeleeHitEvent,
  PickupAudioEvent,
  PickupEntity,
  PlayerCorpse,
  PlayerEntity,
  PlayerKillEvent,
  ProjectileEntity,
  ScorePopupCategory,
  ScorePopupEvent,
  ShotAudioEvent,
  SparkEvent,
  VehicleRunOverEvent,
  WaterJetEvent,
} from './WorldTypes';
export type { VehicleDamageStage, VehicleObbContact, VehicleObbObbCollision };
export {
  computeVehicleObbContact,
  computeVehicleObbObbCollision,
  computeVehiclePedestrianImpactDamage,
  getVehicleDamageStage,
  PLAYER_CORPSE_DURATION_SEC,
  RailVehicle,
  VEHICLE_WRECK_DURATION_SEC,
  VehicleActor,
  VehiclePool,
};

/** WorldState の生成オプション */
export interface WorldStateOptions {
  /** 乱数シード（32bit 符号なし整数。未指定は DEFAULT_WORLD_SEED） */
  seed?: number;
  /** 使用する v3 マップ（未指定はロード済みの config.mapId のマップ）。グローバルなキャッシュを書き換えずに差し替えるため */
  project?: MapProject;
}

/** 徒歩で後ろへ下がる速さの、前進に対する割合 */
const FOOT_BACK_SPEED_RATIO = 0.65;

/** 操作していないときの入力（乗り降りの動作中に使う） */
const IDLE_INPUT: PlayerInputState = { seq: 0, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 };

/** 交通専用乱数のシードをワールドのシードから作るための定数 */
const TRAFFIC_RANDOM_SALT = 0x5bd1e995;

/** パーキング駐車車両専用乱数のシードをワールドのシードから作るための定数 */
const PARKING_RANDOM_SALT = 0x27d4eb2d;

/** エディタ配置車両の再スポーン確認周期（通常交通 TrafficSpawner の spawnTimer と同一） */
const PLACED_VEHICLE_SPAWN_INTERVAL_SEC = 0.6;

/** エディタ配置車両のスロット状態 */
interface PlacedVehicleSlot {
  category: VehicleCategory;
  x: number;
  y: number;
  z?: number;
  angle: number;
  currentVehicleId: string | null;
}

/** パーキングの 1 駐車枠（幅2.5m・奥行4.6m基準）に収まる一般駐車車両カテゴリ一覧 */
const PARKING_LOT_VEHICLE_CATEGORIES: readonly VehicleCategory[] = [
  'compact',
  'taxi',
  'sports',
  'kei_truck',
  'ae86',
  'postvan',
];

type CollidableActorSlot = { ref: { x: number; y: number }; radius: number; z: number; id: string };

/**
 * 衝突解決対象スロットの X 座標（並べ替えのたびにクロージャを作らないためモジュールに置く）。
 * @param slot 衝突解決対象スロット
 * @returns X 座標
 */
function actorSlotX(slot: CollidableActorSlot): number {
  return slot.ref.x;
}

/**
 * ゲーム全体の権威状態（各専門システムを統括するファサード）
 */
export class WorldState implements IWorldState {
  readonly map: CityMapData;
  readonly rules: MatchRulesEngine;
  readonly players = new Map<string, PlayerEntity>();
  readonly vehicles = new Map<string, VehicleActor>();
  readonly vehiclePool: VehiclePool;
  readonly pickups: PickupEntity[] = [];
  readonly projectiles: ProjectileEntity[] = [];
  readonly hazards: HazardEntity[] = [];
  readonly fireZones: FireZone[] = [];
  readonly guards: GuardEntity[] = [];
  readonly playerCorpses: PlayerCorpse[] = [];
  readonly recentExplosions: ExplosionEvent[] = [];
  readonly recentMolotovImpacts: Array<{ x: number; y: number }> = [];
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
  readonly activeLightningArcs: LightningArc[] = [];
  readonly recentWaterJets: WaterJetEvent[] = [];
  private railVehicle: RailVehicle | null = null;
  private railVehicles: RailVehicle[] = [];
  controlPreset: 'type1' | 'casual' = 'type1';

  /** ワールド専用のシード付き乱数（ロジックは Math.random ではなくこれを使う） */
  readonly random: GameRandom;
  /** 交通（車線の選択・交差点の進路）専用のシード付き乱数（戦闘・蘇生などの乱数の並びを乱さないため分ける） */
  readonly trafficRandom: GameRandom;
  readonly mapQuery: MapCollisionQuery;
  /** v3 マップの車線ネットワーク（NPC 車両の通常走行が沿う。旧タイルマップは null） */
  readonly laneNetwork: LaneNetwork | null;
  /** 高速道路（高架）の車線網（高速道路の無いマップは null。npc_vehicle_ai.md §7.7） */
  readonly expresswayLanes: ExpresswayLanes | null;
  /** 工事で塞いだ車線の区間（車線 ID → 弧長の区間。visual_update_daytime_tokyo_spec §9.2） */
  readonly laneClosures: Map<string, LaneClosure[]>;
  /** スクランブル交差点の群衆の波を作るか（グラフィック機能 crowdWave。ホストが設定する。visual_update_daytime_tokyo_spec §9.3） */
  crowdWaveEnabled = false;
  /** 観測点（プレイヤーのいない実ゲームプレビューで NPC の補充の基準にする。試合では null） */
  observer: WorldObserver | null = null;
  /** v3 マップの地上の車道・歩道の範囲（歩行者の判定。旧タイルマップは null） */
  readonly roadSurfaces: RoadSurfaceQuery | null;
  readonly botAi: BotAiController;
  readonly vehiclePhysics: VehiclePhysicsSystem;
  readonly combat: CombatSystem;
  readonly npcManager: NpcVehicleManager;
  readonly vehicleMissions: VehicleMissionSystem;
  /** チュートリアル進行管理（チュートリアルマップ以外では null） */
  readonly tutorial: TutorialSystem | null;
  /** 店の入口（日除けの下の扉。歩行者 NPC が出てくる。Phase 7 フィードバック） */
  readonly streetEntrances: readonly EntrancePlacement[];

  elapsedSec = 0;
  private latestInputs = new Map<string, PlayerInputState>();
  private lastPlayerBiome = new Map<string, BiomeId>();
  private nextEntitySeq = 1;
  private readonly placedVehicleSlots: PlacedVehicleSlot[] = [];
  /** 商業ビルの入口の横に停めたキックボード */
  private readonly kickboardParking: KickboardParking;
  private placedVehicleSpawnTimer = PLACED_VEHICLE_SPAWN_INTERVAL_SEC;
  private readonly collidableActorsPool: CollidableActorSlot[] = [];
  private readonly collidableActorsActive: CollidableActorSlot[] = [];
  /** 前ティックの並びを使って衝突対象を X 座標順に並べる */
  private readonly collidableActorSorter = new CoherentXSorter<CollidableActorSlot>(actorSlotX);
  /**
   * 進入不可の判定（移動のたびに関数を作らないよう使い回す）
   * @param x X 座標
   * @param y Y 座標
   * @param r 衝突半径
   * @param z Z 高度
   * @returns 進入できなければ true
   */
  private readonly pointBlockedFn = (x: number, y: number, r: number, z: number): boolean =>
    this.isPointBlocked(x, y, r, z);
  /**
   * 車両との押し戻し（移動のたびに関数を作らないよう使い回す）
   * @param actor 移動したアクター
   * @param r 衝突半径
   * @param z Z 高度
   */
  private readonly vehicleBlockingFn = (actor: CharacterActor, r: number, z: number): void => {
    this.resolveActorVehicleBlocking(actor, r, z);
  };

  /**
   * ワールド状態の初期化。
   * マップ生成、各種サブシステムの構築、ピックアップおよび巡回列車の初期配置を行う。
   * ゲームシミュレーション全体のルート状態を構築するため。
   * 乱数はシード付きでワールドごとに独立させ、地形面は生成時に 1 度だけ確定する（同じシード・入力なら同じ結果）。
   * @param config 試合設定
   * @param options seed: 乱数シード（未指定は DEFAULT_WORLD_SEED） / project: 使用する v3 マップ
   */
  constructor(config: MatchConfig, options: WorldStateOptions = {}) {
    this.map = options.project
      ? compileV3ProjectToCityMap(options.project, config.mapId)
      : generateCityMap(config.mapId);
    this.rules = new MatchRulesEngine(config, []);
    this.random = new GameRandom(options.seed ?? DEFAULT_WORLD_SEED);
    this.trafficRandom = new GameRandom((options.seed ?? DEFAULT_WORLD_SEED) ^ TRAFFIC_RANDOM_SALT);

    const v3Project = options.project ?? getCachedV3MapProject(config.mapId);
    this.vehiclePool = new VehiclePool({ biomes: v3Project?.spec.biomes });
    this.laneNetwork = v3Project ? getProjectLaneNetwork(v3Project) : null;
    this.expresswayLanes = v3Project ? getProjectExpresswayLanes(v3Project) : null;
    this.laneClosures = initialLaneClosures(this.laneNetwork, v3Project);
    const streetFront = v3Project ? getProjectStreetFront(v3Project) : null;
    this.streetEntrances = streetFront?.entrances ?? [];
    this.kickboardParking = new KickboardParking(this, streetFront?.kickboards ?? []);
    const terrainProject = v3Project && v3Project.terrainCells.length > 0 ? v3Project : null;
    this.roadSurfaces = terrainProject ? getProjectRoadSurfaces(terrainProject) : null;
    this.mapQuery = new MapCollisionQuery(this.map, () => this.players.values(), {
      terrain: terrainProject ? getProjectGroundSurface(terrainProject) : null,
      walkSurface: terrainProject ? getProjectWalkSurface(terrainProject) : null,
      /**
       * ワールドのシード付き乱数
       * @returns [0, 1) の乱数
       */
      random: () => this.random.next(),
      /**
       * 乗車中車両の速度取得
       * @param vid 車両ID
       * @returns 車両速度ベクトル
       */
      getVehicleVelocity: (vid: string) => this.vehicles.get(vid),
    });
    this.botAi = new BotAiController(this);
    this.vehiclePhysics = new VehiclePhysicsSystem(this);
    this.combat = new CombatSystem(this);
    this.npcManager = new NpcVehicleManager(this);
    this.vehicleMissions = new VehicleMissionSystem({
      map: this.map,
      project: v3Project ?? null,
      laneNetwork: this.laneNetwork,
      roadSurfaces: this.roadSurfaces,
      random: this.random,
      players: this.players,
      vehicles: this.vehicles,
      pedestrians: this.npcManager.pedestrians,
      recentScorePopups: this.recentScorePopups,
      recentHudNotices: this.recentHudNotices,
      /**
       * 指定座標の接地面標高を取得する。
       * @param x X座標
       * @param y Y座標
       * @param refZ 参照Z座標
       * @returns 接地面標高（m）
       */
      getGroundElevationAt: (x, y, refZ) => this.getGroundElevationAt(x, y, refZ),
      /**
       * 指定座標が建物・障害物等で遮蔽されているか判定する。
       * @param x X座標
       * @param y Y座標
       * @param radius 衝突半径
       * @param refZ 参照Z座標
       * @returns 遮蔽されていれば true
       */
      isPointBlocked: (x, y, radius, refZ) => this.isPointBlocked(x, y, radius, refZ),
      /**
       * 全プレイヤーの視界外か判定する（タクシーの乗車地点を歩行者のスポーン規則で選ぶため）。
       * @param x X座標
       * @param y Y座標
       * @returns 視界外なら true
       */
      isOutsideAllPlayersVisibility: (x, y) => this.isOutsideAllPlayersVisibility(x, y),
      /**
       * 指定プレイヤーへミッション報酬ポイントを付与する。
       * @param playerId プレイヤーID
       * @param points 付与ポイント
       * @returns ポイント加算処理の結果
       */
      addActionPoints: (playerId, points) => this.rules.addActionPoints(playerId, points),
      /**
       * 新規エンティティIDを発行する。
       * @param prefix ID接頭辞
       * @returns 発行されたID
       */
      nextEntityId: (prefix) => this.allocateEntityId(prefix),
      /**
       * ミッションの乗客・受取人の同期用の番号を発行する。
       * @returns 通りの歩行者と重ならない番号
       */
      nextPedestrianNumericId: () => pedNumericIdOf(this.npcManager.allocateSeq()),
      /**
       * NPCが乗り込んだ車両を通常のNPC乗車車両として登録する。
       * @param vehicle 対象車両
       * @param npcId 乗り込んだNPC ID
       */
      assignNpcDriver: (vehicle, npcId) => {
        vehicle.isNpc = true;
        vehicle.driverId = npcId;
        vehicle.aiDriver = createCivilianDriverAi();
      },
    });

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

    this.initTrainAtBorder();
    this.initPlacedVehicles();
    this.initParkedVehiclesInLots(v3Project, options.seed ?? DEFAULT_WORLD_SEED);
    this.tutorial = this.initTutorialSystem(v3Project);
  }

  /**
   * マップにチュートリアル設定が有効であれば進行システムを構築して返す
   * @param v3Project v3 マッププロジェクト
   * @returns 有効なら TutorialSystem、無効なら null
   */
  private initTutorialSystem(v3Project: MapProject | undefined): TutorialSystem | null {
    if (!v3Project?.tutorial?.enabled) return null;
    return this.createTutorialSystem(v3Project.tutorial);
  }

  /**
   * チュートリアル進行システムを構築する
   * @param tutorialConfig マップのチュートリアル設定
   * @returns TutorialSystem インスタンス
   */
  private createTutorialSystem(tutorialConfig: NonNullable<MapProject['tutorial']>): TutorialSystem {
    return new TutorialSystem(tutorialConfig, {
      /**
       * 指定座標の接地面標高を取得する
       * @param x X座標
       * @param y Y座標
       * @param refZ 参照Z座標
       * @returns 標高 [m]
       */
      getGroundElevationAt: (x, y, refZ) => this.getGroundElevationAt(x, y, refZ),
      /**
       * プレイヤーへポイントを加算する
       * @param playerId プレイヤーID
       * @param points 付与ポイント
       */
      addPoints: (playerId, points) => {
        this.rules.addActionPoints(playerId, points);
      },
      /**
       * フローティングスコア演出を追加する
       * @param ev スコアポップアップイベント
       */
      pushScorePopup: (ev) => {
        this.recentScorePopups.push(ev);
      },
      /**
       * 殴ってくるチュートリアル敵 NPC をスポーンする
       * @param spawn スポーン設定
       * @param targetPlayerId 攻撃対象プレイヤーID
       * @returns 生成した NPC ID 配列
       */
      spawnMeleeEnemyNpc: (spawn, targetPlayerId) => this.spawnTutorialMeleeNpcs(spawn, targetPlayerId),
      /**
       * 指定 NPC が生存中か判定する
       * @param npcId NPC ID
       * @returns 生存していれば true
       */
      isNpcAlive: (npcId) => this.npcManager.pedestrians.some((ped) => ped.id === npcId && ped.alive),
      /**
       * プレイヤーの現在スコアを返す
       * @param playerId プレイヤーID
       * @returns 現在スコア
       */
      getPlayerScore: (playerId) => this.players.get(playerId)?.score ?? 0,
      /**
       * 指定車両をワールドから消滅させる（再スポーン対象スロットからも外す）
       * @param vehicleId 車両 ID
       */
      despawnVehicle: (vehicleId) => {
        this.despawnTutorialVehicle(vehicleId);
      },
      /**
       * チュートリアル用に新しい車両をスポーンさせる
       * @param spawn 車両スポーン設定
       * @returns 生成した車両 ID
       */
      spawnVehicle: (spawn) => this.spawnTutorialVehicle(spawn),
      /**
       * 指定 NPC 群をワールドから除去する
       * @param npcIds 除去対象の NPC ID 一覧
       */
      removeNpcs: (npcIds) => {
        const idSet = new Set(npcIds);
        for (let i = this.npcManager.pedestrians.length - 1; i >= 0; i--) {
          if (idSet.has(this.npcManager.pedestrians[i].id)) {
            this.npcManager.pedestrians.splice(i, 1);
          }
        }
      },
      /**
       * プレイヤーをチュートリアルのリスタート位置へ復活させ、周辺アイテムも即時復活させる
       * @param player 対象プレイヤー
       * @param x 復活 X 座標
       * @param y 復活 Y 座標
       * @param angleRad 初期向き [rad]
       * @param resetWeapons 武器を素手へ戻すか
       */
      revivePlayerAt: (player, x, y, angleRad, resetWeapons) => {
        this.reviveTutorialPlayerAt(player, x, y, angleRad, resetWeapons);
      },
    });
  }

  /**
   * チュートリアルで降りた車両を消滅させ、配置スロットからの自動再スポーンも停止する
   * @param vehicleId 消滅させる車両 ID
   */
  private despawnTutorialVehicle(vehicleId: string): void {
    this.vehicles.delete(vehicleId);
    for (let i = this.placedVehicleSlots.length - 1; i >= 0; i--) {
      if (this.placedVehicleSlots[i].currentVehicleId === vehicleId) {
        this.placedVehicleSlots.splice(i, 1);
      }
    }
  }

  /**
   * チュートリアル用の新規車両を指定座標へスポーンする
   * @param spawn スポーン設定
   * @returns 生成した車両 ID
   */
  private spawnTutorialVehicle(spawn: TutorialVehicleSpawn): string {
    const category: VehicleCategory = spawn.category in VEHICLES ? (spawn.category as VehicleCategory) : 'taxi';
    const v = this.spawnVehicle(category, spawn.x, spawn.y, spawn.angleRad ?? 0, false, false);
    return v.id;
  }

  /**
   * チュートリアルで死亡したプレイヤーを 1 つ前のステップ手前へ復活させ、アイテムを即時復活させる
   * @param player 対象プレイヤー
   * @param x 復活 X 座標
   * @param y 復活 Y 座標
   * @param angleRad 初期向き [rad]
   * @param resetWeapons 武器を素手へ戻すか
   */
  private reviveTutorialPlayerAt(
    player: PlayerEntity,
    x: number,
    y: number,
    angleRad: number,
    resetWeapons: boolean,
  ): void {
    player.alive = true;
    player.hp = PLAYER_CONFIG.maxHp;
    player.respawnTimer = 0;
    player.stunTimer = 0;
    player.downed = false;
    player.vehicleId = null;
    player.boarding = null;
    player.x = x;
    player.y = y;
    player.z = this.getGroundElevationAt(x, y);
    player.vx = 0;
    player.vy = 0;
    player.vz = 0;
    player.angle = angleRad;
    if (resetWeapons) {
      player.weapons = [{ id: 'fist', ammo: Infinity }];
      player.activeWeaponIndex = 0;
    }
    for (const pk of this.pickups) {
      pk.respawnTimer = 0;
    }
    this.recentHudNotices.push({
      playerId: player.id,
      kind: 'pickup',
      text: '1つ前のステップからやり直します',
    });
  }

  /**
   * チュートリアル用の近接攻撃敵 NPC（殴ってくる NPC）をスポーンする
   * @param spawn スポーン設定
   * @param targetPlayerId 標的プレイヤー ID
   * @returns 生成した NPC ID 一覧
   */
  private spawnTutorialMeleeNpcs(spawn: TutorialEnemyNpcSpawn, targetPlayerId: string): string[] {
    const count = Math.max(1, spawn.count ?? 1);
    const hp = Math.max(10, spawn.hp ?? 40);
    const ids: string[] = [];
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) * 0.5) * 2.2;
      const sx = spawn.x;
      const sy = spawn.y + offset;
      const id = this.allocateEntityId('tutorial_npc');
      const ped = new NpcPedestrianActor({
        id,
        numericId: pedNumericIdOf(this.npcManager.allocateSeq()),
        role: 'hansya_member',
        x: sx,
        y: sy,
        z: this.getGroundElevationAt(sx, sy),
        angle: Math.PI,
        hp,
        maxHp: hp,
        alive: true,
        state: 'retaliate',
        weaponId: 'fist',
        targetId: targetPlayerId,
        targetX: sx,
        targetY: sy,
      });
      this.npcManager.pedestrians.push(ped);
      ids.push(id);
    }
    return ids;
  }

  /**
   * マップエディタ等で配置されたテスト・固定車両（map.vehicleSpawns）を初期スポーンさせる。
   */
  private initPlacedVehicles(): void {
    for (const vs of this.map.vehicleSpawns) {
      if (!vs.category) continue;
      const category = vs.category in VEHICLES ? (vs.category as VehicleCategory) : 'taxi';
      const slot: PlacedVehicleSlot = {
        category,
        x: vs.x,
        y: vs.y,
        z: Number.isFinite(vs.z) ? vs.z : undefined,
        angle: vs.angle,
        currentVehicleId: null,
      };
      this.placedVehicleSlots.push(slot);
      this.spawnPlacedVehicleForSlot(slot);
    }
  }

  /**
   * エディタ配置車両スロットへ車両をスポーンし、現在の車両IDを記録する。
   * @param slot 配置車両スロット
   */
  private spawnPlacedVehicleForSlot(slot: PlacedVehicleSlot): void {
    // 二輪バイク等の spawnWithNpcDriver 車両は NPC 運転者を乗せてスポーンする
    // それ以外のエディタ配置物はトラクタヘッドとセミトレーラを別々に設置できるよう単体スポーンする
    const v = VEHICLES[slot.category].spawnWithNpcDriver
      ? this.npcManager.spawnNpcVehicle(slot.category, slot.x, slot.y, slot.angle, undefined, false)
      : this.spawnVehicle(slot.category, slot.x, slot.y, slot.angle, false, false);
    if (slot.z !== undefined) {
      v.z = slot.z;
    }
    slot.currentVehicleId = v.id;
  }

  /**
   * デスポーン済みのエディタ配置車両を通常スポーン周期（0.6秒）に合わせて元の設置場所へ再スポーンする。
   * @param dt 経過時間（秒）
   */
  private updatePlacedVehicleRespawns(dt: number): void {
    this.placedVehicleSpawnTimer -= dt;
    if (this.placedVehicleSpawnTimer > 0) return;
    this.placedVehicleSpawnTimer = PLACED_VEHICLE_SPAWN_INTERVAL_SEC;

    for (const slot of this.placedVehicleSlots) {
      if (slot.currentVehicleId !== null && this.vehicles.has(slot.currentVehicleId)) continue;
      this.spawnPlacedVehicleForSlot(slot);
    }
  }

  /**
   * パーキングの各区画へ 0〜2 台の無人車両（NPC不在）をシード付きランダムで駐車配置する。
   * 同じワールドシードでは再現可能であり、他の乱数列（プレイヤー・交通）へ影響しない専用乱数を用いる。
   * @param project v3 マッププロジェクト（未指定・未ロード時は何もしない）
   * @param seed ワールド乱数シード
   */
  private initParkedVehiclesInLots(project: MapProject | null | undefined, seed: number): void {
    if (!project) return;
    const rng = new GameRandom(seed ^ PARKING_RANDOM_SALT);
    for (const lot of getProjectParkingLots(project)) {
      if (lot.stalls.length === 0) continue;
      const maxCount = Math.min(2, lot.stalls.length);
      const count = Math.floor(rng.next() * (maxCount + 1));

      const availableStalls = [...lot.stalls];
      for (let i = 0; i < count; i++) {
        const pickIdx = Math.floor(rng.next() * availableStalls.length);
        const [stall] = availableStalls.splice(pickIdx, 1);
        const [wx, wy] = parkingLocalToWorld(lot.x, lot.y, lot.facingRad, stall.localX, stall.localY);
        const category = PARKING_LOT_VEHICLE_CATEGORIES[Math.floor(rng.next() * PARKING_LOT_VEHICLE_CATEGORIES.length)];
        const v = this.spawnVehicle(category, wx, wy, lot.facingRad, false);
        v.driverId = null;
        v.isNpc = false;
        v.aiDriver = undefined;
        v.vx = 0;
        v.vy = 0;
        v.omega = 0;
      }
    }
  }

  /**
   * ワールド上で稼働中の軌道車両（列車）インスタンスを取得する。
   * @returns 軌道車両インスタンス（未配置の場合は null）
   */
  getRailVehicle(): RailVehicle | null {
    return this.railVehicle;
  }

  /**
   * ワールド上で稼働中の全軌道車両（列車）インスタンスを取得する。
   * @returns 軌道車両配列
   */
  getRailVehicles(): RailVehicle[] {
    return this.railVehicles;
  }

  /**
   * 全鉄道路線について、進入禁止エリア外（セーフエリア外）の端末を優先して列車を初期化する
   */
  private initTrainAtBorder(): void {
    this.railVehicles = [];
    this.railVehicle = null;
    const tracks: RailTrack[] =
      this.map.railTracks && this.map.railTracks.length > 0
        ? this.map.railTracks
        : this.map.trainLoopWaypoints.length >= 2
          ? [{ id: 'loop_main', points: this.map.trainLoopWaypoints, closed: this.map.trainLoopWaypoints.length >= 4 }]
          : [];

    for (const track of tracks) {
      if (track.points.length < 2) continue;
      const spawn = resolveRailSpawn(track, this.map.playableBounds);
      const startPt = track.points[spawn.startIndex];
      const nextPt = track.points[spawn.nextWaypointIndex];
      const angle = Math.atan2(nextPt.y - startPt.y, nextPt.x - startPt.x);
      const rail = this.spawnVehicle('train', startPt.x, startPt.y, angle) as RailVehicle;
      rail.active = true;
      rail.trackId = track.id;
      rail.waypointIndex = spawn.nextWaypointIndex;
      rail.direction = spawn.direction;
      rail.elevationZ = startPt.z;
      this.railVehicles.push(rail);
      if (!this.railVehicle) this.railVehicle = rail;
    }
  }

  /**
   * 数値連番ID割り当て。
   * エンティティ同期用のユニークな数値連番を発行して返す。
   * バイナリスナップショット等で文字列IDの代わりに軽量な数値識別子を用いるため。
   * @returns 新しい数値連番
   */
  allocateNumericSeq(): number {
    return this.nextEntitySeq++;
  }

  /**
   * 文字列エンティティID割り当て。
   * 指定プレフィックスと連番を組み合わせた一意なエンティティIDを発行する。
   * 動的生成される車両・弾丸・NPC等の識別子衝突を防ぐため。
   * @param prefix IDのプレフィックス文字列
   * @returns 生成された一意なID文字列
   */
  allocateEntityId(prefix: string): string {
    return `${prefix}_${this.nextEntitySeq++}`;
  }

  /**
   * プレイヤー追加。
   * 安全なスポーン地点と重複しないカラーを選択してプレイヤーアクターを生成・登録する。
   * 試合開始時や途中参加時にプレイヤーをワールドおよびルール管理へ組み込むため。
   * @param id プレイヤーID
   * @param name 表示名
   * @param isBot BOTプレイヤーの場合は true
   * @param colorIndex 希望するカラーインデックス（省略時は自動選択）
   * @returns 生成されたプレイヤーエンティティ
   */
  addPlayer(id: string, name: string, isBot: boolean, colorIndex?: number): PlayerEntity {
    const idx = this.players.size;
    const useTutorialStart = Boolean(this.tutorial?.isEnabled() && !isBot && idx === 0);
    const sp = useTutorialStart
      ? { x: this.tutorial!.config.startX, y: this.tutorial!.config.startY }
      : this.mapQuery.selectSafeSpawnPoint();
    const paletteSize = PLAYER_COLORS.length;
    const usedColors = new Set(Array.from(this.players.values(), (pl) => pl.colorIndex % paletteSize));
    let resolvedColor = (((colorIndex ?? idx) % paletteSize) + paletteSize) % paletteSize;
    if (usedColors.has(resolvedColor)) {
      // 全色使用済みなら空きが見つからず、希望色のまま重複を許す
      for (let c = 0; c < paletteSize; c++) {
        if (!usedColors.has(c)) {
          resolvedColor = c;
          break;
        }
      }
    }
    const p = new PlayerActor({
      id,
      name,
      isBot,
      colorIndex: resolvedColor,
      x: sp.x,
      y: sp.y,
      z: this.getGroundElevationAt(sp.x, sp.y),
      angle: useTutorialStart ? (this.tutorial?.config.startAngleRad ?? 0) : 0,
    });
    p.isTagTarget = this.rules.config.mode === 'tag' && idx === 0;
    this.players.set(id, p);
    this.rules.combatants.push(p);
    return p;
  }

  /**
   * プレイヤー削除処理。
   * 指定IDのプレイヤーをワールドのプレイヤーマップと戦闘員リストから削除し、乗車中の車両があれば解放する。
   * ゲストの途中退出時にプレイヤー一覧から即座に除外するため。
   * @param id 削除するプレイヤーID
   * @returns 削除されたプレイヤーエンティティ（未存在時は undefined）
   */
  removePlayer(id: string): PlayerEntity | undefined {
    const p = this.players.get(id);
    if (!p) return undefined;
    if (p.vehicleId) {
      const veh = this.vehicles.get(p.vehicleId);
      if (veh && veh.driverId === id) {
        veh.driverId = null;
      }
      p.vehicleId = null;
    }
    this.players.delete(id);
    const cIdx = this.rules.combatants.findIndex((c) => c.id === id);
    if (cIdx >= 0) {
      this.rules.combatants.splice(cIdx, 1);
    }
    return p;
  }

  /**
   * 車両スポーン処理。
   * 指定カテゴリ・座標・向きの車両エンティティを生成し、ワールドの車両マップへ登録する。
   * 初期配置・NPC交通生成・警察車両出動の車両生成を統一するため。
   * 牽引車カテゴリかつ spawnWithTrailer が true の場合はセミトレーラもセットで連結スポーンする。
   * @param category 車両カテゴリ
   * @param x スポーンX座標
   * @param y スポーンY座標
   * @param angle 初期向き（ラジアン）
   * @param isPoliceNpc 警察NPC車両の場合は true
   * @param spawnWithTrailer 牽引車スポーン時にトレーラをセット生成する場合は true（既定: true）
   * @returns 生成された車両エンティティ
   */
  spawnVehicle(
    category: VehicleCategory,
    x: number,
    y: number,
    angle: number,
    isPoliceNpc = false,
    spawnWithTrailer = true,
  ): VehicleActor {
    const seq = this.nextEntitySeq++;
    const id = `veh_${seq}`;
    const z = this.getGroundElevationAt(x, y);
    const v = this.vehiclePool.acquire(category, id, 1000 + seq, x, y, angle, z);
    v.isPoliceNpc = isPoliceNpc;
    if (v.spec.spawnWithNpcDriver) {
      v.isNpc = true;
      v.driverId = `npc_${v.id}`;
      seatNpcDriver(v, createOccupant(v, this.npcManager.allocateSeq(), 'driver', 'civilian'));
    }
    this.vehicles.set(id, v);
    const trailerSpec = spawnWithTrailer ? v.spec.trailer : undefined;
    if (trailerSpec) {
      const pose = computeInitialTrailerPose(v, trailerSpec.category);
      if (pose) {
        const trailer = this.spawnVehicle(trailerSpec.category, pose.x, pose.y, pose.angle, isPoliceNpc, false);
        attachTrailerPair(v, trailer);
      }
    }
    return v;
  }

  /**
   * 車両デスポーン処理。
   * ワールドの車両マップから対象車両を削除し、リソースプールへ返却する。
   * @param id デスポーンする車両ID
   */
  despawnVehicle(id: string): void {
    const v = this.vehicles.get(id);
    if (!v) return;
    this.unlinkTrailerConnections(v);
    this.vehicles.delete(id);
    if (this.railVehicle === v) {
      this.railVehicle = this.railVehicles.find((r) => r !== v) ?? null;
    }
    const rIdx = this.railVehicles.indexOf(v as RailVehicle);
    if (rIdx >= 0) this.railVehicles.splice(rIdx, 1);
    this.vehiclePool.release(v);
  }

  /**
   * デスポーンする車両に紐づくトラクタ・セミトレーラ間の連結状態を解除する。
   * @param v デスポーン対象車両
   */
  private unlinkTrailerConnections(v: VehicleActor): void {
    if (v.attachedTrailerId) {
      detachTrailerPair(v, this.vehicles.get(v.attachedTrailerId));
    }
    if (!v.towingTractorId) return;
    const tractor = this.vehicles.get(v.towingTractorId);
    if (tractor) detachTrailerPair(tractor, v);
    else v.towingTractorId = null;
  }

  /**
   * プレイヤー入力適用。
   * 指定プレイヤーの最新入力状態を保持し、次回のシミュレーションティックで使用する。
   * ネットワーク受信やローカル入力をワールド更新ループと疎結合にするため。
   * @param playerId 対象プレイヤーID
   * @param input 最新の入力状態
   */
  applyInput(playerId: string, input: PlayerInputState): void {
    if (this.players.get(playerId)?.loading) return;
    this.latestInputs.set(playerId, input);
  }

  /**
   * ティック単位イベント配列のクリア。
   * 1ティックごとに消費されるエフェクト・通知・ログ配列の長さを0にリセットする。
   * step() の初期化処理を切り出して可読性と認知的複雑度を改善するため実装している。
   */
  clearTickEvents(): void {
    this.recentExplosions.length = 0;
    this.recentMolotovImpacts.length = 0;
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
    this.vehicleMissions.clearTickEvents();
  }

  /**
   * 感電フラグのティック開始時リセット。
   * 全プレイヤーおよび歩行者の isShockedThisTick を false に戻す。
   * 感電継続判定を正確に行う前処理として step() から分離している。
   */
  private resetShockedFlags(): void {
    for (const p of this.players.values()) {
      p.isShockedThisTick = false;
    }
    for (const ped of this.npcManager.pedestrians) {
      ped.isShockedThisTick = false;
    }
  }

  /**
   * 感電蓄積値のリセット処理。
   * 今ティックで感電しなかったエンティティの shockProgress を 0 に戻す。
   * step() の後処理を切り出して認知的複雑度を抑えるため実装している。
   */
  private clearExpiredShockProgress(): void {
    for (const p of this.players.values()) {
      if (!p.isShockedThisTick) p.shockProgress = 0;
    }
    for (const ped of this.npcManager.pedestrians) {
      if (!ped.isShockedThisTick) ped.shockProgress = 0;
    }
  }

  /**
   * プレイヤー・車両およびバイオーム進入更新。
   * BOT入力計算、全プレイヤー更新、車両更新、バイオーム遷移通知を実行する。
   * step() 内のループ群を整理し複雑度を低減するため切り出している。
   * @param dt 経過時間（秒）
   */
  /**
   * プレイヤーのバイオーム進入判定更新。
   * 生存中プレイヤーの現在バイオームが前回から変化した場合にHUD通知イベントを発行する。
   * updatePlayersAndVehicles の複雑度を下げるため分離している。
   */
  private updatePlayerBiomes(): void {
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
  }

  /**
   * 車両の現在速度を乗車中のドライバーへ同期する。
   * スナップショットやリプレイ上で車両乗車中の速度が徒歩速度のまま残るのを防ぐため。
   * @param v 対象車両
   */
  private syncVehicleDriverVelocity(v: VehicleActor): void {
    if (!v.driverId) return;
    const driver = this.players.get(v.driverId);
    if (driver?.vehicleId !== v.id) return;
    driver.vx = v.vx;
    driver.vy = v.vy;
  }

  /**
   * プレイヤー・車両一括更新。
   * BOT入力の算出、全プレイヤーの行動更新、全車両の物理更新と残骸削除、バイオーム通知更新を実行する。
   * step() 内のプレイヤー・車両更新フェーズを切り出して可読性を保つため。
   * @param dt 経過時間（秒）
   */
  private updatePlayersAndVehicles(dt: number): void {
    this.botAi.beginTick();
    for (const p of this.players.values()) {
      if (p.isBot && p.alive) {
        this.latestInputs.set(p.id, this.botAi.computeBotInput(p, dt));
      }
    }

    for (const p of this.players.values()) {
      this.updatePlayer(p, dt);
    }

    for (const v of this.vehicles.values()) {
      this.vehiclePhysics.updateVehicle(v, dt);
      this.syncVehicleDriverVelocity(v);
      if (this.shouldDespawnExplodedVehicle(v)) {
        this.despawnVehicle(v.id);
      }
    }

    this.updatePlacedVehicleRespawns(dt);
    this.kickboardParking.step(dt);
    this.updatePlayerBiomes();
  }

  /**
   * 爆発済み黒焦げ車両のデスポーン判定。
   * 一定時間(wreckTimer <= 0)経過後、他の車両と同じデスポーン条件（全生存プレイヤーからDESPAWN_DISTANCE超、またはプレイヤー不在）を満たしたときのみ削除する。
   * @param v 判定対象の車両エンティティ
   * @returns デスポーンすべき場合は true
   */
  private shouldDespawnExplodedVehicle(v: VehicleActor): boolean {
    if (!v.exploded || v.wreckTimer > 0) return false;
    return distanceToPopulationAnchor(this, v.x, v.y) > DESPAWN_DISTANCE;
  }

  /**
   * ワールドシミュレーション1ティック更新。
   * 各種イベントのリセット後、プレイヤー・車両・NPC・戦闘・衝突解決・ルール進行を順次更新する。
   * 固定タイムステップでワールド全体の状態を整合性を保って進めるため。
   * @param dt 経過時間（秒）
   */
  step(dt: number): void {
    if (this.rules.isFinished()) return;
    this.elapsedSec += dt;
    this.clearTickEvents();
    this.resetShockedFlags();

    this.updatePlayersAndVehicles(dt);

    this.vehiclePhysics.resolveVehicleCollisions();
    this.npcManager.step(dt);
    if (!this.tutorial?.isEnabled()) {
      this.vehicleMissions.step(dt);
    }
    this.npcManager.updatePoliceAndMilitary(dt);
    this.combat.updateGuards(dt);
    this.resolveActorCollisions();
    this.combat.updateHazards(dt);
    this.combat.updateFireZones(dt);
    this.combat.updateProjectiles(dt);
    this.combat.updatePickups(dt);
    this.vehiclePhysics.updateTrain(dt);
    this.combat.updatePlayerCorpses(dt);

    this.clearExpiredShockProgress();

    this.combat.updateBurningEntities(dt);

    if (this.tutorial?.isEnabled()) {
      const localHuman = Array.from(this.players.values()).find((p) => !p.isBot);
      this.tutorial.step(dt, localHuman);
    }

    this.rules.tick(dt);
  }

  /**
   * 帯電接触ダメージ判定。
   * ElectroFingers 効果中のプレイヤーが近接する他プレイヤーへ感電ダメージ・スタンを与える。
   * updatePlayer の状態異常処理を分離するため切り出している。
   * @param p 帯電中のプレイヤー
   */
  private applyElectroFingersContact(p: PlayerEntity): void {
    if (p.electroTimer <= 0 || p.electroCooldown > 0 || p.vehicleId !== null) return;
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

  /**
   * 手配度★1自然減衰タイマー更新。
   * 警察から視認されていない場合に冷却タイマーを進め、閾値到達で手配度を解除する。
   * updatePlayer の状態更新を分割して複雑度を抑えるため切り出している。
   * @param p 対象プレイヤー
   * @param dt 経過時間（秒）
   */
  private updateWantedCooldown(p: PlayerEntity, dt: number): void {
    if (p.wantedLevel !== 1) return;
    const spec = WANTED_LEVELS[0];
    const isSpotted = this.npcManager.policeSpottingPlayer.get(p.id) ?? false;
    if (isSpotted) {
      p.wantedCooldownTimer = 0;
      return;
    }
    p.wantedCooldownTimer += dt;
    if (p.wantedCooldownTimer >= spec.cooldownSec) {
      this.clearWantedLevel(p.id);
    }
  }

  /**
   * 武器スロット切替入力処理。
   * X/Z による前後切替および歩行時の 1/2/3 ダイレクト切替をエッジ検出で処理する。
   * ネストした三項演算子を避け入力処理を明確化するため切り出している。
   * @param p 対象プレイヤー
   * @param input プレイヤー入力状態
   */
  private processWeaponSwitchInput(p: PlayerEntity, input: PlayerInputState): void {
    const nextPressed = (input.actions & InputAction.NEXT_WEAPON) !== 0;
    const prevPressed = (input.actions & InputAction.PREV_WEAPON) !== 0;
    if (nextPressed && !p.lastNextWeaponPressed) {
      p.switchWeapon(1);
    }
    if (prevPressed && !p.lastPrevWeaponPressed) {
      p.switchWeapon(-1);
    }
    p.lastNextWeaponPressed = nextPressed;
    p.lastPrevWeaponPressed = prevPressed;

    // 数字キー 1〜0 の武器スロットは押した瞬間だけ選ぶ（乗車中はラジオ選局に使うため選ばない）
    const slot = input.weaponSlot ?? 0;
    if (!p.vehicleId && slot > 0 && slot !== p.lastWeaponSlot) {
      p.selectWeaponSlot(slot - 1);
    }
    p.lastWeaponSlot = slot;
  }

  /**
   * 塗装・修理ショップ利用判定。
   * 緊急車両以外の車両でショップ範囲内に進入し、資金が十分な場合に修理と手配度解除を行う。
   * 運転更新処理のネストを浅く保つため切り出している。
   * @param p 運転中のプレイヤー
   * @param v 運転中の車両
   */
  private tryUsePaintShop(p: PlayerEntity, v: VehicleActor): void {
    const isEmergency = ['police', 'ambulance', 'firetruck', 'swat'].includes(v.category);
    if (isEmergency || p.score < 1000) return;

    for (const shop of this.map.paintShops) {
      if (Math.hypot(v.x - shop.x, v.y - shop.y) < 4.5 && (p.wantedLevel > 0 || v.hp < v.maxHp)) {
        p.score -= 1000;
        v.hp = v.maxHp;
        v.burnTimer = 0;
        v.isSmoking = false;
        v.isBurning = false;
        this.clearWantedLevel(p.id);
        return;
      }
    }
  }

  /**
   * 乗車中プレイヤーの運転・状態同期処理。
   * 車両が消滅・奪取された場合の降車復旧と、運転時の座標同期・救急回復・塗装ショップ判定を行う。
   * updatePlayer の乗車ブランチを分離するため切り出している。
   * @param p 対象プレイヤー
   * @param input プレイヤー入力状態
   * @param dt 経過時間（秒）
   * @returns 乗車状態が継続し以降の徒歩処理をスキップする場合は true
   */
  private processVehicleDriving(p: PlayerEntity, input: PlayerInputState, dt: number): boolean {
    if (!p.vehicleId) return false;
    const v = this.vehicles.get(p.vehicleId);
    if (!v || v.exploded) {
      p.vehicleId = null;
      p.pendingExit = false;
      return false;
    }
    if (v.driverId !== p.id) {
      // 他のドライバーに運転権が移った場合は車内に取り残されないよう安全に降車させる
      this.vehiclePhysics.placePlayerOutsideVehicle(p, v);
      p.vehicleId = null;
      p.pendingExit = false;
      return false;
    }

    this.vehiclePhysics.driveVehicle(p, v, input, dt);
    const eastLimit = this.tutorial?.isEnabled() && !p.isBot ? this.tutorial.getEastBarrierX() : null;
    if (eastLimit !== null && v.x > eastLimit) {
      v.x = eastLimit;
      if (v.vx > 0) v.vx = 0;
    }
    // 乗車中の自機は車両と同じ位置・高さに置く（高さを合わせないと、坂を上った車内で自機が地面に埋まり、
    // X-Ray シルエットや See-Through の遮蔽判定が地面に反応する）
    p.x = v.x;
    p.y = v.y;
    p.z = v.z;
    p.vx = v.vx;
    p.vy = v.vy;
    p.angle = v.angle;

    if (v.category === 'ambulance') {
      p.hp = Math.min(PLAYER_CONFIG.maxHp, p.hp + 5 * dt);
    }
    this.tryUsePaintShop(p, v);
    return true;
  }

  /**
   * タンク操作時の速度ベクトル更新。
   * 旋回入力と前後入力から接地・空中それぞれの速度ベクトルを計算する。
   * ネストした条件式を排除し移動ロジックを分離するため切り出している。
   * @param p 対象プレイヤー
   * @param input プレイヤー入力状態
   * @param baseSpeed 基本移動速度
   * @param isGrounded 接地中かどうか
   * @param dt 経過時間（秒）
   */
  private applyTankMovement(
    p: PlayerEntity,
    input: PlayerInputState,
    baseSpeed: number,
    isGrounded: boolean,
    dt: number,
  ): void {
    p.angle += input.moveX * 4.2 * dt;
    const forwardInput = -input.moveY; // ArrowUp (-1) -> +1
    // 接地中、または空中でも前後入力がある場合は入力どおりの速度。空中で入力が無ければ現在の水平速さを保って向きだけ変える
    const keepAirSpeed = !isGrounded && forwardInput === 0;
    const speed = keepAirSpeed ? Math.hypot(p.vx, p.vy) : forwardInput * baseSpeed;
    this.setHeadingVelocity(p, speed);
  }

  /**
   * 向いている方向へ指定の速さの水平速度を設定する。
   * 速さ 0 は向きに依らず静止として確定し、三角関数との演算を通さない
   * （0 による除算などで非有限の速度が生じ、衝突判定へ流れ込むのを防ぐ）。
   * @param p 対象プレイヤー
   * @param speed 向き方向の速さ（負なら後退）
   */
  private setHeadingVelocity(p: PlayerEntity, speed: number): void {
    if (speed === 0) {
      p.vx = 0;
      p.vy = 0;
      return;
    }
    p.vx = Math.cos(p.angle) * speed;
    p.vy = Math.sin(p.angle) * speed;
  }

  /**
   * 攻撃および投擲チャージ入力処理。
   * 投擲武器の溜め・発射と通常武器のトリガー判定を行う。
   * updatePlayer の戦闘入力を分離して可読性を保つため切り出している。
   * @param p 対象プレイヤー
   * @param input プレイヤー入力状態
   * @param dt 経過時間（秒）
   */
  private processWeaponFireInput(p: PlayerEntity, input: PlayerInputState, dt: number): void {
    const slot = p.weapons[p.activeWeaponIndex] ?? p.weapons[0];
    const spec = WEAPONS[slot.id];
    const firePressed = (input.actions & InputAction.FIRE) !== 0;

    if (spec.isThrowable) {
      if (firePressed && p.fireCooldown <= 0 && slot.ammo > 0) {
        p.throwChargeSec = Math.min(1.5, p.throwChargeSec + dt);
      } else if (!firePressed && p.throwChargeSec > 0) {
        this.combat.fireWeapon(p, p.throwChargeSec);
        p.throwChargeSec = 0;
      }
      return;
    }

    if (firePressed && p.fireCooldown <= 0) {
      this.combat.fireWeapon(p, 0);
    }
  }

  /**
   * 車両乗降エッジ入力処理。
   * ENTER_EXIT キーの立ち上がりを検出し、乗車中なら降車、徒歩なら最寄り車両への乗車を試みる。
   * updatePlayer の乗降分岐を切り出して認知的複雑度を下げるため実装している。
   * @param p 対象プレイヤー
   * @param input プレイヤー入力状態
   */
  private processVehicleEnterExitInput(p: PlayerEntity, input: PlayerInputState): void {
    const enterPressed = (input.actions & InputAction.ENTER_EXIT) !== 0;
    if (enterPressed && !p.lastEnterExitPressed) {
      this.vehiclePhysics.beginEnterOrExit(p);
    }
    p.lastEnterExitPressed = enterPressed;
  }

  /**
   * 乗り降りの動作中のプレイヤー更新（player_controls.md §5.5）。
   * 動作中は移動・射撃の操作を受け付けない。車から離れて立ち直る段階だけは、移動操作で切り上げられる。
   * @param p 対象プレイヤー
   * @param dt 経過時間（秒）
   * @returns 動作中のため以降の通常更新を行わない場合は true
   */
  private processBoarding(p: PlayerEntity, dt: number): boolean {
    if (!p.boarding) return false;
    const input = this.latestInputs.get(p.id) ?? IDLE_INPUT;
    if (p.boarding.phase === 'settle' && Math.hypot(input.moveX, input.moveY) > 0.1) {
      p.boarding = null;
      return false;
    }
    p.lastEnterExitPressed = (input.actions & InputAction.ENTER_EXIT) !== 0;
    if (!this.vehiclePhysics.stepPlayerBoarding(p, dt)) return false;
    this.updateWantedCooldown(p, dt);
    // 扉を開けきるまでは運転者のまま、操作なしで惰性走行する
    this.processVehicleDriving(p, IDLE_INPUT, dt);
    return true;
  }

  /**
   * ダイレクト徒歩移動・滑らかな180度旋回適用。
   * 目標角との差分に応じて角速度上限付きでプレイヤーの向きを回転させる。
   * processFootMovementの認知的複雑度を10以下に抑えるため切り出している。
   * @param p 対象プレイヤー
   * @param input プレイヤー入力状態
   * @param baseSpeed 移動速度
   * @param dt 経過時間（秒）
   */
  private applyDirectFootMovement(p: PlayerEntity, input: PlayerInputState, baseSpeed: number, dt: number): void {
    p.vx = input.moveX * baseSpeed;
    p.vy = input.moveY * baseSpeed;
    // カジュアル操作のマウス照準は旋回なしで即座に向く（shadow_sfx_and_casual_controls_spec §3.2）
    if ((input.actions & InputAction.MOUSE_AIM) !== 0) {
      p.angle = input.aimAngle;
      return;
    }
    const diff = Math.atan2(Math.sin(input.aimAngle - p.angle), Math.cos(input.aimAngle - p.angle));
    const maxTurn = Math.PI * 4.0 * dt;
    p.angle = Math.abs(diff) <= maxTurn ? input.aimAngle : p.angle + Math.sign(diff) * maxTurn;
  }

  /**
   * 操作の種類（後進のボタン・タンク・ダイレクト）に応じて、徒歩の速度と向きを決める。
   * @param p 対象プレイヤー
   * @param input プレイヤー入力状態
   * @param baseSpeed 前進の速度
   * @param isGrounded 接地中かどうか
   * @param dt 経過時間（秒）
   */
  private applyFootMovement(
    p: PlayerEntity,
    input: PlayerInputState,
    baseSpeed: number,
    isGrounded: boolean,
    dt: number,
  ): void {
    if ((input.actions & InputAction.BACK_PEDAL) !== 0) {
      this.applyFootBackPedal(p, input, baseSpeed, isGrounded, dt);
    } else if ((input.actions & InputAction.TANK_MODE) !== 0) {
      this.applyTankMovement(p, input, baseSpeed, isGrounded, dt);
    } else {
      this.applyDirectFootMovement(p, input, baseSpeed, dt);
    }
  }

  /**
   * 後進のボタンを押している間の徒歩移動。
   * 移動の操作があればその方向へ、無ければ向いている方向の反対へ、前進より遅く下がる（向きは入力の照準に従う）。
   * @param p 対象プレイヤー
   * @param input プレイヤー入力状態
   * @param baseSpeed 前進の速度
   * @param isGrounded 接地中かどうか
   * @param dt 経過時間（秒）
   */
  private applyFootBackPedal(
    p: PlayerEntity,
    input: PlayerInputState,
    baseSpeed: number,
    isGrounded: boolean,
    dt: number,
  ): void {
    if ((input.actions & InputAction.TANK_MODE) !== 0) {
      this.applyTankMovement(p, { ...input, moveY: 1 }, baseSpeed, isGrounded, dt);
      return;
    }
    const backSpeed = baseSpeed * FOOT_BACK_SPEED_RATIO;
    this.applyDirectFootMovement(p, input, backSpeed, dt);
    if (input.moveX === 0 && input.moveY === 0) this.setHeadingVelocity(p, -backSpeed);
  }

  /**
   * 徒歩移動およびジャンプ入力処理。
   * カメラパン制御・タンク/ダイレクト移動速度設定・ジャンプ開始・水平移動適用を行う。
   * updatePlayer の徒歩物理処理を集約して複雑度を抑制するため切り出している。
   * @param p 対象プレイヤー
   * @param input プレイヤー入力状態
   * @param dt 経過時間（秒）
   */
  private processFootMovement(p: PlayerEntity, input: PlayerInputState, dt: number): void {
    const isCameraPan = (input.actions & InputAction.CAMERA_PAN) !== 0;
    const startGroundZ = this.getGroundElevationAt(p.x, p.y, p.z);
    const isGrounded = p.z <= startGroundZ + 0.05 && p.vz <= 0;

    if (!isCameraPan) {
      const baseSpeed =
        (input.actions & InputAction.SPRINT) !== 0 ? PLAYER_CONFIG.sprintSpeed : PLAYER_CONFIG.walkSpeed;
      this.applyFootMovement(p, input, baseSpeed, isGrounded, dt);
    } else if (isGrounded) {
      p.vx = 0;
      p.vy = 0;
    }

    const jumpPressed = (input.actions & InputAction.JUMP_HANDBRAKE) !== 0;
    if (jumpPressed && !p.lastJumpPressed && isGrounded) {
      p.jump();
    }
    p.lastJumpPressed = jumpPressed;

    this.moveActorOnFoot(p, p.vx * dt, p.vy * dt);
    this.clampActorToPlayableBounds(p);
  }

  /**
   * プレイヤー位置がプレイ可能境界外・立入禁止の範囲へ出ないようクランプする
   * @param actor 対象プレイヤー
   */
  private clampActorToPlayableBounds(actor: CharacterActor): void {
    const push = this.map.barriers?.pushOut(actor.x, actor.y, actor.radius);
    if (push) [actor.x, actor.y] = [push.x, push.y];
    const eastLimit = this.tutorial?.isEnabled() ? this.tutorial.getEastBarrierX() : null;
    if (eastLimit !== null && actor instanceof PlayerActor && !actor.isBot && actor.x > eastLimit) {
      actor.x = eastLimit;
    }
    const pb = this.map.playableBounds;
    if (!pb?.hasBorder) return;
    actor.x = Math.max(pb.minX + actor.radius, Math.min(pb.maxX - actor.radius, actor.x));
    actor.y = Math.max(pb.minY + actor.radius, Math.min(pb.maxY - actor.radius, actor.y));
  }

  /**
   * 吹っ飛び中の死亡プレイヤー位置・角度を最新の死体レコードへ反映する。
   * 空中吹っ飛び後に着地した位置へリスポーン後の死体を一致させるため。
   * @param p 対象プレイヤー
   */
  private syncLatestPlayerCorpseTransform(p: PlayerEntity): void {
    for (let i = this.playerCorpses.length - 1; i >= 0; i--) {
      const corpse = this.playerCorpses[i];
      if (corpse.playerId === p.id) {
        corpse.x = p.x;
        corpse.y = p.y;
        corpse.z = p.z;
        corpse.angle = p.angle;
        return;
      }
    }
  }

  /**
   * キャラクターアクターの空中放物線物理を1ステップ進める共通ヘルパー。
   * jscpd 重複回避のため updateDeadPlayer と updatePendingExplosionPlayer で共用する。
   * @param actor 対象キャラクターアクター
   * @param dt 経過時間（秒）
   * @returns 空中で移動または落下処理が進行した場合は true
   */
  private stepActorAirborneCorpse(actor: CharacterActor, dt: number): boolean {
    return actor.stepAirborneCorpsePhysics(
      dt,
      (x, y) => this.getGroundElevationAt(x, y, actor.z),
      (x, y, r) => this.getVehicleTopAtPoint(x, y, r),
      (dx, dy) => {
        this.moveActorOnFoot(actor, dx, dy);
      },
    );
  }

  /**
   * 死亡中プレイヤーのリスポーン待機および空中吹っ飛び物理更新。
   * updatePlayer の認知的複雑度を10以下に抑えるため分離している。
   * @param p 死亡中のプレイヤーエンティティ
   * @param dt 経過時間（秒）
   */
  private updateDeadPlayer(p: PlayerEntity, dt: number): void {
    // 逮捕で引きずり出されている間は、その動作の位置に従う
    const dragged = p.boarding !== null && this.vehiclePhysics.stepPlayerBoarding(p, dt);
    if (!dragged && this.stepActorAirborneCorpse(p, dt)) {
      this.syncLatestPlayerCorpseTransform(p);
    }
    p.respawnTimer -= dt;
    if (p.respawnTimer <= 0) {
      if (this.tutorial?.isEnabled() && !p.isBot) {
        this.tutorial.restartFromPreviousStep(p);
      } else {
        this.combat.respawnPlayer(p);
      }
    }
  }

  /**
   * 爆心吹っ飛び中プレイヤーの空中物理更新および着地時即死確定処理。
   * updatePlayer の認知的複雑度を10以下に抑えるため分離している。
   * @param p 吹っ飛び中のプレイヤーエンティティ
   * @param dt 経過時間（秒）
   */
  private updatePendingExplosionPlayer(p: PlayerEntity, dt: number): void {
    this.stepActorAirborneCorpse(p, dt);
    const groundZ = this.getGroundElevationAt(p.x, p.y, p.z);
    const roofZ = this.getVehicleTopAtPoint(p.x, p.y, Math.max(0.1, p.radius - 0.05));
    const landedOnSupport = p.vz === 0 && (p.z <= groundZ + 0.01 || (roofZ !== null && p.z <= roofZ + 0.05));
    const isSubmerged = p.isWaterSubmerged(groundZ, this.getTileAtWorld(p.x, p.y) === TileType.WATER);
    if (landedOnSupport || isSubmerged) {
      this.combat.finalizePendingExplosionKill(p);
    }
  }

  /**
   * 気絶中のプレイヤーをその場に止め、気絶の残り時間を進める。
   * @param p 対象プレイヤーエンティティ
   * @param dt 経過時間（秒）
   */
  private updateStunnedPlayer(p: PlayerEntity, dt: number): void {
    p.stunTimer = Math.max(0, p.stunTimer - dt);
    p.vx = 0;
    p.vy = 0;
    if (p.stunTimer === 0) {
      p.stunCooldown = 1.5;
    }
  }

  /**
   * 個別プレイヤー更新。
   * リスポーン待機、各種タイマー減算、スタン処理、入力に基づく移動・乗降・射撃・水没判定を実行する。
   * プレイヤーごとの1ティック分の状態遷移を完結させるため。
   * @param p 対象プレイヤーエンティティ
   * @param dt 経過時間（秒）
   */
  private updatePlayer(p: PlayerEntity, dt: number): void {
    if (!p.alive) {
      this.updateDeadPlayer(p, dt);
      return;
    }
    if (p.pendingExplosionKill) {
      this.updatePendingExplosionPlayer(p, dt);
      return;
    }

    p.tickTimers(dt);
    this.applyElectroFingersContact(p);

    if (this.processBoarding(p, dt)) return;

    if (p.stunTimer > 0) {
      this.updateStunnedPlayer(p, dt);
      return;
    }

    this.updateWantedCooldown(p, dt);

    const input = this.latestInputs.get(p.id);
    if (!input) return;

    this.processWeaponSwitchInput(p, input);
    this.processVehicleEnterExitInput(p, input);
    // 徒歩から乗る動作を始めた
    if (p.boarding && !p.vehicleId) return;

    if (this.processVehicleDriving(p, input, dt)) {
      return;
    }

    this.processFootMovement(p, input, dt);

    // Z軸放物線運動＆地形高度追従
    const groundZ = p.updateZPhysics(
      dt,
      (x, y) => this.getGroundElevationAt(x, y, p.z),
      (x, y, r) => this.getVehicleTopAtPoint(x, y, r),
    );

    if (p.isWaterSubmerged(groundZ, this.getTileAtWorld(p.x, p.y) === TileType.WATER)) {
      this.damagePlayer(p.id, 999, null, KillCause.SUICIDE_OR_COP, 'water');
      return;
    }

    this.processWeaponFireInput(p, input, dt);
  }

  /**
   * 徒歩アクター水平移動。
   * 徒歩アクター（プレイヤー・NPC共通）の水平移動を壁・段差・車両衝突判定付きで実行する。
   * 移動と障害物・車両押し戻しの連携を共通インターフェースで提供するため。
   * @param actor 移動対象のキャラクターアクター
   * @param dx X軸方向の移動量
   * @param dy Y軸方向の移動量
   * @param resolveVehicles 車両との押し戻し解決を行う場合は true
   * @returns いずれかの軸で移動できた場合は true
   */
  moveActorOnFoot(actor: CharacterActor, dx: number, dy: number, resolveVehicles = true): boolean {
    const moved = actor.moveWithCollision(
      dx,
      dy,
      this.pointBlockedFn,
      resolveVehicles ? this.vehicleBlockingFn : undefined,
    );
    if (!moved && actor instanceof NpcPedestrianActor) {
      this.tryNpcJumpOverLowBarrier(actor, dx, dy);
    }
    return moved;
  }

  /**
   * 指定位置・高度がガードレールに遮られているか判定する
   * @param wx 中心 X
   * @param wy 中心 Y
   * @param radius 衝突半径
   * @param currentZ 現在 Z 高度
   * @returns ガードレールに衝突する場合 true
   */
  isGuardrailBlocked(wx: number, wy: number, radius: number, currentZ: number): boolean {
    return this.mapQuery.isGuardrailBlocked(wx, wy, radius, currentZ);
  }

  /**
   * NPC 歩行者がガードレールで遮られたとき、接地中ならジャンプさせる
   * @param ped 対象 NPC 歩行者
   * @param dx 試行した X 移動量
   * @param dy 試行した Y 移動量
   */
  private tryNpcJumpOverLowBarrier(ped: NpcPedestrianActor, dx: number, dy: number): void {
    if (ped.vz !== 0) return;
    const len = Math.hypot(dx, dy);
    if (len < 1e-4) return;
    const groundZ = this.getGroundElevationAt(ped.x, ped.y, ped.z);
    if (ped.z > groundZ + 0.15) return;
    const nx = ped.x + (dx / len) * 1.1;
    const ny = ped.y + (dy / len) * 1.1;
    if (this.isGuardrailBlocked(nx, ny, ped.radius, ped.z)) {
      ped.jump();
    }
  }

  /**
   * 軸分離壁判定付き移動試行。
   * 目標位置が遮蔽されている場合にX軸・Y軸それぞれ単独での移動を試み、壁沿いの滑りを実現する。
   * アクター同士の押し出し時に壁へめり込むのを防ぐため。
   * @param actor 座標を持つ移動対象オブジェクト
   * @param actor.x 移動対象のX座標
   * @param actor.y 移動対象のY座標
   * @param radius 衝突半径
   * @param dx X軸方向の移動量
   * @param dy Y軸方向の移動量
   * @param actorZ アクターの現在Z高度
   * @returns 移動できた場合は true
   */
  private tryMoveActorWithBlocking(
    actor: { x: number; y: number },
    radius: number,
    dx: number,
    dy: number,
    actorZ: number,
  ): boolean {
    return moveWithSliding(actor, dx, dy, radius, actorZ, this.pointBlockedFn);
  }

  /**
   * 衝突判定対象アクター収集。
   * 地上付近に存在する徒歩プレイヤー・歩行者・ガードをリストアップする。
   * resolveActorCollisions の収集ループを分離し認知的複雑度を下げるため切り出している。
   * @returns 衝突解決対象アクター配列
   */
  /**
   * 衝突判定用アクタープールへ1件登録してアクティブ配列へ追加する。
   * @param count 現在の使用済みプール件数
   * @param ref アクター座標参照
   * @param ref.x アクターX座標
   * @param ref.y アクターY座標
   * @param radius 衝突半径
   * @param z 現在Z高度
   * @param id アクターID
   * @returns 更新後の使用済みプール件数
   */
  private pushCollidableActor(
    count: number,
    ref: { x: number; y: number },
    radius: number,
    z: number,
    id: string,
  ): number {
    // 使用済み件数の位置にスロットが無ければ作ってプールへ置き、以後のフレームで再利用する
    this.collidableActorsPool[count] ??= { ref, radius, z, id };
    const slot = this.collidableActorsPool[count];
    slot.ref = ref;
    slot.radius = radius;
    slot.z = z;
    slot.id = id;
    this.collidableActorsActive.push(slot);
    return count + 1;
  }

  /**
   * 衝突判定対象となる地上アクター一覧を再利用バッファへ収集する。
   * @returns 衝突解決対象アクター配列
   */
  private collectCollidableActors(): CollidableActorSlot[] {
    this.collidableActorsActive.length = 0;
    let count = 0;

    for (const p of this.players.values()) {
      if (!p.alive || p.vehicleId !== null || p.boarding || isOffFloor(this, p)) continue;
      count = this.pushCollidableActor(count, p, p.radius, p.z, p.id);
    }
    for (const ped of this.npcManager.pedestrians) {
      if (!ped.alive || ped.boarding || isOffFloor(this, ped)) continue;
      count = this.pushCollidableActor(count, ped, ped.radius, ped.z, ped.id);
    }
    for (const g of this.guards) {
      if (g.hp <= 0) continue;
      const z = this.getGroundElevationAt(g.x, g.y, this.players.get(g.ownerId)?.z);
      count = this.pushCollidableActor(count, g, ACTOR_COLLISION_RADIUS, z, g.id);
    }
    return this.collidableActorsActive;
  }

  /**
   * 2アクター間の重なり押し出し解決。
   * 2者が半径合計より近接している場合、法線方向へ均等に押し出し壁衝突時は片側へ補正する。
   * 多重ループ内の判定・押し出しを分離して複雑度を抑制するため切り出している。
   * @param a 対象アクターA
   * @param a.ref アクターAの座標参照
   * @param a.ref.x アクターAのX座標
   * @param a.ref.y アクターAのY座標
   * @param a.radius アクターAの衝突半径
   * @param a.z アクターAのZ高度
   * @param b 対象アクターB
   * @param b.ref アクターBの座標参照
   * @param b.ref.x アクターBのX座標
   * @param b.ref.y アクターBのY座標
   * @param b.radius アクターBの衝突半径
   * @param b.z アクターBのZ高度
   * @param i アクターAのインデックス
   * @param j アクターBのインデックス
   * @returns 重なりが発生して押し出しを行った場合は true
   */
  private resolveActorPairOverlap(
    a: { ref: { x: number; y: number }; radius: number; z: number },
    b: { ref: { x: number; y: number }; radius: number; z: number },
    i: number,
    j: number,
  ): boolean {
    const minDist = a.radius + b.radius;
    const dx = b.ref.x - a.ref.x;
    const dy = b.ref.y - a.ref.y;
    const distSq = dx * dx + dy * dy;
    if (distSq >= minDist * minDist || isOtherLevel(a.z, b.z)) return false;
    const dist = Math.sqrt(distSq);

    const fallbackAngle = ((i * 7 + j * 13) % 8) * (Math.PI / 4);
    const nx = dist > 1e-6 ? dx / dist : Math.cos(fallbackAngle);
    const ny = dist > 1e-6 ? dy / dist : Math.sin(fallbackAngle);

    const halfPush = (minDist - dist) * 0.5;
    const pushedA = this.tryMoveActorWithBlocking(a.ref, a.radius, -nx * halfPush, -ny * halfPush, a.z);
    const pushedB = this.tryMoveActorWithBlocking(b.ref, b.radius, nx * halfPush, ny * halfPush, b.z);

    if (!pushedA && pushedB) {
      this.tryMoveActorWithBlocking(b.ref, b.radius, nx * halfPush, ny * halfPush, b.z);
    } else if (pushedA && !pushedB) {
      this.tryMoveActorWithBlocking(a.ref, a.radius, -nx * halfPush, -ny * halfPush, a.z);
    }
    return true;
  }

  /**
   * 小規模アクター配列向けの総当たり衝突解決パス。
   * @param actors 衝突解決対象アクター配列
   * @returns いずれかのペアで押し出しが発生した場合は true
   */
  private runCollisionPassBrute(actors: CollidableActorSlot[]): boolean {
    let anyOverlap = false;
    for (let i = 0; i < actors.length; i++) {
      for (let j = i + 1; j < actors.length; j++) {
        if (this.resolveActorPairOverlap(actors[i], actors[j], i, j)) {
          anyOverlap = true;
        }
      }
    }
    return anyOverlap;
  }

  /**
   * 単一アクターに対してX軸スイープ範囲内の後続アクターとの重なりを解決する。
   * @param actors X座標昇順のアクター配列
   * @param i 基準アクターのインデックス
   * @param maxRadius アクター最大半径
   * @returns いずれかのペアで押し出しが発生した場合は true
   */
  private resolveActorSweepNeighbors(actors: CollidableActorSlot[], i: number, maxRadius: number): boolean {
    const a = actors[i];
    const limitX = a.ref.x + a.radius + maxRadius;
    let anyOverlap = false;
    for (let j = i + 1; j < actors.length; j++) {
      const b = actors[j];
      if (b.ref.x >= limitX) break;
      if (this.resolveActorPairOverlap(a, b, i, j)) anyOverlap = true;
    }
    return anyOverlap;
  }

  /**
   * 1パス分の全アクター対重なり解決。
   * X軸スイープ法を用いて近接ペアのみを走査し重なりを押し出す。
   * 前パスの押し出しで並びが少し崩れた配列も、挿入ソートがほぼ線形で並べ直す。
   * @param actors 衝突解決対象アクター配列
   * @returns いずれかのペアで押し出しが発生した場合は true
   */
  private runCollisionPass(actors: CollidableActorSlot[]): boolean {
    if (actors.length <= 16) {
      return this.runCollisionPassBrute(actors);
    }

    sortNearlySortedByX(actors, actorSlotX);

    let maxRadius = 0;
    for (const actor of actors) maxRadius = Math.max(maxRadius, actor.radius);

    let anyOverlap = false;
    for (let i = 0; i < actors.length; i++) {
      if (this.resolveActorSweepNeighbors(actors, i, maxRadius)) {
        anyOverlap = true;
      }
    }
    return anyOverlap;
  }

  /**
   * すべての徒歩プレイヤー・NPC・ガードがお互いに重ならないよう押し出し解決する。
   */
  resolveActorCollisions(): void {
    const actors = this.collectCollidableActors();
    if (actors.length < 2) return;
    // 生成順のまま渡すと毎ティック全体の並べ替えになるため、前ティックの並びから先に整えておく
    if (actors.length > 16) this.collidableActorSorter.sort(actors);

    const iterations = 8;
    for (let iter = 0; iter < iterations; iter++) {
      if (!this.runCollisionPass(actors)) break;
    }

    // 押し出しによって車両内部に入らないよう再補正
    if (actors.length <= 16) {
      for (const actor of actors) {
        this.resolveActorVehicleBlocking(actor.ref, actor.radius, actor.z);
      }
    } else {
      sortNearlySortedByX(actors, actorSlotX);
      this.vehiclePhysics.resolveSortedActorsVehicleBlocking(actors);
    }
  }

  // --- 以下、既存呼び出し元向けのファサード委譲メソッド ---

  /**
   * 車両上面高度取得。
   * 指定座標・半径に重なる車両の上面Z高度を返す。
   * 車両の屋根上への着地・跳躍判定をファサード経由で提供するため。
   * @param x 判定X座標
   * @param y 判定Y座標
   * @param radius 判定半径
   * @returns 車両上面のZ高度（該当車両なしの場合は null）
   */
  getVehicleTopAtPoint(x: number, y: number, radius = ACTOR_COLLISION_RADIUS): number | null {
    return this.vehiclePhysics.getVehicleTopAtPoint(x, y, radius);
  }

  /**
   * アクター車両衝突押し戻し。
   * 徒歩アクターが車両の当たり判定内部に入り込まないよう外周へ押し戻す。
   * 車両物理システムの衝突解決機能をワールド状態から委譲公開するため。
   * @param actor 座標を持つ対象アクター
   * @param actor.x アクターのX座標
   * @param actor.y アクターのY座標
   * @param radius アクターの衝突半径
   * @param actorZ アクターの現在Z高度
   */
  resolveActorVehicleBlocking(actor: { x: number; y: number }, radius: number, actorZ = 0): void {
    this.vehiclePhysics.resolveActorVehicleBlocking(actor, radius, actorZ);
  }

  /**
   * 車両爆発処理。
   * 指定車両を爆発状態にし、周囲への爆風・延焼・乗員ダメージを発生させる。
   * 戦闘システムやNPC管理から車両爆発を統一的に呼び出すため。
   * @param v 爆発させる車両エンティティ
   * @param explosionClass 爆発規模クラス
   * @param attackerId 爆発を引き起こした攻撃者ID
   * @param carBomb 車爆弾として扱うか（省略時は EXPLODE_LARGE なら車爆弾）
   */
  explodeVehicle(
    v: VehicleActor,
    explosionClass: ExplosionClass = 'EXPLODE_NORMAL',
    attackerId: string | null = null,
    carBomb?: boolean,
  ): void {
    this.vehiclePhysics.explodeVehicle(v, explosionClass, attackerId, carBomb);
  }

  /**
   * 車両強制降車処理。
   * 指定プレイヤーを乗車中の車両から強制的に降ろし、必要に応じてスタンを付与する。
   * 車両爆発時や逮捕時などの降車処理を共通化するため。
   * @param playerId 対象プレイヤーID
   * @param stunSec 降車後に付与するスタン秒数
   * @returns 降車に成功した場合は true
   */
  forceExitVehicle(playerId: string, stunSec = 0): boolean {
    return this.vehiclePhysics.forceExitVehicle(playerId, stunSec);
  }

  /**
   * 炎ゾーン生成。
   * 指定座標に一定時間持続する炎ダメージ領域を生成する。
   * 火炎瓶や爆発による延焼表現を戦闘システムへ委譲するため。
   * @param x 中心X座標
   * @param y 中心Y座標
   * @param radius 炎の半径
   * @param durationSec 持続時間（秒）
   * @param ownerId 発生源のプレイヤーID
   * @param isWallFire 壁炎エフェクト扱いの場合は true
   * @returns 生成された炎ゾーンエンティティ
   */
  spawnFireZone(
    x: number,
    y: number,
    radius: number,
    durationSec: number,
    ownerId: string | null,
    isWallFire = false,
  ): FireZone {
    return this.combat.spawnFireZone(x, y, radius, durationSec, ownerId, isWallFire, 'fire');
  }

  /**
   * 爆発イベント発生。
   * 指定パラメータで爆発イベントを生成し、範囲ダメージとエフェクト通知を発生させる。
   * 車両や武器など多様な爆発要因を戦闘システムの統一処理へ委譲するため。
   * @param args CombatSystem.triggerExplosionEvent に渡す引数タプル
   * @returns 生成された爆発イベント
   */
  triggerExplosionEvent(...args: Parameters<CombatSystem['triggerExplosionEvent']>): ExplosionEvent {
    return this.combat.triggerExplosionEvent(...args);
  }

  /**
   * 反社勢NPC召喚。
   * 指定プレイヤーの味方反社勢メンバーを周囲にスポーンさせる。
   * 特殊能力やアイテム効果からの召喚処理を戦闘システムへ委譲するため。
   * @param ownerId 召喚主プレイヤーID
   */
  summonHansya(ownerId: string): void {
    this.combat.summonHansya(ownerId);
  }

  /**
   * プレイヤーダメージ適用。
   * 指定プレイヤーへダメージを与え、死亡判定・キルログ・手配度更新を連動させる。
   * 各システムからのプレイヤー被弾処理を単一窓口に集約するため。
   * @param victimId 被害者プレイヤーID
   * @param amount ダメージ量
   * @param attackerId 攻撃者ID（環境ダメージ等は null）
   * @param cause キル要因
   * @param detail キル詳細キー
   */
  damagePlayer(
    victimId: string,
    amount: number,
    attackerId: string | null,
    cause: KillCause = KillCause.WEAPON,
    detail?: string,
  ): void {
    this.combat.damagePlayer(victimId, amount, attackerId, cause, detail);
  }

  /**
   * 全プレイヤー可視範囲外判定。
   * 指定座標が除外対象を除く全プレイヤーの視界外にあるかを返す。
   * マップクエリの可視範囲判定をファサード経由で提供するため。
   * @param x 判定X座標
   * @param y 判定Y座標
   * @param excludePlayerId 除外するプレイヤーID
   * @returns 全プレイヤーの可視範囲外であれば true
   */
  isOutsideAllPlayersVisibility(x: number, y: number, excludePlayerId?: string): boolean {
    const o = this.observer;
    if (o && Math.hypot(o.x - x, o.y - y) <= PLAYER_VISIBILITY_RADIUS) return false;
    return this.mapQuery.isOutsideAllPlayersVisibility(x, y, excludePlayerId);
  }

  /**
   * 犯罪スコア加算。
   * 指定プレイヤーの犯罪スコアを増減させ、手配度レベルの更新を委譲する。
   * 犯罪行為のペナルティ反映を戦闘システムへ集約するため。
   * @param playerId 対象プレイヤーID
   * @param delta 加算する犯罪スコア
   * @param crimeX 犯行発生X座標（省略時はプレイヤー座標）
   * @param crimeY 犯行発生Y座標（省略時はプレイヤー座標）
   */
  addCrimeScore(playerId: string, delta: number, crimeX?: number, crimeY?: number): void {
    this.combat.addCrimeScore(playerId, delta, crimeX, crimeY);
  }

  /**
   * 手配度クリア。
   * 指定プレイヤーの犯罪スコアと手配度レベルを0にリセットする。
   * リスポーンや賄賂アイテム取得時の手配解除を統一するため。
   * @param playerId 対象プレイヤーID
   */
  clearWantedLevel(playerId: string): void {
    this.combat.clearWantedLevel(playerId);
  }

  /**
   * 近接ヒット演出記録。
   * 近接攻撃の命中エフェクト情報を戦闘システムのティックイベントへ記録する。
   * クライアント側のヒット演出同期用データを統一記録するため。
   * @param args CombatSystem.recordMeleeHit に渡す引数タプル
   */
  recordMeleeHit(...args: Parameters<CombatSystem['recordMeleeHit']>): void {
    this.combat.recordMeleeHit(...args);
  }

  /**
   * NPC投射物生成。
   * NPCが発射した弾丸・投射物を戦闘システム経由で生成する。
   * NPC管理クラスから戦闘システムの弾丸プールへ安全に発射登録するため。
   * @param ownerId 発射主ID
   * @param weaponId 武器ID
   * @param x 発射X座標
   * @param y 発射Y座標
   * @param vx X方向速度
   * @param vy Y方向速度
   * @param ttl 生存時間（秒）
   * @param damage 威力
   * @param killCause キル要因
   * @param deckZ 撃った段の床版の高さ [m]（街で起きたものは無し）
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
    killCause: KillCause = KillCause.WEAPON,
    deckZ?: number,
  ): void {
    this.combat.spawnNpcProjectile(ownerId, weaponId, x, y, vx, vy, ttl, damage, killCause, deckZ);
  }

  /**
   * プレイヤー逮捕処理。
   * 指定プレイヤーを警察により逮捕状態として撃破処理する。
   * 警察NPCからの逮捕確定処理を戦闘システムへ委譲するため。
   * @param playerId 逮捕対象プレイヤーID
   */
  bustPlayer(playerId: string): void {
    this.combat.bustPlayer(playerId);
  }

  /**
   * ワールド座標タイル種別取得。
   * 指定ワールド座標のタイル種別をマップクエリ経由で返す。
   * 既存呼び出し元向けのファサードメソッドを提供するため。
   * @param wx ワールドX座標
   * @param wy ワールドY座標
   * @returns タイル種別
   */
  getTileAtWorld(wx: number, wy: number): TileType {
    return this.mapQuery.getTileAtWorld(wx, wy);
  }

  /**
   * ワールド座標バイオーム取得。
   * 指定ワールド座標のバイオームIDをマップクエリ経由で返す。
   * 既存呼び出し元向けのファサードメソッドを提供するため。
   * @param wx ワールドX座標
   * @param wy ワールドY座標
   * @returns バイオームID
   */
  getBiomeAtWorld(wx: number, wy: number): BiomeId {
    return this.mapQuery.getBiomeAtWorld(wx, wy);
  }

  /**
   * ワールド座標地面高度取得。
   * 指定ワールド座標の地面高さ（m）をマップクエリ経由で返す。
   * 既存呼び出し元向けのファサードメソッドを提供するため。
   * @param wx ワールドX座標
   * @param wy ワールドY座標
   * @param actorZ アクターの現在Z高度（高架・取付道路上の判定用、省略時は地上のみ）
   * @returns 地面高度（メートル）
   */
  getGroundElevationAt(wx: number, wy: number, actorZ?: number): number {
    return this.mapQuery.getGroundElevationAt(wx, wy, actorZ);
  }

  /**
   * 矩形領域遮蔽判定。
   * 指定座標と半径の領域が建物や段差によって進入不可かをマップクエリ経由で判定する。
   * 既存呼び出し元向けのファサードメソッドを提供するため。
   * @param wx 中心ワールドX座標
   * @param wy 中心ワールドY座標
   * @param radius 衝突半径
   * @param currentZ 現在のZ高度
   * @returns 遮蔽されている場合は true
   */
  isPointBlocked(wx: number, wy: number, radius: number, currentZ?: number): boolean {
    return this.mapQuery.isPointBlocked(wx, wy, radius, currentZ);
  }
}

/**
 * 工事で塞がれた車線の区間の初期値（プレイ可能範囲の工事現場。visual_update_daytime_tokyo_spec §9.2）
 * @param net 車線ネットワーク
 * @param project マップ
 * @returns 車線 ID → 塞がれた区間
 */
function initialLaneClosures(
  net: LaneNetwork | null,
  project: MapProject | null | undefined,
): Map<string, LaneClosure[]> {
  if (!net || !project) return new Map();
  return new Map(getConstructionSites(net, projectPlayableBounds(project)).closures);
}
