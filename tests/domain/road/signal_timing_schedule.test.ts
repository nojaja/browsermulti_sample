import { describe, expect, it } from 'vitest';
import {
  type PedestrianLamp,
  pedestrianLampAt,
  signalPhaseSec,
  type SignalTiming,
  type VehicleLamp,
  vehicleLampAt,
} from '../../../src/domain/road/signalTiming';

/** 灯火が変わる時刻 [s] と、変わった後の灯火 */
type Schedule<T> = Array<[number, T]>;

/** 東西・南北の向き [rad] */
const [EW, NS] = [0, Math.PI / 2];

/**
 * 1 周期の灯火が、表のとおりに変わることを確かめる
 * @param lampAt 時刻から灯火を返す関数
 * @param schedule 灯火が変わる時刻と灯火（0 秒から順に）
 * @param cycleSec 周期
 */
function expectSchedule<T>(lampAt: (sec: number) => T, schedule: Schedule<T>, cycleSec: number): void {
  schedule.forEach(([from, lamp], i) => {
    const to = schedule[i + 1]?.[0] ?? cycleSec;
    expect([from + 1e-6, (from + to) / 2, to - 1e-6].map(lampAt)).toEqual([lamp, lamp, lamp]);
  });
}

/**
 * 車両用の灯火の時間割を確かめる
 * @param signal 信号
 * @param heading 車両の向き
 * @param schedule 時間割
 */
function expectVehicle(signal: SignalTiming, heading: number, schedule: Schedule<VehicleLamp>): void {
  expectSchedule((sec) => vehicleLampAt(signal, sec, heading), schedule, signal.cycleSec);
}

/**
 * 歩行者用の灯火の時間割を確かめる
 * @param signal 信号
 * @param roadHeading 横切る車道の向き
 * @param schedule 時間割
 */
function expectPedestrian(signal: SignalTiming, roadHeading: number, schedule: Schedule<PedestrianLamp>): void {
  expectSchedule((sec) => pedestrianLampAt(signal, sec, roadHeading), schedule, signal.cycleSec);
}

describe('信号の時間割', () => {
  it.each([62, 124])(
    '通常の交差点（周期 %d 秒）: 青の始まりと終わりは周期に比例し、黄は 3 秒・点滅は 5 秒',
    (cycleSec) => {
      const signal: SignalTiming = { cycleSec, phaseOffsetSec: 0 };
      const k = cycleSec / 62;
      expectVehicle(signal, EW, [
        [0, 'red'],
        [2 * k, 'green'],
        [30 * k - 3, 'yellow'],
        [30 * k, 'red'],
      ]);
      expectVehicle(signal, NS, [
        [0, 'red'],
        [34 * k, 'green'],
        [cycleSec - 3, 'yellow'],
      ]);
      expectPedestrian(signal, NS, [
        [0, 'stop'],
        [2 * k, 'walk'],
        [30 * k - 8, 'blink'],
        [30 * k - 3, 'stop'],
      ]);
      expectPedestrian(signal, EW, [
        [0, 'stop'],
        [34 * k, 'walk'],
        [cycleSec - 8, 'blink'],
        [cycleSec - 3, 'stop'],
      ]);
    },
  );

  it.each([80, 160])(
    'スクランブル交差点（周期 %d 秒）: 東西 → 南北 → 歩行者専用の順に、全赤を挟んで変わる',
    (cycleSec) => {
      const signal: SignalTiming = { cycleSec, phaseOffsetSec: 0, isScramble: true };
      const k = cycleSec / 80;
      expectVehicle(signal, EW, [
        [0, 'green'],
        [26 * k - 3, 'yellow'],
        [26 * k, 'red'],
      ]);
      expectVehicle(signal, NS, [
        [0, 'red'],
        [28 * k, 'green'],
        [54 * k - 3, 'yellow'],
        [54 * k, 'red'],
      ]);
      expectPedestrian(signal, EW, [
        [0, 'stop'],
        [56 * k, 'walk'],
        [78 * k - 5, 'blink'],
        [78 * k, 'stop'],
      ]);
    },
  );

  it('周期が短い信号では、黄は車両の青の 3 分の 1、点滅は歩行者の青の半分に縮める', () => {
    const signal: SignalTiming = { cycleSec: 6.2, phaseOffsetSec: 0 };
    // 東西の車両は 0.2〜3 秒（2.8 秒間）
    const yellowFrom = 3 - 2.8 / 3;
    expectVehicle(signal, EW, [
      [0, 'red'],
      [0.2, 'green'],
      [yellowFrom, 'yellow'],
      [3, 'red'],
    ]);
    expectPedestrian(signal, NS, [
      [0, 'stop'],
      [0.2, 'walk'],
      [(0.2 + yellowFrom) / 2, 'blink'],
      [yellowFrom, 'stop'],
    ]);
  });

  it('灯火は、境目の時刻ちょうどに変わる', () => {
    const signal: SignalTiming = { cycleSec: 62, phaseOffsetSec: 0 };
    expect([2, 27, 30].map((sec) => vehicleLampAt(signal, sec, EW))).toEqual(['green', 'yellow', 'red']);
    expect([2, 22, 27].map((sec) => pedestrianLampAt(signal, sec, NS))).toEqual(['walk', 'blink', 'stop']);
  });

  it('位相をずらした分だけ遅れ、周期の前の時刻も 0 秒以上に直す。周期の下限は 2 秒', () => {
    const signal: SignalTiming = { cycleSec: 62, phaseOffsetSec: 10 };
    expect([15, 9, 72, -53].map((sec) => signalPhaseSec(signal, sec))).toEqual([5, 61, 0, 61]);
    expect(signalPhaseSec({ cycleSec: 0, phaseOffsetSec: 0 }, 3)).toBe(1);
    // 周期 2 秒とみなすと、東西の青は 2/31〜30/31 秒
    expect(vehicleLampAt({ cycleSec: 0, phaseOffsetSec: 0 }, 0.5, EW)).toBe('green');
    expect(vehicleLampAt({ cycleSec: 0, phaseOffsetSec: 0, isScramble: true }, 0.4, EW)).toBe('green');
    expect(pedestrianLampAt({ cycleSec: 0, phaseOffsetSec: 0, isScramble: true }, 1.5, EW)).toBe('walk');
  });
});
