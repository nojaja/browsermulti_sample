import { type BiomeSpawnConfig, type MapZone, TileType } from '../../map/MapData';
import { NpcPedestrianActor } from '../CharacterActor';
import {
  PARAMEDIC_REVIVE_INTERVAL_SEC,
  PARAMEDIC_REVIVE_SUCCESS_RATE,
  PED_DESPAWN_DISTANCE,
  PED_WALK_SPEED,
  PEDESTRIAN_CORPSE_DURATION_SEC,
  POLICE_DESPAWN_DISTANCE,
  POLICE_RETURN_VEHICLE_MAX_DIST,
} from '../config/npcConfig';
import { CRIME_SCORE_WEIGHTS, PLAYER_CONFIG, VEHICLES, WEAPONS, type WeaponId } from '../constants';
import { KillCause } from '../rules/GameRules';
import {
  computeVehicleObbContact,
  computeVehiclePedestrianImpactDamage,
  findVehicleTopInList,
  isVehicleObbWithinDist,
} from '../systems/VehiclePhysicsSystem';
import type {
  NpcPedestrian,
  INpcVehicleManager as NpcVehicleManager,
  PlayerEntity,
  VehicleActor,
  IWorldState as WorldState,
} from '../WorldTypes';
import type { NpcDriverRole, NpcPedRole } from './NpcTypes';
import {
  CORPSE_NOTICE_RADIUS,
  canCivilianFlee,
  canStartCrossing,
  DANGER_NOTICE_RADIUS,
  decidePedestrianRoadWalk,
  FLEE_RECOVER_DISTANCE,
  FLEE_SPEED,
  startCivilianFlee,
  turnAlongSidewalk,
} from './PedestrianRoadRules';
import { hasLineOfSightInMap } from './PoliceDispatchSystem';
import { angleDiff, findTrafficLightAt, getTrafficLightState, isOutsidePlayableAndInvisible } from './RoadNavigation';

const DRIVER_TO_PED_ROLE: Partial<Record<NpcDriverRole, NpcPedRole>> = {
  hansya: 'hansya_member',
  police: 'cop',
  swat: 'swat_trooper',
  agent: 'agent',
  military: 'soldier',
  paramedic: 'paramedic',
  firefighter: 'firefighter',
  civilian: 'civilian',
  car_thief: 'car_thief',
};

const COS_ACTOR_CONE = Math.cos(Math.PI * 0.42);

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

/**
 * NPC 歩行者の生成・ダメージ・死亡・車両乗降排出・歩行/戦闘/蘇生/強奪 AI を担当するマネージャー。
 */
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
 * 歩行者NPCの生成・AI行動・戦闘・車両衝突を管理するマネージャー。
 */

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

const ACTOR_GRID_CELL = 4;
const INV_ACTOR_GRID_CELL = 1 / ACTOR_GRID_CELL;
const VEH_GRID_CELL = 8;
const INV_VEH_GRID_CELL = 1 / VEH_GRID_CELL;
const DODGE_OFFSETS_POS = [0.42 * Math.PI, -0.42 * Math.PI, 0.72 * Math.PI, -0.72 * Math.PI] as const;
const DODGE_OFFSETS_NEG = [-0.42 * Math.PI, 0.42 * Math.PI, -0.72 * Math.PI, 0.72 * Math.PI] as const;
const TURN_CANDIDATES = [Math.PI / 2, -Math.PI / 2, Math.PI / 4, -Math.PI / 4, Math.PI] as const;

interface ActorCandidate {
  id: string;
  x: number;
  y: number;
  radius: number;
}

/**
 * 空間グリッドのセル座標を整数キーへ変換する。
 * @param gx セルXインデックス
 * @param gy セルYインデックス
 * @returns 整数キー
 */
function spatialGridKey(gx: number, gy: number): number {
  return (gx + 32768) * 65536 + (gy + 32768);
}

/**
 * 歩行者NPCのスポーン・AI更新・衝突・負傷/蘇生判定を管理するマネージャー
 */
export class NpcPedestrianManager {
  readonly pedestrians: NpcPedestrian[] = [];
  private readonly actorGrid = new Map<number, ActorCandidate[]>();
  private readonly actorGridActiveBuckets: ActorCandidate[][] = [];
  private readonly actorCandidatePool: ActorCandidate[] = [];
  private readonly vehicleGrid = new Map<number, VehicleActor[]>();
  private readonly vehicleGridActiveBuckets: VehicleActor[][] = [];
  private readonly alivePlayersBuf: PlayerEntity[] = [];
  private readonly corpsesBuf: Array<{ x: number; y: number }> = [];
  private bestActorDist = 0;
  private bestActorDistSq = 0;
  private bestActorRelAngle = 0;
  private bestActorFound = false;
  private gridsBuiltForTick = false;
  /**
   * 地面高度クエリの事前バインド関数
   * @param x ワールドX座標
   * @param y ワールドY座標
   * @returns 地面高度（メートル）
   */
  private readonly groundElevFn = (x: number, y: number): number => this.world.getGroundElevationAt(x, y);
  /**
   * 空間グリッドを用いた車両上面高度の高速クエリ関数
   * @param x ワールドX座標
   * @param y ワールドY座標
   * @param radius 判定半径
   * @returns 車両上面のZ高度（該当なしは null）
   */
  private readonly vehicleTopFn = (x: number, y: number, radius = 0.4): number | null => {
    const key = spatialGridKey(Math.floor(x * INV_VEH_GRID_CELL), Math.floor(y * INV_VEH_GRID_CELL));
    const nearby = this.vehicleGrid.get(key);
    if (!nearby || nearby.length === 0) return null;
    return findVehicleTopInList(x, y, radius, nearby);
  };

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
  ) {}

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
      numericId: 30000 + (seqNum % 29000),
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
      if (canCivilianFlee(ped) && Math.hypot(ped.x - x, ped.y - y) <= DANGER_NOTICE_RADIUS)
        startCivilianFlee(ped, x, y);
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
    if (corpses.length === 0) return;
    const noticeRadiusSq = CORPSE_NOTICE_RADIUS * CORPSE_NOTICE_RADIUS;
    for (const ped of this.pedestrians) {
      if (canCivilianFlee(ped)) {
        this.fleeFromNearbyCorpse(ped, corpses, noticeRadiusSq);
      }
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
   * 近くの死体を目撃した市民を逃走状態へ遷移させる
   * @param ped 対象歩行者
   * @param corpses 死体座標配列
   * @param noticeRadiusSq 認知半径の2乗
   */
  private fleeFromNearbyCorpse(
    ped: NpcPedestrian,
    corpses: ReadonlyArray<{ x: number; y: number }>,
    noticeRadiusSq: number,
  ): void {
    for (const c of corpses) {
      if (c === ped) continue;
      const dx = c.x - ped.x;
      const dy = c.y - ped.y;
      if (
        Math.abs(dx) <= CORPSE_NOTICE_RADIUS &&
        Math.abs(dy) <= CORPSE_NOTICE_RADIUS &&
        dx * dx + dy * dy <= noticeRadiusSq
      ) {
        startCivilianFlee(ped, c.x, c.y);
        return;
      }
    }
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
    if (specialSum <= 0) return 'civilian';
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
   * 概要: 指定タイルがマップ外周を除いた歩道または公園タイルであるか判定する
   * 理由: 歩行者が車道や建物内を誤って歩かないよう経路候補を制限するため
   * @param tx - タイルX座標
   * @param ty - タイルY座標
   * @returns 歩行可能タイルであれば true
   */
  isWalkablePedTile(tx: number, ty: number): boolean {
    const map = this.world.map;
    if (tx < 1 || ty < 1 || tx >= map.width - 1 || ty >= map.height - 1) return false;
    const t = map.tiles[ty * map.width + tx];
    return t === TileType.SIDEWALK || t === TileType.PARK;
  }

  /**
   * 歩道上の初期歩行方向角の決定
   * 概要: 隣接する歩行可能タイルの方向からシード値に基づいて初期進行方向角を選択する
   * 理由: スポーン直後の歩行者が壁へ向かって詰まるのを防ぎ歩道に沿って歩かせるため
   * @param tx - 基準タイルX座標
   * @param ty - 基準タイルY座標
   * @param seed - 方向決定用シード値
   * @returns 選択された歩行方向角（ラジアン）
   */
  pickSidewalkWalkAngle(tx: number, ty: number, seed: number): number {
    const dirs: Array<{ dx: number; dy: number; angle: number }> = [
      { dx: 1, dy: 0, angle: 0 },
      { dx: 0, dy: 1, angle: Math.PI / 2 },
      { dx: -1, dy: 0, angle: Math.PI },
      { dx: 0, dy: -1, angle: -Math.PI / 2 },
    ];
    const open = dirs.filter((d) => this.isWalkablePedTile(tx + d.dx, ty + d.dy));
    if (open.length > 0) {
      return open[Math.abs(Math.floor(seed)) % open.length].angle;
    }
    return (seed * 0.7) % (Math.PI * 2);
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
      ped.state = 'knockdown';
      ped.targetId = retaliateTargetId;
      ped.fleeOriginX = v.x;
      ped.fleeOriginY = v.y;
    }
    return ped;
  }

  /**
   * NPCドライバーの歩行者としての降車処理
   * 概要: 車両のドライバーを車両横へ歩行者NPCとして生成し、車両のAIドライバー状態を解除する
   * 理由: 車両爆発・事故・検問降車など様々な理由での降車生成を共通化するため
   * @param v - 対象車両エンティティ
   * @param state - 降車直後の歩行者状態
   * @param targetId - 行動対象エンティティID（任意）
   * @returns 生成された歩行者エンティティ（ドライバー不在時は null）
   */
  ejectDriverAsPedestrian(
    v: VehicleActor,
    state: NpcPedestrian['state'],
    targetId: string | null,
  ): NpcPedestrian | null {
    if (!v.driverId) return null;
    const role = v.aiDriver?.role ?? 'civilian';
    const pedRole: NpcPedRole = DRIVER_TO_PED_ROLE[role] ?? 'civilian';

    const sideX = v.x + Math.cos(v.angle + Math.PI / 2) * 2.0;
    const sideY = v.y + Math.sin(v.angle + Math.PI / 2) * 2.0;
    const seqNum = this.manager.allocateSeq();
    const ped = new NpcPedestrianActor({
      id: `driver_${v.id}_${seqNum}`,
      numericId: 30000 + (seqNum % 29000),
      role: pedRole,
      state,
      x: sideX,
      y: sideY,
      z: this.world.getGroundElevationAt(sideX, sideY),
      angle: v.angle + Math.PI / 2,
      timer: state === 'flee' ? 6.0 : 4.0,
      weaponId: pedRole === 'hansya_member' ? 'pistol' : 'fist',
      hansyaId: v.hansyaId,
      sourceVehicleId: v.id,
      targetId,
      fleeOriginX: v.x,
      fleeOriginY: v.y,
    });
    this.pedestrians.push(ped);
    if (!v.exploded) {
      v.doorTimer = Math.max(v.doorTimer, 0.4);
    }
    v.driverId = null;
    v.isNpc = false;
    return ped;
  }

  /**
   * 車両と歩行者NPCの衝突判定・処理
   * 概要: 生存中の全歩行者とワールド内の全車両について接触押し出しと轢きダメージを判定する
   * 理由: 毎フレーム歩行者が車両をすり抜けず物理的に弾き飛ばされる挙動を実現するため
   */
  /**
   * 空間グリッドにアクター候補を1件追加する。
   * @param id アクターID
   * @param x ワールドX座標
   * @param y ワールドY座標
   * @param radius 衝突半径
   * @param poolIdx プール内の書き込みインデックス
   * @returns 更新後のプールインデックス
   */
  private pushActorToGrid(id: string, x: number, y: number, radius: number, poolIdx: number): number {
    let cand = this.actorCandidatePool[poolIdx];
    if (!cand) {
      cand = { id, x, y, radius };
      this.actorCandidatePool.push(cand);
    } else {
      cand.id = id;
      cand.x = x;
      cand.y = y;
      cand.radius = radius;
    }
    const key = spatialGridKey(Math.floor(x * INV_ACTOR_GRID_CELL), Math.floor(y * INV_ACTOR_GRID_CELL));
    let bucket = this.actorGrid.get(key);
    if (!bucket) {
      bucket = [];
      this.actorGrid.set(key, bucket);
    }
    if (bucket.length === 0) {
      this.actorGridActiveBuckets.push(bucket);
    }
    bucket.push(cand);
    return poolIdx + 1;
  }

  /**
   * 歩行中プレイヤーをアクター空間グリッドへ登録する。
   * @param poolIdx プール開始インデックス
   * @returns 更新後のプールインデックス
   */
  private registerPlayersToActorGrid(poolIdx: number): number {
    let idx = poolIdx;
    for (const p of this.world.players.values()) {
      if (p.alive && p.vehicleId === null && p.z - this.world.getGroundElevationAt(p.x, p.y) < 1.0) {
        idx = this.pushActorToGrid(p.id, p.x, p.y, 0.45, idx);
      }
    }
    return idx;
  }

  /**
   * アクター回避用の空間グリッドをフレーム開始時に再構築する。
   */
  private rebuildActorSpatialGrid(): void {
    for (const b of this.actorGridActiveBuckets) {
      b.length = 0;
    }
    this.actorGridActiveBuckets.length = 0;

    let poolIdx = this.registerPlayersToActorGrid(0);
    for (const other of this.pedestrians) {
      if (other.alive) poolIdx = this.pushActorToGrid(other.id, other.x, other.y, 0.4, poolIdx);
    }
    for (const g of this.world.guards) {
      if (g.hp > 0) poolIdx = this.pushActorToGrid(g.id, g.x, g.y, 0.4, poolIdx);
    }
  }

  /**
   * 単一車両が重なる空間グリッドセルすべてへ登録する。
   * @param v 対象車両
   */
  private registerVehicleToGrid(v: VehicleActor): void {
    const spec = VEHICLES[v.category];
    const pad = (spec.lengthMeters + spec.widthMeters) * 0.5 + 2.5;
    const gx0 = Math.floor((v.x - pad) * INV_VEH_GRID_CELL);
    const gx1 = Math.floor((v.x + pad) * INV_VEH_GRID_CELL);
    const gy0 = Math.floor((v.y - pad) * INV_VEH_GRID_CELL);
    const gy1 = Math.floor((v.y + pad) * INV_VEH_GRID_CELL);
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const key = spatialGridKey(gx, gy);
        let bucket = this.vehicleGrid.get(key);
        if (!bucket) {
          bucket = [];
          this.vehicleGrid.set(key, bucket);
        }
        if (bucket.length === 0) this.vehicleGridActiveBuckets.push(bucket);
        bucket.push(v);
      }
    }
  }

  /**
   * 車両衝突・回避用の空間グリッドを再構築する。
   */
  private rebuildVehicleSpatialGrid(): void {
    for (const b of this.vehicleGridActiveBuckets) {
      b.length = 0;
    }
    this.vehicleGridActiveBuckets.length = 0;

    for (const v of this.world.vehicles.values()) {
      if (v.category !== 'train') {
        this.registerVehicleToGrid(v);
      }
    }
  }

  /**
   * 全生存歩行者と近隣車両との接触押し出しおよび轢きダメージを判定する。
   */
  checkVehiclePedestrianCollisions(): void {
    if (!this.gridsBuiltForTick) {
      this.rebuildVehicleSpatialGrid();
    }
    this.gridsBuiltForTick = false;
    for (const ped of this.pedestrians) {
      if (!ped.alive) continue;
      const key = spatialGridKey(Math.floor(ped.x * INV_VEH_GRID_CELL), Math.floor(ped.y * INV_VEH_GRID_CELL));
      const nearby = this.vehicleGrid.get(key);
      if (!nearby || nearby.length === 0) continue;
      for (const v of nearby) {
        this.resolveVehiclePedestrianCollision(ped, v);
      }
    }
  }

  /**
   * 単一歩行NPCと単一車両の接触押し出しおよび轢きダメージを処理する
   * 概要: OBB接触時に外周へ押し出し、クールダウン外かつ衝撃ダメージ発生時はノックバックとダメージを与える
   * 理由: 2重ループ内の衝突処理を分離し checkVehiclePedestrianCollisions の複雑度を下げるため
   * @param ped - 歩行NPC
   * @param v - 車両エンティティ
   */
  private resolveVehiclePedestrianCollision(ped: NpcPedestrian, v: VehicleActor): void {
    if (v.category === 'train' || ped.sourceVehicleId === v.id) return;
    const spec = VEHICLES[v.category];
    const bound = (spec.lengthMeters + spec.widthMeters) * 0.5 + 0.4;
    if (Math.abs(ped.x - v.x) > bound || Math.abs(ped.y - v.y) > bound) return;
    const contact = computeVehicleObbContact(ped.x, ped.y, 0.4, v);
    if (!contact.hit) return;

    const pushX = ped.x + contact.nx * contact.penetration;
    const pushY = ped.y + contact.ny * contact.penetration;
    if (!this.world.isPointBlocked(pushX, pushY, 0.4)) {
      ped.x = pushX;
      ped.y = pushY;
    }

    if ((ped.vehicleRamCooldown ?? 0) > 0) return;
    const dmg = computeVehiclePedestrianImpactDamage(v, contact.damageNx, contact.damageNy, ped.downed);
    if (dmg <= 0) return;

    ped.vehicleRamCooldown = 0.45;
    const kbX = ped.x + contact.nx * 0.5;
    const kbY = ped.y + contact.ny * 0.5;
    if (!this.world.isPointBlocked(kbX, kbY, 0.4)) {
      ped.x = kbX;
      ped.y = kbY;
    }
    v.tireCoat = 2;
    this.damagePedestrian(ped, dmg, v.driverId);
    this.world.recentVehicleRunOvers.push({ x: ped.x, y: ped.y, speed: Math.hypot(v.vx, v.vy) });

    if (ped.hp <= 0) {
      this.manager.emergencyManager.tryDispatchAmbulance(ped.x, ped.y);
    }
  }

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
      );
    }
    this.world.recentShots.push({
      playerId: ped.id,
      weaponId,
      x: ped.x,
      y: ped.y,
      angle,
      isSilenced: weaponId === 'silenced_smg',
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
    this.world.recentShots.push({
      playerId: ped.id,
      weaponId: 'fist',
      x: ped.x,
      y: ped.y,
      angle: attackAngle,
      isSilenced: true,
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
      );
    } else if (targetCar) {
      targetCar.hp = Math.max(0, targetCar.hp - 12);
      this.world.recordMeleeHit(ped.id, targetCar.x, targetCar.y, dirX, dirY, false, false, false);
    }
  }

  /**
   * 障害物回避を考慮した歩行角度の算出
   * 概要: 目標座標へ向かう基本角度から、前方の車両や障害物を回避するための操舵角を返す
   * 理由: 歩行者NPCが駐車車両や建物角に引っかかってスタックするのを防ぐため
   * @param ped - 歩行者NPC
   * @param goalX - 目標X座標
   * @param goalY - 目標Y座標
   * @param excludeVehicleId - 回避対象から除外する車両ID（任意）
   * @param excludeActorId - 回避対象から除外するアクターID（任意）
   * @returns 回避操舵後の進行方向角（ラジアン）
   */
  private steerPedAroundObstacles(
    ped: NpcPedestrian,
    goalX: number,
    goalY: number,
    excludeVehicleId?: string | null,
    excludeActorId?: string | null,
  ): number {
    const dx = goalX - ped.x;
    const dy = goalY - ped.y;
    const baseAngle = Math.atan2(dy, dx);
    const goalDist = Math.hypot(dx, dy);
    return this.steerPedAroundObstaclesWithAngle(ped, baseAngle, goalDist, excludeVehicleId, excludeActorId);
  }

  /**
   * 既知の目標方向角と距離を用いて歩行NPCの障害物回避操舵角を計算する
   * @param ped 歩行NPC
   * @param baseAngle 目標方向角
   * @param goalDist 目標までの距離
   * @param excludeVehicleId 除外する車両ID
   * @param excludeActorId 除外するアクターID
   * @returns 回避操舵後の進行方向角
   */
  private steerPedAroundObstaclesWithAngle(
    ped: NpcPedestrian,
    baseAngle: number,
    goalDist: number,
    excludeVehicleId?: string | null,
    excludeActorId?: string | null,
  ): number {
    if (goalDist < 0.5) return baseAngle;

    const closestVeh = this.findNearestBlockingVehicle(ped, baseAngle, goalDist, excludeVehicleId);
    if (closestVeh) {
      return this.computeVehicleDodgeAngle(ped, closestVeh, baseAngle);
    }

    const buildingAngle = this.resolveBuildingDodgeAngle(ped, baseAngle, goalDist);
    if (buildingAngle !== null) {
      return buildingAngle;
    }

    const blockingActorFound = this.findNearestBlockingActor(ped, baseAngle, goalDist, excludeActorId);
    if (!blockingActorFound) return baseAngle;

    return this.resolveActorDodgeAngle(ped, baseAngle, this.bestActorDist, this.bestActorRelAngle);
  }

  /**
   * 進行方向前方の建物・壁を事前検知し、衝突前に左右の空き方向へ回避する
   * @param ped 歩行NPC
   * @param baseAngle 目標方向角
   * @param goalDist 目標までの距離
   * @returns 回避角度（前方開放時は null）
   */
  private resolveBuildingDodgeAngle(ped: NpcPedestrian, baseAngle: number, goalDist: number): number | null {
    const checkDist = Math.min(goalDist, 1.35);
    const frontBlocked = this.world.isPointBlocked(
      ped.x + Math.cos(baseAngle) * checkDist,
      ped.y + Math.sin(baseAngle) * checkDist,
      0.55,
      ped.z,
    );
    if (!frontBlocked) return null;

    const pref: 1 | -1 = (ped.avoidTimer ?? 0) > 0 && ped.avoidSide ? ped.avoidSide : 1;
    const offsets = pref > 0 ? DODGE_OFFSETS_POS : DODGE_OFFSETS_NEG;
    for (const off of offsets) {
      const cand = baseAngle + off;
      const blocked = this.world.isPointBlocked(
        ped.x + Math.cos(cand) * 1.4,
        ped.y + Math.sin(cand) * 1.4,
        0.45,
        ped.z,
      );
      if (!blocked) {
        ped.avoidSide = off >= 0 ? 1 : -1;
        ped.avoidTimer = 0.55;
        return cand;
      }
    }
    return null;
  }

  /**
   * 歩行NPCの進行方向前方を遮る最寄りの車両を探索する
   * 概要: 現在位置または1.4m前方地点で車両OBBと近接する最寄り車両を返す
   * 理由: 車両障害物探索を分離し steerPedAroundObstacles の複雑度を下げるため
   * @param ped - 歩行NPC
   * @param baseAngle - 目標方向角
   * @param goalDist - 目標までの距離
   * @param excludeVehicleId - 除外する車両ID
   * @returns 最寄りの遮蔽車両（なければ null）
   */
  /**
   * 車両が歩行者の前方進路を遮っているか判定する。
   * @param ped 歩行NPC
   * @param veh 判定対象車両
   * @param lookX 前方先読みX座標
   * @param lookY 前方先読みY座標
   * @returns 遮っている場合は true
   */
  private isVehicleBlockingAhead(ped: NpcPedestrian, veh: VehicleActor, lookX: number, lookY: number): boolean {
    const spec = VEHICLES[veh.category];
    const bound = (spec.lengthMeters + spec.widthMeters) * 0.5 + 2.3;
    if (Math.abs(ped.x - veh.x) > bound || Math.abs(ped.y - veh.y) > bound) return false;
    return isVehicleObbWithinDist(lookX, lookY, veh, 0.35) || isVehicleObbWithinDist(ped.x, ped.y, veh, 0.25);
  }

  /**
   * 歩行NPCの進行方向前方を遮る最寄りの車両を探索する
   * @param ped 歩行NPC
   * @param baseAngle 目標方向角
   * @param goalDist 目標までの距離
   * @param excludeVehicleId 除外する車両ID
   * @returns 最寄りの遮蔽車両（なければ null）
   */
  private findNearestBlockingVehicle(
    ped: NpcPedestrian,
    baseAngle: number,
    goalDist: number,
    excludeVehicleId?: string | null,
  ): VehicleActor | null {
    const key = spatialGridKey(Math.floor(ped.x * INV_VEH_GRID_CELL), Math.floor(ped.y * INV_VEH_GRID_CELL));
    const nearby = this.vehicleGrid.get(key);
    if (!nearby || nearby.length === 0) return null;

    let closestVeh: VehicleActor | null = null;
    const maxDist = Math.min(goalDist, 3.2);
    let closestDistSq = maxDist * maxDist;
    const lookX = ped.x + Math.cos(baseAngle) * 1.4;
    const lookY = ped.y + Math.sin(baseAngle) * 1.4;

    for (const veh of nearby) {
      if (veh.id === excludeVehicleId) continue;
      const dx = veh.x - ped.x;
      const dy = veh.y - ped.y;
      const dSq = dx * dx + dy * dy;
      if (dSq >= closestDistSq) continue;
      if (!this.isVehicleBlockingAhead(ped, veh, lookX, lookY)) continue;
      closestDistSq = dSq;
      closestVeh = veh;
    }
    return closestVeh;
  }

  /**
   * 車両を迂回するための左右接線方向角を算出する
   * 概要: 車両との表面距離に応じた回避角を左右で比較し目標角に近い側を返す
   * 理由: 車両回避角計算を分離し steerPedAroundObstacles を簡潔にするため
   * @param ped - 歩行NPC
   * @param closestVeh - 遮蔽車両
   * @param baseAngle - 目標方向角
   * @returns 回避方向角
   */
  private computeVehicleDodgeAngle(ped: NpcPedestrian, closestVeh: VehicleActor, baseAngle: number): number {
    const toVehAngle = Math.atan2(closestVeh.y - ped.y, closestVeh.x - ped.x);
    const curDistToVeh = computeVehicleObbContact(ped.x, ped.y, 0.55, closestVeh).surfaceDist;
    const dodgeOffset = curDistToVeh <= 0.3 ? Math.PI * 0.62 : Math.PI * 0.52;
    const leftAngle = toVehAngle - dodgeOffset;
    const rightAngle = toVehAngle + dodgeOffset;
    return Math.abs(angleDiff(baseAngle, leftAngle)) <= Math.abs(angleDiff(baseAngle, rightAngle))
      ? leftAngle
      : rightAngle;
  }

  /**
   * 歩行NPCの進行方向前方を遮る他アクター（プレイヤー/NPC/ガード）を探索する
   * 概要: 前方コーン内で横幅が干渉する最寄りアクターの距離と相対角を返す
   * 理由: 他アクター検知ループを分離し steerPedAroundObstacles の複雑度を下げるため
   * @param ped - 歩行NPC
   * @param baseAngle - 目標方向角
   * @param goalDist - 目標までの距離
   * @param excludeActorId - 除外するアクターID
   * @returns 最寄り遮蔽アクターの距離と相対角（なければ null）
   */
  /**
   * 単一の他アクターが歩行NPCの前方を遮るか判定し、最寄り候補を更新する。
   * @param ped 歩行NPC
   * @param cosA 目標方向角の余弦
   * @param sinA 目標方向角の正弦
   * @param a 判定対象アクター候補
   */
  private tryUpdateActorBlocker(ped: NpcPedestrian, cosA: number, sinA: number, a: ActorCandidate): void {
    const dx = a.x - ped.x;
    const dy = a.y - ped.y;
    if (Math.abs(dx) >= this.bestActorDist || Math.abs(dy) >= this.bestActorDist) return;
    const dot = dx * cosA + dy * sinA;
    if (dot <= 0) return;
    const crossSigned = cosA * dy - sinA * dx;
    if (Math.abs(crossSigned) >= 0.55 + a.radius) return;
    const dSq = dx * dx + dy * dy;
    if (dSq <= 1e-8 || dSq >= this.bestActorDistSq) return;
    const d = Math.sqrt(dSq);
    if (dot >= d * COS_ACTOR_CONE) {
      this.bestActorDist = d;
      this.bestActorDistSq = dSq;
      this.bestActorRelAngle = Math.atan2(crossSigned, dot);
      this.bestActorFound = true;
    }
  }

  /**
   * 空間グリッドの単一セルバケットから最寄りの遮蔽アクターを探索する。
   * @param ped 歩行NPC
   * @param cosA 目標方向角の余弦
   * @param sinA 目標方向角の正弦
   * @param bucket セル内のアクター候補配列
   * @param excludeActorId 除外するアクターID
   */
  private scanActorBucketForBlocker(
    ped: NpcPedestrian,
    cosA: number,
    sinA: number,
    bucket: ActorCandidate[],
    excludeActorId: string | null | undefined,
  ): void {
    for (const a of bucket) {
      if (a.id !== ped.id && a.id !== excludeActorId) {
        this.tryUpdateActorBlocker(ped, cosA, sinA, a);
      }
    }
  }

  /**
   * 歩行NPCの進行方向前方を遮る他アクター（プレイヤー/NPC/ガード）を探索する
   * @param ped 歩行NPC
   * @param baseAngle 目標方向角
   * @param goalDist 目標までの距離
   * @param excludeActorId 除外するアクターID
   * @returns 遮蔽アクターが見つかった場合は true（結果は bestActorDist/bestActorRelAngle に格納）
   */
  private findNearestBlockingActor(
    ped: NpcPedestrian,
    baseAngle: number,
    goalDist: number,
    excludeActorId?: string | null,
  ): boolean {
    const maxDist = Math.min(goalDist + 0.6, 2.8);
    this.bestActorDist = maxDist;
    this.bestActorDistSq = maxDist * maxDist;
    this.bestActorRelAngle = 0;
    this.bestActorFound = false;

    const cosA = Math.cos(baseAngle);
    const sinA = Math.sin(baseAngle);
    const gx0 = Math.floor((ped.x - maxDist) * INV_ACTOR_GRID_CELL);
    const gx1 = Math.floor((ped.x + maxDist) * INV_ACTOR_GRID_CELL);
    const gy0 = Math.floor((ped.y - maxDist) * INV_ACTOR_GRID_CELL);
    const gy1 = Math.floor((ped.y + maxDist) * INV_ACTOR_GRID_CELL);

    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const bucket = this.actorGrid.get(spatialGridKey(gx, gy));
        if (bucket && bucket.length > 0) {
          this.scanActorBucketForBlocker(ped, cosA, sinA, bucket, excludeActorId);
        }
      }
    }

    return this.bestActorFound;
  }

  /**
   * 遮蔽アクターを回避する最終進行方向角を決定する
   * 概要: 既存の回避側維持または相対角から優先側を決め、壁判定で塞がれていれば反対側へ切り替える
   * 理由: 回避方向決定ロジックを分離し steerPedAroundObstacles の複雑度を下げるため
   * @param ped - 歩行NPC
   * @param baseAngle - 目標方向角
   * @param closestActorDist - 遮蔽アクターまでの距離
   * @param closestRelAngle - 遮蔽アクターへの相対角
   * @returns 回避方向角
   */
  private resolveActorDodgeAngle(
    ped: NpcPedestrian,
    baseAngle: number,
    closestActorDist: number,
    closestRelAngle: number,
  ): number {
    let preferredSide: -1 | 1;
    if ((ped.avoidTimer ?? 0) > 0 && ped.avoidSide) {
      preferredSide = ped.avoidSide;
    } else if (Math.abs(closestRelAngle) < 0.08) {
      preferredSide = 1;
    } else {
      preferredSide = closestRelAngle < 0 ? 1 : -1;
    }

    const steerOffset = closestActorDist < 1.3 ? Math.PI * 0.48 : Math.PI * 0.36;
    const candPrimary = baseAngle + preferredSide * steerOffset;
    const candAlt = baseAngle - preferredSide * steerOffset;

    const primaryBlocked = this.world.isPointBlocked(
      ped.x + Math.cos(candPrimary) * 0.9,
      ped.y + Math.sin(candPrimary) * 0.9,
      ped.radius,
      ped.z,
    );
    let chosenSide: -1 | 1 = preferredSide;
    if (primaryBlocked) {
      const altBlocked = this.world.isPointBlocked(
        ped.x + Math.cos(candAlt) * 0.9,
        ped.y + Math.sin(candAlt) * 0.9,
        ped.radius,
        ped.z,
      );
      if (!altBlocked) chosenSide = -preferredSide as -1 | 1;
    }
    ped.avoidSide = chosenSide;
    ped.avoidTimer = 0.45;
    return baseAngle + chosenSide * steerOffset;
  }

  /**
   * 警官NPCのパトカー帰還試行
   * 概要: 元の車両が近距離に健全な状態で残っていれば帰還状態へ移行し、なければ通常歩行へ戻す
   * 理由: 追跡終了後の警官が不自然にその場へ立ち尽くすのを防ぐため
   * @param ped - 対象の警官NPC
   */
  private tryReturnPoliceToVehicle(ped: NpcPedestrian): void {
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
    this.rebuildActorSpatialGrid();
    this.rebuildVehicleSpatialGrid();
    this.gridsBuiltForTick = true;

    for (let i = this.pedestrians.length - 1; i >= 0; i--) {
      const ped = this.pedestrians[i];
      this.updateSinglePedestrian(ped, i, dt, this.alivePlayersBuf);
    }
    this.reactToFrameDangers();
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
    if (this.shouldDespawnPedestrian(ped, alivePlayers)) {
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
    if ((ped.avoidTimer ?? 0) > 0) ped.avoidTimer = Math.max(0, (ped.avoidTimer ?? 0) - dt);

    const pedGroundZ = ped.updateZPhysics(dt, this.groundElevFn, this.vehicleTopFn);
    if (ped.isWaterSubmerged(pedGroundZ, this.world.getTileAtWorld(ped.x, ped.y) === TileType.WATER)) {
      this.killPedestrian(ped);
      return;
    }
    if ((ped.shockProgress ?? 0) > 0) {
      ped.vx *= 0.2;
      ped.vy *= 0.2;
      return;
    }

    this.dispatchPedestrianState(ped, index, prevTimer, dt, alivePlayers);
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
   * @param alivePlayers - 生存プレイヤー一覧
   * @returns デスポーンすべきなら true
   */
  private shouldDespawnPedestrian(ped: NpcPedestrian, alivePlayers: PlayerEntity[]): boolean {
    if (alivePlayers.length === 0) return false;
    let minDistSq = Infinity;
    for (const p of alivePlayers) {
      const dx = p.x - ped.x;
      const dy = p.y - ped.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < minDistSq) minDistSq = dSq;
    }
    const isPolicePed = POLICE_PED_ROLES.has(ped.role);
    if (isPolicePed) {
      return (
        minDistSq >= POLICE_DESPAWN_DISTANCE * POLICE_DESPAWN_DISTANCE &&
        this.world.isOutsideAllPlayersVisibility(ped.x, ped.y)
      );
    }
    const isBusyEmergency =
      ped.state === 'reviving' || ped.state === 'firefighting' || ped.state === 'returning_to_vehicle';
    if (isBusyEmergency) return false;
    if (this.isGoneOutOfSight(ped)) return true;
    return (
      minDistSq >= PED_DESPAWN_DISTANCE * PED_DESPAWN_DISTANCE && this.world.isOutsideAllPlayersVisibility(ped.x, ped.y)
    );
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
      (x, y, r) => this.world.getVehicleTopAtPoint(x, y, r),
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
    const groundZ = this.world.getGroundElevationAt(ped.x, ped.y);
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
    if (ped.role === 'hansya_member' && ped.hansyaId && ped.state === 'walk') {
      this.checkHansyaHostilityEncounter(ped);
    }

    switch (ped.state) {
      case 'wait_crosswalk':
        this.updateWaitCrosswalkPedestrian(ped, dt);
        break;
      case 'steal_car':
        this.updateStealCarPedestrian(ped, dt);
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
        this.updateFirefightingPedestrian(ped, dt);
        break;
      case 'returning_to_vehicle':
        this.updateReturningToVehiclePedestrian(ped, index, dt);
        break;
      case 'retaliate':
      case 'combat':
      case 'arrest':
        this.updateCombatOrArrestPedestrian(ped, dt);
        break;
      case 'walk':
        this.updateWalkingPedestrian(ped, dt, alivePlayers);
        break;
    }
  }

  /**
   * 消火活動中の消防士NPCのタイマーを更新する
   * 概要: 消防士ロールの場合のみタイマーを減算し、完了したら車両帰還へ遷移する
   * 理由: switch内の条件分岐を抽出し dispatchPedestrianState の複雑度を下げるため
   * @param ped - 歩行NPC
   * @param dt - 経過時間（秒）
   */
  private updateFirefightingPedestrian(ped: NpcPedestrian, dt: number): void {
    if (ped.role !== 'firefighter') return;
    ped.timer = Math.max(0, ped.timer - dt);
    if (ped.timer <= 0) ped.state = 'returning_to_vehicle';
  }

  /**
   * 横断歩道待機中の歩行NPCを更新する
   * 概要: 信号が赤になるか信号から離れたら歩行状態へ戻す
   * 理由: 横断待ち処理を分離し複雑度を下げるため
   * @param ped - 歩行NPC
   * @param dt - 経過時間（秒）
   */
  private updateWaitCrosswalkPedestrian(ped: NpcPedestrian, dt: number): void {
    // スクランブル交差点の群衆は歩行者用の青で一斉に渡る（visual_update_daytime_tokyo_spec §9.3）
    if (this.manager.scrambleCrowd.updateWaiting(ped, dt)) return;
    ped.vx = 0;
    ped.vy = 0;
    const net = this.world.laneNetwork;
    if (net && ped.crossingAngle !== undefined && ped.crossingAngle !== null) {
      // v3 マップ: 待っている横断歩道の歩行者用の青（横切る車道の車両側が赤）になったら渡る（§7.6）
      if (canStartCrossing(ped, net, this.world.map, this.world.elapsedSec)) ped.state = 'walk';
      return;
    }
    const tl = findTrafficLightAt(this.world.map, ped.x, ped.y);
    if (!tl || getTrafficLightState(tl, this.world.elapsedSec, ped.angle) === 'red') {
      ped.state = 'walk';
    }
  }

  /**
   * 自動車泥棒NPCの車両強奪行動を更新する
   * 概要: 対象車両へ接近し、搭乗可能になったら元ドライバーを降ろして車両を奪う
   * 理由: 車両強奪処理を分離し複雑度を下げるため
   * @param ped - 歩行NPC
   * @param dt - 経過時間（秒）
   */
  private updateStealCarPedestrian(ped: NpcPedestrian, dt: number): void {
    if (ped.role !== 'car_thief') return;
    const targetCar = ped.targetId ? this.world.vehicles.get(ped.targetId) : null;
    if (!targetCar || targetCar.exploded || VEHICLES[targetCar.category].isLawEnforcement) return;
    if (!this.approachVehicleToEnter(ped, targetCar, dt)) return;

    this.takeOverVehicleAsThief(ped, targetCar);
    if (targetCar.hansyaId) {
      this.alertNearbyHansyaOnCarTheft(targetCar, ped.id);
    }
  }

  /**
   * 自動車泥棒NPCが対象車両のドライバーを降ろして運転席を奪う
   * 概要: 既存ドライバーを降車させ、泥棒用の暴走AI設定を車両へ付与して徒歩NPCを終了する
   * 理由: 乗っ取り処理を分離し updateStealCarPedestrian の複雑度を下げるため
   * @param ped - 自動車泥棒NPC
   * @param targetCar - 強奪対象車両
   */
  /**
   * 道路グラフから最寄りノードを起点にランダムなゴールノードまでの座標列を構築する
   * @param startX 乗車位置 X
   * @param startY 乗車位置 Y
   * @returns 経路座標列（グラフ未構築時は undefined）
   */
  private buildRandomGraphRouteFrom(startX: number, startY: number): Array<{ x: number; y: number }> | undefined {
    const net = this.world.laneNetwork;
    if (!net || net.nodes.size < 2) return undefined;
    let startId: string | null = null;
    let bestDist = Infinity;
    for (const [id, node] of net.nodes) {
      const d = Math.hypot(node.x - startX, node.y - startY);
      if (d < bestDist) {
        bestDist = d;
        startId = id;
      }
    }
    if (!startId) return undefined;
    const adj = this.buildLaneNodeAdjacency();
    return this.bfsRandomGoalRoute(startId, adj);
  }

  /**
   * LaneNetwork の経路からノード間の無向隣接リストを構築する
   * @returns ノードIDから隣接ノードID配列へのマップ
   */
  private buildLaneNodeAdjacency(): Map<string, string[]> {
    const adj = new Map<string, string[]>();
    const net = this.world.laneNetwork;
    if (!net) return adj;
    for (const p of net.paths.values()) {
      if (!p.fromNodeId || !p.toNodeId || p.fromNodeId === p.toNodeId) continue;
      const listA = adj.get(p.fromNodeId) ?? [];
      if (!listA.includes(p.toNodeId)) listA.push(p.toNodeId);
      adj.set(p.fromNodeId, listA);
      const listB = adj.get(p.toNodeId) ?? [];
      if (!listB.includes(p.fromNodeId)) listB.push(p.fromNodeId);
      adj.set(p.toNodeId, listB);
    }
    return adj;
  }

  /**
   * BFS で起点ノードから到達可能なランダムゴールまでの座標列を返す
   * @param startId 起点ノードID
   * @param adj 隣接リスト
   * @returns 座標列
   */
  private bfsRandomGoalRoute(startId: string, adj: Map<string, string[]>): Array<{ x: number; y: number }> | undefined {
    const net = this.world.laneNetwork;
    if (!net) return undefined;
    const parent = new Map<string, string | null>([[startId, null]]);
    const queue = [startId];
    for (let qi = 0; qi < queue.length; qi++) {
      const cur = queue[qi];
      for (const nxt of adj.get(cur) ?? []) {
        if (!parent.has(nxt)) {
          parent.set(nxt, cur);
          queue.push(nxt);
        }
      }
    }
    const candidates = queue.filter((id) => id !== startId);
    if (candidates.length === 0) return undefined;
    const goalId = candidates[Math.floor(this.world.random.next() * candidates.length)];
    return this.reconstructNodeRoute(net.nodes, parent, goalId);
  }

  /**
   * 親マップから目標ノードまでの座標列を復元する
   * @param nodes レーンノードマップ
   * @param parent BFS 親マップ
   * @param goalId ゴールノードID
   * @returns 座標列（2点未満なら undefined）
   */
  private reconstructNodeRoute(
    nodes: Map<string, { x: number; y: number }>,
    parent: Map<string, string | null>,
    goalId: string,
  ): Array<{ x: number; y: number }> | undefined {
    const route: Array<{ x: number; y: number }> = [];
    let cur: string | null | undefined = goalId;
    while (cur) {
      const node = nodes.get(cur);
      if (node) route.push({ x: node.x, y: node.y });
      cur = parent.get(cur);
    }
    route.reverse();
    return route.length >= 2 ? route : undefined;
  }

  /**
   * 自動車泥棒NPCが対象車両を奪って暴走運転を開始する
   * @param ped 自動車泥棒NPC
   * @param targetCar 対象車両
   */
  private takeOverVehicleAsThief(ped: NpcPedestrian, targetCar: VehicleActor): void {
    if (targetCar.isNpc && targetCar.driverId) {
      this.ejectDriverForCarjack(targetCar, ped.id, null);
    } else if (targetCar.driverId) {
      this.world.forceExitVehicle(targetCar.driverId, 2.0);
    }
    const thiefRoutePoints = this.buildRandomGraphRouteFrom(targetCar.x, targetCar.y);
    targetCar.driverId = ped.id;
    targetCar.isNpc = true;
    targetCar.aiControlMode = 'physics';
    targetCar.aiDriver = {
      role: 'car_thief',
      state: 'panic_drive',
      aggression: true,
      maxDriveSpeed: null,
      stayInCar: false,
      useCarWeapon: false,
      isAggressivePersonality: true,
      isDummyTraffic: false,
      stateTimer: 45.0,
      stopLineCooldown: 0,
      lastTileKey: '',
      threatSearch: 'none',
      threatReaction: 'none',
      crewDeployed: false,
      missionOrder: null,
      thiefRoutePoints,
      thiefRouteIndex: 0,
    };
    ped.alive = false;
  }

  /**
   * 勢力車強奪時に周囲の同勢力メンバーを交戦状態にする
   * 概要: 半径25m以内の生存同勢力メンバーを強奪犯に対する戦闘状態へ遷移させる
   * 理由: 反社勢反応ループを分離しネスト深度を下げるため
   * @param targetCar - 強奪された車両
   * @param thiefId - 強奪したNPC ID
   */
  private alertNearbyHansyaOnCarTheft(targetCar: VehicleActor, thiefId: string): void {
    for (const other of this.pedestrians) {
      if (
        other.alive &&
        other.role === 'hansya_member' &&
        other.hansyaId === targetCar.hansyaId &&
        Math.hypot(other.x - targetCar.x, other.y - targetCar.y) < 25
      ) {
        other.state = 'combat';
        other.targetId = thiefId;
      }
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
    if (!this.approachVehicleToEnter(ped, targetCar, dt)) return;

    if (targetCar.driverId) {
      if (this.world.players.has(targetCar.driverId)) {
        this.world.forceExitVehicle(targetCar.driverId, 2.0);
      } else if (targetCar.isNpc) {
        this.ejectDriverForCarjack(targetCar, ped.id, null);
      }
    }
    targetCar.doorTimer = Math.max(targetCar.doorTimer, 0.4);
    const driverRole: NpcDriverRole = PED_TO_DRIVER_ROLE[ped.role] ?? 'civilian';
    targetCar.driverId = ped.id;
    targetCar.isNpc = true;
    targetCar.aiControlMode = 'physics';
    targetCar.aiDriver = {
      role: driverRole,
      state: 'patrol',
      aggression: false,
      maxDriveSpeed: null,
      stayInCar: false,
      useCarWeapon: false,
      isAggressivePersonality: false,
      isDummyTraffic: false,
      hansyaId: ped.hansyaId,
      stateTimer: 5.0,
      stopLineCooldown: 0,
      lastTileKey: '',
      threatSearch: 'none',
      threatReaction: 'none',
      crewDeployed: false,
      missionOrder: null,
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
    const fleeDist = Math.hypot(ped.x - originX, ped.y - originY);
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
    const fleeAngle = this.steerPedAroundObstacles(
      ped,
      ped.x + Math.cos(ped.angle) * 3.0,
      ped.y + Math.sin(ped.angle) * 3.0,
    );
    ped.vx = Math.cos(fleeAngle) * FLEE_SPEED;
    ped.vy = Math.sin(fleeAngle) * FLEE_SPEED;
    const prevX = ped.x;
    const prevY = ped.y;
    this.world.moveActorOnFoot(ped, ped.vx * dt, ped.vy * dt, false);
    if (ped.x === prevX && ped.y === prevY) ped.angle = this.findUnblockedWalkAngle(ped, 1.1);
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
      const moveAngle = this.steerPedAroundObstacles(ped, target.x, target.y, null, target.id);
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
    const dx = veh.x - ped.x;
    const dy = veh.y - ped.y;
    const dist = Math.hypot(dx, dy);
    const surfaceDist = computeVehicleObbContact(ped.x, ped.y, 0.4, veh).surfaceDist;
    ped.angle = Math.atan2(dy, dx);
    if (dist > 2.5 && surfaceDist > 1.0) {
      const moveAngle = this.steerPedAroundObstacles(ped, veh.x, veh.y, veh.id);
      ped.angle = moveAngle;
      this.world.moveActorOnFoot(ped, Math.cos(moveAngle) * 5.5 * dt, Math.sin(moveAngle) * 5.5 * dt, false);
    } else {
      this.pedestrians.splice(index, 1);
    }
  }

  /**
   * 戦闘・反撃・逮捕状態の歩行NPCを更新する
   * 概要: ターゲット位置を特定し、法執行機関の対プレイヤー戦術または汎用戦闘を実行する
   * 理由: 戦闘/逮捕ロジックを分離しネストと複雑度を下げるため
   * @param ped - 歩行NPC
   * @param dt - 経過時間（秒）
   */
  private updateCombatOrArrestPedestrian(ped: NpcPedestrian, dt: number): void {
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
    const isGroundedTarget = targetPlayer.z - this.world.getGroundElevationAt(targetPlayer.x, targetPlayer.y) < 1.0;
    if (!playerVeh && canArrest && isGroundedTarget && dist <= footArrestDist) {
      this.world.bustPlayer(targetPlayer.id);
      this.tryReturnPoliceToVehicle(ped);
      return;
    }
    if (dist > footArrestDist) {
      this.movePedTowards(ped, tx, ty, moveSpeed, dt, null, targetPlayer.id);
    }
    this.executeCopAttack(ped, targetPlayer, playerVeh, isGroundedTarget, hasLos, tx, ty, dx, dy, dist);
  }

  /**
   * 停止中のプレイヤー車両に対する警官の接近・引きずり降ろし逮捕を実行する
   * 概要: 車体接触距離内なら逮捕し、それ以外は運転席ドア付近へ移動する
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
    if (canArrest && carSurfaceDist <= 0.48) {
      playerVeh.doorTimer = Math.max(playerVeh.doorTimer, 0.6);
      this.world.bustPlayer(targetPlayer.id);
      this.tryReturnPoliceToVehicle(ped);
      return;
    }
    const doorX = playerVeh.x + Math.cos(playerVeh.angle - Math.PI / 2) * 1.1;
    const doorY = playerVeh.y + Math.sin(playerVeh.angle - Math.PI / 2) * 1.1;
    ped.angle = this.steerPedAroundObstacles(ped, doorX, doorY, playerVeh.id, targetPlayer.id);
    this.world.moveActorOnFoot(ped, Math.cos(ped.angle) * moveSpeed * dt, Math.sin(ped.angle) * moveSpeed * dt, false);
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
      if (this.tryApproachCarDoorAndEject(ped, playerVeh, targetPlayer.id, dist, carSurfaceDist, moveSpeed, dt)) {
        ped.state = 'combat';
      }
      return;
    }

    this.advanceSwatFormation(ped, targetPlayer.id, tx, ty, dx, dy, dist, moveSpeed, dt);
    if (dist <= 16.0 && ped.fireCooldown <= 0 && hasLineOfSightInMap(this.world.map, ped.x, ped.y, tx, ty)) {
      this.fireNpcWeapon(ped, tx, ty, 'smg', 14, 16.0);
      ped.fireCooldown = 0.25;
    }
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
    const squad = ped.sourceVehicleId
      ? this.pedestrians.filter(
          (other) =>
            other.alive &&
            other.role === 'swat_trooper' &&
            other.sourceVehicleId === ped.sourceVehicleId &&
            other.state === 'combat' &&
            other.targetId === ped.targetId,
        )
      : [ped];
    const squadIdx = squad.indexOf(ped);
    if (squadIdx <= 0) {
      if (dist > 5.0) {
        this.movePedTowards(ped, tx, ty, moveSpeed, dt, null, targetPlayerId);
      }
      return;
    }
    const leader = squad[squadIdx - 1];
    const followX = leader.x - Math.cos(leader.angle) * 1.25;
    const followY = leader.y - Math.sin(leader.angle) * 1.25;
    const followDist = Math.hypot(followX - ped.x, followY - ped.y);
    if (followDist > 0.35) {
      ped.angle = this.steerPedAroundObstacles(ped, followX, followY, null, leader.id);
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
      this.tryApproachCarDoorAndEject(ped, playerVeh, targetPlayer.id, dist, carSurfaceDist, moveSpeed, dt);
      return;
    }
    if (dist > 2.2) {
      this.movePedTowards(ped, tx, ty, moveSpeed, dt, null, targetPlayer.id);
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
      const moveAngle = this.steerPedAroundObstacles(ped, tx, ty, null, ped.targetId);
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

  /**
   * 通常歩行状態(walk)の歩行者NPC更新
   * 概要: ロール別の割り込み遷移・横断歩道/方向転換判定・障害物回避移動を順次実行する
   * 理由: 歩行状態のロジックを状態別ハンドラとして分離し見通しを良くするため
   * @param ped - 歩行者NPC
   * @param dt - 経過時間（秒）
   * @param alivePlayers - 生存プレイヤーの簡易情報配列
   */
  private updateWalkingPedestrian(
    ped: NpcPedestrian,
    dt: number,
    alivePlayers: Array<{
      id: string;
      x: number;
      y: number;
      wantedLevel: number;
      invisTimer: number;
      vehicleId: string | null;
    }>,
  ): void {
    if (this.tryTransitionWalkingRole(ped, dt, alivePlayers)) {
      return;
    }

    // 群衆の横断中は横断歩道・信号の判断を飛ばしてまっすぐ渡る（§9.3）
    const crowdCrossing = this.manager.scrambleCrowd.steerWalker(ped, this.world.roadSurfaces, dt);
    if (!crowdCrossing && this.resolveWalkingCrosswalkOrTurn(ped)) {
      return;
    }

    const prevAngle = ped.angle;
    const moveAngle = this.steerPedAroundObstaclesWithAngle(ped, prevAngle, 3.0, null, null);
    const step = PED_WALK_SPEED * dt;
    const dx = Math.cos(moveAngle) * step;
    const dy = Math.sin(moveAngle) * step;
    const prevX = ped.x;
    const prevY = ped.y;
    this.world.moveActorOnFoot(ped, dx, dy, false);
    if (ped.x !== prevX || ped.y !== prevY) {
      ped.vx = (ped.x - prevX) / dt;
      ped.vy = (ped.y - prevY) / dt;
    } else {
      ped.vx = 0;
      ped.vy = 0;
      ped.angle += Math.PI / 2;
    }
  }

  /**
   * 歩行中NPCのロール別状態遷移・群衆追従を処理する
   * 概要: 自動車泥棒・警官・反社勢・強盗の目標捕捉による状態遷移と横並び歩きの並走整列を行う
   * 理由: ロール別の周囲反応分岐を分離し updateWalkingPedestrian の複雑度を下げるため
   * @param ped - 歩行NPC
   * @param dt - 経過時間（秒）
   * @param alivePlayers - 生存プレイヤー一覧
   * @returns 状態遷移して歩行を中断する場合は true
   */
  private tryTransitionWalkingRole(
    ped: NpcPedestrian,
    dt: number,
    alivePlayers: Array<{
      id: string;
      x: number;
      y: number;
      wantedLevel: number;
      invisTimer: number;
      vehicleId: string | null;
    }>,
  ): boolean {
    if (ped.role === 'car_thief') return this.tryFindCarToSteal(ped);
    if (ped.role === 'cop') return this.tryAlertWalkingCop(ped, alivePlayers);
    if (ped.role === 'hansya_member' && ped.hansyaId) return this.tryAlertWalkingHansya(ped, alivePlayers);
    if (ped.role === 'mugger') return this.tryAlertWalkingMugger(ped, alivePlayers);
    if (ped.role === 'side_by_side_walker') this.alignSideBySideWalker(ped, dt);
    return false;
  }

  /**
   * 歩行中の自動車泥棒が奪える近隣車両を探索する
   * 概要: 半径16m以内の非警察・低速車両を見つけた場合 steal_car 状態へ遷移する
   * 理由: 車両探索ループを分離し複雑度を下げるため
   * @param ped - 自動車泥棒NPC
   * @returns 目標車両を見つけた場合は true
   */
  private tryFindCarToSteal(ped: NpcPedestrian): boolean {
    let bestVeh: VehicleActor | null = null;
    let bestDist = 16;
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || v.category === 'train' || VEHICLES[v.category].isLawEnforcement) continue;
      if (Math.hypot(v.vx, v.vy) > 18) continue;
      const d = Math.hypot(v.x - ped.x, v.y - ped.y);
      if (d < bestDist) {
        bestDist = d;
        bestVeh = v;
      }
    }
    if (!bestVeh) return false;
    ped.state = 'steal_car';
    ped.targetId = bestVeh.id;
    return true;
  }

  /**
   * 巡回中の警官NPCが手配プレイヤーを視認したか判定する
   * 概要: 20m以内で視線が通る手配中プレイヤーがいれば arrest 状態へ遷移する
   * 理由: 警官索敵ロジックを分離し複雑度を下げるため
   * @param ped - 警官NPC
   * @param alivePlayers - 生存プレイヤー一覧
   * @returns 追跡開始した場合は true
   */
  private tryAlertWalkingCop(
    ped: NpcPedestrian,
    alivePlayers: Array<{ id: string; x: number; y: number; wantedLevel: number; invisTimer: number }>,
  ): boolean {
    const target = alivePlayers.find(
      (p) =>
        p.wantedLevel > 0 &&
        p.invisTimer <= 0 &&
        Math.hypot(p.x - ped.x, p.y - ped.y) < 20 &&
        hasLineOfSightInMap(this.world.map, ped.x, ped.y, p.x, p.y),
    );
    if (!target) return false;
    ped.state = 'arrest';
    ped.targetId = target.id;
    return true;
  }

  /**
   * 歩行中の反社勢NPCが敵対プレイヤーを視認したか判定する
   * 概要: 18m以内で友好度が負のプレイヤーを視認した場合 combat 状態へ遷移する
   * 理由: 反社勢索敵ロジックを分離し複雑度を下げるため
   * @param ped - 反社勢NPC
   * @param alivePlayers - 生存プレイヤー一覧
   * @returns 交戦開始した場合は true
   */
  private tryAlertWalkingHansya(
    ped: NpcPedestrian,
    alivePlayers: Array<{ id: string; x: number; y: number; invisTimer: number }>,
  ): boolean {
    const hansyaId = ped.hansyaId;
    if (!hansyaId) return false;
    const hostilePlayer = alivePlayers.find(
      (p) =>
        p.invisTimer <= 0 &&
        this.manager.getRespect(p.id, hansyaId) < 0 &&
        Math.hypot(p.x - ped.x, p.y - ped.y) < 18 &&
        hasLineOfSightInMap(this.world.map, ped.x, ped.y, p.x, p.y),
    );
    if (!hostilePlayer) return false;
    ped.state = 'combat';
    ped.targetId = hostilePlayer.id;
    return true;
  }

  /**
   * 歩行中の暴漢NPCが徒歩プレイヤーを視認したか判定する
   * 概要: 9m以内の非搭乗プレイヤーを視認した場合 retaliate 状態へ遷移する
   * 理由: 暴漢索敵ロジックを分離し複雑度を下げるため
   * @param ped - 暴漢NPC
   * @param alivePlayers - 生存プレイヤー一覧
   * @returns 襲撃開始した場合は true
   */
  private tryAlertWalkingMugger(
    ped: NpcPedestrian,
    alivePlayers: Array<{ id: string; x: number; y: number; invisTimer: number; vehicleId: string | null }>,
  ): boolean {
    const victim = alivePlayers.find(
      (p) =>
        !p.vehicleId &&
        p.invisTimer <= 0 &&
        Math.hypot(p.x - ped.x, p.y - ped.y) < 9 &&
        hasLineOfSightInMap(this.world.map, ped.x, ped.y, p.x, p.y),
    );
    if (!victim) return false;
    ped.state = 'retaliate';
    ped.targetId = victim.id;
    return true;
  }

  /**
   * 歩行中の横並び歩きNPCを近くの先行NPCと横に並べて並走させる
   * 概要: 8m以内のIDが小さい横並び歩きNPCに対して左右どちらかの横位置（約1.0m）へ寄せつつ進行方向を補間する
   * 理由: 横並び歩き集団の並走行動を分離し複雑度を下げるため
   * @param ped - 横並び歩きNPC
   * @param dt - 経過時間（秒）
   */
  private alignSideBySideWalker(ped: NpcPedestrian, dt: number): void {
    const leader = this.pedestrians.find(
      (other) =>
        other.id !== ped.id &&
        other.alive &&
        other.role === 'side_by_side_walker' &&
        other.state === 'walk' &&
        Math.hypot(other.x - ped.x, other.y - ped.y) < 8,
    );
    if (!leader || leader.id >= ped.id) return;
    const fwdX = Math.cos(leader.angle);
    const fwdY = Math.sin(leader.angle);
    const rightX = -fwdY;
    const rightY = fwdX;
    const lat = (ped.x - leader.x) * rightX + (ped.y - leader.y) * rightY;
    const side = lat >= 0 ? 1 : -1;
    const slotX = leader.x + rightX * side * 1.0 + fwdX * 0.4;
    const slotY = leader.y + rightY * side * 1.0 + fwdY * 0.4;
    const slotDist = Math.hypot(slotX - ped.x, slotY - ped.y);
    let targetAngle = leader.angle;
    if (slotDist > 0.35) {
      const slotAngle = Math.atan2(slotY - ped.y, slotX - ped.x);
      const blend = Math.min(0.65, slotDist * 0.35);
      targetAngle = leader.angle + angleDiff(slotAngle, leader.angle) * blend;
    }
    const diff = angleDiff(targetAngle, ped.angle);
    ped.angle += Math.max(-3.0 * dt, Math.min(3.0 * dt, diff * 3.5));
  }

  /**
   * タイルマップ上で歩道から車道へ出る際の信号待機または歩道沿い旋回を処理する
   * @param ped - 歩行NPC
   * @param nextX - 前方確認 X 座標
   * @param nextY - 前方確認 Y 座標
   * @returns 信号待ちで停止する場合は true
   */
  private handleTileRoadCrossing(ped: NpcPedestrian, nextX: number, nextY: number): boolean {
    const tl = findTrafficLightAt(this.world.map, nextX, nextY);
    if (tl) {
      if (getTrafficLightState(tl, this.world.elapsedSec, ped.angle) !== 'red') {
        ped.state = 'wait_crosswalk';
        ped.vx = 0;
        ped.vy = 0;
        return true;
      }
      return false;
    }
    this.tryTurnAlongSidewalk(ped);
    return false;
  }

  /**
   * 歩行NPCの前方障害物回避および横断歩道待機・歩道沿い旋回を解決する
   * 概要: 前方が建物等なら旋回し、歩道から車道へ出る際は信号待機または歩道方向へ曲がる
   * 理由: タイル判定と旋回ロジックを分離し updateWalkingPedestrian の複雑度を下げるため
   * @param ped - 歩行NPC
   * @returns 信号待ちで停止する場合は true
   */
  private resolveWalkingCrosswalkOrTurn(ped: NpcPedestrian): boolean {
    const map = this.world.map;
    const tileSize = map.tileSize;
    const curTx = Math.floor(ped.x / tileSize);
    const curTy = Math.floor(ped.y / tileSize);
    const curValid = curTy >= 0 && curTx >= 0 && curTx < map.width && curTy < map.height;
    const curTile = curValid ? map.tiles[curTy * map.width + curTx] : TileType.SIDEWALK;
    const onWalkableTile = curTile === TileType.SIDEWALK || curTile === TileType.PARK;

    const lookDist = 1.1;
    const nextX = ped.x + Math.cos(ped.angle) * lookDist;
    const nextY = ped.y + Math.sin(ped.angle) * lookDist;
    const nextTx = Math.floor(nextX / tileSize);
    const nextTy = Math.floor(nextY / tileSize);
    const nextValid = nextTx >= 1 && nextTy >= 1 && nextTx < map.width - 1 && nextTy < map.height - 1;
    const nextTile = nextValid ? map.tiles[nextTy * map.width + nextTx] : TileType.BUILDING;

    if (!nextValid || this.isBlockedPedTerrain(nextX, nextY, nextTile, ped.radius, ped.z)) {
      ped.angle = this.findUnblockedWalkAngle(ped, lookDist);
      return false;
    }
    const net = this.world.laneNetwork;
    const surfaces = this.world.roadSurfaces;
    if (net && surfaces) return this.resolveV3RoadWalk(ped, net, surfaces, nextX, nextY);
    if (!onWalkableTile || nextTile !== TileType.ROAD) return false;
    return this.handleTileRoadCrossing(ped, nextX, nextY);
  }

  /**
   * v3 マップの平常歩行の道路ルール（車道を避ける・横断歩道でだけ渡る・信号を待つ。npc_vehicle_ai_spec.md §7.6）
   * @param ped - 歩行NPC
   * @param net - 車線ネットワーク（横断歩道）
   * @param surfaces - 車道・歩道の範囲
   * @param nextX - 事前計算済みの前方先読みX座標
   * @param nextY - 事前計算済みの前方先読みY座標
   * @returns 横断待ちで歩行を止める場合は true
   */
  private resolveV3RoadWalk(
    ped: NpcPedestrian,
    net: NonNullable<WorldState['laneNetwork']>,
    surfaces: NonNullable<WorldState['roadSurfaces']>,
    nextX?: number,
    nextY?: number,
  ): boolean {
    const decision = decidePedestrianRoadWalk(ped, net, surfaces, this.world.map, this.world.elapsedSec, nextX, nextY);
    if (decision === 'wait') {
      ped.state = 'wait_crosswalk';
      ped.vx = 0;
      ped.vy = 0;
      return true;
    }
    if (decision === 'turn_along_sidewalk') turnAlongSidewalk(ped, surfaces);
    return false;
  }

  /**
   * 指定座標とタイル種別が歩行NPCにとって進入不可か判定する
   * 概要: 衝突点または建物・水・線路タイルであれば true を返す
   * 理由: 進入不可判定を共通化し複数箇所の条件式を簡潔にするため
   * @param x - ワールドX座標
   * @param y - ワールドY座標
   * @param tile - タイル種別
   * @param radius - 当たり判定半径
   * @param z - 高さ座標
   * @returns 進入不可なら true
   */
  private isBlockedPedTerrain(x: number, y: number, tile: TileType, radius: number, z: number): boolean {
    if (tile === TileType.BUILDING || tile === TileType.WATER || tile === TileType.RAIL) return true;
    return this.world.isPointBlocked(x, y, radius, z);
  }

  /**
   * 前方が塞がれている歩行NPCの迂回可能角度を探索する
   * 概要: 候補オフセット角を順に試し最初に進入可能な角度を返す
   * 理由: 旋回探索ループを分離し複雑度を下げるため
   * @param ped - 歩行NPC
   * @param lookDist - 先読み距離
   * @returns 選択された角度
   */
  private findUnblockedWalkAngle(ped: NpcPedestrian, lookDist: number): number {
    const map = this.world.map;
    const tileSize = map.tileSize;
    for (const offset of TURN_CANDIDATES) {
      const candAngle = ped.angle + offset;
      const cx = ped.x + Math.cos(candAngle) * lookDist;
      const cy = ped.y + Math.sin(candAngle) * lookDist;
      const ctx = Math.floor(cx / tileSize);
      const cty = Math.floor(cy / tileSize);
      if (ctx < 1 || cty < 1 || ctx >= map.width - 1 || cty >= map.height - 1) continue;
      const ct = map.tiles[cty * map.width + ctx];
      if (!this.isBlockedPedTerrain(cx, cy, ct, ped.radius, ped.z)) {
        return candAngle;
      }
    }
    return ped.angle + Math.PI;
  }

  /**
   * 信号機のない車道手前で歩道が続く左右方向へ旋回を試みる
   * 概要: ±90度方向に歩道・公園タイルがあればそちらへ向きを変える
   * 理由: 歩道沿い旋回ループを分離し複雑度を下げるため
   * @param ped - 歩行NPC
   */
  private tryTurnAlongSidewalk(ped: NpcPedestrian): void {
    const tileSize = this.world.map.tileSize;
    const sideTurn =
      ((this.manager.peekSeq() + Math.floor(this.world.elapsedSec * 10)) % 2 === 0 ? 1 : -1) * (Math.PI / 2);
    for (const offset of [sideTurn, -sideTurn]) {
      const candAngle = ped.angle + offset;
      const cx = ped.x + Math.cos(candAngle) * tileSize * 0.55;
      const cy = ped.y + Math.sin(candAngle) * tileSize * 0.55;
      const ctx = Math.floor(cx / tileSize);
      const cty = Math.floor(cy / tileSize);
      if (this.isWalkablePedTile(ctx, cty) && !this.world.isPointBlocked(cx, cy, ped.radius, ped.z)) {
        ped.angle = candAngle;
        break;
      }
    }
  }

  /**
   * 車両への搭乗接近処理
   * 概要: 対象車両の外周付近まで障害物を避けながら接近し、搭乗可能距離に達したか判定する
   * 理由: 警官の帰還や車泥棒の車両接近ロジックを共通化するため
   * @param ped - 歩行者NPC
   * @param targetCar - 目標車両エンティティ
   * @param dt - 経過時間（秒）
   * @returns 搭乗可能な距離に到達していれば true
   */
  private approachVehicleToEnter(ped: NpcPedestrian, targetCar: VehicleActor, dt: number): boolean {
    const dx = targetCar.x - ped.x;
    const dy = targetCar.y - ped.y;
    const dist = Math.hypot(dx, dy);
    const surfaceDist = computeVehicleObbContact(ped.x, ped.y, 0.4, targetCar).surfaceDist;
    ped.angle = Math.atan2(dy, dx);
    if (dist > 2.2 && surfaceDist > 0.9) {
      const moveAngle = this.steerPedAroundObstacles(ped, targetCar.x, targetCar.y, targetCar.id);
      ped.angle = moveAngle;
      this.world.moveActorOnFoot(ped, Math.cos(moveAngle) * 6.0 * dt, Math.sin(moveAngle) * 6.0 * dt, false);
      return false;
    }
    return true;
  }

  /**
   * 指定座標への障害物回避移動
   * 概要: 障害物回避を考慮した方向へ指定速度で歩行者NPCを移動させる
   * 理由: 追跡や逃走などの目標座標移動を共通ヘルパーで簡潔に記述するため
   * @param ped - 歩行者NPC
   * @param tx - 目標X座標
   * @param ty - 目標Y座標
   * @param moveSpeed - 移動速度
   * @param dt - 経過時間（秒）
   * @param ignoreVehicleId - 回避判定から除外する車両ID（任意）
   * @param ignorePlayerId - 回避判定から除外するプレイヤーID（任意）
   */
  private movePedTowards(
    ped: NpcPedestrian,
    tx: number,
    ty: number,
    moveSpeed: number,
    dt: number,
    ignoreVehicleId: string | null = null,
    ignorePlayerId: string | null = null,
  ): void {
    ped.angle = this.steerPedAroundObstacles(ped, tx, ty, ignoreVehicleId, ignorePlayerId);
    this.world.moveActorOnFoot(ped, Math.cos(ped.angle) * moveSpeed * dt, Math.sin(ped.angle) * moveSpeed * dt, false);
  }

  /**
   * プレイヤー車両ドアへの接近および引きずり出し処理
   * 概要: 運転席ドアへ接近し、十分近ければドアを開放してプレイヤーを強制降車させる
   * 理由: 警官の逮捕時および車泥棒のカージャック時の降車強制処理を共通化するため
   * @param ped - 歩行者NPC
   * @param playerVeh - プレイヤーが搭乗中の車両
   * @param targetPlayerId - 対象プレイヤーID
   * @param dist - 車両中心までの距離
   * @param carSurfaceDist - 車両外周までの最短距離
   * @param moveSpeed - 移動速度
   * @param dt - 経過時間（秒）
   * @returns プレイヤーを強制降車させた場合は true
   */
  private tryApproachCarDoorAndEject(
    ped: NpcPedestrian,
    playerVeh: VehicleActor,
    targetPlayerId: string,
    dist: number,
    carSurfaceDist: number,
    moveSpeed: number,
    dt: number,
  ): boolean {
    if (dist <= 2.4 || carSurfaceDist <= 1.1) {
      playerVeh.doorTimer = Math.max(playerVeh.doorTimer, 0.6);
      this.world.forceExitVehicle(targetPlayerId);
      return true;
    }
    const doorX = playerVeh.x + Math.cos(playerVeh.angle - Math.PI / 2) * 1.1;
    const doorY = playerVeh.y + Math.sin(playerVeh.angle - Math.PI / 2) * 1.1;
    this.movePedTowards(ped, doorX, doorY, moveSpeed, dt, playerVeh.id, targetPlayerId);
    return false;
  }
}
