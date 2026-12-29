import fs from 'node:fs';
import path from 'node:path';

/**
 * 16-bit PCM WAV ファイルを書き出す
 * @param {string} outPath
 * @param {Float32Array} samples -1.0 .. 1.0
 * @param {number} sampleRate
 * @param {number} numChannels
 */
export function writeWav(outPath, samples, sampleRate = 22050, numChannels = 1) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const bytesPerSample = 2;
  const dataSize = samples.length * bytesPerSample;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // PCM format
  buf.writeUInt16LE(numChannels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * numChannels * bytesPerSample, 28);
  buf.writeUInt16LE(numChannels * bytesPerSample, 32);
  buf.writeUInt16LE(16, 34); // bits per sample
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.writeFileSync(outPath, buf);
}

/**
 * 16-bit PCM WAV ファイルを読み込み、モノラル Float32Array (-1.0 .. 1.0) を返す
 * @param {string} filePath
 * @returns {{ sampleRate: number, samples: Float32Array }}
 */
export function readWav(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error(`Invalid WAV file: ${filePath}`);
  }
  let offset = 12;
  let sampleRate = 22050;
  let numChannels = 1;
  let bitsPerSample = 16;
  let dataOffset = -1;
  let dataSize = 0;

  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    if (id === 'fmt ') {
      numChannels = buf.readUInt16LE(offset + 10);
      sampleRate = buf.readUInt32LE(offset + 12);
      bitsPerSample = buf.readUInt16LE(offset + 22);
    } else if (id === 'data') {
      dataOffset = offset + 8;
      dataSize = size;
      break;
    }
    offset += 8 + size + (size % 2);
  }
  if (dataOffset < 0) {
    throw new Error(`Missing data chunk in WAV: ${filePath}`);
  }
  const bytesPerSample = bitsPerSample / 8;
  const frameCount = Math.floor(dataSize / (bytesPerSample * numChannels));
  const samples = new Float32Array(frameCount);
  for (let i = 0; i < frameCount; i++) {
    let sum = 0;
    for (let ch = 0; ch < numChannels; ch++) {
      const pos = dataOffset + (i * numChannels + ch) * bytesPerSample;
      sum += buf.readInt16LE(pos) / 32768;
    }
    samples[i] = sum / numChannels;
  }
  return { sampleRate, samples };
}

/**
 * 簡易 K-weighting 近似を用いた統合ラウドネス (LUFS) 測定
 * EBU R128 / ITU-R BS.1770 の概算 (-0.691 + 10 * log10(meanSquare))
 * @param {Float32Array} samples
 * @param {number} sampleRate
 * @returns {number} LUFS
 */
export function measureLufs(samples, sampleRate = 22050) {
  if (samples.length === 0) return -100;
  // 簡易ハイシェルフ + ハイパス近似 (100Hz以下を少し減衰、中高域を+2dB程度)
  let sumSq = 0;
  let prevIn = 0;
  let prevHp = 0;
  const rc = 1 / (2 * Math.PI * 80);
  const dt = 1 / sampleRate;
  const alpha = rc / (rc + dt);

  for (let i = 0; i < samples.length; i++) {
    const x = samples[i];
    const hp = alpha * (prevHp + x - prevIn);
    prevIn = x;
    prevHp = hp;
    sumSq += hp * hp;
  }
  const meanSq = sumSq / samples.length;
  if (meanSq <= 1e-12) return -100;
  return -0.691 + 10 * Math.log10(meanSq);
}

/**
 * 指定ターゲット LUFS へ正規化し、トゥルーピークが -1.0 dBFS を超えないようソフトリミットする
 * @param {Float32Array} samples
 * @param {number} targetLufs 例: BGM = -18, SE = -12
 * @param {number} sampleRate
 * @returns {Float32Array}
 */
export function normalizeToLufs(samples, targetLufs, sampleRate = 22050) {
  const currentLufs = measureLufs(samples, sampleRate);
  if (currentLufs <= -90) return new Float32Array(samples);
  const gainDb = targetLufs - currentLufs;
  const gain = Math.pow(10, gainDb / 20);
  const maxPeak = 0.89125; // -1.0 dBFS

  const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    let v = samples[i] * gain;
    if (Math.abs(v) > maxPeak) {
      v = Math.sign(v) * (maxPeak + (1 - maxPeak) * Math.tanh((Math.abs(v) - maxPeak) / (1 - maxPeak)));
    }
    out[i] = Math.max(-0.98, Math.min(0.98, v));
  }
  return out;
}

/**
 * ループ境界のクリックノイズを防ぐオーバーラップ・クロスフェード処理。
 * 入力の末尾 fadeSamples を先頭 fadeSamples へコサイン窓で重ね、出力長を samples.length - fadeSamples とすることで
 * ループ末尾 out[outLen - 1] の直後に元波形の続き out[0] = samples[outLen] が連続するようにする。
 * @param {Float32Array} samples 入力波形（出力したい長さ + fadeSamples 分を用意する）
 * @param {number} fadeSamples クロスフェード長 [サンプル]
 * @returns {Float32Array} 継ぎ目のないループ波形
 */
export function makeSeamlessLoop(samples, fadeSamples = 256) {
  const len = samples.length;
  const f = Math.min(fadeSamples, Math.floor(len / 4));
  if (f <= 0) return new Float32Array(samples);
  const outLen = len - f;
  const out = new Float32Array(outLen);
  for (let i = 0; i < f; i++) {
    const w = 0.5 - 0.5 * Math.cos((Math.PI * i) / f);
    out[i] = samples[i] * w + samples[outLen + i] * (1 - w);
  }
  out.set(samples.subarray(f, outLen), f);
  return out;
}

/**
 * 決定論的 PRNG (xorshift32)
 */
export function createRng(seed = 12345) {
  let s = seed | 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 4294967296) * 2 - 1;
  };
}
