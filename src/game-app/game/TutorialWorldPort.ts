import type { TutorialEnemyNpcSpawn, TutorialVehicleSpawn } from '../../domain/schema/mapSchema';
import { NpcPedestrianActor } from './CharacterActor';
import { PLAYER_CONFIG, VEHICLES } from './constants';
import type { VehicleCategory } from './GameTypes';
import type { TutorialWorldPort } from './systems/tutorial/TutorialSystem';
import { pedNumericIdOf } from './VehicleOccupants';
import type { IWorldState, PlayerEntity } from './WorldTypes';

/** チュートリアルの準備（車両・敵・落とし物の配置と復帰）がワールドに求めるもの */
export type TutorialSetupWorld = Pick<
  IWorldState,
  | 'allocateEntityId'
  | 'getGroundElevationAt'
  | 'npcManager'
  | 'pickups'
  | 'players'
  | 'recentHudNotices'
  | 'recentScorePopups'
  | 'rules'
  | 'spawnVehicle'
  | 'vehicles'
>;

/**
 * チュートリアル用の新規車両を指定座標へスポーンする
 * @param world ワールド
 * @param spawn スポーン設定
 * @returns 生成した車両 ID
 */
function spawnTutorialVehicle(world: TutorialSetupWorld, spawn: TutorialVehicleSpawn): string {
  const category: VehicleCategory = spawn.category in VEHICLES ? (spawn.category as VehicleCategory) : 'taxi';
  const v = world.spawnVehicle(category, spawn.x, spawn.y, spawn.angleRad ?? 0, false, false);
  return v.id;
}

/**
 * チュートリアルで死亡したプレイヤーを 1 つ前のステップ手前へ復活させ、アイテムを即時復活させる
 * @param world ワールド
 * @param player 対象プレイヤー
 * @param x 復活 X 座標
 * @param y 復活 Y 座標
 * @param angleRad 初期向き [rad]
 * @param resetWeapons 武器を素手へ戻すか
 */
function reviveTutorialPlayerAt(
  world: TutorialSetupWorld,
  player: PlayerEntity,
  x: number,
  y: number,
  angleRad: number,
  resetWeapons: boolean,
): void {
  player.alive = true;
  player.hp = PLAYER_CONFIG.maxHp;
  player.respawnTimer = 0;
  player.stunTimer = 0;
  player.downed = false;
  player.vehicleId = null;
  player.boarding = null;
  player.x = x;
  player.y = y;
  player.z = world.getGroundElevationAt(x, y);
  player.vx = 0;
  player.vy = 0;
  player.vz = 0;
  player.angle = angleRad;
  if (resetWeapons) {
    player.weapons = [{ id: 'fist', ammo: Infinity }];
    player.activeWeaponIndex = 0;
  }
  for (const pk of world.pickups) {
    pk.respawnTimer = 0;
  }
  world.recentHudNotices.push({
    playerId: player.id,
    kind: 'pickup',
    text: '1つ前のステップからやり直します',
  });
}

/**
 * チュートリアル用の近接攻撃敵 NPC（殴ってくる NPC）をスポーンする
 * @param world ワールド
 * @param spawn スポーン設定
 * @param targetPlayerId 標的プレイヤー ID
 * @returns 生成した NPC ID 一覧
 */
function spawnTutorialMeleeNpcs(
  world: TutorialSetupWorld,
  spawn: TutorialEnemyNpcSpawn,
  targetPlayerId: string,
): string[] {
  const count = Math.max(1, spawn.count ?? 1);
  const hp = Math.max(10, spawn.hp ?? 40);
  const ids: string[] = [];
  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) * 0.5) * 2.2;
    const sx = spawn.x;
    const sy = spawn.y + offset;
    const id = world.allocateEntityId('tutorial_npc');
    const ped = new NpcPedestrianActor({
      id,
      numericId: pedNumericIdOf(world.npcManager.allocateSeq()),
      role: 'hansya_member',
      x: sx,
      y: sy,
      z: world.getGroundElevationAt(sx, sy),
      angle: Math.PI,
      hp,
      maxHp: hp,
      alive: true,
      state: 'retaliate',
      weaponId: 'fist',
      targetId: targetPlayerId,
      targetX: sx,
      targetY: sy,
    });
    world.npcManager.pedestrians.push(ped);
    ids.push(id);
  }
  return ids;
}

/**
 * チュートリアルの進行からワールドを操作する口を作る
 * @param world ワールド
 * @param releasePlacedSlot 車両を配置スロットから外す処理（消した車両が再スポーンしないようにする）
 * @returns 進行システムへ渡す口
 */
export function createTutorialWorldPort(
  world: TutorialSetupWorld,
  releasePlacedSlot: (vehicleId: string) => void,
): TutorialWorldPort {
  return {
    /**
     * 指定座標の接地面標高を取得する
     * @param x X座標
     * @param y Y座標
     * @param refZ 参照Z座標
     * @returns 標高 [m]
     */
    getGroundElevationAt: (x, y, refZ) => world.getGroundElevationAt(x, y, refZ),
    /**
     * プレイヤーへポイントを加算する
     * @param playerId プレイヤーID
     * @param points 付与ポイント
     */
    addPoints: (playerId, points) => {
      world.rules.addActionPoints(playerId, points);
    },
    /**
     * フローティングスコア演出を追加する
     * @param ev スコアポップアップイベント
     */
    pushScorePopup: (ev) => {
      world.recentScorePopups.push(ev);
    },
    /**
     * 殴ってくるチュートリアル敵 NPC をスポーンする
     * @param spawn スポーン設定
     * @param targetPlayerId 攻撃対象プレイヤーID
     * @returns 生成した NPC ID 配列
     */
    spawnMeleeEnemyNpc: (spawn, targetPlayerId) => spawnTutorialMeleeNpcs(world, spawn, targetPlayerId),
    /**
     * 指定 NPC が生存中か判定する
     * @param npcId NPC ID
     * @returns 生存していれば true
     */
    isNpcAlive: (npcId) => world.npcManager.pedestrians.some((ped) => ped.id === npcId && ped.alive),
    /**
     * プレイヤーの現在スコアを返す
     * @param playerId プレイヤーID
     * @returns 現在スコア
     */
    getPlayerScore: (playerId) => world.players.get(playerId)?.score ?? 0,
    /**
     * 指定車両をワールドから消滅させる（再スポーン対象スロットからも外す）
     * @param vehicleId 車両 ID
     */
    despawnVehicle: (vehicleId) => {
      world.vehicles.delete(vehicleId);
      releasePlacedSlot(vehicleId);
    },
    /**
     * チュートリアル用に新しい車両をスポーンさせる
     * @param spawn 車両スポーン設定
     * @returns 生成した車両 ID
     */
    spawnVehicle: (spawn) => spawnTutorialVehicle(world, spawn),
    /**
     * 指定 NPC 群をワールドから除去する
     * @param npcIds 除去対象の NPC ID 一覧
     */
    removeNpcs: (npcIds) => {
      const idSet = new Set(npcIds);
      for (let i = world.npcManager.pedestrians.length - 1; i >= 0; i--) {
        if (idSet.has(world.npcManager.pedestrians[i].id)) {
          world.npcManager.pedestrians.splice(i, 1);
        }
      }
    },
    /**
     * プレイヤーをチュートリアルのリスタート位置へ復活させ、周辺アイテムも即時復活させる
     * @param player 対象プレイヤー
     * @param x 復活 X 座標
     * @param y 復活 Y 座標
     * @param angleRad 初期向き [rad]
     * @param resetWeapons 武器を素手へ戻すか
     */
    revivePlayerAt: (player, x, y, angleRad, resetWeapons) => {
      reviveTutorialPlayerAt(world, player, x, y, angleRad, resetWeapons);
    },
  };
}
