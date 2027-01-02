import { describe, expect, it } from 'vitest';
import type { CompileContext } from '../../../src/map/compiler/CompilerTypes';
import {
  applyTopologyZones,
  assignBaseElevationsAndBiomes,
  buildIntersectionsAndTrafficLights,
  computeRoadMasksAndSlopes,
} from '../../../src/map/compiler/TopologyZoneAndIntersection';
import {
  type BiomeId,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
  type TopologyAnchor,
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
 * 格子表現から配列へ値を書き込む。
 * @param target 書き込み先の配列
 * @param rows 行ごとの文字列（各セルは 16 進 1 桁）
 */
function paint(target: Uint8Array, rows: string[]): void {
  const width = rows[0]?.length ?? 0;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) target[y * width + x] = Number.parseInt(row[x] ?? '0', 16);
  });
}

/**
 * テスト用アンカーを作る。
 * @param id アンカー ID
 * @param x グリッド X
 * @param y グリッド Y
 * @param extra 上書きする属性
 * @returns アンカー
 */
function anchor(id: string, x: number, y: number, extra: Partial<TopologyAnchor> = {}): TopologyAnchor {
  return { id, name: id, gridPos: { x, y }, elevation: 0, biome: 'marunouchi_cbd', hasTrafficLight: false, ...extra };
}

/**
 * 標高とバイオームを指定したアンカーを作る。
 * @param id アンカー ID
 * @param x グリッド X
 * @param y グリッド Y
 * @param elevation 標高レベル
 * @param biome バイオーム
 * @returns アンカー
 */
function biomeAnchor(id: string, x: number, y: number, elevation: 0 | 1 | 2, biome: BiomeId): TopologyAnchor {
  return anchor(id, x, y, { elevation, biome });
}

/**
 * 全タイルを道路以外（公園）で埋めた交差点用のコンテキストを作る。
 * @param width マップの幅
 * @param height マップの高さ
 * @returns コンパイルコンテキスト
 */
function parkContext(width: number, height: number): CompileContext {
  return makeCompileContext(width, height, { tile: TileType.PARK, height: 5 });
}

describe('assignBaseElevationsAndBiomes: 4x4 粗グリッドの最近傍割り当て', () => {
  it('アンカーが無ければ何も書き換えない', () => {
    const ctx = makeCompileContext(4, 4, { biome: 3 });
    assignBaseElevationsAndBiomes(ctx, []);
    expect(grid(ctx.biomes, 4)).toEqual(['3333', '3333', '3333', '3333']);
  });

  it('各 4x4 セルの中心に最も近いアンカーの標高とバイオームで塗る（幅が 4 の倍数）', () => {
    const ctx = makeCompileContext(8, 8);
    // セル中心は (2,2) (6,2) (2,6) (6,6)。中心から少しずれた位置のアンカーでも最近傍で決まる
    assignBaseElevationsAndBiomes(ctx, [
      biomeAnchor('a', 1, 1, 1, 'shibuya_neon'),
      biomeAnchor('b', 7, 1, 2, 'akiba_rail'),
      biomeAnchor('c', 1, 7, 0, 'bay_warehouse'),
      biomeAnchor('d', 7, 7, 1, 'bunkyo_hill'),
    ]);
    expect(grid(ctx.biomes, 8)).toEqual([
      '22224444',
      '22224444',
      '22224444',
      '22224444',
      '77775555',
      '77775555',
      '77775555',
      '77775555',
    ]);
    expect(grid(ctx.baseElevations, 8)).toEqual([
      '11112222',
      '11112222',
      '11112222',
      '11112222',
      '00001111',
      '00001111',
      '00001111',
      '00001111',
    ]);
  });

  it('端の欠けたセルは幅・高さの内側だけを塗り、次の行へはみ出さない', () => {
    const ctx = makeCompileContext(6, 6, { biome: 9 });
    assignBaseElevationsAndBiomes(ctx, [
      biomeAnchor('a', 2, 2, 1, 'shibuya_neon'),
      biomeAnchor('b', 6, 2, 2, 'akiba_rail'),
      biomeAnchor('c', 2, 6, 0, 'bay_warehouse'),
      biomeAnchor('d', 6, 6, 1, 'bunkyo_hill'),
    ]);
    expect(grid(ctx.biomes, 6)).toEqual(['222244', '222244', '222244', '222244', '777755', '777755']);
  });

  it.each([
    // 中心 (2,2) から a は距離 1、b は距離 1.5。中心を左上 (0,0) や (-2,-2) とすると b が近くなる
    { label: 'セル中心はセル左上から +2 の位置で判定する（X 方向）', a: [3, 2], b: [0.5, 2], row: '2222' },
    // 中心 (2,2) から a は距離 1、b は距離 1.5（Y 方向）
    { label: 'セル中心はセル左上から +2 の位置で判定する（Y 方向）', a: [2, 3], b: [2, 0.5], row: '2222' },
    // 中心 (2,2): a は (dx,dy)=(0,3) で距離 9、b は (2,2) で距離 8。差の二乗の差では a が近くなる
    { label: '距離は X・Y の二乗和で比べる', a: [2, 5], b: [4, 4], row: '4444' },
    { label: '同距離なら先のアンカーを採る', a: [1, 2], b: [3, 2], row: '2222' },
  ])('$label', ({ a, b, row }) => {
    const ctx = makeCompileContext(4, 4);
    assignBaseElevationsAndBiomes(ctx, [
      biomeAnchor('a', a[0], a[1], 1, 'shibuya_neon'),
      biomeAnchor('b', b[0], b[1], 2, 'akiba_rail'),
    ]);
    expect(grid(ctx.biomes, 4)[0]).toBe(row);
  });
});

describe('applyTopologyZones: ポリゴン内タイルの上書き', () => {
  it('タイル中心がポリゴン内にあるタイルだけを、境界の行・列まで含めて上書きする', () => {
    const ctx = makeCompileContext(6, 5);
    applyTopologyZones(ctx, [
      {
        id: 'z',
        biome: 'bay_warehouse',
        baseElevation: 2,
        polygon: [
          [1, 1],
          [4, 1],
          [4, 4],
          [1, 4],
        ],
      },
    ]);
    expect(grid(ctx.biomes, 6)).toEqual(['000000', '077700', '077700', '077700', '000000']);
    expect(grid(ctx.baseElevations, 6)).toEqual(['000000', '022200', '022200', '022200', '000000']);
  });

  it('半端な座標のポリゴンはタイル中心（+0.5）で内外を判定する', () => {
    const ctx = makeCompileContext(5, 3);
    applyTopologyZones(ctx, [
      {
        id: 'z',
        biome: 'akiba_rail',
        baseElevation: 1,
        polygon: [
          [1.2, 0.4],
          [3.2, 0.4],
          [3.2, 3],
          [1.2, 3],
        ],
      },
    ]);
    // 中心 1.5・2.5 は内側、3.5 は外側。y も 0.5 から内側
    expect(grid(ctx.biomes, 5)).toEqual(['04400', '04400', '04400']);
  });

  it('マップの左右からはみ出すポリゴンでも隣の行へ回り込んで書き込まない', () => {
    const ctx = makeCompileContext(4, 3);
    applyTopologyZones(ctx, [
      {
        id: 'z',
        biome: 'akiba_rail',
        baseElevation: 1,
        polygon: [
          [-3, 1],
          [2, 1],
          [2, 2],
          [-3, 2],
        ],
      },
    ]);
    expect(grid(ctx.biomes, 4)).toEqual(['0000', '4400', '0000']);
    const right = makeCompileContext(4, 3);
    applyTopologyZones(right, [
      {
        id: 'z',
        biome: 'akiba_rail',
        baseElevation: 1,
        polygon: [
          [2, 1],
          [8, 1],
          [8, 2],
          [2, 2],
        ],
      },
    ]);
    expect(grid(right.biomes, 4)).toEqual(['0000', '0044', '0000']);
  });
});

describe('buildIntersectionsAndTrafficLights: 交差点コア・横断歩道・停止線', () => {
  it('交差点矩形を中央分離帯なしの道路で塗り、外周の道路タイルに横断歩道、進入方向の矢印に停止線を引く', () => {
    const ctx = parkContext(9, 8);
    paint(ctx.tiles, [
      '222212222',
      '222212222',
      '222212222',
      '111111111',
      '111111111',
      '222212222',
      '222212222',
      '222212222',
    ]);
    paint(ctx.medianTiles, [
      '000000000',
      '000000000',
      '000000000',
      '000010000',
      '000010000',
      '000000000',
      '000000000',
      '000000000',
    ]);
    // 上から下り（DOWN）、下から上り（UP）、左から右へ（RIGHT）、右から左へ（LEFT）
    const arrows = new Uint8Array(72);
    arrows[2 * 9 + 4] = ROAD_ARROW_DOWN;
    arrows[6 * 9 + 4] = ROAD_ARROW_UP | ROAD_ARROW_DOWN;
    arrows[3 * 9 + 2] = ROAD_ARROW_RIGHT;
    arrows[4 * 9 + 2] = ROAD_ARROW_LEFT;
    arrows[3 * 9 + 6] = ROAD_ARROW_UP;
    arrows[4 * 9 + 6] = ROAD_ARROW_LEFT;
    ctx.roadArrows.set(arrows);
    const zones = buildIntersectionsAndTrafficLights(ctx, [anchor('n', 4, 4)], new Map([['n', { wBox: 3, hBox: 3 }]]));
    expect(zones).toEqual([]);
    expect(grid(ctx.tiles, 9)).toEqual([
      '222212222',
      '222212222',
      '222212222',
      '111111111',
      '111111111',
      '222111222',
      '222212222',
      '222212222',
    ]);
    expect(grid(ctx.heights, 9)).toEqual([
      '555555555',
      '555555555',
      '555555555',
      '555000555',
      '555000555',
      '555000555',
      '555555555',
      '555555555',
    ]);
    expect(grid(ctx.medianTiles, 9)).toEqual([
      '000000000',
      '000000000',
      '000000000',
      '000000000',
      '000000000',
      '000000000',
      '000000000',
      '000000000',
    ]);
    expect(grid(ctx.crosswalks, 9)).toEqual([
      '000000000',
      '000000000',
      '000010000',
      '001000100',
      '001000100',
      '000000000',
      '000010000',
      '000000000',
    ]);
    expect(grid(ctx.stopLines, 9)).toEqual([
      '000000000',
      '000000000',
      '000010000',
      '001000000',
      '000000100',
      '000000000',
      '000010000',
      '000000000',
    ]);
  });

  it('幅 1 の交差点では矢印がなくても上下の横断歩道に停止線を引き、高さ 1 なら左右に引く', () => {
    const ctx = parkContext(5, 5);
    paint(ctx.tiles, ['00100', '00100', '00100', '00100', '00100']);
    buildIntersectionsAndTrafficLights(ctx, [anchor('v', 2, 2)], new Map([['v', { wBox: 1, hBox: 2 }]]));
    // 矩形は y:1..2。上 (2,0) と下 (2,3) に横断歩道と停止線
    expect(grid(ctx.crosswalks, 5)).toEqual(['00100', '00000', '00000', '00100', '00000']);
    expect(grid(ctx.stopLines, 5)).toEqual(['00100', '00000', '00000', '00100', '00000']);
    const tiles = grid(ctx.tiles, 5);
    expect(tiles).toEqual(['00100', '00100', '00100', '00100', '00100']);

    const h = parkContext(5, 5);
    paint(h.tiles, ['00000', '00000', '11111', '00000', '00000']);
    buildIntersectionsAndTrafficLights(h, [anchor('h', 2, 2)], new Map([['h', { wBox: 2, hBox: 1 }]]));
    expect(grid(h.crosswalks, 5)).toEqual(['00000', '00000', '10010', '00000', '00000']);
    expect(grid(h.stopLines, 5)).toEqual(['00000', '00000', '10010', '00000', '00000']);
  });

  it('幅・高さが 2 以上の交差点は矢印のない横断歩道に停止線を引かない', () => {
    const ctx = parkContext(6, 6);
    ctx.tiles.fill(TileType.ROAD);
    buildIntersectionsAndTrafficLights(ctx, [anchor('n', 3, 3)], new Map([['n', { wBox: 2, hBox: 2 }]]));
    expect(grid(ctx.crosswalks, 6)).toEqual(['000000', '001100', '010010', '010010', '001100', '000000']);
    expect(grid(ctx.stopLines, 6)).toEqual(['000000', '000000', '000000', '000000', '000000', '000000']);
  });

  it('交差点矩形は中心から幅の半分だけ左上に寄せ、マップ外周 1 タイルの内側に収める', () => {
    const ctx = parkContext(7, 6);
    buildIntersectionsAndTrafficLights(
      ctx,
      [anchor('a', 5, 1), anchor('b', 1, 4)],
      new Map([
        ['a', { wBox: 4, hBox: 3 }],
        ['b', { wBox: 2, hBox: 4 }],
      ]),
    );
    // a: x 3..5（右端は width-2 で打ち切り）・y 1..3（上端は 1 で打ち切り）。b: x 1..2・y 2..4（下端は height-2 で打ち切り）
    expect(grid(ctx.tiles, 7)).toEqual(['3333333', '3331113', '3111113', '3111113', '3113333', '3333333']);
  });

  it('マップ外のアンカーでも範囲外や隣の行へ横断歩道を書き込まない', () => {
    const ctx = parkContext(5, 5);
    ctx.tiles.fill(TileType.ROAD);
    buildIntersectionsAndTrafficLights(
      ctx,
      [anchor('r', 12, 2), anchor('d', 2, 12)],
      new Map([
        ['r', { wBox: 1, hBox: 1 }],
        ['d', { wBox: 1, hBox: 1 }],
      ]),
    );
    // r の矩形は空（x 12..3）。右隣 (4,2) は範囲内なので引くが、左隣 (11,2) は範囲外として捨てる。d も同様に (2,4) だけ
    expect(grid(ctx.crosswalks, 5)).toEqual(['00000', '00000', '00001', '00000', '00100']);
  });

  it('外周 1 タイル目に接する交差点は、マップ端（0 列・0 行）の道路にも横断歩道を引く', () => {
    const ctx = parkContext(4, 4);
    ctx.tiles.fill(TileType.ROAD);
    buildIntersectionsAndTrafficLights(ctx, [anchor('n', 1, 1)], new Map([['n', { wBox: 1, hBox: 1 }]]));
    expect(grid(ctx.crosswalks, 4)).toEqual(['0100', '1010', '0100', '0000']);
  });

  it('ボックス未登録のアンカーは無視し、信号機付きアンカーにはゾーンを生成する', () => {
    const ctx = parkContext(10, 10);
    const zones = buildIntersectionsAndTrafficLights(
      ctx,
      [anchor('none', 3, 3, { hasTrafficLight: true }), anchor('tl', 5, 2, { hasTrafficLight: true })],
      new Map([['tl', { wBox: 3, hBox: 2 }]]),
    );
    expect(grid(ctx.tiles, 10).filter((row) => row.includes('1'))).toEqual(['3333111333', '3333111333']);
    // 矩形 x:4..6, y:1..2、タイル 4m
    expect(zones).toEqual([{ id: 'tl_tl', x: 22, y: 8, radius: 13, cycleSec: 12, phaseOffsetSec: 2 }]);
  });
});

describe('computeRoadMasksAndSlopes: 4近傍マスク・矢印補完・スロープ', () => {
  it('道路の 4 近傍を上=1・右=2・下=4・左=8 のマスクにし、未設定の矢印を同じ向きで補う', () => {
    const ctx = parkContext(5, 5);
    paint(ctx.tiles, ['00000', '01110', '01000', '01000', '00000']);
    ctx.roadArrows[1 * 5 + 3] = ROAD_ARROW_UP;
    computeRoadMasksAndSlopes(ctx);
    expect(grid(ctx.roadMask, 5)).toEqual(['00000', '06a80', '05000', '01000', '00000']);
    expect(grid(ctx.roadArrows, 5)).toEqual(['00000', '06a10', '05000', '01000', '00000']);
  });

  it('外周の行・列は評価せず、右端や下端の道路にマスクを付けない', () => {
    const ctx = parkContext(4, 4);
    paint(ctx.tiles, ['0001', '0011', '0010', '1110']);
    computeRoadMasksAndSlopes(ctx);
    // 内側の (2,1)・(2,2) だけを評価する。(3,1)・(3,0)・最下行の道路は 0 のまま
    expect(grid(ctx.roadMask, 4)).toEqual(['0000', '0060', '0050', '0000']);
  });

  it('自分より高い隣接道路のうち最初（上・右・下・左の順）の向きをスロープにし、道路以外の高低差は見ない', () => {
    const ctx = parkContext(5, 5);
    paint(ctx.tiles, ['00000', '00110', '00110', '00100', '00000']);
    paint(ctx.baseElevations, ['00000', '00010', '00110', '02000', '00000']);
    computeRoadMasksAndSlopes(ctx);
    // (2,1): 右 (3,1) が高い → 2。(2,2): 上は低い・右は同じ・下は低い → 0。(2,3): 上 (2,2) が高い → 1、左 (1,3) は道路でない
    expect(grid(ctx.slopeTiles, 5)).toEqual(['00000', '00200', '00000', '00100', '00000']);
    const second = parkContext(5, 5);
    paint(second.tiles, ['00000', '00100', '01110', '00100', '00000']);
    paint(second.baseElevations, ['00000', '00000', '01000', '00100', '00000']);
    computeRoadMasksAndSlopes(second);
    // (2,2) は下 (2,3) と左 (1,2) が高く、先に見る下 → 3。既に設定済みなら上書きしない
    expect(grid(second.slopeTiles, 5)[2]).toBe('00300');
  });
});
