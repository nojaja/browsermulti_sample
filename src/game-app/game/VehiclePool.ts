import { biomeCarCounts } from '../../domain/schema/biomePopulation';
import type { BiomeDefinition } from '../../domain/schema/mapSchema';
import { MAX_TRAFFIC_NPCS } from './config/npcConfig';
import type { VehicleCategory } from './GameTypes';
import { createVehicleActor, getVehicleClassKey, type VehicleActor, type VehicleClassKey } from './VehicleActor';

/** 車両リソースプール初期化オプション */
export interface VehiclePoolOptions {
  /** マップ内の最大想定車両数（省略時はバイオーム設定とNPC上限から算出） */
  maxTotalVehicles?: number;
  /** マップのバイオーム定義配列（spec.biomes） */
  biomes?: readonly BiomeDefinition[];
}

const DEFAULT_FALLBACK_CATEGORY: Record<VehicleClassKey, VehicleCategory> = {
  standard: 'compact',
  transit: 'taxi',
  emergency: 'police',
  armored: 'tank',
  rail: 'train',
};

/**
 * 車両インスタンスの事前確保・再利用を行うリソースプール。
 * マップのバイオーム定義およびNPC上限に基づく最大数分の車両インスタンスを保持し、
 * スポーン／デスポーンやネットワーク同期時のGC負荷を抑える。
 */
export class VehiclePool {
  private readonly buckets: Record<VehicleClassKey, VehicleActor[]> = {
    standard: [],
    transit: [],
    emergency: [],
    armored: [],
    rail: [],
  };

  /**
   * 車両リソースプールの初期化。
   * 指定上限およびバイオーム定義に応じた各サブクラスバケットを事前生成する。
   * @param options プール初期化オプション
   */
  constructor(options: VehiclePoolOptions = {}) {
    const maxTotal = options.maxTotalVehicles ?? VehiclePool.computeMaxPoolCapacity(options.biomes);
    const standardCap = Math.max(8, Math.ceil(maxTotal * 0.65));
    const transitCap = Math.max(4, Math.ceil(maxTotal * 0.2));
    const emergencyCap = Math.max(8, Math.ceil(maxTotal * 0.3));
    const armoredCap = Math.max(4, Math.ceil(maxTotal * 0.15));
    const railCap = 4;

    this.preallocate('standard', standardCap);
    this.preallocate('transit', transitCap);
    this.preallocate('emergency', emergencyCap);
    this.preallocate('armored', armoredCap);
    this.preallocate('rail', railCap);
  }

  /**
   * バイオーム定義と交通上限から必要なプール総容量を算出する。
   * @param biomes マップのバイオーム出現設定配列
   * @returns 事前確保すべき車両容量
   */
  static computeMaxPoolCapacity(biomes?: readonly BiomeDefinition[]): number {
    let peak = 0;
    for (const b of biomes ?? []) {
      // 台数を一つも持たない旧マップのみ、従来の事前確保量を維持する。
      const legacy =
        b.goodCarCount == null && b.badCarCount == null && b.policeCarCount == null && b.hansyaCarCount == null;
      const { total } = biomeCarCounts(b);
      peak = Math.max(peak, legacy ? (b.carDensity ?? 0) : Math.min(total, MAX_TRAFFIC_NPCS));
    }
    const biomeSum = Math.ceil(peak * 4);
    // 通常交通上限 + 緊急車両・警察車両・プレイヤー放置車両の余裕分
    return Math.max(MAX_TRAFFIC_NPCS + 24, biomeSum + 24);
  }

  /**
   * 指定サブクラスバケットへ車両インスタンスを事前生成する。
   * @param key サブクラス種別キー
   * @param count 事前生成するインスタンス数
   */
  private preallocate(key: VehicleClassKey, count: number): void {
    const cat = DEFAULT_FALLBACK_CATEGORY[key];
    const bucket = this.buckets[key];
    for (let i = 0; i < count; i++) {
      bucket.push(createVehicleActor(cat, `pool_${key}_${i}`, undefined, 0, 0, 0));
    }
  }

  /**
   * 指定カテゴリに対応する車両インスタンスをプールから取得し初期化する。
   * プールが空の場合は同一サブクラスのインスタンスを新規生成して返す。
   * @param category 車両カテゴリ
   * @param id エンティティID
   * @param numericId ネットワーク同期用数値ID
   * @param x スポーンX座標
   * @param y スポーンY座標
   * @param angle 初期向き（ラジアン）
   * @param z 初期Z座標
   * @returns 初期化済みの車両インスタンス
   */
  acquire(
    category: VehicleCategory,
    id: string,
    numericId: number | undefined,
    x: number,
    y: number,
    angle: number,
    z = 0,
  ): VehicleActor {
    const key = getVehicleClassKey(category);
    const bucket = this.buckets[key];
    const recycled = bucket.pop();
    if (recycled) {
      recycled.reset(category, id, numericId, x, y, angle, z);
      return recycled;
    }
    const created = createVehicleActor(category, id, numericId, x, y, angle);
    created.z = z;
    return created;
  }

  /**
   * 不要になった車両インスタンスをプールへ返却する。
   * @param vehicle 返却する車両インスタンス
   */
  release(vehicle: VehicleActor): void {
    const key = getVehicleClassKey(vehicle.category);
    vehicle.driverId = null;
    vehicle.clearOccupants();
    vehicle.aiDriver = undefined;
    this.buckets[key].push(vehicle);
  }

  /**
   * 指定サブクラスバケットの現在の待機インスタンス数を返す（テスト・監視用）。
   * @param key サブクラス種別キー
   * @returns 待機中のインスタンス数
   */
  getAvailableCount(key: VehicleClassKey): number {
    return this.buckets[key].length;
  }
}
