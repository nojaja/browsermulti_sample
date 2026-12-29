import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import {
  createRng,
  makeSeamlessLoop,
  normalizeToLufs,
  readWav,
  writeWav,
} from './lib/audio_pipeline.mjs';

const SAMPLE_RATE = 22050;
const SE_TARGET_LUFS = -12;

/**
 * assets_src/audio/ から変換・コピーする外部 SE の一覧（ライセンス台帳の行も兼ねる）
 * mode: normalize_wav = WAV を -12 LUFS へ正規化、normalize_mp3 = mp3 をデコードして -12 LUFS・22050Hz モノラル WAV へ、copy = そのままコピー
 */
export const EXTERNAL_SE_ASSETS = [
  ...[1, 2, 3, 4].map((idx) => ({
    relPath: `assets/sfx/player_death_laugh_${idx}.wav`,
    srcFile: `player_death_laugh_${idx}.wav`,
    mode: 'normalize_wav',
    sourceName: 'Pixabay (Laugh Like Crazy)',
    sourceUrl: 'https://pixabay.com/ja/sound-effects/%E4%BA%BA-laugh-like-crazy-257881/',
    author: 'chieuk',
    licenseType: 'Pixabay Content License',
    attributionRequired: 'false',
    modificationAllowed: 'true',
    notes: `Player kill/death laugh SFX variation ${idx}/4 (Split & Normalized -12 LUFS, 22050Hz Mono WAV)`,
  })),
  {
    relPath: 'assets/sfx/vehicle_run_over.mp3',
    srcFile: 'universfield-wet-splat-impact-567197.mp3',
    mode: 'copy',
    sourceName: 'Pixabay (Wet Splat Impact)',
    sourceUrl: 'https://pixabay.com/ja/sound-effects/%E6%98%A0%E7%94%BB%E3%81%A8%E7%89%B9%E6%AE%8A%E5%8A%B9%E6%9E%9C-wet-splat-impact-567197/',
    author: 'Universfield',
    licenseType: 'Pixabay Content License',
    attributionRequired: 'false',
    modificationAllowed: 'true',
    notes: 'NPC/player vehicle run-over impact SFX (MP3)',
  },
  // shadow_sfx_and_casual_controls_spec §2.1
  {
    relPath: 'assets/sfx/rocket_loop.wav',
    srcFile: 'freesound_community-rocket-loop-99748.mp3',
    mode: 'normalize_mp3',
    sourceName: 'Pixabay (Rocket Loop)',
    sourceUrl: 'https://pixabay.com/ja/sound-effects/%E6%98%A0%E7%94%BB%E3%81%A8%E7%89%B9%E6%AE%8A%E5%8A%B9%E6%9E%9C-rocket-loop-99748/',
    author: 'freesound_community',
    licenseType: 'Pixabay Content License',
    attributionRequired: 'false',
    modificationAllowed: 'true',
    notes: 'Rocket launcher projectile in-flight loop (Normalized -12 LUFS, 22050Hz Mono WAV)',
  },
  {
    relPath: 'assets/sfx/player_blown_scream.wav',
    srcFile: 'universfield-man-pain-scream-567203.mp3',
    mode: 'normalize_mp3',
    sourceName: 'Pixabay (Man Pain Scream)',
    sourceUrl: 'https://pixabay.com/ja/sound-effects/%E4%BA%BA-man-pain-scream-567203/',
    author: 'Universfield',
    licenseType: 'Pixabay Content License',
    attributionRequired: 'false',
    modificationAllowed: 'true',
    notes: 'Player blown up by explosion scream (Normalized -12 LUFS, 22050Hz Mono WAV)',
  },
  {
    relPath: 'assets/sfx/match_start_applause.wav',
    srcFile: 'pwlpl-applause-sound-effect-521104.mp3',
    mode: 'normalize_mp3',
    sourceName: 'Pixabay (Applause Sound Effect)',
    sourceUrl: 'https://pixabay.com/ja/sound-effects/%E6%98%A0%E7%94%BB%E3%81%A8%E7%89%B9%E6%AE%8A%E5%8A%B9%E6%9E%9C-applause-sound-effect-521104/',
    author: 'pwlpl',
    licenseType: 'Pixabay Content License',
    attributionRequired: 'false',
    modificationAllowed: 'true',
    notes: 'Match start applause (Normalized -12 LUFS, 22050Hz Mono WAV)',
  },
  // shadow_sfx_and_casual_controls_spec §2.1。高い金属音を残すため、48kHz の原音のままコピーする
  {
    relPath: 'assets/sfx/mission_complete.wav',
    srcFile: 'register_fast_triplet.wav',
    mode: 'copy',
    sourceName: 'ChatGPT (Register Fast Triplet)',
    sourceUrl: '-',
    author: 'Project Team (ChatGPT generated)',
    licenseType: 'Apache-2.0',
    attributionRequired: 'true',
    modificationAllowed: 'true',
    notes: 'Destination mission complete SFX (48000Hz Stereo WAV, unmodified)',
  },
];

/**
 * assets_src/bgm/*.mp3 から build_bgm.mjs が変換する BGM の一覧（ライセンス台帳用）。曲を追加したらここにも登録する。
 */
export const GEMINI_BGM_ASSETS = [
  { srcFile: 'Full_Throttle.mp3', notes: 'Radio CH4: Full Throttle' },
  { srcFile: 'Keys_to_an_Empty_Hallway.mp3', notes: 'Radio CH5: Keys to an Empty Hallway' },
  { srcFile: 'Midnight_Velocity.mp3', notes: 'Radio CH6: Midnight Velocity' },
  { srcFile: 'No_Return_On_This_Flight.mp3', notes: 'Radio CH7: No Return On This Flight' },
  { srcFile: 'Warehouse_Pressure.mp3', notes: 'Radio CH8: Warehouse Pressure' },
  { srcFile: 'Catch_The_Fire.mp3', notes: 'Radio CH9: Catch The Fire' },
  { srcFile: '甘露で決まり！夢の高収入ライフ.mp3', notes: '宣伝トラック: 甘露で決まり！夢の高収入ライフ' },
].map(({ srcFile, notes }) => ({
  srcFile,
  relPath: `assets/bgm/${path.basename(srcFile, '.mp3').toLowerCase()}.ogg`,
  // 曲ごとに別項目として表示できるよう、出典名に曲名を含める
  sourceName: `Gemini (${notes.slice(notes.indexOf(': ') + 2)})`,
  notes,
}));

/**
 * 配置済み、または assets_src/bgm から変換できる Gemini 生成 BGM の台帳行を作る
 * @param {string} outAssetsDir 例: path.join(ROOT, 'public', 'assets')
 * @returns {Array<Record<string, string>>} 台帳行
 */
function buildGeminiBgmRows(outAssetsDir) {
  const srcBgmDir = path.join(outAssetsDir, '..', '..', 'assets_src', 'bgm');
  return GEMINI_BGM_ASSETS.filter(
    ({ relPath, srcFile }) =>
      fs.existsSync(path.join(outAssetsDir, '..', relPath)) || fs.existsSync(path.join(srcBgmDir, srcFile)),
  ).map(({ relPath, sourceName, notes }) => ({
    asset_path: relPath,
    category: 'bgm',
    source_name: sourceName,
    source_url: '-',
    author: 'Project Team (Gemini generated)',
    license_type: 'Apache-2.0',
    attribution_required: 'true',
    modification_allowed: 'true',
    notes,
  }));
}

/**
 * mp3 を 22050Hz モノラル PCM へデコードし、SE と同じ -12 LUFS へ正規化した WAV を書き出す
 * @param {string} srcPath 変換元 mp3
 * @param {string} outPath 出力 WAV
 */
export function convertMp3ToNormalizedWav(srcPath, outPath) {
  if (!ffmpegPath) throw new Error('ffmpeg-static が見つかりません');
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'se-')), 'decoded.wav');
  execFileSync(ffmpegPath, ['-y', '-loglevel', 'error', '-i', srcPath, '-vn', '-ac', '1', '-ar', String(SAMPLE_RATE), '-c:a', 'pcm_s16le', tmp], {
    stdio: 'inherit',
  });
  const { samples } = readWav(tmp);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  writeWav(outPath, normalizeToLufs(samples, SE_TARGET_LUFS, SAMPLE_RATE), SAMPLE_RATE, 1);
  fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
}

/**
 * drift-33.html 準拠のエンジン音プロファイル定義（スーパーチャージャー・ターボ・バックファイヤーなし）
 * - tone は各プロファイルの代表車両スケール（bodyFactor）込みの排気共鳴スケール
 * - refRpm は排気管共鳴との単音化（死点）を避け、1.5 秒で豊かな倍音・鼓動感が出る基準回転数
 *   ゲーム中は playbackRate = rpm / refRpm で連続変調する。
 */
const ENGINE_WAV_PROFILES = [
  { key: 'kei', cyl: 3, refRpm: 3000, tone: 1.27 * 1.07, rough: 0.13, seed: 101, notes: 'Kei 660cc 3-cyl seamless engine loop' },
  { key: 'sedan', cyl: 4, refRpm: 2200, tone: 0.96 * 0.98, rough: 0.09, seed: 102, notes: 'Sedan/Compact 4-cyl seamless engine loop' },
  { key: 'sports', cyl: 4, refRpm: 2800, tone: 1.16 * 1.02, rough: 0.115, seed: 103, notes: 'Sports 4-cyl seamless engine loop' },
  { key: 'supercar', cyl: 8, refRpm: 3600, tone: 1.23 * 0.99, rough: 0.13, seed: 104, notes: 'Supercar V8 seamless engine loop' },
  { key: 'emergency', cyl: 6, refRpm: 2700, tone: 0.86 * 0.92, rough: 0.12, seed: 105, notes: 'Emergency 6-cyl seamless engine loop' },
  { key: 'truck', cyl: 6, refRpm: 1000, tone: 0.62 * 0.87, rough: 0.24, seed: 106, notes: 'Heavy diesel 6-cyl seamless engine loop' },
  { key: 'bike', cyl: 4, refRpm: 4800, tone: 1.7 * 1.15, rough: 0.085, seed: 107, notes: 'High-rev 4-cyl motorcycle seamless engine loop' },
  { key: 'ev', cyl: 0, refRpm: 4800, tone: 1.0, rough: 0, seed: 108, notes: 'Electric motor seamless whine loop' },
];

const CYLINDER_POWER = [1, 0.84, 0.96, 0.78, 0.89, 0.99, 0.75, 0.91];
/** drift-33.html 原典の内部 DSP サンプルレート（2:1 で SAMPLE_RATE へデシメーションする） */
const SYNTH_INTERNAL_RATE = SAMPLE_RATE * 2;

function createBandpass(freq, q, fs) {
  const tau = 2 * Math.PI;
  const clampedFreq = Math.min(freq, fs * 0.45);
  const r = Math.exp((-Math.PI * clampedFreq) / (q * fs));
  const a = 2 * r * Math.cos((tau * clampedFreq) / fs);
  const b = r * r;
  const gain = (1 - r) * Math.sin((tau * clampedFreq) / fs);
  let y = 0;
  let z = 0;
  return (x) => {
    const p = a * y - b * z + x * gain;
    z = y;
    y = p;
    return p;
  };
}

function createResonancePipe(delaySec, feedback, fs) {
  const buf = new Float32Array(Math.max(2, Math.round(fs * delaySec)));
  let i = 0;
  let y = 0;
  return (x) => {
    y += 0.52 * (buf[i] - y);
    buf[i] = x - feedback * y;
    i = (i + 1) % buf.length;
    return y;
  };
}

/**
 * 波形先頭と最も位相・形状が一致するループ長を探索する（クロスフェード時の位相打ち消しとリズム崩れを防止）。
 * @param {Float32Array} samples 探索対象波形
 * @param {number} targetLen 基準ループ長 [サンプル]
 * @param {number} fadeSamples クロスフェード長 [サンプル]
 * @param {number} searchHalf 探索範囲の片側幅 [サンプル]
 * @returns {number} 最適なループ長 [サンプル]
 */
function findBestLoopLength(samples, targetLen, fadeSamples, searchHalf) {
  const minLen = Math.max(fadeSamples * 2, targetLen - searchHalf);
  const maxLen = Math.min(samples.length - fadeSamples, targetLen + searchHalf);
  let bestLen = targetLen;
  let bestErr = Number.POSITIVE_INFINITY;
  // 2 サンプル刻みで粗探索したあと近傍を 1 サンプル精度で詰める
  for (let cand = minLen; cand <= maxLen; cand += 2) {
    let err = 0;
    for (let i = 0; i < fadeSamples; i += 2) {
      const d = samples[i] - samples[cand + i];
      err += d * d;
    }
    if (err < bestErr) {
      bestErr = err;
      bestLen = cand;
    }
  }
  const refineLo = Math.max(minLen, bestLen - 2);
  const refineHi = Math.min(maxLen, bestLen + 2);
  bestErr = Number.POSITIVE_INFINITY;
  for (let cand = refineLo; cand <= refineHi; cand++) {
    let err = 0;
    for (let i = 0; i < fadeSamples; i++) {
      const d = samples[i] - samples[cand + i];
      err += d * d;
    }
    if (err < bestErr) {
      bestErr = err;
      bestLen = cand;
    }
  }
  return bestLen;
}

/**
 * drift-33.html のプロシージャルエンジン合成ロジックでシームレスループ WAV を生成する
 * （スーパーチャージャー・ターボ・バックファイヤーは除外。44100Hz で原典係数のまま合成し 22050Hz へデシメーション）
 * @param {typeof ENGINE_WAV_PROFILES[number]} profile プロファイル定義
 * @param {number} durationSec ループ秒数
 * @returns {Float32Array}
 */
function synthEngineLoop(profile, durationSec = 1.5) {
  const outRate = SAMPLE_RATE;
  const tau = 2 * Math.PI;
  const targetLen = Math.floor(outRate * durationSec);

  if (profile.cyl === 0) {
    // 電動モーター (EV): 厳密な整数周期で出力するためサンプル末尾と先頭が数学的に完全連続となる
    const buf = new Float32Array(targetLen);
    const cycles = Math.max(1, Math.round((profile.refRpm / 60) * (targetLen / outRate)));
    const f = 5;
    for (let i = 0; i < targetLen; i++) {
      const rotor = (tau * cycles * i) / targetLen;
      buf[i] =
        Math.sin(f * rotor) * 0.47 +
        0.18 * Math.sin(2 * f * rotor) +
        0.25 * Math.sin(rotor * 2) +
        0.15 * Math.sin(f * 3 * rotor);
    }
    return buf;
  }

  const fs = SYNTH_INTERNAL_RATE;
  const { key: type, cyl: count, refRpm: rpm, tone, rough, seed } = profile;
  const rng = createRng(seed);
  const decay = (t) => Math.exp(-1 / (fs * t));
  const tail = createResonancePipe(0.0043 / tone, 0.73, fs);
  const manifold = createResonancePipe(0.00156 / tone, 0.6, fs);
  const bass = createBandpass(107 * tone, 2, fs);
  const body = createBandpass(345 * tone, 3, fs);
  const intake = createBandpass(620 * tone, 2, fs);
  const rasp = createBandpass(1540 * tone, 2.3, fs);
  const fall = decay(0.0015 / tone);
  const fast = decay(0.00032 / tone);
  const wander = 1 - decay(0.007);
  const gas = 0.85;

  let phase = 0.98;
  let fire = 0;
  let edge = 0;
  let cyl = 0;
  let noise = 0;
  let dc = 0;
  let prev = 0;

  // ウォームアップ 0.5 秒 + 位相整合探索とオーバーラップ用の余剰区間を生成
  const fadeSamples = 1024;
  const searchHalf = 1024;
  const rawOutLen = targetLen + searchHalf + fadeSamples;
  const warmup = Math.floor(fs * 0.5);
  const hiLen = rawOutLen * 2;
  const hi = new Float32Array(hiLen);
  for (let i = 0; i < warmup + hiLen; i++) {
    const n = rng();
    noise += wander * (n - noise);
    phase += ((rpm * count) / (120 * fs)) * (1 + noise * 0.13);
    if (phase >= 1) {
      phase -= 1;
      cyl = (cyl + 1) % count;
      const power = CYLINDER_POWER[cyl] * (1 + n * rough);
      fire += power;
      edge += power;
    }
    fire *= fall;
    edge *= fast;
    const flow = fire - edge;
    const pulse = flow * (1 + n * (rough + 0.23 * gas));
    dc += 0.004 * (pulse - dc);
    const x = pulse - dc;
    const m = manifold(x);
    const t = tail(x + 0.56 * m);
    const ex =
      0.62 * x +
      0.65 * t +
      0.35 * m +
      (type === 'kei' ? 1.5 : 2.6) * bass(t) +
      1.8 * body(x) +
      gas * (1.8 * intake(m) + 1.65 * rasp(pulse));
    prev += (0.19 + 0.25 * gas) * (ex - prev);
    const sample = (0.34 + 0.66 * gas) * Math.tanh(prev * 1.85);
    if (i >= warmup) {
      hi[i - warmup] = sample;
    }
  }

  // 4 タップ対称 FIR ローパスで折り返しを抑えつつ 22050Hz へ 2:1 ダウンサンプリング
  const raw = new Float32Array(rawOutLen);
  for (let i = 0; i < rawOutLen; i++) {
    const idx = i * 2;
    const a = hi[Math.max(0, idx - 1)];
    const b = hi[idx];
    const c = hi[Math.min(hiLen - 1, idx + 1)];
    const d = hi[Math.min(hiLen - 1, idx + 2)];
    raw[i] = 0.15 * a + 0.35 * b + 0.35 * c + 0.15 * d;
  }
  const bestLen = findBestLoopLength(raw, targetLen, fadeSamples, searchHalf);
  return makeSeamlessLoop(raw.subarray(0, bestLen + fadeSamples), fadeSamples);
}

function synthPoliceSirenJp(durationSec = 2.4) {
  const fade = 256;
  const len = Math.floor(SAMPLE_RATE * durationSec) + fade;
  const buf = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const cycle = (t / durationSec) * 2 * Math.PI;
    // 日本のパトカー風「ウー」サイレン (430Hz <-> 770Hz)
    const freq = 600 - 170 * Math.cos(cycle);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    buf[i] = Math.sin(phase) * 0.75 + Math.sin(phase * 2) * 0.18 + Math.sin(phase * 3) * 0.07;
  }
  return makeSeamlessLoop(buf, fade);
}

function synthAmbulanceSirenJp(durationSec = 1.3) {
  const fade = 128;
  const len = Math.floor(SAMPLE_RATE * durationSec) + fade;
  const buf = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = (i / SAMPLE_RATE) % durationSec;
    // ピー (960Hz) -> ポー (770Hz)
    const freq = t < durationSec * 0.5 ? 960 : 770;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    // 切り替え時のクリック抑制エンベロープ
    const localT = (t % (durationSec * 0.5)) / (durationSec * 0.5);
    const env = Math.min(1, localT * 25) * Math.min(1, (1 - localT) * 25);
    buf[i] = (Math.sin(phase) * 0.8 + Math.sin(phase * 2) * 0.15) * env;
  }
  return makeSeamlessLoop(buf, fade);
}

function synthVehicleHorn(kind = 'car', durationSec = 0.6) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
  const buf = new Float32Array(len);
  const baseA = kind === 'truck' ? 185 : 415;
  const baseB = kind === 'truck' ? 233 : 523;
  // 厳密な整数サイクルで出力するためループ境界が数学的に完全連続となる
  const cyclesA = Math.max(1, Math.round(baseA * (len / SAMPLE_RATE)));
  const cyclesB = Math.max(1, Math.round(baseB * (len / SAMPLE_RATE)));
  for (let i = 0; i < len; i++) {
    const pA = (2 * Math.PI * cyclesA * i) / len;
    const pB = (2 * Math.PI * cyclesB * i) / len;
    const toneA = Math.sin(pA) * 0.55 + Math.sin(pA * 2) * 0.25 + Math.sin(pA * 3) * 0.12;
    const toneB = Math.sin(pB) * 0.5 + Math.sin(pB * 2) * 0.22 + Math.sin(pB * 3) * 0.1;
    buf[i] = (toneA + toneB) * 0.55;
  }
  return buf;
}

function synthCityAmbience(durationSec = 4.0) {
  const fade = 512;
  const len = Math.floor(SAMPLE_RATE * durationSec) + fade;
  const buf = new Float32Array(len);
  const rng = createRng(909);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < len; i++) {
    const white = rng();
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    const t = i / SAMPLE_RATE;
    const swell = 0.75 + 0.25 * Math.sin((2 * Math.PI * t) / durationSec);
    buf[i] = (b0 + b1 + b2) * swell;
  }
  return makeSeamlessLoop(buf, fade);
}

function synthShot(type) {
  const durations = { pistol: 0.16, smg: 0.11, shotgun: 0.28, rocket: 0.45, flame: 0.22 };
  const dur = durations[type] ?? 0.16;
  const len = Math.floor(SAMPLE_RATE * dur);
  const buf = new Float32Array(len);
  const rng = createRng(type.charCodeAt(0) * 131);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const norm = t / dur;
    if (type === 'pistol') {
      const env = Math.exp(-norm * 14);
      const tone = Math.sin(2 * Math.PI * (240 * Math.exp(-norm * 6) + 55) * t);
      buf[i] = (tone * 0.55 + rng() * 0.45) * env;
    } else if (type === 'smg') {
      const env = Math.exp(-norm * 18);
      const tone = Math.sin(2 * Math.PI * (300 * Math.exp(-norm * 8) + 70) * t);
      buf[i] = (tone * 0.45 + rng() * 0.55) * env;
    } else if (type === 'shotgun') {
      const env = Math.exp(-norm * 8);
      const punch = Math.sin(2 * Math.PI * (150 * Math.exp(-norm * 5) + 40) * t);
      buf[i] = (punch * 0.4 + rng() * 0.7) * env;
    } else if (type === 'rocket') {
      const env = Math.sin(Math.min(1, norm * 6) * (Math.PI / 2)) * Math.exp(-norm * 3.2);
      const whoosh = rng() * (0.6 + 0.4 * Math.sin(2 * Math.PI * 18 * t));
      const sub = Math.sin(2 * Math.PI * 85 * t) * 0.35;
      buf[i] = (whoosh + sub) * env;
    } else {
      // flame
      const env = Math.sin(Math.min(1, norm * 5) * (Math.PI / 2)) * Math.exp(-norm * 3.5);
      buf[i] = rng() * env;
    }
  }
  return buf;
}

function synthExplosion(durationSec = 0.7) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
  const buf = new Float32Array(len);
  const rng = createRng(404);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const norm = t / durationSec;
    const env = Math.exp(-norm * 5.2);
    const sub = Math.sin(2 * Math.PI * (105 * Math.exp(-norm * 4) + 26) * t);
    lp = lp * 0.82 + rng() * 0.18;
    buf[i] = (sub * 0.55 + lp * 0.9) * env;
  }
  return buf;
}

function synthCollision(durationSec = 0.24) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
  const buf = new Float32Array(len);
  const rng = createRng(512);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const norm = t / durationSec;
    const env = Math.exp(-norm * 12);
    const metal =
      Math.sin(2 * Math.PI * 190 * t) * 0.4 +
      Math.sin(2 * Math.PI * 415 * t) * 0.25 +
      Math.sin(2 * Math.PI * 72 * t) * 0.5;
    buf[i] = (metal + rng() * 0.45) * env;
  }
  return buf;
}

function synthPickup(durationSec = 0.22) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
  const buf = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const freq = t < 0.09 ? 587.33 : 880.0; // D5 -> A5
    const localT = t < 0.09 ? t / 0.09 : (t - 0.09) / (durationSec - 0.09);
    const env = Math.exp(-localT * 4.5) * Math.min(1, localT * 30);
    buf[i] = (Math.sin(2 * Math.PI * freq * t) * 0.7 + Math.sin(2 * Math.PI * freq * 2 * t) * 0.2) * env;
  }
  return buf;
}

function synthUiClick(durationSec = 0.06) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
  const buf = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const norm = t / durationSec;
    const env = Math.exp(-norm * 18);
    buf[i] = Math.sin(2 * Math.PI * (920 - 300 * norm) * t) * env;
  }
  return buf;
}

function synthRadioStatic(durationSec = 0.22) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
  const buf = new Float32Array(len);
  const rng = createRng(888);
  for (let i = 0; i < len; i++) {
    const norm = i / len;
    const env = Math.sin(norm * Math.PI);
    buf[i] = rng() * env;
  }
  return buf;
}

function synthPoliceRadioSquelch(durationSec = 0.42) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
  const buf = new Float32Array(len);
  const rng = createRng(999);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    if (t < 0.08) {
      // スクエルチノイズ
      buf[i] = rng() * 0.7;
    } else if (t < 0.22) {
      // 無線確認トーン (1200Hz + 1800Hz)
      buf[i] = (Math.sin(2 * Math.PI * 1200 * t) * 0.4 + Math.sin(2 * Math.PI * 1800 * t) * 0.3) * 0.7 + rng() * 0.1;
    } else if (t > 0.34) {
      buf[i] = rng() * 0.5 * (1 - (t - 0.34) / 0.08);
    } else {
      // 短い搬送波ハム
      buf[i] = rng() * 0.12 + Math.sin(2 * Math.PI * 300 * t) * 0.05;
    }
  }
  return buf;
}

/**
 * 全音声アセットを生成して public/assets/{sfx,bgm} に保存し、マニフェスト行配列を返す
 * @param {string} outAssetsDir 例: path.join(ROOT, 'public', 'assets')
 */
const MUSMUS_FETCH_OPTIONS = {
  headers: {
    accept:
      'text/html,application/xhtml+xml,application/xml;q=0.9,image/jxl,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
    'accept-language': 'ja,en-US;q=0.9,en;q=0.8',
    'cache-control': 'max-age=0',
    priority: 'u=0, i',
    'upgrade-insecure-requests': '1',
  },
  body: null,
  method: 'GET',
};

async function downloadMusMusOgg(url, outFilePath) {
  fs.mkdirSync(path.dirname(outFilePath), { recursive: true });
  const res = await fetch(url, MUSMUS_FETCH_OPTIONS);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.subarray(0, 4).toString('ascii') !== 'OggS') {
    throw new Error(`Downloaded data from ${url} is not a valid Ogg file`);
  }
  fs.writeFileSync(outFilePath, buf);
  return buf.length;
}

export async function generateAllAudioAssets(outAssetsDir) {
  const manifestRows = [];

  const emitSe = (relPath, rawSamples, sourceName, notes) => {
    const normalized = normalizeToLufs(rawSamples, SE_TARGET_LUFS, SAMPLE_RATE);
    const fullPath = path.join(outAssetsDir, '..', relPath);
    writeWav(fullPath, normalized, SAMPLE_RATE, 1);
    manifestRows.push({
      asset_path: relPath,
      category: 'se',
      source_name: sourceName,
      source_url: '-',
      author: 'Project Team',
      license_type: 'Original',
      attribution_required: 'false',
      modification_allowed: 'true',
      notes: `${notes} (Normalized -12 LUFS, 22050Hz Mono WAV)`,
    });
  };

  // --- 効果音 (SE) ---
  for (const profile of ENGINE_WAV_PROFILES) {
    emitSe(
      `assets/sfx/engine_${profile.key}.wav`,
      synthEngineLoop(profile, 1.5),
      'Self-made (Procedural Engine Synth)',
      profile.notes,
    );
  }

  emitSe('assets/sfx/siren_police_jp.wav', synthPoliceSirenJp(2.4), 'Self-made (JP Police Siren Synth)', 'Japanese police car wail siren loop');
  emitSe('assets/sfx/siren_ambulance_jp.wav', synthAmbulanceSirenJp(1.3), 'Self-made (JP Ambulance Siren Synth)', 'Japanese ambulance hi-lo siren loop');
  emitSe('assets/sfx/horn_car.wav', synthVehicleHorn('car', 0.6), 'Self-made (Vehicle Horn Synth)', 'Standard dual-tone car horn loop');
  emitSe('assets/sfx/horn_truck.wav', synthVehicleHorn('truck', 0.8), 'Self-made (Heavy Air Horn Synth)', 'Heavy truck/bus dual-tone air horn loop');
  emitSe('assets/sfx/city_ambience.wav', synthCityAmbience(4.0), 'Self-made (Urban Ambience Synth)', 'Tokyo urban traffic ambience loop');

  emitSe('assets/sfx/shot_pistol.wav', synthShot('pistol'), 'Self-made (Procedural Weapon SFX)', 'Pistol shot');
  emitSe('assets/sfx/shot_smg.wav', synthShot('smg'), 'Self-made (Procedural Weapon SFX)', 'SMG shot');
  emitSe('assets/sfx/shot_shotgun.wav', synthShot('shotgun'), 'Self-made (Procedural Weapon SFX)', 'Shotgun blast');
  emitSe('assets/sfx/shot_rocket.wav', synthShot('rocket'), 'Self-made (Procedural Weapon SFX)', 'Rocket launcher whoosh');
  emitSe('assets/sfx/shot_flame.wav', synthShot('flame'), 'Self-made (Procedural Weapon SFX)', 'Flamethrower burst');

  emitSe('assets/sfx/explosion.wav', synthExplosion(0.7), 'Self-made (Procedural Explosion SFX)', 'Vehicle/Rocket explosion');
  emitSe('assets/sfx/collision.wav', synthCollision(0.24), 'Self-made (Procedural Collision SFX)', 'Vehicle/Wall impact');
  emitSe('assets/sfx/pickup.wav', synthPickup(0.22), 'Self-made (jsfxr-style Synth)', 'Item pickup chime');
  emitSe('assets/sfx/ui_click.wav', synthUiClick(0.06), 'Self-made (jsfxr-style Synth)', 'UI menu click');
  emitSe('assets/sfx/radio_static.wav', synthRadioStatic(0.22), 'Self-made (Radio Tuning Noise)', 'Car radio tuning static');
  emitSe('assets/sfx/police_radio_squelch.wav', synthPoliceRadioSquelch(0.42), 'Self-made (Police Radio SFX)', 'Police dispatch squelch and tone');

  // --- 外部SE (assets_src/audio/ から生成・コピー、または gh-pages 等から復元済みの public/assets/sfx/ を利用) ---
  const srcAudioDir = path.join(outAssetsDir, '..', '..', 'assets_src', 'audio');

  for (const item of EXTERNAL_SE_ASSETS) {
    const fullPath = path.join(outAssetsDir, '..', item.relPath);
    const srcPath = path.join(srcAudioDir, item.srcFile);
    if (fs.existsSync(srcPath)) {
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      if (item.mode === 'normalize_wav') {
        const { samples } = readWav(srcPath);
        const normalized = normalizeToLufs(samples, SE_TARGET_LUFS, SAMPLE_RATE);
        writeWav(fullPath, normalized, SAMPLE_RATE, 1);
      } else if (item.mode === 'normalize_mp3') {
        convertMp3ToNormalizedWav(srcPath, fullPath);
      } else {
        fs.copyFileSync(srcPath, fullPath);
      }
    } else if (fs.existsSync(fullPath)) {
      console.log(`Using existing ${item.relPath} (source file not present)`);
    } else {
      console.warn(`Skipping missing external audio asset: ${item.relPath}`);
      continue;
    }
    manifestRows.push({
      asset_path: item.relPath,
      category: 'se',
      source_name: item.sourceName,
      source_url: item.sourceUrl,
      author: item.author,
      license_type: item.licenseType,
      attribution_required: item.attributionRequired,
      modification_allowed: item.modificationAllowed,
      notes: item.notes,
    });
  }

  // --- BGM / カーラジオ (MusMus OGG ダウンロード) ---
  const musmusTracks = [
    {
      relPath: 'assets/bgm/radio_kirakira.ogg',
      url: 'https://musmus.main.jp/music/ogg/MusMus-BGM-189.ogg',
      notes: 'Radio CH1: キラキラ (Pop / MusMus)',
    },
    {
      relPath: 'assets/bgm/radio_summertime_accel.ogg',
      url: 'https://musmus.main.jp/music/ogg/MusMus-BGM-192.ogg',
      notes: 'Radio CH2: サマータイム・アクセル (Fusion / MusMus)',
    },
    {
      relPath: 'assets/bgm/radio_curiosity.ogg',
      url: 'https://musmus.main.jp/music/ogg/MusMus-BGM-132.ogg',
      notes: 'Radio CH3: キュリオシティ (Organic Jazz / MusMus)',
    },
    {
      relPath: 'assets/bgm/title_theme.ogg',
      url: 'https://musmus.main.jp/music/ogg/MusMus-BGM-191.ogg',
      notes: 'Title BGM "Obsidian Case File" (MusMus)',
    },
  ];

  const allowExternalFetch = process.env.ALLOW_EXTERNAL_ASSET_FETCH === '1';
  for (const track of musmusTracks) {
    const fullPath = path.join(outAssetsDir, '..', track.relPath);
    if (fs.existsSync(fullPath)) {
      console.log(`Using existing ${track.relPath} (skipping external fetch)`);
    } else if (allowExternalFetch) {
      try {
        const bytes = await downloadMusMusOgg(track.url, fullPath);
        console.log(`Downloaded ${track.relPath} (${bytes} bytes) from ${track.url}`);
      } catch (err) {
        console.warn(`Skipping ${track.relPath} (fetch warning: ${err.message})`);
        continue;
      }
    } else {
      console.warn(`Skipping missing external asset ${track.relPath} (external fetch disabled)`);
      continue;
    }
    manifestRows.push({
      asset_path: track.relPath,
      category: 'bgm',
      source_name: 'MusMus',
      source_url: track.url,
      author: 'watson',
      license_type: 'MusMus Free License',
      attribution_required: 'true',
      modification_allowed: 'true',
      notes: track.notes,
    });
  }

  manifestRows.push(...buildGeminiBgmRows(outAssetsDir));
  return manifestRows;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('generate_audio_assets.mjs')) {
  const outDir = path.join(process.cwd(), 'public', 'assets');
  const rows = await generateAllAudioAssets(outDir);
  console.log(`Generated ${rows.length} normalized audio assets.`);
}
