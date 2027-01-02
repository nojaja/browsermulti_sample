import { describe, expect, it } from 'vitest';
import type { MapNode, MapProject } from '../../../src/domain/schema/mapSchema';
import { type BuildingCollisionBox, type CityMapData, TileType } from '../../../src/map/MapTypes';
import { ensureSpawnPoints, isSafeSpawnTile, RegionStreamManager } from '../../../src/map/V3RuntimeBridge';

/** テスト用タイルサイズ（m）。1 以外にして乗除の取り違えを区別できるようにする */
const TS = 4;
/** 合成マップの一辺タイル数 */
const SIZE = 12;

/** 合成マップの任意設定 */
interface SpawnMapOptions {
  /** 指定タイルの種別を上書きする [tx, ty, 種別] */
  tiles?: Array<[number, number, TileType]>;
  /** 連続建物の衝突矩形 */
  boxes?: BuildingCollisionBox[];
  /** プレイ可能境界 */
  bounds?: CityMapData['playableBounds'];
  /** 既存スポーン地点 */
  spawnPoints?: Array<{ x: number; y: number }>;
}

/**
 * スポーン判定に必要な項目だけを持つ 12x12（全面歩道）の合成マップを作る
 * @param options 上書き設定
 * @returns 合成マップ
 */
function spawnMap(options: SpawnMapOptions = {}): CityMapData {
  const tiles = new Uint8Array(SIZE * SIZE).fill(TileType.SIDEWALK);
  for (const [tx, ty, type] of options.tiles ?? []) tiles[ty * SIZE + tx] = type;
  const map: Partial<CityMapData> = {
    width: SIZE,
    height: SIZE,
    tileSize: TS,
    tiles,
    buildingBoxes: options.boxes,
    playableBounds: options.bounds,
    spawnPoints: options.spawnPoints ?? [],
  };
  return map as CityMapData;
}

/**
 * ノードだけを持つプロジェクトを作る
 * @param points ノード座標（ワールド m）
 * @returns マッププロジェクト
 */
function projectWithNodes(points: Array<[number, number]>): MapProject {
  const nodes = points.map(([x, y], i) => ({ id: `n${i}`, x, y }) as MapNode);
  return { nodes } as MapProject;
}

/**
 * タイル (5,5)（中心 22m）を囲む建物矩形。指定辺以外は十分遠くに置く
 * @param edge 上書きする辺
 * @returns 建物矩形
 */
function boxAround(edge: Partial<BuildingCollisionBox>): BuildingCollisionBox {
  return { minX: -100, maxX: 100, minY: -100, maxY: 100, ...edge } as BuildingCollisionBox;
}

describe('isSafeSpawnTile: マップ端・隣接タイル・建物矩形・プレイ可能境界の判定', () => {
  it.each([
    [1, 1, true],
    [0, 5, false],
    [5, 0, false],
    [10, 10, true],
    [11, 5, false],
    [5, 11, false],
  ])('タイル (%i, %i) はマップ外周 1 タイルを除いて安全 → %s', (tx, ty, expected) => {
    expect(isSafeSpawnTile(spawnMap(), tx, ty)).toBe(expected);
  });

  it.each([
    [-1, -1],
    [0, -1],
    [1, -1],
    [-1, 0],
    [0, 0],
    [1, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
  ])('周囲 8 タイルと自身 (オフセット %i, %i) の建物・水域は不可', (dx, dy) => {
    const building = spawnMap({ tiles: [[5 + dx, 5 + dy, TileType.BUILDING]] });
    const water = spawnMap({ tiles: [[5 + dx, 5 + dy, TileType.WATER]] });
    expect(isSafeSpawnTile(building, 5, 5)).toBe(false);
    expect(isSafeSpawnTile(water, 5, 5)).toBe(false);
  });

  it('2 タイル離れた建物や道路・公園は安全判定に影響しない', () => {
    const map = spawnMap({
      tiles: [
        [7, 5, TileType.BUILDING],
        [5, 3, TileType.WATER],
        [4, 4, TileType.ROAD],
        [6, 6, TileType.PARK],
      ],
    });
    expect(isSafeSpawnTile(map, 5, 5)).toBe(true);
  });

  it.each([
    ['西辺がちょうど余白に接する', { minX: 22 + 0.8 }, true],
    ['西辺が余白内に入る', { minX: 22 + 0.5 }, false],
    ['東辺がちょうど余白に接する', { maxX: 22 - 0.8 }, true],
    ['東辺が余白内に入る', { maxX: 22 - 0.5 }, false],
    ['北辺がちょうど余白に接する', { minY: 22 + 0.8 }, true],
    ['北辺が余白内に入る', { minY: 22 + 0.5 }, false],
    ['南辺がちょうど余白に接する', { maxY: 22 - 0.8 }, true],
    ['南辺が余白内に入る', { maxY: 22 - 0.5 }, false],
  ])('建物矩形: %s → %s', (_label, edge, expected) => {
    expect(isSafeSpawnTile(spawnMap({ boxes: [boxAround(edge)] }), 5, 5)).toBe(expected);
  });

  it('建物矩形は 1 つでも重なれば不可、無ければ可', () => {
    const far = boxAround({ minX: 40, maxX: 44 });
    expect(isSafeSpawnTile(spawnMap({ boxes: [far] }), 5, 5)).toBe(true);
    expect(isSafeSpawnTile(spawnMap({ boxes: [far, boxAround({})] }), 5, 5)).toBe(false);
  });

  const open = { minX: 0, maxX: 48, minY: 0, maxY: 48, hasBorder: true };
  it.each([
    ['境界から十分内側', {}, true],
    ['西境界 +10m ちょうど', { minX: 12 }, true],
    ['西境界 +10m より内側に足りない', { minX: 12.5 }, false],
    ['東境界 -10m ちょうど', { maxX: 32 }, true],
    ['東境界 -10m を超える', { maxX: 31.5 }, false],
    ['北境界 +10m ちょうど', { minY: 12 }, true],
    ['北境界 +10m より内側に足りない', { minY: 12.5 }, false],
    ['南境界 -10m ちょうど', { maxY: 32 }, true],
    ['南境界 -10m を超える', { maxY: 31.5 }, false],
    ['境界線なしなら範囲外でも可', { minX: 40, hasBorder: false }, true],
  ])('プレイ可能境界: %s → %s', (_label, override, expected) => {
    expect(isSafeSpawnTile(spawnMap({ bounds: { ...open, ...override } }), 5, 5)).toBe(expected);
  });
});

/** 4 タイル間隔の格子候補（タイル (2|6, 2|6) の中心）を走査順に並べたもの */
const GRID = { a: { x: 10, y: 10 }, b: { x: 26, y: 10 }, c: { x: 10, y: 26 }, d: { x: 26, y: 26 } };

describe('ensureSpawnPoints: 危険地点の除去とノード・格子による補充', () => {
  it('ノード周辺を先に加え、続いて既存地点から最も遠い格子候補を順に加える（同距離は走査順）', () => {
    const map = spawnMap({ tiles: [[9, 2, TileType.BUILDING]] });
    ensureSpawnPoints(
      map,
      projectWithNodes([
        [35, 35],
        [37, 9],
      ]),
      TS,
    );
    expect(map.spawnPoints).toEqual([{ x: 34, y: 34 }, GRID.a, GRID.b, GRID.c, GRID.d]);
  });

  it('既存地点のうち建物にかかるものを除き、残りを基準に補充する', () => {
    const map = spawnMap({
      tiles: [[9, 9, TileType.BUILDING]],
      spawnPoints: [
        { x: 22, y: 22 },
        { x: 38, y: 38 },
      ],
    });
    ensureSpawnPoints(map, projectWithNodes([]), TS);
    expect(map.spawnPoints).toEqual([{ x: 22, y: 22 }, GRID.a, GRID.b, GRID.c, GRID.d]);
  });

  it('安全な既存地点が 6 か所あればノードは加えず、格子で合計 8 か所まで補う', () => {
    const existing = [
      { x: 18, y: 18 },
      { x: 22, y: 18 },
      { x: 30, y: 18 },
      { x: 18, y: 30 },
      { x: 22, y: 30 },
      { x: 30, y: 30 },
    ];
    const map = spawnMap({ spawnPoints: existing });
    ensureSpawnPoints(map, projectWithNodes([[42, 42]]), TS);
    expect(map.spawnPoints).toEqual([...existing, GRID.a, GRID.b]);
  });

  /** 北西と南東に固まった既存地点。最も遠い候補は北東 (GRID.b) と南西 (GRID.c) になる */
  const twoClusters = [
    { x: 14, y: 14 },
    { x: 18, y: 14 },
    { x: 14, y: 18 },
    { x: 22, y: 22 },
    { x: 26, y: 22 },
    { x: 22, y: 26 },
  ];

  it('走査順ではなく、最寄りの既存地点までの距離が最も長い候補から加える', () => {
    const map = spawnMap({ spawnPoints: twoClusters });
    ensureSpawnPoints(map, projectWithNodes([]), TS);
    expect(map.spawnPoints).toEqual([...twoClusters, GRID.b, GRID.c]);
  });

  it('遠くても建物に接する候補は加えず、次に遠い安全な候補を選ぶ', () => {
    const map = spawnMap({ spawnPoints: twoClusters, tiles: [[1, 7, TileType.BUILDING]] });
    ensureSpawnPoints(map, projectWithNodes([]), TS);
    expect(map.spawnPoints).toEqual([...twoClusters, GRID.b, GRID.a]);
  });

  it('既存地点が 8 か所あれば何も加えない', () => {
    const existing = Array.from({ length: 8 }, (_, i) => ({ x: 6 + i * 4, y: 22 }));
    const map = spawnMap({ spawnPoints: existing });
    ensureSpawnPoints(map, projectWithNodes([[22, 38]]), TS);
    expect(map.spawnPoints).toEqual(existing);
  });
});

describe('RegionStreamManager: 周囲 5x5 チャンクのリージョン LRU', () => {
  it('再訪したリージョンを最新として末尾へ移す', () => {
    const stream = new RegionStreamManager({ maxCachedRegions: 10 });
    stream.updatePlayerPosition(500, 500);
    expect(stream.getLoadedRegionKeys()).toEqual(['0_0', '1_0', '0_1', '1_1']);
    stream.updatePlayerPosition(100, 100);
    expect(stream.getLoadedRegionKeys()).toEqual(['1_0', '0_1', '1_1', '0_0']);
  });

  it('上限を超えた時点で最も古いリージョンから追い出す', () => {
    const stream = new RegionStreamManager({ maxCachedRegions: 2 });
    stream.updatePlayerPosition(500, 500);
    expect(stream.getLoadedRegionKeys()).toEqual(['0_1', '1_1']);
  });

  it('負のチャンクは除外し、座標 0 のチャンクは含める', () => {
    const westEdge = new RegionStreamManager({ maxCachedRegions: 4 });
    westEdge.updatePlayerPosition(-300, 100);
    expect(westEdge.getLoadedRegionKeys()).toEqual(['0_0']);
    const northEdge = new RegionStreamManager({ maxCachedRegions: 4 });
    northEdge.updatePlayerPosition(100, -300);
    expect(northEdge.getLoadedRegionKeys()).toEqual(['0_0']);
  });
});
