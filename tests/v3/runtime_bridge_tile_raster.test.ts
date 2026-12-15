import { describe, expect, it } from 'vitest';
import type { MapNode, MapObjectPlacement, MapProject } from '../../src/domain/schema/mapSchema';
import { type CityMapData, TileType } from '../../src/map/MapTypes';
import {
  applyBlockCollisions,
  applyWorldObjects,
  buildBuildingCollisionBoxes,
  computePolygonCentroid,
  markBuildingTileAtWorld,
  markPolygonTiles,
  markRectTiles,
} from '../../src/map/V3RuntimeBridge';

/** テスト用タイルサイズ（m）。1 以外にして乗除の取り違えを区別できるようにする */
const TS = 4;

/** 文字 ↔ タイル種別（'.' 歩道 / R 道路 / B 建物 / P 公園 / W 水 / L 線路 / S 塗装 / C クラッシャー） */
const CHARS = '.RBPWLSC';

/**
 * 文字グリッドからタイル書き込み検証用の合成マップを作る（各オーバーレイ配列は 0 埋め）
 * @param rows 各行の文字列
 * @returns 合成マップ
 */
function tileMap(rows: string[]): CityMapData {
  const width = rows[0].length;
  const size = width * rows.length;
  const map: Partial<CityMapData> = {
    width,
    height: rows.length,
    tileSize: TS,
    tiles: Uint8Array.from(rows.join(''), (ch) => CHARS.indexOf(ch) as TileType),
    heights: new Uint8Array(size),
    roadArrows: new Uint8Array(size),
    stopLines: new Uint8Array(size),
    crosswalks: new Uint8Array(size),
    roadMask: new Uint8Array(size),
  };
  return map as CityMapData;
}

/**
 * タイル配列を文字グリッドへ戻す
 * @param map 合成マップ
 * @returns 各行の文字列
 */
function render(map: CityMapData): string[] {
  const chars = Array.from(map.tiles, (t) => CHARS[t]).join('');
  return Array.from({ length: map.height }, (_, y) => chars.slice(y * map.width, (y + 1) * map.width));
}

/** 8x8 の全面歩道 */
const BLANK = Array.from({ length: 8 }, () => '........');

describe('markRectTiles: 矩形の建物（完全内包）と水域（中心内包）のタイル化', () => {
  it('建物はタイル全体が矩形に収まる場合だけ置く（境界ちょうどは内側）', () => {
    const map = tileMap(BLANK);
    markRectTiles(map, 16, 16, 8, 8, TS, TileType.BUILDING);
    expect(render(map)).toEqual([
      '........',
      '........',
      '........',
      '...BB...',
      '...BB...',
      '........',
      '........',
      '........',
    ]);
  });

  it('水域はタイル中心が矩形内（境界ちょうどを含む）なら置き、道路・線路は上書きしない', () => {
    const map = tileMap([
      '........',
      '........',
      '........',
      '...P....',
      '....R...',
      '.....L..',
      '........',
      '........',
    ]);
    markRectTiles(map, 18, 18, 8, 8, TS, TileType.WATER);
    expect(render(map)).toEqual([
      '........',
      '........',
      '........',
      '...WWW..',
      '...WRW..',
      '...WWL..',
      '........',
      '........',
    ]);
  });

  it('マップの東端・西端をはみ出す矩形は端で打ち切り、隣の行へ回り込まない', () => {
    const east = tileMap(BLANK);
    markRectTiles(east, 32, 18, 16, 8, TS, TileType.WATER);
    expect(render(east)).toEqual([
      '........',
      '........',
      '........',
      '......WW',
      '......WW',
      '......WW',
      '........',
      '........',
    ]);
    const west = tileMap(BLANK);
    markRectTiles(west, -2, 18, 16, 8, TS, TileType.WATER);
    expect(render(west)).toEqual([
      '........',
      '........',
      '........',
      'WW......',
      'WW......',
      'WW......',
      '........',
      '........',
    ]);
  });

  it('建物は偽の道路を上書きして道路情報を消し、高さを 2 以上にする（水域は変えない）', () => {
    const map = tileMap([
      '........',
      '........',
      '........',
      '...RW...',
      '........',
      '........',
      '........',
      '........',
    ]);
    const road = 3 * 8 + 3;
    const tall = 4 * 8 + 4;
    for (const layer of [map.roadArrows, map.stopLines, map.crosswalks, map.roadMask]) layer[road] = 1;
    map.heights[tall] = 5;
    markRectTiles(map, 16, 16, 8, 8, TS, TileType.BUILDING);
    expect(render(map)[3]).toBe('...BW...');
    expect([map.roadArrows[road], map.stopLines[road], map.crosswalks[road], map.roadMask[road]]).toEqual([0, 0, 0, 0]);
    expect([map.heights[road], map.heights[tall]]).toEqual([2, 5]);
  });
});

describe('markBuildingTileAtWorld: ワールド座標のタイルを建物にする', () => {
  it('マップ外の座標は端のタイルへ丸める', () => {
    const map = tileMap(BLANK);
    markBuildingTileAtWorld(map, 100, 4, TS);
    markBuildingTileAtWorld(map, 4, 100, TS);
    expect(render(map)).toEqual([
      '........',
      '.......B',
      '........',
      '........',
      '........',
      '........',
      '........',
      '.B......',
    ]);
  });

  it('線路は既定では変えず、allowRail のときだけ建物にする', () => {
    const map = tileMap([
      '........',
      '........',
      '..L.L...',
      '........',
      '........',
      '........',
      '........',
      '........',
    ]);
    markBuildingTileAtWorld(map, 10, 10, TS);
    markBuildingTileAtWorld(map, 18, 10, TS, true);
    expect(render(map)[2]).toBe('..L.B...');
  });

  it('allowRail でも線路以外は通常の建物化（高さ 2 以上）を行う', () => {
    const map = tileMap(BLANK);
    markBuildingTileAtWorld(map, 10, 10, TS, true);
    expect(render(map)[2]).toBe('..B.....');
    expect(map.heights[2 * 8 + 2]).toBe(2);
  });
});

describe('markPolygonTiles / computePolygonCentroid: 多角形建物のタイル化', () => {
  it('4 隅すべてが多角形内のタイルだけを建物にする', () => {
    const map = tileMap(BLANK);
    markPolygonTiles(
      map,
      [
        [3, 3],
        [21, 3],
        [21, 18],
        [3, 18],
      ],
      TS,
    );
    expect(render(map)).toEqual([
      '........',
      '.BBBB...',
      '.BBBB...',
      '.BBBB...',
      '........',
      '........',
      '........',
      '........',
    ]);
  });

  it('重心は頂点の平均', () => {
    expect(
      computePolygonCentroid([
        [2, 0],
        [10, 0],
        [10, 6],
        [2, 6],
      ]),
    ).toEqual({ cx: 6, cy: 3 });
  });
});

describe('buildBuildingCollisionBoxes: 建物 1 棟の当たり判定ボックス', () => {
  const base = {
    x: 0,
    y: 0,
    w: 10,
    d: 10,
    baseZ: 1,
    roofHeight: 2,
    layers: [
      { zBottom: 1, height: 10 },
      { zBottom: 11, height: 4 },
    ],
    footprintShape: 'rect',
    collisionParts: [{ x: 10, y: 20, w: 4, d: 6 }],
  };

  it('構成矩形ごとにボックスを作り、天端は最上階の上端＋屋根高さ', () => {
    expect(buildBuildingCollisionBoxes(base)).toEqual([{ minX: 8, maxX: 12, minY: 17, maxY: 23, topZ: 17 }]);
  });

  it('階層が基準底面より低ければ基準底面＋屋根高さを天端にする', () => {
    const boxes = buildBuildingCollisionBoxes({ ...base, baseZ: 20, layers: [{ zBottom: 0, height: 5 }] });
    expect(boxes[0].topZ).toBe(22);
  });

  it('3 頂点以上の平面多角形があれば外接矩形 1 つにまとめ、多角形を添える', () => {
    const polygon: Array<[number, number]> = [
      [5, 1],
      [1, 6],
      [9, 2],
      [4, 8],
      [3, 3],
    ];
    expect(buildBuildingCollisionBoxes({ ...base, footprintPolygon: polygon })).toEqual([
      { minX: 1, maxX: 9, minY: 1, maxY: 8, topZ: 17, polygon },
    ]);
    const triangle: Array<[number, number]> = [
      [0, 0],
      [6, 0],
      [3, 9],
    ];
    expect(buildBuildingCollisionBoxes({ ...base, footprintPolygon: triangle })[0]).toMatchObject({ minX: 0, maxY: 9 });
  });

  it('2 頂点以下の多角形は無視して構成矩形を使う', () => {
    const boxes = buildBuildingCollisionBoxes({
      ...base,
      footprintPolygon: [
        [0, 0],
        [6, 0],
      ],
    });
    expect(boxes).toEqual([{ minX: 8, maxX: 12, minY: 17, maxY: 23, topZ: 17 }]);
  });
});

describe('applyWorldObjects: 手動配置オブジェクトとスクランブル信号の反映', () => {
  /**
   * 配置オブジェクトとノードだけを持つプロジェクト
   * @param objects 配置オブジェクト
   * @param nodes ノード
   * @returns マッププロジェクト
   */
  function project(objects: Array<Partial<MapObjectPlacement>>, nodes: Array<Partial<MapNode>> = []): MapProject {
    return { objects, nodes, edges: [] } as unknown as MapProject;
  }

  it('旧コンパイラの塗装・クラッシャータイルを公園へ戻し、配置位置（端へ丸め）へ置き直す', () => {
    const map = tileMap([
      '........',
      '.SCR....',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
    ]);
    applyWorldObjects(
      map,
      project([
        { id: 'p', kind: 'paint_shop', x: 100, y: 4 },
        { id: 'c', kind: 'crusher', x: 4, y: 100 },
        { id: 'w', kind: 'pickup_weapon', x: 1, y: 2 },
      ]),
      TS,
    );
    expect(render(map)).toEqual([
      '........',
      '.PPR...S',
      '........',
      '........',
      '........',
      '........',
      '........',
      '.C......',
    ]);
    expect(map.paintShops).toEqual([{ x: 100, y: 4 }]);
    expect(map.crushers).toEqual([{ x: 4, y: 100 }]);
    expect(map.pickupSpawns).toEqual([{ id: 'w', x: 1, y: 2, kind: 'weapon', weaponId: 'pistol' }]);
  });

  it('スクランブル指定ノードは 24m 以内に信号が無いときだけスクランブル信号を補う', () => {
    const map = tileMap(BLANK);
    applyWorldObjects(
      map,
      project(
        [],
        [
          { id: 'a', x: 10, y: 10, override: 'scramble' },
          { id: 'b', x: 34, y: 10, override: 'scramble' },
          { id: 'c', x: 10, y: 60 },
          { id: 'd', x: 60, y: 60, override: 'scramble' },
        ],
      ),
      TS,
    );
    expect(map.trafficLightZones.map((z) => z.id)).toEqual(['tl_scramble_a', 'tl_scramble_d']);
    expect(map.trafficLightZones[1]).toMatchObject({ x: 60, y: 60, radius: 24, phaseOffsetSec: 0, isScramble: true });
  });
});

describe('タイル化の境界条件（追加）', () => {
  it('水域はタイル中心が矩形の外なら、範囲に掛かっていても置かない', () => {
    const map = tileMap(BLANK);
    markRectTiles(map, 18, 18, 6, 6, TS, TileType.WATER);
    expect(render(map)).toEqual([
      '........',
      '........',
      '........',
      '........',
      '....W...',
      '........',
      '........',
      '........',
    ]);
  });

  it('多角形は上辺の 1 隅だけが外に出るタイルも建物にしない', () => {
    const map = tileMap(BLANK);
    markPolygonTiles(
      map,
      [
        [7, 3],
        [21, 3],
        [21, 18],
        [3, 18],
        [3, 7],
      ],
      TS,
    );
    expect(render(map)).toEqual([
      '........',
      '..BBB...',
      '.BBBB...',
      '.BBBB...',
      '........',
      '........',
      '........',
      '........',
    ]);
  });

  it('歩道を建物にするときは横断歩道などの情報を残す（消すのは偽の道路だけ）', () => {
    const map = tileMap(BLANK);
    const idx = 3 * 8 + 3;
    map.crosswalks[idx] = 1;
    map.roadMask[idx] = 1;
    markRectTiles(map, 16, 16, 8, 8, TS, TileType.BUILDING);
    expect([map.tiles[idx], map.crosswalks[idx], map.roadMask[idx]]).toEqual([TileType.BUILDING, 1, 1]);
  });

  it('配置ブロックの反映前に旧コンパイラの建物タイルを公園へ戻す', () => {
    const map = tileMap([
      'BB......',
      '........',
      '.....B..',
      '........',
      '........',
      '........',
      '........',
      '........',
    ]);
    const project = {
      version: '3.0.0',
      spec: { name: 'blank', description: '', chunksX: 1, chunksY: 1, seed: 1, hasCircularTrain: false, biomes: [] },
      nodes: [],
      edges: [],
      zoningAreas: [],
      terrainCells: [],
      objects: [],
    } as MapProject;
    applyBlockCollisions(map, project, TS);
    // 配置ブロックの建物が掛からない位置の旧建物タイルは公園に戻る
    expect(render(map)[0]).toBe('PP......');
    expect(render(map)[2][5]).toBe('P');
    expect(map.buildingBoxes?.length).toBeGreaterThan(0);
  });
});
