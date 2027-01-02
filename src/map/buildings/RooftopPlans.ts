import type { ProceduralBuildingDescriptor } from '../../domain/placement/proceduralStructures';
import { planRooftop, type RooftopPlan } from '../../domain/placement/rooftopPlan';

/**
 * 求め終えた屋上の配置（屋根・航空障害灯・広告塔の光が、同じ建物の同じ配置を順に使う）
 * 建物の記述子を手放せば配置も消えるので、読み終えたチャンクの分は残らない。
 */
const plansByBuilding = new WeakMap<ProceduralBuildingDescriptor, { biome: string; plan: RooftopPlan | null }>();

/**
 * 1 棟の屋上設備の配置を返す。同じ建物・同じバイオームなら前の結果を使い回す
 * @param b 建物（配置を求めた後に書き換えないこと）
 * @param biome 建物のあるバイオーム ID
 * @returns 配置（陸屋根でなければ null。読み取り専用として扱うこと）
 */
export function sharedRooftopPlan(b: ProceduralBuildingDescriptor, biome: string): RooftopPlan | null {
  const known = plansByBuilding.get(b);
  if (known?.biome === biome) return known.plan;
  const plan = planRooftop(b, { biome });
  plansByBuilding.set(b, { biome, plan });
  return plan;
}
