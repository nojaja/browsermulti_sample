import { describe, expect, it } from 'vitest';
import { buildRoadNetworkGeometry } from '../../src/domain/road/roadNetwork';
import { CHUNK_METERS } from '../../src/domain/schema/mapSchema';
import { buildRoadPatternProject, pickCase, ROAD_PATTERN_CASES } from './roadPatternFixture';
import { idealEdgesWithBends } from './roadPatternIdeal';
import { measureRoadPattern } from './roadPatternMetrics';

/**
 * road_geometry_and_junction_spec.md §8 パターン計測の回帰テスト
 * 浅角度で L 字に曲げた枝（X03, X09）は、曲げ後の中心線を理想形状として計測する。
 */
/** 屈曲（折れ点・度数2ノード）では外角を大きく丸めるため、角が尖った理想形状との差を許容する */
const BEND = new Set(['C04_polyline_corner', 'C05_degree2_corner_90', 'C09_waypoint_bend']);
/** 曲率半径が帯幅未満（SHARP_CURVE 警告）のヘアピンは、内側歩道が反対側の車道へ重なる分を許容する */
const SHARP = new Set(['C03_hairpin_spline']);

/**
 * 「歩道が車道上」の許容面積（屈曲 40m²、ヘアピン 5m²、その他 1m²）
 * @param id ケース ID
 * @returns 許容面積（m²）
 */
function sidewalkOnRoadLimit(id: string): number {
  if (BEND.has(id)) return 40;
  return SHARP.has(id) ? 5 : 1;
}

const project = buildRoadPatternProject();
const results = ROAD_PATTERN_CASES.map((c) => {
  const { nodes, edges } = pickCase(project, c.id);
  const mesh = buildRoadNetworkGeometry(nodes, edges);
  const bounds = {
    x0: c.cx * CHUNK_METERS,
    y0: c.cy * CHUNK_METERS,
    x1: (c.cx + 1) * CHUNK_METERS,
    y1: (c.cy + 1) * CHUNK_METERS,
  };
  const ideal = idealEdgesWithBends(nodes, edges);
  return { id: c.id, bent: ideal.bentEdgeIds, ...measureRoadPattern(mesh, nodes, ideal.edges, bounds).metrics };
});
const cases = results.map((r) => [r.id, r] as const);

describe('曲線道路・交差点パターンの破綻指標', () => {
  it.each(cases)('%s: 横断歩道・停止線の誤配置がない', (_id, m) => {
    expect(m.misplacedDecals).toBe(0);
  });

  it.each(cases)('%s: 歩道が車道上に載らず、交差点内に区画線がない', (id, m) => {
    const limit = sidewalkOnRoadLimit(id);
    expect(m.sidewalkOnCarriagewayM2).toBeLessThanOrEqual(limit);
    expect(m.markingsInJunctionM2).toBeLessThanOrEqual(0.5);
  });

  it.each(cases)('%s: 車道の欠け・多重描画・歩道の欠けがない', (id, m) => {
    const limit = BEND.has(id) ? 40 : 5;
    expect(m.carriagewayHolesM2).toBeLessThanOrEqual(limit);
    expect(m.sidewalkHolesM2).toBeLessThanOrEqual(limit);
    expect(m.roadOverdrawM2).toBeLessThanOrEqual(5);
  });

  it('浅角度ケースは L 字に曲げている', () => {
    expect(results.find((r) => r.id === 'X03_acute_y')?.bent).toHaveLength(1);
    expect(results.find((r) => r.id === 'X09_shallow_narrow')?.bent).toHaveLength(1);
    expect(results.find((r) => r.id === 'X06_skew_60')?.bent).toHaveLength(0);
  });
});
