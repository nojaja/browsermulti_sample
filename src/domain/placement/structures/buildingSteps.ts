/**
 * 上階が後退する建物の段（building_variety §4）
 */
import { buildRoundedBarrelPolygon } from './BuildingFootprint';
import { insetPolygonRingUniform } from './PolygonOps';
import type { BuildingCollisionPart, FootprintShape, ProceduralBuildingLayer } from './StructureTypes';

/** 後退量が同じ層のまとまり */
export interface BuildingStep {
  /** 四方への後退量 [m] */
  setback: number;
  zBottom: number;
  zTop: number;
}

/** 段の平面を求めるのに必要な建物の値 */
interface SteppedBuilding {
  x: number;
  y: number;
  w: number;
  d: number;
  footprintShape: FootprintShape | string;
  footprintPolygon?: ReadonlyArray<readonly [number, number]>;
  collisionParts: ReadonlyArray<BuildingCollisionPart>;
}

/** 段の平面（多角形、または長方形の組） */
export type StepOutline =
  | { polygon: Array<[number, number]>; parts?: undefined }
  | { polygon?: undefined; parts: BuildingCollisionPart[] };

/**
 * 建物を下から順の段に分ける（後退しない建物は 1 段）
 * @param layers 建物の層
 * @returns 段（層が無ければ空）
 */
export function buildingSteps(
  layers: ReadonlyArray<Pick<ProceduralBuildingLayer, 'zBottom' | 'height' | 'setbackMeters'>>,
): BuildingStep[] {
  const steps: BuildingStep[] = [];
  for (const { zBottom, height, setbackMeters: setback = 0 } of layers) {
    const zTop = zBottom + height;
    const last = steps.at(-1);
    if (last?.setback === setback) last.zTop = Math.max(last.zTop, zTop);
    else steps.push({ setback, zBottom, zTop });
  }
  return steps;
}

/**
 * 段の平面
 * @param b 建物
 * @param setback 後退量 [m]
 * @returns 平面
 */
export function stepOutline(b: SteppedBuilding, setback: number): StepOutline {
  if (b.footprintPolygon && b.footprintPolygon.length >= 3) {
    const ring = b.footprintPolygon.map(([x, y]): [number, number] => [x, y]);
    return { polygon: insetPolygonRingUniform(ring, setback) };
  }
  if (b.footprintShape === 'rounded_barrel') {
    return { polygon: buildRoundedBarrelPolygon(b.x, b.y, b.w - setback * 2, b.d - setback * 2) };
  }
  return { parts: b.collisionParts.map((p) => ({ ...p, w: p.w - setback * 2, d: p.d - setback * 2 })) };
}
