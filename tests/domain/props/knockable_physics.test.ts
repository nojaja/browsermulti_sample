import { describe, expect, it } from 'vitest';
import {
  createKnockableProp,
  FALLEN_TILT,
  type KnockableProp,
  type KnockerBody,
  knockKnockableProp,
  resetKnockableProp,
  stepKnockableProp,
  vehicleTouchesKnockable,
} from '../../../src/domain/props/knockableProps';

/**
 * 転がっている途中のカラーコーン
 * @param extra 上書きする状態
 * @returns 配置物
 */
function movingCone(extra: Partial<KnockableProp> = {}): KnockableProp {
  return { ...createKnockableProp(0, 'cone', 0, 0, 0), state: 'moving', dirty: false, ...extra };
}

/**
 * 原点から東へ走る車両
 * @param speed 速さ
 * @returns 車両
 */
function eastbound(speed: number): KnockerBody {
  return { x: 0, y: 0, angle: 0, length: 4.5, width: 1.8, vx: speed, vy: 0 };
}

describe('配置物の作成と復帰', () => {
  it('種類ごとの寸法・重さで、置いた場所に止まった状態で作る', () => {
    expect(createKnockableProp(7, 'barricade', 3, 4, 1.5, { width: 2 }, 5)).toEqual({
      index: 7,
      kind: 'barricade',
      length: 0.45,
      width: 2,
      height: 0.85,
      mass: 12,
      color: 5,
      homeX: 3,
      homeY: 4,
      homeHeading: 1.5,
      x: 3,
      y: 4,
      lift: 0,
      heading: 1.5,
      tilt: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      tiltRate: 0,
      state: 'home',
      restTimer: 0,
      cooldown: 0,
      dirty: true,
    });
    expect(createKnockableProp(0, 'standSign', 0, 0, 0)).toMatchObject({ width: 0.6, height: 0.9, mass: 6, color: 0 });
  });

  it('飛ばされた後に戻すと、作ったときの状態に完全に戻る', () => {
    const cone = createKnockableProp(1, 'cone', 3, 4, 0.5);
    knockKnockableProp(cone, eastbound(12), 0.2, 0.9);
    for (let i = 0; i < 5; i++) stepKnockableProp(cone, 0.05);
    Object.assign(cone, { restTimer: 3, dirty: false });
    resetKnockableProp(cone);
    expect(cone).toEqual(createKnockableProp(1, 'cone', 3, 4, 0.5));
  });
});

describe('車両との接触', () => {
  it('車体の前後・左右・角から、配置物の半径（長い辺の 45%）より近ければ触れる', () => {
    const car: KnockerBody = { ...eastbound(5), x: 10, y: 10, angle: Math.PI / 2 };
    const touches = [
      [10, 12.4],
      [10, 12.42],
      [11.05, 10],
      [11.07, 10],
      [11, 12.35],
      [11.02, 12.37],
      [10, 10],
    ].map(([x, y]) => vehicleTouchesKnockable(createKnockableProp(0, 'cone', x, y, 0), car));
    expect(touches).toEqual([true, false, true, false, true, false, true]);
    expect(vehicleTouchesKnockable(createKnockableProp(0, 'barricade', 10, 12.78, 0), car)).toBe(true);
    expect(vehicleTouchesKnockable(createKnockableProp(0, 'barricade', 10, 12.8, 0), car)).toBe(false);
  });

  it('斜めを向いた車は、その向きの先にある物だけに触れる', () => {
    const angle = 0.5;
    const car: KnockerBody = { ...eastbound(5), x: 10, y: 10, angle };
    const [ahead, mirrored] = [angle, -angle].map((a) =>
      createKnockableProp(0, 'cone', 10 + 2.4 * Math.cos(a), 10 + 2.4 * Math.sin(a), 0),
    );
    expect(vehicleTouchesKnockable(ahead, car)).toBe(true);
    expect(vehicleTouchesKnockable(mirrored, car)).toBe(false);
  });

  it('離れる向きは、車の位置から見た向きで決める', () => {
    const cone = createKnockableProp(0, 'cone', 13, 24, 0);
    knockKnockableProp(cone, { ...eastbound(10), x: 10, y: 20 }, 0.5, 0);
    expect(cone.vx).toBeCloseTo(11.5 + 1.5, 9);
    expect(cone.vy).toBeCloseTo(2, 9);
  });

  it('車の速度に、車から離れる向きと横向きの力を足して飛ばす', () => {
    const cone = createKnockableProp(0, 'cone', 3, 4, 0);
    Object.assign(cone, { restTimer: 2, dirty: false });
    // 車から見た向きは (0.6, 0.8)。押す強さ 1.45、離れる力 2.5、横の力 3
    expect(knockKnockableProp(cone, eastbound(10), 1, 1)).toBe(true);
    expect(cone.vx).toBeCloseTo(14.5 + 1.5 - 2.4, 9);
    expect(cone.vy).toBeCloseTo(2 + 1.8, 9);
    expect(cone.vz).toBeCloseTo((3.2 * 12) / 13.2, 9);
    expect(cone.spin).toBeCloseTo(7, 9);
    expect(cone.tiltRate).toBeCloseTo(8, 9);
    expect(cone).toMatchObject({ state: 'moving', restTimer: 0, cooldown: 0.35, dirty: true });
    const south = createKnockableProp(0, 'cone', 3, 4, 0);
    knockKnockableProp(south, { ...eastbound(0), vy: 10 }, 0, 0);
    expect(south.vx).toBeCloseTo(1.5 + 2.4, 9);
    expect(south.vy).toBeCloseTo(11.5 + 2 - 1.8, 9);
    expect(south.spin).toBeCloseTo(-7, 9);
  });

  it('打ち上げの速さには上限があり、重いほど低く、遅い車ではゆっくり倒れる', () => {
    const fast = createKnockableProp(0, 'cone', 3, 0, 0);
    knockKnockableProp(fast, eastbound(40), 0.5, 0.5);
    expect(fast.vz).toBeCloseTo((7 * 12) / 13.2, 9);
    const heavy = createKnockableProp(0, 'barricade', 3, 0, 0);
    knockKnockableProp(heavy, eastbound(40), 0.5, 0.5);
    expect(heavy.vz).toBeCloseTo((7 * 12) / 16.8, 9);
    const slow = createKnockableProp(0, 'cone', 3, 0, 0);
    expect(knockKnockableProp(slow, eastbound(1), 0.5, 0.5)).toBe(true);
    expect(slow.tiltRate).toBe(2.5);
    slow.cooldown = 0;
    knockKnockableProp(slow, eastbound(3), 0.5, 0.5);
    expect(slow.tiltRate).toBe(2.5);
  });
});

describe('飛んでいる間の動き', () => {
  it('速度・回転・倒れ方・重力を、経過時間だけ進める', () => {
    const cone = movingCone({ x: 1, y: 2, heading: 3, vx: 4, vy: -5, vz: 3, spin: 6, tiltRate: 2, lift: 1 });
    stepKnockableProp(cone, 0.1);
    expect(cone.x).toBeCloseTo(1.4, 9);
    expect(cone.y).toBeCloseTo(1.5, 9);
    expect(cone.heading).toBeCloseTo(3.6, 9);
    expect(cone.tilt).toBeCloseTo(0.2, 9);
    expect(cone.vz).toBeCloseTo(2.02, 9);
    expect(cone.lift).toBeCloseTo(1.202, 9);
    // 空中では遅くならない
    expect([cone.vx, cone.vy, cone.spin, cone.dirty]).toEqual([4, -5, 6, true]);
    stepKnockableProp(cone, 1);
    expect(cone.tilt).toBe(FALLEN_TILT);
  });

  it('地面に着くと摩擦で遅くなり、速く落ちたときだけ 3 割の速さで跳ね返る', () => {
    const cone = movingCone({ vx: 2, vy: 1, vz: -5, spin: 3, lift: 0.1 });
    stepKnockableProp(cone, 0.1);
    const friction = Math.exp(-0.35);
    expect(cone.lift).toBe(0);
    expect(cone.vz).toBeCloseTo(5.98 * 0.3, 9);
    expect(cone.vx).toBeCloseTo(2 * friction, 9);
    expect(cone.vy).toBeCloseTo(friction, 9);
    expect(cone.spin).toBeCloseTo(3 * friction, 9);
    const soft = movingCone({ vx: 2, vz: -0.5 });
    stepKnockableProp(soft, 0.1);
    expect([soft.vz, soft.state]).toEqual([0, 'moving']);
  });

  it('真下に速く落ちた物は、横に動いていなくても跳ね返り、まだ止まらない', () => {
    const cone = movingCone({ vz: -5, lift: 0.1 });
    stepKnockableProp(cone, 0.1);
    expect(cone.state).toBe('moving');
    expect(cone.vz).toBeCloseTo(5.98 * 0.3, 9);
  });

  it('地面で毎秒 15cm より遅くなると止まり、傾きが浅ければ立ち直る', () => {
    const upright = movingCone({ vx: 0.1, vy: 0.1, spin: 1, tilt: 0.5, restTimer: 9 });
    stepKnockableProp(upright, 0.01);
    expect(upright).toMatchObject({ vx: 0, vy: 0, spin: 0, tilt: 0, tiltRate: 0, state: 'resting', restTimer: 0 });
    const fallen = movingCone({ vx: 0.1, tilt: 0.6, tiltRate: 1 });
    stepKnockableProp(fallen, 0.01);
    expect(fallen).toMatchObject({ tilt: FALLEN_TILT, tiltRate: 0, state: 'resting' });
    const sliding = movingCone({ vx: 0.12, vy: 0.12 });
    stepKnockableProp(sliding, 0.01);
    expect(sliding.state).toBe('moving');
    const floating = movingCone({ lift: 1, vz: 0.098 });
    stepKnockableProp(floating, 0.01);
    expect(floating.state).toBe('moving');
  });

  it('止まっている物は動かさず、再び飛ばせるまでの時間だけを減らす', () => {
    const home = { ...createKnockableProp(0, 'cone', 0, 0, 0), vx: 5, cooldown: 0.3, dirty: false };
    stepKnockableProp(home, 0.1);
    expect(home.cooldown).toBeCloseTo(0.2, 9);
    expect(home).toMatchObject({ x: 0, restTimer: 0, dirty: false });
    stepKnockableProp(home, 1);
    expect(home.cooldown).toBe(0);
  });
});
