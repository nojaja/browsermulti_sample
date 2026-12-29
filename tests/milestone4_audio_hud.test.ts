// @vitest-environment happy-dom
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { measureLufs } from '../scripts/lib/audio_pipeline.mjs';
import {
  AUDIO_ASSET_PATHS,
  AudioEngine,
  computeEnginePitchAndCutoff,
  computeSpatialAttenuationAndPan,
  getEngineSoundProfile,
  getHornSoundProfile,
  RADIO_STATIONS,
} from '../src/game-app/engine/audio/AudioEngine';
import { KillCause } from '../src/game-app/game/rules/GameRules';
import { WorldState } from '../src/game-app/game/WorldState';
import { computeRadarIndicators } from '../src/game-app/ui/RadarIndicator';
import { findOpenFlatArea } from './helpers/openArea';

/**
 * WAV ファイルサンプル読み取り
 *
 * 指定された WAV ファイルからサンプルレートと正規化済み PCM サンプル配列を読み出す。
 * 音声アセットのフォーマット・無音チェックをテストで検証するために定義。
 * @param filePath - 読み取る WAV ファイルの絶対または相対パス
 * @returns サンプルレートと Float32Array 形式の波形サンプル
 */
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

  /**
   * WAV 音声アセットの LUFS レンジ検証
   *
   * 指定された相対パスの WAV ファイルを読み込み、LUFS が期待範囲内にあるかを検証する。
   * テストケース内の複数ループを共通化して認知的複雑度を下げるために定義。
   * @param root - プロジェクトルートディレクトリ
   * @param rel - `public/` 配下の相対パス
   * @param minLufs - 許容下限 LUFS
   * @param maxLufs - 許容上限 LUFS
   * @param required - ファイル実在を必須とするかどうか
   */
  function assertWavLufsInRange(root: string, rel: string, minLufs: number, maxLufs: number, required: boolean): void {
    const full = path.join(root, 'public', rel);
    if (!required && !fs.existsSync(full)) return;
    if (required) {
      expect(fs.existsSync(full), `Missing audio: ${rel}`).toBe(true);
    }
    const { sampleRate, samples } = readWavSamples(full);
    const lufs = measureLufs(samples, sampleRate);
    expect(lufs, `${rel} LUFS`).toBeGreaterThan(minLufs);
    expect(lufs, `${rel} LUFS`).toBeLessThan(maxLufs);
  }

  it('仕様書通り SE (-12 LUFS) が生成・正規化され、BGM (OGG) とともに台帳に登録されている', () => {
    const root = process.cwd();
    const seFiles = [
      'assets/sfx/engine_kei.wav',
      'assets/sfx/engine_sedan.wav',
      'assets/sfx/engine_sports.wav',
      'assets/sfx/engine_supercar.wav',
      'assets/sfx/engine_emergency.wav',
      'assets/sfx/engine_truck.wav',
      'assets/sfx/engine_bike.wav',
      'assets/sfx/engine_ev.wav',
      'assets/sfx/siren_police_jp.wav',
      'assets/sfx/siren_ambulance_jp.wav',
      'assets/sfx/horn_car.wav',
      'assets/sfx/horn_truck.wav',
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
      assertWavLufsInRange(root, rel, -16.0, -10.0, true);
    }

    const externalSeFiles = [
      'assets/sfx/player_death_laugh_1.wav',
      'assets/sfx/player_death_laugh_2.wav',
      'assets/sfx/player_death_laugh_3.wav',
      'assets/sfx/player_death_laugh_4.wav',
    ];
    for (const rel of externalSeFiles) {
      assertWavLufsInRange(root, rel, -16.0, -10.0, false);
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
        expect(credits.some((c) => c.assetPath === rel && c.author === 'chieuk')).toBe(true);
      }
    }
  });

  it('playPlayerDeathLaugh は4種類の事前分割音声からランダムに選択して再生する', () => {
    const startedBuffers: unknown[] = [];
    const origAudioContext = (globalThis as Record<string, unknown>).AudioContext;
    /**
     * テスト用 AudioContext モッククラス
     *
     * プレイヤー死亡笑い声効果音の再生バッファを記録するためのモック。
     * Web Audio API 依存を切り離してテストを実行するために定義。
     */
    class MockAudioContext {
      sampleRate = 22050;
      currentTime = 0;
      destination = {};
      /**
       * GainNode 生成モック
       *
       * エンベロープ操作メソッドを備えたダミー GainNode を返す。
       * 効果音再生時のゲイン制御をエラーなく通すために定義。
       * @returns ダミー GainNode オブジェクト
       */
      createGain() {
        return {
          gain: {
            value: 1,
            /**
             * 即時値設定モック
             *
             * テスト用の空実装。
             * AudioParam.setValueAtTime 互換のために定義。
             */
            setValueAtTime() {},
            /**
             * 指数ランプ遷移モック
             *
             * テスト用の空実装。
             * AudioParam.exponentialRampToValueAtTime 互換のために定義。
             */
            exponentialRampToValueAtTime() {},
            /**
             * 目標値スケジュールモック
             *
             * テスト用の空実装。
             * AudioParam.setTargetAtTime 互換のために定義。
             */
            setTargetAtTime() {},
          },
          /**
           * 接続モック
           *
           * 自身を返してチェーン呼び出しを模擬する。
           * AudioNode.connect 互換のために定義。
           * @returns 自身
           */
          connect() {
            return this;
          },
          /**
           * 切断モック
           *
           * テスト用の空実装。
           * AudioNode.disconnect 互換のために定義。
           */
          disconnect() {},
        };
      }
      /**
       * AudioBuffer 生成モック
       *
       * 指定長さとサンプルレートを持つダミー AudioBuffer を返す。
       * 無音アンロックバッファ生成処理を通すために定義。
       * @param _c - チャンネル数（未使用）
       * @param l - サンプル長
       * @param sr - サンプルレート
       * @returns ダミー AudioBuffer オブジェクト
       */
      createBuffer(_c: number, l: number, sr: number) {
        return {
          length: l,
          sampleRate: sr,
          duration: l / sr,
          /**
           * チャンネル波形配列取得モック
           *
           * 指定長の空 Float32Array を返す。
           * AudioBuffer.getChannelData 互換のために定義。
           * @returns 空の Float32Array
           */
          getChannelData: () => new Float32Array(l),
        };
      }
      /**
       * AudioBufferSourceNode 生成モック
       *
       * 再生開始時に設定されたバッファを検証用配列へ記録するモックノードを返す。
       * ランダム選出された効果音バッファの検証を行うために定義。
       * @returns ダミー AudioBufferSourceNode オブジェクト
       */
      createBufferSource() {
        const node = {
          buffer: null as unknown,
          playbackRate: { value: 1 },
          /**
           * 接続モック
           *
           * ダミーオブジェクトを返す。
           * AudioNode.connect 互換のために定義。
           * @returns ダミーの接続オブジェクト
           */
          connect: () => ({
            /**
             * チェーン接続モック
             *
             * テスト用の空実装。
             * 多段接続呼び出しを通すために定義。
             */
            connect: () => {},
          }),
          /**
           * 再生開始モック
           *
           * ノードに設定されたバッファを startedBuffers へ記録する。
           * どの効果音が再生されたか検証するために定義。
           */
          start: () => {
            startedBuffers.push(node.buffer);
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
      mapId: 'shibuya',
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
    const runOverAssetPath = 'assets/sfx/vehicle_run_over.mp3';
    expect(AUDIO_ASSET_PATHS['sfx/vehicle_run_over']).toBe(runOverAssetPath);
    // 外部SEは .gitignore 対象のため、ローカル配置または gh-pages 復元後のみ実ファイルと credits.json を検証する
    const mp3Path = path.join(process.cwd(), 'public', runOverAssetPath);
    if (fs.existsSync(mp3Path)) {
      expect(fs.statSync(mp3Path).size).toBeGreaterThan(0);
      const creditsPath = path.join(process.cwd(), 'public', 'assets', 'credits.json');
      const credits = JSON.parse(fs.readFileSync(creditsPath, 'utf-8')) as Array<{
        assetPath: string;
        author: string;
      }>;
      expect(credits.some((c) => c.assetPath === runOverAssetPath && c.author === 'Universfield')).toBe(true);
    }

    const origAudioContext = (globalThis as Record<string, unknown>).AudioContext;
    const startedBuffers: unknown[] = [];
    /**
     * テスト用 AudioContext モッククラス
     *
     * 車両轢殺効果音の再生バッファを記録するためのモック。
     * Web Audio API 依存を切り離してテストを実行するために定義。
     */
    class MockAudioContext {
      state = 'running';
      sampleRate = 22050;
      currentTime = 0;
      destination = {};
      /**
       * AudioContext 再開モック
       *
       * 即時解決する Promise を返す。
       * unlock 処理のテストを通すために定義。
       * @returns 解決済み Promise
       */
      resume() {
        return Promise.resolve();
      }
      /**
       * GainNode 生成モック
       *
       * テスト用のダミー GainNode を返す。
       * 効果音再生時の音量制御を通すために定義。
       * @returns ダミー GainNode オブジェクト
       */
      createGain() {
        return {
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
           * 空のオブジェクトを返す。
           * AudioNode.connect 互換のために定義。
           * @returns 空のオブジェクト
           */
          connect: () => ({}),
        };
      }
      /**
       * AudioBuffer 生成モック
       *
       * ダミーの AudioBuffer を返す。
       * アンロック処理用の無音バッファ生成を通すために定義。
       * @returns ダミー AudioBuffer オブジェクト
       */
      createBuffer() {
        return {
          /**
           * チャンネル波形配列取得モック
           *
           * 100 サンプル分の空 Float32Array を返す。
           * AudioBuffer.getChannelData 互換のために定義。
           * @returns 空の Float32Array
           */
          getChannelData: () => new Float32Array(100),
        };
      }
      /**
       * AudioBufferSourceNode 生成モック
       *
       * 再生開始時に設定されたバッファを検証用配列へ記録するモックノードを返す。
       * 車両轢殺効果音が正しく再生されたか検証するために定義。
       * @returns ダミー AudioBufferSourceNode オブジェクト
       */
      createBufferSource() {
        const node = {
          buffer: null as unknown,
          playbackRate: { value: 1 },
          /**
           * 接続モック
           *
           * ソースノード自身を返す。
           * AudioNode.connect 互換のために定義。
           * @returns ダミーソースノード自身
           */
          connect: () => node,
          /**
           * 再生開始モック
           *
           * ノードに設定されたバッファを startedBuffers へ記録する。
           * 再生された効果音バッファを検証するために定義。
           */
          start: () => {
            startedBuffers.push(node.buffer);
          },
          /**
           * 再生停止モック
           *
           * テスト用の空実装。
           * AudioBufferSourceNode.stop 互換のために定義。
           */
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
      mapId: 'shibuya',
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

    // 建物や段差で衝突前に押し戻されない開けた平坦な道路上で轢かせる
    const spot = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 1 });
    expect(spot).not.toBeNull();
    const { x, y } = spot!;
    const v = world.spawnVehicle('taxi', x - 1, y, 0);
    driver.vehicleId = v.id;
    v.driverId = driver.id;
    v.vx = 18;
    v.vy = 0;

    // 車両の進行方向前方（2m 先付近）にプレイヤーとNPC歩行者を配置
    victim.x = x + 1;
    victim.y = y;
    const ped = world.npcManager.spawnPedestrian('civilian', x + 1.2, y + 0.2);

    world.step(0.016);

    expect(world.recentVehicleRunOvers.length).toBeGreaterThanOrEqual(2);
    expect(ped.hp).toBeLessThan(ped.maxHp);
    expect(victim.hp).toBeLessThan(100);
  });
});

describe('Milestone 4: 対戦相手方向矢印 (multiplayer_spec.md 3章・6.2節)', () => {
  it('自機から他プレイヤーへの方向角と距離を算出し、透明化中の相手は除外する', () => {
    const indicators = computeRadarIndicators({ id: 'p1', x: 100, y: 100 }, [
      { id: 'p2', x: 120, y: 100, alive: true, invisTimer: 0, colorIndex: 1, isTagTarget: false },
      { id: 'p3', x: 100, y: 130, alive: true, invisTimer: 10, colorIndex: 2, isTagTarget: true },
      { id: 'p4', x: 80, y: 100, alive: false, invisTimer: 0, colorIndex: 3, isTagTarget: false },
    ]);

    expect(indicators).toHaveLength(1);
    expect(indicators[0].id).toBe('p2');
    expect(indicators[0].angleRad).toBeCloseTo(0, 3);
    expect(indicators[0].distanceMeters).toBeCloseTo(20, 3);
  });
});

describe('BGM/SE 音量ゲインルーティング分離', () => {
  it('他プレイヤー撃破SEや銃声SEは seGain に接続され、ラジオ・タイトルBGMは bgmGain に接続される', () => {
    const origAudioContext = (globalThis as Record<string, unknown>).AudioContext;
    interface MockGainNode {
      id: number;
      gain: {
        value: number;
        setTargetAtTime: () => void;
        setValueAtTime: () => void;
        exponentialRampToValueAtTime: () => void;
      };
      connectedTo: unknown[];
      connect: (dest: unknown) => unknown;
      disconnect: () => void;
    }
    const createdGains: MockGainNode[] = [];

    /**
     * 何もしないモック関数
     */
    const noop = () => {};

    /**
     * 接続先をそのまま返すモック関数
     * @param dest 接続先ノード
     * @returns 接続先ノード
     */
    const passthrough = (dest: unknown) => dest;

    /**
     * 接続先追跡付き GainNode モック生成
     *
     * connect 先を記録して、BGM 用ゲインと SE 用ゲインのどちらに接続されたかを検証するために定義。
     * @returns モック GainNode
     */
    const makeGain = (): MockGainNode => {
      const node: MockGainNode = {
        id: createdGains.length,
        gain: {
          value: 1,
          setTargetAtTime: noop,
          setValueAtTime: noop,
          exponentialRampToValueAtTime: noop,
        },
        connectedTo: [],
        /**
         * 接続先を記録するモック
         * @param dest 接続先ノード
         * @returns 接続先ノード
         */
        connect(dest: unknown) {
          this.connectedTo.push(dest);
          return dest;
        },
        disconnect: noop,
      };
      createdGains.push(node);
      return node;
    };

    /**
     * フィルタノードモック生成
     * @returns モック BiquadFilterNode
     */
    const makePassThrough = () => ({
      type: 'bandpass',
      frequency: { value: 0, setTargetAtTime: noop },
      Q: { value: 0 },
      connect: passthrough,
      disconnect: noop,
    });

    const fakeBuffer = {
      duration: 10,
      /**
       * ダミーチャンネルデータ取得
       * @returns Float32Array サンプル配列
       */
      getChannelData: () => new Float32Array(100),
    };

    const mockCtx = {
      state: 'running',
      sampleRate: 44100,
      currentTime: 0,
      destination: { kind: 'destination' },
      /**
       * AudioContext 再開モック
       * @returns 解決済み Promise
       */
      resume: () => Promise.resolve(),
      createGain: makeGain,
      createBiquadFilter: makePassThrough,
      /**
       * オシレータモック生成
       * @returns モック OscillatorNode
       */
      createOscillator: () => ({
        type: 'sawtooth',
        frequency: { value: 0, setTargetAtTime: noop },
        connect: passthrough,
        start: noop,
        stop: noop,
        disconnect: noop,
      }),
      /**
       * バッファモック生成
       * @returns ダミー AudioBuffer
       */
      createBuffer: () => fakeBuffer,
      /**
       * バッファソースモック生成
       * @returns モック AudioBufferSourceNode
       */
      createBufferSource: () => ({
        buffer: null as unknown,
        loop: false,
        playbackRate: { value: 1 },
        connect: passthrough,
        start: noop,
        stop: noop,
        disconnect: noop,
      }),
    };

    /**
     * AudioContext コンストラクタモック
     * @returns モック AudioContext インスタンス
     */
    (globalThis as Record<string, unknown>).AudioContext = function MockAudioContext() {
      return mockCtx;
    };

    try {
      const audio = new AudioEngine();
      audio.unlock();

      // ensureAudioContext で生成される先頭3つの GainNode: masterGain(0), bgmGain(1), seGain(2)
      const masterGain = createdGains[0];
      const bgmGain = createdGains[1];
      const seGain = createdGains[2];
      expect(masterGain).toBeDefined();
      expect(bgmGain).toBeDefined();
      expect(seGain).toBeDefined();

      audio.setBgmVolume(0.25);
      audio.setSeVolume(0.15);
      expect(bgmGain.gain.value).toBeCloseTo(0.25, 5);
      expect(seGain.gain.value).toBeCloseTo(0.15, 5);

      const buffers = (audio as unknown as { buffers: Map<string, unknown> }).buffers;
      buffers.set('sfx/player_death_laugh_1', fakeBuffer);
      buffers.set('sfx/shot_pistol', fakeBuffer);
      buffers.set('bgm/title_theme', fakeBuffer);
      buffers.set('bgm/radio_kirakira', fakeBuffer);

      // 1. 他プレイヤー撃破時SE -> seGain
      const beforeDeathIdx = createdGains.length;
      audio.playPlayerDeathLaugh(() => 0);
      const deathGain = createdGains[beforeDeathIdx];
      expect(deathGain.connectedTo).toContain(seGain);
      expect(deathGain.connectedTo).not.toContain(bgmGain);

      // 2. 銃声SE -> 街中の音のバス -> seGain
      const outdoorGain = createdGains[3];
      expect(outdoorGain.connectedTo).toContain(seGain);
      const beforeShotIdx = createdGains.length;
      audio.playShot('pistol');
      const shotGain = createdGains[beforeShotIdx];
      expect(shotGain.connectedTo).toContain(outdoorGain);
      expect(shotGain.connectedTo).not.toContain(bgmGain);

      // 3. タイトルBGM -> bgmGain
      const beforeMenuIdx = createdGains.length;
      audio.startMenuBgm();
      const menuGain = createdGains[beforeMenuIdx];
      expect(menuGain.connectedTo).toContain(bgmGain);
      expect(menuGain.connectedTo).not.toContain(seGain);

      // 4. カーラジオ -> bgmGain
      // ラジオはラジオ車へ乗車 (enterVehicleRadio) しているときだけ鳴る (env_water_grass_and_emergency_vfx_spec §6)
      audio.enterVehicleRadio('veh_route', () => 0);
      audio.selectRadioStation(1);
      const beforeRadioIdx = createdGains.length;
      audio.updateEngine(true, 0, 1, 0.016, 'taxi');
      // updateEngine で engineGain (beforeRadioIdx) が生成された後、startRadioBufferLoop で radioLoop の gain が生成される
      const radioGain = createdGains[beforeRadioIdx + 1];
      expect(radioGain.connectedTo).toContain(bgmGain);
      expect(radioGain.connectedTo).not.toContain(seGain);
    } finally {
      (globalThis as Record<string, unknown>).AudioContext = origAudioContext;
    }
  });

  it('spec.music が定義されている車両 (adtruck) は車載ラジオ再生が無効化される', async () => {
    const { VEHICLES } = await import('../src/game-app/game/constants');
    const { isVehicleRadioAllowed } = await import('../src/game-app/engine/audio/VehicleMusic');
    expect(VEHICLES.adtruck.music).toBeDefined();
    expect(isVehicleRadioAllowed(VEHICLES.adtruck)).toBe(false);
    expect(isVehicleRadioAllowed(VEHICLES.taxi)).toBe(true);
  });
});
