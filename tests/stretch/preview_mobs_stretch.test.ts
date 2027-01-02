import { describe, expect, it } from 'vitest';
import { createCrowActorSource } from '../../src/game-app/app/CrowActorSource';
import { CombatVfxPool, type ParticleSlot } from '../../src/game-app/engine/vfx/CombatVfxPool';
import { WorldState } from '../../src/game-app/game/WorldState';
import { buildParkTileRoles, createTestMapProject } from '../helpers/world/testMapProject';
import { testMatchConfig } from '../helpers/world/testMatchConfig';

/** X 座標の読み取り回数を数える点 */
interface CountedPoint {
  x: number;
  y: number;
  alive: boolean;
}

/**
 * X 座標の読み取り回数を数える歩行者の列を作る
 * @param count 人数
 * @param reads 読み取り回数の書き込み先
 * @param reads.count 読み取り回数
 * @returns 歩行者の列
 */
function createCountedPedestrians(count: number, reads: { count: number }): CountedPoint[] {
  return Array.from({ length: count }, (_, i) => ({
    /**
     * 読み取りを数えて X 座標を返す
     * @returns X 座標
     */
    get x() {
      reads.count++;
      return i;
    },
    y: 0,
    alive: true,
  }));
}

describe('プレビューの Mob と鳥の負荷', () => {
  it('鳥の脅威探索は、1 フレームに何回呼んでも全歩行者の座標を読み直さない', () => {
    const reads = { count: 0 };
    const world = {
      vehicles: new Map(),
      players: new Map(),
      npcManager: { pedestrians: createCountedPedestrians(500, reads) },
    };
    const src = createCrowActorSource(() => world);
    const out = { x: 0, y: 0 };
    src.refresh();
    for (let i = 0; i < 100; i++) src.findNearest(i * 5, 0, 12, out);
    expect(reads.count).toBeLessThanOrEqual(1000);
  });

  it('粒子の更新は、使っていないスロットを調べない（寿命切れ・使い回しの後も数が合う）', () => {
    const pool = new CombatVfxPool(64).additivePool;
    let reads = 0;
    const activeOf = pool.slots.map((slot) => {
      let active = slot.active;
      Object.defineProperty(slot, 'active', {
        /**
         * 読み取りを数えて使用中かを返す
         * @returns 使用中なら true
         */
        get: () => {
          reads++;
          return active;
        },
        /**
         * 使用中かを書き込む
         * @param value 使用中か
         */
        set: (value: boolean) => {
          active = value;
        },
      });
      return () => active;
    });
    const spark: Omit<ParticleSlot, 'active' | 'age' | 'groundY'> = {
      kind: 'spark',
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      delay: 0,
      ttl: 0.5,
      startScale: 1,
      endScale: 1,
      rotation: 0,
      spin: 0,
      startAlpha: 1,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xffffff,
    };
    pool.update(0.1);
    expect(reads).toBe(0);
    // 一周を超えて割り当て、使用中のスロットの上書きを含める
    for (let i = 0; i < 70; i++) pool.allocate({ ...spark, ttl: i % 2 === 0 ? 0.15 : 0.5 });
    for (const expected of [64, 32, 32, 32, 0, 0]) {
      pool.update(0.1);
      expect(pool.getActiveCount()).toBe(expected);
      expect(activeOf.filter((isActive) => isActive())).toHaveLength(expected);
    }
    pool.allocate(spark);
    reads = 0;
    pool.update(0.1);
    expect(pool.getActiveCount()).toBe(1);
    expect(reads).toBeLessThanOrEqual(2);
  });

  it('歩行者 500 人の 1 ティックが 60fps の予算に収まる', () => {
    const project = createTestMapProject({
      chunksX: 2,
      chunksY: 2,
      tileRoles: buildParkTileRoles(2, 2),
      biomes: [
        {
          id: 'park',
          name: 'park',
          color: '#ffffff',
          carDensity: 0,
          civilianCount: 500,
          policePedCount: 0,
          carthiefCount: 0,
          muggerCount: 0,
          sideBySideWalkerCount: 0,
          hansyaCharCount: 0,
        },
      ],
    });
    const world = new WorldState(
      testMatchConfig({ targetValue: 0, timeLimitSec: 0, copsEnabled: true, maxWantedLevel: 6 }),
      { project },
    );
    const player = world.addPlayer('p1', 'T', false);
    player.x = 150;
    player.y = 150;
    for (let i = 0; i < 1700; i++) world.step(1 / 60);
    const times: number[] = [];
    for (let i = 0; i < 300; i++) {
      const start = performance.now();
      world.step(1 / 60);
      times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    const avg = times.reduce((sum, ms) => sum + ms, 0) / times.length;
    console.log(
      `[stretch] 歩行者 ${world.npcManager.pedestrians.length} 人: avg ${avg.toFixed(3)}ms / p99 ${times[296].toFixed(3)}ms / max ${times[299].toFixed(3)}ms`,
    );
    expect(world.npcManager.pedestrians.length).toBeGreaterThan(400);
    expect(avg).toBeLessThan(16.67);
  });
});
