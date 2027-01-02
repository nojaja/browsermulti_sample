import { describe, expect, it } from 'vitest';
import { computeVehicleMusicGain } from '../../../../src/game-app/engine/audio/VehicleMusic';
import { computeShockStrength } from '../../../../src/game-app/engine/camera/CameraController';
import type { VehicleMusicSpec } from '../../../../src/game-app/game/GameTypes';

describe('車両 BGM の音量', () => {
  it('基準距離までは一定、その先は逆距離と直線の絞りを掛け、可聴距離で 0 になる', () => {
    const music = { volume: 0.5, refDistance: 10, rolloff: 2, maxDistance: 60 } as VehicleMusicSpec;
    expect(computeVehicleMusicGain(music, 0)).toBe(0.5);
    expect(computeVehicleMusicGain(music, 10)).toBe(0.5);
    // 基準から 25m 先: 逆距離 10/(10+2×25)、絞り 1−25/50
    expect(computeVehicleMusicGain(music, 35)).toBeCloseTo(0.5 * (10 / 60) * 0.5, 12);
    expect(computeVehicleMusicGain(music, 60)).toBe(0);
    expect(computeVehicleMusicGain(music, 100)).toBe(0);
  });
});

describe('爆発の衝撃の強さ', () => {
  it('大爆発の中心を 1 とし、小さい爆発ほど弱く、距離の 2 乗で弱まる', () => {
    expect(computeShockStrength('EXPLODE_LARGE', 0)).toBe(1);
    expect(computeShockStrength('EXPLODE_LARGE', 36)).toBeCloseTo(0.25, 12);
    expect(computeShockStrength('EXPLODE_NORMAL', 0)).toBeCloseTo(0.8 / 1.2, 12);
    expect(computeShockStrength('EXPLODE_LARGE', 72)).toBe(0);
    expect(computeShockStrength('EXPLODE_LARGE', 500)).toBe(0);
  });
});
