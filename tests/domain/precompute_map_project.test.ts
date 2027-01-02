import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment, precomputeMapProject } from '../../src/domain/index';
import { TERRAIN_TEST_MAP, readTestMapProject } from '../helpers/map/testMaps';

describe('precomputeMapProject の事前計算メタデータ', () => {
  it('ランタイムが参照しない道路線分を出力せず、参照される事前計算だけを付与する', () => {
    const project = readTestMapProject(TERRAIN_TEST_MAP);
    const pre = precomputeMapProject(project);

    expect(pre.precomputed).toBeDefined();
    expect(pre.precomputed).not.toHaveProperty('roadSegments');
    expect(pre.precomputed?.objectZPrebaked).toBe(true);
    expect(pre.precomputed?.dualWaterCells).toEqual(buildProceduralEnvironment(project).dualWaterCells);
  });
});
