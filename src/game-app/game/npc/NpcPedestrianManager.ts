import { vectorLength } from '../../../domain/math/scalar';
import { boardingWorldToLocal } from '../../../domain/vfx/vehicleBoardingMotion';
import { type BiomeSpawnConfig, type MapZone, TileType } from '../../../map/MapData';
import { NpcPedestrianActor } from '../CharacterActor';
import {
  PARAMEDIC_REVIVE_INTERVAL_SEC,
  PARAMEDIC_REVIVE_SUCCESS_RATE,
  PED_DESPAWN_DISTANCE,
  PEDESTRIAN_CORPSE_DURATION_SEC,
  POLICE_DESPAWN_DISTANCE,
} from '../config/npcConfig';
import { CRIME_SCORE_WEIGHTS, WEAPONS, type WeaponId } from '../constants';
import { distanceToPopulationAnchor } from '../PopulationAnchors';
import { beginEjected, beginEnter, beginExit, stepBoarding } from '../systems/vehicle/VehicleBoarding';
import { isAboveStreet } from '../systems/vehicle/VehicleLevels';
import { computeVehicleObbContact } from '../systems/VehiclePhysicsSystem';
import {
  createOccupant,
  pedNumericIdOf,
  pedRoleOfDriver,
  placeOutside,
  seatNpcDriver,
  seatPassenger,
} from '../VehicleOccupants';
import type {
  NpcPedestrian,
  INpcVehicleManager as NpcVehicleManager,
  PlayerEntity,
  VehicleActor,
  IWorldState as WorldState,
} from '../WorldTypes';
import { createCivilianDriverAi } from './civilianDriverAi';
import type { NpcDriverRole, NpcPedRole } from './NpcTypes';
import { PedestrianCombatAi } from './pedestrian/PedestrianCombatAi';
import { PedestrianSpatialDodge } from './pedestrian/PedestrianSpatialDodge';
import { PedestrianWalkAndCarTheft } from './pedestrian/PedestrianWalkAndCarTheft';
import {
  CORPSE_NOTICE_RADIUS,
  canCivilianFlee,
  DANGER_NOTICE_RADIUS,
  FLEE_RECOVER_DISTANCE,
  FLEE_SPEED,
  startCivilianFlee,
} from './PedestrianRoadRules';
import { isOutsidePlayableAndInvisible } from './RoadNavigation';

/**
 * 銃声か（銃の発砲。素手・投擲武器・消音銃は銃声にならない）
 * @param weaponId - 武器
 * @param isSilenced - 消音で撃ったか
 * @returns 銃声なら true
 */
function isGunshot(weaponId: WeaponId, isSilenced?: boolean): boolean {
  const spec = WEAPONS[weaponId];
  return weaponId !== 'fist' && !isSilenced && !spec?.isSilenced && !spec?.isThrowable;
}

/**
 * 2 点の距離が半径以内か（全歩行者を毎フレーム調べるので、2 乗のまま比べる）
 * @param p - 点
 * @param p.x - X座標
 * @param p.y - Y座標
 * @param x - もう一方のX座標
 * @param y - もう一方のY座標
 * @param radius - 半径 [m]
 * @returns 半径以内なら true
 */
function isWithinRadius(p: { x: number; y: number }, x: number, y: number, radius: number): boolean {
  const dx = p.x - x;
  const dy = p.y - y;
  return dx * dx + dy * dy <= radius * radius;
}

const PED_TO_DRIVER_ROLE: Partial<Record<NpcPedRole, NpcDriverRole>> = {
  hansya_member: 'hansya',
  paramedic: 'paramedic',
  firefighter: 'firefighter',
};

const PED_KILL_CRIME_SCORE: Partial<Record<NpcPedRole, number>> = {
  cop: CRIME_SCORE_WEIGHTS.copKill,
  swat_trooper: CRIME_SCORE_WEIGHTS.swatKill,
  agent: CRIME_SCORE_WEIGHTS.agentKill,
  soldier: CRIME_SCORE_WEIGHTS.militaryKill,
};

const RETALIATE_PED_ROLES = new Set<NpcPedRole>(['cop', 'swat_trooper', 'agent', 'soldier', 'hansya_member']);
const POLICE_PED_ROLES = new Set<NpcPedRole>(['cop', 'swat_trooper', 'agent', 'soldier']);
/** 平常歩行の停滞判定距離 [m] */
const PED_STUCK_RADIUS_METERS = 0.5;
/** 平常歩行の停滞判定時間 [s] */
const PED_STUCK_INTERVAL_SEC = 1.5;
/** 停滞脱出の最大リトライ回数（超過かつ視界外でデスポーン） */
const PED_STUCK_MAX_RETRIES = 3;
/** 往復したままの停滞を調べる間隔 [s] */
const PED_NO_PROGRESS_INTERVAL_SEC = 6;
/** 上の間隔で、進んでいるとみなす正味の移動距離 [m] */
const PED_NO_PROGRESS_METERS = 1.5;
/** 壁にめり込んだとき、空いた位置を探す距離 [m]（近い順） */
const PED_PUSH_OUT_METERS: readonly number[] = [0.25, 0.5, 0.75, 1, 1.25, 1.5];
/** 壁にめり込んだとき、空いた位置を探す向きの数 */
const PED_PUSH_OUT_DIRECTIONS = 16;
/** 脱出方向候補のオフセット角（8方向・交互） */
const PED_ESCAPE_OFFSETS: readonly number[] = [
  Math.PI / 2,
  -Math.PI / 2,
  Math.PI * 0.75,
  -Math.PI * 0.75,
  Math.PI,
  Math.PI / 4,
  -Math.PI / 4,
  0,
];

/**
 * NPC 歩行者の生成・ダメージ・死亡・車両乗降排出・歩行/戦闘/蘇生/強奪 AI を担当するマネージャー。
 */
/** 停滞の見張り（基準点からの移動距離と、続けて停滞とみなした回数） */
interface StuckWatch {
  x: number;
  y: number;
  timer: number;
  retries: number;
}

/** 歩行者の停滞の状態 */
interface PedStuckState {
  /** ほとんど動けない停滞 */
  still: StuckWatch;
  /** 小刻みに動くが、往復して正味では進まない停滞 */
  progress: StuckWatch;
}

/**
 * 今の位置を基準に、停滞の見張りを始める
 * @param ped - 歩行NPC
 * @returns 停滞の見張り
 */
function startStuckWatch(ped: NpcPedestrian): StuckWatch {
  return { x: ped.x, y: ped.y, timer: 0, retries: 0 };
}

/**
 * ほとんど動けない停滞を見張る（0.5m 動けばその場で数え直す）
 * @param watch - 停滞の見張り
 * @param ped - 歩行NPC
 * @param dt - 経過時間（秒）
 * @returns 停滞とみなしたら true
 */
function watchStandstill(watch: StuckWatch, ped: NpcPedestrian, dt: number): boolean {
  if (vectorLength(ped.x - watch.x, ped.y - watch.y) >= PED_STUCK_RADIUS_METERS) {
    Object.assign(watch, startStuckWatch(ped));
    return false;
  }
  watch.timer += dt;
  if (watch.timer < PED_STUCK_INTERVAL_SEC) return false;
  watch.timer = 0;
  watch.retries += 1;
  return true;
}

/**
 * 往復したまま進まない停滞を見張る（決まった間隔ごとに、正味の移動距離で調べる）
 * @param watch - 停滞の見張り
 * @param ped - 歩行NPC
 * @param dt - 経過時間（秒）
 * @returns 停滞とみなしたら true
 */
function watchNoProgress(watch: StuckWatch, ped: NpcPedestrian, dt: number): boolean {
  watch.timer += dt;
  if (watch.timer < PED_NO_PROGRESS_INTERVAL_SEC) return false;
  const stuck = vectorLength(ped.x - watch.x, ped.y - watch.y) < PED_NO_PROGRESS_METERS;
  const retries = stuck ? watch.retries + 1 : 0;
  Object.assign(watch, startStuckWatch(ped), { retries });
  return stuck;
}

/**
 * 歩行者NPCのスポーン・AI更新・衝突・負傷/蘇生判定を管理するマネージャー
 */
export class NpcPedestrianManager {
  readonly pedestrians: NpcPedestrian[] = [];
  private readonly pedStuckState = new WeakMap<NpcPedestrian, PedStuckState>();
  private readonly alivePlayersBuf: PlayerEntity[] = [];
  private readonly corpsesBuf: Array<{ x: number; y: number }> = [];
  /**
   * 地面高度クエリの事前バインド関数
   * @param x ワールドX座標
   * @param y ワールドY座標
   * @returns 地面高度（メートル）
   */
  private readonly groundElevFn = (x: number, y: number): number => this.world.getGroundElevationAt(x, y);
  /**
   * 高架の上にいる歩行者の足元の高さを調べる関数を作る
   * @param ped 歩行者
   * @returns 座標から高さを返す関数
   */
  private readonly deckElevFn = (ped: NpcPedestrian) => (x: number, y: number) =>
    this.world.getGroundElevationAt(x, y, ped.z);
  private readonly dodge: PedestrianSpatialDodge;
  private readonly combatAi: PedestrianCombatAi;
  private readonly walkAndCarTheft: PedestrianWalkAndCarTheft;

  /**
   * NpcPedestrianManager インスタンスの初期化
   * 概要: ワールド状態とNPC車両マネージャーへの参照を保持して初期化する
   * 理由: 歩行者NPCのスポーン、衝突判定、犯罪スコア加算などを統括するため
   * @param world - ワールド状態
   * @param manager - NPC車両マネージャー
   */
  constructor(
    private readonly world: WorldState,
    private readonly manager: NpcVehicleManager,
  ) {
    this.dodge = new PedestrianSpatialDodge(world, manager, this.pedestrians, (ped, amount, attackerId) => {
      this.damagePedestrian(ped, amount, attackerId);
    });
    this.combatAi = new PedestrianCombatAi(world, this.pedestrians, this.dodge, (ped, amount, attackerId) => {
      this.damagePedestrian(ped, amount, attackerId);
    });
    this.walkAndCarTheft = new PedestrianWalkAndCarTheft(
      world,
      manager,
      this.pedestrians,
      this.dodge,
      (v, thiefId, retaliateTargetId) => this.ejectDriverForCarjack(v, thiefId, retaliateTargetId),
    );
  }

  /**
   * 歩行者NPCのスポーン
   * 概要: 指定されたロール・座標・所属反社勢・武器で歩行者NPCを生成し管理リストへ追加する
   * 理由: 歩道スポーンやイベント生成時に一貫した初期値と一意IDを付与するため
   * @param role - 歩行者ロール
   * @param x - スポーンX座標
   * @param y - スポーンY座標
   * @param hansyaId - 所属反社勢ID（任意）
   * @param weaponId - 初期装備武器ID
   * @returns 生成された歩行者エンティティ
   */
  spawnPedestrian(
    role: NpcPedRole,
    x: number,
    y: number,
    hansyaId?: string,
    weaponId: WeaponId = 'fist',
  ): NpcPedestrian {
    const seqNum = this.manager.allocateSeq();
    const ped = new NpcPedestrianActor({
      id: `ped_${seqNum}`,
      numericId: pedNumericIdOf(seqNum),
      role,
      state: 'walk',
      x,
      y,
      z: this.world.getGroundElevationAt(x, y),
      angle: (seqNum * 0.7) % (Math.PI * 2),
      weaponId,
      hansyaId,
    });
    this.pedestrians.push(ped);
    return ped;
  }

  /**
   * NPC歩行者へのダメージ適用
   * 概要: NPC歩行者にダメージを与え、HPが0以下になったら倒れた状態(dead)にし犯罪スコアを加算する
   * 理由: 歩行者の被弾処理・死亡遷移・反撃開始判定を一元化するため
   * @param ped - 対象歩行者エンティティ
   * @param amount - ダメージ量
   * @param attackerId - 攻撃者ID（任意）
   */
  damagePedestrian(ped: NpcPedestrian, amount: number, attackerId: string | null = null): void {
    if (!ped.alive || ped.state === 'dead' || ped.pendingExplosionKill) return;
    if (ped.applyDamage(amount, attackerId) === 0) return;
    if (ped.hp <= 0) {
      this.killPedestrian(ped);
      this.recordPedKillCrimeScore(ped.role, attackerId);
      return;
    }
    if (attackerId && ped.state !== 'combat' && RETALIATE_PED_ROLES.has(ped.role)) {
      ped.state = 'retaliate';
      ped.targetId = attackerId;
      return;
    }
    // 市民はダメージを受けたら攻撃者から（分からなければ今の向きへ）逃げる（npc_vehicle_ai_spec.md §7.6）
    if (canCivilianFlee(ped) || (ped.role === 'civilian' && ped.state === 'flee')) {
      const attacker = attackerId ? this.findActorPosition(attackerId) : null;
      startCivilianFlee(ped, attacker?.x ?? ped.x - Math.cos(ped.angle), attacker?.y ?? ped.y - Math.sin(ped.angle));
    }
  }

  /**
   * プレイヤー・歩行者の位置
   * @param id - アクター ID
   * @returns 位置（見つからなければ null）
   */
  private findActorPosition(id: string): { x: number; y: number } | null {
    const p = this.world.players.get(id);
    if (p) return { x: p.x, y: p.y };
    const ped = this.pedestrians.find((q) => q.id === id);
    return ped ? { x: ped.x, y: ped.y } : null;
  }

  /**
   * 銃声・爆発の周りの市民を逃がす（半径 20m。npc_vehicle_ai_spec.md §7.6）
   * @param x - 発生X座標
   * @param y - 発生Y座標
   */
  alertPedestriansToDanger(x: number, y: number): void {
    for (const ped of this.pedestrians) {
      if (canCivilianFlee(ped) && isWithinRadius(ped, x, y, DANGER_NOTICE_RADIUS)) startCivilianFlee(ped, x, y);
    }
  }

  /**
   * このフレームの銃声（銃の発砲。消音銃・素手・投擲を除く）・爆発と、近くの死体に市民を反応させる
   * 概要: 戦闘・NPC の発砲で記録されたイベントを 1 か所でまとめて読み、市民の逃走を始める
   */
  private reactToFrameDangers(): void {
    for (const shot of this.world.recentShots) {
      if (isGunshot(shot.weaponId, shot.isSilenced)) this.alertPedestriansToDanger(shot.x, shot.y);
    }
    for (const exp of this.world.recentExplosions) this.alertPedestriansToDanger(exp.x, exp.y);
    const corpses = this.collectFrameCorpses();
    // 死体が無いフレームがほとんどなので、歩行者全員の走査を省く
    if (corpses.length === 0) return;
    for (const ped of this.pedestrians) {
      if (canCivilianFlee(ped)) this.fleeFromNearbyCorpse(ped, corpses);
    }
  }

  /**
   * 気付く距離に死体があれば、最初に見つけた死体から市民を逃がす
   * @param ped - 逃げられる状態の市民
   * @param corpses - フレーム内の死体座標
   */
  private fleeFromNearbyCorpse(ped: NpcPedestrian, corpses: ReadonlyArray<{ x: number; y: number }>): void {
    for (const c of corpses) {
      if (!isWithinRadius(c, ped.x, ped.y, CORPSE_NOTICE_RADIUS)) continue;
      startCivilianFlee(ped, c.x, c.y);
      return;
    }
  }

  /**
   * フレーム内の死体座標一覧を再利用バッファへ収集する
   * @returns 死体座標配列
   */
  private collectFrameCorpses(): Array<{ x: number; y: number }> {
    const corpses = this.corpsesBuf;
    corpses.length = 0;
    for (const p of this.pedestrians) {
      if (!p.alive || p.state === 'dead') corpses.push(p);
    }
    for (const pc of this.world.playerCorpses) {
      corpses.push(pc);
    }
    return corpses;
  }

  /**
   * 歩行NPC殺害時の犯罪スコアをプレイヤーへ加算する
   * 概要: 攻撃者が有効なプレイヤーかつ警察有効時にロール別犯罪スコアを付与する
   * 理由: スコア判定分岐を分離し damagePedestrian の複雑度を下げるため
   * @param role - 殺害された歩行NPCロール
   * @param attackerId - 攻撃者ID
   */
  private recordPedKillCrimeScore(role: NpcPedRole, attackerId: string | null): void {
    if (!attackerId || !this.world.players.has(attackerId) || !this.world.rules.config.copsEnabled) return;
    const score = PED_KILL_CRIME_SCORE[role] ?? CRIME_SCORE_WEIGHTS.civilianKill;
    this.world.addCrimeScore(attackerId, score);
  }

  /**
   * NPC歩行者の死亡状態遷移
   * 概要: NPC歩行者を倒れた状態(dead)にし、一定時間後に消滅させるタイマーを設定する
   * 理由: 死亡時の状態フラグ初期化と死体残存時間の管理を統一するため
   * @param ped - 対象歩行者エンティティ
   * @param corpseDurationSec - 死体が残存する秒数
   */
  killPedestrian(ped: NpcPedestrian, corpseDurationSec = PEDESTRIAN_CORPSE_DURATION_SEC): void {
    if (ped.state === 'dead') return;
    ped.hp = 0;
    ped.alive = false;
    ped.downed = true;
    ped.boarding = null;
    ped.state = 'dead';
    ped.vx = 0;
    ped.vy = 0;
    ped.timer = corpseDurationSec;
  }

  /**
   * ゾーンおよびバイオーム定義から歩行者ロールを抽選する
   * @param zone - マップゾーン（null の場合はバイオーム設定または民間人を参照）
   * @param roll - 0〜1の乱数値
   * @param biomeSpawn - バイオームスポーン設定（任意）
   * @returns 抽選された歩行者ロール
   */
  pickPedRoleForZone(zone: MapZone | null, roll: number, biomeSpawn?: BiomeSpawnConfig): NpcPedRole {
    const muggers = Math.max(0, biomeSpawn?.mugger_ratio ?? zone?.mugger_ratio ?? 0);
    const carthiefs = Math.max(0, biomeSpawn?.carthief_ratio ?? zone?.carthief_ratio ?? 0);
    const sideBySideWalkers = Math.max(
      0,
      biomeSpawn?.side_by_side_walker_ratio ?? zone?.side_by_side_walker_ratio ?? 0,
    );
    const hansyaChars = Math.max(0, biomeSpawn?.hansya_char_ratio ?? zone?.hansya_char_ratio ?? 0);
    const policePeds = Math.max(0, biomeSpawn?.police_ped_ratio ?? zone?.police_ped_ratio ?? 0);
    const specialSum = muggers + carthiefs + sideBySideWalkers + hansyaChars + policePeds;
    const total = Math.max(1000, specialSum);

    const normalizedRoll = ((roll % 1) + 1) % 1;
    let r = normalizedRoll * total;

    if (r < muggers) return 'mugger';
    r -= muggers;
    if (r < carthiefs) return 'car_thief';
    r -= carthiefs;
    if (r < sideBySideWalkers) return 'side_by_side_walker';
    r -= sideBySideWalkers;
    if (r < hansyaChars) return 'hansya_member';
    r -= hansyaChars;
    if (r < policePeds) return 'cop';
    return 'civilian';
  }

  /**
   * 歩行者通行可能タイルの判定
   * @param tx - タイルX座標
   * @param ty - タイルY座標
   * @returns 歩行可能タイルであれば true
   */
  isWalkablePedTile(tx: number, ty: number): boolean {
    return this.walkAndCarTheft.isWalkablePedTile(tx, ty);
  }

  /**
   * 歩道上の初期進行方向を道路に沿う向きから選択する
   * @param tx - タイルX座標
   * @param ty - タイルY座標
   * @param seed - 選択用シード値
   * @returns 選択された進行方向角（ラジアン）
   */
  pickSidewalkWalkAngle(tx: number, ty: number, seed: number): number {
    return this.walkAndCarTheft.pickSidewalkWalkAngle(tx, ty, seed);
  }

  /**
   * カージャック時のドライバー引きずり出し処理
   * 概要: 車両からドライバーを気絶状態の歩行者NPCとして降車させ、起き上がり後の反撃・逃走先を設定する
   * 理由: 車両奪取時の2秒気絶演出と、その後のドライバーの行動遷移を実現するため
   * @param v - 奪取された車両エンティティ
   * @param _thiefId - 奪取したプレイヤーID（未使用）
   * @param retaliateTargetId - 反撃・逃走の対象ID（任意）
   * @returns 生成された歩行者エンティティ（ドライバー不在時は null）
   */
  ejectDriverForCarjack(v: VehicleActor, _thiefId: string, retaliateTargetId: string | null): NpcPedestrian | null {
    const ped = this.ejectDriverAsPedestrian(v, 'knockdown', retaliateTargetId);
    if (ped) {
      ped.downed = true;
      ped.timer = 2.0; // 2秒間気絶後に起き上がって行動開始
    }
    return ped;
  }

  /**
   * NPCドライバーの歩行者としての降車処理
   * 概要: 車両を運転していた本人を車両横へ歩行者NPCとして戻し、車両のAIドライバー状態を解除する
   * 理由: 車両爆発・事故・検問降車など様々な理由での降車生成を共通化するため
   * @param v - 対象車両エンティティ
   * @param state - 降車直後の歩行者状態
   * @param targetId - 行動対象エンティティID（任意）
   * @returns 降りた歩行者エンティティ（ドライバー不在時は null）
   */
  ejectDriverAsPedestrian(
    v: VehicleActor,
    state: NpcPedestrian['state'],
    targetId: string | null,
  ): NpcPedestrian | null {
    if (!v.driverId) return null;
    const sideX = v.x + Math.cos(v.angle + Math.PI / 2) * 2.0;
    const sideY = v.y + Math.sin(v.angle + Math.PI / 2) * 2.0;
    const ped = this.takeNpcDriver(v);
    placeOutside(ped, {
      x: sideX,
      y: sideY,
      z: this.world.getGroundElevationAt(sideX, sideY, v.z),
      angle: v.angle + Math.PI / 2,
    });
    ped.onDeck = isAboveStreet(this.world, ped);
    ped.state = state;
    ped.timer = state === 'flee' ? 6.0 : 4.0;
    ped.sourceVehicleId = v.id;
    ped.targetId = targetId;
    ped.fleeOriginX = v.x;
    ped.fleeOriginY = v.y;
    this.pedestrians.push(ped);
    if (!v.exploded) {
      v.doorTimer = Math.max(v.doorTimer, 0.4);
    }
    v.driverId = null;
    v.isNpc = false;
    if (v.exploded) return ped;
    if (state === 'knockdown') beginEjected(this.world, ped, v);
    else beginExit(this.world, ped, v, { hurried: true });
    return ped;
  }

  /**
   * 運転していた NPC 本人を運転席から外す
   * 概要: 車両が持つ運転者を返す。乗車中に AI の役割（警察・反社勢など）が変わっていれば、車外での役割も合わせる
   * 理由: 乗っていた人と降りた人を同じ人（外見・体力・武器）にするため
   * @param v - 対象車両
   * @returns 運転していた NPC（実体の無い車両では新しく作る）
   */
  private takeNpcDriver(v: VehicleActor): NpcPedestrian {
    const role = pedRoleOfDriver(v.aiDriver?.role);
    const ped = v.npcDriver ?? createOccupant(v, this.manager.allocateSeq(), 'driver', role);
    v.npcDriver = null;
    if (role !== 'civilian' && ped.role !== role) {
      ped.role = role;
      if (role === 'hansya_member') ped.weaponId = 'pistol';
    }
    if (role === 'hansya_member') ped.hansyaId ??= v.hansyaId;
    return ped;
  }

  /**
   * 車両と歩行者NPCの衝突判定・処理
   * 概要: 生存中の全歩行者とワールド内の全車両について接触押し出しと轢きダメージを判定する
   * 理由: 毎フレーム歩行者が車両をすり抜けず物理的に弾き飛ばされる挙動を実現するため
   */
  /**
   * 車両と歩行者NPCの衝突判定・ダメージ・吹き飛び処理
   */
  checkVehiclePedestrianCollisions(): void {
    this.dodge.checkVehiclePedestrianCollisions();
  }

  /**
   * 全歩行者NPCの1フレーム更新
   * 概要: 生存プレイヤー一覧を取得し、管理中の全歩行者NPCを逆順ループで更新する
   * 理由: 更新中にデスポーンで配列要素が削除されてもインデックスがずれないようにするため
   * @param dt - 経過時間（秒）
   */
  updatePedestrians(dt: number): void {
    this.alivePlayersBuf.length = 0;
    for (const p of this.world.players.values()) {
      if (p.alive) this.alivePlayersBuf.push(p);
    }
    this.dodge.rebuildActorSpatialGrid();
    this.dodge.rebuildVehicleSpatialGrid();
    this.dodge.gridsBuiltForTick = true;

    for (let i = this.pedestrians.length - 1; i >= 0; i--) {
      const ped = this.pedestrians[i];
      this.updateSinglePedestrian(ped, i, dt, this.alivePlayersBuf);
    }
    this.reactToFrameDangers();
  }

  /**
   * 歩行者の足元の高さを返す関数を選ぶ（高架の上で降りた人だけ床版に立ち、床版から外れたら街へ戻す）
   * @param ped - 歩行NPC
   * @returns 座標から高さを返す関数
   */
  private floorElevFn(ped: NpcPedestrian): (x: number, y: number) => number {
    if (ped.onDeck) ped.onDeck = isAboveStreet(this.world, ped);
    return ped.onDeck ? this.deckElevFn(ped) : this.groundElevFn;
  }

  /**
   * 歩行NPC1体のデスポーン・死亡タイマー・物理・AI状態を更新する
   * 概要: 距離デスポーン・死亡処理・Z物理/感電・状態別AIハンドラを順次実行する
   * 理由: ループ本体を分離し updatePedestrians の認知的複雑度を下げるため
   * @param ped - 歩行NPC
   * @param index - 配列インデックス
   * @param dt - 経過時間（秒）
   * @param alivePlayers - 生存プレイヤー一覧
   */
  private updateSinglePedestrian(ped: NpcPedestrian, index: number, dt: number, alivePlayers: PlayerEntity[]): void {
    if (this.shouldDespawnPedestrian(ped)) {
      this.pedestrians.splice(index, 1);
      return;
    }
    if (!ped.alive) {
      this.updateDeadPedestrian(ped, index, dt);
      return;
    }
    if (ped.pendingExplosionKill) {
      this.updatePendingExplosionPedestrian(ped, dt);
      return;
    }

    const prevTimer = ped.timer;
    ped.timer = Math.max(0, ped.timer - dt);
    ped.tickTimers(dt);
    ped.avoidTimer = Math.max(0, (ped.avoidTimer ?? 0) - dt);
    if (this.updatePedestrianBoarding(ped, index, dt)) return;

    const pedGroundZ = ped.updateZPhysics(dt, this.floorElevFn(ped), this.dodge.vehicleTopFn);
    if (ped.isWaterSubmerged(pedGroundZ, this.world.getTileAtWorld(ped.x, ped.y) === TileType.WATER)) {
      this.killPedestrian(ped);
      return;
    }
    if ((ped.shockProgress ?? 0) > 0) {
      ped.vx *= 0.2;
      ped.vy *= 0.2;
      return;
    }

    const prevX = ped.x;
    const prevY = ped.y;
    const boarding = ped.boarding;
    const boardingClock = boarding?.clock;
    this.dispatchPedestrianState(ped, index, prevTimer, dt, alivePlayers);
    // 車両に乗った人は一覧から外れている
    if (ped.vehicleId !== null) return;
    this.cancelStalledBoarding(ped, boarding, boardingClock);
    if (ped.alive && !ped.downed && ped.state !== 'knockdown' && dt > 0) {
      ped.vx = (ped.x - prevX) / dt;
      ped.vy = (ped.y - prevY) / dt;
    }
    this.updatePedestrianStuckRecovery(ped, index, dt);
  }

  /**
   * 反撃・逃走などへ状態が変わって進まなくなった乗り込みを取りやめる（ミッションの乗客はミッション側が進める）
   * @param ped - 歩行NPC
   * @param boarding - 状態の更新前の乗り込み（していなければ null）
   * @param prevClock - 状態の更新前の乗り込みの経過時間
   */
  private cancelStalledBoarding(
    ped: NpcPedestrian,
    boarding: NpcPedestrian['boarding'],
    prevClock: number | undefined,
  ): void {
    if (!boarding || boarding.clock !== prevClock) return;
    if (!ped.missionOwnerId) ped.boarding = null;
  }

  /**
   * AI の状態によらず進める乗り降り（降車・引きずり出し・警察による引きずり下ろし・路線バスなどの乗客の乗車）を更新する
   * @param ped - 歩行NPC
   * @param index - 配列インデックス
   * @param dt - 経過時間（秒）
   * @returns 動作中で通常の AI を動かさない場合は true
   */
  private updatePedestrianBoarding(ped: NpcPedestrian, index: number, dt: number): boolean {
    const b = ped.boarding;
    if (!b || (b.kind === 'enter' && !b.autonomous)) return false;
    const event = stepBoarding(this.world, ped, dt);
    if (event === 'pull') this.combatAi.dragOutPlayer(ped, this.world.vehicles.get(b.vehicleId));
    if (event === 'seated') this.seatAutonomousPassenger(ped, index, b.vehicleId);
    return event !== 'cancelled';
  }

  /**
   * 路線バスなどへ乗り込み終えた乗客を席に着かせる（席が埋まっていれば乗らずに歩行へ戻す）
   * @param ped - 歩行NPC
   * @param index - 配列インデックス
   * @param vehicleId - 乗り込んだ車両の ID
   */
  private seatAutonomousPassenger(ped: NpcPedestrian, index: number, vehicleId: string): void {
    const v = this.world.vehicles.get(vehicleId);
    if (v && seatPassenger(v, ped)) this.pedestrians.splice(index, 1);
  }

  /**
   * 平常歩行中の歩行者NPCの停滞を検知し、空き方向への脱出旋回または視界外デスポーンを行う
   * @param ped - 歩行NPC
   * @param index - 配列インデックス
   * @param dt - 経過時間（秒）
   */
  private updatePedestrianStuckRecovery(ped: NpcPedestrian, index: number, dt: number): void {
    const isMovableState = ped.state === 'walk' || ped.state === 'flee' || ped.state === 'returning_to_vehicle';
    if (!ped.alive || ped.downed || ped.missionOwnerId || !isMovableState) {
      this.pedStuckState.delete(ped);
      return;
    }
    const st = this.pedStuckState.get(ped);
    if (!st) {
      this.pedStuckState.set(ped, { still: startStuckWatch(ped), progress: startStuckWatch(ped) });
      return;
    }
    const isStill = watchStandstill(st.still, ped, dt);
    const isGoingNowhere = watchNoProgress(st.progress, ped, dt);
    if (!isStill && !isGoingNowhere) return;

    const retries = Math.max(st.still.retries, st.progress.retries);
    if (retries >= PED_STUCK_MAX_RETRIES && this.world.isOutsideAllPlayersVisibility(ped.x, ped.y)) {
      this.pedStuckState.delete(ped);
      this.pedestrians.splice(index, 1);
      return;
    }
    this.pushPedestrianOutOfWall(ped);
    ped.angle = this.findPedestrianEscapeAngle(ped);
  }

  /**
   * 体が進入不可の範囲（段差の擁壁など）と重なっている歩行者を、最も近い空いた位置へ押し出す
   * 重なったままでは、どの向きへの小さな移動も塞がれて抜け出せないため。
   * @param ped - 歩行NPC
   */
  private pushPedestrianOutOfWall(ped: NpcPedestrian): void {
    if (!this.world.isPointBlocked(ped.x, ped.y, ped.radius, ped.z)) return;
    for (const dist of PED_PUSH_OUT_METERS) {
      for (let i = 0; i < PED_PUSH_OUT_DIRECTIONS; i++) {
        const angle = ped.angle + (i * 2 * Math.PI) / PED_PUSH_OUT_DIRECTIONS;
        const x = ped.x + Math.cos(angle) * dist;
        const y = ped.y + Math.sin(angle) * dist;
        if (this.world.getTileAtWorld(x, y) === TileType.WATER) continue;
        if (this.world.isPointBlocked(x, y, ped.radius, ped.z)) continue;
        ped.x = x;
        ped.y = y;
        return;
      }
    }
  }

  /**
   * 停滞した歩行者NPCが脱出できる空き方向角を探索する
   * @param ped - 歩行NPC
   * @returns 選択された脱出角（ラジアン）
   */
  private findPedestrianEscapeAngle(ped: NpcPedestrian): number {
    const surfaces = this.world.roadSurfaces;
    let fallbackAngle: number | null = null;
    for (const off of PED_ESCAPE_OFFSETS) {
      const cand = ped.angle + off;
      const nx = ped.x + Math.cos(cand) * 1.3;
      const ny = ped.y + Math.sin(cand) * 1.3;
      if (this.world.isPointBlocked(nx, ny, ped.radius, ped.z)) continue;
      if (!surfaces?.isRoad(nx, ny)) return cand;
      fallbackAngle ??= cand;
    }
    return fallbackAngle ?? ped.angle + Math.PI;
  }

  /**
   * 距離に関係なく消してよい歩行NPCか（プレイ可能範囲の外で見えない・渡り終えた群衆で見えない）
   * @param ped - 歩行NPC
   * @returns 消してよければ true
   */
  private isGoneOutOfSight(ped: NpcPedestrian): boolean {
    if (isOutsidePlayableAndInvisible(this.world, ped.x, ped.y)) return true;
    // 渡り終えた群衆は見えなくなれば消す（次の人だまりの枠を空ける。visual_update_daytime_tokyo_spec §9.3）
    return Boolean(ped.crowdRetired) && this.world.isOutsideAllPlayersVisibility(ped.x, ped.y);
  }

  /**
   * 歩行NPCをデスポーンすべきか判定する
   * 概要: 生存プレイヤーからの最小距離と可視範囲外判定からデスポーン可否を返す
   * 理由: デスポーン判定条件を分離し複雑度を下げるため
   * @param ped - 歩行NPC
   * @returns デスポーンすべきなら true
   */
  private shouldDespawnPedestrian(ped: NpcPedestrian): boolean {
    if (ped.missionOwnerId) return false;
    const minDist = distanceToPopulationAnchor(this.world, ped.x, ped.y);
    // 生存プレイヤーも観測点も無い間は消さない
    if (minDist === Number.POSITIVE_INFINITY) return false;
    const isPolicePed = POLICE_PED_ROLES.has(ped.role);
    if (isPolicePed) {
      return minDist >= POLICE_DESPAWN_DISTANCE && this.world.isOutsideAllPlayersVisibility(ped.x, ped.y);
    }
    const isBusyEmergency =
      ped.state === 'reviving' || ped.state === 'firefighting' || ped.state === 'returning_to_vehicle';
    if (isBusyEmergency) return false;
    if (this.isGoneOutOfSight(ped)) return true;
    return minDist >= PED_DESPAWN_DISTANCE && this.world.isOutsideAllPlayersVisibility(ped.x, ped.y);
  }

  /**
   * 歩行NPCの空中放物線物理を1ステップ進める共通ヘルパー。
   * @param ped - 対象歩行NPC
   * @param dt - 経過時間（秒）
   */
  private stepPedAirborneCorpse(ped: NpcPedestrian, dt: number): void {
    ped.stepAirborneCorpsePhysics(
      dt,
      (x, y) => this.world.getGroundElevationAt(x, y, ped.z),
      this.dodge.vehicleTopFn,
      (dx, dy) => {
        this.world.moveActorOnFoot(ped, dx, dy);
      },
    );
  }

  /**
   * 死亡状態歩行NPCの死体残存タイマーを更新する
   * 概要: dead 状態のタイマーを減算し、時間切れで配列から削除する
   * 理由: 死亡タイマー処理を分離し複雑度を下げるため
   * @param ped - 歩行NPC
   * @param index - 配列インデックス
   * @param dt - 経過時間（秒）
   */
  private updateDeadPedestrian(ped: NpcPedestrian, index: number, dt: number): void {
    if (ped.state !== 'dead') return;
    this.stepPedAirborneCorpse(ped, dt);
    ped.timer -= dt;
    if (ped.timer <= 0) {
      this.pedestrians.splice(index, 1);
    }
  }

  /**
   * 爆心吹っ飛び中NPC歩行者の空中物理更新および着地時即死確定処理。
   * updateSinglePedestrian の認知的複雑度を10以下に抑えるため分離している。
   * @param ped - 吹っ飛び中の歩行NPC
   * @param dt - 経過時間（秒）
   */
  private updatePendingExplosionPedestrian(ped: NpcPedestrian, dt: number): void {
    this.stepPedAirborneCorpse(ped, dt);
    const groundZ = this.world.getGroundElevationAt(ped.x, ped.y, ped.z);
    const isLanded = ped.vz === 0 && ped.z <= groundZ;
    const isSubmerged = ped.isWaterSubmerged(groundZ, this.world.getTileAtWorld(ped.x, ped.y) === TileType.WATER);
    if (isLanded || isSubmerged) {
      const pending = ped.pendingExplosionKill;
      ped.pendingExplosionKill = null;
      ped.hp = 0;
      ped.armor = 0;
      this.killPedestrian(ped);
      this.recordPedKillCrimeScore(ped.role, pending?.attackerId ?? null);
    }
  }

  /**
   * 歩行NPCの現在状態に応じた更新ハンドラへ振り分ける
   * 概要: 横断待ち・車両強奪・転倒・車両回収・逃走・蘇生・消火・帰還・戦闘・歩行をディスパッチする
   * 理由: 状態ごとの分岐を分離し認知的複雑度を下げるため
   * @param ped - 歩行NPC
   * @param index - 配列インデックス
   * @param prevTimer - 更新前タイマー値
   * @param dt - 経過時間（秒）
   * @param alivePlayers - 生存プレイヤー一覧
   */
  private dispatchPedestrianState(
    ped: NpcPedestrian,
    index: number,
    prevTimer: number,
    dt: number,
    alivePlayers: PlayerEntity[],
  ): void {
    if (ped.missionOwnerId && ped.state === 'walk') {
      return;
    }
    if (ped.role === 'hansya_member' && ped.hansyaId && ped.state === 'walk') {
      this.checkHansyaHostilityEncounter(ped);
    }

    switch (ped.state) {
      case 'wait_crosswalk':
        this.walkAndCarTheft.updateWaitCrosswalkPedestrian(ped, dt);
        break;
      case 'steal_car':
        this.walkAndCarTheft.updateStealCarPedestrian(ped, dt);
        break;
      case 'knockdown':
        this.updateKnockdownPedestrian(ped, index, prevTimer);
        break;
      case 'reclaim_car':
        this.updateReclaimCarPedestrian(ped, index, dt);
        break;
      case 'flee':
        this.updateFleePedestrian(ped, dt);
        break;
      case 'reviving':
        this.updateRevivingParamedic(ped, dt);
        break;
      case 'firefighting':
        this.walkAndCarTheft.updateFirefightingPedestrian(ped, dt);
        break;
      case 'returning_to_vehicle':
        this.updateReturningToVehiclePedestrian(ped, index, dt);
        break;
      case 'retaliate':
      case 'combat':
      case 'arrest':
        this.combatAi.updateCombatOrArrestPedestrian(ped, dt);
        break;
      case 'walk':
        this.walkAndCarTheft.updateWalkingPedestrian(ped, dt, alivePlayers);
        break;
    }
  }

  /**
   * 歩行中の反社勢メンバーが敵対反社勢と遭遇したか判定する
   * 概要: 半径20m以内の敵対勢力メンバーを検知すると戦闘状態へ移行する
   * 理由: 反社勢遭遇判定を分離し複雑度を下げるため
   * @param ped - 反社勢歩行NPC
   */
  private checkHansyaHostilityEncounter(ped: NpcPedestrian): void {
    const gz = this.world.map.hansyaZones.find((g) => g.id === ped.hansyaId);
    if (!gz) return;
    const enemy = this.pedestrians.find(
      (other) =>
        other.id !== ped.id &&
        other.alive &&
        !other.downed &&
        other.role === 'hansya_member' &&
        other.hansyaId &&
        gz.hostileHansyaIds.includes(other.hansyaId) &&
        Math.hypot(other.x - ped.x, other.y - ped.y) < 20,
    );
    if (enemy) {
      ped.state = 'combat';
      ped.targetId = enemy.id;
    }
  }

  /**
   * 転倒・気絶状態からの復帰または消滅を更新する
   * 概要: タイマー満了時にHP0以下なら消滅、生存していればロール別の復帰状態へ遷移する
   * 理由: 転倒復帰処理を分離し複雑度を下げるため
   * @param ped - 歩行NPC
   * @param index - 配列インデックス
   * @param prevTimer - 更新前タイマー値
   */
  private updateKnockdownPedestrian(ped: NpcPedestrian, index: number, prevTimer: number): void {
    if (ped.timer > 0) return;
    if (ped.hp <= 0) {
      if (prevTimer > 0) {
        this.pedestrians.splice(index, 1);
      }
      return;
    }
    ped.downed = false;
    this.applyKnockdownWakeupState(ped);
  }

  /**
   * 気絶から復帰した生存歩行NPCの次の状態とタイマーを設定する
   * 概要: 法執行・武装・非武装・ターゲット有無に応じて逮捕・戦闘・奪還・逃走へ遷移させる
   * 理由: 復帰状態分岐を分離し updateKnockdownPedestrian の複雑度を下げるため
   * @param ped - 歩行NPC
   */
  private applyKnockdownWakeupState(ped: NpcPedestrian): void {
    if (POLICE_PED_ROLES.has(ped.role)) {
      this.applyPoliceKnockdownWakeupState(ped);
      return;
    }
    if (ped.targetId && ped.sourceVehicleId) {
      const armed = ped.weaponId !== 'fist';
      ped.state = armed ? 'retaliate' : 'reclaim_car';
      ped.timer = armed ? 8.0 : 10.0;
      return;
    }
    ped.state = ped.targetId ? 'retaliate' : 'flee';
    ped.timer = 5.0;
  }

  /**
   * 気絶から復帰した法執行NPCの次の状態を設定する
   * 概要: ターゲットが居れば警官は逮捕・それ以外は戦闘、居なければ歩行へ戻す
   * 理由: 法執行NPCの復帰分岐を分離し applyKnockdownWakeupState の複雑度を下げるため
   * @param ped - 法執行歩行NPC
   */
  private applyPoliceKnockdownWakeupState(ped: NpcPedestrian): void {
    if (!ped.targetId) {
      ped.state = 'walk';
    } else {
      ped.state = ped.role === 'cop' ? 'arrest' : 'combat';
    }
    ped.timer = 5.0;
  }

  /**
   * 奪われた元車両を取り戻そうとする歩行NPCを更新する
   * 概要: 元車両に接近してドライバーを引きずり降ろし、再び自分が運転席へ乗り込む
   * 理由: 車両奪還処理とロール変換を分離しネスト三項演算子を排除するため
   * @param ped - 歩行NPC
   * @param index - 配列インデックス
   * @param dt - 経過時間（秒）
   */
  private updateReclaimCarPedestrian(ped: NpcPedestrian, index: number, dt: number): void {
    const targetCar = ped.sourceVehicleId ? this.world.vehicles.get(ped.sourceVehicleId) : null;
    if (!targetCar || targetCar.exploded) {
      ped.state = 'flee';
      ped.timer = 5.0;
      return;
    }
    if (!this.dodge.approachVehicleToEnter(ped, targetCar, dt)) return;

    if (targetCar.driverId) {
      if (this.world.players.has(targetCar.driverId)) {
        this.world.forceExitVehicle(targetCar.driverId, 2.0);
      } else if (targetCar.isNpc) {
        this.ejectDriverForCarjack(targetCar, ped.id, null);
      }
    }
    targetCar.doorTimer = Math.max(targetCar.doorTimer, 0.6);
    const driverRole: NpcDriverRole = PED_TO_DRIVER_ROLE[ped.role] ?? 'civilian';
    seatNpcDriver(targetCar, ped);
    targetCar.driverId = ped.id;
    targetCar.isNpc = true;
    targetCar.aiDriver = {
      ...createCivilianDriverAi(),
      role: driverRole,
      hansyaId: ped.hansyaId,
      stateTimer: 5.0,
      boardingDoorTimer: 0.6,
    };
    this.pedestrians.splice(index, 1);
  }

  /**
   * 逃走状態歩行NPCの移動を更新する
   * 概要: 発生地点から6ブロック先まで障害物を避けながら走って退避する
   * 理由: 逃走処理を分離し複雑度を下げるため
   * @param ped - 歩行NPC
   * @param dt - 経過時間（秒）
   */
  private updateFleePedestrian(ped: NpcPedestrian, dt: number): void {
    const originX = ped.fleeOriginX ?? ped.x;
    const originY = ped.fleeOriginY ?? ped.y;
    const fleeDist = vectorLength(ped.x - originX, ped.y - originY);
    // 逃走開始地点から十分離れたら通常の歩行へ戻る（§7.6）
    if (fleeDist >= FLEE_RECOVER_DISTANCE) {
      ped.state = 'walk';
      ped.vx = 0;
      ped.vy = 0;
      ped.fleeOriginX = undefined;
      ped.fleeOriginY = undefined;
      return;
    }
    // 車道も歩道も同じ優先度で通る（横断歩道・信号を気にしない）。建物などの障害物だけ避ける
    const fleeAngle = this.dodge.steerPedAroundObstacles(
      ped,
      ped.x + Math.cos(ped.angle) * 3.0,
      ped.y + Math.sin(ped.angle) * 3.0,
    );
    ped.vx = Math.cos(fleeAngle) * FLEE_SPEED;
    ped.vy = Math.sin(fleeAngle) * FLEE_SPEED;
    const prevX = ped.x;
    const prevY = ped.y;
    this.world.moveActorOnFoot(ped, ped.vx * dt, ped.vy * dt, false);
    if (ped.x === prevX && ped.y === prevY) ped.angle = this.walkAndCarTheft.findUnblockedWalkAngle(ped, 1.1);
  }

  /**
   * 救急隊員NPCの負傷者蘇生行動を更新する
   * 概要: 最寄り患者へ接近し一定間隔で蘇生判定を行い、全員処置完了で車両へ帰還する
   * 理由: 蘇生処理ループを分離し複雑度を下げるため
   * @param ped - 救急隊員NPC
   * @param dt - 経過時間（秒）
   */
  private updateRevivingParamedic(ped: NpcPedestrian, dt: number): void {
    if (ped.role !== 'paramedic') return;
    const target = this.manager.emergencyManager.findNearestRevivablePatient(ped.x, ped.y, 24);
    if (!target) {
      ped.state = 'returning_to_vehicle';
      return;
    }
    const dx = target.x - ped.x;
    const dy = target.y - ped.y;
    const dist = Math.hypot(dx, dy);
    ped.angle = Math.atan2(dy, dx);
    if (dist > 1.5) {
      const moveAngle = this.dodge.steerPedAroundObstacles(ped, target.x, target.y, null, target.id);
      ped.angle = moveAngle;
      this.world.moveActorOnFoot(ped, Math.cos(moveAngle) * 5.0 * dt, Math.sin(moveAngle) * 5.0 * dt, false);
      ped.timer = PARAMEDIC_REVIVE_INTERVAL_SEC;
      return;
    }
    if (ped.timer > 0) return;

    if (this.world.random.next() < PARAMEDIC_REVIVE_SUCCESS_RATE) {
      target.alive = true;
      target.downed = false;
      target.hp = target.maxHp;
      target.state = 'walk';
      const nextInjured = this.manager.emergencyManager.findNearestRevivablePatient(ped.x, ped.y, 24);
      if (nextInjured) {
        ped.timer = PARAMEDIC_REVIVE_INTERVAL_SEC;
      } else {
        ped.state = 'returning_to_vehicle';
      }
    } else {
      ped.timer = PARAMEDIC_REVIVE_INTERVAL_SEC;
    }
  }

  /**
   * 車両へ帰還中の緊急・警察NPCを更新する
   * 概要: 救急隊員は途中患者を優先し、それ以外は元車両へ接近して乗り込む
   * 理由: 帰還処理を分離し複雑度を下げるため
   * @param ped - 歩行NPC
   * @param index - 配列インデックス
   * @param dt - 経過時間（秒）
   */
  private updateReturningToVehiclePedestrian(ped: NpcPedestrian, index: number, dt: number): void {
    if (ped.role === 'paramedic') {
      const nextInjured = this.manager.emergencyManager.findNearestRevivablePatient(ped.x, ped.y, 24);
      if (nextInjured) {
        ped.state = 'reviving';
        ped.timer = PARAMEDIC_REVIVE_INTERVAL_SEC;
        return;
      }
    }
    const veh = ped.sourceVehicleId ? this.world.vehicles.get(ped.sourceVehicleId) : undefined;
    if (!veh || veh.exploded || !veh.isNpc) {
      ped.state = 'walk';
      ped.sourceVehicleId = undefined;
      return;
    }
    if (this.returnIntoVehicle(ped, veh, dt)) this.seatReturnedCrew(ped, index, veh);
  }

  /**
   * 元の車両へ戻った隊員を席に着かせる（席が埋まっていれば乗らずに歩行へ戻す）
   * @param ped - 隊員
   * @param index - 配列インデックス
   * @param veh - 元の車両
   */
  private seatReturnedCrew(ped: NpcPedestrian, index: number, veh: VehicleActor): void {
    if (seatPassenger(veh, ped)) {
      this.pedestrians.splice(index, 1);
      return;
    }
    ped.state = 'walk';
    ped.sourceVehicleId = undefined;
  }

  /**
   * 元の車両へ歩いて戻り、扉から乗り込む（player_controls.md §5.5）
   * @param ped - 歩行NPC
   * @param veh - 元の車両
   * @param dt - 経過時間（秒）
   * @returns 乗り終えたら true（扉の前に立てない場合はその場で乗ったものとする）
   */
  private returnIntoVehicle(ped: NpcPedestrian, veh: VehicleActor, dt: number): boolean {
    if (ped.boarding) return this.dodge.stepPedestrianEntering(ped, veh, dt);
    const dx = veh.x - ped.x;
    const dy = veh.y - ped.y;
    const dist = Math.hypot(dx, dy);
    const surfaceDist = computeVehicleObbContact(ped.x, ped.y, 0.4, veh).surfaceDist;
    ped.angle = Math.atan2(dy, dx);
    if (dist > 2.5 && surfaceDist > 1.0) {
      const moveAngle = this.dodge.steerPedAroundObstacles(ped, veh.x, veh.y, veh.id);
      ped.angle = moveAngle;
      this.world.moveActorOnFoot(ped, Math.cos(moveAngle) * 5.5 * dt, Math.sin(moveAngle) * 5.5 * dt, false);
      return false;
    }
    // 降りた扉から乗り込む。扉から降りていなければ近い側を使う
    const nearSide = boardingWorldToLocal(veh, 1, ped.x, ped.y).ly < 0 ? -1 : 1;
    const side = ped.usedDoor?.vehicleId === veh.id ? undefined : nearSide;
    return !beginEnter(this.world, ped, veh, { asPassenger: true, side });
  }
}
