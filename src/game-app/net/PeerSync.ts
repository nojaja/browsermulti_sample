import { VEHICLE_SMOKE_HP_RATIO, vehicleHpRatio } from '../../domain/vfx/vehicleDamageVfx';
import { NpcPedestrianActor } from '../game/CharacterActor';
import { PLAYER_COLORS, type WeaponId } from '../game/constants';
import type { VehicleMissionState } from '../game/systems/MissionTypes';
import type { VehicleActor } from '../game/VehicleActor';
import type { WorldState } from '../game/WorldState';
import type {
  BloodSparkEvent,
  ExplosionEvent,
  FireZone,
  HazardEntity,
  MeleeHitEvent,
  NpcPedestrian,
  ShotAudioEvent,
  SparkEvent,
  WaterJetEvent,
} from '../game/WorldTypes';
import { getPedNumericId } from './SnapshotIds';

export { applyInterpolatedSnapshot } from './GuestSnapshot';
export { buildHostSnapshotEntities } from './HostSnapshot';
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

export interface SyncedVehicleWeapon {
  id: string;
  vehicleWeapon: VehicleActor['vehicleWeapon'];
  vehicleWeaponAmmo: number;
}

/** 車両の損傷状態（煤・凹み・火花・煙・炎の演出をゲスト側でも出すため。visual_update_daytime_tokyo_spec §8.4） */
export interface SyncedVehicleDamage {
  id: string;
  hp: number;
  maxHp: number;
  onFire: boolean;
  damageMask: number;
  burnGraceTimer: number;
}

/** 同期用の車両ミッション状態（目的地マーカー・矢印をゲスト・観戦者・リプレイで再現するため） */
export interface SyncedVehicleMission {
  id: string;
  vehicleId: string;
  vehicleCategory: VehicleMissionState['vehicleCategory'];
  mode: VehicleMissionState['mode'];
  ownerId: string;
  destX: number;
  destY: number;
  destZ: number;
  destYaw: number;
  destKind: VehicleMissionState['destKind'];
  /** 目的地マーカーの枠（古いリプレイには無い） */
  marker?: VehicleMissionState['marker'];
  phase: VehicleMissionState['phase'];
  /** バスに乗っている人数（目的地マーカーの色分けと表示に使う。バス以外は無い） */
  onboardPassengerCount?: number;
  /** バスの乗客の定員（バス以外は無い） */
  passengerCapacity?: number;
  /** バスの乗車マーカーを置く停留所 */
  pickupStop?: VehicleMissionState['pickupStop'];
  /** 目的地が無い（バスの乗車マーカーだけを出している）ときだけ false */
  hasDestination?: boolean;
}

/** 車外から見えるオープン車両（電動キックボード等）を運転している NPC の、外見を決める情報 */
export interface SyncedOpenRider {
  vehicleId: string;
  role: NpcPedestrian['role'];
  /** 歩行者の同期と同じ数値 ID（乗車中と降車後で同じ色違いになる） */
  numericId: number;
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
  /** 目的地が確定しているアクティブな車両ミッション一覧（無ければ省略） */
  activeMissions?: SyncedVehicleMission[];
  /** オープン車両を運転している NPC（いなければ省略） */
  openRiders?: SyncedOpenRider[];
}

export interface VfxEventsPayload {
  explosions?: ExplosionEvent[];
  molotovImpacts?: Array<{ x: number; y: number }>;
  shots?: ShotAudioEvent[];
  bloodSparks?: BloodSparkEvent[];
  sparks?: SparkEvent[];
  meleeHits?: MeleeHitEvent[];
  waterJets?: WaterJetEvent[];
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

  const vehicleWeapons: SyncedVehicleWeapon[] = Array.from(world.vehicles.values())
    .filter((v) => v.vehicleWeapon !== null)
    .map((v) => ({
      id: v.id,
      vehicleWeapon: v.vehicleWeapon,
      vehicleWeaponAmmo: v.vehicleWeaponAmmo,
    }));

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
 * 目的地が確定しているアクティブな車両ミッションを同期用配列へ抽出する
 * @param world ホスト側のワールド状態
 * @returns 同期用ミッション一覧
 */
function buildSyncedVehicleMissions(world: WorldState): SyncedVehicleMission[] {
  const out: SyncedVehicleMission[] = [];
  for (const m of world.vehicleMissions.activeMissions.values()) {
    if (!m.hasDestination && !m.pickupStop) continue;
    out.push({
      id: m.id,
      vehicleId: m.vehicleId,
      vehicleCategory: m.vehicleCategory,
      mode: m.mode,
      ownerId: m.ownerId,
      destX: m.destX,
      destY: m.destY,
      destZ: m.destZ,
      destYaw: m.destYaw,
      destKind: m.destKind,
      marker: m.marker,
      phase: m.phase,
      onboardPassengerCount: m.onboardPassengerCount,
      passengerCapacity: m.passengerCapacity,
      pickupStop: m.pickupStop,
      ...(m.hasDestination ? {} : { hasDestination: false }),
    });
  }
  return out;
}

/**
 * オープン車両を運転している NPC の外見の情報を同期用配列へ抽出する
 * @param world ホスト側のワールド状態
 * @returns 同期用の一覧
 */
function buildSyncedOpenRiders(world: WorldState): SyncedOpenRider[] {
  const out: SyncedOpenRider[] = [];
  for (const v of world.vehicles.values()) {
    if (!v.spec.openRider || !v.npcDriver) continue;
    out.push({ vehicleId: v.id, role: v.npcDriver.role, numericId: getPedNumericId(v.npcDriver) });
  }
  return out;
}

/**
 * オープン車両を運転している NPC を、ゲスト側の車両へ反映する（降りた後の歩行者と同じ ID にして、外見をそろえる）
 * @param world ゲスト側のワールド状態
 * @param riders 同期された NPC の一覧（いなければ undefined）
 */
function syncOpenRiders(world: WorldState, riders: SyncedOpenRider[] | undefined): void {
  const byVehicle = new Map((riders ?? []).map((r) => [r.vehicleId, r]));
  for (const v of world.vehicles.values()) {
    const rider = byVehicle.get(v.id);
    if (!rider) v.npcDriver = null;
    else if (v.npcDriver?.numericId !== rider.numericId) {
      const { role, numericId } = rider;
      v.npcDriver = new NpcPedestrianActor({ id: `ped_${numericId}`, numericId, role, x: v.x, y: v.y });
    }
  }
}

/**
 * 同期ペイロードのアクティブな車両ミッションをゲスト側ワールドへ反映する
 * @param world ゲスト側のワールド状態
 * @param missions 同期された車両ミッション一覧（未定義なら全消去）
 */
function syncVehicleMissions(world: WorldState, missions: SyncedVehicleMission[] | undefined): void {
  const target = world.vehicleMissions.activeMissions;
  target.clear();
  if (!Array.isArray(missions)) return;
  for (const m of missions) {
    target.set(m.vehicleId, {
      id: m.id,
      mode: m.mode,
      vehicleId: m.vehicleId,
      vehicleCategory: m.vehicleCategory,
      activePlayerId: m.ownerId,
      rewardPlayerId: m.ownerId,
      ownerId: m.ownerId,
      startX: m.destX,
      startY: m.destY,
      destX: m.destX,
      destY: m.destY,
      destZ: m.destZ,
      destYaw: m.destYaw,
      destKind: m.destKind,
      marker: m.marker,
      distanceMeters: 0,
      npcId: null,
      phase: m.phase,
      onboardPassengerCount: m.onboardPassengerCount,
      passengerCapacity: m.passengerCapacity,
      pickupStop: m.pickupStop,
      phaseElapsedSec: 0,
      lockedHpRatio: null,
      hasDestination: m.hasDestination ?? true,
      avoidPlayerX: null,
      avoidPlayerY: null,
      checkpointsCleared: 0,
    });
  }
}

/**
 * 損傷した（耐久度が減った・凹んだ・火が付いた）未爆発の車両の損傷状態を集める
 * @param world ホスト側のワールド状態
 * @returns 損傷状態の一覧
 */
function buildSyncedVehicleDamage(world: WorldState): SyncedVehicleDamage[] {
  const out: SyncedVehicleDamage[] = [];
  for (const v of world.vehicles.values()) {
    if (v.exploded || (v.hp >= v.maxHp && v.damageMask === 0 && !v.onFire)) continue;
    out.push({
      id: v.id,
      hp: v.hp,
      maxHp: v.maxHp,
      onFire: v.onFire,
      damageMask: v.damageMask,
      burnGraceTimer: v.burnGraceTimer,
    });
  }
  return out;
}

/**
 * 車両の損傷状態の同期反映（載っていない未爆発の車両は無傷に戻す）
 * @param world ゲスト側のワールド状態
 * @param damage 同期された損傷状態（古いホストからは undefined）
 */
function syncVehicleDamage(world: WorldState, damage: SyncedVehicleDamage[] | undefined): void {
  if (!Array.isArray(damage)) return;
  const byId = new Map<string, SyncedVehicleDamage>();
  for (const d of damage) byId.set(d.id, d);
  for (const v of world.vehicles.values()) {
    if (v.exploded) continue;
    const d = byId.get(v.id);
    v.maxHp = d?.maxHp ?? v.maxHp;
    v.hp = d ? d.hp : v.maxHp;
    v.onFire = d?.onFire ?? false;
    v.damageMask = d?.damageMask ?? 0;
    v.burnGraceTimer = d?.burnGraceTimer ?? 0;
    v.isSmoking = vehicleHpRatio(v.hp, v.maxHp) < VEHICLE_SMOKE_HP_RATIO;
    v.isBurning = v.onFire || v.hp <= 0;
  }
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
 * 車両武装状態の同期
 * 同期ペイロードから各車両の搭載兵器と残弾数を更新する。
 * applyWorldSyncPayloadの認知的複雑度を下げるために実装。
 * @param world ワールド状態
 * @param vehicleWeapons 同期車両武装配列
 */
function syncVehicleWeapons(world: WorldState, vehicleWeapons: SyncedVehicleWeapon[]): void {
  const vwMap = new Map<string, SyncedVehicleWeapon>();
  for (const vw of vehicleWeapons) {
    vwMap.set(vw.id, vw);
  }
  for (const v of world.vehicles.values()) {
    const synced = vwMap.get(v.id);
    if (synced) {
      v.vehicleWeapon = synced.vehicleWeapon;
      v.vehicleWeaponAmmo = synced.vehicleWeaponAmmo;
    } else {
      v.vehicleWeapon = null;
      v.vehicleWeaponAmmo = 0;
    }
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
 * 配列が非空の場合のみ複製して返す
 * VFXイベントペイロードで空配列の送信を省略し通信量を削減するために実装。
 * @param items 対象イベント配列
 * @returns 非空であればシャローコピー配列、空なら undefined
 */
function cloneNonEmpty<T extends object>(items: readonly T[]): T[] | undefined {
  return items.length > 0 ? items.map((item) => ({ ...item })) : undefined;
}

/**
 * 処理名: 単発VFX/SFXイベントペイロード構築
 * 処理概要: ホストのフレーム内で発生した爆発・火炎瓶着弾・銃撃・出血・火花・近接ヒット・放水イベントを抽出する。
 * 実装理由: バイナリスナップショットに載らない一過性のエフェクトと効果音をゲストへ確実に同期するため。
 * @param world ホスト側のワールド状態
 * @returns 送信すべきイベントが存在すればペイロード、すべて空なら null
 */
export function buildVfxEventsPayload(world: WorldState): VfxEventsPayload | null {
  const payload: VfxEventsPayload = {};
  const explosions = cloneNonEmpty(world.recentExplosions);
  const molotovImpacts = cloneNonEmpty(world.recentMolotovImpacts);
  const shots = cloneNonEmpty(world.recentShots);
  const bloodSparks = cloneNonEmpty(world.recentBloodSparks);
  const sparks = cloneNonEmpty(world.recentSparks);
  const meleeHits = cloneNonEmpty(world.recentMeleeHits);
  const waterJets = cloneNonEmpty(world.recentWaterJets);

  if (explosions) payload.explosions = explosions;
  if (molotovImpacts) payload.molotovImpacts = molotovImpacts;
  if (shots) payload.shots = shots;
  if (bloodSparks) payload.bloodSparks = bloodSparks;
  if (sparks) payload.sparks = sparks;
  if (meleeHits) payload.meleeHits = meleeHits;
  if (waterJets) payload.waterJets = waterJets;

  return Object.keys(payload).length > 0 ? payload : null;
}

/**
 * 配列が存在する場合のみ対象配列へ追記する
 * applyVfxEventsPayloadの認知的複雑度を低く保つために実装。
 * @param target 追記先配列
 * @param incoming 受信イベント配列
 */
function appendEvents<T extends object>(target: T[], incoming: readonly T[] | undefined): void {
  if (!Array.isArray(incoming)) return;
  for (const item of incoming) {
    target.push({ ...item });
  }
}

/**
 * 処理名: 単発VFX/SFXイベントペイロード適用
 * 処理概要: ホストから受信した爆発・火炎瓶着弾・銃撃・出血・火花・近接ヒット・放水イベントをゲスト側ワールドへ積む。
 * 実装理由: ゲストのレンダラーとオーディオ再生処理がホストと同じエフェクトを描画・再生できるようにするため。
 * @param world ゲスト側のワールド状態
 * @param payload 受信したVFXイベントペイロード
 */
export function applyVfxEventsPayload(world: WorldState, payload: VfxEventsPayload): void {
  appendEvents(world.recentExplosions, payload.explosions);
  appendEvents(world.recentMolotovImpacts, payload.molotovImpacts);
  appendEvents(world.recentShots, payload.shots);
  appendEvents(world.recentBloodSparks, payload.bloodSparks);
  appendEvents(world.recentSparks, payload.sparks);
  appendEvents(world.recentMeleeHits, payload.meleeHits);
  appendEvents(world.recentWaterJets, payload.waterJets);
}

/**
 * 処理名: 同期用戦闘員データ構築
 * 処理概要: ルール管理下の全戦闘員のスコア・キル・デス・タッグ状態を配列へ抽出する。
 * 実装理由: ワールド同期および試合終了ペイロードで共通の戦績フォーマットを使用するため。
 * @param world ワールド状態
 * @returns 同期用戦闘員データ配列
 */
function buildSyncedCombatants(world: WorldState): MatchEndCombatant[] {
  return world.rules.combatants.map((c) => ({
    id: c.id,
    score: c.score,
    kills: c.kills,
    deaths: c.deaths,
    tagTimeSec: c.tagTimeSec,
    isTagTarget: c.isTagTarget,
  }));
}

/**
 * 処理名: 同期用戦闘員データ適用
 * 処理概要: 受信した戦闘員戦績データをゲスト側のルール戦闘員リストへ反映する。
 * 実装理由: ゲスト側HUDのランキングやリザルト表示をホストと一致させるため。
 * @param world ゲスト側のワールド状態
 * @param combatants 受信した戦闘員データ配列
 */
function applySyncedCombatants(world: WorldState, combatants: MatchEndCombatant[]): void {
  const activeIds = new Set(combatants.map((item) => item.id));
  for (const existingId of Array.from(world.players.keys())) {
    if (!activeIds.has(existingId)) {
      world.removePlayer(existingId);
    }
  }
  for (const item of combatants) {
    const c = world.rules.combatants.find((x) => x.id === item.id);
    if (c) {
      c.score = item.score;
      c.kills = item.kills;
      c.deaths = item.deaths;
      c.tagTimeSec = item.tagTimeSec;
      c.isTagTarget = item.isTagTarget;
    }
  }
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

export interface MatchEndCombatant {
  id: string;
  score: number;
  kills: number;
  deaths: number;
  tagTimeSec: number;
  isTagTarget: boolean;
}

export interface MatchEndPayload {
  combatants: MatchEndCombatant[];
  killsMatrix?: Record<string, Record<string, number>>;
}

/**
 * 処理名: 試合終了ペイロード構築
 * 処理概要: 最終戦績と撃破マトリクスを含む試合終了通知ペイロードを生成する。
 * 実装理由: ゲスト側へ正確な最終リザルトを伝達して試合を終了させるため。
 * @param world ホスト側のワールド状態
 * @returns 試合終了ペイロード
 */
export function buildMatchEndPayload(world: WorldState): MatchEndPayload {
  return {
    combatants: buildSyncedCombatants(world),
    killsMatrix: world.rules.killsMatrix,
  };
}

/**
 * 処理名: 試合終了ペイロード適用
 * 処理概要: 受信した最終戦績と撃破マトリクスを反映し、ゲスト側の試合を強制終了状態にする。
 * 実装理由: ホストと同時にゲスト側もリザルト画面へ遷移させるため。
 * @param world ゲスト側のワールド状態
 * @param payload ホストから受信した試合終了ペイロード
 */
export function applyMatchEndPayload(world: WorldState, payload: MatchEndPayload): void {
  applySyncedCombatants(world, payload.combatants);
  if (payload.killsMatrix) {
    for (const [k, row] of Object.entries(payload.killsMatrix)) {
      world.rules.killsMatrix[k] = { ...row };
    }
  }
  world.rules.forceFinish();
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
