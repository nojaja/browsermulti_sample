import { PLAYER_COLORS } from '../game/constants';
import type { WeaponId } from '../game/GameTypes';
import type { WorldState } from '../game/WorldState';
import type { FireZone, HazardEntity } from '../game/WorldTypes';
import { applySyncedCombatants, buildSyncedCombatants, type MatchEndCombatant } from './MatchResultSync';
import { buildSyncedVehicleMissions, type SyncedVehicleMission, syncVehicleMissions } from './VehicleMissionSync';
import {
  buildSyncedOpenRiders,
  buildSyncedVehicleDamage,
  buildSyncedVehicleWeapons,
  type SyncedOpenRider,
  type SyncedVehicleDamage,
  type SyncedVehicleWeapon,
  syncOpenRiders,
  syncVehicleDamage,
  syncVehicleWeapons,
} from './VehicleStateSync';

export type { SyncedVehicleMission } from './VehicleMissionSync';
export type { SyncedOpenRider, SyncedVehicleDamage, SyncedVehicleWeapon } from './VehicleStateSync';
export { applyInterpolatedSnapshot } from './GuestSnapshot';
export { buildHostSnapshotEntities } from './HostSnapshot';
export {
  applyMatchEndPayload,
  buildMatchEndPayload,
  type MatchEndCombatant,
  type MatchEndPayload,
} from './MatchResultSync';
export { applyVfxEventsPayload, buildVfxEventsPayload, type VfxEventsPayload } from './VfxEventSync';
export { SnapshotInterpolator } from './SnapshotInterpolator';

export interface MatchPlayerInfo {
  id: string;
  name: string;
  isBot: boolean;
  colorIndex: number;
}

export interface SyncedWeaponSlot {
  id: WeaponId;
  ammo: number | null;
}

export interface SyncedPlayerState {
  id: string;
  alive: boolean;
  hp: number;
  armor: number;
  score: number;
  kills: number;
  deaths: number;
  wantedLevel: number;
  activeWeaponIndex: number;
  weapons: SyncedWeaponSlot[];
  respawnTimer: number;
  stunTimer: number;
  invulnTimer: number;
  invisTimer: number;
  electroTimer: number;
  doubleDamageTimer: number;
  fastReloadTimer: number;
}

export interface SyncedPlayerCorpse {
  id: string;
  playerId: string;
  x: number;
  y: number;
  z?: number;
  angle: number;
  colorIndex: number;
  isCharred: boolean;
  timer: number;
}

export interface WorldSyncPayload {
  players: SyncedPlayerState[];
  respawningPickupIds: string[];
  vehicleWeapons: SyncedVehicleWeapon[];
  /** 損傷した車両だけ（載っていない車両は無傷として扱う） */
  vehicleDamage?: SyncedVehicleDamage[];
  combatants: MatchEndCombatant[];
  playerCorpses?: SyncedPlayerCorpse[];
  fireZones?: FireZone[];
  hazards?: HazardEntity[];
  /** 目的地または乗車停留所があるアクティブな車両ミッション一覧（無ければ省略） */
  activeMissions?: SyncedVehicleMission[];
  /** オープン車両を運転している NPC（いなければ省略） */
  openRiders?: SyncedOpenRider[];
}

/**
 * 処理名: ワールド詳細同期ペイロード構築
 * 処理概要: プレイヤー詳細・ピックアップ状態・車両武装・戦績・死体情報を同期用JSONペイロードへまとめる。
 * 実装理由: バイナリスナップショットに含まれない詳細なゲーム状態を低頻度で同期するため。
 * @param world ホスト側のワールド状態
 * @returns ワールド詳細同期ペイロード
 */
export function buildWorldSyncPayload(world: WorldState): WorldSyncPayload {
  const players: SyncedPlayerState[] = Array.from(world.players.values()).map((p) => ({
    id: p.id,
    alive: p.alive,
    hp: p.hp,
    armor: p.armor,
    score: p.score,
    kills: p.kills,
    deaths: p.deaths,
    wantedLevel: p.wantedLevel,
    activeWeaponIndex: p.activeWeaponIndex,
    weapons: p.weapons.map((w) => ({
      id: w.id,
      ammo: Number.isFinite(w.ammo) ? w.ammo : null,
    })),
    respawnTimer: p.respawnTimer,
    stunTimer: p.stunTimer,
    invulnTimer: p.invulnTimer,
    invisTimer: p.invisTimer,
    electroTimer: p.electroTimer,
    doubleDamageTimer: p.doubleDamageTimer,
    fastReloadTimer: p.fastReloadTimer,
  }));

  const respawningPickupIds = world.pickups.filter((pk) => pk.respawnTimer > 0).map((pk) => pk.id);

  const vehicleWeapons = buildSyncedVehicleWeapons(world);

  const vehicleDamage = buildSyncedVehicleDamage(world);

  const combatants: MatchEndCombatant[] = buildSyncedCombatants(world);

  const playerCorpses: SyncedPlayerCorpse[] = world.playerCorpses.map(cloneSyncedCorpse);

  const fireZones: FireZone[] = world.fireZones.map((fz) => ({ ...fz }));
  const hazards: HazardEntity[] = world.hazards.map((hz) => ({ ...hz }));
  const activeMissions = buildSyncedVehicleMissions(world);
  const openRiders = buildSyncedOpenRiders(world);

  return {
    players,
    respawningPickupIds,
    vehicleWeapons,
    vehicleDamage,
    combatants,
    playerCorpses,
    fireZones,
    hazards,
    ...(activeMissions.length > 0 ? { activeMissions } : {}),
    ...(openRiders.length > 0 ? { openRiders } : {}),
  };
}

/**
 * プレイヤー詳細状態の同期
 * 同期ペイロードから各プレイヤーの体力・武器・特殊効果タイマーを更新する。
 * applyWorldSyncPayloadの認知的複雑度を下げるために実装。
 * @param world ワールド状態
 * @param players 同期プレイヤー状態配列
 */
function syncPlayerDetails(world: WorldState, players: SyncedPlayerState[]): void {
  for (const item of players) {
    const p = world.players.get(item.id);
    if (!p) continue;
    p.alive = item.alive;
    p.hp = item.hp;
    p.armor = item.armor;
    p.score = item.score;
    p.kills = item.kills;
    p.deaths = item.deaths;
    p.wantedLevel = item.wantedLevel;
    p.weapons = item.weapons.map((w) => ({
      id: w.id,
      ammo: w.ammo === null || w.id === 'fist' ? Infinity : w.ammo,
    }));
    if (p.weapons.length === 0) {
      p.weapons = [{ id: 'fist', ammo: Infinity }];
    }
    p.activeWeaponIndex = Math.max(0, Math.min(p.weapons.length - 1, item.activeWeaponIndex));
    p.respawnTimer = item.respawnTimer;
    p.stunTimer = item.stunTimer;
    p.invulnTimer = item.invulnTimer;
    p.invisTimer = item.invisTimer;
    p.electroTimer = item.electroTimer;
    p.doubleDamageTimer = item.doubleDamageTimer;
    p.fastReloadTimer = item.fastReloadTimer;
  }
}

/**
 * 死体レコードを同期用フォーマットへ複製する
 * buildWorldSyncPayload と syncPlayerCorpses のコード重複を排除するために実装。
 * @param c 死体データ
 * @returns 複製された死体データ
 */
function cloneSyncedCorpse(c: SyncedPlayerCorpse): SyncedPlayerCorpse {
  return {
    id: c.id,
    playerId: c.playerId,
    x: c.x,
    y: c.y,
    ...(c.z !== undefined ? { z: c.z } : {}),
    angle: c.angle,
    colorIndex: c.colorIndex,
    isCharred: Boolean(c.isCharred),
    timer: c.timer,
  };
}

/**
 * 死体配列の同期反映
 * 同期ペイロードの死体一覧でワールドの死体リストを置き換える。
 * applyWorldSyncPayloadの認知的複雑度を下げるために実装。
 * @param world ワールド状態
 * @param corpses 同期された死体配列
 */
function syncPlayerCorpses(world: WorldState, corpses: SyncedPlayerCorpse[] | undefined): void {
  if (!Array.isArray(corpses)) return;
  world.playerCorpses.length = 0;
  for (const c of corpses) {
    world.playerCorpses.push(cloneSyncedCorpse(c));
  }
}

/**
 * 炎上ゾーン・設置ハザードの同期反映
 * 同期ペイロードの炎上ゾーンと地雷等の設置ハザードをゲスト側へ反映する。
 * applyWorldSyncPayloadの認知的複雑度を下げるために実装。
 * @param world ワールド状態
 * @param payload ワールド詳細同期ペイロード
 */
function syncFireZonesAndHazards(world: WorldState, payload: WorldSyncPayload): void {
  if (Array.isArray(payload.fireZones)) {
    world.fireZones.length = 0;
    for (const fz of payload.fireZones) {
      world.fireZones.push({ ...fz });
    }
  }
  if (Array.isArray(payload.hazards)) {
    world.hazards.length = 0;
    for (const hz of payload.hazards) {
      world.hazards.push({ ...hz });
    }
  }
}

/**
 * 処理名: ワールド詳細同期ペイロード適用
 * 処理概要: 受信したワールド詳細同期ペイロードをゲスト側のワールド状態へ反映する。
 * 実装理由: HP・武器・ピックアップ・スコア・炎上ゾーン・ハザード等の状態をホストと一致させるため。
 * @param world ゲスト側のワールド状態
 * @param payload ホストから受信した同期ペイロード
 */
export function applyWorldSyncPayload(world: WorldState, payload: WorldSyncPayload): void {
  syncPlayerDetails(world, payload.players);
  syncPlayerCorpses(world, payload.playerCorpses);
  syncFireZonesAndHazards(world, payload);

  const respawningSet = new Set(payload.respawningPickupIds);
  for (const pk of world.pickups) {
    pk.respawnTimer = respawningSet.has(pk.id) ? Math.max(pk.respawnTimer, 1) : 0;
  }

  syncVehicleWeapons(world, payload.vehicleWeapons);
  syncVehicleDamage(world, payload.vehicleDamage);
  syncVehicleMissions(world, payload.activeMissions);
  syncOpenRiders(world, payload.openRiders);
  applySyncedCombatants(world, payload.combatants);
}

/**
 * 処理名: プレイヤーカラー取得
 * 処理概要: 指定プレイヤーIDに対応するカラーコード（HEX）を返す。
 * 実装理由: HUD・チャット・リザルト画面で一貫したプレイヤー識別色を表示するため。
 * @param world ワールド状態
 * @param playerId 対象プレイヤーID
 * @param fallbackIndex プレイヤー未登録時に使用するデフォルトインデックス
 * @returns カラーコード文字列（HEX）
 */
export function getPlayerColorHex(world: WorldState, playerId: string, fallbackIndex = 0): string {
  const colorIndex = world.players.get(playerId)?.colorIndex ?? fallbackIndex;
  return PLAYER_COLORS[colorIndex % PLAYER_COLORS.length];
}

/**
 * 処理名: レーダー座標適用
 * 処理概要: 受信した粗座標配列をゲスト側のプレイヤー座標へ順番に反映する。
 * 実装理由: AOI外のプレイヤー位置をレーダー表示用に更新するため。
 * @param world ゲスト側のワールド状態
 * @param coords 受信したプレイヤー座標配列
 */
export function applyRadarPositions(world: WorldState, coords: { x: number; y: number }[]): void {
  const players = Array.from(world.players.values());
  for (let i = 0; i < players.length && i < coords.length; i++) {
    players[i].x = coords[i].x;
    players[i].y = coords[i].y;
  }
}
