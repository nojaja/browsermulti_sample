/**
 * 音源ファイルが無いとき・読み込み中に使う波形バッファの合成
 */

/**
 * ホワイトノイズバッファ生成
 *
 * 指定秒数分の一様乱数サンプルを格納したモノラル AudioBuffer を生成する。
 * ラジオの雑音やノイズ系フォールバック効果音で共有利用するため。
 * @param ctx AudioContext インスタンス
 * @param durationSec バッファ長（秒）
 * @returns 生成されたホワイトノイズ AudioBuffer
 */
export function createWhiteNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * シームレスにループ可能なラジオ選局待ちノイズバッファを生成する
 * @param ctx AudioContext インスタンス
 * @param durationSec バッファ長（秒）
 * @returns ループ継ぎ目にクリックや周期的うねりのないピンクノイズ AudioBuffer
 */
export function createSeamlessRadioStaticBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const length = Math.max(256, Math.floor(ctx.sampleRate * durationSec));
  const fadeLen = Math.min(Math.floor(ctx.sampleRate * 0.08), Math.floor(length / 4));
  const raw = new Float32Array(length + fadeLen);
  // Paul Kellet のピンクノイズ近似で耳障りな高域を抑えた自然な砂嵐音を生成
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < raw.length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    raw[i] = (b0 + b1 + b2 + white * 0.1848) * 0.14;
  }
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    if (i < fadeLen) {
      const t = i / fadeLen;
      data[i] = raw[i] * Math.sin(t * Math.PI * 0.5) + raw[length + i] * Math.cos(t * Math.PI * 0.5);
    } else {
      data[i] = raw[i];
    }
  }
  return buffer;
}

/**
 * プロシージャルクラクションバッファ生成
 *
 * 乗用車またはトラック向けの2和音サイン波をシームレスループ可能な周期で合成する。
 * 外部クラクション音源が未ロードでも途切れのないホーン音を鳴らすため。
 * @param ctx AudioContext インスタンス
 * @param profile クラクション音プロファイル（'car' または 'truck'）
 * @returns ループ再生用 AudioBuffer
 */
export function createProceduralHornBuffer(ctx: AudioContext, profile: 'car' | 'truck'): AudioBuffer {
  const durationSec = 0.2;
  const len = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const baseA = profile === 'truck' ? 185 : 415;
  const baseB = profile === 'truck' ? 233 : 523;
  const freqA = Math.max(1, Math.round(baseA * durationSec)) / durationSec;
  const freqB = Math.max(1, Math.round(baseB * durationSec)) / durationSec;
  for (let i = 0; i < len; i++) {
    const t = i / ctx.sampleRate;
    const pA = 2 * Math.PI * freqA * t;
    const pB = 2 * Math.PI * freqB * t;
    data[i] = (Math.sin(pA) * 0.5 + Math.sin(pB) * 0.45) * 0.45;
  }
  return buffer;
}
