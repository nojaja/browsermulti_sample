import { type CharacterActor, PlayerActor } from '../CharacterActor';
import {
  EXPLOSION_SPECS,
  type ExplosionClass,
  PLAYER_CONFIG,
  VEHICLES,
  WANTED_LEVELS,
  WEAPONS,
  type WeaponId,
} from '../constants';
import { KillCause } from '../rules/GameRules';
import { formatKillMessage } from '../rules/KillMessageFormatter';
import type {
  ExplosionEvent,
  FireZone,
  NpcPedestrian,
  PlayerEntity,
  VehicleActor,
  IWorldState as WorldState,
} from '../WorldTypes';
import { computeVehicleObbContact } from './VehiclePhysicsSystem';

type ProjectileEntity = WorldState['projectiles'][number];

export const PLAYER_CORPSE_DURATION_SEC = 20.0;

/** 爆発・小爆発の「ほぼ中心」とみなす最大半径 [m] */
const EXPLOSION_CORE_RADIUS_MAX = 1.5;
/** 爆発半径に対する中心即死圏の比率 */
const EXPLOSION_CORE_RADIUS_RATIO = 0.3;
/** 爆心直撃時に真上へ吹っ飛ばす鉛直初速 [m/s]（重力 18.0 m/s² で最高高度約 18.1m / 滞空約 2.83s） */
const EXPLOSION_CORE_LAUNCH_VZ = 25.5;
/** 弾丸の武器種別ごとの初速 [m/s] */
const BULLET_SPEED_BY_WEAPON: Partial<Record<WeaponId, number>> = {
  rocket: 28,
  flamethrower: 16,
};

/**
 * 爆発半径から中心即死・真上吹っ飛び判定半径を算出する。
 * @param radius 爆発半径 [m]
 * @returns 爆心直撃とみなす距離しきい値 [m]
 */
function computeExplosionCoreRadius(radius: number): number {
  return Math.min(EXPLOSION_CORE_RADIUS_MAX, radius * EXPLOSION_CORE_RADIUS_RATIO);
}

/**
 * 爆心直撃したアクターを真上へ吹っ飛ばす。
 * @param actor 対象キャラクターアクター
 */
function launchActorFromExplosionCore(actor: CharacterActor): void {
  actor.vx = 0;
  actor.vy = 0;
  actor.vz = Math.max(actor.vz, EXPLOSION_CORE_LAUNCH_VZ);
}

/**
 * 銃器・近接・特殊武器・投擲・弾丸・火災・爆発・ダメージ/キル・ピックアップ・ガードを担当する戦闘システム。
 */
export class CombatSystem {
  /**
   * 戦闘システムの初期化。
   * ワールド状態への参照を保持して攻撃・弾丸・爆発・ダメージ処理を統括する。
   * 戦闘関連ロジックをワールド状態本体から分離するため。
   * @param world ワールド状態インターフェース
   */
  constructor(private readonly world: WorldState) {}

  /**
   * アクター跳躍中判定。
   * 指定座標の地面高度より高い位置にいるか、上向き垂直速度を持つ場合に跳躍中とみなす。
   * ジャンプ中のプレイヤーに対する地上弾・爆発の回避判定に利用するため。
   * @param x 対象X座標
   * @param y 対象Y座標
   * @param z 対象Z高度
   * @param vz 垂直方向速度
   * @returns 跳躍中である場合は true
   */
  private isActorJumping(x: number, y: number, z: number, vz: number): boolean {
    const groundZ = this.world.getGroundElevationAt(x, y);
    return z > groundZ + 0.05 || vz > 0;
  }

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
      if (other.id === shooter.id || !other.alive) continue;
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
        Math.hypot(other.x - p.x, other.y - p.y) <= range;
      if (!canHit) continue;

      this.damagePlayer(other.id, damage, p.id, KillCause.WEAPON, 'fist');
      if (other.alive && other.stunTimer <= 0 && other.stunCooldown <= 0) {
        other.stunTimer = 3.0;
      }
      const { dirX, dirY } = this.computeUnitDirection(p.x, p.y, other.x, other.y, p.angle);
      this.recordMeleeHit(p.id, other.x, other.y, dirX, dirY, true, !other.alive, Boolean(other.isCharred));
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

      this.world.npcManager.damagePedestrian(ped, damage, p.id);
      const { dirX, dirY } = this.computeUnitDirection(p.x, p.y, ped.x, ped.y, p.angle);
      this.recordMeleeHit(p.id, ped.x, ped.y, dirX, dirY, true, !ped.alive, Boolean(ped.isCharred));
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
    this.world.projectiles.push({
      id: this.world.allocateEntityId('prj'),
      ownerId: p.id,
      weaponId: spec.id,
      x: p.x + Math.cos(baseAngle) * 0.6,
      y: p.y + Math.sin(baseAngle) * 0.6,
      z: 0.6,
      vx: Math.cos(baseAngle) * throwSpeed + p.vx * 0.65,
      vy: Math.sin(baseAngle) * throwSpeed + p.vy * 0.65,
      vz: 4.2 + chargeSec * 3.0,
      ttl: spec.id === 'grenade' ? 2.2 : 3.0,
      damage: p.doubleDamageTimer > 0 ? spec.damage * 2 : spec.damage,
      explosionRadius: spec.explosionRadius,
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
      this.addCrimeScore(p.id, 15);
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
      if (!ped.alive || count >= maxTargets) continue;
      if (this.isPointInCone(shooter.x, shooter.y, aimAngle, ped.x, ped.y, range, maxAngle)) {
        count++;
        this.applyElectroShockToCharacter(shooter, ped, 0.6, dt, () => {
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
      if (this.isPointInCone(shooter.x, shooter.y, aimAngle, other.x, other.y, range, maxAngle)) {
        count++;
        this.applyElectroShockToCharacter(shooter, other, other.z + 0.6, dt, () => {
          this.damagePlayer(other.id, 999, shooter.id, KillCause.WEAPON, 'electro_gun');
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
      if (v.exploded || connected >= maxTargets) continue;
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
      if (other.exploded || other.id === v.id) continue;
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
    this.world.recentWaterJets.push({ x: v.x, y: v.y, angle: v.angle, rangeMeters: range });
    const dirX = Math.cos(v.angle);
    const dirY = Math.sin(v.angle);

    for (const ped of this.world.npcManager.pedestrians) {
      if (!ped.alive) continue;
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
      if (this.isPointInCone(v.x, v.y, v.angle, fz.x, fz.y, range, coneHalfAngle)) {
        this.world.fireZones.splice(i, 1);
      }
    }
  }

  /**
   * 投擲物のZ軸物理およびバウンド処理。
   * 重力落下と地面接触時のバウンド減衰を処理し、火炎瓶の即座着火を判定する。
   * updateProjectiles の投擲物分岐を分離して複雑度を抑えるため切り出している。
   * @param prj 対象プロジェクタイル
   * @param dt 経過時間（秒）
   * @returns 火炎瓶が地面着火して即削除すべき場合は true
   */
  private stepThrowablePhysics(prj: ProjectileEntity, dt: number): boolean {
    if (!prj.isThrowable) return false;

    const z = (prj.z ?? 0.5) + (prj.vz ?? 0) * dt;
    const vz = (prj.vz ?? 0) - 16.0 * dt;
    if (z <= 0) {
      prj.z = 0;
      if (prj.weaponId === 'molotov') {
        this.detonateMolotov(prj.x, prj.y, prj.ownerId);
        return true;
      }
      prj.vz = Math.abs(vz) * 0.45;
      prj.vx *= 0.72;
      prj.vy *= 0.72;
    } else {
      prj.z = z;
      prj.vz = vz;
    }

    if (prj.fuseTimer !== undefined) {
      prj.fuseTimer -= dt;
    }
    return false;
  }

  /**
   * プロジェクタイルの壁衝突処理。
   * 手榴弾の場合は壁面反射を行い、それ以外の弾丸は火花を発生させて着弾扱いにする。
   * updateProjectiles の壁衝突分岐を分離して可読性を保つため切り出している。
   * @param prj 対象プロジェクタイル
   * @param prevX 移動前X座標
   * @param prevY 移動前Y座標
   * @returns 着弾して消滅する場合は true
   */
  private handleProjectileWallHit(prj: ProjectileEntity, prevX: number, prevY: number): boolean {
    if (prj.weaponId === 'grenade') {
      if (this.world.isPointBlocked(prj.x, prevY, 0.15)) prj.vx = -prj.vx * 0.65;
      if (this.world.isPointBlocked(prevX, prj.y, 0.15)) prj.vy = -prj.vy * 0.65;
      prj.x = prevX;
      prj.y = prevY;
      return false;
    }

    this.world.recentSparks.push({
      x: prj.x,
      y: prj.y,
      vx: -prj.vx * 0.2,
      vy: -prj.vy * 0.2,
      kind: 'bullet_spark',
    });
    return true;
  }

  /**
   * 弾丸ヒット時の流血スパーク記録。
   * 弾速ベクトルから流血方向を算出し、致死・焦げ状態と合わせてエフェクト配列へ追加する。
   * プレイヤー・歩行者への命中処理で共通利用し重複を防ぐため切り出している。
   * @param prj 命中したプロジェクタイル
   * @param targetX 被弾者X座標
   * @param targetY 被弾者Y座標
   * @param isFatal 致死ダメージとなったか
   * @param isCharred 焦げ状態か
   */
  private pushProjectileBloodSpark(
    prj: ProjectileEntity,
    targetX: number,
    targetY: number,
    isFatal: boolean,
    isCharred: boolean,
  ): void {
    const spd = Math.hypot(prj.vx, prj.vy) || 1;
    this.world.recentBloodSparks.push({
      x: targetX,
      y: targetY,
      dirX: prj.vx / spd,
      dirY: prj.vy / spd,
      isFatal,
      isCharred,
    });
  }

  /**
   * プロジェクタイルの対プレイヤー・対歩行者命中判定。
   * 非投擲弾丸について徒歩プレイヤーおよび歩行者との距離判定を行い、着火・ダメージを適用する。
   * updateProjectiles のアクター命中ループを分離するため切り出している。
   * @param prj 対象プロジェクタイル
   * @returns いずれかのアクターに命中した場合は true
   */
  /**
   * 点と線分の最短距離および線分上の最近接点を算出する。
   * 高速プロジェクタイルの対プレイヤー・対歩行者スウィープ命中判定ですり抜けを防ぐため。
   * @param px 判定点のX座標
   * @param py 判定点のY座標
   * @param ax 線分始点のX座標
   * @param ay 線分始点のY座標
   * @param bx 線分終点のX座標
   * @param by 線分終点のY座標
   * @returns 最短距離と最近接点座標
   */
  private closestPointOnSegment(
    px: number,
    py: number,
    ax: number,
    ay: number,
    bx: number,
    by: number,
  ): { x: number; y: number; dist: number } {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    const t = lenSq > 1e-8 ? Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq)) : 0;
    const cx = ax + abx * t;
    const cy = ay + aby * t;
    return { x: cx, y: cy, dist: Math.hypot(px - cx, py - cy) };
  }

  /**
   * プロジェクタイルの対プレイヤー命中判定。
   * 移動線分上の最近接距離から徒歩プレイヤーとの接触を判定し、着火・ダメージを適用する。
   * tryHitProjectileCharacters の認知的複雑度を10以下に抑えるため分離している。
   * @param prj 対象プロジェクタイル
   * @param prevX 移動前X座標
   * @param prevY 移動前Y座標
   * @returns いずれかのプレイヤーに命中した場合は true
   */
  private tryHitProjectilePlayers(prj: ProjectileEntity, prevX: number, prevY: number): boolean {
    for (const p of this.world.players.values()) {
      const isTarget = p.alive && p.id !== prj.ownerId && p.vehicleId === null;
      if (!isTarget || this.isActorJumping(p.x, p.y, p.z, p.vz)) continue;
      const hit = this.closestPointOnSegment(p.x, p.y, prevX, prevY, prj.x, prj.y);
      if (hit.dist >= 1.0) continue;

      prj.x = hit.x;
      prj.y = hit.y;
      if (prj.weaponId === 'flamethrower') {
        p.onFire = true;
        p.fireTimer = 5.0;
      }
      if (prj.explosionRadius === 0) {
        this.damagePlayer(p.id, prj.damage, prj.ownerId, prj.killCause ?? KillCause.WEAPON, prj.weaponId);
        this.pushProjectileBloodSpark(prj, p.x, p.y, !p.alive, Boolean(p.isCharred));
      }
      return true;
    }
    return false;
  }

  /**
   * 歩行者がプロジェクタイルの命中対象かどうかを判定し、命中時は着弾座標を返す。
   * @param ped 対象歩行者
   * @param prj 対象プロジェクタイル
   * @param prevX 移動前X座標
   * @param prevY 移動前Y座標
   * @returns 命中座標（非命中の場合は null）
   */
  private findPedestrianProjectileHit(
    ped: NpcPedestrian,
    prj: ProjectileEntity,
    prevX: number,
    prevY: number,
  ): { x: number; y: number } | null {
    if (!ped.alive || ped.id === prj.ownerId) return null;
    if (ped.downed && prj.explosionRadius <= 0) return null;
    const pedGroundZ = this.world.getGroundElevationAt(ped.x, ped.y);
    const inAir = this.isActorJumping(ped.x, ped.y, ped.z ?? pedGroundZ, ped.vz ?? 0);
    if (inAir) return null;
    const hit = this.closestPointOnSegment(ped.x, ped.y, prevX, prevY, prj.x, prj.y);
    return hit.dist < 0.9 ? { x: hit.x, y: hit.y } : null;
  }

  /**
   * プロジェクタイルの対歩行者命中判定。
   * 歩行者との線分距離判定を行い、火炎着火およびダメージを適用する。
   * tryHitProjectileCharacters の認知的複雑度を10以下に抑えるため分離している。
   * @param prj 対象プロジェクタイル
   * @param prevX 移動前X座標
   * @param prevY 移動前Y座標
   * @returns いずれかの歩行者に命中した場合は true
   */
  private tryHitProjectilePedestrians(prj: ProjectileEntity, prevX: number, prevY: number): boolean {
    for (const ped of this.world.npcManager.pedestrians) {
      const hitPos = this.findPedestrianProjectileHit(ped, prj, prevX, prevY);
      if (!hitPos) continue;

      prj.x = hitPos.x;
      prj.y = hitPos.y;
      if (prj.weaponId === 'flamethrower') {
        ped.onFire = true;
        ped.fireTimer = 5.0;
      }
      if (prj.explosionRadius === 0) {
        this.world.npcManager.damagePedestrian(ped, prj.damage, prj.ownerId);
        this.pushProjectileBloodSpark(prj, ped.x, ped.y, !ped.alive, Boolean(ped.isCharred));
      }
      return true;
    }
    return false;
  }

  /**
   * プロジェクタイル対キャラクター命中判定。
   * プレイヤーおよび歩行者に対する弾丸の線分スウィープ命中判定を順に実行する。
   * 対人判定の2段階チェックを1メソッドにまとめるため。
   * @param prj 判定対象プロジェクタイル
   * @param prevX 移動前X座標
   * @param prevY 移動前Y座標
   * @returns いずれかのキャラクターに命中した場合は true
   */
  private tryHitProjectileCharacters(prj: ProjectileEntity, prevX: number, prevY: number): boolean {
    return this.tryHitProjectilePlayers(prj, prevX, prevY) || this.tryHitProjectilePedestrians(prj, prevX, prevY);
  }

  /**
   * プロジェクタイルの対車両スウィープ命中判定。
   * 前ティック座標から現在座標までの線分を補間し、車両OBBとの接触・象限ダメージを処理する。
   * updateProjectiles の車両スウィープループを分離して複雑度を低減するため切り出している。
   * @param prj 対象プロジェクタイル
   * @param prevX 移動前X座標
   * @param prevY 移動前Y座標
   * @returns いずれかの車両に命中した場合は true
   */
  private tryHitProjectileVehicles(prj: ProjectileEntity, prevX: number, prevY: number): boolean {
    const segDx = prj.x - prevX;
    const segDy = prj.y - prevY;
    const steps = Math.max(1, Math.ceil(Math.hypot(segDx, segDy) / 0.4));

    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const sx = prevX + segDx * t;
      const sy = prevY + segDy * t;
      const hitVehicle = this.findVehicleAtSegmentPoint(prj, sx, sy);
      if (hitVehicle) {
        return true;
      }
    }
    return false;
  }

  /**
   * 車両命中時のエフェクト・部位ダメージ適用。
   * 弾丸ヒット座標の火花発生と車両の着火・象限ダメージ・HP減算を実行する。
   * findVehicleAtSegmentPoint の認知的複雑度を10以下に抑えるため分離している。
   * @param prj 命中したプロジェクタイル
   * @param v 命中した車両
   * @param sx 命中X座標
   * @param sy 命中Y座標
   */
  private applyProjectileHitToVehicle(prj: ProjectileEntity, v: VehicleActor, sx: number, sy: number): void {
    prj.x = sx;
    prj.y = sy;
    this.world.recentSparks.push({
      x: sx,
      y: sy,
      vx: -prj.vx * 0.2,
      vy: -prj.vy * 0.2,
      kind: 'bullet_spark',
    });
    if (v.exploded) return;

    if (prj.weaponId === 'flamethrower') {
      v.onFire = true;
    }
    this.world.vehiclePhysics.applyVehicleQuadrantDamage(v, sx, sy);
    v.hp -= prj.damage;
    if (prj.ownerId) {
      v.lastDamageBy = prj.ownerId;
      this.reportLawEnforcementVehicleAttack(v, prj.ownerId);
    }
  }

  /**
   * 単一補間点における車両ヒット解決。
   * 指定座標で接触する非列車車両を探索し、火花・部位ダメージ・HP減算を適用する。
   * tryHitProjectileVehicles の三重ループを解消するため切り出している。
   * @param prj 対象プロジェクタイル
   * @param sx 補間点X座標
   * @param sy 補間点Y座標
   * @returns 車両に命中した場合は true
   */
  private findVehicleAtSegmentPoint(prj: ProjectileEntity, sx: number, sy: number): boolean {
    for (const v of this.world.vehicles.values()) {
      if (v.category === 'train' || v.driverId === prj.ownerId) continue;
      if (!computeVehicleObbContact(sx, sy, 0.12, v).hit) continue;
      this.applyProjectileHitToVehicle(prj, v, sx, sy);
      return true;
    }
    return false;
  }

  /**
   * プロジェクタイル消滅時効果発動。
   * 火炎瓶炸裂、ロケット/火炎放射の火災ゾーン生成、爆発イベント発生を実行する。
   * updateProjectiles の終端処理を分離して可読性を高めるため切り出している。
   * @param prj 消滅するプロジェクタイル
   * @param hitWall 壁衝突による消滅かどうか
   */
  private triggerProjectileEndEffects(prj: ProjectileEntity, hitWall: boolean): void {
    if (prj.weaponId === 'molotov') {
      this.detonateMolotov(prj.x, prj.y, prj.ownerId);
    } else if (hitWall && prj.weaponId === 'rocket') {
      this.spawnFireZone(prj.x, prj.y, 1.8, 4.0, prj.ownerId, true);
    } else if (prj.weaponId === 'flamethrower') {
      this.spawnFireZone(prj.x, prj.y, 1.2, 2.5, prj.ownerId, false);
    }

    if (prj.explosionRadius > 0 && prj.weaponId !== 'molotov') {
      const groundZ = this.world.getGroundElevationAt(prj.x, prj.y);
      this.triggerExplosionEvent(
        prj.x,
        prj.y,
        'EXPLODE_NORMAL',
        prj.damage,
        prj.ownerId,
        KillCause.WEAPON,
        groundZ,
        prj.explosionRadius,
        prj.weaponId,
      );
    }
  }

  /**
   * プロジェクタイルの線分補間による壁衝突判定。
   * 高速弾丸・ロケット弾が薄い壁や角をすり抜けないよう前ティック座標から補間チェックする。
   * @param prj 対象プロジェクタイル
   * @param prevX 移動前X座標
   * @param prevY 移動前Y座標
   * @returns 壁に衝突し着弾消滅すべき場合は 'hit'、跳ね返りは 'bounce'、非接触は 'none'
   */
  private resolveProjectileWallSweep(prj: ProjectileEntity, prevX: number, prevY: number): 'none' | 'bounce' | 'hit' {
    const segDx = prj.x - prevX;
    const segDy = prj.y - prevY;
    const steps = Math.max(1, Math.ceil(Math.hypot(segDx, segDy) / 0.35));
    const prevZ = this.world.getGroundElevationAt(prevX, prevY);
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const sx = prevX + segDx * t;
      const sy = prevY + segDy * t;
      if (this.world.isPointBlocked(sx, sy, 0.15, prevZ)) {
        prj.x = sx;
        prj.y = sy;
        return this.handleProjectileWallHit(prj, prevX, prevY) ? 'hit' : 'bounce';
      }
    }
    return 'none';
  }

  /**
   * プロジェクタイルの衝突判定解決。
   * 壁衝突または非投擲弾のアクター/車両命中を判定し、着弾時は終端効果を発動する。
   * stepSingleProjectile の認知的複雑度を10以下に抑えるため分離している。
   * @param prj 対象プロジェクタイル
   * @param prevX 移動前X座標
   * @param prevY 移動前Y座標
   * @returns 着弾して消滅する場合は true
   */
  private resolveProjectileStepCollision(prj: ProjectileEntity, prevX: number, prevY: number): boolean {
    const wallResult = this.resolveProjectileWallSweep(prj, prevX, prevY);
    if (wallResult === 'bounce') return false;
    if (wallResult === 'hit') {
      this.triggerProjectileEndEffects(prj, true);
      return true;
    }
    if (!prj.isThrowable) {
      const hitEntity =
        this.tryHitProjectileCharacters(prj, prevX, prevY) || this.tryHitProjectileVehicles(prj, prevX, prevY);
      if (hitEntity) {
        this.triggerProjectileEndEffects(prj, false);
        return true;
      }
    }
    return false;
  }

  /**
   * 単一プロジェクタイルの1ティック更新。
   * 座標更新・投擲物理・壁/アクター/車両衝突・寿命判定を行い、削除すべき場合 true を返す。
   * updateProjectiles の認知的複雑度を10以下に抑えるため分離している。
   * @param prj 対象プロジェクタイル
   * @param dt 経過時間（秒）
   * @returns プロジェクタイルを配列から削除すべき場合は true
   */
  private stepSingleProjectile(prj: ProjectileEntity, dt: number): boolean {
    const prevX = prj.x;
    const prevY = prj.y;
    prj.x += prj.vx * dt;
    prj.y += prj.vy * dt;
    prj.ttl -= dt;

    const hitOrThrownDone =
      this.stepThrowablePhysics(prj, dt) || this.resolveProjectileStepCollision(prj, prevX, prevY);
    if (hitOrThrownDone) {
      return true;
    }

    const remainingTime = prj.fuseTimer ?? prj.ttl;
    if (remainingTime <= 0) {
      this.triggerProjectileEndEffects(prj, false);
      return true;
    }
    return false;
  }

  /**
   * 全プロジェクタイル更新。
   * ワールド内の全弾丸・投擲物を1ティック分進め、着弾または寿命切れの要素を削除する。
   * 毎フレームの飛翔体シミュレーションを統括するため。
   * @param dt 経過時間（秒）
   */
  updateProjectiles(dt: number): void {
    for (let i = this.world.projectiles.length - 1; i >= 0; i--) {
      if (this.stepSingleProjectile(this.world.projectiles[i], dt)) {
        this.world.projectiles.splice(i, 1);
      }
    }
  }

  /**
   * 火炎瓶炸裂処理。
   * 着弾地点に炎ゾーンを生成し、範囲内の車両および生存アクターへ着火する。
   * 火炎瓶の面制圧・延焼効果を発生させるため。
   * @param x 炸裂X座標
   * @param y 炸裂Y座標
   * @param ownerId 投擲者プレイヤーID
   */
  /**
   * 火炎瓶炸裂範囲内のアクター（歩行者・徒歩プレイヤー）へ延焼を適用する。
   * @param x 炸裂X座標
   * @param y 炸裂Y座標
   * @param radiusSq 延焼半径の2乗
   */
  private igniteMolotovActors(x: number, y: number, radiusSq: number): void {
    for (const ped of this.world.npcManager.pedestrians) {
      if (!ped.alive) continue;
      const dx = ped.x - x;
      const dy = ped.y - y;
      if (dx * dx + dy * dy <= radiusSq) {
        ped.onFire = true;
        ped.fireTimer = 5.0;
      }
    }
    for (const p of this.world.players.values()) {
      if (!p.alive || p.vehicleId !== null) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      if (dx * dx + dy * dy <= radiusSq) {
        p.onFire = true;
        p.fireTimer = 5.0;
      }
    }
  }

  /**
   * 火炎瓶の炸裂処理。
   * 炎ゾーンを生成し、範囲内の車両および徒歩アクターへ延焼を適用する。
   * 投擲物爆発処理から火炎瓶固有の延焼ロジックを分離するため。
   * @param x 炸裂X座標
   * @param y 炸裂Y座標
   * @param ownerId 投擲者プレイヤーID
   */
  private detonateMolotov(x: number, y: number, ownerId: string | null): void {
    const radius = 3.5;
    this.world.recentMolotovImpacts.push({ x, y });
    this.spawnFireZone(x, y, radius, 5.0, ownerId, false, 'molotov');
    for (const v of this.world.vehicles.values()) {
      if (!v.exploded && Math.hypot(v.x - x, v.y - y) <= radius) {
        v.onFire = true;
      }
    }
    this.igniteMolotovActors(x, y, radius * radius);
  }

  /**
   * 炎ゾーン生成処理。
   * 指定座標・半径・持続時間の炎ダメージ領域をワールドへ登録する。
   * 火炎瓶・ロケット・火炎放射器・爆発などからの延焼領域生成を共通化するため。
   * @param x 中心X座標
   * @param y 中心Y座標
   * @param radius 炎の半径（メートル）
   * @param durationSec 持続時間（秒）
   * @param ownerId 発生源プレイヤーID
   * @param isWallFire 壁炎エフェクト扱いの場合は true
   * @param source 発生源種別（既定 `'fire'`）
   * @returns 生成された炎ゾーンエンティティ
   */
  spawnFireZone(
    x: number,
    y: number,
    radius: number,
    durationSec: number,
    ownerId: string | null,
    isWallFire = false,
    source: FireZone['source'] = 'fire',
  ): FireZone {
    const fz: FireZone = {
      id: this.world.allocateEntityId('fire'),
      x,
      y,
      z: 0,
      radius,
      ttl: durationSec,
      maxTtl: durationSec,
      ownerId,
      isWallFire,
      source,
    };
    this.world.fireZones.push(fz);
    return fz;
  }

  /**
   * 炎上対象アクター収集。
   * 生存中の歩行者および徒歩プレイヤーを共通の CharacterActor 配列にまとめる。
   * updateBurningEntities の配列収集と複雑度を分離するため切り出している。
   * @returns 炎上処理対象アクター配列
   */
  private collectBurnableActors(): CharacterActor[] {
    const actors: CharacterActor[] = [];
    for (const ped of this.world.npcManager.pedestrians) {
      if (ped.alive) actors.push(ped);
    }
    for (const p of this.world.players.values()) {
      if (p.alive && p.vehicleId === null) actors.push(p);
    }
    return actors;
  }

  /**
   * 炎上アクターの逃走状態化。
   * NPC アクターに state プロパティがある場合に逃走状態 ('flee') へ遷移させる。
   * 炎上開始時・延焼時の重複ロジックを統一するため切り出している。
   * @param actor 対象キャラクター
   */
  private setNpcFleeStateIfApplicable(actor: CharacterActor): void {
    if (!actor.isPlayerControlled && 'state' in actor) {
      (actor as { state: string }).state = 'flee';
    }
  }

  /**
   * 近接アクターへの接触延焼処理。
   * 炎上中のアクターから一定距離内の未着火アクターへ火を移す。
   * updateBurningEntities の二重ループを解消するため切り出している。
   * @param source 火元のアクター
   * @param actors 延焼判定対象の全アクター
   */
  private spreadFireFromActor(source: CharacterActor, actors: CharacterActor[]): void {
    for (const other of actors) {
      if (!other.alive || other.id === source.id || other.onFire) continue;
      if (Math.hypot(other.x - source.x, other.y - source.y) <= 1.1) {
        other.onFire = true;
        other.fireTimer = 5.0;
        this.setNpcFleeStateIfApplicable(other);
      }
    }
  }

  /**
   * 炎上アクターへの継続ダメージ適用。
   * プレイヤーおよび NPC 歩行者へ炎上 DoT ダメージを与え、死亡時の焦げ処理を行う。
   * updateBurningEntities の種別分岐を分離して可読性を保つため切り出している。
   * @param actor 炎上中のアクター
   * @param dt 経過時間（秒）
   */
  private applyFireDotToActor(actor: CharacterActor, dt: number): void {
    if (actor instanceof PlayerActor) {
      this.damagePlayer(actor.id, 12 * dt, actor.lastDamageBy, KillCause.WEAPON);
      if (!actor.alive) {
        actor.isCharred = true;
        actor.onFire = false;
      }
      return;
    }

    actor.hp -= 12 * dt;
    if (actor.hp <= 0) {
      actor.isCharred = true;
      actor.onFire = false;
      this.world.npcManager.damagePedestrian(actor as NpcPedestrian, actor.hp + 10, null);
    }
  }

  /**
   * 炎上エンティティ一括更新。
   * 着火中のプレイヤーおよび歩行者に対し、逃走状態遷移・燃焼タイマー減算・延焼・継続ダメージを適用する。
   * 炎上状態のライフサイクルと延焼を毎フレーム更新するため。
   * @param dt 経過時間（秒）
   */
  updateBurningEntities(dt: number): void {
    const actors = this.collectBurnableActors();
    for (const actor of actors) {
      if (!actor.alive || !actor.onFire) continue;
      this.setNpcFleeStateIfApplicable(actor);
      if (actor.fireTimer > 0) {
        actor.fireTimer -= dt;
        if (actor.fireTimer <= 0) {
          actor.onFire = false;
          continue;
        }
      }
      this.spreadFireFromActor(actor, actors);
      this.applyFireDotToActor(actor, dt);
    }
  }

  /**
   * 炎ゾーン寿命・接触着火更新。
   * ワールド上に配置された全炎ゾーンの残り時間を減算し、期限切れのものを削除する。
   * 同時に、延焼ゾーンへ接触・進入したプレイヤー・NPC・車両へ着火して継続ダメージと逃走を発生させる。
   * @param dt 経過時間（秒）
   */
  updateFireZones(dt: number): void {
    const actors = this.world.fireZones.length > 0 ? this.collectBurnableActors() : [];
    for (let i = this.world.fireZones.length - 1; i >= 0; i--) {
      const fz = this.world.fireZones[i];
      this.igniteEntitiesInFireZone(fz, actors);
      fz.ttl -= dt;
      if (fz.ttl <= 0) {
        this.world.fireZones.splice(i, 1);
      }
    }
  }

  /**
   * 延焼ゾーン範囲内のアクター・車両への着火処理。
   * 炎上ゾーンに触れた徒歩プレイヤー・NPC歩行者・車両へ着火状態と攻撃者クレジットを付与する。
   * @param fz 対象炎ゾーン
   * @param actors 延焼判定対象の生存アクター一覧
   */
  private igniteEntitiesInFireZone(fz: FireZone, actors: CharacterActor[]): void {
    this.igniteActorsInFireZone(fz, actors);
    this.igniteVehiclesInFireZone(fz);
  }

  /**
   * 延焼ゾーン範囲内の徒歩プレイヤーおよび NPC 歩行者へ着火する。
   * @param fz 対象炎ゾーン
   * @param actors 延焼判定対象の生存アクター一覧
   */
  private igniteActorsInFireZone(fz: FireZone, actors: CharacterActor[]): void {
    for (const actor of actors) {
      if (!actor.alive || Math.hypot(actor.x - fz.x, actor.y - fz.y) > fz.radius) continue;
      actor.onFire = true;
      actor.fireTimer = Math.max(actor.fireTimer, 5.0);
      if (fz.ownerId) actor.lastDamageBy = fz.ownerId;
      this.setNpcFleeStateIfApplicable(actor);
    }
  }

  /**
   * 延焼ゾーン範囲内の未爆発車両へ着火する。
   * @param fz 対象炎ゾーン
   */
  private igniteVehiclesInFireZone(fz: FireZone): void {
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || v.onFire) continue;
      if (Math.hypot(v.x - fz.x, v.y - fz.y) > fz.radius) continue;
      v.onFire = true;
      if (fz.ownerId && !v.lastDamageBy) v.lastDamageBy = fz.ownerId;
    }
  }

  /**
   * 爆風による徒歩プレイヤーへのダメージ・吹き飛び適用。
   * 爆心地からの距離減衰を計算し、HPダメージとノックバック速度を加算する。
   * triggerExplosionEvent の対象別ループを分離して認知的複雑度を下げるため切り出している。
   * @param x 爆心地X座標
   * @param y 爆心地Y座標
   * @param radius 爆発半径
   * @param maxDamage 最大ダメージ
   * @param impulseBase 吹き飛び基準速度
   * @param ownerId 起爆者ID
   * @param cause キル要因
   * @param detail キル詳細キー
   */
  /**
   * 単一プレイヤーへの爆風ダメージ・吹き飛び適用。
   * applyExplosionToPlayers の認知的複雑度を10以下に抑えるため分離している。
   * @param p 対象プレイヤー
   * @param x 爆心地X座標
   * @param y 爆心地Y座標
   * @param radius 爆発半径
   * @param coreRadius 爆心即死・真上吹っ飛び半径
   * @param maxDamage 最大ダメージ
   * @param impulseBase 吹き飛び基準速度
   * @param ownerId 起爆者ID
   * @param cause キル要因
   * @param detail キル詳細キー
   */
  private applyExplosionToSinglePlayer(
    p: PlayerEntity,
    x: number,
    y: number,
    radius: number,
    coreRadius: number,
    maxDamage: number,
    impulseBase: number,
    ownerId: string | null,
    cause: KillCause,
    detail?: string,
  ): void {
    if (!p.alive || p.vehicleId !== null) return;
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy);
    if (d > radius) return;

    if (d <= coreRadius) {
      if (p.invulnTimer <= 0 && !p.pendingExplosionKill) {
        p.armor = 0;
        p.hp = 0;
        p.downed = true;
        p.lastDamageBy = ownerId;
        p.pendingExplosionKill = { attackerId: ownerId, cause, detail };
        launchActorFromExplosionCore(p);
      }
      return;
    }

    const falloff = 1 - d / (radius + 0.5);
    this.damagePlayer(p.id, maxDamage * falloff, ownerId, cause, detail);
    const nx = d > 0.001 ? dx / d : 1;
    const ny = d > 0.001 ? dy / d : 0;
    p.vx += nx * impulseBase * falloff;
    p.vy += ny * impulseBase * falloff;
    p.vz = Math.max(p.vz, 4.0 + 4.5 * falloff);
  }

  /**
   * 爆風によるプレイヤーへのダメージ・吹き飛び適用。
   * 爆心地からの距離減衰を計算し、HPダメージとノックバック速度を加算する。
   * triggerExplosionEvent の対象別ループを分離して認知的複雑度を下げるため切り出している。
   * @param x 爆心地X座標
   * @param y 爆心地Y座標
   * @param radius 爆発半径
   * @param maxDamage 最大ダメージ
   * @param impulseBase 吹き飛び基準速度
   * @param ownerId 起爆者ID
   * @param cause キル要因
   * @param detail キル詳細キー
   */
  private applyExplosionToPlayers(
    x: number,
    y: number,
    radius: number,
    maxDamage: number,
    impulseBase: number,
    ownerId: string | null,
    cause: KillCause,
    detail?: string,
  ): void {
    const coreRadius = computeExplosionCoreRadius(radius);
    for (const p of this.world.players.values()) {
      this.applyExplosionToSinglePlayer(p, x, y, radius, coreRadius, maxDamage, impulseBase, ownerId, cause, detail);
    }
  }

  /**
   * 爆風によるNPC歩行者へのダメージ・吹っ飛び適用。
   * 爆心付近に居た場合は即死ダメージと真上吹っ飛びを付与し、周囲には距離減衰ダメージを与える。
   * @param x 爆心地X座標
   * @param y 爆心地Y座標
   * @param radius 爆発半径
   * @param maxDamage 最大ダメージ
   * @param ownerId 起爆者ID
   */
  private applyExplosionToPedestrians(
    x: number,
    y: number,
    radius: number,
    maxDamage: number,
    ownerId: string | null,
  ): void {
    const coreRadius = computeExplosionCoreRadius(radius);
    for (const ped of this.world.npcManager.pedestrians) {
      if (!ped.alive) continue;
      const d = Math.hypot(ped.x - x, ped.y - y);
      if (d > radius) continue;

      if (d <= coreRadius) {
        if (!ped.pendingExplosionKill) {
          ped.armor = 0;
          ped.hp = 0;
          ped.downed = true;
          ped.lastDamageBy = ownerId;
          ped.pendingExplosionKill = { attackerId: ownerId, cause: KillCause.WEAPON };
          launchActorFromExplosionCore(ped);
        }
        continue;
      }

      this.world.npcManager.damagePedestrian(ped, maxDamage * (1 - d / (radius + 0.5)), ownerId);
    }
  }

  /**
   * 単一車両への爆風適用。
   * 距離減衰に応じたHPダメージ・吹き飛び速度・連鎖誘爆タイマーを車両へ設定する。
   * applyExplosionToVehicles の認知的複雑度を10以下に抑えるため分離している。
   * @param v 対象車両
   * @param x 爆心地X座標
   * @param y 爆心地Y座標
   * @param radius 爆発半径
   * @param maxDamage 最大ダメージ
   * @param impulseBase 吹き飛び基準速度
   * @param ownerId 起爆者ID
   */
  private applyExplosionToSingleVehicle(
    v: VehicleActor,
    x: number,
    y: number,
    radius: number,
    maxDamage: number,
    impulseBase: number,
    ownerId: string | null,
  ): void {
    const dx = v.x - x;
    const dy = v.y - y;
    const d = Math.hypot(dx, dy);
    if (d > radius) return;

    const falloff = 1 - d / (radius + 0.5);
    v.hp -= maxDamage * falloff;
    if (ownerId) {
      v.lastDamageBy = ownerId;
      this.reportLawEnforcementVehicleAttack(v, ownerId);
    }
    const nx = d > 0.001 ? dx / d : 1;
    const ny = d > 0.001 ? dy / d : 0;
    const vehMass = Math.max(0.5, VEHICLES[v.category].massRatio);
    v.vx += (nx * impulseBase * falloff) / vehMass;
    v.vy += (ny * impulseBase * falloff) / vehMass;
    v.vz = Math.max(v.vz, (3.2 + 4.0 * falloff) / vehMass);
    if (v.hp <= 0 && v.chainExplosionTimer <= 0) {
      // 仕様 1.3節: 連鎖爆発は 120〜350ms の時間差を挟む
      v.chainExplosionTimer = 0.12 + (this.world.allocateNumericSeq() % 23) * 0.01;
    }
  }

  /**
   * 爆風による車両へのダメージ・吹き飛び・連鎖誘爆設定。
   * 爆心地からの距離減衰と車両質量比に応じた衝撃を与え、HP0以下で誘爆タイマーを設定する。
   * triggerExplosionEvent の車両ループを分離して複雑度を低減するため切り出している。
   * @param x 爆心地X座標
   * @param y 爆心地Y座標
   * @param radius 爆発半径
   * @param maxDamage 最大ダメージ
   * @param impulseBase 吹き飛び基準速度
   * @param ownerId 起爆者ID
   */
  private applyExplosionToVehicles(
    x: number,
    y: number,
    radius: number,
    maxDamage: number,
    impulseBase: number,
    ownerId: string | null,
  ): void {
    for (const v of this.world.vehicles.values()) {
      if (v.exploded) continue;
      this.applyExplosionToSingleVehicle(v, x, y, radius, maxDamage, impulseBase, ownerId);
    }
  }

  /**
   * 爆発イベント生成・爆風適用処理。
   * 爆発エフェクト通知とNPC警戒通知を発行し、周囲のプレイヤー・歩行者・車両へ爆風ダメージと吹き飛びを適用する。
   * 武器着弾や車両爆発などあらゆる爆発現象を共通パイプラインで処理するため。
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
    z = 0,
    overrideRadius?: number,
    detail?: string,
  ): ExplosionEvent {
    const spec = EXPLOSION_SPECS[explosionClass];
    const radius = overrideRadius ?? spec.radiusMeters;
    const evt: ExplosionEvent = {
      eventId: this.world.allocateNumericSeq(),
      x,
      y,
      z,
      radius,
      explosionClass,
      attackerId: ownerId,
      detail,
    };
    this.world.recentExplosions.push(evt);
    this.world.npcManager.notifyDangerEvent(x, y, 'explosion', ownerId);

    const impulseByClass: Record<ExplosionClass, number> = {
      EXPLODE_LARGE: 16,
      EXPLODE_SMALL: 8,
      EXPLODE_NORMAL: 12,
      EXPLODE_NO_RING: 12,
    };
    const impulseBase = impulseByClass[explosionClass];

    this.applyExplosionToPlayers(x, y, radius, maxDamage, impulseBase, ownerId, cause, detail);
    this.applyExplosionToPedestrians(x, y, radius, maxDamage, ownerId);
    this.applyExplosionToVehicles(x, y, radius, maxDamage, impulseBase, ownerId);
    return evt;
  }

  /**
   * 簡易爆発呼び出しヘルパー。
   * Z高度0固定・半径指定ありの爆発イベントを内部的に発生させる。
   * 地雷起爆などZ=0の爆発処理を簡潔に呼び出すため。
   * @param x 爆心地X座標
   * @param y 爆心地Y座標
   * @param radius 爆発半径
   * @param maxDamage 中心最大ダメージ
   * @param ownerId 起爆者プレイヤーID
   * @param cause キル要因
   * @param explosionClass 爆発規模クラス
   * @param detail キル詳細キー
   */
  private triggerExplosion(
    x: number,
    y: number,
    radius: number,
    maxDamage: number,
    ownerId: string | null,
    cause: KillCause,
    explosionClass: ExplosionClass = 'EXPLODE_NORMAL',
    detail?: string,
  ): void {
    this.triggerExplosionEvent(x, y, explosionClass, maxDamage, ownerId, cause, 0, radius, detail);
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
   * ガードのオーナー以外の生存プレイヤーから射程18m以内の最短対象を返す。
   * updateGuards のネストループを解消して認知的複雑度を抑えるため切り出している。
   * @param g 対象ガードエンティティ
   * @param g.ownerId ガードのオーナープレイヤーID
   * @param g.x ガードのX座標
   * @param g.y ガードのY座標
   * @returns 最寄りの敵対プレイヤー（射程内に不在の場合は null）
   */
  private findNearestGuardTarget(g: { ownerId: string; x: number; y: number }): PlayerEntity | null {
    let target: PlayerEntity | null = null;
    let bestDist = 18;
    for (const other of this.world.players.values()) {
      if (other.id === g.ownerId || !other.alive) continue;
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
  private stepSingleGuard(g: WorldState['guards'][number], owner: PlayerEntity, dt: number): void {
    if (g.fireCooldown > 0) g.fireCooldown = Math.max(0, g.fireCooldown - dt);

    const dxO = owner.x - g.x;
    const dyO = owner.y - g.y;
    const distO = Math.hypot(dxO, dyO);
    if (distO > 3.5) {
      g.x += (dxO / distO) * 5.0 * dt;
      g.y += (dyO / distO) * 5.0 * dt;
    }
    this.world.resolveActorVehicleBlocking(g, 0.4, 0);

    if (g.fireCooldown > 0) return;
    const target = this.findNearestGuardTarget(g);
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
   * 設置型ハザードの車両接触判定・発動。
   * オイルスリックのスピン誘発または地雷の起爆処理を行う。
   * updateHazards の二重ループを分離して複雑度を下げるため切り出している。
   * @param h ハザードエンティティ
   * @param h.kind ハザード種別
   * @param h.x ハザードX座標
   * @param h.y ハザードY座標
   * @param h.ownerId 設置者プレイヤーID
   * @returns 車両と接触して消費された場合は true
   */
  private tryTriggerHazardOnVehicle(h: { kind: string; x: number; y: number; ownerId: string | null }): boolean {
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || Math.hypot(v.x - h.x, v.y - h.y) >= 2.0) continue;
      if (h.kind === 'oil') {
        // アクセルを離して惰性通過していればスピン回避 (vehicle_physics_spec 4.3節)
        if (v.throttleActive) {
          v.angle += 0.45;
        }
        return true;
      }
      if (h.kind === 'mine') {
        this.triggerExplosion(h.x, h.y, 5.5, 110, h.ownerId, KillCause.WEAPON, 'EXPLODE_SMALL', 'mine');
        return true;
      }
    }
    return false;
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
  private applyVehicleWeaponPickup(pk: WorldState['pickups'][number], p: PlayerEntity): void {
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
  private applyPickupEffect(pk: WorldState['pickups'][number], p: PlayerEntity): void {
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
          this.clearWantedLevel(p.id);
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
  private tryCollectPickup(pk: WorldState['pickups'][number]): void {
    for (const p of this.world.players.values()) {
      if (!p.alive || Math.hypot(p.x - pk.x, p.y - pk.y) >= 1.8) continue;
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
   * 攻撃者IDからプレイヤー名またはNPCロール名を解決し、警察キルの場合は '警察' を返す。
   * killPlayer の分岐と認知的複雑度を削減するため切り出している。
   * @param attackerId 攻撃者ID
   * @param victimId 被害者ID
   * @param cause キル要因
   * @param detail キル詳細キー
   * @returns 表示用の攻撃者名（不明・環境死の場合は null）
   */
  private resolveAttackerName(
    attackerId: string | null,
    victimId: string,
    cause: KillCause,
    detail?: string,
  ): string | null {
    const attacker = attackerId ? this.world.players.get(attackerId) : undefined;
    if (attacker) return attacker.name;

    if (attackerId) {
      const npcPed = this.world.npcManager.pedestrians.find((ped) => ped.id === attackerId);
      if (npcPed) {
        const roleNames: Record<string, string> = {
          cop: '警察',
          swat_trooper: 'SWAT',
          agent: '特殊エージェント',
          soldier: '軍隊',
          hansya_member: '反社勢',
        };
        return roleNames[npcPed.role] ?? '市民';
      }
    }

    const isCopKill =
      cause === KillCause.SUICIDE_OR_COP && attackerId !== victimId && detail !== 'water' && detail !== 'suicide';
    return isCopKill ? '警察' : null;
  }

  /**
   * キル時のスコアポップアップおよび犯罪スコア記録。
   * キル要因に応じたポイントとポップアップカテゴリをマップから解決し、警察有効時は犯罪スコアを加算する。
   * ネストした三項演算子を排除し killPlayer の複雑度を下げるため切り出している。
   * @param victim 被害者プレイヤー
   * @param attackerId 攻撃者ID
   * @param cause キル要因
   */
  private recordKillPopupAndCrime(victim: PlayerEntity, attackerId: string | null, cause: KillCause): void {
    if (!attackerId || attackerId === victim.id || cause === KillCause.SUICIDE_OR_COP) return;

    const rewardByCause: Partial<
      Record<KillCause, { pts: number; category: 'kill_ram' | 'kill_bomb' | 'kill_weapon' }>
    > = {
      [KillCause.VEHICLE_RAM]: { pts: 1000, category: 'kill_ram' },
      [KillCause.CAR_BOMB]: { pts: 3000, category: 'kill_bomb' },
    };
    const reward = rewardByCause[cause] ?? { pts: 2000, category: 'kill_weapon' };

    this.world.recentScorePopups.push({
      x: victim.x,
      y: victim.y,
      z: victim.z + 1.0,
      amount: reward.pts,
      category: reward.category,
    });
    if (this.world.rules.config.copsEnabled) {
      this.addCrimeScore(attackerId, 50);
    }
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
    this.clearWantedLevel(victim.id);
    this.world.rules.recordKill(attackerId, victim.id, cause, detail);
    this.world.recentKills.push({ attackerId, victimId: victim.id, x: victim.x, y: victim.y });

    const attackerName = this.resolveAttackerName(attackerId, victim.id, cause, detail);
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

    this.recordKillPopupAndCrime(victim, attackerId, cause);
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
  private reportLawEnforcementVehicleAttack(v: VehicleActor, attackerId: string | null): void {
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
    const threshold = WANTED_LEVELS[0]?.crimeScoreThreshold ?? 100;
    this.addCrimeScore(attackerId, threshold, v.x, v.y);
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
  ): void {
    this.world.recentMeleeHits.push({ attackerId, x: targetX, y: targetY });
    this.world.recentSparks.push({
      x: targetX,
      y: targetY,
      vx: dirX * 4.5,
      vy: dirY * 4.5,
      paintHex: 0xfef08a,
      kind: 'bullet_spark',
    });
    if (withBlood) {
      this.world.recentBloodSparks.push({
        x: targetX,
        y: targetY,
        dirX,
        dirY,
        isFatal,
        isCharred,
      });
    }
  }

  /**
   * NPC投射物生成処理。
   * NPCが発射する弾丸エンティティを生成し、ワールドのプロジェクタイル配列へ追加する。
   * 警官・反社勢・軍隊など各NPCの射撃処理から共通利用するため。
   * @param ownerId 発射主エンティティID
   * @param weaponId 武器ID
   * @param x 発射X座標
   * @param y 発射Y座標
   * @param vx X方向速度
   * @param vy Y方向速度
   * @param ttl 生存時間（秒）
   * @param damage 威力
   * @param killCause キル要因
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
    killCause: KillCause = KillCause.WEAPON,
  ): void {
    this.world.projectiles.push({
      id: this.world.allocateEntityId('prj'),
      ownerId,
      weaponId,
      x,
      y,
      vx,
      vy,
      ttl,
      damage,
      explosionRadius: 0,
      killCause,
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
    if (p.vehicleId) {
      this.world.vehiclePhysics.exitVehicle(p);
    }
    p.alive = false;
    p.respawnTimer = PLAYER_CONFIG.respawnWaitSec;
    p.pendingExit = false;
    p.throwChargeSec = 0;
    p.vx = 0;
    p.vy = 0;
    this.clearWantedLevel(playerId);
    this.world.recentHudNotices.push({
      playerId: p.id,
      kind: 'busted',
      text: 'BUSTED!',
    });
  }
}
