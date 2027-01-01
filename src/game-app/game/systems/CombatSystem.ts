import type { ExplosionClass, WeaponId } from '../constants';
import { KillCause } from '../rules/GameRules';
import type { VehicleActor } from '../VehicleActor';
import type { ExplosionEvent, FireZone, PlayerEntity } from '../WorldTypes';
import {
  DamageAndCrimeResolver,
  type DamageAndCrimeResolverWorld,
  PLAYER_CORPSE_DURATION_SEC,
} from './combat/DamageAndCrimeResolver';
import { FireAndExplosionSystem, type FireAndExplosionSystemWorld } from './combat/FireAndExplosionSystem';
import { ProjectileSimulator, type ProjectileSimulatorWorld } from './combat/ProjectileSimulator';
import { WeaponAndPickupSystem, type WeaponAndPickupSystemWorld } from './combat/WeaponAndPickupSystem';

/** {@link CombatSystem} がワールドに求めるもの（直接使う項目と、渡し先の部品が使うもの） */
export type CombatSystemWorld = DamageAndCrimeResolverWorld &
  FireAndExplosionSystemWorld &
  ProjectileSimulatorWorld &
  WeaponAndPickupSystemWorld;

export { PLAYER_CORPSE_DURATION_SEC };

/**
 * 銃器・近接・特殊武器・投擲・弾丸・火災・爆発・ダメージ/キル・ピックアップ・ガードを統括する戦闘システムファサード。
 */
export class CombatSystem {
  private readonly damageResolver: DamageAndCrimeResolver;
  private readonly fireSystem: FireAndExplosionSystem;
  private readonly projectileSimulator: ProjectileSimulator;
  private readonly weaponSystem: WeaponAndPickupSystem;

  /**
   * 戦闘システムの初期化。
   * ワールド状態への参照を保持して攻撃・弾丸・爆発・ダメージ処理を統括する。
   * 戦闘関連ロジックをワールド状態本体から分離するため。
   * @param world ワールド状態インターフェース
   */
  constructor(world: CombatSystemWorld) {
    this.damageResolver = new DamageAndCrimeResolver(world);
    this.fireSystem = new FireAndExplosionSystem(world, this.damageResolver);
    this.projectileSimulator = new ProjectileSimulator(world, this.damageResolver, this.fireSystem);
    this.weaponSystem = new WeaponAndPickupSystem(world, this.damageResolver, this.fireSystem);
  }

  /**
   * オートエイム角度探索。
   * @param shooter 射撃するプレイヤー
   * @param range 探索射程（メートル）
   * @returns 補正後の射撃角度（ラジアン）
   */
  findAutoAimAngle(shooter: PlayerEntity, range: number): number {
    return this.weaponSystem.findAutoAimAngle(shooter, range);
  }

  /**
   * プレイヤー武器発射処理。
   * @param p 攻撃を行うプレイヤー
   * @param chargeSec 投擲武器のチャージ時間（秒）
   */
  fireWeapon(p: PlayerEntity, chargeSec: number): void {
    this.weaponSystem.fireWeapon(p, chargeSec);
  }

  /**
   * 電撃銃照射処理。
   * @param shooter 射撃するプレイヤー
   * @param aimAngle 照準角度（ラジアン）
   * @param range 有効射程（メートル）
   */
  fireElectroGun(shooter: PlayerEntity, aimAngle: number, range: number): void {
    this.weaponSystem.fireElectroGun(shooter, aimAngle, range);
  }

  /**
   * 消防車放水銃処理。
   * @param v 放水を行う消防車エンティティ
   * @param dt 経過時間（秒）
   */
  fireWaterCannon(v: VehicleActor, dt: number): void {
    this.weaponSystem.fireWaterCannon(v, dt);
  }

  /**
   * 全プロジェクタイル更新。
   * @param dt 経過時間（秒）
   */
  updateProjectiles(dt: number): void {
    this.projectileSimulator.updateProjectiles(dt);
  }

  /**
   * 炎ゾーン生成処理。
   * @param x 中心X座標
   * @param y 中心Y座標
   * @param radius 炎の半径（メートル）
   * @param durationSec 持続時間（秒）
   * @param ownerId 発生源プレイヤーID
   * @param isWallFire 壁炎エフェクト扱いの場合は true
   * @param source 発生源種別
   * @returns 生成された炎ゾーンエンティティ
   */
  spawnFireZone(
    x: number,
    y: number,
    radius: number,
    durationSec: number,
    ownerId: string | null,
    isWallFire: boolean,
    source: FireZone['source'],
  ): FireZone {
    return this.fireSystem.spawnFireZone(x, y, radius, durationSec, ownerId, isWallFire, source);
  }

  /**
   * 炎上エンティティ一括更新。
   * @param dt 経過時間（秒）
   */
  updateBurningEntities(dt: number): void {
    this.fireSystem.updateBurningEntities(dt);
  }

  /**
   * 炎ゾーン寿命・接触着火更新。
   * @param dt 経過時間（秒）
   */
  updateFireZones(dt: number): void {
    this.fireSystem.updateFireZones(dt);
  }

  /**
   * 爆発イベント生成・爆風適用処理。
   * @param x 爆心地X座標
   * @param y 爆心地Y座標
   * @param explosionClass 爆発規模クラス
   * @param maxDamage 中心最大ダメージ
   * @param ownerId 起爆者プレイヤーID
   * @param cause キル要因
   * @param z 爆心地Z高度
   * @param overrideRadius 爆発半径の上書き値（省略時はクラス規定値）
   * @param detail キル詳細キー
   * @returns 生成された爆発イベント
   */
  triggerExplosionEvent(
    x: number,
    y: number,
    explosionClass: ExplosionClass,
    maxDamage: number,
    ownerId: string | null,
    cause: KillCause = KillCause.WEAPON,
    z?: number,
    overrideRadius?: number,
    detail?: string,
  ): ExplosionEvent {
    return this.fireSystem.dispatchExplosion({
      x,
      y,
      explosionClass,
      maxDamage,
      ownerId,
      cause,
      z,
      overrideRadius,
      detail,
    });
  }

  /**
   * 反社勢支援召喚処理。
   * @param ownerId 召喚主プレイヤーID
   */
  summonHansya(ownerId: string): void {
    this.weaponSystem.summonHansya(ownerId);
  }

  /**
   * 全ガードNPC更新。
   * @param dt 経過時間（秒）
   */
  updateGuards(dt: number): void {
    this.weaponSystem.updateGuards(dt);
  }

  /**
   * 全設置型ハザード更新。
   * @param dt 経過時間（秒）
   */
  updateHazards(dt: number): void {
    this.weaponSystem.updateHazards(dt);
  }

  /**
   * 全ピックアップ更新。
   * @param dt 経過時間（秒）
   */
  updatePickups(dt: number): void {
    this.weaponSystem.updatePickups(dt);
  }

  /**
   * プレイヤーダメージ適用。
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
    this.damageResolver.damagePlayer(victimId, amount, attackerId, cause, detail);
  }

  /**
   * プレイヤー死体表示タイマー更新。
   * @param dt 経過時間（秒）
   */
  updatePlayerCorpses(dt: number): void {
    this.damageResolver.updatePlayerCorpses(dt);
  }

  /**
   * 爆心吹っ飛びによる着地時即死の確定処理。
   * @param p 対象プレイヤーエンティティ
   */
  finalizePendingExplosionKill(p: PlayerEntity): void {
    this.damageResolver.finalizePendingExplosionKill(p);
  }

  /**
   * プレイヤーリスポーン処理。
   * @param p リスポーンさせるプレイヤーエンティティ
   */
  respawnPlayer(p: PlayerEntity): void {
    this.damageResolver.respawnPlayer(p);
  }

  /**
   * 犯罪スコア加算・手配度更新処理。
   * @param playerId 対象プレイヤーID
   * @param delta 加算する犯罪スコア
   * @param crimeX 犯行発生X座標（省略時はプレイヤー座標）
   * @param crimeY 犯行発生Y座標（省略時はプレイヤー座標）
   */
  addCrimeScore(playerId: string, delta: number, crimeX?: number, crimeY?: number): void {
    this.damageResolver.addCrimeScore(playerId, delta, crimeX, crimeY);
  }

  /**
   * 手配度リセット処理。
   * @param playerId 対象プレイヤーID
   */
  clearWantedLevel(playerId: string): void {
    this.damageResolver.clearWantedLevel(playerId);
  }

  /**
   * 近接ヒットエフェクト記録処理。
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
    this.damageResolver.recordMeleeHit(attackerId, targetX, targetY, dirX, dirY, withBlood, isFatal, isCharred, deckZ);
  }

  /**
   * プレイヤー逮捕処理。
   * @param playerId 逮捕対象プレイヤーID
   */
  bustPlayer(playerId: string): void {
    this.damageResolver.bustPlayer(playerId);
  }

  /**
   * NPC投射物生成処理。
   * @param ownerId 発射主エンティティID
   * @param weaponId 武器ID
   * @param x 発射X座標
   * @param y 発射Y座標
   * @param vx X方向速度
   * @param vy Y方向速度
   * @param ttl 生存時間（秒）
   * @param damage 威力
   * @param killCause キル要因
   * @param deckZ 撃った段の床版の高さ [m]（街で起きたものは無し）
   */
  spawnNpcProjectile(
    ownerId: string,
    weaponId: WeaponId,
    x: number,
    y: number,
    vx: number,
    vy: number,
    ttl: number,
    damage: number,
    killCause = KillCause.WEAPON,
    deckZ?: number,
  ): void {
    this.damageResolver.pushNpcProjectile({
      ownerId,
      weaponId,
      x,
      y,
      vx,
      vy,
      ttl,
      damage,
      killCause,
      deckZ,
    });
  }
}
