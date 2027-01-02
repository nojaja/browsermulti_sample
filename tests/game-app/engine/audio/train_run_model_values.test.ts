import { describe, expect, it } from 'vitest';
import { RailJointCounter, rightWheelOffsets } from '../../../../src/game-app/engine/audio/RailJointModel';
import {
  computeE231Vvvf,
  computeTractionLevels,
  computeTrainRunGain,
  computeTrainRunLevels,
  resolveRoadVehicleTrainDrive,
  TractionSoundTracker,
  type TrainDrive,
} from '../../../../src/game-app/engine/audio/TrainRunModel';

/**
 * 数値の誤差を許す期待値を作る
 * @param value 期待する値
 * @returns 比較用の値
 */
const near = (value: number): number => expect.closeTo(value, 6) as unknown as number;

describe('インバーターの動作状態の値', () => {
  it.each<[TrainDrive, number, { fcHz: number; syncPulse: number; gain: number; feHz: number; modIndex: number }]>([
    // 発車直後: 非同期で、搬送波の音程が上がっていく
    ['power', 0, { fcHz: 322.686187, syncPulse: 0, gain: 0.21, feHz: 3, modIndex: 0.107419355 }],
    ['power', 8, { fcHz: 932.266804, syncPulse: 0, gain: 0.21, feHz: 14.632, modIndex: 0.29128 }],
    ['power', 15, { fcHz: 1012.258, syncPulse: 0, gain: 0.21, feHz: 24.81, modIndex: 0.452158065 }],
    // 同期 3 パルスは交流の 5 倍、1 パルスは交流と同じ周波数
    ['power', 30, { fcHz: 233.1, syncPulse: 3, gain: 0.2325, feHz: 46.62, modIndex: 0.796896774 }],
    ['power', 60, { fcHz: 90.24, syncPulse: 1, gain: 0.165, feHz: 90.24, modIndex: 1.12 }],
    // 85km/h を超えると音を弱め、45% で止める
    ['power', 105, { fcHz: 155.67, syncPulse: 1, gain: 0.12375, feHz: 155.67, modIndex: 1.12 }],
    ['power', 200, { fcHz: 293.8, syncPulse: 1, gain: 0.07425, feHz: 293.8, modIndex: 1.12 }],
    // 回生ブレーキ: すべりが逆向きで、力が弱い分だけ静か
    ['brake', 0.5, { fcHz: 169, syncPulse: 0, gain: 0.18921, feHz: 0.8, modIndex: 0.072645161 }],
    ['brake', 12, { fcHz: 776.796128, syncPulse: 0, gain: 0.18921, feHz: 15.236, modIndex: 0.300827097 }],
    ['brake', 20, { fcHz: 1015.9624, syncPulse: 0, gain: 0.18921, feHz: 26.868, modIndex: 0.484687742 }],
  ])('%s・%f km/h', (drive, kmh, want) => {
    const got = computeE231Vvvf(kmh, drive);
    expect(got).toEqual({
      active: true,
      dipolar: want.modIndex < 0.28,
      randomRangeHz: want.syncPulse === 0 ? 14 : 0,
      syncPulse: want.syncPulse,
      fcHz: near(want.fcHz),
      gain: near(want.gain),
      feHz: near(want.feHz),
      modIndex: near(want.modIndex),
    });
  });
});

describe('歯車とモーターの音の値', () => {
  it.each<[TrainDrive, number, number, number, number, number]>([
    ['power', 4, 67.6, 214, 0.0079675, 1822],
    ['power', 50, 362, 835, 0.04359375, 2650],
    ['coast', 50, 362, 835, 0.01959375, 2650],
    ['coast', 1.5, 51.6, 180.25, 0, 1777],
    ['brake', 120, 810, 1780, 0.0588675, 3910],
  ])('%s・%f km/h', (drive, kmh, hz, filterHz, gain, motorCutoffHz) => {
    expect(computeTractionLevels({ kmh, drive })).toEqual({
      gear: { hz: near(hz), filterHz: near(filterHz), gain: near(gain) },
      motorCutoffHz: near(motorCutoffHz),
    });
  });
});

describe('走行中に鳴り続ける音の値', () => {
  it('地上の惰行と高架橋の惰行', () => {
    const shared = {
      rumble: { hz: near(160), gain: near(0.232) },
      wind: { hz: near(1195), gain: near(0.0212148115) },
      brakeNoise: { hz: near(1700), gain: 0 },
      squeal: { hz: expect.closeTo(3571.26653, 4), gain: near(0) },
    };
    const deck = { lowHz: near(95), midHz: near(202.5), deckHz: near(810) };
    expect(computeTrainRunLevels(50, 'coast', false, 1)).toMatchObject({
      ...shared,
      roar: { hz: near(515), q: 0.85, gain: near(0.165830085) },
      viaduct: { ...deck, gain: 0 },
    });
    expect(computeTrainRunLevels(50, 'coast', true, 1)).toMatchObject({
      ...shared,
      roar: { hz: near(620), q: 1.35, gain: near(0.218895712) },
      viaduct: { ...deck, gain: near(0.199722505) },
    });
  });

  it('低速では弱まり、100km/h から先は大きくならない', () => {
    const slow = computeTrainRunLevels(4, 'coast', true, 1);
    expect([slow.rumble.gain, slow.viaduct.gain, slow.wind.gain]).toEqual([near(0.030976), near(0.0116687275), 0]);
    const fast = computeTrainRunLevels(120, 'coast', true, 1);
    expect([fast.rumble.gain, fast.roar.gain, fast.viaduct.gain]).toEqual([near(0.4), near(0.48576), near(0.36)]);
    expect(fast.wind.gain).toBeCloseTo(0.234557677, 6);
  });

  it.each([
    [11, 1, 1076, 0.175, 2826.72107, 0.0206265508],
    [20, 0.3, 1220, 0.121527778, 3019.21688, 0.00602748294],
    [2, 2, 932, 0.07, 2651.73369, 0.0076653885],
    // 28km/h 以上は回生ブレーキが主で、摩擦音は弱く、鳴かない
    [40, 1, 1540, 0.0385, 3380.35744, 0],
  ])('%f km/h でのブレーキ音（時刻 %f 秒）', (kmh, sec, noiseHz, noiseGain, squealHz, squealGain) => {
    const { brakeNoise, squeal } = computeTrainRunLevels(kmh, 'brake', false, sec);
    expect(brakeNoise).toEqual({ hz: near(noiseHz), gain: near(noiseGain) });
    expect(squeal).toEqual({ hz: expect.closeTo(squealHz, 4), gain: near(squealGain) });
  });

  it('音量は 0m で最大の 0.5、30m では 3 分の 2 の 2 乗になる', () => {
    expect([0, -5, 30].map(computeTrainRunGain)).toEqual([0.5, 0.5, near(0.5 * (2 / 3) ** 2)]);
  });

  it.each([
    [{ speed: 0, throttleActive: false, braking: false, handbraking: false }, 'stopped'],
    [{ speed: 0, throttleActive: true, braking: false, handbraking: false }, 'power'],
    [{ speed: 8, throttleActive: true, braking: false, handbraking: false }, 'power'],
    [{ speed: 8, throttleActive: false, braking: false, handbraking: false }, 'coast'],
    [{ speed: 8, throttleActive: false, braking: true, handbraking: false }, 'brake'],
    [{ speed: 8, throttleActive: true, braking: false, handbraking: true }, 'brake'],
    [{ speed: 0.1, throttleActive: false, braking: true, handbraking: false }, 'stopped'],
    [{ speed: 6, throttleActive: false, braking: false, handbraking: false, assumePowerWhenMoving: true }, 'power'],
  ] as const)('道路車両の状態 %o は運転状態 %s になる', (source, want) => {
    expect(resolveRoadVehicleTrainDrive(source)).toBe(want);
  });
});

describe('継ぎ目の音の値', () => {
  it.each([
    [36, 10, 0.7815],
    // 低速でも実際の速度を使い、速いときは強さを 1.15 で止める
    [3.6, 1, 0.51015],
    [200, 200 / 3.6, 1.15],
  ])('%f km/h', (kmh, speed, intensity) => {
    const axles = [
      [0, 1, 1.03],
      [2.1, 0.95, 0.95],
      [13.8, 0.9, 0.99],
      [15.9, 0.84, 0.91],
    ];
    const counter = new RailJointCounter(rightWheelOffsets('train_middle'));
    counter.advance(kmh, 24 / speed);
    expect(counter.advance(kmh, 17 / speed)).toEqual(
      axles.map(([at, level, pitch], i) => ({
        offset: at,
        jointMeters: 25,
        delaySec: near((1 + at) / speed),
        intensity: near(intensity * level),
        pitch,
        bogieStart: i % 2 === 0,
      })),
    );
  });
});

describe('実際の電車の加速の値', () => {
  it.each([
    [0, 1.485],
    [2, 3.353828],
    [39, 3.306172],
    [40, 3.3042],
    [80, 2.0131913],
    // 高速では 28% で下げ止まる
    [150, 0.4195],
  ])('%f km/h からの 1 秒で %f km/h 上がる', (kmh, gain) => {
    const tracker = new TractionSoundTracker();
    tracker.advance({ id: 'a', speed: kmh / 3.6, drive: 'coast', dtSec: 0 });
    const next = tracker.advance({ id: 'a', speed: 90, drive: 'power', dtSec: 1 });
    expect(next).toEqual({ kmh: near(kmh + gain), drive: 'power' });
  });
});
