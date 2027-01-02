import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AudioEngine,
  computeRocketLoopGain,
  computeScreamGain,
  isPlayerBlownAirborne,
} from '../../../../src/game-app/engine/audio/AudioEngine';
import { flushPromises } from '../../../helpers/audio/fakeAudio';
import { installObservedAudio } from '../../../helpers/audio/observedAudio';

describe('素材の読み込みと再生ノードの管理', () => {
  let fake: ReturnType<typeof installObservedAudio>;
  let audio: AudioEngine;

  beforeEach(() => {
    fake = installObservedAudio();
    audio = new AudioEngine();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fake.restore();
  });

  it('タイトル曲の第1候補が失敗しても予備形式で再生し、停止後に再開できる', async () => {
    const original = globalThis.fetch;
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      if (String(url).endsWith('title_theme.ogg')) return Promise.resolve(new Response(null, { status: 503 }));
      return original(url, init);
    });
    audio.startMenuBgm();
    expect(fake.sources).toHaveLength(0);
    audio.unlock();
    await flushPromises();
    const first = fake.sources.at(-1);
    expect(first).toMatchObject({ loop: true, started: true, buffer: { url: 'assets/bgm/title_theme.mp3' } });
    expect(fake.gains.at(-1)?.value).toBeCloseTo(0.22);
    expect(fetch).toHaveBeenCalledWith('assets/bgm/title_theme.ogg');
    audio.startMenuBgm();
    expect(fake.sources.at(-1)).toBe(first);
    audio.stopMenuBgm();
    expect(first?.stopped).toBe(true);
    audio.startMenuBgm();
    await flushPromises();
    expect(fake.sources.at(-1)).not.toBe(first);
  });

  it('ラジオの帯域フィルタを切り替え、曲末をまたいで車を乗り直すと続きから鳴る', async () => {
    audio.unlock();
    await flushPromises();
    audio.enterVehicleRadio('car', () => 0);
    audio.updateEngine(true, 0);
    await flushPromises();
    audio.updateEngine(true, 0, 1, 29.75);
    const radio = audio['radio']['loop'];
    const noise = audio['radio']['noiseGain'];
    expect(radio?.filter).toMatchObject({ type: 'bandpass', frequency: { value: 1150 }, Q: { value: 0.38 } });
    expect(noise?.gain.value).toBeCloseTo(0.012);
    expect(audio.toggleRadioFilter()).toBe(false);
    expect(radio?.filter?.type).toBe('allpass');
    expect(noise?.gain.value).toBe(0);
    expect(audio.toggleRadioFilter()).toBe(true);
    expect(radio?.filter?.type).toBe('bandpass');
    expect(noise?.gain.value).toBeCloseTo(0.012);

    audio.updateEngine(true, 0, 1, 0.5);
    audio.exitVehicleRadio();
    audio.enterVehicleRadio('car', () => 0.9);
    audio.updateEngine(true, 0);
    const radioSources = fake.sources.filter((source) => source.buffer?.url === 'assets/bgm/radio_kirakira.ogg');
    expect(radioSources).toHaveLength(2);
    expect(radioSources[0].stopped).toBe(true);
    expect(radioSources[1].startOffset).toBeCloseTo(0.25);
  });

  it('プロファイル切替と降車でエンジン音・スキッド音のノードを解放する', async () => {
    audio.unlock();
    await flushPromises();
    audio.updateEngine(true, 14, 2, 0.016, 'taxi', { drifting: true, latSpeed: 4 });
    const engine = audio['engineBufSource'];
    const skid = audio['skidVoice']?.skidNoiseSource;
    const lfo = audio['skidVoice']?.skidLfo;
    expect(engine).toBeTruthy();
    expect(skid).toBeTruthy();
    expect(lfo).toBeTruthy();
    const nodes = [
      engine,
      audio['engineGain'],
      audio['engineFilter'],
      skid,
      lfo,
      audio['skidVoice']?.skidLfoGain,
      audio['skidVoice']?.skidBandFilter,
      audio['skidVoice']?.skidFormantA,
      audio['skidVoice']?.skidFormantB,
      audio['skidVoice']?.skidDampingFilter,
      audio['skidVoice']?.skidGain,
      audio['skidVoice']?.skidSquealGain,
    ];
    const disconnects = nodes.map((node) => vi.spyOn(node!, 'disconnect'));
    const stopLfo = vi.spyOn(lfo!, 'stop');
    const firstEngine = fake.sources.find((source) => source.buffer?.url === 'assets/sfx/engine_sedan.wav');
    audio.updateEngine(true, 14, 2, 0.016, 'truck');
    for (const disconnect of disconnects) expect(disconnect).toHaveBeenCalledOnce();
    expect(stopLfo).toHaveBeenCalledOnce();
    expect(firstEngine?.stopped).toBe(true);
    const truck = fake.sources.at(-1);
    expect(truck).toMatchObject({ loop: true, started: true, buffer: { url: 'assets/sfx/engine_truck.wav' } });
    audio.updateEngine(false, 0);
    expect(truck?.stopped).toBe(true);
  });

  it.each([
    { play: 'playCollision', args: [11], gain: 0.14, stopTime: 0.16 },
    { play: 'playVehicleRunOver', args: [25, 13], gain: 0.125, stopTime: 0.15 },
    { play: 'playPoliceRadio', args: [], gain: 0.16, stopTime: 0.26 },
  ] as const)('$play は素材未取得時にノイズで代用する', ({ play, args, gain, stopTime }) => {
    vi.spyOn(Date, 'now').mockReturnValue(10_000);
    audio.unlock();
    audio[play](...args);
    const source = fake.sources.at(-1);
    expect(source).toMatchObject({ started: true, loop: false, buffer: { duration: 2 } });
    expect(source?.stopTime).toBeCloseTo(stopTime, 6);
    expect(fake.gains.at(-1)?.value).toBeCloseTo(gain, 6);
  });
});

describe('空間効果音の再生境界', () => {
  it.each([
    { distance: -1, rocket: 0.32, scream: 0.5 },
    { distance: 30, rocket: 0.2, scream: 0.25 },
    { distance: 60, rocket: 0.08, scream: 0 },
    { distance: 81, rocket: 0, scream: 0 },
    { distance: NaN, rocket: 0, scream: 0 },
  ])('距離 $distance に応じて飛行音と悲鳴の音量を決める', ({ distance, rocket, scream }) => {
    expect(computeRocketLoopGain(distance)).toBeCloseTo(rocket, 5);
    expect(computeScreamGain(distance)).toBeCloseTo(scream, 5);
  });

  it.each([
    { pendingExplosionKill: false, downed: true, z: 11.2, blown: false },
    { pendingExplosionKill: false, downed: true, z: 11.21, blown: true },
    { pendingExplosionKill: false, downed: false, z: 12, blown: false },
    { pendingExplosionKill: true, downed: false, z: 10, blown: true },
  ])('高さ $z、ダウン $downed、爆発判定 $pendingExplosionKill で吹き飛び状態を判定する', ({ blown, ...player }) => {
    expect(isPlayerBlownAirborne(player, 10)).toBe(blown);
  });
});
