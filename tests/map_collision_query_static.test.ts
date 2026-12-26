/**
 * MapCollisionQuery の静的な遮蔽判定（タイル範囲・建物矩形・高架構造物・崖・視界・スポーン）を、
 * 小さな合成マップで境界値まで検証する。
 */
import { describe, expect, it, vi } from 'vitest';
import type { WalkSurfaceIndex } from '../src/domain/road/walkSurface';
import type { TerrainSurface } from '../src/domain/terrain/terrainSurface';
import type { PlayerActor } from '../src/game-app/game/CharacterActor';
import { PLAYER_VISIBILITY_RADIUS } from '../src/game-app/game/constants';
import { MapCollisionQuery, type MapCollisionQueryOptions } from '../src/game-app/game/systems/MapCollisionQuery';
import { BIOME_LIST, type BuildingCollisionBox, type CityMapData, TileType } from '../src/map/MapData';

/** タイルサイズ [m]（1 以外にして乗除の取り違えを区別する） */
const TS = 4;
/** マップ幅 [タイル] */
const W = 12;
/** マップ高さ [タイル] */
const H = 10;

/**
 * 全面が道路の合成マップを作る
 * @param overrides 上書きするフィールド
 * @returns 合成マップ
 */
function makeMap(overrides: Record<string, unknown> = {}): CityMapData {
  const n = W * H;
  const map: Record<string, unknown> = {
    id: 'mcq_static_test',
    width: W,
    height: H,
    chunkSize: 8,
    tileSize: TS,
    tiles: new Uint8Array(n).fill(TileType.ROAD),
    baseElevations: new Uint8Array(n),
    slopeTiles: new Uint8Array(n),
    medianTiles: new Uint8Array(n),
    biomes: new Uint8Array(n),
    spawnPoints: [],
    ...overrides,
  };
  return map as unknown as CityMapData;
}

/**
 * タイル座標から配列インデックスを求める
 * @param tx タイル X
 * @param ty タイル Y
 * @returns インデックス
 */
function idx(tx: number, ty: number): number {
  return ty * W + tx;
}

/**
 * 衝突クエリを作る
 * @param map 合成マップ
 * @param options 追加オプション
 * @param players プレイヤー一覧
 * @returns 衝突クエリ
 */
function makeQuery(
  map: CityMapData,
  options: Partial<MapCollisionQueryOptions> = {},
  players: PlayerActor[] = [],
): MapCollisionQuery {
  return new MapCollisionQuery(map, () => players, { terrain: null, random: vi.fn().mockReturnValue(0), ...options });
}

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

/**
 * 地形面のテスト用スタブを作る
 * @param meshHeightAt メッシュ高さ関数
 * @param evaluate 地形評価関数
 * @returns 地形面
 */
function stubTerrain(
  meshHeightAt: (x: number, y: number) => number,
  evaluate: (x: number, y: number) => { z: number; isCliffEdge: boolean },
): TerrainSurface {
  return {
    meshHeightAt,
    evaluate: vi.fn((x: number, y: number) => ({ slopeRadians: 0, ...evaluate(x, y) })),
  } as unknown as TerrainSurface;
}

/**
 * プレイヤーのテスト用スタブを作る
 * @param fields 上書きするフィールド
 * @returns プレイヤー
 */
function stubPlayer(fields: Partial<Record<'id' | 'x' | 'y' | 'vx' | 'vy', number | string>> & { vehicleId?: string }) {
  return { id: 'p1', x: 0, y: 0, vx: 0, vy: 0, vehicleId: null, ...fields } as unknown as PlayerActor;
}

describe('タイル種別とバイオームの参照', () => {
  it('マップの四辺の内側は実タイル、外側は建物として扱う', () => {
    const map = makeMap();
    map.tiles[idx(0, 0)] = TileType.PARK;
    map.tiles[idx(W - 1, H - 1)] = TileType.SIDEWALK;
    const query = makeQuery(map);

    expect(query.getTileAtWorld(0, 0)).toBe(TileType.PARK);
    expect(query.getTileAtWorld(W * TS - 0.01, H * TS - 0.01)).toBe(TileType.SIDEWALK);
    expect(query.getTileAtWorld(-0.01, 5)).toBe(TileType.BUILDING);
    expect(query.getTileAtWorld(5, -0.01)).toBe(TileType.BUILDING);
    expect(query.getTileAtWorld(W * TS, 5)).toBe(TileType.BUILDING);
    expect(query.getTileAtWorld(5, H * TS)).toBe(TileType.BUILDING);
  });

  it('範囲外はバイオームの既定値、範囲内はタイルのインデックスを返す', () => {
    const map = makeMap();
    map.biomes[idx(W - 1, H - 1)] = 1;
    const query = makeQuery(map);

    expect(query.getBiomeAtWorld(0, 0)).toBe(BIOME_LIST[0]);
    expect(query.getBiomeAtWorld(W * TS - 0.01, H * TS - 0.01)).toBe(BIOME_LIST[1]);
    for (const [x, y] of [
      [-0.01, 5],
      [5, -0.01],
      [W * TS, 5],
      [5, H * TS],
    ]) {
      expect(query.getBiomeAtWorld(x, y)).toBe('shibuya_neon');
    }
  });

  it('バイオーム配列が無ければ 2 番、対応表に無い番号は先頭、対応表が空なら既定値を返す', () => {
    expect(makeQuery(makeMap({ biomes: undefined, biomeIds: ['a', 'b', 'c'] })).getBiomeAtWorld(5, 5)).toBe('c');
    const map = makeMap({ biomeIds: ['x'] });
    map.biomes[idx(1, 1)] = 5;
    expect(makeQuery(map).getBiomeAtWorld(5, 5)).toBe('x');
    expect(makeQuery(makeMap({ biomeIds: [] })).getBiomeAtWorld(5, 5)).toBe('shibuya_neon');
  });

  it('マップ外・建物・橋脚列のタイルを通行不可とする', () => {
    const map = makeMap();
    map.tiles[idx(2, 2)] = TileType.BUILDING;
    map.medianTiles[idx(3, 2)] = 3;
    map.medianTiles[idx(4, 2)] = 2;
    const query = makeQuery(map);

    expect(query.isBuildingTile(0, 0)).toBe(false);
    expect(query.isBuildingTile(W - 1, H - 1)).toBe(false);
    expect([query.isBuildingTile(-1, 1), query.isBuildingTile(1, -1)]).toEqual([true, true]);
    expect([query.isBuildingTile(W, 1), query.isBuildingTile(1, H)]).toEqual([true, true]);
    expect([query.isBuildingTile(2, 2), query.isBuildingTile(3, 2), query.isBuildingTile(4, 2)]).toEqual([
      true,
      true,
      false,
    ]);
  });
});

describe('接地高度', () => {
  it('旧タイルマップで標高・傾斜配列が無ければ 0m を返す', () => {
    const query = makeQuery(makeMap({ baseElevations: undefined, slopeTiles: undefined }));
    expect(query.getGroundElevationAt(10, 10)).toBe(0);
  });

  it('屋上が地面より低ければ地面の高さを返す', () => {
    const map = makeMap({ buildingBoxes: [{ minX: 20, maxX: 28, minY: 20, maxY: 28, topZ: 1 }] });
    map.tiles[idx(6, 6)] = TileType.BUILDING;
    map.baseElevations.fill(4);
    const query = makeQuery(map);

    expect(query.getGroundElevationAt(24, 24, 5)).toBe(2);
  });

  it('地形面と路面のうち高い方を返し、高度指定時は高度別の路面を使う', () => {
    const terrain = stubTerrain(
      () => 2,
      () => ({ z: 2, isCliffEdge: false }),
    );
    const higher = makeQuery(makeMap(), {
      terrain,
      walkSurface: { heightAt: vi.fn().mockReturnValue(3), heightAtForZ: vi.fn().mockReturnValue(5) },
    });
    const lower = makeQuery(makeMap(), { terrain, walkSurface: { heightAt: vi.fn().mockReturnValue(1) } });

    expect(higher.getGroundElevationAt(10, 10)).toBe(3);
    expect(higher.getGroundElevationAt(10, 10, 10)).toBe(5);
    expect(lower.getGroundElevationAt(10, 10)).toBe(2);
    expect(lower.getGroundElevationAt(10, 10, 10)).toBe(2);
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

describe('スロープ出口の接続判定', () => {
  it('傾斜配列が無ければ接続しない', () => {
    const query = makeQuery(makeMap({ slopeTiles: undefined }));
    expect(query.isSlopeExitConnected(3, 3, 14, 14, 0.5)).toBe(false);
  });

  it('マップの左右端の外を隣の行のスロープと取り違えない', () => {
    const left = makeMap();
    left.slopeTiles[idx(W - 1, 0)] = 2;
    expect(makeQuery(left).isSlopeExitConnected(0, 1, 0.2, 6, 0.5)).toBe(false);

    const right = makeMap();
    right.slopeTiles[idx(0, 2)] = 4;
    expect(makeQuery(right).isSlopeExitConnected(W - 1, 1, W * TS - 0.2, 6, 0.5)).toBe(false);
  });
});

describe('v3 地形の崖判定', () => {
  /**
   * 崖縁フラグ付きの地形で、タイル (tx,ty) が現在高度 0 で遮られるかを返す
   * @param mesh メッシュ高さ関数
   * @param tx タイル X
   * @param ty タイル Y
   * @param currentZ 現在高度
   * @returns 遮られるなら true
   */
  function cliffBlocked(mesh: (x: number, y: number) => number, tx: number, ty: number, currentZ = 0): boolean {
    const terrain = stubTerrain(mesh, () => ({ z: 5, isCliffEdge: true }));
    return makeQuery(makeMap(), { terrain }).isTileBlockedForZ(tx, ty, currentZ);
  }

  it.each([
    { name: '西端 x=20', mesh: vi.fn((x: number, _y: number) => (x >= 20 ? 5 : 0)) },
    { name: '東端 x=24', mesh: vi.fn((x: number, _y: number) => (x >= 24 ? 5 : 0)) },
    { name: '北端 y=12', mesh: vi.fn((_x: number, y: number) => (y >= 12 ? 5 : 0)) },
    { name: '南端 y=16', mesh: vi.fn((_x: number, y: number) => (y >= 16 ? 5 : 0)) },
  ])('タイル (5,3) の $name の段差を崖とみなし、0.65m ちょうどの段差は崖としない', ({ mesh }) => {
    expect(cliffBlocked(mesh, 5, 3)).toBe(true);
    expect(cliffBlocked((x, y) => (mesh(x, y) > 0 ? 0.65 : 0), 5, 3)).toBe(false);
  });

  it('25m の地形セル境界がタイル内にあればそこを優先して調べる', () => {
    expect(cliffBlocked((x) => (x >= 25 ? 5 : 0), 6, 3)).toBe(true);
    expect(cliffBlocked((_x, y) => (y >= 25 ? 5 : 0), 5, 6)).toBe(true);
    // タイル (5,3) の範囲外にあるセル境界の段差は無関係
    expect(cliffBlocked((x) => (x >= 25 ? 5 : 0), 5, 3)).toBe(false);
  });

  it('崖縁でも段差の無い平らな面は遮らない', () => {
    expect(cliffBlocked(() => 1, 5, 3)).toBe(false);
  });

  it('崖の上端より 0.65m 以上低いときだけ遮り、崖でないタイルは低くても遮らない', () => {
    const terrain = stubTerrain(
      (x) => (x >= 24 ? 5 : 0),
      (x, y) => ({ z: 5, isCliffEdge: x === 5.5 * TS && y === 3.5 * TS }),
    );
    const query = makeQuery(makeMap(), { terrain });

    expect(query.isTileBlockedForZ(5, 3, 4.34)).toBe(true);
    expect(query.isTileBlockedForZ(5, 3, 4.35)).toBe(false);
    expect(query.isTileBlockedForZ(4, 3, -1)).toBe(false);
  });
});

describe('旧タイル地形の段差と四隅判定', () => {
  it('スロープタイルは基本標高が高くても段差として遮らない', () => {
    const map = makeMap();
    map.baseElevations[idx(3, 3)] = 10;
    map.slopeTiles[idx(3, 3)] = 1;
    map.baseElevations[idx(4, 3)] = 10;
    const query = makeQuery(map);

    expect(query.isTileBlockedForZ(3, 3, 0)).toBe(false);
    expect(query.isTileBlockedForZ(4, 3, 0)).toBe(true);
  });

  it('傾斜配列が無いマップでも段差を遮る', () => {
    const map = makeMap({ slopeTiles: undefined });
    map.baseElevations[idx(4, 3)] = 10;
    expect(makeQuery(map).isTileBlockedForZ(4, 3, 0)).toBe(true);
  });

  it.each([
    { corner: '左上', tx: 1, ty: 1 },
    { corner: '右上', tx: 2, ty: 1 },
    { corner: '左下', tx: 1, ty: 2 },
    { corner: '右下', tx: 2, ty: 2 },
  ])('$corner の角だけが建物タイルに掛かっても遮る', ({ tx, ty }) => {
    const map = makeMap();
    const query = makeQuery(map);
    expect(query.isPointBlocked(8, 8, 1)).toBe(false);

    map.tiles[idx(tx, ty)] = TileType.BUILDING;
    expect(makeQuery(map).isPointBlocked(8, 8, 1)).toBe(true);
  });

  it('スロープに掛かる角は、その地点の地面が現在高度より 0.65m を超えて高いときに遮る', () => {
    const map = makeMap();
    map.baseElevations[idx(1, 1)] = 2;
    map.slopeTiles[idx(1, 1)] = 3;
    const query = makeQuery(map);

    // 角 (7,7) の地面は (2 + 0.75) × 0.5 = 1.375m
    expect(query.isPointBlocked(8, 8, 1, 0)).toBe(true);
    expect(query.isPointBlocked(8, 8, 1, 0.8)).toBe(false);
  });
});

describe('プレイヤーとの距離と視界', () => {
  it('除外したプレイヤー以外で最も近い距離を返す', () => {
    const near = stubPlayer({ id: 'near', x: 3, y: 0 });
    const far = stubPlayer({ id: 'far', x: 0, y: 5 });
    const query = makeQuery(makeMap(), {}, [near, far]);

    expect(query.minDistanceToPlayers(0, 0)).toBe(3);
    expect(query.minDistanceToPlayers(0, 0, 'near')).toBe(5);
    expect(makeQuery(makeMap()).minDistanceToPlayers(0, 0)).toBe(Infinity);
  });

  it('止まっている徒歩プレイヤーの可視半径ちょうどは視界内、除外したプレイヤーは見ない', () => {
    const R = PLAYER_VISIBILITY_RADIUS;
    const query = makeQuery(makeMap(), {}, [stubPlayer({})]);

    expect(query.isOutsideAllPlayersVisibility(R, 0)).toBe(false);
    expect(query.isOutsideAllPlayersVisibility(R + 0.01, 0)).toBe(true);
    expect(query.isOutsideAllPlayersVisibility(0, 0, 'p1')).toBe(true);
  });

  it.each([
    { scenario: '徒歩で秒速 0.5m 以下', player: { vx: 0.5 } },
    { scenario: '乗車中だが車両速度が取得できない（徒歩の速度で判定する）', player: { vehicleId: 'car' } },
  ])('$scenario なら先読みせず、可視半径のすぐ外は視界外とする', ({ player }) => {
    const query = makeQuery(makeMap(), {}, [stubPlayer(player)]);
    expect(query.isOutsideAllPlayersVisibility(PLAYER_VISIBILITY_RADIUS + 0.05, 0)).toBe(true);
  });

  it('速く走る徒歩プレイヤーは進行方向へ 0.15 秒先読みし、速度に応じて視界を広げる', () => {
    // camX = 6、camH = 20.8 + 40 × 0.72 = 49.6、視界半径 = 49.6 × 0.95 = 47.12
    const query = makeQuery(makeMap(), {}, [stubPlayer({ vx: 40 })]);
    /**
     * 地点が全プレイヤーの視界外かを返す
     * @param x X 座標
     * @param y Y 座標
     * @returns 視界外なら true
     */
    function outside(x: number, y: number): boolean {
      return query.isOutsideAllPlayersVisibility(x, y);
    }

    expect([outside(53, 0), outside(-41, 0), outside(53.2, 0), outside(56, 0)]).toEqual([false, false, true, true]);
    expect(outside(46, 30)).toBe(true);
    expect(outside(6, 47)).toBe(false);

    const vertical = makeQuery(makeMap(), {}, [stubPlayer({ vy: 40 })]);
    expect([vertical.isOutsideAllPlayersVisibility(0, 53), vertical.isOutsideAllPlayersVisibility(0, -41.5)]).toEqual([
      false,
      true,
    ]);
  });

  it('乗車中は車両の速度で 0.45 秒先読みし、止まっていても車両カメラの視界を使う', () => {
    const player = stubPlayer({ vehicleId: 'car', vx: 99 });
    const stopped = makeQuery(makeMap(), { getVehicleVelocity: vi.fn().mockReturnValue({ vx: 0, vy: 0 }) }, [player]);
    // camH = 36、視界半径 = 34.2
    expect([stopped.isOutsideAllPlayersVisibility(34, 0), stopped.isOutsideAllPlayersVisibility(34.4, 0)]).toEqual([
      false,
      true,
    ]);

    // camX = 9、camH = 36 + 20 × 0.9 = 54、視界半径 = 51.3
    const moving = makeQuery(makeMap(), { getVehicleVelocity: vi.fn().mockReturnValue({ vx: 20, vy: 0 }) }, [player]);
    expect([moving.isOutsideAllPlayersVisibility(60, 0), moving.isOutsideAllPlayersVisibility(-42.5, 0)]).toEqual([
      false,
      true,
    ]);
  });
});

describe('安全なスポーン地点', () => {
  const pb = { minX: 4, maxX: 44, minY: 4, maxY: 36, hasBorder: true };
  const valid = { x: 20, y: 20 };

  it.each([
    { side: '西', bad: { x: 4.5, y: 20 }, edge: { x: pb.minX + 0.6, y: 20 } },
    { side: '東', bad: { x: 43.5, y: 20 }, edge: { x: pb.maxX - 0.6, y: 20 } },
    { side: '北', bad: { x: 20, y: 4.5 }, edge: { x: 20, y: pb.minY + 0.6 } },
    { side: '南', bad: { x: 20, y: 35.5 }, edge: { x: 20, y: pb.maxY - 0.6 } },
  ])('境界の $side 側 0.6m 以内の固定地点を避け、ちょうど 0.6m は使う', ({ bad, edge }) => {
    expect(makeQuery(makeMap({ playableBounds: pb, spawnPoints: [bad, valid] })).selectSafeSpawnPoint()).toEqual(valid);
    expect(makeQuery(makeMap({ playableBounds: pb, spawnPoints: [edge, valid] })).selectSafeSpawnPoint()).toEqual(edge);
    const open = { ...pb, hasBorder: false };
    expect(makeQuery(makeMap({ playableBounds: open, spawnPoints: [bad, valid] })).selectSafeSpawnPoint()).toEqual(bad);
  });

  it('可視範囲外の候補が無ければ最も遠い候補、同距離なら先の候補を返す', () => {
    const player = stubPlayer({ id: 'other', x: 24, y: 20 });
    const far = { x: 24 + 10, y: 20 };
    const near = { x: 24 + 5, y: 20 };
    const mirror = { x: 24 - 10, y: 20 };

    expect(makeQuery(makeMap({ spawnPoints: [far, near] }), {}, [player]).selectSafeSpawnPoint()).toEqual(far);
    expect(makeQuery(makeMap({ spawnPoints: [far, mirror] }), {}, [player]).selectSafeSpawnPoint()).toEqual(far);
  });

  it('可視半径ちょうどの固定地点は可視範囲内として扱い、遠くの歩道を探す', () => {
    const player = stubPlayer({ id: 'other', x: 2, y: 2 });
    const map = makeMap({ spawnPoints: [{ x: 2 + PLAYER_VISIBILITY_RADIUS, y: 2 }] });
    map.tiles[idx(9, 7)] = TileType.SIDEWALK;

    expect(makeQuery(map, {}, [player]).selectSafeSpawnPoint()).toEqual({ x: 9.5 * TS, y: 7.5 * TS });
  });

  it('可視範囲外の固定地点があれば歩道を探さずそこを返す', () => {
    const player = stubPlayer({ id: 'other', x: 2, y: 2 });
    const spot = { x: 40, y: 36 };
    const map = makeMap({ spawnPoints: [spot] });
    map.tiles[idx(9, 7)] = TileType.SIDEWALK;

    expect(makeQuery(map, {}, [player]).selectSafeSpawnPoint()).toEqual(spot);
  });

  it('安全な候補が 1 つも無ければ固定地点から乱数で選ぶ', () => {
    const map = makeMap({
      spawnPoints: [
        { x: 2, y: 2 },
        { x: 6, y: 2 },
      ],
    });
    map.tiles.fill(TileType.BUILDING);
    const query = makeQuery(map, { random: vi.fn().mockReturnValue(0.6) }, [stubPlayer({ id: 'other' })]);

    expect(query.selectSafeSpawnPoint()).toEqual({ x: 6, y: 2 });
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
    expect(query.getBuildingTopAt(21, 21)).toBe(9);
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

describe('スロープ出口の接続（マップ端の行・列）', () => {
  it('左端の列・上端の行にあるスロープともつながる', () => {
    const west = makeMap();
    west.slopeTiles[idx(0, 3)] = 2;
    expect(makeQuery(west).isSlopeExitConnected(1, 3, 4.2, 14, 0.5)).toBe(true);

    const north = makeMap();
    north.slopeTiles[idx(3, 0)] = 3;
    expect(makeQuery(north).isSlopeExitConnected(3, 1, 14, 4.2, 0.5)).toBe(true);
  });

  it('段差タイル上でスロープにつながっていれば、1 タイル内の点を地面の高さで遮らない', () => {
    const map = makeMap();
    map.baseElevations[idx(5, 5)] = 4;
    map.slopeTiles[idx(4, 5)] = 2;
    const query = makeQuery(map);

    expect(query.isPointBlocked(20.5, 22, 0.5, 1)).toBe(false);
    expect(query.isPointBlocked(21.5, 22, 0.5, 1)).toBe(true);
  });
});

describe('崖判定の調べる位置', () => {
  /**
   * 崖縁フラグ付きの地形で、タイルが高度 0 から遮られるかを返す
   * @param mesh メッシュ高さ関数
   * @param tx タイル X
   * @param ty タイル Y
   * @param tileSize タイルサイズ
   * @returns 遮られるなら true
   */
  function blockedAt(mesh: (x: number, y: number) => number, tx: number, ty: number, tileSize = TS): boolean {
    const terrain = stubTerrain(mesh, () => ({ z: 5, isCliffEdge: true }));
    return makeQuery(makeMap({ tileSize }), { terrain }).isTileBlockedForZ(tx, ty, 0);
  }

  it('上下の段差はタイル中央の列で、左右の段差はタイル中央の行で調べる', () => {
    // タイル (5,3) の中央は (22, 14)
    expect(blockedAt((x, y) => (y >= 12 && x > 21.5 && x < 22.5 ? 5 : 0), 5, 3)).toBe(true);
    expect(blockedAt((x, y) => (x >= 20 && y > 13.5 && y < 14.5 ? 5 : 0), 5, 3)).toBe(true);
  });

  it.each([
    {
      name: '西端 x=28（セル境界 25 がタイルの左外）',
      mesh: vi.fn((x: number, _y: number) => (x >= 28 ? 5 : 0)),
      tx: 7,
      ty: 3,
    },
    {
      name: '西端 x=16（セル境界 25 がタイルの右外）',
      mesh: vi.fn((x: number, _y: number) => (x >= 16 ? 5 : 0)),
      tx: 4,
      ty: 3,
    },
    {
      name: '北端 y=28（セル境界 25 がタイルの上外）',
      mesh: vi.fn((_x: number, y: number) => (y >= 28 ? 5 : 0)),
      tx: 5,
      ty: 7,
    },
    {
      name: '北端 y=16（セル境界 25 がタイルの下外）',
      mesh: vi.fn((_x: number, y: number) => (y >= 16 ? 5 : 0)),
      tx: 5,
      ty: 4,
    },
  ])('$name の段差を見落とさない', ({ mesh, tx, ty }) => {
    expect(blockedAt(mesh, tx, ty)).toBe(true);
  });

  it('セル境界がタイルの右端・下端と一致するときはそこを調べ、反対側の端は調べない', () => {
    // タイルサイズ 5m のタイル (4,3) は x=20..25。セル境界 25 が右端に一致する
    expect(blockedAt((x) => (x >= 20 ? 5 : 0), 4, 3, 5)).toBe(false);
    expect(blockedAt((x) => (x >= 25 ? 5 : 0), 4, 3, 5)).toBe(true);
    expect(blockedAt((_x, y) => (y >= 20 ? 5 : 0), 3, 4, 5)).toBe(false);
  });

  it('マップ最上段の行の崖も遮る', () => {
    expect(blockedAt((x) => (x >= 24 ? 5 : 0), 5, 0)).toBe(true);
  });
});

describe('建物タイルの屋上判定', () => {
  /**
   * 建物タイル (5,5)（x,y=20..24）と指定の矩形を持つマップのクエリを作る
   * @param boxes 建物矩形
   * @param tileSize タイルサイズ
   * @param tile 建物にするタイル
   * @returns 衝突クエリ
   */
  function tileQuery(boxes: BuildingCollisionBox[], tileSize = TS, tile: [number, number] = [5, 5]): MapCollisionQuery {
    const map = makeMap({ buildingBoxes: boxes, tileSize });
    map.tiles[idx(tile[0], tile[1])] = TileType.BUILDING;
    return makeQuery(map);
  }

  it.each([
    { side: '東', box: { minX: 24, maxX: 30, minY: 18, maxY: 26 } },
    { side: '西', box: { minX: 14, maxX: 20, minY: 18, maxY: 26 } },
    { side: '南', box: { minX: 18, maxX: 26, minY: 24, maxY: 30 } },
    { side: '北', box: { minX: 18, maxX: 26, minY: 14, maxY: 20 } },
  ])('$side 辺に接するだけの矩形の屋上はタイルに使わない', ({ box }) => {
    expect(tileQuery([{ ...box, topZ: 3 }]).isTileBlockedForZ(5, 5, 100)).toBe(true);
  });

  it('タイルに重なる屋上のうち最も高いものを使う', () => {
    const query = tileQuery([
      { minX: 18, maxX: 26, minY: 18, maxY: 26, topZ: 6 },
      { minX: 18, maxX: 26, minY: 18, maxY: 26, topZ: 10 },
    ]);
    expect(query.isTileBlockedForZ(5, 5, 7)).toBe(true);
    expect(query.isTileBlockedForZ(5, 5, 9.9)).toBe(false);
  });

  it('タイルが 2 つのバケットにまたがるとき、後のバケットにだけある屋上も使う', () => {
    // タイルサイズ 3m のタイル (6,6) は x,y=18..21 で、20m のバケット境界をまたぐ
    const query = tileQuery([{ minX: 20.5, maxX: 25, minY: 18.5, maxY: 21, topZ: 4 }], 3, [6, 6]);
    expect(query.isTileBlockedForZ(6, 6, 100)).toBe(false);
  });
});

describe('接地高度の境界', () => {
  it('スロープの角の地面が現在高度 + 0.65m ちょうどなら遮らない', () => {
    const map = makeMap();
    map.baseElevations[idx(1, 1)] = 2;
    map.slopeTiles[idx(1, 1)] = 3;
    // 角 (7,7) の地面は 1.375m
    expect(makeQuery(map).isPointBlocked(8, 8, 1, 0.725)).toBe(false);
  });

  it('路面が無ければ負の地形高さをそのまま返す', () => {
    const terrain = stubTerrain(
      () => -3,
      () => ({ z: -3, isCliffEdge: false }),
    );
    const query = makeQuery(makeMap(), { terrain, walkSurface: { heightAt: vi.fn().mockReturnValue(null) } });
    expect(query.getGroundElevationAt(10, 10)).toBe(-3);
  });
});

describe('視界の境界と除外', () => {
  it('乗車中の視界半径ちょうどの地点は視界内とする', () => {
    const player = stubPlayer({ vehicleId: 'car' });
    const query = makeQuery(makeMap(), { getVehicleVelocity: vi.fn().mockReturnValue({ vx: 0, vy: 0 }) }, [player]);
    const viewRadius = Math.max(PLAYER_VISIBILITY_RADIUS, 36 * 0.95);
    expect(query.isOutsideAllPlayersVisibility(-viewRadius, 0)).toBe(false);
  });

  it('除外したプレイヤー以外の視界は判定に使う', () => {
    const query = makeQuery(makeMap(), {}, [stubPlayer({ id: 'a' }), stubPlayer({ id: 'b', x: 100 })]);
    expect(query.isOutsideAllPlayersVisibility(100, 0, 'a')).toBe(false);
    expect(query.isOutsideAllPlayersVisibility(0, 0, 'a')).toBe(true);
  });
});

describe('スポーン候補の選び方', () => {
  const player = stubPlayer({ id: 'other', x: 2, y: 2 });

  it('建物内など安全でない固定地点は、他の候補が無くても距離の評価に使わない', () => {
    const map = makeMap({
      spawnPoints: [
        { x: 2, y: 2 },
        { x: 6, y: 2 },
      ],
    });
    map.tiles.fill(TileType.BUILDING);
    const query = makeQuery(map, { random: vi.fn().mockReturnValue(0.1) }, [player]);
    expect(query.selectSafeSpawnPoint()).toEqual({ x: 2, y: 2 });
  });

  it('可視範囲外の固定地点を、より遠い歩道より優先する', () => {
    const spot = { x: 34, y: 2 };
    const map = makeMap({ spawnPoints: [spot] });
    map.tiles[idx(9, 7)] = TileType.SIDEWALK;
    const query = makeQuery(map, { random: vi.fn().mockReturnValue(0.99) }, [player]);
    expect(query.selectSafeSpawnPoint()).toEqual(spot);
  });

  it('可視範囲外の歩道が複数あれば、最も遠いものではなく乱数で選ぶ', () => {
    const map = makeMap({ spawnPoints: [{ x: 4, y: 4 }] });
    map.tiles[idx(8, 2)] = TileType.SIDEWALK;
    map.tiles[idx(9, 7)] = TileType.SIDEWALK;
    const query = makeQuery(map, { random: vi.fn().mockReturnValue(0) }, [player]);
    expect(query.selectSafeSpawnPoint()).toEqual({ x: 8.5 * TS, y: 2.5 * TS });
  });

  it('他のプレイヤーがいなければ安全な固定地点から乱数で選ぶ', () => {
    const spots = [
      { x: 10, y: 10 },
      { x: 30, y: 30 },
    ];
    const query = makeQuery(makeMap({ spawnPoints: spots }), { random: vi.fn().mockReturnValue(0.6) });
    expect(query.selectSafeSpawnPoint()).toEqual(spots[1]);
    expect(makeQuery(makeMap({ spawnPoints: spots }), {}, [player]).selectSafeSpawnPoint('other')).toEqual(spots[0]);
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
        if (z === undefined) return query.isBuildingTile(tx, ty);
        return (
          query.isTileBlockedForZ(tx, ty, z, x, y, radius) ||
          (map.slopeTiles[idx(tx, ty)] > 0 && query.getGroundElevationAt(sx, sy) > z + 0.65)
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
