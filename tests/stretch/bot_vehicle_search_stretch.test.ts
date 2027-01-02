import { expect, it, vi } from 'vitest';
import type { VehicleActor } from '../../src/game-app/game/VehicleActor';
import { WorldState } from '../../src/game-app/game/WorldState';
import { PERF_TEST_MAP } from '../helpers/map/testMaps';
import { testMatchConfig } from '../helpers/world/testMatchConfig';

const SEARCH_DIST = 120;
const CATEGORIES = ['taxi', 'kickboard', 'bus', 'taxi'] as const;

/**
 * Bot の周りに、搭乗できる車両とできない車両を混ぜて並べる。
 * @param count 車両数
 * @returns 試合・Bot・車両の選び方
 */
function parkedVehicles(count: number) {
  const world = new WorldState(testMatchConfig({ mapId: PERF_TEST_MAP }), { seed: 12345 });
  const bot = world.addPlayer('bot', 'Bot', true);
  world.vehicles.clear();
  for (let i = 0; i < count; i++) {
    const angle = i * 2.4;
    const dist = 4 + ((i * 37) % count) * (140 / count);
    const category = CATEGORIES[i % CATEGORIES.length];
    const car = world.spawnVehicle(category, bot.x + Math.cos(angle) * dist, bot.y + Math.sin(angle) * dist, 0);
    if (i % 5 === 0) car.driverId = `npc_${i}`;
    if (i % 7 === 0) car.exploded = true;
    if (i % 11 === 0) car.z += 20;
  }
  return { world, bot, decisions: world.botAi['decisions'] };
}

/**
 * 全車両の搭乗可否を調べてから距離を比べる、絞り込みのない選び方。
 * @param scene 車両を並べた試合
 * @param maxDist 探索最大距離
 * @param allowNpc NPC の車両も選ぶか
 * @param skip 候補から外す車両
 * @returns 選ばれる車両
 */
function exhaustive(
  scene: ReturnType<typeof parkedVehicles>,
  maxDist: number,
  allowNpc: boolean,
  skip: ReadonlySet<string>,
): VehicleActor | null {
  const { world, bot, decisions } = scene;
  const near = [...world.vehicles.values()]
    .filter((v) => !skip.has(v.id) && decisions['isVehicleAvailableForBot'](v, decisions['sense'].getBotBounds(), allowNpc))
    .map((v) => ({ v, d: Math.hypot(v.x - bot.x, v.y - bot.y) }))
    .filter(({ d }) => d < maxDist)
    .sort((a, b) => a.d - b.d);
  return (near.find(({ v }) => v.category !== 'kickboard') ?? near[0])?.v ?? null;
}

it('Bot の車両探索は全車両を調べた場合と同じ車両を選び、接地高さの検索を最寄り候補の更新時に限る', () => {
  const scene = parkedVehicles(160);
  const { world, bot, decisions } = scene;
  const skipped = new Set<string>();
  const ground = vi.spyOn(world, 'getGroundElevationAt');
  let queries = 0;
  // 選ばれた車両を順に外し、候補が尽きるまで比べる
  for (let round = 0; round < 60; round++) {
    for (const allowNpc of [false, true]) {
      for (const maxDist of [8, 36, SEARCH_DIST]) {
        const expected = exhaustive(scene, maxDist, allowNpc, skipped);
        ground.mockClear();
        const found = decisions.findNearestAvailableVehicle(bot.x, bot.y, maxDist, allowNpc, skipped);
        queries = Math.max(queries, ground.mock.calls.length);
        expect(found?.id).toBe(expected?.id);
      }
    }
    const next = decisions.findNearestAvailableVehicle(bot.x, bot.y, SEARCH_DIST, true, skipped);
    if (next) skipped.add(next.id);
  }
  ground.mockRestore();
  const start = performance.now();
  for (let i = 0; i < 2000; i++) decisions.findNearestAvailableVehicle(bot.x, bot.y, SEARCH_DIST, true);
  console.log(`[bot] 車両探索 160 台: ${((performance.now() - start) / 2).toFixed(2)}us / 接地検索 最大 ${queries} 回`);
  expect(skipped.size).toBeGreaterThan(20);
  expect(queries).toBeLessThanOrEqual(40);
});
