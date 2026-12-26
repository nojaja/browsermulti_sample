import { KillCause } from '../../rules/GameRules';
import type { NpcPedestrian, VehicleActor, IWorldState as WorldState } from '../../WorldTypes';
import { isAboveStreet } from '../vehicle/VehicleLevels';
import { computeVehicleObbContact } from '../vehicle/VehicleObbGeometry';
import type { DamageAndCrimeResolver } from './DamageAndCrimeResolver';
import type { FireAndExplosionSystem } from './FireAndExplosionSystem';

type ProjectileEntity = WorldState['projectiles'][number];

/**
 * 弾丸および投擲物の物理移動・壁反射・対人/対車両スイープ命中判定・着弾効果を担当するシミュレータ。
 */
export class ProjectileSimulator {
  /**
   * プロジェクタイルシミュレータの初期化。
   * @param world ワールド状態インターフェース
   * @param damageResolver ダメージ・犯罪リゾルバ
   * @param fireSystem 火災・爆発システム
   */
  constructor(
    private readonly world: WorldState,
    private readonly damageResolver: DamageAndCrimeResolver,
    private readonly fireSystem: FireAndExplosionSystem,
  ) {}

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
        this.fireSystem.detonateMolotov(prj.x, prj.y, prj.ownerId);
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
        this.damageResolver.damagePlayer(
          p.id,
          prj.damage,
          prj.ownerId,
          prj.killCause ?? KillCause.WEAPON,
          prj.weaponId,
        );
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
      this.damageResolver.reportLawEnforcementVehicleAttack(v, prj.ownerId);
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
      if (isAboveStreet(this.world, v) !== (prj.deckZ !== undefined)) continue;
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
      this.fireSystem.detonateMolotov(prj.x, prj.y, prj.ownerId);
    } else if (hitWall && prj.weaponId === 'rocket') {
      this.fireSystem.spawnFireZone(prj.x, prj.y, 1.8, 4.0, prj.ownerId, true);
    } else if (prj.weaponId === 'flamethrower') {
      this.fireSystem.spawnFireZone(prj.x, prj.y, 1.2, 2.5, prj.ownerId, false);
    }

    if (prj.explosionRadius > 0 && prj.weaponId !== 'molotov') {
      const groundZ = this.world.getGroundElevationAt(prj.x, prj.y, prj.deckZ);
      this.fireSystem.dispatchExplosion({
        x: prj.x,
        y: prj.y,
        explosionClass: 'EXPLODE_NORMAL',
        maxDamage: prj.damage,
        ownerId: prj.ownerId,
        cause: KillCause.WEAPON,
        z: groundZ,
        overrideRadius: prj.explosionRadius,
        detail: prj.weaponId,
      });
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
}
