import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  HEADLIGHT_MODE_LOOK,
  HIGH_BEAM_FLASH_PERIOD,
  isHighBeamFlasher,
  isVehicleOccupied,
  LOW_BEAM_HOURS,
  vehicleHeadlightMode,
} from '../src/domain/vfx/vehicleHeadlights';
import { checkWiring, readGameAppSource } from './helpers/gameAppSource';

/**
 * 灯火を決める車両
 * @param driverId 運転者
 * @param honking クラクション中か
 * @param numericId 番号
 * @returns 車両
 */
function car(driverId: string | null, honking = false, numericId = 1) {
  return { driverId, honking, numericId };
}

/** パッシングする車両・しない車両の番号 */
const FLASHER = Array.from({ length: 40 }, (_, i) => i).find((i) => isHighBeamFlasher(i)) ?? -1;
const STEADY = Array.from({ length: 40 }, (_, i) => i).find((i) => !isHighBeamFlasher(i)) ?? -1;

describe('ヘッドライトの点灯状態（visual_update_daytime_tokyo_spec §10.4）', () => {
  it('運転者がいない車両は OFF（ゲストは乗車中のフラグで判定）', () => {
    expect(isVehicleOccupied(car(null))).toBe(false);
    expect(isVehicleOccupied(car('npc_1'))).toBe(true);
    expect(isVehicleOccupied({ driverId: null, lightsOccupied: true })).toBe(true);
    expect(vehicleHeadlightMode(car(null), 21, 0)).toBe('off');
    expect(vehicleHeadlightMode(car(null, true, FLASHER), 21, 0)).toBe('off');
  });

  it.each([
    [16.5, 'low'],
    [21, 'low'],
    [0, 'low'],
    [7.9, 'low'],
    [8, 'small'],
    [12, 'small'],
    [16.4, 'small'],
    [null, 'small'],
  ] as const)('乗車中: %s 時は %s（夕方〜朝 8 時はロービーム、それ以外はスモール。「なし」は昼）', (hours, mode) => {
    expect(LOW_BEAM_HOURS).toEqual([16.5, 8]);
    expect(vehicleHeadlightMode(car('p1'), hours, 0)).toBe(mode);
  });

  it('クラクション中、半分の車両は 0.12 秒ごとにハイビームと元の状態を交互にする（パッシング）', () => {
    expect(FLASHER).toBeGreaterThanOrEqual(0);
    expect(STEADY).toBeGreaterThanOrEqual(0);
    const flags = Array.from({ length: 200 }, (_, i) => isHighBeamFlasher(i)).filter(Boolean).length;
    expect(flags).toBeGreaterThan(70);
    expect(flags).toBeLessThan(130);
    expect(HIGH_BEAM_FLASH_PERIOD).toBeCloseTo(0.12, 12);
    const p = HIGH_BEAM_FLASH_PERIOD;
    expect(vehicleHeadlightMode(car('p1', true, FLASHER), 12, p * 0.5)).toBe('high');
    expect(vehicleHeadlightMode(car('p1', true, FLASHER), 12, p * 1.5)).toBe('small');
    expect(vehicleHeadlightMode(car('p1', true, FLASHER), 21, p * 2.5)).toBe('high');
    expect(vehicleHeadlightMode(car('p1', true, FLASHER), 21, p * 3.5)).toBe('low');
    expect(vehicleHeadlightMode(car('p1', true, STEADY), 12, p * 0.5)).toBe('small');
    expect(vehicleHeadlightMode(car('p1', false, FLASHER), 12, p * 0.5)).toBe('small');
  });

  it('パッシングする車両は番号だけで決まり、どの端末でも同じになる', () => {
    const flashers = Array.from({ length: 24 }, (_, i) => i).filter((i) => isHighBeamFlasher(i));
    expect(flashers).toEqual([5, 6, 8, 9, 15, 16, 19, 21, 22, 23]);
  });

  it('状態ごとの見た目: 前方照射の有無と長さ・横幅・強さ・テールの照り返し', () => {
    expect(HEADLIGHT_MODE_LOOK.off).toEqual({ head: false, headLength: 1, headWidth: 1, headGain: 1, tail: 0 });
    expect(HEADLIGHT_MODE_LOOK.small).toEqual({
      head: true,
      headLength: 0.2,
      headWidth: 0.16,
      headGain: 0.15,
      tail: 0,
    });
    expect(HEADLIGHT_MODE_LOOK.low).toEqual({ head: true, headLength: 1, headWidth: 0.75, headGain: 1, tail: 1 });
    expect(HEADLIGHT_MODE_LOOK.high).toEqual({ head: true, headLength: 1.6, headWidth: 0.85, headGain: 1.5, tail: 1 });
  });
});

describe('ヘッドライトの点灯状態の配線（§10.4）', () => {
  const ssr =
    fs.readFileSync('src/game-app/engine/sprite/SpriteStackRenderer.ts', 'utf8') +
    fs.readFileSync('src/game-app/engine/sprite/VehicleStackVisuals.ts', 'utf8');
  const pool = fs.readFileSync('src/game-app/engine/lighting/VehicleLightPoolRenderer.ts', 'utf8');
  const game = readGameAppSource();

  it('車体の扇状グレアや円錐は作らず、路面照射で点灯状態を切り替える', () => {
    expect(ssr).not.toContain('ConeGeometry');
    expect(ssr).not.toContain('HEADLIGHT_CONE');
    expect(ssr).not.toContain('getHeadlightFanGeometry');
    expect(pool).toContain('vehicleHeadlightMode(');
    expect(pool).toContain('HEADLIGHT_MODE_LOOK[');
  });

  it('ゲーム本体は時刻と日中の最小強さを車両の路面照射へ渡す', () => {
    checkWiring(game, /this\.vehicleLightPools\?\.update\([\s\S]*?this\.dayClockHours,\s*this\.world\.elapsedSec/);
  });
});
