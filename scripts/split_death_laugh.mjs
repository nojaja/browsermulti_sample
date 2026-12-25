/**
 * 笑い声の元 mp3 から player_death_laugh_1〜4.wav を切り出す。
 * 使い方: node scripts/split_death_laugh.mjs [番号...]（省略時は 4 本すべて）
 * 音量の正規化は assets:generate（generate_audio_assets.mjs）が行うため、ここでは元の音量のまま書き出す。
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import { readWav, writeWav } from './lib/audio_pipeline.mjs';

const SAMPLE_RATE = 22050;
const FADE_SEC = 0.01;
const AUDIO_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets_src', 'audio');
const SOURCE_MP3 = path.join(AUDIO_DIR, 'chieuk-laugh-like-crazy-257881.mp3');

/** 元 mp3 上の切り出し区間（秒） */
export const DEATH_LAUGH_CLIPS = [
  { index: 1, startSec: 0.68, endSec: 2.82 },
  // 4.50〜5.56 秒は叩く音なので、その後の笑い声から始める
  { index: 2, startSec: 5.58, endSec: 7.2 },
  { index: 3, startSec: 7.44, endSec: 10.5 },
  { index: 4, startSec: 10.78, endSec: 14.3 },
];

/**
 * 区間を取り出し、両端に短いフェードを掛けて切り口のノイズを防ぐ
 * @param {Float32Array} samples 元音源
 * @param {{ startSec: number, endSec: number }} clip 切り出し区間
 * @param {number} sampleRate サンプルレート
 * @returns {Float32Array} 切り出した音声
 */
export function cutClip(samples, clip, sampleRate) {
  const out = samples.slice(Math.round(clip.startSec * sampleRate), Math.round(clip.endSec * sampleRate));
  const fade = Math.min(Math.round(FADE_SEC * sampleRate), Math.floor(out.length / 2));
  for (let i = 0; i < fade; i++) {
    out[i] *= i / fade;
    out[out.length - 1 - i] *= i / fade;
  }
  return out;
}

/**
 * 元 mp3 を 22050Hz モノラルへデコードする
 * @returns {Float32Array} デコードした音声
 */
function decodeSource() {
  if (!ffmpegPath) throw new Error('ffmpeg-static が見つかりません');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'laugh-'));
  try {
    const tmp = path.join(dir, 'decoded.wav');
    execFileSync(ffmpegPath, ['-y', '-loglevel', 'error', '-i', SOURCE_MP3, '-vn', '-ac', '1', '-ar', String(SAMPLE_RATE), '-c:a', 'pcm_s16le', tmp], {
      stdio: 'inherit',
    });
    return readWav(tmp).samples;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * 指定番号の WAV を assets_src/audio/ へ書き出す
 * @param {number[]} indexes 書き出す番号（空なら全部）
 */
function main(indexes) {
  const clips = DEATH_LAUGH_CLIPS.filter((c) => indexes.length === 0 || indexes.includes(c.index));
  if (clips.length === 0) throw new Error('番号は 1〜4 で指定してください');
  const source = decodeSource();
  for (const clip of clips) {
    const outPath = path.join(AUDIO_DIR, `player_death_laugh_${clip.index}.wav`);
    writeWav(outPath, cutClip(source, clip, SAMPLE_RATE), SAMPLE_RATE, 1);
    console.log(`${path.basename(outPath)}: ${clip.startSec}〜${clip.endSec} 秒`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2).map(Number));
}
