import {
  EXPLOSION_SPECS,
  ExplosionClass,
  PLAYER_CONFIG,
  VEHICLES,
  WANTED_LEVELS,
  WEAPONS,
  WeaponId,
} from '../constants';
import { KillCause } from '../rules/GameRules';
import { formatKillMessage } from '../rules/KillMessageFormatter';
import { CharacterActor, PlayerActor } from '../CharacterActor';
import type { NpcPedestrian } from '../npc/NpcTypes';
import type {
  ExplosionEvent,
  FireZone,
  PlayerEntity,
  VehicleEntity,
  WorldState,
} from '../WorldState';
import { computeVehicleObbContact } from './VehiclePhysicsSystem';

export const PLAYER_CORPSE_DURATION_SEC = 20.0;

/**
 * 銃器・近接・特殊武器・投擲・弾丸・火災・爆発・ダメージ/キル・ピックアップ・ガードを担当する戦闘システム。
 */
export class CombatSystem {
  constructor(private readonly world: WorldState) {}

  private isActorJumping(x: number, y: number, z: number, vz: number): boolean {
    const groundZ = this.world.getGroundElevationAt(x, y);
    return z > groundZ + 0.05 || vz > 0;
  }

  findAutoAimAngle(shooter: PlayerEntity, range: number): number {
    let bestAngle = shooter.angle;
    let bestDiff = 0.35; // 約20度以内
    for (const other of this.world.players.values()) {
      if (other.id === shooter.id || !other.alive) continue;
      const dx = other.x - shooter.x;
      const dy = other.y - shooter.y;
      const dist = Math.hypot(dx, dy);
      if (dist > range || dist < 0.1) continue;
      const targetAngle = Math.atan2(dy, dx);
      const diff = Math.abs(Math.atan2(Math.sin(targetAngle - shooter.angle), Math.cos(targetAngle - shooter.angle)));
      if (diff < bestDiff) {
        bestDiff = diff;
        bestAngle = targetAngle;
      }
    }
    return bestAngle;
  }

  fireWeapon(p: PlayerEntity, chargeSec: number): void {
    const slot = p.weapons[p.activeWeaponIndex] ?? p.weapons[0];
    const spec = WEAPONS[slot.id];
    p.fireCooldown = p.fastReloadTimer > 0 ? spec.fireIntervalSec * 0.5 : spec.fireIntervalSec;
    p.invulnTimer = 0;

    if (slot.id === 'fist') {
      this.world.recentShots.push({
        playerId: p.id,
        weaponId: 'fist',
        x: p.x,
        y: p.y,
        isSilenced: true,
      });
      // 素手パンチは殺傷せず 3秒間ノックダウン（乗車中・無敵中・スタン中・耐性中は無効）
      for (const other of this.world.players.values()) {
        if (other.id === p.id || !other.alive || other.vehicleId !== null) continue;
        if (other.invulnTimer > 0 || other.stunTimer > 0 || other.stunCooldown > 0) continue;
        const d = Math.hypot(other.x - p.x, other.y - p.y);
        if (d <= spec.rangeMeters) {
          other.stunTimer = 3.0;
          const invD = d > 1e-4 ? 1 / d : 1;
          this.recordMeleeHit(
            p.id,
            other.x,
            other.y,
            d > 1e-4 ? (other.x - p.x) * invD : Math.cos(p.angle),
            d > 1e-4 ? (other.y - p.y) * invD : Math.sin(p.angle),
            false,
            false,
            false
          );
        }
      }
      for (const ped of this.world.npcManager.pedestrians) {
        if (!ped.alive || ped.downed) continue;
        const d = Math.hypot(ped.x - p.x, ped.y - p.y);
        if (d <= spec.rangeMeters) {
          this.world.npcManager.damagePedestrian(ped, spec.damage, p.id);
          const invD = d > 1e-4 ? 1 / d : 1;
          this.recordMeleeHit(
            p.id,
            ped.x,
            ped.y,
            d > 1e-4 ? (ped.x - p.x) * invD : Math.cos(p.angle),
            d > 1e-4 ? (ped.y - p.y) * invD : Math.sin(p.angle),
            true,
            !ped.alive,
            Boolean(ped.isCharred)
          );
        }
      }
      return;
    }

    if (slot.ammo <= 0) {
      p.activeWeaponIndex = 0;
      return;
    }

    const baseAngle = this.findAutoAimAngle(p, spec.rangeMeters);
    this.world.recentShots.push({
      playerId: p.id,
      weaponId: spec.id,
      x: p.x,
      y: p.y,
      isSilenced: Boolean(spec.isSilenced),
    });

    if (spec.id === 'electro_gun') {
      // 継続照射武器: 毎フレーム照射し、弾薬は秒間10発ペースで消費
      if (Number.isFinite(slot.ammo)) {
        slot.ammo = Math.max(0, slot.ammo - 10 * (1 / 60));
        if (slot.ammo <= 0) {
          p.weapons.splice(p.activeWeaponIndex, 1);
          p.activeWeaponIndex = 0;
        }
      }
      p.fireCooldown = 0;
      this.fireElectroGun(p, baseAngle, spec.rangeMeters);
      return;
    }

    if (Number.isFinite(slot.ammo)) {
      slot.ammo -= 1;
      if (slot.ammo <= 0) {
        p.weapons.splice(p.activeWeaponIndex, 1);
        p.activeWeaponIndex = 0;
      }
    }

    if (spec.isThrowable) {
      const throwSpeed = 8 + chargeSec * 12;
      const vx = Math.cos(baseAngle) * throwSpeed + p.vx * 0.65;
      const vy = Math.sin(baseAngle) * throwSpeed + p.vy * 0.65;
      this.world.projectiles.push({
        id: this.world.allocateEntityId('prj'),
        ownerId: p.id,
        weaponId: spec.id,
        x: p.x + Math.cos(baseAngle) * 0.6,
        y: p.y + Math.sin(baseAngle) * 0.6,
        z: 0.6,
        vx,
        vy,
        vz: 4.2 + chargeSec * 3.0,
        ttl: spec.id === 'grenade' ? 2.2 : 3.0,
        damage: p.doubleDamageTimer > 0 ? spec.damage * 2 : spec.damage,
        explosionRadius: spec.explosionRadius,
        isThrowable: true,
        fuseTimer: spec.id === 'grenade' ? 2.2 : undefined,
      });
    } else {
      const speed = spec.id === 'rocket' ? 28 : spec.id === 'flamethrower' ? 16 : 45;
      for (let i = 0; i < spec.pellets; i++) {
        const spread = spec.pellets > 1 ? (i - (spec.pellets - 1) / 2) * 0.1 : 0;
        const a = baseAngle + spread;
        this.world.projectiles.push({
          id: this.world.allocateEntityId('prj'),
          ownerId: p.id,
          weaponId: spec.id,
          x: p.x + Math.cos(a) * 0.8,
          y: p.y + Math.sin(a) * 0.8,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          ttl: spec.rangeMeters / speed,
          damage: p.doubleDamageTimer > 0 ? spec.damage * 2 : spec.damage,
          explosionRadius: spec.explosionRadius,
        });
      }
    }

    if (this.world.rules.config.copsEnabled && !spec.isSilenced) {
      this.addCrimeScore(p.id, 15);
    }
  }

  fireElectroGun(shooter: PlayerEntity, aimAngle: number, range: number): void {
    const dt = 1 / 60; // 1ティック分の照射時間
    const maxAngle = Math.PI / 4; // ±45度コーン
    let connected = 0;
    const maxTargets = 4;

    for (const ped of this.world.npcManager.pedestrians) {
      if (!ped.alive || connected >= maxTargets) continue;
      const dx = ped.x - shooter.x;
      const dy = ped.y - shooter.y;
      const d = Math.hypot(dx, dy);
      if (d > range) continue;
      const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aimAngle), Math.cos(Math.atan2(dy, dx) - aimAngle)));
      if (diff <= maxAngle) {
        connected++;
        ped.isShockedThisTick = true;
        ped.shockProgress = (ped.shockProgress ?? 0) + dt;
        ped.vx *= 0.2;
        ped.vy *= 0.2;
        this.world.activeLightningArcs.push({
          startX: shooter.x,
          startY: shooter.y,
          startZ: shooter.z + 0.6,
          endX: ped.x,
          endY: ped.y,
          endZ: 0.6,
        });
        if (ped.shockProgress >= 2.0) {
          ped.isCharred = true;
          this.world.npcManager.damagePedestrian(ped, ped.hp + 999, shooter.id);
        }
      }
    }

    for (const other of this.world.players.values()) {
      if (!other.alive || other.id === shooter.id || other.vehicleId !== null || connected >= maxTargets) continue;
      const dx = other.x - shooter.x;
      const dy = other.y - shooter.y;
      const d = Math.hypot(dx, dy);
      if (d > range) continue;
      const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aimAngle), Math.cos(Math.atan2(dy, dx) - aimAngle)));
      if (diff <= maxAngle) {
        connected++;
        other.isShockedThisTick = true;
        other.shockProgress = (other.shockProgress ?? 0) + dt;
        other.vx *= 0.2;
        other.vy *= 0.2;
        this.world.activeLightningArcs.push({
          startX: shooter.x,
          startY: shooter.y,
          startZ: shooter.z + 0.6,
          endX: other.x,
          endY: other.y,
          endZ: other.z + 0.6,
        });
        if (other.shockProgress >= 2.0) {
          other.isCharred = true;
          this.damagePlayer(other.id, 999, shooter.id, KillCause.WEAPON, 'electro_gun');
        }
      }
    }

    for (const v of this.world.vehicles.values()) {
      if (v.exploded || connected >= maxTargets) continue;
      const dx = v.x - shooter.x;
      const dy = v.y - shooter.y;
      const d = Math.hypot(dx, dy);
      if (d > range) continue;
      const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aimAngle), Math.cos(Math.atan2(dy, dx) - aimAngle)));
      if (diff <= maxAngle) {
        connected++;
        v.hp = Math.max(1, v.hp - 3 * dt); // 車両へのダメージは極めて低い
        this.world.activeLightningArcs.push({
          startX: shooter.x,
          startY: shooter.y,
          startZ: shooter.z + 0.6,
          endX: v.x,
          endY: v.y,
          endZ: v.z + 0.5,
        });
      }
    }
  }

  fireWaterCannon(v: VehicleEntity, dt: number): void {
    const range = 14;
    const coneHalfAngle = 0.4;
    this.world.recentWaterJets.push({ x: v.x, y: v.y, angle: v.angle, rangeMeters: range });
    const dirX = Math.cos(v.angle);
    const dirY = Math.sin(v.angle);

    // 炎上中の歩行者を消火＋押し戻し
    for (const ped of this.world.npcManager.pedestrians) {
      if (!ped.alive) continue;
      const dx = ped.x - v.x;
      const dy = ped.y - v.y;
      const d = Math.hypot(dx, dy);
      if (d > range || d < 0.5) continue;
      const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - v.angle), Math.cos(Math.atan2(dy, dx) - v.angle)));
      if (diff <= coneHalfAngle) {
        ped.onFire = false;
        ped.fireTimer = 0;
        ped.x += dirX * 12 * dt;
        ped.y += dirY * 12 * dt;
      }
    }

    // 炎上中の車両を消火・延命
    for (const other of this.world.vehicles.values()) {
      if (other.exploded || other.id === v.id) continue;
      const dx = other.x - v.x;
      const dy = other.y - v.y;
      const d = Math.hypot(dx, dy);
      if (d > range) continue;
      const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - v.angle), Math.cos(Math.atan2(dy, dx) - v.angle)));
      if (diff <= coneHalfAngle) {
        other.onFire = false;
        other.isBurning = false;
        other.burnGraceTimer = 0;
        if (other.hp <= other.maxHp * 0.2) {
          other.hp = Math.ceil(other.maxHp * 0.25);
        }
      }
    }

    // 路面火災ゾーンを消火
    for (let i = this.world.fireZones.length - 1; i >= 0; i--) {
      const fz = this.world.fireZones[i];
      const dx = fz.x - v.x;
      const dy = fz.y - v.y;
      const d = Math.hypot(dx, dy);
      if (d <= range) {
        const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - v.angle), Math.cos(Math.atan2(dy, dx) - v.angle)));
        if (diff <= coneHalfAngle) {
          this.world.fireZones.splice(i, 1);
        }
      }
    }
  }

  updateProjectiles(dt: number): void {
    for (let i = this.world.projectiles.length - 1; i >= 0; i--) {
      const prj = this.world.projectiles[i];
      const prevX = prj.x;
      const prevY = prj.y;
      prj.x += prj.vx * dt;
      prj.y += prj.vy * dt;
      prj.ttl -= dt;

      if (prj.isThrowable) {
        const z = (prj.z ?? 0.5) + (prj.vz ?? 0) * dt;
        const vz = (prj.vz ?? 0) - 16.0 * dt;
        if (z <= 0) {
          prj.z = 0;
          if (prj.weaponId === 'molotov') {
            this.detonateMolotov(prj.x, prj.y, prj.ownerId);
            this.world.projectiles.splice(i, 1);
            continue;
          }
          // 手榴弾は地面バウンド
          prj.vz = Math.abs(vz) * 0.45;
          prj.vx *= 0.72;
          prj.vy *= 0.72;
        } else {
          prj.z = z;
          prj.vz = vz;
        }
        if (prj.fuseTimer !== undefined) {
          prj.fuseTimer -= dt;
        }
      }

      let hit = false;
      let hitWall = false;
      if (this.world.isPointBlocked(prj.x, prj.y, 0.15)) {
        if (prj.weaponId === 'grenade') {
          // 手榴弾は壁反射して跳ね返る
          if (this.world.isPointBlocked(prj.x, prevY, 0.15)) prj.vx = -prj.vx * 0.65;
          if (this.world.isPointBlocked(prevX, prj.y, 0.15)) prj.vy = -prj.vy * 0.65;
          prj.x = prevX;
          prj.y = prevY;
        } else {
          hit = true;
          hitWall = true;
          this.world.recentSparks.push({
            x: prj.x,
            y: prj.y,
            vx: -prj.vx * 0.2,
            vy: -prj.vy * 0.2,
            kind: 'bullet_spark',
          });
        }
      } else if (!prj.isThrowable) {
        for (const p of this.world.players.values()) {
          if (!p.alive || p.id === prj.ownerId || p.vehicleId !== null) continue;
          if (this.isActorJumping(p.x, p.y, p.z, p.vz)) continue;
          if (Math.hypot(p.x - prj.x, p.y - prj.y) < 1.0) {
            if (prj.weaponId === 'flamethrower') {
              p.onFire = true;
              p.fireTimer = 5.0;
            }
            if (prj.explosionRadius === 0) {
              this.damagePlayer(p.id, prj.damage, prj.ownerId, prj.killCause ?? KillCause.WEAPON, prj.weaponId);
              const spd = Math.hypot(prj.vx, prj.vy) || 1;
              this.world.recentBloodSparks.push({
                x: p.x,
                y: p.y,
                dirX: prj.vx / spd,
                dirY: prj.vy / spd,
                isFatal: !p.alive,
                isCharred: Boolean(p.isCharred),
              });
            }
            hit = true;
            break;
          }
        }
        if (!hit) {
          for (const ped of this.world.npcManager.pedestrians) {
            if (!ped.alive || ped.downed || ped.id === prj.ownerId) continue;
            const pedGroundZ = this.world.getGroundElevationAt(ped.x, ped.y);
            if (this.isActorJumping(ped.x, ped.y, ped.z ?? pedGroundZ, ped.vz ?? 0)) continue;
            if (Math.hypot(ped.x - prj.x, ped.y - prj.y) < 0.9) {
              if (prj.weaponId === 'flamethrower') {
                ped.onFire = true;
                ped.fireTimer = 5.0;
              }
              if (prj.explosionRadius === 0) {
                this.world.npcManager.damagePedestrian(ped, prj.damage, prj.ownerId);
                const spd = Math.hypot(prj.vx, prj.vy) || 1;
                this.world.recentBloodSparks.push({
                  x: ped.x,
                  y: ped.y,
                  dirX: prj.vx / spd,
                  dirY: prj.vy / spd,
                  isFatal: !ped.alive,
                  isCharred: Boolean(ped.isCharred),
                });
              }
              hit = true;
              break;
            }
          }
        }
        if (!hit) {
          const segDx = prj.x - prevX;
          const segDy = prj.y - prevY;
          const segLen = Math.hypot(segDx, segDy);
          const steps = Math.max(1, Math.ceil(segLen / 0.4));
          for (let s = 1; s <= steps && !hit; s++) {
            const t = s / steps;
            const sx = prevX + segDx * t;
            const sy = prevY + segDy * t;
            for (const v of this.world.vehicles.values()) {
              if (v.category === 'train') continue;
              if (v.driverId === prj.ownerId) continue;
              if (computeVehicleObbContact(sx, sy, 0.12, v).hit) {
                prj.x = sx;
                prj.y = sy;
                this.world.recentSparks.push({
                  x: sx,
                  y: sy,
                  vx: -prj.vx * 0.2,
                  vy: -prj.vy * 0.2,
                  kind: 'bullet_spark',
                });
                if (!v.exploded) {
                  if (prj.weaponId === 'flamethrower') {
                    v.onFire = true;
                  }
                  this.world.vehiclePhysics.applyVehicleQuadrantDamage(v, sx, sy);
                  v.hp -= prj.damage;
                  if (prj.ownerId) v.lastDamageBy = prj.ownerId;
                }
                hit = true;
                break;
              }
            }
          }
        }
      }

      const fuseExpired = prj.fuseTimer !== undefined ? prj.fuseTimer <= 0 : prj.ttl <= 0;
      if (hit || fuseExpired) {
        if (prj.weaponId === 'molotov') {
          this.detonateMolotov(prj.x, prj.y, prj.ownerId);
        } else if (hitWall && prj.weaponId === 'rocket') {
          this.spawnFireZone(prj.x, prj.y, 1.8, 4.0, prj.ownerId, true);
        } else if (prj.weaponId === 'flamethrower') {
          this.spawnFireZone(prj.x, prj.y, 1.2, 2.5, prj.ownerId, false);
        }
        if (prj.explosionRadius > 0 && prj.weaponId !== 'molotov') {
          this.triggerExplosionEvent(
            prj.x,
            prj.y,
            'EXPLODE_NORMAL',
            prj.damage,
            prj.ownerId,
            KillCause.WEAPON,
            0,
            prj.explosionRadius,
            prj.weaponId
          );
        }
        this.world.projectiles.splice(i, 1);
      }
    }
  }

  private detonateMolotov(x: number, y: number, ownerId: string | null): void {
    const radius = 3.5;
    this.spawnFireZone(x, y, radius, 5.0, ownerId, false);
    for (const v of this.world.vehicles.values()) {
      if (v.exploded) continue;
      if (Math.hypot(v.x - x, v.y - y) <= radius) {
        v.onFire = true;
      }
    }
    for (const ped of this.world.npcManager.pedestrians) {
      if (!ped.alive) continue;
      if (Math.hypot(ped.x - x, ped.y - y) <= radius) {
        ped.onFire = true;
        ped.fireTimer = 5.0;
      }
    }
    for (const p of this.world.players.values()) {
      if (!p.alive || p.vehicleId !== null) continue;
      if (Math.hypot(p.x - x, p.y - y) <= radius) {
        p.onFire = true;
        p.fireTimer = 5.0;
      }
    }
  }

  spawnFireZone(
    x: number,
    y: number,
    radius: number,
    durationSec: number,
    ownerId: string | null,
    isWallFire = false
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
    };
    this.world.fireZones.push(fz);
    return fz;
  }

  updateBurningEntities(dt: number): void {
    // 共通キャラクターリスト（NPC歩行者 ＋ 徒歩プレイヤー）で炎上 DoT・接触延焼を統一処理
    const peds = this.world.npcManager.pedestrians;
    const actors: CharacterActor[] = [];
    for (const ped of peds) {
      if (ped.alive) actors.push(ped);
    }
    for (const p of this.world.players.values()) {
      if (p.alive && p.vehicleId === null) actors.push(p);
    }

    for (const actor of actors) {
      if (!actor.alive || !actor.onFire) continue;
      if (!actor.isPlayerControlled && 'state' in actor) {
        (actor as { state: string }).state = 'flee';
      }
      if (actor.fireTimer > 0) {
        actor.fireTimer -= dt;
        if (actor.fireTimer <= 0) {
          actor.onFire = false;
          continue;
        }
      }
      // 接触延焼: 近接した他キャラクター（プレイヤー・NPC問わず）へ火を移す
      for (const other of actors) {
        if (!other.alive || other.id === actor.id || other.onFire) continue;
        if (Math.hypot(other.x - actor.x, other.y - actor.y) <= 1.1) {
          other.onFire = true;
          other.fireTimer = 5.0;
          if (!other.isPlayerControlled && 'state' in other) {
            (other as { state: string }).state = 'flee';
          }
        }
      }
      if (actor instanceof PlayerActor) {
        this.damagePlayer(actor.id, 12 * dt, actor.lastDamageBy, KillCause.WEAPON);
        if (!actor.alive) {
          actor.isCharred = true;
          actor.onFire = false;
        }
      } else {
        actor.hp -= 12 * dt;
        if (actor.hp <= 0) {
          actor.isCharred = true;
          actor.onFire = false;
          this.world.npcManager.damagePedestrian(actor as NpcPedestrian, actor.hp + 10, null);
        }
      }
    }
  }

  updateFireZones(dt: number): void {
    for (let i = this.world.fireZones.length - 1; i >= 0; i--) {
      const fz = this.world.fireZones[i];
      fz.ttl -= dt;
      if (fz.ttl <= 0) {
        this.world.fireZones.splice(i, 1);
      }
    }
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
    };
    this.world.recentExplosions.push(evt);
    this.world.npcManager.notifyDangerEvent(x, y, 'explosion', ownerId);

    const impulseBase = explosionClass === 'EXPLODE_LARGE' ? 16 : explosionClass === 'EXPLODE_SMALL' ? 8 : 12;

    for (const p of this.world.players.values()) {
      if (!p.alive || p.vehicleId !== null) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy);
      if (d <= radius) {
        const falloff = 1 - d / (radius + 0.5);
        const dmg = maxDamage * falloff;
        this.damagePlayer(p.id, dmg, ownerId, cause, detail);
        const nx = d > 0.001 ? dx / d : 1;
        const ny = d > 0.001 ? dy / d : 0;
        p.vx += nx * impulseBase * falloff;
        p.vy += ny * impulseBase * falloff;
        p.vz = Math.max(p.vz, 4.0 + 4.5 * falloff);
      }
    }
    for (const ped of this.world.npcManager.pedestrians) {
      if (!ped.alive) continue;
      const d = Math.hypot(ped.x - x, ped.y - y);
      if (d <= radius) {
        const dmg = maxDamage * (1 - d / (radius + 0.5));
        this.world.npcManager.damagePedestrian(ped, dmg, ownerId);
      }
    }
    for (const v of this.world.vehicles.values()) {
      if (v.exploded) continue;
      const dx = v.x - x;
      const dy = v.y - y;
      const d = Math.hypot(dx, dy);
      if (d <= radius) {
        const falloff = 1 - d / (radius + 0.5);
        v.hp -= maxDamage * falloff;
        if (ownerId) v.lastDamageBy = ownerId;
        const nx = d > 0.001 ? dx / d : 1;
        const ny = d > 0.001 ? dy / d : 0;
        const vehMass = Math.max(0.5, VEHICLES[v.category].massRatio);
        v.vx += (nx * impulseBase * falloff) / vehMass;
        v.vy += (ny * impulseBase * falloff) / vehMass;
        v.vz = Math.max(v.vz, (3.2 + 4.0 * falloff) / vehMass);
        if (v.hp <= 0 && v.chainExplosionTimer <= 0) {
          // 仕様 1.3節: 連鎖爆発は 120〜350ms の時間差を挟む
          v.chainExplosionTimer = 0.12 + ((this.world.allocateNumericSeq() % 23) * 0.01);
        }
      }
    }
    return evt;
  }

  private triggerExplosion(
    x: number,
    y: number,
    radius: number,
    maxDamage: number,
    ownerId: string | null,
    cause: KillCause,
    explosionClass: ExplosionClass = 'EXPLODE_NORMAL',
    detail?: string
  ): void {
    this.triggerExplosionEvent(x, y, explosionClass, maxDamage, ownerId, cause, 0, radius, detail);
  }

  summonGang(ownerId: string): void {
    const owner = this.world.players.get(ownerId);
    if (!owner || !owner.alive) return;
    const current = this.world.guards.filter((g) => g.ownerId === ownerId);
    const needed = 4 - current.length;
    for (let i = 0; i < needed; i++) {
      const a = (i / 4) * Math.PI * 2;
      this.world.guards.push({
        id: this.world.allocateEntityId('grd'),
        ownerId,
        x: owner.x + Math.cos(a) * 1.8,
        y: owner.y + Math.sin(a) * 1.8,
        hp: 60,
        fireCooldown: 0,
      });
    }
  }

  updateGuards(dt: number): void {
    for (let i = this.world.guards.length - 1; i >= 0; i--) {
      const g = this.world.guards[i];
      if (g.hp <= 0) {
        this.world.guards.splice(i, 1);
        continue;
      }
      const owner = this.world.players.get(g.ownerId);
      if (!owner || !owner.alive) {
        this.world.guards.splice(i, 1);
        continue;
      }
      if (g.fireCooldown > 0) g.fireCooldown = Math.max(0, g.fireCooldown - dt);

      // オーナー追従
      const dxO = owner.x - g.x;
      const dyO = owner.y - g.y;
      const distO = Math.hypot(dxO, dyO);
      if (distO > 3.5) {
        g.x += (dxO / distO) * 5.0 * dt;
        g.y += (dyO / distO) * 5.0 * dt;
      }
      this.world.resolveActorVehicleBlocking(g, 0.4, 0);

      // 最寄りの敵プレイヤーを自動攻撃
      if (g.fireCooldown <= 0) {
        let target: PlayerEntity | null = null;
        let bestDist = 18;
        for (const other of this.world.players.values()) {
          if (other.id === g.ownerId || !other.alive) continue;
          const d = Math.hypot(other.x - g.x, other.y - g.y);
          if (d < bestDist) {
            bestDist = d;
            target = other;
          }
        }
        if (target) {
          g.fireCooldown = 0.45;
          const a = Math.atan2(target.y - g.y, target.x - g.x);
          this.world.projectiles.push({
            id: this.world.allocateEntityId('prj'),
            ownerId: g.ownerId,
            weaponId: 'pistol',
            x: g.x + Math.cos(a) * 0.6,
            y: g.y + Math.sin(a) * 0.6,
            vx: Math.cos(a) * 42,
            vy: Math.sin(a) * 42,
            ttl: 0.6,
            damage: 20,
            explosionRadius: 0,
          });
        }
      }
    }
  }

  updateHazards(dt: number): void {
    for (let i = this.world.hazards.length - 1; i >= 0; i--) {
      const h = this.world.hazards[i];
      h.ttl -= dt;
      if (h.armTimer > 0) h.armTimer = Math.max(0, h.armTimer - dt);
      if (h.ttl <= 0) {
        this.world.hazards.splice(i, 1);
        continue;
      }
      if (h.armTimer > 0) continue;

      let consumed = false;
      for (const v of this.world.vehicles.values()) {
        if (v.exploded) continue;
        if (Math.hypot(v.x - h.x, v.y - h.y) < 2.0) {
          if (h.kind === 'oil') {
            // アクセルを離して惰性通過していればスピン回避 (vehicle_physics_spec 4.3節)
            if (v.throttleActive) {
              v.angle += 0.45;
            }
            consumed = true;
            break;
          } else if (h.kind === 'mine') {
            this.triggerExplosion(h.x, h.y, 5.5, 110, h.ownerId, KillCause.WEAPON, 'EXPLODE_SMALL', 'mine');
            consumed = true;
            break;
          }
        }
      }
      if (consumed) {
        this.world.hazards.splice(i, 1);
      }
    }
  }

  updatePickups(dt: number): void {
    for (const pk of this.world.pickups) {
      if (pk.respawnTimer > 0) {
        pk.respawnTimer = Math.max(0, pk.respawnTimer - dt);
        continue;
      }
      for (const p of this.world.players.values()) {
        if (!p.alive) continue;
        if (Math.hypot(p.x - pk.x, p.y - pk.y) < 1.8) {
          if (pk.kind === 'health') {
            p.hp = PLAYER_CONFIG.maxHp;
            pk.respawnTimer = 25;
            this.world.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Health' });
          } else if (pk.kind === 'armor') {
            p.armor = PLAYER_CONFIG.maxArmor;
            pk.respawnTimer = 25;
            this.world.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Armor' });
          } else if (pk.kind === 'bribe') {
            this.clearWantedLevel(p.id);
            pk.respawnTimer = 45;
            this.world.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Police Bribe' });
          } else if (pk.kind === 'powerup') {
            if (pk.powerupType === 'invuln') {
              p.invulnTimer = 15;
              this.world.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Invulnerability' });
            }
            if (pk.powerupType === 'invis') {
              p.invisTimer = 20;
              this.world.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Invisibility' });
            }
            if (pk.powerupType === 'electro') {
              p.electroTimer = 15;
              this.world.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'ElectroFingers' });
            }
            if (pk.powerupType === 'double_damage') {
              p.doubleDamageTimer = 15;
              this.world.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Double Damage' });
            }
            if (pk.powerupType === 'fast_reload') {
              p.fastReloadTimer = 15;
              this.world.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Fast Reload' });
            }
            if (pk.powerupType === 'gang') {
              this.summonGang(p.id);
              this.world.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: 'Gang Support' });
            }
            pk.respawnTimer = 45;
          } else if (pk.kind === 'vehicle_weapon' && pk.vehicleWeapon && p.vehicleId) {
            const v = this.world.vehicles.get(p.vehicleId);
            if (v) {
              v.vehicleWeapon = pk.vehicleWeapon;
              v.vehicleWeaponAmmo = pk.vehicleWeapon === 'machine_gun' ? 50 : 10;
              pk.respawnTimer = 25;
              this.world.recentHudNotices.push({
                playerId: p.id,
                kind: 'pickup',
                text: pk.vehicleWeapon === 'machine_gun' ? 'Vehicle Machine Guns' : pk.vehicleWeapon,
              });
            }
          } else if (pk.kind === 'weapon' && pk.weaponId) {
            this.giveWeapon(p, pk.weaponId);
            pk.respawnTimer = 25;
            this.world.recentHudNotices.push({ playerId: p.id, kind: 'pickup', text: WEAPONS[pk.weaponId].name });
          }
          if (pk.respawnTimer > 0) {
            this.world.recentPickups.push({ playerId: p.id, x: p.x, y: p.y });
          }
          break;
        }
      }
    }
  }

  private giveWeapon(p: PlayerEntity, weaponId: WeaponId): void {
    const spec = WEAPONS[weaponId];
    const existing = p.weapons.find((w) => w.id === weaponId);
    if (existing) {
      existing.ammo = Math.min(spec.maxAmmo, existing.ammo + spec.pickupAmmo);
    } else {
      p.weapons.push({ id: weaponId, ammo: spec.pickupAmmo });
      p.activeWeaponIndex = p.weapons.length - 1;
    }
  }

  damagePlayer(
    victimId: string,
    amount: number,
    attackerId: string | null,
    cause: KillCause = KillCause.WEAPON,
    detail?: string
  ): void {
    const p = this.world.players.get(victimId);
    if (!p || !p.alive || p.invulnTimer > 0) return;

    // 車両乗車中はプレイヤーが直接ダメージを受けず、車両へダメージを転送する
    if (p.vehicleId) {
      const v = this.world.vehicles.get(p.vehicleId);
      if (v && !v.exploded) {
        if (v.category !== 'train') {
          v.hp -= amount;
          if (attackerId) v.lastDamageBy = attackerId;
        }
        return;
      }
    }

    if (p.applyDamage(amount, attackerId) === 0) return;

    if (p.hp <= 0) {
      this.killPlayer(p, attackerId, cause, detail);
    }
  }

  updatePlayerCorpses(dt: number): void {
    for (let i = this.world.playerCorpses.length - 1; i >= 0; i--) {
      this.world.playerCorpses[i].timer -= dt;
      if (this.world.playerCorpses[i].timer <= 0) {
        this.world.playerCorpses.splice(i, 1);
      }
    }
  }

  private killPlayer(
    victim: PlayerEntity,
    attackerId: string | null,
    cause: KillCause,
    detail?: string
  ): void {
    victim.alive = false;
    victim.respawnTimer = PLAYER_CONFIG.respawnWaitSec;
    victim.pendingExit = false;
    victim.throwChargeSec = 0;
    this.world.playerCorpses.push({
      id: this.world.allocateEntityId('pcorpse'),
      playerId: victim.id,
      x: victim.x,
      y: victim.y,
      angle: victim.angle,
      colorIndex: victim.colorIndex,
      isCharred: Boolean(victim.isCharred),
      timer: PLAYER_CORPSE_DURATION_SEC,
    });
    if (victim.vehicleId) {
      const v = this.world.vehicles.get(victim.vehicleId);
      if (v) v.driverId = null;
      victim.vehicleId = null;
    }
    this.clearWantedLevel(victim.id);
    this.world.rules.recordKill(attackerId, victim.id, cause, detail);
    this.world.recentKills.push({ attackerId, victimId: victim.id, x: victim.x, y: victim.y });

    const attacker = attackerId ? this.world.players.get(attackerId) : undefined;
    let attackerName: string | null = attacker ? attacker.name : null;
    if (!attackerName && attackerId) {
      const npcPed = this.world.npcManager.pedestrians.find((ped) => ped.id === attackerId);
      if (npcPed) {
        if (npcPed.role === 'cop') attackerName = '警察';
        else if (npcPed.role === 'swat_trooper') attackerName = 'SWAT';
        else if (npcPed.role === 'agent') attackerName = '特殊エージェント';
        else if (npcPed.role === 'soldier') attackerName = '軍隊';
        else if (npcPed.role === 'gang_member') attackerName = 'ギャング';
        else attackerName = '市民';
      }
    }
    if (!attackerName && cause === KillCause.SUICIDE_OR_COP && attackerId !== victim.id && detail !== 'water' && detail !== 'suicide') {
      attackerName = '警察';
    }
    const message = formatKillMessage({
      attackerName,
      victimName: victim.name,
      cause,
      detail,
    });
    this.world.recentHudNotices.push({
      playerId: victim.id,
      kind: 'kill',
      text: message,
    });

    if (attackerId && attackerId !== victim.id && cause !== KillCause.SUICIDE_OR_COP) {
      const pts = cause === KillCause.VEHICLE_RAM ? 1000 : cause === KillCause.CAR_BOMB ? 3000 : 2000;
      const category =
        cause === KillCause.VEHICLE_RAM
          ? 'kill_ram'
          : cause === KillCause.CAR_BOMB
            ? 'kill_bomb'
            : 'kill_weapon';
      this.world.recentScorePopups.push({ x: victim.x, y: victim.y, z: victim.z + 1.0, amount: pts, category });
      if (this.world.rules.config.copsEnabled) {
        this.addCrimeScore(attackerId, 50);
      }
    }
  }

  respawnPlayer(p: PlayerEntity): void {
    const sp = this.world.mapQuery.selectSafeSpawnPoint(p.id);
    p.x = sp.x;
    p.y = sp.y;
    p.z = this.world.getGroundElevationAt(sp.x, sp.y);
    p.vz = 0;
    p.vx = 0;
    p.vy = 0;
    p.stunTimer = 0;
    p.stunCooldown = 0;
    p.hp = PLAYER_CONFIG.maxHp;
    p.armor = 0;
    p.alive = true;
    p.invulnTimer = PLAYER_CONFIG.respawnInvulnSec;
    p.invisTimer = 0;
    p.electroTimer = 0;
    p.electroCooldown = 0;
    p.doubleDamageTimer = 0;
    p.fastReloadTimer = 0;
    p.weapons = [{ id: 'fist', ammo: Infinity }];
    p.activeWeaponIndex = 0;
    p.botTargetId = null;
    p.botTargetTimer = 0;
  }

  addCrimeScore(playerId: string, delta: number): void {
    const p = this.world.players.get(playerId);
    if (!p || !this.world.rules.config.copsEnabled) return;
    p.crimeScore += delta;
    p.wantedCooldownTimer = 0;
    let newLevel = 0;
    for (const wl of WANTED_LEVELS) {
      if (wl.level <= this.world.rules.config.maxWantedLevel && p.crimeScore >= wl.crimeScoreThreshold) {
        newLevel = wl.level;
      }
    }
    if (newLevel > p.wantedLevel) {
      this.world.recentWantedIncreases.push(playerId);
    }
    p.wantedLevel = newLevel;
  }

  clearWantedLevel(playerId: string): void {
    const p = this.world.players.get(playerId);
    if (!p) return;
    p.wantedLevel = 0;
    p.crimeScore = 0;
    p.wantedCooldownTimer = 0;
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
    this.world.recentMeleeHits.push({ attackerId, x: targetX, y: targetY });
    this.world.recentSparks.push({
      x: targetX,
      y: targetY,
      vx: dirX * 4.5,
      vy: dirY * 4.5,
      paintHex: 0xfef08a,
      kind: 'bullet_spark',
    });
    if (withBlood) {
      this.world.recentBloodSparks.push({
        x: targetX,
        y: targetY,
        dirX,
        dirY,
        isFatal,
        isCharred,
      });
    }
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
    this.world.projectiles.push({
      id: this.world.allocateEntityId('prj'),
      ownerId,
      weaponId,
      x,
      y,
      vx,
      vy,
      ttl,
      damage,
      explosionRadius: 0,
      killCause,
    });
  }

  bustPlayer(playerId: string): void {
    const p = this.world.players.get(playerId);
    if (!p || !p.alive) return;
    if (p.vehicleId) {
      this.world.vehiclePhysics.exitVehicle(p);
    }
    p.alive = false;
    p.respawnTimer = PLAYER_CONFIG.respawnWaitSec;
    p.pendingExit = false;
    p.throwChargeSec = 0;
    p.vx = 0;
    p.vy = 0;
    this.clearWantedLevel(playerId);
    this.world.recentHudNotices.push({
      playerId: p.id,
      kind: 'busted',
      text: 'BUSTED!',
    });
  }
}
