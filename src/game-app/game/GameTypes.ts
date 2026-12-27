import type { VehicleDoor } from '../../domain/vfx/vehicleDoors';
import type { MapId } from '../../map/MapSpecs';
import type { WeaponId } from '../../map/MapTypes';
import type vehiclesData from './data/vehicles.json';

export type { MapId, WeaponId };

export type TireCoatCode = 0 | 1 | 2 | 3; // 0=None, 1=Mud, 2=Blood, 3=Water

export type ExplosionClass = 'EXPLODE_SMALL' | 'EXPLODE_NORMAL' | 'EXPLODE_LARGE' | 'EXPLODE_NO_RING';

export interface ExplosionClassSpec {
  radiusMeters: number;
  hasRing: boolean;
  shakeAmplitude: number;
  shakeDurationSec: number;
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  damage: number;
  pellets: number;
  fireIntervalSec: number;
  rangeMeters: number;
  pickupAmmo: number;
  maxAmmo: number;
  explosionRadius: number;
  isThrowable: boolean;
  appliesBurn: boolean;
  isSilenced?: boolean;
  isElectro?: boolean;
}

export type VehicleCategory = keyof typeof vehiclesData;

/** 車両サブクラス種別キー（リソースプールのバケット識別に使用） */
export type VehicleClassKey = 'standard' | 'transit' | 'emergency' | 'armored' | 'rail';

/** 車両タイヤ痕サイズ区分 */
export type VehicleSkidSize = 'small' | 'medium' | 'big' | 'huge';

/** 車両エンジン音プロファイル */
export type VehicleEngineSound =
  | 'kei'
  | 'sedan'
  | 'sports'
  | 'supercar'
  | 'emergency'
  | 'truck'
  | 'bike'
  | 'ev'
  | 'silent'
  | 'e231_500';

/** 車両ミッション方式 */
export type VehicleMission = 'AT' | 'MA' | 'CVT';

/** 車両駆動方式 */
export type VehicleDriveType = 'FF' | 'FR';

/** 車両クラクション音プロファイル */
export type VehicleHornSound = 'car' | 'truck';

/** 自然交通スポーンにおける車両バケット区分 */
export type VehicleTrafficBucket = 'good_car' | 'bad_car' | 'police' | 'hansya_car' | 'none';

/** 車両分離砲塔のアタッチ設定（assets_src/vehicles/<id>/<id>.json の spec.turret） */
export interface VehicleTurretSpec {
  /** 砲塔スプライトスタックのアセットキー（例: 'vehicles/tank_turret'） */
  assetId: string;
  /** 車体中心からの砲塔回転軸オフセット [m] */
  pivotFromHullCenter: { right: number; forward: number };
  /** 回転軸からの砲塔画像中心オフセット [m] */
  turretImageCenterFromPivot: { right: number; forward: number };
  /** 回転軸からの砲口オフセット [m] */
  muzzleFromPivot: { right: number; forward: number; up: number };
  /** 砲塔ベース高さ [m] */
  turretBaseUp: number;
  /** 砲塔スプライトの frame.zOffset にベース高さが既に含まれているか */
  turretZOffsetIncludedInFrame?: boolean;
}

/** 牽引車（トラクタヘッド）のトレーラ連結設定（assets_src/vehicles/<id>/<id>.json の spec.trailer） */
export interface VehicleTrailerSpec {
  /** セットでスポーンするセミトレーラの車両カテゴリ（例: 'truck_trailer'） */
  category: VehicleCategory;
  /** 車体中心から連結カプラ（第5輪）までの前方オフセット [m]（後方は負） */
  couplerOffsetMeters: number;
}

export interface VehicleSpec {
  category: VehicleCategory;
  name: string;
  /** 乗車定員（運転者を含む。0 = 人が乗れない車両） */
  seats: number;
  maxSpeed: number;
  aiMaxSpeed?: number;
  accel: number;
  turnRate: number;
  maxHp: number;
  massRatio: number;
  rearEndStability: number;
  brakeFriction: number;
  handbrakeSlide: number;
  skidThreshold: number;
  antiStrength: number;
  colorHex: number;
  widthMeters: number;
  lengthMeters: number;
  heightMeters: number;
  specialAction:
    | 'none'
    | 'siren'
    | 'siren_heal'
    | 'water_cannon'
    | 'armored'
    | 'rail'
    | 'cannon'
    | 'turret'
    | 'detach_trailer';
  isLawEnforcement?: boolean;
  /** 車両サブクラス種別キー */
  classKey: VehicleClassKey;
  /** タイヤ痕サイズ区分 */
  skidSize: VehicleSkidSize;
  /** エンジン音プロファイル */
  engineSound: VehicleEngineSound;
  /** クラクション音プロファイル */
  hornSound: VehicleHornSound;
  /** 空気ブレーキか（止まったとき・緩めたときにエア排気音を鳴らす） */
  airBrake?: boolean;
  /** 自然交通スポーンのバケット区分 */
  trafficBucket: VehicleTrafficBucket;
  /** ネットワークスナップショット同期順序（省略時は末尾） */
  syncOrder?: number;
  /** 車両の周囲に流す BGM（宣伝トラックの宣伝曲など） */
  music?: VehicleMusicSpec;
  /** 分離砲塔のアタッチ設定（戦車など） */
  turret?: VehicleTurretSpec;
  /** 扉の配置（灯火マスク <id>_lights.png の塗りから生成。先頭が運転席の扉。省略時は寸法から決める左右 1 枚ずつ） */
  doors?: readonly VehicleDoor[];
  /** 牽引車のトレーラ連結設定（トラクタヘッドなど） */
  trailer?: VehicleTrailerSpec;
  /** セミトレーラ（単体走行・乗車不可）かどうか */
  isTrailer?: boolean;
  /** セミトレーラの車体中心からキングピン（連結ピン）までの前方オフセット [m] */
  kingpinOffsetMeters?: number;
  /** セミトレーラの車体中心から後輪（中央軸）までの前方オフセット [m]（後方は負） */
  axleOffsetMeters?: number;
  /** 乗車中も搭乗者（プレイヤー・NPC）が車外から見えているオープン車両か（電動キックボード等） */
  openRider?: boolean;
  /** オープン車両の搭乗者立ち位置オフセット（車体中心からの前方・上方向距離 [m]） */
  riderOffset?: { forward: number; up: number };
  /** オープン車両の搭乗者ポーズ（'bike' の場合はハンドルを両手で握る腕パーツを使用。省略時は立ち姿 'stand'） */
  riderPose?: 'stand' | 'bike';
  /** 扉を持つか（false の場合は扉パネル描画・開閉モーションを省略する） */
  hasDoors?: boolean;
  /** 車道を走行する際に車道の一番左寄り（左側端）を通行する車両か */
  keepLeftEdge?: boolean;
  /** 左右操作・旋回時に車体がバランスを取るように傾く最大バンク角 [rad]（バイク等の二輪車用） */
  leanMaxRad?: number;
  /** スポーン時に自動で NPC 運転者を乗車させる車両か（二輪バイク等） */
  spawnWithNpcDriver?: boolean;
  /** ミッション方式（AT / MA / CVT） */
  mission?: VehicleMission;
  /** 駆動方式（FF / FR） */
  driveType?: VehicleDriveType;
  /** 車両重量 [kg] */
  weightKg?: number;
}

/** 車両の周囲に流す BGM の設定（assets_src/vehicles/<id>/<id>.json の spec.music） */
export interface VehicleMusicSpec {
  /** 曲の音声アセットキー（'bgm/<assets_src/bgm の mp3 のファイル名（小文字）>'） */
  track: string;
  /** 流すタイミング: always = 常時、siren = サイレン作動中、driven = 運転者がいるとき */
  when: 'always' | 'siren' | 'driven';
  /** 基礎音量（0..1。基準距離以内での音量） */
  volume: number;
  /** 基準距離 [m]（ここまでは基礎音量のまま） */
  refDistance: number;
  /** 減衰率（基準距離より先の逆距離減衰の強さ。大きいほど早く小さくなる） */
  rolloff: number;
  /** 可聴距離 [m]（ここで 0 になる） */
  maxDistance: number;
  /** true のとき再生開始時に曲中のランダムな位置から再生する（省略時は false） */
  randomStart?: boolean;
}

export interface WantedLevelSpec {
  level: number;
  crimeScoreThreshold: number;
  maxPoliceCars: number;
  cooldownSec: number;
  deployVehicles: VehicleCategory[];
  hasRoadblock: boolean;
  arrestAllowed: boolean;
  replacesPolice: boolean;
}
