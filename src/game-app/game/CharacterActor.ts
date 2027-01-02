import { vectorLength } from '../../domain/math/scalar';
import { JUMP_GRAVITY, JUMP_SPEED } from '../../domain/vfx/boardingJump';
import type { BoardingState, UsedDoor } from './BoardingState';
import { ACTOR_COLLISION_RADIUS, type ActorRole, type ActorRoleConfig, getActorRoleConfig } from './config/actorConfig';
import { PLAYER_CONFIG } from './constants';
import type { WeaponId } from './GameTypes';
import type { NpcPedRole, NpcPedState } from './npc/NpcTypes';
import type { CombatantState, KillCause } from './rules/GameRules';
import { WorldActor } from './WorldActor';

export interface PendingExplosionKill {
  attackerId: string | null;
  cause: KillCause;
  detail?: string;
}

export interface WeaponSlot {
  id: WeaponId;
  ammo: number;
}

export interface CharacterActorInit {
  id: string;
  numericId?: number;
  role: ActorRole;
  x: number;
  y: number;
  z?: number;
  vz?: number;
  vx?: number;
  vy?: number;
  angle?: number;
  hp?: number;
  maxHp?: number;
  armor?: number;
  alive?: boolean;
  downed?: boolean;
  timer?: number;
  weapons?: WeaponSlot[];
  activeWeaponIndex?: number;
  fireCooldown?: number;
  hansyaId?: string;
}

/** 壁ずり移動時の角度探索ステップ（ラジアン: 15°, 30°, 45°, 60°, 75°, 90°, 105°） */
const SLIDE_OFFSET_ANGLES = [
  Math.PI / 12,
  Math.PI / 6,
  Math.PI / 4,
  Math.PI / 3,
  (Math.PI * 5) / 12,
  Math.PI / 2,
  (Math.PI * 7) / 12,
];

/**
 * 処理名: 状態タイマー減算
 *
 * 処理概要:
 * 正の残り時間を dt だけ減らして 0 で止め、0 以下の値はそのまま返す。
 *
 * 実装理由:
 * 無敵・透明・電撃・各種クールダウンなど 10 種類のタイマーで同じ減算規則を共有するため。
 * dt >= 0 では `value > 0 ? Math.max(0, value - dt) : value` と同値で、分岐を持たない形にしている。
 * @param value 現在の残り時間（秒）
 * @param dt 経過時間（秒、0 以上）
 * @returns 減算後の残り時間（秒）
 */
function decayTimer(value: number, dt: number): number {
  return Math.min(value, Math.max(0, value - dt));
}

/** 指定座標が進入不可か判定する関数 */
type PointBlockedFn = (cx: number, cy: number, radius: number, z: number) => boolean;

/**
 * 軸ごとの独立移動フォールバック判定
 * @param pos 移動対象の座標（動けた軸だけ書き換える）
 * @param pos.x 現在 X 座標
 * @param pos.y 現在 Y 座標
 * @param dx X 方向移動量
 * @param dy Y 方向移動量
 * @param radius 衝突半径
 * @param z 現在 Z 高度
 * @param isPointBlocked 進入不可判定関数
 * @returns いずれかの軸で移動できた場合は true
 */
function slideAlongAxes(
  pos: { x: number; y: number },
  dx: number,
  dy: number,
  radius: number,
  z: number,
  isPointBlocked: PointBlockedFn,
): boolean {
  // X 軸を先に試し、Y 軸は X 軸の結果位置から試す
  const stepX = Math.abs(dx) > 1e-6 && !isPointBlocked(pos.x + dx, pos.y, radius, z);
  if (stepX) pos.x += dx;
  const stepY = Math.abs(dy) > 1e-6 && !isPointBlocked(pos.x, pos.y + dy, radius, z);
  if (stepY) pos.y += dy;
  return stepX || stepY;
}

/**
 * 進入できる座標なら、そこへ移す
 * @param pos 移動対象の座標
 * @param pos.x 現在 X 座標
 * @param pos.y 現在 Y 座標
 * @param x 移動先 X 座標
 * @param y 移動先 Y 座標
 * @param radius 衝突半径
 * @param z 現在 Z 高度
 * @param isPointBlocked 進入不可判定関数
 * @returns 移せた場合は true
 */
function moveIfOpen(
  pos: { x: number; y: number },
  x: number,
  y: number,
  radius: number,
  z: number,
  isPointBlocked: PointBlockedFn,
): boolean {
  if (isPointBlocked(x, y, radius, z)) return false;
  pos.x = x;
  pos.y = y;
  return true;
}

/**
 * 処理名: 壁ずり水平移動
 *
 * 処理概要:
 * 目標座標が壁や障害物で遮蔽されている場合、X/Y 軸個別判定に加えて進行方向左右への角度探索を行い、
 * 斜め壁や角に対して停止せず壁沿いにスライド移動する。
 *
 * 実装理由:
 * X/Y 分離判定だけでは斜め道路沿いの建物ポリゴンや高架バリアで停止してしまうため、
 * プレイヤー・NPC・アクター押し出しのすべてで共通の壁ずり移動を実現するため。
 * 全員が毎ティック呼ぶので、結果のオブジェクトを作らず座標を直接書き換える。
 * @param pos 移動対象の座標（動けたときだけ書き換える）
 * @param pos.x 現在 X 座標
 * @param pos.y 現在 Y 座標
 * @param dx X 方向移動量
 * @param dy Y 方向移動量
 * @param radius 衝突半径
 * @param z 現在 Z 高度
 * @param isPointBlocked 進入不可判定関数
 * @returns 移動できた場合は true
 */
export function moveWithSliding(
  pos: { x: number; y: number },
  dx: number,
  dy: number,
  radius: number,
  z: number,
  isPointBlocked: PointBlockedFn,
): boolean {
  const dist = vectorLength(dx, dy);
  if (dist <= 1e-6) return false;
  const { x, y } = pos;
  if (moveIfOpen(pos, x + dx, y + dy, radius, z, isPointBlocked)) return true;
  const baseAngle = Math.atan2(dy, dx);
  for (const off of SLIDE_OFFSET_ANGLES) {
    const slideDist = dist * Math.max(0.35, Math.cos(off));
    const plus = baseAngle + off;
    if (moveIfOpen(pos, x + Math.cos(plus) * slideDist, y + Math.sin(plus) * slideDist, radius, z, isPointBlocked)) {
      return true;
    }
    const minus = baseAngle - off;
    if (moveIfOpen(pos, x + Math.cos(minus) * slideDist, y + Math.sin(minus) * slideDist, radius, z, isPointBlocked)) {
      return true;
    }
  }
  return slideAlongAxes(pos, dx, dy, radius, z, isPointBlocked);
}

/**
 * プレイヤー・Bot・NPC 歩行者が継承する共通キャラクター基底クラス。
 * 座標・Z軸物理・HP/アーマー・状態異常・武器スロット・乗降・手配度などを一元管理する。
 */
export abstract class CharacterActor extends WorldActor {
  role: ActorRole;
  radius: number;
  armor: number;
  alive: boolean;
  downed: boolean;
  timer: number;

  invulnTimer: number;
  invisTimer: number;
  electroTimer: number;
  electroCooldown: number;
  doubleDamageTimer: number;
  fastReloadTimer: number;
  stunTimer: number;
  stunCooldown: number;
  vehicleRamCooldown: number;

  shockProgress: number;
  isShockedThisTick: boolean;
  isCharred: boolean;

  weapons: WeaponSlot[];
  activeWeaponIndex: number;
  fireCooldown: number;
  throwChargeSec: number;
  punchTimer: number;

  vehicleId: string | null;
  pendingExit: boolean;
  /** 乗り降りの動作の進行状態（動作中でなければ null。player_controls.md §5.5） */
  boarding: BoardingState | null;
  /** 最後に乗り降りした扉（乗った扉から降りるために使う。無ければ null） */
  usedDoor: UsedDoor | null;

  wantedLevel: number;
  crimeScore: number;
  wantedCooldownTimer: number;
  lastCrimeX: number | null;
  lastCrimeY: number | null;

  hansyaId?: string;
  pendingExplosionKill: PendingExplosionKill | null;

  /**
   * キャラクターアクターの初期化。
   * 役割に応じた基本設定を読み込み、位置・ステータス・タイマー・所持武器を初期化する。
   * プレイヤーとNPCが共通の基底状態を持つようにするため。
   * @param init 初期化パラメータ
   */
  constructor(init: CharacterActorInit) {
    const cfg = getActorRoleConfig(init.role);
    const maxHp = init.maxHp ?? cfg.maxHp;
    const hp = init.hp ?? maxHp;
    super({
      id: init.id,
      numericId: init.numericId,
      x: init.x,
      y: init.y,
      z: init.z,
      vz: init.vz,
      vx: init.vx,
      vy: init.vy,
      angle: init.angle,
      hp,
      maxHp,
    });
    this.role = init.role;
    this.radius = ACTOR_COLLISION_RADIUS;

    this.armor = init.armor ?? 0;
    this.alive = init.alive ?? true;
    this.downed = init.downed ?? false;
    this.timer = init.timer ?? 0;

    this.invulnTimer = 0;
    this.invisTimer = 0;
    this.electroTimer = 0;
    this.electroCooldown = 0;
    this.doubleDamageTimer = 0;
    this.fastReloadTimer = 0;
    this.stunTimer = 0;
    this.stunCooldown = 0;
    this.vehicleRamCooldown = 0;

    this.shockProgress = 0;
    this.isShockedThisTick = false;
    this.isCharred = false;
    this.pendingExplosionKill = null;

    this.weapons = init.weapons ? init.weapons.map((w) => ({ ...w })) : [{ id: 'fist', ammo: Infinity }];
    this.activeWeaponIndex = init.activeWeaponIndex ?? 0;
    this.fireCooldown = init.fireCooldown ?? 0;
    this.throwChargeSec = 0;
    this.punchTimer = 0;

    this.vehicleId = null;
    this.pendingExit = false;
    this.boarding = null;
    this.usedDoor = null;

    this.wantedLevel = 0;
    this.crimeScore = 0;
    this.wantedCooldownTimer = 0;
    this.lastCrimeX = null;
    this.lastCrimeY = null;

    this.hansyaId = init.hansyaId;
  }

  /**
   * 生存判定（WorldActor 実装）。
   * @returns 生存している場合は true
   */
  override get isAlive(): boolean {
    return this.alive;
  }

  /**
   * 役割設定取得。
   * 現在のアクター役割に対応する設定オブジェクトを返す。
   * 移動速度や能力フラグの参照を簡潔にするため。
   * @returns 役割に対応する設定オブジェクト
   */
  get roleConfig(): ActorRoleConfig {
    return getActorRoleConfig(this.role);
  }

  /**
   * プレイヤー操作対象判定。
   * このアクターが人間プレイヤーまたはBOTとして制御されるかを返す。
   * NPC歩行者と対戦参加者の処理を区別するため。
   * @returns プレイヤーまたはBOTの場合は true
   */
  get isPlayerControlled(): boolean {
    return this.role === 'player' || this.role === 'bot';
  }

  /**
   * 蘇生可否取得。
   * 役割設定に基づきこのアクターが蘇生可能かどうかを返す。
   * 救急隊NPCなどによる蘇生対象の判定に利用するため。
   * @returns 蘇生可能な場合は true
   */
  get canBeRevived(): boolean {
    return this.roleConfig.canBeRevived;
  }

  /**
   * アイテム取得可否取得。
   * 役割設定に基づきこのアクターがピックアップを取得できるかを返す。
   * NPCによる意図しないアイテム消費を防ぐため。
   * @returns アイテム取得可能な場合は true
   */
  get canPickupItems(): boolean {
    return this.roleConfig.canPickupItems;
  }

  /**
   * 犯罪スコア加算対象判定。
   * 役割設定に基づき撃破や攻撃が犯罪スコアに計上されるかを返す。
   * 手配度上昇ロジックの判定を役割設定へ委譲するため。
   * @returns 犯罪スコア加算対象の場合は true
   */
  get countsForCrimeScore(): boolean {
    return this.roleConfig.countsForCrimeScore;
  }

  /**
   * 共通タイマー減算処理。
   * 無敵・透明・電撃・スタン・リロード等の各種クールダウンおよび持続タイマーを減算する。
   * アクターごとの状態タイマー更新を一元化するため。
   * @param dt 経過時間（秒）
   */
  tickTimers(dt: number): void {
    this.invulnTimer = decayTimer(this.invulnTimer, dt);
    this.invisTimer = decayTimer(this.invisTimer, dt);
    this.electroTimer = decayTimer(this.electroTimer, dt);
    this.electroCooldown = decayTimer(this.electroCooldown, dt);
    this.doubleDamageTimer = decayTimer(this.doubleDamageTimer, dt);
    this.fastReloadTimer = decayTimer(this.fastReloadTimer, dt);
    this.stunCooldown = decayTimer(this.stunCooldown, dt);
    this.fireCooldown = decayTimer(this.fireCooldown, dt);
    this.vehicleRamCooldown = decayTimer(this.vehicleRamCooldown, dt);
    this.punchTimer = decayTimer(this.punchTimer, dt);
  }

  /**
   * ダメージ適用処理。
   * 無敵判定およびアーマー吸収を考慮して HP を減算し、最終攻撃者IDを記録する。
   * 全アクター共通のダメージ・アーマー計算を一貫させるため。
   * @param amount 適用するダメージ量
   * @param attackerId 攻撃者ID（環境ダメージ等の場合は null）
   * @returns 実際に適用されたダメージ総量（アーマー吸収含む）
   */
  override applyDamage(amount: number, attackerId: string | null): number {
    if (!this.alive || this.invulnTimer > 0 || amount <= 0) return 0;
    this.lastDamageBy = attackerId;
    let remaining = amount;
    // アーマーが 0 以下なら吸収量は 0（下限 0 で丸め、負のアーマーで被ダメージが増えないようにする）
    const absorbed = Math.max(0, Math.min(this.armor, remaining));
    this.armor -= absorbed;
    remaining -= absorbed;
    this.hp = Math.max(0, this.hp - remaining);
    return amount;
  }

  /**
   * ジャンプ初速付与。
   * 垂直速度に指定された初速を設定して跳躍を開始する。
   * プレイヤーやNPCのジャンプ挙動を統一するため。
   * @param impulse 垂直方向の初速（m/s）
   */
  jump(impulse = JUMP_SPEED): void {
    this.vz = impulse;
  }

  /**
   * Z軸物理更新処理。
   * Z軸の放物線運動・車両上面バウンド/着地・地形高度追従を共通処理する。
   * 段差や車両屋根上での跳躍・着地挙動をアクター間で共有するため。
   * @param dt 経過時間（秒）
   * @param getGroundElevationAt 指定座標の地面高度を取得する関数
   * @param getVehicleTopAtPoint 指定座標上の車両上面高度を取得する関数
   * @param landOnVehicles 吹っ飛び落下時に車両上面へバウンドせず着地する場合 true
   * @returns 足元の基準地面高度（車両着地時は車両上面高度）
   */
  updateZPhysics(
    dt: number,
    getGroundElevationAt: (x: number, y: number) => number,
    getVehicleTopAtPoint: (x: number, y: number, radius?: number) => number | null,
    landOnVehicles = false,
  ): number {
    const groundZ = getGroundElevationAt(this.x, this.y);
    const hitRadius = Math.max(0.1, this.radius - 0.05);
    const initialCarTop = landOnVehicles ? getVehicleTopAtPoint(this.x, this.y, hitRadius) : null;
    const supportZ =
      initialCarTop !== null && this.z >= initialCarTop - 0.15 ? Math.max(groundZ, initialCarTop) : groundZ;
    // 下り坂を歩いているときは小段差（0.35m以内）を地面に吸着させ、ジャンプの繰り返しを防ぐ
    if (this.vz === 0 && this.z <= supportZ + 0.35) {
      this.z = supportZ;
      return supportZ;
    }

    this.z += this.vz * dt;
    this.vz -= JUMP_GRAVITY * dt;
    const carTopZ = getVehicleTopAtPoint(this.x, this.y, hitRadius);
    if (this.shouldBounceOnVehicle(carTopZ, groundZ)) {
      const top = carTopZ as number;
      if (landOnVehicles) {
        this.z = top;
        this.vz = 0;
        return Math.max(groundZ, top);
      }
      this.z = top + 0.05;
      this.vz = 4.5;
    } else if (this.z <= groundZ) {
      this.z = groundZ;
      this.vz = 0;
    }
    return groundZ;
  }

  /**
   * 死亡・吹っ飛び中の空中放物線物理およびスピン更新処理。
   * 爆発等で空中に吹っ飛んで死亡したプレイヤー・NPCの3D放物線落下と回転・建物/車両上への着地を共通処理する。
   * プレイヤーとNPCで死亡後の吹っ飛び挙動とコード重複をなくすため。
   * @param dt 経過時間（秒）
   * @param getGroundElevationAt 指定座標の地面高度を取得する関数
   * @param getVehicleTopAtPoint 指定座標上の車両上面高度を取得する関数
   * @param moveOnFoot 衝突付き水平移動を実行する関数
   * @returns 空中で移動または落下処理が進行した場合は true
   */
  stepAirborneCorpsePhysics(
    dt: number,
    getGroundElevationAt: (x: number, y: number) => number,
    getVehicleTopAtPoint: (x: number, y: number, radius?: number) => number | null,
    moveOnFoot: (dx: number, dy: number) => void,
  ): boolean {
    const initialGroundZ = getGroundElevationAt(this.x, this.y);
    const initialCarTop = getVehicleTopAtPoint(this.x, this.y, Math.max(0.1, this.radius - 0.05));
    const initialSupportZ =
      initialCarTop !== null && this.z >= initialCarTop - 0.15
        ? Math.max(initialGroundZ, initialCarTop)
        : initialGroundZ;
    if (this.vz === 0 && this.z <= initialSupportZ) {
      this.z = initialSupportZ;
      this.vx = 0;
      this.vy = 0;
      return false;
    }

    if (this.vx !== 0 || this.vy !== 0) {
      moveOnFoot(this.vx * dt, this.vy * dt);
    }
    const supportZ = this.updateZPhysics(dt, getGroundElevationAt, getVehicleTopAtPoint, true);
    if (this.vz === 0 && this.z <= supportZ + 0.01) {
      this.vx = 0;
      this.vy = 0;
    } else {
      this.angle += Math.PI * 4 * dt;
    }
    return true;
  }

  /**
   * 車両上面バウンド判定。
   * 落下中または着地時に車両屋根の範囲内に接触したかを判定する。
   * 車両上での跳躍挙動と着地処理の分岐を分離して可読性を保つため切り出している。
   * @param carTopZ 車両上面の高さ（車両なしの場合は null）
   * @param groundZ 地面の基準高さ
   * @returns 車両上面でバウンドする場合は true
   */
  private shouldBounceOnVehicle(carTopZ: number | null, groundZ: number): boolean {
    if (carTopZ === null) return false;
    const isFallingOntoRoof = this.vz <= 0 && this.z >= carTopZ - 0.35 && this.z <= carTopZ + 0.05;
    if (isFallingOntoRoof) return true;
    return this.z <= groundZ && carTopZ >= groundZ && this.z >= carTopZ - 0.35;
  }

  /**
   * 衝突付き水平移動処理。
   * プレイヤー・NPC 共通の水平移動および壁・段差・車両衝突解決を行う。
   * 角度探索と軸分離判定で直交・斜め壁双方での壁沿い滑りを実現しつつ車両との重なりを解消するため。
   * @param dx X軸方向の移動量
   * @param dy Y軸方向の移動量
   * @param isPointBlocked 指定座標が進入不可か判定する関数
   * @param resolveVehicleBlocking 車両との押し戻しを解決する任意コールバック
   * @returns いずれかの軸・方向で移動できた場合は true
   */
  moveWithCollision(
    dx: number,
    dy: number,
    isPointBlocked: (x: number, y: number, radius: number, z: number) => boolean,
    resolveVehicleBlocking?: (actor: CharacterActor, radius: number, z: number) => void,
  ): boolean {
    const moved = moveWithSliding(this, dx, dy, this.radius, this.z, isPointBlocked);
    resolveVehicleBlocking?.(this, this.radius, this.z);
    return moved;
  }

  /**
   * 選択中武器スロット取得。
   * 現在選択中の武器スロットを返し、不正なインデックス時は先頭または素手を返す。
   * 常に有効な武器スロット参照を保証するため。
   * @returns 現在選択中の武器スロット
   */
  getActiveWeaponSlot(): WeaponSlot {
    return this.weapons[this.activeWeaponIndex] ?? this.weapons[0] ?? { id: 'fist', ammo: Infinity };
  }

  /**
   * 相対武器切り替え。
   * 相対オフセットで武器スロットを循環切り替えし、投擲チャージをリセットする。
   * 次・前の武器操作を安全に循環させるため。
   * @param delta インデックスの移動量
   */
  switchWeapon(delta: number): void {
    if (this.weapons.length <= 1) return;
    const len = this.weapons.length;
    this.activeWeaponIndex = (((this.activeWeaponIndex + delta) % len) + len) % len;
    this.throwChargeSec = 0;
  }

  /**
   * 武器スロット直接選択。
   * インデックス指定で武器スロットを選択し、投擲チャージをリセットする。
   * 数字キー等によるダイレクトな武器持ち替えに対応するため。
   * @param index 選択するスロットインデックス
   */
  selectWeaponSlot(index: number): void {
    if (index >= 0 && index < this.weapons.length) {
      this.activeWeaponIndex = index;
      this.throwChargeSec = 0;
    }
  }
}

export interface PlayerActorInit {
  id: string;
  name: string;
  isBot: boolean;
  colorIndex: number;
  x: number;
  y: number;
  z?: number;
  angle?: number;
}

/**
 * プレイヤーおよび Bot プレイヤーを表すアクタークラス。
 */
export class PlayerActor extends CharacterActor implements CombatantState {
  name: string;
  isBot: boolean;
  score: number;
  kills: number;
  deaths: number;
  tagTimeSec: number;
  isTagTarget: boolean;

  colorIndex: number;
  respawnTimer: number;
  /** アセット読み込み完了待ち中フラグ（マルチプレイ時の出待ち防止用） */
  loading = false;
  lastEnterExitPressed: boolean;
  lastNextWeaponPressed: boolean;
  lastPrevWeaponPressed: boolean;
  /** 前回の入力の武器スロット番号（0 = 押していない） */
  lastWeaponSlot: number;
  lastJumpPressed: boolean;
  lastSpecialPressed: boolean;

  botTargetId?: string | null;
  botTargetTimer?: number;
  /** 最後に自分を倒した他プレイヤーの ID（Bot の「復讐」行動に使う。game_rules_and_master_data §5.2） */
  lastKilledBy?: string | null;
  /** 目的地ミッションで届けて配達が成立した車両の ID（Bot はこれらに再び乗らない。game_rules_and_master_data §5.2 5.） */
  deliveredVehicleIds?: Set<string>;
  /** 他プレイヤーから攻撃された回数（攻撃されるたびに 1 増える。Bot の反撃・逃走の検知に使う。game_rules_and_master_data §5.2 4.） */
  attackedSeq?: number;
  /** 最後に自分を攻撃した他プレイヤーの ID */
  lastAttackedBy?: string | null;
  botVehiclePhase?: 'ram' | 'exit_attack';
  botVehicleDecisionTimer?: number;

  /**
   * プレイヤーアクターの初期化。
   * プレイヤー・BOT共通の対戦用ステータスと入力エッジ検出フラグを初期化する。
   * スポーン直後の無敵時間やスコア管理状態を正しく開始するため。
   * @param init プレイヤー初期化パラメータ
   */
  constructor(init: PlayerActorInit) {
    super({
      id: init.id,
      role: init.isBot ? 'bot' : 'player',
      x: init.x,
      y: init.y,
      z: init.z,
      angle: init.angle,
      hp: PLAYER_CONFIG.maxHp,
      maxHp: PLAYER_CONFIG.maxHp,
    });
    this.name = init.name;
    this.isBot = init.isBot;
    this.score = 0;
    this.kills = 0;
    this.deaths = 0;
    this.tagTimeSec = 0;
    this.isTagTarget = false;

    this.colorIndex = init.colorIndex;
    this.respawnTimer = 0;
    this.invulnTimer = PLAYER_CONFIG.respawnInvulnSec;
    this.lastEnterExitPressed = false;
    this.lastNextWeaponPressed = false;
    this.lastPrevWeaponPressed = false;
    this.lastWeaponSlot = 0;
    this.lastJumpPressed = false;
    this.lastSpecialPressed = false;
  }
}

export interface NpcPedestrianActorInit {
  id: string;
  numericId?: number;
  role: NpcPedRole;
  state?: NpcPedState;
  x: number;
  y: number;
  z?: number;
  vz?: number;
  vx?: number;
  vy?: number;
  angle?: number;
  hp?: number;
  maxHp?: number;
  alive?: boolean;
  downed?: boolean;
  timer?: number;
  weaponId?: WeaponId;
  fireCooldown?: number;
  hansyaId?: string;
  sourceVehicleId?: string | null;
  targetId?: string | null;
  targetX?: number;
  targetY?: number;
  fleeOriginX?: number;
  fleeOriginY?: number;
  /** 車両ミッション目的地で待機する対象プレイヤーID（設定時は徘徊・逃走・デスポーンしない） */
  missionOwnerId?: string | null;
}

/**
 * NPC 歩行者を表すアクタークラス。
 */
export class NpcPedestrianActor extends CharacterActor {
  declare role: NpcPedRole;
  state: NpcPedState;
  sourceVehicleId?: string | null;
  targetId?: string | null;
  targetX?: number;
  targetY?: number;
  fleeOriginX?: number;
  fleeOriginY?: number;
  /** 横断歩道を渡っている（渡ろうとしている）向き [rad]（npc_vehicle_ai.md §7.6） */
  crossingAngle?: number | null;
  /** スクランブル交差点の群衆の波（visual_update_daytime_tokyo.md §9.3）: 待っている（向かっている）信号の ID */
  crowdSignalId?: string | null;
  /** 群衆の横断の進み具合（null = 待っている・向かっている、pending = 歩き出した、entered = 車道に出た） */
  crowdCrossing?: 'pending' | 'entered' | 'done' | null;
  /** 群衆の人だまりの位置 */
  crowdTargetX?: number;
  crowdTargetY?: number;
  /** 群衆の渡る向き [rad] */
  crowdHeading?: number;
  /** 歩行者用の青になってから歩き出すまでの残りの遅れ [s] */
  crowdDelay?: number;
  /** 群衆の横断を始めてからの時間 [s] */
  crowdTimer?: number;
  /** 群衆として渡り終えた（どのプレイヤーにも見えなくなったら消す） */
  crowdRetired?: boolean;
  /** 車両ミッション目的地で待機する対象プレイヤーID（設定時は徘徊・逃走・デスポーンしない） */
  missionOwnerId?: string | null;
  /** タクシーで一度目的地降車したNPC（再度タクシーに乗らない） */
  noTaxiBoarding?: boolean;
  /** 高架の上で車から降り、床版の上を歩いているか（床版から外れると false に戻り、街へ落ちる） */
  onDeck?: boolean;
  avoidSide?: -1 | 1;
  avoidTimer?: number;

  /**
   * NPC歩行者アクターの初期化。
   * 役割・初期行動ステート・武器・追跡目標などのNPC固有プロパティを設定する。
   * 市民や警官などの多様なNPC種別を統一クラスで扱うため。
   * @param init NPC歩行者初期化パラメータ
   */
  constructor(init: NpcPedestrianActorInit) {
    const weaponId: WeaponId = init.weaponId ?? 'fist';
    super({
      id: init.id,
      numericId: init.numericId,
      role: init.role,
      x: init.x,
      y: init.y,
      z: init.z,
      vz: init.vz,
      vx: init.vx,
      vy: init.vy,
      angle: init.angle,
      hp: init.hp,
      maxHp: init.maxHp,
      alive: init.alive,
      downed: init.downed,
      timer: init.timer,
      weapons: [{ id: weaponId, ammo: Infinity }],
      fireCooldown: init.fireCooldown,
      hansyaId: init.hansyaId,
    });
    this.state = init.state ?? 'walk';
    this.sourceVehicleId = init.sourceVehicleId;
    this.targetId = init.targetId;
    this.targetX = init.targetX;
    this.targetY = init.targetY;
    this.fleeOriginX = init.fleeOriginX;
    this.fleeOriginY = init.fleeOriginY;
    this.missionOwnerId = init.missionOwnerId ?? null;
  }

  /**
   * 先頭武器ID取得。
   * 後方互換プロパティとして、先頭武器スロットの WeaponId を返す。
   * 既存の単一武器参照コードとの互換性を維持するため。
   * @returns 現在のアクティブ武器ID
   */
  get weaponId(): WeaponId {
    return this.getActiveWeaponSlot().id;
  }

  /**
   * 先頭武器ID設定。
   * 後方互換プロパティとして、先頭武器スロットの WeaponId を更新または追加する。
   * 既存の単一武器代入コードとの互換性を維持するため。
   * @param id 設定する武器ID
   */
  set weaponId(id: WeaponId) {
    if (this.weapons.length === 0) {
      this.weapons.push({ id, ammo: Infinity });
    } else {
      this.weapons[0].id = id;
    }
  }
}
