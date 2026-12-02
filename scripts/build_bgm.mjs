import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_BGM_DIR = path.join(ROOT, 'assets_src', 'bgm');
const OUT_BGM_DIR = path.join(ROOT, 'public', 'assets', 'bgm');
/** 音量合わせの基準とするラジオ曲 */
const REFERENCE_BGM = path.join(OUT_BGM_DIR, 'radio_kirakira.ogg');
/** 基準曲が無い場合の目標ラウドネス (radio_kirakira.ogg の実測値) */
const FALLBACK_TARGET_LUFS = -8.0;
/** 変換後の True Peak 上限 (dBTP) */
const TARGET_TRUE_PEAK = -1.0;
/** 目標ラウドネスとの許容誤差 (LU) */
const LUFS_TOLERANCE = 0.3;
/** ゲイン補正の最大エンコード回数 */
const MAX_GAIN_PASSES = 4;
/** 既存 .ogg が新しくても再変換する */
const FORCE = process.argv.includes('--force');

/**
 * loudnorm 解析
 * @param {string} filePath 解析対象の音声ファイル
 * @param {string} filter 適用する loudnorm フィルタ文字列
 * @returns {Record<string, string>} loudnorm が出力した JSON 計測値
 */
function measureLoudnorm(filePath, filter) {
  const result = spawnSync(ffmpegPath, ['-hide_banner', '-nostats', '-i', filePath, '-af', filter, '-f', 'null', '-'], {
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    throw new Error(`ffmpeg loudnorm analysis failed: ${filePath}\n${result.stderr}`);
  }
  const match = result.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/);
  if (!match) {
    throw new Error(`loudnorm JSON not found in ffmpeg output: ${filePath}`);
  }
  return JSON.parse(match[0]);
}

/**
 * 目標ラウドネス決定
 * @returns {number} 基準曲の統合ラウドネス (LUFS)
 */
function resolveTargetLufs() {
  if (!fs.existsSync(REFERENCE_BGM)) {
    console.warn(`[build:bgm] reference not found, using ${FALLBACK_TARGET_LUFS} LUFS: ${REFERENCE_BGM}`);
    return FALLBACK_TARGET_LUFS;
  }
  const measured = Number(measureLoudnorm(REFERENCE_BGM, 'loudnorm=print_format=json').input_i);
  if (!Number.isFinite(measured)) {
    throw new Error(`invalid reference loudness: ${REFERENCE_BGM}`);
  }
  console.log(`[build:bgm] target loudness ${measured.toFixed(1)} LUFS (radio_kirakira.ogg)`);
  return measured;
}

function main() {
  fs.mkdirSync(OUT_BGM_DIR, { recursive: true });

  // 1. 旧 .wav ファイルを削除 (廃止)
  for (const file of fs.readdirSync(OUT_BGM_DIR)) {
    if (file.endsWith('.wav')) {
      fs.unlinkSync(path.join(OUT_BGM_DIR, file));
      console.log(`[build:bgm] removed legacy wav: ${file}`);
    }
  }

  // 2. assets_src/bgm/*.mp3 を radio_kirakira.ogg と同じラウドネスへ揃えて .ogg (libvorbis) へ変換
  if (!fs.existsSync(SRC_BGM_DIR)) {
    throw new Error(`assets_src/bgm not found: ${SRC_BGM_DIR}`);
  }
  if (!ffmpegPath) {
    throw new Error('ffmpeg-static binary not found');
  }

  let targetLufs = null;
  const mp3Files = fs.readdirSync(SRC_BGM_DIR).filter((f) => f.toLowerCase().endsWith('.mp3'));
  for (const file of mp3Files) {
    const baseName = path.basename(file, path.extname(file)).toLowerCase();
    const srcPath = path.join(SRC_BGM_DIR, file);
    const outPath = path.join(OUT_BGM_DIR, `${baseName}.ogg`);

    const srcStat = fs.statSync(srcPath);
    if (!FORCE && fs.existsSync(outPath)) {
      const outStat = fs.statSync(outPath);
      if (outStat.mtimeMs >= srcStat.mtimeMs) {
        continue;
      }
    }

    targetLufs ??= resolveTargetLufs();
    const result = encodeNormalized(srcPath, outPath, targetLufs);
    console.log(
      `[build:bgm] converted ${file} -> ${baseName}.ogg ` +
        `(Gemini generated, ${result.sourceLufs.toFixed(1)} -> ${result.outputLufs.toFixed(1)} LUFS, gain +${result.gainDb.toFixed(1)} dB)`,
    );
  }
}

/**
 * ラウドネス正規化エンコード
 * @param {string} srcPath 変換元 mp3
 * @param {string} outPath 出力 ogg
 * @param {number} targetLufs 目標統合ラウドネス (LUFS)
 * @returns {{ sourceLufs: number, outputLufs: number, gainDb: number }} 変換結果
 * @description ゲイン+リミッタで目標ラウドネスへ持ち上げ、リミッタで削れた分は出力を再計測してゲインを補正する。
 *   loudnorm の dynamic モードは大きな持ち上げで目標に届かないため使わない。
 */
function encodeNormalized(srcPath, outPath, targetLufs) {
  const sourceLufs = Number(measureLoudnorm(srcPath, 'loudnorm=print_format=json').input_i);
  const limit = Math.pow(10, TARGET_TRUE_PEAK / 20).toFixed(4);
  let gainDb = targetLufs - sourceLufs;
  let outputLufs = sourceLufs;
  for (let i = 0; i < MAX_GAIN_PASSES; i++) {
    const filter = `volume=${gainDb.toFixed(2)}dB,alimiter=limit=${limit}:level=false:attack=5:release=50`;
    execFileSync(
      ffmpegPath,
      ['-y', '-loglevel', 'error', '-i', srcPath, '-vn', '-af', filter, '-c:a', 'libvorbis', '-q:a', '4', '-ar', '44100', outPath],
      { stdio: 'inherit' },
    );
    outputLufs = Number(measureLoudnorm(outPath, 'loudnorm=print_format=json').input_i);
    const diff = targetLufs - outputLufs;
    if (Math.abs(diff) <= LUFS_TOLERANCE) break;
    gainDb += diff;
  }
  return { sourceLufs, outputLufs, gainDb };
}

main();
