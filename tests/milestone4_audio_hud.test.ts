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
import { WorldState } from '../src/game/WorldState';
import { KillCause } from '../src/game/rules/GameRules';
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

  it('車両ごとにラジオ局と再生位置が記憶され、初回乗車時はランダム局・ランダム開始位置となり、再乗車時は前回の続きから再生される', () => {
    const startedOffsets: number[] = [];
    const fakeBuffer = { duration: 100 };
    const connectSpy = { connect: () => connectSpy, gain: { value: 1 }, frequency: { value: 0 }, Q: { value: 0 }, type: 'bandpass' };
    const mockCtx = {
      state: 'running',
      sampleRate: 44100,
      currentTime: 0,
      destination: {},
      resume: () => Promise.resolve(),
      createGain: () => ({ gain: { value: 1, setTargetAtTime: () => {} }, connect: () => connectSpy, disconnect: () => {} }),
      createBiquadFilter: () => ({ type: 'bandpass', frequency: { value: 0, setTargetAtTime: () => {} }, Q: { value: 0 }, connect: () => connectSpy, disconnect: () => {} }),
      createOscillator: () => ({
        type: 'sawtooth',
        frequency: { value: 0, setTargetAtTime: () => {} },
        connect: () => connectSpy,
        start: () => {},
        stop: () => {},
        disconnect: () => {},
      }),
      createBuffer: () => ({ getChannelData: () => new Float32Array(44100) }),
      createBufferSource: () => ({
        buffer: null,
        loop: false,
        connect: () => connectSpy,
        start: (_when?: number, offset?: number) => {
          if (typeof offset === 'number') {
            startedOffsets.push(offset);
          }
        },
        stop: () => {},
        disconnect: () => {},
      }),
    };
    const origAudioContext = (globalThis as Record<string, unknown>).AudioContext;
    (globalThis as Record<string, unknown>).AudioContext = function () {
      return mockCtx;
    };

    try {
      const audio = new AudioEngine();
      audio.unlock();
      // テスト用に各ラジオ局のバッファを登録
      const internalBuffers = (audio as unknown as { buffers: Map<string, unknown> }).buffers;
      for (const st of RADIO_STATIONS) {
        if (st.assetKey) internalBuffers.set(st.assetKey, fakeBuffer);
      }

      // 車両Aに初めて乗る -> ランダムに局と開始時間(0.42 -> 42秒)が選ばれる
      const stA1 = audio.enterVehicleRadio('veh_A', () => 0.42);
      expect(stA1.id).not.toBe('off');
      audio.updateEngine(true, 10, 1, 0.016, 'sedan');
      expect(startedOffsets[0]).toBeCloseTo(42, 1);

      // 5秒間乗車して再生が進む
      audio.updateEngine(true, 10, 1, 5.0, 'sedan');

      // 車両Aから降りる
      audio.exitVehicleRadio('veh_A');

      // 別の車両Bに初めて乗る -> 車両Bは別のランダム選定(0.15 -> 15秒)になる
      const stB = audio.enterVehicleRadio('veh_B', () => 0.15);
      expect(stB.id).not.toBe('off');
      expect(stB.id).not.toBe(stA1.id);
      audio.updateEngine(true, 10, 1, 0.016, 'sedan');
      expect(startedOffsets[1]).toBeCloseTo(15, 1);
      audio.exitVehicleRadio('veh_B');

      // 車両Aに再度乗る -> 前回と同じ局、前回の続き (約47秒付近) から再生される
      const stA2 = audio.enterVehicleRadio('veh_A', () => 0.99);
      expect(stA2.id).toBe(stA1.id);
      audio.updateEngine(true, 10, 1, 0.016, 'sedan');
      expect(startedOffsets[2]).toBeCloseTo(47.016, 1);
    } finally {
      (globalThis as Record<string, unknown>).AudioContext = origAudioContext;
    }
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

    const externalSeFiles = [
      'assets/sfx/player_death_laugh_1.wav',
      'assets/sfx/player_death_laugh_2.wav',
      'assets/sfx/player_death_laugh_3.wav',
      'assets/sfx/player_death_laugh_4.wav',
    ];
    for (const rel of externalSeFiles) {
      const full = path.join(root, 'public', rel);
      if (fs.existsSync(full)) {
        const { sampleRate, samples } = readWavSamples(full);
        const lufs = measureLufs(samples, sampleRate);
        expect(lufs, `${rel} LUFS`).toBeGreaterThan(-16.0);
        expect(lufs, `${rel} LUFS`).toBeLessThan(-10.0);
      }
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
    const credits = JSON.parse(fs.readFileSync(creditsPath, 'utf-8')) as Array<{
      assetPath: string;
      category: string;
      author: string;
    }>;
    expect(credits.some((c) => c.category === 'se')).toBe(true);
    expect(credits.some((c) => c.category === 'bgm')).toBe(true);
    for (let i = 1; i <= 4; i++) {
      const rel = `assets/sfx/player_death_laugh_${i}.wav`;
      if (fs.existsSync(path.join(root, 'public', rel))) {
        expect(
          credits.some((c) => c.assetPath === rel && c.author === 'chieuk')
        ).toBe(true);
      }
    }
  });

  it('playPlayerDeathLaugh は4種類の事前分割音声からランダムに選択して再生する', () => {
    const startedBuffers: unknown[] = [];
    const origAudioContext = (globalThis as Record<string, unknown>).AudioContext;
    class MockAudioContext {
      sampleRate = 22050;
      currentTime = 0;
      destination = {};
      createGain() {
        return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, connect() { return this; }, disconnect() {} };
      }
      createBuffer(_c: number, l: number, sr: number) {
        return { length: l, sampleRate: sr, duration: l / sr, getChannelData: () => new Float32Array(l) };
      }
      createBufferSource() {
        const node = {
          buffer: null as unknown,
          playbackRate: { value: 1 },
          connect: () => ({ connect: () => {} }),
          start: () => { startedBuffers.push(node.buffer); },
          stop: () => {},
          disconnect: () => {},
        };
        return node;
      }
    }
    (globalThis as Record<string, unknown>).AudioContext = MockAudioContext;
    try {
      const audio = new AudioEngine();
      audio.unlock();
      startedBuffers.length = 0;
      const map = (audio as unknown as { buffers: Map<string, unknown> }).buffers;
      const tags = ['buf1', 'buf2', 'buf3', 'buf4'];
      tags.forEach((tag, i) => {
        map.set(`sfx/player_death_laugh_${i + 1}`, { tag, duration: 2.0 });
      });

      audio.playPlayerDeathLaugh(() => 0.0);
      audio.playPlayerDeathLaugh(() => 0.3);
      audio.playPlayerDeathLaugh(() => 0.6);
      audio.playPlayerDeathLaugh(() => 0.9);

      expect(startedBuffers.map((b) => (b as { tag: string }).tag)).toEqual(tags);
    } finally {
      (globalThis as Record<string, unknown>).AudioContext = origAudioContext;
    }
  });

  it('WorldState: 他プレイヤーは他プレイヤーやNPC(attacker=null)に倒された場合も recentKills に記録される', () => {
    const world = new WorldState({
      mapId: 'tokyo',
      mode: 'points',
      targetValue: 50000,
      timeLimitSec: 180,
      copsEnabled: false,
      maxWantedLevel: 6,
    });
    const p1 = world.addPlayer('p1', 'Self', false);
    const p2 = world.addPlayer('p2', 'BotA', true);
    const p3 = world.addPlayer('p3', 'BotB', true);
    p2.invulnTimer = 0;
    p3.invulnTimer = 0;

    world.damagePlayer(p2.id, 200, p3.id, KillCause.WEAPON);
    world.damagePlayer(p3.id, 200, null, KillCause.SUICIDE_OR_COP);

    expect(world.recentKills).toEqual([
      { attackerId: p3.id, victimId: p2.id, x: p2.x, y: p2.y },
      { attackerId: null, victimId: p3.id, x: p3.x, y: p3.y },
    ]);
    expect(p1.alive).toBe(true);
  });

  it('車両轢き効果音 (sfx/vehicle_run_over) がアセット登録され、playVehicleRunOver で再生される', () => {
    expect(AUDIO_ASSET_PATHS['sfx/vehicle_run_over']).toBe('assets/sfx/vehicle_run_over.mp3');
    // 外部SEは .gitignore 対象のため、ローカル配置または gh-pages 復元後のみ実ファイルと credits.json を検証する
    const mp3Path = path.join(process.cwd(), 'public', 'assets/sfx/vehicle_run_over.mp3');
    if (fs.existsSync(mp3Path)) {
      expect(fs.statSync(mp3Path).size).toBeGreaterThan(0);
      const creditsPath = path.join(process.cwd(), 'public', 'assets', 'credits.json');
      const credits = JSON.parse(fs.readFileSync(creditsPath, 'utf-8')) as Array<{
        assetPath: string;
        author: string;
      }>;
      expect(credits.some((c) => c.assetPath === 'assets/sfx/vehicle_run_over.mp3' && c.author === 'Universfield')).toBe(
        true
      );
    }

    const origAudioContext = (globalThis as Record<string, unknown>).AudioContext;
    const startedBuffers: unknown[] = [];
    class MockAudioContext {
      state = 'running';
      sampleRate = 22050;
      currentTime = 0;
      destination = {};
      resume() {
        return Promise.resolve();
      }
      createGain() {
        return { gain: { value: 1, setTargetAtTime: () => {} }, connect: () => ({}) };
      }
      createBuffer() {
        return { getChannelData: () => new Float32Array(100) };
      }
      createBufferSource() {
        const node = {
          buffer: null as unknown,
          playbackRate: { value: 1 },
          connect: () => node,
          start: () => {
            startedBuffers.push(node.buffer);
          },
          stop: () => {},
        };
        return node;
      }
    }
    (globalThis as Record<string, unknown>).AudioContext = MockAudioContext;
    try {
      const audio = new AudioEngine();
      audio.unlock();
      startedBuffers.length = 0;
      const map = (audio as unknown as { buffers: Map<string, unknown> }).buffers;
      const runOverBuf = { tag: 'vehicle_run_over', duration: 0.6 };
      map.set('sfx/vehicle_run_over', runOverBuf);

      audio.playVehicleRunOver(5, 12);
      expect(startedBuffers).toEqual([runOverBuf]);
    } finally {
      (globalThis as Record<string, unknown>).AudioContext = origAudioContext;
    }
  });

  it('WorldState: NPC歩行者とプレイヤーが車両に轢かれたときに recentVehicleRunOvers に記録される', () => {
    const world = new WorldState({
      mapId: 'tokyo',
      mode: 'points',
      targetValue: 50000,
      timeLimitSec: 180,
      copsEnabled: false,
      maxWantedLevel: 6,
    });
    const driver = world.addPlayer('driver', 'Driver', false);
    const victim = world.addPlayer('victim', 'Victim', true);
    victim.invulnTimer = 0;
    victim.vehicleRamCooldown = 0;

    const v = world.spawnVehicle('sedan', 120, 120, 0);
    driver.vehicleId = v.id;
    v.driverId = driver.id;
    v.vx = 18;
    v.vy = 0;

    // 車両の進行方向前方（x = 122 付近）にプレイヤーとNPC歩行者を配置
    victim.x = 122.0;
    victim.y = 120;
    const ped = world.npcManager.spawnPedestrian('civilian', 122.2, 120.2);

    world.step(0.016);

    expect(world.recentVehicleRunOvers.length).toBeGreaterThanOrEqual(2);
    expect(ped.hp).toBeLessThan(ped.maxHp);
    expect(victim.hp).toBeLessThan(100);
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
