import { DOOR_CLOSE_SEC } from '../../domain/vfx/vehicleBoardingMotion';
import { VEHICLE_SMOKE_HP_RATIO, vehicleHpRatio } from '../../domain/vfx/vehicleDamageVfx';
import { isBeingDraggedOut } from '../game/BoardingState';
import { NpcPedestrianActor } from '../game/CharacterActor';
import {
  PLAYER_COLORS,
  type TireCoatCode,
  VEHICLES,
  type VehicleCategory,
  WEAPONS,
  type WeaponId,
} from '../game/constants';
import type { NpcPedRole } from '../game/npc/NpcTypes';
import type { VehicleMissionState } from '../game/systems/VehicleMissionSystem';
import { getVehicleClassKey, type VehicleActor } from '../game/VehicleActor';
import type {
  BloodSparkEvent,
  ExplosionEvent,
  FireZone,
  HazardEntity,
  MeleeHitEvent,
  ProjectileEntity,
  ShotAudioEvent,
  SparkEvent,
  WaterJetEvent,
  WorldState,
} from '../game/WorldState';
import type { NpcPedestrian } from '../game/WorldTypes';
import type { SnapshotEntity } from './BinaryProtocol';

const PED_ROLES: NpcPedRole[] = [
  'civilian',
  'mugger',
  'side_by_side_walker',
  'car_thief',
  'paramedic',
  'firefighter',
  'cop',
  'swat_trooper',
  'agent',
  'soldier',
  'hansya_member',
];

/**
 * ID文字列末尾の数値抽出
 * ID文字列の末尾に連続する数字列を数値として抽出する。
 * 正規表現 /(\d+)$/ によるスーパーリニアバックトラッキングを回避し高速化するために実装。
 * @param id 対象のエンティティID文字列
 * @returns 末尾の数値、数字が存在しない場合は null
 */
function extractTrailingNumber(id: string): number | null {
  let start = id.length;
  while (start > 0 && id.charCodeAt(start - 1) >= 48 && id.charCodeAt(start - 1) <= 57) {
    start--;
  }
  return start === id.length ? null : Number(id.slice(start));
}

/**
 * 処理名: 歩行者NPC数値ID取得
 * 処理概要: 歩行者NPCの numericId またはID末尾数値からスナップショット用の数値IDを算出する。
 * 実装理由: 文字列IDを16ビット整数へマッピングしバイナリ通信のデータ量を削減するため。
 * @param ped 歩行者NPCエンティティ
 * @returns 30000番台の数値ID
 */
function getPedNumericId(ped: NpcPedestrian): number {
  if (typeof ped.numericId === 'number') return ped.numericId;
  const num = extractTrailingNumber(ped.id);
  return num !== null ? 30000 + (num % 29000) : 30000;
}

const WEAPON_IDS: WeaponId[] = [
  'fist',
  'pistol',
  'dual_pistol',
  'smg',
  'silenced_smg',
  'shotgun',
  'flamethrower',
  'rocket',
  'grenade',
  'molotov',
  'electro_gun',
];

const VEHICLE_CATEGORIES: VehicleCategory[] = Object.keys(VEHICLES) as VehicleCategory[];

/**
 * 処理名: 車両種別コード判定
 * 処理概要: スナップショットの kind 値が車両エンティティを示す範囲内か判定する。
 * 実装理由: コンパクトカー(1)と拡張車両カテゴリ(10..)を一括で車両として識別するため。
 * @param kind エンティティ種別コード
 * @returns 車両であれば true
 */
function isVehicleKind(kind: number): boolean {
  return kind === 1 || (kind >= 10 && kind < 10 + VEHICLE_CATEGORIES.length);
}

/**
 * 処理名: 車両カテゴリ復元
 * 処理概要: スナップショットの kind 値から対応する VehicleCategory 文字列を返す。
 * 実装理由: バイナリ化された車両種別をゲスト側の描画・物理カテゴリへ復元するため。
 * @param kind エンティティ種別コード
 * @returns 車両カテゴリ名
 */
function categoryFromKind(kind: number): VehicleCategory {
  const idx = kind === 1 ? 0 : kind - 10;
  return VEHICLE_CATEGORIES[idx] ?? 'taxi';
}

/**
 * 処理名: 車両数値ID取得
 * 処理概要: 車両の numericId またはID末尾数値から 1000番台の数値IDを算出する。
 * 実装理由: 車両エンティティをバイナリスナップショット上で一意に識別するため。
 * @param v 車両エンティティ
 * @returns 1000番台の数値ID
 */
function getVehicleNumericId(v: VehicleActor): number {
  if (typeof v.numericId === 'number') return v.numericId;
  const num = extractTrailingNumber(v.id);
  return num !== null ? 1000 + num : 1000;
}

/**
 * 処理名: 弾丸数値ID取得
 * 処理概要: プロジェクタイルのID末尾数値から 20000番台の数値IDを算出する。
 * 実装理由: 弾丸エンティティをバイナリスナップショット上で識別するため。
 * @param prj プロジェクタイルエンティティ
 * @returns 20000番台の数値ID
 */
function getProjectileNumericId(prj: ProjectileEntity): number {
  const num = extractTrailingNumber(prj.id);
  return num !== null ? 20000 + (num % 40000) : 20000;
}

/**
 * プレイヤーエンティティのスナップショット構築
 * ワールド内の全プレイヤー状態をバイナリスナップショット配列へ追加する。
 * buildHostSnapshotEntitiesの認知的複雑度を下げ、種別ごとの変換を分離するために実装。
 * @param world ワールド状態
 * @param list 出力先スナップショット配列
 */
/**
 * プレイヤーフラグビットマスク生成
 * @param p プレイヤーエンティティ
 * @returns 圧縮フラグ整数
 */
function buildPlayerFlags(p: WorldState['players'] extends Map<string, infer V> ? V : never): number {
  return (
    (p.alive ? 1 : 0) |
    (p.vehicleId ? 2 : 0) |
    (p.stunTimer > 0 && !isBeingDraggedOut(p.boarding) ? 4 : 0) |
    (!p.alive && p.respawnTimer > 0 ? 8 : 0) |
    (p.loading ? 16 : 0) |
    (p.downed || p.pendingExplosionKill ? 32 : 0)
  );
}

/**
 * プレイヤースナップショット配列への追加
 * buildHostSnapshotEntitiesの認知的複雑度を下げ、種別ごとの変換を分離するために実装。
 * @param world ワールド状態
 * @param list 出力先スナップショット配列
 */
function appendPlayerSnapshots(world: WorldState, list: SnapshotEntity[]): void {
  let pIdx = 1;
  for (const p of world.players.values()) {
    list.push({
      numericId: pIdx++,
      kind: 0,
      x: p.x,
      y: p.y,
      z: p.z,
      angle: p.angle,
      vx: p.vx,
      vy: p.vy,
      flags: buildPlayerFlags(p),
    });
  }
}

/**
 * 車両フラグビットマスク生成
 * 車両の爆発・サイレン・スリップ・タイヤコート・クラクション・乗車中（ヘッドライトの点灯に使う）・ドアの開放をビットマスクへ変換する。
 * appendVehicleSnapshotsの認知的複雑度を10以下に抑えるために実装。
 * @param v 車両エンティティ
 * @returns 圧縮フラグ整数
 */
function buildVehicleFlags(v: VehicleActor): number {
  return (
    (v.exploded ? 0 : 1) |
    (v.sirenActive ? 2 : 0) |
    (v.skidding ? 4 : 0) |
    ((v.tireCoat & 3) << 3) |
    (v.honking ? 32 : 0) |
    (v.driverId !== null ? 64 : 0) |
    (v.doorTimer > DOOR_CLOSE_SEC ? 128 : 0)
  );
}

/**
 * 車両エンティティのスナップショット構築
 * ワールド内の全車両状態をバイナリスナップショット配列へ追加する。
 * buildHostSnapshotEntitiesの認知的複雑度を下げ、種別ごとの変換を分離するために実装。
 * @param world ワールド状態
 * @param list 出力先スナップショット配列
 */
function appendVehicleSnapshots(world: WorldState, list: SnapshotEntity[]): void {
  for (const v of world.vehicles.values()) {
    const catIdx = Math.max(0, VEHICLE_CATEGORIES.indexOf(v.category));
    const kind = catIdx === 0 ? 1 : 10 + catIdx;
    list.push({
      numericId: getVehicleNumericId(v),
      kind,
      x: v.x,
      y: v.y,
      z: v.z,
      angle: v.angle,
      vx: v.vx,
      vy: v.vy,
      flags: buildVehicleFlags(v),
    });
  }
}

/**
 * 弾丸エンティティのスナップショット構築
 * ワールド内の全プロジェクタイルをバイナリスナップショット配列へ追加する。
 * buildHostSnapshotEntitiesの認知的複雑度を下げ、種別ごとの変換を分離するために実装。
 * ゲストは真下の地面を基準に描くので、高架の上の弾は床版の高さを足して送る。
 * @param world ワールド状態
 * @param list 出力先スナップショット配列
 */
function appendProjectileSnapshots(world: WorldState, list: SnapshotEntity[]): void {
  for (const prj of world.projectiles) {
    const weaponIdx = Math.max(0, WEAPON_IDS.indexOf(prj.weaponId));
    const lift = prj.deckZ === undefined ? 0 : prj.deckZ - world.getGroundElevationAt(prj.x, prj.y);
    list.push({
      numericId: getProjectileNumericId(prj),
      kind: 2,
      x: prj.x,
      y: prj.y,
      z: (prj.z ?? 0.9) + lift,
      angle: Math.atan2(prj.vy, prj.vx),
      vx: prj.vx,
      vy: prj.vy,
      flags: weaponIdx & 0x0f,
    });
  }
}

/**
 * 歩行者NPCフラグビットマスク生成
 * 歩行者NPCの生存・ダウン・ロール・武装有無をビットマスクへ変換する。
 * appendPedestrianSnapshotsの認知的複雑度を10以下に抑えるために実装。
 * @param ped 歩行者NPCエンティティ
 * @returns 圧縮フラグ整数
 */
function buildPedestrianFlags(ped: NpcPedestrian): number {
  const roleIdx = Math.max(0, PED_ROLES.indexOf(ped.role));
  const hasGun = ped.weaponId !== 'fist' ? 1 : 0;
  const isLying = (ped.downed || ped.state === 'dead') && !isBeingDraggedOut(ped.boarding);
  return (ped.alive ? 1 : 0) | (isLying ? 2 : 0) | ((roleIdx & 0x0f) << 2) | (hasGun << 6);
}

/**
 * 歩行者NPCエンティティのスナップショット構築
 * 生存中および死亡演出中の歩行者NPCをバイナリスナップショット配列へ追加する。
 * buildHostSnapshotEntitiesの認知的複雑度を下げ、種別ごとの変換を分離するために実装。
 * @param world ワールド状態
 * @param list 出力先スナップショット配列
 */
function appendPedestrianSnapshots(world: WorldState, list: SnapshotEntity[]): void {
  for (const ped of world.npcManager.pedestrians) {
    if (!ped.alive && !(ped.state === 'dead' && ped.timer > 0)) continue;
    // 車内にいて見えない間は送らない（player_controls.md §5.5）
    if (ped.boarding?.pose.hidden) continue;
    list.push({
      numericId: getPedNumericId(ped),
      kind: 3,
      x: ped.x,
      y: ped.y,
      z: 0,
      angle: ped.angle,
      vx: ped.vx,
      vy: ped.vy,
      flags: buildPedestrianFlags(ped),
    });
  }
}

/**
 * 処理名: ホストスナップショット構築
 * 処理概要: ワールド内の全プレイヤー・車両・弾丸・歩行者NPCを SnapshotEntity 配列へ変換する。
 * 実装理由: ホストからゲストへ定期配信するバイナリスナップショットの元データを生成するため。
 * @param world ホスト側のワールド状態
 * @returns 全エンティティのスナップショット配列
 */
export function buildHostSnapshotEntities(world: WorldState): SnapshotEntity[] {
  const list: SnapshotEntity[] = [];
  appendPlayerSnapshots(world, list);
  appendVehicleSnapshots(world, list);
  appendProjectileSnapshots(world, list);
  appendPedestrianSnapshots(world, list);
  return list;
}

export interface MatchPlayerInfo {
  id: string;
  name: string;
  isBot: boolean;
  colorIndex: number;
}

/**
 * スナップショットからの車両同期
 * 受信した車両エンティティをゲスト側ワールドへ反映し、存在しない車両を削除する。
 * applyInterpolatedSnapshotの認知的複雑度を下げ、車両同期責務を分離するために実装。
 * @param world ワールド状態
 * @param entities 受信スナップショット配列
 */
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
function applyPlayerSnapshot(
  world: WorldState,
  p: NonNullable<ReturnType<WorldState['players']['get']>>,
  e: SnapshotEntity,
): void {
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

interface TimedSnapshot {
  timeMs: number;
  byId: Map<number, SnapshotEntity>;
}

/**
 * 処理名: 最短角度線形補間
 * 処理概要: 2つの角度（ラジアン）の間を最短回転方向で線形補間する。
 * 実装理由: 0〜2π境界を跨ぐ際に回転が逆回りする不自然な補間を防ぐため。
 * @param a 開始角度（ラジアン）
 * @param b 終了角度（ラジアン）
 * @param t 補間係数（0.0〜1.0）
 * @returns 補間された角度（ラジアン）
 */
function lerpAngle(a: number, b: number, t: number): number {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + diff * t;
}

/**
 * 処理名: エンティティ補間バッファ
 * 処理概要: 受信したスナップショットを一定遅延（50〜100ms）で保持し、滑らかな補間結果を生成する。
 * 実装理由: ネットワークジッタによるゲスト側表示のカクつきを吸収するため。
 */
export class SnapshotInterpolator {
  private buffer: TimedSnapshot[] = [];

  /**
   * 処理名: コンストラクタ
   * 処理概要: 補間遅延時間（ミリ秒）を設定してバッファを初期化する。
   * 実装理由: 通信環境に応じた補間遅延ウィンドウを調整可能にするため。
   * @param delayMs 補間遅延時間（ミリ秒）
   */
  constructor(private delayMs = 80) {}

  /**
   * 補間バッファを空にする（リプレイシーク時のワープ・残像防止）。
   */
  clear(): void {
    this.buffer.length = 0;
  }

  /**
   * 処理名: スナップショット追加
   * 処理概要: 受信時刻とエンティティ群をマップ化してバッファ末尾へ追加し、上限超過分を破棄する。
   * 実装理由: 補間に必要な直近スナップショット履歴を一定サイズで維持するため。
   * @param timeMs 受信時刻（ミリ秒）
   * @param entities 受信したスナップショットエンティティ配列
   */
  pushSnapshot(timeMs: number, entities: SnapshotEntity[]): void {
    const byId = new Map<number, SnapshotEntity>();
    for (const e of entities) {
      byId.set(e.numericId, e);
    }
    this.buffer.push({ timeMs, byId });
    if (this.buffer.length > 20) {
      this.buffer.shift();
    }
  }

  /**
   * 補間対象時刻を挟む前後スナップショット探索
   * バッファ内から renderTime を包含する隣接スナップショットのペアを返す。
   * sampleメソッドの認知的複雑度を下げ、探索ロジックを分離するために実装。
   * @param renderTime 補間対象の描画時刻（ミリ秒）
   * @param last バッファ末尾のスナップショット
   * @returns [直前スナップショット, 直後スナップショット] のタプル
   */
  private findBracket(renderTime: number, last: TimedSnapshot): [TimedSnapshot, TimedSnapshot] {
    for (let i = 0; i < this.buffer.length - 1; i++) {
      if (this.buffer[i].timeMs <= renderTime && this.buffer[i + 1].timeMs >= renderTime) {
        return [this.buffer[i], this.buffer[i + 1]];
      }
    }
    return [this.buffer[0], last];
  }

  /**
   * 処理名: 補間スナップショットサンプリング
   * 処理概要: 現在時刻から遅延時間を引いた描画時刻における全エンティティの補間状態を算出する。
   * 実装理由: フレームレートに応じた滑らかな位置・角度補間をゲスト側へ提供するため。
   * @param nowMs 現在時刻（ミリ秒）
   * @returns 補間されたスナップショットエンティティ配列
   */
  sample(nowMs: number): SnapshotEntity[] {
    if (this.buffer.length === 0) return [];
    const renderTime = nowMs - this.delayMs;

    if (renderTime <= this.buffer[0].timeMs) {
      return Array.from(this.buffer[0].byId.values());
    }
    const last = this.buffer[this.buffer.length - 1];
    if (renderTime >= last.timeMs) {
      return Array.from(last.byId.values());
    }

    const [prev, next] = this.findBracket(renderTime, last);

    const span = Math.max(1, next.timeMs - prev.timeMs);
    const alpha = Math.max(0, Math.min(1, (renderTime - prev.timeMs) / span));

    const out: SnapshotEntity[] = [];
    for (const [id, b] of next.byId) {
      const a = prev.byId.get(id);
      if (!a) {
        out.push(b);
      } else {
        out.push({
          numericId: b.numericId,
          kind: b.kind,
          x: a.x + (b.x - a.x) * alpha,
          y: a.y + (b.y - a.y) * alpha,
          z: a.z + (b.z - a.z) * alpha,
          angle: lerpAngle(a.angle, b.angle, alpha),
          vx: a.vx + (b.vx - a.vx) * alpha,
          vy: a.vy + (b.vy - a.vy) * alpha,
          flags: b.flags,
        });
      }
    }
    return out;
  }
}
