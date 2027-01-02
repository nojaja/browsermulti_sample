import type { MapEdge, MapNode, TerrainCell } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../world/roadGraphWorld';

/** 地形の横のセル数（2 チャンク） */
const COLS = 16;

/**
 * セルの番号から標高を決めた 400m 四方の地形
 * @param z セル番号 → 標高
 * @returns 地形セル
 */
function cellsOf(z: (cx: number, cy: number) => number): TerrainCell[] {
  return Array.from({ length: COLS * COLS }, (_, i) => ({
    z: z(i % COLS, Math.floor(i / COLS)),
    slopeEast: true,
    slopeSouth: true,
  }));
}

/** 山の急斜面（東と南へ下り、段ごとに勾配が変わる） */
export const STEEP_HILL = cellsOf(
  (cx, cy) => 6 * Math.max(0, 12 - cx) + (cy % 3 === 0 ? 6 : 0) + 6 * Math.max(0, 9 - cy),
);
const wide: Partial<MapEdge> = {
  roadProfile: 'R2_4L',
  sidewalkLeft: 'S2_BOULEVARD',
  sidewalkRight: 'S2_BOULEVARD',
};
const narrow: Partial<MapEdge> = { ...wide, roadProfile: 'R1_2L', sidewalkRight: 'S1_STANDARD' };

/** 急斜面の道路（名前・ノード・エッジ） */
export const STEEP_ROADS: Array<[string, MapNode[], MapEdge[]]> = [
  [
    '折れ曲がる坂道',
    [gnode('A', 60, 60), gnode('B', 330, 340)],
    [
      gedge('e', 'A', 'B', {
        ...narrow,
        controlPoints: [
          [150, 200],
          [215, 215],
          [270, 290],
        ],
      }),
    ],
  ],
  [
    '急斜面の三叉路',
    [gnode('J', 200, 200), gnode('E', 340, 230), gnode('N', 215, 60), gnode('S', 205, 340)],
    [gedge('e', 'J', 'E', wide), gedge('n', 'J', 'N', wide), gedge('s', 'J', 'S', wide)],
  ],
  [
    '坂の途中の横断歩道',
    [gnode('W', 60, 180), gnode('X', 200, 185), gnode('E', 340, 190)],
    [gedge('w', 'W', 'X', narrow), gedge('e', 'X', 'E', narrow)],
  ],
];
