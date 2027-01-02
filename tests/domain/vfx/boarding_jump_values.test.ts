import { describe, expect, it } from 'vitest';
import {
  JUMP_AIR_SEC,
  JUMP_GRAVITY,
  JUMP_SPEED,
  jumpDistance,
  jumpRise,
  planPathJump,
} from '../../../src/domain/vfx/boardingJump';

/** 最高点の高さ [m] */
const APEX = JUMP_SPEED ** 2 / (2 * JUMP_GRAVITY);

describe('車体を飛び越えるジャンプの計画', () => {
  it('ジャンプの最高点に届く高さは越えられない', () => {
    expect(planPathJump(10, 4, 4, APEX + 1e-9)).toBeNull();
    expect(planPathJump(10, 4, 4.01, APEX - 0.01)).not.toBeNull();
  });

  it('越える高さに達する時刻と、下回る時刻の間に横切る', () => {
    const jump = planPathJump(10, 4, 6, 1)!;
    expect(jumpRise(jump.clearSec)).toBeCloseTo(1, 9);
    expect(jumpRise(JUMP_AIR_SEC - jump.clearSec)).toBeCloseTo(1, 9);
    expect(jump).toMatchObject({ from: 3.6, to: 6.4, crossFrom: 4, crossTo: 6 });
    // 横切れるのは、越える高さにいる間 × 秒速 7m まで
    const widest = (JUMP_AIR_SEC - 2 * jump.clearSec) * 7;
    expect(planPathJump(10, 4, 4 + widest - 1e-6, 1)).not.toBeNull();
    expect(planPathJump(10, 4, 4 + widest + 1e-6, 1)).toBeNull();
  });

  it('経路の端からはみ出さず、負の高さは 0 として扱う', () => {
    expect(planPathJump(5, 0.1, 4.8, -3)).toMatchObject({ from: 0, to: 5, clearSec: 0 });
  });
});

describe('ジャンプ中の位置', () => {
  const jump = planPathJump(10, 4, 6, 1)!;
  const leaveSec = JUMP_AIR_SEC - jump.clearSec;

  it('踏み切り・横切り・着地の 3 区間を、それぞれ一定の速さで進む', () => {
    for (const [sec, dist] of [
      [0, 3.6],
      [jump.clearSec / 4, 3.7],
      [jump.clearSec, 4],
      [jump.clearSec + (leaveSec - jump.clearSec) / 4, 4.5],
      [leaveSec, 6],
      [leaveSec + jump.clearSec / 4, 6.1],
      [JUMP_AIR_SEC, 6.4],
      [JUMP_AIR_SEC + 1, 6.4],
    ]) {
      expect(jumpDistance(jump, sec)).toBeCloseTo(dist, 9);
    }
  });

  it('着地した後と踏み切る前の高さは 0', () => {
    expect([-0.1, 0, JUMP_AIR_SEC, JUMP_AIR_SEC + 0.1].map(jumpRise)).toEqual([0, 0, 0, 0]);
    expect(jumpRise(JUMP_AIR_SEC / 4)).toBeCloseTo(APEX * 0.75, 9);
  });
});
