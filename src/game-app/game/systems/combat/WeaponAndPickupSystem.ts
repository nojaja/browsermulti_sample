import { vectorLength } from '../../../../domain/math/scalar';
import type { CharacterActor } from '../../CharacterActor';
import { PLAYER_CONFIG, WEAPONS } from '../../constants';
import type { WeaponId } from '../../GameTypes';
import { KillCause } from '../../rules/GameRules';
import type { VehicleActor } from '../../VehicleActor';
import type { GuardEntity, HazardEntity, IWorldState, PickupEntity, PlayerEntity } from '../../WorldTypes';
import { deckLevelOf, isOtherLevel, reachesLevel } from '../vehicle/VehicleLevels';
import type { DamageAndCrimeResolver } from './DamageAndCrimeResolver';
import type { FireAndExplosionSystem } from './FireAndExplosionSystem';

/** {@link WeaponAndPickupSystem} がワールドに求めるもの（直接使う項目） */
export type WeaponAndPickupSystemWorld = Pick<
  IWorldState,
  | 'activeLightningArcs'
  | 'allocateEntityId'
  | 'fireZones'
  | 'getGroundElevationAt'
  | 'guards'
  | 'hazards'
  | 'npcManager'
  | 'pickups'
  | 'players'
  | 'projectiles'
  | 'random'
  | 'recentHudNotices'
  | 'recentPickups'
  | 'recentShots'
  | 'recentWaterJets'
  | 'resolveActorVehicleBlocking'
  | 'rules'
  | 'vehicles'
>;

/** 投げた物の、床から測った最初の高さ [m]（街） */
const THROW_HEIGHT = 0.6;
/** 高架の上から投げるときの最初の高さ [m]（肩の高さ。壁高欄に寄って立っても越えられる） */
const DECK_THROW_HEIGHT = 1.2;

/** 弾丸の武器種別ごとの初速 [m/s] */
const BULLET_SPEED_BY_WEAPON: Partial<Record<WeaponId, number>> = {
  rocket: 28,
  flamethrower: 16,
};

/**
 * プレイヤーの武器発射（オートエイム・近接・電撃・放水・投擲・弾丸生成）、護衛ガード、ハザード、ピックアップ処理を担当するシステム。
 */
export class WeaponAndPickupSystem {
  /**
   * 武器・ピックアップシステムの初期化。
   * @param world ワールド状態インターフェース
   * @param damageResolver ダメージ・犯罪リゾルバ
   * @param fireSystem 火災・爆発システム
   */
  constructor(
    private readonly world: WeaponAndPickupSystemWorld,
    private readonly damageResolver: DamageAndCrimeResolver,
    private readonly fireSystem: FireAndExplosionSystem,
  ) {}

  /**
   * オートエイム角度探索。
   * 射手の向いている方向から一定角度・射程内にいる最良の敵プレイヤー方向を返す。
   * 見下ろし型2D操作での銃撃の当てやすさを向上させるため。
   * @param shooter 射撃するプレイヤー
   * @param range 探索射程（メートル）
   * @returns 補正後の射撃角度（ラジアン）
   */
  findAutoAimAngle(shooter: PlayerEntity, range: number): number {
    let bestAngle = shooter.angle;
    let bestDiff = 0.35; // 約20度以内
    for (const other of this.world.players.values()) {
      if (other.id === shooter.id || !other.alive || isOtherLevel(shooter.z, other.z)) continue;
      const dx = other.x - shooter.x;
      const dy = other.y - shooter.y;
      const dist = Math.hypot(dx, dy);
      if (dist > range || dist < 0.1) continue;
      const targetAngle = Math.atan2(dy, dx);
      const diff = Math.abs(Math.atan2(Math.sin(targetAngle - shooter.angle), Math.cos(targetAngle - shooter.angle)));
      if (diff < bestDiff) {
        bestDiff = diff;
        bestAngle = targetAngle;
      }
    }
    return bestAngle;
  }

  /**
   * 2点間の単位方向ベクトル算出。
   * 始点と終点がほぼ同位置の場合はフォールバック角度から方向ベクトルを返す。
   * 近接攻撃のプレイヤー・歩行者判定で共通利用し複雑度と重複を抑えるため切り出している。
   * @param fromX 始点X座標
   * @param fromY 始点Y座標
   * @param toX 終点X座標
   * @param toY 終点Y座標
   * @param fallbackAngle 同位置時のフォールバック角度（ラジアン）
   * @returns 単位方向ベクトル
   */
  private computeUnitDirection(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    fallbackAngle: number,
  ): { dirX: number; dirY: number } {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const d = Math.hypot(dx, dy);
    if (d <= 1e-4) {
      return { dirX: Math.cos(fallbackAngle), dirY: Math.sin(fallbackAngle) };
    }
    return { dirX: dx / d, dirY: dy / d };
  }

  /**
   * 素手近接攻撃の対プレイヤー判定。
   * 射程内の他プレイヤーへダメージを与え、スタン耐性外であればスタンを付与して近接ヒットエフェクトを記録する。
   * fireFistMelee の認知的複雑度を10以下に抑えるため分離している。
   * @param p 攻撃を行うプレイヤー
   * @param range 攻撃有効射程
   * @param damage 与えるダメージ量
   */
  private punchOtherPlayers(p: PlayerEntity, range: number, damage: number): void {
    for (const other of this.world.players.values()) {
      const canHit =
        other.id !== p.id &&
        other.alive &&
        other.vehicleId === null &&
        other.invulnTimer <= 0 &&
        !isOtherLevel(p.z, other.z) &&
        Math.hypot(other.x - p.x, other.y - p.y) <= range;
      if (!canHit) continue;

      this.damageResolver.damagePlayer(other.id, damage, p.id, KillCause.WEAPON, 'fist');
      if (other.alive && other.stunTimer <= 0 && other.stunCooldown <= 0) {
        other.stunTimer = 3.0;
      }
      const { dirX, dirY } = this.computeUnitDirection(p.x, p.y, other.x, other.y, p.angle);
      this.damageResolver.recordMeleeHit(
        p.id,
        other.x,
        other.y,
        dirX,
        dirY,
        true,
        !other.alive,
        Boolean(other.isCharred),
        deckLevelOf(this.world, other),
      );
    }
  }

  /**
   * 素手近接攻撃の対歩行者判定。
   * 射程内の歩行者にダメージを与え近接ヒットエフェクトを記録する。
   * fireFistMelee の認知的複雑度を10以下に抑えるため分離している。
   * @param p 攻撃を行うプレイヤー
   * @param range 攻撃有効射程
   * @param damage 歩行者へ与えるダメージ
   */
  private punchPedestrians(p: PlayerEntity, range: number, damage: number): void {
    for (const ped of this.world.npcManager.pedestrians) {
      if (!ped.alive || ped.downed || Math.hypot(ped.x - p.x, ped.y - p.y) > range) continue;
      if (isOtherLevel(p.z, ped.z)) continue;

      this.world.npcManager.damagePedestrian(ped, damage, p.id);
      const { dirX, dirY } = this.computeUnitDirection(p.x, p.y, ped.x, ped.y, p.angle);
      const deckZ = deckLevelOf(this.world, ped);
      this.damageResolver.recordMeleeHit(
        p.id,
        ped.x,
        ped.y,
        dirX,
        dirY,
        true,
        !ped.alive,
        Boolean(ped.isCharred),
        deckZ,
      );
    }
  }

  /**
   * 素手近接攻撃処理。
   * 周囲の他プレイヤーおよび歩行者へ近接ダメージとスタン・ヒットエフェクト記録を行う。
   * fireWeapon の近接分岐を分離して認知的複雑度を下げるため切り出している。
   * @param p 攻撃を行うプレイヤー
   * @param range 攻撃有効射程
   * @param damage 基礎ダメージ量
   */
  private fireFistMelee(p: PlayerEntity, range: number, damage: number): void {
    const actualDamage = p.doubleDamageTimer > 0 ? damage * 2 : damage;
    p.punchTimer = 0.24;
    this.world.recentShots.push({
      playerId: p.id,
      weaponId: 'fist',
      x: p.x,
      y: p.y,
      angle: p.angle,
      isSilenced: true,
      deckZ: deckLevelOf(this.world, p),
    });
    this.punchOtherPlayers(p, range, actualDamage);
    this.punchPedestrians(p, range, actualDamage);
  }

  /**
   * 武器弾薬消費処理。
   * 指定された弾薬数を減算し、残弾が尽きた場合は武器スロットを削除して素手へ戻す。
   * 通常射撃と継続照射武器の弾薬管理を共通化するため切り出している。
   * @param p 対象プレイヤー
   * @param slot 対象武器スロット
   * @param slot.id 武器ID
   * @param slot.ammo 現在の残弾数
   * @param amount 消費する弾薬数
   */
  private consumeWeaponAmmo(p: PlayerEntity, slot: { id: WeaponId; ammo: number }, amount: number): void {
    if (!Number.isFinite(slot.ammo)) return;
    slot.ammo = Math.max(0, slot.ammo - amount);
    if (slot.ammo <= 0) {
      p.weapons.splice(p.activeWeaponIndex, 1);
      p.activeWeaponIndex = 0;
    }
  }

  /**
   * 投擲物エンティティ生成。
   * チャージ時間に応じた初速と放物線パラメータで手榴弾または火炎瓶をワールドへ追加する。
   * fireWeapon の投擲物生成ロジックを分離して可読性を高めるため切り出している。
   * @param p 投擲するプレイヤー
   * @param spec 武器スペック
   * @param baseAngle 発射基準角（ラジアン）
   * @param chargeSec チャージ時間（秒）
   */
  private spawnThrowableProjectile(
    p: PlayerEntity,
    spec: (typeof WEAPONS)[WeaponId],
    baseAngle: number,
    chargeSec: number,
  ): void {
    const throwSpeed = 8 + chargeSec * 12;
    const deckZ = deckLevelOf(this.world, p);
    this.world.projectiles.push({
      id: this.world.allocateEntityId('prj'),
      ownerId: p.id,
      weaponId: spec.id,
      x: p.x + Math.cos(baseAngle) * 0.6,
      y: p.y + Math.sin(baseAngle) * 0.6,
      z: deckZ === undefined ? THROW_HEIGHT : DECK_THROW_HEIGHT,
      vx: Math.cos(baseAngle) * throwSpeed + p.vx * 0.65,
      vy: Math.sin(baseAngle) * throwSpeed + p.vy * 0.65,
      vz: 4.2 + chargeSec * 3.0,
      ttl: spec.id === 'grenade' ? 2.2 : 3.0,
      damage: p.doubleDamageTimer > 0 ? spec.damage * 2 : spec.damage,
      explosionRadius: spec.explosionRadius,
      deckZ,
      isThrowable: true,
      fuseTimer: spec.id === 'grenade' ? 2.2 : undefined,
      killCause: undefined,
    });
  }

  /**
   * 通常射撃弾丸生成。
   * ペレット数に応じた拡散角を計算し、弾速に応じた飛翔体をワールドへ追加する。
   * ネストした三項演算子を排除し fireWeapon の複雑度を低減するため切り出している。
   * @param p 射撃するプレイヤー
   * @param spec 武器スペック
   * @param baseAngle 発射基準角（ラジアン）
   */
  private spawnBulletProjectiles(p: PlayerEntity, spec: (typeof WEAPONS)[WeaponId], baseAngle: number): void {
    const speed = BULLET_SPEED_BY_WEAPON[spec.id] ?? 45;
    const damage = p.doubleDamageTimer > 0 ? spec.damage * 2 : spec.damage;

    const deckZ = deckLevelOf(this.world, p);
    const isAutoSmg = spec.id === 'smg' || spec.id === 'silenced_smg';
    for (let i = 0; i < spec.pellets; i++) {
      const pelletSpread = spec.pellets > 1 ? (i - (spec.pellets - 1) / 2) * 0.1 : 0;
      const autoSpread = isAutoSmg ? (this.world.random.next() - 0.5) * 0.064 : 0;
      const a = baseAngle + pelletSpread + autoSpread;
      this.world.projectiles.push({
        id: this.world.allocateEntityId('prj'),
        ownerId: p.id,
        weaponId: spec.id,
        x: p.x + Math.cos(a) * 0.8,
        y: p.y + Math.sin(a) * 0.8,
        z: undefined,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        vz: undefined,
        ttl: spec.rangeMeters / speed,
        damage,
        explosionRadius: spec.explosionRadius,
        deckZ,
        isThrowable: undefined,
        fuseTimer: undefined,
        killCause: undefined,
      });
    }
  }

  /**
   * プレイヤー武器発射処理。
   * 選択中の武器種別に応じて近接・電撃銃・投擲・通常射撃をディスパッチし、弾薬とクールダウンを更新する。
   * プレイヤーの攻撃入力を全武器カテゴリ共通の窓口で処理するため。
   * @param p 攻撃を行うプレイヤー
   * @param chargeSec 投擲武器のチャージ時間（秒）
   */
  fireWeapon(p: PlayerEntity, chargeSec: number): void {
    const slot = p.weapons[p.activeWeaponIndex] ?? p.weapons[0];
    const spec = WEAPONS[slot.id];
    p.fireCooldown = p.fastReloadTimer > 0 ? spec.fireIntervalSec * 0.5 : spec.fireIntervalSec;
    p.invulnTimer = 0;

    if (slot.id === 'fist') {
      this.fireFistMelee(p, spec.rangeMeters, spec.damage);
      return;
    }

    if (slot.ammo <= 0) {
      p.activeWeaponIndex = 0;
      return;
    }

    const baseAngle = this.findAutoAimAngle(p, spec.rangeMeters);
    this.world.recentShots.push({
      playerId: p.id,
      weaponId: spec.id,
      x: p.x,
      y: p.y,
      isSilenced: Boolean(spec.isSilenced),
      deckZ: deckLevelOf(this.world, p),
    });

    if (spec.id === 'electro_gun') {
      this.consumeWeaponAmmo(p, slot, 10 * (1 / 60));
      p.fireCooldown = 0;
      this.fireElectroGun(p, baseAngle, spec.rangeMeters);
      return;
    }

    this.consumeWeaponAmmo(p, slot, 1);

    if (spec.isThrowable) {
      this.spawnThrowableProjectile(p, spec, baseAngle, chargeSec);
    } else {
      this.spawnBulletProjectiles(p, spec, baseAngle);
    }

    if (this.world.rules.config.copsEnabled && !spec.isSilenced) {
      this.damageResolver.addCrimeScore(p.id, 15);
    }
  }

  /**
   * 扇形（コーン）範囲内判定。
   * 起点座標と向きから、対象座標が指定距離・指定半角のコーン内に含まれるか判定する。
   * 電撃銃や放水銃で共通利用し、角度差計算の重複と複雑度を削減するため切り出している。
   * @param originX 起点X座標
   * @param originY 起点Y座標
   * @param aimAngle 基準角度（ラジアン）
   * @param targetX 対象X座標
   * @param targetY 対象Y座標
   * @param range 最大距離
   * @param halfAngle コーン半角（ラジアン）
   * @param minDist 最小距離（既定 0）
   * @returns コーン範囲内の場合は true
   */
  private isPointInCone(
    originX: number,
    originY: number,
    aimAngle: number,
    targetX: number,
    targetY: number,
    range: number,
    halfAngle: number,
    minDist = 0,
  ): boolean {
    const dx = targetX - originX;
    const dy = targetY - originY;
    const d = Math.hypot(dx, dy);
    if (d > range || d < minDist) return false;
    const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aimAngle), Math.cos(Math.atan2(dy, dx) - aimAngle)));
    return diff <= halfAngle;
  }

  /**
   * 電撃銃のキャラクター照射処理。
   * コーン内の歩行者または他プレイヤーへ感電蓄積・減速・アーク描画・致死焦げ処理を行う。
   * fireElectroGun の歩行者・プレイヤー間の重複を排除し複雑度を抑えるため切り出している。
   * @param shooter 射撃者
   * @param target 対象キャラクター
   * @param endZ 雷撃アーク終点のZ座標
   * @param dt 照射時間（秒）
   * @param onCharred 感電致死到達時のコールバック
   */
  private applyElectroShockToCharacter(
    shooter: PlayerEntity,
    target: CharacterActor,
    endZ: number,
    dt: number,
    onCharred: () => void,
  ): void {
    target.isShockedThisTick = true;
    target.shockProgress = (target.shockProgress ?? 0) + dt;
    target.vx *= 0.2;
    target.vy *= 0.2;
    this.world.activeLightningArcs.push({
      startX: shooter.x,
      startY: shooter.y,
      startZ: shooter.z + 0.6,
      endX: target.x,
      endY: target.y,
      endZ,
    });
    if (target.shockProgress >= 2.0) {
      target.isCharred = true;
      onCharred();
    }
  }

  /**
   * 電撃銃の対歩行者照射ループ。
   * コーン内の歩行者を最大接続数まで感電させ、更新後の接続数を返す。
   * fireElectroGun の認知的複雑度を10以下に抑えるため分離している。
   * @param shooter 射撃者
   * @param aimAngle 照準角度
   * @param range 射程
   * @param maxAngle コーン半角
   * @param dt 照射時間（秒）
   * @param connected 現在の接続数
   * @param maxTargets 最大接続数
   * @returns 更新後の接続数
   */
  private shockPedestriansInCone(
    shooter: PlayerEntity,
    aimAngle: number,
    range: number,
    maxAngle: number,
    dt: number,
    connected: number,
    maxTargets: number,
  ): number {
    let count = connected;
    for (const ped of this.world.npcManager.pedestrians) {
      if (!ped.alive || count >= maxTargets || isOtherLevel(shooter.z, ped.z)) continue;
      if (this.isPointInCone(shooter.x, shooter.y, aimAngle, ped.x, ped.y, range, maxAngle)) {
        count++;
        this.applyElectroShockToCharacter(shooter, ped, ped.z + 0.6, dt, () => {
          this.world.npcManager.damagePedestrian(ped, ped.hp + 999, shooter.id);
        });
      }
    }
    return count;
  }

  /**
   * 電撃銃の対プレイヤー照射ループ。
   * コーン内の他プレイヤーを最大接続数まで感電させ、更新後の接続数を返す。
   * fireElectroGun の認知的複雑度を10以下に抑えるため分離している。
   * @param shooter 射撃者
   * @param aimAngle 照準角度
   * @param range 射程
   * @param maxAngle コーン半角
   * @param dt 照射時間（秒）
   * @param connected 現在の接続数
   * @param maxTargets 最大接続数
   * @returns 更新後の接続数
   */
  private shockPlayersInCone(
    shooter: PlayerEntity,
    aimAngle: number,
    range: number,
    maxAngle: number,
    dt: number,
    connected: number,
    maxTargets: number,
  ): number {
    let count = connected;
    for (const other of this.world.players.values()) {
      if (!other.alive || other.id === shooter.id || other.vehicleId !== null || count >= maxTargets) continue;
      if (isOtherLevel(shooter.z, other.z)) continue;
      if (this.isPointInCone(shooter.x, shooter.y, aimAngle, other.x, other.y, range, maxAngle)) {
        count++;
        this.applyElectroShockToCharacter(shooter, other, other.z + 0.6, dt, () => {
          this.damageResolver.damagePlayer(other.id, 999, shooter.id, KillCause.WEAPON, 'electro_gun');
        });
      }
    }
    return count;
  }

  /**
   * 電撃銃照射処理。
   * 前方コーン内の歩行者・プレイヤー・車両に対して最大4体まで電撃アークを接続し感電・ダメージを与える。
   * 特殊武器エレクトロガンの範囲連鎖攻撃を処理するため。
   * @param shooter 射撃するプレイヤー
   * @param aimAngle 照準角度（ラジアン）
   * @param range 有効射程（メートル）
   */
  fireElectroGun(shooter: PlayerEntity, aimAngle: number, range: number): void {
    const dt = 1 / 60;
    const maxAngle = Math.PI / 4;
    const maxTargets = 4;
    let connected = this.shockPedestriansInCone(shooter, aimAngle, range, maxAngle, dt, 0, maxTargets);
    connected = this.shockPlayersInCone(shooter, aimAngle, range, maxAngle, dt, connected, maxTargets);

    for (const v of this.world.vehicles.values()) {
      if (v.exploded || connected >= maxTargets || isOtherLevel(shooter.z, v.z)) continue;
      if (this.isPointInCone(shooter.x, shooter.y, aimAngle, v.x, v.y, range, maxAngle)) {
        connected++;
        v.hp = Math.max(1, v.hp - 3 * dt);
        this.world.activeLightningArcs.push({
          startX: shooter.x,
          startY: shooter.y,
          startZ: shooter.z + 0.6,
          endX: v.x,
          endY: v.y,
          endZ: v.z + 0.5,
        });
      }
    }
  }

  /**
   * 放水銃による車両消火・延命ループ。
   * 放水コーン内の他車両を消火し、HP低下時の最低保証回復を行う。
   * fireWaterCannon の認知的複雑度を10以下に抑えるため分離している。
   * @param v 放水を行う車両
   * @param range 放水射程
   * @param coneHalfAngle コーン半角
   */
  private extinguishVehiclesInCone(v: VehicleActor, range: number, coneHalfAngle: number): void {
    for (const other of this.world.vehicles.values()) {
      if (other.exploded || other.id === v.id || isOtherLevel(other.z, v.z)) continue;
      if (!this.isPointInCone(v.x, v.y, v.angle, other.x, other.y, range, coneHalfAngle)) continue;

      other.onFire = false;
      other.isBurning = false;
      other.burnGraceTimer = 0;
      if (other.hp <= other.maxHp * 0.2) {
        other.hp = Math.ceil(other.maxHp * 0.25);
      }
    }
  }

  /**
   * 消防車放水銃処理。
   * 前方コーン内の歩行者・他車両の消火および吹き飛ばし・ノックバックを実行する。
   * 消防車搭乗時の特殊アクションによる消火・群衆排除を実現するため。
   * @param v 放水を行う消防車エンティティ
   * @param dt 経過時間（秒）
   */
  fireWaterCannon(v: VehicleActor, dt: number): void {
    const range = 14;
    const coneHalfAngle = 0.4;
    const deckZ = deckLevelOf(this.world, v);
    this.world.recentWaterJets.push({ x: v.x, y: v.y, angle: v.angle, rangeMeters: range, deckZ });
    const dirX = Math.cos(v.angle);
    const dirY = Math.sin(v.angle);

    for (const ped of this.world.npcManager.pedestrians) {
      if (!ped.alive || isOtherLevel(v.z, ped.z)) continue;
      if (this.isPointInCone(v.x, v.y, v.angle, ped.x, ped.y, range, coneHalfAngle, 0.5)) {
        ped.onFire = false;
        ped.fireTimer = 0;
        ped.x += dirX * 12 * dt;
        ped.y += dirY * 12 * dt;
      }
    }

    this.extinguishVehiclesInCone(v, range, coneHalfAngle);

    for (let i = this.world.fireZones.length - 1; i >= 0; i--) {
      const fz = this.world.fireZones[i];
      const inCone = this.isPointInCone(v.x, v.y, v.angle, fz.x, fz.y, range, coneHalfAngle);
      if (inCone && reachesLevel(this.world, fz, fz.deckZ, v)) {
        this.world.fireZones.splice(i, 1);
      }
    }
  }

  /**
   * 反社勢支援召喚処理。
   * オーナープレイヤーの周囲に最大4体までの護衛ガードNPCを配置する。
   * 反社勢支援パワーアップ取得時の味方NPC召喚を処理するため。
   * @param ownerId 召喚主プレイヤーID
   */
  summonHansya(ownerId: string): void {
    const owner = this.world.players.get(ownerId);
    if (!owner?.alive) return;
    const current = this.world.guards.filter((g) => g.ownerId === ownerId);
    const needed = 4 - current.length;
    for (let i = 0; i < needed; i++) {
      const a = (i / 4) * Math.PI * 2;
      this.world.guards.push({
        id: this.world.allocateEntityId('grd'),
        ownerId,
        x: owner.x + Math.cos(a) * 1.8,
        y: owner.y + Math.sin(a) * 1.8,
        hp: 60,
        fireCooldown: 0,
      });
    }
  }

  /**
   * ガードの最寄り敵対プレイヤー探索。
   * ガードのオーナー以外の、同じ段にいる生存プレイヤーから射程18m以内の最短対象を返す。
   * updateGuards のネストループを解消して認知的複雑度を抑えるため切り出している。
   * @param g 対象ガードエンティティ
   * @param g.ownerId ガードのオーナープレイヤーID
   * @param g.x ガードのX座標
   * @param g.y ガードのY座標
   * @param z ガードのいる高さ
   * @returns 最寄りの敵対プレイヤー（射程内に不在の場合は null）
   */
  private findNearestGuardTarget(g: { ownerId: string; x: number; y: number }, z: number): PlayerEntity | null {
    let target: PlayerEntity | null = null;
    let bestDist = 18;
    for (const other of this.world.players.values()) {
      if (other.id === g.ownerId || !other.alive || isOtherLevel(z, other.z)) continue;
      const d = Math.hypot(other.x - g.x, other.y - g.y);
      if (d < bestDist) {
        bestDist = d;
        target = other;
      }
    }
    return target;
  }

  /**
   * 単一ガードの1ティック更新。
   * オーナー追従移動・車両押し出し・最寄り敵対プレイヤーへの射撃を行う。
   * updateGuards の認知的複雑度を10以下に抑えるため分離している。
   * @param g 対象ガードエンティティ
   * @param owner ガードのオーナープレイヤー
   * @param dt 経過時間（秒）
   */
  private stepSingleGuard(g: GuardEntity, owner: PlayerEntity, dt: number): void {
    if (g.fireCooldown > 0) g.fireCooldown = Math.max(0, g.fireCooldown - dt);

    const dxO = owner.x - g.x;
    const dyO = owner.y - g.y;
    const distO = Math.hypot(dxO, dyO);
    if (distO > 3.5) {
      g.x += (dxO / distO) * 5.0 * dt;
      g.y += (dyO / distO) * 5.0 * dt;
    }
    // 護衛は高さを持たないので、付き従う持ち主の段にいるとみなす
    const z = this.world.getGroundElevationAt(g.x, g.y, owner.z);
    this.world.resolveActorVehicleBlocking(g, 0.4, z);

    if (g.fireCooldown > 0) return;
    const target = this.findNearestGuardTarget(g, z);
    if (!target) return;

    g.fireCooldown = 0.45;
    const a = Math.atan2(target.y - g.y, target.x - g.x);
    this.world.projectiles.push({
      id: this.world.allocateEntityId('prj'),
      ownerId: g.ownerId,
      weaponId: 'pistol',
      x: g.x + Math.cos(a) * 0.6,
      y: g.y + Math.sin(a) * 0.6,
      vx: Math.cos(a) * 42,
      vy: Math.sin(a) * 42,
      ttl: 0.6,
      damage: 20,
      explosionRadius: 0,
      deckZ: deckLevelOf(this.world, { x: g.x, y: g.y, z }),
    });
  }

  /**
   * 全ガードNPC更新。
   * HP切れまたはオーナー死亡のガードを削除し、生存ガードの追従・射撃を更新する。
   * 召喚された護衛ガードのライフサイクルとAIを一括管理するため。
   * @param dt 経過時間（秒）
   */
  updateGuards(dt: number): void {
    for (let i = this.world.guards.length - 1; i >= 0; i--) {
      const g = this.world.guards[i];
      const owner = this.world.players.get(g.ownerId);
      if (g.hp <= 0 || !owner || !owner.alive) {
        this.world.guards.splice(i, 1);
        continue;
      }
      this.stepSingleGuard(g, owner, dt);
    }
  }

  /**
   * 設置型ハザードに触れた、同じ段にいる車両を探す。
   * @param h ハザードエンティティ
   * @param deckZ 設置した段の床版の高さ [m]（街なら無し）
   * @returns 触れた車両（無ければ undefined）
   */
  private findVehicleOnHazard(h: HazardEntity, deckZ: number | undefined): VehicleActor | undefined {
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || Math.hypot(v.x - h.x, v.y - h.y) >= 2.0) continue;
      if (reachesLevel(this.world, h, deckZ, v)) return v;
    }
    return undefined;
  }

  /**
   * 設置型ハザードの車両接触判定・発動。
   * オイルスリックのスピン誘発または地雷の起爆処理を行う。
   * updateHazards の二重ループを分離して複雑度を下げるため切り出している。
   * @param h ハザードエンティティ
   * @returns 車両と接触して消費された場合は true
   */
  private tryTriggerHazardOnVehicle(h: HazardEntity): boolean {
    const deckZ = h.z === undefined ? undefined : deckLevelOf(this.world, { x: h.x, y: h.y, z: h.z });
    const v = this.findVehicleOnHazard(h, deckZ);
    if (!v) return false;
    if (h.kind === 'mine') {
      const cause = KillCause.WEAPON;
      this.fireSystem.triggerExplosion(h.x, h.y, 5.5, 110, h.ownerId, cause, 'EXPLODE_SMALL', 'mine', deckZ);
    } else if (v.throttleActive) {
      // アクセルを離して惰性通過していればスピン回避 (vehicle_physics.md 4.3節)
      v.angle += 0.45;
    }
    return true;
  }

  /**
   * 全設置型ハザード更新。
   * オイルスリックや地雷の寿命・起爆準備タイマーを更新し、車両接触時の発動と削除を行う。
   * 車両設置武装ハザードのライフサイクルを管理するため。
   * @param dt 経過時間（秒）
   */
  updateHazards(dt: number): void {
    for (let i = this.world.hazards.length - 1; i >= 0; i--) {
      const h = this.world.hazards[i];
      h.ttl -= dt;
      if (h.armTimer > 0) h.armTimer = Math.max(0, h.armTimer - dt);
      if (h.ttl <= 0) {
        this.world.hazards.splice(i, 1);
        continue;
      }
      if (h.armTimer > 0) continue;

      if (this.tryTriggerHazardOnVehicle(h)) {
        this.world.hazards.splice(i, 1);
      }
    }
  }

  /**
   * パワーアップアイテム効果適用。
   * 無敵・透明・帯電・倍ダメージ・高速リロード・反社勢支援の各効果をプレイヤーへ付与する。
   * updatePickups のパワーアップ分岐をマップ化し認知的複雑度を下げるため切り出している。
   * @param p 取得したプレイヤー
   * @param powerupType パワーアップ種別
   */
  private applyPowerupPickup(p: PlayerEntity, powerupType?: string): void {
    const handlers: Record<string, { text: string; apply: () => void }> = {
      invuln: {
        text: 'Invulnerability',
        /** 無敵タイマーを付与する。 */
        apply: () => {
          p.invulnTimer = 15;
        },
      },
      invis: {
        text: 'Invisibility',
        /** 透明タイマーを付与する。 */
        apply: () => {
          p.invisTimer = 20;
        },
      },
      electro: {
        text: 'ElectroFingers',
        /** 帯電タイマーを付与する。 */
        apply: () => {
          p.electroTimer = 15;
        },
      },
      double_damage: {
        text: 'Double Damage',
        /** ダメージ2倍タイマーを付与する。 */
        apply: () => {
          p.doubleDamageTimer = 15;
        },
      },
      fast_reload: {
        text: 'Fast Reload',
        /** 高速リロードタイマーを付与する。 */
        apply: () => {
          p.fastReloadTimer = 15;
        },
      },
      hansya: {
        text: 'Hansya Support',
        /** 反社勢支援を召喚する。 */
        apply: () => {
          this.summonHansya(p.id);
        },
      },
    };
    const entry = powerupType ? handlers[powerupType] : undefined;
    if (!entry) return;
    entry.apply();
    this.world.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: entry.text });
  }

  /**
   * 車両武装ピックアップ適用。
   * 乗車中車両へマシンガンまたは特殊武装を装着し、通知を発行する。
   * applyPickupEffect のネストと認知的複雑度を10以下に抑えるため分離している。
   * @param pk 対象ピックアップエンティティ
   * @param p 取得したプレイヤー
   */
  private applyVehicleWeaponPickup(pk: PickupEntity, p: PlayerEntity): void {
    if (!pk.vehicleWeapon || !p.vehicleId) return;
    const v = this.world.vehicles.get(p.vehicleId);
    if (!v) return;
    v.vehicleWeapon = pk.vehicleWeapon;
    v.vehicleWeaponAmmo = pk.vehicleWeapon === 'machine_gun' ? 50 : 10;
    pk.respawnTimer = 25;
    const noticeText = pk.vehicleWeapon === 'machine_gun' ? 'Vehicle Machine Guns' : pk.vehicleWeapon;
    this.world.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: noticeText });
  }

  /**
   * ピックアップ効果適用。
   * 回復・アーマー・賄賂・パワーアップ・車両武装・武器の各ピックアップをプレイヤーへ反映する。
   * updatePickups の長大な条件分岐を分離して複雑度を抑制するため切り出している。
   * @param pk 対象ピックアップエンティティ
   * @param p 取得したプレイヤー
   */
  private applyPickupEffect(pk: PickupEntity, p: PlayerEntity): void {
    const simpleHandlers: Partial<Record<string, { respawn: number; text: string; apply: () => void }>> = {
      health: {
        respawn: 25,
        text: 'Health',
        /** プレイヤーHPを最大値まで回復する。 */
        apply: () => {
          p.hp = PLAYER_CONFIG.maxHp;
        },
      },
      armor: {
        respawn: 25,
        text: 'Armor',
        /** プレイヤーアーマーを最大値まで付与する。 */
        apply: () => {
          p.armor = PLAYER_CONFIG.maxArmor;
        },
      },
      bribe: {
        respawn: 45,
        text: 'Police Bribe',
        /** プレイヤーの手配度を解除する。 */
        apply: () => {
          this.damageResolver.clearWantedLevel(p.id);
        },
      },
    };
    const simple = simpleHandlers[pk.kind];
    if (simple) {
      simple.apply();
      pk.respawnTimer = simple.respawn;
      this.world.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: simple.text });
      return;
    }

    if (pk.kind === 'powerup') {
      this.applyPowerupPickup(p, pk.powerupType);
      pk.respawnTimer = 45;
    } else if (pk.kind === 'vehicle_weapon') {
      this.applyVehicleWeaponPickup(pk, p);
    } else if (pk.kind === 'weapon' && pk.weaponId) {
      this.giveWeapon(p, pk.weaponId);
      pk.respawnTimer = 25;
      this.world.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: WEAPONS[pk.weaponId].name });
    }
  }

  /**
   * 単一ピックアップの取得判定。
   * 取得可能な距離にいる生存プレイヤーがいれば効果を適用し取得イベントを記録する。
   * updatePickups の認知的複雑度を10以下に抑えるため分離している。
   * @param pk 対象ピックアップエンティティ
   */
  private tryCollectPickup(pk: PickupEntity): void {
    for (const p of this.world.players.values()) {
      if (!p.alive || vectorLength(p.x - pk.x, p.y - pk.y) >= 1.8) continue;
      this.applyPickupEffect(pk, p);
      if (pk.respawnTimer > 0) {
        this.world.recentPickups.push({ playerId: p.id, x: p.x, y: p.y });
      }
      return;
    }
  }

  /**
   * 全ピックアップ更新。
   * リスポーンタイマーの減算と出現中ピックアップのプレイヤー取得判定を行う。
   * マップ上の回復・武器・パワーアップの回転を毎フレーム維持するため。
   * @param dt 経過時間（秒）
   */
  updatePickups(dt: number): void {
    for (const pk of this.world.pickups) {
      if (pk.respawnTimer > 0) {
        pk.respawnTimer = Math.max(0, pk.respawnTimer - dt);
        continue;
      }
      this.tryCollectPickup(pk);
    }
  }

  /**
   * 武器付与・弾薬補充処理。
   * 指定武器を既に所持していれば弾薬を上限まで補充し、未所持なら新規スロットとして追加・装備する。
   * 武器ピックアップ時のインベントリ更新を一貫させるため。
   * @param p 対象プレイヤー
   * @param weaponId 付与する武器ID
   */
  private giveWeapon(p: PlayerEntity, weaponId: WeaponId): void {
    const spec = WEAPONS[weaponId];
    const existing = p.weapons.find((w) => w.id === weaponId);
    if (existing) {
      existing.ammo = Math.min(spec.maxAmmo, existing.ammo + spec.pickupAmmo);
    } else {
      p.weapons.push({ id: weaponId, ammo: spec.pickupAmmo });
      p.activeWeaponIndex = p.weapons.length - 1;
    }
  }
}
