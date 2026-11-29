import { describe, it, expect } from 'vitest';
import { WorldState } from '../src/game/WorldState';
import {
  BIOME_LIST,
  BIOME_NAMES,
  compileCityMap,
  ELEVATION_STEP_METERS,
  generateDefaultTopology,
  TileType,
} from '../src/map/MapData';
import { ChunkRenderer } from '../src/engine/ChunkRenderer';
import { InputAction } from '../src/input/InputManager';

/**
 * 条件一致タイルのワールド中心座標検索
 *
 * マップ全タイルを走査し、指定述語を最初に満たしたタイルのワールド中心座標を返す。
 * テストケース内の二重ループを共通化して認知的複雑度を抑えるために定義。
 * @param map - 検索対象の CityMap
 * @param predicate - タイルインデックスに対する判定関数
 * @returns 見つかったタイルのワールド中心座標。存在しない場合は null
 */
function findMapTileCenter(
  map: WorldState['map'],
  predicate: (idx: number) => boolean
): { x: number; y: number } | null {
  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      if (predicate(ty * map.width + tx)) {
        return { x: (tx + 0.5) * map.tileSize, y: (ty + 0.5) * map.tileSize };
      }
    }
  }
  return null;
}

/**
 * 坂・崖検証用の段差マップ領域セットアップ
 *
 * 指定した WorldState の一部領域を平坦な道路に書き換え、
 * 西側 elev=1、東側 elev=2、ty=11 のみにスロープ、ty=13 に崖を構成する。
 * テストケース内のマップ書き換えループを分離して認知的複雑度を抑えるために定義。
 * @param world - 書き換え対象の WorldState
 */
function setupSlopeAndCliffPatch(world: WorldState): void {
  const m = world.map;
  for (let ty = 10; ty <= 14; ty++) {
    for (let tx = 10; tx <= 15; tx++) {
      const i = ty * m.width + tx;
      m.tiles[i] = TileType.ROAD;
      m.medianTiles[i] = 0;
      m.slopeTiles[i] = 0;
      m.baseElevations[i] = tx <= 12 ? 1 : 2;
    }
  }
  // ty=11, tx=12 に東向き上り坂 (slopeTiles = 2)
  m.slopeTiles[11 * m.width + 12] = 2;
}

/**
 * 連続フレーム入力ステップ実行
 *
 * 指定回数だけ同じ入力を適用してワールドを 1/60 秒ずつ進める。
 * テストケース内の繰り返しループを共通化して認知的複雑度を抑えるために定義。
 * @param world - 対象の WorldState
 * @param playerId - 入力を適用するプレイヤー ID
 * @param steps - 実行フレーム数
 * @param seqStart - 開始シーケンス番号
 * @param input - 適用する入力パラメータ
 * @param input.moveX - 水平方向移動入力
 * @param input.moveY - 垂直方向移動入力
 * @param input.aimAngle - 照準角度（ラジアン）
 * @param input.actions - アクションビットフラグ
 */
function stepWithConstantInput(
  world: WorldState,
  playerId: string,
  steps: number,
  seqStart: number,
  input: { moveX: number; moveY: number; aimAngle: number; actions: number }
): void {
  for (let i = 0; i < steps; i++) {
    world.applyInput(playerId, { seq: seqStart + i, ...input });
    world.step(1 / 60);
  }
}

describe('本体処理 v2 対応 (WorldState & ChunkRenderer & バイオーム通知 & 高さ構造)', () => {
  it('WorldState は baseElevations に基づく地面高度を返し、expressway_pillars 中央分離帯を衝突ブロックとして扱う', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'yamanote_full',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });

    const elev2Pos = findMapTileCenter(
      world.map,
      (i) => world.map.baseElevations[i] === 2 && world.map.tiles[i] === TileType.ROAD
    );
    const pillarPos = findMapTileCenter(world.map, (i) => world.map.medianTiles[i] === 3);

    expect(elev2Pos).not.toBeNull();
    expect(world.getGroundElevationAt(elev2Pos!.x, elev2Pos!.y)).toBeCloseTo(2 * ELEVATION_STEP_METERS, 5);

    expect(pillarPos).not.toBeNull();
    expect(world.isPointBlocked(pillarPos!.x, pillarPos!.y, 0.45)).toBe(true);
  });

  it('プレイヤーと車両の Z 座標は地形の基底高度 (baseElevations) に追従し、台地上でも正しくジャンプ・着地する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'yamanote_full',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);

    // 標高 2 の道路タイルへ移動
    let elev2X = -1;
    let elev2Y = -1;
    for (let ty = 0; ty < world.map.height && elev2X < 0; ty++) {
      for (let tx = 0; tx < world.map.width; tx++) {
        const i = ty * world.map.width + tx;
        if (world.map.baseElevations[i] === 2 && world.map.tiles[i] === TileType.ROAD) {
          elev2X = (tx + 0.5) * world.map.tileSize;
          elev2Y = (ty + 0.5) * world.map.tileSize;
          break;
        }
      }
    }
    const expectedZ = 2 * ELEVATION_STEP_METERS;

    p1.x = elev2X;
    p1.y = elev2Y;
    p1.z = expectedZ;
    world.step(1 / 60);
    expect(p1.z).toBeCloseTo(expectedZ, 3);

    // 台地上からジャンプして高くなり、再び expectedZ に着地する
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.JUMP_HANDBRAKE });
    world.step(1 / 60);
    expect(p1.z).toBeGreaterThan(expectedZ);

    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    for (let i = 0; i < 90; i++) world.step(1 / 60);
    expect(p1.z).toBeCloseTo(expectedZ, 3);

    // 車両も台地上の高さに追従する
    const car = world.spawnVehicle('sedan', elev2X, elev2Y, 0);
    world.step(1 / 60);
    expect(car.z).toBeCloseTo(expectedZ, 3);
  });

  it('プレイヤーが異なるバイオームへ進入すると recentHudNotices にバイオーム名通知が発行され、同一バイオーム内では重複しない', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'yamanote_full',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);

    // 2つの異なるバイオーム位置を探す
    /**
     * 指定バイオーム道路座標検索
     *
     * 指定されたバイオームインデックスに属する最初の ROAD タイルの中心座標を返す。
     * バイオーム境界を跨ぐ移動テストの開始・終了地点を取得するために定義。
     * @param targetIdx - 検索対象のバイオームインデックス
     * @returns 見つかった道路タイルのワールド中心座標。存在しない場合は null
     */
    const findBiomePos = (targetIdx: number) => {
      for (let ty = 0; ty < world.map.height; ty++) {
        for (let tx = 0; tx < world.map.width; tx++) {
          const i = ty * world.map.width + tx;
          if (world.map.biomes[i] === targetIdx && world.map.tiles[i] === TileType.ROAD) {
            return { x: (tx + 0.5) * world.map.tileSize, y: (ty + 0.5) * world.map.tileSize };
          }
        }
      }
      return null;
    };

    const posA = findBiomePos(BIOME_LIST.indexOf('imperial_moat'))!;
    const posB = findBiomePos(BIOME_LIST.indexOf('shibuya_neon'))!;
    expect(posA).not.toBeNull();
    expect(posB).not.toBeNull();

    // バイオーム A へ進入
    p1.x = posA.x;
    p1.y = posA.y;
    world.step(1 / 60);
    const noticeA = world.recentHudNotices.find((n) => n.kind === 'biome' && n.playerId === p1.id);
    expect(noticeA?.text).toBe(BIOME_NAMES.imperial_moat);

    // 同じバイオーム内で少し移動しても再通知されない
    p1.x += 0.2;
    world.step(1 / 60);
    expect(world.recentHudNotices.some((n) => n.kind === 'biome' && n.playerId === p1.id)).toBe(false);

    // バイオーム B へ進入すると新バイオーム名が通知される
    p1.x = posB.x;
    p1.y = posB.y;
    world.step(1 / 60);
    const noticeB = world.recentHudNotices.find((n) => n.kind === 'biome' && n.playerId === p1.id);
    expect(noticeB?.text).toBe(BIOME_NAMES.shibuya_neon);
  });

  it('ChunkRenderer は v2 要素 (歩道高さ・中央分離帯・横断歩道・高架構造・バイオームパレット) を含めて破綻なく構築できる', () => {
    const topo = generateDefaultTopology('tokyo');
    const map = compileCityMap(topo, { blocks: {} }, { patches: [] }, 'tokyo');
    const renderer = new ChunkRenderer(map, 'noon');
    expect(renderer.group.children.length).toBeGreaterThan(4);
  });

  it('坂(スロープ)からは低い場所から高い場所へ登れ、坂以外(崖)からは登れないが、高い場所からは坂でも坂以外でも降りられる', () => {
    // テスト用の小さな段差マップを作成: 左半分(x<16)は elev=1, 右半分(x>=16)は elev=2
    // y=16 の道路だけ x=15 がスロープ (elev 1 -> 2), y=24 はスロープなしの崖
    const topo = generateDefaultTopology('shibuya');
    const baseMap = compileCityMap(topo, { blocks: {} }, { patches: [] }, 'shibuya');
    const ts = baseMap.tileSize;

    // 明確なテスト環境をパッチで構成する:
    // tx=10..15, ty=10..15 を平坦な ROAD にして、tx=10..12 を elev=1, tx=13..15 を elev=2 にする
    // ty=11 のみ tx=12 に東向き上り坂 (slopeTiles = 2) を設定し、ty=13 は崖（坂なし）にする
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    setupSlopeAndCliffPatch(world);

    // 1. スロープタイル (tx=12) 上では線形補間される (左端 1.5m -> 右端 3.0m)
    const slopeLeftZ = world.getGroundElevationAt(12 * ts + 0.1, 11.5 * ts);
    const slopeMidZ = world.getGroundElevationAt(12.5 * ts, 11.5 * ts);
    const slopeRightZ = world.getGroundElevationAt(13 * ts - 0.1, 11.5 * ts);
    expect(slopeLeftZ).toBeCloseTo(1 * ELEVATION_STEP_METERS, 1);
    expect(slopeMidZ).toBeCloseTo(1.5 * ELEVATION_STEP_METERS, 1);
    expect(slopeRightZ).toBeCloseTo(2 * ELEVATION_STEP_METERS, 1);

    // 2. 坂以外(崖: ty=13)からは低い側(tx=12) -> 高い側(tx=13) へ歩いて登れない
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 12.5 * ts;
    p1.y = 13.5 * ts;
    p1.z = 1 * ELEVATION_STEP_METERS;
    p1.vz = 0;
    stepWithConstantInput(world, 'p1', 40, 1, { moveX: 1, moveY: 0, aimAngle: 0, actions: InputAction.SPRINT });
    expect(p1.x).toBeLessThan(13 * ts);

    // 3. 坂(ty=11)からは低い側(tx=11.5) -> 高い側(tx=13.5) へ歩いて登れる
    p1.x = 11.5 * ts;
    p1.y = 11.5 * ts;
    p1.z = 1 * ELEVATION_STEP_METERS;
    p1.vz = 0;
    stepWithConstantInput(world, 'p1', 90, 100, { moveX: 1, moveY: 0, aimAngle: 0, actions: InputAction.SPRINT });
    expect(p1.x).toBeGreaterThan(13 * ts);
    expect(p1.z).toBeCloseTo(2 * ELEVATION_STEP_METERS, 2);

    // 4. 高い側(tx=13.5)から坂以外(崖: ty=13)へ降りると、落下して低い側(tx=12.5)へ着地できる
    p1.x = 13.5 * ts;
    p1.y = 13.5 * ts;
    p1.z = 2 * ELEVATION_STEP_METERS;
    p1.vz = 0;
    stepWithConstantInput(world, 'p1', 90, 200, { moveX: -1, moveY: 0, aimAngle: Math.PI, actions: InputAction.SPRINT });
    expect(p1.x).toBeLessThan(13 * ts);
    expect(p1.z).toBeCloseTo(1 * ELEVATION_STEP_METERS, 2);

    // 5. 車両でも坂(ty=11)からは低い側(tx=10.5) -> 高い側(tx=13.5) へ運転して登れる
    const car = world.spawnVehicle('sedan', 10.5 * ts, 11.5 * ts, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    stepWithConstantInput(world, 'p1', 120, 300, { moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
    expect(car.x).toBeGreaterThan(13 * ts);
    expect(car.z).toBeCloseTo(2 * ELEVATION_STEP_METERS, 2);

    // 6. 車両でも坂以外(崖: ty=13)からは低い側 -> 高い側へ登れない
    car.x = 11.5 * ts;
    car.y = 13.5 * ts;
    car.z = 1 * ELEVATION_STEP_METERS;
    car.vx = 0;
    car.vy = 0;
    car.angle = 0;
    stepWithConstantInput(world, 'p1', 60, 500, { moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
    expect(car.x).toBeLessThan(13 * ts);
  });
});
