import { describe, expect, it } from 'vitest';
import { getProjectTerrainSurface } from '../../../src/domain/road/roadCorridor';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { createTestMapProject } from '../../helpers/world/testMapProject';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';

describe('エンティティの接地高さは描画している地形メッシュと一致する', () => {
  const tileRoles: Record<string, string> = {};
  for (let by = 0; by < 24; by++) {
    for (let bx = 0; bx < 24; bx++) {
      tileRoles[`${bx},${by}`] = 'park';
    }
  }
  // 孤立した隆起セル (gx=10, gy=10) を作り、四隅に高低差がある非平面スロープ区画を含める
  const project = createTestMapProject({
    tileRoles,
    /**
     * 孤立した隆起セルのみ標高 8m とする地形生成コールバック
     * @param gx セル X
     * @param gy セル Y
     * @returns 地形セル
     */
    configureCell: (gx, gy) => ({
      z: gx === 10 && gy === 10 ? 8 : 0,
      slopeEast: true,
      slopeSouth: true,
    }),
  });
  const world = new WorldState(
    testMatchConfig({ targetValue: 0, timeLimitSec: 0, maxWantedLevel: 6 }),
    { project },
  );
  const surface = getProjectTerrainSurface(project);

  it('v3 マップの地形面を使っている', () => {
    expect(surface).not.toBeNull();
  });

  it('スロープ区画 (セル双線形と地形メッシュがずれる地点) でもメッシュの高さを返す', () => {
    // 非線形なスロープ境界（gx=10->11, gy=6の角）でセル双線形と三角形メッシュが 0.1m 以上ずれる地点を検証
    let target: [number, number] | null = null;
    for (let y = 100; y < 400 && !target; y += 1.5) {
      for (let x = 200; x < 400 && !target; x += 1.5) {
        if (Math.abs(surface.evaluate(x, y).z - surface.meshHeightAt(x, y)) > 0.1) {
          target = [x, y];
        }
      }
    }
    expect(target).not.toBeNull();
    const [x, y] = target ?? [0, 0];
    expect(Math.abs(surface.evaluate(x, y).z - surface.meshHeightAt(x, y))).toBeGreaterThan(0.1);
    expect(world.getGroundElevationAt(x, y)).toBeCloseTo(surface.meshHeightAt(x, y) + 0.12, 6);
  });

  it('マップ全域の格子点で地形メッシュの高さ以上で、差は地上の車道・歩道の嵩上げ分 (1m) 以内', () => {
    let minDiff = 0;
    let maxDiff = 0;
    for (let y = 1; y < world.map.height * world.map.tileSize; y += 7.3) {
      for (let x = 1; x < world.map.width * world.map.tileSize; x += 7.3) {
        const diff = world.getGroundElevationAt(x, y) - surface.meshHeightAt(x, y);
        minDiff = Math.min(minDiff, diff);
        maxDiff = Math.max(maxDiff, diff);
      }
    }
    expect(minDiff).toBeGreaterThan(-1e-9);
    expect(maxDiff).toBeLessThanOrEqual(1);
  });
});
