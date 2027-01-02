import { describe, expect, it } from 'vitest';
import { frontagePoint, sampleSidewalkFrontage } from '../../../src/domain/placement/sidewalkFrontage';
import { getProjectRoadSurfaces } from '../../../src/domain/road/walkSurface';
import { readTestMapProject } from '../../helpers/map/testMaps';

describe('歩道沿いの点（§9.1・§9.2）', () => {
  const project = readTestMapProject('shibuya');
  const samples = sampleSidewalkFrontage(project, 20, 8);

  it('地上の道路の左右に一定間隔で点を取り、歩道の中央は描画と同じ歩道の範囲に入る', () => {
    expect(samples.length).toBeGreaterThan(50);
    const ground = new Set(
      project.edges.filter((e) => e.kind === 'road' && e.elevationMode === 'ground').map((e) => e.id),
    );
    expect(samples.every((s) => ground.has(s.edgeId))).toBe(true);
    const surfaces = getProjectRoadSurfaces(project);
    const onSidewalk = samples.filter((s) => {
      const p = frontagePoint(s, s.sidewalkWidth / 2);
      return surfaces.isSidewalk(p.x, p.y);
    });
    // 曲線・交差点付近の重なりで外れる点が少しあってよい
    expect(onSidewalk.length / samples.length).toBeGreaterThan(0.85);
  });

  it('法線は中心線と直交し、左は進行方向の左、右は反対側を向く', () => {
    for (const s of samples.slice(0, 40)) {
      expect(Math.abs(s.nx * s.tx + s.ny * s.ty)).toBeLessThan(1e-9);
      const cross = s.tx * s.ny - s.ty * s.nx;
      expect(Math.sign(cross)).toBe(s.side === 'left' ? 1 : -1);
    }
  });

  it('道路に沿ったずれは中心線の向きに進む', () => {
    const s = samples[0];
    const a = frontagePoint(s, 1, 0);
    const b = frontagePoint(s, 1, 3);
    expect(b.x - a.x).toBeCloseTo(s.tx * 3);
    expect(b.y - a.y).toBeCloseTo(s.ty * 3);
  });
});
