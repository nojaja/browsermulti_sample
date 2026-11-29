import { WorldState, VehicleEntity, ProjectileEntity } from '../game/WorldState';
import { PLAYER_COLORS, VehicleCategory, WEAPONS, WeaponId } from '../game/constants';
import type { NpcPedestrian, NpcPedRole } from '../game/npc/NpcTypes';
import { NpcPedestrianActor } from '../game/CharacterActor';
import { SnapshotEntity } from './BinaryProtocol';
import type { TireCoatCode } from '../engine/SkidMarkSystem';

const PED_ROLES: NpcPedRole[] = [
  'civilian',
  'mugger',
  'elvis',
  'car_thief',
  'paramedic',
  'firefighter',
  'cop',
  'swat_trooper',
  'agent',
  'soldier',
  'gang_member',
];

function getPedNumericId(ped: NpcPedestrian): number {
  if (typeof ped.numericId === 'number') return ped.numericId;
  const m = /(\d+)$/.exec(ped.id);
  return m ? 30000 + (Number(m[1]) % 29000) : 30000;
}

const WEAPON_IDS: WeaponId[] = [
  'fist',
  'pistol',
  'dual_pistol',
  'smg',
  'silenced_smg',
  'shotgun',
  'flamethrower',
  'rocket',
  'grenade',
  'molotov',
  'electro_gun',
];

const VEHICLE_CATEGORIES: VehicleCategory[] = [
  'compact',
  'sedan',
  'sports',
  'truck',
  'police',
  'ambulance',
  'firetruck',
  'swat',
  'train',
  'bus',
  'taxi',
  'tv_van',
  'agent_car',
  'tank',
  'apc',
  'land_roamer',
  'armed_land_roamer',
  'gang_car',
];

function isVehicleKind(kind: number): boolean {
  return kind === 1 || (kind >= 10 && kind < 10 + VEHICLE_CATEGORIES.length);
}

function categoryFromKind(kind: number): VehicleCategory {
  const idx = kind === 1 ? 0 : kind - 10;
  return VEHICLE_CATEGORIES[idx] ?? 'sedan';
}

function getVehicleNumericId(v: VehicleEntity): number {
  if (typeof v.numericId === 'number') return v.numericId;
  const m = /(\d+)$/.exec(v.id);
  return m ? 1000 + Number(m[1]) : 1000;
}

function getProjectileNumericId(prj: ProjectileEntity): number {
  const m = /(\d+)$/.exec(prj.id);
  return m ? 20000 + (Number(m[1]) % 40000) : 20000;
}

/**
 * ホスト側の WorldState から全プレイヤー・車両の SnapshotEntity 一覧を構築する
 * numericId:
 *   - プレイヤー: 1 .. 999
 *   - 車両: 1000 + seq (不変ID)
 */
export function buildHostSnapshotEntities(world: WorldState): SnapshotEntity[] {
  const list: SnapshotEntity[] = [];
  let pIdx = 1;
  for (const p of world.players.values()) {
    list.push({
      numericId: pIdx++,
      kind: 0,
      x: p.x,
      y: p.y,
      z: p.z,
      angle: p.angle,
      vx: p.vx,
      vy: p.vy,
      flags:
        (p.alive ? 1 : 0) |
        (p.vehicleId ? 2 : 0) |
        (p.stunTimer > 0 ? 4 : 0) |
        (!p.alive && p.respawnTimer > 0 ? 8 : 0),
    });
  }

  for (const v of world.vehicles.values()) {
    const catIdx = Math.max(0, VEHICLE_CATEGORIES.indexOf(v.category));
    const kind = catIdx === 0 ? 1 : 10 + catIdx;
    list.push({
      numericId: getVehicleNumericId(v),
      kind,
      x: v.x,
      y: v.y,
      z: v.z,
      angle: v.angle,
      vx: v.vx,
      vy: v.vy,
      flags:
        (v.exploded ? 0 : 1) |
        (v.sirenActive ? 2 : 0) |
        (v.skidding ? 4 : 0) |
        ((v.tireCoat & 3) << 3) |
        (v.honking ? 32 : 0),
    });
  }

  for (const prj of world.projectiles) {
    const weaponIdx = Math.max(0, WEAPON_IDS.indexOf(prj.weaponId));
    list.push({
      numericId: getProjectileNumericId(prj),
      kind: 2,
      x: prj.x,
      y: prj.y,
      z: prj.z ?? 0.9,
      angle: Math.atan2(prj.vy, prj.vx),
      vx: prj.vx,
      vy: prj.vy,
      flags: weaponIdx & 0x0f,
    });
  }

  for (const ped of world.npcManager.pedestrians) {
    if (!ped.alive && !(ped.state === 'dead' && ped.timer > 0)) continue;
    const roleIdx = Math.max(0, PED_ROLES.indexOf(ped.role));
    const hasGun = ped.weaponId !== 'fist' ? 1 : 0;
    list.push({
      numericId: getPedNumericId(ped),
      kind: 3,
      x: ped.x,
      y: ped.y,
      z: 0,
      angle: ped.angle,
      vx: ped.vx,
      vy: ped.vy,
      flags:
        (ped.alive ? 1 : 0) |
        ((ped.downed || ped.state === 'dead') ? 2 : 0) |
        ((roleIdx & 0x0f) << 2) |
        (hasGun << 6),
    });
  }
  return list;
}

export interface MatchPlayerInfo {
  id: string;
  name: string;
  isBot: boolean;
  colorIndex: number;
}

/**
 * 補間後のスナップショットをゲスト側 WorldState へ反映する
 */
export function applyInterpolatedSnapshot(world: WorldState, entities: SnapshotEntity[]): void {
  if (entities.length === 0) return;

  const playerArray = Array.from(world.players.values());
  const vehicleByNumId = new Map<number, VehicleEntity>();
  for (const v of world.vehicles.values()) {
    vehicleByNumId.set(getVehicleNumericId(v), v);
  }

  const activeVehicleNumIds = new Set<number>();
  for (const e of entities) {
    if (isVehicleKind(e.kind)) {
      activeVehicleNumIds.add(e.numericId);
      const category = categoryFromKind(e.kind);
      let v = vehicleByNumId.get(e.numericId);
      if (!v) {
        const spawned = world.spawnVehicle(category, e.x, e.y, e.angle);
        // ホスト側の ID / numericId に合わせて再登録
        world.vehicles.delete(spawned.id);
        const syncedId = `veh_${e.numericId - 1000}`;
        spawned.id = syncedId;
        spawned.numericId = e.numericId;
        world.vehicles.set(syncedId, spawned);
        vehicleByNumId.set(e.numericId, spawned);
        v = spawned;
      } else if (v.category !== category) {
        v.category = category;
      }
      v.x = e.x;
      v.y = e.y;
      v.z = e.z;
      v.angle = e.angle;
      v.vx = e.vx;
      v.vy = e.vy;
      v.exploded = (e.flags & 1) === 0;
      v.sirenActive = (e.flags & 2) !== 0;
      v.skidding = (e.flags & 4) !== 0;
      v.tireCoat = ((e.flags >> 3) & 3) as TireCoatCode;
      v.honking = (e.flags & 32) !== 0;
    }
  }

  for (const [id, v] of world.vehicles.entries()) {
    if (!activeVehicleNumIds.has(getVehicleNumericId(v))) {
      world.vehicles.delete(id);
    }
  }

  for (const e of entities) {
    if (e.kind === 0) {
      const p = playerArray[e.numericId - 1];
      if (p) {
        p.x = e.x;
        p.y = e.y;
        p.z = e.z;
        p.angle = e.angle;
        p.vx = e.vx;
        p.vy = e.vy;
        p.alive = (e.flags & 1) !== 0;
        const inVehicle = (e.flags & 2) !== 0;
        const isStunned = (e.flags & 4) !== 0;
        const isRespawning = (e.flags & 8) !== 0;
        p.stunTimer = isStunned ? Math.max(p.stunTimer, 0.1) : 0;
        p.respawnTimer = !p.alive && isRespawning ? Math.max(p.respawnTimer, 0.1) : 0;
        if (!inVehicle) {
          p.vehicleId = null;
        } else {
          // 乗車中の場合はプレイヤー位置に最も近い未爆発車両を紐付ける
          let bestId: string | null = p.vehicleId;
          let bestDist = Infinity;
          for (const v of world.vehicles.values()) {
            if (v.exploded) continue;
            const d = Math.hypot(v.x - p.x, v.y - p.y);
            if (d < bestDist) {
              bestDist = d;
              bestId = v.id;
            }
          }
          p.vehicleId = bestDist < 6 ? bestId : p.vehicleId;
        }
      }
    }
  }

  // プロジェクタイル (kind === 2) を同期
  world.projectiles.length = 0;
  for (const e of entities) {
    if (e.kind === 2) {
      const weaponId = WEAPON_IDS[e.flags & 0x0f] ?? 'pistol';
      const spec = WEAPONS[weaponId];
      world.projectiles.push({
        id: `prj_${e.numericId - 20000}`,
        ownerId: 'p1',
        weaponId,
        x: e.x,
        y: e.y,
        z: e.z,
        vx: e.vx,
        vy: e.vy,
        ttl: 1,
        damage: spec?.damage ?? 0,
        explosionRadius: spec?.explosionRadius ?? 0,
      });
    }
  }

  // 歩行者NPC (kind === 3) を同期
  const pedByNumId = new Map<number, NpcPedestrian>();
  for (const ped of world.npcManager.pedestrians) {
    pedByNumId.set(getPedNumericId(ped), ped);
  }
  const activePedNumIds = new Set<number>();
  for (const e of entities) {
    if (e.kind !== 3) continue;
    activePedNumIds.add(e.numericId);
    const role = PED_ROLES[(e.flags >> 2) & 0x0f] ?? 'civilian';
    const alive = (e.flags & 1) !== 0;
    const downed = (e.flags & 2) !== 0;
    const hasGun = (e.flags & 64) !== 0;
    let ped = pedByNumId.get(e.numericId);
    if (!ped) {
      ped = new NpcPedestrianActor({
        id: `ped_${e.numericId}`,
        numericId: e.numericId,
        role,
        state: alive ? 'walk' : 'dead',
        x: e.x,
        y: e.y,
        z: world.getGroundElevationAt(e.x, e.y),
        vx: e.vx,
        vy: e.vy,
        angle: e.angle,
        hp: alive ? 60 : 0,
        maxHp: 60,
        alive,
        downed,
        timer: alive ? 0 : 1,
        weaponId: hasGun ? 'pistol' : 'fist',
        fireCooldown: 0,
      });
      world.npcManager.pedestrians.push(ped);
      pedByNumId.set(e.numericId, ped);
    } else {
      ped.role = role;
      ped.x = e.x;
      ped.y = e.y;
      ped.vx = e.vx;
      ped.vy = e.vy;
      ped.angle = e.angle;
      ped.alive = alive;
      ped.downed = downed;
      ped.state = alive ? (downed ? 'knockdown' : 'walk') : 'dead';
      ped.timer = alive ? 0 : 1;
      ped.weaponId = hasGun ? 'pistol' : 'fist';
    }
  }
  for (let i = world.npcManager.pedestrians.length - 1; i >= 0; i--) {
    const ped = world.npcManager.pedestrians[i];
    if (!activePedNumIds.has(getPedNumericId(ped))) {
      world.npcManager.pedestrians.splice(i, 1);
    }
  }
}

export interface SyncedWeaponSlot {
  id: WeaponId;
  ammo: number | null;
}

export interface SyncedPlayerState {
  id: string;
  alive: boolean;
  hp: number;
  armor: number;
  score: number;
  kills: number;
  deaths: number;
  wantedLevel: number;
  activeWeaponIndex: number;
  weapons: SyncedWeaponSlot[];
  respawnTimer: number;
  stunTimer: number;
  invulnTimer: number;
  invisTimer: number;
  electroTimer: number;
  doubleDamageTimer: number;
  fastReloadTimer: number;
}

export interface SyncedPlayerCorpse {
  id: string;
  playerId: string;
  x: number;
  y: number;
  angle: number;
  colorIndex: number;
  isCharred: boolean;
  timer: number;
}

export interface SyncedVehicleWeapon {
  id: string;
  vehicleWeapon: VehicleEntity['vehicleWeapon'];
  vehicleWeaponAmmo: number;
}

export interface WorldSyncPayload {
  players: SyncedPlayerState[];
  respawningPickupIds: string[];
  vehicleWeapons: SyncedVehicleWeapon[];
  combatants: MatchEndCombatant[];
  playerCorpses?: SyncedPlayerCorpse[];
}

export function buildWorldSyncPayload(world: WorldState): WorldSyncPayload {
  const players: SyncedPlayerState[] = Array.from(world.players.values()).map((p) => ({
    id: p.id,
    alive: p.alive,
    hp: p.hp,
    armor: p.armor,
    score: p.score,
    kills: p.kills,
    deaths: p.deaths,
    wantedLevel: p.wantedLevel,
    activeWeaponIndex: p.activeWeaponIndex,
    weapons: p.weapons.map((w) => ({
      id: w.id,
      ammo: Number.isFinite(w.ammo) ? w.ammo : null,
    })),
    respawnTimer: p.respawnTimer,
    stunTimer: p.stunTimer,
    invulnTimer: p.invulnTimer,
    invisTimer: p.invisTimer,
    electroTimer: p.electroTimer,
    doubleDamageTimer: p.doubleDamageTimer,
    fastReloadTimer: p.fastReloadTimer,
  }));

  const respawningPickupIds = world.pickups
    .filter((pk) => pk.respawnTimer > 0)
    .map((pk) => pk.id);

  const vehicleWeapons: SyncedVehicleWeapon[] = Array.from(world.vehicles.values())
    .filter((v) => v.vehicleWeapon !== null)
    .map((v) => ({
      id: v.id,
      vehicleWeapon: v.vehicleWeapon,
      vehicleWeaponAmmo: v.vehicleWeaponAmmo,
    }));

  const combatants: MatchEndCombatant[] = world.rules.combatants.map((c) => ({
    id: c.id,
    score: c.score,
    kills: c.kills,
    deaths: c.deaths,
    tagTimeSec: c.tagTimeSec,
    isTagTarget: c.isTagTarget,
  }));

  const playerCorpses: SyncedPlayerCorpse[] = world.playerCorpses.map((c) => ({
    id: c.id,
    playerId: c.playerId,
    x: c.x,
    y: c.y,
    angle: c.angle,
    colorIndex: c.colorIndex,
    isCharred: c.isCharred,
    timer: c.timer,
  }));

  return { players, respawningPickupIds, vehicleWeapons, combatants, playerCorpses };
}

export function applyWorldSyncPayload(world: WorldState, payload: WorldSyncPayload): void {
  for (const item of payload.players) {
    const p = world.players.get(item.id);
    if (!p) continue;
    p.alive = item.alive;
    p.hp = item.hp;
    p.armor = item.armor;
    p.score = item.score;
    p.kills = item.kills;
    p.deaths = item.deaths;
    p.wantedLevel = item.wantedLevel;
    p.weapons = item.weapons.map((w) => ({
      id: w.id,
      ammo: w.ammo === null || w.id === 'fist' ? Infinity : w.ammo,
    }));
    if (p.weapons.length === 0) {
      p.weapons = [{ id: 'fist', ammo: Infinity }];
    }
    p.activeWeaponIndex = Math.max(0, Math.min(p.weapons.length - 1, item.activeWeaponIndex));
    p.respawnTimer = item.respawnTimer;
    p.stunTimer = item.stunTimer;
    p.invulnTimer = item.invulnTimer;
    p.invisTimer = item.invisTimer;
    p.electroTimer = item.electroTimer;
    p.doubleDamageTimer = item.doubleDamageTimer;
    p.fastReloadTimer = item.fastReloadTimer;
  }

  if (Array.isArray(payload.playerCorpses)) {
    world.playerCorpses.length = 0;
    for (const c of payload.playerCorpses) {
      world.playerCorpses.push({
        id: c.id,
        playerId: c.playerId,
        x: c.x,
        y: c.y,
        angle: c.angle,
        colorIndex: c.colorIndex,
        isCharred: Boolean(c.isCharred),
        timer: c.timer,
      });
    }
  }

  const respawningSet = new Set(payload.respawningPickupIds);
  for (const pk of world.pickups) {
    pk.respawnTimer = respawningSet.has(pk.id) ? Math.max(pk.respawnTimer, 1) : 0;
  }

  const vwMap = new Map<string, SyncedVehicleWeapon>();
  for (const vw of payload.vehicleWeapons) {
    vwMap.set(vw.id, vw);
  }
  for (const v of world.vehicles.values()) {
    const synced = vwMap.get(v.id);
    if (synced) {
      v.vehicleWeapon = synced.vehicleWeapon;
      v.vehicleWeaponAmmo = synced.vehicleWeaponAmmo;
    } else {
      v.vehicleWeapon = null;
      v.vehicleWeaponAmmo = 0;
    }
  }

  for (const item of payload.combatants) {
    const c = world.rules.combatants.find((x) => x.id === item.id);
    if (c) {
      c.score = item.score;
      c.kills = item.kills;
      c.deaths = item.deaths;
      c.tagTimeSec = item.tagTimeSec;
      c.isTagTarget = item.isTagTarget;
    }
  }
}

export function getPlayerColorHex(world: WorldState, playerId: string, fallbackIndex = 0): string {
  const colorIndex = world.players.get(playerId)?.colorIndex ?? fallbackIndex;
  return PLAYER_COLORS[colorIndex % PLAYER_COLORS.length];
}

export interface MatchEndCombatant {
  id: string;
  score: number;
  kills: number;
  deaths: number;
  tagTimeSec: number;
  isTagTarget: boolean;
}

export interface MatchEndPayload {
  combatants: MatchEndCombatant[];
  killsMatrix?: Record<string, Record<string, number>>;
}

export function buildMatchEndPayload(world: WorldState): MatchEndPayload {
  return {
    combatants: world.rules.combatants.map((c) => ({
      id: c.id,
      score: c.score,
      kills: c.kills,
      deaths: c.deaths,
      tagTimeSec: c.tagTimeSec,
      isTagTarget: c.isTagTarget,
    })),
    killsMatrix: world.rules.killsMatrix,
  };
}

export function applyMatchEndPayload(world: WorldState, payload: MatchEndPayload): void {
  for (const item of payload.combatants) {
    const c = world.rules.combatants.find((x) => x.id === item.id);
    if (c) {
      c.score = item.score;
      c.kills = item.kills;
      c.deaths = item.deaths;
      c.tagTimeSec = item.tagTimeSec;
      c.isTagTarget = item.isTagTarget;
    }
  }
  if (payload.killsMatrix) {
    for (const [k, row] of Object.entries(payload.killsMatrix)) {
      world.rules.killsMatrix[k] = { ...row };
    }
  }
  world.rules.forceFinish();
}

export function applyRadarPositions(world: WorldState, coords: { x: number; y: number }[]): void {
  const players = Array.from(world.players.values());
  for (let i = 0; i < players.length && i < coords.length; i++) {
    players[i].x = coords[i].x;
    players[i].y = coords[i].y;
  }
}

interface TimedSnapshot {
  timeMs: number;
  byId: Map<number, SnapshotEntity>;
}

function lerpAngle(a: number, b: number, t: number): number {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + diff * t;
}

/**
 * エンティティ補間バッファ (Entity Interpolation: 50〜100ms 遅延)
 */
export class SnapshotInterpolator {
  private buffer: TimedSnapshot[] = [];

  constructor(private delayMs = 80) {}

  pushSnapshot(timeMs: number, entities: SnapshotEntity[]): void {
    const byId = new Map<number, SnapshotEntity>();
    for (const e of entities) {
      byId.set(e.numericId, e);
    }
    this.buffer.push({ timeMs, byId });
    if (this.buffer.length > 20) {
      this.buffer.shift();
    }
  }

  sample(nowMs: number): SnapshotEntity[] {
    if (this.buffer.length === 0) return [];
    const renderTime = nowMs - this.delayMs;

    if (renderTime <= this.buffer[0].timeMs) {
      return Array.from(this.buffer[0].byId.values());
    }
    const last = this.buffer[this.buffer.length - 1];
    if (renderTime >= last.timeMs) {
      return Array.from(last.byId.values());
    }

    let prev = this.buffer[0];
    let next = last;
    for (let i = 0; i < this.buffer.length - 1; i++) {
      if (this.buffer[i].timeMs <= renderTime && this.buffer[i + 1].timeMs >= renderTime) {
        prev = this.buffer[i];
        next = this.buffer[i + 1];
        break;
      }
    }

    const span = Math.max(1, next.timeMs - prev.timeMs);
    const alpha = Math.max(0, Math.min(1, (renderTime - prev.timeMs) / span));

    const out: SnapshotEntity[] = [];
    for (const [id, b] of next.byId) {
      const a = prev.byId.get(id);
      if (!a) {
        out.push(b);
      } else {
        out.push({
          numericId: b.numericId,
          kind: b.kind,
          x: a.x + (b.x - a.x) * alpha,
          y: a.y + (b.y - a.y) * alpha,
          z: a.z + (b.z - a.z) * alpha,
          angle: lerpAngle(a.angle, b.angle, alpha),
          vx: a.vx + (b.vx - a.vx) * alpha,
          vy: a.vy + (b.vy - a.vy) * alpha,
          flags: b.flags,
        });
      }
    }
    return out;
  }
}
