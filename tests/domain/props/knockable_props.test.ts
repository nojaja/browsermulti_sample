import { describe, expect, it } from 'vitest';
import {
  createKnockableProp,
  FALLEN_TILT,
  KNOCK_MIN_SPEED,
  type KnockerBody,
  knockKnockableProp,
  pushConstructionKnockables,
  resetKnockableProp,
  stepKnockableProp,
  vehicleTouchesKnockable,
} from '../../../src/domain/props/knockableProps';

/**
 * 東向きに走る車両
 * @param x X
 * @param speed 速さ [m/s]
 * @returns 車両
 */
function car(x: number, speed: number): KnockerBody {
  return { x, y: 0, angle: 0, length: 4.5, width: 1.8, vx: speed, vy: 0 };
}

/**
 * 止まるまで進める
 * @param p 配置物
 * @returns 掛かった秒数
 */
function settle(p: ReturnType<typeof createKnockableProp>): number {
  let t = 0;
  while (p.state === 'moving' && t < 20) {
    stepKnockableProp(p, 1 / 60);
    t += 1 / 60;
  }
  return t;
}

describe('吹き飛ばせる配置物（Phase 7 フィードバック）', () => {
  it('車両が触れると、遅すぎなければ車両の向きへ飛び、倒れて止まる', () => {
    const cone = createKnockableProp(0, 'cone', 2.4, 0, 0);
    expect(vehicleTouchesKnockable(cone, car(0, 12))).toBe(true);
    expect(vehicleTouchesKnockable(cone, car(-5, 12))).toBe(false);
    expect(knockKnockableProp(cone, car(0, KNOCK_MIN_SPEED * 0.5), 0.5, 0.5)).toBe(false);
    expect(knockKnockableProp(cone, car(0, 12), 0.5, 0.5)).toBe(true);
    expect(cone.state).toBe('moving');
    expect(cone.vz).toBeGreaterThan(0);
    // 続けてぶつかっても二重に飛ばさない
    expect(knockKnockableProp(cone, car(0, 12), 0.5, 0.5)).toBe(false);
    let maxLift = 0;
    for (let i = 0; i < 20; i++) {
      stepKnockableProp(cone, 1 / 60);
      maxLift = Math.max(maxLift, cone.lift);
    }
    expect(maxLift).toBeGreaterThan(0.1);
    expect(settle(cone)).toBeLessThan(20);
    expect(cone.state).toBe('resting');
    expect(cone.x).toBeGreaterThan(5);
    expect(cone.lift).toBe(0);
    expect(cone.tilt).toBe(FALLEN_TILT);
  });

  it('止まっている間は時間を数え、元へ戻すと最初の場所・向きで立つ', () => {
    const sign = createKnockableProp(0, 'standSign', 0, 0, 1);
    knockKnockableProp(sign, car(-2.5, 10), 0.3, 0.8);
    settle(sign);
    stepKnockableProp(sign, 2);
    expect(sign.restTimer).toBeCloseTo(2);
    resetKnockableProp(sign);
    expect(sign).toMatchObject({ x: 0, y: 0, heading: 1, tilt: 0, lift: 0, state: 'home' });
  });

  it('工事現場の小物から作るとき、コーン・バリケードの大きさを引き継ぎ、番号は並び順', () => {
    const out = [createKnockableProp(0, 'standSign', 0, 0, 0)];
    pushConstructionKnockables(
      [
        { kind: 'cone', x: 1, y: 0, heading: 0, length: 0.4, width: 0.4 },
        { kind: 'barricade', x: 2, y: 0, heading: 0, length: 0.5, width: 2.3 },
      ],
      out,
    );
    expect(out.map((p) => p.kind)).toEqual(['standSign', 'cone', 'barricade']);
    expect(out.map((p) => p.index)).toEqual([0, 1, 2]);
    expect(out[2]).toMatchObject({ width: 2.3, length: 0.5 });
  });
});
