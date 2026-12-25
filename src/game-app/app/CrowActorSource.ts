/**
 * カラスを驚かせる車両・人物の位置（visual_update_daytime_tokyo_spec §9.1）
 *
 * ワールドの車両（爆発したものを除く）・徒歩のプレイヤー・生きている歩行者から、半径内の最寄りを探す。
 * 1 フレームに鳥の数だけ探すので、refresh で位置を連続した配列へ写しておき、探索はその配列だけを調べる。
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

/** 鳥が驚く相手の位置の写し（x, y の順に詰める） */
class ThreatSnapshot {
  private xy = new Float64Array(512);
  private count = 0;

  /**
   * 驚く相手なら位置を足す
   * @param p 位置
   * @param isThreat 驚く相手か
   */
  private add(p: Positioned, isThreat: boolean): void {
    if (!isThreat) return;
    const at = this.count * 2;
    if (at === this.xy.length) {
      const grown = new Float64Array(at * 2);
      grown.set(this.xy);
      this.xy = grown;
    }
    this.xy[at] = p.x;
    this.xy[at + 1] = p.y;
    this.count++;
  }

  /**
   * 爆発していない車両・徒歩のプレイヤー・生きている歩行者を写し直す
   * @param world ワールド（無ければ空にする）
   */
  collect(world: CrowActorWorld | null): void {
    this.count = 0;
    if (!world) return;
    for (const v of world.vehicles.values()) this.add(v, !v.exploded);
    for (const p of world.players.values()) this.add(p, p.alive && !p.vehicleId);
    for (const ped of world.npcManager.pedestrians) this.add(ped, ped.alive);
  }

  /**
   * 半径内（ちょうどを含む）の最寄りを探す。同じ距離なら後から足した方
   * @param x 中心 X
   * @param y 中心 Y
   * @param radius 半径
   * @param out 出力先
   * @returns 見つかれば true
   */
  findNearest(x: number, y: number, radius: number, out: CrowThreat): boolean {
    const { xy } = this;
    const end = this.count * 2;
    let bestSq = radius * radius;
    let best = -1;
    for (let i = 0; i < end; i += 2) {
      const dx = xy[i] - x;
      const dy = xy[i + 1] - y;
      const d = dx * dx + dy * dy;
      if (d > bestSq) continue;
      bestSq = d;
      best = i;
    }
    if (best < 0) return false;
    out.x = xy[best];
    out.y = xy[best + 1];
    return true;
  }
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
  const threats = new ThreatSnapshot();
  let ready = false;
  const movers: VehicleFootprint[] = Array.from({ length: MAX_MOVERS }, () => ({
    x: 0,
    y: 0,
    angle: 0,
    length: 0,
    width: 0,
    speed: 0,
  }));
  let moverCount = 0;
  /** 今のフレームの車両・人物の位置と、走っている車両を集め直す */
  const refresh = (): void => {
    const world = getWorld();
    moverCount = collectMovers(world, movers);
    threats.collect(world);
    ready = true;
  };
  return {
    refresh,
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
     * 半径内で最寄りの車両・人物を探す（位置は最後の refresh の時点。まだ一度も集めていなければ集める）
     * @param x 中心 X
     * @param y 中心 Y
     * @param radius 半径
     * @param out 出力先
     * @returns 見つかれば true
     */
    findNearest(x, y, radius, out) {
      if (!ready) refresh();
      return threats.findNearest(x, y, radius, out);
    },
  };
}
