import { describe, expect, it } from 'vitest';
import { getProjectTerrainSurface } from '../domain/road/roadCorridor';
import { getCachedV3MapProject } from '../src/map/V3RuntimeBridge';
import { WorldState } from '../src/game/WorldState';

describe('エンティティの接地高さは描画している地形メッシュと一致する', () => {
  const world = new WorldState({ mode: 'points', mapId: 'shibuya', targetValue: 0, timeLimitSec: 0, copsEnabled: false, maxWantedLevel: 6 });
  const project = getCachedV3MapProject('shibuya');
  const surface = project ? getProjectTerrainSurface(project) : null;

  it('v3 マップの地形面を使っている', () => {
    expect(surface).not.toBeNull();
  });

  it('スロープ区画 (セル双線形と地形メッシュがずれる地点) でもメッシュの高さを返す', () => {
    // 渋谷: (128.5, 372.5) はセル双線形 5.73m / 地形メッシュ 5.87m
    const [x, y] = [128.5, 372.5];
    expect(Math.abs((surface?.evaluate(x, y).z ?? 0) - (surface?.meshHeightAt(x, y) ?? 0))).toBeGreaterThan(0.1);
    expect(world.getGroundElevationAt(x, y)).toBeCloseTo(surface?.meshHeightAt(x, y) ?? Number.NaN, 6);
  });

  it('マップ全域の格子点で地形メッシュの高さと一致する', () => {
    let maxDiff = 0;
    for (let y = 1; y < world.map.height * world.map.tileSize; y += 7.3) {
      for (let x = 1; x < world.map.width * world.map.tileSize; x += 7.3) {
        maxDiff = Math.max(maxDiff, Math.abs(world.getGroundElevationAt(x, y) - (surface?.meshHeightAt(x, y) ?? 0)));
      }
    }
    expect(maxDiff).toBeLessThan(1e-9);
  });
});
