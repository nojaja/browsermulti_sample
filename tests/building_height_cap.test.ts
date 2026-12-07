import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment, MAX_BUILDING_HEIGHT } from '../domain/placement/proceduralStructures';
import { roofTopZ } from '../domain/placement/roofRings';
import { AVIATION_LIGHT_MIN_HEIGHT } from '../domain/placement/rooftopMesh';
import type { MapProject } from '../domain/schema/mapSchema';

/**
 * 実マップの建物の高さ（地面から屋上面まで）
 * @param name マップ名
 * @returns 高さの列
 */
function heights(name: string): number[] {
  const project = JSON.parse(fs.readFileSync(`public/maps/v3/${name}.json`, 'utf8')) as MapProject;
  return buildProceduralEnvironment(project).buildings.map((b) => roofTopZ(b) - b.baseZ);
}

describe('建物の高さの上限（visual_update_daytime_tokyo_spec §5.3）', () => {
  it('上限は 60m', () => {
    expect(MAX_BUILDING_HEIGHT).toBe(60);
  });

  it.each(['shibuya', 'shinjuku', 'tokyo'])('%s: 60m を超えず、高層棟で 50m 超の建物が現れる', (name) => {
    const hs = heights(name);
    expect(Math.max(...hs)).toBeLessThanOrEqual(MAX_BUILDING_HEIGHT + 1e-6);
    expect(Math.max(...hs)).toBeGreaterThan(50);
  });

  it('新宿では 45m 以上（航空障害灯の対象）の建物が 30 棟以上ある', () => {
    expect(heights('shinjuku').filter((h) => h >= AVIATION_LIGHT_MIN_HEIGHT).length).toBeGreaterThanOrEqual(30);
  });
});
