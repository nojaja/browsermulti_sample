import { InstancedMesh, Mesh } from 'three';
import { expect, it, vi } from 'vitest';
import { getProjectTerrainSurface } from '../../src/domain/road/roadCorridor';
import { SpriteStackRenderer } from '../../src/game-app/engine/sprite/SpriteStackRenderer';
import { headingOffRoad } from '../../src/game-app/game/npc/pedestrian/PedestrianRoadRules';
import { WorldState } from '../../src/game-app/game/WorldState';
import { PERF_TEST_MAP, readTestMapProject } from '../helpers/map/testMaps';
import { testMatchConfig } from '../helpers/world/testMatchConfig';

const WARMUP = 40;
const TICKS = 300;

/** 初期化と定常処理を分けて測る。
 * @returns ワールドと観測者
 */
function setupWorld() {
  const start = performance.now();
  const world = new WorldState(testMatchConfig({ mapId: PERF_TEST_MAP }), { seed: 12345 });
  const player = world.addPlayer('p1', 'Alice', false);
  console.log('init ms', performance.now() - start);
  return { world, player };
}

/**
 * ウォームアップ後の処理時間をミリ秒で集計する。
 * @param label 計測条件
 * @param run 1ティック分の処理
 */
function profile(label: string, run: () => void) {
  for (let i = 0; i < WARMUP; i++) run();
  const samples = new Float64Array(TICKS);
  let total = 0;
  for (let i = 0; i < samples.length; i++) {
    const start = performance.now();
    run();
    samples[i] = performance.now() - start;
    total += samples[i];
  }
  samples.sort();
  const avg = total / samples.length;
  console.log(label, {
    total,
    avg,
    p99: samples[Math.ceil(samples.length * 0.99) - 1],
    max: samples[samples.length - 1],
  });
  expect(avg).toBeLessThan(1000 / 60);
}

it('歩道を調べた地点では歩道を含む車道判定を繰り返さず、退避方向が従来と一致する', () => {
  const { world, player } = setupWorld();
  const surfaces = world.roadSurfaces!;
  const points = Array.from(
    { length: 1600 },
    (_, i) => [player.x + (i % 40) - 20, player.y + Math.floor(i / 40) - 20] as const,
  ).filter(([x, y]) => surfaces.isRoad(x, y));
  expect(points.length).toBeGreaterThan(80);
  const reference = { isRoad: surfaces.isRoad, isSidewalk: surfaces.isSidewalk };
  let repeats = 0;
  const measured = {
    ...surfaces,
    /** 歩道との重複を除く通常の車道判定の回数を数える。
     * @param x ワールドX
     * @param y ワールドY
     * @returns 車道上なら真
     */
    isRoad(x: number, y: number) {
      repeats++;
      return surfaces.isRoad(x, y);
    },
  };
  const actual = points.map(([x, y]) => headingOffRoad(measured, x, y));
  expect(actual).toEqual(points.map(([x, y]) => headingOffRoad(reference, x, y)));
  for (const count of [20, 80]) {
    profile('escape ' + count, () => {
      for (let i = 0; i < count; i++) headingOffRoad(surfaces, points[i][0], points[i][1]);
    });
  }
  console.log({ points: points.length, repeats });
  expect(repeats).toBe(0);
});

/**
 * 可視メッシュから単一マテリアルの描画量を見積もる。
 * @param renderer 描画同期先
 * @returns 可視インスタンス、三角形、描画呼び出しの推定数
 */
function drawStats(renderer: SpriteStackRenderer) {
  let instances = 0,
    triangles = 0,
    calls = 0;
  renderer.group.traverseVisible((node) => {
    if (!(node instanceof Mesh)) return;
    const count = node instanceof InstancedMesh ? node.count : 1;
    if (!count) return;
    instances += count;
    triangles += (count * (node.geometry.index ?? node.geometry.attributes.position).count) / 3;
    calls++;
  });
  return { instances, triangles, calls };
}

it('移動する車内の非表示人物は接地検索を省き、降車時には影と高度を復元する', () => {
  const { world, player } = setupWorld();
  const renderer = new SpriteStackRenderer('noon', 200);
  const visuals = renderer.characterVisuals;
  const car = world.spawnVehicle('taxi', player.x, player.y, 0);
  const actors = Array.from({ length: 80 }, (_, i) =>
    world.npcManager.spawnPedestrian('civilian', player.x + (i % 10), player.y + Math.floor(i / 10)),
  );
  let queries = 0;
  const ground = world.getGroundElevationAt.bind(world);
  /** 描画同期中の接地問い合わせを数える。
   * @param args 接地座標と高さ
   * @returns 接地高度
   */
  world.getGroundElevationAt = (...args) => {
    queries++;
    return ground(...args);
  };
  /**
   * 表示切り替え後の影と接地高度を確認する。
   * @param hidden 車内で非表示か
   */
  function checkVisibility(hidden: boolean) {
    for (const actor of actors) {
      const mesh = visuals.pedestrianMeshes.get(actor.id)!;
      expect(mesh.visible).toBe(!hidden);
      expect(visuals.pedestrianShadows.get(actor.id)?.visible).toBe(!hidden);
      if (!hidden) expect(mesh.userData.lastGroundZ).toBe(ground(actor.x, actor.y, actor.z));
    }
  }
  const counts: number[] = [];
  for (const hidden of [false, true, false]) {
    for (const actor of actors) actor.vehicleId = hidden ? car.id : null;
    queries = 0;
    profile(hidden ? 'hidden' : 'visible', () => {
      for (const actor of actors) actor.x += 0.01;
      visuals.syncPedestrians(world, 1 / 60);
    });
    console.log({ hidden, queries, ...drawStats(renderer) });
    counts.push(queries);
    checkVisibility(hidden);
  }
  renderer.dispose();
  const visibleQueries = actors.length * (WARMUP + TICKS);
  expect(counts).toEqual([visibleQueries, 0, visibleQueries]);
});

it('歩行者の接地検索は車両が行く手にいるときだけ増え、同じ地点の連続した検索は地形を読み直さない', () => {
  const { world, player } = setupWorld();
  for (let i = 0; i < 80; i++) {
    world.npcManager.spawnPedestrian('civilian', player.x + (i % 10), player.y + Math.floor(i / 10));
  }
  for (let i = 0; i < WARMUP; i++) world.step(1 / 60);
  const terrain = getProjectTerrainSurface(readTestMapProject(PERF_TEST_MAP));
  const reads = vi.spyOn(Object.getPrototypeOf(terrain), 'meshHeightAt');
  for (let i = 0; i < 60; i++) world.step(1 / 60);
  const perPedestrian = reads.mock.calls.length / 60 / world.npcManager.pedestrians.length;
  console.log({ perPedestrian });
  expect(perPedestrian).toBeLessThan(4);

  reads.mockClear();
  const street = world.getGroundElevationAt(player.x, player.y);
  const level = world.getGroundElevationAt(player.x, player.y, player.z);
  expect(world.getGroundElevationAt(player.x, player.y)).toBe(street);
  expect(world.getGroundElevationAt(player.x, player.y, player.z)).toBe(level);
  expect(reads.mock.calls.length).toBeLessThanOrEqual(2);
  reads.mockRestore();
});
