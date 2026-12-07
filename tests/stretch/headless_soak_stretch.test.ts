import { PERF_TEST_MAP } from '../helpers/testMaps';
import { describe, expect, it } from 'vitest';
import { WorldState } from '../../src/game/WorldState';

describe('ヘッドレス AI 自動走破テスト (yamanote_map_generation_spec.md 4.5節)', () => {
  it(
    '6人対戦 (Bot5体 + 警察ON) を 10秒間 (600ステップ) 実行しても NaN や境界逸脱が発生しない',
    () => {
      const world = new WorldState({
        mode: 'points',
        mapId: PERF_TEST_MAP,
        targetValue: 100000,
        timeLimitSec: 300,
        copsEnabled: true,
        maxWantedLevel: 4,
      });

      const p1 = world.addPlayer('p1', 'Human', false);
      for (let i = 1; i <= 5; i++) {
        world.addPlayer(`bot_${i}`, `Bot-${i}`, true);
      }

      const initialPositions = Array.from(world.players.values()).map((p) => ({
        id: p.id,
        x: p.x,
        y: p.y,
      }));

      for (let step = 0; step < 600; step++) {
        world.applyInput(p1.id, {
          seq: step,
          moveX: Math.sin(step * 0.05),
          moveY: -1,
          aimAngle: 0,
          actions: step % 30 === 0 ? 1 : 0,
        });
        world.step(1 / 60);
      }

      const maxW = world.map.width * world.map.tileSize;
      const maxH = world.map.height * world.map.tileSize;

      let movedCount = 0;
      for (const p of world.players.values()) {
        expect(Number.isFinite(p.x)).toBe(true);
        expect(Number.isFinite(p.y)).toBe(true);
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(maxW);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(maxH);

        const init = initialPositions.find((ip) => ip.id === p.id)!;
        if (Math.hypot(p.x - init.x, p.y - init.y) > 1.0) {
          movedCount++;
        }
      }
      expect(movedCount).toBeGreaterThanOrEqual(4);
    },
  );
});
