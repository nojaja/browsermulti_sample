import { type CharacterActor, PlayerActor } from '../../CharacterActor';
import { EXPLOSION_SPECS, VEHICLES } from '../../constants';
import type { ExplosionClass } from '../../GameTypes';
import { KillCause } from '../../rules/GameRules';
import type { VehicleActor } from '../../VehicleActor';
import type { ExplosionEvent, FireZone, IWorldState, NpcPedestrian, PlayerEntity } from '../../WorldTypes';
import { isAboveStreet, isOtherLevel, reachesLevel } from '../vehicle/VehicleLevels';
import type { DamageAndCrimeResolver } from './DamageAndCrimeResolver';

/** {@link FireAndExplosionSystem} がワールドに求めるもの（直接使う項目） */
export type FireAndExplosionSystemWorld = Pick<
  IWorldState,
  | 'allocateEntityId'
  | 'allocateNumericSeq'
  | 'fireZones'
  | 'getGroundElevationAt'
  | 'npcManager'
  | 'players'
  | 'recentExplosions'
  | 'recentMolotovImpacts'
  | 'vehicles'
>;

/** 爆発・小爆発の「ほぼ中心」とみなす最大半径 [m] */
const EXPLOSION_CORE_RADIUS_MAX = 1.5;
/** 爆発半径に対する中心即死圏の比率 */
const EXPLOSION_CORE_RADIUS_RATIO = 0.3;
/** 爆心直撃時に真上へ吹っ飛ばす鉛直初速 [m/s]（重力 18.0 m/s² で最高高度約 18.1m / 滞空約 2.83s） */
const EXPLOSION_CORE_LAUNCH_VZ = 25.5;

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
 * 火炎瓶起爆・炎ゾーン延焼・燃焼 DoT・爆発イベントおよび爆風物理を担当するシステム。
 */
export class FireAndExplosionSystem {
  /** 毎ティックの炎上の更新で集める相手（作り直さず使い回す） */
  private readonly burnTargetsBuf: CharacterActor[] = [];

  /**
   * 火災・爆発システムの初期化。
   * @param world ワールド状態インターフェース
   * @param damageResolver ダメージ・犯罪リゾルバ
   */
  constructor(
    private readonly world: FireAndExplosionSystemWorld,
    private readonly damageResolver: DamageAndCrimeResolver,
  ) {}

  /**
   * 火炎瓶炸裂範囲内のアクター（歩行者・徒歩プレイヤー）へ延焼を適用する。
   * @param x 炸裂X座標
   * @param y 炸裂Y座標
   * @param radiusSq 延焼半径の2乗
   * @param deckZ 炸裂した段の床版の高さ [m]（街で起きたものは無し）
   */
  private igniteMolotovActors(x: number, y: number, radiusSq: number, deckZ: number | undefined): void {
    for (const actor of this.collectBurnableActors()) {
      const dx = actor.x - x;
      const dy = actor.y - y;
      if (dx * dx + dy * dy > radiusSq || !reachesLevel(this.world, { x, y }, deckZ, actor)) continue;
      actor.onFire = true;
      actor.fireTimer = 5.0;
    }
  }

  /**
   * 火炎瓶の炸裂処理。
   * 炎ゾーンを生成し、範囲内の車両および徒歩アクターへ延焼を適用する。
   * 投擲物爆発処理から火炎瓶固有の延焼ロジックを分離するため。
   * @param x 炸裂X座標
   * @param y 炸裂Y座標
   * @param ownerId 投擲者プレイヤーID
   * @param deckZ 炸裂した段の床版の高さ [m]（街で起きたものは無し）
   */
  detonateMolotov(x: number, y: number, ownerId: string | null, deckZ?: number): void {
    const radius = 3.5;
    this.world.recentMolotovImpacts.push({ x, y });
    this.spawnFireZone(x, y, radius, 5.0, ownerId, false, 'molotov', deckZ);
    for (const v of this.world.vehicles.values()) {
      if (!v.exploded && Math.hypot(v.x - x, v.y - y) <= radius && reachesLevel(this.world, { x, y }, deckZ, v)) {
        v.onFire = true;
      }
    }
    this.igniteMolotovActors(x, y, radius * radius, deckZ);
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
   * @param deckZ 燃えている段の床版の高さ [m]（街で起きたものは無し）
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
    deckZ?: number,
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
      deckZ,
    };
    this.world.fireZones.push(fz);
    return fz;
  }

  /**
   * 炎上対象アクター収集。
   * 生存中の歩行者および徒歩プレイヤーを共通の CharacterActor 配列にまとめる。
   * updateBurningEntities の配列収集と複雑度を分離するため切り出している。
   * @param actors 集める先（中身は空にしてから使う）
   * @returns 炎上処理対象アクター配列
   */
  private collectBurnableActors(actors: CharacterActor[] = []): CharacterActor[] {
    actors.length = 0;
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
      if (!other.alive || other.id === source.id || other.onFire || isOtherLevel(source.z, other.z)) continue;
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
      this.damageResolver.damagePlayer(actor.id, 12 * dt, actor.lastDamageBy, KillCause.WEAPON);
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
    const actors = this.collectBurnableActors(this.burnTargetsBuf);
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
      if (!reachesLevel(this.world, fz, fz.deckZ, actor)) continue;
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
      if (!reachesLevel(this.world, fz, fz.deckZ, v)) continue;
      v.onFire = true;
      if (fz.ownerId && !v.lastDamageBy) v.lastDamageBy = fz.ownerId;
    }
  }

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
    this.damageResolver.damagePlayer(p.id, maxDamage * falloff, ownerId, cause, detail);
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
   * @param onDeck 高架の上の爆発か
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
    onDeck: boolean,
    detail?: string,
  ): void {
    const coreRadius = computeExplosionCoreRadius(radius);
    for (const p of this.world.players.values()) {
      if (isAboveStreet(this.world, p) !== onDeck) continue;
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
   * @param onDeck 高架の上の爆発か
   */
  private applyExplosionToPedestrians(
    x: number,
    y: number,
    radius: number,
    maxDamage: number,
    ownerId: string | null,
    onDeck: boolean,
  ): void {
    const coreRadius = computeExplosionCoreRadius(radius);
    for (const ped of this.world.npcManager.pedestrians) {
      if (!ped.alive) continue;
      const d = Math.hypot(ped.x - x, ped.y - y);
      if (d > radius || isAboveStreet(this.world, ped) !== onDeck) continue;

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
      this.damageResolver.reportLawEnforcementVehicleAttack(v, ownerId);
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
   * @param onDeck 高架の上の爆発か
   */
  private applyExplosionToVehicles(
    x: number,
    y: number,
    radius: number,
    maxDamage: number,
    impulseBase: number,
    ownerId: string | null,
    onDeck: boolean,
  ): void {
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || isAboveStreet(this.world, v) !== onDeck) continue;
      this.applyExplosionToSingleVehicle(v, x, y, radius, maxDamage, impulseBase, ownerId);
    }
  }

  /**
   * 爆発イベント生成・爆風適用処理。
   * 爆発エフェクト通知とNPC警戒通知を発行し、周囲のプレイヤー・歩行者・車両へ爆風ダメージと吹き飛びを適用する。
   * 武器着弾や車両爆発などあらゆる爆発現象を共通パイプラインで処理するため。
   * @param params 爆発パラメータ
   * @param params.x 爆心地X座標
   * @param params.y 爆心地Y座標
   * @param params.explosionClass 爆発規模クラス
   * @param params.maxDamage 中心最大ダメージ
   * @param params.ownerId 起爆者プレイヤーID
   * @param params.cause キル要因
   * @param params.z 爆心地Z高度
   * @param params.overrideRadius 爆発半径の上書き値（省略時はクラス規定値）
   * @param params.detail キル詳細キー
   * @returns 生成された爆発イベント
   */
  dispatchExplosion(params: {
    x: number;
    y: number;
    explosionClass: ExplosionClass;
    maxDamage: number;
    ownerId: string | null;
    cause?: KillCause;
    z?: number;
    overrideRadius?: number;
    detail?: string;
  }): ExplosionEvent {
    const {
      x,
      y,
      explosionClass,
      maxDamage,
      ownerId,
      cause = KillCause.WEAPON,
      z = 0,
      overrideRadius,
      detail,
    } = params;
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
    // 高架の上の爆発は上だけ、街の爆発は街だけに届く（npc_vehicle_ai.md §7.7）
    const onDeck = params.z !== undefined && isAboveStreet(this.world, evt);
    this.world.npcManager.notifyDangerEvent(x, y, 'explosion', ownerId, onDeck);

    const impulseByClass: Record<ExplosionClass, number> = {
      EXPLODE_LARGE: 16,
      EXPLODE_SMALL: 8,
      EXPLODE_NORMAL: 12,
      EXPLODE_NO_RING: 12,
    };
    const impulseBase = impulseByClass[explosionClass];

    this.applyExplosionToPlayers(x, y, radius, maxDamage, impulseBase, ownerId, cause, onDeck, detail);
    this.applyExplosionToPedestrians(x, y, radius, maxDamage, ownerId, onDeck);
    this.applyExplosionToVehicles(x, y, radius, maxDamage, impulseBase, ownerId, onDeck);
    return evt;
  }

  /**
   * 簡易爆発呼び出しヘルパー。
   * 半径指定ありの爆発イベントを内部的に発生させる。
   * 地雷起爆などの爆発処理を簡潔に呼び出すため。
   * @param x 爆心地X座標
   * @param y 爆心地Y座標
   * @param radius 爆発半径
   * @param maxDamage 中心最大ダメージ
   * @param ownerId 起爆者プレイヤーID
   * @param cause キル要因
   * @param explosionClass 爆発規模クラス
   * @param detail キル詳細キー
   * @param z 爆心地の高さ [m]（街の地面なら省略）
   */
  triggerExplosion(
    x: number,
    y: number,
    radius: number,
    maxDamage: number,
    ownerId: string | null,
    cause: KillCause,
    explosionClass: ExplosionClass = 'EXPLODE_NORMAL',
    detail?: string,
    z?: number,
  ): void {
    this.dispatchExplosion({
      x,
      y,
      explosionClass,
      maxDamage,
      ownerId,
      cause,
      overrideRadius: radius,
      detail,
      z,
    });
  }
}
