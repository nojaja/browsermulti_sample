import { describe, expect, it } from 'vitest';
import { BotPathfinder } from '../../src/game-app/game/systems/bot/BotPathfinder';
import {
  computeVehicleObbContact,
  isVehicleObbWithinDist,
} from '../../src/game-app/game/systems/vehicle/VehiclePhysicsSystem';
import { WorldState } from '../../src/game-app/game/WorldState';
import { PERF_TEST_MAP } from '../helpers/map/testMaps';
import { testMatchConfig } from '../helpers/world/testMatchConfig';

/**
 * 高負荷な検証用ワールドを生成する。
 * @param playerCount プレイヤー数
 * @param extraVehicles 追加車両数
 * @param extraPeds 追加歩行者数
 * @returns 構築された WorldState
 */
function createHeavyWorld(playerCount = 6, extraVehicles = 30, extraPeds = 80): WorldState {
  const world = new WorldState(testMatchConfig({ mapId: PERF_TEST_MAP, targetValue: 100000, copsEnabled: true }), {
    seed: 12345,
  });

  const p1 = world.addPlayer('p1', 'Human', false);
  for (let i = 1; i < playerCount; i++) {
    world.addPlayer(`bot_${i}`, `Bot-${i}`, true);
  }
  p1.wantedLevel = 3;

  for (let i = 0; i < extraVehicles; i++) {
    const angle = (i / extraVehicles) * Math.PI * 2;
    const dist = 12 + (i % 5) * 8;
    const vx = p1.x + Math.cos(angle) * dist;
    const vy = p1.y + Math.sin(angle) * dist;
    world.spawnVehicle(i % 4 === 0 ? 'police' : 'taxi', vx, vy, angle, i % 4 === 0);
  }

  for (let i = 0; i < extraPeds; i++) {
    const angle = (i / extraPeds) * Math.PI * 2;
    const dist = 5 + (i % 6) * 4;
    world.npcManager.spawnPedestrian(
      i % 5 === 0 ? 'cop' : 'civilian',
      p1.x + Math.cos(angle) * dist,
      p1.y + Math.sin(angle) * dist,
    );
  }

  return world;
}

describe('Bottleneck Audit / 高架衝突・道路判定・A*スパイク・歩行者負荷 (tests/stretch)', () => {
  it('1. isPointBlocked (currentZあり/なし) のアブレーション計測で高架判定の占有率を特定する', () => {
    const world = createHeavyWorld(1, 0, 0);
    const p1 = world.players.get('p1')!;
    const queries = 20000;

    // ウォームアップ
    for (let i = 0; i < 500; i++) {
      world.isPointBlocked(p1.x + (i % 50) * 0.5, p1.y + Math.floor(i / 50) * 0.5, 0.45, 0);
    }

    const tNoZ0 = performance.now();
    let hitsNoZ = 0;
    for (let i = 0; i < queries; i++) {
      if (world.isPointBlocked(p1.x + (i % 100) * 0.4, p1.y + Math.floor(i / 100) * 0.4, 0.45)) hitsNoZ++;
    }
    const noZMs = performance.now() - tNoZ0;

    const tWithZ0 = performance.now();
    let hitsWithZ = 0;
    for (let i = 0; i < queries; i++) {
      if (world.isPointBlocked(p1.x + (i % 100) * 0.4, p1.y + Math.floor(i / 100) * 0.4, 0.45, 0)) hitsWithZ++;
    }
    const withZMs = performance.now() - tWithZ0;

    const ws = (
      world as unknown as {
        mapQuery: { options: { walkSurface?: { viaductBarriers?: unknown[]; viaductPillars?: unknown[] } } };
      }
    ).mapQuery.options.walkSurface;
    console.log(
      `[AUDIT_BLOCKED] ${queries} calls: noZ=${noZMs.toFixed(2)}ms (hits=${hitsNoZ}) | withZ=${withZMs.toFixed(2)}ms (hits=${hitsWithZ}) | pillars=${ws?.viaductPillars?.length ?? 0} | barriers=${ws?.viaductBarriers?.length ?? 0}`,
    );

    // 並列実行時でも極端な劣化がないこと（高架全件線形走査排除）と正当性
    expect(withZMs).toBeLessThan(200.0);
    expect(hitsWithZ).toBeGreaterThanOrEqual(hitsNoZ);
  });

  it('2. RoadSurfaceQuery (isRoad / isSidewalk) のスループット計測', () => {
    const world = createHeavyWorld(1, 0, 0);
    const p1 = world.players.get('p1')!;
    const surfaces = world.roadSurfaces!;
    expect(surfaces).toBeTruthy();

    const queries = 20000;
    let roadCount = 0;
    const t0 = performance.now();
    for (let i = 0; i < queries; i++) {
      const x = p1.x + ((i % 100) - 50) * 0.8;
      const y = p1.y + (Math.floor(i / 100) - 100) * 0.8;
      if (surfaces.isRoad(x, y)) roadCount++;
    }
    const elapsedMs = performance.now() - t0;
    console.log(`[AUDIT_ROAD_SURFACE] ${queries} isRoad calls: ${elapsedMs.toFixed(2)}ms | hits=${roadCount}`);

    expect(elapsedMs).toBeLessThan(200.0);
    expect(roadCount).toBeGreaterThan(0);
  });

  it('3. BotPathfinder 40クエリの avg / p99 / max スパイク時間計測', () => {
    const world = createHeavyWorld(1, 10, 0);
    const pathfinder = new BotPathfinder(world);
    pathfinder.findPath(20, 20, 180, 180, { clearanceRadius: 0.6 });

    const queryTimes: number[] = [];
    let maxIdx = 0;
    let maxVal = -1;
    let maxLen = 0;
    for (let i = 0; i < 40; i++) {
      const sx = 30 + (i % 8) * 35;
      const sy = 30 + Math.floor(i / 8) * 55;
      const gx = sx + 45;
      const gy = sy + 45;
      const t0 = performance.now();
      const res = pathfinder.findPath(sx, sy, gx, gy, { clearanceRadius: 0.6 });
      const dt = performance.now() - t0;
      queryTimes.push(dt);
      if (dt > maxVal) {
        maxVal = dt;
        maxIdx = i;
        maxLen = res.length;
      }
    }
    const sorted = [...queryTimes].sort((a, b) => a - b);
    const totalMs = queryTimes.reduce((a, b) => a + b, 0);
    const avgMs = totalMs / queryTimes.length;
    const p99Ms = sorted[Math.floor(sorted.length * 0.99)];
    const maxMs = sorted[sorted.length - 1];
    console.log(
      `[AUDIT_ASTAR] 40 queries: total=${totalMs.toFixed(2)}ms | avg=${avgMs.toFixed(2)}ms | p99=${p99Ms.toFixed(2)}ms | max=${maxMs.toFixed(2)}ms (idx=${maxIdx}, pts=${maxLen})`,
    );

    // 並列実行時でも平均クエリ時間が 60fps バジェット (16.67ms) 未満であること
    expect(avgMs).toBeLessThan(16.67);
  });

  it('4. 歩行者更新 (80人 x 180ticks) の負荷と高密度スケーリング計測', () => {
    const world = createHeavyWorld(6, 30, 80);
    const p1 = world.players.get('p1')!;
    for (let s = 0; s < 10; s++) {
      world.applyInput(p1.id, { seq: s, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    const tickTimes: number[] = [];
    const tTotal0 = performance.now();
    for (let s = 0; s < 180; s++) {
      world.applyInput(p1.id, { seq: 10 + s, moveX: Math.sin(s * 0.1), moveY: -1, aimAngle: s * 0.1, actions: 0 });
      const t0 = performance.now();
      world.step(1 / 60);
      tickTimes.push(performance.now() - t0);
    }
    const totalMs = performance.now() - tTotal0;
    const sorted = [...tickTimes].sort((a, b) => a - b);
    const avgMs = totalMs / 180;
    const p99Ms = sorted[Math.floor(sorted.length * 0.99)];
    const maxMs = sorted[sorted.length - 1];
    console.log(
      `[AUDIT_WORLD_STEP] 180 ticks: total=${totalMs.toFixed(2)}ms | avg=${avgMs.toFixed(3)}ms | p99=${p99Ms.toFixed(3)}ms | max=${maxMs.toFixed(3)}ms`,
    );

    expect(totalMs / 180).toBeLessThan(16.67);
  });

  it('5. 正当性検証: isVehicleObbWithinDist と computeVehicleObbContact の一致および高架衝突判定', () => {
    const world = createHeavyWorld(1, 2, 0);
    const veh = Array.from(world.vehicles.values())[0];
    expect(veh).toBeDefined();
    for (let i = 0; i < 40; i++) {
      const px = veh.x + ((i % 8) - 4) * 0.9;
      const py = veh.y + (Math.floor(i / 8) - 2.5) * 0.9;
      const contact = computeVehicleObbContact(px, py, 0.55, veh);
      expect(isVehicleObbWithinDist(px, py, veh, 0.35)).toBe(contact.surfaceDist <= 0.35 + 1e-9);
    }
    const ws = (
      world as unknown as {
        mapQuery: {
          options: {
            walkSurface?: {
              viaductPillars?: Array<{ x: number; y: number; zBottom: number; zTop: number }>;
              isViaductBlocked?: (x: number, y: number, actorZ: number, radius: number) => boolean;
            };
          };
        };
      }
    ).mapQuery.options.walkSurface;
    const pillar = ws?.viaductPillars?.[0];
    if (pillar && ws?.isViaductBlocked) {
      expect(ws.isViaductBlocked(pillar.x, pillar.y, pillar.zBottom, 0.45)).toBe(true);
      expect(ws.isViaductBlocked(pillar.x, pillar.y, pillar.zTop + 1.0, 0.45)).toBe(false);
    }
  });
});
