/**
 * カラスを驚かせる車両・人物の位置（visual_update_daytime_tokyo_spec §9.1）
 *
 * ワールドの車両（爆発したものを除く）・徒歩のプレイヤー・生きている歩行者から、半径内の最寄りを探す。
 * 毎フレーム呼ばれるので割り当てを行わない。
 */

import type { CrowThreat } from '../../domain/vfx/crows';
import { PIGEON_RUNOVER_MIN_SPEED, type VehicleFootprint, vehicleCoversPoint } from '../../domain/vfx/pigeons';
import type { BirdActorSource } from '../engine/world/PigeonFlockRenderer';

export type { BirdActorSource };

/** 位置を持つもの */
export interface Positioned {
  x: number;
  y: number;
}

/** 車両（轢く判定に使う向き・速度・大きさは省略可。無ければ轢かない） */
export interface ActorVehicle extends Positioned {
  exploded?: boolean;
  angle?: number;
  vx?: number;
  vy?: number;
  spec?: { lengthMeters: number; widthMeters: number };
}

/** 探索対象のワールド（WorldState の必要な部分） */
export interface CrowActorWorld {
  vehicles: { values(): Iterable<ActorVehicle> };
  players: { values(): Iterable<Positioned & { alive: boolean; vehicleId?: string | null }> };
  npcManager: { pedestrians: Iterable<Positioned & { alive: boolean }> };
}

/** 探索の途中結果 */
interface NearestState {
  bestSq: number;
  found: boolean;
}

/**
 * 1 つの候補を調べ、より近ければ書き込む
 * @param p 候補
 * @param x 中心 X
 * @param y 中心 Y
 * @param st 途中結果
 * @param out 出力先
 */
function consider(p: Positioned, x: number, y: number, st: NearestState, out: CrowThreat): void {
  const dx = p.x - x;
  const dy = p.y - y;
  const d = dx * dx + dy * dy;
  if (d > st.bestSq) return;
  st.bestSq = d;
  st.found = true;
  out.x = p.x;
  out.y = p.y;
}

/**
 * 爆発していない車両・徒歩のプレイヤー・生きている歩行者を調べる
 * @param world ワールド
 * @param x 中心 X
 * @param y 中心 Y
 * @param st 途中結果
 * @param out 出力先
 */
function scanActors(world: CrowActorWorld, x: number, y: number, st: NearestState, out: CrowThreat): void {
  for (const v of world.vehicles.values()) if (!v.exploded) consider(v, x, y, st, out);
  for (const p of world.players.values()) if (p.alive && !p.vehicleId) consider(p, x, y, st, out);
  for (const ped of world.npcManager.pedestrians) if (ped.alive) consider(ped, x, y, st, out);
}

/** 集める走っている車両の上限 */
const MAX_MOVERS = 256;

/**
 * 走っている車両を足元の形の配列へ集める
 * @param world ワールド
 * @param movers 書き込み先（使い回す）
 * @returns 集めた数
 */
function collectMovers(world: CrowActorWorld | null, movers: VehicleFootprint[]): number {
  if (!world) return 0;
  let n = 0;
  for (const v of world.vehicles.values()) {
    if (n >= MAX_MOVERS) break;
    if (v.exploded || !v.spec) continue;
    const speed = Math.hypot(v.vx ?? 0, v.vy ?? 0);
    if (speed < PIGEON_RUNOVER_MIN_SPEED) continue;
    const m = movers[n++];
    m.x = v.x;
    m.y = v.y;
    m.angle = v.angle ?? 0;
    m.length = v.spec.lengthMeters;
    m.width = v.spec.widthMeters;
    m.speed = speed;
  }
  return n;
}

/**
 * ワールドから車両・人物を探す探索元を作る
 * @param getWorld 現在のワールド（無ければ null）
 * @returns 探索元
 */
export function createCrowActorSource(getWorld: () => CrowActorWorld | null): BirdActorSource {
  const st: NearestState = { bestSq: 0, found: false };
  const movers: VehicleFootprint[] = Array.from({ length: MAX_MOVERS }, () => ({
    x: 0,
    y: 0,
    angle: 0,
    length: 0,
    width: 0,
    speed: 0,
  }));
  let moverCount = 0;
  return {
    /** 今のフレームの走っている車両を集め直す */
    refresh() {
      moverCount = collectMovers(getWorld(), movers);
    },
    /**
     * その点が走っている車両の下か
     * @param x 点 X
     * @param y 点 Y
     * @returns 轢くなら true
     */
    vehicleCovers(x, y) {
      for (let i = 0; i < moverCount; i++) {
        const m = movers[i];
        // 車体の大きさより十分遠ければ矩形を調べない
        if (Math.abs(m.x - x) + Math.abs(m.y - y) > m.length + m.width) continue;
        if (vehicleCoversPoint(m, x, y)) return true;
      }
      return false;
    },
    /**
     * 半径内で最寄りの車両・人物を探す
     * @param x 中心 X
     * @param y 中心 Y
     * @param radius 半径
     * @param out 出力先
     * @returns 見つかれば true
     */
    findNearest(x, y, radius, out) {
      const world = getWorld();
      if (!world) return false;
      st.bestSq = radius * radius;
      st.found = false;
      scanActors(world, x, y, st, out);
      return st.found;
    },
  };
}
