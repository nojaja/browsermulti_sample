import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AUDIO_ASSET_PATHS,
  AudioEngine,
  computeBrakeSkidParams,
  computeEnginePitchAndCutoff,
  computeVehicleTireAudioScale,
  getEngineSoundProfile,
  isSampledEngineProfile,
  isSilentEngineProfile,
  isTrainEngineProfile,
} from '../../../../../src/game-app/engine/audio/AudioEngine';
import {
  type AutoTransmissionState,
  computeVehicleInertia,
  computeVehicleMaxRpm,
  ENGINE_SOUND_PROFILES,
  resolveVehicleDriveType,
  stepAutoTransmission,
} from '../../../../../src/game-app/game/config/vehicleDrivetrainConfig';
import { VEHICLES, type VehicleCategory } from '../../../../../src/game-app/game/constants';
import { flushPromises } from '../../../../helpers/audio/fakeAudio';
import { installTracedAudio, nodeOf } from '../../../../helpers/audio/tracedAudio';

describe('車両エンジン音プロファイル・諸元整合性（drift-33.html 準拠）', () => {
  it.each<[VehicleCategory, string, string | undefined, string | undefined, number | undefined]>([
    ['kei_truck', 'kei', 'AT', 'FR', 760],
    ['taxi', 'sedan', 'AT', 'FF', 1480],
    ['ae86', 'sports', 'AT', 'FR', 950],
    ['sports', 'supercar', 'AT', 'FR', 1470],
    ['police', 'emergency', 'AT', 'FR', 1660],
    ['bus', 'truck', 'AT', 'FR', 10600],
    ['proto_bike', 'bike', 'AT', 'FR', 215],
    ['ev_delivery_truck', 'ev', 'AT', 'FR', 2550],
    ['kickboard', 'silent', 'AT', 'FF', 19],
    ['train', 'e231_500', undefined, undefined, undefined],
    ['train_middle', 'e231_500', undefined, undefined, undefined],
    ['truck_trailer', 'silent', undefined, undefined, undefined],
  ])('%s は engineSound=%s / mission=%s / driveType=%s / weightKg=%s で定義される', (id, engine, mission, driveType, weightKg) => {
    const spec = VEHICLES[id];
    expect(spec.engineSound).toBe(engine);
    expect(spec.mission).toBe(mission);
    expect(spec.driveType).toBe(driveType);
    expect(spec.weightKg).toBe(weightKg);
    expect('silentEngine' in spec).toBe(false);
  });

  it('全車両の engineSound は定義済みプロファイルであり、サンプリング対象はすべて AUDIO_ASSET_PATHS に登録されている', () => {
    for (const [id, spec] of Object.entries(VEHICLES)) {
      expect(spec.engineSound in ENGINE_SOUND_PROFILES, id).toBe(true);
      expect('silentEngine' in spec, id).toBe(false);
      const profile = getEngineSoundProfile(id as VehicleCategory);
      if (isSampledEngineProfile(profile)) {
        expect(AUDIO_ASSET_PATHS[`sfx/engine_${profile}`], profile).toBe(`assets/sfx/engine_${profile}.wav`);
      }
    }
    expect(isSilentEngineProfile('silent')).toBe(true);
    expect(isTrainEngineProfile('e231_500')).toBe(true);
    expect(isSampledEngineProfile('silent')).toBe(false);
    expect(isSampledEngineProfile('e231_500')).toBe(false);
  });
});

describe('AT 多段変速と慣性・駆動方式計算', () => {
  it('AT 変速は速度上昇で 1 速からトップギアまでシフトアップし、減速でシフトダウンする', () => {
    let state: AutoTransmissionState = { gear: 1, shiftTimer: 0, shiftDown: false };
    const seenGears = new Set<number>([state.gear]);
    let speed = 0;
    const maxSpeed = VEHICLES.sports.maxSpeed;
    const accel = VEHICLES.sports.accel;
    const dt = 1 / 60;
    for (let i = 0; i < 200; i++) {
      const next = stepAutoTransmission(state, speed, maxSpeed, 'supercar', dt, 'AT');
      state = { gear: next.gear, shiftTimer: next.shiftTimer, shiftDown: next.shiftDown };
      seenGears.add(state.gear);
      speed = Math.min(maxSpeed, speed + accel * next.gearMult * dt);
      speed *= Math.exp(-0.55 * dt);
    }
    expect([...seenGears]).toEqual([1, 2, 3, 4, 5, 6]);

    // 減速するとシフトダウンして 1 速まで戻る
    for (let i = 0; i < 200; i++) {
      speed = Math.max(0, speed - 25 * dt);
      const next = stepAutoTransmission(state, speed, maxSpeed, 'supercar', dt, 'AT');
      state = { gear: next.gear, shiftTimer: next.shiftTimer, shiftDown: next.shiftDown };
    }
    expect(state.gear).toBe(1);
  });

  it('EV や CVT は 1 速固定でシフト時間なしになる', () => {
    const ev = stepAutoTransmission({ gear: 3, shiftTimer: 0.1, shiftDown: false }, 20, 28, 'ev', 0.016, 'AT');
    expect(ev).toMatchObject({ gear: 1, shiftTimer: 0, shiftDown: false });
    const cvt = stepAutoTransmission({ gear: 2, shiftTimer: 0, shiftDown: false }, 20, 34, 'sedan', 0.016, 'CVT');
    expect(cvt).toMatchObject({ gear: 1, shiftTimer: 0, shiftDown: false });
  });

  it('重量慣性・駆動方式・最高回転数が車種特性を反映する', () => {
    expect(computeVehicleInertia(VEHICLES.tank)).toBeGreaterThan(computeVehicleInertia(VEHICLES.taxi));
    expect(computeVehicleInertia(VEHICLES.kickboard)).toBeLessThan(computeVehicleInertia(VEHICLES.taxi));
    expect(resolveVehicleDriveType(VEHICLES.compact)).toBe('FF');
    expect(resolveVehicleDriveType(VEHICLES.ae86)).toBe('FR');
    expect(computeVehicleMaxRpm(VEHICLES.kei_truck, ENGINE_SOUND_PROFILES.kei)).toBe(7200);
    expect(computeVehicleMaxRpm(VEHICLES.sports, ENGINE_SOUND_PROFILES.supercar)).toBeGreaterThan(
      ENGINE_SOUND_PROFILES.supercar.maxRpm,
    );
  });
});

describe('AT シフト音・EV・silent・e231_500・車種別タイヤ音', () => {
  it('AT シフトアップで再生速度が落ち、スロットルが一瞬抜けて変速感が出る', async () => {
    const fake = installTracedAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      await flushPromises();
      // 1 速高回転まで安定させる
      for (let i = 0; i < 30; i++) {
        audio.updateEngine(true, 9.5, 1, 0.016, 'taxi', { throttleActive: true, maxSpeed: 34 });
      }
      const beforeRate = nodeOf(audio, 'engineBufSource').playbackRate.value;
      const beforeGain = nodeOf(audio, 'engineGain').gain.value;

      // 2 速へシフトアップ中（shiftTimer > 0）
      for (let i = 0; i < 6; i++) {
        audio.updateEngine(true, 9.8, 2, 0.016, 'taxi', {
          throttleActive: true,
          maxSpeed: 34,
          shiftTimer: 0.15,
          shiftDown: false,
        });
      }
      const shiftRate = nodeOf(audio, 'engineBufSource').playbackRate.value;
      const shiftGain = nodeOf(audio, 'engineGain').gain.value;
      expect(shiftRate).toBeLessThan(beforeRate);
      expect(shiftGain).toBeLessThan(beforeGain);
    } finally {
      fake.restore();
    }
  });

  it('silent と e231_500 は通常エンジン WAV を鳴らさず、ev は停車時無音から走行で立ち上がる', async () => {
    const fake = installTracedAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      await flushPromises();

      audio.updateEngine(true, 8, 1, 0.016, 'kickboard', { throttleActive: true });
      expect(audio['engineBufSource']).toBeNull();
      expect(audio['engineOsc']).toBeNull();

      audio.updateEngine(true, 20, 1, 0.016, 'train', { throttleActive: true });
      expect(audio['engineBufSource']).toBeNull();
      expect(audio['engineOsc']).toBeNull();

      audio.updateEngine(true, 0, 1, 0.016, 'ev_delivery_truck', { throttleActive: false });
      expect(nodeOf(audio, 'engineBufSource').buffer?.url).toBe('assets/sfx/engine_ev.wav');
      expect(nodeOf(audio, 'engineGain').gain.value).toBeCloseTo(0, 6);

      audio.updateEngine(true, 14, 1, 0.016, 'ev_delivery_truck', { throttleActive: true });
      expect(nodeOf(audio, 'engineGain').gain.value).toBeGreaterThan(0.05);
      expect(computeEnginePitchAndCutoff(14, 1, 'ev_delivery_truck').playbackRate).toBeGreaterThan(1);
    } finally {
      fake.restore();
    }
  });

  it('車種別タイヤ音は小型車が高く、大型車・戦車は低く鳴り、オープン車両は音量が控えめになる', () => {
    const kei = computeVehicleTireAudioScale('kei_truck');
    const bus = computeVehicleTireAudioScale('bus');
    const bike = computeVehicleTireAudioScale('proto_bike');
    const tank = computeVehicleTireAudioScale('tank');
    expect(kei.pitch).toBeGreaterThan(bus.pitch);
    expect(tank.pitch).toBeCloseTo(0.42, 6);
    expect(bike.level).toBeCloseTo(0.66, 6);

    const keiSkid = computeBrakeSkidParams(15, { drifting: true, latSpeed: 4 }, 'kei_truck');
    const busSkid = computeBrakeSkidParams(15, { drifting: true, latSpeed: 4 }, 'bus');
    const tankSkid = computeBrakeSkidParams(15, { drifting: true, latSpeed: 4 }, 'tank');
    expect(keiSkid.squealHz).toBeGreaterThan(busSkid.squealHz);
    expect(tankSkid.squealGain).toBeLessThan(busSkid.squealGain);
  });

  it('engine_truck.wav は単一正弦波化せずディーゼルらしい鼓動感（CF >= 1.65）を持ち、再生時に中域を潰さない', () => {
    const wavPath = path.join(process.cwd(), 'public', 'assets', 'sfx', 'engine_truck.wav');
    const buf = fs.readFileSync(wavPath);
    const dataOffset = 44;
    const count = (buf.length - dataOffset) / 2;
    let peak = 0;
    let sumSq = 0;
    for (let i = 0; i < count; i++) {
      const s = buf.readInt16LE(dataOffset + i * 2) / 32768;
      peak = Math.max(peak, Math.abs(s));
      sumSq += s * s;
    }
    const crestFactor = peak / Math.sqrt(sumSq / count);
    expect(crestFactor).toBeGreaterThanOrEqual(1.65);

    const idle = computeEnginePitchAndCutoff(0, 1, 'truck', VEHICLES.truck.maxSpeed, 0, undefined, 0);
    const full = computeEnginePitchAndCutoff(24, 6, 'truck', VEHICLES.truck.maxSpeed, 0, undefined, 1);
    expect(idle.playbackRate).toBeGreaterThanOrEqual(0.5);
    expect(idle.cutoffHz).toBeGreaterThanOrEqual(550);
    expect(full.playbackRate).toBeGreaterThan(idle.playbackRate * 2);
  });

  it.each(['kei', 'sedan', 'sports', 'supercar', 'emergency', 'truck', 'bike', 'ev'] as const)(
    'engine_%s.wav のループ境界（末尾→先頭）にクリックノイズとなる不連続段差が無い',
    (profile) => {
      const wavPath = path.join(process.cwd(), 'public', 'assets', 'sfx', `engine_${profile}.wav`);
      const buf = fs.readFileSync(wavPath);
      const dataOffset = 44;
      const count = (buf.length - dataOffset) / 2;
      const samples = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        samples[i] = buf.readInt16LE(dataOffset + i * 2) / 32768;
      }
      let diffSq = 0;
      for (let i = 1; i < count; i++) {
        const d = samples[i] - samples[i - 1];
        diffSq += d * d;
      }
      const avgStep = Math.sqrt(diffSq / (count - 1));
      const slopeEnd = samples[count - 1] - samples[count - 2];
      const slopeSeam = samples[0] - samples[count - 1];
      const slopeStart = samples[1] - samples[0];
      // ループ境界の傾き変化（2 階差分）が通常波形のステップに対して十分滑らかであること
      expect(Math.abs(slopeSeam - slopeEnd)).toBeLessThan(avgStep * 2.5);
      expect(Math.abs(slopeStart - slopeSeam)).toBeLessThan(avgStep * 2.5);
    },
  );
});
