import { describe, expect, it } from 'vitest';
import {
  PED_BLINK_SEC,
  pedestrianLampAt,
  pedestrianSignalAudioModeAt,
  SCRAMBLE_PED_PHASE_START,
  SCRAMBLE_SIGNAL_CYCLE_SEC,
  SIGNAL_CYCLE_SEC,
  type SignalTiming,
  VEHICLE_YELLOW_SEC,
  vehicleLampAt,
} from '../../../src/domain/road/signalTiming';
import { getTrafficLightState, isScramblePedestrianPhase } from '../../../src/game-app/game/npc/RoadNavigation';

const EW = 0;
const NS = Math.PI / 2;
const normal: SignalTiming = { cycleSec: SIGNAL_CYCLE_SEC, phaseOffsetSec: 0 };
const scramble: SignalTiming = { cycleSec: SCRAMBLE_SIGNAL_CYCLE_SEC, phaseOffsetSec: 0, isScramble: true };

describe('信号の周期（コイト1015号サイクル準拠）', () => {
  it('周期は通常 62 秒・スクランブル 80 秒（点滅 5 秒・2周目カカッコー終了まで青）', () => {
    expect(SIGNAL_CYCLE_SEC).toBe(62);
    expect(SCRAMBLE_SIGNAL_CYCLE_SEC).toBe(80);
    expect(PED_BLINK_SEC).toBe(5);
    expect(SCRAMBLE_SIGNAL_CYCLE_SEC * (1 - SCRAMBLE_PED_PHASE_START)).toBeGreaterThanOrEqual(24);
  });

  it('通常交差点の車両灯火: 全赤クリアランスを挟みつつ、青→黄(3s)→赤へ遷移する', () => {
    // 0..2s: 全赤待機
    expect(vehicleLampAt(normal, 1, EW)).toBe('red');
    expect(vehicleLampAt(normal, 1, NS)).toBe('red');
    // 2..27s: EW青、27..30s: EW黄、30..34s: 全赤ギャップ
    expect(vehicleLampAt(normal, 5, EW)).toBe('green');
    expect(vehicleLampAt(normal, 27 + 0.5, EW)).toBe('yellow');
    expect(vehicleLampAt(normal, 31, EW)).toBe('red');
    expect(vehicleLampAt(normal, 31, NS)).toBe('red');
    // 34..59s: NS青、59..62s: NS黄
    expect(vehicleLampAt(normal, 35, NS)).toBe('green');
    expect(vehicleLampAt(normal, 62 - VEHICLE_YELLOW_SEC + 0.5, NS)).toBe('yellow');
    for (let t = 0; t < SIGNAL_CYCLE_SEC * 2; t += 0.37) {
      for (const h of [EW, NS]) {
        const lamp = vehicleLampAt(normal, t, h);
        expect(getTrafficLightState({ id: 'a', x: 0, y: 0, radius: 1, ...normal }, t, h)).toBe(
          lamp === 'red' ? 'red' : 'green',
        );
      }
      // 東西と南北が同時に青・黄になることは絶対にない
      expect(vehicleLampAt(normal, t, EW) !== 'red' && vehicleLampAt(normal, t, NS) !== 'red').toBe(false);
    }
  });

  it('スクランブル: 歩行者専用の間は車両がすべて赤、歩行者信号は青(17s)→点滅(5s)→全赤(2s)', () => {
    const start = SCRAMBLE_SIGNAL_CYCLE_SEC * SCRAMBLE_PED_PHASE_START;
    // 車両側の全赤クリアランス確認（EW: 0..23青, 23..26黄, 26..28全赤）
    expect(vehicleLampAt(scramble, 27, EW)).toBe('red');
    expect(vehicleLampAt(scramble, 27, NS)).toBe('red');
    for (const h of [EW, NS]) {
      expect(vehicleLampAt(scramble, start + 1, h)).toBe('red');
      expect(pedestrianLampAt(scramble, start + 1, h)).toBe('walk');
      expect(pedestrianLampAt(scramble, start + 14.5, h)).toBe('walk');
      expect(pedestrianLampAt(scramble, SCRAMBLE_SIGNAL_CYCLE_SEC - 2 - PED_BLINK_SEC + 0.5, h)).toBe('blink');
      expect(pedestrianLampAt(scramble, SCRAMBLE_SIGNAL_CYCLE_SEC - 0.5, h)).toBe('stop');
      expect(pedestrianLampAt(scramble, 1, h)).toBe('stop');
    }
    const tl = { id: 's', x: 0, y: 0, radius: 1, ...scramble };
    expect(isScramblePedestrianPhase(tl, start + 0.1)).toBe(true);
    expect(isScramblePedestrianPhase(tl, start - 0.1)).toBe(false);
  });

  it('通常の交差点: 横切る車道の車両が赤の間が歩行者の青(20s)→点滅(5s)で、車両側が黄になる前に赤へ戻る', () => {
    // 東西歩行者（南北車道 NS を横切る）は 2..22s walk, 22..27s blink, 27..62s stop
    expect(pedestrianLampAt(normal, 1, NS)).toBe('stop');
    expect(pedestrianLampAt(normal, 3, NS)).toBe('walk');
    expect(pedestrianLampAt(normal, 22.5, NS)).toBe('blink');
    expect(pedestrianLampAt(normal, 27.5, NS)).toBe('stop');
    // 南北歩行者（東西車道 EW を横切る）は 34..54s walk, 54..59s blink
    expect(pedestrianLampAt(normal, 35, EW)).toBe('walk');
    expect(pedestrianLampAt(normal, 54.5, EW)).toBe('blink');
    expect(pedestrianLampAt(normal, 59.5, EW)).toBe('stop');
    for (let t = 0; t < SIGNAL_CYCLE_SEC; t += 0.25) {
      if (pedestrianLampAt(normal, t, EW) !== 'stop') expect(vehicleLampAt(normal, t, EW)).toBe('red');
      if (pedestrianLampAt(normal, t, NS) !== 'stop') expect(vehicleLampAt(normal, t, NS)).toBe('red');
    }
  });

  it('歩行者信号の音響モード判定: 通常はピヨ/カッコー、スクランブルは4音巡回、点滅・全赤は none', () => {
    expect(pedestrianSignalAudioModeAt(normal, 1)).toBe('none');
    expect(pedestrianSignalAudioModeAt(normal, 5)).toBe('piyo');
    expect(pedestrianSignalAudioModeAt(normal, 22.5)).toBe('none');
    expect(pedestrianSignalAudioModeAt(normal, 30)).toBe('none');
    expect(pedestrianSignalAudioModeAt(normal, 35)).toBe('kakko');
    expect(pedestrianSignalAudioModeAt(normal, 54.5)).toBe('none');

    const scStart = SCRAMBLE_SIGNAL_CYCLE_SEC * SCRAMBLE_PED_PHASE_START;
    expect(pedestrianSignalAudioModeAt(scramble, 10)).toBe('none');
    expect(pedestrianSignalAudioModeAt(scramble, scStart + 1)).toBe('scramble');
    expect(pedestrianSignalAudioModeAt(scramble, SCRAMBLE_SIGNAL_CYCLE_SEC - 3)).toBe('none');
  });

  it('位相のずれを反映する', () => {
    const shifted: SignalTiming = { ...normal, phaseOffsetSec: 6 };
    expect(vehicleLampAt(shifted, 11, EW)).toBe(vehicleLampAt(normal, 5, EW));
    expect(pedestrianLampAt(shifted, 6 + 35, EW)).toBe('walk');
  });
});
