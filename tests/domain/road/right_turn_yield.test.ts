import { describe, expect, it } from 'vitest';
import type { LanePath } from '../../../src/domain/road/laneNetwork';
import { hasPriorityOncomingVehicle, rightTurnYieldSpeed } from '../../../src/game-app/game/npc/traffic/lane/RightTurnYield';
import type { VehicleActor, WorldState } from '../../../src/game-app/game/WorldState';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld, runWorld } from '../../helpers/world/roadGraphWorld';

/** R2_4L の右車線（中央寄り = 右折車線）の中心オフセット */
const RIGHT_LANE = 1.625;
/** R2_4L の左車線（路肩側）の中心オフセット */
const LEFT_LANE = 4.7;

/**
 * 交差点で右折する NPC 車両を西枝（東向き）に配置し、右折経路を固定する
 * @param world ワールド
 * @param x 初期 X
 * @param y 初期 Y
 * @param angle 初期向き
 * @returns 配置した車両
 */
function spawnRightTurningCar(world: WorldState, x: number, y: number, angle: number): VehicleActor {
  const v = world.npcManager.spawnNpcVehicle('compact', x, y, angle);
  const net = world.laneNetwork!;
  const hit = net.nearestLane(x, y, angle)!;
  const rightConn = hit.path.next.map((id) => net.paths.get(id)).find((p): p is LanePath => p?.turn === 'right');
  if (!rightConn || !v.aiDriver) throw new Error('右折接続路が見つかりません');
  const outEdgeId = net.paths.get(rightConn.next[0])?.edgeId ?? null;
  v.aiDriver.preferRightLane = true;
  v.aiDriver.laneId = hit.path.id;
  v.aiDriver.laneNextId = rightConn.id;
  v.aiDriver.laneRouteEdgeId = outEdgeId;
  v.aiDriver.laneRouteTurn = 'right';
  v.aiDriver.laneRouteIndex = hit.path.laneIndex;
  return v;
}

/**
 * 交差点で直進する NPC 車両を配置し、直進経路を固定する
 * @param world ワールド
 * @param x 初期 X
 * @param y 初期 Y
 * @param angle 初期向き
 * @returns 配置した車両
 */
function spawnStraightCar(world: WorldState, x: number, y: number, angle: number): VehicleActor {
  const v = world.npcManager.spawnNpcVehicle('compact', x, y, angle);
  const net = world.laneNetwork!;
  const hit = net.nearestLane(x, y, angle)!;
  const straightConn = hit.path.next.map((id) => net.paths.get(id)).find((p): p is LanePath => p?.turn === 'straight');
  if (!straightConn || !v.aiDriver) throw new Error('直進接続路が見つかりません');
  const outEdgeId = net.paths.get(straightConn.next[0])?.edgeId ?? null;
  v.aiDriver.preferRightLane = false;
  v.aiDriver.laneId = hit.path.id;
  v.aiDriver.laneNextId = straightConn.id;
  v.aiDriver.laneRouteEdgeId = outEdgeId;
  v.aiDriver.laneRouteTurn = 'straight';
  v.aiDriver.laneRouteIndex = hit.path.laneIndex;
  return v;
}

describe('右折時の対向直進車両優先（npc_vehicle_ai.md §7.4）', () => {
  it('反対車線から直進車が接近している間は右折待機し、通過後に右折を完了する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    // 西枝から東向きに進入して南へ右折する車両（y = C - RIGHT_LANE）
    const rightTurn = spawnRightTurningCar(world, C - 28, C - RIGHT_LANE, 0);
    // 反対車線（東枝から西向き）を直進してくる車両（y = C + LEFT_LANE）
    const oncoming = spawnStraightCar(world, C + 36, C + LEFT_LANE, Math.PI);
    // 停止線一時停止を済ませて交差点進入のタイミングを合わせる
    if (rightTurn.aiDriver?.laneId) rightTurn.aiDriver.laneStopDoneId = rightTurn.aiDriver.laneId;
    if (oncoming.aiDriver?.laneId) oncoming.aiDriver.laneStopDoneId = oncoming.aiDriver.laneId;

    let minDist = Infinity;
    let yieldedBeforePass = false;
    let oncomingPassedAt = -1;
    let rightTurnExitedAt = -1;

    runWorld(world, 12, (t) => {
      minDist = Math.min(minDist, Math.hypot(rightTurn.x - oncoming.x, rightTurn.y - oncoming.y));
      const spd = Math.hypot(rightTurn.vx, rightTurn.vy);
      if (oncomingPassedAt < 0 && oncoming.x < C - 5) oncomingPassedAt = t;
      if (oncomingPassedAt < 0 && rightTurn.x > C - 14 && rightTurn.y < C + 1 && spd < 1.5) {
        yieldedBeforePass = true;
      }
      if (rightTurnExitedAt < 0 && rightTurn.y > C + 15) rightTurnExitedAt = t;
    });

    // 対向直進車が先に交差点を通過し、右折車は待機してから衝突せずに右折完了する
    expect(oncomingPassedAt).toBeGreaterThan(0);
    expect(yieldedBeforePass).toBe(true);
    expect(rightTurnExitedAt).toBeGreaterThan(oncomingPassedAt);
    expect(minDist).toBeGreaterThan(2.5);
  });

  it('対向車も同じく右折する場合は譲り合って膠着せず、両方とも右折を完了する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const eastboundRight = spawnRightTurningCar(world, C - 28, C - RIGHT_LANE, 0);
    const westboundRight = spawnRightTurningCar(world, C + 28, C + RIGHT_LANE, Math.PI);
    if (eastboundRight.aiDriver?.laneId) eastboundRight.aiDriver.laneStopDoneId = eastboundRight.aiDriver.laneId;
    if (westboundRight.aiDriver?.laneId) westboundRight.aiDriver.laneStopDoneId = westboundRight.aiDriver.laneId;

    runWorld(world, 10);

    // 東向き右折は南（y > C + 15）へ、西向き右折は北（y < C - 15）へ抜ける
    expect(eastboundRight.y).toBeGreaterThan(C + 15);
    expect(westboundRight.y).toBeLessThan(C - 15);
  });

  it('プレイヤー運転の対向直進車に対しても右折車が優先して待機する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const net = world.laneNetwork!;
    const rightTurn = spawnRightTurningCar(world, C - 12, C - RIGHT_LANE, 0);
    const conn = net.paths.get(rightTurn.aiDriver!.laneNextId!)!;

    const p = world.addPlayer('p1', 'Player', false);
    const playerCar = world.spawnVehicle('compact', C + 18, C + LEFT_LANE, Math.PI);
    playerCar.driverId = p.id;
    playerCar.vx = -10;
    playerCar.vy = 0;

    const sorted = [...world.vehicles.values()].sort((a, b) => a.x - b.x);
    expect(hasPriorityOncomingVehicle(rightTurn, net, conn, world.vehicles.values(), null)).toBe(true);
    expect(hasPriorityOncomingVehicle(rightTurn, net, conn, world.vehicles.values(), sorted)).toBe(true);
    expect(
      rightTurnYieldSpeed(rightTurn, net, conn, conn.length * 0.35 - 1.5, 1 / 60, world.vehicles.values(), sorted),
    ).toBe(0);
  });

  it('対向車が遠方で停止している場合や、既に待機位置を越えて曲がり始めている場合は停止しない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const net = world.laneNetwork!;
    const rightTurn = spawnRightTurningCar(world, C - 12, C - RIGHT_LANE, 0);
    const conn = net.paths.get(rightTurn.aiDriver!.laneNextId!)!;

    // 遠方に停止している対向車
    const stoppedOncoming = world.spawnVehicle('compact', C + 20, C + LEFT_LANE, Math.PI);
    stoppedOncoming.vx = 0;
    stoppedOncoming.vy = 0;
    expect(hasPriorityOncomingVehicle(rightTurn, net, conn, world.vehicles.values(), null)).toBe(false);

    // 接近中の対向車がいても、既に待機位置を大きく越えていれば抜け切る（Infinity）
    stoppedOncoming.vx = -10;
    expect(rightTurnYieldSpeed(rightTurn, net, conn, conn.length * 0.7, 1 / 60, world.vehicles.values(), null)).toBe(
      Infinity,
    );
  });
});
