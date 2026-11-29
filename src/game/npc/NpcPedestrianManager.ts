import { CRIME_SCORE_WEIGHTS, PLAYER_CONFIG, VEHICLES, WeaponId } from '../constants';
import { MapZone, TileType } from '../../map/MapData';
import {
  PARAMEDIC_REVIVE_INTERVAL_SEC,
  PARAMEDIC_REVIVE_SUCCESS_RATE,
  PED_DESPAWN_DISTANCE,
  PED_WALK_SPEED,
  PEDESTRIAN_CORPSE_DURATION_SEC,
  POLICE_DESPAWN_DISTANCE,
  POLICE_RETURN_VEHICLE_MAX_DIST,
} from '../config/npcConfig';
import { KillCause } from '../rules/GameRules';
import { NpcPedestrianActor } from '../CharacterActor';
import { computeVehicleObbContact, computeVehiclePedestrianImpactDamage } from '../systems/VehiclePhysicsSystem';
import type { PlayerEntity, VehicleEntity, WorldState } from '../WorldState';
import type { NpcDriverRole, NpcPedestrian, NpcPedRole } from './NpcTypes';
import { angleDiff, findTrafficLightAt, getTrafficLightState } from './RoadNavigation';
import { hasLineOfSightInMap } from './PoliceDispatchSystem';
import type { NpcVehicleManager } from './NpcVehicleManager';

/**
 * NPC 歩行者の生成・ダメージ・死亡・車両乗降排出・歩行/戦闘/蘇生/強奪 AI を担当するマネージャー。
 */
export class NpcPedestrianManager {
  readonly pedestrians: NpcPedestrian[] = [];

  constructor(
    private readonly world: WorldState,
    private readonly manager: NpcVehicleManager
  ) {}

  spawnPedestrian(
    role: NpcPedRole,
    x: number,
    y: number,
    gangId?: string,
    weaponId: WeaponId = 'fist'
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
      angle: ((seqNum * 0.7) % (Math.PI * 2)),
      weaponId,
      gangId,
    });
    this.pedestrians.push(ped);
    return ped;
  }

  /**
   * NPC歩行者にダメージを与え、HPが0以下になったら倒れた状態(dead)にする。
   */
  damagePedestrian(ped: NpcPedestrian, amount: number, attackerId: string | null = null): void {
    if (!ped.alive || ped.state === 'dead') return;
    if (ped.applyDamage(amount, attackerId) === 0) return;
    if (ped.hp <= 0) {
      this.killPedestrian(ped);
      if (attackerId && this.world.players.has(attackerId) && this.world.rules.config.copsEnabled) {
        let score: number = CRIME_SCORE_WEIGHTS.civilianKill;
        if (ped.role === 'cop') score = CRIME_SCORE_WEIGHTS.copKill;
        else if (ped.role === 'swat_trooper') score = CRIME_SCORE_WEIGHTS.swatKill;
        else if (ped.role === 'agent') score = CRIME_SCORE_WEIGHTS.agentKill;
        else if (ped.role === 'soldier') score = CRIME_SCORE_WEIGHTS.militaryKill;
        this.world.addCrimeScore(attackerId, score);
      }
    } else if (
      attackerId &&
      ped.state !== 'combat' &&
      (ped.role === 'cop' ||
        ped.role === 'swat_trooper' ||
        ped.role === 'agent' ||
        ped.role === 'soldier' ||
        ped.role === 'gang_member')
    ) {
      ped.state = 'retaliate';
      ped.targetId = attackerId;
    }
  }

  /**
   * NPC歩行者を倒れた状態(dead)にし、一定時間後に消滅させるタイマーを設定する。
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
   * MAP_ZONE の1000分率指定から歩行者NPCのロールを抽選する。
   */
  pickPedRoleForZone(zone: MapZone | null, roll: number): NpcPedRole {
    if (!zone) return 'civilian';
    const muggers = Math.max(0, zone.mugger_ratio);
    const carthiefs = Math.max(0, zone.carthief_ratio);
    const elvis = Math.max(0, zone.elvis_ratio);
    const gangChars = Math.max(0, zone.gang_char_ratio);
    const policePeds = Math.max(0, zone.police_ped_ratio);
    const specialSum = muggers + carthiefs + elvis + gangChars + policePeds;
    const total = Math.max(1000, specialSum);

    const normalizedRoll = ((roll % 1) + 1) % 1;
    let r = normalizedRoll * total;

    if (r < muggers) return 'mugger';
    r -= muggers;
    if (r < carthiefs) return 'car_thief';
    r -= carthiefs;
    if (r < elvis) return 'elvis';
    r -= elvis;
    if (r < gangChars) return 'gang_member';
    r -= gangChars;
    if (r < policePeds) return 'cop';
    return 'civilian';
  }

  isWalkablePedTile(tx: number, ty: number): boolean {
    const map = this.world.map;
    if (tx < 1 || ty < 1 || tx >= map.width - 1 || ty >= map.height - 1) return false;
    const t = map.tiles[ty * map.width + tx];
    return t === TileType.SIDEWALK || t === TileType.PARK;
  }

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
    return ((seed * 0.7) % (Math.PI * 2));
  }

  ejectDriverForCarjack(
    v: VehicleEntity,
    _thiefId: string,
    retaliateTargetId: string | null
  ): NpcPedestrian | null {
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

  ejectDriverAsPedestrian(
    v: VehicleEntity,
    state: NpcPedestrian['state'],
    targetId: string | null
  ): NpcPedestrian | null {
    if (!v.driverId) return null;
    const role = v.aiDriver?.role ?? 'civilian';
    const pedRole: NpcPedRole =
      role === 'gang'
        ? 'gang_member'
        : role === 'police'
        ? 'cop'
        : role === 'swat'
        ? 'swat_trooper'
        : role === 'agent'
        ? 'agent'
        : role === 'military'
        ? 'soldier'
        : role === 'paramedic'
        ? 'paramedic'
        : role === 'firefighter'
        ? 'firefighter'
        : 'civilian';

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
      weaponId: pedRole === 'gang_member' ? 'pistol' : 'fist',
      gangId: v.gangId,
      sourceVehicleId: v.id,
      targetId,
      fleeOriginX: v.x,
      fleeOriginY: v.y,
    });
    this.pedestrians.push(ped);
    v.driverId = null;
    v.isNpc = false;
    return ped;
  }

  checkVehiclePedestrianCollisions(): void {
    for (const ped of this.pedestrians) {
      if (!ped.alive) continue;
      for (const v of this.world.vehicles.values()) {
        if (v.category === 'train') continue;
        if (ped.sourceVehicleId === v.id) continue;
        const contact = computeVehicleObbContact(ped.x, ped.y, 0.4, v);
        if (!contact.hit) continue;

        // 停止中を含む車両の車体内へすり抜けないよう外周へ押し出す
        const pushX = ped.x + contact.nx * contact.penetration;
        const pushY = ped.y + contact.ny * contact.penetration;
        if (!this.world.isPointBlocked(pushX, pushY, 0.4)) {
          ped.x = pushX;
          ped.y = pushY;
        }

        if ((ped.vehicleRamCooldown ?? 0) > 0) continue;
        const dmg = computeVehiclePedestrianImpactDamage(v, contact.damageNx, contact.damageNy, ped.downed);
        if (dmg <= 0) continue;

        ped.vehicleRamCooldown = 0.45;
        const kbX = ped.x + contact.nx * 0.5;
        const kbY = ped.y + contact.ny * 0.5;
        if (!this.world.isPointBlocked(kbX, kbY, 0.4)) {
          ped.x = kbX;
          ped.y = kbY;
        }
        v.tireCoat = 2; // 血痕付着
        this.damagePedestrian(ped, dmg, v.driverId);
        this.world.recentVehicleRunOvers.push({ x: ped.x, y: ped.y, speed: Math.hypot(v.vx, v.vy) });

        if (ped.hp <= 0) {
          this.manager.emergencyManager.tryDispatchAmbulance(ped.x, ped.y);
        }
      }
    }
  }

  private fireNpcWeapon(
    ped: NpcPedestrian,
    tx: number,
    ty: number,
    weaponId: WeaponId,
    damage: number,
    rangeMeters: number
  ): void {
    const angle = Math.atan2(ty - ped.y, tx - ped.x);
    ped.angle = angle;
    const isLawEnforcement =
      ped.role === 'cop' ||
      ped.role === 'swat_trooper' ||
      ped.role === 'agent' ||
      ped.role === 'soldier';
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
        killCause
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

  private performNpcMeleeHit(
    ped: NpcPedestrian,
    dx: number,
    dy: number,
    dist: number,
    targetPlayer: PlayerEntity | undefined,
    targetPed: NpcPedestrian | null | undefined,
    targetCar: VehicleEntity | null | undefined
  ): void {
    const invD = dist > 1e-4 ? 1 / dist : 1;
    const dirX = dist > 1e-4 ? dx * invD : Math.cos(ped.angle);
    const dirY = dist > 1e-4 ? dy * invD : Math.sin(ped.angle);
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
        Boolean(targetPlayer.isCharred)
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
        Boolean(targetPed.isCharred)
      );
    } else if (targetCar) {
      targetCar.hp = Math.max(0, targetCar.hp - 12);
      this.world.recordMeleeHit(ped.id, targetCar.x, targetCar.y, dirX, dirY, false, false, false);
    }
  }

  private steerPedAroundObstacles(
    ped: NpcPedestrian,
    goalX: number,
    goalY: number,
    excludeVehicleId?: string | null,
    excludeActorId?: string | null
  ): number {
    const baseAngle = Math.atan2(goalY - ped.y, goalX - ped.x);
    const goalDist = Math.hypot(goalX - ped.x, goalY - ped.y);
    if (goalDist < 0.5) return baseAngle;

    let closestVeh: VehicleEntity | null = null;
    let closestDist = Math.min(goalDist, 3.2);
    const lookX = ped.x + Math.cos(baseAngle) * 1.4;
    const lookY = ped.y + Math.sin(baseAngle) * 1.4;

    for (const veh of this.world.vehicles.values()) {
      if (veh.id === excludeVehicleId) continue;
      const contact = computeVehicleObbContact(lookX, lookY, 0.55, veh);
      const curContact = computeVehicleObbContact(ped.x, ped.y, 0.55, veh);
      if (contact.surfaceDist <= 0.35 || curContact.surfaceDist <= 0.25) {
        const d = Math.hypot(veh.x - ped.x, veh.y - ped.y);
        if (d < closestDist) {
          closestDist = d;
          closestVeh = veh;
        }
      }
    }

    if (closestVeh) {
      // 車両中心から見て左右の接線〜外側方向のうち、目標に近い側へ迂回
      const toVehAngle = Math.atan2(closestVeh.y - ped.y, closestVeh.x - ped.x);
      const curDistToVeh = computeVehicleObbContact(ped.x, ped.y, 0.55, closestVeh).surfaceDist;
      const dodgeOffset = curDistToVeh <= 0.3 ? Math.PI * 0.62 : Math.PI * 0.52;
      const leftAngle = toVehAngle - dodgeOffset;
      const rightAngle = toVehAngle + dodgeOffset;
      return Math.abs(angleDiff(baseAngle, leftAngle)) <= Math.abs(angleDiff(baseAngle, rightAngle))
        ? leftAngle
        : rightAngle;
    }

    // 前方の他NPC・プレイヤー・ガードを検知して左右によける
    let closestActorDist = Math.min(goalDist + 0.6, 2.8);
    let closestRelAngle = 0;
    let hasBlockingActor = false;

    const checkActor = (id: string, ax: number, ay: number, radius: number) => {
      if (id === ped.id || id === excludeActorId) return;
      const dx = ax - ped.x;
      const dy = ay - ped.y;
      const d = Math.hypot(dx, dy);
      if (d <= 1e-4 || d >= closestActorDist) return;
      const rel = angleDiff(baseAngle, Math.atan2(dy, dx));
      if (Math.abs(rel) > Math.PI * 0.42) return;
      const lateral = Math.abs(Math.sin(rel) * d);
      if (lateral < 0.4 + radius + 0.15) {
        closestActorDist = d;
        closestRelAngle = rel;
        hasBlockingActor = true;
      }
    };

    for (const p of this.world.players.values()) {
      if (!p.alive || p.vehicleId !== null || p.z - this.world.getGroundElevationAt(p.x, p.y) >= 1.0) continue;
      checkActor(p.id, p.x, p.y, 0.45);
    }
    for (const other of this.pedestrians) {
      if (!other.alive) continue;
      checkActor(other.id, other.x, other.y, 0.4);
    }
    for (const g of this.world.guards) {
      if (g.hp <= 0) continue;
      checkActor(g.id, g.x, g.y, 0.4);
    }

    if (!hasBlockingActor) return baseAngle;

    let preferredSide: -1 | 1;
    if ((ped.avoidTimer ?? 0) > 0 && ped.avoidSide) {
      preferredSide = ped.avoidSide;
    } else if (Math.abs(closestRelAngle) < 0.08) {
      // 正面衝突時は進行方向に対して右側(+1)を優先（向かい合う双方がすれ違える）
      preferredSide = 1;
    } else {
      // 相手が左(rel < 0)なら右(+1)、右(rel > 0)なら左(-1)へよける
      preferredSide = closestRelAngle < 0 ? 1 : -1;
    }

    const steerOffset = closestActorDist < 1.3 ? Math.PI * 0.48 : Math.PI * 0.36;
    const candPrimary = baseAngle + preferredSide * steerOffset;
    const candAlt = baseAngle - preferredSide * steerOffset;

    const primaryBlocked = this.world.isPointBlocked(
      ped.x + Math.cos(candPrimary) * 0.9,
      ped.y + Math.sin(candPrimary) * 0.9,
      ped.radius,
      ped.z
    );
    const altBlocked = this.world.isPointBlocked(
      ped.x + Math.cos(candAlt) * 0.9,
      ped.y + Math.sin(candAlt) * 0.9,
      ped.radius,
      ped.z
    );

    const chosenSide: -1 | 1 = primaryBlocked && !altBlocked ? (-preferredSide as -1 | 1) : preferredSide;
    ped.avoidSide = chosenSide;
    ped.avoidTimer = 0.45;
    return baseAngle + chosenSide * steerOffset;
  }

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

  updatePedestrians(dt: number): void {
    const map = this.world.map;
    const tileSize = map.tileSize;
    const alivePlayers = Array.from(this.world.players.values()).filter((p) => p.alive);
    for (let i = this.pedestrians.length - 1; i >= 0; i--) {
      const ped = this.pedestrians[i];
      if (alivePlayers.length > 0) {
        const isPolicePed =
          ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent' || ped.role === 'soldier';
        const isBusyEmergency =
          ped.state === 'reviving' || ped.state === 'firefighting' || ped.state === 'returning_to_vehicle';
        const minDist = Math.min(...alivePlayers.map((p) => Math.hypot(p.x - ped.x, p.y - ped.y)));
        if (isPolicePed) {
          if (minDist >= POLICE_DESPAWN_DISTANCE && this.world.isOutsideAllPlayersVisibility(ped.x, ped.y)) {
            this.pedestrians.splice(i, 1);
            continue;
          }
        } else if (
          !isBusyEmergency &&
          minDist >= PED_DESPAWN_DISTANCE &&
          this.world.isOutsideAllPlayersVisibility(ped.x, ped.y)
        ) {
          this.pedestrians.splice(i, 1);
          continue;
        }
      }
      if (!ped.alive) {
        if (ped.state === 'dead') {
          ped.timer -= dt;
          if (ped.timer <= 0) {
            this.pedestrians.splice(i, 1);
          }
        }
        continue;
      }
      const prevTimer = ped.timer;
      ped.timer = Math.max(0, ped.timer - dt);
      ped.tickTimers(dt);
      if ((ped.avoidTimer ?? 0) > 0) ped.avoidTimer = Math.max(0, (ped.avoidTimer ?? 0) - dt);

      // Z軸物理・地形追従および水没判定（プレイヤーと共通）
      const pedGroundZ = ped.updateZPhysics(
        dt,
        (x, y) => this.world.getGroundElevationAt(x, y),
        (x, y, r) => this.world.getVehicleTopAtPoint(x, y, r)
      );
      if (ped.isWaterSubmerged(pedGroundZ, this.world.getTileAtWorld(ped.x, ped.y) === TileType.WATER)) {
        this.killPedestrian(ped);
        continue;
      }

      // 感電照射中 (ElectroGun) はプレイヤーに合わせて大幅減速する
      if ((ped.shockProgress ?? 0) > 0) {
        ped.vx *= 0.2;
        ped.vy *= 0.2;
        continue;
      }

      if (ped.state === 'wait_crosswalk') {
        ped.vx = 0;
        ped.vy = 0;
        const tl = findTrafficLightAt(map, ped.x, ped.y);
        if (!tl || getTrafficLightState(tl, this.world.elapsedSec, ped.angle) === 'red') {
          // 車両側が赤信号になった（または信号から離れた）ので横断開始
          ped.state = 'walk';
        }
        continue;
      }

      if (ped.state === 'steal_car' && ped.role === 'car_thief') {
        const targetCar = ped.targetId ? this.world.vehicles.get(ped.targetId) : null;
        if (targetCar && !targetCar.exploded && !VEHICLES[targetCar.category].isLawEnforcement) {
          const dx = targetCar.x - ped.x;
          const dy = targetCar.y - ped.y;
          const dist = Math.hypot(dx, dy);
          const surfaceDist = computeVehicleObbContact(ped.x, ped.y, 0.4, targetCar).surfaceDist;
          ped.angle = Math.atan2(dy, dx);
          if (dist > 2.2 && surfaceDist > 0.9) {
            const moveAngle = this.steerPedAroundObstacles(ped, targetCar.x, targetCar.y, targetCar.id);
            ped.angle = moveAngle;
            this.world.moveActorOnFoot(ped, Math.cos(moveAngle) * 6.0 * dt, Math.sin(moveAngle) * 6.0 * dt, false);
          } else {
            // 元のドライバーを引きずり降ろして強奪
            if (targetCar.isNpc && targetCar.driverId) {
              this.ejectDriverForCarjack(targetCar, ped.id, null);
            } else if (targetCar.driverId) {
              this.world.forceExitVehicle(targetCar.driverId, 2.0);
            }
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
              stateTimer: 8.0,
              stopLineCooldown: 0,
              lastTileKey: '',
              threatSearch: 'none',
              threatReaction: 'none',
              crewDeployed: false,
              missionOrder: null,
            };
            ped.alive = false; // 車内へ乗り込んだため徒歩エンティティは終了

            // 勢力専用車を強奪した場合、周囲の同勢力メンバーが即座に反応して交戦
            if (targetCar.gangId) {
              for (const other of this.pedestrians) {
                if (
                  other.alive &&
                  other.role === 'gang_member' &&
                  other.gangId === targetCar.gangId &&
                  Math.hypot(other.x - targetCar.x, other.y - targetCar.y) < 25
                ) {
                  other.state = 'combat';
                  other.targetId = ped.id;
                }
              }
            }
          }
        }
        continue;
      }

      // 勢力メンバー同士の敵対遭遇判定
      if (ped.role === 'gang_member' && ped.gangId && ped.state === 'walk') {
        const gz = this.world.map.gangZones.find((g) => g.id === ped.gangId);
        if (gz) {
          const enemy = this.pedestrians.find(
            (other) =>
              other.id !== ped.id &&
              other.alive &&
              !other.downed &&
              other.role === 'gang_member' &&
              other.gangId &&
              gz.hostileGangIds.includes(other.gangId) &&
              Math.hypot(other.x - ped.x, other.y - ped.y) < 20
          );
          if (enemy) {
            ped.state = 'combat';
            ped.targetId = enemy.id;
          }
        }
      }

      if (ped.state === 'knockdown') {
        if (ped.timer <= 0) {
          if (ped.hp <= 0) {
            // 轢かれた等（タイマーが正から0へ遷移した場合）は蘇生されずに時間切れで消滅
            if (prevTimer > 0) {
              this.pedestrians.splice(i, 1);
            }
          } else {
            ped.downed = false;
            const isLawEnforcement =
              ped.role === 'cop' ||
              ped.role === 'swat_trooper' ||
              ped.role === 'agent' ||
              ped.role === 'soldier';
            if (isLawEnforcement) {
              if (ped.role === 'cop') {
                ped.state = ped.targetId ? 'arrest' : 'walk';
              } else {
                ped.state = ped.targetId ? 'combat' : 'walk';
              }
              ped.timer = 5.0;
            } else if (ped.targetId && ped.sourceVehicleId) {
              // 銃を持っている場合は発砲、ない場合は車を奪う行動をとる
              if (ped.weaponId !== 'fist') {
                ped.state = 'retaliate';
                ped.timer = 8.0;
              } else {
                ped.state = 'reclaim_car';
                ped.timer = 10.0;
              }
            } else {
              ped.state = ped.targetId ? 'retaliate' : 'flee';
              ped.timer = 5.0;
            }
          }
        }
        continue;
      }

      if (ped.state === 'reclaim_car') {
        const targetCar = ped.sourceVehicleId ? this.world.vehicles.get(ped.sourceVehicleId) : null;
        if (!targetCar || targetCar.exploded) {
          ped.state = 'flee';
          ped.timer = 5.0;
          continue;
        }
        const dx = targetCar.x - ped.x;
        const dy = targetCar.y - ped.y;
        const dist = Math.hypot(dx, dy);
        const surfaceDist = computeVehicleObbContact(ped.x, ped.y, 0.4, targetCar).surfaceDist;
        ped.angle = Math.atan2(dy, dx);
        if (dist > 2.2 && surfaceDist > 0.9) {
          const moveAngle = this.steerPedAroundObstacles(ped, targetCar.x, targetCar.y, targetCar.id);
          ped.angle = moveAngle;
          this.world.moveActorOnFoot(ped, Math.cos(moveAngle) * 6.0 * dt, Math.sin(moveAngle) * 6.0 * dt, false);
        } else {
          if (targetCar.driverId) {
            if (this.world.players.has(targetCar.driverId)) {
              this.world.forceExitVehicle(targetCar.driverId, 2.0);
            } else if (targetCar.isNpc) {
              this.ejectDriverForCarjack(targetCar, ped.id, null);
            }
          }
          targetCar.doorTimer = Math.max(targetCar.doorTimer, 0.4);
          const driverRole: NpcDriverRole =
            ped.role === 'gang_member'
              ? 'gang'
              : ped.role === 'paramedic'
              ? 'paramedic'
              : ped.role === 'firefighter'
              ? 'firefighter'
              : 'civilian';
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
            gangId: ped.gangId,
            stateTimer: 5.0,
            stopLineCooldown: 0,
            lastTileKey: '',
            threatSearch: 'none',
            threatReaction: 'none',
            crewDeployed: false,
            missionOrder: null,
          };
          this.pedestrians.splice(i, 1);
        }
        continue;
      }

      if (ped.state === 'flee') {
        const originX = ped.fleeOriginX ?? ped.x;
        const originY = ped.fleeOriginY ?? ped.y;
        const fleeDist = Math.hypot(ped.x - originX, ped.y - originY);
        // 約6ブロック先まで退避
        if (fleeDist < tileSize * 6) {
          const spd = 6.5;
          const fleeAngle = this.steerPedAroundObstacles(
            ped,
            ped.x + Math.cos(ped.angle) * 3.0,
            ped.y + Math.sin(ped.angle) * 3.0
          );
          ped.vx = Math.cos(fleeAngle) * spd;
          ped.vy = Math.sin(fleeAngle) * spd;
          this.world.moveActorOnFoot(ped, ped.vx * dt, ped.vy * dt, false);
        } else {
          ped.vx = 0;
          ped.vy = 0;
        }
        continue;
      }

      if (ped.state === 'reviving' && ped.role === 'paramedic') {
        // 負傷者・死亡者を探して蘇生処置（5秒ごとに判定し、失敗したら次の判定まで待機）
        const target = this.manager.emergencyManager.findNearestRevivablePatient(ped.x, ped.y, 24);
        if (target) {
          const dx = target.x - ped.x;
          const dy = target.y - ped.y;
          const dist = Math.hypot(dx, dy);
          ped.angle = Math.atan2(dy, dx);
          if (dist > 1.5) {
            const moveAngle = this.steerPedAroundObstacles(ped, target.x, target.y, null, target.id);
            ped.angle = moveAngle;
            this.world.moveActorOnFoot(ped, Math.cos(moveAngle) * 5.0 * dt, Math.sin(moveAngle) * 5.0 * dt, false);
            ped.timer = PARAMEDIC_REVIVE_INTERVAL_SEC;
          } else if (ped.timer <= 0) {
            const revived = Math.random() < PARAMEDIC_REVIVE_SUCCESS_RATE;
            if (revived) {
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
              // 失敗時は次の5秒判定まで処置を継続して待機
              ped.timer = PARAMEDIC_REVIVE_INTERVAL_SEC;
            }
          }
        } else {
          ped.state = 'returning_to_vehicle';
        }
        continue;
      }

      if (ped.state === 'firefighting' && ped.role === 'firefighter') {
        ped.timer = Math.max(0, ped.timer - dt);
        if (ped.timer <= 0) {
          ped.state = 'returning_to_vehicle';
        }
        continue;
      }

      if (ped.state === 'returning_to_vehicle') {
        if (ped.role === 'paramedic') {
          const nextInjured = this.manager.emergencyManager.findNearestRevivablePatient(ped.x, ped.y, 24);
          if (nextInjured) {
            ped.state = 'reviving';
            ped.timer = PARAMEDIC_REVIVE_INTERVAL_SEC;
            continue;
          }
        }
        const veh = ped.sourceVehicleId ? this.world.vehicles.get(ped.sourceVehicleId) : undefined;
        if (!veh || veh.exploded || !veh.isNpc) {
          ped.state = 'walk';
          ped.sourceVehicleId = undefined;
          continue;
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
          // 車両に乗り込んだため歩行者リストから削除
          this.pedestrians.splice(i, 1);
        }
        continue;
      }

      if ((ped.state === 'retaliate' || ped.state === 'combat' || ped.state === 'arrest') && ped.targetId) {
        const targetPlayer = this.world.players.get(ped.targetId);
        const targetPed = !targetPlayer
          ? this.pedestrians.find((other) => other.id === ped.targetId && other.alive && !other.downed)
          : null;
        const targetCar = !targetPlayer && !targetPed
          ? Array.from(this.world.vehicles.values()).find((veh) => veh.driverId === ped.targetId && !veh.exploded)
          : null;

        const tx = targetPlayer?.alive ? targetPlayer.x : targetPed ? targetPed.x : targetCar?.x;
        const ty = targetPlayer?.alive ? targetPlayer.y : targetPed ? targetPed.y : targetCar?.y;

        if (tx !== undefined && ty !== undefined) {
          const dx = tx - ped.x;
          const dy = ty - ped.y;
          const dist = Math.hypot(dx, dy);
          ped.angle = Math.atan2(dy, dx);

          // 役割と警戒レベルに応じた移動速度
          let moveSpeed = 5.0;
          if (ped.role === 'cop') {
            const wl = targetPlayer?.wantedLevel ?? 1;
            moveSpeed = wl <= 2 ? 3.6 : PLAYER_CONFIG.sprintSpeed;
          } else if (ped.role === 'swat_trooper' || ped.role === 'agent' || ped.role === 'soldier') {
            moveSpeed = 6.5;
          }

          if (targetPlayer && (ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent')) {
            const playerVeh = targetPlayer.vehicleId ? this.world.vehicles.get(targetPlayer.vehicleId) : null;
            const vehSpeed = playerVeh ? Math.hypot(playerVeh.vx, playerVeh.vy) : 0;
            const carSurfaceDist = playerVeh ? computeVehicleObbContact(ped.x, ped.y, 0.4, playerVeh).surfaceDist : dist;

            if (ped.role === 'cop') {
              const hasLos = hasLineOfSightInMap(map, ped.x, ped.y, tx, ty);
              const canArrest = targetPlayer.wantedLevel > 0 && hasLos;
              // 停止車両内なら発砲せず運転席ドア付近へ駆け寄り、車体に接触して引きずり降ろし逮捕(BUSTED)
              if (playerVeh && vehSpeed < 2.5) {
                if (canArrest && carSurfaceDist <= 0.48) {
                  playerVeh.doorTimer = Math.max(playerVeh.doorTimer, 0.6);
                  this.world.bustPlayer(targetPlayer.id);
                  this.tryReturnPoliceToVehicle(ped);
                  continue;
                }
                const doorX = playerVeh.x + Math.cos(playerVeh.angle - Math.PI / 2) * 1.1;
                const doorY = playerVeh.y + Math.sin(playerVeh.angle - Math.PI / 2) * 1.1;
                ped.angle = this.steerPedAroundObstacles(ped, doorX, doorY, playerVeh.id, targetPlayer.id);
                this.world.moveActorOnFoot(ped, Math.cos(ped.angle) * moveSpeed * dt, Math.sin(ped.angle) * moveSpeed * dt, false);
                continue;
              }
              // 徒歩逃走時は実際に接触した場合のみ逮捕(BUSTED)（半径合計 0.45 + 0.4 = 0.85m + 接触許容）
              const footArrestDist = 0.95;
              const isGroundedTarget =
                targetPlayer.z - this.world.getGroundElevationAt(targetPlayer.x, targetPlayer.y) < 1.0;
              if (!playerVeh && canArrest && isGroundedTarget && dist <= footArrestDist) {
                this.world.bustPlayer(targetPlayer.id);
                this.tryReturnPoliceToVehicle(ped);
                continue;
              }
              if (dist > footArrestDist) {
                ped.angle = this.steerPedAroundObstacles(ped, tx, ty, null, targetPlayer.id);
                this.world.moveActorOnFoot(ped, Math.cos(ped.angle) * moveSpeed * dt, Math.sin(ped.angle) * moveSpeed * dt, false);
              }
              // 警官は 35m 以上離れた場合のみ銃を使用し、35m 未満は近距離でパンチ攻撃を行う
              if (dist >= 35.0) {
                if (ped.fireCooldown <= 0 && hasLos) {
                  this.fireNpcWeapon(ped, tx, ty, 'pistol', 10, Math.max(50, dist + 10));
                  ped.fireCooldown = 0.6;
                }
              } else if (!playerVeh && isGroundedTarget && dist <= 1.8 && ped.fireCooldown <= 0 && hasLos) {
                this.performNpcMeleeHit(ped, dx, dy, dist, targetPlayer, null, null);
                ped.fireCooldown = 0.6;
              }
              continue;
            }

            if (ped.role === 'swat_trooper') {
              if (ped.state === 'arrest' && playerVeh && vehSpeed < 2.5) {
                if (dist > 2.4 && carSurfaceDist > 1.1) {
                  const doorX = playerVeh.x + Math.cos(playerVeh.angle - Math.PI / 2) * 1.1;
                  const doorY = playerVeh.y + Math.sin(playerVeh.angle - Math.PI / 2) * 1.1;
                  ped.angle = this.steerPedAroundObstacles(ped, doorX, doorY, playerVeh.id, targetPlayer.id);
                  this.world.moveActorOnFoot(ped, Math.cos(ped.angle) * moveSpeed * dt, Math.sin(ped.angle) * moveSpeed * dt, false);
                } else {
                  playerVeh.doorTimer = Math.max(playerVeh.doorTimer, 0.6);
                  this.world.forceExitVehicle(targetPlayer.id);
                  ped.state = 'combat';
                }
              } else {
                // 徒歩逃走時・戦闘時は同じ車両出身のSWAT隊員同士で一列縦隊の隊列を維持して追尾
                const squad = ped.sourceVehicleId
                  ? this.pedestrians.filter(
                      (other) =>
                        other.alive &&
                        other.role === 'swat_trooper' &&
                        other.sourceVehicleId === ped.sourceVehicleId &&
                        other.state === 'combat' &&
                        other.targetId === ped.targetId
                    )
                  : [ped];
                const squadIdx = squad.indexOf(ped);
                if (squadIdx > 0) {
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
                } else if (dist > 5.0) {
                  ped.angle = this.steerPedAroundObstacles(ped, tx, ty, null, targetPlayer.id);
                  this.world.moveActorOnFoot(ped, Math.cos(ped.angle) * moveSpeed * dt, Math.sin(ped.angle) * moveSpeed * dt, false);
                }
                if (dist <= 16.0 && ped.fireCooldown <= 0 && hasLineOfSightInMap(map, ped.x, ped.y, tx, ty)) {
                  this.fireNpcWeapon(ped, tx, ty, 'smg', 14, 16.0);
                  ped.fireCooldown = 0.25;
                }
              }
              continue;
            }

            if (ped.role === 'agent') {
              if (playerVeh && vehSpeed < 2.5) {
                if (dist <= 2.4 || carSurfaceDist <= 1.1) {
                  playerVeh.doorTimer = Math.max(playerVeh.doorTimer, 0.6);
                  this.world.forceExitVehicle(targetPlayer.id);
                } else {
                  const doorX = playerVeh.x + Math.cos(playerVeh.angle - Math.PI / 2) * 1.1;
                  const doorY = playerVeh.y + Math.sin(playerVeh.angle - Math.PI / 2) * 1.1;
                  ped.angle = this.steerPedAroundObstacles(ped, doorX, doorY, playerVeh.id, targetPlayer.id);
                  this.world.moveActorOnFoot(ped, Math.cos(ped.angle) * moveSpeed * dt, Math.sin(ped.angle) * moveSpeed * dt, false);
                }
                continue;
              }
              if (dist > 2.2) {
                ped.angle = this.steerPedAroundObstacles(ped, tx, ty, null, targetPlayer.id);
                this.world.moveActorOnFoot(ped, Math.cos(ped.angle) * moveSpeed * dt, Math.sin(ped.angle) * moveSpeed * dt, false);
              }
              if (dist <= 14.0 && ped.fireCooldown <= 0 && hasLineOfSightInMap(map, ped.x, ped.y, tx, ty)) {
                const dmg = ped.weaponId === 'shotgun' ? 28 : 16;
                this.fireNpcWeapon(ped, tx, ty, ped.weaponId, dmg, 14.0);
                ped.fireCooldown = ped.weaponId === 'shotgun' ? 0.7 : 0.22;
              }
              continue;
            }
          }

          const isMelee = ped.weaponId === 'fist' || (ped.role === 'cop' && dist < 35.0);
          const range = ped.role === 'cop' && dist >= 35.0 ? Math.max(50, dist + 10) : isMelee ? 1.8 : 14.0;
          if (dist > range) {
            const moveAngle = this.steerPedAroundObstacles(ped, tx, ty, null, ped.targetId);
            ped.angle = moveAngle;
            this.world.moveActorOnFoot(ped, Math.cos(moveAngle) * moveSpeed * dt, Math.sin(moveAngle) * moveSpeed * dt, false);
          } else if (ped.fireCooldown <= 0 && hasLineOfSightInMap(map, ped.x, ped.y, tx, ty)) {
            if (isMelee) {
              this.performNpcMeleeHit(ped, dx, dy, dist, targetPlayer, targetPed, targetCar);
            } else {
              this.fireNpcWeapon(ped, tx, ty, ped.weaponId, 10, range);
            }
            ped.fireCooldown = 0.6;
          }
        } else if (ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent' || ped.role === 'soldier') {
          this.tryReturnPoliceToVehicle(ped);
        }
        continue;
      }

      if (ped.state === 'walk') {
        this.updateWalkingPedestrian(ped, dt, alivePlayers);
      }
    }
  }

  private updateWalkingPedestrian(
    ped: NpcPedestrian,
    dt: number,
    alivePlayers: Array<{ id: string; x: number; y: number; wantedLevel: number; invisTimer: number; vehicleId: string | null }>
  ): void {
    const map = this.world.map;
    const tileSize = map.tileSize;

    // 役割別の周囲反応（巡回中の状態遷移）
    if (ped.role === 'car_thief') {
      let bestVeh: VehicleEntity | null = null;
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
      if (bestVeh) {
        ped.state = 'steal_car';
        ped.targetId = bestVeh.id;
        return;
      }
    } else if (ped.role === 'cop') {
      const target = alivePlayers.find(
        (p) =>
          p.wantedLevel > 0 &&
          p.invisTimer <= 0 &&
          Math.hypot(p.x - ped.x, p.y - ped.y) < 20 &&
          hasLineOfSightInMap(map, ped.x, ped.y, p.x, p.y)
      );
      if (target) {
        ped.state = 'arrest';
        ped.targetId = target.id;
        return;
      }
    } else if (ped.role === 'gang_member' && ped.gangId) {
      const hostilePlayer = alivePlayers.find(
        (p) =>
          p.invisTimer <= 0 &&
          this.manager.getRespect(p.id, ped.gangId!) < 0 &&
          Math.hypot(p.x - ped.x, p.y - ped.y) < 18 &&
          hasLineOfSightInMap(map, ped.x, ped.y, p.x, p.y)
      );
      if (hostilePlayer) {
        ped.state = 'combat';
        ped.targetId = hostilePlayer.id;
        return;
      }
    } else if (ped.role === 'mugger') {
      const victim = alivePlayers.find(
        (p) =>
          !p.vehicleId &&
          p.invisTimer <= 0 &&
          Math.hypot(p.x - ped.x, p.y - ped.y) < 9 &&
          hasLineOfSightInMap(map, ped.x, ped.y, p.x, p.y)
      );
      if (victim) {
        ped.state = 'retaliate';
        ped.targetId = victim.id;
        return;
      }
    } else if (ped.role === 'elvis') {
      const leader = this.pedestrians.find(
        (other) =>
          other.id !== ped.id &&
          other.alive &&
          other.role === 'elvis' &&
          other.state === 'walk' &&
          Math.hypot(other.x - ped.x, other.y - ped.y) < 8
      );
      if (leader && leader.id < ped.id) {
        const diff = angleDiff(leader.angle, ped.angle);
        ped.angle += Math.max(-2.5 * dt, Math.min(2.5 * dt, diff * 3.0));
      }
    }

    // 歩道優先の移動・障害物回避・信号機横断待ち
    const curTx = Math.floor(ped.x / tileSize);
    const curTy = Math.floor(ped.y / tileSize);
    const curIdx = curTy >= 0 && curTx >= 0 && curTx < map.width && curTy < map.height ? curTy * map.width + curTx : -1;
    const curTile = curIdx >= 0 ? map.tiles[curIdx] : TileType.SIDEWALK;
    const onWalkableTile = curTile === TileType.SIDEWALK || curTile === TileType.PARK;

    const lookDist = 1.1;
    const nextX = ped.x + Math.cos(ped.angle) * lookDist;
    const nextY = ped.y + Math.sin(ped.angle) * lookDist;
    const nextTx = Math.floor(nextX / tileSize);
    const nextTy = Math.floor(nextY / tileSize);
    const nextValid = nextTx >= 1 && nextTy >= 1 && nextTx < map.width - 1 && nextTy < map.height - 1;
    const nextTile = nextValid ? map.tiles[nextTy * map.width + nextTx] : TileType.BUILDING;
    const blockedAhead =
      !nextValid ||
      this.world.isPointBlocked(nextX, nextY, ped.radius, ped.z) ||
      nextTile === TileType.BUILDING ||
      nextTile === TileType.WATER ||
      nextTile === TileType.RAIL;

    if (blockedAhead) {
      const turnCandidates = [Math.PI / 2, -Math.PI / 2, Math.PI / 4, -Math.PI / 4, Math.PI];
      let chosenAngle: number | null = null;
      for (const offset of turnCandidates) {
        const candAngle = ped.angle + offset;
        const cx = ped.x + Math.cos(candAngle) * lookDist;
        const cy = ped.y + Math.sin(candAngle) * lookDist;
        const ctx = Math.floor(cx / tileSize);
        const cty = Math.floor(cy / tileSize);
        if (ctx < 1 || cty < 1 || ctx >= map.width - 1 || cty >= map.height - 1) continue;
        const ct = map.tiles[cty * map.width + ctx];
        if (!this.world.isPointBlocked(cx, cy, ped.radius, ped.z) && ct !== TileType.BUILDING && ct !== TileType.WATER && ct !== TileType.RAIL) {
          chosenAngle = candAngle;
          break;
        }
      }
      ped.angle = chosenAngle ?? ped.angle + Math.PI;
    } else if (onWalkableTile && nextTile === TileType.ROAD) {
      // 歩道から車道へ踏み出す手前の処理
      const tl = findTrafficLightAt(map, nextX, nextY);
      if (tl) {
        if (getTrafficLightState(tl, this.world.elapsedSec, ped.angle) !== 'red') {
          ped.state = 'wait_crosswalk';
          ped.vx = 0;
          ped.vy = 0;
          return;
        }
      } else {
        // 信号機がない道路手前では、歩道が続く方向（±90度）があれば原則そちらへ曲がる
        const sideTurn = ((this.manager.peekSeq() + Math.floor(this.world.elapsedSec * 10)) % 2 === 0 ? 1 : -1) * (Math.PI / 2);
        const sideCandidates = [sideTurn, -sideTurn];
        for (const offset of sideCandidates) {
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
    }

    const walkGoalX = ped.x + Math.cos(ped.angle) * 3.0;
    const walkGoalY = ped.y + Math.sin(ped.angle) * 3.0;
    const moveAngle = this.steerPedAroundObstacles(ped, walkGoalX, walkGoalY, null, null);
    const dx = Math.cos(moveAngle) * PED_WALK_SPEED * dt;
    const dy = Math.sin(moveAngle) * PED_WALK_SPEED * dt;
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
}
