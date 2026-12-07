/**
 * カラスの止まり場の候補（visual_update_daytime_tokyo_spec §9.1）
 *
 * 陸屋根の屋上（縁の少し内側）と、地上の道路の歩道の中央を候補にする。
 */

import type { CrowRoost } from '../vfx/crows';
import type { ProceduralBuildingDescriptor } from './proceduralStructures';
import { hasFlatRoof } from './rooftopPlan';
import { roofTopZ } from './roofRings';
import { frontagePoint, type SidewalkFrontageSample } from './sidewalkFrontage';

/** 屋上の止まり場を縁からこれだけ内側に置く [m] */
export const CROW_ROOF_EDGE_INSET = 2.8;
/** 屋上の止まり場を置く屋根の最小の幅 [m] */
export const CROW_ROOF_MIN_SIZE = 8;
/** 歩道面の高さ（地面から）[m] */
const SIDEWALK_TOP = 0.15;

/**
 * 屋上の止まり場（陸屋根の最初の構成矩形の東の縁の内側）
 * @param b 建物
 * @returns 止まり場（置けなければ null）
 */
function roofRoost(b: ProceduralBuildingDescriptor): CrowRoost | null {
  if (!hasFlatRoof(b)) return null;
  const part = b.collisionParts[0] ?? { x: b.x, y: b.y, w: b.w, d: b.d };
  if (Math.min(part.w, part.d) < CROW_ROOF_MIN_SIZE) return null;
  return { x: part.x + part.w / 2 - CROW_ROOF_EDGE_INSET, y: part.y, z: roofTopZ(b), groundZ: b.baseZ };
}

/** 止まり場を置ける範囲（プレイ可能範囲。境界チャンクには人も車も来ない） */
export interface CrowRoostArea {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * カラスの止まり場の候補を集める
 * @param buildings 建物
 * @param frontage 歩道沿いの点
 * @param groundAt 地面の高さ
 * @param area 置ける範囲（省略時はどこでも）
 * @returns 候補
 */
export function collectCrowRoostCandidates(
  buildings: readonly ProceduralBuildingDescriptor[],
  frontage: readonly SidewalkFrontageSample[],
  groundAt: (x: number, y: number) => number,
  area?: CrowRoostArea,
): CrowRoost[] {
  const out: CrowRoost[] = [];
  for (const b of buildings) {
    const r = roofRoost(b);
    if (r) out.push(r);
  }
  for (const s of frontage) {
    const p = frontagePoint(s, s.sidewalkWidth / 2);
    const g = groundAt(p.x, p.y);
    out.push({ x: p.x, y: p.y, z: g + SIDEWALK_TOP, groundZ: g });
  }
  if (!area) return out;
  return out.filter((c) => c.x >= area.minX && c.x <= area.maxX && c.y >= area.minY && c.y <= area.maxY);
}
