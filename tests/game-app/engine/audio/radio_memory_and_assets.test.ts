import { expect, it } from 'vitest';
import { AUDIO_ASSET_PATHS, AudioEngine, RADIO_STATIONS } from '../../../../src/game-app/engine/audio/AudioEngine';

describe('カーラジオの局・再生位置・アセット', () => {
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
    const connectSpy = {
      /**
       * ノード接続モック
       *
       * 自身を返すことでメソッドチェーンの接続を模擬する。
       * Web Audio API ノード間の接続呼び出しをエラーなく通すために定義。
       * @returns 接続先モックオブジェクト自身
       */
      connect: () => connectSpy,
      gain: { value: 1 },
      frequency: { value: 0 },
      Q: { value: 0 },
      type: 'bandpass',
    };
    const mockCtx = {
      state: 'running',
      sampleRate: 44100,
      currentTime: 0,
      destination: {},
      /**
       * AudioContext 再開モック
       *
       * 即時解決する Promise を返す。
       * unlock 処理内の resume 呼び出しを模擬するために定義。
       * @returns 解決済み Promise
       */
      resume: () => Promise.resolve(),
      /**
       * GainNode 生成モック
       *
       * パラメータ操作および接続メソッドを持つダミー GainNode を返す。
       * ラジオ・エンジン音の音量制御テスト用に定義。
       * @returns ダミー GainNode オブジェクト
       */
      createGain: () => ({
        gain: {
          value: 1,
          /**
           * 目標値スケジュールモック
           *
           * テスト用の空実装。
           * AudioParam.setTargetAtTime 互換のために定義。
           */
          setTargetAtTime: () => {},
        },
        /**
         * 接続モック
         *
         * ダミーの接続先オブジェクトを返す。
         * Web Audio API のノード接続互換のために定義。
         * @returns 接続先モックオブジェクト
         */
        connect: () => connectSpy,
        /**
         * 切断モック
         *
         * テスト用の空実装。
         * AudioNode.disconnect 互換のために定義。
         */
        disconnect: () => {},
      }),
      /**
       * BiquadFilterNode 生成モック
       *
       * フィルタパラメータおよび接続メソッドを持つダミーフィルタノードを返す。
       * エンジン音フィルタ制御のテスト用に定義。
       * @returns ダミー BiquadFilterNode オブジェクト
       */
      createBiquadFilter: () => ({
        type: 'bandpass',
        frequency: {
          value: 0,
          /**
           * 周波数目標値スケジュールモック
           *
           * テスト用の空実装。
           * AudioParam.setTargetAtTime 互換のために定義。
           */
          setTargetAtTime: () => {},
        },
        Q: { value: 0 },
        /**
         * 接続モック
         *
         * ダミーの接続先オブジェクトを返す。
         * Web Audio API のノード接続互換のために定義。
         * @returns 接続先モックオブジェクト
         */
        connect: () => connectSpy,
        /**
         * 切断モック
         *
         * テスト用の空実装。
         * AudioNode.disconnect 互換のために定義。
         */
        disconnect: () => {},
      }),
      /**
       * OscillatorNode 生成モック
       *
       * 発振器パラメータと開始・停止メソッドを持つダミーオシレータを返す。
       * エンジン音のピッチ変調テスト用に定義。
       * @returns ダミー OscillatorNode オブジェクト
       */
      createOscillator: () => ({
        type: 'sawtooth',
        frequency: {
          value: 0,
          /**
           * 周波数目標値スケジュールモック
           *
           * テスト用の空実装。
           * AudioParam.setTargetAtTime 互換のために定義。
           */
          setTargetAtTime: () => {},
        },
        /**
         * 接続モック
         *
         * ダミーの接続先オブジェクトを返す。
         * Web Audio API のノード接続互換のために定義。
         * @returns 接続先モックオブジェクト
         */
        connect: () => connectSpy,
        /**
         * 発振開始モック
         *
         * テスト用の空実装。
         * OscillatorNode.start 互換のために定義。
         */
        start: () => {},
        /**
         * 発振停止モック
         *
         * テスト用の空実装。
         * OscillatorNode.stop 互換のために定義。
         */
        stop: () => {},
        /**
         * 切断モック
         *
         * テスト用の空実装。
         * AudioNode.disconnect 互換のために定義。
         */
        disconnect: () => {},
      }),
      /**
       * AudioBuffer 生成モック
       *
       * チャンネルデータ取得関数を持つダミー AudioBuffer を返す。
       * 無音バッファ生成処理のテスト用に定義。
       * @returns ダミー AudioBuffer オブジェクト
       */
      createBuffer: () => ({
        /**
         * チャンネル波形配列取得モック
         *
         * 44100 サンプル分の空 Float32Array を返す。
         * AudioBuffer.getChannelData 互換のために定義。
         * @returns 空の Float32Array
         */
        getChannelData: () => new Float32Array(44100),
      }),
      /**
       * AudioBufferSourceNode 生成モック
       *
       * 再生開始オフセットを記録できるダミーソースノードを返す。
       * ラジオ再生位置の記憶・復元を検証するために定義。
       * @returns ダミー AudioBufferSourceNode オブジェクト
       */
      createBufferSource: () => ({
        buffer: null,
        loop: false,
        /**
         * 接続モック
         *
         * ダミーの接続先オブジェクトを返す。
         * Web Audio API のノード接続互換のために定義。
         * @returns 接続先モックオブジェクト
         */
        connect: () => connectSpy,
        /**
         * 再生開始モック
         *
         * 指定された再生オフセットが数値であれば検証用配列へ記録する。
         * ラジオの再開位置テストを検証するために定義。
         * @param _when - 再生開始時刻（未使用）
         * @param offset - 再生開始オフセット秒
         */
        start: (_when?: number, offset?: number) => {
          if (typeof offset === 'number') {
            startedOffsets.push(offset);
          }
        },
        /**
         * 再生停止モック
         *
         * テスト用の空実装。
         * AudioBufferSourceNode.stop 互換のために定義。
         */
        stop: () => {},
        /**
         * 切断モック
         *
         * テスト用の空実装。
         * AudioNode.disconnect 互換のために定義。
         */
        disconnect: () => {},
      }),
    };
    const origAudioContext = (globalThis as Record<string, unknown>).AudioContext;
    /**
     * グローバル AudioContext モックコンストラクタ
     *
     * テスト用モックコンテキストインスタンスを返す。
     * AudioEngine が生成する AudioContext を差し替えるために定義。
     * @returns モック AudioContext オブジェクト
     */
    // new で呼ばれるのでアロー関数にしない
    (globalThis as Record<string, unknown>).AudioContext = class {
      /**
       * モック AudioContext インスタンスを返す
       * @returns モックオブジェクト
       */
      constructor() {
        return mockCtx as never;
      }
    };

    try {
      const audio = new AudioEngine();
      audio.unlock();
      const internalBuffers = (audio as unknown as { buffers: Map<string, unknown> }).buffers;
      /** 各ラジオ局の曲を読み込み済みにする（鳴らしていない曲は、メモリ節約のため手放される） */
      const loadAllStations = (): void => {
        for (const st of RADIO_STATIONS) {
          if (st.assetKey) internalBuffers.set(st.assetKey, fakeBuffer);
        }
      };
      loadAllStations();

      // 車両Aに初めて乗る -> ランダムに局と開始時間(0.42 -> 42秒)が選ばれる
      const stA1 = audio.enterVehicleRadio('veh_A', () => 0.42);
      expect(stA1.id).not.toBe('off');
      audio.updateEngine(true, 10, 1, 0.016, 'taxi');
      expect(startedOffsets[0]).toBeCloseTo(42, 1);

      // 5秒間乗車して再生が進む
      audio.updateEngine(true, 10, 1, 5.0, 'taxi');

      // 車両Aから降りる
      audio.exitVehicleRadio('veh_A');

      // 別の車両Bに初めて乗る -> 車両Bは別のランダム選定(0.15 -> 15秒)になる
      loadAllStations();
      const stB = audio.enterVehicleRadio('veh_B', () => 0.15);
      expect(stB.id).not.toBe('off');
      expect(stB.id).not.toBe(stA1.id);
      audio.updateEngine(true, 10, 1, 0.016, 'taxi');
      expect(startedOffsets[1]).toBeCloseTo(15, 1);
      audio.exitVehicleRadio('veh_B');

      // 車両Aに再度乗る -> 前回と同じ局、前回の続き (約47秒付近) から再生される
      loadAllStations();
      const stA2 = audio.enterVehicleRadio('veh_A', () => 0.99);
      expect(stA2.id).toBe(stA1.id);
      audio.updateEngine(true, 10, 1, 0.016, 'taxi');
      expect(startedOffsets[2]).toBeCloseTo(47.016, 1);
    } finally {
      (globalThis as Record<string, unknown>).AudioContext = origAudioContext;
    }
  });

  it('BGM・ラジオのアセットパスは wav ではなく ogg 優先（候補配列の場合は mp3 フォールバック）で定義されている', () => {
    const bgmEntries = Object.entries(AUDIO_ASSET_PATHS).filter(([key]) => key.startsWith('bgm/'));
    expect(bgmEntries.length).toBeGreaterThanOrEqual(8);
    for (const [, candidates] of bgmEntries) {
      const list = Array.isArray(candidates) ? candidates : [candidates];
      expect(list[0].endsWith('.ogg')).toBe(true);
      expect(list.slice(1).every((p) => p.endsWith('.mp3'))).toBe(true);
      expect(list.some((p) => p.endsWith('.wav'))).toBe(false);
    }
  });
});

describe('専用 BGM を持つ車両のラジオ', () => {
  it('spec.music が定義されている車両 (adtruck) は車載ラジオ再生が無効化される', async () => {
    const { VEHICLES } = await import('../../../../src/game-app/game/constants');
    const { isVehicleRadioAllowed } = await import('../../../../src/game-app/engine/audio/VehicleMusic');
    expect(VEHICLES.adtruck.music).toBeDefined();
    expect(isVehicleRadioAllowed(VEHICLES.adtruck)).toBe(false);
    expect(isVehicleRadioAllowed(VEHICLES.taxi)).toBe(true);
  });
});
