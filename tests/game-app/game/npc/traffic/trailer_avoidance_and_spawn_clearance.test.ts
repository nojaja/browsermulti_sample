import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import { TrafficAvoidance } from '../../../../../src/game-app/game/npc/traffic/driving/TrafficAvoidance';
import { hasClearVehicleSpawnSpace } from '../../../../../src/game-app/game/npc/traffic/spawning/VehicleSpawnClearance';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld, runWorld } from '../../../../helpers/world/roadGraphWorld';

const LANE0 = 4.7;

describe('セミトレーラの認識・車間保持と回避（npc_vehicle_ai.md §7.3）', () => {
  it('前方に連結セミトレーラが停車しているとき、後続のNPC車両はトレーラ後端との車間を保って停止し衝突しない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const laneY = C - LANE0;

    // 前方にトラクタ＋連結セミトレーラ（全長 12.5m）を配置して信号待ち相当の停車状態にする
    const tractor = world.npcManager.spawnNpcVehicle('truck', C - 40, laneY, 0);
    const trailer = world.vehicles.get(tractor.attachedTrailerId!)!;

    // 後続の一般 NPC 車両（右車線に追い越せないよう隣車線も塞ぐか、1車線追従を検証するため R1_2L または隣に車両）
    const blockerNextLane = world.spawnVehicle('compact', C - 62, C - 1.625, 0);
    blockerNextLane.vx = 0;
    blockerNextLane.vy = 0;

    const follower = world.npcManager.spawnNpcVehicle('compact', C - 75, laneY, 0);
    if (follower.aiDriver) follower.aiDriver.preferRightLane = false;

    const trailerHalf = VEHICLES.truck_trailer.lengthMeters / 2;
    const followerHalf = VEHICLES.compact.lengthMeters / 2;
    let minSurfaceGap = Infinity;

    runWorld(world, 6, () => {
      // トラクタをその場に停車維持
      tractor.vx = 0;
      tractor.vy = 0;
      tractor.x = C - 40;
      tractor.y = laneY;
      const gap = trailer.x - trailerHalf - (follower.x + followerHalf);
      if (Math.abs(follower.y - laneY) < 1.5) {
        minSurfaceGap = Math.min(minSurfaceGap, gap);
      }
    });

    // トレーラ後端に衝突せず、車間距離を保って減速・停止していること
    expect(minSurfaceGap).toBeGreaterThan(0.5);
    expect(Math.hypot(follower.vx, follower.vy)).toBeLessThan(1.0);
    // 連結トレーラを無人扱いして即座に切り返しフォールバックへ入っていないこと
    expect(follower.aiDriver?.laneFallbackTimer ?? 0).toBe(0);
  });

  it('TrafficAvoidance.findBlockingVehicleNear はセミトレーラの後端付近でも障害物として検知し、牽引トラクタ自身は除外する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const laneY = C - LANE0;
    const tractor = world.npcManager.spawnNpcVehicle('truck', C - 40, laneY, 0);
    const trailer = world.vehicles.get(tractor.attachedTrailerId!)!;

    const other = world.npcManager.spawnNpcVehicle('compact', C - 80, laneY, 0);
    const avoidance = new TrafficAvoidance(world, {
      frameCachesReady: false,
      sortedVehiclesBuf: [],
      sortedPedsBuf: [],
      sirenVehiclesBuf: [],
    });

    // トレーラ後端（中心から -6.25m）の 0.8m 手前（中心からは約 7.05m 離れている）
    const rearProbeX = trailer.x - VEHICLES.truck_trailer.lengthMeters / 2 - 0.8;
    const detected = avoidance.findBlockingVehicleNear(other, rearProbeX, laneY, 2.0);
    expect(detected?.id).toBe(trailer.id);

    // トラクタ自身は連結中の自分のトレーラを障害物扱いしない
    const selfCheck = avoidance.findBlockingVehicleNear(tractor, trailer.x, trailer.y, 2.0);
    expect(selfCheck).toBeNull();
  });
});

describe('スポーン時の車両サイズ考慮空きスペース確認（npc_vehicle_ai.md §7.5）', () => {
  it('既存車両と車体が重なる地点や近すぎる地点ではスポーン不可となり、十分な間隔があればスポーン可能となる', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const laneY = C - LANE0;
    world.spawnVehicle('bus', C - 50, laneY, 0); // length 10.6m (half 5.3m)

    // 同じ位置は不可
    expect(hasClearVehicleSpawnSpace(world, 'compact', C - 50, laneY, 0)).toBe(false);
    // バス後端（-5.3m）とコンパクト前端（+1.8m）が重なる距離（6.5m 離れ）は不可
    expect(hasClearVehicleSpawnSpace(world, 'compact', C - 56.5, laneY, 0)).toBe(false);
    // 十分な間隔（12m 離れ）があればスポーン可能
    expect(hasClearVehicleSpawnSpace(world, 'compact', C - 62, laneY, 0)).toBe(true);
  });

  it('トレーラ付き車両(truck)のスポーン時は、後ろに連結されるセミトレーラの領域に既存車両がいればスポーン不可となる', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const laneY = C - LANE0;
    // トラクタ予定位置 (C - 40) から 10m 後方（セミトレーラが配置される領域）に既存車両を置く
    world.spawnVehicle('compact', C - 50, laneY, 0);

    // コンパクトカー単独なら C - 40 に余裕で置ける
    expect(hasClearVehicleSpawnSpace(world, 'compact', C - 40, laneY, 0)).toBe(true);
    // truck（後ろに 12.5m トレーラが連結される）は C - 50 の車両と重なるため不可
    expect(hasClearVehicleSpawnSpace(world, 'truck', C - 40, laneY, 0)).toBe(false);
  });
});
