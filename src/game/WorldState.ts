import {
  ExplosionClass,
  PLAYER_COLORS,
  PLAYER_CONFIG,
  VEHICLES,
  VehicleCategory,
  WANTED_LEVELS,
  WEAPONS,
  WeaponId,
} from './constants';
import {
  BIOME_NAMES,
  BiomeId,
  CityMapData,
  generateCityMap,
  TileType,
} from '../map/MapData';
import type { TireCoatCode } from '../engine/SkidMarkSystem';
import { InputAction, PlayerInputState } from '../input/InputManager';
import { KillCause, MatchConfig, MatchRulesEngine } from './rules/GameRules';
import { NpcDriverAI } from './npc/NpcTypes';
import type { AiControlMode } from './npc/NpcTypes';
import { NpcVehicleManager } from './npc/NpcVehicleManager';
import { CharacterActor, PlayerActor, WeaponSlot } from './CharacterActor';
import { ACTOR_COLLISION_RADIUS } from './config/actorConfig';
import { MapCollisionQuery } from './systems/MapCollisionQuery';
import { BotAiController } from './systems/BotAiController';
import {
  VEHICLE_WRECK_DURATION_SEC,
  VehicleDamageStage,
  VehicleObbContact,
  VehicleObbObbCollision,
  VehiclePhysicsSystem,
  computeVehicleObbContact,
  computeVehicleObbObbCollision,
  computeVehiclePedestrianImpactDamage,
  getVehicleDamageStage,
} from './systems/VehiclePhysicsSystem';
import {
  CombatSystem,
  PLAYER_CORPSE_DURATION_SEC,
} from './systems/CombatSystem';

export type { WeaponSlot };
export type PlayerEntity = PlayerActor;
export {
  PLAYER_CORPSE_DURATION_SEC,
  VEHICLE_WRECK_DURATION_SEC,
  computeVehicleObbContact,
  computeVehicleObbObbCollision,
  computeVehiclePedestrianImpactDamage,
  getVehicleDamageStage,
};
export type { VehicleDamageStage, VehicleObbContact, VehicleObbObbCollision };

export interface VehicleEntity {
  id: string;
  numericId?: number;
  category: VehicleCategory;
  x: number;
  y: number;
  z: number;
  vz: number;
  vx: number;
  vy: number;
  angle: number;
  turretAngle: number;
  gear: 1 | 2 | 3;
  hp: number;
  maxHp: number;
  driverId: string | null;
  sirenActive: boolean;
  braking: boolean;
  handbraking: boolean;
  skidding: boolean;
  tireCoat: TireCoatCode;
  throttleActive: boolean;
  isSmoking: boolean;
  isBurning: boolean;
  onFire: boolean;
  burnTimer: number;
  burnGraceTimer: number;
  bombTimer: number;
  chainExplosionTimer: number;
  doorTimer: number;
  damageMask: number;
  hitFlashTimer: number;
  exploded: boolean;
  wreckTimer: number;
  isPoliceNpc: boolean;
  policeTargetId: string | null;
  vehicleWeapon: 'machine_gun' | 'oil_slick' | 'mine' | 'car_bomb' | null;
  vehicleWeaponAmmo: number;
  vehicleFireCooldown: number;
  isNpc?: boolean;
  aiControlMode?: AiControlMode;
  honking?: boolean;
  antennaAngle?: number;
  jammedAccelerator?: boolean;
  gangId?: string;
  isRoadblock?: boolean;
  passengersCount?: number;
  taxiFareTimer?: number;
  lastDamageBy?: string | null;
  collisionRecoilTimer?: number;
  aiDriver?: NpcDriverAI;
}

export interface HazardEntity {
  id: string;
  kind: 'oil' | 'mine';
  ownerId: string;
  x: number;
  y: number;
  armTimer: number;
  ttl: number;
}

export interface PickupEntity {
  id: string;
  x: number;
  y: number;
  kind: 'weapon' | 'armor' | 'health' | 'powerup' | 'vehicle_weapon' | 'bribe';
  weaponId?: WeaponId;
  vehicleWeapon?: 'machine_gun' | 'oil_slick' | 'mine';
  powerupType?: 'invuln' | 'invis' | 'electro' | 'gang' | 'double_damage' | 'fast_reload';
  respawnTimer: number;
}

export interface GuardEntity {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  hp: number;
  fireCooldown: number;
}

export interface ProjectileEntity {
  id: string;
  ownerId: string;
  weaponId: WeaponId;
  x: number;
  y: number;
  z?: number;
  vx: number;
  vy: number;
  vz?: number;
  ttl: number;
  damage: number;
  explosionRadius: number;
  isThrowable?: boolean;
  fuseTimer?: number;
  killCause?: KillCause;
}

export interface ExplosionEvent {
  eventId: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  explosionClass: ExplosionClass;
  attackerId: string | null;
}

export interface FireZone {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  ttl: number;
  maxTtl: number;
  ownerId: string | null;
  isWallFire: boolean;
}

export interface BloodSparkEvent {
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  isFatal: boolean;
  isCharred: boolean;
}

export interface SparkEvent {
  x: number;
  y: number;
  vx: number;
  vy: number;
  paintHex?: number;
  kind?: 'bullet_spark' | 'scrape_spark';
}

export interface LightningArc {
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
}

export interface WaterJetEvent {
  x: number;
  y: number;
  angle: number;
  rangeMeters: number;
}

export interface CollisionAudioEvent {
  x: number;
  y: number;
  speed: number;
}

export interface VehicleRunOverEvent {
  x: number;
  y: number;
  speed: number;
}

export interface ShotAudioEvent {
  playerId: string;
  weaponId: WeaponId;
  x: number;
  y: number;
  angle?: number;
  isSilenced?: boolean;
}

export interface MeleeHitEvent {
  attackerId: string;
  x: number;
  y: number;
}

export interface PickupAudioEvent {
  playerId: string;
  x: number;
  y: number;
}

export interface PlayerKillEvent {
  attackerId: string | null;
  victimId: string;
  x: number;
  y: number;
}

export type ScorePopupCategory =
  | 'kill_weapon'
  | 'kill_ram'
  | 'kill_bomb'
  | 'vehicle_destroy'
  | 'vehicle_hit'
  | 'carjack'
  | 'minor_hit';

export interface ScorePopupEvent {
  x: number;
  y: number;
  z: number;
  amount: number;
  category: ScorePopupCategory;
}

export interface HudNoticeEvent {
  playerId: string;
  kind: 'vehicle' | 'pickup' | 'kill' | 'busted' | 'biome';
  text: string;
}

export interface TrainState {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  waypointIndex: number;
  speed?: number;
  stationPhase?: 'cruise' | 'entry' | 'stop' | 'platform' | 'exit';
  stationTimer?: number;
  currentStationId?: string | null;
}

export interface PlayerCorpse {
  id: string;
  playerId: string;
  x: number;
  y: number;
  angle: number;
  colorIndex: number;
  isCharred: boolean;
  timer: number;
}

/**
 * ゲーム全体の権威状態（各専門システムを統括するファサード）
 */
export class WorldState {
  readonly map: CityMapData;
  readonly rules: MatchRulesEngine;
  readonly players = new Map<string, PlayerEntity>();
  readonly vehicles = new Map<string, VehicleEntity>();
  readonly pickups: PickupEntity[] = [];
  readonly projectiles: ProjectileEntity[] = [];
  readonly hazards: HazardEntity[] = [];
  readonly fireZones: FireZone[] = [];
  readonly guards: GuardEntity[] = [];
  readonly playerCorpses: PlayerCorpse[] = [];
  readonly recentExplosions: ExplosionEvent[] = [];
  readonly recentSparks: SparkEvent[] = [];
  readonly recentBloodSparks: BloodSparkEvent[] = [];
  readonly recentCollisions: CollisionAudioEvent[] = [];
  readonly recentVehicleRunOvers: VehicleRunOverEvent[] = [];
  readonly recentShots: ShotAudioEvent[] = [];
  readonly recentMeleeHits: MeleeHitEvent[] = [];
  readonly recentPickups: PickupAudioEvent[] = [];
  readonly recentKills: PlayerKillEvent[] = [];
  readonly recentScorePopups: ScorePopupEvent[] = [];
  readonly recentHudNotices: HudNoticeEvent[] = [];
  readonly recentWantedIncreases: string[] = [];
  readonly activeLightningArcs: LightningArc[] = [];
  readonly recentWaterJets: WaterJetEvent[] = [];
  readonly train: TrainState = { active: false, x: 0, y: 0, angle: 0, waypointIndex: 0 };

  readonly mapQuery: MapCollisionQuery;
  readonly botAi: BotAiController;
  readonly vehiclePhysics: VehiclePhysicsSystem;
  readonly combat: CombatSystem;
  readonly npcManager: NpcVehicleManager;

  elapsedSec = 0;
  private latestInputs = new Map<string, PlayerInputState>();
  private lastPlayerBiome = new Map<string, BiomeId>();
  private nextEntitySeq = 1;

  constructor(config: MatchConfig) {
    this.map = generateCityMap(config.mapId);
    this.rules = new MatchRulesEngine(config, []);

    this.mapQuery = new MapCollisionQuery(this.map, () => this.players.values());
    this.botAi = new BotAiController(this);
    this.vehiclePhysics = new VehiclePhysicsSystem(this);
    this.combat = new CombatSystem(this);
    this.npcManager = new NpcVehicleManager(this);

    for (const ps of this.map.pickupSpawns) {
      this.pickups.push({
        id: ps.id,
        x: ps.x,
        y: ps.y,
        kind: ps.kind,
        weaponId: ps.weaponId,
        vehicleWeapon: ps.vehicleWeapon,
        powerupType: ps.powerupType,
        respawnTimer: 0,
      });
    }

    if (this.map.trainLoopWaypoints.length >= 2) {
      this.train.active = true;
      this.train.x = this.map.trainLoopWaypoints[0].x;
      this.train.y = this.map.trainLoopWaypoints[0].y;
      this.train.waypointIndex = 1;
    }
  }

  allocateNumericSeq(): number {
    return this.nextEntitySeq++;
  }

  allocateEntityId(prefix: string): string {
    return `${prefix}_${this.nextEntitySeq++}`;
  }

  addPlayer(id: string, name: string, isBot: boolean, colorIndex?: number): PlayerEntity {
    const idx = this.players.size;
    const sp = this.mapQuery.selectSafeSpawnPoint();
    const paletteSize = PLAYER_COLORS.length;
    const usedColors = new Set(Array.from(this.players.values(), (pl) => pl.colorIndex % paletteSize));
    let resolvedColor = (((colorIndex ?? idx) % paletteSize) + paletteSize) % paletteSize;
    if (usedColors.has(resolvedColor) && usedColors.size < paletteSize) {
      for (let c = 0; c < paletteSize; c++) {
        if (!usedColors.has(c)) {
          resolvedColor = c;
          break;
        }
      }
    }
    const p = new PlayerActor({
      id,
      name,
      isBot,
      colorIndex: resolvedColor,
      x: sp.x,
      y: sp.y,
      z: this.getGroundElevationAt(sp.x, sp.y),
    });
    p.isTagTarget = this.rules.config.mode === 'tag' && idx === 0;
    this.players.set(id, p);
    this.rules.combatants.push(p);
    return p;
  }

  spawnVehicle(category: VehicleCategory, x: number, y: number, angle: number, isPoliceNpc = false): VehicleEntity {
    const spec = VEHICLES[category];
    const seq = this.nextEntitySeq++;
    const id = `veh_${seq}`;
    const v: VehicleEntity = {
      id,
      numericId: 1000 + seq,
      category,
      x,
      y,
      z: this.getGroundElevationAt(x, y),
      vz: 0,
      vx: 0,
      vy: 0,
      angle,
      turretAngle: angle,
      gear: 1,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      driverId: null,
      sirenActive: false,
      honking: false,
      braking: false,
      handbraking: false,
      skidding: false,
      tireCoat: 0,
      throttleActive: false,
      isSmoking: false,
      isBurning: false,
      onFire: false,
      burnTimer: 0,
      burnGraceTimer: 0,
      bombTimer: 0,
      chainExplosionTimer: 0,
      doorTimer: 0,
      damageMask: 0,
      hitFlashTimer: 0,
      exploded: false,
      wreckTimer: 0,
      isPoliceNpc,
      policeTargetId: null,
      vehicleWeapon: null,
      vehicleWeaponAmmo: 0,
      vehicleFireCooldown: 0,
    };
    this.vehicles.set(id, v);
    return v;
  }

  applyInput(playerId: string, input: PlayerInputState): void {
    this.latestInputs.set(playerId, input);
  }

  step(dt: number): void {
    if (this.rules.isFinished()) return;
    this.elapsedSec += dt;
    this.recentExplosions.length = 0;
    this.recentSparks.length = 0;
    this.recentBloodSparks.length = 0;
    this.recentCollisions.length = 0;
    this.recentVehicleRunOvers.length = 0;
    this.recentShots.length = 0;
    this.recentMeleeHits.length = 0;
    this.recentPickups.length = 0;
    this.recentKills.length = 0;
    this.recentScorePopups.length = 0;
    this.recentHudNotices.length = 0;
    this.recentWantedIncreases.length = 0;
    this.activeLightningArcs.length = 0;
    this.recentWaterJets.length = 0;

    for (const p of this.players.values()) {
      p.isShockedThisTick = false;
    }
    for (const ped of this.npcManager.pedestrians) {
      ped.isShockedThisTick = false;
    }

    for (const p of this.players.values()) {
      if (p.isBot && p.alive) {
        this.latestInputs.set(p.id, this.botAi.computeBotInput(p, dt));
      }
    }

    for (const p of this.players.values()) {
      this.updatePlayer(p, dt);
    }

    for (const v of this.vehicles.values()) {
      this.vehiclePhysics.updateVehicle(v, dt);
      if (v.exploded && v.wreckTimer <= 0) {
        this.vehicles.delete(v.id);
      }
    }

    // バイオーム進入判定: エリア境界を跨いだプレイヤーへバイオーム名を通知
    for (const p of this.players.values()) {
      if (!p.alive) continue;
      const biome = this.getBiomeAtWorld(p.x, p.y);
      if (this.lastPlayerBiome.get(p.id) !== biome) {
        this.lastPlayerBiome.set(p.id, biome);
        this.recentHudNotices.push({
          playerId: p.id,
          kind: 'biome',
          text: BIOME_NAMES[biome] ?? biome,
        });
      }
    }

    this.vehiclePhysics.resolveVehicleCollisions();
    this.npcManager.step(dt);
    this.npcManager.updatePoliceAndMilitary(dt);
    this.combat.updateGuards(dt);
    this.resolveActorCollisions();
    this.combat.updateHazards(dt);
    this.combat.updateFireZones(dt);
    this.combat.updateProjectiles(dt);
    this.combat.updatePickups(dt);
    this.vehiclePhysics.updateTrain(dt);
    this.combat.updatePlayerCorpses(dt);

    // 感電継続が途切れた歩行者・プレイヤーの感電蓄積をリセット
    for (const p of this.players.values()) {
      if (!p.isShockedThisTick && p.shockProgress) {
        p.shockProgress = 0;
      }
    }
    for (const ped of this.npcManager.pedestrians) {
      if (!ped.isShockedThisTick && ped.shockProgress) {
        ped.shockProgress = 0;
      }
    }

    this.combat.updateBurningEntities(dt);

    this.rules.tick(dt);
  }

  private updatePlayer(p: PlayerEntity, dt: number): void {
    if (!p.alive) {
      p.respawnTimer -= dt;
      if (p.respawnTimer <= 0) {
        this.combat.respawnPlayer(p);
      }
      return;
    }

    p.tickTimers(dt);

    // ElectroFingers 接触判定
    if (p.electroTimer > 0 && p.electroCooldown <= 0 && p.vehicleId === null) {
      for (const other of this.players.values()) {
        if (other.id === p.id || !other.alive || other.vehicleId !== null) continue;
        if (Math.hypot(other.x - p.x, other.y - p.y) <= 1.2) {
          this.damagePlayer(other.id, 50, p.id, KillCause.WEAPON, 'electro_gun');
          other.stunTimer = 1.5;
          p.electroCooldown = 1.0;
          break;
        }
      }
    }

    if (p.stunTimer > 0) {
      p.stunTimer = Math.max(0, p.stunTimer - dt);
      p.vx = 0;
      p.vy = 0;
      if (p.stunTimer === 0) {
        // スタン復帰直後の連続スタン（永久フリーズ）を防ぐ耐性時間
        p.stunCooldown = 1.5;
      }
      return;
    }

    if (p.wantedLevel === 1) {
      const spec = WANTED_LEVELS[0];
      const isSpotted = this.npcManager.policeSpottingPlayer.get(p.id) ?? false;
      if (isSpotted) {
        p.wantedCooldownTimer = 0;
      } else if (spec.cooldownSec > 0) {
        p.wantedCooldownTimer += dt;
        if (p.wantedCooldownTimer >= spec.cooldownSec) {
          this.clearWantedLevel(p.id);
        }
      }
    }

    const input = this.latestInputs.get(p.id);
    if (!input) return;

    // 武器双方向切替 (X / Z) および歩行時 1/2/3 ダイレクト切替
    const nextPressed = (input.actions & InputAction.NEXT_WEAPON) !== 0;
    const prevPressed = (input.actions & InputAction.PREV_WEAPON) !== 0;
    if (nextPressed && !p.lastNextWeaponPressed) {
      p.switchWeapon(1);
    }
    if (prevPressed && !p.lastPrevWeaponPressed) {
      p.switchWeapon(-1);
    }
    p.lastNextWeaponPressed = nextPressed;
    p.lastPrevWeaponPressed = prevPressed;

    const slotMask =
      input.actions & (InputAction.WEAPON_1 | InputAction.WEAPON_2 | InputAction.WEAPON_3);
    if (!p.vehicleId) {
      const rising = slotMask & ~p.lastWeaponSlotMask;
      const targetIndex =
        (rising & InputAction.WEAPON_1) !== 0
          ? 0
          : (rising & InputAction.WEAPON_2) !== 0
            ? 1
            : (rising & InputAction.WEAPON_3) !== 0
              ? 2
              : -1;
      if (targetIndex >= 0) {
        p.selectWeaponSlot(targetIndex);
      }
    }
    p.lastWeaponSlotMask = slotMask;

    // 車両乗降エッジ判定
    const enterPressed = (input.actions & InputAction.ENTER_EXIT) !== 0;
    if (enterPressed && !p.lastEnterExitPressed) {
      if (p.vehicleId) {
        this.vehiclePhysics.exitVehicle(p);
      } else {
        this.vehiclePhysics.tryEnterNearestVehicle(p);
      }
    }
    p.lastEnterExitPressed = enterPressed;

    if (p.vehicleId) {
      const v = this.vehicles.get(p.vehicleId);
      if (!v || v.exploded) {
        p.vehicleId = null;
        p.pendingExit = false;
      } else if (v.driverId !== p.id) {
        // 他のドライバーに運転権が移った場合は車内に取り残されないよう安全に降車させる
        this.vehiclePhysics.placePlayerOutsideVehicle(p, v);
        p.vehicleId = null;
        p.pendingExit = false;
      } else {
        this.vehiclePhysics.driveVehicle(p, v, input, dt);

        p.x = v.x;
        p.y = v.y;
        p.angle = v.angle;

        if (v.category === 'ambulance' && p.hp < PLAYER_CONFIG.maxHp) {
          p.hp = Math.min(PLAYER_CONFIG.maxHp, p.hp + 5 * dt);
        }
        // 緊急車両（パトカー・救急車・消防車・SWAT）は塗装・修理ショップ利用不可
        const isEmergency = ['police', 'ambulance', 'firetruck', 'swat'].includes(v.category);
        if (!isEmergency) {
          for (const shop of this.map.paintShops) {
            if (Math.hypot(v.x - shop.x, v.y - shop.y) < 4.5 && (p.wantedLevel > 0 || v.hp < v.maxHp)) {
              if (p.score >= 1000) {
                p.score -= 1000;
                v.hp = v.maxHp;
                v.burnTimer = 0;
                v.isSmoking = false;
                v.isBurning = false;
                this.clearWantedLevel(p.id);
              }
            }
          }
        }
        return;
      }
    }

    // カメラパン中はキャラクターの移動を止める
    const isCameraPan = (input.actions & InputAction.CAMERA_PAN) !== 0;

    const startGroundZ = this.getGroundElevationAt(p.x, p.y);
    const isGrounded = p.z <= startGroundZ + 0.05 && p.vz <= 0;

    // 徒歩移動（タンク操作 vs ダイレクト操作）
    if (!isCameraPan) {
      const isTank = (input.actions & InputAction.TANK_MODE) !== 0;
      const baseSpeed =
        (input.actions & InputAction.SPRINT) !== 0 ? PLAYER_CONFIG.sprintSpeed : PLAYER_CONFIG.walkSpeed;

      if (isTank) {
        p.angle += input.moveX * 4.2 * dt;
        const forwardInput = -input.moveY; // ArrowUp (-1) -> +1
        if (isGrounded) {
          const speed = forwardInput >= 0 ? baseSpeed : baseSpeed * 0.65;
          p.vx = Math.cos(p.angle) * forwardInput * speed;
          p.vy = Math.sin(p.angle) * forwardInput * speed;
        } else {
          // ジャンプ中も方向変換に追従して進行方向を変えられる
          const speed =
            forwardInput !== 0
              ? forwardInput * (forwardInput >= 0 ? baseSpeed : baseSpeed * 0.65)
              : Math.hypot(p.vx, p.vy);
          p.vx = Math.cos(p.angle) * speed;
          p.vy = Math.sin(p.angle) * speed;
        }
      } else {
        p.vx = input.moveX * baseSpeed;
        p.vy = input.moveY * baseSpeed;
        p.angle = input.aimAngle;
      }
    } else if (isCameraPan && isGrounded) {
      p.vx = 0;
      p.vy = 0;
    }

    // ジャンプ開始判定 (Space) - 全車両(最大高さ約2.9m)を飛び越えられる初速(最高高度約3.24m)
    const jumpPressed = (input.actions & InputAction.JUMP_HANDBRAKE) !== 0;
    if (jumpPressed && !p.lastJumpPressed && isGrounded) {
      p.jump();
    }
    p.lastJumpPressed = jumpPressed;

    this.moveActorOnFoot(p, p.vx * dt, p.vy * dt);

    // Z軸放物線運動＆地形高度追従（着地点に車両がある場合は着地せず車両上面でジャンプを延長する）
    const groundZ = p.updateZPhysics(
      dt,
      (x, y) => this.getGroundElevationAt(x, y),
      (x, y, r) => this.getVehicleTopAtPoint(x, y, r)
    );

    if (p.isWaterSubmerged(groundZ, this.getTileAtWorld(p.x, p.y) === TileType.WATER)) {
      this.damagePlayer(p.id, 999, null, KillCause.SUICIDE_OR_COP, 'water');
      return;
    }

    // 攻撃 / 投擲チャージ処理
    const slot = p.weapons[p.activeWeaponIndex] ?? p.weapons[0];
    const spec = WEAPONS[slot.id];
    const firePressed = (input.actions & InputAction.FIRE) !== 0;

    if (spec.isThrowable) {
      if (firePressed && p.fireCooldown <= 0 && slot.ammo > 0) {
        p.throwChargeSec = Math.min(1.5, p.throwChargeSec + dt);
      } else if (!firePressed && p.throwChargeSec > 0) {
        this.combat.fireWeapon(p, p.throwChargeSec);
        p.throwChargeSec = 0;
      }
    } else if (firePressed && p.fireCooldown <= 0) {
      this.combat.fireWeapon(p, 0);
    }
  }

  /**
   * 徒歩アクター（プレイヤー・NPC共通）の水平移動を壁・段差・車両衝突判定付きで実行する。
   */
  moveActorOnFoot(actor: CharacterActor, dx: number, dy: number, resolveVehicles = true): boolean {
    return actor.moveWithCollision(
      dx,
      dy,
      (x, y, r, z) => this.isPointBlocked(x, y, r, z),
      resolveVehicles ? (a, r, z) => this.resolveActorVehicleBlocking(a, r, z) : undefined
    );
  }

  private tryMoveActorWithBlocking(
    actor: { x: number; y: number },
    radius: number,
    dx: number,
    dy: number,
    actorZ?: number
  ): boolean {
    const candX = actor.x + dx;
    const candY = actor.y + dy;
    if (!this.isPointBlocked(candX, candY, radius, actorZ)) {
      actor.x = candX;
      actor.y = candY;
      return true;
    }
    let moved = false;
    if (Math.abs(dx) > 1e-6 && !this.isPointBlocked(candX, actor.y, radius, actorZ)) {
      actor.x = candX;
      moved = true;
    }
    if (Math.abs(dy) > 1e-6 && !this.isPointBlocked(actor.x, candY, radius, actorZ)) {
      actor.y = candY;
      moved = true;
    }
    return moved;
  }

  /**
   * すべての徒歩プレイヤー・NPC・ガードがお互いに重ならないよう押し出し解決する。
   */
  resolveActorCollisions(): void {
    const actors: Array<{ ref: { x: number; y: number }; radius: number; z: number; id: string }> = [];

    for (const p of this.players.values()) {
      if (!p.alive || p.vehicleId !== null || p.z - this.getGroundElevationAt(p.x, p.y) >= 1.0) continue;
      actors.push({ ref: p, radius: p.radius, z: p.z, id: p.id });
    }
    for (const ped of this.npcManager.pedestrians) {
      if (!ped.alive || ped.z - this.getGroundElevationAt(ped.x, ped.y) >= 1.0) continue;
      actors.push({ ref: ped, radius: ped.radius, z: ped.z, id: ped.id });
    }
    for (const g of this.guards) {
      if (g.hp <= 0) continue;
      actors.push({ ref: g, radius: ACTOR_COLLISION_RADIUS, z: this.getGroundElevationAt(g.x, g.y), id: g.id });
    }

    if (actors.length < 2) return;

    const iterations = 8;
    for (let iter = 0; iter < iterations; iter++) {
      let anyOverlap = false;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        for (let j = i + 1; j < actors.length; j++) {
          const b = actors[j];
          const minDist = a.radius + b.radius;
          const dx = b.ref.x - a.ref.x;
          const dy = b.ref.y - a.ref.y;
          if (Math.abs(dx) >= minDist || Math.abs(dy) >= minDist) continue;
          const dist = Math.hypot(dx, dy);
          if (dist >= minDist) continue;

          anyOverlap = true;
          let nx: number;
          let ny: number;
          if (dist > 1e-6) {
            nx = dx / dist;
            ny = dy / dist;
          } else {
            const fallbackAngle = ((i * 7 + j * 13) % 8) * (Math.PI / 4);
            nx = Math.cos(fallbackAngle);
            ny = Math.sin(fallbackAngle);
          }

          const overlap = minDist - dist;
          const halfPush = overlap * 0.5;
          const pushedA = this.tryMoveActorWithBlocking(a.ref, a.radius, -nx * halfPush, -ny * halfPush, a.z);
          const pushedB = this.tryMoveActorWithBlocking(b.ref, b.radius, nx * halfPush, ny * halfPush, b.z);

          // 片方が壁等で動けなかった場合、もう片方を追加で押し出す
          if (!pushedA && pushedB) {
            this.tryMoveActorWithBlocking(b.ref, b.radius, nx * halfPush, ny * halfPush, b.z);
          } else if (pushedA && !pushedB) {
            this.tryMoveActorWithBlocking(a.ref, a.radius, -nx * halfPush, -ny * halfPush, a.z);
          }
        }
      }
      if (!anyOverlap) break;
    }

    // 押し出しによって車両内部に入らないよう再補正
    for (const actor of actors) {
      this.resolveActorVehicleBlocking(actor.ref, actor.radius, actor.z);
    }
  }

  // --- 以下、既存呼び出し元向けのファサード委譲メソッド ---

  getVehicleTopAtPoint(x: number, y: number, radius = ACTOR_COLLISION_RADIUS): number | null {
    return this.vehiclePhysics.getVehicleTopAtPoint(x, y, radius);
  }

  resolveActorVehicleBlocking(actor: { x: number; y: number }, radius: number, actorZ = 0): void {
    this.vehiclePhysics.resolveActorVehicleBlocking(actor, radius, actorZ);
  }

  explodeVehicle(
    v: VehicleEntity,
    explosionClass: ExplosionClass = 'EXPLODE_NORMAL',
    attackerId: string | null = null
  ): void {
    this.vehiclePhysics.explodeVehicle(v, explosionClass, attackerId);
  }

  forceExitVehicle(playerId: string, stunSec = 0): boolean {
    return this.vehiclePhysics.forceExitVehicle(playerId, stunSec);
  }

  spawnFireZone(
    x: number,
    y: number,
    radius: number,
    durationSec: number,
    ownerId: string | null,
    isWallFire = false
  ): FireZone {
    return this.combat.spawnFireZone(x, y, radius, durationSec, ownerId, isWallFire);
  }

  triggerExplosionEvent(
    x: number,
    y: number,
    explosionClass: ExplosionClass,
    maxDamage: number,
    ownerId: string | null,
    cause: KillCause = KillCause.WEAPON,
    z = 0,
    overrideRadius?: number,
    detail?: string
  ): ExplosionEvent {
    return this.combat.triggerExplosionEvent(x, y, explosionClass, maxDamage, ownerId, cause, z, overrideRadius, detail);
  }

  summonGang(ownerId: string): void {
    this.combat.summonGang(ownerId);
  }

  damagePlayer(
    victimId: string,
    amount: number,
    attackerId: string | null,
    cause: KillCause = KillCause.WEAPON,
    detail?: string
  ): void {
    this.combat.damagePlayer(victimId, amount, attackerId, cause, detail);
  }

  isOutsideAllPlayersVisibility(x: number, y: number, excludePlayerId?: string): boolean {
    return this.mapQuery.isOutsideAllPlayersVisibility(x, y, excludePlayerId);
  }

  addCrimeScore(playerId: string, delta: number): void {
    this.combat.addCrimeScore(playerId, delta);
  }

  clearWantedLevel(playerId: string): void {
    this.combat.clearWantedLevel(playerId);
  }

  recordMeleeHit(
    attackerId: string,
    targetX: number,
    targetY: number,
    dirX: number,
    dirY: number,
    withBlood: boolean,
    isFatal: boolean,
    isCharred: boolean
  ): void {
    this.combat.recordMeleeHit(attackerId, targetX, targetY, dirX, dirY, withBlood, isFatal, isCharred);
  }

  spawnNpcProjectile(
    ownerId: string,
    weaponId: WeaponId,
    x: number,
    y: number,
    vx: number,
    vy: number,
    ttl: number,
    damage: number,
    killCause: KillCause = KillCause.WEAPON
  ): void {
    this.combat.spawnNpcProjectile(ownerId, weaponId, x, y, vx, vy, ttl, damage, killCause);
  }

  bustPlayer(playerId: string): void {
    this.combat.bustPlayer(playerId);
  }

  getTileAtWorld(wx: number, wy: number): TileType {
    return this.mapQuery.getTileAtWorld(wx, wy);
  }

  getBiomeAtWorld(wx: number, wy: number): BiomeId {
    return this.mapQuery.getBiomeAtWorld(wx, wy);
  }

  getGroundElevationAt(wx: number, wy: number): number {
    return this.mapQuery.getGroundElevationAt(wx, wy);
  }

  isPointBlocked(wx: number, wy: number, radius: number, currentZ?: number): boolean {
    return this.mapQuery.isPointBlocked(wx, wy, radius, currentZ);
  }
}
