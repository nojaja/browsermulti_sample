// @vitest-environment happy-dom
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { convertMp3ToNormalizedWav, EXTERNAL_SE_ASSETS } from '../scripts/generate_audio_assets.mjs';
import { measureLufs } from '../scripts/lib/audio_pipeline.mjs';
import {
  AUDIO_ASSET_PATHS,
  AudioEngine,
  computeRocketLoopGain,
  computeScreamGain,
  isPlayerBlownAirborne,
} from '../src/game-app/engine/audio/AudioEngine';

/**
 * WAV のヘッダ情報と PCM（16bit）
 * @param file WAV ファイル
 * @returns サンプルレート・チャンネル数・サンプル
 */
function readWav(file: string): { sampleRate: number; channels: number; samples: Float32Array } {
  const buf = fs.readFileSync(file);
  const channels = buf.readUInt16LE(22);
  const sampleRate = buf.readUInt32LE(24);
  const dataSize = buf.readUInt32LE(40);
  const samples = new Float32Array(dataSize / 2);
  for (let i = 0; i < samples.length; i++) samples[i] = buf.readInt16LE(44 + i * 2) / 32767;
  return { sampleRate, channels, samples };
}

const ROCKET_KEY = 'sfx/rocket_loop';
const SCREAM_KEY = 'sfx/player_blown_scream';
const APPLAUSE_KEY = 'sfx/match_start_applause';

const NEW_SE = [
  ['freesound_community-rocket-loop-99748.mp3', 'assets/sfx/rocket_loop.wav', ROCKET_KEY],
  ['universfield-man-pain-scream-567203.mp3', 'assets/sfx/player_blown_scream.wav', SCREAM_KEY],
  ['pwlpl-applause-sound-effect-521104.mp3', 'assets/sfx/match_start_applause.wav', APPLAUSE_KEY],
] as const;

/**
 * テスト用のサイン波 MP3 を一時ディレクトリへ生成する（Git 管理外の元 MP3 が無い CI 環境向けフォールバック）。
 * @param dir 出力先ディレクトリ
 * @returns 生成した MP3 ファイルパス
 */
function createSyntheticTestMp3(dir: string): string {
  if (!ffmpegPath) throw new Error('ffmpeg-static が見つかりません');
  const sampleRate = 44100;
  const numSamples = Math.floor(sampleRate * 1.5);
  const wavBuf = Buffer.alloc(44 + numSamples * 2);
  wavBuf.write('RIFF', 0);
  wavBuf.writeUInt32LE(36 + numSamples * 2, 4);
  wavBuf.write('WAVE', 8);
  wavBuf.write('fmt ', 12);
  wavBuf.writeUInt32LE(16, 16);
  wavBuf.writeUInt16LE(1, 20);
  wavBuf.writeUInt16LE(1, 22);
  wavBuf.writeUInt32LE(sampleRate, 24);
  wavBuf.writeUInt32LE(sampleRate * 2, 28);
  wavBuf.writeUInt16LE(2, 32);
  wavBuf.writeUInt16LE(16, 34);
  wavBuf.write('data', 36);
  wavBuf.writeUInt32LE(numSamples * 2, 40);
  for (let i = 0; i < numSamples; i++) {
    const sample = Math.round(Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 16000);
    wavBuf.writeInt16LE(sample, 44 + i * 2);
  }
  const tmpWav = path.join(dir, 'input.wav');
  const tmpMp3 = path.join(dir, 'input.mp3');
  fs.writeFileSync(tmpWav, wavBuf);
  execFileSync(ffmpegPath, ['-y', '-loglevel', 'error', '-i', tmpWav, '-c:a', 'libmp3lame', '-b:a', '128k', tmpMp3], {
    stdio: 'inherit',
  });
  return tmpMp3;
}

describe('Pixabay 効果音の変換 (shadow_sfx_and_casual_controls_spec §2.1)', () => {
  it('外部 SE 一覧に 3 ファイルを mp3 → 正規化 WAV として登録し、再生キーを割り当てる', () => {
    for (const [src, rel, key] of NEW_SE) {
      const item = EXTERNAL_SE_ASSETS.find((a) => a.srcFile === src);
      expect(item, src).toBeDefined();
      expect(item?.relPath).toBe(rel);
      expect(item?.mode).toBe('normalize_mp3');
      expect(item?.licenseType).toBe('Pixabay Content License');
      expect(AUDIO_ASSET_PATHS[key]).toBe(rel);
    }
  });

  // ffmpeg を子プロセスで起動して scripts/ の変換を検査する。mutator は子プロセス内を観測できず
  // src/ のミュータントも検出できないため、mutator 実行時（vitest.mutator.config.ts の MUTATOR_RUN）だけ skip する。
  // 通常の `npm test` では従来どおり実行する。
  it.skipIf(process.env.MUTATOR_RUN === '1')(
    'mp3 を 22050Hz モノラル WAV・-12 LUFS 付近へ変換する',
    () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sfx-'));
      const out = path.join(dir, 'scream.wav');
      const srcCandidate = path.join('assets_src', 'audio', NEW_SE[1][0]);
      const srcMp3 = fs.existsSync(srcCandidate) ? srcCandidate : createSyntheticTestMp3(dir);
      convertMp3ToNormalizedWav(srcMp3, out);
      const wav = readWav(out);
      expect(wav.sampleRate).toBe(22050);
      expect(wav.channels).toBe(1);
      expect(wav.samples.length).toBeGreaterThan(22050);
      expect(measureLufs(wav.samples, wav.sampleRate)).toBeCloseTo(-12, 0);
    },
    60000,
  );
});

describe('効果音の再生条件 (shadow_sfx_and_casual_controls_spec §2.2)', () => {
  it('ロケット飛行音は近いほど大きく、80m で 0', () => {
    expect(computeRocketLoopGain(0)).toBeCloseTo(0.32, 6);
    expect(computeRocketLoopGain(40)).toBeCloseTo(0.16, 6);
    expect(computeRocketLoopGain(80)).toBe(0);
    expect(computeRocketLoopGain(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('吹き飛び悲鳴は 60m 以内で距離減衰', () => {
    expect(computeScreamGain(0)).toBeCloseTo(0.5, 6);
    expect(computeScreamGain(30)).toBeCloseTo(0.25, 6);
    expect(computeScreamGain(60)).toBe(0);
  });

  it('吹き飛び判定: 爆発の吹き飛び中、またはダウン中で地面から 1.2m 以上', () => {
    expect(isPlayerBlownAirborne({ pendingExplosionKill: { attackerId: null }, downed: true, z: 0 }, 0)).toBe(true);
    expect(isPlayerBlownAirborne({ pendingExplosionKill: null, downed: true, z: 2 }, 0.5)).toBe(true);
    expect(isPlayerBlownAirborne({ pendingExplosionKill: null, downed: true, z: 1 }, 0.5)).toBe(false);
    expect(isPlayerBlownAirborne({ pendingExplosionKill: null, downed: false, z: 5 }, 0)).toBe(false);
  });
});

/**
 * 何もしない AudioParam
 * @returns AudioParam モック
 */
function makeParam(): Record<string, unknown> {
  return { value: 0, setTargetAtTime: vi.fn(), setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() };
}

/**
 * AudioNode モック（再生開始したバッファを記録）
 * @param started 記録先
 * @returns ノード
 */
function makeNode(started?: unknown[]): Record<string, unknown> {
  const node: Record<string, unknown> = {
    buffer: null,
    loop: false,
    gain: makeParam(),
    frequency: makeParam(),
    Q: makeParam(),
    pan: makeParam(),
    playbackRate: makeParam(),
    disconnect: vi.fn(),
    stop: vi.fn(),
  };
  node.connect = vi.fn().mockReturnValue(node);
  node.start = vi.fn().mockImplementation(() => started?.push(node));
  return node;
}

const origAudioContext = (globalThis as Record<string, unknown>).AudioContext;
afterEach(() => {
  (globalThis as Record<string, unknown>).AudioContext = origAudioContext;
});

describe('AudioEngine の新しい効果音', () => {
  it('ロケットが近くにあれば飛行音をループ再生し、無くなれば止める。拍手と悲鳴は 1 回鳴らす', () => {
    const started: Array<Record<string, unknown>> = [];
    const ctx = {
      currentTime: 0,
      state: 'running',
      destination: makeNode(),
      resume: vi.fn().mockResolvedValue(undefined),
      createGain: vi.fn().mockImplementation(makeNode),
      createBiquadFilter: vi.fn().mockImplementation(makeNode),
      createStereoPanner: vi.fn().mockImplementation(makeNode),
      createOscillator: vi.fn().mockImplementation(makeNode),
      createDynamicsCompressor: vi.fn().mockImplementation(makeNode),
      createBuffer: vi
        .fn()
        .mockReturnValue({ duration: 1, getChannelData: vi.fn().mockReturnValue(new Float32Array(8)) }),
      createBufferSource: vi.fn().mockImplementation(() => makeNode(started)),
    };
    (globalThis as Record<string, unknown>).AudioContext = class {
      /**
       * モックのコンテキストを返す
       * @returns モック AudioContext
       */
      constructor() {
        // biome-ignore lint/correctness/noConstructorReturn: モックのコンテキストを返すため
        return ctx;
      }
    };
    const audio = new AudioEngine();
    audio.unlock();
    const buffers = (audio as unknown as { buffers: Map<string, unknown> }).buffers;
    const tagged = new Map<string, unknown>();
    for (const [, , key] of NEW_SE) {
      const b = { duration: 2, key };
      buffers.set(key, b);
      tagged.set(key, b);
    }
    /**
     * 指定キーのバッファを再生開始した回数
     * @param key 再生キー
     * @returns 回数
     */
    const starts = (key: string): number => started.filter((n) => n.buffer === tagged.get(key)).length;
    const base = {
      inGame: true,
      inVehicle: false,
      sirenType: 'none' as const,
      sirenDistance: Infinity,
      trainActive: false,
      trainSpeed: 0,
      trainDistance: Infinity,
    };

    audio.updateSpatialAmbience({ ...base, rocketDistance: 20, rocketPan: 0.3 });
    audio.updateSpatialAmbience({ ...base, rocketDistance: 15, rocketPan: 0.2 });
    expect(starts(ROCKET_KEY)).toBe(1);
    const loop = started.find((n) => n.buffer === tagged.get(ROCKET_KEY));
    expect(loop?.loop).toBe(true);
    audio.updateSpatialAmbience({ ...base, rocketDistance: Infinity });
    expect(loop?.stop).toHaveBeenCalled();

    audio.playMatchStartApplause();
    expect(starts(APPLAUSE_KEY)).toBe(1);
    audio.playPlayerBlownScream(10);
    expect(starts(SCREAM_KEY)).toBe(1);
    audio.playPlayerBlownScream(70);
    expect(starts(SCREAM_KEY)).toBe(1);
  });
});
