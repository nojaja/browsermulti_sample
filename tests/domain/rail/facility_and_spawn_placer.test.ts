import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RailPath } from '../../../src/domain/rail/trainStations';
import { type ElevatedNetwork, type MapBlockInfo, TileType, type TopologyData } from '../../../src/map/MapTypes';
import { makeCompileContext } from '../../helpers/map/compileContextFixture';

const stationMock = vi.hoisted(() => ({ placeTrainStations: vi.fn() }));
vi.mock('../../../src/domain/rail/trainStations', () => stationMock);

// vitest は isolate: false のため、同じワーカーで先に走った別ファイルが実モジュールの
// FacilityAndSpawnPlacer を読み込み済みだと上のモックが効かない。
// モジュールキャッシュを捨ててから読み込み、必ずモック版の駅配置に結びつける。
vi.resetModules();
const { applyElevatedNetworks, applyManualPatches, buildTrainStations, placeFacilitiesAndSpawns } =
  await import('../../../src/map/compiler/FacilityAndSpawnPlacer');
// このファイルで読み込んだモック版モジュールを共有キャッシュに残さず、後続ファイルへ漏らさない
afterAll(() => {
  vi.resetModules();
});

/**
 * 0 以外の値が入っているセルを "x,y" の一覧で返す。
 * @param values タイル配列
 * @param width マップの幅
 * @returns 0 以外のセル座標（配列インデックス順）
 */
function nonZeroCells(values: Uint8Array, width: number): string[] {
  const cells: string[] = [];
  values.forEach((v, i) => {
    if (v !== 0) cells.push(`${i % width},${Math.floor(i / width)}`);
  });
  return cells;
}

/**
 * 指定値になっているセルを "x,y" の一覧で返す。
 * @param values タイル配列
 * @param width マップの幅
 * @param value 探す値
 * @returns 一致したセル座標（配列インデックス順）
 */
function cellsWith(values: Uint8Array, width: number, value: number): string[] {
  const cells: string[] = [];
  values.forEach((v, i) => {
    if (v === value) cells.push(`${i % width},${Math.floor(i / width)}`);
  });
  return cells;
}

/**
 * @param id ネットワーク ID
 * @param type 種別
 * @param waypoints タイル座標の経由点
 * @param extra 追加の項目
 * @returns 高架ネットワーク
 */
function network(
  id: string,
  type: ElevatedNetwork['type'],
  waypoints: Array<[number, number]>,
  extra: Partial<ElevatedNetwork> = {},
): ElevatedNetwork {
  return { id, type, elevationOffset: 0, waypoints, ...extra };
}

/**
 * @param x 街区の左端タイル
 * @param y 街区の上端タイル
 * @param w 街区の幅
 * @param h 街区の高さ
 * @returns 街区情報
 */
function block(x: number, y: number, w: number, h: number): MapBlockInfo {
  return {
    id: `b_${x}_${y}`,
    biome: 'shibuya_neon',
    archetype: 'courtyard',
    seed: 1,
    heightBias: 0,
    tileRect: { x, y, w, h },
  };
}

/**
 * @param elevatedNetworks 高架ネットワーク
 * @param extra 追加の項目
 * @returns トポロジー
 */
function topology(elevatedNetworks: ElevatedNetwork[], extra: Partial<TopologyData> = {}): TopologyData {
  return {
    version: '2.0',
    gridSize: { width: 20, height: 20 },
    chunkSize: 16,
    tileMeters: 4,
    anchors: [],
    roads: [],
    elevatedNetworks,
    zones: [],
    ...extra,
  };
}

/**
 * 呼ばれるたびに決めた順で値を返す乱数生成器を作る。
 * @param values 返す値
 * @returns 呼び出しを記録する乱数生成器
 */
function scriptedRng(values: number[]) {
  const rng = vi.fn(() => values[rng.mock.calls.length - 1] ?? values[0]);
  return rng;
}

/** 呼ばれない前提の乱数生成器 */
const neverRng = () => {
  throw new Error('rng must not be called');
};

describe('applyElevatedNetworks', () => {
  it('首都高は種別 1・高さ 2+オフセットで経由点間を描き、最後の点から最初の点へは戻らない', () => {
    const ctx = makeCompileContext(8, 8);
    const loop = applyElevatedNetworks(ctx, [
      network(
        'x',
        'expressway_2l',
        [
          [1, 1],
          [4, 1],
          [4, 4],
        ],
        { elevationOffset: 1 },
      ),
    ]);
    expect(loop).toEqual([]);
    const path = ['1,1', '2,1', '3,1', '4,1', '4,2', '4,3', '4,4'];
    expect(nonZeroCells(ctx.elevatedTiles, 8)).toEqual(path);
    expect(cellsWith(ctx.elevatedTiles, 8, 1)).toEqual(path);
    expect(cellsWith(ctx.elevatedHeights, 8, 3)).toEqual(path);
    expect(cellsWith(ctx.tiles, 8, TileType.RAIL)).toEqual([]);
  });

  it('外周フラグ付きでも首都高は環状線として扱わず、閉じずに種別 1 で描く', () => {
    const ctx = makeCompileContext(5, 4);
    const loop = applyElevatedNetworks(ctx, [
      network(
        'x',
        'expressway_2l',
        [
          [0, 1],
          [3, 1],
          [3, 3],
          [0, 3],
        ],
        { isOuterBoundary: true },
      ),
    ]);
    expect(loop).toEqual([]);
    expect(cellsWith(ctx.elevatedTiles, 5, 1)).toEqual(['0,1', '1,1', '2,1', '3,1', '3,2', '0,3', '1,3', '2,3', '3,3']);
    expect(cellsWith(ctx.tiles, 5, TileType.RAIL)).toEqual([]);
  });

  it('外周でない鉄道は種別 2 で描き、線路タイルにせず経由点も集めない', () => {
    for (const net of [
      network('l', 'railway_line', [
        [0, 2],
        [3, 2],
      ]),
      network('r', 'railway_loop', [
        [0, 2],
        [3, 2],
      ]),
    ]) {
      const ctx = makeCompileContext(5, 4);
      expect(applyElevatedNetworks(ctx, [net])).toEqual([]);
      expect(cellsWith(ctx.elevatedTiles, 5, 2)).toEqual(['0,2', '1,2', '2,2', '3,2']);
      expect(cellsWith(ctx.elevatedHeights, 5, 2)).toEqual(['0,2', '1,2', '2,2', '3,2']);
      expect(cellsWith(ctx.tiles, 5, TileType.RAIL)).toEqual([]);
    }
  });

  it('外周の環状線は最後の点から最初の点まで閉じ、線路タイルにして列車の経由点を返す', () => {
    const ctx = makeCompileContext(6, 6, { tileSize: 10 });
    const loop = applyElevatedNetworks(ctx, [
      network('e', 'expressway_2l', [
        [5, 0],
        [5, 1],
      ]),
      network(
        'loop',
        'railway_loop',
        [
          [1, 1],
          [3, 1],
          [3, 3],
          [1, 3],
        ],
        { isOuterBoundary: true, elevationOffset: 2 },
      ),
    ]);
    expect(loop).toEqual([
      { x: 15, y: 15 },
      { x: 35, y: 15 },
      { x: 35, y: 35 },
      { x: 15, y: 35 },
    ]);
    const ring = ['1,1', '2,1', '3,1', '1,2', '3,2', '1,3', '2,3', '3,3'];
    expect(cellsWith(ctx.tiles, 6, TileType.RAIL)).toEqual(ring);
    expect(cellsWith(ctx.elevatedTiles, 6, 2)).toEqual(ring);
    expect(cellsWith(ctx.elevatedHeights, 6, 4)).toEqual(ring);
    expect(cellsWith(ctx.elevatedTiles, 6, 1)).toEqual(['5,0', '5,1']);
  });
});

describe('applyManualPatches', () => {
  it('指定した項目だけを上書きし、省略した項目は元の値を残す', () => {
    const ctx = makeCompileContext(4, 3, { tile: TileType.SIDEWALK, height: 7 });
    applyManualPatches(ctx, {
      patches: [
        { x: 0, y: 0, tile: TileType.ROAD, height: 2, baseElevation: 1, elevatedTile: 3, medianTile: 4 },
        { x: 3, y: 2, tile: TileType.WATER },
        { x: 1, y: 1, height: 0 },
      ],
    });
    expect([...ctx.tiles]).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4]);
    expect([...ctx.heights]).toEqual([2, 7, 7, 7, 7, 0, 7, 7, 7, 7, 7, 7]);
    expect([...ctx.baseElevations]).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect([...ctx.elevatedTiles]).toEqual([3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect([...ctx.medianTiles]).toEqual([4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('マップ外の座標は無視し、隣の行へ回り込んで書き込まない', () => {
    const ctx = makeCompileContext(4, 3, { tile: TileType.SIDEWALK, height: 7 });
    const all = { tile: TileType.WATER, height: 1, baseElevation: 2 as const, elevatedTile: 1, medianTile: 1 };
    applyManualPatches(ctx, {
      patches: [
        { x: -1, y: 1, ...all },
        { x: 4, y: 0, ...all },
        { x: 4, y: 2, ...all },
        { x: 1, y: -1, ...all },
        { x: 1, y: 3, ...all },
      ],
    });
    expect([...ctx.tiles]).toEqual(new Array(12).fill(TileType.SIDEWALK));
    expect([...ctx.heights]).toEqual(new Array(12).fill(7));
    expect(nonZeroCells(ctx.baseElevations, 4)).toEqual([]);
    expect(nonZeroCells(ctx.elevatedTiles, 4)).toEqual([]);
    expect(nonZeroCells(ctx.medianTiles, 4)).toEqual([]);
  });
});

describe('placeFacilitiesAndSpawns: 施設', () => {
  it('塗装ショップとクラッシャーを 2x2 で置き、道路タイル以外を施設にして高さを 0 にする', () => {
    const ctx = makeCompileContext(60, 40, { tile: TileType.BUILDING, height: 5 });
    ctx.tiles[19 * 60 + 19] = TileType.ROAD;
    const r = placeFacilitiesAndSpawns(ctx, [], neverRng);
    expect(r.paintShops).toEqual([{ x: 76, y: 76 }]);
    expect(r.crushers).toEqual([{ x: 156, y: 76 }]);
    expect(cellsWith(ctx.tiles, 60, TileType.PAINT_SHOP)).toEqual(['18,18', '19,18', '18,19']);
    expect(cellsWith(ctx.tiles, 60, TileType.ROAD)).toEqual(['19,19']);
    expect(cellsWith(ctx.tiles, 60, TileType.CRUSHER)).toEqual(['38,18', '39,18', '38,19', '39,19']);
    expect(cellsWith(ctx.heights, 60, 0)).toEqual(['18,18', '19,18', '38,18', '39,18', '18,19', '38,19', '39,19']);
  });

  it('小さなマップでは施設を端から 2 タイル内側・右下は 4 タイル手前に収める', () => {
    const tiny = makeCompileContext(7, 7, { tile: TileType.BUILDING });
    const a = placeFacilitiesAndSpawns(tiny, [], neverRng);
    expect(a.paintShops).toEqual([{ x: 12, y: 12 }]);
    expect(a.crushers).toEqual([{ x: 12, y: 12 }]);

    const narrow = makeCompileContext(30, 24, { tile: TileType.BUILDING });
    const b = placeFacilitiesAndSpawns(narrow, [], neverRng);
    expect(b.paintShops).toEqual([{ x: 76, y: 76 }]);
    expect(b.crushers).toEqual([{ x: 100, y: 76 }]);

    const short = makeCompileContext(60, 22, { tile: TileType.BUILDING });
    const c = placeFacilitiesAndSpawns(short, [], neverRng);
    expect(c.paintShops).toEqual([{ x: 76, y: 68 }]);
    expect(c.crushers).toEqual([{ x: 156, y: 68 }]);
  });
});

describe('placeFacilitiesAndSpawns: 街区のスポーンとピックアップ', () => {
  it('街区の左上外周に出現地点を置き、四隅・辺の中点の候補から 4 箇所まで種別を回してピックアップを置く', () => {
    const ctx = makeCompileContext(40, 30, { tile: TileType.SIDEWALK });
    const r = placeFacilitiesAndSpawns(ctx, [block(10, 10, 6, 4), block(24, 4, 3, 5)], neverRng);
    expect(r.spawnPoints.slice(0, 2)).toEqual([
      { x: 38, y: 38 },
      { x: 94, y: 14 },
    ]);
    expect(r.pickupSpawns).toEqual([
      { id: 'pk_0', x: 66, y: 58, kind: 'weapon', weaponId: 'pistol' },
      { id: 'pk_1', x: 66, y: 38, kind: 'armor', powerupType: undefined },
      { id: 'pk_2', x: 38, y: 58, kind: 'weapon', weaponId: 'smg' },
      { id: 'pk_3', x: 54, y: 38, kind: 'health', powerupType: undefined },
      { id: 'pk_4', x: 110, y: 38, kind: 'weapon', weaponId: 'shotgun' },
      { id: 'pk_5', x: 110, y: 14, kind: 'powerup', powerupType: 'invuln' },
      { id: 'pk_6', x: 94, y: 38, kind: 'weapon', weaponId: 'dual_pistol' },
      { id: 'pk_7', x: 102, y: 14, kind: 'armor', powerupType: undefined },
    ]);
  });

  it('武器は 8 種を順に巡回し、補助アイテムはアーマー・ヘルス・パワーアップの順に回る', () => {
    const ctx = makeCompileContext(80, 30, { tile: TileType.SIDEWALK });
    const blocks = [2, 12, 22, 32, 42, 52].map((x) => block(x, 4, 6, 6));
    const { pickupSpawns } = placeFacilitiesAndSpawns(ctx, blocks, neverRng);
    expect(pickupSpawns.map((p) => p.id)).toEqual(Array.from({ length: 24 }, (_, i) => `pk_${i}`));
    expect(pickupSpawns.filter((p) => p.kind === 'weapon').map((p) => p.weaponId)).toEqual([
      'pistol',
      'smg',
      'shotgun',
      'dual_pistol',
      'flamethrower',
      'rocket',
      'grenade',
      'molotov',
      'pistol',
      'smg',
      'shotgun',
      'dual_pistol',
    ]);
    const supportCycle = ['armor:undefined', 'health:undefined', 'powerup:invuln'];
    expect(pickupSpawns.filter((p) => p.kind !== 'weapon').map((p) => `${p.kind}:${p.powerupType}`)).toEqual([
      ...supportCycle,
      ...supportCycle,
      ...supportCycle,
      ...supportCycle,
    ]);
  });

  it('同じタイルには 2 個目のピックアップを置かず、出現地点のタイルにも置かない', () => {
    const ctx = makeCompileContext(40, 30, { tile: TileType.SIDEWALK });
    const r = placeFacilitiesAndSpawns(ctx, [block(10, 10, 6, 4), block(10, 10, 6, 4)], neverRng);
    expect(r.spawnPoints.slice(0, 2)).toEqual([
      { x: 38, y: 38 },
      { x: 38, y: 38 },
    ]);
    expect(r.pickupSpawns.map((p) => [p.x, p.y])).toEqual([
      [66, 58],
      [66, 38],
      [38, 58],
      [54, 38],
      [54, 58],
      [38, 50],
      [66, 50],
    ]);

    const corner = makeCompileContext(12, 10, { tile: TileType.SIDEWALK });
    const c = placeFacilitiesAndSpawns(corner, [block(0, 0, 1, 1)], neverRng);
    expect(c.spawnPoints[0]).toEqual({ x: 6, y: 6 });
    expect(c.pickupSpawns).toEqual([]);
  });

  it('マップ外周 1 タイルにはピックアップを置かない', () => {
    const right = makeCompileContext(12, 10, { tile: TileType.SIDEWALK });
    const r = placeFacilitiesAndSpawns(right, [block(12, 4, 0, 2)], neverRng);
    expect(r.pickupSpawns.map((p) => [p.x, p.y])).toEqual([
      [42, 26],
      [42, 14],
      [42, 22],
    ]);

    const bottom = makeCompileContext(12, 10, { tile: TileType.SIDEWALK });
    const b = placeFacilitiesAndSpawns(bottom, [block(4, 10, 2, 0)], neverRng);
    expect(b.pickupSpawns.map((p) => [p.x, p.y])).toEqual([
      [26, 34],
      [14, 34],
      [22, 34],
    ]);

    const top = makeCompileContext(12, 10, { tile: TileType.SIDEWALK });
    const t = placeFacilitiesAndSpawns(top, [block(4, 0, 2, 0)], neverRng);
    expect(t.pickupSpawns.map((p) => [p.x, p.y])).toEqual([
      [26, 6],
      [22, 6],
    ]);
  });

  it('外周の 1 タイル内側（x=1）の候補にはピックアップを置く', () => {
    const ctx = makeCompileContext(12, 10, { tile: TileType.SIDEWALK });
    const r = placeFacilitiesAndSpawns(ctx, [block(2, 4, 3, 3)], neverRng);
    expect(r.spawnPoints[0]).toEqual({ x: 6, y: 14 });
    // 候補順: 右下 (5,7)・右上 (5,3)・左下 (1,7)・上辺中点 (3,3)
    expect(r.pickupSpawns.map((p) => [p.x, p.y])).toEqual([
      [22, 30],
      [22, 14],
      [6, 30],
      [14, 14],
    ]);
  });

  it('歩道・公園以外のタイルには出現地点もピックアップも置かない', () => {
    const ctx = makeCompileContext(40, 30, { tile: TileType.PARK });
    ctx.tiles[9 * 40 + 9] = TileType.BUILDING;
    ctx.tiles[14 * 40 + 16] = TileType.ROAD;
    ctx.tiles[9 * 40 + 16] = TileType.WATER;
    ctx.tiles[14 * 40 + 9] = TileType.RAIL;
    const r = placeFacilitiesAndSpawns(ctx, [block(10, 10, 6, 4), block(25, 10, 4, 4)], neverRng);
    expect(r.spawnPoints[0]).toEqual({ x: 98, y: 38 });
    expect(r.pickupSpawns.slice(0, 4).map((p) => [p.x, p.y])).toEqual([
      [54, 38],
      [54, 58],
      [38, 50],
      [66, 50],
    ]);
  });
});

describe('placeFacilitiesAndSpawns: 車両スポーン', () => {
  it('7 タイル間隔の格子で分離帯のない道路だけを拾い、乱数で 0 か 90 度の向きを決める', () => {
    const ctx = makeCompileContext(16, 15, { tile: TileType.ROAD });
    const rng = scriptedRng([0.2, 0.5]);
    const r = placeFacilitiesAndSpawns(ctx, [], rng);
    expect(r.vehicleSpawns).toEqual([
      { x: 18, y: 18, angle: 0 },
      { x: 46, y: 18, angle: Math.PI / 2 },
    ]);
    expect(rng).toHaveBeenCalledTimes(2);
  });

  it('分離帯付きの道路や道路以外のタイルは車両スポーンにしない', () => {
    const ctx = makeCompileContext(23, 23, { tile: TileType.ROAD });
    ctx.medianTiles[4 * 23 + 11] = 1;
    ctx.tiles[11 * 23 + 4] = TileType.SIDEWALK;
    const rng = scriptedRng([0.7]);
    const r = placeFacilitiesAndSpawns(ctx, [], rng);
    expect(r.vehicleSpawns.map((v) => [v.x, v.y])).toEqual([
      [18, 18],
      [74, 18],
      [46, 46],
      [74, 46],
      [18, 74],
      [46, 74],
      [74, 74],
    ]);
    expect(r.vehicleSpawns.every((v) => v.angle === Math.PI / 2)).toBe(true);
  });

  it('マップが小さすぎて格子点がなければ車両スポーンは空', () => {
    const ctx = makeCompileContext(8, 8, { tile: TileType.ROAD });
    expect(placeFacilitiesAndSpawns(ctx, [], neverRng).vehicleSpawns).toEqual([]);
  });
});

describe('placeFacilitiesAndSpawns: 出現地点の最低数', () => {
  it('街区からの出現地点が 6 未満なら 4 タイル間隔で通行可能タイルを走査して補う', () => {
    const ctx = makeCompileContext(12, 12, { tile: TileType.PARK });
    const r = placeFacilitiesAndSpawns(ctx, [], () => 0);
    expect(r.spawnPoints).toEqual([
      { x: 10, y: 10 },
      { x: 26, y: 10 },
      { x: 10, y: 26 },
    ]);
  });

  it('補うのは歩道・公園・道路だけで、6 箇所に達したら止める', () => {
    const ctx = makeCompileContext(30, 30, { tile: TileType.SIDEWALK });
    ctx.tiles[2 * 30 + 2] = TileType.ROAD;
    ctx.tiles[2 * 30 + 6] = TileType.WATER;
    ctx.tiles[2 * 30 + 10] = TileType.BUILDING;
    ctx.tiles[2 * 30 + 14] = TileType.RAIL;
    const r = placeFacilitiesAndSpawns(ctx, [], () => 0);
    expect(r.spawnPoints).toEqual([
      { x: 10, y: 10 },
      { x: 74, y: 10 },
      { x: 90, y: 10 },
      { x: 106, y: 10 },
      { x: 10, y: 26 },
      { x: 26, y: 26 },
    ]);
  });

  it('5 箇所なら 1 箇所だけ補い、6 箇所あれば走査しない', () => {
    const blocks = [3, 9, 15, 21, 27, 33].map((x) => block(x, 20, 3, 3));
    const five = makeCompileContext(40, 30, { tile: TileType.SIDEWALK });
    const r5 = placeFacilitiesAndSpawns(five, blocks.slice(0, 5), () => 0);
    expect(r5.spawnPoints.map((p) => [p.x, p.y])).toEqual([
      [10, 78],
      [34, 78],
      [58, 78],
      [82, 78],
      [106, 78],
      [10, 10],
    ]);
    const six = makeCompileContext(40, 30, { tile: TileType.SIDEWALK });
    const r6 = placeFacilitiesAndSpawns(six, blocks, () => 0);
    expect(r6.spawnPoints.map((p) => [p.x, p.y])).toEqual([
      [10, 78],
      [34, 78],
      [58, 78],
      [82, 78],
      [106, 78],
      [130, 78],
    ]);
  });
});

describe('buildTrainStations', () => {
  const stations = [{ id: 's', name: 'S' }];

  beforeEach(() => {
    stationMock.placeTrainStations.mockReset();
    stationMock.placeTrainStations.mockReturnValue(stations);
  });

  it('環状線と高架の鉄道路線・追加の線路を集めて駅の場所と一緒に駅配置へ渡す', () => {
    const ctx = makeCompileContext(20, 20, { tileSize: 10 });
    const loop = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    const extra: RailPath = { points: [{ x: 1, y: 2 }], closed: false };
    const sites = [{ x: 5, y: 5 }];
    const topo = topology(
      [
        network('line', 'railway_line', [
          [1, 2],
          [3, 4],
        ]),
        network('inner', 'railway_loop', [[0, 0]]),
        network('outer', 'railway_loop', [[9, 9]], { isOuterBoundary: true }),
        network('x', 'expressway_2l', [[7, 7]]),
      ],
      { railPaths: [extra], stationSites: sites },
    );
    expect(buildTrainStations(ctx, topo, loop)).toBe(stations);
    expect(stationMock.placeTrainStations).toHaveBeenCalledTimes(1);
    expect(stationMock.placeTrainStations).toHaveBeenCalledWith(
      [
        { points: loop, closed: true },
        {
          points: [
            { x: 15, y: 25 },
            { x: 35, y: 45 },
          ],
          closed: false,
        },
        { points: [{ x: 5, y: 5 }], closed: true },
        extra,
      ],
      sites,
    );
  });

  it('経由点が 4 未満なら環状線を線路に含めず、トンネルブロッカーも置かない', () => {
    const ctx = makeCompileContext(12, 12);
    buildTrainStations(ctx, topology([]), [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ]);
    expect(stationMock.placeTrainStations).toHaveBeenCalledWith([], []);
    expect(nonZeroCells(ctx.tunnelBlockers, 12)).toEqual([]);
  });

  it('環状線があればマップ四隅から 3 タイル内側を中心に 3x3 のトンネルブロッカーを置く', () => {
    const ctx = makeCompileContext(12, 10);
    const loop = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    buildTrainStations(ctx, topology([]), loop);
    const expected: string[] = [];
    for (const y of [2, 3, 4, 5, 6, 7]) {
      for (const x of [2, 3, 4, 7, 8, 9]) expected.push(`${x},${y}`);
    }
    expect(nonZeroCells(ctx.tunnelBlockers, 12)).toEqual(expected);
  });

  it('マップが細くてもトンネルブロッカーはマップ外へはみ出して隣の行へ書き込まない', () => {
    const ctx = makeCompileContext(4, 20);
    const loop = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    buildTrainStations(ctx, topology([]), loop);
    const expected: string[] = [];
    for (const y of [2, 3, 4, 15, 16, 17]) {
      for (const x of [0, 1, 2, 3]) expected.push(`${x},${y}`);
    }
    expect(nonZeroCells(ctx.tunnelBlockers, 4)).toEqual(expected);
  });
});
