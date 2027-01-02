import { DOOR_CLOSE_SEC } from '../../domain/vfx/vehicleBoardingMotion';
import { isBeingDraggedOut } from '../game/BoardingState';
import type { VehicleActor } from '../game/VehicleActor';
import type { WorldState } from '../game/WorldState';
import type { NpcPedestrian, PlayerEntity } from '../game/WorldTypes';
import type { SnapshotEntity } from './BinaryProtocol';
import {
  PED_ROLES,
  getPedNumericId,
  WEAPON_IDS,
  VEHICLE_CATEGORIES,
  getVehicleNumericId,
  getProjectileNumericId,
} from './SnapshotIds';

/**
 * プレイヤーフラグビットマスク生成
 * @param p プレイヤーエンティティ
 * @returns 圧縮フラグ整数
 */
function buildPlayerFlags(p: PlayerEntity): number {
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
