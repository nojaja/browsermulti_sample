import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUDIO_ASSET_PATHS, isLazyAudioKey } from '../../../../src/game-app/engine/audio/audioConfig';
import { AudioEngine } from '../../../../src/game-app/engine/audio/AudioEngine';
import { flushPromises } from '../../../helpers/audio/fakeAudio';
import { installTracedAudio, nodeOf, stubAudioFetch, type TracedAudio, type TracedNode } from '../../../helpers/audio/tracedAudio';

const TITLE_THEME = 'title_theme';
/** タイトル曲 */
const TITLE_KEY = 'bgm/title_theme';
/** 試合中に流れる曲 */
const SONG_KEY = 'bgm/full_throttle';
const COLLISION_KEY = 'sfx/collision';

describe('AudioEngine の初期化と出力バス', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;

  beforeEach(() => {
    fake = installTracedAudio();
    audio = new AudioEngine();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    fake.restore();
  });

  it('マスター・BGM・SE の各バスを初期音量で destination へ配線する', () => {
    audio.unlock();
    const ctx = fake.contexts[0];
    const master = nodeOf(audio, 'masterGain');
    expect(master.targets).toEqual([ctx.destination]);
    expect(master.gain.assigned).toEqual([0.6]);
    expect(nodeOf(audio, 'bgmGain').targets).toEqual([master]);
    expect(nodeOf(audio, 'bgmGain').gain.assigned).toEqual([0.5]);
    expect(nodeOf(audio, 'seGain').targets).toEqual([master]);
    expect(nodeOf(audio, 'seGain').gain.assigned).toEqual([0.8]);
  });

  it('無音 1 サンプルの解除再生は初回だけ行い、2 回目の unlock では AudioContext も読み込みも作り直さない', async () => {
    audio.unlock();
    await flushPromises();
    const ctx = fake.contexts[0];
    const fetchedCount = fake.fetched.length;
    expect(fetchedCount).toBeGreaterThan(0);
    const silent = fake.ofKind('source').filter((s) => s.buffer?.length === 1);
    expect(silent).toHaveLength(1);
    expect(silent[0]).toMatchObject({ started: true, targets: [ctx.destination], buffer: { sampleRate: 44100 } });

    audio.unlock();
    await flushPromises();
    expect(fake.contexts).toHaveLength(1);
    expect(audio['ctx']).toBe(ctx);
    expect(fake.ofKind('source').filter((s) => s.buffer?.length === 1)).toHaveLength(1);
    expect(fake.fetched).toHaveLength(fetchedCount);
  });

  it('画面操作のたびに unlock しても、音源の事前読み込みは 1 度だけ始める', () => {
    const preload = vi.spyOn(audio, 'preloadAssets').mockResolvedValue();
    audio.unlock();
    audio.unlock();
    expect(preload).toHaveBeenCalledTimes(1);
  });

  it('停止中の AudioContext だけ resume する', () => {
    const resume = vi.spyOn(globalThis.AudioContext.prototype, 'resume');
    audio.unlock();
    expect(resume).not.toHaveBeenCalled();
    (fake.contexts[0] as unknown as { state: string }).state = 'suspended';
    audio.unlock();
    expect(resume).toHaveBeenCalledTimes(1);
  });

  it('audioSession は ambient 以外のときだけ ambient へ設定する', () => {
    let writes = 0;
    let type = 'ambient';
    const audioSession = {
      /** @returns 現在の種別 */
      get type() {
        return type;
      },
      /** @param v - 設定する種別 */
      set type(v: string) {
        writes++;
        type = v;
      },
    };
    vi.stubGlobal('navigator', { audioSession });
    audio.unlock();
    expect(writes).toBe(0);
    type = 'playback';
    audio.unlock();
    expect(writes).toBe(1);
    expect(type).toBe('ambient');
  });

  it('タイトル BGM は要求があるときだけ BGM バスでループ再生し、停止で切断する', async () => {
    audio.unlock();
    await flushPromises();
    expect(fake.sourcesOf(TITLE_THEME)).toHaveLength(0);

    audio.startMenuBgm();
    await flushPromises();
    const [src] = fake.sourcesOf(TITLE_THEME);
    const gain = src.targets[0] as TracedNode;
    expect(src).toMatchObject({ loop: true, started: true });
    expect(gain.gain.assigned).toEqual([0.22]);
    expect(audio['menuBgmLoop']?.key).toBe(TITLE_KEY);
    expect(gain.targets).toEqual([audio['bgmGain']]);

    audio.stopMenuBgm();
    expect(src).toMatchObject({ stopped: true, disconnected: true });
    expect(gain.disconnected).toBe(true);
    // 試合中はタイトル曲のデコード済みデータを持たず、読み込み直しでも作らない
    expect(audio['buffers'].has(TITLE_KEY)).toBe(false);
    await audio.preloadNonBgmAssets();
    expect(audio['buffers'].has(TITLE_KEY)).toBe(false);
  });

  it('読み込み前に取り消したタイトル BGM は読み込み完了後も再生しない', async () => {
    audio.startMenuBgm();
    audio.stopMenuBgm();
    audio.unlock();
    await flushPromises();
    expect(fake.sourcesOf(TITLE_THEME)).toHaveLength(0);
  });
});

describe('AudioEngine の音量設定', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;

  beforeEach(() => {
    fake = installTracedAudio();
    audio = new AudioEngine();
    audio.unlock();
  });

  afterEach(() => {
    fake.restore();
  });

  it.each([
    [0.5, 0.5],
    [2, 1],
    [-1, 0],
  ])('マスター・BGM・SE 音量 %f を %f にクランプしてバスへ反映する', (input, expected) => {
    audio.setVolume(input);
    audio.setBgmVolume(input);
    audio.setSeVolume(input);
    expect(nodeOf(audio, 'masterGain').gain.value).toBe(expected);
    expect(nodeOf(audio, 'bgmGain').gain.value).toBe(expected);
    expect(nodeOf(audio, 'seGain').gain.value).toBe(expected);
    expect(audio.getBgmVolume()).toBe(expected);
    expect(audio.getSeVolume()).toBe(expected);
  });

  it('ラジオ帯域フィルタの有効状態を切り替えて返す', () => {
    expect(audio.isRadioFilterEnabled()).toBe(true);
    expect(audio.toggleRadioFilter()).toBe(false);
    expect(audio.isRadioFilterEnabled()).toBe(false);
  });
});

describe('AudioEngine の音源読み込み', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;

  beforeEach(() => {
    fake = installTracedAudio();
    audio = new AudioEngine();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    fake.restore();
  });

  it('AudioContext が無いときや未知のキーは取得を始めない', async () => {
    expect(await audio['loadBuffer'](COLLISION_KEY)).toBe(false);
    expect(await audio['loader'].prefetchRawBuffer('sfx/unknown')).toBeNull();
    await audio.preloadAssets();
    expect(fake.fetched).toEqual([]);
  });

  it('AudioContext の作成前は、遅延読み込み以外の音源のバイト列だけを取得しておく', async () => {
    const raw = new ArrayBuffer(8);
    stubAudioFetch(raw);
    await audio.preloadNonBgmAssets();
    const keys = [...audio['loader'].rawAudioCache.keys()];
    expect(keys).toEqual(Object.keys(AUDIO_ASSET_PATHS).filter((key) => !isLazyAudioKey(key)));
    expect(keys).toContain(COLLISION_KEY);
    expect(keys).not.toContain('bgm/radio_kirakira');
    expect(audio['buffers'].size).toBe(0);
  });

  it('事前読み込みは、すべての音源のデコードが終わるまで完了しない', async () => {
    audio.unlock();
    await flushPromises();
    const finish: Array<(loaded: boolean) => void> = [];
    const decoding = new Promise<boolean>((resolve) => finish.push(resolve));
    vi.spyOn(audio as unknown as { loadBuffer(key: string): Promise<boolean> }, 'loadBuffer').mockReturnValue(decoding);
    const done = vi.fn();
    const preload = audio.preloadAssets().then(done);
    await flushPromises();
    expect(done).not.toHaveBeenCalled();
    finish[0](true);
    await preload;
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('fetch が使えない環境では読み込みに失敗するだけで例外を出さない', async () => {
    audio['ensureAudioContext']();
    vi.stubGlobal('fetch', undefined);
    await expect(audio.preloadAssets()).resolves.toBeUndefined();
    expect(await audio['loadBuffer'](COLLISION_KEY)).toBe(false);
  });

  it('デコードには取得したバイト列の複製を渡し、元のバイト列は手放すことのある曲だけ残す', async () => {
    audio['ensureAudioContext']();
    const raw = new ArrayBuffer(8);
    stubAudioFetch(raw);
    const decode = vi.spyOn(globalThis.AudioContext.prototype, 'decodeAudioData');
    expect(await audio['loadBuffer'](COLLISION_KEY)).toBe(true);
    const passed = decode.mock.calls[0][0] as ArrayBuffer;
    expect(passed).not.toBe(raw);
    expect(passed.byteLength).toBe(8);
    expect(audio['loader'].rawAudioCache.has(COLLISION_KEY)).toBe(false);
    expect(await audio['loadBuffer'](SONG_KEY)).toBe(true);
    expect(audio['loader'].rawAudioCache.get(SONG_KEY)).toBe(raw);
  });

  it('同じ音源を同時に求められても、デコードは 1 回だけ行う', async () => {
    audio['ensureAudioContext']();
    const decode = vi.spyOn(globalThis.AudioContext.prototype, 'decodeAudioData');
    expect(await Promise.all([audio['loadBuffer'](COLLISION_KEY), audio['loadBuffer'](COLLISION_KEY)])).toEqual([
      true,
      true,
    ]);
    expect(decode).toHaveBeenCalledTimes(1);
  });

  it('鳴らしていない曲は 10 秒で手放し、2 曲以上あれば長く鳴らしていない方をすぐ手放す', async () => {
    const [older, newer] = [SONG_KEY, 'bgm/catch_the_fire'];
    audio['ensureAudioContext']();
    /** @returns デコード済みデータを持っている曲 */
    const held = () => [older, newer].filter((key) => audio['buffers'].has(key));
    await audio['loadBuffer'](older);
    audio['releaseIdleBgmBuffers'](1);
    audio['releaseIdleBgmBuffers'](1);
    await audio['loadBuffer'](newer);
    // 読み込み終わった直後は、鳴らし始めるまで待つ
    audio['releaseIdleBgmBuffers'](1);
    expect(held()).toEqual([older, newer]);
    audio['releaseIdleBgmBuffers'](1);
    expect(held()).toEqual([newer]);
    audio['releaseIdleBgmBuffers'](8.9);
    expect(held()).toEqual([newer]);
    audio['releaseIdleBgmBuffers'](0.2);
    expect(held()).toEqual([]);
    // 手放した曲は、次に鳴らすときに読み込み直せる
    expect(await audio['loadBuffer'](older)).toBe(true);
  });

  it('乗っている車のラジオで選んでいる曲は手放さず、降りたら手放す', async () => {
    audio['ensureAudioContext']();
    const key = audio.enterVehicleRadio('car', () => 0).assetKey ?? '';
    await audio['loadBuffer'](key);
    for (let i = 0; i < 30; i++) audio['releaseIdleBgmBuffers'](1);
    expect(audio['buffers'].has(key)).toBe(true);
    audio.exitVehicleRadio('car');
    for (let i = 0; i < 12; i++) audio['releaseIdleBgmBuffers'](1);
    expect(audio['buffers'].has(key)).toBe(false);
  });

  it('鳴っている曲と効果音は手放さない', async () => {
    const key = SONG_KEY;
    audio['ensureAudioContext']();
    await audio['loadBuffer'](key);
    await audio['loadBuffer'](COLLISION_KEY);
    audio['syncVehicleMusicLoop']({ track: key, gain: 0.1, pan: 0, randomStart: false });
    for (let i = 0; i < 30; i++) audio['releaseIdleBgmBuffers'](1);
    expect(audio['buffers'].has(key)).toBe(true);
    expect(audio['buffers'].has(COLLISION_KEY)).toBe(true);
  });

  it('デコードに失敗した音源は false を返す', async () => {
    audio['ensureAudioContext']();
    vi.spyOn(globalThis.AudioContext.prototype, 'decodeAudioData').mockRejectedValue(new Error('decode'));
    expect(await audio['loadBuffer'](COLLISION_KEY)).toBe(false);
  });

  it('遅延読み込みの完了・失敗後は読み込み中の記録を消す', async () => {
    audio['ensureAudioContext']();
    expect(audio['requestBuffer'](COLLISION_KEY)).toBe('loading');
    await flushPromises();
    expect(audio['requestBuffer'](COLLISION_KEY)).toBe('loaded');
    stubAudioFetch();
    expect(audio['requestBuffer']('sfx/pickup')).toBe('loading');
    await flushPromises();
    expect(audio['requestBuffer']('sfx/pickup')).toBe('failed');
    expect(audio['loadingKeys'].size).toBe(0);
  });
});

describe('AudioEngine のループ音の一括停止', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;

  const ambience = {
    inGame: true,
    inVehicle: false,
    sirenType: 'police',
    sirenDistance: 10,
    hornActive: true,
    hornDistance: 5,
    train: {
      id: 'train-1',
      speed: 10,
      drive: 'power',
      distance: 10,
      pan: 0,
      structure: { viaduct: true, tunnel: true },
      dtSec: 0.1,
    },
    rocketDistance: 10,
    vehicleMusic: [{ track: 'bgm/catch_the_fire', gain: 0.3, pan: 0 }],
    pedSignal: { signalId: null, mode: 'none', distance: 5, dtSec: 0.1 },
  } as const;

  /**
   * 全ループ音を鳴らした状態にし、鳴っている音源を返す
   * @returns 再生中の音源ノード
   */
  async function startEverything(): Promise<TracedNode[]> {
    audio.unlock();
    await flushPromises();
    audio.enterVehicleRadio('car-1', () => 0);
    audio.updateEngine(true, 10, 1, 0.016, 'taxi', { drifting: true });
    audio.updateSpatialAmbience(ambience);
    await flushPromises();
    audio.updateEngine(true, 10, 1, 0.016, 'taxi', { drifting: true });
    audio.updateSpatialAmbience(ambience);
    const playing = fake.ofKind('source').filter((s) => s.loop && !s.stopped);
    expect(playing.length).toBeGreaterThanOrEqual(10);
    return playing;
  }

  beforeEach(() => {
    fake = installTracedAudio();
    audio = new AudioEngine();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fake.restore();
  });

  it('stopAllGameLoops でエンジン・スキッド・ラジオ・環境音のループをすべて停止・切断する', async () => {
    const playing = await startEverything();
    const lfo = nodeOf(audio['skidVoice']!, 'skidLfo');
    audio.stopAllGameLoops();
    for (const s of playing) {
      expect(s).toMatchObject({ stopped: true, disconnected: true });
    }
    expect(lfo).toMatchObject({ stopped: true, disconnected: true });
    expect(audio['vehicleMusicLoops'].size).toBe(0);
  });

  it('試合外になると環境音・空間ループ音を停止し、歩行者信号の鳴動をリセットする', async () => {
    const playing = await startEverything();
    const reset = vi.spyOn(audio['pedSignalScheduler'] as { reset(): void }, 'reset');
    const spatial = playing.filter((s) =>
      /city_ambience|siren|horn|train|rocket_loop|catch_the_fire/.test(s.buffer?.url ?? ''),
    );
    audio.updateSpatialAmbience({ ...ambience, inGame: false });
    expect(spatial).toHaveLength(5);
    for (const s of spatial) {
      expect(s).toMatchObject({ stopped: true, disconnected: true });
    }
    expect(reset).toHaveBeenCalledTimes(1);
    for (const field of ['ambienceLoop', 'sirenLoop', 'hornLoop', 'rocketLoop']) {
      expect(audio[field as 'sirenLoop']).toBeNull();
    }
  });

  it('歩行者信号の合成器は初回だけ作成して使い回す', async () => {
    await startEverything();
    const synth = audio['pedSignalSynth'];
    expect(synth).not.toBeNull();
    audio.updateSpatialAmbience(ambience);
    expect(audio['pedSignalSynth']).toBe(synth);
  });
});

describe('AudioEngine の AudioContext 作成前の呼び出し', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;

  beforeEach(() => {
    fake = installTracedAudio();
    audio = new AudioEngine();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fake.restore();
  });

  it('作成前の空間音更新は例外を出さず何も鳴らさない', () => {
    expect(() =>
      audio.updateSpatialAmbience({
        inGame: true,
        inVehicle: false,
        sirenType: 'none',
        sirenDistance: Infinity,
        hornActive: true,
        hornDistance: 5,
      }),
    ).not.toThrow();
    expect(fake.nodes).toEqual([]);
  });

  it.each([
    ['衝突音', 'collision', (a: AudioEngine) => a.playCollision(10)],
    ['警察無線', 'police_radio_squelch', (a: AudioEngine) => a.playPoliceRadio()],
    ['轢き音', 'vehicle_run_over', (a: AudioEngine) => a.playVehicleRunOver(5, 10)],
  ])('作成前の%sはクールダウンを消費しない', async (_label, url, play) => {
    vi.spyOn(Date, 'now').mockReturnValue(100_000);
    play(audio);
    audio.unlock();
    await flushPromises();
    play(audio);
    expect(fake.sourcesOf(url)).toHaveLength(1);
  });
});

describe('AudioEngine のエンジン音ノード', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;

  beforeEach(() => {
    fake = installTracedAudio();
    audio = new AudioEngine();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    fake.restore();
  });

  it('エンジン音源があればループ音源をローパス→ゲイン→SE バスへ配線し、降車で停止・切断する', async () => {
    audio.unlock();
    await flushPromises();
    audio.updateEngine(true, 10, 1, 0.016, 'taxi');
    const src = nodeOf(audio, 'engineBufSource');
    const filter = nodeOf(audio, 'engineFilter');
    const gain = nodeOf(audio, 'engineGain');
    expect(src).toMatchObject({ loop: true, started: true, targets: [filter] });
    expect(filter.type).toBe('lowpass');
    expect(filter.targets).toEqual([gain]);
    expect(gain.targets).toEqual([audio['outdoorBus']?.input]);
    expect(nodeOf(audio['outdoorBus']!, 'input').targets).toEqual([audio['seGain']]);
    expect(gain.gain.assigned[0]).toBeCloseTo(0.16);

    audio.updateEngine(false, 0);
    expect(src).toMatchObject({ stopped: true, disconnected: true });
    expect(filter.disconnected).toBe(true);
    expect(gain.disconnected).toBe(true);
    expect(audio['engineBufSource']).toBeNull();
  });

  it('エンジン音源が無ければノコギリ波の発振器で鳴らし、音量は発振器用の基準値を使う', async () => {
    stubAudioFetch();
    audio.unlock();
    await flushPromises();
    audio.updateEngine(true, 10, 1, 0.016, 'taxi');
    const osc = nodeOf(audio, 'engineOsc');
    const gain = nodeOf(audio, 'engineGain');
    expect(osc).toMatchObject({ type: 'sawtooth', started: true, targets: [audio['engineFilter']] });
    expect(gain.gain.assigned[0]).toBeCloseTo(0.06);
    // スロットルオフ時はアイドル側音量（0.48 倍）へ絞られ、スロットルオンで立ち上がる
    expect(gain.gain.calls.at(-1)?.value).toBeCloseTo(0.06 * 0.48);
    audio.updateEngine(true, 10, 1, 0.1, 'taxi', { throttleActive: true });
    expect(gain.gain.calls.at(-1)?.value).toBeGreaterThan(0.06 * 0.6);

    audio.updateEngine(false, 0);
    expect(osc).toMatchObject({ stopped: true, disconnected: true });
  });

  it('最高速度が高い車両ほど同一速度での回転数比に余裕を持ち、高速度域まで回転が伸びる', async () => {
    audio.unlock();
    await flushPromises();
    audio.updateEngine(true, 35, 5, 0.016, 'taxi', { maxSpeed: 60 });
    const wide = nodeOf(audio, 'engineBufSource').playbackRate.value;
    audio.updateEngine(false, 0);
    audio.updateEngine(true, 35, 5, 0.016, 'taxi', { maxSpeed: 40 });
    const narrow = nodeOf(audio, 'engineBufSource').playbackRate.value;
    expect(wide).toBeLessThan(narrow);
  });
});
