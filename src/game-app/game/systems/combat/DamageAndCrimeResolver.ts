import { PLAYER_CONFIG, VEHICLES, WANTED_LEVELS } from '../../constants';
import type { WeaponId } from '../../GameTypes';
import { KillCause } from '../../rules/GameRules';
import { formatKillMessage } from '../../rules/KillMessageFormatter';
import type { VehicleActor } from '../../VehicleActor';
import type { IWorldState, PlayerEntity } from '../../WorldTypes';
import { beginEjected } from '../vehicle/VehicleBoarding';

/** {@link DamageAndCrimeResolver} がワールドに求めるもの（直接使う項目） */
export type DamageAndCrimeResolverWorld = Pick<
  IWorldState,
  | 'allocateEntityId'
  | 'getGroundElevationAt'
  | 'isPointBlocked'
  | 'mapQuery'
  | 'npcManager'
  | 'playerCorpses'
  | 'players'
  | 'projectiles'
  | 'recentBloodSparks'
  | 'recentHudNotices'
  | 'recentKills'
  | 'recentMeleeHits'
  | 'recentScorePopups'
  | 'recentSparks'
  | 'recentWantedIncreases'
  | 'rules'
  | 'vehiclePhysics'
  | 'vehicles'
>;

export const PLAYER_CORPSE_DURATION_SEC = 20.0;

/**
 * プレイヤーの被弾・キル・死体管理・リスポーン・手配度/犯罪スコア・逮捕を担当するリゾルバ。
 */
export class DamageAndCrimeResolver {
  /**
   * ダメージ・犯罪リゾルバの初期化。
   * @param world ワールド状態インターフェース
   */
  constructor(private readonly world: DamageAndCrimeResolverWorld) {}

  /**
   * 乗車中車両へのダメージ転送。
   * プレイヤーが有効な車両に乗車している場合、プレイヤーへのダメージを車両へ肩代わりさせる。
   * damagePlayer のネストを浅く保つため切り出している。
   * @param p 対象プレイヤー
   * @param amount ダメージ量
   * @param attackerId 攻撃者ID
   * @returns 車両へ転送されてプレイヤー本体への適用をスキップする場合は true
   */
  private tryTransferDamageToVehicle(p: PlayerEntity, amount: number, attackerId: string | null): boolean {
    if (!p.vehicleId) return false;
    const v = this.world.vehicles.get(p.vehicleId);
    if (!v || v.exploded) return false;

    if (v.category !== 'train') {
      v.hp -= amount;
      if (attackerId) {
        v.lastDamageBy = attackerId;
        this.reportLawEnforcementVehicleAttack(v, attackerId);
      }
    }
    return true;
  }

  /**
   * 他プレイヤーからの攻撃を記録する（車両が肩代わりする場合も含む。Bot の反撃・逃走の検知に使う）。
   * NPC・環境・自分自身からのダメージは記録しない。
   * @param p 被害者
   * @param attackerId 攻撃者ID
   */
  private recordPlayerAttack(p: PlayerEntity, attackerId: string | null): void {
    if (!attackerId || attackerId === p.id || !this.world.players.has(attackerId)) return;
    p.lastAttackedBy = attackerId;
    p.attackedSeq = (p.attackedSeq ?? 0) + 1;
  }

  /**
   * プレイヤーダメージ適用。
   * 乗車中の車両へのダメージ肩代わり、アーマー・HP減算、およびHP0時のキル処理を実行する。
   * あらゆる攻撃要因からのプレイヤー被弾を統一的に処理するため。
   * @param victimId 被害者プレイヤーID
   * @param amount ダメージ量
   * @param attackerId 攻撃者ID（環境ダメージ等は null）
   * @param cause キル要因
   * @param detail キル詳細キー
   */
  damagePlayer(
    victimId: string,
    amount: number,
    attackerId: string | null,
    cause: KillCause = KillCause.WEAPON,
    detail?: string,
  ): void {
    const p = this.world.players.get(victimId);
    if (!p?.alive || p.loading || p.invulnTimer > 0 || p.pendingExplosionKill) return;
    this.recordPlayerAttack(p, attackerId);

    if (this.tryTransferDamageToVehicle(p, amount, attackerId)) {
      return;
    }

    if (p.applyDamage(amount, attackerId) === 0) return;

    if (p.hp <= 0) {
      this.killPlayer(p, attackerId, cause, detail);
    }
  }

  /**
   * プレイヤー死体表示タイマー更新。
   * 倒されたプレイヤーの死体オブジェクトの残存時間を減算し、期限切れのものを削除する。
   * 一定時間経過後に死体をクリーンアップして描画負荷を抑えるため。
   * @param dt 経過時間（秒）
   */
  updatePlayerCorpses(dt: number): void {
    for (let i = this.world.playerCorpses.length - 1; i >= 0; i--) {
      this.world.playerCorpses[i].timer -= dt;
      if (this.world.playerCorpses[i].timer <= 0) {
        this.world.playerCorpses.splice(i, 1);
      }
    }
  }

  /**
   * キルログ用攻撃者名解決。
   * 攻撃者IDからプレイヤー名またはNPCロール名を解決する（名前が無い撃破は、文面の側で警察によるものとして扱う）。
   * killPlayer の分岐と認知的複雑度を削減するため切り出している。
   * @param attackerId 攻撃者ID
   * @returns 表示用の攻撃者名（不明・環境死の場合は null）
   */
  private resolveAttackerName(attackerId: string | null): string | null {
    if (!attackerId) return null;
    const attacker = this.world.players.get(attackerId);
    if (attacker) return attacker.name;

    const npcPed = this.world.npcManager.pedestrians.find((ped) => ped.id === attackerId);
    if (!npcPed) return null;
    const roleNames: Record<string, string> = {
      cop: '警察',
      swat_trooper: 'SWAT',
      agent: '特殊エージェント',
      soldier: '軍隊',
      hansya_member: '反社勢',
    };
    return roleNames[npcPed.role] ?? '市民';
  }

  /**
   * キル時のスコアポップアップおよび犯罪スコア記録。
   * 移譲された報酬スコアが正の場合にポップアップを出し、警察有効時は犯罪スコアを加算する。
   * ネストした三項演算子を排除し killPlayer の複雑度を下げるため切り出している。
   * @param victim 被害者プレイヤー
   * @param attackerId 攻撃者ID
   * @param cause キル要因
   * @param rewardPoints 被害者から攻撃者へ移譲された報酬スコア
   */
  private recordKillPopupAndCrime(
    victim: PlayerEntity,
    attackerId: string | null,
    cause: KillCause,
    rewardPoints: number,
  ): void {
    if (!attackerId || attackerId === victim.id || cause === KillCause.SUICIDE_OR_COP) return;

    if (rewardPoints > 0) {
      const categoryByCause: Partial<Record<KillCause, 'kill_ram' | 'kill_bomb' | 'kill_weapon'>> = {
        [KillCause.VEHICLE_RAM]: 'kill_ram',
        [KillCause.CAR_BOMB]: 'kill_bomb',
      };
      this.world.recentScorePopups.push({
        x: victim.x,
        y: victim.y,
        z: victim.z + 1.0,
        amount: rewardPoints,
        category: categoryByCause[cause] ?? 'kill_weapon',
      });
    }
    this.addCrimeScore(attackerId, 50);
  }

  /**
   * プレイヤー撃破確定処理。
   * 生存フラグ解除、死体生成、降車、手配度解除、ルール集計、キルログ通知、スコア・犯罪計上を行う。
   * プレイヤー死亡時のワールド状態整合性と演出通知を一括処理するため。
   * @param victim 死亡したプレイヤーエンティティ
   * @param attackerId 攻撃者ID
   * @param cause キル要因
   * @param detail キル詳細キー
   */
  private killPlayer(victim: PlayerEntity, attackerId: string | null, cause: KillCause, detail?: string): void {
    victim.alive = false;
    victim.respawnTimer = PLAYER_CONFIG.respawnWaitSec;
    victim.pendingExit = false;
    victim.boarding = null;
    victim.throwChargeSec = 0;
    this.world.playerCorpses.push({
      id: this.world.allocateEntityId('pcorpse'),
      playerId: victim.id,
      x: victim.x,
      y: victim.y,
      z: victim.z,
      angle: victim.angle,
      colorIndex: victim.colorIndex,
      isCharred: Boolean(victim.isCharred),
      timer: PLAYER_CORPSE_DURATION_SEC,
    });
    if (victim.vehicleId) {
      const v = this.world.vehicles.get(victim.vehicleId);
      if (v) v.driverId = null;
      victim.vehicleId = null;
    }
    // 撃破ポイント倍率は撃破時点の手配度で決まるため、手配度を解除する前に控える
    const victimWantedLevel = victim.wantedLevel ?? 0;
    if (attackerId && attackerId !== victim.id && this.world.players.has(attackerId)) victim.lastKilledBy = attackerId;
    this.clearWantedLevel(victim.id);
    const rewardPoints = this.world.rules.recordKill(attackerId, victim.id, cause, detail, victimWantedLevel);
    this.world.recentKills.push({ attackerId, victimId: victim.id, x: victim.x, y: victim.y });

    const attackerName = this.resolveAttackerName(attackerId);
    const message = formatKillMessage({
      attackerName,
      victimName: victim.name,
      cause,
      detail,
    });
    this.world.recentHudNotices.push({
      playerId: victim.id,
      kind: 'kill',
      text: message,
    });

    this.recordKillPopupAndCrime(victim, attackerId, cause, rewardPoints);
  }

  /**
   * 爆心吹っ飛びによる着地時即死の確定処理。
   * 空中吹っ飛び中は生存扱いのまま放物線を描き、地面着地時に死亡判定を確定させるため。
   * @param p 対象プレイヤーエンティティ
   */
  finalizePendingExplosionKill(p: PlayerEntity): void {
    const pending = p.pendingExplosionKill;
    if (!pending || !p.alive) return;
    p.pendingExplosionKill = null;
    p.armor = 0;
    p.hp = 0;
    this.killPlayer(p, pending.attackerId, pending.cause, pending.detail);
  }

  /**
   * プレイヤーリスポーン処理。
   * 安全なスポーン地点を選択し、HP・無敵時間・初期武器（素手）・各種状態タイマーをリセットして復帰させる。
   * 死亡待機時間終了後の公平な戦場復帰を実現するため。
   * @param p リスポーンさせるプレイヤーエンティティ
   */
  respawnPlayer(p: PlayerEntity): void {
    const sp = this.world.mapQuery.selectSafeSpawnPoint(p.id);
    this.clearWantedLevel(p.id);
    p.x = sp.x;
    p.y = sp.y;
    p.z = this.world.getGroundElevationAt(sp.x, sp.y);
    p.vz = 0;
    p.vx = 0;
    p.vy = 0;
    p.downed = false;
    p.boarding = null;
    p.pendingExplosionKill = null;
    p.stunTimer = 0;
    p.stunCooldown = 0;
    p.onFire = false;
    p.fireTimer = 0;
    p.hp = PLAYER_CONFIG.maxHp;
    p.armor = 0;
    p.alive = true;
    p.invulnTimer = PLAYER_CONFIG.respawnInvulnSec;
    p.invisTimer = 0;
    p.electroTimer = 0;
    p.electroCooldown = 0;
    p.doubleDamageTimer = 0;
    p.fastReloadTimer = 0;
    p.weapons = [{ id: 'fist', ammo: Infinity }];
    p.activeWeaponIndex = 0;
    p.botTargetId = null;
    p.botTargetTimer = 0;
  }

  /**
   * 警察・法執行車両への攻撃命中時に手配度 Lv.0 から即座に Lv.1 へ引き上げる
   * @param v 被弾車両
   * @param attackerId 攻撃者プレイヤー ID
   */
  reportLawEnforcementVehicleAttack(v: VehicleActor, attackerId: string | null): void {
    if (!attackerId || v.driverId === attackerId || !this.world.rules.config.copsEnabled) return;
    const isLaw = VEHICLES[v.category].isLawEnforcement || Boolean(v.isPoliceNpc);
    if (!isLaw) return;
    const isPoliceOnBoard =
      v.driverId !== null &&
      (Boolean(v.isPoliceNpc) ||
        v.aiDriver?.role === 'police' ||
        v.aiDriver?.role === 'swat' ||
        v.aiDriver?.role === 'agent' ||
        v.aiDriver?.role === 'military');
    if (!isPoliceOnBoard) return;
    const attacker = this.world.players.get(attackerId);
    if (!attacker || attacker.wantedLevel > 0) return;
    this.addCrimeScore(attackerId, WANTED_LEVELS[0].crimeScoreThreshold, v.x, v.y);
  }

  /**
   * 犯罪スコア加算・手配度更新処理。
   * 警察有効時に犯罪スコアを加算し、閾値に応じて手配度レベルを更新・通知する。
   * 犯罪行為に応じた警察の追跡エスカレーションを制御するため。
   * @param playerId 対象プレイヤーID
   * @param delta 加算する犯罪スコア
   * @param crimeX 犯行発生X座標（省略時はプレイヤー座標）
   * @param crimeY 犯行発生Y座標（省略時はプレイヤー座標）
   */
  addCrimeScore(playerId: string, delta: number, crimeX?: number, crimeY?: number): void {
    const p = this.world.players.get(playerId);
    if (!p || !this.world.rules.config.copsEnabled) return;
    p.crimeScore += delta;
    p.wantedCooldownTimer = 0;
    p.lastCrimeX = crimeX ?? p.x;
    p.lastCrimeY = crimeY ?? p.y;
    let newLevel = 0;
    for (const wl of WANTED_LEVELS) {
      if (wl.level <= this.world.rules.config.maxWantedLevel && p.crimeScore >= wl.crimeScoreThreshold) {
        newLevel = wl.level;
      }
    }
    if (newLevel > p.wantedLevel) {
      this.world.recentWantedIncreases.push(playerId);
    }
    p.wantedLevel = newLevel;
  }

  /**
   * 手配度リセット処理。
   * 指定プレイヤーの手配度レベル、犯罪スコア、冷却タイマーをすべて0に初期化する。
   * 死亡・逮捕・賄賂取得時の手配解除を共通化するため。
   * @param playerId 対象プレイヤーID
   */
  clearWantedLevel(playerId: string): void {
    const p = this.world.players.get(playerId);
    if (!p) return;
    p.wantedLevel = 0;
    p.crimeScore = 0;
    p.wantedCooldownTimer = 0;
    p.lastCrimeX = null;
    p.lastCrimeY = null;
  }

  /**
   * 近接ヒットエフェクト記録処理。
   * 近接攻撃命中イベントと火花・血痕エフェクトをティック単位の通知配列へ追加する。
   * クライアント描画側へ近接攻撃のヒット演出を同期するため。
   * @param attackerId 攻撃者ID
   * @param targetX 命中X座標
   * @param targetY 命中Y座標
   * @param dirX 攻撃方向X成分
   * @param dirY 攻撃方向Y成分
   * @param withBlood 出血演出を伴う場合は true
   * @param isFatal 致命打の場合は true
   * @param isCharred 焼死状態の場合は true
   * @param deckZ 当たった段の床版の高さ [m]（街で起きたものは無し）
   */
  recordMeleeHit(
    attackerId: string,
    targetX: number,
    targetY: number,
    dirX: number,
    dirY: number,
    withBlood: boolean,
    isFatal: boolean,
    isCharred: boolean,
    deckZ?: number,
  ): void {
    this.world.recentMeleeHits.push({ attackerId, x: targetX, y: targetY });
    this.world.recentSparks.push({
      x: targetX,
      y: targetY,
      vx: dirX * 4.5,
      vy: dirY * 4.5,
      paintHex: 0xfef08a,
      kind: 'bullet_spark',
      z: deckZ,
    });
    if (withBlood) {
      this.world.recentBloodSparks.push({
        x: targetX,
        y: targetY,
        dirX,
        dirY,
        isFatal,
        isCharred,
        deckZ,
      });
    }
  }

  /**
   * NPC投射物生成処理。
   * NPCが発射する弾丸エンティティを生成し、ワールドのプロジェクタイル配列へ追加する。
   * 警官・反社勢・軍隊など各NPCの射撃処理から共通利用するため。
   * @param params 投射物パラメータ
   * @param params.ownerId 発射主エンティティID
   * @param params.weaponId 武器ID
   * @param params.x 発射X座標
   * @param params.y 発射Y座標
   * @param params.vx X方向速度
   * @param params.vy Y方向速度
   * @param params.ttl 生存時間（秒）
   * @param params.damage 威力
   * @param params.killCause キル要因
   * @param params.deckZ 撃った段の床版の高さ [m]（街で起きたものは無し）
   */
  pushNpcProjectile(params: {
    ownerId: string;
    weaponId: WeaponId;
    x: number;
    y: number;
    vx: number;
    vy: number;
    ttl: number;
    damage: number;
    killCause?: KillCause;
    deckZ?: number;
  }): void {
    this.world.projectiles.push({
      id: this.world.allocateEntityId('prj'),
      ownerId: params.ownerId,
      weaponId: params.weaponId,
      x: params.x,
      y: params.y,
      vx: params.vx,
      vy: params.vy,
      ttl: params.ttl,
      damage: params.damage,
      explosionRadius: 0,
      deckZ: params.deckZ,
      killCause: params.killCause ?? KillCause.WEAPON,
    });
  }

  /**
   * プレイヤー逮捕処理。
   * 生存プレイヤーを乗車中であれば降車させた上で逮捕状態（リスポーン待機）へ遷移させ、手配度を解除して通知する。
   * 警察NPCによる接近逮捕のペナルティとHUD表示を処理するため。
   * @param playerId 逮捕対象プレイヤーID
   */
  bustPlayer(playerId: string): void {
    const p = this.world.players.get(playerId);
    if (!p?.alive) return;
    p.boarding = null;
    const v = p.vehicleId ? this.world.vehicles.get(p.vehicleId) : undefined;
    if (p.vehicleId) {
      this.world.vehiclePhysics.exitVehicle(p);
    }
    p.alive = false;
    p.respawnTimer = PLAYER_CONFIG.respawnWaitSec;
    p.pendingExit = false;
    p.throwChargeSec = 0;
    p.vx = 0;
    p.vy = 0;
    if (v && !v.exploded) beginEjected(this.world, p, v);
    this.clearWantedLevel(playerId);
    this.world.recentHudNotices.push({
      playerId: p.id,
      kind: 'busted',
      text: 'BUSTED!',
    });
  }
}
