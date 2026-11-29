import { PLAYER_CONFIG, WeaponId } from './constants';
import {
  ACTOR_COLLISION_RADIUS,
  ActorRole,
  ActorRoleConfig,
  getActorRoleConfig,
} from './config/actorConfig';
import type { NpcPedRole, NpcPedState } from './npc/NpcTypes';
import type { CombatantState } from './rules/GameRules';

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
  gangId?: string;
}

/**
 * プレイヤー・Bot・NPC 歩行者が継承する共通キャラクター基底クラス。
 * 座標・Z軸物理・HP/アーマー・状態異常・武器スロット・乗降・手配度などを一元管理する。
 */
export abstract class CharacterActor {
  id: string;
  numericId?: number;
  role: ActorRole;
  x: number;
  y: number;
  z: number;
  vz: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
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

  onFire: boolean;
  fireTimer: number;
  shockProgress: number;
  isShockedThisTick: boolean;
  isCharred: boolean;

  weapons: WeaponSlot[];
  activeWeaponIndex: number;
  fireCooldown: number;
  throwChargeSec: number;

  vehicleId: string | null;
  pendingExit: boolean;

  wantedLevel: number;
  crimeScore: number;
  wantedCooldownTimer: number;

  gangId?: string;
  lastDamageBy: string | null;

  constructor(init: CharacterActorInit) {
    const cfg = getActorRoleConfig(init.role);
    this.id = init.id;
    this.numericId = init.numericId;
    this.role = init.role;
    this.x = init.x;
    this.y = init.y;
    this.z = init.z ?? 0;
    this.vz = init.vz ?? 0;
    this.vx = init.vx ?? 0;
    this.vy = init.vy ?? 0;
    this.angle = init.angle ?? 0;
    this.radius = ACTOR_COLLISION_RADIUS;

    this.maxHp = init.maxHp ?? cfg.maxHp;
    this.hp = init.hp ?? this.maxHp;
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

    this.onFire = false;
    this.fireTimer = 0;
    this.shockProgress = 0;
    this.isShockedThisTick = false;
    this.isCharred = false;

    this.weapons = init.weapons ? init.weapons.map((w) => ({ ...w })) : [{ id: 'fist', ammo: Infinity }];
    this.activeWeaponIndex = init.activeWeaponIndex ?? 0;
    this.fireCooldown = init.fireCooldown ?? 0;
    this.throwChargeSec = 0;

    this.vehicleId = null;
    this.pendingExit = false;

    this.wantedLevel = 0;
    this.crimeScore = 0;
    this.wantedCooldownTimer = 0;

    this.gangId = init.gangId;
    this.lastDamageBy = null;
  }

  get roleConfig(): ActorRoleConfig {
    return getActorRoleConfig(this.role);
  }

  get isPlayerControlled(): boolean {
    return this.role === 'player' || this.role === 'bot';
  }

  get canBeRevived(): boolean {
    return this.roleConfig.canBeRevived;
  }

  get canPickupItems(): boolean {
    return this.roleConfig.canPickupItems;
  }

  get countsForCrimeScore(): boolean {
    return this.roleConfig.countsForCrimeScore;
  }

  /**
   * 共通タイマーの減算処理を行う。
   */
  tickTimers(dt: number): void {
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.invisTimer > 0) this.invisTimer = Math.max(0, this.invisTimer - dt);
    if (this.electroTimer > 0) this.electroTimer = Math.max(0, this.electroTimer - dt);
    if (this.electroCooldown > 0) this.electroCooldown = Math.max(0, this.electroCooldown - dt);
    if (this.doubleDamageTimer > 0) this.doubleDamageTimer = Math.max(0, this.doubleDamageTimer - dt);
    if (this.fastReloadTimer > 0) this.fastReloadTimer = Math.max(0, this.fastReloadTimer - dt);
    if (this.stunCooldown > 0) this.stunCooldown = Math.max(0, this.stunCooldown - dt);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.vehicleRamCooldown > 0) this.vehicleRamCooldown = Math.max(0, this.vehicleRamCooldown - dt);
  }

  /**
   * 無敵判定およびアーマー吸収を考慮して HP を減算する。
   * 実際に適用されたダメージ総量（アーマー吸収含む）を返す。
   */
  applyDamage(amount: number, attackerId: string | null): number {
    if (!this.alive || this.invulnTimer > 0 || amount <= 0) return 0;
    this.lastDamageBy = attackerId;
    let remaining = amount;
    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, remaining);
      this.armor -= absorbed;
      remaining -= absorbed;
    }
    this.hp = Math.max(0, this.hp - remaining);
    return amount;
  }

  /**
   * ジャンプ初速を付与する。
   */
  jump(impulse = 10.8): void {
    this.vz = impulse;
  }

  /**
   * Z軸の放物線運動・車両上面バウンド・地形高度追従を共通処理する。
   */
  updateZPhysics(
    dt: number,
    getGroundElevationAt: (x: number, y: number) => number,
    getVehicleTopAtPoint: (x: number, y: number, radius?: number) => number | null
  ): number {
    const groundZ = getGroundElevationAt(this.x, this.y);
    if (this.z > groundZ || this.vz !== 0) {
      this.z += this.vz * dt;
      this.vz -= 18.0 * dt;
      const carTopZ = getVehicleTopAtPoint(this.x, this.y, Math.max(0.1, this.radius - 0.05));
      if (carTopZ !== null && this.vz <= 0 && this.z >= carTopZ - 0.35 && this.z <= carTopZ + 0.05) {
        this.z = carTopZ + 0.05;
        this.vz = 4.5;
      } else if (this.z <= groundZ) {
        if (carTopZ !== null && carTopZ >= groundZ && this.z >= carTopZ - 0.35) {
          this.z = carTopZ + 0.05;
          this.vz = 4.5;
        } else {
          this.z = groundZ;
          this.vz = 0;
        }
      }
    } else {
      this.z = groundZ;
    }
    return groundZ;
  }

  /**
   * 接地状態で水タイルに入っているか判定する。
   */
  isWaterSubmerged(groundZ: number, isWaterTile: boolean): boolean {
    return this.z <= groundZ + 0.1 && isWaterTile;
  }

  /**
   * プレイヤー・NPC 共通の水平移動および壁・段差・車両衝突解決。
   */
  moveWithCollision(
    dx: number,
    dy: number,
    isPointBlocked: (x: number, y: number, radius: number, z: number) => boolean,
    resolveVehicleBlocking?: (actor: CharacterActor, radius: number, z: number) => void
  ): boolean {
    let moved = false;
    const nextX = this.x + dx;
    const nextY = this.y + dy;
    if (!isPointBlocked(nextX, this.y, this.radius, this.z)) {
      this.x = nextX;
      moved = true;
    }
    if (!isPointBlocked(this.x, nextY, this.radius, this.z)) {
      this.y = nextY;
      moved = true;
    }
    resolveVehicleBlocking?.(this, this.radius, this.z);
    return moved;
  }

  /**
   * 現在選択中の武器スロットを返す。
   */
  getActiveWeaponSlot(): WeaponSlot {
    return this.weapons[this.activeWeaponIndex] ?? this.weapons[0] ?? { id: 'fist', ammo: Infinity };
  }

  /**
   * 相対オフセットで武器スロットを切り替える。
   */
  switchWeapon(delta: number): void {
    if (this.weapons.length <= 1) return;
    const len = this.weapons.length;
    this.activeWeaponIndex = (((this.activeWeaponIndex + delta) % len) + len) % len;
    this.throwChargeSec = 0;
  }

  /**
   * インデックス指定で武器スロットを選択する。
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
  lastEnterExitPressed: boolean;
  lastNextWeaponPressed: boolean;
  lastPrevWeaponPressed: boolean;
  lastWeaponSlotMask: number;
  lastJumpPressed: boolean;
  lastSpecialPressed: boolean;

  botTargetId?: string | null;
  botTargetTimer?: number;
  botVehiclePhase?: 'ram' | 'exit_attack';
  botVehicleDecisionTimer?: number;

  constructor(init: PlayerActorInit) {
    super({
      id: init.id,
      role: init.isBot ? 'bot' : 'player',
      x: init.x,
      y: init.y,
      z: init.z ?? 0,
      angle: init.angle ?? 0,
      hp: PLAYER_CONFIG.maxHp,
      maxHp: PLAYER_CONFIG.maxHp,
      armor: 0,
      alive: true,
      weapons: [{ id: 'fist', ammo: Infinity }],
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
    this.lastWeaponSlotMask = 0;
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
  gangId?: string;
  sourceVehicleId?: string | null;
  targetId?: string | null;
  targetX?: number;
  targetY?: number;
  fleeOriginX?: number;
  fleeOriginY?: number;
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
  avoidSide?: -1 | 1;
  avoidTimer?: number;

  constructor(init: NpcPedestrianActorInit) {
    const weaponId: WeaponId = init.weaponId ?? 'fist';
    super({
      id: init.id,
      numericId: init.numericId,
      role: init.role,
      x: init.x,
      y: init.y,
      z: init.z ?? 0,
      vz: init.vz ?? 0,
      vx: init.vx ?? 0,
      vy: init.vy ?? 0,
      angle: init.angle ?? 0,
      hp: init.hp,
      maxHp: init.maxHp,
      alive: init.alive ?? true,
      downed: init.downed ?? false,
      timer: init.timer ?? 0,
      weapons: [{ id: weaponId, ammo: Infinity }],
      fireCooldown: init.fireCooldown ?? 0,
      gangId: init.gangId,
    });
    this.state = init.state ?? 'walk';
    this.sourceVehicleId = init.sourceVehicleId;
    this.targetId = init.targetId;
    this.targetX = init.targetX;
    this.targetY = init.targetY;
    this.fleeOriginX = init.fleeOriginX;
    this.fleeOriginY = init.fleeOriginY;
  }

  /**
   * 後方互換プロパティ: 先頭武器スロットの WeaponId を取得/設定する。
   */
  get weaponId(): WeaponId {
    return this.getActiveWeaponSlot().id;
  }

  set weaponId(id: WeaponId) {
    if (this.weapons.length === 0) {
      this.weapons.push({ id, ammo: Infinity });
    } else {
      this.weapons[0].id = id;
    }
  }
}
