import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../domain/index';
import type { MapProject } from '../../domain/schema/mapSchema';
import { BotPathfinder } from '../../src/game/systems/BotPathfinder';
import { WorldState } from '../../src/game/WorldState';

/**
 * マップ JSON を読み込む。
 * @param name マップ名
 * @returns MapProject
 */
function loadMapProject(name: string): MapProject {
  const raw = fs.readFileSync(path.resolve(process.cwd(), 'assets/map/v3', `${name}.json`), 'utf8');
  return JSON.parse(raw) as MapProject;
}

/**
 * 指定台数の車両を格子状に配置したワールドを生成する。
 * @param vehicleCount 車両数
 * @returns WorldState
 */
function createVehicleCollisionWorld(vehicleCount: number): WorldState {
  const world = new WorldState(
    {
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 100000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    },
    { seed: 777 },
  );
  world.vehicles.clear();
  const cols = Math.ceil(Math.sqrt(vehicleCount));
  for (let i = 0; i < vehicleCount; i++) {
    const gx = i % cols;
    const gy = Math.floor(i / cols);
    world.spawnVehicle('sedan', 40 + gx * 8, 40 + gy * 8, (i % 4) * 0.5, false);
  }
  return world;
}

describe('Perf Audit / 5観点ボトルネック計測 (tests/stretch)', () => {
  it('resolveVehicleCollisions が高台数 (40台 vs 160台) で O(N^2) にならず線形に近いスケーリングを示すこと', () => {
    const world40 = createVehicleCollisionWorld(40);
    const world160 = createVehicleCollisionWorld(160);
    const vp40 = (world40 as unknown as { vehiclePhysics: { resolveVehicleCollisions(): void } }).vehiclePhysics;
    const vp160 = (world160 as unknown as { vehiclePhysics: { resolveVehicleCollisions(): void } }).vehiclePhysics;

    // ウォームアップ
    for (let i = 0; i < 10; i++) {
      vp40.resolveVehicleCollisions();
      vp160.resolveVehicleCollisions();
    }

    let t40Ms = 0;
    let t160Ms = 0;
    for (let round = 0; round < 3; round++) {
      const t40Start = performance.now();
      for (let i = 0; i < 60; i++) vp40.resolveVehicleCollisions();
      t40Ms += performance.now() - t40Start;

      const t160Start = performance.now();
      for (let i = 0; i < 60; i++) vp160.resolveVehicleCollisions();
      t160Ms += performance.now() - t160Start;
    }

    const ratio = t160Ms / Math.max(0.01, t40Ms);
    console.log(
      `[AUDIT_VEH_COL] 40veh(180ticks)=${t40Ms.toFixed(2)}ms | 160veh(180ticks)=${t160Ms.toFixed(2)}ms | ratio=${ratio.toFixed(2)}x`,
    );

    // 4倍の台数に対して O(N^2)=16倍 にならず線形スケール圏内であること（CI 並列実行時の揺らぎ許容）
    expect(ratio).toBeLessThan(8.0);
  });

  it('buildProceduralEnvironment (shibuya) の TypedArray 化による負荷計測', () => {
    const shibuya = loadMapProject('shibuya');
    const t0 = performance.now();
    const env = buildProceduralEnvironment(shibuya);
    const elapsedMs = performance.now() - t0;
    console.log(
      `[AUDIT_ENV] shibuya env=${elapsedMs.toFixed(1)}ms | buildings=${env.buildings.length} | grass=${env.grassClumps.length}`,
    );
    expect(env.buildings.length).toBeGreaterThan(0);
    expect(env.grassClumps.length).toBeGreaterThan(0);
  });

  it('BotPathfinder の連続経路探索スループット計測', () => {
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 100000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { seed: 42 },
    );
    const pathfinder = new BotPathfinder(world);
    // ウォームアップ
    pathfinder.findPath(20, 20, 180, 180, { clearanceRadius: 0.6 });

    const t0 = performance.now();
    let totalPoints = 0;
    for (let i = 0; i < 20; i++) {
      const sx = 20 + (i % 5) * 15;
      const sy = 20 + Math.floor(i / 5) * 15;
      const gx = 160 + (i % 4) * 20;
      const gy = 160 + Math.floor(i / 4) * 20;
      const pts = pathfinder.findPath(sx, sy, gx, gy, { clearanceRadius: 0.6 });
      totalPoints += pts.length;
    }
    const elapsedMs = performance.now() - t0;
    console.log(`[AUDIT_PATH] 20 queries=${elapsedMs.toFixed(2)}ms | totalPoints=${totalPoints}`);
    expect(totalPoints).toBeGreaterThan(0);
  });
});
