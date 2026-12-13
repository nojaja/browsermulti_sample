import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioEngine, RADIO_STATIONS } from '../src/game-app/engine/audio/AudioEngine';
import { AUDIO_ASSET_PATHS, isLazyAudioKey } from '../src/game-app/engine/audio/audioConfig';
import { computeVehicleMusicGain, isVehicleMusicPlaying } from '../src/game-app/engine/audio/VehicleMusic';
import { parseVehicleSpecs, VEHICLES } from '../src/game-app/game/config/gameConfig';
import type { VehicleMusicSpec } from '../src/game-app/game/GameTypes';
import { type FakeAudio, flushPromises, installFakeAudio } from './helpers/fakeAudio';

/** ラジオ選局ノイズのアセット URL */
const RADIO_STATIC_URL = 'assets/sfx/radio_static.wav';

/** テスト用トラックキー */
const TRACK_KIRAKIRA = 'bgm/radio_kirakira';
const TRACK_CURIOSITY = 'bgm/radio_curiosity';

const MUSIC: VehicleMusicSpec = {
  track: 'bgm/test_song',
  when: 'always',
  volume: 0.6,
  refDistance: 6,
  rolloff: 1,
  maxDistance: 60,
};

describe('車両の周囲 BGM (<id>.json の spec.music)', () => {
  it('基礎音量は基準距離までそのまま、離れるほど減衰率に従って小さくなり、可聴距離で 0', () => {
    expect(computeVehicleMusicGain(MUSIC, 0)).toBeCloseTo(0.6, 9);
    expect(computeVehicleMusicGain(MUSIC, 6)).toBeCloseTo(0.6, 9);
    const g20 = computeVehicleMusicGain(MUSIC, 20);
    const g40 = computeVehicleMusicGain(MUSIC, 40);
    expect(g20).toBeLessThan(0.6);
    expect(g40).toBeLessThan(g20);
    expect(g40).toBeGreaterThan(0);
    expect(computeVehicleMusicGain(MUSIC, 60)).toBe(0);
    expect(computeVehicleMusicGain(MUSIC, 80)).toBe(0);
    // 減衰率が大きいほど同じ距離で小さい
    expect(computeVehicleMusicGain({ ...MUSIC, rolloff: 3 }, 20)).toBeLessThan(g20);
  });

  it('流すタイミング: always は常時、siren はサイレン作動中、driven は運転者がいるとき。爆発した車両は鳴らさない', () => {
    const v = { exploded: false, sirenActive: false, driverId: null as string | null };
    expect(isVehicleMusicPlaying(MUSIC, v)).toBe(true);
    expect(isVehicleMusicPlaying({ ...MUSIC, when: 'siren' }, v)).toBe(false);
    expect(isVehicleMusicPlaying({ ...MUSIC, when: 'siren' }, { ...v, sirenActive: true })).toBe(true);
    expect(isVehicleMusicPlaying({ ...MUSIC, when: 'driven' }, v)).toBe(false);
    expect(isVehicleMusicPlaying({ ...MUSIC, when: 'driven' }, { ...v, driverId: 'npc_1' })).toBe(true);
    expect(isVehicleMusicPlaying(MUSIC, { ...v, exploded: true })).toBe(false);
  });

  it.each([
    { override: { track: 'radio' }, reason: 'track は "bgm/<曲名>"' },
    { override: { when: 'sometimes' }, reason: 'when は always / siren / driven' },
    { override: { volume: 2 }, reason: 'volume は 0〜1' },
    { override: { refDistance: 0 }, reason: 'refDistance は正の数' },
    { override: { rolloff: -1 }, reason: 'rolloff は 0 以上' },
    { override: { maxDistance: MUSIC.refDistance }, reason: 'maxDistance は refDistance より大きい数' },
    { override: { randomStart: 'yes' }, reason: 'randomStart は boolean' },
  ])('不正な BGM 設定は理由を報告する（$reason）', ({ override, reason }) => {
    expect(() => parseVehicleSpecs({ sedan: { colorHex: '#ffffff', music: { ...MUSIC, ...override } } })).toThrow(
      new Error(`vehicles/sedan: music の設定が不正です（${reason}）`),
    );
  });

  it.each([
    { scenario: 'ランダム再生を省略', music: MUSIC },
    { scenario: 'ランダム再生を有効化', music: { ...MUSIC, randomStart: true } },
  ])('有効な BGM 設定を保持する（$scenario）', ({ music }) => {
    const specs = parseVehicleSpecs({ sedan: { colorHex: '#ffffff', music } });
    expect(specs.sedan.music).toEqual(music);
  });

  it('複数の項目が不正な場合はすべての理由を報告する', () => {
    expect(
      () => parseVehicleSpecs({ sedan: { colorHex: '#ffffff', music: { ...MUSIC, volume: 2, rolloff: -1 } } }),
    ).toThrow(new Error('vehicles/sedan: music の設定が不正です（volume は 0〜1、rolloff は 0 以上）'));
  });

  it('宣伝トラックは「甘露で決まり！夢の高収入ライフ」を常に流し、ランダム再生位置 ON で曲は ogg に変換して登録してある', () => {
    const music = VEHICLES.adtruck.music;
    expect(music?.track).toBe('bgm/甘露で決まり！夢の高収入ライフ');
    expect(music?.when).toBe('always');
    expect(music?.randomStart).toBe(true);
    const url = AUDIO_ASSET_PATHS[music?.track ?? ''];
    expect(url).toBe('assets/bgm/甘露で決まり！夢の高収入ライフ.ogg');
    expect(fs.existsSync(path.resolve('public', String(url)))).toBe(true);
  });
});

describe('ラジオ曲・車両 BGM の遅延読み込み', () => {
  let fake: FakeAudio | null = null;
  afterEach(() => {
    fake?.restore();
    fake = null;
  });

  it('ラジオ曲・車両 BGM は遅延読み込み、効果音とタイトル BGM は起動時に読み込む', () => {
    expect(isLazyAudioKey(TRACK_KIRAKIRA)).toBe(true);
    expect(isLazyAudioKey('bgm/catch_the_fire')).toBe(true);
    expect(isLazyAudioKey('bgm/甘露で決まり！夢の高収入ライフ')).toBe(true);
    expect(isLazyAudioKey('bgm/title_theme')).toBe(false);
    expect(isLazyAudioKey('sfx/radio_static')).toBe(false);
  });

  it('起動時の一括読み込みではラジオ曲を取得しない', async () => {
    fake = installFakeAudio();
    const audio = new AudioEngine();
    audio.unlock();
    await flushPromises();
    expect(fake.fetched).toContain(RADIO_STATIC_URL);
    expect(fake.fetched).toContain('assets/bgm/title_theme.ogg');
    expect(fake.fetched.some((u) => u.includes('radio_kirakira') || u.includes('catch_the_fire'))).toBe(false);
  });

  it.each([false, true])('事前読み込みした効果音を再取得せずに再生する（初期化済み: %s）', async (unlocked) => {
    fake = installFakeAudio();
    const audio = new AudioEngine();
    if (unlocked) {
      vi.stubGlobal('fetch', undefined);
      try {
        audio.unlock();
      } finally {
        vi.unstubAllGlobals();
      }
    }

    await audio.preloadNonBgmAssets();
    const clickUrl = 'assets/sfx/ui_click.wav';
    expect(fake.fetched).toContain(clickUrl);
    expect(fake.fetched.filter((url) => url.startsWith('assets/bgm/'))).toEqual(['assets/bgm/title_theme.ogg']);

    if (!unlocked) {
      audio.unlock();
      await audio.preloadAssets();
    }
    audio.playUiClick();
    expect(fake.sources.at(-1)).toMatchObject({ buffer: { url: clickUrl }, started: true });
    expect(fake.fetched.filter((url) => url === clickUrl)).toHaveLength(1);
  });

  it('選局範囲外では現在の局を維持し、0 でラジオをオフにする', () => {
    const audio = new AudioEngine();
    const station = audio.selectRadioStation(1);
    expect(audio.selectRadioStation(-1)).toBe(station);
    expect(audio.selectRadioStation(RADIO_STATIONS.length)).toBe(station);
    expect(audio.getCurrentStation()).toBe(station);
    expect(audio.selectRadioStation(0).id).toBe('off');
  });

  it.each([
    { speed: 4, braking: true, latSpeed: 0, skid: false, squeal: false },
    { speed: 8, braking: true, latSpeed: 0, skid: true, squeal: false },
    { speed: 8.01, braking: true, latSpeed: 0, skid: true, squeal: true },
    { speed: 8, braking: true, latSpeed: 5.49, skid: true, squeal: false },
    { speed: 8, braking: true, latSpeed: 5.5, skid: true, squeal: true },
    { speed: 6, braking: false, latSpeed: 5.5, skid: false, squeal: false },
    { speed: 6.01, braking: false, latSpeed: 5.5, skid: true, squeal: true },
  ])('車速 $speed m/s、横滑り $latSpeed m/s、ブレーキ $braking のスキッド音', (testCase) => {
    fake = installFakeAudio();
    const audio = new AudioEngine();
    audio.unlock();
    const { speed, braking, latSpeed, skid, squeal } = testCase;
    audio.updateEngine(true, speed, 1, 0.016, undefined, { braking, latSpeed });
    expect((audio['skidGain']?.gain.value ?? 0) > 0).toBe(skid);
    expect((audio['skidSquealGain']?.gain.value ?? 0) > 0).toBe(squeal);
  });

  it('選局した局の曲をその時に取得し、読み込むまではラジオノイズを流して、読み込んだら曲に切り替える', async () => {
    fake = installFakeAudio((url) => url.includes('radio_kirakira'));
    const audio = new AudioEngine();
    audio.unlock();
    await flushPromises();
    // ラジオはラジオ車へ乗車 (enterVehicleRadio) しているときだけ鳴る (env_water_grass_and_emergency_vfx_spec §6)
    audio.enterVehicleRadio('sedan_1', () => 0);
    audio.selectRadioStation(1);
    audio.updateEngine(true, 10, 1, 0.016, 'sedan');
    audio.updateEngine(true, 10, 1, 0.016, 'sedan');
    expect(fake.fetched.filter((u) => u.includes('radio_kirakira'))).toHaveLength(1);
    /** @returns 現在ループ再生中の音源一覧 */
    const playing = () => (fake?.sources ?? []).filter((s) => s.started && !s.stopped && s.loop);
    // 読み込み中はワンショットSEではなくプロシージャル生成されたシームレスノイズバッファをループ再生する
    const staticSources = playing().filter((s) => s.buffer && s.buffer.url === undefined);
    expect(staticSources.length).toBeGreaterThan(0);
    expect(playing().some((s) => s.buffer?.url === RADIO_STATIC_URL)).toBe(false);
    expect(playing().some((s) => s.buffer?.url?.includes('radio_kirakira'))).toBe(false);

    fake.release('assets/bgm/radio_kirakira.ogg');
    await flushPromises();
    audio.updateEngine(true, 10, 1, 0.016, 'sedan');
    expect(playing().some((s) => s.buffer?.url?.includes('radio_kirakira'))).toBe(true);
    // ロード待ちノイズのループソースは停止される
    expect(staticSources.every((s) => s.stopped)).toBe(true);
  });

  it('車両 BGM は聞こえる距離に入ったら取得して、読み込み後に距離に応じた音量でループ再生する', async () => {
    fake = installFakeAudio((url) => url.includes('radio_curiosity'));
    const audio = new AudioEngine();
    audio.unlock();
    await flushPromises();
    /** 空間環境音を更新する */
    const play = (): void => {
      audio.updateSpatialAmbience({
        inGame: true,
        inVehicle: false,
        sirenType: 'none',
        sirenDistance: Infinity,
        trainActive: false,
        trainSpeed: 0,
        trainDistance: Infinity,
        vehicleMusic: [{ track: TRACK_CURIOSITY, gain: 0.3, pan: 0 }],
      });
    };
    play();
    expect(fake.fetched.filter((u) => u.includes('radio_curiosity'))).toHaveLength(1);
    fake.release('assets/bgm/radio_curiosity.ogg');
    await flushPromises();
    play();
    const loops = fake.sources.filter(
      (s) => s.started && !s.stopped && s.loop && s.buffer?.url?.includes('radio_curiosity'),
    );
    expect(loops).toHaveLength(1);
    // 範囲外になったら止める
    audio.updateSpatialAmbience({
      inGame: true,
      inVehicle: false,
      sirenType: 'none',
      sirenDistance: Infinity,
      trainActive: false,
      trainSpeed: 0,
      trainDistance: Infinity,
      vehicleMusic: [],
    });
    expect(loops[0].stopped).toBe(true);
  });

  it('randomStart が true の車両 BGM は曲中のランダムな再生位置から開始し、false/未指定なら先頭から開始する', async () => {
    fake = installFakeAudio();
    const audio = new AudioEngine();
    audio.unlock();
    await flushPromises();

    const randSpy = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    try {
      audio.updateSpatialAmbience({
        inGame: true,
        inVehicle: false,
        sirenType: 'none',
        sirenDistance: Infinity,
        trainActive: false,
        trainSpeed: 0,
        trainDistance: Infinity,
        vehicleMusic: [
          { track: TRACK_CURIOSITY, gain: 0.3, pan: 0, randomStart: true },
          { track: TRACK_KIRAKIRA, gain: 0.3, pan: 0, randomStart: false },
        ],
      });
      await flushPromises();
      audio.updateSpatialAmbience({
        inGame: true,
        inVehicle: false,
        sirenType: 'none',
        sirenDistance: Infinity,
        trainActive: false,
        trainSpeed: 0,
        trainDistance: Infinity,
        vehicleMusic: [
          { track: TRACK_CURIOSITY, gain: 0.3, pan: 0, randomStart: true },
          { track: TRACK_KIRAKIRA, gain: 0.3, pan: 0, randomStart: false },
        ],
      });

      const randomLoops = fake.sources.filter(
        (s) => s.started && !s.stopped && s.loop && s.buffer?.url?.includes('radio_curiosity'),
      );
      const normalLoops = fake.sources.filter(
        (s) => s.started && !s.stopped && s.loop && s.buffer?.url?.includes('radio_kirakira'),
      );
      expect(randomLoops).toHaveLength(1);
      expect(randomLoops[0].startOffset).toBeCloseTo(15, 5);
      expect(normalLoops).toHaveLength(1);
      expect(normalLoops[0].startOffset ?? 0).toBe(0);
    } finally {
      randSpy.mockRestore();
    }
  });
});
