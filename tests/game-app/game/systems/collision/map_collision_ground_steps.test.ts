import { describe, expect, it, vi } from 'vitest';
import { MapCollisionQuery } from '../../../../../src/game-app/game/systems/collision/MapCollisionQuery';
import { type BuildingCollisionBox, TileType } from '../../../../../src/map/MapData';
import { idx, makeMap, makeQuery, stubTerrain, TS, W } from '../../../../helpers/map/collisionQueryFixture';

describe('接地高度', () => {
  it('旧タイルマップで標高・傾斜配列が無ければ 0m を返す', () => {
    const query = makeQuery(makeMap({ baseElevations: undefined, slopeTiles: undefined }));
    expect(query.surface.getGroundElevationAt(10, 10)).toBe(0);
  });

  it('屋上が地面より低ければ地面の高さを返す', () => {
    const map = makeMap({ buildingBoxes: [{ minX: 20, maxX: 28, minY: 20, maxY: 28, topZ: 1 }] });
    map.tiles[idx(6, 6)] = TileType.BUILDING;
    map.baseElevations.fill(4);
    const query = makeQuery(map);

    expect(query.surface.getGroundElevationAt(24, 24, 5)).toBe(2);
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

    expect(higher.surface.getGroundElevationAt(10, 10)).toBe(3);
    expect(higher.surface.getGroundElevationAt(10, 10, 10)).toBe(5);
    expect(lower.surface.getGroundElevationAt(10, 10)).toBe(2);
    expect(lower.surface.getGroundElevationAt(10, 10, 10)).toBe(2);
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
    expect(query.surface.getGroundElevationAt(10, 10)).toBe(-3);
  });
});
