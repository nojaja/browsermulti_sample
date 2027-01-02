import { describe, expect, it } from 'vitest';
import type { WorldState } from '../../../../../src/game-app/game/WorldState';
import { ROAD_ARROW_LEFT, ROAD_ARROW_RIGHT, TileType } from '../../../../../src/map/MapData';
import { CROSS_CENTER, crossRoads, gedge, gnode, makeRoadGraphWorld, runWorld } from '../../../../helpers/world/roadGraphWorld';
import { createShibuyaTestWorld } from '../../../../helpers/world/testMapProject';

type TestCityMap = WorldState['map'];

/**
 * 連続8タイルの片側2車線東向き道路判定
 *
 * 指定した (tx, ty) を起点に東方向8タイルが同方向2車線条件を満たすか判定する。
 * `findTwoLaneEastRoad` 内の多重ループを分離して認知的複雑度を抑えるために定義。
 * @param map - 判定対象の CityMap
 * @param tx - 開始タイル X 座標
 * @param ty - 左側車線のタイル Y 座標
 * @returns 条件を満たす場合 true
 */
function isTwoLaneEastSegment(map: TestCityMap, tx: number, ty: number): boolean {
  for (let dx = 0; dx < 8; dx++) {
    const iAbove = (ty - 1) * map.width + (tx + dx);
    const iLeft = ty * map.width + (tx + dx);
    const iRight = (ty + 1) * map.width + (tx + dx);
    const isLeftSame =
      map.tiles[iLeft] === TileType.ROAD &&
      map.stopLines[iLeft] === 0 &&
      (!map.medianTiles || map.medianTiles[iLeft] === 0) &&
      (map.roadArrows[iLeft] & ROAD_ARROW_RIGHT) !== 0 &&
      (map.roadArrows[iLeft] & ROAD_ARROW_LEFT) === 0;
    const isRightSame =
      map.tiles[iRight] === TileType.ROAD &&
      map.stopLines[iRight] === 0 &&
      (!map.medianTiles || map.medianTiles[iRight] === 0) &&
      (map.roadArrows[iRight] & ROAD_ARROW_RIGHT) !== 0 &&
      (map.roadArrows[iRight] & ROAD_ARROW_LEFT) === 0;
    const isAboveNotRight = map.tiles[iAbove] !== TileType.ROAD || (map.roadArrows[iAbove] & ROAD_ARROW_RIGHT) === 0;
    if (!isLeftSame || !isRightSame || !isAboveNotRight) {
      return false;
    }
  }
  return true;
}

/**
 * 片側2車線東向き道路区間の検索
 *
 * 連続して east 方向 (ROAD_ARROW_RIGHT) に走行可能な片側2車線（同方向2タイル幅）区間を探す。
 * テストケース内の車線追従・追い越し検証の開始位置を取得するために定義。
 * @param world - 検索対象の WorldState インスタンス
 * @returns 見つかった区間の開始 X 座標と左右車線タイル Y 座標。存在しない場合は null
 */
function findTwoLaneEastRoad(world: WorldState): { x: number; leftTy: number; rightTy: number } | null {
  const map = world.map;
  for (let ty = 3; ty < map.height - 5; ty++) {
    for (let tx = 6; tx < map.width - 12; tx++) {
      if (isTwoLaneEastSegment(map, tx, ty)) {
        return { x: (tx + 1.5) * map.tileSize, leftTy: ty, rightTy: ty + 1 };
      }
    }
  }
  return null;
}

describe('npc_vehicle_ai_spec.md §3: 通常NPC車両の乗車車両後方待機と左側レーン優先・追い越し制限', () => {
  it('前方にNPCが乗っている車両がある場合、通常NPC車両は横が空いていても迂回せず後ろで待機する', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    const road = findTwoLaneEastRoad(world);
    expect(road).not.toBeNull();
    const ts = world.map.tileSize;
    const laneY = (road!.leftTy + 0.5) * ts;

    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = road!.x + 60;
    p1.y = laneY + 60;

    // 前方にNPC乗車車両を配置（信号待ち・渋滞等で停止中を想定）
    const frontNpc = world.npcManager.spawnNpcVehicle('taxi', road!.x + 5.5, laneY, 0);
    const follower = world.npcManager.spawnNpcVehicle('compact', road!.x, laneY, 0);
    follower.vx = 8;

    for (let i = 0; i < 150; i++) {
      // 前方車両を停止状態に保つ
      frontNpc.vx = 0;
      frontNpc.vy = 0;
      frontNpc.x = road!.x + 5.5;
      frontNpc.y = laneY;
      world.step(1 / 60);
    }

    // 迂回せず同じレーン上で前方車両の後ろに停車して待機していること
    expect(follower.x).toBeLessThan(frontNpc.x - 1.5);
    expect(Math.abs(follower.y - laneY)).toBeLessThan(1.0);
    expect(Math.hypot(follower.vx, follower.vy)).toBeLessThan(1.0);
  });

  it('前方にプレイヤーが乗っている車両がある場合、通常NPC車両は横が空いていても迂回せず後ろで待機する', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    const road = findTwoLaneEastRoad(world);
    expect(road).not.toBeNull();
    const ts = world.map.tileSize;
    const laneY = (road!.leftTy + 0.5) * ts;

    const p1 = world.addPlayer('p1', 'Alice', false);
    const playerCar = world.spawnVehicle('taxi', road!.x + 5.5, laneY, 0);
    playerCar.driverId = p1.id;
    p1.vehicleId = playerCar.id;
    p1.x = playerCar.x;
    p1.y = playerCar.y;

    const follower = world.npcManager.spawnNpcVehicle('compact', road!.x, laneY, 0);
    follower.vx = 8;

    for (let i = 0; i < 150; i++) {
      world.step(1 / 60);
    }

    // 迂回せず後ろで停車待機していること
    expect(follower.x).toBeLessThan(playerCar.x - 1.5);
    expect(Math.abs(follower.y - laneY)).toBeLessThan(1.0);
    expect(Math.hypot(follower.vx, follower.vy)).toBeLessThan(1.0);
  });

  it('通常NPC車両は道路の一番左レーンを優先利用し、右隣の同方向レーンに居る場合は左レーンへ移動する', () => {
    // 車線の位置は車線ネットワーク（左側通行。npc_vehicle_ai_spec.md §7）で決まる
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const npc = world.npcManager.spawnNpcVehicle('taxi', CROSS_CENTER - 130, CROSS_CENTER - 1.625, 0);
    if (npc.aiDriver) npc.aiDriver.preferRightLane = false;
    runWorld(world, 4);
    // 東向き 0 番 (左) 車線 = 道路の北側 4.7m
    expect(Math.abs(npc.y - (CROSS_CENTER - 4.7))).toBeLessThan(0.4);
  });

  it('一番左レーン前方に無人車両がある場合、1つ横の同方向レーンを使って追い越し、反対車線には出ない', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
      edges: [gedge('ab', 'A', 'B', { roadProfile: 'R2_4L' })],
    });
    // R2_4L (中心 y = 200) の東向き左車線 (一番北側)・反対車線境界 (y = 200)
    const eastLeftLane = Array.from(world.laneNetwork?.paths.values() ?? []).find(
      (l) => l.kind === 'lane' && l.laneIndex === 0 && l.points.length >= 2 && l.points[1][0] > l.points[0][0],
    );
    const leftLaneY = eastLeftLane ? eastLeftLane.points[0][1] : 200 - 4.35;
    const rightLaneMaxY = 200;
    const startX = 120;

    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = startX + 60;
    p1.y = leftLaneY + 60;

    // 一番左レーンの前方に無人車両（駐車・放置車両）を配置
    const parked = world.spawnVehicle('taxi', startX + 6.0, leftLaneY, 0);
    const npc = world.npcManager.spawnNpcVehicle('compact', startX, leftLaneY, 0);
    npc.vx = 8;

    let maxY = leftLaneY;
    for (let i = 0; i < 240; i++) {
      world.step(1 / 60);
      if (npc.y > maxY) maxY = npc.y;
    }

    // 右隣の同方向レーン (y > leftLaneY) を使って追い越していること
    expect(maxY).toBeGreaterThan(leftLaneY + 1.2);
    // 反対車線 (rightLaneMaxY 以南) には出ていないこと
    expect(maxY).toBeLessThan(rightLaneMaxY);
    expect(npc.x).toBeGreaterThan(parked.x + 2.0);
  });

  it('片側1車線道路で前方に無人車両がある場合、反対車線には出ずに切り返しを行う', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
      edges: [gedge('ab', 'A', 'B', { roadProfile: 'R1_2L' })],
    });
    // 東向きの車線 = 道路の北側 1.45m（反対車線は中心線 y = 200 より南）
    const laneY = 200 - 1.45;
    world.spawnVehicle('ev_delivery_truck', 105, laneY, 0);
    const npc = world.npcManager.spawnNpcVehicle('taxi', 90, laneY, 0);
    npc.vx = 8;
    let minX = npc.x;
    let maxX = npc.x;
    let maxY = laneY;
    let maxAngleChange = 0;
    runWorld(world, 6, () => {
      minX = Math.min(minX, npc.x);
      maxX = Math.max(maxX, npc.x);
      maxY = Math.max(maxY, npc.y);
      maxAngleChange = Math.max(maxAngleChange, Math.abs(Math.atan2(Math.sin(npc.angle), Math.cos(npc.angle))));
    });
    // 反対車線側にはみ出さず、停車位置からバックして進行方向を切り替えていること
    expect(maxY).toBeLessThan(200 + 0.2);
    expect(minX).toBeLessThan(maxX - 0.8);
    expect(maxAngleChange).toBeGreaterThan(0.3);
  });

  it('前方に進行方向が逆のNPC乗車車両がある場合、通常NPC車両は待機せず右側から回避する', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    const road = findTwoLaneEastRoad(world);
    expect(road).not.toBeNull();
    const ts = world.map.tileSize;
    const laneY = (road!.leftTy + 0.5) * ts;

    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = road!.x + 60;
    p1.y = laneY + 60;

    // 進行方向が逆（西向き: Math.PI）のNPC乗車車両を前方に配置
    const oncomingNpc = world.npcManager.spawnNpcVehicle('taxi', road!.x + 6.0, laneY, Math.PI);
    const npc = world.npcManager.spawnNpcVehicle('compact', road!.x, laneY, 0);
    npc.vx = 8;

    let maxY = laneY;
    for (let i = 0; i < 180; i++) {
      oncomingNpc.vx = 0;
      oncomingNpc.vy = 0;
      oncomingNpc.x = road!.x + 6.0;
      oncomingNpc.y = laneY;
      oncomingNpc.angle = Math.PI;
      world.step(1 / 60);
      if (npc.y > maxY) maxY = npc.y;
    }

    // 進行方向に対して右側 (y > laneY) から回避して通り過ぎること
    expect(maxY).toBeGreaterThan(laneY + 1.2);
    expect(npc.x).toBeGreaterThan(oncomingNpc.x + 1.0);
  });

  it('前方に進行方向が逆のプレイヤー乗車車両がある場合、通常NPC車両は待機せず右側から回避する', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    const road = findTwoLaneEastRoad(world);
    expect(road).not.toBeNull();
    const ts = world.map.tileSize;
    const laneY = (road!.leftTy + 0.5) * ts;

    const p1 = world.addPlayer('p1', 'Alice', false);
    const playerCar = world.spawnVehicle('taxi', road!.x + 6.0, laneY, Math.PI);
    playerCar.driverId = p1.id;
    p1.vehicleId = playerCar.id;
    p1.x = playerCar.x;
    p1.y = playerCar.y;

    const npc = world.npcManager.spawnNpcVehicle('compact', road!.x, laneY, 0);
    npc.vx = 8;

    let maxY = laneY;
    for (let i = 0; i < 180; i++) {
      world.step(1 / 60);
      if (npc.y > maxY) maxY = npc.y;
    }

    // 進行方向に対して右側 (y > laneY) から回避して通り過ぎること
    expect(maxY).toBeGreaterThan(laneY + 1.2);
    expect(npc.x).toBeGreaterThan(playerCar.x + 1.0);
  });

  it('直線道路に沿って走行するNPC車両がステアリングのオーバーシュートで左右に振動・ブレない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    // 少し角度がズレた状態で 0 番車線を直進開始
    const npc = world.npcManager.spawnNpcVehicle('taxi', CROSS_CENTER - 130, CROSS_CENTER - 4.7, 0.05);
    if (npc.aiDriver) npc.aiDriver.preferRightLane = false;
    npc.vx = 10;
    let prevDelta = 0;
    let signFlips = 0;
    let prevAngle = npc.angle;
    for (let i = 0; i < 90; i++) {
      world.step(1 / 60);
      const delta = npc.angle - prevAngle;
      if (Math.abs(delta) > 0.002 && Math.abs(prevDelta) > 0.002 && delta * prevDelta < 0) signFlips += 1;
      prevDelta = delta;
      prevAngle = npc.angle;
    }
    // オーバーシュートによる振動（符号反転の繰り返し）が起きず、目標角 0 付近に収束すること
    expect(signFlips).toBeLessThanOrEqual(1);
    expect(Math.abs(npc.angle)).toBeLessThan(0.01);
  });
});
