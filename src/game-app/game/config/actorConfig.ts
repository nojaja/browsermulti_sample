import type { NpcPedRole } from '../npc/NpcTypes';
import { PLAYER_CONFIG } from './gameConfig';
import { PED_WALK_SPEED, PEDESTRIAN_CORPSE_DURATION_SEC } from './npcConfig';

/**
 * プレイヤー・Bot・NPC 共通の役割型
 */
export type ActorRole = 'player' | 'bot' | NpcPedRole;

/** 共通当たり判定半径 [m]（NPC基準 0.4m に統一） */
export const ACTOR_COLLISION_RADIUS = 0.4;

/** 共通死体残存時間 [秒] */
export const ACTOR_CORPSE_DURATION_SEC = PEDESTRIAN_CORPSE_DURATION_SEC;

/** 役割ごとのキャラクター基本設定 */
export interface ActorRoleConfig {
  maxHp: number;
  maxArmor: number;
  walkSpeed: number;
  sprintSpeed: number;
  maxWeaponSlots: number;
  canBeRevived: boolean;
  canPickupItems: boolean;
  countsForCrimeScore: boolean;
}

const DEFAULT_NPC_CONFIG: ActorRoleConfig = {
  maxHp: 60,
  maxArmor: PLAYER_CONFIG.maxArmor,
  walkSpeed: PED_WALK_SPEED,
  sprintSpeed: 6.5,
  maxWeaponSlots: 1,
  canBeRevived: true,
  canPickupItems: false,
  countsForCrimeScore: false,
};

/**
 * 役割別のキャラクター設定マップ
 */
export const ACTOR_ROLE_CONFIGS: Record<ActorRole, ActorRoleConfig> = {
  player: {
    maxHp: PLAYER_CONFIG.maxHp,
    maxArmor: PLAYER_CONFIG.maxArmor,
    walkSpeed: PLAYER_CONFIG.walkSpeed,
    sprintSpeed: PLAYER_CONFIG.sprintSpeed,
    maxWeaponSlots: 3,
    canBeRevived: false,
    canPickupItems: true,
    countsForCrimeScore: true,
  },
  bot: {
    maxHp: PLAYER_CONFIG.maxHp,
    maxArmor: PLAYER_CONFIG.maxArmor,
    walkSpeed: PLAYER_CONFIG.walkSpeed,
    sprintSpeed: PLAYER_CONFIG.sprintSpeed,
    maxWeaponSlots: 3,
    canBeRevived: false,
    canPickupItems: true,
    countsForCrimeScore: true,
  },
  civilian: { ...DEFAULT_NPC_CONFIG },
  mugger: { ...DEFAULT_NPC_CONFIG, sprintSpeed: 6.5 },
  side_by_side_walker: { ...DEFAULT_NPC_CONFIG },
  car_thief: { ...DEFAULT_NPC_CONFIG, sprintSpeed: 6.0 },
  paramedic: { ...DEFAULT_NPC_CONFIG, sprintSpeed: 5.0 },
  firefighter: { ...DEFAULT_NPC_CONFIG, sprintSpeed: 5.0 },
  cop: { ...DEFAULT_NPC_CONFIG, walkSpeed: 3.6, sprintSpeed: PLAYER_CONFIG.sprintSpeed },
  swat_trooper: { ...DEFAULT_NPC_CONFIG, maxHp: 120, sprintSpeed: 6.5 },
  agent: { ...DEFAULT_NPC_CONFIG, sprintSpeed: 6.5 },
  soldier: { ...DEFAULT_NPC_CONFIG, maxHp: 120, sprintSpeed: 6.5 },
  hansya_member: { ...DEFAULT_NPC_CONFIG, sprintSpeed: 5.0 },
};

/**
 * 役割別設定取得。
 * 指定された役割に対応するキャラクター設定を返し、未定義の場合はデフォルト設定を返す。
 * 役割ごとのステータス参照を一元化し、安全なフォールバックを提供するため。
 * @param role キャラクターの役割
 * @returns 対応するキャラクター設定
 */
export function getActorRoleConfig(role: ActorRole): ActorRoleConfig {
  return ACTOR_ROLE_CONFIGS[role] ?? DEFAULT_NPC_CONFIG;
}
