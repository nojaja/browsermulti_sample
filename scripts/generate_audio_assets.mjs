import fs from 'node:fs';
import path from 'node:path';
import {
  createRng,
  makeSeamlessLoop,
  normalizeToLufs,
  readWav,
  writeWav,
} from './lib/audio_pipeline.mjs';

const SAMPLE_RATE = 22050;
const SE_TARGET_LUFS = -12;
const BGM_TARGET_LUFS = -18;

function synthEngineLoop(baseHz, durationSec, harmonicProfile, seed) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
  const buf = new Float32Array(len);
  const rng = createRng(seed);
  // 整数サイクルに丸めてシームレスループ保証
  const cycles = Math.max(1, Math.round(baseHz * durationSec));
  const exactHz = cycles / durationSec;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const phase = 2 * Math.PI * exactHz * t;
    let v = 0;
    for (let h = 0; h < harmonicProfile.length; h++) {
      v += harmonicProfile[h] * Math.sin(phase * (h + 1));
    }
    // わずかな燃焼ノイズ
    v += rng() * 0.04;
    buf[i] = v;
  }
  return makeSeamlessLoop(buf, 256);
}

function synthPoliceSirenJp(durationSec = 2.4) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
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
  return makeSeamlessLoop(buf, 256);
}

function synthAmbulanceSirenJp(durationSec = 1.3) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
  const buf = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    // ピー (960Hz) -> ポー (770Hz)
    const freq = t < durationSec * 0.5 ? 960 : 770;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    // 切り替え時のクリック抑制エンベロープ
    const localT = (t % (durationSec * 0.5)) / (durationSec * 0.5);
    const env = Math.min(1, localT * 25) * Math.min(1, (1 - localT) * 25);
    buf[i] = (Math.sin(phase) * 0.8 + Math.sin(phase * 2) * 0.15) * env;
  }
  return makeSeamlessLoop(buf, 128);
}

function synthVehicleHorn(kind = 'car', durationSec = 0.6) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
  const buf = new Float32Array(len);
  const baseA = kind === 'truck' ? 185 : 415;
  const baseB = kind === 'truck' ? 233 : 523;
  // 整数サイクルに丸めてシームレスループ保証
  const freqA = Math.max(1, Math.round(baseA * durationSec)) / durationSec;
  const freqB = Math.max(1, Math.round(baseB * durationSec)) / durationSec;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const pA = 2 * Math.PI * freqA * t;
    const pB = 2 * Math.PI * freqB * t;
    const toneA = Math.sin(pA) * 0.55 + Math.sin(pA * 2) * 0.25 + Math.sin(pA * 3) * 0.12;
    const toneB = Math.sin(pB) * 0.5 + Math.sin(pB * 2) * 0.22 + Math.sin(pB * 3) * 0.1;
    buf[i] = (toneA + toneB) * 0.55;
  }
  return makeSeamlessLoop(buf, 256);
}

function synthTrainLoop(durationSec = 1.6) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
  const buf = new Float32Array(len);
  const rng = createRng(701);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    // レールジョイント「ガタン・ゴトン」2回/ループ
    const p1 = Math.exp(-Math.pow((t - 0.2) / 0.025, 2));
    const p2 = Math.exp(-Math.pow((t - 0.36) / 0.025, 2));
    const p3 = Math.exp(-Math.pow((t - 1.0) / 0.025, 2));
    const p4 = Math.exp(-Math.pow((t - 1.16) / 0.025, 2));
    const clack = (p1 + p2 + p3 + p4) * (0.6 * Math.sin(2 * Math.PI * 110 * t) + 0.4 * rng());

    // VVVF インバータ風モーター唸り
    const motor =
      0.22 * Math.sin(2 * Math.PI * 185 * t) +
      0.12 * Math.sin(2 * Math.PI * 370 * t) +
      0.06 * Math.sin(2 * Math.PI * 555 * t);

    lp = lp * 0.88 + rng() * 0.12;
    buf[i] = clack * 0.65 + motor * 0.4 + lp * 0.35;
  }
  return makeSeamlessLoop(buf, 256);
}

function synthCityAmbience(durationSec = 4.0) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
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
  return makeSeamlessLoop(buf, 512);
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
 * 16ステップシーケンサーによる BGM / カーラジオ用ループ生成
 */
function synthRadioTrack({ bpm, chords, bassNotes, leadNotes, kickPattern, snarePattern, hatPattern, seed, leadWave = 'saw' }) {
  const steps = 32; // 2小節 (16分音符 x 32)
  const stepSec = 60 / bpm / 4;
  const totalSec = steps * stepSec;
  const len = Math.floor(SAMPLE_RATE * totalSec);
  const buf = new Float32Array(len);
  const rng = createRng(seed);

  for (let s = 0; s < steps; s++) {
    const startIdx = Math.floor(s * stepSec * SAMPLE_RATE);
    const stepLen = Math.floor(stepSec * SAMPLE_RATE);

    const chord = chords[Math.floor(s / 8) % chords.length];
    const bassFreq = bassNotes[s % bassNotes.length];
    const leadFreq = leadNotes[s % leadNotes.length];
    const hasKick = kickPattern[s % kickPattern.length] === 1;
    const hasSnare = snarePattern[s % snarePattern.length] === 1;
    const hasHat = hatPattern[s % hatPattern.length] === 1;

    for (let j = 0; j < stepLen; j++) {
      const idx = startIdx + j;
      if (idx >= len) break;
      const t = j / SAMPLE_RATE;
      const norm = j / stepLen;
      let sample = 0;

      // パッド/コード
      if (chord) {
        let cSum = 0;
        for (const f of chord) {
          cSum += Math.sin(2 * Math.PI * f * (idx / SAMPLE_RATE));
        }
        sample += (cSum / chord.length) * 0.22;
      }

      // ベース
      if (bassFreq > 0) {
        const bEnv = Math.exp(-norm * 3.5);
        const phase = (bassFreq * (idx / SAMPLE_RATE)) % 1;
        const saw = phase * 2 - 1;
        sample += (saw * 0.35 + Math.sin(2 * Math.PI * bassFreq * (idx / SAMPLE_RATE)) * 0.65) * 0.3 * bEnv;
      }

      // リード
      if (leadFreq > 0) {
        const lEnv = Math.exp(-norm * 3.0) * Math.min(1, norm * 16);
        const gt = idx / SAMPLE_RATE;
        let osc = 0;
        if (leadWave === 'square') {
          osc = Math.sin(2 * Math.PI * leadFreq * gt) >= 0 ? 0.7 : -0.7;
        } else if (leadWave === 'sine') {
          osc = Math.sin(2 * Math.PI * leadFreq * gt);
        } else {
          osc = ((leadFreq * gt) % 1) * 2 - 1;
        }
        sample += osc * 0.22 * lEnv;
      }

      // キック
      if (hasKick) {
        const kEnv = Math.exp(-norm * 10);
        const kFreq = 130 * Math.exp(-norm * 12) + 45;
        sample += Math.sin(2 * Math.PI * kFreq * t) * 0.55 * kEnv;
      }

      // スネア
      if (hasSnare) {
        const sEnv = Math.exp(-norm * 11);
        sample += (rng() * 0.6 + Math.sin(2 * Math.PI * 190 * t) * 0.3) * 0.35 * sEnv;
      }

      // ハイハット
      if (hasHat) {
        const hEnv = Math.exp(-norm * 18);
        sample += rng() * 0.16 * hEnv;
      }

      buf[idx] += sample;
    }
  }
  return makeSeamlessLoop(buf, 256);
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

  const emitBgm = (relPath, rawSamples, sourceName, notes, meta = {}) => {
    const normalized = normalizeToLufs(rawSamples, BGM_TARGET_LUFS, SAMPLE_RATE);
    const fullPath = path.join(outAssetsDir, '..', relPath);
    writeWav(fullPath, normalized, SAMPLE_RATE, 1);
    manifestRows.push({
      asset_path: relPath,
      category: 'bgm',
      source_name: sourceName,
      source_url: meta.sourceUrl ?? '-',
      author: meta.author ?? 'Project Team',
      license_type: meta.licenseType ?? 'Original',
      attribution_required: meta.attributionRequired ?? 'false',
      modification_allowed: 'true',
      notes: `${notes} (Normalized -18 LUFS, Mono Radio Stream WAV)`,
    });
  };

  // --- 効果音 (SE) ---
  emitSe('assets/sfx/engine_sedan.wav', synthEngineLoop(58, 1.5, [0.55, 0.3, 0.18, 0.1, 0.05], 11), 'Self-made (Procedural Engine Synth)', 'Sedan/Compact seamless engine loop');
  emitSe('assets/sfx/engine_sports.wav', synthEngineLoop(82, 1.5, [0.45, 0.35, 0.25, 0.18, 0.12, 0.08], 12), 'Self-made (Procedural Engine Synth)', 'Sports car seamless engine loop');
  emitSe('assets/sfx/engine_truck.wav', synthEngineLoop(40, 1.5, [0.65, 0.32, 0.22, 0.15, 0.09], 13), 'Self-made (Procedural Engine Synth)', 'Truck/Heavy vehicle seamless engine loop');
  emitSe('assets/sfx/engine_emergency.wav', synthEngineLoop(64, 1.5, [0.5, 0.32, 0.2, 0.12, 0.06], 14), 'Self-made (Procedural Engine Synth)', 'Emergency vehicle seamless engine loop');

  emitSe('assets/sfx/siren_police_jp.wav', synthPoliceSirenJp(2.4), 'Self-made (JP Police Siren Synth)', 'Japanese police car wail siren loop');
  emitSe('assets/sfx/siren_ambulance_jp.wav', synthAmbulanceSirenJp(1.3), 'Self-made (JP Ambulance Siren Synth)', 'Japanese ambulance hi-lo siren loop');
  emitSe('assets/sfx/horn_car.wav', synthVehicleHorn('car', 0.6), 'Self-made (Vehicle Horn Synth)', 'Standard dual-tone car horn loop');
  emitSe('assets/sfx/horn_truck.wav', synthVehicleHorn('truck', 0.8), 'Self-made (Heavy Air Horn Synth)', 'Heavy truck/bus dual-tone air horn loop');
  emitSe('assets/sfx/train_loop.wav', synthTrainLoop(1.6), 'Self-made (Yamanote Train Synth)', 'Railway joint clack and motor loop');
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

  // --- 外部SE: プレイヤー撃破時の笑い声 (Pixabay chieuk - Laugh Like Crazy, 4分割済みWAVから-12 LUFS正規化) ---
  const laughClips = [1, 2, 3, 4];
  const srcAudioDir = path.join(outAssetsDir, '..', '..', 'assets_src', 'audio');
  for (const idx of laughClips) {
    const relPath = `assets/sfx/player_death_laugh_${idx}.wav`;
    const fullPath = path.join(outAssetsDir, '..', relPath);
    const srcWav = path.join(srcAudioDir, `player_death_laugh_${idx}.wav`);
    if (fs.existsSync(srcWav)) {
      const { samples } = readWav(srcWav);
      const normalized = normalizeToLufs(samples, SE_TARGET_LUFS, SAMPLE_RATE);
      writeWav(fullPath, normalized, SAMPLE_RATE, 1);
    } else if (fs.existsSync(fullPath)) {
      console.log(`Using existing ${relPath} (source wav not present)`);
    } else {
      console.warn(`Skipping missing external audio asset: ${relPath}`);
      continue;
    }
    manifestRows.push({
      asset_path: relPath,
      category: 'se',
      source_name: 'Pixabay (Laugh Like Crazy)',
      source_url: 'https://pixabay.com/ja/sound-effects/%E4%BA%BA-laugh-like-crazy-257881/',
      author: 'chieuk',
      license_type: 'Pixabay Content License',
      attribution_required: 'false',
      modification_allowed: 'true',
      notes: `Player kill/death laugh SFX variation ${idx}/4 (Split & Normalized -12 LUFS, 22050Hz Mono WAV)`,
    });
  }

  // --- 外部SE: 車両による轢き衝突音 (Pixabay Universfield - Wet Splat Impact) ---
  {
    const relPath = 'assets/sfx/vehicle_run_over.mp3';
    const fullPath = path.join(outAssetsDir, '..', relPath);
    const srcMp3 = path.join(srcAudioDir, 'universfield-wet-splat-impact-567197.mp3');
    if (fs.existsSync(srcMp3)) {
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.copyFileSync(srcMp3, fullPath);
      manifestRows.push({
        asset_path: relPath,
        category: 'se',
        source_name: 'Pixabay (Wet Splat Impact)',
        source_url: 'https://pixabay.com/ja/sound-effects/%E6%98%A0%E7%94%BB%E3%81%A8%E7%89%B9%E6%AE%8A%E5%8A%B9%E6%9E%9C-wet-splat-impact-567197/',
        author: 'Universfield',
        license_type: 'Pixabay Content License',
        attribution_required: 'false',
        modification_allowed: 'true',
        notes: 'NPC/player vehicle run-over impact SFX (MP3)',
      });
    } else if (fs.existsSync(fullPath)) {
      console.log(`Using existing ${relPath} (source mp3 not present)`);
      manifestRows.push({
        asset_path: relPath,
        category: 'se',
        source_name: 'Pixabay (Wet Splat Impact)',
        source_url: 'https://pixabay.com/ja/sound-effects/%E6%98%A0%E7%94%BB%E3%81%A8%E7%89%B9%E6%AE%8A%E5%8A%B9%E6%9E%9C-wet-splat-impact-567197/',
        author: 'Universfield',
        license_type: 'Pixabay Content License',
        attribution_required: 'false',
        modification_allowed: 'true',
        notes: 'NPC/player vehicle run-over impact SFX (MP3)',
      });
    } else {
      console.warn(`Skipping missing external audio asset: ${relPath}`);
    }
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

  emitBgm(
    'assets/bgm/radio_shibuya_fm.wav',
    synthRadioTrack({
      bpm: 112,
      chords: [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 392.0],
      ],
      bassNotes: [130.81, 0, 130.81, 146.83, 110.0, 0, 110.0, 130.81, 87.31, 0, 87.31, 98.0, 98.0, 0, 123.47, 98.0],
      leadNotes: [523.25, 0, 659.25, 587.33, 523.25, 493.88, 440.0, 0, 392.0, 440.0, 523.25, 0, 587.33, 523.25, 493.88, 392.0],
      kickPattern: [1, 0, 0, 0, 1, 0, 0, 0],
      snarePattern: [0, 0, 0, 0, 1, 0, 0, 0],
      hatPattern: [0, 0, 1, 0, 0, 0, 1, 0],
      seed: 101,
      leadWave: 'sine',
    }),
    'Self-made (FM SHIBUYA Synth)',
    'City Pop / Synthwave radio stream'
  );

  emitBgm(
    'assets/bgm/radio_tokyo_synth.wav',
    synthRadioTrack({
      bpm: 128,
      chords: [
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63],
        [196.0, 246.94, 293.66],
        [164.81, 196.0, 246.94],
      ],
      bassNotes: [110, 110, 220, 110, 87.31, 87.31, 174.61, 87.31, 98, 98, 196, 98, 82.41, 82.41, 164.81, 98],
      leadNotes: [440, 523.25, 659.25, 523.25, 440, 523.25, 659.25, 783.99, 392, 493.88, 587.33, 493.88, 329.63, 392, 493.88, 587.33],
      kickPattern: [1, 0, 0, 0, 1, 0, 0, 0],
      snarePattern: [0, 0, 0, 0, 1, 0, 0, 1],
      hatPattern: [1, 0, 1, 0, 1, 0, 1, 1],
      seed: 202,
      leadWave: 'saw',
    }),
    'Self-made (TOKYO SYNTH)',
    'Electro / Synthwave radio stream'
  );

  emitBgm(
    'assets/bgm/radio_shinjuku_rock.wav',
    synthRadioTrack({
      bpm: 140,
      chords: [
        [164.81, 246.94, 329.63],
        [196.0, 293.66, 392.0],
        [220.0, 329.63, 440.0],
        [146.83, 220.0, 293.66],
      ],
      bassNotes: [82.41, 82.41, 82.41, 98, 98, 98, 98, 110, 110, 110, 110, 98, 73.42, 73.42, 82.41, 98],
      leadNotes: [329.63, 0, 392, 440, 493.88, 0, 440, 392, 329.63, 293.66, 329.63, 0, 392, 329.63, 293.66, 246.94],
      kickPattern: [1, 0, 1, 0, 0, 0, 1, 0],
      snarePattern: [0, 0, 0, 0, 1, 0, 0, 0],
      hatPattern: [1, 1, 1, 1, 1, 1, 1, 1],
      seed: 303,
      leadWave: 'square',
    }),
    'Self-made (SHINJUKU ROCK)',
    'Rock radio stream'
  );

  emitBgm(
    'assets/bgm/radio_akiba_lofi.wav',
    synthRadioTrack({
      bpm: 92,
      chords: [
        [293.66, 349.23, 440.0, 523.25],
        [246.94, 293.66, 349.23, 440.0],
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
      ],
      bassNotes: [146.83, 0, 0, 146.83, 123.47, 0, 0, 123.47, 130.81, 0, 0, 130.81, 110.0, 0, 98.0, 110.0],
      leadNotes: [587.33, 0, 523.25, 0, 440.0, 523.25, 0, 392.0, 349.23, 0, 392.0, 440.0, 0, 329.63, 293.66, 0],
      kickPattern: [1, 0, 0, 1, 0, 0, 1, 0],
      snarePattern: [0, 0, 0, 0, 1, 0, 0, 0],
      hatPattern: [1, 0, 1, 0, 1, 0, 1, 0],
      seed: 404,
      leadWave: 'sine',
    }),
    'Self-made (AKIBA LO-FI)',
    'Lo-Fi Hip-Hop radio stream'
  );

  return manifestRows;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('generate_audio_assets.mjs')) {
  const outDir = path.join(process.cwd(), 'public', 'assets');
  const rows = await generateAllAudioAssets(outDir);
  console.log(`Generated ${rows.length} normalized audio assets.`);
}
