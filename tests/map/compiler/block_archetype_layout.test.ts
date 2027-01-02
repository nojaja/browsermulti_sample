import { describe, expect, it } from 'vitest';
import { compileCityBlocks } from '../../../src/map/compiler/BlockArchetypeBuilder';
import { type CompileContext, createRng } from '../../../src/map/compiler/CompilerTypes';
import { BIOME_INDEX, type BiomeId, type BlockArchetype, TileType, type TopologyAnchor } from '../../../src/map/MapTypes';
import { makeCompileContext } from '../../helpers/map/compileContextFixture';

/**
 * @param width マップの幅
 * @param height マップの高さ
 * @returns 公園タイルで初期化された街区コンパイル用マップ
 */
function makeContext(width: number, height: number): CompileContext {
  return makeCompileContext(width, height, { tile: TileType.PARK, height: 19, biome: 2 });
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
    // 街区矩形 x:3..9・y:2..8 の外は書き換えない（右隣の列や次の行へはみ出さない）
    const outside = Array.from(ctx.tiles.keys()).filter((i) => {
      const x = i % ctx.width;
      const y = Math.floor(i / ctx.width);
      return x < 3 || x > 9 || y < 2 || y > 8;
    });
    expect(
      outside.filter((i) => ctx.tiles[i] !== TileType.PARK || ctx.heights[i] !== 19 || ctx.elevatedTiles[i] !== 0),
    ).toEqual([]);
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

  it('幅・高さがちょうど 3 の敷地は街区として残す', () => {
    const ctx = makeContext(7, 7);
    const result = compileCityBlocks(ctx, [anchor(1, 1), anchor(5, 5)], { blocks: {} }, 1, 'shibuya');
    expect(result.map((b) => b.tileRect)).toEqual([{ x: 2, y: 2, w: 3, h: 3 }]);
  });

  it('幅 8 の埠頭倉庫は右端 1 列を空け、3 の倍数列を通路にする', () => {
    const ctx = makeContext(13, 11);
    compileCityBlocks(
      ctx,
      [anchor(2, 1), anchor(11, 9)],
      { blocks: { blk_shibuya_0_0: { archetype: 'pier_warehouse', biome: 'shibuya_neon', seed: 3 } } },
      1,
      'shibuya',
    );
    const rows = Array.from({ length: 7 }, (_, ly) =>
      Array.from({ length: 8 }, (_, lx) =>
        ctx.tiles[(ly + 2) * ctx.width + lx + 3] === TileType.BUILDING ? 'B' : '.',
      ).join(''),
    );
    expect(rows).toEqual(['........', ...Array<string>(4).fill('.BB.BB..'), '........', '........']);
  });

  it('建物の高さはバイオームの高さ範囲・乱数・街区バイアス・形状バイアスの和を 1..10 に収めた値', () => {
    const ctx = makeContext(14, 12);
    compileCityBlocks(
      ctx,
      [anchor(10, 9), anchor(2, 1)],
      { blocks: { blk_shibuya_0_0: { archetype: 'dense_alley', biome: 'shibuya_neon', seed: 17, heightBias: 1 } } },
      21,
      'shibuya',
    );
    // 渋谷ネオンの高さ範囲 4..7、街区バイアス +1、密集路地は -1。建物セルを行優先で 1 つずつ乱数を引く
    const rng = createRng(17);
    const cells = Array.from({ length: 49 }, (_, k) => ({ lx: k % 7, ly: Math.floor(k / 7) })).filter(
      ({ lx, ly }) => lx !== 3 && ly !== 3,
    );
    const expected = cells.map(() => Math.max(1, Math.min(10, 4 + Math.floor(rng() * 4) + 1 - 1)));
    expect(cells.map(({ lx, ly }) => ctx.heights[(ly + 2) * ctx.width + lx + 3])).toEqual(expected);
  });

  it('街区のバイオームは敷地中心タイルの値で決め、範囲外の値なら渋谷ネオンにする', () => {
    const ctx = makeContext(14, 12);
    ctx.biomes.fill(0);
    ctx.biomes[5 * ctx.width + 6] = 4;
    expect(compileCityBlocks(ctx, [anchor(10, 9), anchor(2, 1)], { blocks: {} }, 21, 'shibuya')[0]?.biome).toBe(
      'akiba_rail',
    );
    const unknown = makeContext(14, 12);
    unknown.biomes.fill(0);
    unknown.biomes[5 * unknown.width + 6] = 9;
    expect(compileCityBlocks(unknown, [anchor(10, 9), anchor(2, 1)], { blocks: {} }, 21, 'shibuya')[0]?.biome).toBe(
      'shibuya_neon',
    );
  });

  it.each<[BiomeId, BlockArchetype]>([
    ['imperial_moat', 'park_moat'],
    ['marunouchi_cbd', 'courtyard'],
    ['shibuya_neon', 'dense_alley'],
    ['shinjuku_west', 'tower_deck'],
    ['akiba_rail', 'dense_alley'],
    ['bunkyo_hill', 'courtyard'],
    ['ueno_shitamachi', 'dense_alley'],
    ['bay_warehouse', 'pier_warehouse'],
  ])('%s の最初の街区はバイオーム推奨形状の先頭 %s になる', (biome, archetype) => {
    const ctx = makeCompileContext(14, 12, { tile: TileType.PARK, height: 19, biome: BIOME_INDEX[biome] });
    const result = compileCityBlocks(ctx, [anchor(10, 9), anchor(2, 1)], { blocks: {} }, 21, 'shibuya');
    expect(result[0]?.biome).toBe(biome);
    expect(result[0]?.archetype).toBe(archetype);
  });

  it('同じ行で直前と同じ形状、または直近 2 街区と同じ形状になるときは、前行同列・直前と違う候補へ替える', () => {
    // 渋谷ネオンの候補は dense_alley・station_plaza・parking_lot を (列+行) で巡回する
    const ctx = makeContext(19, 19);
    const xs = [0, 6, 12, 18];
    const anchors = xs.flatMap((x) => [0, 6, 12, 18].map((y) => anchor(x, y)));
    const result = compileCityBlocks(
      ctx,
      anchors,
      {
        blocks: {
          blk_shibuya_1_0: { archetype: 'station_plaza', seed: 1 },
          blk_shibuya_2_0: { archetype: 'station_plaza', seed: 1 },
        },
      },
      5,
      'shibuya',
    );
    expect(result.map((b) => `${b.id.slice(12)}:${b.archetype}`)).toEqual([
      '0_0:dense_alley',
      '1_0:station_plaza',
      '2_0:station_plaza',
      // 行頭: 直近 2 街区が station_plaza と同じなので、前行同列 dense_alley と station_plaza 以外へ
      '0_1:parking_lot',
      // 直前と同じ parking_lot なので、前行同列 station_plaza と parking_lot 以外へ
      '1_1:dense_alley',
      '2_1:parking_lot',
      // 行頭は直前の行の最後と同じでも、その前と違えばそのまま
      '0_2:parking_lot',
      '1_2:dense_alley',
      '2_2:station_plaza',
    ]);
  });

  it('2 つ目の街区が行頭で直前の唯一の街区と同じ形状でも、その前の街区が無ければそのまま採る', () => {
    // 1 列 2 行。0 行目を station_plaza に固定し、1 行目の候補 (0+1)%3 も station_plaza になる
    const ctx = makeContext(7, 13);
    const result = compileCityBlocks(
      ctx,
      [anchor(0, 0), anchor(6, 6), anchor(0, 12)],
      { blocks: { blk_shibuya_0_0: { archetype: 'station_plaza', seed: 1 } } },
      5,
      'shibuya',
    );
    expect(result.map((b) => b.archetype)).toEqual(['station_plaza', 'station_plaza']);
  });
});
