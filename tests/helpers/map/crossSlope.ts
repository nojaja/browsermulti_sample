import type { MapEdge, MapNode, TerrainCell } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../world/roadGraphWorld';

/** 1 チャンクの地形の横のセル数と、1 セルの長さ [m] */
const COLS = 8;
const CELL = 25;
/** 道路の中心の Y [m] */
export const ROAD_Y = 100;

/**
 * 南（+Y）へ一定の勾配で上る 200m 四方の地形
 * @param grade 勾配（1m あたりの高さ）
 * @returns 地形セル
 */
export function crossSlopeCells(grade: number): TerrainCell[] {
  return Array.from({ length: COLS * COLS }, (_, i) => ({
    z: 20 + Math.floor(i / COLS) * CELL * grade,
    slopeEast: true,
    slopeSouth: true,
  }));
}

/** 坂を横切る東西の道路（車道と両側の歩道） */
export const CROSS_NODES: MapNode[] = [gnode('W', 30, ROAD_Y), gnode('E', 170, ROAD_Y)];
export const CROSS_EDGES: MapEdge[] = [
  gedge('r', 'W', 'E', { roadProfile: 'R1_2L', sidewalkLeft: 'S1_STANDARD', sidewalkRight: 'S1_STANDARD' }),
];
