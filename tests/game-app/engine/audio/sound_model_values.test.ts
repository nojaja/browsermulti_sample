import { describe, expect, it } from 'vitest';
import {
  computeBrakeSkidParams,
  computeEnginePitchAndCutoff,
  computeEngineTargetRpm,
  computeVehicleTireAudioScale,
  type EngineGear,
  type EngineUpdateExtras,
  isSampledEngineProfile,
  isSilentEngineProfile,
  isTrainEngineProfile,
} from '../../../../src/game-app/engine/audio/SoundModel';
import { computeVehicleMaxRpm, ENGINE_SOUND_PROFILES } from '../../../../src/game-app/game/config/vehicleDrivetrainConfig';
import { VEHICLES, type VehicleCategory } from '../../../../src/game-app/game/constants';

/** 種別の無い車両（sedan の音・既定の最高速 36m/s）の諸元 */
const SEDAN = ENGINE_SOUND_PROFILES.sedan;

/**
 * 小数 4 桁に丸める
 * @param values 項目ごとの値
 * @returns 丸めた値
 */
function round(values: Readonly<Record<string, number>>): Record<string, number> {
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, Math.round(v * 1e4) / 1e4]));
}

describe('音の種類の判定', () => {
  it('無音・電車・サンプリング音源は、どれか 1 つだけに当てはまる', () => {
    const table = (['silent', 'e231_500', 'sedan', 'ev'] as const).map((p) => [
      isSilentEngineProfile(p),
      isTrainEngineProfile(p),
      isSampledEngineProfile(p),
    ]);
    expect(table).toEqual([
      [true, false, false],
      [false, true, false],
      [false, false, true],
      [false, false, true],
    ]);
  });
});

describe('目標のエンジン回転数', () => {
  it('停車中はアイドルに、アクセルの分だけ最高回転数の 14% を足す', () => {
    expect(computeEngineTargetRpm(0, 1)).toBe(780);
    expect(computeEngineTargetRpm(0, 1, undefined, undefined, 0, 1)).toBeCloseTo(780 + 6300 * 0.14, 9);
    expect(computeEngineTargetRpm(-5, 1)).toBe(780);
  });

  it('速度の割合 × ギア比 × 最高回転数になり、滑りと滞空の分だけ上がる', () => {
    expect(computeEngineTargetRpm(9, 3)).toBeCloseTo(6300 * 0.25 * 1.6, 9);
    expect(computeEngineTargetRpm(9, 3, undefined, undefined, 0, 0.5, 0.4)).toBeCloseTo(
      6300 * (0.25 * 1.6 + 0.4 * 0.5 * 0.21),
      9,
    );
    expect(computeEngineTargetRpm(9, 3, undefined, undefined, 0.2)).toBeCloseTo(6300 * (0.4 + 0.2 * 0.65), 9);
    expect(computeEngineTargetRpm(5, 5, undefined, 20)).toBeCloseTo(6300 * 0.25 * 0.97, 9);
  });

  it('最高回転数で頭打ちになり、滞空中だけ 38% まで超える。最高速が 1m/s 未満でも割り切れる', () => {
    expect(computeEngineTargetRpm(36, 1)).toBe(6300);
    expect(computeEngineTargetRpm(36, 1, undefined, undefined, 0.5)).toBeCloseTo(6300 * 1.19, 9);
    expect(computeEngineTargetRpm(0.5, 5, undefined, 0)).toBeCloseTo(6300 * 0.5 * 0.97, 9);
    // 最高速の 1.15 倍より速くても、それ以上は上がらない（上限に当たらない最高段で比べる）
    expect(computeEngineTargetRpm(999, 5, undefined, undefined, 1)).toBeCloseTo(6300 * 1.38, 9);
  });

  it('段数は、そのエンジンにある段へ丸める', () => {
    expect(computeEngineTargetRpm(9, 6)).toBe(computeEngineTargetRpm(9, 5));
    expect(computeEngineTargetRpm(9, 0 as EngineGear)).toBe(computeEngineTargetRpm(9, 1));
  });

  it('電動は段によらず速度に比例し、最高回転数の 1.15 倍で頭打ちになる', () => {
    const { maxSpeed } = VEHICLES.ev_delivery_truck;
    expect(computeEngineTargetRpm(maxSpeed / 2, 1, 'ev_delivery_truck')).toBeCloseTo(11500 / 2, 6);
    expect(computeEngineTargetRpm(maxSpeed / 2, 1, 'ev_delivery_truck', undefined, 0.4)).toBeCloseTo(11500 * 0.64, 6);
    expect(computeEngineTargetRpm(maxSpeed, 1, 'ev_delivery_truck', undefined, 1)).toBeCloseTo(11500 * 1.15, 6);
  });

  it('車種の諸元（最高速・加速による最高回転数）を使い、無音の車両は 0', () => {
    const spec = VEHICLES.sports;
    const top = computeVehicleMaxRpm(spec, ENGINE_SOUND_PROFILES.supercar);
    expect(top).not.toBe(8800);
    expect(computeEngineTargetRpm(spec.maxSpeed / 4, 3, 'sports')).toBeCloseTo((top * 2.16) / 4, 6);
    expect(computeEngineTargetRpm(5, 1, 'kickboard')).toBe(0);
    expect(computeEngineTargetRpm(5, 1, 'train')).toBe(0);
  });
});

describe('エンジン音の高さ・こもり・再生速度', () => {
  it('回転数の割合から、発振の高さ・カットオフ・再生速度を決める', () => {
    const half = computeEnginePitchAndCutoff(0, 1, undefined, undefined, 0, SEDAN.maxRpm / 2);
    expect(half.pitchHz).toBeCloseTo((42 + 72.5) * (0.7 + 0.96 * 0.25), 9);
    expect(half.cutoffHz).toBeCloseTo((800 + 1300) * Math.sqrt(0.96), 9);
    expect(half.playbackRate).toBeCloseTo(3150 / 2200, 9);
  });

  it('アクセルはカットオフだけを、滞空は 3 つとも上げる', () => {
    const rpm = SEDAN.maxRpm / 2;
    const full = computeEnginePitchAndCutoff(0, 1, undefined, undefined, 0, rpm, 1);
    expect(full.pitchHz).toBeCloseTo(114.5 * 0.94, 9);
    expect(full.cutoffHz).toBeCloseTo(3200 * Math.sqrt(0.96), 9);
    const air = computeEnginePitchAndCutoff(0, 1, undefined, undefined, 0.5, rpm);
    expect(air.pitchHz).toBeCloseTo(114.5 * 0.94 * 1.11, 9);
    expect(air.cutoffHz).toBeCloseTo(2100 * Math.sqrt(0.96) * 1.125, 9);
    expect(air.playbackRate).toBeCloseTo((3150 / 2200) * 1.06, 9);
  });

  it('回転数の割合は 0〜1.4、再生速度は 0.28〜2.95 に収める', () => {
    const low = computeEnginePitchAndCutoff(0, 1, undefined, undefined, 0, -100);
    expect(round(low)).toEqual(round({ pitchHz: 42 * 0.94, cutoffHz: 800 * Math.sqrt(0.96), playbackRate: 0.28 }));
    const high = computeEnginePitchAndCutoff(0, 1, undefined, undefined, 0, 99999);
    expect(round(high)).toEqual(
      round({ pitchHz: (42 + 203) * 0.94, cutoffHz: (800 + 3640) * Math.sqrt(0.96), playbackRate: 2.95 }),
    );
  });

  it('回転数を渡さなければ、速度・段・最高速・滞空・アクセルから求める', () => {
    const rpm = computeEngineTargetRpm(7, 2, 'taxi', 30, 0.1, 0.6, 0);
    expect(computeEnginePitchAndCutoff(7, 2, 'taxi', 30, 0.1, undefined, 0.6)).toEqual(
      computeEnginePitchAndCutoff(0, 1, 'taxi', undefined, 0.1, rpm, 0.6),
    );
  });

  it('電動の高さ・カットオフ・再生速度と、その下限・上限', () => {
    /**
     * 電動の車の音
     * @param rpm 回転数 [rpm]
     * @param boost 滞空の負荷抜け
     * @returns 丸めた値
     */
    const ev = (rpm: number, boost = 0): Record<string, number> =>
      round(computeEnginePitchAndCutoff(0, 1, 'ev_delivery_truck', undefined, boost, rpm));
    expect(ev(5750)).toEqual(round({ pitchHz: 5750 / 12, cutoffHz: 600 + 1600, playbackRate: 5750 / 4800 }));
    expect(ev(5750, 0.5)).toEqual(round({ pitchHz: 5750 / 12, cutoffHz: 2200 * 1.1, playbackRate: 5750 / 4800 }));
    expect(ev(-10)).toEqual({ pitchHz: 30, cutoffHz: 600, playbackRate: 0.25 });
    expect(ev(99999).playbackRate).toBe(2.8);
  });

  it.each([
    ['短く軽い車', 'kei_truck', 1.27, (4.4 / 3.4) ** 0.19 * (1 / 0.8) ** 0.07],
    ['長く重い車', 'truck', 0.62, (4.4 / 5.6) ** 0.19 * (1 / 2.7) ** 0.07],
    ['下限で止まる車', 'bus', 0.62, 0.88],
  ] as const)('車体の大きさと重さはカットオフにだけ効く（%s）', (_label, category, tone, factor) => {
    const { cutoffHz } = computeEnginePitchAndCutoff(0, 1, category, undefined, 0, 0);
    expect(cutoffHz).toBeCloseTo(800 * Math.sqrt(tone * Math.max(0.88, factor)), 6);
  });
});

describe('タイヤ音の車種による違い', () => {
  it.each([
    ['taxi', 1 * (2 / 2.2) ** 0.14, 1.05, false],
    ['kei_truck', 1.19 * 0.8 ** -0.085 * (2 / 1.8) ** 0.14, 1, false],
    ['luxury_minivan', 0.84 * 1.6 ** -0.085 * (2 / 2.2) ** 0.14, 1.2, false],
    ['bus', 0.68 * 2.6 ** -0.085 * (2 / 3) ** 0.14, 1.45, false],
    ['proto_bike', 1.19 * 0.4 ** -0.085 * 2 ** 0.14, 0.66, false],
    ['tank', 0.42, 1.45, true],
  ] as const)('%s', (category, pitch, level, isTank) => {
    const scale = computeVehicleTireAudioScale(category);
    expect(scale.pitch).toBeCloseTo(pitch, 9);
    expect(scale.level).toBeCloseTo(level, 9);
    expect(scale.isTank).toBe(isTank);
  });

  it('種別が無ければ等倍、重さの決まっていない電車は重さ 1 とみなす', () => {
    expect(computeVehicleTireAudioScale()).toEqual({ pitch: 1, level: 1, isTank: false });
    expect(computeVehicleTireAudioScale('train').level).toBeCloseTo(1.05, 9);
  });
});

describe('ブレーキ・スキッド音', () => {
  /**
   * スリップ強度を、フィルタの Q 値から読む
   * @param speed 速さ [m/s]
   * @param extras 車両の状態
   * @param category 車種
   * @returns スリップ強度
   */
  const slipOf = (speed: number, extras: EngineUpdateExtras, category?: VehicleCategory): number =>
    (computeBrakeSkidParams(speed, extras, category).formantAQ - 5.5) / 4.5;

  it('与えたスリップ強度は 0〜1 に収めて使い、数でなければ操作から求める', () => {
    expect(slipOf(10, { skidIntensity: 0.3 })).toBeCloseTo(0.3, 9);
    expect(slipOf(10, { skidIntensity: 4 })).toBeCloseTo(1, 9);
    expect(slipOf(10, { skidIntensity: -4 })).toBeCloseTo(0, 9);
    expect(slipOf(10, { skidIntensity: Number.NaN, handbraking: true })).toBeCloseTo((1.1 - 0.21) * 0.92, 9);
  });

  it('サイドブレーキ・ドリフト・ブレーキの順に強く、サイドブレーキ中はほかを重ねない', () => {
    expect(slipOf(10, { handbraking: true })).toBeCloseTo(0.89 * 0.92, 9);
    expect(slipOf(10, { handbraking: true, drifting: true, braking: true })).toBeCloseTo(0.89 * 0.92, 9);
    expect(slipOf(10, { drifting: true })).toBeCloseTo(0.44 * 0.92, 9);
    expect(slipOf(10, { braking: true })).toBeCloseTo(0.21 * 0.92, 9);
    expect(slipOf(10, { drifting: true, braking: true })).toBeCloseTo(0.86 * 0.92, 9);
    expect(slipOf(10, {})).toBe(0);
  });

  it('横滑りは速さとの比（4m/s 未満は 4m/s とみなし、1.5 で頭打ち）で効き、車種のしきい値を引く', () => {
    expect(slipOf(10, { latSpeed: 5 })).toBeCloseTo((0.5 * 10 * 0.105 - 0.21) * 0.92, 9);
    expect(slipOf(2, { latSpeed: 5, braking: true })).toBeCloseTo((1.25 * 2 * 0.105 + 0.42 - 0.21) * 0.92, 9);
    expect(slipOf(5, { latSpeed: 99 })).toBeCloseTo((1.5 * 5 * 0.105 - 0.21) * 0.92, 9);
    expect(slipOf(10, { handbraking: true }, 'bus')).toBeCloseTo((1.1 - 0.7 * 0.42) * 0.92, 9);
  });

  it('音量は 5m/s までは速さに比例し、上限で止まる', () => {
    /**
     * サイドブレーキ中の、ノイズと甲高い音の音量
     * @param speed 速さ [m/s]
     * @param skid スリップ強度
     * @param category 車種
     * @returns 2 つの音量
     */
    const gains = (speed: number, skid: number, category?: VehicleCategory): number[] => {
      const p = computeBrakeSkidParams(speed, { skidIntensity: skid, handbraking: true }, category);
      return [p.targetGain, p.squealGain];
    };
    const curve = 0.5 ** 1.25;
    expect(gains(5, 0.5)[0]).toBeCloseTo(0.28, 9);
    expect(gains(5, 0.5)[1]).toBeCloseTo(0.07 + curve * 0.19, 9);
    expect(gains(2.5, 0.5)[0]).toBeCloseTo(0.14, 9);
    expect(gains(2.5, 0.5)[1]).toBeCloseTo((0.07 + curve * 0.19) / 2, 9);
    expect(gains(50, 0.5)).toEqual(gains(5, 0.5));
    expect(gains(-3, 0.5)).toEqual([0, 0]);
    expect(gains(5, 1, 'bus')).toEqual([0.45, 0.28]);
    expect(gains(5, 1, 'tank')[1]).toBeCloseTo(0.28 * 0.3, 9);
  });

  it.each([
    ['ドリフト中', 3, { drifting: true }, true],
    ['サイドブレーキ中', 3, { handbraking: true }, true],
    ['8m/s ちょうどのブレーキ', 8, { braking: true }, false],
    ['8m/s を超えるブレーキ', 8.1, { braking: true }, true],
    ['ブレーキなしで速いだけ', 30, {}, false],
    ['5.5m/s ちょうどの横滑り', 8, { latSpeed: 5.5 }, true],
    ['5.5m/s 未満の横滑り', 8, { latSpeed: 5.4 }, false],
  ] as const)('甲高い音を鳴らす条件: %s', (_label, speed, extras, squeals) => {
    expect(computeBrakeSkidParams(speed, extras).squealGain > 0).toBe(squeals);
  });

  it('フィルタの周波数・Q 値・ゆれは、タイヤの高さ・スリップ・速さで決まる', () => {
    const { pitch } = computeVehicleTireAudioScale('bus');
    const p = computeBrakeSkidParams(10, { skidIntensity: 0.5, latSpeed: 2 }, 'bus');
    const shift = 0.74 + 0.12 + 0.03;
    expect(p.squealHz).toBeCloseTo(1010 * pitch * shift, 6);
    expect(p.formantBHz).toBeCloseTo(1140 * pitch * shift, 6);
    expect(p.filterHz).toBeCloseTo(470 * pitch + 45 + 20, 6);
    expect([p.formantAQ, p.formantBQ]).toEqual([7.75, 9]);
    expect(p.lfoHz).toBeCloseTo(18.1, 9);
    expect(computeBrakeSkidParams(60, {}).filterHz).toBeCloseTo(650, 9);
    const still = computeBrakeSkidParams(-10, { skidIntensity: 0 });
    expect(round({ hz: still.squealHz, filter: still.filterHz, lfo: still.lfoHz })).toEqual({
      hz: 747.4,
      filter: 470,
      lfo: 15,
    });
  });
});
