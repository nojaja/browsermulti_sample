import { describe, expect, it } from 'vitest';
import { compileCityBlocks } from '../src/map/compiler/BlockArchetypeBuilder';
import type { CompileContext } from '../src/map/compiler/CompilerTypes';
import { type BiomeId, type BlockArchetype, TileType, type TopologyAnchor } from '../src/map/MapTypes';

/**
 * @param width マップの幅
 * @param height マップの高さ
 * @returns 公園タイルで初期化された街区コンパイル用マップ
 */
function makeContext(width: number, height: number): CompileContext {
  const size = width * height;
  return {
    width,
    height,
    tileSize: 4,
    tiles: new Uint8Array(size).fill(TileType.PARK),
    heights: new Uint8Array(size).fill(19),
    baseElevations: new Uint8Array(size),
    slopeTiles: new Uint8Array(size),
    elevatedTiles: new Uint8Array(size),
    elevatedHeights: new Uint8Array(size),
    medianTiles: new Uint8Array(size),
    sidewalkStyles: new Uint8Array(size),
    biomes: new Uint8Array(size).fill(2),
    crosswalks: new Uint8Array(size),
    roadMask: new Uint8Array(size),
    roadArrows: new Uint8Array(size),
    stopLines: new Uint8Array(size),
    tunnelBlockers: new Uint8Array(size),
  };
}

/**
 * @param x アンカーの X 座標
 * @param y アンカーの Y 座標
 * @returns コンパイラに渡すアンカー
 */
function anchor(x: number, y: number): TopologyAnchor {
  return {
    id: `${x}_${y}`,
    name: 'Cell boundary',
    gridPos: { x, y },
    elevation: 0,
    biome: 'shibuya_neon',
    hasTrafficLight: false,
  };
}

const blocks: Array<{
  archetype: BlockArchetype;
  biome: BiomeId;
  bias: number;
  rows: string[];
  buildingHeights?: number[];
}> = [
  {
    archetype: 'park_moat',
    biome: 'imperial_moat',
    bias: 0,
    rows: ['~~~~~~~', '~ppppp~', '~ppppp~', '~ppppp~', '~ppppp~', '~ppppp~', '~~~~~~~'],
  },
  { archetype: 'park_moat', biome: 'shibuya_neon', bias: 0, rows: Array<string>(7).fill('ppppppp') },
  {
    archetype: 'courtyard',
    biome: 'shibuya_neon',
    bias: 20,
    rows: ['BBB.BBB', 'BBBBBBB', 'BB...BB', 'BB.p.BB', 'BB...BB', 'BBBBBBB', 'BBBBBBB'],
    buildingHeights: [10],
  },
  {
    archetype: 'parking_lot',
    biome: 'shibuya_neon',
    bias: 0,
    rows: ['B......', ...Array<string>(6).fill('.......')],
    buildingHeights: [2],
  },
  {
    archetype: 'dense_alley',
    biome: 'shibuya_neon',
    bias: -20,
    rows: ['BBB^BBB', 'BBB^BBB', 'BBB^BBB', '...^...', 'BBB^BBB', 'BBB^BBB', 'BBB^BBB'],
    buildingHeights: [1],
  },
  {
    archetype: 'tower_deck',
    biome: 'shibuya_neon',
    bias: -20,
    rows: ['^^^^^^^', ...Array<string>(5).fill('^BBBBB^'), '^^^^^^^'],
    buildingHeights: [7],
  },
  {
    archetype: 'station_plaza',
    biome: 'shibuya_neon',
    bias: 0,
    rows: ['.BBBBB.', ...Array<string>(6).fill('.......')],
    buildingHeights: [3],
  },
  {
    archetype: 'pier_warehouse',
    biome: 'bay_warehouse',
    bias: 0,
    rows: ['.......', ...Array<string>(4).fill('.BB.BB.'), '~~~~~~~', '~~~~~~~'],
    buildingHeights: [2],
  },
  {
    archetype: 'pier_warehouse',
    biome: 'shibuya_neon',
    bias: 0,
    rows: ['.......', ...Array<string>(4).fill('.BB.BB.'), '.......', '.......'],
    buildingHeights: [2],
  },
  {
    archetype: 'rooftop_cluster',
    biome: 'shibuya_neon',
    bias: 2,
    rows: ['BBB.BBB', 'BBB.BBB', 'BBB.BBB', 'BBB=BBB', 'BBB.BBB', 'BBB.BBB', 'BBB.BBB'],
    buildingHeights: [5],
  },
];

const glyphs = new Map<string, { tile: TileType; elevated: number; elevatedHeight: number }>([
  ['B', { tile: TileType.BUILDING, elevated: 0, elevatedHeight: 0 }],
  ['.', { tile: TileType.SIDEWALK, elevated: 0, elevatedHeight: 0 }],
  ['p', { tile: TileType.PARK, elevated: 0, elevatedHeight: 0 }],
  ['~', { tile: TileType.WATER, elevated: 0, elevatedHeight: 0 }],
  ['^', { tile: TileType.SIDEWALK, elevated: 3, elevatedHeight: 2 }],
  ['=', { tile: TileType.SIDEWALK, elevated: 3, elevatedHeight: 3 }],
]);

describe('街区の敷地形状と路面・高架', () => {
  it.each(blocks)('$archetype ($biome) の配置と高さを反映する', ({ archetype, biome, bias, rows, buildingHeights }) => {
    const ctx = makeContext(14, 12);
    const result = compileCityBlocks(
      ctx,
      [anchor(10, 9), anchor(2, 1)],
      {
        blocks: { blk_shibuya_0_0: { archetype, biome, seed: 17, heightBias: bias } },
      },
      21,
      'shibuya',
    );
    expect(result).toEqual([
      { id: 'blk_shibuya_0_0', tileRect: { x: 3, y: 2, w: 7, h: 7 }, archetype, biome, seed: 17, heightBias: bias },
    ]);
    const positions = rows.flatMap((row, y) =>
      Array.from(row, (glyph, x) => ({
        cell: (y + 2) * ctx.width + x + 3,
        expected: glyphs.get(glyph),
      })),
    );
    expect(
      positions.map(({ cell }) => ({
        tile: ctx.tiles[cell],
        elevated: ctx.elevatedTiles[cell],
        elevatedHeight: ctx.elevatedHeights[cell],
      })),
    ).toEqual(positions.map(({ expected }) => expected));
    expect(
      new Set(
        positions.filter(({ expected }) => expected?.tile === TileType.BUILDING).map(({ cell }) => ctx.heights[cell]),
      ),
    ).toEqual(new Set(buildingHeights));
    expect(
      new Set(
        positions.filter(({ expected }) => expected?.tile !== TileType.BUILDING).map(({ cell }) => ctx.heights[cell]),
      ),
    ).toEqual(new Set([0]));
    expect(ctx.heights[ctx.width + 3]).toBe(19);
    expect(ctx.heights[9 * ctx.width + 9]).toBe(19);
  });

  it('道路・歩道で塞がれた周縁を詰め、敷地内に残る道路・線路・装飾歩道も保持する', () => {
    const ctx = makeContext(16, 12);
    const leftEdge = 5 * ctx.width + 2;
    const bottomEdge = 8 * ctx.width + 6;
    const innerRoad = 4 * ctx.width + 4;
    const innerRail = 4 * ctx.width + 5;
    const innerSidewalk = 4 * ctx.width + 6;
    ctx.tiles[leftEdge] = TileType.ROAD;
    ctx.tiles[bottomEdge] = TileType.ROAD;
    ctx.sidewalkStyles[5 * ctx.width + 11] = 3;
    ctx.sidewalkStyles[2 * ctx.width + 6] = 2;
    ctx.tiles[innerRoad] = TileType.ROAD;
    ctx.tiles[innerRail] = TileType.RAIL;
    ctx.tiles[innerSidewalk] = TileType.SIDEWALK;
    ctx.sidewalkStyles[innerSidewalk] = 1;
    const result = compileCityBlocks(ctx, [anchor(12, 9), anchor(1, 1)], { blocks: {} }, 55, 'shibuya');
    expect(result[0]?.tileRect).toEqual({ x: 3, y: 3, w: 8, h: 5 });
    expect([ctx.tiles[innerRoad], ctx.tiles[innerRail], ctx.tiles[innerSidewalk]]).toEqual([
      TileType.ROAD,
      TileType.RAIL,
      TileType.SIDEWALK,
    ]);
    expect([ctx.heights[innerRoad], ctx.heights[innerRail], ctx.heights[innerSidewalk]]).toEqual([19, 19, 19]);
    expect(ctx.elevatedTiles[5 * ctx.width + 7]).toBe(3);
    expect(ctx.elevatedTiles[5 * ctx.width + 10]).toBe(0);
  });

  it('格子の重複・狭小セルを除き、行列別の種と同じ形状が続く場合の代替を選ぶ', () => {
    const ctx = makeContext(22, 15);
    const result = compileCityBlocks(
      ctx,
      [anchor(20, 12), anchor(0, 0), anchor(8, 6), anchor(2, 0), anchor(14, 6), anchor(2, 6)],
      {
        blocks: {
          blk_shibuya_1_0: { archetype: 'dense_alley', seed: 9 },
          blk_shibuya_2_0: { archetype: 'dense_alley', seed: 33 },
          blk_shibuya_3_1: { archetype: 'courtyard', seed: 8 },
        },
      },
      100,
      'shibuya',
    );
    expect(result.map(({ id, archetype, seed }) => [id, archetype, seed])).toEqual([
      ['blk_shibuya_1_0', 'dense_alley', 9],
      ['blk_shibuya_2_0', 'dense_alley', 33],
      ['blk_shibuya_3_0', 'station_plaza', 193],
      ['blk_shibuya_1_1', 'parking_lot', 228],
      ['blk_shibuya_2_1', 'dense_alley', 259],
      ['blk_shibuya_3_1', 'courtyard', 8],
    ]);
  });
});
