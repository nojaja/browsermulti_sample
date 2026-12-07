/**
 * カラスを驚かせる車両・人物の位置（visual_update_daytime_tokyo_spec §9.1）
 *
 * ワールドの車両（爆発したものを除く）・徒歩のプレイヤー・生きている歩行者から、半径内の最寄りを探す。
 * 毎フレーム呼ばれるので割り当てを行わない。
 */

import type { CrowThreat } from '../../domain/vfx/crows';
import type { CrowActorSource } from '../engine/CrowFlockRenderer';

/** 位置を持つもの */
interface Positioned {
  x: number;
  y: number;
}

/** 探索対象のワールド（WorldState の必要な部分） */
export interface CrowActorWorld {
  vehicles: { values(): Iterable<Positioned & { exploded?: boolean }> };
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

/**
 * ワールドから車両・人物を探す探索元を作る
 * @param getWorld 現在のワールド（無ければ null）
 * @returns 探索元
 */
export function createCrowActorSource(getWorld: () => CrowActorWorld | null): CrowActorSource {
  const st: NearestState = { bestSq: 0, found: false };
  return {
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
