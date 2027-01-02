import { POLICE_RETURN_VEHICLE_MAX_DIST } from '../../config/npcConfig';
import { PLAYER_CONFIG } from '../../constants';
import type { WeaponId } from '../../GameTypes';
import { KillCause } from '../../rules/GameRules';
import { deckLevelOf, isOffFloor, isOtherLevel } from '../../systems/vehicle/VehicleLevels';
import { computeVehicleObbContact } from '../../systems/vehicle/VehiclePhysicsSystem';
import type { VehicleActor } from '../../VehicleActor';
import type { IWorldState, NpcPedestrian, PlayerEntity } from '../../WorldTypes';
import { POLICE_PED_ROLES } from '../NpcTypes';
import { hasLineOfSightInMap } from '../police/PoliceDispatchSystem';
import type { PedestrianSpatialDodge } from './PedestrianSpatialDodge';

/** {@link PedestrianCombatAi} がワールドに求めるもの（直接使う項目） */
export type PedestrianCombatAiWorld = Pick<
  IWorldState,
  | 'bustPlayer'
  | 'damagePlayer'
  | 'forceExitVehicle'
  | 'getGroundElevationAt'
  | 'map'
  | 'moveActorOnFoot'
  | 'players'
  | 'recentShots'
  | 'recordMeleeHit'
  | 'spawnNpcProjectile'
  | 'vehicles'
>;

interface LawVsPlayerContext {
  ped: NpcPedestrian;
  targetPlayer: PlayerEntity;
  playerVeh: VehicleActor | null;
  vehSpeed: number;
  carSurfaceDist: number;
  tx: number;
  ty: number;
  dx: number;
  dy: number;
  dist: number;
  moveSpeed: number;
  dt: number;
}

/**
 * 自分と同じ相手と戦っている SWAT 隊員か
 * @param other - 調べる歩行者
 * @param ped - 自分
 * @returns 同じ相手と戦っていれば true
 */
function isSwatFightingSameTarget(other: NpcPedestrian, ped: NpcPedestrian): boolean {
  return other.alive && other.role === 'swat_trooper' && other.state === 'combat' && other.targetId === ped.targetId;
}

/**
 * 歩行者NPCの戦闘・銃撃/近接攻撃・法執行機関（警官/SWAT/エージェント）の対プレイヤーAIを担当するクラス
 */
export class PedestrianCombatAi {
  /**
   * 歩行者戦闘AIを初期化する
   * @param world - ワールド状態
   * @param pedestrians - 歩行者配列
   * @param dodge - 空間グリッド・回避移動制御
   * @param damagePedestrian - 歩行者ダメージ適用コールバック
   */
  constructor(
    private readonly world: PedestrianCombatAiWorld,
    private readonly pedestrians: NpcPedestrian[],
    private readonly dodge: PedestrianSpatialDodge,
    private readonly damagePedestrian: (ped: NpcPedestrian, amount: number, attackerId?: string | null) => void,
  ) {}

  /**
   * NPC歩行者の武器発砲処理
   * 概要: 指定座標へ向けて散弾数や法執行属性を考慮した弾丸を生成し、発砲イベントを記録する
   * 理由: 警官や反社勢・軍人など銃器を持つNPCの射撃処理を共通化するため
   * @param ped - 発砲する歩行者NPC
   * @param tx - 目標X座標
   * @param ty - 目標Y座標
   * @param weaponId - 使用武器ID
   * @param damage - 合計ダメージ量
   * @param rangeMeters - 射程距離（メートル）
   */
  private fireNpcWeapon(
    ped: NpcPedestrian,
    tx: number,
    ty: number,
    weaponId: WeaponId,
    damage: number,
    rangeMeters: number,
  ): void {
    const angle = Math.atan2(ty - ped.y, tx - ped.x);
    ped.angle = angle;
    const isLawEnforcement =
      ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent' || ped.role === 'soldier';
    const killCause = isLawEnforcement ? KillCause.SUICIDE_OR_COP : KillCause.WEAPON;
    const pellets = weaponId === 'shotgun' ? 3 : 1;
    const perPelletDamage = damage / pellets;
    const speed = 45;
    const deckZ = deckLevelOf(this.world, ped);
    for (let i = 0; i < pellets; i++) {
      const spread = pellets > 1 ? (i - (pellets - 1) / 2) * 0.1 : 0;
      const a = angle + spread;
      this.world.spawnNpcProjectile(
        ped.id,
        weaponId,
        ped.x + Math.cos(a) * 0.6,
        ped.y + Math.sin(a) * 0.6,
        Math.cos(a) * speed,
        Math.sin(a) * speed,
        rangeMeters / speed,
        perPelletDamage,
        killCause,
        deckZ,
      );
    }
    this.world.recentShots.push({
      playerId: ped.id,
      weaponId,
      x: ped.x,
      y: ped.y,
      angle,
      isSilenced: weaponId === 'silenced_smg',
      deckZ,
    });
  }

  /**
   * NPC歩行者の近接攻撃ヒット処理
   * 概要: プレイヤー・他NPC・車両のいずれかの対象に対して近接ダメージとヒット演出を記録する
   * 理由: 素手や警棒によるNPCの近接戦闘処理を1箇所に集約するため
   * @param ped - 攻撃を行う歩行者NPC
   * @param dx - 対象へのX方向ベクトル
   * @param dy - 対象へのY方向ベクトル
   * @param dist - 対象までの距離
   * @param targetPlayer - 対象プレイヤー（該当しない場合は undefined）
   * @param targetPed - 対象歩行者NPC（該当しない場合は null/undefined）
   * @param targetCar - 対象車両（該当しない場合は null/undefined）
   */
  private performNpcMeleeHit(
    ped: NpcPedestrian,
    dx: number,
    dy: number,
    dist: number,
    targetPlayer: PlayerEntity | undefined,
    targetPed: NpcPedestrian | null | undefined,
    targetCar: VehicleActor | null | undefined,
  ): void {
    const invD = dist > 1e-4 ? 1 / dist : 1;
    const dirX = dist > 1e-4 ? dx * invD : Math.cos(ped.angle);
    const dirY = dist > 1e-4 ? dy * invD : Math.sin(ped.angle);
    const attackAngle = Math.atan2(dirY, dirX);
    ped.angle = attackAngle;
    ped.punchTimer = 0.24;
    const deckZ = deckLevelOf(this.world, ped);
    this.world.recentShots.push({
      playerId: ped.id,
      weaponId: 'fist',
      x: ped.x,
      y: ped.y,
      angle: attackAngle,
      isSilenced: true,
      deckZ,
    });
    const killCause = ped.role === 'cop' ? KillCause.SUICIDE_OR_COP : KillCause.WEAPON;
    if (targetPlayer) {
      this.world.damagePlayer(targetPlayer.id, 15, ped.id, killCause);
      this.world.recordMeleeHit(
        ped.id,
        targetPlayer.x,
        targetPlayer.y,
        dirX,
        dirY,
        true,
        !targetPlayer.alive,
        Boolean(targetPlayer.isCharred),
        deckZ,
      );
    } else if (targetPed) {
      this.damagePedestrian(targetPed, 15, ped.id);
      this.world.recordMeleeHit(
        ped.id,
        targetPed.x,
        targetPed.y,
        dirX,
        dirY,
        true,
        !targetPed.alive,
        Boolean(targetPed.isCharred),
        deckZ,
      );
    } else if (targetCar) {
      targetCar.hp = Math.max(0, targetCar.hp - 12);
      this.world.recordMeleeHit(ped.id, targetCar.x, targetCar.y, dirX, dirY, false, false, false, deckZ);
    }
  }

  /**
   * 警官NPCのパトカー帰還試行
   * 概要: 元の車両が近距離に健全な状態で残っていれば帰還状態へ移行し、なければ通常歩行へ戻す
   * 理由: 追跡終了後の警官が不自然にその場へ立ち尽くすのを防ぐため
   * @param ped - 対象の警官NPC
   */
  tryReturnPoliceToVehicle(ped: NpcPedestrian): void {
    ped.targetId = null;
    if (ped.sourceVehicleId) {
      const veh = this.world.vehicles.get(ped.sourceVehicleId);
      if (
        veh &&
        !veh.exploded &&
        veh.isNpc &&
        Math.hypot(veh.x - ped.x, veh.y - ped.y) <= POLICE_RETURN_VEHICLE_MAX_DIST
      ) {
        ped.state = 'returning_to_vehicle';
        return;
      }
    }
    ped.state = 'walk';
    ped.sourceVehicleId = undefined;
  }

  /**
   * 戦闘・反撃・逮捕状態の歩行NPCを更新する
   * 概要: ターゲット位置を特定し、法執行機関の対プレイヤー戦術または汎用戦闘を実行する
   * 理由: 戦闘/逮捕ロジックを分離しネストと複雑度を下げるため
   * @param ped - 歩行NPC
   * @param dt - 経過時間（秒）
   */
  updateCombatOrArrestPedestrian(ped: NpcPedestrian, dt: number): void {
    if (!ped.targetId) return;
    const resolved = this.resolveCombatTarget(ped.targetId);
    if (!resolved.coords) {
      if (POLICE_PED_ROLES.has(ped.role)) {
        this.tryReturnPoliceToVehicle(ped);
      }
      return;
    }

    const { tx, ty } = resolved.coords;
    const dx = tx - ped.x;
    const dy = ty - ped.y;
    const dist = Math.hypot(dx, dy);
    ped.angle = Math.atan2(dy, dx);
    const moveSpeed = this.resolveCombatMoveSpeed(ped, resolved.targetPlayer);

    if (resolved.targetPlayer && (ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent')) {
      this.updateLawEnforcementVsPlayer(ped, resolved.targetPlayer, tx, ty, dx, dy, dist, moveSpeed, dt);
      return;
    }

    this.executeGenericCombatAction(
      ped,
      tx,
      ty,
      dx,
      dy,
      dist,
      moveSpeed,
      dt,
      resolved.targetPlayer,
      resolved.targetPed,
      resolved.targetCar,
    );
  }

  /**
   * 戦闘ターゲットIDからターゲットエンティティと座標を解決する
   * 概要: プレイヤー・歩行NPC・運転手付き車両の順で生存ターゲットを探索し座標を返す
   * 理由: ターゲット解決のネスト三項演算子を排除するため
   * @param targetId - ターゲットID
   * @returns 解決されたエンティティと座標
   */
  private resolveCombatTarget(targetId: string): {
    targetPlayer: PlayerEntity | undefined;
    targetPed: NpcPedestrian | null;
    targetCar: VehicleActor | null;
    coords: { tx: number; ty: number } | null;
  } {
    const targetPlayer = this.world.players.get(targetId);
    if (targetPlayer) {
      return {
        targetPlayer,
        targetPed: null,
        targetCar: null,
        coords: targetPlayer.alive ? { tx: targetPlayer.x, ty: targetPlayer.y } : null,
      };
    }
    const targetPed = this.pedestrians.find((other) => other.id === targetId && other.alive && !other.downed) ?? null;
    if (targetPed) {
      return { targetPlayer: undefined, targetPed, targetCar: null, coords: { tx: targetPed.x, ty: targetPed.y } };
    }
    let targetCar: VehicleActor | null = null;
    for (const veh of this.world.vehicles.values()) {
      if (veh.driverId === targetId && !veh.exploded) {
        targetCar = veh;
        break;
      }
    }
    const coords = targetCar ? { tx: targetCar.x, ty: targetCar.y } : null;
    return { targetPlayer: undefined, targetPed: null, targetCar, coords };
  }

  /**
   * 戦闘中歩行NPCのロールおよび手配度に応じた移動速度を返す
   * 概要: 警官・SWAT/エージェント/軍・その他の移動速度を返す
   * 理由: 速度決定分岐を分離し複雑度を下げるため
   * @param ped - 歩行NPC
   * @param targetPlayer - 対象プレイヤー
   * @returns 移動速度
   */
  private resolveCombatMoveSpeed(ped: NpcPedestrian, targetPlayer: PlayerEntity | undefined): number {
    if (ped.role === 'cop') {
      const wl = targetPlayer?.wantedLevel ?? 1;
      return wl <= 2 ? 3.6 : PLAYER_CONFIG.sprintSpeed;
    }
    if (ped.role === 'swat_trooper' || ped.role === 'agent' || ped.role === 'soldier') {
      return 6.5;
    }
    return 5.0;
  }

  /**
   * 法執行機関NPC（警官/SWAT/エージェント）の対プレイヤー戦術を実行する
   * 概要: 車両引きずり降ろし逮捕・徒歩逮捕・縦隊追尾・射撃をロール別に実行する
   * 理由: 法執行ロール別処理を分離し複雑度を下げるため
   * @param ped - 歩行NPC
   * @param targetPlayer - 対象プレイヤー
   * @param tx - ターゲットX
   * @param ty - ターゲットY
   * @param dx - X差分
   * @param dy - Y差分
   * @param dist - 距離
   * @param moveSpeed - 移動速度
   * @param dt - 経過時間（秒）
   */
  private updateLawEnforcementVsPlayer(
    ped: NpcPedestrian,
    targetPlayer: PlayerEntity,
    tx: number,
    ty: number,
    dx: number,
    dy: number,
    dist: number,
    moveSpeed: number,
    dt: number,
  ): void {
    const playerVeh = targetPlayer.vehicleId ? (this.world.vehicles.get(targetPlayer.vehicleId) ?? null) : null;
    const vehSpeed = playerVeh ? Math.hypot(playerVeh.vx, playerVeh.vy) : 0;
    const carSurfaceDist = playerVeh ? computeVehicleObbContact(ped.x, ped.y, 0.4, playerVeh).surfaceDist : dist;

    const ctx = { ped, targetPlayer, playerVeh, vehSpeed, carSurfaceDist, tx, ty, dx, dy, dist, moveSpeed, dt };
    if (ped.role === 'cop') {
      this.updateCopVsPlayer(ctx);
      return;
    }
    if (ped.role === 'swat_trooper') {
      this.updateSwatVsPlayer(ctx);
      return;
    }
    this.updateAgentVsPlayer(ped, targetPlayer, playerVeh, vehSpeed, carSurfaceDist, tx, ty, dist, moveSpeed, dt);
  }

  /**
   * 警官NPCの対プレイヤー逮捕・近接/射撃行動を更新する
   * 概要: 停止車両からの引きずり降ろし逮捕、徒歩接触逮捕、35m超のピストル射撃・近距離パンチを行う
   * 理由: 警官固有戦術を分離し複雑度を下げるため
   * @param ctx - 法執行NPC対プレイヤー更新コンテキスト
   */
  private updateCopVsPlayer(ctx: LawVsPlayerContext): void {
    const { ped, targetPlayer, playerVeh, vehSpeed, carSurfaceDist, tx, ty, dx, dy, dist, moveSpeed, dt } = ctx;
    const hasLos = hasLineOfSightInMap(this.world.map, ped.x, ped.y, tx, ty);
    const canArrest = targetPlayer.wantedLevel > 0 && hasLos;
    if (playerVeh && vehSpeed < 2.5) {
      this.handleCopVsStoppedVehicle(ped, targetPlayer, playerVeh, canArrest, carSurfaceDist, moveSpeed, dt);
      return;
    }

    const footArrestDist = 0.95;
    // 立体交差の別の段にいる相手には、真上や真下に来ても手が届かない
    const isGroundedTarget = !isOtherLevel(ped.z, targetPlayer.z) && !isOffFloor(this.world, targetPlayer);
    if (!playerVeh && canArrest && isGroundedTarget && dist <= footArrestDist) {
      this.world.bustPlayer(targetPlayer.id);
      this.tryReturnPoliceToVehicle(ped);
      return;
    }
    if (dist > footArrestDist) {
      this.dodge.movePedTowards(ped, tx, ty, moveSpeed, dt, null, targetPlayer.id);
    }
    this.executeCopAttack(ped, targetPlayer, playerVeh, isGroundedTarget, hasLos, tx, ty, dx, dy, dist);
  }

  /**
   * 停止中のプレイヤー車両に対する警官の接近・引きずり降ろし逮捕を実行する
   * 概要: 運転席ドアへ近づき、扉を開けて引きずり出しながら逮捕する
   * 理由: 対車両逮捕処理を分離し updateCopVsPlayer の複雑度を下げるため
   * @param ped - 警官NPC
   * @param targetPlayer - 対象プレイヤー
   * @param playerVeh - プレイヤー車両
   * @param canArrest - 逮捕可能条件を満たすか
   * @param carSurfaceDist - 車両表面距離
   * @param moveSpeed - 移動速度
   * @param dt - 経過時間（秒）
   */
  private handleCopVsStoppedVehicle(
    ped: NpcPedestrian,
    targetPlayer: PlayerEntity,
    playerVeh: VehicleActor,
    canArrest: boolean,
    carSurfaceDist: number,
    moveSpeed: number,
    dt: number,
  ): void {
    // 視線が通らず逮捕できない間は、引きずり出す距離まで詰めても動作を始めない
    const dist = canArrest ? Math.hypot(playerVeh.x - ped.x, playerVeh.y - ped.y) : Infinity;
    const surfaceDist = canArrest ? carSurfaceDist : Infinity;
    const { id } = targetPlayer;
    this.approachToDragOut(ped, playerVeh, id, dist, surfaceDist, moveSpeed, dt);
  }

  /**
   * 停止中の車両へ近づき、乗っているプレイヤーを引きずり出しに掛かる
   * 概要: 扉の前に立てない場所では、動作を付けずにその場で引きずり出す
   * 理由: 警官・SWAT・エージェントで同じ手順を使うため
   * @param ped - 警察NPC
   * @param veh - プレイヤー車両
   * @param targetId - 対象プレイヤーID
   * @param dist - 車両中心までの距離
   * @param surfaceDist - 車両外周までの距離
   * @param moveSpeed - 移動速度
   * @param dt - 経過時間（秒）
   */
  private approachToDragOut(
    ped: NpcPedestrian,
    veh: VehicleActor,
    targetId: string,
    dist: number,
    surfaceDist: number,
    moveSpeed: number,
    dt: number,
  ): void {
    if (this.dodge.tryApproachCarDoorAndEject(ped, veh, targetId, dist, surfaceDist, moveSpeed, dt)) {
      this.dragOutPlayer(ped, veh);
    }
  }

  /**
   * 警察がプレイヤーを車両から引きずり下ろした結果を確定する（警官は逮捕、SWAT・エージェントは強制降車）
   * 概要: 扉を開けたままにし、運転しているプレイヤーを役割に応じて車外へ出す
   * 理由: 引きずり出す動作の途中で、掴んだ瞬間に確定させるため（player_controls.md §5.5）
   * @param ped - 引きずり下ろす警察NPC
   * @param veh - 対象車両
   */
  dragOutPlayer(ped: NpcPedestrian, veh: VehicleActor | undefined): void {
    const driver = veh?.driverId ? this.world.players.get(veh.driverId) : undefined;
    if (!veh || !driver) return;
    veh.doorTimer = Math.max(veh.doorTimer, 0.6);
    if (ped.role === 'cop' && driver.wantedLevel > 0) {
      this.world.bustPlayer(driver.id);
      this.tryReturnPoliceToVehicle(ped);
      return;
    }
    this.world.forceExitVehicle(driver.id);
    if (ped.role === 'swat_trooper') ped.state = 'combat';
  }

  /**
   * 警官NPCの距離別攻撃（35m以上ピストル、1.8m以内近接パンチ）を実行する
   * 概要: クールダウンと視線が通っていれば距離に応じた攻撃を行う
   * 理由: 攻撃判定を分離し updateCopVsPlayer の複雑度を下げるため
   * @param ped - 警官NPC
   * @param targetPlayer - 対象プレイヤー
   * @param playerVeh - プレイヤー車両
   * @param isGroundedTarget - プレイヤーが接地しているか
   * @param hasLos - 視線が通っているか
   * @param tx - ターゲットX
   * @param ty - ターゲットY
   * @param dx - X差分
   * @param dy - Y差分
   * @param dist - 距離
   */
  private executeCopAttack(
    ped: NpcPedestrian,
    targetPlayer: PlayerEntity,
    playerVeh: VehicleActor | null,
    isGroundedTarget: boolean,
    hasLos: boolean,
    tx: number,
    ty: number,
    dx: number,
    dy: number,
    dist: number,
  ): void {
    if (ped.fireCooldown > 0 || !hasLos) return;
    if (dist >= 35.0) {
      this.fireNpcWeapon(ped, tx, ty, 'pistol', 10, Math.max(50, dist + 10));
      ped.fireCooldown = 0.6;
      return;
    }
    if (!playerVeh && isGroundedTarget && dist <= 1.8) {
      this.performNpcMeleeHit(ped, dx, dy, dist, targetPlayer, null, null);
      ped.fireCooldown = 0.6;
    }
  }

  /**
   * SWAT 隊員NPCの対プレイヤー縦隊追尾・降車・SMG射撃を更新する
   * 概要: 逮捕担当時は車両強制降車、戦闘時は同車出身メンバーと一列縦隊で追尾・射撃する
   * 理由: SWAT固有戦術を分離し複雑度を下げるため
   * @param ctx - 法執行NPC対プレイヤー更新コンテキスト
   */
  private updateSwatVsPlayer(ctx: LawVsPlayerContext): void {
    const { ped, targetPlayer, playerVeh, vehSpeed, carSurfaceDist, tx, ty, dx, dy, dist, moveSpeed, dt } = ctx;
    if (ped.state === 'arrest' && playerVeh && vehSpeed < 2.5) {
      this.approachToDragOut(ped, playerVeh, targetPlayer.id, dist, carSurfaceDist, moveSpeed, dt);
      return;
    }

    this.advanceSwatFormation(ped, targetPlayer.id, tx, ty, dx, dy, dist, moveSpeed, dt);
    if (dist <= 16.0 && ped.fireCooldown <= 0 && hasLineOfSightInMap(this.world.map, ped.x, ped.y, tx, ty)) {
      this.fireNpcWeapon(ped, tx, ty, 'smg', 14, 16.0);
      ped.fireCooldown = 0.25;
    }
  }

  /**
   * 同じ車から出て同じ相手と戦っている隊員のうち、縦隊で 1 人前を歩く隊員を探す
   * @param ped - SWAT NPC
   * @returns 前の隊員（自分が先頭なら null）
   */
  private findSwatAhead(ped: NpcPedestrian): NpcPedestrian | null {
    if (!ped.sourceVehicleId || ped.state !== 'combat') return null;
    let ahead: NpcPedestrian | null = null;
    for (const other of this.pedestrians) {
      if (other === ped) return ahead;
      if (other.sourceVehicleId === ped.sourceVehicleId && isSwatFightingSameTarget(other, ped)) ahead = other;
    }
    return null;
  }

  /**
   * SWAT 隊員の一列縦隊追尾移動を実行する
   * 概要: 先頭隊員はターゲットへ接近し、後続隊員は前隊員の1.25m後方を追尾する
   * 理由: 縦隊移動ロジックを分離し updateSwatVsPlayer の複雑度を下げるため
   * @param ped - SWAT NPC
   * @param targetPlayerId - ターゲットプレイヤーID
   * @param tx - ターゲットX
   * @param ty - ターゲットY
   * @param dx - X差分
   * @param dy - Y差分
   * @param dist - 距離
   * @param moveSpeed - 移動速度
   * @param dt - 経過時間（秒）
   */
  private advanceSwatFormation(
    ped: NpcPedestrian,
    targetPlayerId: string,
    tx: number,
    ty: number,
    dx: number,
    dy: number,
    dist: number,
    moveSpeed: number,
    dt: number,
  ): void {
    const leader = this.findSwatAhead(ped);
    if (!leader) {
      if (dist > 5.0) {
        this.dodge.movePedTowards(ped, tx, ty, moveSpeed, dt, null, targetPlayerId);
      }
      return;
    }
    const followX = leader.x - Math.cos(leader.angle) * 1.25;
    const followY = leader.y - Math.sin(leader.angle) * 1.25;
    const followDist = Math.hypot(followX - ped.x, followY - ped.y);
    if (followDist > 0.35) {
      ped.angle = this.dodge.steerPedAroundObstacles(ped, followX, followY, null, leader.id);
      const stepSpd = Math.min(moveSpeed, followDist / Math.max(dt, 1 / 60));
      this.world.moveActorOnFoot(ped, Math.cos(ped.angle) * stepSpd * dt, Math.sin(ped.angle) * stepSpd * dt, false);
    }
    ped.angle = Math.atan2(dy, dx);
  }

  /**
   * FBI エージェントNPCの対プレイヤー強制降車・射撃を更新する
   * 概要: 停止車両からの強制降車、または接近してショットガン/消音SMGで攻撃する
   * 理由: エージェント固有戦術を分離し複雑度を下げるため
   * @param ped - エージェントNPC
   * @param targetPlayer - 対象プレイヤー
   * @param playerVeh - プレイヤー搭乗車両
   * @param vehSpeed - 車両速度
   * @param carSurfaceDist - 車両表面距離
   * @param tx - ターゲットX
   * @param ty - ターゲットY
   * @param dist - 距離
   * @param moveSpeed - 移動速度
   * @param dt - 経過時間（秒）
   */
  private updateAgentVsPlayer(
    ped: NpcPedestrian,
    targetPlayer: PlayerEntity,
    playerVeh: VehicleActor | null,
    vehSpeed: number,
    carSurfaceDist: number,
    tx: number,
    ty: number,
    dist: number,
    moveSpeed: number,
    dt: number,
  ): void {
    if (playerVeh && vehSpeed < 2.5) {
      this.approachToDragOut(ped, playerVeh, targetPlayer.id, dist, carSurfaceDist, moveSpeed, dt);
      return;
    }
    if (dist > 2.2) {
      this.dodge.movePedTowards(ped, tx, ty, moveSpeed, dt, null, targetPlayer.id);
    }
    if (dist <= 14.0 && ped.fireCooldown <= 0 && hasLineOfSightInMap(this.world.map, ped.x, ped.y, tx, ty)) {
      const dmg = ped.weaponId === 'shotgun' ? 28 : 16;
      this.fireNpcWeapon(ped, tx, ty, ped.weaponId, dmg, 14.0);
      ped.fireCooldown = ped.weaponId === 'shotgun' ? 0.7 : 0.22;
    }
  }

  /**
   * 汎用戦闘行動（反社勢・軍人・暴漢・非プレイヤー対象）を実行する
   * 概要: 射程外なら接近し、射程内かつ視線が通っていれば近接または銃撃を行う
   * 理由: 汎用戦闘と射程計算を分離しネスト三項演算子を排除するため
   * @param ped - 歩行NPC
   * @param tx - ターゲットX
   * @param ty - ターゲットY
   * @param dx - X差分
   * @param dy - Y差分
   * @param dist - 距離
   * @param moveSpeed - 移動速度
   * @param dt - 経過時間（秒）
   * @param targetPlayer - 対象プレイヤー
   * @param targetPed - 対象歩行NPC
   * @param targetCar - 対象車両
   */
  private executeGenericCombatAction(
    ped: NpcPedestrian,
    tx: number,
    ty: number,
    dx: number,
    dy: number,
    dist: number,
    moveSpeed: number,
    dt: number,
    targetPlayer: PlayerEntity | undefined,
    targetPed: NpcPedestrian | null,
    targetCar: VehicleActor | null,
  ): void {
    const isMelee = ped.weaponId === 'fist' || (ped.role === 'cop' && dist < 35.0);
    let range = 14.0;
    if (ped.role === 'cop' && dist >= 35.0) {
      range = Math.max(50, dist + 10);
    } else if (isMelee) {
      range = 1.8;
    }

    if (dist > range) {
      const moveAngle = this.dodge.steerPedAroundObstacles(ped, tx, ty, null, ped.targetId);
      ped.angle = moveAngle;
      this.world.moveActorOnFoot(
        ped,
        Math.cos(moveAngle) * moveSpeed * dt,
        Math.sin(moveAngle) * moveSpeed * dt,
        false,
      );
    } else if (ped.fireCooldown <= 0 && hasLineOfSightInMap(this.world.map, ped.x, ped.y, tx, ty)) {
      if (isMelee) {
        this.performNpcMeleeHit(ped, dx, dy, dist, targetPlayer, targetPed, targetCar);
      } else {
        this.fireNpcWeapon(ped, tx, ty, ped.weaponId, 10, range);
      }
      ped.fireCooldown = 0.6;
    }
  }
}
