import { describe, expect, it, vi } from 'vitest';
import type { WalkSurfaceIndex } from '../../../src/domain/road/walkSurface';
import { MapCollisionQuery } from '../../../src/game-app/game/systems/collision/MapCollisionQuery';
import { BIOME_LIST, type BuildingCollisionBox, TileType } from '../../../src/map/MapData';
import { H, idx, makeMap, makeQuery, stubTerrain, TS, W } from '../../helpers/map/collisionQueryFixture';

/**
 * 高架衝突を常に返す路面。静的クリア判定の高速経路を通ったか（＝衝突判定を省いたか）を観測するために使う。
 * @param extra 追加フィールド
 * @returns 路面インデックス
 */
function probeSurface(extra: Partial<WalkSurfaceIndex> = {}): WalkSurfaceIndex {
  return { heightAt: vi.fn().mockReturnValue(null), isViaductBlocked: vi.fn().mockReturnValue(true), ...extra };
}

/**
 * タイルが静的にクリア（高速経路で非遮蔽）と判定されるかを返す
 * @param query probeSurface を持つ衝突クエリ
 * @param tx タイル X
 * @param ty タイル Y
 * @returns クリアなら true
 */
function isClear(query: MapCollisionQuery, tx: number, ty: number): boolean {
  return !query.isPointBlocked((tx + 0.5) * TS, (ty + 0.5) * TS, 0.5, 0);
}

describe('タイル種別とバイオームの参照', () => {
  it('マップの四辺の内側は実タイル、外側は建物として扱う', () => {
    const map = makeMap();
    map.tiles[idx(0, 0)] = TileType.PARK;
    map.tiles[idx(W - 1, H - 1)] = TileType.SIDEWALK;
    const query = makeQuery(map);

    expect(query.surface.getTileAtWorld(0, 0)).toBe(TileType.PARK);
    expect(query.surface.getTileAtWorld(W * TS - 0.01, H * TS - 0.01)).toBe(TileType.SIDEWALK);
    expect(query.surface.getTileAtWorld(-0.01, 5)).toBe(TileType.BUILDING);
    expect(query.surface.getTileAtWorld(5, -0.01)).toBe(TileType.BUILDING);
    expect(query.surface.getTileAtWorld(W * TS, 5)).toBe(TileType.BUILDING);
    expect(query.surface.getTileAtWorld(5, H * TS)).toBe(TileType.BUILDING);
  });

  it('範囲外はバイオームの既定値、範囲内はタイルのインデックスを返す', () => {
    const map = makeMap();
    map.biomes[idx(W - 1, H - 1)] = 1;
    const query = makeQuery(map);

    expect(query.surface.getBiomeAtWorld(0, 0)).toBe(BIOME_LIST[0]);
    expect(query.surface.getBiomeAtWorld(W * TS - 0.01, H * TS - 0.01)).toBe(BIOME_LIST[1]);
    for (const [x, y] of [
      [-0.01, 5],
      [5, -0.01],
      [W * TS, 5],
      [5, H * TS],
    ]) {
      expect(query.surface.getBiomeAtWorld(x, y)).toBe('shibuya_neon');
    }
  });

  it('バイオーム配列が無ければ 2 番、対応表に無い番号は先頭、対応表が空なら既定値を返す', () => {
    expect(makeQuery(makeMap({ biomes: undefined, biomeIds: ['a', 'b', 'c'] })).surface.getBiomeAtWorld(5, 5)).toBe(
      'c',
    );
    const map = makeMap({ biomeIds: ['x'] });
    map.biomes[idx(1, 1)] = 5;
    expect(makeQuery(map).surface.getBiomeAtWorld(5, 5)).toBe('x');
    expect(makeQuery(makeMap({ biomeIds: [] })).surface.getBiomeAtWorld(5, 5)).toBe('shibuya_neon');
  });

  it('マップ外・建物・橋脚列のタイルを通行不可とする', () => {
    const map = makeMap();
    map.tiles[idx(2, 2)] = TileType.BUILDING;
    map.medianTiles[idx(3, 2)] = 3;
    map.medianTiles[idx(4, 2)] = 2;
    const query = makeQuery(map);

    expect(query.surface.isBuildingTile(0, 0)).toBe(false);
    expect(query.surface.isBuildingTile(W - 1, H - 1)).toBe(false);
    expect([query.surface.isBuildingTile(-1, 1), query.surface.isBuildingTile(1, -1)]).toEqual([true, true]);
    expect([query.surface.isBuildingTile(W, 1), query.surface.isBuildingTile(1, H)]).toEqual([true, true]);
    expect([
      query.surface.isBuildingTile(2, 2),
      query.surface.isBuildingTile(3, 2),
      query.surface.isBuildingTile(4, 2),
    ]).toEqual([true, true, false]);
  });
});

describe('静的クリア判定（高速経路）', () => {
  it('道路はクリア、建物・橋脚列・スロープ・段差タイルは要検査にする', () => {
    const map = makeMap();
    map.tiles[idx(2, 2)] = TileType.BUILDING;
    map.medianTiles[idx(3, 2)] = 3;
    map.slopeTiles[idx(4, 2)] = 1;
    map.baseElevations[idx(5, 2)] = 1;
    const query = makeQuery(map, { walkSurface: probeSurface() });

    expect([1, 2, 3, 4, 5, 6].map((tx) => isClear(query, tx, 2))).toEqual([true, false, false, false, false, true]);
    // 2 回目はキャッシュから同じ判定を返す
    expect([1, 2, 6].map((tx) => isClear(query, tx, 2))).toEqual([true, false, true]);
  });

  it('マップ外のタイルを隣の行のタイルと取り違えない', () => {
    const query = makeQuery(makeMap(), { walkSurface: probeSurface() });
    expect(isClear(query, W, 2)).toBe(false);
    expect(isClear(query, -1, 2)).toBe(false);
    expect(isClear(query, 0, 3)).toBe(true);
  });

  it('標高・傾斜配列が無いマップでも道路をクリアと判定する', () => {
    const query = makeQuery(makeMap({ baseElevations: undefined, slopeTiles: undefined }), {
      walkSurface: probeSurface(),
    });
    expect(isClear(query, 3, 3)).toBe(true);
  });

  it('v3 地形ではタイル中心の崖だけを見て、旧タイル標高は無視する', () => {
    const map = makeMap();
    map.baseElevations.fill(4);
    const terrain = stubTerrain(
      () => 0,
      (x, y) => ({ z: 0, isCliffEdge: x === 5.5 * TS && y === 3.5 * TS }),
    );
    const query = makeQuery(map, { terrain, walkSurface: probeSurface() });

    expect([isClear(query, 4, 3), isClear(query, 5, 3), isClear(query, 6, 3), isClear(query, 5, 4)]).toEqual([
      true,
      false,
      true,
      true,
    ]);
  });

  it('建物矩形に 1.5m の余白を足した範囲のタイルを要検査にする', () => {
    const box = { minX: 20.5, maxX: 23, minY: 12.5, maxY: 14 };
    const query = makeQuery(makeMap({ buildingBoxes: [box] }), { walkSurface: probeSurface() });

    expect([3, 4, 5, 6, 7].map((tx) => isClear(query, tx, 3))).toEqual([true, false, false, false, true]);
    expect([1, 2, 3, 4].map((ty) => isClear(query, 5, ty))).toEqual([true, false, false, true]);
  });

  it('マップ右端の建物矩形は右端の列までで止め、次の行へはみ出さない', () => {
    const box = { minX: 44, maxX: 47, minY: 21, maxY: 22 };
    const query = makeQuery(makeMap({ buildingBoxes: [box] }), { walkSurface: probeSurface() });

    expect([isClear(query, 9, 5), isClear(query, 10, 5), isClear(query, W - 1, 5)]).toEqual([true, false, false]);
    expect([isClear(query, 0, 5), isClear(query, 0, 6), isClear(query, 1, 6)]).toEqual([true, true, true]);
  });

  it('マップ外に完全にはみ出た建物矩形はどのタイルもマークしない', () => {
    const boxes = [
      { minX: 10, maxX: 14, minY: 60, maxY: 64 },
      { minX: 60, maxX: 64, minY: 10, maxY: 14 },
    ];
    const query = makeQuery(makeMap({ buildingBoxes: boxes }), { walkSurface: probeSurface() });
    expect([isClear(query, 3, H - 1), isClear(query, W - 1, 3)]).toEqual([true, true]);
  });

  it('高架橋脚の外形（幅・奥行きの半分）に余白を足した範囲を要検査にする', () => {
    const pillar = { x: 23.7, y: 15.7, w: 4, d: 4, zBottom: 0, zTop: 10, kind: 'column' as const };
    const query = makeQuery(makeMap(), { walkSurface: probeSurface({ viaductPillars: [pillar] }) });

    expect([4, 5, 6, 7].map((tx) => isClear(query, tx, 3))).toEqual([true, false, false, true]);
    expect([2, 3, 4, 5].map((ty) => isClear(query, 5, ty))).toEqual([true, false, false, true]);
  });

  it.each([['viaductBarriers'], ['retainingWalls']] as const)(
    '%s の線分は両端の大小によらず 0.5m 広げた範囲を要検査にする',
    (key) => {
      const segment = { x0: 30.1, y0: 13.8, x1: 25.8, y1: 18.1, zBottom: 0, zTop: 5 };
      const surface = probeSurface({ [key]: [segment] } as Partial<WalkSurfaceIndex>);
      const query = makeQuery(makeMap(), { walkSurface: surface });

      expect([4, 5, 8, 9].map((tx) => isClear(query, tx, 3))).toEqual([true, false, false, true]);
      expect([1, 2, 5, 6].map((ty) => isClear(query, 6, ty))).toEqual([true, false, false, true]);
    },
  );

  it('半径 1.5m 以下で、重なるタイルがすべてクリアな場合だけ衝突判定を省く', () => {
    const query = makeQuery(makeMap(), { walkSurface: probeSurface() });

    expect(query.isPointBlocked(6, 6, 1.5, 0)).toBe(false);
    expect(query.isPointBlocked(6, 6, 1.6, 0)).toBe(true);
    expect(query.isPointBlocked(4.5, 6, 1, 0)).toBe(false);
    expect(query.isPointBlocked(6, 4.5, 1, 0)).toBe(false);
    expect(query.isPointBlocked(4, 4, 1)).toBe(false);
  });

  it('タイル境界をまたぐとき、重なる 4 タイルのどれか 1 つでも要検査なら詳細に判定する', () => {
    for (const [tx, ty] of [
      [2, 2],
      [3, 2],
      [2, 3],
      [3, 3],
    ]) {
      const map = makeMap();
      map.slopeTiles![idx(tx, ty)] = 1;
      const query = makeQuery(map, { walkSurface: probeSurface() });
      expect(query.isPointBlocked(12, 12, 1, 0), `${tx},${ty}`).toBe(true);
    }
  });

  it('旧タイル地形で標高 0m より 0.65m を超えて低い位置は、またぐときも詳細に判定する', () => {
    const query = makeQuery(makeMap(), { walkSurface: probeSurface() });

    expect(query.isPointBlocked(4, 6, 1, -0.65)).toBe(false);
    expect(query.isPointBlocked(4, 6, 1, -0.66)).toBe(true);
  });

  it('座標が NaN・無限大なら、マップ外として遮る', () => {
    const query = makeQuery(makeMap());

    for (const bad of [Number.NaN, Infinity, -Infinity]) {
      expect(query.isPointBlocked(bad, 6, 1, 0), `x=${bad}`).toBe(true);
      expect(query.isPointBlocked(6, bad, 1, 0), `y=${bad}`).toBe(true);
    }
  });

  it('建物配列を差し替えるとクリア判定のキャッシュも作り直す', () => {
    const map = makeMap();
    map.tiles[idx(6, 6)] = TileType.BUILDING;
    const query = makeQuery(map);
    expect(query.isPointBlocked(26, 22, 0.5)).toBe(false);

    map.buildingBoxes = [{ minX: 20, maxX: 28, minY: 20, maxY: 28 }];
    expect(query.isPointBlocked(26, 22, 0.5)).toBe(true);
  });
});

describe('建物矩形の遮蔽', () => {
  /**
   * 中心タイル (6,6) が建物の矩形 20..28 を持つマップを作る
   * @param box 追加の矩形フィールド
   * @returns 衝突クエリ
   */
  function boxQuery(box: Partial<BuildingCollisionBox> = {}): MapCollisionQuery {
    const map = makeMap({ buildingBoxes: [{ minX: 20, maxX: 28, minY: 20, maxY: 28, ...box }] });
    map.tiles[idx(6, 6)] = TileType.BUILDING;
    return makeQuery(map);
  }

  it.each([
    { side: '西', touch: [19, 24], overlap: [19.25, 24] },
    { side: '東', touch: [29, 24], overlap: [28.75, 24] },
    { side: '北', touch: [24, 19], overlap: [24, 19.25] },
    { side: '南', touch: [24, 29], overlap: [24, 28.75] },
  ])('$side 辺に接するだけなら通れ、重なれば遮られる', ({ touch, overlap }) => {
    const query = boxQuery();
    expect(query.isPointBlocked(touch[0], touch[1], 1)).toBe(false);
    expect(query.isPointBlocked(overlap[0], overlap[1], 1)).toBe(true);
  });

  it('屋上の 15cm 下まで上がっていれば建物の上を通過できる', () => {
    const query = boxQuery({ topZ: 10 });
    const edge = 10 - 0.15;
    expect(query.isPointBlocked(24, 19.25, 1, edge)).toBe(false);
    expect(query.isPointBlocked(24, 19.25, 1, edge - 0.01)).toBe(true);
    expect(query.isPointBlocked(24, 19.25, 1)).toBe(true);
  });

  it('多角形の建物は外形の外側を遮らない', () => {
    const map = makeMap({
      buildingBoxes: [
        {
          minX: 20,
          maxX: 28,
          minY: 20,
          maxY: 28,
          polygon: [
            [20, 20],
            [28, 20],
            [20, 28],
          ],
        },
      ],
    });
    map.tiles[idx(5, 5)] = TileType.BUILDING;
    const query = makeQuery(map);

    expect(query.isPointBlocked(25, 24, 0.5)).toBe(false);
    expect(query.isPointBlocked(24.5, 24, 0.5)).toBe(true);
  });

  it('代表点のタイルが壊れて建物でなくなった矩形は遮らない', () => {
    const query = makeQuery(makeMap({ buildingBoxes: [{ minX: 20, maxX: 28, minY: 20, maxY: 28 }] }));
    expect(query.isPointBlocked(24, 19.25, 1)).toBe(false);
  });

  it('バケット境界をまたぐ矩形は両側のバケットから見つかる', () => {
    const map = makeMap({ buildingBoxes: [{ minX: 38, maxX: 46, minY: 20, maxY: 28 }] });
    map.tiles[idx(10, 6)] = TileType.BUILDING;
    const query = makeQuery(map);

    expect(query.isPointBlocked(37.5, 27.5, 1)).toBe(true);
    expect(query.isPointBlocked(45, 21, 1)).toBe(true);
  });

  it('建物タイルは矩形の屋上の 15cm 下まで上がれば進入でき、矩形が無ければ常に遮る', () => {
    const map = makeMap({ buildingBoxes: [{ minX: 20, maxX: 24, minY: 20, maxY: 24, topZ: 10 }] });
    map.tiles[idx(5, 5)] = TileType.BUILDING;
    map.tiles[idx(1, 1)] = TileType.BUILDING;
    const query = makeQuery(map);
    const edge = 10 - 0.15;

    expect(query.isTileBlockedForZ(5, 5, edge)).toBe(false);
    expect(query.isTileBlockedForZ(5, 5, edge - 0.01)).toBe(true);
    expect(query.isTileBlockedForZ(1, 1, 100)).toBe(true);
  });
});

describe('車両用の近傍矩形取得', () => {
  it('複数バケットにまたがる矩形を 1 回だけ返し、代表点が建物でない矩形は除く', () => {
    const live = { minX: 38, maxX: 46, minY: 20, maxY: 28 };
    const broken = { minX: 30, maxX: 34, minY: 20, maxY: 28 };
    const map = makeMap({ buildingBoxes: [live, broken] });
    map.tiles[idx(10, 6)] = TileType.BUILDING;
    const query = makeQuery(map);

    expect(query.getActiveBuildingBoxesNear(29, 47, 19, 29)).toEqual([live]);
  });

  it.each([
    [10, 20, 0, 40],
    [28, 40, 0, 40],
    [0, 40, 10, 20],
    [0, 40, 28, 40],
  ])('四辺に接するだけの範囲 (%d..%d, %d..%d) では返さない', (minX, maxX, minY, maxY) => {
    const map = makeMap({ buildingBoxes: [{ minX: 20, maxX: 28, minY: 20, maxY: 28 }] });
    map.tiles[idx(6, 6)] = TileType.BUILDING;
    expect(makeQuery(map).getActiveBuildingBoxesNear(minX, maxX, minY, maxY)).toEqual([]);
  });

  it('該当が無いときは結果バッファではなく空の共有配列を返す', () => {
    const map = makeMap({ buildingBoxes: [{ minX: 20, maxX: 28, minY: 20, maxY: 28 }] });
    map.tiles[idx(6, 6)] = TileType.BUILDING;
    const query = makeQuery(map);
    const hit = query.getActiveBuildingBoxesNear(21, 22, 21, 22);
    const empty = query.getActiveBuildingBoxesNear(1, 2, 1, 2);

    expect(empty).toEqual([]);
    expect(empty).not.toBe(hit);
  });

  it('建物配列を差し替えると新しい矩形を返す', () => {
    const map = makeMap({ buildingBoxes: [{ minX: 20, maxX: 28, minY: 20, maxY: 28 }] });
    map.tiles[idx(6, 6)] = TileType.BUILDING;
    map.tiles[idx(2, 2)] = TileType.BUILDING;
    const query = makeQuery(map);
    const next = { minX: 6, maxX: 12, minY: 6, maxY: 12 };
    map.buildingBoxes = [next];

    expect(query.getActiveBuildingBoxesNear(0, 30, 0, 30)).toEqual([next]);
  });

  it('橋脚は下端 50cm 下から上端の手前までの高度で、範囲が重なるものだけを返す', () => {
    const pillar = { x: 10, y: 10, w: 2, d: 4, zBottom: 2, zTop: 8, kind: 'column' as const };
    const query = makeQuery(makeMap(), {
      walkSurface: { heightAt: vi.fn().mockReturnValue(null), viaductPillars: [pillar] },
    });
    const box = { minX: 9, maxX: 11, minY: 8, maxY: 12 };

    expect(query.getActiveBuildingBoxesNear(0, 20, 0, 20, 1.5)).toEqual([box]);
    expect(query.getActiveBuildingBoxesNear(0, 20, 0, 20, 7.99)).toEqual([box]);
    expect(query.getActiveBuildingBoxesNear(0, 20, 0, 20, 1.49)).toEqual([]);
    expect(query.getActiveBuildingBoxesNear(0, 20, 0, 20, 8)).toEqual([]);
    expect(query.getActiveBuildingBoxesNear(0, 20, 0, 20)).toEqual([]);
    expect(query.getActiveBuildingBoxesNear(0, 9, 0, 20, 3)).toEqual([]);
    expect(query.getActiveBuildingBoxesNear(11, 20, 0, 20, 3)).toEqual([]);
    expect(query.getActiveBuildingBoxesNear(0, 20, 0, 8, 3)).toEqual([]);
    expect(query.getActiveBuildingBoxesNear(0, 20, 12, 20, 3)).toEqual([]);
  });

  it('擁壁は上端を両端で補間し、下端 50cm 下から返し、長さ 0 の擁壁は無視する', () => {
    const wall = { x0: 10, y0: 10, x1: 20, y1: 10, zBottom: 2, zTop: 4, zTop1: 8 };
    const point = { x0: 30, y0: 30, x1: 30, y1: 30, zBottom: 0, zTop: 9 };
    const query = makeQuery(makeMap(), {
      walkSurface: {
        heightAt: vi.fn().mockReturnValue(null),
        writeRetainingWallsNear: vi.fn((_x0: number, _x1: number, _y0: number, _y1: number, out: object[]) => {
          // 3 件目は前の検索の残り（件数の外なので読まれない）
          out.splice(0, 3, wall, point, wall);
          return 2;
        }),
      },
    });
    /**
     * 擁壁中央付近の範囲で見つかる矩形数を返す
     * @param z 車両の高度
     * @returns 矩形数
     */
    function found(z: number): number {
      return query.getActiveBuildingBoxesNear(14, 16, 9, 11, z).length;
    }

    // 中央 (t=0.5) の上端は 6m。6 - 0.65 未満なら衝突する
    expect([found(1.5), found(1.49), found(5.3), found(5.4)]).toEqual([1, 0, 1, 0]);
    expect(query.getActiveBuildingBoxesNear(29, 31, 29, 31, 1)).toEqual([]);
    expect(query.getActiveBuildingBoxesNear(14, 16, 10.15, 12, 3)).toEqual([]);
    expect(query.getActiveBuildingBoxesNear(14, 16, 8, 9.85, 3)).toEqual([]);
  });
});

describe('頂点が 3 未満の多角形を持つ建物矩形', () => {
  /**
   * 空の多角形を持つ矩形 20..28 と、中心タイル (6,6) を建物にしたマップのクエリを作る
   * @returns 衝突クエリと矩形
   */
  function emptyPolygonQuery(): { query: MapCollisionQuery; box: BuildingCollisionBox } {
    const box = { minX: 20, maxX: 28, minY: 20, maxY: 28, topZ: 9, polygon: [] };
    const map = makeMap({ buildingBoxes: [box] });
    map.tiles[idx(6, 6)] = TileType.BUILDING;
    return { query: makeQuery(map), box };
  }

  it('外形を矩形として扱い、代表点に矩形の中心を使う', () => {
    const { query, box } = emptyPolygonQuery();
    expect(query.getActiveBuildingBoxesNear(21, 22, 21, 22)).toEqual([box]);
    expect(query.surface.getBuildingTopAt(21, 21)).toBe(9);
    expect(query.isPointBlocked(24, 19.25, 1)).toBe(true);
  });

  it('頂点が 1 つだけの多角形でも、代表点はその頂点ではなく矩形の中心を使う', () => {
    const box = { minX: 20, maxX: 28, minY: 20, maxY: 28, polygon: [[1, 1]] as Array<[number, number]> };
    const map = makeMap({ buildingBoxes: [box] });
    map.tiles[idx(6, 6)] = TileType.BUILDING;
    expect(makeQuery(map).getActiveBuildingBoxesNear(21, 22, 21, 22)).toEqual([box]);
  });
});

describe('多角形の辺との接触', () => {
  it('円が斜めの辺にちょうど接するだけなら遮らず、食い込めば遮る', () => {
    // 斜辺 (20,20)-(36,32) の中点 (28,26) から外向き法線 (-0.6, 0.8) へ 1.25m 離れた点が接点になる
    const polygon: Array<[number, number]> = [
      [20, 20],
      [60, 20],
      [60, 32],
      [36, 32],
    ];
    const map = makeMap({ buildingBoxes: [{ minX: 20, maxX: 60, minY: 20, maxY: 32, polygon }] });
    map.tiles[idx(11, 6)] = TileType.BUILDING;
    const query = makeQuery(map);

    expect(query.isPointBlocked(27.25, 27, 1.25)).toBe(false);
    expect(query.isPointBlocked(27.31, 26.92, 1.25)).toBe(true);
  });
});

describe('静的クリア判定の 1 列・1 行だけの矩形', () => {
  it.each([
    {
      name: '1 列',
      box: { minX: 25.6, maxX: 25.7, minY: 13, maxY: 30 },
      probes: [
        [5, 4],
        [6, 4],
        [7, 4],
      ],
    },
    {
      name: '1 行',
      box: { minX: 13, maxX: 30, minY: 25.6, maxY: 25.7 },
      probes: [
        [4, 5],
        [4, 6],
        [4, 7],
      ],
    },
  ])('$name に収まる矩形でもそのタイルを要検査にする', ({ box, probes }) => {
    const query = makeQuery(makeMap({ buildingBoxes: [box] }), { walkSurface: probeSurface() });
    expect(probes.map(([tx, ty]) => isClear(query, tx, ty))).toEqual([true, false, true]);
  });
});

describe('近傍矩形取得の繰り返し', () => {
  it('同じ範囲を続けて問い合わせても毎回同じ矩形を返す', () => {
    const box = { minX: 20, maxX: 28, minY: 20, maxY: 28 };
    const map = makeMap({ buildingBoxes: [box] });
    map.tiles[idx(6, 6)] = TileType.BUILDING;
    const query = makeQuery(map);

    expect(query.getActiveBuildingBoxesNear(21, 22, 21, 22)).toEqual([box]);
    expect(query.getActiveBuildingBoxesNear(21, 22, 21, 22)).toEqual([box]);
  });
});

it('タイル境界で判定を共有しても坂・建物・段差を四隅で個別に調べた結果と一致する', () => {
  const map = makeMap();
  map.slopeTiles[idx(4, 4)] = 1;
  map.slopeTiles[idx(5, 5)] = 2;
  map.baseElevations[idx(5, 4)] = 1;
  map.tiles[idx(3, 4)] = TileType.BUILDING;
  const query = makeQuery(map);
  const radius = 0.6;
  /**
   * 四隅の各点でタイル判定をやり直す参照実装。
   * @param x 中心X
   * @param y 中心Y
   * @param z 現在の高さ
   * @returns いずれかの頂点が遮蔽される場合は true
   */
  function checkAllCorners(x: number, y: number, z?: number): boolean {
    return [x - radius, x + radius].some((sx) =>
      [y - radius, y + radius].some((sy) => {
        const tx = Math.floor(sx / TS);
        const ty = Math.floor(sy / TS);
        if (z === undefined) return query.surface.isBuildingTile(tx, ty);
        return (
          query.isTileBlockedForZ(tx, ty, z, x, y, radius) ||
          (map.slopeTiles[idx(tx, ty)] > 0 && query.surface.getGroundElevationAt(sx, sy) > z + 0.65)
        );
      }),
    );
  }
  for (const x of [16, 17, 19.5, 20, 21, 23.5]) {
    for (const y of [16, 17, 19.5, 20, 21, 23.5]) {
      for (const z of [undefined, 0, 0.5, 1, 2]) {
        const blocked = checkAllCorners(x, y, z);
        expect(query.isPointBlocked(x, y, radius, z), `x=${x}, y=${y}, z=${z}`).toBe(blocked);
      }
    }
  }
});
