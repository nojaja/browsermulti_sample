import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  AUDIO_ASSET_PATHS,
  AudioEngine,
  RADIO_STATIONS,
  computeEnginePitchAndCutoff,
  computeSpatialAttenuationAndPan,
  getEngineSoundProfile,
  getHornSoundProfile,
} from '../src/engine/AudioEngine';
import { computeRadarIndicators } from '../src/ui/RadarIndicator';
import { measureLufs } from '../scripts/lib/audio_pipeline.mjs';

function readWavSamples(filePath: string): { sampleRate: number; samples: Float32Array } {
  const buf = fs.readFileSync(filePath);
  expect(buf.subarray(0, 4).toString('ascii')).toBe('RIFF');
  expect(buf.subarray(8, 12).toString('ascii')).toBe('WAVE');
  const sampleRate = buf.readUInt32LE(24);
  const dataSize = buf.readUInt32LE(40);
  const count = dataSize / 2;
  const samples = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    samples[i] = buf.readInt16LE(44 + i * 2) / 32767;
  }
  return { sampleRate, samples };
}

describe('Milestone 4: カーラジオ & エンジン音変調', () => {
  it('カーラジオ局が定義され、cycleRadioStation で順番に切り替えられる', () => {
    expect(RADIO_STATIONS.length).toBeGreaterThanOrEqual(7);
    expect(RADIO_STATIONS.some((s) => s.id === 'kirakira')).toBe(true);
    expect(RADIO_STATIONS.some((s) => s.id === 'summertime_accel')).toBe(true);
    expect(RADIO_STATIONS.some((s) => s.id === 'curiosity')).toBe(true);

    const audio = new AudioEngine();
    expect(audio.getCurrentStation().id).toBe('off');

    const s1 = audio.cycleRadioStation();
    expect(s1.id).not.toBe('off');
    const s2 = audio.cycleRadioStation();
    expect(s2.id).not.toBe(s1.id);

    // 1/2/3 で MusMus 3曲へ直接切り替えできる
    expect(audio.selectRadioStation(1).id).toBe('kirakira');
    expect(audio.selectRadioStation(2).id).toBe('summertime_accel');
    expect(audio.selectRadioStation(3).id).toBe('curiosity');

    // ランダム選局で off 以外の局が選ばれる
    const rnd = audio.selectRandomRadioStation(() => 0.5);
    expect(rnd.id).not.toBe('off');
  });

  it('BGM・ラジオのアセットパスは wav ではなく ogg 優先・mp3 フォールバックで定義されている', () => {
    const bgmEntries = Object.entries(AUDIO_ASSET_PATHS).filter(([key]) => key.startsWith('bgm/'));
    expect(bgmEntries.length).toBeGreaterThanOrEqual(8);
    for (const [, candidates] of bgmEntries) {
      expect(Array.isArray(candidates)).toBe(true);
      const list = candidates as string[];
      expect(list[0].endsWith('.ogg')).toBe(true);
      expect(list[1].endsWith('.mp3')).toBe(true);
      expect(list.some((p) => p.endsWith('.wav'))).toBe(false);
    }
  });

  it('ギア段数と速度・車種に応じてエンジンピッチ・カットオフ・再生レートが算出される', () => {
    const low = computeEnginePitchAndCutoff(5, 1, 'sedan');
    const high = computeEnginePitchAndCutoff(28, 3, 'sedan');
    expect(high.pitchHz).toBeGreaterThan(low.pitchHz);
    expect(high.cutoffHz).toBeGreaterThan(low.cutoffHz);
    expect(high.playbackRate).toBeGreaterThan(low.playbackRate);

    expect(getEngineSoundProfile('sports')).toBe('sports');
    expect(getEngineSoundProfile('truck')).toBe('truck');
    expect(getEngineSoundProfile('police')).toBe('emergency');
    expect(getEngineSoundProfile('compact')).toBe('sedan');

    expect(getHornSoundProfile('sedan')).toBe('car');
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

  it('仕様書通り SE (-12 LUFS) と BGM (-18 LUFS) の音声アセットが生成・正規化され台帳に登録されている', () => {
    const root = process.cwd();
    const seFiles = [
      'assets/sfx/engine_sedan.wav',
      'assets/sfx/engine_sports.wav',
      'assets/sfx/engine_truck.wav',
      'assets/sfx/engine_emergency.wav',
      'assets/sfx/siren_police_jp.wav',
      'assets/sfx/siren_ambulance_jp.wav',
      'assets/sfx/horn_car.wav',
      'assets/sfx/horn_truck.wav',
      'assets/sfx/train_loop.wav',
      'assets/sfx/city_ambience.wav',
      'assets/sfx/shot_pistol.wav',
      'assets/sfx/explosion.wav',
      'assets/sfx/collision.wav',
      'assets/sfx/pickup.wav',
      'assets/sfx/ui_click.wav',
      'assets/sfx/radio_static.wav',
      'assets/sfx/police_radio_squelch.wav',
    ];
    for (const rel of seFiles) {
      const full = path.join(root, 'public', rel);
      expect(fs.existsSync(full), `Missing SE: ${rel}`).toBe(true);
      const { sampleRate, samples } = readWavSamples(full);
      const lufs = measureLufs(samples, sampleRate);
      expect(lufs, `${rel} LUFS`).toBeGreaterThan(-16.0);
      expect(lufs, `${rel} LUFS`).toBeLessThan(-10.0);
    }

    const bgmWavFiles = [
      'assets/bgm/radio_shibuya_fm.wav',
      'assets/bgm/radio_tokyo_synth.wav',
      'assets/bgm/radio_shinjuku_rock.wav',
      'assets/bgm/radio_akiba_lofi.wav',
    ];
    for (const rel of bgmWavFiles) {
      const full = path.join(root, 'public', rel);
      expect(fs.existsSync(full), `Missing BGM: ${rel}`).toBe(true);
      const { sampleRate, samples } = readWavSamples(full);
      const lufs = measureLufs(samples, sampleRate);
      expect(lufs, `${rel} LUFS`).toBeGreaterThan(-20.0);
      expect(lufs, `${rel} LUFS`).toBeLessThan(-16.0);
    }

    const musmusOggFiles = [
      'assets/bgm/radio_kirakira.ogg',
      'assets/bgm/radio_summertime_accel.ogg',
      'assets/bgm/radio_curiosity.ogg',
      'assets/bgm/title_theme.ogg',
    ];
    for (const rel of musmusOggFiles) {
      const full = path.join(root, 'public', rel);
      if (fs.existsSync(full)) {
        const header = fs.readFileSync(full).subarray(0, 4).toString('ascii');
        expect(header, `${rel} OggS header`).toBe('OggS');
      }
    }

    const creditsPath = path.join(root, 'public', 'assets', 'credits.json');
    expect(fs.existsSync(creditsPath)).toBe(true);
    const credits = JSON.parse(fs.readFileSync(creditsPath, 'utf-8')) as Array<{ assetPath: string; category: string }>;
    expect(credits.some((c) => c.category === 'se')).toBe(true);
    expect(credits.some((c) => c.category === 'bgm')).toBe(true);
  });
});

describe('Milestone 4: 対戦相手方向矢印 (multiplayer_spec.md 3章・6.2節)', () => {
  it('自機から他プレイヤーへの方向角と距離を算出し、透明化中の相手は除外する', () => {
    const indicators = computeRadarIndicators(
      { id: 'p1', x: 100, y: 100 },
      [
        { id: 'p2', x: 120, y: 100, alive: true, invisTimer: 0, colorIndex: 1, isTagTarget: false },
        { id: 'p3', x: 100, y: 130, alive: true, invisTimer: 10, colorIndex: 2, isTagTarget: true },
        { id: 'p4', x: 80, y: 100, alive: false, invisTimer: 0, colorIndex: 3, isTagTarget: false },
      ]
    );

    expect(indicators).toHaveLength(1);
    expect(indicators[0].id).toBe('p2');
    expect(indicators[0].angleRad).toBeCloseTo(0, 3);
    expect(indicators[0].distanceMeters).toBeCloseTo(20, 3);
  });
});
