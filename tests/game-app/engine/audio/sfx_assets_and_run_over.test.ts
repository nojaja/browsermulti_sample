import fs from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';
import { measureLufs } from '../../../../scripts/lib/audio_pipeline.mjs';
import { AUDIO_ASSET_PATHS, AudioEngine } from '../../../../src/game-app/engine/audio/AudioEngine';
import { WorldState } from '../../../../src/game-app/game/WorldState';
import { findOpenFlatArea } from '../../../helpers/world/openArea';
import { testMatchConfig } from '../../../helpers/world/testMatchConfig';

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

describe('効果音の音量・死亡ボイス・轢き音', () => {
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
    const world = new WorldState(testMatchConfig({ timeLimitSec: 180, maxWantedLevel: 6 }));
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
