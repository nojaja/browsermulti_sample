import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { buildProceduralEnvironment, isWorldPointBlockedByGraph } from '../../src/domain/index';
import { packCellKey } from '../../src/domain/math/cellGrid';
import type { MapNode } from '../../src/domain/schema/mapSchema';
import { WorldState } from '../../src/game-app/game/WorldState';
import { detectCameraOcclusion } from '../../src/map/shaders/SeeThroughShader';
import { populateV3SceneGroup, updateV3SceneCulling } from '../../src/map/V3SceneBuilder';
import { PERF_TEST_MAP, readTestMapProject } from '../helpers/map/testMaps';
import { testMatchConfig } from '../helpers/world/testMatchConfig';

/** 配列のうち重い側 1% の値と最大値を含む要約を作る */
interface TickSummary {
  avg: number;
  p99: number;
  max: number;
}

/** 詳細判定と高速判定を突き合わせるために参照する衝突クエリの内部 */
interface CollisionInternals {
  hitsViaductOrBuildingBox(x: number, y: number, radius: number, z?: number): boolean;
  areCornersBlocked(x: number, y: number, radius: number, z?: number): boolean;
  isPointBlocked(x: number, y: number, radius: number, z?: number): boolean;
}

/**
 * 1 ティックごとの所要時間を平均・p99・最大へまとめる
 * @param times 所要時間 [ms]
 * @returns 要約
 */
function summarize(times: number[]): TickSummary {
  const sorted = [...times].sort((a, b) => a - b);
  return {
    avg: times.reduce((sum, ms) => sum + ms, 0) / times.length,
    p99: sorted[Math.floor(sorted.length * 0.99)],
    max: sorted[sorted.length - 1],
  };
}

/**
 * Bot 5 人が戦う対戦ワールドを作る
 * @returns ワールド
 */
function createBattleWorld(): WorldState {
  const world = new WorldState(
    testMatchConfig({ mapId: PERF_TEST_MAP, targetValue: 1e9, timeLimitSec: 9999, copsEnabled: true }),
    { seed: 12345 },
  );
  world.addPlayer('p1', 'Human', false);
  for (let i = 1; i < 6; i++) world.addPlayer(`bot_${i}`, `Bot-${i}`, true);
  return world;
}

/**
 * 可視かつ遮蔽対象のメッシュを、絞り込みなしの Three.js のレイキャストで調べる（照合用）
 * @param root 遮蔽物のグループ
 * @param ray レイ
 * @returns 遮蔽物に当たれば true
 */
function hitsAnyOccluder(root: THREE.Object3D, ray: THREE.Raycaster): boolean {
  let hit = false;
  /**
   * 子孫を順に調べる
   * @param node 調べるノード
   */
  const visit = (node: THREE.Object3D): void => {
    if (hit || !node.visible || node.userData.noOcclusion) return;
    if ((node as THREE.Mesh).isMesh && ray.intersectObject(node, false).length > 0) hit = true;
    node.children.forEach(visit);
  };
  visit(root);
  return hit;
}

describe('ホットパスの枝刈り（tests/stretch）', () => {
  it('マスのキーは小整数（31bit）に収まり、Map 検索で数値オブジェクトを作らない', () => {
    for (const [gx, gy] of [
      [0, 0],
      [700, 450],
      [-300, -200],
      [16000, 16000],
      [-16000, -16000],
    ]) {
      const key = packCellKey(gx, gy);
      expect(Math.abs(key)).toBeLessThan(2 ** 30);
    }
  });

  it('道路占有クエリは、遠いエッジのノード参照を行わない', () => {
    const project = readTestMapProject(PERF_TEST_MAP);
    const nodeMap = new Map<string, MapNode>(project.nodes.map((n) => [n.id, n]));
    const get = vi.spyOn(nodeMap, 'get');
    const queries = 2000;
    const t0 = performance.now();
    for (let i = 0; i < queries; i++) {
      isWorldPointBlockedByGraph(project, nodeMap, ((i * 37) % 800) + 0.5, ((i * 91) % 800) + 0.5);
    }
    const perQuery = get.mock.calls.length / queries;
    console.log(
      `[PRUNE_ROAD] edges=${project.edges.length} | nodeMap.get=${perQuery.toFixed(1)}/query | ${(performance.now() - t0).toFixed(1)}ms`,
    );
    expect(perQuery).toBeLessThan(project.edges.length * 0.4);
  });

  it('環境生成は、建物から離れた道路線分との距離計算を省く', () => {
    const project = readTestMapProject(PERF_TEST_MAP);
    buildProceduralEnvironment(project, { includeVisualDetails: false });
    const t0 = performance.now();
    buildProceduralEnvironment(project, { includeVisualDetails: false });
    const ms = performance.now() - t0;
    const hypot = vi.spyOn(Math, 'hypot');
    let calls: number;
    let buildings: number;
    try {
      buildings = buildProceduralEnvironment(project, { includeVisualDetails: false }).buildings.length;
      calls = hypot.mock.calls.length;
    } finally {
      hypot.mockRestore();
    }
    console.log(
      `[PRUNE_ENV] buildings=${buildings} | ${ms.toFixed(1)}ms | hypot=${(calls / buildings).toFixed(0)}/building`,
    );
    expect(calls / buildings).toBeLessThan(2000);
  });

  it('タイル境界をまたぐ円の判定は、詳細判定と一致したまま高架・建物の検索を省く', () => {
    const world = createBattleWorld();
    const query = (world as unknown as { mapQuery: CollisionInternals }).mapQuery;
    const detail = vi.spyOn(query, 'hitsViaductOrBuildingBox');
    let crossing = 0;
    let open = 0;
    let skipped = 0;
    let mismatches = 0;
    for (let i = 0; i < 12000; i++) {
      // タイル（4m）の境界線上に中心を置き、必ず 2〜4 タイルにまたがらせる
      const x = 4 * (1 + ((i * 17) % 198));
      const y = 4 * (1 + ((i * 29) % 198)) + (i % 5) * 0.7;
      const z = i % 3 === 0 ? undefined : world.getGroundElevationAt(x, y);
      detail.mockClear();
      const blocked = query.isPointBlocked(x, y, 0.6, z);
      const usedDetail = detail.mock.calls.length > 0;
      const expected = query.hitsViaductOrBuildingBox(x, y, 0.6, z) || query.areCornersBlocked(x, y, 0.6, z);
      crossing++;
      if (blocked !== expected) mismatches++;
      if (!expected) open++;
      if (!usedDetail) skipped++;
    }
    console.log(`[PRUNE_TILE] crossing=${crossing} open=${open} skipped=${skipped}`);
    expect(mismatches).toBe(0);
    expect(skipped / open).toBeGreaterThan(0.4);
  });

  it('カメラ遮蔽判定は、全三角形の走査と同じ結果のまま三角形判定を減らす', async () => {
    const project = readTestMapProject(PERF_TEST_MAP);
    const group = new THREE.Group();
    await populateV3SceneGroup(group, project, { includePickupMarkers: false });
    group.updateMatrixWorld(true);
    const triangle = vi.spyOn(THREE.Ray.prototype, 'intersectTriangle');
    const camera = new THREE.Vector3();
    const head = new THREE.Vector3();
    const reference = new THREE.Raycaster();
    let mismatches = 0;
    let hits = 0;
    let prunedTests = 0;
    let fullTests = 0;
    let ms = 0;
    let maxMs = 0;
    try {
      for (let i = 0; i < 150; i++) {
        const x = 40 + ((i * 53) % 320);
        const y = 40 + ((i * 97) % 320);
        updateV3SceneCulling(group, x, y, 1);
        camera.set(x, 30, y + 14);
        head.set(x, 1.5, y);
        triangle.mockClear();
        const t0 = performance.now();
        const occluded = detectCameraOcclusion(camera, head, group);
        const elapsed = performance.now() - t0;
        ms += elapsed;
        maxMs = Math.max(maxMs, elapsed);
        prunedTests += triangle.mock.calls.length;
        triangle.mockClear();
        const direction = head.clone().sub(camera);
        reference.set(camera, direction.clone().normalize());
        reference.far = direction.length() - 0.5;
        const expected = hitsAnyOccluder(group, reference);
        fullTests += triangle.mock.calls.length;
        if (expected) hits++;
        if (occluded !== expected) mismatches++;
      }
    } finally {
      triangle.mockRestore();
    }
    console.log(
      `[PRUNE_OCCLUSION] hits=${hits}/150 | triangles=${prunedTests} (full=${fullTests}) | avg=${(ms / 150).toFixed(3)}ms max=${maxMs.toFixed(2)}ms`,
    );
    expect(hits).toBeGreaterThan(0);
    expect(mismatches).toBe(0);
    expect(prunedTests).toBeLessThan(fullTests * 0.3);
  });

  it('Bot 5 人の対戦 20 秒の 1 ティック所要時間（平均・p99・最大）を計測する', () => {
    const world = createBattleWorld();
    const p1 = world.players.get('p1')!;
    const times: number[] = [];
    for (let s = 0; s < 1200; s++) {
      p1.hp = 100;
      world.applyInput('p1', {
        seq: s,
        moveX: Math.sin(s * 0.01),
        moveY: Math.cos(s * 0.013),
        aimAngle: s * 0.02,
        actions: s % 40 === 0 ? 1 : 0,
      });
      const t0 = performance.now();
      world.step(1 / 60);
      if (s >= 60) times.push(performance.now() - t0);
    }
    const { avg, p99, max } = summarize(times);
    console.log(`[PRUNE_STEP] avg=${avg.toFixed(3)}ms p99=${p99.toFixed(2)}ms max=${max.toFixed(2)}ms`);
    expect(avg).toBeLessThan(16.67);
  });
});
