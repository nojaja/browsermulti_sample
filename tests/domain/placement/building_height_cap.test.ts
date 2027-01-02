import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment, MAX_BUILDING_HEIGHT } from '../../../src/domain/placement/proceduralStructures';
import { roofTopZ } from '../../../src/domain/placement/roofRings';
import { readTestMapProject } from '../../helpers/map/testMaps';

/**
 * テスト専用マップの建物の高さ（地面から屋上面まで）
 * @param name マップ名
 * @returns 高さの列
 */
function heights(name: string): number[] {
  const project = readTestMapProject(name);
  return buildProceduralEnvironment(project).buildings.map((b) => roofTopZ(b) - b.baseZ);
}

describe('建物の高さの上限（visual_update_daytime_tokyo_spec §5.3）', () => {
  it('上限は 650m', () => {
    expect(MAX_BUILDING_HEIGHT).toBe(650);
  });

  it('上限を超えず、高層棟で 50m 超の建物が現れる', () => {
    const hs = heights('shibuya');
    expect(Math.max(...hs)).toBeLessThanOrEqual(MAX_BUILDING_HEIGHT + 1e-6);
    expect(Math.max(...hs)).toBeGreaterThan(50);
  });
});
