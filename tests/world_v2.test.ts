import { describe, expect, it } from 'vitest';
import { ChunkRenderer } from '../src/game-app/engine/world/ChunkRenderer';
import { WorldState } from '../src/game-app/game/WorldState';
import { InputAction } from '../src/game-app/input/InputManager';
import {
  BIOME_LIST,
  BIOME_NAMES,
  compileCityMap,
  ELEVATION_STEP_METERS,
  generateDefaultTopology,
  TileType,
} from '../src/map/MapData';
import { BIOME_TEST_MAP, TERRAIN_TEST_MAP } from './helpers/testMaps';
import { createWorldWithStepAndRamp, paveArea } from './helpers/v3Terrain';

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
  predicate: (idx: number) => boolean,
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
  input: { moveX: number; moveY: number; aimAngle: number; actions: number },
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
      mapId: TERRAIN_TEST_MAP,
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });

    const elev2Pos = findMapTileCenter(
      world.map,
      (i) => world.map.baseElevations[i] === 6 && world.map.tiles[i] === TileType.ROAD,
    );
    const pillarPos = findMapTileCenter(world.map, (i) => world.map.medianTiles[i] === 3);

    expect(elev2Pos).not.toBeNull();
    // 道路は横断面の低い方と高い方の平均に敷くので、段の高さからわずかにずれる
    const height = world.getGroundElevationAt(elev2Pos!.x, elev2Pos!.y);
    expect(Math.abs(height - 6 * ELEVATION_STEP_METERS)).toBeLessThan(0.3);

    expect(pillarPos).not.toBeNull();
    expect(world.isPointBlocked(pillarPos!.x, pillarPos!.y, 0.45)).toBe(true);
  }, 60000);

  it('プレイヤーと車両の Z 座標は地形の基底高度 (baseElevations) に追従し、台地上でも正しくジャンプ・着地する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: TERRAIN_TEST_MAP,
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);

    // 標高 6 (3.0m) の道路タイルへ移動
    let elev2X = -1;
    let elev2Y = -1;
    for (let ty = 0; ty < world.map.height && elev2X < 0; ty++) {
      for (let tx = 0; tx < world.map.width; tx++) {
        const i = ty * world.map.width + tx;
        if (world.map.baseElevations[i] === 6 && world.map.tiles[i] === TileType.ROAD) {
          elev2X = (tx + 0.5) * world.map.tileSize;
          elev2Y = (ty + 0.5) * world.map.tileSize;
          break;
        }
      }
    }
    const expectedZ = world.getGroundElevationAt(elev2X, elev2Y);
    expect(Math.abs(expectedZ - 6 * ELEVATION_STEP_METERS)).toBeLessThan(0.3);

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
    const car = world.spawnVehicle('taxi', elev2X, elev2Y, 0);
    world.step(1 / 60);
    expect(car.z).toBeCloseTo(expectedZ, 3);
  }, 90000);

  it('プレイヤーが異なるバイオームへ進入すると recentHudNotices にバイオーム名通知が発行され、同一バイオーム内では重複しない', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: BIOME_TEST_MAP,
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
  }, 90000);

  it('ChunkRenderer は v2 要素 (歩道高さ・中央分離帯・横断歩道・高架構造・バイオームパレット) を含めて破綻なく構築できる', () => {
    const topo = generateDefaultTopology('tokyo');
    const map = compileCityMap(topo, { blocks: {} }, { patches: [] }, 'tokyo');
    const renderer = new ChunkRenderer(map, 'noon');
    expect(renderer.group.children.length).toBeGreaterThan(4);
  });

  it('坂(スロープ)からは低い場所から高い場所へ登れ、坂以外(崖)からは登れないが、高い場所からは坂でも坂以外でも降りられる', () => {
    // v3 の地面標高は 25m 地形セルから評価されるため、地形セルで低台 (x < 50m) と高台 (x >= 50m) を造成し、
    // y 25〜50m の帯だけスロープ、y 50〜75m の帯はスロープ無しの崖にする
    const { world, layout } = createWorldWithStepAndRamp({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    {
      const { stepX, rampStartX, lowZ, highZ } = layout;
      const rampY = (layout.rampY0 + layout.rampY1) / 2;
      const cliffY = (layout.cliffY0 + layout.cliffY1) / 2;
      paveArea(world, 0, layout.rampY0, stepX + 20, layout.cliffY1, TileType.ROAD);
      // 舗装した道路に NPC 車両・歩行者が湧いて進路を塞がないよう交通を止める
      for (const z of world.map.mapZones) {
        z.car_density = 0;
        z.ped_density = 0;
      }
      world.vehicles.clear();
      world.npcManager.pedestrians.length = 0;

      // 1. スロープ上では線形補間される (左端 1.5m -> 右端 3.0m、公園パッド +0.12m 込み)
      expect(world.getGroundElevationAt(rampStartX + 0.1, rampY)).toBeCloseTo(lowZ + 0.12, 1);
      expect(world.getGroundElevationAt((rampStartX + stepX) / 2, rampY)).toBeCloseTo((lowZ + highZ) / 2 + 0.12, 1);
      expect(world.getGroundElevationAt(stepX - 0.1, rampY)).toBeCloseTo(highZ + 0.12, 1);

      // 2. 坂以外(崖)からは低い側 -> 高い側へ歩いて登れない
      const p1 = world.addPlayer('p1', 'Alice', false);
      p1.x = stepX - 6;
      p1.y = cliffY;
      p1.z = lowZ;
      p1.vz = 0;
      stepWithConstantInput(world, 'p1', 60, 1, { moveX: 1, moveY: 0, aimAngle: 0, actions: InputAction.SPRINT });
      expect(p1.x).toBeLessThan(stepX);

      // 3. 坂からは低い側 -> 高い側へ歩いて登れる
      p1.x = rampStartX - 4;
      p1.y = rampY;
      p1.z = lowZ;
      p1.vz = 0;
      stepWithConstantInput(world, 'p1', 420, 100, { moveX: 1, moveY: 0, aimAngle: 0, actions: InputAction.SPRINT });
      expect(p1.x).toBeGreaterThan(stepX);
      expect(p1.z).toBeCloseTo(highZ + 0.12, 2);

      // 4. 高い側から坂以外(崖)へ降りると、落下して低い側へ着地できる
      p1.x = stepX + 4;
      p1.y = cliffY;
      p1.z = highZ;
      p1.vz = 0;
      stepWithConstantInput(world, 'p1', 120, 600, {
        moveX: -1,
        moveY: 0,
        aimAngle: Math.PI,
        actions: InputAction.SPRINT,
      });
      expect(p1.x).toBeLessThan(stepX);
      expect(p1.z).toBeCloseTo(lowZ + 0.12, 2);

      // 5. 車両でも坂からは低い側 -> 高い側へ運転して登れる
      const car = world.spawnVehicle('taxi', rampStartX - 8, rampY, 0);
      car.driverId = p1.id;
      p1.vehicleId = car.id;
      stepWithConstantInput(world, 'p1', 300, 800, { moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      expect(car.x).toBeGreaterThan(stepX);
      expect(car.z).toBeCloseTo(highZ + 0.12, 2);

      // 6. 車両でも坂以外(崖)からは低い側 -> 高い側へ登れない
      car.x = stepX - 8;
      car.y = cliffY;
      car.z = lowZ;
      car.vx = 0;
      car.vy = 0;
      car.angle = 0;
      stepWithConstantInput(world, 'p1', 90, 1200, { moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      expect(car.x).toBeLessThan(stepX);
    }
  });
});
