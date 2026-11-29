export type ExplosionClass =
  | 'EXPLODE_SMALL'
  | 'EXPLODE_NORMAL'
  | 'EXPLODE_LARGE'
  | 'EXPLODE_NO_RING';

export interface ExplosionClassSpec {
  radiusMeters: number;
  hasRing: boolean;
  shakeAmplitude: number;
  shakeDurationSec: number;
}

/**
 * 仕様 1.1節: 爆発クラス分類 (1ブロック = 4.0m 基準)
 */
export const EXPLOSION_SPECS: Record<ExplosionClass, ExplosionClassSpec> = {
  EXPLODE_SMALL: {
    radiusMeters: 6.5,
    hasRing: true,
    shakeAmplitude: 0.45,
    shakeDurationSec: 0.28,
  },
  EXPLODE_NORMAL: {
    radiusMeters: 11.0,
    hasRing: true,
    shakeAmplitude: 0.8,
    shakeDurationSec: 0.36,
  },
  EXPLODE_LARGE: {
    radiusMeters: 18.0,
    hasRing: true,
    shakeAmplitude: 1.2,
    shakeDurationSec: 0.45,
  },
  EXPLODE_NO_RING: {
    radiusMeters: 7.0,
    hasRing: false,
    shakeAmplitude: 0.3,
    shakeDurationSec: 0.25,
  },
};

export const MAX_PARKED_CARS = 144;
export const PLAYER_VISIBILITY_RADIUS = 28;

export const PLAYER_CONFIG = {
  maxHp: 100,
  maxArmor: 100,
  walkSpeed: 4.5,
  sprintSpeed: 7.0,
  respawnWaitSec: 3.0,
  respawnInvulnSec: 2.0,
  tileSizeMeters: 4.0,
} as const;

export type WeaponId =
  | 'fist'
  | 'pistol'
  | 'dual_pistol'
  | 'smg'
  | 'silenced_smg'
  | 'shotgun'
  | 'flamethrower'
  | 'rocket'
  | 'grenade'
  | 'molotov'
  | 'electro_gun';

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

export type VehicleCategory =
  | 'compact'
  | 'sedan'
  | 'sports'
  | 'truck'
  | 'police'
  | 'ambulance'
  | 'firetruck'
  | 'swat'
  | 'train'
  | 'bus'
  | 'taxi'
  | 'tv_van'
  | 'agent_car'
  | 'tank'
  | 'apc'
  | 'land_roamer'
  | 'armed_land_roamer'
  | 'gang_car';

export interface VehicleSpec {
  category: VehicleCategory;
  name: string;
  maxSpeed: number;
  aiMaxSpeed?: number; // AI操縦時限定の最高速補正（SWATバン等）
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
  specialAction: 'none' | 'siren' | 'siren_heal' | 'water_cannon' | 'armored' | 'rail' | 'cannon' | 'turret';
  isLawEnforcement?: boolean;
}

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

export const CRIME_SCORE_WEIGHTS = {
  civilianKill: 25,
  civilianVehicleExplode: 100,
  copKill: 180,
  policeCarExplode: 250,
  swatKill: 220,
  swatVehicleExplode: 350,
  agentKill: 300,
  agentVehicleExplode: 450,
  militaryKill: 350,
  militaryVehicleExplode: 500,
} as const;

export interface WantedLevelSpec {
  level: number;
  crimeScoreThreshold: number;
  maxPoliceCars: number;
  cooldownSec: number; // 0 = 自然解除なし
  deployVehicles: VehicleCategory[];
  hasRoadblock: boolean;
  arrestAllowed: boolean;
  replacesPolice: boolean;
}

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

export type MapId = 'shibuya' | 'shinjuku' | 'tokyo' | 'yamanote_full' | 'test_layers';

export interface MapSpec {
  id: MapId;
  name: string;
  description: string;
  width: number;
  height: number;
  seed: number;
  hasCircularTrain: boolean;
}

export const MAPS: MapSpec[] = [
  {
    id: 'shibuya',
    name: '渋谷スクランブル・アリーナ',
    description: '密集商業ビルと交差点での乱戦向き（1〜6人）',
    width: 96,
    height: 96,
    seed: 101,
    hasCircularTrain: false,
  },
  {
    id: 'shinjuku',
    name: '新宿西口・歌舞伎町エリア',
    description: '高層ビル街とネオン路地裏の二面性（2〜6人）',
    width: 112,
    height: 112,
    seed: 202,
    hasCircularTrain: false,
  },
  {
    id: 'tokyo',
    name: '東京・皇居外苑エリア',
    description: '広い大通りとお濠を巡る高速チェイス（2〜6人）',
    width: 128,
    height: 96,
    seed: 303,
    hasCircularTrain: false,
  },
  {
    id: 'yamanote_full',
    name: '山手線 全域マップ',
    description: '環状列車が走るフルスケール都市（4〜6人/探索）',
    width: 320,
    height: 560,
    seed: 404,
    hasCircularTrain: true,
  },
  {
    id: 'test_layers',
    name: 'テスト区画（坂・段差・3レイヤー検証）',
    description: '坂・段差・高架・幹線/生活道路・抜け道を凝縮した検証専用マップ',
    width: 96,
    height: 96,
    seed: 505,
    hasCircularTrain: true,
  },
];

export const PLAYER_COLORS = [
  '#38bdf8', // Sky
  '#f43f5e', // Rose
  '#22c55e', // Green
  '#facc15', // Yellow
  '#c084fc', // Purple
  '#fb923c', // Orange
] as const;
