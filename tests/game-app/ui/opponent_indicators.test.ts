import { describe, expect, it } from 'vitest';
import { computeRadarIndicators } from '../../../src/game-app/ui/RadarIndicator';

describe('対戦相手方向矢印 (multiplayer_spec.md 3章・6.2節)', () => {
  it('自機から他プレイヤーへの方向角と距離を算出し、透明化中の相手は除外する', () => {
    const indicators = computeRadarIndicators({ id: 'p1', x: 100, y: 100 }, [
      { id: 'p2', x: 120, y: 100, alive: true, invisTimer: 0, colorIndex: 1, isTagTarget: false },
      { id: 'p3', x: 100, y: 130, alive: true, invisTimer: 10, colorIndex: 2, isTagTarget: true },
      { id: 'p4', x: 80, y: 100, alive: false, invisTimer: 0, colorIndex: 3, isTagTarget: false },
    ]);

    expect(indicators).toHaveLength(1);
    expect(indicators[0].id).toBe('p2');
    expect(indicators[0].angleRad).toBeCloseTo(0, 3);
    expect(indicators[0].distanceMeters).toBeCloseTo(20, 3);
  });
});
