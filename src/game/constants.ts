import type { MapId } from '../map/MapSpecs';
export type { MapId };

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
  specialAction: 'none' | 'siren' | 'siren_heal' | 'water_cannon' | 'armored' | 'rail' | 'cannon' | 'turret';
  isLawEnforcement?: boolean;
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

export {
  EXPLOSION_SPECS,
  MAX_PARKED_CARS,
  PLAYER_VISIBILITY_RADIUS,
  PLAYER_CONFIG,
  WEAPONS,
  VEHICLES,
  CRIME_SCORE_WEIGHTS,
  WANTED_LEVELS,
  PLAYER_COLORS,
} from './config/gameConfig';
