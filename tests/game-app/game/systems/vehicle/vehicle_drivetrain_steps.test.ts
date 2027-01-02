import { describe, expect, it } from 'vitest';
import { parseVehicleSpecs } from '../../../../../src/game-app/game/config/gameConfig';
import {
  type AutoTransmissionState,
  computeVehicleInertia,
  computeVehicleMaxRpm,
  type EngineGear,
  ENGINE_SOUND_PROFILES,
  stepAutoTransmission,
} from '../../../../../src/game-app/game/config/vehicleDrivetrainConfig';
import type { VehicleEngineSound, VehicleMission } from '../../../../../src/game-app/game/GameTypes';

const DT = 1 / 60;

/**
 * 最高速度 100m/s の車両の変速を 1 回進める
 * @param sound エンジン音の種類
 * @param speed 速度（最高速度に対する %）
 * @param patch 変速の状態の上書き
 * @param mission ミッション方式
 * @returns 変速の結果
 */
function step(
  sound: VehicleEngineSound,
  speed: number,
  patch: Partial<AutoTransmissionState> = {},
  mission?: VehicleMission,
) {
  return stepAutoTransmission({ gear: 1, shiftTimer: 0, shiftDown: false, ...patch }, speed, 100, sound, DT, mission);
}

describe('変速の段', () => {
  it.each([
    ['kei', 5],
    ['sedan', 5],
    ['bike', 6],
    ['ev', 1],
  ] as const)('%s は %s 段まで持ち、段が上がるほどギア比が下がる', (sound, top) => {
    const ratios = ENGINE_SOUND_PROFILES[sound].ratios.slice(1);
    expect(ratios).toHaveLength(top);
    expect([...ratios].sort((a, b) => b - a)).toEqual(ratios);
    expect(step(sound, 100, { gear: 6 as EngineGear }).gear).toBe(top);
  });

  it('回転が上がりきると次の段へ上げ、変速の時間を取る', () => {
    const { ratios, shiftSec } = ENGINE_SOUND_PROFILES.sedan;
    const limit = (0.91 / ratios[1]) * 100;
    expect(step('sedan', limit - 0.1)).toMatchObject({ gear: 1, shiftTimer: 0, shiftDown: false });
    expect(step('sedan', limit + 0.1)).toMatchObject({ gear: 2, shiftTimer: shiftSec, shiftDown: false });
  });

  it('下の段で回転に余裕ができると 1 段下げ、上げるときの 0.6 倍の時間を取る', () => {
    const { ratios, shiftSec } = ENGINE_SOUND_PROFILES.sedan;
    const limit = (0.76 / ratios[2]) * 100;
    expect(step('sedan', limit + 0.1, { gear: 3 })).toMatchObject({ gear: 3, shiftTimer: 0, shiftDown: false });
    const down = step('sedan', limit - 0.1, { gear: 3 });
    expect(down).toMatchObject({ gear: 2, shiftDown: true });
    expect(down.shiftTimer).toBeCloseTo(shiftSec * 0.6, 12);
    // 下げるときはトルクが抜けない
    expect(down.gearMult).toBe(1.35);
  });

  it('変速中は、回転が合わなくても残り時間が尽きるまで段を保つ', () => {
    const busy = step('sedan', 90, { gear: 2, shiftTimer: 0.1, shiftDown: true });
    expect(busy).toMatchObject({ gear: 2, shiftDown: true });
    expect(busy.shiftTimer).toBeCloseTo(0.1 - DT, 12);
    expect(step('sedan', 90, { gear: 2, shiftTimer: DT }).gear).toBe(3);
  });
});

describe('速度域ごとの加速の倍率', () => {
  it.each([
    [34.9, 1.35, 1.35],
    [35, 1.07, 1],
    [69.9, 1.07, 1],
    [70, 0.87, 0.82],
  ])('最高速度の %s%% では、多段なら %s 倍・固定段なら %s 倍', (speed, shifting, fixed) => {
    // 変速の途中（トルクの抜けが終わった後）にして、段の変化の影響を除く
    expect(step('sedan', speed, { gear: 3, shiftTimer: 0.05 }).gearMult).toBe(shifting);
    expect(step('ev', speed).gearMult).toBe(fixed);
  });

  it('CVT は、変速の途中だった車でも 1 段に固定し、変速の状態を消す', () => {
    const state = { gear: 3, shiftTimer: 0.1, shiftDown: true } as const;
    expect(step('sedan', 50, state, 'CVT')).toEqual({ gear: 1, shiftTimer: 0, shiftDown: false, gearMult: 1 });
  });
});

describe('慣性と最高回転数', () => {
  /**
   * 質量から求める慣性の期待値
   * @param kg 質量
   * @returns 慣性係数
   */
  const inertia = (kg: number): number => (kg / 1200) ** 0.18;

  it.each([
    ['重量があれば重量', { weightKg: 1800, massRatio: 5 }, 1800],
    ['重量が無ければ質量比 × 1200kg', { massRatio: 2 }, 2400],
    ['質量比が数でなければ 1200kg', { massRatio: Number.NaN }, 1200],
    ['人がまたがる乗り物は 75kg を足した値', { weightKg: 225, massRatio: 1, openRider: true }, 300],
  ])('慣性は、%s から求める', (_label, spec, kg) => {
    expect(computeVehicleInertia(spec)).toBeCloseTo(inertia(kg), 12);
  });

  it('加速の良い車ほど最高回転数が高く、軽自動車と電気自動車は変わらない', () => {
    const { sedan, kei, ev } = ENGINE_SOUND_PROFILES;
    expect(computeVehicleMaxRpm({ engineSound: 'sedan', accel: 38 }, sedan)).toBe(Math.round(6300 * 1.06));
    expect(computeVehicleMaxRpm({ engineSound: 'sedan', accel: 18 }, sedan)).toBe(Math.round(6300 * 0.94));
    expect(computeVehicleMaxRpm({ engineSound: 'kei', accel: 38 }, kei)).toBe(7200);
    expect(computeVehicleMaxRpm({ engineSound: 'ev', accel: 38 }, ev)).toBe(11500);
  });
});

describe('車両データの書式', () => {
  it.each(['#AbCdEf', '#abcdef'])('色 %s は大文字・小文字のどちらでも読む', (colorHex) => {
    expect(parseVehicleSpecs({ car: { colorHex } })).toMatchObject({ car: { colorHex: 0xabcdef } });
  });

  it.each(['#abcdef0', ' #abcdef', '#abcde', '#abcdeg'])('色 "%s" は断る', (colorHex) => {
    expect(() => parseVehicleSpecs({ car: { colorHex } })).toThrow('colorHex');
  });

  it.each(['top right 2 0.8 crew', 'right 2 0.8 crew x', 'right 2 0.8 0.9x 2 crew', 'right 2 0.8 0.9 2x crew'])(
    '扉 "%s" は断る',
    (door) => {
      expect(() => parseVehicleSpecs({ car: { colorHex: '#000000', doors: [door] } })).toThrow('doors の形式');
    },
  );

  it('扉の上端は 2 桁以上の数でも読む', () => {
    const specs = parseVehicleSpecs({ car: { colorHex: '#000000', doors: ['left -1.25 0.85 0.95 2.05 passenger'] } });
    expect(specs).toMatchObject({
      car: { doors: [{ side: -1, hingeX: -1.25, length: 0.85, bottom: 0.95, top: 2.05, use: 'passenger' }] },
    });
  });

  it('音量はちょうど 1 まで指定できる', () => {
    const music = { track: 'bgm/a', when: 'always', volume: 1, refDistance: 5, rolloff: 1, maxDistance: 20 };
    expect(parseVehicleSpecs({ car: { colorHex: '#000000', music } })).toMatchObject({ car: { music } });
    expect(() => parseVehicleSpecs({ car: { colorHex: '#000000', music: { ...music, volume: 1.01 } } })).toThrow(
      'volume は 0〜1',
    );
  });
});
