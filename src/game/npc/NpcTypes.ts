import { WeaponId } from '../constants';

export type AiControlMode = 'dummy' | 'physics';

export type NpcDriverRole =
  | 'civilian'
  | 'police'
  | 'swat'
  | 'agent'
  | 'military'
  | 'paramedic'
  | 'firefighter'
  | 'gang'
  | 'bus_driver'
  | 'taxi_driver'
  | 'tv_crew'
  | 'car_thief';

export type NpcDriverState =
  | 'patrol'
  | 'blocked_honking'
  | 'yielding_to_siren'
  | 'panic_drive'
  | 'panic_flee_foot'
  | 'evacuate_fire'
  | 'carjacked_flee'
  | 'carjacked_retaliate'
  | 'pursuing'
  | 'responding_emergency'
  | 'leaving_scene'
  | 'deploying_crew'
  | 'bus_stop_wait'
  | 'goto_area'
  | 'follow_car'
  | 'braking_stop';

export type ThreatSearchMode = 'none' | 'line_of_sight' | 'area';
export type ThreatReactionMode = 'none' | 'attack' | 'flee';

export interface NpcDriverAI {
  role: NpcDriverRole;
  state: NpcDriverState;
  aggression: boolean;
  maxDriveSpeed: number | null;
  stayInCar: boolean;
  useCarWeapon: boolean;
  isAggressivePersonality: boolean;
  isDummyTraffic: boolean;
  gangId?: string;
  targetEntityId?: string | null;
  targetX?: number;
  targetY?: number;
  stateTimer: number;
  emergencyApproachTimer?: number;
  stopLineCooldown: number;
  lastTileKey: string;
  threatSearch: ThreatSearchMode;
  threatReaction: ThreatReactionMode;
  crewDeployed: boolean;
  missionOrder?: 'goto_area' | 'follow_car' | 'kill_char' | 'destroy_car' | 'drive_away' | null;
  blockedTime?: number;
  avoidanceMode?: 'none' | 'detour' | 'reverse';
  avoidanceTimer?: number;
  avoidanceDir?: -1 | 1;
  avoidanceTargetAngle?: number;
  avoidanceBaseAngle?: number;
  avoidanceLaneX?: number;
  avoidanceLaneY?: number;
  roadAlignTimer?: number;
}

export type NpcPedRole =
  | 'civilian'
  | 'mugger'
  | 'elvis'
  | 'car_thief'
  | 'paramedic'
  | 'firefighter'
  | 'cop'
  | 'swat_trooper'
  | 'agent'
  | 'soldier'
  | 'gang_member';

export type NpcPedState =
  | 'walk'
  | 'wait_crosswalk'
  | 'flee'
  | 'retaliate'
  | 'knockdown'
  | 'steal_car'
  | 'reclaim_car'
  | 'reviving'
  | 'firefighting'
  | 'returning_to_vehicle'
  | 'combat'
  | 'arrest'
  | 'dead'
  | 'revived';

export interface NpcPedestrian {
  id: string;
  numericId?: number;
  role: NpcPedRole;
  state: NpcPedState;
  x: number;
  y: number;
  z?: number;
  vz?: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  downed: boolean;
  timer: number;
  weaponId: WeaponId;
  fireCooldown: number;
  gangId?: string;
  sourceVehicleId?: string | null;
  targetId?: string | null;
  targetX?: number;
  targetY?: number;
  fleeOriginX?: number;
  fleeOriginY?: number;
  onFire?: boolean;
  fireTimer?: number;
  shockProgress?: number;
  isShockedThisTick?: boolean;
  isCharred?: boolean;
  vehicleRamCooldown?: number;
  avoidSide?: -1 | 1;
  avoidTimer?: number;
}
