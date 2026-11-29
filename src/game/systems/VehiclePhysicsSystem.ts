import {
  CRIME_SCORE_WEIGHTS,
  ExplosionClass,
  VEHICLES,
  WANTED_LEVELS,
} from '../constants';
import { TileType } from '../../map/MapData';
import { InputAction, PlayerInputState } from '../../input/InputManager';
import { KillCause } from '../rules/GameRules';
import { ACTOR_COLLISION_RADIUS } from '../config/actorConfig';
import type { PlayerEntity, VehicleEntity, WorldState } from '../WorldState';

export const VEHICLE_WRECK_DURATION_SEC = 20.0;

export type VehicleDamageStage = 0 | 1 | 2 | 3 | 4 | 5;

export interface VehicleObbContact {
  hit: boolean;
  nx: number;
  ny: number;
  damageNx: number;
  damageNy: number;
  penetration: number;
  surfaceDist: number;
}

export interface VehicleObbObbCollision {
  hit: boolean;
  nx: number;
  ny: number;
  penetration: number;
  contactX: number;
  contactY: number;
}

/**
 * 車両の有向境界ボックス(OBB)と円(歩行者/プレイヤー)の接触・外向き法線・表面距離を算出する。
 */
export function computeVehicleObbContact(
  x: number,
  y: number,
  radius: number,
  v: Pick<VehicleEntity, 'x' | 'y' | 'angle' | 'category'>
): VehicleObbContact {
  const spec = VEHICLES[v.category];
  const halfL = spec.lengthMeters * 0.5;
  const halfW = spec.widthMeters * 0.5;
  const dx = x - v.x;
  const dy = y - v.y;
  const cosNeg = Math.cos(-v.angle);
  const sinNeg = Math.sin(-v.angle);
  const localX = dx * cosNeg - dy * sinNeg;
  const localY = dx * sinNeg + dy * cosNeg;

  const clampedX = Math.max(-halfL, Math.min(halfL, localX));
  const clampedY = Math.max(-halfW, Math.min(halfW, localY));
  const rx = localX - clampedX;
  const ry = localY - clampedY;
  const surfaceDist = Math.hypot(rx, ry);

  let lnx = 0;
  let lny = 0;
  let dmgLnx = 0;
  let dmgLny = 0;
  let penetration = 0;
  let hit = false;

  if (surfaceDist < radius) {
    hit = true;
    if (surfaceDist > 1e-5) {
      lnx = rx / surfaceDist;
      lny = ry / surfaceDist;
      dmgLnx = lnx;
      dmgLny = lny;
      penetration = radius - surfaceDist;
    } else {
      const penX = halfL - Math.abs(localX);
      const penY = halfW - Math.abs(localY);
      if (penX < penY) {
        lnx = localX >= 0 ? 1 : -1;
        lny = 0;
        penetration = penX + radius;
      } else {
        lnx = 0;
        lny = localY >= 0 ? 1 : -1;
        penetration = penY + radius;
      }
      const ex = localX / Math.max(0.1, halfL);
      const ey = localY / Math.max(0.1, halfW);
      const eLen = Math.hypot(ex, ey);
      if (eLen > 1e-5) {
        dmgLnx = ex / eLen;
        dmgLny = ey / eLen;
      } else {
        dmgLnx = lnx;
        dmgLny = lny;
      }
    }
  } else if (surfaceDist > 1e-5) {
    lnx = rx / surfaceDist;
    lny = ry / surfaceDist;
    dmgLnx = lnx;
    dmgLny = lny;
  }

  const cosA = Math.cos(v.angle);
  const sinA = Math.sin(v.angle);
  const nx = lnx * cosA - lny * sinA;
  const ny = lnx * sinA + lny * cosA;
  const damageNx = dmgLnx * cosA - dmgLny * sinA;
  const damageNy = dmgLnx * sinA + dmgLny * cosA;

  return { hit, nx, ny, damageNx, damageNy, penetration, surfaceDist };
}

/**
 * 2台の車両の有向境界ボックス(OBB)同士のSAT(分離軸定理)衝突判定を行い、
 * 最小貫通深度・衝突法線(a -> b)・近似接触点を返す。
 */
export function computeVehicleObbObbCollision(
  a: Pick<VehicleEntity, 'x' | 'y' | 'angle' | 'category'>,
  b: Pick<VehicleEntity, 'x' | 'y' | 'angle' | 'category'>,
  relVx = 0,
  relVy = 0
): VehicleObbObbCollision {
  const specA = VEHICLES[a.category];
  const specB = VEHICLES[b.category];
  const halfLA = specA.lengthMeters * 0.5;
  const halfWA = specA.widthMeters * 0.5;
  const halfLB = specB.lengthMeters * 0.5;
  const halfWB = specB.widthMeters * 0.5;

  const cosA = Math.cos(a.angle);
  const sinA = Math.sin(a.angle);
  const cosB = Math.cos(b.angle);
  const sinB = Math.sin(b.angle);

  const a0x = cosA;
  const a0y = sinA;
  const a1x = -sinA;
  const a1y = cosA;

  const b0x = cosB;
  const b0y = sinB;
  const b1x = -sinB;
  const b1y = cosB;

  const dx = b.x - a.x;
  const dy = b.y - a.y;

  const axes: Array<[number, number]> = [
    [a0x, a0y],
    [a1x, a1y],
    [b0x, b0y],
    [b1x, b1y],
  ];

  let minOverlap = Infinity;
  let bestNx = 1;
  let bestNy = 0;

  let minApproachOverlap = Infinity;
  let bestApproachNx = 1;
  let bestApproachNy = 0;
  const hasRelVel = Math.hypot(relVx, relVy) > 0.5;

  for (const [ux, uy] of axes) {
    const rA = Math.abs(ux * a0x + uy * a0y) * halfLA + Math.abs(ux * a1x + uy * a1y) * halfWA;
    const rB = Math.abs(ux * b0x + uy * b0y) * halfLB + Math.abs(ux * b1x + uy * b1y) * halfWB;
    const projDist = Math.abs(dx * ux + dy * uy);
    const overlap = rA + rB - projDist;
    if (overlap <= 0) {
      return { hit: false, nx: 0, ny: 0, penetration: 0, contactX: 0, contactY: 0 };
    }
    const sign = dx * ux + dy * uy >= 0 ? 1 : -1;
    const nxCand = ux * sign;
    const nyCand = uy * sign;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      bestNx = nxCand;
      bestNy = nyCand;
    }
    if (hasRelVel) {
      const approachOnAxis = relVx * nxCand + relVy * nyCand;
      if (approachOnAxis > 0.5 && overlap < minApproachOverlap) {
        minApproachOverlap = overlap;
        bestApproachNx = nxCand;
        bestApproachNy = nyCand;
      }
    }
  }

  // 深くめり込んでいる初期接触等でも、接近速度のある衝突面法線を優先する
  if (hasRelVel && Number.isFinite(minApproachOverlap) && minApproachOverlap <= minOverlap * 1.8) {
    minOverlap = minApproachOverlap;
    bestNx = bestApproachNx;
    bestNy = bestApproachNy;
  }

  // AのOBB上でBの中心に最も近い点と、BのOBB上でAの中心に最も近い点の中点を近似接触点とする
  const localBx = dx * a0x + dy * a0y;
  const localBy = dx * a1x + dy * a1y;
  const cAx = Math.max(-halfLA, Math.min(halfLA, localBx));
  const cAy = Math.max(-halfWA, Math.min(halfWA, localBy));
  const pAx = a.x + cAx * a0x + cAy * a1x;
  const pAy = a.y + cAx * a0y + cAy * a1y;

  const localAx = -dx * b0x - dy * b0y;
  const localAy = -dx * b1x - dy * b1y;
  const cBx = Math.max(-halfLB, Math.min(halfLB, localAx));
  const cBy = Math.max(-halfWB, Math.min(halfWB, localAy));
  const pBx = b.x + cBx * b0x + cBy * b1x;
  const pBy = b.y + cBx * b0y + cBy * b1y;

  return {
    hit: true,
    nx: bestNx,
    ny: bestNy,
    penetration: minOverlap,
    contactX: (pAx + pBx) * 0.5,
    contactY: (pAy + pBy) * 0.5,
  };
}

/**
 * 移動中の車両が歩行者/プレイヤーへ与える衝突ダメージを移動速度と衝突角度(法線内積)から算出する。
 * 静止中および進行していない方向(cosθ <= 0)への接触は 0 となる。
 */
export function computeVehiclePedestrianImpactDamage(
  v: Pick<VehicleEntity, 'vx' | 'vy' | 'category'>,
  nx: number,
  ny: number,
  isDownedOrStunned: boolean
): number {
  const speed = Math.hypot(v.vx, v.vy);
  if (speed <= 0.001) return 0;
  const impactSpeed = v.vx * nx + v.vy * ny;
  const minImpactSpeed = 2.5;
  if (impactSpeed <= minImpactSpeed) return 0;
  if (isDownedOrStunned) return 100;
  const spec = VEHICLES[v.category];
  const massFactor = Math.max(0.85, Math.min(1.4, Math.sqrt(spec.massRatio)));
  return (impactSpeed - minImpactSpeed) * 6.5 * massFactor;
}

/**
 * 仕様 3.1節: 車両ダメージの 5 段階遷移 (Stage 0〜5)
 */
export function getVehicleDamageStage(v: VehicleEntity): VehicleDamageStage {
  if (v.exploded) return 5;
  if (v.hp <= 0 || v.burnGraceTimer > 0) return 4;
  if (!Number.isFinite(v.maxHp) || v.maxHp <= 0) return 0;
  const ratio = v.hp / v.maxHp;
  if (ratio <= 0.2) return 3;
  if (ratio <= 0.45) return 2;
  if (ratio <= 0.75) return 1;
  return 0;
}

/**
 * 車両の運転物理・OBB衝突（車両同士/建物/歩行者）・乗降・列車運行・車両爆発を担当するシステム。
 */
export class VehiclePhysicsSystem {
  private vehicleDamageCooldowns = new Map<string, number>();

  constructor(private readonly world: WorldState) {}

  getVehicleTopAtPoint(x: number, y: number, radius = ACTOR_COLLISION_RADIUS): number | null {
    let maxTop: number | null = null;
    for (const v of this.world.vehicles.values()) {
      if (v.category === 'train') continue;
      if (computeVehicleObbContact(x, y, radius, v).hit) {
        const topZ = v.z + VEHICLES[v.category].heightMeters;
        if (maxTop === null || topZ > maxTop) {
          maxTop = topZ;
        }
      }
    }
    return maxTop;
  }

  /**
   * 徒歩プレイヤーやNPCが車両(停止中・黒焦げ残骸含む)をすり抜けないよう車体OBB外周へ押し出す。
   */
  resolveActorVehicleBlocking(actor: { x: number; y: number }, radius: number, actorZ = 0): void {
    for (const v of this.world.vehicles.values()) {
      if (v.category === 'train') continue;
      const carTopZ = v.z + VEHICLES[v.category].heightMeters;
      if (actorZ >= carTopZ - 0.1) continue;
      const contact = computeVehicleObbContact(actor.x, actor.y, radius, v);
      if (!contact.hit) continue;
      const candX = actor.x + contact.nx * contact.penetration;
      const candY = actor.y + contact.ny * contact.penetration;
      if (!this.world.isPointBlocked(candX, candY, radius)) {
        actor.x = candX;
        actor.y = candY;
      } else {
        if (!this.world.isPointBlocked(candX, actor.y, radius)) actor.x = candX;
        if (!this.world.isPointBlocked(actor.x, candY, radius)) actor.y = candY;
      }
    }
  }

  private hasNearbyPoliceWitness(x: number, y: number, excludeVehicleId: string, radius = 28): boolean {
    for (const ped of this.world.npcManager.pedestrians) {
      if (!ped.alive) continue;
      if (ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent' || ped.role === 'soldier') {
        if (Math.hypot(ped.x - x, ped.y - y) <= radius) {
          return true;
        }
      }
    }
    for (const v of this.world.vehicles.values()) {
      if (v.id === excludeVehicleId || v.exploded || v.category !== 'police') continue;
      const isNpcDriver = v.driverId !== null && !this.world.players.has(v.driverId);
      if (isNpcDriver && (v.isPoliceNpc || v.aiDriver?.role === 'police')) {
        if (Math.hypot(v.x - x, v.y - y) <= radius) {
          return true;
        }
      }
    }
    return false;
  }

  tryEnterNearestVehicle(p: PlayerEntity): void {
    let best: VehicleEntity | null = null;
    let bestDist = 3.5;
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || v.category === 'train') continue;
      const d = Math.hypot(v.x - p.x, v.y - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    if (best) {
      const wasNpcDriver = best.driverId !== null && !this.world.players.has(best.driverId);
      const wasCopOccupied =
        best.category === 'police' &&
        wasNpcDriver &&
        (best.isPoliceNpc || best.aiDriver?.role === 'police');
      if ((best.isNpc || wasNpcDriver) && best.driverId !== null) {
        this.world.npcManager.handleCarjack(best, p.id);
      } else if (best.driverId !== null && best.driverId !== p.id) {
        const prevDriver = this.world.players.get(best.driverId);
        if (prevDriver) {
          this.exitVehicle(prevDriver);
          prevDriver.stunTimer = Math.max(prevDriver.stunTimer, 2.0);
        }
      }
      best.isPoliceNpc = false;
      best.policeTargetId = null;
      best.driverId = p.id;
      best.doorTimer = 0.4;
      p.vehicleId = best.id;
      p.pendingExit = false;
      p.x = best.x;
      p.y = best.y;
      if (best.category === 'police' && p.wantedLevel < 1) {
        if (wasCopOccupied || this.hasNearbyPoliceWitness(p.x, p.y, best.id)) {
          this.world.addCrimeScore(p.id, WANTED_LEVELS[0].crimeScoreThreshold);
        }
      }
      this.world.rules.addActionPoints(p.id, 50);
      this.world.recentScorePopups.push({ x: best.x, y: best.y, z: best.z + 0.8, amount: 50, category: 'carjack' });
      this.world.recentHudNotices.push({
        playerId: p.id,
        kind: 'vehicle',
        text: VEHICLES[best.category].name.toUpperCase(),
      });
    }
  }

  placePlayerOutsideVehicle(p: PlayerEntity, v: VehicleEntity): void {
    const sideX = v.x + Math.cos(v.angle + Math.PI / 2) * 2.0;
    const sideY = v.y + Math.sin(v.angle + Math.PI / 2) * 2.0;
    if (!this.world.isPointBlocked(sideX, sideY, p.radius)) {
      p.x = sideX;
      p.y = sideY;
      return;
    }
    // 運転席側が塞がれていれば反対側ドアへ回り込む
    const altX = v.x + Math.cos(v.angle - Math.PI / 2) * 2.0;
    const altY = v.y + Math.sin(v.angle - Math.PI / 2) * 2.0;
    if (!this.world.isPointBlocked(altX, altY, p.radius)) {
      p.x = altX;
      p.y = altY;
    }
  }

  exitVehicle(p: PlayerEntity): void {
    const v = p.vehicleId ? this.world.vehicles.get(p.vehicleId) : null;
    if (v) {
      v.driverId = null;
      v.honking = false;
      v.doorTimer = 0.4;
      this.placePlayerOutsideVehicle(p, v);
      // カークラッシャー判定
      for (const cr of this.world.map.crushers) {
        if (Math.hypot(v.x - cr.x, v.y - cr.y) < 4.5 && !v.exploded) {
          v.exploded = true;
          v.wreckTimer = VEHICLE_WRECK_DURATION_SEC;
          v.hp = 0;
          const reward = Math.round(v.maxHp * 10);
          this.world.rules.addActionPoints(p.id, reward);
          break;
        }
      }
    }
    p.vehicleId = null;
    p.pendingExit = false;
  }

  forceExitVehicle(playerId: string, stunSec = 0): boolean {
    const p = this.world.players.get(playerId);
    if (!p || !p.alive || !p.vehicleId) return false;
    this.exitVehicle(p);
    if (stunSec > 0) {
      p.stunTimer = Math.max(p.stunTimer, stunSec);
    }
    return true;
  }

  driveVehicle(p: PlayerEntity, v: VehicleEntity, input: PlayerInputState, dt: number): void {
    if ((input.actions & InputAction.CAMERA_PAN) !== 0) {
      v.honking = false;
      return;
    }
    // 滞空時はアクセル・ブレーキ・ステアリング操作無効 (vehicle_physics_spec 3.4節)
    if (v.z > this.world.getGroundElevationAt(v.x, v.y) + 0.1) {
      v.throttleActive = false;
      v.braking = false;
      v.honking = false;
      return;
    }

    const spec = VEHICLES[v.category];
    const specialHeld = (input.actions & InputAction.SPECIAL) !== 0;

    if (specialHeld && spec.specialAction === 'water_cannon') {
      v.turretAngle += input.moveX * 2.5 * dt;
    }

    const throttle = -input.moveY;
    const steer = specialHeld && spec.specialAction === 'water_cannon' ? 0 : input.moveX;
    const handbrake = (input.actions & InputAction.JUMP_HANDBRAKE) !== 0;

    const fwdX = Math.cos(v.angle);
    const fwdY = Math.sin(v.angle);
    const forwardSpeed = v.vx * fwdX + v.vy * fwdY;

    const stage = getVehicleDamageStage(v);
    const speedMult = stage >= 3 ? 0.78 : stage === 2 ? 0.9 : 1.0;
    const maxSpd = spec.maxSpeed * speedMult;
    const curSpd = Math.hypot(v.vx, v.vy);
    const ratio = curSpd / Math.max(1, maxSpd);
    v.gear = ratio < 0.35 ? 1 : ratio < 0.7 ? 2 : 3;
    const gearMult = v.gear === 1 ? 1.35 : v.gear === 2 ? 1.0 : 0.82;

    v.throttleActive = throttle > 0.05;
    v.handbraking = handbrake;
    v.braking = (forwardSpeed > 0.5 && throttle < -0.05) || handbrake;

    if (!handbrake && Math.abs(throttle) > 0.05) {
      const accelPower =
        throttle < 0 && forwardSpeed > 0.5
          ? spec.accel * (0.45 + spec.brakeFriction * 0.25)
          : spec.accel * gearMult;
      v.vx += fwdX * throttle * accelPower * dt;
      v.vy += fwdY * throttle * accelPower * dt;
    } else if (handbrake) {
      // ハンドブレーキ時は軽微な縦減速のみ与え、横滑りを維持する
      v.vx *= Math.max(0, 1 - 1.1 * dt);
      v.vy *= Math.max(0, 1 - 1.1 * dt);
    }

    const speedFactor = Math.min(1, Math.hypot(v.vx, v.vy) / 6);
    const dirSign = forwardSpeed >= -0.5 ? 1 : -1;
    const turnMult = handbrake ? 1.0 + spec.handbrakeSlide * 0.8 : 1.0;
    v.angle += steer * spec.turnRate * turnMult * speedFactor * dirSign * dt;

    const clampedSpd = Math.hypot(v.vx, v.vy);
    if (clampedSpd > maxSpd) {
      v.vx = (v.vx / clampedSpd) * maxSpd;
      v.vy = (v.vy / clampedSpd) * maxSpd;
    }

    if (specialHeld && !p.lastSpecialPressed && (spec.specialAction === 'siren' || spec.specialAction === 'siren_heal')) {
      v.sirenActive = !v.sirenActive;
    }
    if (spec.specialAction === 'siren' || spec.specialAction === 'siren_heal' || spec.specialAction === 'water_cannon') {
      v.honking = false;
    } else {
      v.honking = specialHeld;
    }
    p.lastSpecialPressed = specialHeld;

    if ((input.actions & InputAction.FIRE) !== 0 && spec.specialAction === 'water_cannon') {
      this.world.combat.fireWaterCannon(v, dt);
    }

    if (v.vehicleFireCooldown > 0) {
      v.vehicleFireCooldown = Math.max(0, v.vehicleFireCooldown - dt);
    }
    if ((input.actions & InputAction.FIRE) !== 0 && v.vehicleWeapon && v.vehicleWeaponAmmo > 0 && v.vehicleFireCooldown <= 0) {
      v.vehicleWeaponAmmo -= 1;
      if (v.vehicleWeapon === 'car_bomb') {
        v.bombTimer = 5.0;
        v.vehicleFireCooldown = 1.0;
      } else if (v.vehicleWeapon === 'machine_gun') {
        v.vehicleFireCooldown = 0.1;
        this.world.projectiles.push({
          id: this.world.allocateEntityId('prj'),
          ownerId: p.id,
          weaponId: 'smg',
          x: v.x + Math.cos(v.angle) * 2.4,
          y: v.y + Math.sin(v.angle) * 2.4,
          vx: Math.cos(v.angle) * 48,
          vy: Math.sin(v.angle) * 48,
          ttl: 0.6,
          damage: 18,
          explosionRadius: 0,
        });
      } else if (v.vehicleWeapon === 'oil_slick') {
        v.vehicleFireCooldown = 0.5;
        this.world.hazards.push({
          id: this.world.allocateEntityId('haz'),
          kind: 'oil',
          ownerId: p.id,
          x: v.x - Math.cos(v.angle) * 2.6,
          y: v.y - Math.sin(v.angle) * 2.6,
          armTimer: 0.3,
          ttl: 20,
        });
      } else if (v.vehicleWeapon === 'mine') {
        v.vehicleFireCooldown = 0.6;
        this.world.hazards.push({
          id: this.world.allocateEntityId('haz'),
          kind: 'mine',
          ownerId: p.id,
          x: v.x - Math.cos(v.angle) * 2.6,
          y: v.y - Math.sin(v.angle) * 2.6,
          armTimer: 1.0,
          ttl: 40,
        });
      }
      if (v.vehicleWeaponAmmo <= 0) {
        v.vehicleWeapon = null;
      }
    }

    if (spec.specialAction === 'water_cannon' && (input.actions & InputAction.FIRE) !== 0) {
      for (const other of this.world.players.values()) {
        if (other.id === p.id || !other.alive || other.vehicleId) continue;
        const dx = other.x - v.x;
        const dy = other.y - v.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 10 && dist > 0.1) {
          other.x += (dx / dist) * 12 * dt;
          other.y += (dy / dist) * 12 * dt;
        }
      }
    }
  }

  updateVehicle(v: VehicleEntity, dt: number): void {
    if (v.exploded) {
      v.wreckTimer -= dt;
      v.honking = false;
      v.sirenActive = false;
      v.throttleActive = false;
      v.braking = false;
      v.handbraking = false;
      v.skidding = false;
      v.isSmoking = false;
      v.isBurning = false;
      v.onFire = false;
    } else if (!v.driverId && !v.isNpc) {
      v.honking = false;
    }
    const spec = VEHICLES[v.category];

    // ドア開閉・被弾フラッシュタイマー減算
    if (v.doorTimer > 0) {
      v.doorTimer = Math.max(0, v.doorTimer - dt);
    }
    if (v.hitFlashTimer > 0) {
      v.hitFlashTimer = Math.max(0, v.hitFlashTimer - dt);
    }
    if (v.collisionRecoilTimer && v.collisionRecoilTimer > 0) {
      v.collisionRecoilTimer = Math.max(0, v.collisionRecoilTimer - dt);
    }

    // 滞空重力落下 & 地形高度追従
    const vehGroundZ = this.world.getGroundElevationAt(v.x, v.y);
    if (v.z > vehGroundZ || v.vz !== 0) {
      v.z += v.vz * dt;
      v.vz -= 18.0 * dt;
      if (v.z <= vehGroundZ) {
        v.z = vehGroundZ;
        v.vz = 0;
      }
    } else {
      v.z = vehGroundZ;
    }

    if (!v.exploded) {
      // 連鎖爆破カウントダウン（120〜350ms の時間差）
      if (v.chainExplosionTimer > 0) {
        v.chainExplosionTimer -= dt;
        if (v.chainExplosionTimer <= 0) {
          v.chainExplosionTimer = 0;
          this.explodeVehicle(v);
          return;
        }
      }

      // 時限爆弾カウントダウン
      if (v.bombTimer > 0) {
        v.bombTimer -= dt;
        if (v.bombTimer <= 0) {
          this.explodeVehicle(v, 'EXPLODE_LARGE');
          return;
        }
      }
    }

    const fwdX = Math.cos(v.angle);
    const fwdY = Math.sin(v.angle);
    const rightX = -fwdY;
    const rightY = fwdX;
    const fwdVel = v.vx * fwdX + v.vy * fwdY;
    const latVel = v.vx * rightX + v.vy * rightY;
    const grip = v.handbraking
      ? Math.max(0.45, (1.0 - spec.handbrakeSlide) * 2.2)
      : Math.max(1.8, spec.rearEndStability * 2.0);
    const dampedLat = latVel * Math.max(0, 1 - grip * dt);
    // 黒焦げ状態はアクセルを離した運転状態 (0.55) と同じ減衰で惰性走行する
    const fwdDrag = v.driverId || v.exploded ? 0.55 : 2.5;
    const dampedFwd = fwdVel * Math.max(0, 1 - fwdDrag * dt);

    v.vx = fwdX * dampedFwd + rightX * dampedLat;
    v.vy = fwdY * dampedFwd + rightY * dampedLat;
    const curSpeed = Math.hypot(v.vx, v.vy);
    const wheelSpin = !v.exploded && v.throttleActive && curSpeed < 6.0 && spec.skidThreshold < 0.7;
    v.skidding =
      !v.exploded &&
      v.z <= vehGroundZ + 0.1 &&
      (Math.abs(latVel) > spec.skidThreshold * 4.5 ||
        (v.handbraking && curSpeed > 4.0) ||
        (v.braking && curSpeed > 6.0) ||
        wheelSpin);
    if (!v.driverId || v.exploded) {
      v.handbraking = false;
      v.braking = false;
    }

    const moveDist = Math.hypot(v.vx * dt, v.vy * dt);
    const subSteps = Math.min(8, Math.max(1, Math.ceil(moveDist / 0.5)));
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      v.x += v.vx * subDt;
      v.y += v.vy * subDt;
      if (v.vz === 0) {
        const subGroundZ = this.world.getGroundElevationAt(v.x, v.y);
        if (v.z <= subGroundZ + 0.05) {
          v.z = subGroundZ;
        }
      }
      this.resolveVehicleBuildingCollisions(v);
    }

    const tile = this.world.getTileAtWorld(v.x, v.y);
    if (tile === TileType.PARK) {
      v.tireCoat = 1;
    } else if (tile === TileType.WATER) {
      v.tireCoat = 3;
    } else if (v.tireCoat !== 2) {
      v.tireCoat = 0;
    }

    const speed = Math.hypot(v.vx, v.vy);
    const carTopZ = v.z + spec.heightMeters;
    let rammed = false;
    for (const target of this.world.players.values()) {
      if (!target.alive || target.vehicleId || target.id === v.driverId) continue;
      if (target.z >= carTopZ - 0.1) continue;
      const contact = computeVehicleObbContact(target.x, target.y, target.radius, v);
      if (!contact.hit) continue;

      // 車両(停止中含む)をすり抜けないよう外周へ押し出す
      const pushX = target.x + contact.nx * contact.penetration;
      const pushY = target.y + contact.ny * contact.penetration;
      if (!this.world.isPointBlocked(pushX, pushY, target.radius)) {
        target.x = pushX;
        actorSetPos(target, pushX, pushY);
      }

      if (speed > 2.5 && (target.vehicleRamCooldown ?? 0) <= 0) {
        const dmg = computeVehiclePedestrianImpactDamage(v, contact.damageNx, contact.damageNy, target.stunTimer > 0);
        if (dmg > 0) {
          this.world.damagePlayer(target.id, dmg, v.driverId, KillCause.VEHICLE_RAM, 'vehicle_ram');
          this.world.recentVehicleRunOvers.push({ x: target.x, y: target.y, speed });
          target.vehicleRamCooldown = 0.45;
          const kbX = target.x + contact.nx * 0.6;
          const kbY = target.y + contact.ny * 0.6;
          if (!this.world.isPointBlocked(kbX, kbY, target.radius)) {
            target.x = kbX;
            target.y = kbY;
          }
          v.tireCoat = 2;
          rammed = true;
        }
      }
    }
    if (!rammed && v.tireCoat === 2 && speed > 0.5) {
      // 血痕は付着トリガー後、通常路面では SkidMarkSystem 側で距離減衰するため次ステップでクリア
      v.tireCoat = 0;
    }

    if (!v.exploded) {
      v.isSmoking = v.hp <= v.maxHp * 0.45;
      v.isBurning = v.hp <= v.maxHp * 0.2 || v.onFire;

      if (v.hp > 0 && v.isBurning) {
        v.hp -= 5 * dt;
      }
      if (v.hp <= 0 && v.chainExplosionTimer <= 0 && v.bombTimer <= 0) {
        // 仕様 3.1節 Stage 4: 炎上臨界 (2.5〜4.0秒の爆破猶予フェーズ)
        if (v.burnGraceTimer <= 0) {
          v.burnGraceTimer = 3.0;
          v.onFire = true;
          v.isBurning = true;
        } else {
          v.burnGraceTimer -= dt;
          if (v.burnGraceTimer <= 0) {
            this.explodeVehicle(v);
          }
        }
      }
    }
  }

  applyVehicleQuadrantDamage(v: VehicleEntity, hitX: number, hitY: number): void {
    const dx = hitX - v.x;
    const dy = hitY - v.y;
    const cos = Math.cos(v.angle);
    const sin = Math.sin(v.angle);
    const localFwd = dx * cos + dy * sin;
    const localRight = -dx * sin + dy * cos;
    let bit = 0;
    if (localFwd >= 0) {
      bit = localRight < 0 ? 1 : 2; // bit0: 前左, bit1: 前右
    } else {
      bit = localRight < 0 ? 4 : 8; // bit2: 後左, bit3: 後右
    }
    v.damageMask |= bit;
    v.hitFlashTimer = 0.05;
  }

  /**
   * 車両の有向境界ボックス(OBB)と建物タイル(AABB)の衝突をSAT(分離軸定理)で解決し、
   * 建物内へのめり込み・スタックを防ぎつつ壁面擦過スライドと反発・火花・ダメージを適用する。
   */
  resolveVehicleBuildingCollisions(v: VehicleEntity, emitEffects = true): void {
    const spec = VEHICLES[v.category];
    const halfL = spec.lengthMeters * 0.5;
    const halfW = spec.widthMeters * 0.5;
    const ts = this.world.map.tileSize;
    const halfTile = ts * 0.5;
    const fx = Math.cos(v.angle);
    const fy = Math.sin(v.angle);
    const rx = -fy;
    const ry = fx;
    const boundHalfX = Math.abs(fx) * halfL + Math.abs(rx) * halfW;
    const boundHalfY = Math.abs(fy) * halfL + Math.abs(ry) * halfW;

    const axes: ReadonlyArray<readonly [number, number]> = [
      [1, 0],
      [0, 1],
      [fx, fy],
      [rx, ry],
    ];

    let maxImpactThisStep = 0;
    let bestHitX = v.x;
    let bestHitY = v.y;
    let bestHitNx = 0;
    let bestHitNy = 0;

    for (let iter = 0; iter < 4; iter++) {
      const minTx = Math.floor((v.x - boundHalfX) / ts);
      const maxTx = Math.floor((v.x + boundHalfX) / ts);
      const minTy = Math.floor((v.y - boundHalfY) / ts);
      const maxTy = Math.floor((v.y + boundHalfY) / ts);

      let deepestOverlap = 0;
      let resolveNx = 0;
      let resolveNy = 0;

      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          if (!this.world.mapQuery.isTileBlockedForZ(tx, ty, v.z, v.x, v.y, Math.max(boundHalfX, boundHalfY))) continue;

          const tileCx = (tx + 0.5) * ts;
          const tileCy = (ty + 0.5) * ts;
          const dx = v.x - tileCx;
          const dy = v.y - tileCy;

          let separated = false;
          let minExteriorOverlap = Infinity;
          let extNx = 0;
          let extNy = 0;

          for (let a = 0; a < axes.length; a++) {
            const ax = axes[a][0];
            const ay = axes[a][1];
            const distProj = dx * ax + dy * ay;
            const projCar =
              Math.abs(fx * ax + fy * ay) * halfL + Math.abs(rx * ax + ry * ay) * halfW;
            const projTile = (Math.abs(ax) + Math.abs(ay)) * halfTile;
            const overlap = projCar + projTile - Math.abs(distProj);
            if (overlap <= 0) {
              separated = true;
              break;
            }

            const sign = distProj >= 0 ? 1 : -1;
            const nx = ax * sign;
            const ny = ay * sign;

            // 隣接する建物タイルへ向かう内部エッジ法線を除外し、壁沿い擦過での引っかかりを防ぐ
            let isInternalEdge = false;
            if (a === 0) {
              isInternalEdge = this.world.mapQuery.isBuildingTile(tx + (nx > 0 ? 1 : -1), ty);
            } else if (a === 1) {
              isInternalEdge = this.world.mapQuery.isBuildingTile(tx, ty + (ny > 0 ? 1 : -1));
            } else {
              if (Math.abs(nx) > 0.25 && this.world.mapQuery.isBuildingTile(tx + Math.sign(nx), ty)) {
                isInternalEdge = true;
              }
              if (Math.abs(ny) > 0.25 && this.world.mapQuery.isBuildingTile(tx, ty + Math.sign(ny))) {
                isInternalEdge = true;
              }
            }

            if (!isInternalEdge && overlap < minExteriorOverlap) {
              minExteriorOverlap = overlap;
              extNx = nx;
              extNy = ny;
            }
          }

          if (separated || minExteriorOverlap === Infinity) continue;

          if (minExteriorOverlap > deepestOverlap) {
            deepestOverlap = minExteriorOverlap;
            resolveNx = extNx;
            resolveNy = extNy;
          }
        }
      }

      if (deepestOverlap <= 1e-4) break;

      v.x += resolveNx * (deepestOverlap + 1e-3);
      v.y += resolveNy * (deepestOverlap + 1e-3);

      const vn = v.vx * resolveNx + v.vy * resolveNy;
      if (vn < 0) {
        const impact = -vn;
        if (impact > maxImpactThisStep) {
          maxImpactThisStep = impact;
          bestHitNx = resolveNx;
          bestHitNy = resolveNy;
          const contactOffset =
            Math.abs(fx * resolveNx + fy * resolveNy) * halfL +
            Math.abs(rx * resolveNx + ry * resolveNy) * halfW;
          bestHitX = v.x - resolveNx * contactOffset;
          bestHitY = v.y - resolveNy * contactOffset;
        }
        v.vx -= 1.3 * vn * resolveNx;
        v.vy -= 1.3 * vn * resolveNy;
      }
    }

    if (emitEffects && maxImpactThisStep > 3.0) {
      this.world.recentSparks.push({
        x: bestHitX,
        y: bestHitY,
        vx: bestHitNx * maxImpactThisStep * 0.35 + v.vx * 0.5,
        vy: bestHitNy * maxImpactThisStep * 0.35 + v.vy * 0.5,
        paintHex: spec.colorHex,
        kind: 'scrape_spark',
      });
      this.applyVehicleQuadrantDamage(v, bestHitX, bestHitY);
      if (maxImpactThisStep > 12) {
        v.hp -= maxImpactThisStep * 0.8 * spec.antiStrength;
      }
    }
  }

  resolveVehicleCollisions(): void {
    const dtApprox = 1 / 60;
    for (const [key, cd] of this.vehicleDamageCooldowns.entries()) {
      if (cd <= dtApprox) this.vehicleDamageCooldowns.delete(key);
      else this.vehicleDamageCooldowns.set(key, cd - dtApprox);
    }

    const list = Array.from(this.world.vehicles.values()).filter((v) => v.category !== 'train');
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        // 広域カリング（2車の最大半対角線長より遠ければスキップ）
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (Math.hypot(dx, dy) > 9.0) continue;

        const col = computeVehicleObbObbCollision(a, b, a.vx - b.vx, a.vy - b.vy);
        if (!col.hit || col.penetration <= 0.0005) continue;

        const { nx, ny, penetration, contactX, contactY } = col;
        const relVx = a.vx - b.vx;
        const relVy = a.vy - b.vy;
        // 接近速度（離脱方向は <= 0 となりダメージなし）
        const approachSpeed = relVx * nx + relVy * ny;

        const specA = VEHICLES[a.category];
        const specB = VEHICLES[b.category];
        const totalMass = specA.massRatio + specB.massRatio;
        const ratioA = specB.massRatio / totalMass;
        const ratioB = specA.massRatio / totalMass;

        // 質量比に応じてOBB法線方向へ押し出し分離する
        a.x -= nx * penetration * ratioA;
        a.y -= ny * penetration * ratioA;
        b.x += nx * penetration * ratioB;
        b.y += ny * penetration * ratioB;
        this.resolveVehicleBuildingCollisions(a, false);
        this.resolveVehicleBuildingCollisions(b, false);

        if (approachSpeed > 0.05) {
          const restitution = 0.25;
          const impulse = approachSpeed * (1 + restitution);
          a.vx -= nx * impulse * ratioA;
          a.vy -= ny * impulse * ratioA;
          b.vx += nx * impulse * ratioB;
          b.vy += ny * impulse * ratioB;

          // 衝突角度・接触点オフセットに応じた車体回転反作用（トルク）
          if (approachSpeed > 2.0) {
            const rAx = contactX - a.x;
            const rAy = contactY - a.y;
            const rBx = contactX - b.x;
            const rBy = contactY - b.y;
            const torqueA = rAx * (-ny) - rAy * (-nx);
            const torqueB = rBx * ny - rBy * nx;
            const rotScale = 0.008;
            a.angle += Math.max(-0.08, Math.min(0.08, torqueA * impulse * ratioA * rotScale));
            b.angle += Math.max(-0.08, Math.min(0.08, torqueB * impulse * ratioB * rotScale));
          }

          if (approachSpeed > 0.8) {
            if (!a.exploded && a.isNpc) {
              a.collisionRecoilTimer = Math.max(a.collisionRecoilTimer ?? 0, 0.16);
            }
            if (!b.exploded && b.isNpc) {
              b.collisionRecoilTimer = Math.max(b.collisionRecoilTimer ?? 0, 0.16);
            }
          }
        }

        if (approachSpeed > 3) {
          if (!a.exploded && a.isNpc) a.aiControlMode = 'physics';
          if (!b.exploded && b.isNpc) b.aiControlMode = 'physics';

          // 衝突角度（進行方向と衝突法線の整合度）と戦車の特殊耐性を反映
          const spdA = Math.hypot(a.vx, a.vy);
          const spdB = Math.hypot(b.vx, b.vy);
          const alignA = spdA > 0.1 ? Math.max(0.25, (a.vx * nx + a.vy * ny) / spdA) : 1.0;
          const alignB = spdB > 0.1 ? Math.max(0.25, (-b.vx * nx - b.vy * ny) / spdB) : 1.0;

          if (!a.exploded && !b.exploded) {
            const pairKey = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
            if (!this.vehicleDamageCooldowns.has(pairKey)) {
              this.vehicleDamageCooldowns.set(pairKey, 0.25);
              if (a.category === 'tank' && b.category !== 'tank') {
                b.hp = 0;
              } else if (b.category === 'tank' && a.category !== 'tank') {
                a.hp = 0;
              } else {
                if (a.category !== 'tank') a.hp -= approachSpeed * 0.9 * alignA * ratioA * specA.antiStrength;
                if (b.category !== 'tank') b.hp -= approachSpeed * 0.9 * alignB * ratioB * specB.antiStrength;
              }
            }
          }
          this.world.recentCollisions.push({ x: contactX, y: contactY, speed: approachSpeed });
        }
      }
    }
  }

  explodeVehicle(
    v: VehicleEntity,
    explosionClass: ExplosionClass = 'EXPLODE_NORMAL',
    attackerId: string | null = null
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
    if (driverId) {
      const driver = this.world.players.get(driverId);
      if (driver && driver.alive) {
        driver.invulnTimer = 0;
        driver.armor = 0;
        driver.isCharred = true;
        const killAttacker = culpritId ?? driverId;
        const killCause = culpritId && culpritId !== driverId ? KillCause.WEAPON : KillCause.SUICIDE_OR_COP;
        this.world.damagePlayer(driver.id, 999, killAttacker, killCause, 'vehicle_explosion');
      }
    }
    this.world.npcManager.handleVehicleExploded(v);
    if (culpritId && culpritId !== driverId && this.world.rules.config.copsEnabled) {
      let score: number = CRIME_SCORE_WEIGHTS.civilianVehicleExplode;
      if (v.category === 'police') score = CRIME_SCORE_WEIGHTS.policeCarExplode;
      else if (v.category === 'swat') score = CRIME_SCORE_WEIGHTS.swatVehicleExplode;
      else if (v.category === 'agent_car') score = CRIME_SCORE_WEIGHTS.agentVehicleExplode;
      else if (
        v.category === 'tank' ||
        v.category === 'apc' ||
        v.category === 'land_roamer' ||
        v.category === 'armed_land_roamer'
      ) {
        score = CRIME_SCORE_WEIGHTS.militaryVehicleExplode;
      }
      this.world.addCrimeScore(culpritId, score);
    }
    const resolvedClass: ExplosionClass =
      v.category === 'tank' || v.category === 'truck' ? 'EXPLODE_LARGE' : explosionClass;
    this.world.triggerExplosionEvent(
      v.x,
      v.y,
      resolvedClass,
      120,
      culpritId ?? driverId,
      explosionClass === 'EXPLODE_LARGE' ? KillCause.CAR_BOMB : KillCause.WEAPON,
      v.z,
      undefined,
      explosionClass === 'EXPLODE_LARGE' ? 'car_bomb' : 'vehicle_explosion'
    );
  }

  updateTrain(dt: number): void {
    const train = this.world.train;
    if (!train.active || this.world.map.trainLoopWaypoints.length < 2) return;
    const maxSpeed = VEHICLES.train.maxSpeed;
    if (train.speed === undefined) train.speed = maxSpeed;
    if (!train.stationPhase) train.stationPhase = 'cruise';
    if (train.stationTimer === undefined) train.stationTimer = 0;

    const inRect = (r: { x: number; y: number; w: number; h: number }) =>
      train.x >= r.x && train.x <= r.x + r.w && train.y >= r.y && train.y <= r.y + r.h;

    // 駅4段階ゾーン (Entry -> Stop -> Platform -> Exit) の処理
    for (const st of this.world.map.trainStations) {
      if (inRect(st.stop) && train.stationPhase === 'entry') {
        train.stationPhase = 'platform';
        train.stationTimer = 2.0;
        train.speed = 0;
        train.currentStationId = st.id;
      } else if (inRect(st.entry) && train.stationPhase === 'cruise') {
        train.stationPhase = 'entry';
        train.currentStationId = st.id;
      } else if (inRect(st.exit) && (train.stationPhase === 'exit' || train.stationPhase === 'entry')) {
        train.stationPhase = 'cruise';
        train.currentStationId = null;
      }
    }

    if (train.stationPhase === 'platform') {
      train.stationTimer -= dt;
      train.speed = 0;
      if (train.stationTimer <= 0) {
        train.stationPhase = 'exit';
      }
      return;
    }

    if (train.stationPhase === 'entry') {
      train.speed = Math.max(4, train.speed - 14 * dt);
    } else {
      train.speed = Math.min(maxSpeed, train.speed + 12 * dt);
    }

    const wp = this.world.map.trainLoopWaypoints[train.waypointIndex];
    const dx = wp.x - train.x;
    const dy = wp.y - train.y;
    const dist = Math.hypot(dx, dy);
    const speed = train.speed;
    if (dist < speed * dt) {
      train.x = wp.x;
      train.y = wp.y;
      train.waypointIndex = (train.waypointIndex + 1) % this.world.map.trainLoopWaypoints.length;
    } else {
      train.angle = Math.atan2(dy, dx);
      train.x += (dx / dist) * speed * dt;
      train.y += (dy / dist) * speed * dt;
    }
  }
}

function actorSetPos(target: PlayerEntity, x: number, y: number): void {
  target.x = x;
  target.y = y;
}
