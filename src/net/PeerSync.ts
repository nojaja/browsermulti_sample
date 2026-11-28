import { WorldState, VehicleEntity } from '../game/WorldState';
import { PLAYER_COLORS, VehicleCategory } from '../game/constants';
import { SnapshotEntity } from './BinaryProtocol';
import type { TireCoatCode } from '../engine/SkidMarkSystem';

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
      flags: (p.alive ? 1 : 0) | (p.vehicleId ? 2 : 0),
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
        ((v.tireCoat & 3) << 3),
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
