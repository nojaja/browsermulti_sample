import type {
  ExplosionClass,
  ExplosionClassSpec,
  VehicleCategory,
  VehicleSpec,
  WantedLevelSpec,
  WeaponId,
  WeaponSpec,
} from '../GameTypes';

/**
 * ゲームバランス・マスターデータ外部設定ファイル
 * 各種パラメータをここで一元管理・調整できます。
 */

/**
 * 爆発クラス別仕様（1ブロック = 4.0m 基準）
 * - radiusMeters: 爆風ダメージ・衝撃が及ぶ半径 [m]
 * - hasRing: 衝撃波リングエフェクトを表示するか
 * - shakeAmplitude: カメラシェイクの最大振幅
 * - shakeDurationSec: カメラシェイクの持続時間 [秒]
 */
export const EXPLOSION_SPECS: Record<ExplosionClass, ExplosionClassSpec> = {
  EXPLODE_SMALL: {
    radiusMeters: 6.5, // 小規模爆発（手榴弾・小型オブジェクト等）の爆風半径 [m]
    hasRing: true,
    shakeAmplitude: 0.45,
    shakeDurationSec: 0.28,
  },
  EXPLODE_NORMAL: {
    radiusMeters: 11.0, // 標準爆発（一般車両・ロケット等）の爆風半径 [m]
    hasRing: true,
    shakeAmplitude: 0.8,
    shakeDurationSec: 0.36,
  },
  EXPLODE_LARGE: {
    radiusMeters: 18.0, // 大規模爆発（大型車・戦車・連鎖誘爆等）の爆風半径 [m]
    hasRing: true,
    shakeAmplitude: 1.2,
    shakeDurationSec: 0.45,
  },
  EXPLODE_NO_RING: {
    radiusMeters: 7.0, // リング無し爆発（火炎瓶等）の爆風半径 [m]
    hasRing: false,
    shakeAmplitude: 0.3,
    shakeDurationSec: 0.25,
  },
};

/** マップ上に同時配置できる固定駐車車両の上限台数 */
export const MAX_PARKED_CARS = 144;

/** プレイヤーの可視範囲半径 [m]（NPCスポーン・デスポーン判定の基準距離） */
export const PLAYER_VISIBILITY_RADIUS = 28;

/** プレイヤー基本パラメータ */
export const PLAYER_CONFIG = {
  maxHp: 100, // 最大体力
  maxArmor: 100, // 最大アーマー値
  walkSpeed: 4.5, // 通常歩行速度 [m/s]
  sprintSpeed: 7.0, // ダッシュ時の走行速度 [m/s]
  respawnWaitSec: 3.0, // 死亡からリスポーンまでの待機時間 [秒]
  respawnInvulnSec: 2.0, // リスポーン直後の無敵時間 [秒]
  tileSizeMeters: 4.0, // マップ1タイルの世界座標上の長さ [m]
} as const;

/**
 * 徒歩武器マスターデータ
 * - damage: 1発（1ペレット）あたりの基本ダメージ
 * - pellets: 1回の発射で飛ぶ弾数（ショットガン等は複数）
 * - fireIntervalSec: 連射間隔 [秒]
 * - rangeMeters: 最大射程 [m]
 * - pickupAmmo: アイテム拾得時の補充弾数
 * - maxAmmo: 所持上限弾数
 * - explosionRadius: 着弾/起爆時の爆発半径 [m]（0なら非爆発）
 * - isThrowable: 投擲武器か（手榴弾・火炎瓶）
 * - appliesBurn: 命中・着弾時に延焼状態にするか
 * - isSilenced: 消音武器か（発砲時の周囲NPC警戒を抑える）
 * - isElectro: 電撃武器か（複数ターゲットへの分岐放電）
 */
export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  fist: {
    id: 'fist',
    name: '素手',
    damage: 15,
    pellets: 1,
    fireIntervalSec: 0.4,
    rangeMeters: 1.8,
    pickupAmmo: Infinity,
    maxAmmo: Infinity,
    explosionRadius: 0,
    isThrowable: false,
    appliesBurn: false,
  },
  pistol: {
    id: 'pistol',
    name: 'ピストル',
    damage: 25,
    pellets: 1,
    fireIntervalSec: 0.3,
    rangeMeters: 24,
    pickupAmmo: 24,
    maxAmmo: 99,
    explosionRadius: 0,
    isThrowable: false,
    appliesBurn: false,
  },
  dual_pistol: {
    id: 'dual_pistol',
    name: '二丁拳銃',
    damage: 25,
    pellets: 2,
    fireIntervalSec: 0.25,
    rangeMeters: 24,
    pickupAmmo: 40,
    maxAmmo: 120,
    explosionRadius: 0,
    isThrowable: false,
    appliesBurn: false,
  },
  smg: {
    id: 'smg',
    name: 'サブマシンガン',
    damage: 15,
    pellets: 1,
    fireIntervalSec: 0.1,
    rangeMeters: 22,
    pickupAmmo: 50,
    maxAmmo: 200,
    explosionRadius: 0,
    isThrowable: false,
    appliesBurn: false,
  },
  silenced_smg: {
    id: 'silenced_smg',
    name: 'サイレンサーSMG',
    damage: 14,
    pellets: 1,
    fireIntervalSec: 0.1,
    rangeMeters: 22,
    pickupAmmo: 50,
    maxAmmo: 200,
    explosionRadius: 0,
    isThrowable: false,
    appliesBurn: false,
    isSilenced: true,
  },
  shotgun: {
    id: 'shotgun',
    name: 'ショットガン',
    damage: 18,
    pellets: 6,
    fireIntervalSec: 0.85,
    rangeMeters: 14,
    pickupAmmo: 12,
    maxAmmo: 50,
    explosionRadius: 0,
    isThrowable: false,
    appliesBurn: false,
  },
  flamethrower: {
    id: 'flamethrower',
    name: '火炎放射器',
    damage: 8,
    pellets: 1,
    fireIntervalSec: 0.08,
    rangeMeters: 9,
    pickupAmmo: 40,
    maxAmmo: 100,
    explosionRadius: 0,
    isThrowable: false,
    appliesBurn: true,
  },
  rocket: {
    id: 'rocket',
    name: 'ロケットランチャー',
    damage: 120,
    pellets: 1,
    fireIntervalSec: 1.2,
    rangeMeters: 36,
    pickupAmmo: 5,
    maxAmmo: 20,
    explosionRadius: 5.0,
    isThrowable: false,
    appliesBurn: false,
  },
  grenade: {
    id: 'grenade',
    name: '手榴弾',
    damage: 110,
    pellets: 1,
    fireIntervalSec: 0.8,
    rangeMeters: 16,
    pickupAmmo: 6,
    maxAmmo: 20,
    explosionRadius: 4.5,
    isThrowable: true,
    appliesBurn: false,
  },
  molotov: {
    id: 'molotov',
    name: '火炎瓶',
    damage: 50,
    pellets: 1,
    fireIntervalSec: 0.8,
    rangeMeters: 16,
    pickupAmmo: 6,
    maxAmmo: 20,
    explosionRadius: 3.5,
    isThrowable: true,
    appliesBurn: true,
  },
  electro_gun: {
    id: 'electro_gun',
    name: 'エレクトロガン',
    damage: 40,
    pellets: 1,
    fireIntervalSec: 0.05,
    rangeMeters: 14,
    pickupAmmo: 100,
    maxAmmo: 200,
    explosionRadius: 0,
    isThrowable: false,
    appliesBurn: false,
    isElectro: true,
  },
};

/**
 * 車両カテゴリ別スペック定義
 * - maxSpeed: プレイヤー運転時の最高速度 [m/s]
 * - aiMaxSpeed: AI運転時の最高速度補正 [m/s]（任意）
 * - accel: 加速度 [m/s^2]
 * - turnRate: 旋回角速度 [rad/s]
 * - maxHp: 車体最大耐久値
 * - massRatio: 衝突時の質量比（大きいほど押し出しに強い）
 * - rearEndStability: 後輪の横滑り抑制係数
 * - brakeFriction: 通常ブレーキの減速摩擦係数
 * - handbrakeSlide: ハンドブレーキ時のスライド係数
 * - skidThreshold: タイヤ痕（スキッドマーク）が発生する横滑り閾値
 * - antiStrength: スピン・横転に対する復元力係数
 * - colorHex: 車体代表色 (16進数RGB)
 * - widthMeters / lengthMeters / heightMeters: 車体寸法（幅・全長・全高 [m]）
 * - specialAction: 車両固有アクション種別
 * - isLawEnforcement: 警察・軍など法執行機関車両フラグ
 */
export const VEHICLES: Record<VehicleCategory, VehicleSpec> = {
  compact: {
    category: 'compact',
    name: 'コンパクトカー',
    maxSpeed: 22,
    accel: 18,
    turnRate: 3.4,
    maxHp: 100,
    massRatio: 0.8,
    rearEndStability: 1.8,
    brakeFriction: 2.2,
    handbrakeSlide: 0.65,
    skidThreshold: 0.45,
    antiStrength: 1.4,
    colorHex: 0x38bdf8,
    widthMeters: 1.8,
    lengthMeters: 3.6,
    heightMeters: 1.5,
    specialAction: 'none',
  },
  sedan: {
    category: 'sedan',
    name: '東京タクシー / セダン',
    maxSpeed: 26,
    accel: 16,
    turnRate: 2.8,
    maxHp: 130,
    massRatio: 1.0,
    rearEndStability: 2.2,
    brakeFriction: 2.0,
    handbrakeSlide: 0.55,
    skidThreshold: 0.5,
    antiStrength: 1.0,
    colorHex: 0xfacc15,
    widthMeters: 1.9,
    lengthMeters: 4.3,
    heightMeters: 1.7,
    specialAction: 'none',
  },
  sports: {
    category: 'sports',
    name: 'スポーツクーペ',
    maxSpeed: 34,
    accel: 24,
    turnRate: 3.3,
    maxHp: 100,
    massRatio: 0.9,
    rearEndStability: 1.4,
    brakeFriction: 3.0,
    handbrakeSlide: 0.8,
    skidThreshold: 0.3,
    antiStrength: 1.2,
    colorHex: 0xef4444,
    widthMeters: 1.9,
    lengthMeters: 4.2,
    heightMeters: 1.45,
    specialAction: 'none',
  },
  truck: {
    category: 'truck',
    name: '配送トラック',
    maxSpeed: 20,
    accel: 11,
    turnRate: 2.0,
    maxHp: 200,
    massRatio: 2.4,
    rearEndStability: 2.8,
    brakeFriction: 1.2,
    handbrakeSlide: 0.35,
    skidThreshold: 0.65,
    antiStrength: 0.65,
    colorHex: 0xe2e8f0,
    widthMeters: 2.3,
    lengthMeters: 5.4,
    heightMeters: 2.35,
    specialAction: 'none',
  },
  police: {
    category: 'police',
    name: '警視庁パトカー',
    maxSpeed: 30,
    accel: 20,
    turnRate: 3.1,
    maxHp: 150,
    massRatio: 1.15,
    rearEndStability: 2.6,
    brakeFriction: 3.2,
    handbrakeSlide: 0.6,
    skidThreshold: 0.4,
    antiStrength: 0.85,
    colorHex: 0x1e293b,
    widthMeters: 1.9,
    lengthMeters: 4.4,
    heightMeters: 1.85,
    specialAction: 'siren',
    isLawEnforcement: true,
  },
  ambulance: {
    category: 'ambulance',
    name: '救急車',
    maxSpeed: 26,
    accel: 15,
    turnRate: 2.5,
    maxHp: 170,
    massRatio: 1.4,
    rearEndStability: 2.5,
    brakeFriction: 1.8,
    handbrakeSlide: 0.45,
    skidThreshold: 0.55,
    antiStrength: 0.8,
    colorHex: 0xf8fafc,
    widthMeters: 2.1,
    lengthMeters: 4.8,
    heightMeters: 2.0,
    specialAction: 'siren_heal',
  },
  firetruck: {
    category: 'firetruck',
    name: 'ポンプ消防車',
    maxSpeed: 23,
    accel: 12,
    turnRate: 2.1,
    maxHp: 240,
    massRatio: 2.2,
    rearEndStability: 3.0,
    brakeFriction: 1.4,
    handbrakeSlide: 0.35,
    skidThreshold: 0.65,
    antiStrength: 0.55,
    colorHex: 0xdc2626,
    widthMeters: 2.3,
    lengthMeters: 5.8,
    heightMeters: 2.2,
    specialAction: 'water_cannon',
  },
  swat: {
    category: 'swat',
    name: 'SWAT 装甲車',
    maxSpeed: 24,
    aiMaxSpeed: 30,
    accel: 13,
    turnRate: 2.0,
    maxHp: 350,
    massRatio: 2.8,
    rearEndStability: 3.4,
    brakeFriction: 1.8,
    handbrakeSlide: 0.3,
    skidThreshold: 0.7,
    antiStrength: 0.35,
    colorHex: 0x334155,
    widthMeters: 2.4,
    lengthMeters: 5.6,
    heightMeters: 2.55,
    specialAction: 'armored',
    isLawEnforcement: true,
  },
  train: {
    category: 'train',
    name: '山手線 E235系',
    maxSpeed: 28,
    accel: 10,
    turnRate: 0,
    maxHp: Infinity,
    massRatio: Infinity,
    rearEndStability: 4.0,
    brakeFriction: 4.0,
    handbrakeSlide: 0,
    skidThreshold: 1.0,
    antiStrength: 0,
    colorHex: 0x84cc16,
    widthMeters: 2.9,
    lengthMeters: 12.0,
    heightMeters: 2.6,
    specialAction: 'rail',
  },
  bus: {
    category: 'bus',
    name: '都営バス',
    maxSpeed: 19,
    accel: 10,
    turnRate: 1.9,
    maxHp: 260,
    massRatio: 2.6,
    rearEndStability: 3.0,
    brakeFriction: 1.3,
    handbrakeSlide: 0.3,
    skidThreshold: 0.7,
    antiStrength: 0.6,
    colorHex: 0x22c55e,
    widthMeters: 2.4,
    lengthMeters: 7.2,
    heightMeters: 2.9,
    specialAction: 'none',
  },
  taxi: {
    category: 'taxi',
    name: 'タクシー',
    maxSpeed: 27,
    accel: 17,
    turnRate: 2.9,
    maxHp: 130,
    massRatio: 1.0,
    rearEndStability: 2.2,
    brakeFriction: 2.1,
    handbrakeSlide: 0.55,
    skidThreshold: 0.48,
    antiStrength: 1.0,
    colorHex: 0xfacc15,
    widthMeters: 1.9,
    lengthMeters: 4.3,
    heightMeters: 1.75,
    specialAction: 'none',
  },
  tv_van: {
    category: 'tv_van',
    name: 'TV中継車',
    maxSpeed: 22,
    accel: 13,
    turnRate: 2.2,
    maxHp: 180,
    massRatio: 1.8,
    rearEndStability: 2.6,
    brakeFriction: 1.6,
    handbrakeSlide: 0.4,
    skidThreshold: 0.6,
    antiStrength: 0.8,
    colorHex: 0x94a3b8,
    widthMeters: 2.2,
    lengthMeters: 5.0,
    heightMeters: 2.0,
    specialAction: 'none',
  },
  agent_car: {
    category: 'agent_car',
    name: '特殊エージェント車',
    maxSpeed: 33,
    aiMaxSpeed: 34,
    accel: 22,
    turnRate: 3.2,
    maxHp: 200,
    massRatio: 1.3,
    rearEndStability: 2.8,
    brakeFriction: 3.2,
    handbrakeSlide: 0.6,
    skidThreshold: 0.38,
    antiStrength: 0.7,
    colorHex: 0x0f172a,
    widthMeters: 1.95,
    lengthMeters: 4.5,
    heightMeters: 1.65,
    specialAction: 'siren',
    isLawEnforcement: true,
  },
  tank: {
    category: 'tank',
    name: '戦車',
    maxSpeed: 16,
    accel: 8,
    turnRate: 1.5,
    maxHp: 1000,
    massRatio: 8.0,
    rearEndStability: 4.0,
    brakeFriction: 3.0,
    handbrakeSlide: 0.1,
    skidThreshold: 0.9,
    antiStrength: 0.1,
    colorHex: 0x3f6212,
    widthMeters: 2.8,
    lengthMeters: 6.2,
    heightMeters: 2.45,
    specialAction: 'cannon',
    isLawEnforcement: true,
  },
  apc: {
    category: 'apc',
    name: '装甲輸送車',
    maxSpeed: 22,
    accel: 12,
    turnRate: 2.0,
    maxHp: 480,
    massRatio: 3.8,
    rearEndStability: 3.5,
    brakeFriction: 2.0,
    handbrakeSlide: 0.25,
    skidThreshold: 0.75,
    antiStrength: 0.25,
    colorHex: 0x4d7c0f,
    widthMeters: 2.5,
    lengthMeters: 5.8,
    heightMeters: 2.3,
    specialAction: 'armored',
    isLawEnforcement: true,
  },
  land_roamer: {
    category: 'land_roamer',
    name: 'ランドローマー',
    maxSpeed: 27,
    accel: 17,
    turnRate: 2.7,
    maxHp: 240,
    massRatio: 1.7,
    rearEndStability: 2.6,
    brakeFriction: 2.2,
    handbrakeSlide: 0.45,
    skidThreshold: 0.5,
    antiStrength: 0.65,
    colorHex: 0x65a30d,
    widthMeters: 2.1,
    lengthMeters: 4.6,
    heightMeters: 2.0,
    specialAction: 'armored',
    isLawEnforcement: true,
  },
  armed_land_roamer: {
    category: 'armed_land_roamer',
    name: '武装ランドローマー',
    maxSpeed: 27,
    accel: 17,
    turnRate: 2.7,
    maxHp: 280,
    massRatio: 1.9,
    rearEndStability: 2.6,
    brakeFriction: 2.2,
    handbrakeSlide: 0.45,
    skidThreshold: 0.5,
    antiStrength: 0.6,
    colorHex: 0x365314,
    widthMeters: 2.1,
    lengthMeters: 4.7,
    heightMeters: 2.1,
    specialAction: 'turret',
    isLawEnforcement: true,
  },
  gang_car: {
    category: 'gang_car',
    name: '勢力専用車',
    maxSpeed: 30,
    accel: 20,
    turnRate: 3.1,
    maxHp: 150,
    massRatio: 1.1,
    rearEndStability: 2.2,
    brakeFriction: 2.5,
    handbrakeSlide: 0.65,
    skidThreshold: 0.4,
    antiStrength: 0.9,
    colorHex: 0x9333ea,
    widthMeters: 1.95,
    lengthMeters: 4.4,
    heightMeters: 1.65,
    specialAction: 'none',
  },
};

/** 犯罪行為ごとの手配スコア加算重み */
export const CRIME_SCORE_WEIGHTS = {
  civilianKill: 25, // 市民NPC殺害時の手配スコア加算値
  civilianVehicleExplode: 100, // 一般車両爆破時の手配スコア加算値
  copKill: 180, // 警官殺害時の手配スコア加算値
  policeCarExplode: 250, // パトカー爆破時の手配スコア加算値
  swatKill: 220, // SWAT隊員殺害時の手配スコア加算値
  swatVehicleExplode: 350, // SWAT装甲車爆破時の手配スコア加算値
  agentKill: 300, // 特殊エージェント殺害時の手配スコア加算値
  agentVehicleExplode: 450, // エージェント車爆破時の手配スコア加算値
  militaryKill: 350, // 軍人殺害時の手配スコア加算値
  militaryVehicleExplode: 500, // 軍用車両爆破時の手配スコア加算値
} as const;

/**
 * 警戒レベル（手配度 Lv.1〜Lv.6）別の仕様定義
 * - level: 警戒レベル (1〜6)
 * - crimeScoreThreshold: 当該レベルに到達するために必要な累積犯罪スコア
 * - maxPoliceCars: 同時に追跡に出動できる警察/軍車両の上限台数
 * - cooldownSec: 視界外での自然解除タイマー [秒]（0 の場合は自然解除なし）
 * - deployVehicles: 出動する車両カテゴリ一覧
 * - hasRoadblock: 進行方向先へのロードブロック展開を行うか
 * - arrestAllowed: 徒歩プレイヤーへの逮捕試行を行うか（false なら即射殺）
 * - replacesPolice: 通常パトカーを置き換える上位部隊か（Lv.5エージェント/Lv.6軍隊）
 */
export const WANTED_LEVELS: WantedLevelSpec[] = [
  {
    level: 1,
    crimeScoreThreshold: 100,
    maxPoliceCars: 1,
    cooldownSec: 15,
    deployVehicles: ['police'],
    hasRoadblock: false,
    arrestAllowed: true,
    replacesPolice: false,
  },
  {
    level: 2,
    crimeScoreThreshold: 300,
    maxPoliceCars: 2,
    cooldownSec: 0,
    deployVehicles: ['police'],
    hasRoadblock: false,
    arrestAllowed: true,
    replacesPolice: false,
  },
  {
    level: 3,
    crimeScoreThreshold: 600,
    maxPoliceCars: 2,
    cooldownSec: 0,
    deployVehicles: ['police'],
    hasRoadblock: true,
    arrestAllowed: true,
    replacesPolice: false,
  },
  {
    level: 4,
    crimeScoreThreshold: 1000,
    maxPoliceCars: 3, // 通常パトカー最大2台 + SWATバン1台
    cooldownSec: 0,
    deployVehicles: ['police', 'swat'],
    hasRoadblock: true,
    arrestAllowed: true,
    replacesPolice: false,
  },
  {
    level: 5,
    crimeScoreThreshold: 1600,
    maxPoliceCars: 5,
    cooldownSec: 0,
    deployVehicles: ['agent_car'],
    hasRoadblock: true,
    arrestAllowed: false,
    replacesPolice: true,
  },
  {
    level: 6,
    crimeScoreThreshold: 2400,
    maxPoliceCars: 6,
    cooldownSec: 0,
    deployVehicles: ['land_roamer', 'apc', 'tank', 'armed_land_roamer'],
    hasRoadblock: true,
    arrestAllowed: false,
    replacesPolice: true,
  },
];

/** プレイヤー識別カラーパレット（参加順等に割り当て） */
export const PLAYER_COLORS = [
  '#38bdf8', // Sky（プレイヤー1標準色）
  '#f43f5e', // Rose（プレイヤー2標準色）
  '#22c55e', // Green（プレイヤー3標準色）
  '#facc15', // Yellow（プレイヤー4標準色）
  '#c084fc', // Purple（プレイヤー5標準色）
  '#fb923c', // Orange（プレイヤー6標準色）
] as const;
