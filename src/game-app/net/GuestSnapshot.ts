import { DOOR_CLOSE_SEC } from '../../domain/vfx/vehicleBoardingMotion';
import { NpcPedestrianActor } from '../game/CharacterActor';
import { WEAPONS } from '../game/constants';
import type { TireCoatCode, VehicleCategory, WeaponId } from '../game/GameTypes';
import { getVehicleClassKey, type VehicleActor } from '../game/VehicleActor';
import type { WorldState } from '../game/WorldState';
import type { NpcPedestrian, PlayerEntity } from '../game/WorldTypes';
import type { SnapshotEntity } from './BinaryProtocol';
import {
  PED_ROLES,
  getPedNumericId,
  WEAPON_IDS,
  isVehicleKind,
  categoryFromKind,
  getVehicleNumericId,
} from './SnapshotIds';

/**
 * スナップショットに対応する車両インスタンスをプールから取得またはカテゴリ差し替えで解決する
 * @param world ワールド状態
 * @param vehicleByNumId 数値IDマップ
 * @param e 受信スナップショットエンティティ
 * @param category 車両カテゴリ
 * @returns 解決された車両インスタンス
 */
function resolveSyncedVehicle(
  world: WorldState,
  vehicleByNumId: Map<number, VehicleActor>,
  e: SnapshotEntity,
  category: VehicleCategory,
): VehicleActor {
  const existing = vehicleByNumId.get(e.numericId);
  if (!existing) {
    const syncedId = `veh_${e.numericId - 1000}`;
    const spawned = world.vehiclePool.acquire(category, syncedId, e.numericId, e.x, e.y, e.angle, e.z);
    world.vehicles.set(syncedId, spawned);
    vehicleByNumId.set(e.numericId, spawned);
    return spawned;
  }
  if (existing.category === category) return existing;
  if (getVehicleClassKey(existing.category) === getVehicleClassKey(category)) {
    existing.resetCategory(category);
    return existing;
  }
  const oldId = existing.id;
  world.despawnVehicle(oldId);
  const replaced = world.vehiclePool.acquire(category, oldId, e.numericId, e.x, e.y, e.angle, e.z);
  world.vehicles.set(oldId, replaced);
  vehicleByNumId.set(e.numericId, replaced);
  return replaced;
}

/**
 * スナップショットからの車両状態同期
 * ホストから受信した車両エンティティ配列をワールド内の車両マップへ反映・補間・削除する。
 * @param world ワールド状態
 * @param entities 受信スナップショット配列
 */
function syncVehiclesFromSnapshot(world: WorldState, entities: SnapshotEntity[]): void {
  const vehicleByNumId = new Map<number, VehicleActor>();
  for (const v of world.vehicles.values()) {
    vehicleByNumId.set(getVehicleNumericId(v), v);
  }

  const activeVehicleNumIds = new Set<number>();
  for (const e of entities) {
    if (!isVehicleKind(e.kind)) continue;
    activeVehicleNumIds.add(e.numericId);
    const v = resolveSyncedVehicle(world, vehicleByNumId, e, categoryFromKind(e.kind));
    v.x = e.x;
    v.y = e.y;
    v.z = e.z;
    v.angle = e.angle;
    v.vx = e.vx;
    v.vy = e.vy;
    v.exploded = (e.flags & 1) === 0;
    v.sirenActive = (e.flags & 2) !== 0;
    v.skidding = (e.flags & 4) !== 0;
    v.tireCoat = ((e.flags >> 3) & 3) as TireCoatCode;
    v.honking = (e.flags & 32) !== 0;
    v.lightsOccupied = (e.flags & 64) !== 0;
    // 開閉の途中の動きは描画側が作るので、開いているかだけを反映する（player_controls.md §5.5）
    v.doorTimer = (e.flags & 128) !== 0 ? DOOR_CLOSE_SEC * 2 : 0;
  }

  for (const [id, v] of world.vehicles.entries()) {
    if (!activeVehicleNumIds.has(getVehicleNumericId(v))) {
      world.despawnVehicle(id);
    }
  }
}

/**
 * 最近傍の未爆発車両ID検索
 * 乗車中プレイヤーの座標に最も近い有効車両のIDを特定する。
 * プレイヤー同期処理内のネストループを解消するために実装。
 * @param world ワールド状態
 * @param px プレイヤーX座標
 * @param py プレイヤーY座標
 * @param fallbackId 6m以内に車両がない場合のフォールバックID
 * @returns 紐付けるべき車両ID
 */
function findNearestVehicleId(world: WorldState, px: number, py: number, fallbackId: string | null): string | null {
  let bestId: string | null = fallbackId;
  let bestDist = Infinity;
  for (const v of world.vehicles.values()) {
    if (v.exploded) continue;
    const d = Math.hypot(v.x - px, v.y - py);
    if (d < bestDist) {
      bestDist = d;
      bestId = v.id;
    }
  }
  return bestDist < 6 ? bestId : fallbackId;
}

/**
 * 単一プレイヤーへのスナップショット反映
 * 受信したスナップショットエンティティ1件分の座標・生存状態・乗車車両をプレイヤーへ適用する。
 * syncPlayersFromSnapshotの認知的複雑度を10以下に抑えるために実装。
 * @param world ワールド状態
 * @param p 対象プレイヤーオブジェクト
 * @param e スナップショットエンティティ
 */
function applyPlayerSnapshot(world: WorldState, p: PlayerEntity, e: SnapshotEntity): void {
  p.x = e.x;
  p.y = e.y;
  p.z = e.z;
  p.angle = e.angle;
  p.vx = e.vx;
  p.vy = e.vy;
  p.alive = (e.flags & 1) !== 0;
  const inVehicle = (e.flags & 2) !== 0;
  const isStunned = (e.flags & 4) !== 0;
  const isRespawning = (e.flags & 8) !== 0;
  p.loading = (e.flags & 16) !== 0;
  p.downed = (e.flags & 32) !== 0;
  p.stunTimer = isStunned ? Math.max(p.stunTimer, 0.1) : 0;
  p.respawnTimer = !p.alive && isRespawning ? Math.max(p.respawnTimer, 0.1) : 0;
  p.vehicleId = inVehicle ? findNearestVehicleId(world, p.x, p.y, p.vehicleId) : null;
}

/**
 * スナップショットからのプレイヤー同期
 * 受信したプレイヤーエンティティの位置・生存状態・乗車車両を反映する。
 * applyInterpolatedSnapshotの認知的複雑度を下げ、プレイヤー同期責務を分離するために実装。
 * @param world ワールド状態
 * @param entities 受信スナップショット配列
 */
function syncPlayersFromSnapshot(world: WorldState, entities: SnapshotEntity[]): void {
  const playerArray = Array.from(world.players.values());
  for (const e of entities) {
    if (e.kind !== 0) continue;
    const p = playerArray[e.numericId - 1];
    if (p) {
      applyPlayerSnapshot(world, p, e);
    }
  }
}

/**
 * スナップショットからのプロジェクタイル同期
 * 受信した弾丸エンティティでワールド内のプロジェクタイル一覧を再構築する。
 * applyInterpolatedSnapshotの認知的複雑度を下げ、弾丸同期責務を分離するために実装。
 * @param world ワールド状態
 * @param entities 受信スナップショット配列
 */
function syncProjectilesFromSnapshot(world: WorldState, entities: SnapshotEntity[]): void {
  world.projectiles.length = 0;
  for (const e of entities) {
    if (e.kind !== 2) continue;
    const weaponId = WEAPON_IDS[e.flags & 0x0f] ?? 'pistol';
    const spec = WEAPONS[weaponId];
    world.projectiles.push({
      id: `prj_${e.numericId - 20000}`,
      ownerId: 'p1',
      weaponId,
      x: e.x,
      y: e.y,
      z: e.z,
      vx: e.vx,
      vy: e.vy,
      ttl: 1,
      damage: spec?.damage ?? 0,
      explosionRadius: spec?.explosionRadius ?? 0,
      ...(spec?.isThrowable ? { isThrowable: true } : {}),
    });
  }
}

/**
 * 歩行者NPC状態の解決
 * 生存フラグとダウンフラグから対応するNPCステート文字列を返す。
 * ネストした三項演算子を排除して可読性を保つために実装。
 * @param alive 生存フラグ
 * @param downed ダウン状態フラグ
 * @returns NPCステート文字列
 */
function resolvePedestrianState(alive: boolean, downed: boolean): 'walk' | 'knockdown' | 'dead' {
  if (!alive) return 'dead';
  return downed ? 'knockdown' : 'walk';
}

/**
 * 単一歩行者NPCの生成・更新
 * スナップショットエンティティ1件から歩行者NPCを新規生成または既存更新する。
 * syncPedestriansFromSnapshotの認知的複雑度を10以下に抑えるために実装。
 * @param world ワールド状態
 * @param pedByNumId 数値IDから歩行者NPCへのマップ
 * @param e 対象スナップショットエンティティ
 */
function upsertPedestrianFromSnapshot(
  world: WorldState,
  pedByNumId: Map<number, NpcPedestrian>,
  e: SnapshotEntity,
): void {
  const role = PED_ROLES[(e.flags >> 2) & 0x0f] ?? 'civilian';
  const alive = (e.flags & 1) !== 0;
  const downed = (e.flags & 2) !== 0;
  const weaponId: WeaponId = (e.flags & 64) !== 0 ? 'pistol' : 'fist';
  const ped = pedByNumId.get(e.numericId);
  if (!ped) {
    const created = new NpcPedestrianActor({
      id: `ped_${e.numericId}`,
      numericId: e.numericId,
      role,
      state: resolvePedestrianState(alive, downed),
      x: e.x,
      y: e.y,
      z: world.getGroundElevationAt(e.x, e.y),
      vx: e.vx,
      vy: e.vy,
      angle: e.angle,
      hp: alive ? 60 : 0,
      maxHp: 60,
      alive,
      downed,
      timer: alive ? 0 : 1,
      weaponId,
      fireCooldown: 0,
    });
    world.npcManager.pedestrians.push(created);
    pedByNumId.set(e.numericId, created);
    return;
  }
  ped.role = role;
  ped.x = e.x;
  ped.y = e.y;
  ped.vx = e.vx;
  ped.vy = e.vy;
  ped.angle = e.angle;
  ped.alive = alive;
  ped.downed = downed;
  ped.state = resolvePedestrianState(alive, downed);
  ped.timer = alive ? 0 : 1;
  ped.weaponId = weaponId;
}

/**
 * スナップショットからの歩行者NPC同期
 * 受信した歩行者エンティティを反映し、消滅した歩行者をリストから除去する。
 * applyInterpolatedSnapshotの認知的複雑度を下げ、NPC同期責務を分離するために実装。
 * @param world ワールド状態
 * @param entities 受信スナップショット配列
 */
function syncPedestriansFromSnapshot(world: WorldState, entities: SnapshotEntity[]): void {
  const pedByNumId = new Map<number, NpcPedestrian>();
  for (const ped of world.npcManager.pedestrians) {
    pedByNumId.set(getPedNumericId(ped), ped);
  }
  const activePedNumIds = new Set<number>();
  for (const e of entities) {
    if (e.kind !== 3) continue;
    activePedNumIds.add(e.numericId);
    upsertPedestrianFromSnapshot(world, pedByNumId, e);
  }
  for (let i = world.npcManager.pedestrians.length - 1; i >= 0; i--) {
    const ped = world.npcManager.pedestrians[i];
    if (!activePedNumIds.has(getPedNumericId(ped))) {
      world.npcManager.pedestrians.splice(i, 1);
    }
  }
}

/**
 * 処理名: 補間スナップショット適用
 * 処理概要: 補間後のスナップショットエンティティ配列をゲスト側 WorldState の各エンティティへ反映する。
 * 実装理由: ゲスト側の描画位置・姿勢をホストの権威状態に同期させるため。
 * @param world ゲスト側のワールド状態
 * @param entities 補間済みのスナップショットエンティティ配列
 */
export function applyInterpolatedSnapshot(world: WorldState, entities: SnapshotEntity[]): void {
  if (entities.length === 0) return;
  syncVehiclesFromSnapshot(world, entities);
  syncPlayersFromSnapshot(world, entities);
  syncProjectilesFromSnapshot(world, entities);
  syncPedestriansFromSnapshot(world, entities);
}
