import { describe, expect, it } from 'vitest';
import { VVVF_GATE_OFF, VvvfPwmCore, type VvvfPwmParams } from '../../../../src/game-app/engine/audio/VvvfPwmCore';

const RATE = 8000;
const RUNNING: VvvfPwmParams = { ...VVVF_GATE_OFF, active: true, gain: 0.5 };
/** 値を比べる時点 [サンプル] */
const AT = [300, 1101, 1777, 2500, 3999];

/**
 * 毎回同じ並びの乱数で鳴らし始める
 * @param params 動作状態
 * @returns 合成器と、0.5 秒分の波形
 */
function start(params: VvvfPwmParams): { core: VvvfPwmCore; wave: Float32Array } {
  let seed = 1;
  const core = new VvvfPwmCore(RATE, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
  core.params = params;
  const wave = new Float32Array(RATE / 2);
  core.process(wave);
  return { core, wave };
}

describe('インバーター音の波形', () => {
  it.each<[string, Partial<VvvfPwmParams>, number[], number]>([
    [
      '低速のダイポーラ変調',
      { dipolar: true, feHz: 6, fcHz: 1000, modIndex: 0.3, randomRangeHz: 200 },
      [0.02483, -0.02012, 0.08718, -0.06525, -0.00835],
      0.04898,
    ],
    [
      '非同期モード',
      { feHz: 35, fcHz: 1050, modIndex: 0.8, randomRangeHz: 120 },
      [-0.08354, 0.09219, 0.07997, 0.19558, -0.16521],
      0.10952,
    ],
    [
      '搬送波の下限（80Hz）',
      { feHz: 35, fcHz: 20, modIndex: 0.8 },
      [-0.07702, 0.08379, 0.08273, 0.16249, -0.13297],
      0.11547,
    ],
    [
      '同期 3 パルス',
      { feHz: 70, syncPulse: 3, modIndex: 0.95 },
      [0.02768, 0.15339, 0.07887, 0.11171, -0.01035],
      0.13442,
    ],
    [
      '1 パルス（最大の変調率）',
      { feHz: 110, syncPulse: 1, modIndex: 1 },
      [0.13507, -0.13803, 0.18802, 0.14542, -0.27138],
      0.17537,
    ],
    [
      '1 パルス（低い変調率）',
      { feHz: 110, syncPulse: 1, modIndex: 0.6 },
      [0.12483, -0.19498, 0.20766, 0.14268, -0.2401],
      0.16582,
    ],
  ])('%sでは、同じ条件からいつも同じ波形を作る', (_label, patch, samples, rms) => {
    const { wave } = start({ ...RUNNING, ...patch });
    expect(AT.map((i) => wave[i])).toEqual(samples.map((v) => expect.closeTo(v, 4)));
    expect(Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length)).toBeCloseTo(rms, 4);
  });

  it('止めると約 0.26 秒かけて消え、消えた後は完全な無音を保つ', () => {
    const { core } = start({ ...RUNNING, feHz: 35, fcHz: 1050, modIndex: 0.8 });
    core.params = VVVF_GATE_OFF;
    const tail = new Float32Array(RATE / 2).fill(9);
    core.process(tail);
    expect(Math.abs(tail[100])).toBeGreaterThan(0.001);
    const silentFrom = tail.indexOf(0, 1000);
    expect(silentFrom).toBe(2042);
    expect(tail.subarray(silentFrom).every((v) => v === 0)).toBe(true);
  });

  it('一度も動かしていなければ、書き込み先を無音で埋める', () => {
    const out = new Float32Array(16).fill(1);
    new VvvfPwmCore(RATE).process(out);
    expect([...out]).toEqual(Array(16).fill(0));
    expect(VVVF_GATE_OFF).toMatchObject({ active: false, dipolar: false, syncPulse: 0 });
  });
});
