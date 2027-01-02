import {
  type BiomeCarCounts,
  type BiomePedCounts,
  type BiomeSpawnConfig,
  type MapZone,
  TileType,
} from '../../../../../map/MapData';
import {
  DESPAWN_DISTANCE,
  MAX_AMBIENT_PEDS,
  MAX_TRAFFIC_NPCS,
  PED_SPAWN_MAX_DIST,
  POLICE_DESPAWN_DISTANCE,
  SPAWN_MAX_DIST,
} from '../../../config/npcConfig';
import { VEHICLES } from '../../../constants';
import type { VehicleCategory, WeaponId } from '../../../GameTypes';
import { distanceToPopulationAnchor, type WorldObserver } from '../../../PopulationAnchors';
import type { VehicleActor } from '../../../VehicleActor';
import type { INpcVehicleManager, IWorldState } from '../../../WorldTypes';
import type { NpcDriverRole, NpcPedRole } from '../../NpcTypes';
import {
  chooseNextDirectionAngle,
  isOutsidePlayableAndInvisible,
  type RoadNavigationWorld,
} from '../../RoadNavigation';
import { pickRandomTileAroundAnchor, POLICE_DRIVER_ROLES, type TrafficSteeringWorld } from '../driving/TrafficSteering';
import { isDrivingExpressway } from '../lane/ExpresswayDriving';
import { snapToLane } from '../lane/LaneDriving';
import { EntranceSpawner } from './EntranceSpawner';
import { ExpresswaySpawner, type ExpresswaySpawnerWorld, type ExpresswaySpawnPoint } from './ExpresswaySpawner';
import { hasClearVehicleSpawnSpace, type VehicleSpawnClearanceWorld } from './VehicleSpawnClearance';

/** {@link TrafficSpawner} がワールドに求めるもの（直接使う項目と、渡し先の部品が使うもの） */
export type TrafficSpawnerWorld = Pick<
  IWorldState,
  | 'elapsedSec'
  | 'expresswayLanes'
  | 'getBiomeAtWorld'
  | 'getGroundElevationAt'
  | 'isOutsideAllPlayersVisibility'
  | 'isPointBlocked'
  | 'laneNetwork'
  | 'map'
  | 'observer'
  | 'players'
  | 'roadSurfaces'
  | 'streetEntrances'
  | 'trafficRandom'
  | 'vehicles'
> &
  ExpresswaySpawnerWorld &
  RoadNavigationWorld &
  TrafficSteeringWorld &
  VehicleSpawnClearanceWorld;

/** マップ全体での宣伝トラック最大同時存在数 */
const MAX_ADTRUCK_COUNT = 2;

/** 宣伝トラック同士を離す最小距離 [m] */
const ADTRUCK_MIN_DISTANCE = 200;

/** 路線バスを出す、バス停からプレイヤーまでの距離の上限 [m] */
const BUS_SPAWN_PLAYER_DISTANCE = 55;

/**
 * NPC車両スポーンコールバック型
 */
export type SpawnNpcVehicleFn = (
  category: VehicleCategory,
  x: number,
  y: number,
  angle: number,
  roleOverride?: NpcDriverRole,
  placeOnLane?: boolean,
) => VehicleActor;

/**
 * 最も近い点までの距離
 * @param from 位置
 * @param from.x X座標
 * @param from.y Y座標
 * @param points 点の一覧
 * @returns 距離 [m]（点が無ければ Infinity）
 */
function nearestDistance(from: { x: number; y: number }, points: ReadonlyArray<{ x: number; y: number }>): number {
  let bestSq = Infinity;
  for (const p of points) {
    const dx = p.x - from.x;
    const dy = p.y - from.y;
    bestSq = Math.min(bestSq, dx * dx + dy * dy);
  }
  return Math.sqrt(bestSq);
}

/**
 * 通常交通車両および環境歩行者の動的スポーン・デスポーンを担当するクラス
 */
export class TrafficSpawner {
  private spawnTimer = 0;
  private spawnCycleCount = 0;
  /** 補充の基準（生存プレイヤーと観測点） */
  private readonly anchorsBuf: Array<WorldObserver & { wantedLevel?: number }> = [];
  private readonly entranceSpawner: EntranceSpawner;
  private readonly expresswaySpawner: ExpresswaySpawner;
  /**
   * 入口の前が塞がれているか
   * @param x X
   * @param y Y
   * @returns 塞がれていれば true
   */
  private readonly entranceBlocked = (x: number, y: number): boolean => this.world.isPointBlocked(x, y, 0.35);

  /**
   * 交通スポーナーを初期化する
   * @param world - ワールド状態
   * @param manager - NPC車両マネージャー
   * @param spawnNpcVehicle - 車両生成コールバック
   * @param spawnExpresswayVehicle - 高速道路の車線の上へ車両を生成するコールバック
   */
  constructor(
    private readonly world: TrafficSpawnerWorld,
    private readonly manager: INpcVehicleManager,
    private readonly spawnNpcVehicle: SpawnNpcVehicleFn,
    spawnExpresswayVehicle: (category: VehicleCategory, at: ExpresswaySpawnPoint) => VehicleActor,
  ) {
    this.expresswaySpawner = new ExpresswaySpawner(world, spawnExpresswayVehicle);
    this.entranceSpawner = new EntranceSpawner(world.streetEntrances ?? []);
  }

  /**
   * スポーンタイマーを減算する
   * @param dt - 経過時間（秒）
   */
  tickSpawnTimer(dt: number): void {
    this.spawnTimer -= dt;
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
   * @param zone - マップゾーン（null の場合はタクシーを返す）
   * @param roll - 0〜1の乱数値
   * @returns 抽選された車両カテゴリ
   */
  pickCategoryForZone(zone: MapZone | null, roll: number): VehicleCategory {
    if (!zone) return 'taxi';
    const total = zone.good_car_ratio + zone.bad_car_ratio + zone.police_car_ratio + zone.hansya_car_ratio;
    if (total <= 0) return 'taxi';
    let r = (roll % 1) * total;
    if (r < zone.good_car_ratio) {
      return this.pickFromTrafficBucket('good_car', roll, 'sports');
    }
    r -= zone.good_car_ratio;
    if (r < zone.bad_car_ratio) {
      return this.pickFromTrafficBucket('bad_car', roll, 'taxi');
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
   * 結果は常に maxPerCycle 以下（1サイクルの試行がスポーン処理を長引かせないよう上限で抑える）
   * @param density - 出現密度（0〜1000）
   * @param maxPerCycle - 1サイクルあたりの最大試行回数
   * @param cycleIndex - 現在のサイクル番号
   * @returns このサイクルでのスポーン試行回数
   */
  getSpawnAttemptsForCycle(density: number, maxPerCycle: number, cycleIndex: number): number {
    const clamped = Math.max(0, Math.min(1000, density));
    const exact = (clamped * maxPerCycle) / 1000;
    return Math.min(maxPerCycle, Math.floor((cycleIndex + 1) * exact) - Math.floor(cycleIndex * exact));
  }

  /**
   * 交通・歩行者人口の動的スポーン・デスポーン管理
   * 概要: 遠距離のNPC車両をデスポーンさせ、一定間隔でプレイヤー周辺の車両および歩行者を補充する
   * 理由: プレイヤーの移動に合わせて自然な交通密度を保ちつつエンティティ数の肥大化を防ぐため
   */
  manageTrafficPopulation(): void {
    const players = this.anchorsBuf;
    players.length = 0;
    for (const p of this.world.players.values()) {
      if (p.alive) players.push(p);
    }
    if (this.world.observer) players.push(this.world.observer);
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
      maxWanted = Math.max(maxWanted, p.wantedLevel ?? 0);
    }

    this.spawnAmbientNpcVehicles(anchor, effectiveZone, biomeSpawn, cycleIdx, maxWanted);
    this.spawnAmbientPedestrians(anchor, effectiveZone, biomeSpawn);
    if (!effectiveZone || effectiveZone.car_density > 0) this.expresswaySpawner.replenish(anchor);
  }

  /**
   * プレイヤーから遠ざかったNPC車両をデスポーンする
   * 概要: 緊急出動中を除き、警察車両と一般車両で異なる距離閾値を用いて削除する
   * 理由: デスポーンループを分離し manageTrafficPopulation の複雑度を下げるため
   * @param players - 生存プレイヤー配列
   */
  private despawnDistantNpcVehicles(players: Array<{ x: number; y: number }>): void {
    for (const v of this.world.vehicles.values()) {
      if (this.shouldDespawnNpcVehicle(v, players)) {
        // NPCトラクタが遠方デスポーンする際、連結中のセミトレーラも同時に削除し単体残存を防ぐ
        if (v.attachedTrailerId) {
          this.world.vehicles.delete(v.attachedTrailerId);
        }
        this.world.vehicles.delete(v.id);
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
    if (v.exploded || !v.isNpc || v.towingTractorId || v.aiDriver?.state === 'responding_emergency') return false;
    if (this.expresswaySpawner.hasReachedEnd(v)) return true;
    const minDist = nearestDistance(v, players);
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
   * 一般道の台数に数える車か（高速道路の車は別枠。npc_vehicle_ai.md §7.7）
   * @param v - 車両
   * @returns 数えるなら true
   */
  private isAmbientVehicle(v: VehicleActor): boolean {
    return v.isNpc === true && !v.exploded && !v.isRoadblock && !isDrivingExpressway(this.world, v);
  }

  /**
   * 現在の通常NPC車両数と周囲警察車両数を集計する。
   * @returns 通常NPC車両数と警察車両数の組
   */
  private countAmbientVehiclePopulation(): { currentNpcs: number; ambientPoliceCount: number } {
    let currentNpcs = 0;
    let ambientPoliceCount = 0;
    for (const v of this.world.vehicles.values()) {
      if (!this.isAmbientVehicle(v)) continue;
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
      // 実効ゾーンの密度はバイオーム密度（ゾーン密度 0 なら 0）なので、バイオーム密度 0 もここで止まる
      if (effectiveZone && effectiveZone.car_density <= 0) return;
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
    const carDensity = Math.max(0, Math.round(rawCarDensity * carMultiplier));
    // 密度 0 なら試行回数が 0 になるため、上限台数は密度 > 0 の場合だけ意味を持つ（最低 1 台、全体上限以下）
    const vehicleAttempts = this.getSpawnAttemptsForCycle(Math.min(1000, carDensity), 6, cycleIdx);
    const maxZoneCars = Math.min(MAX_TRAFFIC_NPCS, Math.max(1, Math.round(MAX_TRAFFIC_NPCS * (carDensity / 1000))));
    let { currentNpcs, ambientPoliceCount } = this.countAmbientVehiclePopulation();

    for (let vIdx = 0; vIdx < vehicleAttempts && currentNpcs < maxZoneCars; vIdx++) {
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
    const pool = (Object.keys(VEHICLES) as VehicleCategory[]).filter(
      (cat) => VEHICLES[cat].trafficBucket === bucket && !VEHICLES[cat].isTrailer,
    );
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
      if (!this.isAmbientVehicle(v)) continue;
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
    const cat = this.pickFromTrafficBucket('bad_car', roll, 'taxi');
    return cat === 'adtruck' && !this.canSpawnAdtruckAt(sx, sy) ? 'taxi' : cat;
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
      if (!hasClearVehicleSpawnSpace(this.world, cat, point.sx, point.sy, point.spawnAngle)) continue;
      this.spawnNpcVehicle(cat, point.sx, point.sy, point.spawnAngle, undefined, true);
      return true;
    }
    return false;
  }

  /**
   * 可視範囲外の車線上の車両スポーン座標を1点探索する（車線の無い場所には出さない）。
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
  ): { sx: number; sy: number; spawnAngle: number } | null {
    const { map, laneNetwork } = this.world;
    if (!laneNetwork) return null;
    const coord = pickRandomTileAroundAnchor(this.world, anchor, seed, attempt, 1.618, 13, 7, SPAWN_MAX_DIST);
    if (!coord) return null;
    const { tx, ty, idx } = coord;
    if (map.tiles[idx] !== TileType.ROAD || map.tunnelBlockers[idx] > 0) return null;
    const lanePos = snapToLane(laneNetwork, (tx + 0.5) * map.tileSize, (ty + 0.5) * map.tileSize);
    if (!lanePos || !this.world.isOutsideAllPlayersVisibility(lanePos.x, lanePos.y)) return null;
    return { sx: lanePos.x, sy: lanePos.y, spawnAngle: lanePos.angle };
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
    if (cat === 'police' && (maxWanted >= 1 || ambientPoliceCount >= 2)) {
      cat = 'taxi';
    }
    if (cat === 'adtruck' && !this.canSpawnAdtruckAt(point.sx, point.sy)) {
      cat = 'taxi';
    }
    if (!hasClearVehicleSpawnSpace(this.world, cat, point.sx, point.sy, point.spawnAngle)) return null;
    this.spawnNpcVehicle(cat, point.sx, point.sy, point.spawnAngle, undefined, true);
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
    // スクランブル交差点の人だまりの分を上限の内側に空けておく（visual_update_daytime_tokyo.md §9.3）
    const cap = MAX_AMBIENT_PEDS - this.manager.scrambleCrowd.ambientReserve();
    let spawned = 0;
    for (const role of roles) {
      const target = Math.max(0, counts[role]);
      while (currentByRole[role] < target && aliveTotal < cap && spawned < 12) {
        if (!this.trySpawnSingleAmbientPedestrian(anchor, effectiveZone, spawned, role as NpcPedRole)) break;
        currentByRole[role]++;
        aliveTotal++;
        spawned++;
      }
    }
  }

  /**
   * 周囲歩道・公園タイルへ歩行者NPC1人のスポーンを試行する
   * 概要: 最大16回ランダム歩行可能タイルを探索し、可視範囲外であれば歩行者をスポーンする
   * 理由: バイオームのロール別人数指定から 1 人ずつ補充するため（一般市民は店の入口からも出す）
   * @param anchor - 基準プレイヤー座標
   * @param anchor.x - 基準X座標
   * @param anchor.y - 基準Y座標
   * @param effectiveZone - 実効ゾーン設定
   * @param pIdx - スポーンインデックス
   * @param role - 出す歩行者のロール
   * @returns スポーンに成功したら true
   */
  private trySpawnSingleAmbientPedestrian(
    anchor: { x: number; y: number },
    effectiveZone: MapZone | null,
    pIdx: number,
    role: NpcPedRole,
  ): boolean {
    if (role === 'civilian' && this.trySpawnFromEntrance(anchor)) return true;
    for (let attempt = 0; attempt < 16; attempt++) {
      const seed = this.manager.peekSeq() + pIdx * 23 + attempt + 5;
      const pos = this.findWalkableSpawnPoint(anchor, seed, attempt);
      if (!pos) continue;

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
    const coord = pickRandomTileAroundAnchor(this.world, anchor, seed, attempt, 2.399, 11, 5, PED_SPAWN_MAX_DIST);
    if (!coord) return null;
    const { tx, ty, idx } = coord;
    if (map.tiles[idx] !== TileType.SIDEWALK && map.tiles[idx] !== TileType.PARK) return null;
    const sx = (tx + 0.5) * map.tileSize;
    const sy = (ty + 0.5) * map.tileSize;
    if (this.world.isPointBlocked(sx, sy, 0.45)) return null;
    const surfaces = this.world.roadSurfaces;
    if (surfaces && map.tiles[idx] === TileType.SIDEWALK && surfaces.isRoad(sx, sy)) return null;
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
   * バス停付近への路線バス動的スポーン試行（車線の無いマップには出さない）
   */
  trySpawnBusNearBusStop(): void {
    if (!this.world.laneNetwork || this.countActiveBuses() >= 2) return;

    for (const fac of this.world.map.facilityZones) {
      if (fac.kind !== 'bus_stop') continue;
      if (distanceToPopulationAnchor(this.world, fac.x, fac.y) >= BUS_SPAWN_PLAYER_DISTANCE) continue;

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
    const angle = chooseNextDirectionAngle(map.roadArrows[i], 0, false, 0.2);
    if (!hasClearVehicleSpawnSpace(this.world, 'bus', sx, sy, angle)) return null;
    return { x: sx, y: sy, angle };
  }

  /**
   * 単一NPC車両のAI操縦更新
   * 概要: タイマー減算・特別状態・反社勢交戦・通常巡航またはミッション追従を順に評価して車両を操縦する
   * 理由: 車両の役割や状況に応じた一貫したAI運転ステートマシンを実行するため
   * @param v - 更新対象のNPC車両エンティティ
   * @param dt - 経過時間（秒）
   */
}
