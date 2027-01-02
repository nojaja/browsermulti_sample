import { CoherentXSorter } from '../../../../domain/math/coherentSort';
import { CRASH_DEBRIS_MIN_SPEED } from '../../../../domain/vfx/collisionDebris';
import { isBoardingVehicle } from '../../BoardingState';
import { CRIME_SCORE_WEIGHTS, VEHICLES } from '../../constants';
import type { ExplosionClass } from '../../GameTypes';
import { KillCause } from '../../rules/GameRules';
import type { VehicleActor } from '../../VehicleActor';
import type { IWorldState, PlayerEntity } from '../../WorldTypes';
import { tryAttachTrailerOnContact } from './TrailerArticulation';
import type { VehicleBuildingCollider } from './VehicleBuildingCollision';
import { isOtherLevel } from './VehicleLevels';
import {
  computeVehicleObbContact,
  computeVehicleObbObbCollision,
  computeVehiclePedestrianImpactDamage,
  VEHICLE_WRECK_DURATION_SEC,
  type VehicleObbObbCollision,
} from './VehicleObbGeometry';

/** {@link VehicleCombatAndPairResolver} がワールドに求めるもの（直接使う項目） */
export type VehiclePairCollisionAndExplosionWorld = Pick<
  IWorldState,
  | 'addCrimeScore'
  | 'damagePlayer'
  | 'forceExitVehicle'
  | 'isPointBlocked'
  | 'npcManager'
  | 'players'
  | 'recentCollisions'
  | 'recentSparks'
  | 'recentVehicleRunOvers'
  | 'rules'
  | 'triggerExplosionEvent'
  | 'vehicles'
>;

const VEHICLE_COLLISION_RESTITUTION = 0.4;
const VEHICLE_COLLISION_FRICTION = 0.3;
const VEHICLE_POSITIONAL_SLOP = 0.01;
const VEHICLE_POSITIONAL_PERCENT = 0.8;

/** 軍用車両として扱うカテゴリ集合 */
const MILITARY_VEHICLE_CATEGORIES = new Set(['tank', 'apc', 'land_roamer', 'armed_land_roamer']);

/** オープン車両（電動キックボード等）の乗員が投げ出される、相手の車両がぶつかってくる速さ [m/s] */
const KNOCK_OFF_MIN_SPEED_MPS = 2.0;
/** 投げ出されたプレイヤーが動けない時間 [秒] */
const KNOCK_OFF_STUN_SEC = 2.0;
/** 投げ出された直後、同じ車両にすぐ轢かれないようにする時間 [秒] */
const KNOCK_OFF_RAM_GRACE_SEC = 1.0;

/** 衝突した NPC 車両が操作不能になる時間 [秒] */
const NPC_COLLISION_RECOIL_SEC = 0.16;

/**
 * 衝突した NPC 車両を短時間だけ操作不能にする（爆発済みなら何もしない）。
 * @param v 衝突した車両
 */
function startNpcRecoil(v: VehicleActor): void {
  if (v.exploded || !v.isNpc) return;
  v.collisionRecoilTimer = Math.max(v.collisionRecoilTimer ?? 0, NPC_COLLISION_RECOIL_SEC);
}

/**
 * 車両同士のOBB力積衝突・ダメージ計算、対プレイヤー轢殺、および車両爆発処理を担当するリゾルバ。
 */
export class VehicleCombatAndPairResolver {
  private readonly vehicleDamageCooldowns = new Map<string, number>();
  private readonly nonTrainVehiclesBuf: VehicleActor[] = [];
  /** 前ティックの並びを使って車両を X 座標順に並べる */
  private readonly vehicleSorter = new CoherentXSorter<VehicleActor>((v) => v.x);

  /**
   * 車両衝突・爆発リゾルバの初期化。
   * @param world ワールド状態インターフェース
   * @param buildingCollider 車両対建物衝突ソルバ
   */
  constructor(
    private readonly world: VehiclePairCollisionAndExplosionWorld,
    private readonly buildingCollider: VehicleBuildingCollider,
  ) {}

  /**
   * プレイヤーを法線方向へずらす（移動先が塞がれていれば動かさない）。
   * @param target 対象プレイヤー
   * @param nx 法線X
   * @param ny 法線Y
   * @param dist 移動距離 [m]
   */
  private shovePlayer(target: PlayerEntity, nx: number, ny: number, dist: number): void {
    const x = target.x + nx * dist;
    const y = target.y + ny * dist;
    if (this.world.isPointBlocked(x, y, target.radius)) return;
    target.x = x;
    target.y = y;
  }

  /**
   * 車両と単一プレイヤーの接触・轢殺処理。
   * OBB接触時にプレイヤーを外周へ押し出し、高速衝突時は轢殺ダメージとノックバックを適用する。
   * resolveVehiclePlayerRamming の認知的複雑度を10以下に抑えるため分離している。
   * @param v 対象車両
   * @param target 対象プレイヤー
   * @param speed 車両の現在速度
   * @returns 轢殺ダメージが発生した場合は true
   */
  private handleVehiclePlayerContact(v: VehicleActor, target: PlayerEntity, speed: number): boolean {
    const contact = computeVehicleObbContact(target.x, target.y, target.radius, v);
    if (!contact.hit) return false;

    this.shovePlayer(target, contact.nx, contact.ny, contact.penetration);
    if ((target.vehicleRamCooldown ?? 0) > 0) return false;

    const dmg = computeVehiclePedestrianImpactDamage(v, contact.damageNx, contact.damageNy, target.stunTimer > 0);
    if (dmg <= 0) return false;

    this.world.damagePlayer(target.id, dmg, v.driverId, KillCause.VEHICLE_RAM, 'vehicle_ram');
    this.world.recentVehicleRunOvers.push({ x: target.x, y: target.y, speed });
    target.vehicleRamCooldown = 0.45;
    this.shovePlayer(target, contact.nx, contact.ny, 0.6);
    v.tireCoat = 2;
    return true;
  }

  /**
   * 車両がはねる対象になるプレイヤーか。この車両に乗り降りしている途中の人は含めない。
   * @param v 車両
   * @param target プレイヤー
   * @param carTopZ 車両の上面の高さ
   * @returns 対象なら true
   */
  private isRammablePlayer(v: VehicleActor, target: PlayerEntity, carTopZ: number): boolean {
    if (!target.alive || target.vehicleId || target.id === v.driverId) return false;
    return target.z < carTopZ - 0.1 && !isOtherLevel(target.z, v.z) && !isBoardingVehicle(target.boarding, v);
  }

  /**
   * 車両対プレイヤー轢殺解決。
   * 車両と各プレイヤーの接触判定・押し出し・轢殺ダメージを実行し、血痕タイヤ汚れを更新する。
   * 車両走行中の対人衝突処理を1ステップにまとめるため。
   * @param v 対象車両
   */
  resolveVehiclePlayerRamming(v: VehicleActor): void {
    const speed = Math.sqrt(v.vx * v.vx + v.vy * v.vy);
    const spec = VEHICLES[v.category];
    const carTopZ = v.z + spec.heightMeters;
    const boundPad = (spec.lengthMeters + spec.widthMeters) * 0.5 + 1.0;
    let rammed = false;

    for (const target of this.world.players.values()) {
      if (!this.isRammablePlayer(v, target, carTopZ)) continue;
      if (Math.abs(target.x - v.x) > boundPad || Math.abs(target.y - v.y) > boundPad) continue;
      if (this.handleVehiclePlayerContact(v, target, speed)) {
        rammed = true;
      }
    }

    if (!rammed && v.tireCoat === 2 && speed > 0.5) {
      v.tireCoat = 0;
    }
  }

  /**
   * 車両間衝突クールダウン減衰処理。
   * 同一車両ペアの連続ダメージを防ぐクールダウンマップを1ティック分減算する。
   * resolveVehicleCollisions の複雑度を下げるため分離している。
   * @param dtApprox 1ティック近似時間（秒）
   */
  private decayVehicleDamageCooldowns(dtApprox: number): void {
    for (const [key, cd] of this.vehicleDamageCooldowns.entries()) {
      if (cd <= dtApprox) this.vehicleDamageCooldowns.delete(key);
      else this.vehicleDamageCooldowns.set(key, cd - dtApprox);
    }
  }

  /**
   * 車両ペア衝突時の力積・回転角速度適用。
   * 接触点での相対速度から法線力積（反発）と接線力積（クーロン摩擦）を算出し、
   * 質量・慣性モーメントに応じて両車両の速度および角速度(omega)を更新する。
   * resolveVehicleCollisions の分岐を分離して複雑度を10以下に抑えるため切り出している。
   * @param a 車両A
   * @param b 車両B
   * @param col OBB衝突結果
   * @param massA 車両Aの質量
   * @param massB 車両Bの質量
   */
  private applyVehiclePairImpulse(
    a: VehicleActor,
    b: VehicleActor,
    col: VehicleObbObbCollision,
    massA: number,
    massB: number,
  ): void {
    const { nx, ny, contactX, contactY } = col;
    const rAx = contactX - a.x;
    const rAy = contactY - a.y;
    const rBx = contactX - b.x;
    const rBy = contactY - b.y;

    const vContactAx = a.vx - a.omega * rAy;
    const vContactAy = a.vy + a.omega * rAx;
    const vContactBx = b.vx - b.omega * rBy;
    const vContactBy = b.vy + b.omega * rBx;

    const rvx = vContactBx - vContactAx;
    const rvy = vContactBy - vContactAy;
    const vn = rvx * nx + rvy * ny;
    if (vn >= -0.05) return;

    const specA = VEHICLES[a.category];
    const specB = VEHICLES[b.category];
    const invMassA = 1 / massA;
    const invMassB = 1 / massB;
    const invInertiaA = 12 / (massA * (specA.lengthMeters ** 2 + specA.widthMeters ** 2));
    const invInertiaB = 12 / (massB * (specB.lengthMeters ** 2 + specB.widthMeters ** 2));

    const rACrossN = rAx * ny - rAy * nx;
    const rBCrossN = rBx * ny - rBy * nx;
    const denomN = invMassA + invMassB + rACrossN * rACrossN * invInertiaA + rBCrossN * rBCrossN * invInertiaB;
    const jn = (-(1 + VEHICLE_COLLISION_RESTITUTION) * vn) / denomN;

    const tx = -ny;
    const ty = nx;
    const vt = rvx * tx + rvy * ty;
    const rACrossT = rAx * ty - rAy * tx;
    const rBCrossT = rBx * ty - rBy * tx;
    const denomT = invMassA + invMassB + rACrossT * rACrossT * invInertiaA + rBCrossT * rBCrossT * invInertiaB;
    const maxJt = VEHICLE_COLLISION_FRICTION * jn;
    const jt = Math.max(-maxJt, Math.min(maxJt, -vt / denomT));

    const jx = jn * nx + jt * tx;
    const jy = jn * ny + jt * ty;
    a.vx -= jx * invMassA;
    a.vy -= jy * invMassA;
    b.vx += jx * invMassB;
    b.vy += jy * invMassB;
    a.omega -= (rAx * jy - rAy * jx) * invInertiaA;
    b.omega += (rBx * jy - rBy * jx) * invInertiaB;

    if (-vn > 0.8) {
      startNpcRecoil(a);
      startNpcRecoil(b);
    }
  }

  /**
   * 非戦車車両への衝突ダメージ適用。
   * 車両の進行方向と衝突法線の整合度および車体強度に応じてHPを減算する。
   * applyVehiclePairDamage の認知的複雑度を10以下に抑えるため分離している。
   * @param v ダメージを受ける車両
   * @param dirX 衝突法線X成分（車両から外側向き）
   * @param dirY 衝突法線Y成分（車両から外側向き）
   * @param approachSpeed 接近速度
   * @param massRatio 質量配分比
   */
  private applyDirectionalCollisionDamage(
    v: VehicleActor,
    dirX: number,
    dirY: number,
    approachSpeed: number,
    massRatio: number,
  ): void {
    if (v.category === 'tank') return;
    const spd = Math.hypot(v.vx, v.vy);
    const align = spd > 0.1 ? Math.max(0.25, (v.vx * dirX + v.vy * dirY) / spd) : 1.0;
    v.hp -= approachSpeed * 0.9 * align * massRatio * VEHICLES[v.category].antiStrength;
  }

  /**
   * 車両同士の衝突の破片イベント（visual_update_daytime_tokyo.md §8.3）
   * 両車の平均速度に、それぞれが押し戻される向きを足した向きへ、各車の車体色の破片を飛ばす。
   * @param a 車両A（法線の始点側）
   * @param b 車両B
   * @param col OBB衝突結果（法線は A → B）
   * @param approachSpeed 接近速度 [m/秒]
   */
  private pushCrashDebrisEvents(
    a: VehicleActor,
    b: VehicleActor,
    col: VehicleObbObbCollision,
    approachSpeed: number,
  ): void {
    if (approachSpeed < CRASH_DEBRIS_MIN_SPEED) return;
    const avgX = (a.vx + b.vx) * 0.5;
    const avgY = (a.vy + b.vy) * 0.5;
    const push = approachSpeed * 0.5;
    for (const [v, sign] of [
      [a, -1],
      [b, 1],
    ] as const) {
      this.world.recentSparks.push({
        x: col.contactX,
        y: col.contactY,
        vx: avgX + col.nx * push * sign,
        vy: avgY + col.ny * push * sign,
        paintHex: VEHICLES[v.category].colorHex,
        kind: 'crash_debris',
        impact: approachSpeed,
        z: v.z,
      });
    }
  }

  /**
   * 戦車衝突時の非戦車車両即破処理。
   * 衝突ペアの一方のみが戦車である場合、相手車両のHPを0にして即座に破壊対象とする。
   * applyVehiclePairDamage の認知的複雑度を10以下に抑えるため分離している。
   * @param a 車両A
   * @param b 車両B
   * @returns 戦車による即破が適用された場合は true
   */
  private tryApplyTankCollisionKill(a: VehicleActor, b: VehicleActor): boolean {
    const aIsTank = a.category === 'tank';
    if (aIsTank === (b.category === 'tank')) return false;
    (aIsTank ? b : a).hp = 0;
    return true;
  }

  /**
   * 車両ペア衝突時のダメージ・物理モード遷移適用。
   * 高速衝突時のNPC物理モード切替・ペア別クールダウン管理・戦車即死および通常ダメージを処理する。
   * resolveVehicleCollisions のダメージ計算を切り出して複雑度を下げるため実装している。
   * @param a 車両A
   * @param b 車両B
   * @param col OBB衝突結果
   * @param approachSpeed 接近速度
   * @param ratioA 車両Aの質量配分比
   * @param ratioB 車両Bの質量配分比
   */
  private applyVehiclePairDamage(
    a: VehicleActor,
    b: VehicleActor,
    col: VehicleObbObbCollision,
    approachSpeed: number,
    ratioA: number,
    ratioB: number,
  ): void {
    const { nx, ny, contactX, contactY } = col;
    this.world.recentCollisions.push({ x: contactX, y: contactY, speed: approachSpeed });
    if (a.exploded || b.exploded) return;

    const pairKey = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
    if (this.vehicleDamageCooldowns.has(pairKey)) return;
    this.vehicleDamageCooldowns.set(pairKey, 0.25);
    this.pushCrashDebrisEvents(a, b, col, approachSpeed);

    if (this.tryApplyTankCollisionKill(a, b)) return;

    this.applyDirectionalCollisionDamage(a, nx, ny, approachSpeed, ratioA);
    this.applyDirectionalCollisionDamage(b, -nx, -ny, approachSpeed, ratioB);
  }

  /**
   * 車両ペア間のOBB衝突解決。
   * 広域カリング・SAT判定・質量比押し出し・建物再補正・反発・ダメージを順次実行する。
   * resolveVehicleCollisions の二重ループ本体を分離して複雑度を抑えるため切り出している。
   * @param a 車両A
   * @param b 車両B
   */
  private resolveVehiclePair(a: VehicleActor, b: VehicleActor): void {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    if (dx * dx + dy * dy > 256.0 || isOtherLevel(a.z, b.z)) return;
    // 連結中のトラクタヘッドとセミトレーラ同士はジョイントで拘束しているため衝突解決しない
    if (a.attachedTrailerId === b.id || b.attachedTrailerId === a.id) return;

    // 特殊キー非押下で接続部同士が接触した未連結トラクタ・トレーラは押し戻さずに連結する
    if (tryAttachTrailerOnContact(a, b)) return;

    const col = computeVehicleObbObbCollision(a, b, a.vx - b.vx, a.vy - b.vy);
    if (!col.hit || col.penetration <= 0.0005) return;

    const approachSpeed = (a.vx - b.vx) * col.nx + (a.vy - b.vy) * col.ny;
    // 力積で速度が変わる前に、それぞれが相手へぶつかっていった速さを控える
    const strikeSpeedA = a.vx * col.nx + a.vy * col.ny;
    const strikeSpeedB = -(b.vx * col.nx + b.vy * col.ny);
    const massA = a.getEffectiveMassRatio();
    const massB = b.getEffectiveMassRatio();
    const invMassA = 1 / massA;
    const invMassB = 1 / massB;
    const totalMass = massA + massB;
    const ratioA = massB / totalMass;
    const ratioB = massA / totalMass;

    const corrMag =
      (Math.max(col.penetration - VEHICLE_POSITIONAL_SLOP, 0) / (invMassA + invMassB)) * VEHICLE_POSITIONAL_PERCENT;
    a.x -= col.nx * corrMag * invMassA;
    a.y -= col.ny * corrMag * invMassA;
    b.x += col.nx * corrMag * invMassB;
    b.y += col.ny * corrMag * invMassB;
    this.buildingCollider.resolveVehicleBuildingCollisions(a, false);
    this.buildingCollider.resolveVehicleBuildingCollisions(b, false);

    this.applyVehiclePairImpulse(a, b, col, massA, massB);
    if (approachSpeed > 3) {
      this.applyVehiclePairDamage(a, b, col, approachSpeed, ratioA, ratioB);
    }
    this.knockOffOpenRider(a, strikeSpeedB);
    this.knockOffOpenRider(b, strikeSpeedA);
  }

  /**
   * 車両にぶつけられたオープン車両（電動キックボード等）の乗員を、引きずり降ろされた状態で強制的に降ろす。
   * 自分から止まっている車両へ当たっただけでは降ろさない。
   * @param v ぶつけられた車両
   * @param strikeSpeed 相手の車両がぶつかってきた速さ [m/s]
   */
  private knockOffOpenRider(v: VehicleActor, strikeSpeed: number): void {
    if (!v.spec?.openRider || !v.driverId || v.exploded || strikeSpeed < KNOCK_OFF_MIN_SPEED_MPS) return;
    const rider = this.world.players.get(v.driverId);
    if (!rider) {
      this.world.npcManager.knockOffRider(v);
      return;
    }
    this.world.forceExitVehicle(rider.id, KNOCK_OFF_STUN_SEC);
    rider.vehicleRamCooldown = Math.max(rider.vehicleRamCooldown, KNOCK_OFF_RAM_GRACE_SEC);
  }

  /**
   * 全車両間衝突一括解決。
   * 列車を除く全車両を X 軸ソート＋スイープ法で絞り込み、近傍ペアに対してOBB衝突判定・押し出し・反発・ダメージ解決を実行する。
   * 1ティック内の車両同士の重なりと衝突応答を O(N^2) を避けつつ解決するため。
   */
  resolveVehicleCollisions(): void {
    this.decayVehicleDamageCooldowns(1 / 60);
    const list = this.nonTrainVehiclesBuf;
    list.length = 0;
    for (const v of this.world.vehicles.values()) {
      if (v.category !== 'train') list.push(v);
    }
    this.vehicleSorter.sort(list);
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      const maxX = a.x + 16.0;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.x > maxX) break;
        this.resolveVehiclePair(a, b);
      }
    }
  }

  /**
   * 車両爆発時の犯罪スコア加算。
   * 破壊された車両カテゴリに応じた犯罪スコアを犯人プレイヤーへ加算する。
   * explodeVehicle の分岐と複雑度を削減するため切り出している。
   * @param v 爆発した車両
   * @param culpritId 攻撃者ID
   * @param driverId 運転者ID
   */
  private addVehicleExplosionCrimeScore(v: VehicleActor, culpritId: string | null, driverId: string | null): void {
    if (!culpritId || culpritId === driverId || !this.world.rules.config.copsEnabled) return;

    let score: number = CRIME_SCORE_WEIGHTS.civilianVehicleExplode;
    if (v.category === 'police') score = CRIME_SCORE_WEIGHTS.policeCarExplode;
    else if (v.category === 'swat') score = CRIME_SCORE_WEIGHTS.swatVehicleExplode;
    else if (v.category === 'agent_car') score = CRIME_SCORE_WEIGHTS.agentVehicleExplode;
    else if (MILITARY_VEHICLE_CATEGORIES.has(v.category)) score = CRIME_SCORE_WEIGHTS.militaryVehicleExplode;

    this.world.addCrimeScore(culpritId, score, v.x, v.y);
  }

  /**
   * 車両爆発時の乗車ドライバー即死処理。
   * 爆発時に運転席にいる生存プレイヤーの無敵・アーマーを解除し焦げ状態にして即死させる。
   * explodeVehicle の認知的複雑度を10以下に抑えるため分離している。
   * @param driverId 運転者ID
   * @param culpritId 攻撃者ID
   */
  private killDriverOnExplosion(driverId: string | null, culpritId: string | null): void {
    if (!driverId) return;
    const driver = this.world.players.get(driverId);
    if (!driver?.alive) return;

    driver.invulnTimer = 0;
    driver.armor = 0;
    driver.isCharred = true;
    const killAttacker = culpritId ?? driverId;
    const killCause = culpritId && culpritId !== driverId ? KillCause.WEAPON : KillCause.SUICIDE_OR_COP;
    this.world.damagePlayer(driver.id, 999, killAttacker, killCause, 'vehicle_explosion');
  }

  /**
   * 車両爆発処理。
   * 指定車両を爆発済み状態へ遷移させ、運転手の即死処理・NPC通知・犯罪スコア加算・爆発イベント発生を行う。
   * 車両HP0やカーボム起爆などあらゆる車両爆発の最終処理を統一するため。
   * @param v 爆発させる車両エンティティ
   * @param explosionClass 爆発規模クラス
   * @param attackerId 爆発を引き起こした攻撃者ID
   * @param carBomb 車爆弾として扱うか（省略時は EXPLODE_LARGE なら車爆弾）
   */
  explodeVehicle(
    v: VehicleActor,
    explosionClass: ExplosionClass = 'EXPLODE_NORMAL',
    attackerId: string | null = null,
    carBomb: boolean = explosionClass === 'EXPLODE_LARGE',
  ): void {
    if (v.exploded) return;
    v.exploded = true;
    v.wreckTimer = VEHICLE_WRECK_DURATION_SEC;
    v.chainExplosionTimer = 0;
    v.bombTimer = 0;
    v.burnGraceTimer = 0;
    v.isSmoking = false;
    v.isBurning = false;
    v.onFire = false;
    v.honking = false;
    v.sirenActive = false;
    v.hp = 0;
    const culpritId = attackerId ?? v.lastDamageBy ?? null;
    const driverId = v.driverId;
    this.killDriverOnExplosion(driverId, culpritId);
    this.world.npcManager.handleVehicleExploded(v);
    this.addVehicleExplosionCrimeScore(v, culpritId, driverId);

    const resolvedClass: ExplosionClass =
      v.category === 'tank' || v.category === 'truck' ? 'EXPLODE_LARGE' : explosionClass;
    this.world.triggerExplosionEvent(
      v.x,
      v.y,
      resolvedClass,
      120,
      culpritId ?? driverId,
      carBomb ? KillCause.CAR_BOMB : KillCause.WEAPON,
      v.z,
      undefined,
      carBomb ? 'car_bomb' : 'vehicle_explosion',
    );
  }
}
