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

    let elev2X = -1;
    let elev2Y = -1;
    let pillarX = -1;
    let pillarY = -1;
    for (let ty = 0; ty < world.map.height; ty++) {
      for (let tx = 0; tx < world.map.width; tx++) {
        const i = ty * world.map.width + tx;
        if (elev2X < 0 && world.map.baseElevations[i] === 2 && world.map.tiles[i] === TileType.ROAD) {
          elev2X = (tx + 0.5) * world.map.tileSize;
          elev2Y = (ty + 0.5) * world.map.tileSize;
        }
        if (pillarX < 0 && world.map.medianTiles[i] === 3) {
          pillarX = (tx + 0.5) * world.map.tileSize;
          pillarY = (ty + 0.5) * world.map.tileSize;
        }
      }
    }

    expect(elev2X).toBeGreaterThan(0);
    expect(world.getGroundElevationAt(elev2X, elev2Y)).toBeCloseTo(2 * ELEVATION_STEP_METERS, 5);

    expect(pillarX).toBeGreaterThan(0);
    expect(world.isPointBlocked(pillarX, pillarY, 0.45)).toBe(true);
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
    for (let i = 0; i < 40; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 1, moveY: 0, aimAngle: 0, actions: InputAction.SPRINT });
      world.step(1 / 60);
    }
    expect(p1.x).toBeLessThan(13 * ts);

    // 3. 坂(ty=11)からは低い側(tx=11.5) -> 高い側(tx=13.5) へ歩いて登れる
    p1.x = 11.5 * ts;
    p1.y = 11.5 * ts;
    p1.z = 1 * ELEVATION_STEP_METERS;
    p1.vz = 0;
    for (let i = 0; i < 90; i++) {
      world.applyInput('p1', { seq: 100 + i, moveX: 1, moveY: 0, aimAngle: 0, actions: InputAction.SPRINT });
      world.step(1 / 60);
    }
    expect(p1.x).toBeGreaterThan(13 * ts);
    expect(p1.z).toBeCloseTo(2 * ELEVATION_STEP_METERS, 2);

    // 4. 高い側(tx=13.5)から坂以外(崖: ty=13)へ降りると、落下して低い側(tx=12.5)へ着地できる
    p1.x = 13.5 * ts;
    p1.y = 13.5 * ts;
    p1.z = 2 * ELEVATION_STEP_METERS;
    p1.vz = 0;
    for (let i = 0; i < 90; i++) {
      world.applyInput('p1', { seq: 200 + i, moveX: -1, moveY: 0, aimAngle: Math.PI, actions: InputAction.SPRINT });
      world.step(1 / 60);
    }
    expect(p1.x).toBeLessThan(13 * ts);
    expect(p1.z).toBeCloseTo(1 * ELEVATION_STEP_METERS, 2);

    // 5. 車両でも坂(ty=11)からは低い側(tx=10.5) -> 高い側(tx=13.5) へ運転して登れる
    const car = world.spawnVehicle('sedan', 10.5 * ts, 11.5 * ts, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    for (let i = 0; i < 120; i++) {
      world.applyInput('p1', { seq: 300 + i, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    expect(car.x).toBeGreaterThan(13 * ts);
    expect(car.z).toBeCloseTo(2 * ELEVATION_STEP_METERS, 2);

    // 6. 車両でも坂以外(崖: ty=13)からは低い側 -> 高い側へ登れない
    car.x = 11.5 * ts;
    car.y = 13.5 * ts;
    car.z = 1 * ELEVATION_STEP_METERS;
    car.vx = 0;
    car.vy = 0;
    car.angle = 0;
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: 500 + i, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    expect(car.x).toBeLessThan(13 * ts);
  });
});
