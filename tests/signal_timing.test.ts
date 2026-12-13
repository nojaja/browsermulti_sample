import { describe, expect, it } from 'vitest';
import {
  PED_BLINK_SEC,
  pedestrianLampAt,
  SCRAMBLE_PED_PHASE_START,
  SCRAMBLE_SIGNAL_CYCLE_SEC,
  SIGNAL_CYCLE_SEC,
  type SignalTiming,
  VEHICLE_YELLOW_SEC,
  vehicleLampAt,
} from '../src/domain/road/signalTiming';
import { getTrafficLightState, isScramblePedestrianPhase } from '../src/game-app/game/npc/RoadNavigation';

const EW = 0;
const NS = Math.PI / 2;
const normal: SignalTiming = { cycleSec: SIGNAL_CYCLE_SEC, phaseOffsetSec: 0 };
const scramble: SignalTiming = { cycleSec: SCRAMBLE_SIGNAL_CYCLE_SEC, phaseOffsetSec: 0, isScramble: true };

describe('信号の周期（日本の信号機。Phase 7 フィードバック）', () => {
  it('周期は通常 24 秒・スクランブル 40 秒（歩行者専用の青が渡りきれる長さ）', () => {
    expect(SIGNAL_CYCLE_SEC).toBe(24);
    expect(SCRAMBLE_SIGNAL_CYCLE_SEC).toBe(40);
    expect(SCRAMBLE_SIGNAL_CYCLE_SEC * (1 - SCRAMBLE_PED_PHASE_START)).toBeGreaterThanOrEqual(12);
  });

  it('車両の灯火: 青の終わりの 3 秒は黄、それ以外の青・赤は従来の判定と一致する', () => {
    const half = SIGNAL_CYCLE_SEC / 2;
    expect(vehicleLampAt(normal, 1, EW)).toBe('green');
    expect(vehicleLampAt(normal, half - VEHICLE_YELLOW_SEC + 0.1, EW)).toBe('yellow');
    expect(vehicleLampAt(normal, half + 0.1, EW)).toBe('red');
    expect(vehicleLampAt(normal, half + 0.1, NS)).toBe('green');
    expect(vehicleLampAt(normal, SIGNAL_CYCLE_SEC - 0.1, NS)).toBe('yellow');
    for (let t = 0; t < SIGNAL_CYCLE_SEC * 2; t += 0.37) {
      for (const h of [EW, NS]) {
        const lamp = vehicleLampAt(normal, t, h);
        expect(getTrafficLightState({ id: 'a', x: 0, y: 0, radius: 1, ...normal }, t, h)).toBe(
          lamp === 'red' ? 'red' : 'green',
        );
      }
    }
  });

  it('スクランブル: 歩行者専用の間は車両がすべて赤、歩行者信号はすべて青で最後の 4 秒は点滅', () => {
    const start = SCRAMBLE_SIGNAL_CYCLE_SEC * SCRAMBLE_PED_PHASE_START;
    for (const h of [EW, NS]) {
      expect(vehicleLampAt(scramble, start + 1, h)).toBe('red');
      expect(pedestrianLampAt(scramble, start + 1, h)).toBe('walk');
      expect(pedestrianLampAt(scramble, SCRAMBLE_SIGNAL_CYCLE_SEC - PED_BLINK_SEC + 0.1, h)).toBe('blink');
      expect(pedestrianLampAt(scramble, 1, h)).toBe('stop');
    }
    const tl = { id: 's', x: 0, y: 0, radius: 1, ...scramble };
    expect(isScramblePedestrianPhase(tl, start + 0.1)).toBe(true);
    expect(isScramblePedestrianPhase(tl, start - 0.1)).toBe(false);
  });

  it('通常の交差点: 横切る車道の車両が赤の間が歩行者の青で、車両側が黄になる前に点滅を終える', () => {
    const half = SIGNAL_CYCLE_SEC / 2;
    // 東西の車道を横切る横断歩道（車道の向き = EW）は、東西の車両が赤の間に青
    expect(pedestrianLampAt(normal, 1, EW)).toBe('stop');
    expect(pedestrianLampAt(normal, half + 1, EW)).toBe('walk');
    expect(pedestrianLampAt(normal, SIGNAL_CYCLE_SEC - VEHICLE_YELLOW_SEC - 0.5, EW)).toBe('blink');
    expect(pedestrianLampAt(normal, SIGNAL_CYCLE_SEC - 0.5, EW)).toBe('stop');
    for (let t = 0; t < SIGNAL_CYCLE_SEC; t += 0.25) {
      if (pedestrianLampAt(normal, t, EW) !== 'stop') expect(vehicleLampAt(normal, t, EW)).toBe('red');
    }
  });

  it('位相のずれを反映する', () => {
    const shifted: SignalTiming = { ...normal, phaseOffsetSec: 6 };
    expect(vehicleLampAt(shifted, 7, EW)).toBe(vehicleLampAt(normal, 1, EW));
    expect(pedestrianLampAt(shifted, 6 + SIGNAL_CYCLE_SEC / 2 + 1, EW)).toBe('walk');
  });
});
