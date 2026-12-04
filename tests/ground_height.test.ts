import { describe, expect, it } from 'vitest';
import { getProjectTerrainSurface } from '../domain/road/roadCorridor';
import { WorldState } from '../src/game/WorldState';
import { getCachedV3MapProject } from '../src/map/V3RuntimeBridge';

describe('エンティティの接地高さは描画している地形メッシュと一致する', () => {
  const world = new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 0,
    timeLimitSec: 0,
    copsEnabled: false,
    maxWantedLevel: 6,
  });
  const project = getCachedV3MapProject('shibuya');
  const surface = project ? getProjectTerrainSurface(project) : null;

  it('v3 マップの地形面を使っている', () => {
    expect(surface).not.toBeNull();
  });

  it('スロープ区画 (セル双線形と地形メッシュがずれる地点) でもメッシュの高さを返す', () => {
    // 渋谷: (347, 547) は道路嵩上げのないスロープ区画で、セル双線形と地形メッシュが 0.12m ずれる地点
    const [x, y] = [347, 547];
    expect(Math.abs((surface?.evaluate(x, y).z ?? 0) - (surface?.meshHeightAt(x, y) ?? 0))).toBeGreaterThan(0.1);
    expect(world.getGroundElevationAt(x, y)).toBeCloseTo(surface?.meshHeightAt(x, y) ?? Number.NaN, 6);
  });

  it('マップ全域の格子点で地形メッシュの高さ以上で、差は地上の車道・歩道の嵩上げ分 (1m) 以内', () => {
    let minDiff = 0;
    let maxDiff = 0;
    for (let y = 1; y < world.map.height * world.map.tileSize; y += 7.3) {
      for (let x = 1; x < world.map.width * world.map.tileSize; x += 7.3) {
        const diff = world.getGroundElevationAt(x, y) - (surface?.meshHeightAt(x, y) ?? 0);
        minDiff = Math.min(minDiff, diff);
        maxDiff = Math.max(maxDiff, diff);
      }
    }
    expect(minDiff).toBeGreaterThan(-1e-9);
    expect(maxDiff).toBeLessThanOrEqual(1);
  });
});
