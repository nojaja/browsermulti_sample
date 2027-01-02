import { describe, expect, it } from 'vitest';
import type { CompileContext } from '../../../src/map/compiler/CompilerTypes';
import { drawElevatedLine, rasterizeAllRoads, resolveRoadsAndNodeBoxes } from '../../../src/map/compiler/RoadRasterizer';
import {
  type MedianStyle,
  type RoadProfile,
  type SidewalkPattern,
  TileType,
  type TopologyAnchor,
  type TopologyData,
  type TopologyRoad,
} from '../../../src/map/MapTypes';
import { makeCompileContext } from '../../helpers/map/compileContextFixture';

/**
 * 配列を 1 行 1 文字列（各セルを 16 進 1 桁）の格子表現へ変換する。
 * @param values タイル配列
 * @param width マップの幅
 * @returns 行ごとの文字列
 */
function grid(values: Uint8Array, width: number): string[] {
  const rows: string[] = [];
  for (let y = 0; y < values.length / width; y++) {
    rows.push(Array.from(values.subarray(y * width, (y + 1) * width), (v) => v.toString(16)).join(''));
  }
  return rows;
}

/**
 * 同じ行を指定回数並べた格子を作る。
 * @param row 行の文字列
 * @param count 行数
 * @returns 行の配列
 */
function rows(row: string, count: number): string[] {
  return Array.from({ length: count }, () => row);
}

/**
 * テスト用アンカーを作る。
 * @param id アンカー ID
 * @param x グリッド X
 * @param y グリッド Y
 * @returns アンカー
 */
function anchor(id: string, x: number, y: number): TopologyAnchor {
  return { id, name: id, gridPos: { x, y }, elevation: 0, biome: 'marunouchi_cbd', hasTrafficLight: false };
}

/** テスト用道路の任意設定 */
interface RoadOptions {
  /** 道路プロファイル */
  profile?: RoadProfile;
  /** 中央分離帯スタイル */
  median?: MedianStyle;
  /** 左歩道 */
  left?: SidewalkPattern;
  /** 右歩道 */
  right?: SidewalkPattern;
}

/**
 * テスト用道路エッジを作る。
 * @param from 始点アンカー ID
 * @param to 終点アンカー ID
 * @param opts 任意設定
 * @returns 道路エッジ
 */
function road(from: string, to: string, opts: RoadOptions = {}): TopologyRoad {
  return {
    id: `${from}-${to}`,
    from,
    to,
    roadProfile: opts.profile ?? 'R2_4L',
    medianStyle: opts.median ?? 'none',
    sidewalkLeft: opts.left ?? 'S1_STANDARD',
    sidewalkRight: opts.right ?? 'S1_STANDARD',
    elevation: 0,
    trafficDensity: 0,
    routingStyle: 'orthogonal_auto',
  };
}

/**
 * アンカーと道路から最小のトポロジーを作る。
 * @param anchors アンカー一覧
 * @param roads 道路一覧
 * @returns トポロジー
 */
function topology(anchors: TopologyAnchor[], roads: TopologyRoad[]): TopologyData {
  return {
    version: '2.0',
    gridSize: { width: 0, height: 0 },
    chunkSize: 16,
    tileMeters: 4,
    anchors,
    roads,
    elevatedNetworks: [],
    zones: [],
  };
}

/**
 * アンカー ID マップを作る。
 * @param anchors アンカー一覧
 * @returns ID → アンカー
 */
function byId(anchors: TopologyAnchor[]): Map<string, TopologyAnchor> {
  return new Map(anchors.map((a) => [a.id, a]));
}

/**
 * 公園で埋めたマップへ道路群をラスタライズする（ノードボックス算出・短区間フォールバック込み）。
 * @param width マップの幅
 * @param height マップの高さ
 * @param anchors アンカー一覧
 * @param roads 道路一覧
 * @returns ラスタライズ後のコンテキスト
 */
function rasterize(width: number, height: number, anchors: TopologyAnchor[], roads: TopologyRoad[]): CompileContext {
  const ctx = makeCompileContext(width, height, { tile: TileType.PARK, height: 5 });
  const map = byId(anchors);
  const { resolvedRoads, nodeBox } = resolveRoadsAndNodeBoxes(topology(anchors, roads), map);
  rasterizeAllRoads(ctx, resolvedRoads, map, nodeBox);
  return ctx;
}

/**
 * 中央分離帯が置かれたセルを "x,y" の一覧で返す。
 * @param ctx コンテキスト
 * @returns セル座標の一覧
 */
function medianCells(ctx: CompileContext): string[] {
  const cells: string[] = [];
  ctx.medianTiles.forEach((v, i) => {
    if (v !== 0) cells.push(`${i % ctx.width},${Math.floor(i / ctx.width)}`);
  });
  return cells;
}

describe('RoadRasterizer: 水平道路の断面', () => {
  const anchors = [anchor('a', 0, 3), anchor('b', 9, 3)];

  it('東向きは負側(上)に左歩道・正側(下)に右歩道（アーケード屋根付き）を置き、車線矢印と高さを設定する', () => {
    const ctx = rasterize(10, 8, anchors, [road('a', 'b', { left: 'S1_STANDARD', right: 'S4_ARCADE' })]);
    expect(grid(ctx.tiles, 10)).toEqual([
      '0000000000',
      ...rows('1111111111', 4),
      '0000000000',
      ...rows('3333333333', 2),
    ]);
    expect(grid(ctx.roadArrows, 10)).toEqual([
      '0000000000',
      ...rows('2222222222', 2),
      ...rows('8888888888', 2),
      ...rows('0000000000', 3),
    ]);
    expect(grid(ctx.sidewalkStyles, 10)).toEqual([
      '1111111111',
      ...rows('0000000000', 4),
      '4444444444',
      ...rows('0000000000', 2),
    ]);
    expect(grid(ctx.elevatedTiles, 10)).toEqual([...rows('0000000000', 5), '3333333333', ...rows('0000000000', 2)]);
    expect(grid(ctx.elevatedHeights, 10)).toEqual([...rows('0000000000', 5), '2222222222', ...rows('0000000000', 2)]);
    expect(grid(ctx.heights, 10)).toEqual([...rows('0000000000', 6), ...rows('5555555555', 2)]);
    expect(medianCells(ctx)).toEqual([]);
  });

  it('西向きは左右歩道の配置が入れ替わり、車線矢印はグリッド基準のまま変わらない', () => {
    const ctx = rasterize(10, 8, anchors, [road('b', 'a', { left: 'S1_STANDARD', right: 'S4_ARCADE' })]);
    expect(grid(ctx.sidewalkStyles, 10)).toEqual([
      '4444444444',
      ...rows('0000000000', 4),
      '1111111111',
      ...rows('0000000000', 2),
    ]);
    expect(grid(ctx.elevatedTiles, 10)).toEqual(['3333333333', ...rows('0000000000', 7)]);
    expect(grid(ctx.roadArrows, 10)).toEqual([
      '0000000000',
      ...rows('2222222222', 2),
      ...rows('8888888888', 2),
      ...rows('0000000000', 3),
    ]);
  });
});

describe('RoadRasterizer: 垂直道路の断面', () => {
  const anchors = [anchor('a', 4, 1), anchor('b', 4, 7)];
  const opts: RoadOptions = { profile: 'R1_2L', left: 'S2_BOULEVARD', right: 'S1_STANDARD' };

  it.each([
    {
      label: '南向きは負側(左)に右歩道・正側(右)に幅 2 の左歩道を置き、上り/下り矢印を付ける',
      from: 'a',
      to: 'b',
      expectedTiles: ['333333333', ...rows('330110033', 7), '333333333'],
      expectedSidewalk: ['000000000', ...rows('001002200', 7), '000000000'],
    },
    {
      label: '北向きは左右歩道の配置が入れ替わる',
      from: 'b',
      to: 'a',
      expectedTiles: ['333333333', ...rows('300110333', 7), '333333333'],
      expectedSidewalk: ['000000000', ...rows('022001000', 7), '000000000'],
    },
  ])('$label', ({ from, to, expectedTiles, expectedSidewalk }) => {
    const ctx = rasterize(9, 9, anchors, [road(from, to, opts)]);
    expect(grid(ctx.tiles, 9)).toEqual(expectedTiles);
    expect(grid(ctx.sidewalkStyles, 9)).toEqual(expectedSidewalk);
    expect(grid(ctx.roadArrows, 9)).toEqual(['000000000', ...rows('000140000', 7), '000000000']);
  });
});

describe('RoadRasterizer: マップ端のクリップ', () => {
  it('左端からはみ出す車線・歩道は描かず、前の行の右端へ回り込まない', () => {
    const ctx = rasterize(6, 6, [anchor('a', 0, 0), anchor('b', 0, 4)], [road('a', 'b')]);
    expect(grid(ctx.tiles, 6)).toEqual([...rows('110333', 5), '333333']);
    expect(grid(ctx.roadArrows, 6)).toEqual([...rows('440000', 5), '000000']);
    expect(grid(ctx.sidewalkStyles, 6)).toEqual([...rows('001000', 5), '000000']);
  });

  it('右端からはみ出す車線・歩道は描かず、次の行の左端へ回り込まない', () => {
    const ctx = rasterize(6, 6, [anchor('a', 5, 1), anchor('b', 5, 4)], [road('a', 'b')]);
    expect(grid(ctx.tiles, 6)).toEqual(['333333', ...rows('330111', 4), '333333']);
    expect(grid(ctx.roadArrows, 6)).toEqual(['000000', ...rows('000114', 4), '000000']);
    expect(grid(ctx.sidewalkStyles, 6)).toEqual(['000000', ...rows('001000', 4), '000000']);
  });

  it('既存の道路タイルは後から描く道路の歩道で上書きされない', () => {
    const anchors = [anchor('a', 0, 3), anchor('b', 9, 3), anchor('c', 4, 0), anchor('d', 4, 7)];
    const ctx = rasterize(10, 8, anchors, [road('a', 'b'), road('c', 'd', { profile: 'R1_1L' })]);
    // 垂直道路(幅1)の歩道 x=3,5 は水平道路の車線 y=1..4 を上書きしない
    expect(grid(ctx.tiles, 10)).toEqual([
      '0000100000',
      ...rows('1111111111', 4),
      '0000100000',
      ...rows('3330103333', 2),
    ]);
  });
});

describe('RoadRasterizer: 中央分離帯', () => {
  it('幅 5 の分離帯道路は交差点コア+セットバック外の中央線だけに分離帯を置き、中央線には矢印を付けない', () => {
    const ctx = rasterize(
      16,
      11,
      [anchor('a', 1, 5), anchor('b', 14, 5)],
      [road('a', 'b', { profile: 'R3_4L_MED', median: 'planted_trees' })],
    );
    expect(medianCells(ctx)).toEqual(['5,5', '6,5', '7,5', '8,5', '9,5', '10,5']);
    expect(ctx.medianTiles[5 * 16 + 5]).toBe(1);
    expect(grid(ctx.roadArrows, 16)).toEqual([
      ...rows('0000000000000000', 3),
      ...rows('0222222222222220', 2),
      '0000000000000000',
      ...rows('0888888888888880', 2),
      ...rows('0000000000000000', 3),
    ]);
    expect(grid(ctx.tiles, 16)[5]).toBe('3111111111111113');
  });

  it('幅 7 の分離帯道路にも分離帯コードを置く', () => {
    const ctx = rasterize(
      16,
      13,
      [anchor('a', 1, 6), anchor('b', 14, 6)],
      [road('a', 'b', { profile: 'R4_6L_MED', median: 'guardrail_lights' })],
    );
    expect(medianCells(ctx)).toEqual(['5,6', '6,6', '7,6', '8,6', '9,6', '10,6']);
    expect(ctx.medianTiles[6 * 16 + 7]).toBe(2);
  });

  it('幅 4 の道路は分離帯スタイルがあっても分離帯を置かず中央線にも矢印を付ける', () => {
    const ctx = rasterize(
      16,
      11,
      [anchor('a', 1, 5), anchor('b', 14, 5)],
      [road('a', 'b', { profile: 'R2_4L', median: 'planted_trees' })],
    );
    expect(medianCells(ctx)).toEqual([]);
    expect(grid(ctx.roadArrows, 16)[5]).toBe('0888888888888880');
  });

  it('水平分離帯道路のセットバックは両端アンカーに接続する垂直道路の幅(wBox)で広がる', () => {
    const anchors = [anchor('a', 1, 5), anchor('b', 14, 5), anchor('c', 1, 0), anchor('d', 14, 10)];
    const ctx = rasterize(16, 11, anchors, [
      road('a', 'b', { profile: 'R3_4L_MED', median: 'planted_trees' }),
      road('a', 'c'),
      road('b', 'd'),
    ]);
    expect(medianCells(ctx)).toEqual(['6,5', '7,5', '8,5', '9,5']);
  });

  it('垂直分離帯道路のセットバックは両端アンカーに接続する水平道路の幅(hBox)で広がる', () => {
    const anchors = [anchor('a', 5, 1), anchor('b', 5, 14), anchor('c', 0, 1), anchor('d', 10, 14)];
    const ctx = rasterize(11, 16, anchors, [
      road('a', 'b', { profile: 'R3_4L_MED', median: 'planted_trees' }),
      road('a', 'c'),
      road('b', 'd'),
    ]);
    expect(medianCells(ctx)).toEqual(['5,6', '5,7', '5,8', '5,9']);
    // 垂直道路は上り(x=3,4)・中央線 x=5 は矢印なし・下り(x=6,7)
    expect(grid(ctx.roadArrows, 11)[7]).toBe('00011044000');
  });
});

describe('resolveRoadsAndNodeBoxes', () => {
  it('6 タイル未満の分離帯道路(R3/R4)は分離帯なし R2_4L へ置き換え、他の属性は保つ', () => {
    const anchors = [anchor('a', 2, 2), anchor('b', 4, 3)];
    const r3 = road('a', 'b', { profile: 'R3_4L_MED', median: 'planted_trees', left: 'S3_COMMERCIAL' });
    const r4 = road('a', 'b', { profile: 'R4_6L_MED', median: 'guardrail_lights' });
    const { resolvedRoads } = resolveRoadsAndNodeBoxes(topology(anchors, [r3, r4]), byId(anchors));
    expect(resolvedRoads[0]).toEqual({ ...r3, roadProfile: 'R2_4L', medianStyle: 'none' });
    expect(resolvedRoads[1]).toEqual({ ...r4, roadProfile: 'R2_4L', medianStyle: 'none' });
  });

  it('分離帯なしプロファイルの短区間道路は変更しない', () => {
    const anchors = [anchor('a', 2, 2), anchor('b', 4, 3)];
    const roads = [road('a', 'b', { profile: 'R1_2L' }), road('a', 'b', { profile: 'R2_4L', median: 'planted_trees' })];
    const { resolvedRoads } = resolveRoadsAndNodeBoxes(topology(anchors, roads), byId(anchors));
    expect(resolvedRoads).toEqual(roads);
  });

  it('マンハッタン距離がちょうど 6 の分離帯道路はフォールバックしない', () => {
    const anchors = [anchor('a', 2, 2), anchor('b', 5, 5), anchor('c', 0, 0), anchor('d', 6, 0)];
    const roads = [road('a', 'b', { profile: 'R3_4L_MED' }), road('c', 'd', { profile: 'R4_6L_MED' })];
    const { resolvedRoads } = resolveRoadsAndNodeBoxes(topology(anchors, roads), byId(anchors));
    expect(resolvedRoads).toEqual(roads);
  });

  it('アンカーが見つからない道路はそのまま返し、ノードボックスも変えない', () => {
    const anchors = [anchor('a', 0, 0)];
    const roads = [road('a', 'missing', { profile: 'R3_4L_MED' })];
    const { resolvedRoads, nodeBox } = resolveRoadsAndNodeBoxes(topology(anchors, roads), byId(anchors));
    expect(resolvedRoads[0]).toBe(roads[0]);
    expect(nodeBox.get('a')).toEqual({ wBox: 2, hBox: 2 });
  });

  it('水平道路は両端の hBox、垂直道路は両端の wBox を道路幅まで広げる（縮めない）', () => {
    const anchors = [anchor('a', 2, 5), anchor('b', 8, 5), anchor('c', 4, 1), anchor('d', 4, 9), anchor('e', 9, 9)];
    const roads = [road('a', 'b'), road('c', 'd', { profile: 'R4_6L_MED' }), road('d', 'e', { profile: 'R1_1L' })];
    const { nodeBox } = resolveRoadsAndNodeBoxes(topology(anchors, roads), byId(anchors));
    expect(nodeBox.get('a')).toEqual({ wBox: 2, hBox: 4 });
    expect(nodeBox.get('b')).toEqual({ wBox: 2, hBox: 4 });
    expect(nodeBox.get('c')).toEqual({ wBox: 7, hBox: 2 });
    expect(nodeBox.get('d')).toEqual({ wBox: 7, hBox: 2 });
    expect(nodeBox.get('e')).toEqual({ wBox: 2, hBox: 2 });
  });

  it('|dx| と |dy| が等しい斜め道路は水平扱い（hBox を広げる）', () => {
    const anchors = [anchor('a', 0, 0), anchor('b', 3, 3)];
    const { nodeBox } = resolveRoadsAndNodeBoxes(topology(anchors, [road('a', 'b')]), byId(anchors));
    expect(nodeBox.get('a')).toEqual({ wBox: 2, hBox: 4 });
    expect(nodeBox.get('b')).toEqual({ wBox: 2, hBox: 4 });
  });

  it('アンカー一覧にないノードはボックスを持たず、その道路はボックス算出から除く', () => {
    const anchors = [anchor('a', 0, 0), anchor('b', 6, 0)];
    const { nodeBox } = resolveRoadsAndNodeBoxes(topology([anchors[0]], [road('a', 'b')]), byId(anchors));
    expect([...nodeBox.keys()]).toEqual(['a']);
    expect(nodeBox.get('a')).toEqual({ wBox: 2, hBox: 2 });
  });
});

describe('drawElevatedLine', () => {
  /**
   * 6x4 のマップに高架線を描く。
   * @param from 始点
   * @param to 終点
   * @param rail 線路タイルも置くか
   * @returns 高架種別・高架高さ・基本タイルの各配列
   */
  function draw(from: [number, number], to: [number, number], rail: boolean) {
    const elevated = new Uint8Array(24);
    const heights = new Uint8Array(24);
    const tiles = new Uint8Array(24).fill(TileType.PARK);
    drawElevatedLine(6, 4, from[0], from[1], to[0], to[1], 7, 3, elevated, heights, rail, tiles);
    return { elevated: grid(elevated, 6), heights: grid(heights, 6), tiles: grid(tiles, 6) };
  }

  it('斜め線分を四捨五入で補間し、高架種別・高さ・線路タイルを設定する', () => {
    const out = draw([0, 0], [4, 2], true);
    expect(out.elevated).toEqual(['700000', '077000', '000770', '000000']);
    expect(out.heights).toEqual(['300000', '033000', '000330', '000000']);
    expect(out.tiles).toEqual(['533333', '355333', '333553', '333333']);
  });

  it.each([
    {
      label: '逆向きの線分も同じセルを通る',
      from: [4, 2] as [number, number],
      to: [0, 0] as [number, number],
      expected: ['700000', '077000', '000770', '000000'],
    },
    {
      label: '始点と終点が同じなら 1 セルだけ描く',
      from: [2, 2] as [number, number],
      to: [2, 2] as [number, number],
      expected: ['000000', '000000', '007000', '000000'],
    },
  ])('$label', ({ from, to, expected }) => {
    expect(draw(from, to, false).elevated).toEqual(expected);
  });

  it('線路フラグなしでは基本タイルを変えない', () => {
    expect(draw([0, 0], [4, 2], false).tiles).toEqual(rows('333333', 4));
  });

  it('左右にはみ出す区間は描かず、隣の行へ回り込まない', () => {
    expect(draw([-2, 1], [7, 1], false).elevated).toEqual(['000000', '777777', '000000', '000000']);
  });

  it('上下にはみ出す区間は描かない', () => {
    expect(draw([1, -1], [1, 4], false).elevated).toEqual(rows('070000', 4));
  });
});
