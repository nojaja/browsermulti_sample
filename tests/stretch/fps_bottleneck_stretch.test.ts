import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { MapProject } from '../../domain/schema/mapSchema';
import type { AssetManifest } from '../../domain/schema/mapSchema';
import { SpriteStackRenderer } from '../../src/engine/SpriteStackRenderer';
import { BotPathfinder } from '../../src/game/systems/BotPathfinder';
import { WorldState } from '../../src/game/WorldState';
import { detectCameraOcclusion } from '../../src/map/SeeThroughShader';
import { populateV3SceneGroup, updateV3SceneCulling, type V3ChunkRenderEntry } from '../../src/map/V3SceneBuilder';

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
 * オブジェクトが親を含めてすべて可視かどうかを判定する。
 * @param obj 対象オブジェクト
 * @returns 可視であれば true
 */
function isObjectChainVisible(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

/**
 * チャンクエントリ群から草・草影のインスタンス数と三角形数を集計する。
 * @param entries チャンクエントリ一覧
 * @returns 集計結果
 */
function collectGrassStats(entries: V3ChunkRenderEntry[]): {
  grassInstances: number;
  visibleGrassInstances: number;
  grassShadowInstances: number;
  visibleGrassShadowInstances: number;
  grassTriangles: number;
  visibleGrassTriangles: number;
} {
  let grassInstances = 0;
  let visibleGrassInstances = 0;
  let grassShadowInstances = 0;
  let visibleGrassShadowInstances = 0;
  let grassTriangles = 0;
  let visibleGrassTriangles = 0;

  for (const entry of entries) {
    if (!entry.grassGroup) continue;
    entry.grassGroup.traverse((child) => {
      const inst = child as THREE.InstancedMesh;
      if (!inst.isInstancedMesh) return;
      const triPerInst = (inst.geometry.index?.count ?? 0) / 3;
      const vis = isObjectChainVisible(inst);
      if (triPerInst <= 2) {
        grassShadowInstances += inst.count;
        if (vis) visibleGrassShadowInstances += inst.count;
      } else {
        grassInstances += inst.count;
        grassTriangles += inst.count * triPerInst;
        if (vis) {
          visibleGrassInstances += inst.count;
          visibleGrassTriangles += inst.count * triPerInst;
        }
      }
    });
  }
  return {
    grassInstances,
    visibleGrassInstances,
    grassShadowInstances,
    visibleGrassShadowInstances,
    grassTriangles,
    visibleGrassTriangles,
  };
}

/**
 * 指定フレーム数だけ車両を微小移動させながら SpriteStackRenderer.sync を計測する。
 * @param renderer スプライトレンダラー
 * @param world ワールド状態
 * @param localPlayerId ローカルプレイヤーID
 * @param frames フレーム数
 * @returns 経過時間 (ms)
 */
function runVehicleSyncFrames(
  renderer: SpriteStackRenderer,
  world: WorldState,
  localPlayerId: string,
  frames: number,
): number {
  const t0 = performance.now();
  for (let f = 0; f < frames; f++) {
    for (const v of world.vehicles.values()) {
      v.x += 0.1;
      v.angle += 0.02;
    }
    renderer.sync(world, 1 / 60, localPlayerId);
  }
  return performance.now() - t0;
}

describe('FPS / カクつき原因特定ベンチマーク (ON/OFF 比較)', () => {
  it('1. 草・影あり/なしでの V3 シーン統計と detectCameraOcclusion レイキャスト負荷計測', async () => {
    const shibuya = loadMapProject('shibuya');
    const manifest: AssetManifest = { version: '1.0', items: {} };
    const worldGroup = new THREE.Group();
    await populateV3SceneGroup(worldGroup, shibuya, manifest, { includePickupMarkers: false });
    updateV3SceneCulling(worldGroup, 200, 200, 1.0);

    const entries = (worldGroup.userData.v3ChunkEntries as V3ChunkRenderEntry[]) ?? [];
    let totalMeshes = 0;
    let visibleMeshes = 0;

    worldGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        totalMeshes++;
        if (obj.visible) visibleMeshes++;
      }
    });

    const {
      grassInstances,
      visibleGrassInstances,
      grassShadowInstances,
      visibleGrassShadowInstances,
      grassTriangles,
      visibleGrassTriangles,
    } = collectGrassStats(entries);

    const camPos = new THREE.Vector3(200, 22, 224);
    const target = new THREE.Vector3(200, 1.5, 200);

    // ウォームアップ
    detectCameraOcclusion(camPos, target, worldGroup);

    // 草 ON での detectCameraOcclusion (20回 = 2秒相当)
    const tGrassOn0 = performance.now();
    for (let i = 0; i < 20; i++) {
      detectCameraOcclusion(camPos, target, worldGroup);
    }
    const rayGrassOnMs = performance.now() - tGrassOn0;

    // 草 OFF での detectCameraOcclusion
    for (const entry of entries) {
      if (entry.grassGroup) entry.grassGroup.visible = false;
    }
    const tGrassOff0 = performance.now();
    for (let i = 0; i < 20; i++) {
      detectCameraOcclusion(camPos, target, worldGroup);
    }
    const rayGrassOffMs = performance.now() - tGrassOff0;

    console.log(
      `[BENCH_GRASS_RAY] meshes=${visibleMeshes}/${totalMeshes} | grassInst=${visibleGrassInstances}/${grassInstances} (tris=${visibleGrassTriangles}/${grassTriangles}) | grassShadowInst=${visibleGrassShadowInstances}/${grassShadowInstances}`,
    );
    console.log(
      `[BENCH_RAYCAST] 20 calls: grassON=${rayGrassOnMs.toFixed(2)}ms (${(rayGrassOnMs / 20).toFixed(2)}ms/call) | grassOFF=${rayGrassOffMs.toFixed(2)}ms (${(rayGrassOffMs / 20).toFixed(2)}ms/call)`,
    );

    expect(totalMeshes).toBeGreaterThan(0);
    // カバレッジ計測・並列実行時でも決定論的に成立する可視インスタンス数削減のアサーション
    expect(rayGrassOnMs).toBeGreaterThan(0);
    expect(visibleGrassInstances).toBeLessThan(3500);
    expect(visibleGrassShadowInstances).toBeLessThan(2000);
  });

  it('2. 影処理 (ShadowField + 車両投影シャドウ) ON/OFF での SpriteStackRenderer.sync 負荷計測', async () => {
    const shibuya = loadMapProject('shibuya');
    const manifest: AssetManifest = { version: '1.0', items: {} };
    const worldGroup = new THREE.Group();
    await populateV3SceneGroup(worldGroup, shibuya, manifest, { includePickupMarkers: false });
    const shadowField = worldGroup.userData.shadowField as Parameters<SpriteStackRenderer['setShadowField']>[0];

    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 100000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { seed: 101 },
    );
    const p1 = world.addPlayer('p1', 'Human', false);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const d = 10 + (i % 5) * 12;
      const v = world.spawnVehicle('sedan', p1.x + Math.cos(a) * d, p1.y + Math.sin(a) * d, a, false);
      v.vx = Math.cos(a) * 5;
      v.vy = Math.sin(a) * 5;
    }
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const d = 8 + (i % 4) * 10;
      world.npcManager.spawnPedestrian('civilian', p1.x + Math.cos(a) * d, p1.y + Math.sin(a) * d);
    }

    const renderer = new SpriteStackRenderer('noon', 64);
    renderer.setShadowField(shadowField);
    renderer.sync(world, 1 / 60, p1.id);

    // 影ON (60フレーム、車両を毎フレーム移動させて影頂点再計算を発火)
    const shadowOnMs = runVehicleSyncFrames(renderer, world, p1.id, 60);

    // 影フィールドOFF
    renderer.setShadowField(null);
    const shadowFieldOffMs = runVehicleSyncFrames(renderer, world, p1.id, 60);

    // ShadowField 単体ベンチマーク (60fps * 200 queries = 12,000 queries)
    const tField0 = performance.now();
    let hits = 0;
    if (shadowField) {
      for (let i = 0; i < 12000; i++) {
        if (shadowField.isShadowedAt(100 + (i % 200), 100 + Math.floor(i / 200) * 3)) hits++;
      }
    }
    const fieldQueryMs = performance.now() - tField0;

    console.log(
      `[BENCH_SHADOW] 60f sync (40veh+60ped): shadowFieldON=${shadowOnMs.toFixed(2)}ms (${(shadowOnMs / 60).toFixed(3)}ms/f) | shadowFieldOFF=${shadowFieldOffMs.toFixed(2)}ms (${(shadowFieldOffMs / 60).toFixed(3)}ms/f)`,
    );
    console.log(`[BENCH_SHADOW_FIELD] 12000 queries=${fieldQueryMs.toFixed(2)}ms | hits=${hits}`);

    renderer.dispose();
    expect(shadowOnMs).toBeGreaterThan(0);
    expect(fieldQueryMs).toBeGreaterThan(0);
  });

  it('3. 回転灯 VFX (SirenVfx) ON/OFF の SpriteStackRenderer.sync 負荷計測', () => {
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 100000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { seed: 202 },
    );
    const p1 = world.addPlayer('p1', 'Human', false);
    const emergencyVehicles = [];
    const cats = ['police', 'ambulance', 'firetruck'] as const;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const v = world.spawnVehicle(
        cats[i % 3],
        p1.x + Math.cos(a) * 20,
        p1.y + Math.sin(a) * 20,
        a,
        true,
      );
      emergencyVehicles.push(v);
    }

    const renderer = new SpriteStackRenderer('noon', 64);
    renderer.sync(world, 1 / 60, p1.id);

    // 回転灯 ON
    for (const v of emergencyVehicles) v.sirenActive = true;
    const tOn0 = performance.now();
    for (let f = 0; f < 120; f++) {
      world.elapsedSec += 1 / 60;
      renderer.sync(world, 1 / 60, p1.id);
    }
    const sirenOnMs = performance.now() - tOn0;

    // 回転灯 OFF
    for (const v of emergencyVehicles) v.sirenActive = false;
    const tOff0 = performance.now();
    for (let f = 0; f < 120; f++) {
      world.elapsedSec += 1 / 60;
      renderer.sync(world, 1 / 60, p1.id);
    }
    const sirenOffMs = performance.now() - tOff0;

    console.log(
      `[BENCH_SIREN] 20 emergency vehicles x 120f: sirenON=${sirenOnMs.toFixed(2)}ms | sirenOFF=${sirenOffMs.toFixed(2)}ms`,
    );

    renderer.dispose();
    expect(sirenOnMs).toBeGreaterThan(0);
  });

  it('4. A* (BotPathfinder) クエリ別・最大スパイク時間および Bot AI ON/OFF 負荷計測', () => {
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 100000,
        timeLimitSec: 300,
        copsEnabled: true,
        maxWantedLevel: 4,
      },
      { seed: 303 },
    );
    const pathfinder = new BotPathfinder(world);
    // ウォームアップ
    pathfinder.findPath(20, 20, 180, 180, { clearanceRadius: 0.6 });

    const queryTimes: number[] = [];
    for (let i = 0; i < 40; i++) {
      const sx = 30 + (i % 8) * 35;
      const sy = 30 + Math.floor(i / 8) * 55;
      const gx = sx + 45;
      const gy = sy + 45;
      const t0 = performance.now();
      pathfinder.findPath(sx, sy, gx, gy, { clearanceRadius: 0.6 });
      queryTimes.push(performance.now() - t0);
    }
    const totalMs = queryTimes.reduce((a, b) => a + b, 0);
    const maxMs = Math.max(...queryTimes);
    const avgMs = totalMs / queryTimes.length;
    console.log(
      `[BENCH_ASTAR] 40 queries: total=${totalMs.toFixed(2)}ms | avg=${avgMs.toFixed(2)}ms | max=${maxMs.toFixed(2)}ms`,
    );

    // Bot 6人 ON vs OFF の step() 比較
    const worldBots = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 100000,
        timeLimitSec: 300,
        copsEnabled: true,
        maxWantedLevel: 4,
      },
      { seed: 404 },
    );
    worldBots.addPlayer('p1', 'Human', false);
    for (let i = 0; i < 6; i++) {
      worldBots.addPlayer(`bot_${i}`, `Bot-${i}`, true);
    }
    const tickTimes: number[] = [];
    for (let t = 0; t < 180; t++) {
      const t0 = performance.now();
      worldBots.step(1 / 60);
      tickTimes.push(performance.now() - t0);
    }
    const maxTickMs = Math.max(...tickTimes);
    const avgTickMs = tickTimes.reduce((a, b) => a + b, 0) / tickTimes.length;
    const p99TickMs = [...tickTimes].sort((a, b) => a - b)[Math.floor(tickTimes.length * 0.99)];
    console.log(
      `[BENCH_BOT_STEP] 6 bots x 180 ticks: avg=${avgTickMs.toFixed(2)}ms | p99=${p99TickMs.toFixed(2)}ms | max=${maxTickMs.toFixed(2)}ms`,
    );

    expect(queryTimes).toHaveLength(40);
    // カバレッジ計装・並列実行時でも安定する平均フレームバジェット確認
    expect(avgTickMs).toBeLessThan(16.67);
    expect(p99TickMs).toBeGreaterThan(0);
  });
});
