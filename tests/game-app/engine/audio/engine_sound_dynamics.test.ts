import { beforeEach, describe, expect, it } from 'vitest';
import { EngineSoundDynamics } from '../../../../src/game-app/engine/audio/EngineSoundDynamics';
import { computeEngineTargetRpm, type SampledEngineProfile } from '../../../../src/game-app/engine/audio/SoundModel';
import { VEHICLES, type VehicleCategory } from '../../../../src/game-app/game/constants';

const DT = 0.05;
/** DT 秒でアクセル開度が目標へ近づく割合 */
const THROTTLE_STEP = 1 - Math.exp(-DT * 19);

/**
 * 回転数が目標へ近づいた値
 * @param from 直前の回転数
 * @param to 目標の回転数
 * @param rate 追従の速さ
 * @returns DT 秒後の回転数
 */
const approach = (from: number, to: number, rate: number): number => from + (to - from) * (1 - Math.exp(-DT * rate));

describe('エンジンの回転・音量の計算', () => {
  let dynamics: EngineSoundDynamics;

  beforeEach(() => {
    dynamics = new EngineSoundDynamics();
  });

  it('発進の吹かしは、回転と音量の両方をタイマーの正弦波で持ち上げる', () => {
    const extras = { throttleActive: true, skidIntensity: 0.8 };
    const s = dynamics.step(5, 1, DT, 'sports', 'sports', extras);
    const boost = Math.sin(((0.26 - DT) / 0.26) * Math.PI) * 0.16;
    expect(s.throttle).toBeCloseTo(THROTTLE_STEP, 9);
    expect(s.airborneBoost).toBe(0);
    expect(s.rpm).toBeCloseTo(
      computeEngineTargetRpm(5, 1, 'sports', undefined, 0, Math.min(1, THROTTLE_STEP + boost), 0.8),
      6,
    );
    expect(s.gainScale).toBeCloseTo((0.48 + 0.52 * THROTTLE_STEP) * (1 + boost * 0.18), 9);
  });

  it.each([
    [true, 1, 1],
    [false, 0.85, 0.92],
  ])('滞空中（アクセル %s）は空ぶかしへ素早く上がり、着地すると緩やかに戻る', (throttleActive, airRev, airThrottle) => {
    const air = dynamics.step(10, 2, DT, 'sedan', 'taxi', { airborne: true, throttleActive });
    const offset = airRev * 14 * DT;
    const throttle = airThrottle * THROTTLE_STEP;
    expect(air.airborneBoost).toBeCloseTo(offset, 9);
    expect(air.throttle).toBeCloseTo(throttle, 9);
    expect(air.gainScale).toBeCloseTo((0.48 + 0.52 * throttle) * (1 + offset * 0.45), 9);

    const air2 = dynamics.step(10, 2, DT, 'sedan', 'taxi', { airborne: true, throttleActive });
    const offset2 = offset + (airRev - offset) * 14 * DT;
    expect(air2.airborneBoost).toBeCloseTo(offset2, 9);
    // 滞空中は回転数も変速中と同じ速さで追いつく
    const target = computeEngineTargetRpm(10, 2, 'taxi', undefined, offset2, air2.throttle, 0);
    expect(air2.rpm).toBeCloseTo(approach(air.rpm, target, 20), 6);

    const land = dynamics.step(10, 2, DT, 'sedan', 'taxi', { throttleActive });
    const landOffset = offset2 * (1 - 4.5 * DT);
    expect(land.airborneBoost).toBe(0);
    expect(land.gainScale).toBeCloseTo((0.48 + 0.52 * land.throttle) * (1 + landOffset * 0.18), 9);
  });

  it('変速中は、次の段の回転数へ素早く移る', () => {
    const before = dynamics.step(15, 2, DT, 'sedan', 'taxi', { throttleActive: true });
    const after = dynamics.step(15, 3, DT, 'sedan', 'taxi', {
      throttleActive: true,
      shiftTimer: 0.1,
    });
    const target = computeEngineTargetRpm(15, 3, 'taxi', undefined, 0, after.throttle, 0);
    expect(after.rpm).toBeCloseTo(approach(before.rpm, target, 20), 6);
    expect(after.throttle).toBeCloseTo(before.throttle + (0.035 - before.throttle) * THROTTLE_STEP, 9);
  });

  it('電気自動車は速度に比例して音量が上がる', () => {
    const s = dynamics.step(1, 1, DT, 'ev', 'ev_delivery_truck', { throttleActive: true });
    expect(s.gainScale).toBeCloseTo(0.4 * (0.35 + 0.65 * THROTTLE_STEP), 9);
  });

  it.each([
    ['重い車ほど回転の上がり方が鈍い', 'truck', undefined],
    ['知らない車種は質量 1 とみなす', 'unknown_car', 1],
    ['車種の指定が無ければ質量 1 とみなす', undefined, 1],
  ])('%s', (_label, category, expected) => {
    const cat = category as VehicleCategory | undefined;
    const mass = expected ?? VEHICLES.truck.massRatio;
    const from = dynamics.step(0, 1, DT, 'sedan', cat);
    const to = dynamics.step(15, 1, DT, 'sedan', cat);
    const target = computeEngineTargetRpm(15, 1, cat);
    expect(target).toBeGreaterThan(from.rpm);
    expect(to.rpm).toBeCloseTo(approach(from.rpm, target, 11 / mass ** 0.27), 6);
  });

  it.each([0, -2, Number.POSITIVE_INFINITY, Number.NaN])('質量の設定が %s でも質量 1 として動く', (massRatio) => {
    const original = VEHICLES.taxi.massRatio;
    Object.assign(VEHICLES.taxi, { massRatio });
    try {
      const from = dynamics.step(0, 1, DT, 'sedan', 'taxi');
      const to = dynamics.step(15, 1, DT, 'sedan', 'taxi');
      expect(to.rpm).toBeCloseTo(approach(from.rpm, computeEngineTargetRpm(15, 1, 'taxi'), 11), 6);
    } finally {
      Object.assign(VEHICLES.taxi, { massRatio: original });
    }
  });

  it.each<[SampledEngineProfile, boolean]>([
    ['sports', true],
    ['supercar', true],
    ['bike', true],
    ['sedan', false],
    ['truck', false],
  ])('%s は発進の吹かしの対象: %s', (profile, expected) => {
    const result = dynamics.step(0, 1, DT, profile, undefined, { throttleActive: true });
    const baseGain = 0.48 + 0.52 * THROTTLE_STEP;
    expect(result.gainScale > baseGain).toBe(expected);
  });
});

it('停止時は回転、アクセル、発進と滞空の履歴を消し、再始動時に初回と同じ応答を返す', () => {
  const dynamics = new EngineSoundDynamics();
  const launch = { throttleActive: true };
  const initial = dynamics.step(3, 1, 0.05, 'sports', 'sports', launch);
  dynamics.step(18, 2, 0.05, 'sports', 'sports', { ...launch, airborne: true });
  dynamics.reset();
  expect(dynamics.step(3, 1, 0.05, 'sports', 'sports', launch)).toEqual(initial);
});
