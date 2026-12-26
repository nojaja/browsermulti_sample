/**
 * 観測点（プレイヤーのいないワールドで、NPC の補充・消去・視界判定の基準にする位置）
 * 位置だけを持ち、NPC の攻撃・追跡・回避・衝突の対象にはならない。
 */
export interface WorldObserver {
  x: number;
  y: number;
}

/** 補充の基準を持つワールド */
export interface PopulationWorld {
  readonly players: ReadonlyMap<string, WorldObserver & { alive: boolean }>;
  readonly observer?: WorldObserver | null;
}

/**
 * 最寄りの補充の基準（生存プレイヤー・観測点）を返す
 * @param world ワールド
 * @param x X
 * @param y Y
 * @returns 最寄りの基準（無ければ null）
 */
export function nearestPopulationAnchor(world: PopulationWorld, x: number, y: number): WorldObserver | null {
  let nearest: WorldObserver | null = world.observer ?? null;
  let bestSq = nearest ? (nearest.x - x) ** 2 + (nearest.y - y) ** 2 : Number.POSITIVE_INFINITY;
  for (const p of world.players.values()) {
    if (!p.alive) continue;
    const sq = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (sq < bestSq) {
      bestSq = sq;
      nearest = p;
    }
  }
  return nearest;
}

/**
 * 最寄りの補充の基準までの距離を返す
 * @param world ワールド
 * @param x X
 * @param y Y
 * @returns 距離 [m]（基準が無ければ Infinity）
 */
export function distanceToPopulationAnchor(world: PopulationWorld, x: number, y: number): number {
  const o = world.observer;
  let bestSq = o ? (o.x - x) ** 2 + (o.y - y) ** 2 : Number.POSITIVE_INFINITY;
  for (const p of world.players.values()) {
    if (p.alive) bestSq = Math.min(bestSq, (p.x - x) ** 2 + (p.y - y) ** 2);
  }
  return Math.sqrt(bestSq);
}
