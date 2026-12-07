import { isVehicleBurningOut } from '../../../domain/vfx/vehicleDamageVfx';
import {
  type BiomeCarCounts,
  type BiomePedCounts,
  type BiomeSpawnConfig,
  type MapZone,
  TileType,
} from '../../map/MapData';
import {
  AMBULANCE_APPROACH_SLOW_DISTANCE,
  AMBULANCE_STOP_DISTANCE,
  DESPAWN_DISTANCE,
  EMERGENCY_OFFSCREEN_DESPAWN_DIST,
  FIREFIGHTER_SCENE_STAY_SEC,
  MAX_AMBIENT_PEDS,
  MAX_TRAFFIC_NPCS,
  PARAMEDIC_REVIVE_INTERVAL_SEC,
  PED_SPAWN_MAX_DIST,
  POLICE_DESPAWN_DISTANCE,
  SPAWN_MAX_DIST,
  SPAWN_MIN_DIST,
} from '../config/npcConfig';
import { VEHICLES, type VehicleCategory, type WeaponId } from '../constants';
import { TransitVehicle } from '../VehicleActor';
import type {
  INpcVehicleManager as NpcVehicleManager,
  PlayerEntity,
  VehicleActor,
  IWorldState as WorldState,
} from '../WorldTypes';
import { EntranceSpawner } from './EntranceSpawner';
import { findVehicleLowerBoundX, LaneDriver, snapToLane } from './LaneDriving';
import type { NpcDriverRole, NpcPedRole, ThreatReactionMode, ThreatSearchMode } from './NpcTypes';
import { isRestrictedRoadArea } from './PoliceDispatchSystem';
import {
  angleDiff,
  chooseNextDirectionAngle,
  findTrafficLightAt,
  getSameDirectionLaneInfo,
  isOutsidePlayableAndInvisible,
  isTunnelBlockedForVehicle,
  shouldAvoidSidewalk,
  shouldStopAtSignalOrStopLine,
} from './RoadNavigation';

const CATEGORY_DEFAULT_DRIVER_ROLE: Partial<Record<VehicleCategory, NpcDriverRole>> = {
  police: 'police',
  swat: 'swat',
  agent_car: 'agent',
  ambulance: 'paramedic',
  firetruck: 'firefighter',
  bus: 'bus_driver',
  taxi: 'taxi_driver',
  tv_van: 'tv_crew',
  hansya_car: 'hansya',
};

const POLICE_DRIVER_ROLES = new Set<NpcDriverRole>(['police', 'swat', 'agent', 'military']);
const POLICE_VEHICLE_CATEGORIES = new Set<VehicleCategory>(['police', 'swat', 'agent_car']);
const CIVILIAN_PANIC_DRIVER_ROLES = new Set<NpcDriverRole>(['civilian', 'taxi_driver', 'tv_crew', 'bus_driver']);

/** マップ全体での宣伝トラック最大同時存在数 */
const MAX_ADTRUCK_COUNT = 2;

/** 宣伝トラック同士を離す最小距離 [m] */
const ADTRUCK_MIN_DISTANCE = 200;

/**
 * 通常交通車両の動的スポーン/デスポーン、道路ナビゲーション操舵・障害物回避、
 * バス・タクシー・TVバンの特殊動作および AI 制御コマンドを担当するマネージャー。
 */
export class NpcTrafficManager {
  private spawnTimer = 0;
  private spawnCycleCount = 0;
  private busSpawnTimer = 0;
  /** 車線走行（v3 マップの通常交通） */
  private readonly laneDriver: LaneDriver;
  private readonly sirenVehiclesBuf: VehicleActor[] = [];
  private readonly sortedVehiclesBuf: VehicleActor[] = [];
  private readonly sortedPedsBuf: Array<NpcVehicleManager['pedestrians'][number]> = [];
  private readonly alivePlayersBuf: Array<{
    id: string;
    x: number;
    y: number;
    alive: boolean;
    wantedLevel: number;
  }> = [];
  private frameCachesReady = false;
  /** 店の入口から歩行者を出す（Phase 7 フィードバック） */
  private readonly entranceSpawner: EntranceSpawner;
  /**
   * 入口の前が塞がれているか（毎回関数を作らないため持っておく）
   * @param x X
   * @param y Y
   * @returns 塞がれていれば true
   */
  private readonly entranceBlocked = (x: number, y: number): boolean => this.world.isPointBlocked(x, y, 0.35);

  /**
   * NpcTrafficManager インスタンスの初期化
   * 概要: ワールド状態とNPC車両マネージャーへの参照を保持して初期化する
   * 理由: 交通車両の動的スポーン・AI運転・障害物回避・特殊車両ギミックを管理するため
   * @param world - ワールド状態
   * @param manager - NPC車両マネージャー
   */
  constructor(
    private readonly world: WorldState,
    private readonly manager: NpcVehicleManager,
  ) {
    // 車線走行はオーバーシュートしない減衰追従で操舵する（§2.2 の高精度レーン追従）
    this.laneDriver = new LaneDriver(world, (v, angle, speed, dt) =>
      this.steerTowards(v, angle, speed, dt, 1.4, false),
    );
    this.entranceSpawner = new EntranceSpawner(world.streetEntrances ?? []);
  }

  /**
   * 交通シミュレーションの1フレーム更新
   * 概要: 車両・歩行者の動的スポーン、バス停でのバス生成、各NPC車両のAI操縦、特殊車両ギミックを更新する
   * 理由: 毎フレームの交通流と環境NPC人口をバランス良く維持するため
   * @param dt - 経過時間（秒）
   */
  stepTraffic(dt: number): void {
    this.spawnTimer -= dt;
    this.busSpawnTimer -= dt;

    // 1. 動的スポーン・デスポーン
    this.manageTrafficPopulation();

    // 2. バス停近接時の動的バススポーン
    if (this.busSpawnTimer <= 0) {
      this.busSpawnTimer = 3.0;
      this.trySpawnBusNearBusStop();
    }

    // 3. 各NPC車両のAI操縦前にフレームキャッシュを構築
    this.buildSortedFrameCaches();
    this.frameCachesReady = true;

    for (const v of this.world.vehicles.values()) {
      if (!v.isNpc || v.exploded || !v.aiDriver) continue;
      this.updateNpcVehicle(v, dt);
    }
    this.frameCachesReady = false;
    this.laneDriver.setSortedVehicles(null);

    // 4. タクシー・TVバン等の特殊動作（プレイヤー乗車中含む）
    this.updateSpecialVehicleFeatures(dt);
  }

  /**
   * 車両・サイレン車・歩行者のX座標ソート済みフレームキャッシュを構築する
   */
  private buildSortedFrameCaches(): void {
    this.sirenVehiclesBuf.length = 0;
    this.sortedVehiclesBuf.length = 0;
    for (const v of this.world.vehicles.values()) {
      this.sortedVehiclesBuf.push(v);
      if (!v.exploded && v.sirenActive) {
        this.sirenVehiclesBuf.push(v);
      }
    }
    this.sortedVehiclesBuf.sort((a, b) => a.x - b.x);
    this.laneDriver.setSortedVehicles(this.sortedVehiclesBuf);

    this.sortedPedsBuf.length = 0;
    for (const ped of this.manager.pedestrians) {
      if (ped.alive && !ped.downed) {
        this.sortedPedsBuf.push(ped);
      }
    }
    this.sortedPedsBuf.sort((a, b) => a.x - b.x);
  }

  /**
   * 実効ゾーン設定の解決
   * 概要: ゾーン設定にバイオーム別出現設定をマージした実効ゾーン設定を返す
   * 理由: マップゾーンとバイオーム設定の双方を考慮したスポーン密度・比率を統一的に算出するため
   * @param zone - マップゾーン（未設定時は null）
   * @param biomeSpawn - バイオーム別の出現設定（任意）
   * @returns マージされた実効ゾーン設定（どちらも未設定時は null）
   */
  private resolveEffectiveZone(zone: MapZone | null, biomeSpawn?: BiomeSpawnConfig): MapZone | null {
    if (!biomeSpawn) return zone;
    const base: MapZone = zone ?? {
      id: 'biome_default',
      name: 'biome_default',
      rect: { x: 0, y: 0, w: 0, h: 0 },
      car_density: biomeSpawn.car_density,
      good_car_ratio: 350,
      bad_car_ratio: 400,
      police_car_ratio: 100,
      hansya_car_ratio: 0,
      carthief_ratio: 0,
      ped_density: biomeSpawn.ped_density,
      mugger_ratio: 0,
      side_by_side_walker_ratio: 0,
      hansya_char_ratio: 0,
      police_ped_ratio: 0,
    };
    const disableHansya = biomeSpawn.ped_counts?.hansya_member === 0;
    return {
      ...base,
      car_density: base.car_density === 0 ? 0 : biomeSpawn.car_density,
      ped_density: base.ped_density === 0 ? 0 : biomeSpawn.ped_density,
      good_car_ratio: biomeSpawn.good_car_ratio ?? base.good_car_ratio,
      bad_car_ratio: biomeSpawn.bad_car_ratio ?? base.bad_car_ratio,
      police_car_ratio: biomeSpawn.police_car_ratio ?? base.police_car_ratio,
      hansya_car_ratio: disableHansya ? 0 : (biomeSpawn.hansya_car_ratio ?? base.hansya_car_ratio),
      carthief_ratio: biomeSpawn.carthief_ratio ?? 0,
      mugger_ratio: biomeSpawn.mugger_ratio ?? 0,
      side_by_side_walker_ratio: biomeSpawn.side_by_side_walker_ratio ?? 0,
      hansya_char_ratio: biomeSpawn.hansya_char_ratio ?? 0,
      police_ped_ratio: biomeSpawn.police_ped_ratio ?? 0,
    };
  }

  /**
   * 指定座標のマップゾーン取得
   * 概要: 指定座標を矩形内に含むマップゾーンを検索し、見つからない場合は先頭ゾーンを返す
   * 理由: 座標に応じた交通密度や出現車両カテゴリの決定に用いるため
   * @param x - X座標
   * @param y - Y座標
   * @returns 該当するマップゾーン（マップゾーン未定義時は null）
   */
  getMapZoneAt(x: number, y: number): MapZone | null {
    for (const z of this.world.map.mapZones) {
      if (x >= z.rect.x && x < z.rect.x + z.rect.w && y >= z.rect.y && y < z.rect.y + z.rect.h) {
        return z;
      }
    }
    return this.world.map.mapZones[0] ?? null;
  }

  /**
   * ゾーンに応じた車両カテゴリの抽選
   * 概要: マップゾーンの各種車両出現比率と乱数値に基づいてスポーンする車両カテゴリを抽選する
   * 理由: 地区の雰囲気（高級車・一般車・パトカー・反社勢車）を交通流に反映させるため
   * @param zone - マップゾーン（null の場合はセダンを返す）
   * @param roll - 0〜1の乱数値
   * @returns 抽選された車両カテゴリ
   */
  pickCategoryForZone(zone: MapZone | null, roll: number): VehicleCategory {
    if (!zone) return 'sedan';
    const total = zone.good_car_ratio + zone.bad_car_ratio + zone.police_car_ratio + zone.hansya_car_ratio;
    if (total <= 0) return 'sedan';
    let r = (roll % 1) * total;
    if (r < zone.good_car_ratio) {
      return this.pickFromTrafficBucket('good_car', roll, 'sports');
    }
    r -= zone.good_car_ratio;
    if (r < zone.bad_car_ratio) {
      return this.pickFromTrafficBucket('bad_car', roll, 'sedan');
    }
    r -= zone.bad_car_ratio;
    if (r < zone.police_car_ratio) {
      return 'police';
    }
    return 'hansya_car';
  }

  /**
   * サイクルごとのスポーン試行回数算出
   * 概要: 目標密度（0〜1000）・サイクル上限・サイクル番号から今回の試行回数を均等配分して返す
   * 理由: 低密度設定時でも偏りなく一定間隔で車両や歩行者を出現させるため
   * @param density - 出現密度（0〜1000）
   * @param maxPerCycle - 1サイクルあたりの最大試行回数
   * @param cycleIndex - 現在のサイクル番号
   * @returns このサイクルでのスポーン試行回数
   */
  getSpawnAttemptsForCycle(density: number, maxPerCycle: number, cycleIndex: number): number {
    const clamped = Math.max(0, Math.min(1000, density));
    if (clamped === 0) return 0;
    const exact = (clamped * maxPerCycle) / 1000;
    return Math.floor((cycleIndex + 1) * exact) - Math.floor(cycleIndex * exact);
  }

  /**
   * NPC車両のスポーン
   * 概要: 指定されたカテゴリ・座標・向き・ドライバーロールでNPC車両を生成しAIドライバーを初期化する
   * 理由: 巡回車両・警察・緊急車両などの初期AI状態と物理制御モードを一貫して構築するため
   * @param category - 車両カテゴリ
   * @param x - スポーンX座標
   * @param y - スポーンY座標
   * @param angle - 初期向き（ラジアン）
   * @param roleOverride - ドライバーロールの明示指定（任意）
   * @param placeOnLane - 最寄りの車線の上へ寄せるか（既定 true。ロードブロックは道路を塞ぐ向きに置くため false）
   * @returns 生成された車両エンティティ
   */
  spawnNpcVehicle(
    category: VehicleCategory,
    x: number,
    y: number,
    angle: number,
    roleOverride?: NpcDriverRole,
    placeOnLane = false,
  ): VehicleActor {
    // 車両は車道の車線の上にだけ出現させる（npc_vehicle_ai_spec.md §7.5。ロードブロックは道路を塞ぐ向きに置くため除く）
    const snapped = placeOnLane && this.world.laneNetwork ? snapToLane(this.world.laneNetwork, x, y) : null;
    if (snapped) {
      x = snapped.x;
      y = snapped.y;
      angle = snapped.angle;
    }
    const isPoliceRole =
      (roleOverride !== undefined && POLICE_DRIVER_ROLES.has(roleOverride)) || POLICE_VEHICLE_CATEGORIES.has(category);

    const v = this.world.spawnVehicle(category, x, y, angle, isPoliceRole);
    v.isNpc = true;
    v.aiControlMode = isPoliceRole ? 'physics' : 'dummy';
    v.driverId = `npc_${v.id}`;

    const role: NpcDriverRole = roleOverride ?? CATEGORY_DEFAULT_DRIVER_ROLE[category] ?? 'civilian';
    const gz = category === 'hansya_car' ? this.manager.getHansyaZoneAt(x, y) : null;
    v.hansyaId = gz?.id;

    const seq = this.manager.allocateSeq();
    v.aiDriver = {
      role,
      state: 'patrol',
      aggression: false,
      maxDriveSpeed: null,
      stayInCar: false,
      useCarWeapon: false,
      isAggressivePersonality: seq % 5 === 0,
      isDummyTraffic: !isPoliceRole,
      hansyaId: gz?.id,
      targetEntityId: null,
      stateTimer: 0,
      stopLineCooldown: 0,
      lastTileKey: '',
      threatSearch: category === 'hansya_car' ? 'line_of_sight' : 'none',
      threatReaction: category === 'hansya_car' ? 'attack' : 'none',
      crewDeployed: false,
      missionOrder: null,
      blockedTime: 0,
      avoidanceMode: 'none',
      avoidanceTimer: 0,
      avoidanceDir: 1,
      laneId: snapped?.path.id ?? null,
    };

    if (category === 'ambulance' || category === 'firetruck') {
      v.sirenActive = true;
      v.aiDriver.aggression = true;
      v.aiControlMode = 'physics';
    }

    return v;
  }

  /**
   * 車両の実効最高速度の算出
   * 概要: 車両スペックの基本最高速度に対し、AI上限・命令上書き・巡航制限を加味した実効値を返す
   * 理由: 通常交通が暴走せず安全な巡航速度を保ち、緊急時や命令時に適切な速度を出せるようにするため
   * @param v - 対象車両エンティティ
   * @returns 実効最高速度
   */
  getEffectiveMaxSpeed(v: VehicleActor): number {
    const spec = VEHICLES[v.category];
    let maxSpd = spec.maxSpeed;
    if (v.isNpc && v.aiDriver) {
      if (spec.aiMaxSpeed !== undefined) {
        maxSpd = spec.aiMaxSpeed;
      }
      if (v.aiDriver.maxDriveSpeed !== null) {
        maxSpd = Math.min(maxSpd, v.aiDriver.maxDriveSpeed);
      }
      if (!v.aiDriver.aggression && v.aiDriver.state === 'patrol') {
        maxSpd = Math.min(maxSpd, 14);
      }
    }
    return maxSpd;
  }

  /**
   * 危険イベントの周辺NPC車両への通知
   * 概要: 銃声・爆発・火災の発生地点周辺のNPC車両にパニック反応を適用し、必要に応じ消防車を出動させる
   * 理由: プレイヤーや戦闘の周囲で一般ドライバーが逃走・暴走するリアクションを再現するため
   * @param x - 発生X座標
   * @param y - 発生Y座標
   * @param kind - 危険イベント種別
   * @param sourceId - 発生源エンティティID（任意）
   */
  notifyDangerEvent(x: number, y: number, kind: 'gunshot' | 'explosion' | 'fire', sourceId?: string | null): void {
    const radius = kind === 'explosion' ? 32 : 22;
    for (const v of this.world.vehicles.values()) {
      if (!v.isNpc || v.exploded || !v.aiDriver || !v.driverId || v.aiDriver.stayInCar) continue;
      if (Math.hypot(v.x - x, v.y - y) > radius) continue;
      this.applyDangerReactionToVehicle(v, sourceId ?? null);
    }

    if (kind === 'explosion' || kind === 'fire') {
      this.manager.emergencyManager.tryDispatchFiretruck(x, y);
    }
  }

  /**
   * 危険イベント発生範囲内のNPC車両1台にパニック反応を適用する
   * 概要: 反社勢は降車交戦、一般ドライバーは半数が暴走・半数が降車逃走を行う
   * 理由: 反応分岐を分離し notifyDangerEvent の複雑度を下げるため
   * @param v - NPC車両
   * @param sourceId - イベント発生源ID
   */
  private applyDangerReactionToVehicle(v: VehicleActor, sourceId: string | null): void {
    const ai = v.aiDriver;
    if (!ai) return;
    if (ai.role === 'hansya') {
      v.aiControlMode = 'physics';
      this.manager.pedManager.ejectDriverAsPedestrian(v, 'combat', sourceId);
      return;
    }
    if (!CIVILIAN_PANIC_DRIVER_ROLES.has(ai.role)) return;

    v.aiControlMode = 'physics';
    ai.aggression = true;
    if (this.manager.allocateSeq() % 2 === 0) {
      ai.state = 'panic_drive';
      ai.stateTimer = 5.0;
    } else {
      this.manager.pedManager.ejectDriverAsPedestrian(v, 'flee', sourceId);
    }
  }

  /**
   * カージャック時の車両・ドライバー処理
   * 概要: NPCドライバーを車両から引きずり出し、車両のNPC AI制御を解除してプレイヤー操作可能にする
   * 理由: 奪取された車両が引き続きAI操縦されないよう状態をクリーンに切り替えるため
   * @param v - 奪取された車両エンティティ
   * @param thiefId - 奪取したプレイヤーID
   */
  handleCarjack(v: VehicleActor, thiefId: string): void {
    if (!v.aiDriver) return;
    this.manager.pedManager.ejectDriverForCarjack(v, thiefId, thiefId);
    v.isNpc = false;
    v.aiDriver = undefined;
    v.aiControlMode = 'physics';
    v.honking = false;
  }

  /**
   * 車両爆発時の乗員・AI状態後処理
   * 概要: 爆発車両のNPCドライバーおよび乗客を焼死体歩行者として排出し、車両のAIとサイレンを停止する
   * 理由: 爆発後の車両残骸からAI状態や音声を完全に切り離し視覚的な焼死演出を行うため
   * @param v - 爆発した車両エンティティ
   */
  handleVehicleExploded(v: VehicleActor): void {
    if (v.driverId && !this.world.players.has(v.driverId)) {
      const ped = this.manager.pedManager.ejectDriverAsPedestrian(v, 'walk', null);
      if (ped) {
        ped.x = v.x;
        ped.y = v.y;
        ped.isCharred = true;
        this.manager.killPedestrian(ped);
      }
    }
    if (v instanceof TransitVehicle && v.passengersCount > 0) {
      const count = Math.min(v.passengersCount, 8);
      for (let i = 0; i < count; i++) {
        const ped = this.manager.spawnPedestrian('civilian', v.x, v.y);
        ped.sourceVehicleId = v.id;
        ped.isCharred = true;
        this.manager.killPedestrian(ped);
      }
      v.passengersCount = 0;
    }
    v.driverId = null;
    v.isNpc = false;
    v.aiDriver = undefined;
    v.aiControlMode = 'physics';
    v.honking = false;
    v.sirenActive = false;
  }

  /**
   * 交通・歩行者人口の動的スポーン・デスポーン管理
   * 概要: 遠距離のNPC車両をデスポーンさせ、一定間隔でプレイヤー周辺の車両および歩行者を補充する
   * 理由: プレイヤーの移動に合わせて自然な交通密度を保ちつつエンティティ数の肥大化を防ぐため
   */
  private manageTrafficPopulation(): void {
    const players = this.alivePlayersBuf;
    players.length = 0;
    for (const p of this.world.players.values()) {
      if (p.alive) players.push(p);
    }
    if (players.length === 0) return;

    this.despawnDistantNpcVehicles(players);

    if (this.spawnTimer > 0) return;
    this.spawnTimer = 0.6;

    const cycleIdx = this.spawnCycleCount++;
    const seqBase = this.manager.peekSeq();
    const anchor = players[seqBase % players.length];
    const zone = this.getMapZoneAt(anchor.x, anchor.y);
    const biome = this.world.getBiomeAtWorld(anchor.x, anchor.y);
    const biomeSpawn = this.world.map.biomeSpawns?.[biome];
    const effectiveZone = this.resolveEffectiveZone(zone, biomeSpawn);
    let maxWanted = 0;
    for (const p of players) {
      if (p.wantedLevel > maxWanted) maxWanted = p.wantedLevel;
    }

    this.spawnAmbientNpcVehicles(anchor, effectiveZone, biomeSpawn, cycleIdx, maxWanted);
    this.spawnAmbientPedestrians(anchor, effectiveZone, biomeSpawn);
  }

  /**
   * プレイヤーから遠ざかったNPC車両をデスポーンする
   * 概要: 緊急出動中を除き、警察車両と一般車両で異なる距離閾値を用いて削除する
   * 理由: デスポーンループを分離し manageTrafficPopulation の複雑度を下げるため
   * @param players - 生存プレイヤー配列
   */
  private despawnDistantNpcVehicles(players: Array<{ x: number; y: number }>): void {
    for (const [id, v] of this.world.vehicles.entries()) {
      if (this.shouldDespawnNpcVehicle(v, players)) {
        this.world.vehicles.delete(id);
      }
    }
  }

  /**
   * NPC車両をデスポーン対象とすべきか判定する
   * 概要: 緊急出動中を除き、警察ユニットと一般車で異なる距離条件を用いて削除可否を返す
   * 理由: 判定条件を分離し despawnDistantNpcVehicles の複雑度を下げるため
   * @param v - 車両エンティティ
   * @param players - 生存プレイヤー座標配列
   * @returns デスポーンすべきなら true
   */
  private shouldDespawnNpcVehicle(v: VehicleActor, players: Array<{ x: number; y: number }>): boolean {
    if (v.exploded || !v.isNpc || v.aiDriver?.state === 'responding_emergency') return false;
    let minDistSq = Infinity;
    for (const p of players) {
      const dx = p.x - v.x;
      const dy = p.y - v.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < minDistSq) minDistSq = dSq;
    }
    const minDist = Math.sqrt(minDistSq);
    const isPoliceUnit = v.isPoliceNpc || (v.aiDriver?.role !== undefined && POLICE_DRIVER_ROLES.has(v.aiDriver.role));
    if (isPoliceUnit) {
      return minDist >= POLICE_DESPAWN_DISTANCE && this.world.isOutsideAllPlayersVisibility(v.x, v.y);
    }
    if (v.isRoadblock || v.aiDriver?.state === 'leaving_scene') return false;
    if (minDist >= 55 && isOutsidePlayableAndInvisible(this.world, v.x, v.y)) return true;
    return minDist > DESPAWN_DISTANCE;
  }

  /**
   * 周囲道路タイルへ通常NPC車両をスポーンする
   * 概要: ゾーンとバイオームの車両密度に応じた試行回数で可視範囲外に車両を生成する
   * 理由: 車両スポーンループを分離し manageTrafficPopulation の複雑度を下げるため
   * @param anchor - 基準プレイヤー座標
   * @param anchor.x - 基準X座標
   * @param anchor.y - 基準Y座標
   * @param effectiveZone - 実効ゾーン設定
   * @param biomeSpawn - バイオームスポーン設定
   * @param cycleIdx - スポーンサイクル番号
   * @param maxWanted - プレイヤー最大手配度
   */
  /**
   * 現在の通常NPC車両数と周囲警察車両数を集計する。
   * @returns 通常NPC車両数と警察車両数の組
   */
  private countAmbientVehiclePopulation(): { currentNpcs: number; ambientPoliceCount: number } {
    let currentNpcs = 0;
    let ambientPoliceCount = 0;
    for (const v of this.world.vehicles.values()) {
      if (!v.isNpc || v.exploded || v.isRoadblock) continue;
      if (!v.policeTargetId) currentNpcs++;
      if (v.isPoliceNpc) ambientPoliceCount++;
    }
    return { currentNpcs, ambientPoliceCount };
  }

  /**
   * ゾーン密度に応じた通常NPC車両のスポーン試行
   * @param anchor 基準プレイヤー座標
   * @param anchor.x 基準X座標
   * @param anchor.y 基準Y座標
   * @param effectiveZone 実効ゾーン設定
   * @param biomeSpawn バイオーム出現倍率設定
   * @param cycleIdx スポーンサイクル番号
   * @param maxWanted 最大手配度
   */
  private spawnAmbientNpcVehicles(
    anchor: { x: number; y: number },
    effectiveZone: MapZone | null,
    biomeSpawn: BiomeSpawnConfig | undefined,
    cycleIdx: number,
    maxWanted: number,
  ): void {
    if (biomeSpawn?.car_counts) {
      if ((effectiveZone && effectiveZone.car_density <= 0) || biomeSpawn.car_density <= 0) return;
      this.spawnAmbientNpcVehiclesByCounts(anchor, biomeSpawn.car_counts, biomeSpawn);
      return;
    }
    this.spawnAmbientNpcVehiclesByDensity(anchor, effectiveZone, biomeSpawn, cycleIdx, maxWanted);
  }

  /**
   * 従来ゾーン密度方式で通常交通車両をスポーンする。
   * @param anchor 基準プレイヤー座標
   * @param anchor.x 基準X座標
   * @param anchor.y 基準Y座標
   * @param effectiveZone 実効ゾーン設定
   * @param biomeSpawn バイオーム出現倍率設定
   * @param cycleIdx スポーンサイクル番号
   * @param maxWanted 最大手配度
   */
  private spawnAmbientNpcVehiclesByDensity(
    anchor: { x: number; y: number },
    effectiveZone: MapZone | null,
    biomeSpawn: BiomeSpawnConfig | undefined,
    cycleIdx: number,
    maxWanted: number,
  ): void {
    const carMultiplier = Math.max(0, biomeSpawn?.car_multiplier ?? 1);
    const rawCarDensity = effectiveZone ? effectiveZone.car_density : 500;
    const carDensity = rawCarDensity <= 0 ? 0 : Math.round(rawCarDensity * carMultiplier);
    const vehicleAttempts = this.getSpawnAttemptsForCycle(Math.min(1000, carDensity), 6, cycleIdx);
    const maxZoneCars =
      carDensity <= 0 ? 0 : Math.min(MAX_TRAFFIC_NPCS, Math.max(1, Math.round(MAX_TRAFFIC_NPCS * (carDensity / 1000))));
    let { currentNpcs, ambientPoliceCount } = this.countAmbientVehiclePopulation();

    for (let vIdx = 0; vIdx < vehicleAttempts && currentNpcs < MAX_TRAFFIC_NPCS && currentNpcs < maxZoneCars; vIdx++) {
      const spawnedCat = this.trySpawnSingleAmbientVehicle(anchor, effectiveZone, vIdx, maxWanted, ambientPoliceCount);
      if (!spawnedCat) continue;
      if (spawnedCat === 'police') ambientPoliceCount++;
      currentNpcs++;
    }
  }

  /**
   * 指定バケットに属する車両カテゴリを vehicles.json の trafficBucket 設定から抽選する。
   * @param bucket 車両バケット種別
   * @param roll 0〜1 の乱数値
   * @param fallback 候補が空の場合のフォールバック車種
   * @returns 抽選された車両カテゴリ
   */
  private pickFromTrafficBucket(
    bucket: keyof BiomeCarCounts,
    roll: number,
    fallback: VehicleCategory,
  ): VehicleCategory {
    const pool = (Object.keys(VEHICLES) as VehicleCategory[]).filter((cat) => VEHICLES[cat].trafficBucket === bucket);
    if (pool.length === 0) return fallback;
    return pool[Math.floor((roll * 100) % pool.length)];
  }

  /**
   * 車両カテゴリをバイオーム目標台数のバケット種別へ分類する。
   * @param category 車両カテゴリ
   * @returns バケット種別（バス・緊急車両など対象外は null）
   */
  private classifyTrafficBucket(category: VehicleCategory): keyof BiomeCarCounts | null {
    const bucket = VEHICLES[category]?.trafficBucket ?? 'none';
    return bucket === 'none' ? null : bucket;
  }

  /**
   * 生存中の通常交通車両をバイオーム設定バケット別に集計する。
   * @returns バケット別台数と合計通常NPC車両数
   */
  private countAliveTrafficCarsByBucket(): { byBucket: Record<keyof BiomeCarCounts, number>; total: number } {
    const byBucket: Record<keyof BiomeCarCounts, number> = {
      good_car: 0,
      bad_car: 0,
      police: 0,
      hansya_car: 0,
    };
    let total = 0;
    for (const v of this.world.vehicles.values()) {
      if (!v.isNpc || v.exploded || v.isRoadblock) continue;
      if (!v.policeTargetId) total++;
      const bucket = this.classifyTrafficBucket(v.category);
      if (bucket) byBucket[bucket]++;
    }
    return { byBucket, total };
  }

  /**
   * バケット指定に応じたスポーン車両カテゴリを決定する。
   * @param bucket 車両バケット種別
   * @param roll 0〜1 の乱数値
   * @param sx スポーン X 座標
   * @param sy スポーン Y 座標
   * @returns 車両カテゴリ
   */
  private resolveCategoryForBucket(
    bucket: keyof BiomeCarCounts,
    roll: number,
    sx: number,
    sy: number,
  ): VehicleCategory {
    if (bucket === 'good_car') return this.pickFromTrafficBucket('good_car', roll, 'sports');
    if (bucket === 'police') return 'police';
    if (bucket === 'hansya_car') return 'hansya_car';
    const cat = this.pickFromTrafficBucket('bad_car', roll, 'sedan');
    return cat === 'adtruck' && !this.canSpawnAdtruckAt(sx, sy) ? 'sedan' : cat;
  }

  /**
   * バケットごとの目標出現台数を解決する。
   * @param bucket 車両バケット種別
   * @param counts カテゴリ別目標台数
   * @param disableHansya 反社勢無効フラグ
   * @returns 目標出現台数
   */
  private resolveBucketTargetCount(
    bucket: keyof BiomeCarCounts,
    counts: BiomeCarCounts,
    disableHansya: boolean,
  ): number {
    if (bucket === 'police' && !this.world.laneNetwork) return 0;
    if (bucket === 'hansya_car' && disableHansya) return 0;
    return Math.max(0, counts[bucket]);
  }

  /**
   * バイオームのカテゴリ別目標台数に従って通常交通車両を補充する。
   * @param anchor 基準プレイヤー座標
   * @param anchor.x 基準X座標
   * @param anchor.y 基準Y座標
   * @param counts カテゴリ別目標台数
   * @param biomeSpawn バイオーム出現設定
   */
  private spawnAmbientNpcVehiclesByCounts(
    anchor: { x: number; y: number },
    counts: BiomeCarCounts,
    biomeSpawn: BiomeSpawnConfig,
  ): void {
    const buckets: Array<keyof BiomeCarCounts> = ['good_car', 'bad_car', 'police', 'hansya_car'];
    const { byBucket, total } = this.countAliveTrafficCarsByBucket();
    let currentTotal = total;
    let spawned = 0;
    const disableHansya = biomeSpawn.ped_counts?.hansya_member === 0;
    for (const bucket of buckets) {
      const target = this.resolveBucketTargetCount(bucket, counts, disableHansya);
      while (byBucket[bucket] < target && currentTotal < MAX_TRAFFIC_NPCS && spawned < 6) {
        if (!this.trySpawnVehicleForBucket(anchor, spawned, bucket)) break;
        byBucket[bucket]++;
        currentTotal++;
        spawned++;
      }
    }
  }

  /**
   * 指定バケットの交通車両を可視範囲外の道路タイルへ1台スポーンする。
   * @param anchor 基準プレイヤー座標
   * @param anchor.x 基準X座標
   * @param anchor.y 基準Y座標
   * @param vIdx スポーンインデックス
   * @param bucket 車両バケット種別
   * @returns スポーン成功時 true
   */
  private trySpawnVehicleForBucket(
    anchor: { x: number; y: number },
    vIdx: number,
    bucket: keyof BiomeCarCounts,
  ): boolean {
    for (let attempt = 0; attempt < 8; attempt++) {
      const seed = this.manager.peekSeq() + vIdx * 17 + attempt;
      const point = this.findRoadVehicleSpawnPoint(anchor, seed, attempt);
      if (!point) continue;
      const cat = this.resolveCategoryForBucket(bucket, ((seed + 1) * 0.37) % 1, point.sx, point.sy);
      this.spawnNpcVehicle(cat, point.sx, point.sy, point.spawnAngle, undefined, point.hasLane);
      return true;
    }
    return false;
  }

  /**
   * 可視範囲外の道路車両スポーン座標を1点探索する。
   * @param anchor 基準プレイヤー座標
   * @param anchor.x 基準X座標
   * @param anchor.y 基準Y座標
   * @param seed 乱数シード
   * @param attempt 試行回数
   * @returns スポーン座標情報（不適格なら null）
   */
  private findRoadVehicleSpawnPoint(
    anchor: { x: number; y: number },
    seed: number,
    attempt: number,
  ): { sx: number; sy: number; spawnAngle: number; hasLane: boolean } | null {
    const map = this.world.map;
    const coord = this.pickRandomTileAroundAnchor(anchor, seed, attempt, 1.618, 13, 7, SPAWN_MAX_DIST);
    if (!coord) return null;
    const { tx, ty, idx } = coord;
    if (map.tiles[idx] !== TileType.ROAD || map.tunnelBlockers[idx] > 0) return null;
    const lanePos = this.world.laneNetwork
      ? snapToLane(this.world.laneNetwork, (tx + 0.5) * map.tileSize, (ty + 0.5) * map.tileSize)
      : null;
    const sx = lanePos?.x ?? (tx + 0.5) * map.tileSize;
    const sy = lanePos?.y ?? (ty + 0.5) * map.tileSize;
    if (!this.world.isOutsideAllPlayersVisibility(sx, sy)) return null;
    const spawnAngle = lanePos?.angle ?? chooseNextDirectionAngle(map.roadArrows[idx], 0, false, 0.2);
    return { sx, sy, spawnAngle, hasLane: lanePos !== null };
  }

  /**
   * 周囲道路タイルへ通常NPC車両1台のスポーンを試行する
   * 概要: 最大8回ランダム道路タイルを探索し、可視範囲外であれば車両をスポーンしてカテゴリを返す
   * 理由: 内側試行ループを分離しネストと複雑度を下げるため
   * @param anchor - 基準プレイヤー座標
   * @param anchor.x - 基準X座標
   * @param anchor.y - 基準Y座標
   * @param effectiveZone - 実効ゾーン設定
   * @param vIdx - スポーンインデックス
   * @param maxWanted - プレイヤー最大手配度
   * @param ambientPoliceCount - 現在の巡回パトカー数
   * @returns スポーンした車両カテゴリ（失敗時は null）
   */
  /**
   * 巡回車両スポーンの 1 回分の座標・車線試行を行う
   * @param anchor - 基準プレイヤー座標
   * @param anchor.x - 基準X座標
   * @param anchor.y - 基準Y座標
   * @param effectiveZone - 実効ゾーン設定
   * @param vIdx - スポーンインデックス
   * @param attempt - 試行回数
   * @param maxWanted - プレイヤー最大手配度
   * @param ambientPoliceCount - 現在の巡回パトカー数
   * @returns スポーンした車両カテゴリ（失敗時は null）
   */
  private trySpawnAmbientAttempt(
    anchor: { x: number; y: number },
    effectiveZone: MapZone | null,
    vIdx: number,
    attempt: number,
    maxWanted: number,
    ambientPoliceCount: number,
  ): VehicleCategory | null {
    const seed = this.manager.peekSeq() + vIdx * 17 + attempt;
    const point = this.findRoadVehicleSpawnPoint(anchor, seed, attempt);
    if (!point) return null;

    let cat = this.pickCategoryForZone(effectiveZone, ((seed + 1) * 0.37) % 1);
    if (cat === 'police' && (maxWanted >= 1 || ambientPoliceCount >= 2 || !this.world.laneNetwork)) {
      cat = 'sedan';
    }
    if (cat === 'adtruck' && !this.canSpawnAdtruckAt(point.sx, point.sy)) {
      cat = 'sedan';
    }
    this.spawnNpcVehicle(cat, point.sx, point.sy, point.spawnAngle, undefined, point.hasLane);
    return cat;
  }

  /**
   * 指定座標に宣伝トラック (adtruck) を新規スポーン可能か判定する
   * @param x - スポーン候補 X 座標
   * @param y - スポーン候補 Y 座標
   * @returns MAP全体2台未満かつ既存車両から200m以上離れていれば true
   */
  private canSpawnAdtruckAt(x: number, y: number): boolean {
    let count = 0;
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || v.category !== 'adtruck') continue;
      count++;
      if (count >= MAX_ADTRUCK_COUNT) return false;
      if (Math.hypot(v.x - x, v.y - y) < ADTRUCK_MIN_DISTANCE) return false;
    }
    return true;
  }

  /**
   * 周囲道路タイルへ巡回用NPC車両を1台スポーン試行する
   * 概要: 最大8回の座標サンプリングで視界外の道路タイルを見つけ、ゾーンに応じた車両を生成する
   * 理由: 車両スポーン試行ループを分離し manageTrafficPopulation の複雑度を下げるため
   * @param anchor - 基準プレイヤー座標
   * @param anchor.x - 基準X座標
   * @param anchor.y - 基準Y座標
   * @param effectiveZone - 実効ゾーン設定
   * @param vIdx - スポーンインデックス
   * @param maxWanted - プレイヤー最大手配度
   * @param ambientPoliceCount - 現在の巡回パトカー数
   * @returns スポーンした車両カテゴリ（失敗時は null）
   */
  private trySpawnSingleAmbientVehicle(
    anchor: { x: number; y: number },
    effectiveZone: MapZone | null,
    vIdx: number,
    maxWanted: number,
    ambientPoliceCount: number,
  ): VehicleCategory | null {
    for (let attempt = 0; attempt < 8; attempt++) {
      const cat = this.trySpawnAmbientAttempt(anchor, effectiveZone, vIdx, attempt, maxWanted, ambientPoliceCount);
      if (cat) return cat;
    }
    return null;
  }

  /**
   * 周囲歩道・公園タイルへ歩行者NPCをスポーンする
   * 概要: バイオームのロール別目標人数 (ped_counts) に基づき可視範囲外に歩行者を生成する
   * 理由: 歩行者スポーン処理をバイオーム人数指定へ完全移行し、旧密度フォールバックを排除するため
   * @param anchor - 基準プレイヤー座標
   * @param anchor.x - 基準X座標
   * @param anchor.y - 基準Y座標
   * @param effectiveZone - 実効ゾーン設定
   * @param biomeSpawn - バイオームスポーン設定
   */
  private spawnAmbientPedestrians(
    anchor: { x: number; y: number },
    effectiveZone: MapZone | null,
    biomeSpawn: BiomeSpawnConfig | undefined,
  ): void {
    if (!biomeSpawn?.ped_counts) return;
    if (!effectiveZone || effectiveZone.ped_density > 0) {
      this.spawnAmbientPedestriansByCounts(anchor, effectiveZone, biomeSpawn.ped_counts);
    }
  }

  /**
   * 現在の生存歩行者ロール別人数を集計する
   * @returns ロール別人数マップと合計人数
   */
  private countAlivePedRoles(): { byRole: Record<keyof BiomePedCounts, number>; total: number } {
    const byRole: Record<keyof BiomePedCounts, number> = {
      civilian: 0,
      cop: 0,
      car_thief: 0,
      mugger: 0,
      side_by_side_walker: 0,
      hansya_member: 0,
    };
    let total = 0;
    for (const p of this.manager.pedestrians) {
      if (!p.alive) continue;
      total++;
      if (p.role in byRole) byRole[p.role as keyof BiomePedCounts]++;
    }
    return { byRole, total };
  }

  /**
   * バイオームのロール別目標人数に従って歩行者 NPC を補充する
   * @param anchor 基準プレイヤー座標
   * @param anchor.x 基準X座標
   * @param anchor.y 基準Y座標
   * @param effectiveZone 実効ゾーン設定
   * @param counts ロール別目標人数
   */
  private spawnAmbientPedestriansByCounts(
    anchor: { x: number; y: number },
    effectiveZone: MapZone | null,
    counts: BiomePedCounts,
  ): void {
    const roles: Array<keyof BiomePedCounts> = [
      'civilian',
      'cop',
      'car_thief',
      'mugger',
      'side_by_side_walker',
      'hansya_member',
    ];
    const { byRole: currentByRole, total } = this.countAlivePedRoles();
    let aliveTotal = total;
    // スクランブル交差点の人だまりの分を上限の内側に空けておく（visual_update_daytime_tokyo_spec §9.3）
    const cap = MAX_AMBIENT_PEDS - this.manager.scrambleCrowd.ambientReserve();
    let spawned = 0;
    for (const role of roles) {
      const target = Math.max(0, counts[role]);
      while (currentByRole[role] < target && aliveTotal < cap && spawned < 12) {
        if (!this.trySpawnSingleAmbientPedestrian(anchor, effectiveZone, undefined, spawned, role as NpcPedRole)) break;
        currentByRole[role]++;
        aliveTotal++;
        spawned++;
      }
    }
  }

  /**
   * 周囲歩道・公園タイルへ歩行者NPC1人のスポーンを試行する
   * 概要: 最大16回ランダム歩行可能タイルを探索し、可視範囲外であれば歩行者をスポーンする
   * 理由: バイオーム人数指定と従来比率指定のスポーン処理を単一メソッドへ統合し重複を排除するため
   * @param anchor - 基準プレイヤー座標
   * @param anchor.x - 基準X座標
   * @param anchor.y - 基準Y座標
   * @param effectiveZone - 実効ゾーン設定
   * @param biomeSpawn - バイオームスポーン設定
   * @param pIdx - スポーンインデックス
   * @param fixedRole - 固定ロール指定（省略時はゾーン・バイオームから抽選）
   * @returns スポーンに成功したら true
   */
  private trySpawnSingleAmbientPedestrian(
    anchor: { x: number; y: number },
    effectiveZone: MapZone | null,
    biomeSpawn: BiomeSpawnConfig | undefined,
    pIdx: number,
    fixedRole?: NpcPedRole,
  ): boolean {
    if ((fixedRole ?? 'civilian') === 'civilian' && this.trySpawnFromEntrance(anchor)) return true;
    for (let attempt = 0; attempt < 16; attempt++) {
      const seed = this.manager.peekSeq() + pIdx * 23 + attempt + 5;
      const pos = this.findWalkableSpawnPoint(anchor, seed, attempt);
      if (!pos) continue;

      const role =
        fixedRole ?? this.manager.pedManager.pickPedRoleForZone(effectiveZone, (seed * 0.29) % 1, biomeSpawn);
      const gz = role === 'hansya_member' ? this.manager.getHansyaZoneAt(pos.sx, pos.sy) : null;
      const weapon: WeaponId = role === 'cop' || role === 'hansya_member' ? 'pistol' : 'fist';
      const ped = this.manager.spawnPedestrian(role, pos.sx, pos.sy, gz?.id ?? effectiveZone?.hansyaId, weapon);
      ped.angle = this.manager.pedManager.pickSidewalkWalkAngle(pos.tx, pos.ty, seed);
      return true;
    }
    return false;
  }

  /**
   * 店の入口（日除けの下の扉）から一般の歩行者を 1 人出す（見えている所でもよい。外向きに歩き出す）
   * @param anchor 基準プレイヤー座標
   * @param anchor.x 基準X座標
   * @param anchor.y 基準Y座標
   * @returns 出したら true
   */
  private trySpawnFromEntrance(anchor: { x: number; y: number }): boolean {
    if (!this.entranceSpawner.hasEntrances) return false;
    const r1 = this.world.trafficRandom.next();
    const r2 = this.world.trafficRandom.next();
    const e = this.entranceSpawner.pick(anchor.x, anchor.y, this.world.elapsedSec, r1, r2, this.entranceBlocked);
    if (!e) return false;
    const ped = this.manager.spawnPedestrian('civilian', e.spawnX, e.spawnY, undefined, 'fist');
    ped.angle = e.angle;
    return true;
  }

  /**
   * 基準プレイヤー周囲から歩行者スポーン可能な歩道・公園座標を1点評価する
   * 概要: 歩行可能タイルかつ全プレイヤー可視範囲外であればワールド・タイル座標を返す
   * 理由: 試行ループ内のタイル検証を分離し trySpawnSingleAmbientPedestrian の複雑度を下げるため
   * @param anchor - 基準プレイヤー座標
   * @param anchor.x - 基準X座標
   * @param anchor.y - 基準Y座標
   * @param seed - 乱数シード
   * @param attempt - 試行回数
   * @returns 座標情報（不適格なら null）
   */
  private findWalkableSpawnPoint(
    anchor: { x: number; y: number },
    seed: number,
    attempt: number,
  ): { tx: number; ty: number; sx: number; sy: number } | null {
    const map = this.world.map;
    const coord = this.pickRandomTileAroundAnchor(anchor, seed, attempt, 2.399, 11, 5, PED_SPAWN_MAX_DIST);
    if (!coord) return null;
    const { tx, ty, idx } = coord;
    if (map.tiles[idx] !== TileType.SIDEWALK && map.tiles[idx] !== TileType.PARK) return null;
    const sx = (tx + 0.5) * map.tileSize;
    const sy = (ty + 0.5) * map.tileSize;
    if (!this.world.isOutsideAllPlayersVisibility(sx, sy)) return null;
    return { tx, ty, sx, sy };
  }

  /**
   * バス停付近への路線バス動的スポーン試行
   * 概要: 生存プレイヤーがバス停に接近しており、稼働バスが上限未満であれば付近の道路へバスを出現させる
   * 理由: バス停周辺でバス利用の機会を自然に演出するため
   */
  /**
   * 稼働中の路線バス台数を数える。
   * @returns 未爆発のバス台数
   */
  private countActiveBuses(): number {
    let activeBuses = 0;
    for (const v of this.world.vehicles.values()) {
      if (v.category === 'bus' && !v.exploded) activeBuses++;
    }
    return activeBuses;
  }

  /**
   * 指定座標から半径以内に生存プレイヤーが存在するか判定する。
   * @param x 中心X座標
   * @param y 中心Y座標
   * @param radiusSq 半径の2乗
   * @returns 存在すれば true
   */
  private hasAlivePlayerNear(x: number, y: number, radiusSq: number): boolean {
    for (const p of this.world.players.values()) {
      if (!p.alive) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      if (dx * dx + dy * dy < radiusSq) return true;
    }
    return false;
  }

  /**
   * バス停付近への路線バス動的スポーン試行
   */
  private trySpawnBusNearBusStop(): void {
    if (this.countActiveBuses() >= 2) return;

    for (const fac of this.world.map.facilityZones) {
      if (fac.kind !== 'bus_stop') continue;
      if (!this.hasAlivePlayerNear(fac.x, fac.y, 55 * 55)) continue;

      const spawn = this.findBusSpawnPointNearStop(fac.x, fac.y);
      if (spawn) {
        this.spawnNpcVehicle('bus', spawn.x, spawn.y, spawn.angle, 'bus_driver', true);
        return;
      }
    }
  }

  /**
   * バス停付近の可視範囲外道路タイルを探索してバススポーン座標・角度を返す
   * 概要: バス停中心から半径1〜10タイルを同心円状に走査し最初の適合タイルを返す
   * 理由: 多重探索ループを分離し trySpawnBusNearBusStop の複雑度を下げるため
   * @param stopX - バス停X座標
   * @param stopY - バス停Y座標
   * @returns スポーン座標・角度（見つからない場合は null）
   */
  private findBusSpawnPointNearStop(stopX: number, stopY: number): { x: number; y: number; angle: number } | null {
    const tx = Math.floor(stopX / this.world.map.tileSize);
    const ty = Math.floor(stopY / this.world.map.tileSize);
    for (let radius = 1; radius <= 10; radius++) {
      const found = this.findBusSpawnTileOnRing(tx, ty, radius);
      if (found) return found;
    }
    return null;
  }

  /**
   * 指定半径リング上のバススポーン適合道路タイルを探索する
   * 概要: チェビシェフ距離 radius の外周タイルを走査し最初の可視範囲外道路を返す
   * 理由: リング走査を分離しネストと複雑度を下げるため
   * @param tx - 中心タイルX
   * @param ty - 中心タイルY
   * @param radius - 走査半径
   * @returns スポーン座標・角度（見つからない場合は null）
   */
  private findBusSpawnTileOnRing(
    tx: number,
    ty: number,
    radius: number,
  ): { x: number; y: number; angle: number } | null {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;
        const found = this.evaluateBusSpawnTile(tx + dx, ty + dy);
        if (found) return found;
      }
    }
    return null;
  }

  /**
   * 指定タイルがバススポーンに適した可視範囲外道路か評価する
   * 概要: マップ端除外・道路・非トンネル遮断・視界外を満たせばスポーン座標と進行角を返す
   * 理由: 2重ループ内のタイル検証を抽出し findBusSpawnTileOnRing の複雑度を下げるため
   * @param rx - タイルX
   * @param ry - タイルY
   * @returns スポーン座標・角度（不適格なら null）
   */
  private evaluateBusSpawnTile(rx: number, ry: number): { x: number; y: number; angle: number } | null {
    const map = this.world.map;
    if (rx <= 2 || ry <= 2 || rx >= map.width - 2 || ry >= map.height - 2) return null;
    const i = ry * map.width + rx;
    if (map.tiles[i] !== TileType.ROAD || map.tunnelBlockers[i] !== 0) return null;
    const sx = (rx + 0.5) * map.tileSize;
    const sy = (ry + 0.5) * map.tileSize;
    if (!this.world.isOutsideAllPlayersVisibility(sx, sy)) return null;
    return { x: sx, y: sy, angle: chooseNextDirectionAngle(map.roadArrows[i], 0, false, 0.2) };
  }

  /**
   * 単一NPC車両のAI操縦更新
   * 概要: タイマー減算・特別状態・反社勢交戦・通常巡航またはミッション追従を順に評価して車両を操縦する
   * 理由: 車両の役割や状況に応じた一貫したAI運転ステートマシンを実行するため
   * @param v - 更新対象のNPC車両エンティティ
   * @param dt - 経過時間（秒）
   */
  private updateNpcVehicle(v: VehicleActor, dt: number): void {
    const ai = v.aiDriver;
    if (!ai) return;
    ai.stateTimer = Math.max(0, ai.stateTimer - dt);
    if (ai.stopLineCooldown > 0) ai.stopLineCooldown = Math.max(0, ai.stopLineCooldown - dt);

    if (this.shouldSkipNormalAiDrive(v)) {
      return;
    }
    if (this.handleSpecialAiStates(v, dt)) {
      return;
    }
    if (ai.role === 'hansya' && ai.hansyaId && this.tryHansyaVehicleEngagement(v, ai.hansyaId)) {
      return;
    }
    if (v.jammedAccelerator) {
      this.applyJammedAccelerator(v);
      return;
    }
    if (ai.state === 'braking_stop' && this.updateBrakingStopVehicle(v, dt)) {
      return;
    }
    if (this.shouldYieldToNearbySiren(v, dt)) {
      return;
    }

    this.driveNpcVehicleForward(v, dt);
  }

  /**
   * 車両炎上・衝突反作用・警察追跡中のため通常AI運転をスキップすべきか処理する
   * 概要: 炎上時の降車、衝突反作用中の慣性維持、警察追跡の委譲を判定する
   * 理由: 事前ガードをまとめて updateNpcVehicle の複雑度を下げるため
   * @param v - NPC車両
   * @returns このフレームの更新を終了すべきなら true
   */
  private shouldSkipNormalAiDrive(v: VehicleActor): boolean {
    const ai = v.aiDriver;
    if (!ai) return true;
    if (isVehicleBurningOut(v)) {
      // 耐久度 0 で炎上した車両は操作できない。運転手は逃げ出す（visual_update_daytime_tokyo_spec §8.4）
      if (!ai.stayInCar) this.manager.pedManager.ejectDriverAsPedestrian(v, 'flee', null);
      v.throttleActive = false;
      v.braking = false;
      return true;
    }
    if (v.isBurning && !ai.stayInCar) {
      this.manager.pedManager.ejectDriverAsPedestrian(v, 'flee', null);
      return true;
    }
    if ((v.collisionRecoilTimer ?? 0) > 0 && ai.avoidanceMode !== 'reverse') {
      v.throttleActive = false;
      v.braking = false;
      return true;
    }
    return Boolean(v.isPoliceNpc && v.policeTargetId);
  }

  /**
   * 緊急車両の現場撤収・緊急出動状態を処理する
   * 概要: leaving_scene または responding_emergency 状態の場合に専用移動・展開を行う
   * 理由: 緊急車両の状態分岐を分離し updateNpcVehicle の複雑度を下げるため
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   * @returns 専用状態として処理完了した場合は true
   */
  private handleSpecialAiStates(v: VehicleActor, dt: number): boolean {
    const ai = v.aiDriver;
    if (!ai) return false;
    if (ai.state === 'leaving_scene') {
      this.updateLeavingSceneVehicle(v, dt);
      return true;
    }
    if (ai.state === 'responding_emergency' && ai.targetX !== undefined && ai.targetY !== undefined) {
      return this.updateRespondingEmergencyVehicle(v, dt);
    }
    return false;
  }

  /**
   * 現場対応を完了して撤収中の緊急車両を更新する
   * 概要: 生存プレイヤーから離れる方向へ走行し、十分遠ざかるかマップ端でデスポーンする
   * 理由: 撤収ループと移動処理を分離し複雑度を下げるため
   * @param v - 緊急車両
   * @param dt - 経過時間（秒）
   */
  private updateLeavingSceneVehicle(v: VehicleActor, dt: number): void {
    v.sirenActive = false;
    v.braking = false;
    let nearestPlayer: PlayerEntity | null = null;
    let minDistSq = Number.POSITIVE_INFINITY;
    for (const p of this.world.players.values()) {
      if (!p.alive) continue;
      const dx = p.x - v.x;
      const dy = p.y - v.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < minDistSq) {
        minDistSq = dSq;
        nearestPlayer = p;
      }
    }
    if (!nearestPlayer) {
      this.world.vehicles.delete(v.id);
      return;
    }
    const minDist = Math.sqrt(minDistSq);

    const mapMaxX = this.world.map.width * this.world.map.tileSize;
    const mapMaxY = this.world.map.height * this.world.map.tileSize;
    const nearMapEdge = v.x < 4 || v.y < 4 || v.x > mapMaxX - 4 || v.y > mapMaxY - 4;
    if (minDist > EMERGENCY_OFFSCREEN_DESPAWN_DIST || nearMapEdge) {
      this.world.vehicles.delete(v.id);
      return;
    }

    const awayAngle = Math.atan2(v.y - nearestPlayer.y, v.x - nearestPlayer.x);
    const leaveSpeed = VEHICLES[v.category].maxSpeed * 0.85;
    if (!this.tryObstacleAvoidance(v, dt, leaveSpeed, null, false)) {
      this.steerTowards(v, awayAngle, leaveSpeed, dt);
    }
  }

  /**
   * 緊急現場へ急行中の救急車・消防車を更新する
   * 概要: 現場付近への減速接近・隊員展開・全員帰還後の撤収遷移を処理する
   * 理由: 緊急出動の接近・展開処理を分離し複雑度を下げるため
   * @param v - 緊急車両
   * @param dt - 経過時間（秒）
   * @returns 車両を停止または徐行制御した場合は true
   */
  private updateRespondingEmergencyVehicle(v: VehicleActor, dt: number): boolean {
    const ai = v.aiDriver;
    if (!ai) return false;
    const distToTarget = Math.hypot((ai.targetX ?? v.x) - v.x, (ai.targetY ?? v.y) - v.y);
    const stopDist = v.category === 'ambulance' ? AMBULANCE_STOP_DISTANCE : 5.5;
    let shouldDeployHere = distToTarget < stopDist || ai.crewDeployed;

    if (!shouldDeployHere && v.category === 'ambulance') {
      const approachResult = this.handleAmbulanceSlowApproach(v, distToTarget, stopDist, dt);
      if (approachResult === 'slowing') return true;
      if (approachResult === 'deploy') shouldDeployHere = true;
    }

    if (!shouldDeployHere) return false;

    this.deployOrLeaveEmergencyScene(v, ai, dt);
    return true;
  }

  /**
   * 現場へ到着した緊急車両の隊員展開および任務完了後の撤収遷移を行う
   * @param v - 緊急車両
   * @param ai - AIドライバー状態
   * @param dt - 経過時間（秒）
   */
  private deployOrLeaveEmergencyScene(v: VehicleActor, ai: NonNullable<VehicleActor['aiDriver']>, dt: number): void {
    v.braking = true;
    v.vx *= Math.max(0, 1 - 12 * dt);
    v.vy *= Math.max(0, 1 - 12 * dt);
    if (!ai.crewDeployed) {
      ai.crewDeployed = true;
      this.deployEmergencyVehicleCrew(v);
      return;
    }

    const deployedCrew = this.manager.pedestrians.filter(
      (ped) => ped.alive && ped.sourceVehicleId === v.id && (ped.role === 'paramedic' || ped.role === 'firefighter'),
    );
    if (deployedCrew.length === 0) {
      ai.state = 'leaving_scene';
      v.sirenActive = false;
      v.braking = false;
    }
  }

  /**
   * 救急車が現場へ近接した際の減速接近および停止不能時の展開判定を行う
   * 概要: 減速接近範囲内で経路遮蔽またはタイムアウト時は即展開、そうでなければ徐行する
   * 理由: 救急車固有の接近ロジックを分離し updateRespondingEmergencyVehicle の複雑度を下げるため
   * @param v - 救急車車両
   * @param distToTarget - 現場までの距離
   * @param stopDist - 停止距離
   * @param dt - 経過時間（秒）
   * @returns 判定結果 ('none' | 'slowing' | 'deploy')
   */
  private handleAmbulanceSlowApproach(
    v: VehicleActor,
    distToTarget: number,
    stopDist: number,
    dt: number,
  ): 'none' | 'slowing' | 'deploy' {
    const ai = v.aiDriver;
    if (!ai || ai.targetX === undefined || ai.targetY === undefined) return 'none';
    if (distToTarget >= AMBULANCE_APPROACH_SLOW_DISTANCE + 3.5 && (ai.emergencyApproachTimer ?? 0) <= 0) {
      return 'none';
    }
    ai.emergencyApproachTimer = (ai.emergencyApproachTimer ?? 0) + dt;
    const targetAngle = Math.atan2(ai.targetY - v.y, ai.targetX - v.x);
    const blockedToTarget = this.isPathBlocked(v, targetAngle, 3.6, null).blocked;
    if ((distToTarget < AMBULANCE_APPROACH_SLOW_DISTANCE && blockedToTarget) || ai.emergencyApproachTimer >= 1.8) {
      return 'deploy';
    }
    if (distToTarget < AMBULANCE_APPROACH_SLOW_DISTANCE) {
      const slowSpeed = Math.max(2.0, Math.min(8.0, (distToTarget - stopDist) * 1.5 + 2.0));
      this.steerTowards(v, targetAngle, slowSpeed, dt);
      v.braking = true;
      return 'slowing';
    }
    return 'none';
  }

  /**
   * 到着した救急車・消防車から救命士または消防士を2名展開する
   * 概要: 車両左右側面に2名の緊急隊員歩行NPCをスポーンする
   * 理由: 隊員スポーンループを分離し複雑度を下げるため
   * @param v - 緊急車両
   */
  private deployEmergencyVehicleCrew(v: VehicleActor): void {
    const ai = v.aiDriver;
    if (!ai) return;
    if (v.category === 'ambulance') {
      this.spawnEmergencyCrewPair(v, 'paramedic', 'reviving', PARAMEDIC_REVIVE_INTERVAL_SEC, ai.targetX, ai.targetY);
      return;
    }
    if (v.category === 'firetruck') {
      this.spawnEmergencyCrewPair(v, 'firefighter', 'firefighting', FIREFIGHTER_SCENE_STAY_SEC);
    }
  }

  /**
   * 緊急車両の左右側面から2名の緊急隊員歩行NPCをスポーンする
   * 概要: 救急隊員または消防士を車両両側2.0m地点に配置し初期状態とタイマーを設定する
   * 理由: 救急・消防の重複スポーンループを共通化し deployEmergencyVehicleCrew の複雑度を下げるため
   * @param v - 緊急車両
   * @param role - 隊員ロール
   * @param state - 初期AI状態
   * @param timer - 初期タイマー値
   * @param targetX - 現場目標X座標（任意）
   * @param targetY - 現場目標Y座標（任意）
   */
  private spawnEmergencyCrewPair(
    v: VehicleActor,
    role: 'paramedic' | 'firefighter',
    state: 'reviving' | 'firefighting',
    timer: number,
    targetX?: number,
    targetY?: number,
  ): void {
    v.doorTimer = Math.max(v.doorTimer, 0.4);
    for (const sideOffset of [Math.PI / 2, -Math.PI / 2]) {
      const sideAngle = v.angle + sideOffset;
      const ped = this.manager.spawnPedestrian(role, v.x + Math.cos(sideAngle) * 2.0, v.y + Math.sin(sideAngle) * 2.0);
      ped.state = state;
      ped.timer = timer;
      ped.sourceVehicleId = v.id;
      if (targetX !== undefined) ped.targetX = targetX;
      if (targetY !== undefined) ped.targetY = targetY;
    }
  }

  /**
   * 反社勢車両が敵対プレイヤーを検知した際の停車・降車交戦を処理する
   * 概要: 18m以内の敵対プレイヤーを発見すると停車して友好度に応じた武器で降車交戦する
   * 理由: 反社勢交戦判定を分離しネスト三項演算子を排除するため
   * @param v - 反社勢車両
   * @param hansyaId - 勢力ID
   * @returns 降車交戦を開始した場合は true
   */
  private tryHansyaVehicleEngagement(v: VehicleActor, hansyaId: string): boolean {
    const gz = this.world.map.hansyaZones.find((g) => g.id === hansyaId);
    if (!gz) return false;
    for (const p of this.world.players.values()) {
      if (!p.alive) continue;
      const respect = this.manager.getRespect(p.id, gz.id);
      if (respect < -20 && Math.hypot(p.x - v.x, p.y - v.y) < 18) {
        const weaponId = this.resolveHansyaWeaponByRespect(respect, gz.weapons);
        v.braking = true;
        v.vx = 0;
        v.vy = 0;
        const gm = this.manager.pedManager.ejectDriverAsPedestrian(v, 'combat', p.id);
        if (gm) {
          gm.weaponId = weaponId;
          gm.hansyaId = gz.id;
        }
        return true;
      }
    }
    return false;
  }

  /**
   * プレイヤーへの友好度に応じた反社勢使用武器を決定する
   * 概要: 友好度 -75以下で hate、-45以下で angry、それ以外で basic 武器を返す
   * 理由: ネスト三項演算子を排除し武器選択基準を明確にするため
   * @param respect - 友好度
   * @param weapons - ゾーン武器設定
   * @param weapons.basic - 通常時の武器ID
   * @param weapons.angry - 敵対時の武器ID
   * @param weapons.hate - 憎悪時の武器ID
   * @returns 武器ID
   */
  private resolveHansyaWeaponByRespect(
    respect: number,
    weapons: { basic: WeaponId; angry: WeaponId; hate: WeaponId },
  ): WeaponId {
    if (respect <= -75) return weapons.hate;
    if (respect <= -45) return weapons.angry;
    return weapons.basic;
  }

  /**
   * アクセル全開固定状態の車両を最高速度で直進させる
   * 概要: jammedAccelerator フラグ有効時の速度・スロットル設定を行う
   * 理由: 固定加速処理を分離し updateNpcVehicle を簡潔にするため
   * @param v - NPC車両
   */
  private applyJammedAccelerator(v: VehicleActor): void {
    const spd = this.getEffectiveMaxSpeed(v);
    v.vx = Math.cos(v.angle) * spd;
    v.vy = Math.sin(v.angle) * spd;
    v.braking = false;
    v.throttleActive = true;
  }

  /**
   * 緊急停止状態 (braking_stop) 車両の停止減速および警察車両の巡回復帰を更新する
   * 概要: 降車隊員が全滅した警察車は巡回へ戻り、それ以外は急制動で停止する
   * 理由: 停止状態処理を分離し updateNpcVehicle の複雑度を下げるため
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   * @returns 停止状態を維持した場合は true
   */
  private updateBrakingStopVehicle(v: VehicleActor, dt: number): boolean {
    const ai = v.aiDriver;
    if (!ai) return false;
    if (v.isPoliceNpc && !v.isRoadblock && ai.crewDeployed && !v.policeTargetId) {
      const remainingDeployed = this.manager.pedestrians.some(
        (ped) =>
          ped.alive &&
          ped.sourceVehicleId === v.id &&
          (ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent'),
      );
      if (!remainingDeployed) {
        ai.crewDeployed = false;
        ai.state = 'patrol';
        ai.targetEntityId = null;
        v.sirenActive = false;
        v.braking = false;
        return false;
      }
    }
    v.braking = true;
    v.vx *= Math.max(0, 1 - 12 * dt);
    v.vy *= Math.max(0, 1 - 12 * dt);
    if (Math.hypot(v.vx, v.vy) < 0.3) {
      v.vx = 0;
      v.vy = 0;
    }
    return true;
  }

  /**
   * 通常NPC車両が近隣のサイレン車両に道を譲るべきか判定・減速する
   * 概要: 18m以内にサイレン鳴動中の車両がいれば yielding_to_siren へ遷移して減速停止する
   * 理由: サイレン譲り処理を分離し updateNpcVehicle の複雑度を下げるため
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   * @returns 減速待機した場合は true
   */
  private shouldYieldToNearbySiren(v: VehicleActor, dt: number): boolean {
    const ai = v.aiDriver;
    if (!ai || ai.aggression || v.category === 'ambulance' || v.category === 'firetruck' || v.isPoliceNpc) {
      return false;
    }
    let sirenNear = false;
    const sirens = this.frameCachesReady ? this.sirenVehiclesBuf : this.world.vehicles.values();
    for (const other of sirens) {
      if (other.id === v.id || other.exploded || !other.sirenActive) continue;
      const dx = other.x - v.x;
      const dy = other.y - v.y;
      if (Math.abs(dx) < 18 && Math.abs(dy) < 18 && dx * dx + dy * dy < 324) {
        sirenNear = true;
        break;
      }
    }
    if (sirenNear) {
      ai.state = 'yielding_to_siren';
      v.braking = true;
      v.vx *= Math.max(0, 1 - 5 * dt);
      v.vy *= Math.max(0, 1 - 5 * dt);
      return true;
    }
    if (ai.state === 'yielding_to_siren') {
      ai.state = 'patrol';
    }
    return false;
  }

  /**
   * 障害物回避・道路復帰・ミッション目標追従・通常道路走行を実行する
   * 概要: 前方アクター停止、障害物回避、道路復帰、ミッション追従、道路矢印巡回の順に制御する
   * 理由: 通常走行パイプラインを分離し updateNpcVehicle の複雑度を下げるため
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   */
  /**
   * 障害物回避および道路アライメント・矢印巡回操舵を実行する
   * @param v - NPC車両
   * @param maxSpd - 実効最大速度
   * @param dt - 経過時間（秒）
   * @param isActivePolice - 追跡中の警察車両か
   * @returns いずれかの操舵制御で処理完了した場合は true
   */
  private driveFallbackSteer(v: VehicleActor, maxSpd: number, dt: number, isActivePolice: boolean): boolean {
    const ai = v.aiDriver;
    if (!ai) return false;
    if (this.checkCarThiefGoalReached(v)) {
      return false;
    }
    const excludeVehicleId = this.resolveExcludeVehicleId(ai.targetEntityId);
    if (!isActivePolice && this.tryObstacleAvoidance(v, dt, maxSpd, excludeVehicleId, !ai.aggression)) {
      return true;
    }
    if (ai.state === 'blocked_honking') {
      ai.state = 'patrol';
    }
    if (this.tryDriveCarThiefRoute(v, maxSpd, dt)) {
      return true;
    }
    return this.tryRoadAlignmentOrMissionSteer(v, maxSpd, dt) || this.followRoadTrafficNavigation(v, maxSpd, dt);
  }

  /**
   * car_thief 暴走車両が経路のゴールへ到達したか判定し、到達時は通常走行へ戻す
   * @param v NPC 車両
   * @returns ゴールに到達して暴走を解除した場合は true
   */
  private checkCarThiefGoalReached(v: VehicleActor): boolean {
    const ai = v.aiDriver;
    const route = ai?.thiefRoutePoints;
    if (ai?.role !== 'car_thief' || ai.state !== 'panic_drive' || !route || route.length === 0) {
      return false;
    }
    let idx = ai.thiefRouteIndex ?? 0;
    while (idx < route.length && Math.hypot(route[idx].x - v.x, route[idx].y - v.y) < 6.0) {
      idx++;
    }
    ai.thiefRouteIndex = idx;
    if (idx >= route.length) {
      ai.state = 'patrol';
      ai.role = 'civilian';
      ai.aggression = false;
      ai.isAggressivePersonality = false;
      ai.thiefRoutePoints = undefined;
      ai.thiefRouteIndex = undefined;
      ai.roadAlignTimer = 1.5;
      return true;
    }
    return false;
  }

  /**
   * car_thief 暴走車両をグラフ経路の次ウェイポイントへ操舵する
   * @param v NPC 車両
   * @param maxSpd 最大速度
   * @param dt 経過時間（秒）
   * @returns 経路操舵を行った場合は true
   */
  private tryDriveCarThiefRoute(v: VehicleActor, maxSpd: number, dt: number): boolean {
    const ai = v.aiDriver;
    const route = ai?.thiefRoutePoints;
    if (ai?.role !== 'car_thief' || ai.state !== 'panic_drive' || !route || route.length === 0) {
      return false;
    }
    const idx = ai.thiefRouteIndex ?? 0;
    if (idx >= route.length) return false;
    const wp = route[idx];
    this.steerTowards(v, Math.atan2(wp.y - v.y, wp.x - v.x), maxSpd, dt);
    return true;
  }

  /**
   * NPC車両の通常前進走行を制御する
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   */
  private driveNpcVehicleForward(v: VehicleActor, dt: number): void {
    const ai = v.aiDriver;
    if (!ai) return;
    v.honking = false;
    const maxSpd = this.getEffectiveMaxSpeed(v);
    const isActivePolice = Boolean(v.isPoliceNpc && v.policeTargetId);

    if (!ai.aggression && !isActivePolice && this.hasActorAhead(v)) {
      this.applyBrakingStop(v, dt);
      return;
    }
    ai.laneFallbackTimer = Math.max(0, (ai.laneFallbackTimer ?? 0) - dt);
    // v3 マップの通常走行は車線に沿う（左側通行。npc_vehicle_ai_spec.md §7）
    if (this.canDriveOnLane(v) && this.laneDriver.drive(v, maxSpd, dt)) {
      if (ai.state === 'blocked_honking') ai.state = 'patrol';
      return;
    }
    if (this.driveFallbackSteer(v, maxSpd, dt, isActivePolice)) {
      return;
    }

    v.braking = false;
    v.throttleActive = true;
    v.vx = Math.cos(v.angle) * maxSpd;
    v.vy = Math.sin(v.angle) * maxSpd;
  }

  /**
   * 車線走行の対象か（v3 マップの通常巡回のみ。攻撃的運転・追跡・命令・回避・道路復帰中は従来の操舵）
   * @param v - NPC車両
   * @returns 車線に沿って走らせるなら true
   */
  private canDriveOnLane(v: VehicleActor): boolean {
    const ai = v.aiDriver;
    if (!this.world.laneNetwork || !ai || ai.aggression || v.jammedAccelerator) return false;
    if (v.isPoliceNpc && v.policeTargetId) return false;
    if (ai.missionOrder || (ai.state !== 'patrol' && ai.state !== 'blocked_honking')) return false;
    if ((ai.roadAlignTimer ?? 0) > 0 || (ai.avoidanceMode ?? 'none') !== 'none') return false;
    return (ai.laneFallbackTimer ?? 0) <= 0;
  }

  /**
   * 道路復帰タイマー消化またはミッション命令に基づく操舵を試行する
   * 概要: 道路復帰中なら最寄り道路へ向け、そうでなければミッション命令操舵を実行する
   * 理由: 後半分岐をまとめて driveNpcVehicleForward の複雑度を下げるため
   * @param v - NPC車両
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   * @returns 操舵を完了した場合は true
   */
  private tryRoadAlignmentOrMissionSteer(v: VehicleActor, maxSpd: number, dt: number): boolean {
    const ai = v.aiDriver;
    if (!ai) return false;
    if ((ai.roadAlignTimer ?? 0) > 0) {
      ai.roadAlignTimer = Math.max(0, (ai.roadAlignTimer ?? 0) - dt);
      if (this.alignVehicleToNearestRoad(v, dt, maxSpd)) {
        return true;
      }
    }
    return this.trySteerByMissionOrder(v, maxSpd, dt);
  }

  /**
   * 追跡ターゲットIDから障害物回避で除外すべき車両IDを解決する
   * 概要: ターゲットが車両IDならそのまま、プレイヤーIDなら搭乗車両IDを返す
   * 理由: ネスト三項演算子を排除し対象解決を明確にするため
   * @param targetEntityId - ターゲットエンティティID
   * @returns 除外する車両ID（なければ null）
   */
  private resolveExcludeVehicleId(targetEntityId: string | null | undefined): string | null {
    if (!targetEntityId) return null;
    if (this.world.vehicles.has(targetEntityId)) return targetEntityId;
    return this.world.players.get(targetEntityId)?.vehicleId ?? null;
  }

  /**
   * ミッション命令 (goto_area / follow_car / pursuing) に基づく操舵を試行する
   * 概要: 目標座標や追跡エンティティが指定されている場合に該当方向へ操舵する
   * 理由: ミッション移動分岐を分離し複雑度を下げるため
   * @param v - NPC車両
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   * @returns ミッション操舵を実行した場合は true
   */
  private trySteerByMissionOrder(v: VehicleActor, maxSpd: number, dt: number): boolean {
    const ai = v.aiDriver;
    if (!ai) return false;
    if (ai.missionOrder === 'goto_area' && ai.targetX !== undefined && ai.targetY !== undefined) {
      const dx = ai.targetX - v.x;
      const dy = ai.targetY - v.y;
      if (Math.hypot(dx, dy) < 4.0) {
        v.braking = true;
        v.vx *= 0.5;
        v.vy *= 0.5;
        return true;
      }
      this.steerTowards(v, Math.atan2(dy, dx), maxSpd, dt);
      return true;
    }

    if ((ai.missionOrder === 'follow_car' || ai.state === 'pursuing') && ai.targetEntityId) {
      const targetCar = this.world.vehicles.get(ai.targetEntityId);
      const targetPlayer = this.world.players.get(ai.targetEntityId);
      const tx = targetCar?.x ?? targetPlayer?.x;
      const ty = targetCar?.y ?? targetPlayer?.y;
      if (tx !== undefined && ty !== undefined) {
        this.steerTowards(v, Math.atan2(ty - v.y, tx - v.x), maxSpd, dt);
        return true;
      }
    }
    return false;
  }

  /**
   * 道路矢印・信号・停止線・車線維持に基づく通常巡回ナビゲーションを実行する
   * 概要: 信号停止、左車線合流、交差点分岐、歩道・トンネル回避、車線中心補正を行う
   * 理由: 道路追従ロジックを分離し複雑度を下げるため
   * @param v - NPC車両
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   * @returns 停止または操舵を完了した場合は true
   */
  private followRoadTrafficNavigation(v: VehicleActor, maxSpd: number, dt: number): boolean {
    const map = this.world.map;
    const ai = v.aiDriver;
    if (!ai) return false;
    const tx = Math.floor(v.x / map.tileSize);
    const ty = Math.floor(v.y / map.tileSize);
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;

    const idx = ty * map.width + tx;
    const tileKey = `${tx},${ty}`;
    const stopHandled = ai.stopLineCooldown > 0 || ai.lastTileKey === tileKey;

    if (shouldStopAtSignalOrStopLine(map, v.x, v.y, v.angle, this.world.elapsedSec, ai.aggression, stopHandled)) {
      if (map.stopLines[idx] > 0 && ai.stopLineCooldown <= 0 && ai.lastTileKey !== tileKey) {
        ai.stopLineCooldown = 0.8;
        ai.lastTileKey = tileKey;
      }
      v.braking = true;
      v.vx *= Math.max(0, 1 - 6 * dt);
      v.vy *= Math.max(0, 1 - 6 * dt);
      return true;
    }

    const arrow = map.roadArrows[idx];
    const tileCenterX = (tx + 0.5) * map.tileSize;
    const tileCenterY = (ty + 0.5) * map.tileSize;
    const laneInfo = getSameDirectionLaneInfo(map, v.x, v.y, v.angle);

    if (this.tryMergeToLeftLane(v, laneInfo, arrow, idx, maxSpd, dt)) {
      return true;
    }
    if (this.tryTurnAtRoadArrowTile(v, arrow, tx, ty, tileKey, tileCenterX, tileCenterY, maxSpd, dt)) {
      return true;
    }
    return this.avoidRoadsideOrAlignLane(v, laneInfo, tileCenterX, tileCenterY, maxSpd, dt);
  }

  /**
   * 左側通行維持・最左車線への合流操舵を試行する
   * 概要: 同方向車線から外れている場合、または通常運転でより左側の空き車線がある場合に車線変更する
   * 理由: 車線合流判定を分離し複雑度を下げるため
   * @param v - NPC車両
   * @param laneInfo - 同方向車線情報
   * @param arrow - 道路矢印ビットマスク
   * @param idx - タイル配列インデックス
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   * @returns 合流操舵を行った場合は true
   */
  private tryMergeToLeftLane(
    v: VehicleActor,
    laneInfo: ReturnType<typeof getSameDirectionLaneInfo>,
    arrow: number,
    idx: number,
    maxSpd: number,
    dt: number,
  ): boolean {
    if (!laneInfo.hasLeftLane || !laneInfo.leftLaneCenter) return false;
    const ai = v.aiDriver;
    if (!ai) return false;
    const isSingleArrowTile = arrow > 0 && (arrow & (arrow - 1)) === 0;
    const isNormalTraffic = !ai.aggression && !(v.isPoliceNpc && v.policeTargetId);
    const shouldPreferLeftmost =
      isNormalTraffic &&
      isSingleArrowTile &&
      this.world.map.crosswalks[idx] === 0 &&
      (ai.avoidanceMode ?? 'none') === 'none' &&
      laneInfo.laneIndexFromLeft > 0 &&
      this.isLaneClearForMerge(v, laneInfo.leftLaneCenter, v.angle);

    if (!laneInfo.onSameDirectionLane || shouldPreferLeftmost) {
      const fwdX = -laneInfo.leftDy;
      const fwdY = laneInfo.leftDx;
      const targetX = laneInfo.leftLaneCenter.x + fwdX * this.world.map.tileSize * 1.2;
      const targetY = laneInfo.leftLaneCenter.y + fwdY * this.world.map.tileSize * 1.2;
      this.steerTowards(v, Math.atan2(targetY - v.y, targetX - v.x), maxSpd, dt, 1.5, false);
      return true;
    }
    return false;
  }

  /**
   * 道路矢印タイル進入時の進行方向選択・旋回を実行する
   * 概要: タイル進入時に矢印マスクから次の方向角を決定し、必要なら旋回する
   * 理由: 交差点分岐処理を分離し複雑度を下げるため
   * @param v - NPC車両
   * @param arrow - 道路矢印ビットマスク
   * @param tx - タイルX
   * @param ty - タイルY
   * @param tileKey - タイルキー文字列
   * @param tileCenterX - タイル中心X
   * @param tileCenterY - タイル中心Y
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   * @returns 物理旋回を実行してフレーム終了する場合は true
   */
  private tryTurnAtRoadArrowTile(
    v: VehicleActor,
    arrow: number,
    tx: number,
    ty: number,
    tileKey: string,
    tileCenterX: number,
    tileCenterY: number,
    maxSpd: number,
    dt: number,
  ): boolean {
    const ai = v.aiDriver;
    if (!ai || ai.lastTileKey === tileKey) return false;
    if (arrow <= 0) {
      ai.lastTileKey = tileKey;
      return false;
    }

    const tl = findTrafficLightAt(this.world.map, v.x, v.y);
    const rand = ((this.manager.peekSeq() * 37 + tx * 13 + ty * 7) % 100) / 100;
    const nextAngle = chooseNextDirectionAngle(arrow, v.angle, tl !== null, rand);
    const isTurn = Math.abs(angleDiff(nextAngle, v.angle)) > 0.25;
    const fwdDotCenter = (v.x - tileCenterX) * Math.cos(v.angle) + (v.y - tileCenterY) * Math.sin(v.angle);
    if (isTurn && fwdDotCenter < -0.15) return false;

    ai.lastTileKey = tileKey;
    if (!isTurn) return false;
    if (v.aiControlMode === 'dummy') {
      v.angle = nextAngle;
      return false;
    }
    this.steerTowards(v, nextAngle, maxSpd, dt);
    return true;
  }

  /**
   * 前方の歩道・トンネル回避または現在車線中心への横ズレ補正を行う
   * 概要: 歩道やトンネルブロッカーが前方にあれば旋回し、そうでなければ車線中心へ補正する
   * 理由: 路肩回避と車線維持を分離し複雑度を下げるため
   * @param v - NPC車両
   * @param laneInfo - 同方向車線情報
   * @param tileCenterX - タイル中心X
   * @param tileCenterY - タイル中心Y
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   * @returns 車線中心補正の操舵を行った場合は true
   */
  private avoidRoadsideOrAlignLane(
    v: VehicleActor,
    laneInfo: ReturnType<typeof getSameDirectionLaneInfo>,
    tileCenterX: number,
    tileCenterY: number,
    maxSpd: number,
    dt: number,
  ): boolean {
    const map = this.world.map;
    const ai = v.aiDriver;
    if (!ai) return false;
    const lookX = v.x + Math.cos(v.angle) * map.tileSize * 0.8;
    const lookY = v.y + Math.sin(v.angle) * map.tileSize * 0.8;
    if (
      shouldAvoidSidewalk(map, lookX, lookY, ai.aggression) ||
      isTunnelBlockedForVehicle(map, lookX, lookY, v.category)
    ) {
      v.angle += Math.PI * 0.5 * dt * 2;
      return false;
    }

    if (!laneInfo.onSameDirectionLane || (ai.avoidanceMode ?? 'none') !== 'none') {
      return false;
    }

    const fwdX = -laneInfo.leftDy;
    const fwdY = laneInfo.leftDx;
    const latOffset = (v.x - tileCenterX) * laneInfo.leftDx + (v.y - tileCenterY) * laneInfo.leftDy;
    const cardinalAngle = Math.atan2(fwdY, fwdX);
    if (Math.abs(angleDiff(cardinalAngle, v.angle)) >= 0.35) return false;

    if (Math.abs(latOffset) > 0.03) {
      const aimX = tileCenterX + fwdX * map.tileSize * 1.6;
      const aimY = tileCenterY + fwdY * map.tileSize * 1.6;
      this.steerTowards(v, Math.atan2(aimY - v.y, aimX - v.x), maxSpd, dt, 1.5, false);
      return true;
    }
    if (Math.abs(angleDiff(cardinalAngle, v.angle)) > 0.005) {
      this.steerTowards(v, cardinalAngle, maxSpd, dt, 1.5, false);
      return true;
    }
    return false;
  }

  /**
   * 目標方向角への操舵および速度設定
   * 概要: 車両の旋回速度制限内で目標角度へ向きを合わせ、指定速度の前進ベクトルを設定する
   * 理由: 追跡・回避・車線復帰など全てのAI操舵挙動を共通化するため
   * @param v - 対象車両エンティティ
   * @param desiredAngle - 目標進行方向角（ラジアン）
   * @param speed - 目標走行速度
   * @param dt - 経過時間（秒）
   * @param turnBoost - 旋回速度倍率
   * @param fastGain - 追跡・緊急操舵用の高ゲイン追従を有効にするか（false時はオーバーシュート防止）
   */
  private steerTowards(
    v: VehicleActor,
    desiredAngle: number,
    speed: number,
    dt: number,
    turnBoost = 1.4,
    fastGain = true,
  ): void {
    const diff = angleDiff(desiredAngle, v.angle);
    const maxTurn = VEHICLES[v.category].turnRate * turnBoost * dt;
    const rawStep = fastGain ? diff * 3.0 : diff;
    v.angle += Math.max(-maxTurn, Math.min(maxTurn, rawStep));
    v.braking = false;
    v.throttleActive = true;
    v.vx = Math.cos(v.angle) * speed;
    v.vy = Math.sin(v.angle) * speed;
  }

  /**
   * 車両前方の歩行者・プレイヤー存在判定
   * 概要: 車両前方の進路コリドー内に生存中のプレイヤーまたは非ダウン歩行者がいるか判定する
   * 理由: 通常交通車両が前方の歩行者を轢かずに一時停止できるようにするため
   * @param v - 対象車両エンティティ
   * @returns 前方にアクターが存在すれば true
   */
  private hasActorAhead(v: VehicleActor): boolean {
    const cos = Math.cos(v.angle);
    const sin = Math.sin(v.angle);

    for (const p of this.world.players.values()) {
      if (
        p.alive &&
        !p.vehicleId &&
        Math.abs(p.z - v.z) <= 1.5 &&
        this.isPointInVehicleCorridor(v, p.x, p.y, cos, sin)
      ) {
        return true;
      }
    }
    return this.hasPedestrianAhead(v, cos, sin);
  }

  /**
   * 車両前方コリドー内に生存歩行者がいるかをX座標ソート済み配列で探索する
   * @param v 対象車両
   * @param cos 車両角の cos
   * @param sin 車両角の sin
   * @returns 歩行者がいれば true
   */
  private hasPedestrianAhead(v: VehicleActor, cos: number, sin: number): boolean {
    const peds = this.sortedPedsBuf;
    let lo = 0;
    let hi = peds.length;
    const minX = v.x - 6.5;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (peds[mid].x < minX) lo = mid + 1;
      else hi = mid;
    }
    const maxX = v.x + 6.5;
    for (let i = lo; i < peds.length && peds[i].x <= maxX; i++) {
      const ped = peds[i];
      if (Math.abs(ped.y - v.y) <= 6.5 && this.isPointInVehicleCorridor(v, ped.x, ped.y, cos, sin)) {
        return true;
      }
    }
    return false;
  }

  /**
   * 指定座標が車両前方コリドー内（0.5〜6.0m、左右1.5m以内）にあるか判定する
   * 概要: 車両基準の前方射影距離と横ずれ距離から衝突リスク範囲内かを返す
   * 理由: 前方コリドー判定を共通化し hasActorAhead の複雑度を下げるため
   * @param v - 車両エンティティ
   * @param tx - 対象X座標
   * @param ty - 対象Y座標
   * @param cos - 車両角の cos
   * @param sin - 車両角の sin
   * @returns コリドー内なら true
   */
  private isPointInVehicleCorridor(v: VehicleActor, tx: number, ty: number, cos: number, sin: number): boolean {
    const dx = tx - v.x;
    const dy = ty - v.y;
    const forward = dx * cos + dy * sin;
    const lateral = -dx * sin + dy * cos;
    return forward > 0.5 && forward < 6.0 && Math.abs(lateral) < 1.5;
  }

  /**
   * X座標ソート済み車両配列から指定座標の近傍車両を二分探索で検索する。
   * @param v 自車両
   * @param px 判定X座標
   * @param py 判定Y座標
   * @param minDist 判定距離閾値
   * @param minDistSq 判定距離の2乗
   * @param excludeVehicleId 除外車両ID
   * @returns 接触する他車両（なければ null）
   */
  private findBlockingVehicleInSorted(
    v: VehicleActor,
    px: number,
    py: number,
    minDist: number,
    minDistSq: number,
    excludeVehicleId?: string | null,
  ): VehicleActor | null {
    const list = this.sortedVehiclesBuf;
    const maxX = px + minDist;
    const start = findVehicleLowerBoundX(list, px - minDist);
    for (let i = start; i < list.length; i++) {
      const other = list[i];
      if (other.x > maxX) break;
      if (other.id === v.id || other.id === excludeVehicleId) continue;
      const dy = other.y - py;
      const dx = other.x - px;
      if (Math.abs(dy) < minDist && dx * dx + dy * dy < minDistSq) {
        return other;
      }
    }
    return null;
  }

  /**
   * 指定座標の近傍にいる他車両を探索する。
   * @param v 自車両
   * @param px 判定X座標
   * @param py 判定Y座標
   * @param minDist 判定距離閾値
   * @param excludeVehicleId 除外車両ID
   * @returns 接触する他車両（なければ null）
   */
  private findBlockingVehicleNear(
    v: VehicleActor,
    px: number,
    py: number,
    minDist: number,
    excludeVehicleId?: string | null,
  ): VehicleActor | null {
    const minDistSq = minDist * minDist;
    if (this.frameCachesReady) {
      return this.findBlockingVehicleInSorted(v, px, py, minDist, minDistSq, excludeVehicleId);
    }

    for (const other of this.world.vehicles.values()) {
      if (other.id === v.id || other.id === excludeVehicleId) continue;
      const dx = other.x - px;
      const dy = other.y - py;
      if (Math.abs(dx) < minDist && Math.abs(dy) < minDist && dx * dx + dy * dy < minDistSq) {
        return other;
      }
    }
    return null;
  }

  /**
   * 合流先車線の安全確認
   * 概要: 指定された車線中心から前方数メートルに静的障害物や他車両がないか判定する
   * 理由: 車線変更による追い越し時に他車や壁へ衝突しないようにするため
   * @param v - 自車両エンティティ
   * @param laneCenter - 合流先車線の中心座標
   * @param laneCenter.x - 車線中心のX座標
   * @param laneCenter.y - 車線中心のY座標
   * @param headingAngle - 進行方向角（ラジアン）
   * @param excludeVehicleId - 判定から除外する車両ID（任意）
   * @returns 合流可能であれば true
   */
  private isLaneClearForMerge(
    v: VehicleActor,
    laneCenter: { x: number; y: number },
    headingAngle: number,
    excludeVehicleId?: string | null,
  ): boolean {
    const cos = Math.cos(headingAngle);
    const sin = Math.sin(headingAngle);
    for (const d of [0, 2.5, 5.5]) {
      const px = laneCenter.x + cos * d;
      const py = laneCenter.y + sin * d;
      if (this.isStaticRoadBlockedAt(v, px, py)) return false;
      if (this.findBlockingVehicleNear(v, px, py, 2.2, excludeVehicleId)) return false;
    }
    return true;
  }

  /**
   * 指定角度・距離範囲の経路障害物判定
   * 概要: 自車位置から指定角度方向へ段階的にサンプリングし、静的障害物や他車両の有無・種別を返す
   * 理由: 前方障害物検知や左右迂回候補・後退余地の判定を共通化するため
   * @param v - 自車両エンティティ
   * @param angle - 走査角度（ラジアン）
   * @param maxDist - 最大走査距離
   * @param excludeVehicleId - 判定から除外する車両ID（任意）
   * @returns 障害物判定結果オブジェクト
   */
  private isPathBlocked(
    v: VehicleActor,
    angle: number,
    maxDist: number,
    excludeVehicleId?: string | null,
  ): {
    blocked: boolean;
    staticOnly: boolean;
    occupiedVehicleAhead: boolean;
    oppositeOccupiedVehicleAhead: boolean;
    oppositeVehicle?: VehicleActor | null;
  } {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const steps = [2.4, 4.0, maxDist].filter((d) => d <= maxDist + 0.01);
    for (const d of steps) {
      const px = v.x + cos * d;
      const py = v.y + sin * d;
      if (this.isStaticRoadBlockedAt(v, px, py)) {
        return {
          blocked: true,
          staticOnly: true,
          occupiedVehicleAhead: false,
          oppositeOccupiedVehicleAhead: false,
          oppositeVehicle: null,
        };
      }
      const other = this.findBlockingVehicleNear(v, px, py, 2.0, excludeVehicleId);
      if (other) {
        const occupied = other.driverId !== null;
        const opposite = occupied && Math.abs(angleDiff(other.angle, v.angle)) > Math.PI * 0.6;
        return {
          blocked: true,
          staticOnly: false,
          occupiedVehicleAhead: occupied,
          oppositeOccupiedVehicleAhead: opposite,
          oppositeVehicle: opposite ? other : null,
        };
      }
    }
    return {
      blocked: false,
      staticOnly: false,
      occupiedVehicleAhead: false,
      oppositeOccupiedVehicleAhead: false,
      oppositeVehicle: null,
    };
  }

  /**
   * 通行可能な迂回方向の探索
   * 概要: 車線制限の有無に応じて同方向車線または斜め前方の空き方向を探索して返す
   * 理由: 通常交通の車線内追い越しと緊急・追跡車両の自由迂回を切り替えて処理するため
   * @param v - 自車両エンティティ
   * @param excludeVehicleId - 判定から除外する車両ID（任意）
   * @param restrictToSameDirectionLanes - 同方向車線のみに迂回を制限するかどうか
   * @returns 迂回方向情報（見つからない場合は null）
   */
  private findOpenDetourSide(
    v: VehicleActor,
    excludeVehicleId?: string | null,
    restrictToSameDirectionLanes = false,
  ): { side: -1 | 1; offsetAngle: number; laneCenter?: { x: number; y: number } } | null {
    if (restrictToSameDirectionLanes) {
      const laneInfo = getSameDirectionLaneInfo(this.world.map, v.x, v.y, v.angle);
      const laneDetour = this.findSameDirectionLaneDetour(v, laneInfo, excludeVehicleId);
      if (laneDetour) return laneDetour;
      if (laneInfo.onSameDirectionLane) return null;
    }
    return this.findAngledDetourSide(v, excludeVehicleId);
  }

  /**
   * 同方向車線の中から合流可能な迂回レーンを探索する
   * 概要: 同方向車線にいる場合は左・右の順で空き車線を探し、外れている場合は左車線への復帰を探す
   * 理由: 車線限定迂回ロジックを分離し findOpenDetourSide の複雑度を下げるため
   * @param v - 自車両
   * @param laneInfo - 同方向車線情報
   * @param excludeVehicleId - 除外する車両ID
   * @returns 迂回方向情報（見つからない場合は null）
   */
  private findSameDirectionLaneDetour(
    v: VehicleActor,
    laneInfo: ReturnType<typeof getSameDirectionLaneInfo>,
    excludeVehicleId?: string | null,
  ): { side: -1 | 1; offsetAngle: number; laneCenter?: { x: number; y: number } } | null {
    if (
      laneInfo.hasLeftLane &&
      laneInfo.leftLaneCenter &&
      this.isLaneClearForMerge(v, laneInfo.leftLaneCenter, v.angle, excludeVehicleId)
    ) {
      return { side: -1, offsetAngle: 0.55, laneCenter: laneInfo.leftLaneCenter };
    }
    if (
      laneInfo.onSameDirectionLane &&
      laneInfo.hasRightLane &&
      laneInfo.rightLaneCenter &&
      this.isLaneClearForMerge(v, laneInfo.rightLaneCenter, v.angle, excludeVehicleId)
    ) {
      return { side: 1, offsetAngle: 0.55, laneCenter: laneInfo.rightLaneCenter };
    }
    return null;
  }

  /**
   * 斜め前方角度を走査して障害物のない迂回方向を探索する
   * 概要: 3段階のオフセット角で左右の空き状況を確認し迂回方向を返す
   * 理由: 角度走査ループを分離し findOpenDetourSide の複雑度を下げるため
   * @param v - 自車両
   * @param excludeVehicleId - 除外する車両ID
   * @returns 迂回方向情報（見つからない場合は null）
   */
  private findAngledDetourSide(
    v: VehicleActor,
    excludeVehicleId?: string | null,
  ): { side: -1 | 1; offsetAngle: number } | null {
    for (const off of [0.55, 0.95, 1.3]) {
      const leftClear = !this.isPathBlocked(v, v.angle - off, 4.8, excludeVehicleId).blocked;
      const rightClear = !this.isPathBlocked(v, v.angle + off, 4.8, excludeVehicleId).blocked;
      const resolved = this.resolveDetourSideChoice(v, leftClear, rightClear, off);
      if (resolved) return resolved;
    }
    return null;
  }

  /**
   * 左右の空き状況から迂回方向とオフセット角を決定する
   * 概要: 片側のみ空いていればそちらを、両方空いていれば前回回避方向を優先して返す
   * 理由: 条件分岐を分離し findAngledDetourSide の複雑度を下げるため
   * @param v - 自車両
   * @param leftClear - 左側が通行可能か
   * @param rightClear - 右側が通行可能か
   * @param offsetAngle - オフセット角
   * @returns 選択結果（両方塞がれていれば null）
   */
  private resolveDetourSideChoice(
    v: VehicleActor,
    leftClear: boolean,
    rightClear: boolean,
    offsetAngle: number,
  ): { side: -1 | 1; offsetAngle: number } | null {
    if (!leftClear && !rightClear) return null;
    if (leftClear && !rightClear) return { side: -1, offsetAngle };
    if (rightClear && !leftClear) return { side: 1, offsetAngle };
    const side: -1 | 1 = (v.aiDriver?.avoidanceDir ?? 1) === -1 ? -1 : 1;
    return { side, offsetAngle };
  }

  /**
   * 後退切り返し操舵の適用
   * 概要: 後方の安全を確認しつつ、指定方向へ旋回しながら後退速度ベクトルを適用する
   * 理由: 前方が完全に塞がれた車両がバックで切り返して脱出できるようにするため
   * @param v - 自車両エンティティ
   * @param dt - 経過時間（秒）
   * @param maxSpd - 車両の最大速度
   * @param dir - 切り返し旋回方向（-1 または 1）
   * @param excludeVehicleId - 後方判定から除外する車両ID（任意）
   */
  private applyReverseTurn(
    v: VehicleActor,
    dt: number,
    maxSpd: number,
    dir: -1 | 1,
    excludeVehicleId?: string | null,
  ): void {
    const backBlocked = this.isPathBlocked(v, v.angle + Math.PI, 2.5, excludeVehicleId).blocked;
    const revSpeed = backBlocked ? 0 : Math.min(maxSpd * 0.55, 7.5);
    const turnRate = VEHICLES[v.category].turnRate * 1.4;
    v.angle += dir * turnRate * dt;
    v.braking = false;
    v.throttleActive = false;
    v.vx = -Math.cos(v.angle) * revSpeed;
    v.vy = -Math.sin(v.angle) * revSpeed;
  }

  /**
   * 車両の障害物回避ステートマシン実行
   * 概要: 進行中の回避行動の継続、または新規障害物検知時のクラクション待機・迂回・バック切り返しを行う
   * 理由: スタック防止と交通秩序の維持を両立した障害物回避を実現するため
   * @param v - 自車両エンティティ
   * @param dt - 経過時間（秒）
   * @param maxSpd - 車両の最大速度
   * @param excludeVehicleId - 判定から除外する車両ID（任意）
   * @param waitHonkBeforeAvoid - 回避前にクラクションを鳴らして待機するか
   * @returns 回避または待機処理を実行した場合は true
   */
  tryObstacleAvoidance(
    v: VehicleActor,
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
    waitHonkBeforeAvoid: boolean,
  ): boolean {
    const ai = v.aiDriver;
    if (!ai) return false;

    if (ai.avoidanceMode === 'reverse' && (ai.avoidanceTimer ?? 0) > 0) {
      return this.continueReverseAvoidance(v, dt, maxSpd, excludeVehicleId);
    }
    if (ai.avoidanceMode === 'detour' && (ai.avoidanceTimer ?? 0) > 0) {
      this.continueDetourAvoidance(v, dt, maxSpd, excludeVehicleId, waitHonkBeforeAvoid);
      return true;
    }

    const check = this.isPathBlocked(v, v.angle, 5.5, excludeVehicleId);
    if (!check.blocked) {
      ai.blockedTime = 0;
      ai.avoidanceMode = 'none';
      ai.avoidanceLaneX = undefined;
      ai.avoidanceLaneY = undefined;
      return false;
    }

    this.handleNewlyBlockedVehicle(v, check, dt, maxSpd, excludeVehicleId, waitHonkBeforeAvoid);
    return true;
  }

  /**
   * 継続中のバック切り返し回避を更新する
   * 概要: タイマーを減算しながら後退旋回し、満了時に道路復帰フェーズへ戻す
   * 理由: バック回避継続処理を分離し tryObstacleAvoidance の複雑度を下げるため
   * @param v - 自車両
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @param excludeVehicleId - 除外する車両ID
   * @returns 回避継続中なら true
   */
  private continueReverseAvoidance(
    v: VehicleActor,
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
  ): boolean {
    const ai = v.aiDriver;
    if (!ai) return false;
    ai.avoidanceTimer = Math.max(0, (ai.avoidanceTimer ?? 0) - dt);
    const dir: -1 | 1 = ai.avoidanceDir ?? 1;
    this.applyReverseTurn(v, dt, maxSpd, dir, excludeVehicleId);
    if (ai.avoidanceTimer <= 0) {
      ai.avoidanceMode = 'none';
      ai.blockedTime = 0;
      ai.roadAlignTimer = 2.0;
    }
    return true;
  }

  /**
   * 継続中の迂回走行を更新する
   * 概要: 元の進行方向が開通したか確認しつつ迂回角へ操舵し、塞がれた場合は再探索またはバックへ切り替える
   * 理由: 迂回継続処理を分離し tryObstacleAvoidance の複雑度を下げるため
   * @param v - 自車両
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @param excludeVehicleId - 除外する車両ID
   * @param waitHonkBeforeAvoid - 通常交通として車線基準追従するか
   */
  private continueDetourAvoidance(
    v: VehicleActor,
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
    waitHonkBeforeAvoid: boolean,
  ): void {
    const ai = v.aiDriver;
    if (!ai) return;
    ai.avoidanceTimer = Math.max(0, (ai.avoidanceTimer ?? 0) - dt);
    const dir: -1 | 1 = ai.avoidanceDir ?? 1;
    const baseAngle = ai.avoidanceBaseAngle ?? v.angle;
    const detourAngle = this.computeDetourTargetAngle(v, baseAngle, dir, waitHonkBeforeAvoid);

    if (ai.avoidanceTimer < 0.35 && !this.isPathBlocked(v, baseAngle, 4.8, excludeVehicleId).blocked) {
      this.steerTowards(v, baseAngle, Math.min(maxSpd, 10), dt);
      this.finishDetourIfExpired(ai);
      return;
    }

    if (!this.isPathBlocked(v, detourAngle, 2.8, excludeVehicleId).blocked) {
      this.steerTowards(v, detourAngle, Math.min(maxSpd, 10), dt, 2.2);
      this.finishDetourIfExpired(ai);
      return;
    }

    this.fallbackDetourOrReverse(v, dir, dt, maxSpd, excludeVehicleId, waitHonkBeforeAvoid);
  }

  /**
   * 迂回中に再度経路が塞がれた場合の再迂回またはバック切り返しへのフォールバックを実行する
   * 概要: 別の空き迂回方向が見つかればそちらへ操舵し、なければバック回避へ移行する
   * 理由: フォールバック分岐を分離し continueDetourAvoidance の複雑度を下げるため
   * @param v - 自車両
   * @param dir - 現在の回避左右符号
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @param excludeVehicleId - 除外する車両ID
   * @param waitHonkBeforeAvoid - 車線限定するか
   */
  private fallbackDetourOrReverse(
    v: VehicleActor,
    dir: -1 | 1,
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
    waitHonkBeforeAvoid: boolean,
  ): void {
    const ai = v.aiDriver;
    if (!ai) return;
    const nextDetour = this.findOpenDetourSide(v, excludeVehicleId, waitHonkBeforeAvoid);
    if (nextDetour) {
      ai.avoidanceDir = nextDetour.side;
      ai.avoidanceTargetAngle = v.angle + nextDetour.side * nextDetour.offsetAngle;
      ai.avoidanceLaneX = nextDetour.laneCenter?.x;
      ai.avoidanceLaneY = nextDetour.laneCenter?.y;
      this.steerTowards(v, ai.avoidanceTargetAngle, Math.min(maxSpd, 9), dt, 2.2);
      return;
    }

    ai.avoidanceMode = 'reverse';
    ai.avoidanceTimer = 0.9;
    ai.avoidanceDir = dir;
    ai.avoidanceLaneX = undefined;
    ai.avoidanceLaneY = undefined;
    this.applyReverseTurn(v, dt, maxSpd, dir, excludeVehicleId);
  }

  /**
   * 継続中迂回の目標進行角を算出する
   * 概要: 車線中心基準点がある場合はその延長線角、それ以外は記録済み迂回角を返す
   * 理由: 迂回角計算を分離し continueDetourAvoidance の複雑度を下げるため
   * @param v - 自車両
   * @param baseAngle - 回避開始時の基準角
   * @param dir - 回避左右符号
   * @param waitHonkBeforeAvoid - 車線基準追従するか
   * @returns 目標迂回角
   */
  private computeDetourTargetAngle(
    v: VehicleActor,
    baseAngle: number,
    dir: -1 | 1,
    waitHonkBeforeAvoid: boolean,
  ): number {
    const ai = v.aiDriver;
    if (!ai) return v.angle;
    if (waitHonkBeforeAvoid && ai.avoidanceLaneX !== undefined && ai.avoidanceLaneY !== undefined) {
      const fx = Math.cos(baseAngle);
      const fy = Math.sin(baseAngle);
      const proj = (v.x - ai.avoidanceLaneX) * fx + (v.y - ai.avoidanceLaneY) * fy;
      const targetX = ai.avoidanceLaneX + fx * (proj + 4.5);
      const targetY = ai.avoidanceLaneY + fy * (proj + 4.5);
      return Math.atan2(targetY - v.y, targetX - v.x);
    }
    return ai.avoidanceTargetAngle ?? v.angle + dir * 0.65;
  }

  /**
   * 迂回タイマー満了時に回避状態をリセットして道路復帰へ移行する
   * 概要: avoidanceTimer <= 0 なら回避フラグを初期化し roadAlignTimer を設定する
   * 理由: 迂回終了時の共通リセット処理をまとめるため
   * @param ai - AIドライバー状態
   */
  private finishDetourIfExpired(ai: NonNullable<VehicleActor['aiDriver']>): void {
    if ((ai.avoidanceTimer ?? 0) > 0) return;
    ai.avoidanceMode = 'none';
    ai.avoidanceLaneX = undefined;
    ai.avoidanceLaneY = undefined;
    ai.blockedTime = 0;
    ai.roadAlignTimer = 2.0;
  }

  /**
   * 対向車両と正面対向で進めない場合の右側迂回または譲り合い待機を処理する
   * @param v 自車両
   * @param check 経路障害物判定結果
   * @param check.oppositeOccupiedVehicleAhead 対向車両が前方にいるか
   * @param check.oppositeVehicle 対向車両エンティティ
   * @param dt 経過時間（秒）
   * @param maxSpd 最大速度
   * @param excludeVehicleId 除外する車両ID
   * @param waitHonkBeforeAvoid 通常交通のクラクション待機を行うか
   * @returns 迂回または待機を適用した場合は true
   */
  private tryHandleOppositeVehicleBlocked(
    v: VehicleActor,
    check: { oppositeOccupiedVehicleAhead: boolean; oppositeVehicle?: VehicleActor | null },
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
    waitHonkBeforeAvoid: boolean,
  ): boolean {
    if (!check.oppositeOccupiedVehicleAhead) return false;
    if (waitHonkBeforeAvoid && this.tryRightDetourForOppositeTraffic(v, dt, maxSpd, excludeVehicleId)) {
      return true;
    }
    const ai = v.aiDriver;
    if (ai && check.oppositeVehicle && !this.shouldYieldByBacking(v, check.oppositeVehicle, excludeVehicleId)) {
      ai.state = 'blocked_honking';
      v.honking = (ai.blockedTime ?? 0) < 1.0;
      this.applyBrakingStop(v, dt);
      return true;
    }
    return false;
  }

  /**
   * 正面対向時に自車がバックして道を譲るべきか判定する
   * @param v 自車両
   * @param other 対向車両
   * @param excludeVehicleId 除外する車両ID
   * @returns 自車がバックして譲るべきなら true
   */
  private shouldYieldByBacking(
    v: VehicleActor,
    other: VehicleActor,
    excludeVehicleId: string | null | undefined,
  ): boolean {
    if (other.aiDriver?.avoidanceMode === 'reverse') return false;
    if (!other.isNpc && other.driverId) return true;
    const myBackClear = !this.isPathBlocked(v, v.angle + Math.PI, 3.0, excludeVehicleId).blocked;
    const otherBackClear = !this.isPathBlocked(other, other.angle + Math.PI, 3.0, v.id).blocked;
    if (myBackClear !== otherBackClear) return myBackClear;
    return v.id < other.id;
  }

  /**
   * 新たに前方障害物を検知した際のクラクション待機・迂回開始・バック開始を処理する
   * 概要: 先行車待機・対向車右避け・一時クラクション後、迂回またはバック切り返しを開始する
   * 理由: 新規障害物対応を分離し tryObstacleAvoidance の複雑度を下げるため
   * @param v - 自車両
   * @param check - 経路障害物判定結果
   * @param check.blocked - 障害物によって経路が塞がれているか
   * @param check.staticOnly - 静的障害物のみによる遮蔽か
   * @param check.occupiedVehicleAhead - 前方にドライバー搭乗中車両がいるか
   * @param check.oppositeOccupiedVehicleAhead - 前方に対向のドライバー搭乗中車両がいるか
   * @param check.oppositeVehicle - 前方の対向車両エンティティ
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @param excludeVehicleId - 除外する車両ID
   * @param waitHonkBeforeAvoid - 通常交通のクラクション待機を行うか
   */
  private handleNewlyBlockedVehicle(
    v: VehicleActor,
    check: {
      blocked: boolean;
      staticOnly: boolean;
      occupiedVehicleAhead: boolean;
      oppositeOccupiedVehicleAhead: boolean;
      oppositeVehicle?: VehicleActor | null;
    },
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
    waitHonkBeforeAvoid: boolean,
  ): void {
    const ai = v.aiDriver;
    if (!ai) return;
    ai.blockedTime = (ai.blockedTime ?? 0) + dt;

    if (waitHonkBeforeAvoid && check.occupiedVehicleAhead && !check.oppositeOccupiedVehicleAhead) {
      ai.state = 'blocked_honking';
      v.honking = ai.blockedTime < 1.2;
      this.applyBrakingStop(v, dt);
      return;
    }

    if (this.tryHandleOppositeVehicleBlocked(v, check, dt, maxSpd, excludeVehicleId, waitHonkBeforeAvoid)) {
      return;
    }

    if (waitHonkBeforeAvoid && !check.staticOnly && ai.blockedTime < 0.85) {
      ai.state = 'blocked_honking';
      v.honking = true;
      v.braking = true;
      v.vx *= Math.max(0, 1 - 7 * dt);
      v.vy *= Math.max(0, 1 - 7 * dt);
      return;
    }

    const detour = this.findOpenDetourSide(v, excludeVehicleId, waitHonkBeforeAvoid);
    if (detour) {
      this.startDetourAvoidance(v, detour.side, detour.offsetAngle, detour.laneCenter, maxSpd, dt);
      return;
    }

    const backLeftClear = !this.isPathBlocked(v, v.angle + Math.PI - 0.6, 3.5, excludeVehicleId).blocked;
    const backRightClear = !this.isPathBlocked(v, v.angle + Math.PI + 0.6, 3.5, excludeVehicleId).blocked;
    this.beginReverseAvoidance(v, ai, backLeftClear && !backRightClear ? -1 : 1, dt, maxSpd, excludeVehicleId);
  }

  /**
   * バック切り返し回避モードを開始し初期旋回を適用する
   * 概要: aiDriver の回避状態を reverse に設定して後退旋回を開始する
   * 理由: handleNewlyBlockedVehicle の認知的複雑度を下げるため
   * @param v - 自車両
   * @param ai - AIドライバー状態
   * @param dir - 後退旋回の左右符号
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @param excludeVehicleId - 除外する車両ID
   */
  private beginReverseAvoidance(
    v: VehicleActor,
    ai: NonNullable<VehicleActor['aiDriver']>,
    dir: -1 | 1,
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
  ): void {
    ai.avoidanceMode = 'reverse';
    ai.avoidanceDir = dir;
    ai.avoidanceLaneX = undefined;
    ai.avoidanceLaneY = undefined;
    ai.avoidanceTimer = 0.9;
    if (ai.state === 'blocked_honking') ai.state = 'patrol';
    this.applyReverseTurn(v, dt, maxSpd, dir, excludeVehicleId);
  }

  /**
   * 対向車を検知した際に右側車線または右前方への迂回を試行する
   * 概要: 右側同方向車線または右斜め前方が空いていれば右側迂回を開始する
   * 理由: 対向車回避処理を分離し handleNewlyBlockedVehicle の複雑度を下げるため
   * @param v - 自車両
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @param excludeVehicleId - 除外する車両ID
   * @returns 右側迂回を開始した場合は true
   */
  private tryRightDetourForOppositeTraffic(
    v: VehicleActor,
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
  ): boolean {
    const laneInfo = getSameDirectionLaneInfo(this.world.map, v.x, v.y, v.angle);
    if (
      laneInfo.hasRightLane &&
      laneInfo.rightLaneCenter &&
      this.isLaneClearForMerge(v, laneInfo.rightLaneCenter, v.angle, excludeVehicleId)
    ) {
      this.startDetourAvoidance(v, 1, 0.55, laneInfo.rightLaneCenter, maxSpd, dt);
      return true;
    }
    for (const off of [0.55, 0.95, 1.3]) {
      if (!this.isPathBlocked(v, v.angle + off, 4.8, excludeVehicleId).blocked) {
        this.startDetourAvoidance(v, 1, off, undefined, maxSpd, dt);
        return true;
      }
    }
    return false;
  }

  /**
   * 迂回モードを開始し最初の操舵を適用する
   * 概要: aiDriver の迂回パラメータを設定して迂回角度へ操舵する
   * 理由: 迂回開始の共通設定処理をまとめるため
   * @param v - 自車両
   * @param side - 左右符号
   * @param offsetAngle - オフセット角
   * @param laneCenter - 目標車線中心座標
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   */
  private startDetourAvoidance(
    v: VehicleActor,
    side: -1 | 1,
    offsetAngle: number,
    laneCenter: { x: number; y: number } | undefined,
    maxSpd: number,
    dt: number,
  ): void {
    const ai = v.aiDriver;
    if (!ai) return;
    ai.avoidanceMode = 'detour';
    ai.avoidanceDir = side;
    ai.avoidanceBaseAngle = v.angle;
    ai.avoidanceTargetAngle = v.angle + side * offsetAngle;
    ai.avoidanceLaneX = laneCenter?.x;
    ai.avoidanceLaneY = laneCenter?.y;
    ai.avoidanceTimer = 1.15;
    if (ai.state === 'blocked_honking') ai.state = 'patrol';
    this.steerTowards(v, ai.avoidanceTargetAngle, Math.min(maxSpd, 10), dt, 2.2);
  }

  /**
   * 最寄り道路への車両向き・位置復帰処理
   * 概要: 回避後の車両が道路上にあれば矢印方向へ向きを戻し、道路外なら最寄り道路中心へ誘導する
   * 理由: 障害物回避で車線から外れた車両がそのまま迷走するのを防ぐため
   * @param v - 自車両エンティティ
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @returns 復帰操舵を実行中の場合は true
   */
  private alignVehicleToNearestRoad(v: VehicleActor, dt: number, maxSpd: number): boolean {
    const ai = v.aiDriver;
    if (!ai) return false;
    const map = this.world.map;
    const tx = Math.floor(v.x / map.tileSize);
    const ty = Math.floor(v.y / map.tileSize);

    const onRoadResult = this.tryAlignOnCurrentRoadTile(v, tx, ty, dt, maxSpd);
    if (onRoadResult !== null) {
      return onRoadResult;
    }

    const nearestRoad = this.findNearestRoadCenterForAlign(v, tx, ty);
    if (nearestRoad) {
      const toRoadAngle = Math.atan2(nearestRoad.y - v.y, nearestRoad.x - v.x);
      this.steerTowards(v, toRoadAngle, Math.min(maxSpd, 11), dt, 2.2);
      return true;
    }

    ai.roadAlignTimer = 0;
    return false;
  }

  /**
   * 現在位置が走行可能道路タイルの場合に道路矢印方向への向き補正を試行する
   * 概要: 道路上で向きがずれていれば補正操舵し true、向きが合っていればタイマーを0にして false を返す
   * 理由: 現在タイル判定を分離し alignVehicleToNearestRoad の複雑度を下げるため
   * @param v - 自車両
   * @param tx - 現在タイルX
   * @param ty - 現在タイルY
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @returns 道路外なら null、道路上なら操舵継続可否
   */
  private tryAlignOnCurrentRoadTile(
    v: VehicleActor,
    tx: number,
    ty: number,
    dt: number,
    maxSpd: number,
  ): boolean | null {
    const map = this.world.map;
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return null;
    const idx = ty * map.width + tx;
    if (map.tiles[idx] !== TileType.ROAD || map.tunnelBlockers[idx] > 0) return null;

    const arrow = map.roadArrows[idx];
    if (arrow > 0) {
      const roadAngle = chooseNextDirectionAngle(arrow, v.angle, false, 0);
      if (Math.abs(angleDiff(roadAngle, v.angle)) > 0.12) {
        this.steerTowards(v, roadAngle, Math.min(maxSpd, 11), dt, 2.0);
        return true;
      }
    }
    if (v.aiDriver) {
      v.aiDriver.roadAlignTimer = 0;
    }
    return false;
  }

  /**
   * 道路復帰用の最寄り道路中心座標探索
   * 概要: 車両の現在タイル周辺を同心円状に半径8タイルまで走査し、最も近い走行可能道路中心を返す
   * 理由: 道路から外れた車両が最も近い車線へスムーズに戻れるようにするため
   * @param v - 自車両エンティティ
   * @param tx - 現在タイルX座標
   * @param ty - 現在タイルY座標
   * @returns 最寄り道路タイルの中心座標（見つからない場合は null）
   */
  private findNearestRoadCenterForAlign(v: VehicleActor, tx: number, ty: number): { x: number; y: number } | null {
    for (let r = 1; r <= 8; r++) {
      const bestOnRing = this.findBestRoadTileOnAlignRing(v, tx, ty, r);
      if (bestOnRing) return bestOnRing;
    }
    return null;
  }

  /**
   * 指定半径リング上の最寄り道路タイル探索
   * 概要: チェビシェフ距離 r の外周タイルから自車に最も近い走行可能道路タイルを返す
   * 理由: 同心円探索の各リング評価を分離して見通しを良くするため
   * @param v - 自車両エンティティ
   * @param tx - 中心タイルX座標
   * @param ty - 中心タイルY座標
   * @param r - 走査リング半径
   * @returns リング内の最寄り道路タイル中心座標（見つからない場合は null）
   */
  private findBestRoadTileOnAlignRing(
    v: VehicleActor,
    tx: number,
    ty: number,
    r: number,
  ): { x: number; y: number } | null {
    let best: { x: number; y: number; dist: number } | null = null;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const cand = this.evaluateRoadAlignTile(v, tx + dx, ty + dy);
        best = this.pickCloserRoadAlignCandidate(best, cand);
      }
    }
    return best ? { x: best.x, y: best.y } : null;
  }

  /**
   * 2つの道路復帰候補タイルからより近い方を返す
   * 概要: 既存最良候補と新規候補の距離を比較して小さい方を返す
   * 理由: 2重ループ内の比較分岐を分離し findBestRoadTileOnAlignRing の複雑度を下げるため
   * @param current - 現在の最良候補
   * @param next - 新規候補
   * @returns より近い候補
   */
  private pickCloserRoadAlignCandidate(
    current: { x: number; y: number; dist: number } | null,
    next: { x: number; y: number; dist: number } | null,
  ): { x: number; y: number; dist: number } | null {
    if (!next) return current;
    if (!current || next.dist < current.dist) return next;
    return current;
  }

  /**
   * 道路復帰候補タイルが走行可能道路か評価して中心座標と距離を返す
   * 概要: マップ境界内・道路・非トンネル遮断であれば中心座標と自車距離を返す
   * 理由: 2重ループ内のタイル検証を抽出し findBestRoadTileOnAlignRing の複雑度を下げるため
   * @param v - 自車両
   * @param rx - 候補タイルX
   * @param ry - 候補タイルY
   * @returns 候補座標と距離（不適格なら null）
   */
  private evaluateRoadAlignTile(
    v: VehicleActor,
    rx: number,
    ry: number,
  ): { x: number; y: number; dist: number } | null {
    const map = this.world.map;
    if (rx < 1 || ry < 1 || rx >= map.width - 1 || ry >= map.height - 1) return null;
    const i = ry * map.width + rx;
    if (map.tiles[i] !== TileType.ROAD || map.tunnelBlockers[i] !== 0) return null;
    const x = (rx + 0.5) * map.tileSize;
    const y = (ry + 0.5) * map.tileSize;
    return { x, y, dist: Math.hypot(x - v.x, y - v.y) };
  }

  /**
   * 特殊車両ギミックの更新
   * 概要: 爆発していない全車両について、TVバン・バス・タクシー固有の挙動を更新する
   * 理由: 毎フレーム特殊車両の付帯機能（アンテナ追従・乗客乗降）を同期させるため
   * @param dt - 経過時間（秒）
   */
  private updateSpecialVehicleFeatures(dt: number): void {
    const church = this.world.map.facilityZones.find((f) => f.kind === 'church');
    for (const v of this.world.vehicles.values()) {
      if (!v.exploded) {
        this.updateSingleSpecialVehicle(v, church, dt);
      }
    }
  }

  /**
   * 特殊車両1台（TVバン・バス・タクシー）の固有ギミックを更新する
   * 概要: TVバンの教会追従アンテナ、バスの停留所乗車、タクシーの乗客乗降運賃を処理する
   * 理由: ループ本体を分離し updateSpecialVehicleFeatures の複雑度を下げるため
   * @param v - 車両エンティティ
   * @param church - 教会施設ゾーン
   * @param dt - 経過時間（秒）
   */
  private updateSingleSpecialVehicle(v: VehicleActor, church: { x: number; y: number } | undefined, dt: number): void {
    if (v.category === 'tv_van' && church) {
      v.antennaAngle = Math.atan2(church.y - v.y, church.x - v.x);
    }
    const speed = Math.hypot(v.vx, v.vy);
    if (v.category === 'bus' && speed < 2.5) {
      this.tryBoardBusPassenger(v);
    }
    if (v.category === 'taxi' && !v.isNpc && v.driverId && speed < 1.5) {
      this.updatePlayerTaxiPassenger(v, dt);
    }
  }

  /**
   * バス停付近で停車・徐行中のバスに待機市民を乗車させる
   * 概要: バス停ゾーン内で6m以内の生存一般NPCがいれば乗客数を増やして徒歩エンティティを終了する
   * 理由: バス乗車処理を分離し updateSpecialVehicleFeatures の複雑度を下げるため
   * @param v - バス車両
   */
  private tryBoardBusPassenger(v: VehicleActor): void {
    if (!(v instanceof TransitVehicle)) return;
    const atBusStop = this.world.map.facilityZones.some(
      (f) => f.kind === 'bus_stop' && Math.hypot(f.x - v.x, f.y - v.y) <= f.radius,
    );
    if (!atBusStop) return;
    const ped = this.findNearbyBoardableCivilian(v.x, v.y, 6.0);
    if (ped) {
      v.passengersCount += 1;
      ped.alive = false;
    }
  }

  /**
   * プレイヤー運転中のタクシーの乗客乗降・運賃加算を更新する
   * 概要: 空車時は5m以内の市民を乗せ、5秒停車維持で降車させて150点加算する
   * 理由: タクシー営業処理を分離し updateSpecialVehicleFeatures の複雑度を下げるため
   * @param v - タクシー車両
   * @param dt - 経過時間（秒）
   */
  private updatePlayerTaxiPassenger(v: VehicleActor, dt: number): void {
    if (!(v instanceof TransitVehicle)) return;
    if (v.passengersCount === 0) {
      const ped = this.findNearbyBoardableCivilian(v.x, v.y, 5.0);
      if (ped) {
        v.passengersCount = 1;
        v.taxiFareTimer = 5.0;
        ped.alive = false;
      }
      return;
    }
    v.taxiFareTimer -= dt;
    if (v.taxiFareTimer <= 0) {
      v.passengersCount = 0;
      v.taxiFareTimer = 0;
      if (v.driverId) {
        this.world.rules.addActionPoints(v.driverId, 150);
      }
    }
  }

  /**
   * 指定座標の近くにいる乗車可能な一般市民NPCを検索する
   * 概要: 生存中・非ダウン・一般市民ロールかつ距離以内の最初の歩行NPCを返す
   * 理由: バスとタクシーの市民探索ループを共通化し重複と複雑度を排除するため
   * @param x - 基準X座標
   * @param y - 基準Y座標
   * @param maxDist - 最大距離
   * @returns 見つかった一般市民NPC（なければ null）
   */
  private findNearbyBoardableCivilian(x: number, y: number, maxDist: number) {
    for (const ped of this.manager.pedestrians) {
      if (!ped.alive || ped.role !== 'civilian' || ped.downed) continue;
      if (Math.hypot(ped.x - x, ped.y - y) < maxDist) {
        return ped;
      }
    }
    return null;
  }

  // --- エンジン側のNPC運転・行動AI制御コマンド群 ---

  /**
   * 車両へのAIドライバー存在保証
   * 概要: 指定車両に aiDriver が未設定であればデフォルトの民間ドライバーを付与して返す
   * 理由: エンジン制御コマンドがダミー車両や無登録車両に対しても安全に動作するようにするため
   * @param vehicleId - 対象車両ID
   * @returns 車両エンティティ（車両不在または爆発済みなら null）
   */
  private ensureAiDriver(vehicleId: string): VehicleActor | null {
    const v = this.world.vehicles.get(vehicleId);
    if (!v || v.exploded) return null;
    if (!v.aiDriver) {
      v.isNpc = true;
      v.driverId = v.driverId ?? `npc_${v.id}`;
      v.aiDriver = {
        role: 'civilian',
        state: 'patrol',
        aggression: false,
        maxDriveSpeed: null,
        stayInCar: false,
        useCarWeapon: false,
        isAggressivePersonality: false,
        isDummyTraffic: true,
        stateTimer: 0,
        stopLineCooldown: 0,
        lastTileKey: '',
        threatSearch: 'none',
        threatReaction: 'none',
        crewDeployed: false,
        missionOrder: null,
      };
    }
    return v;
  }

  /**
   * 指定座標への車両移動命令
   * 概要: 指定車両のAIドライバーを物理制御にし、目標座標へ向かう goto_area ミッションを設定する
   * 理由: スクリプト等からNPC車両を指定地点へ走行させるため
   * @param vehicleId - 対象車両ID
   * @param x - 目標X座標
   * @param y - 目標Y座標
   */
  gotoAreaInCar(vehicleId: string, x: number, y: number): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v?.aiDriver) return;
    v.aiControlMode = 'physics';
    v.aiDriver.state = 'goto_area';
    v.aiDriver.missionOrder = 'goto_area';
    v.aiDriver.targetX = x;
    v.aiDriver.targetY = y;
  }

  /**
   * 対象車両への追従命令
   * 概要: 指定車両のAIドライバーを物理制御にし、指定ターゲット車両を追尾する状態へ移行する
   * 理由: チェイスや護衛などの車両追従挙動を制御コマンドから指示するため
   * @param vehicleId - 追従する車両ID
   * @param targetVehicleId - 追従対象の車両ID
   */
  followCarInCar(vehicleId: string, targetVehicleId: string): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v?.aiDriver) return;
    v.aiControlMode = 'physics';
    v.aiDriver.state = 'follow_car';
    v.aiDriver.missionOrder = 'follow_car';
    v.aiDriver.targetEntityId = targetVehicleId;
  }

  /**
   * 車内待機フラグの設定
   * 概要: AIドライバーが危険や攻撃を受けても降車しないかどうかを設定する
   * 理由: ミッション車両のドライバーが途中で降りてしまうのを防ぐため
   * @param vehicleId - 対象車両ID
   * @param stay - 車内に留める場合は true
   */
  setCharToStayInCar(vehicleId: string, stay: boolean): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v?.aiDriver) return;
    v.aiDriver.stayInCar = stay;
  }

  /**
   * 攻撃的運転フラグの設定
   * 概要: AIドライバーが赤信号や停止線を無視して走行するかどうかを設定する
   * 理由: 追跡や逃走時に交通法規を無視したアグレッシブな運転をさせるため
   * @param vehicleId - 対象車両ID
   * @param aggression - 攻撃的運転を有効にする場合は true
   */
  setCharDriveAggression(vehicleId: string, aggression: boolean): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v?.aiDriver) return;
    v.aiDriver.aggression = aggression;
  }

  /**
   * AI運転の最高速度上限設定
   * 概要: AIドライバーの最大走行速度を上書きまたは解除する
   * 理由: シーン演出に応じた車両速度の調整を可能にするため
   * @param vehicleId - 対象車両ID
   * @param maxSpeed - 最高速度上限（解除時は null）
   */
  setCharMaxDriveSpeed(vehicleId: string, maxSpeed: number | null): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v?.aiDriver) return;
    v.aiDriver.maxDriveSpeed = maxSpeed;
  }

  /**
   * 車載武器使用フラグの設定
   * 概要: AIドライバーが車載武器を使用できるかどうかを設定する
   * 理由: 武装車両のAIによる攻撃許可を制御するため
   * @param vehicleId - 対象車両ID
   * @param enable - 使用を許可する場合は true
   */
  setCharToUseCarWeapon(vehicleId: string, enable: boolean): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v?.aiDriver) return;
    v.aiDriver.useCarWeapon = enable;
  }

  /**
   * 車両のダミー化（自律走行停止）
   * 概要: 指定車両をダミー交通モードへ戻し、ミッション命令と攻撃性をクリアする
   * 理由: 特定演出後に車両を通常の軽量巡航状態へ戻すため
   * @param vehicleId - 対象車両ID
   */
  makeCarADummy(vehicleId: string): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v?.aiDriver) return;
    v.isNpc = true;
    v.aiControlMode = 'dummy';
    v.aiDriver.state = 'patrol';
    v.aiDriver.missionOrder = null;
    v.aiDriver.aggression = false;
    v.aiDriver.isDummyTraffic = true;
  }

  /**
   * 車両の高速逃走命令
   * 概要: 指定車両をパニック走行状態かつ攻撃的運転に設定して走り去らせる
   * 理由: イベント後にNPC車両を現場から素早く退避させるため
   * @param vehicleId - 対象車両ID
   */
  makeCarDriveAway(vehicleId: string): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v?.aiDriver) return;
    v.aiDriver.state = 'panic_drive';
    v.aiDriver.missionOrder = 'drive_away';
    v.aiDriver.aggression = true;
  }

  /**
   * 車両へのブレーキ停止命令
   * 概要: 指定車両のAIドライバーをブレーキ停止状態にし、ミッション命令を解除する
   * 理由: 走行中の車両を自然に減速停止させるため
   * @param vehicleId - 対象車両ID
   */
  giveDriverAndBrake(vehicleId: string): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v?.aiDriver) return;
    v.aiDriver.state = 'braking_stop';
    v.aiDriver.missionOrder = null;
  }

  /**
   * アクセル固着状態の設定
   * 概要: 指定車両のアクセルが踏みっぱなし（暴走）状態になるかを設定する
   * 理由: 暴走車ギミックを外部コマンドから制御するため
   * @param vehicleId - 対象車両ID
   * @param jammed - アクセル固着を有効にする場合は true
   */
  setCarJammedAccelerator(vehicleId: string, jammed: boolean): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v) return;
    v.jammedAccelerator = jammed;
  }

  /**
   * AIドライバーの脅威探索・反応モード設定
   * 概要: 指定車両のAIドライバーに脅威探索範囲と反応行動を設定する
   * 理由: 護衛車両や敵対車両のリアクションをシナリオに応じて変更するため
   * @param vehicleId - 対象車両ID
   * @param searchMode - 脅威探索モード
   * @param reactionMode - 脅威反応モード
   */
  setCharThreatSearch(vehicleId: string, searchMode: ThreatSearchMode, reactionMode: ThreatReactionMode): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v?.aiDriver) return;
    v.aiDriver.threatSearch = searchMode;
    v.aiDriver.threatReaction = reactionMode;
  }

  /**
   * 基準座標周囲からのランダムタイル抽出
   * 概要: シード値と黄金角系の乗数を用いて基準座標の周囲リングからランダムなマップタイル座標を算出する
   * 理由: 車両と歩行者のスポーン位置探索で決定論的かつ偏りの少ない候補座標を生成するため
   * @param anchor - 基準座標
   * @param anchor.x - 基準X座標
   * @param anchor.y - 基準Y座標
   * @param seed - 乱数シード
   * @param attempt - 試行回数
   * @param angleMul - 角度算出用乗数
   * @param distMulSeed - シード側の距離乗数
   * @param distMulAttempt - 試行回数側の距離乗数
   * @param maxDist - 最大スポーン距離
   * @returns タイル座標および配列インデックス（マップ端除外時は null）
   */
  private pickRandomTileAroundAnchor(
    anchor: { x: number; y: number },
    seed: number,
    attempt: number,
    angleMul: number,
    distMulSeed: number,
    distMulAttempt: number,
    maxDist: number,
  ): { tx: number; ty: number; idx: number } | null {
    const { map } = this.world;
    const a = (seed * angleMul) % (Math.PI * 2);
    const dist = SPAWN_MIN_DIST + ((seed * distMulSeed + attempt * distMulAttempt) % (maxDist - SPAWN_MIN_DIST));
    const wx = anchor.x + Math.cos(a) * dist;
    const wy = anchor.y + Math.sin(a) * dist;
    const tx = Math.floor(wx / map.tileSize);
    const ty = Math.floor(wy / map.tileSize);
    if (tx < 3 || ty < 3 || tx >= map.width - 3 || ty >= map.height - 3) return null;
    return { tx, ty, idx: ty * map.width + tx };
  }

  /**
   * 車両への減速ブレーキ適用
   * 概要: ブレーキフラグを有効化して速度ベクトルを減衰させ、極低速時に完全停止させる
   * 理由: 信号待ちや歩行者・先行車待機時の滑らかな減速停止を共通化するため
   * @param v - 対象車両エンティティ
   * @param dt - 経過時間（秒）
   */
  private applyBrakingStop(v: VehicleActor, dt: number): void {
    v.braking = true;
    v.throttleActive = false;
    v.vx *= Math.max(0, 1 - 10 * dt);
    v.vy *= Math.max(0, 1 - 10 * dt);
    if (Math.hypot(v.vx, v.vy) < 0.25) {
      v.vx = 0;
      v.vy = 0;
    }
  }

  /**
   * 静的障害物による通行遮断判定
   * 概要: 指定座標が建物衝突・進入制限エリア・トンネル遮断のいずれかに該当するか判定する
   * 理由: 車線変更や経路探索で車両が走行不能地点へ突入するのを防ぐため
   * @param v - 対象車両エンティティ
   * @param px - 判定X座標
   * @param py - 判定Y座標
   * @returns 静的障害物で遮断されていれば true
   */
  /**
   * car_thief 暴走中であり車道付随の歩道・反対車線走行が許可されているか判定する
   * @param v 対象車両
   * @returns 許可されている場合は true
   */
  canCarThiefUseSidewalk(v: VehicleActor): boolean {
    return v.aiDriver?.role === 'car_thief' && v.aiDriver.state === 'panic_drive';
  }

  /**
   * 指定座標が道路上の静的障害物（建物・歩道・進入禁止・トンネル遮断）により走行不可か判定する
   * @param v 対象車両
   * @param px ワールド X
   * @param py ワールド Y
   * @returns 走行不可なら true
   */
  private isStaticRoadBlockedAt(v: VehicleActor, px: number, py: number): boolean {
    if (this.world.isPointBlocked(px, py, 0.9)) return true;
    if (isTunnelBlockedForVehicle(this.world.map, px, py, v.category)) return true;
    if (this.canCarThiefUseSidewalk(v) && this.world.getTileAtWorld(px, py) === TileType.SIDEWALK) {
      return false;
    }
    return isRestrictedRoadArea(this.world.map, px, py);
  }
}
