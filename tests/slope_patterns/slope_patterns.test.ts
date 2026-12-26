import { describe, expect, it } from 'vitest';
import { buildSlopePatternProject, SLOPE_PATTERN_CASES } from './slopePatternFixture';
import { runSlopeCase, slopePatternSurface } from './slopePatternRun';

/**
 * terrain_elevation_and_road_draping_spec.md §10.2 パターン計測の回帰テスト
 *
 * 理想地表は「道路を考慮しない双線形」なので、崖をスロープ化したケースは道路帯の内側で理想から外れる（§5 の意図した形状）。
 * そのため崖ケースは「理想との差」の目標を外し、地形の突き抜け・浮き・段差・裂け目が無いことで確認する。
 */
const CLIFF_RAMP_CASES = new Set([
  'S07_straight_cliff',
  'S09_straight_cliff_diag',
  'S10_straight_cliff_steep',
  'S11_mixed_flag_corner',
  'J06_cross_cliff',
]);
/** 度数 2 の L 字は外角を丸めるため、平坦時（docs/artifacts/road_patterns の C05）と同じ平面の差が出る */
const BEND_CASES = new Set(['C04_L_corner_terrace']);
/** 計測 1 マス分の面積（0.25m 四方を 0.1 単位に丸めた値）。切り下げの境目の真上を測った 1 点は、どちらの面とも取れる */
const ONE_CELL_M2 = 0.1;
/** ヘアピンの内側は帯の点が 1 か所に集まり、坂の高低差がそこに集中する（路面はつながっている） */
const PINCHED_CASES = new Set(['C03_hairpin_steep']);

const project = buildSlopePatternProject();
const surface = slopePatternSurface(project);
const cases = SLOPE_PATTERN_CASES.map((c) => {
  const run = runSlopeCase(project, c, surface);
  return [c.id, { ...run.measured.metrics, carriagewayHolesM2: run.carriagewayHolesM2 }] as const;
});

describe('標高上の曲線道路・交差点パターンの破綻指標', () => {
  it.each(cases)('%s: 車道・歩道の上に地形が出ない', (_id, m) => {
    expect(m.terrainOverRoadM2).toBeLessThanOrEqual(ONE_CELL_M2);
    expect(m.terrainOverSidewalkM2).toBeLessThanOrEqual(ONE_CELL_M2);
    expect(m.maxTerrainOverRoadM).toBe(0);
  });

  it.each(cases)('%s: 横断歩道・停止線が路面に埋まらない', (_id, m) => {
    expect(m.decalBuriedM2).toBe(0);
    expect(m.buriedDecals).toBe(0);
  });

  it.each(cases)('%s: 路面の段差・食い違いが無く、地形に裂け目が無い', (id, m) => {
    expect(m.roadStepM2).toBeLessThanOrEqual(PINCHED_CASES.has(id) ? 0.3 : 0);
    expect(m.roadSeamM2).toBe(0);
    expect(m.terrainCracksM2).toBeLessThanOrEqual(ONE_CELL_M2);
  });

  it.each(cases.filter(([id]) => !CLIFF_RAMP_CASES.has(id)))(
    '%s: 地形メッシュ高さが理想（双線形）に一致する（路面は横断面水平化のため谷側で上方にオフセットする）',
    (_id, m) => {
      expect(m.terrainOffSpecM2).toBeLessThanOrEqual(5);
    },
  );

  it.each(cases)('%s: 平面の車道欠けは平坦時と同じ', (id, m) => {
    expect(m.carriagewayHolesM2).toBeLessThanOrEqual(BEND_CASES.has(id) ? 40 : 1);
  });
});
