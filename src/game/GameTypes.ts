import type { MapId } from '../map/MapSpecs';
import type { WeaponId } from '../map/MapTypes';

export type { MapId, WeaponId };

export type TireCoatCode = 0 | 1 | 2 | 3; // 0=None, 1=Mud, 2=Blood, 3=Water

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
