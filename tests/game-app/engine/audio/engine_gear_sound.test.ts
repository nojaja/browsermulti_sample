import { expect, it } from 'vitest';
import {
  computeEnginePitchAndCutoff,
  computeSpatialAttenuationAndPan,
  getEngineSoundProfile,
  getHornSoundProfile,
} from '../../../../src/game-app/engine/audio/AudioEngine';

describe('ギア段数に応じたエンジン音', () => {
  it('ギア段数と速度・車種に応じてエンジンピッチ・カットオフ・再生レートが算出される', () => {
    const low = computeEnginePitchAndCutoff(5, 1, 'taxi');
    const high = computeEnginePitchAndCutoff(28, 3, 'taxi');
    expect(high.pitchHz).toBeGreaterThan(low.pitchHz);
    expect(high.cutoffHz).toBeGreaterThan(low.cutoffHz);
    expect(high.playbackRate).toBeGreaterThan(low.playbackRate);

    expect(getEngineSoundProfile('sports')).toBe('supercar');
    expect(getEngineSoundProfile('ae86')).toBe('sports');
    expect(getEngineSoundProfile('kei_truck')).toBe('kei');
    expect(getEngineSoundProfile('ev_delivery_truck')).toBe('ev');
    expect(getEngineSoundProfile('proto_bike')).toBe('bike');
    expect(getEngineSoundProfile('kickboard')).toBe('silent');
    expect(getEngineSoundProfile('train')).toBe('e231_500');
    expect(getEngineSoundProfile('truck')).toBe('truck');
    expect(getEngineSoundProfile('police')).toBe('emergency');
    expect(getEngineSoundProfile('compact')).toBe('sedan');

    expect(getHornSoundProfile('taxi')).toBe('car');
    expect(getHornSoundProfile('compact')).toBe('car');
    expect(getHornSoundProfile('truck')).toBe('truck');
    expect(getHornSoundProfile('bus')).toBe('truck');

    const center = computeSpatialAttenuationAndPan(0, 0, 55);
    expect(center.attenuation).toBe(1);
    expect(center.pan).toBe(0);

    const rightFar = computeSpatialAttenuationAndPan(25, 0, 55);
    expect(rightFar.attenuation).toBeLessThan(1);
    expect(rightFar.attenuation).toBeGreaterThan(0);
    expect(rightFar.pan).toBeGreaterThan(0.5);
  });
});
