import { afterEach, describe, expect, it, vi } from 'vitest';
import { mulberry32 } from '../../../../src/domain/math/prng';
import { type AirExhaustKind, computeAirBrakeGain, playAirExhaust } from '../../../../src/game-app/engine/audio/AirBrakeAudio';
import {
  createTunnelImpulse,
  createViaductImpulse,
  type EnvironmentImpulses,
  TrainEnvironmentBus,
} from '../../../../src/game-app/engine/audio/TrainEnvironmentBus';
import { createRecordingAudioContext, type RecordedNode } from '../../../helpers/audio/recordingAudioGraph';

const RATE = 8000;
const NOW = 2;

afterEach(() => {
  vi.restoreAllMocks();
});

describe('エア排気音の形', () => {
  it('バス・トラックの音量は距離の 2 乗で下がり、45m で 0 になる', () => {
    expect(computeAirBrakeGain(0)).toBeCloseTo(0.7, 9);
    expect(computeAirBrakeGain(-3)).toBeCloseTo(0.7, 9);
    expect(computeAirBrakeGain(22.5)).toBeCloseTo(0.175, 9);
    expect(computeAirBrakeGain(90)).toBe(0);
  });

  it.each<[AirExhaustKind, number, number, number, number, number, number]>([
    ['release', 0.85, 0.025, 0.42, 3200, 1150, 1.1],
    ['stop', 0.62, 0.02, 0.32, 2600, 950, 1.4],
  ])('%s: ノイズの高さと音量を時間で下げ、弁の金属音を重ねる', (kind, sec, attack, peak, startHz, endHz, q) => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const audio = createRecordingAudioContext(RATE, NOW);
    const noise = audio.ctx.createBuffer(1, RATE * 2, RATE);
    playAirExhaust({ ctx: audio.ctx, noise, destination: audio.destination }, kind, 0.5);
    const end = NOW + sec;

    const [src] = audio.ofKind('source');
    const [highpass, band] = audio.ofKind('filter');
    const [env, valveGain] = audio.ofKind('gain');
    const [valve] = audio.ofKind('oscillator');
    expect(src.buffer).toBe(noise);
    expect([src, highpass, band, env].map((n) => n.targets)).toEqual([[highpass], [band], [env], [audio.destination]]);
    expect([highpass.type, highpass.frequency.value]).toEqual(['highpass', 650]);
    expect([band.type, band.Q.value]).toEqual(['bandpass', q]);
    expect(band.frequency.calls).toEqual([
      { method: 'setValueAtTime', value: startHz, time: NOW },
      { method: 'exponentialRampToValueAtTime', value: endHz, time: end },
    ]);
    expect(env.gain.calls).toEqual([
      { method: 'setValueAtTime', value: 0.0001, time: NOW },
      { method: 'linearRampToValueAtTime', value: 0.5 * peak, time: NOW + attack },
      { method: 'exponentialRampToValueAtTime', value: 0.5 * peak * 0.32, time: NOW + sec * 0.45 },
      { method: 'exponentialRampToValueAtTime', value: 0.0001, time: end },
    ]);
    expect([src.startTime, src.stopTime]).toEqual([NOW, end + 0.05]);

    expect([valve.type, valve.startTime, valve.stopTime]).toEqual(['triangle', NOW, NOW + 0.035]);
    expect([valve.targets, valveGain.targets]).toEqual([[valveGain], [audio.destination]]);
    expect(valve.frequency.calls).toEqual([
      { method: 'setValueAtTime', value: 920, time: NOW },
      { method: 'exponentialRampToValueAtTime', value: 240, time: NOW + 0.025 },
    ]);
    expect(valveGain.gain.calls).toEqual([
      { method: 'setValueAtTime', value: 0.07, time: NOW },
      { method: 'exponentialRampToValueAtTime', value: 0.0001, time: NOW + 0.03 },
    ]);
  });

  it('ノイズは 0〜1.1 秒のずれた所から鳴らす', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const audio = createRecordingAudioContext(RATE, NOW);
    const source = audio.ctx.createBufferSource();
    const start = vi.spyOn(source, 'start');
    vi.spyOn(audio.ctx, 'createBufferSource').mockReturnValue(source);
    playAirExhaust({ ctx: audio.ctx, noise: {} as AudioBuffer, destination: audio.destination }, 'stop', 1);
    expect(start).toHaveBeenCalledWith(NOW, 0.55);
  });
});

describe('響きのインパルス応答の波形', () => {
  it('トンネル: 1.45 秒の、だんだん弱くなる低い雑音（左右で別の雑音）', () => {
    const { ctx } = createRecordingAudioContext(RATE);
    const ir = createTunnelImpulse(ctx);
    expect([ir.numberOfChannels, ir.length, ir.sampleRate]).toEqual([2, 11600, RATE]);
    const rand = mulberry32(231500);
    for (const channel of [0, 1]) {
      const data = ir.getChannelData(channel);
      let smooth = 0;
      let worst = 0;
      for (let i = 0; i < data.length; i++) {
        const noise = (2 * rand() - 1) * (1 - i / 11600) ** 2.35;
        smooth = 0.82 * smooth + 0.18 * noise;
        worst = Math.max(worst, Math.abs(data[i] - 1.8 * smooth));
      }
      expect(worst).toBeLessThan(1e-6);
    }
  });

  it('高架橋: 0.42 秒の硬い雑音に、左右の防音壁からの 5 回の反射を重ねる', () => {
    const { ctx } = createRecordingAudioContext(RATE);
    const ir = createViaductImpulse(ctx);
    expect([ir.numberOfChannels, ir.length]).toEqual([2, 3360]);
    const rand = mulberry32(231501);
    const taps = [
      [96, 0.9, 0.65],
      [184, 0.58, 0.85],
      [296, 0.52, 0.4],
      [424, 0.34, 0.44],
      [592, 0.25, 0.22],
    ];
    for (const channel of [0, 1]) {
      const expected = new Float32Array(3360);
      let before = 0;
      let smooth = 0;
      expected.forEach((_, i) => {
        const raw = (2 * rand() - 1) * (1 - i / 3360) ** 2.4;
        smooth = 0.58 * smooth + 0.42 * (raw - 0.55 * before);
        before = raw;
        expected[i] = 0.95 * smooth;
      });
      for (const [start, ...amps] of taps) {
        for (let k = 0; k < 18; k++) {
          expected[start + k] += 0.75 * (2 * rand() - 1) * amps[channel] * Math.sin((Math.PI * k) / 18);
        }
      }
      const data = ir.getChannelData(channel);
      const worst = expected.reduce((m, v, i) => Math.max(m, Math.abs(v - data[i])), 0);
      expect(worst).toBeLessThan(1e-6);
    }
  });
});

describe('線路の響きのバス', () => {
  const GROUND = { viaduct: false, tunnel: false };
  const TUNNEL = { viaduct: false, tunnel: true };
  const VIADUCT = { viaduct: true, tunnel: false };

  /**
   * バスを作る
   * @param impulses 使い回すインパルス応答
   * @returns 音声の記録・バス・入力ノード
   */
  function setup(impulses: EnvironmentImpulses = {}) {
    const audio = createRecordingAudioContext(RATE, NOW);
    const bus = new TrainEnvironmentBus(audio.ctx, audio.destination, impulses);
    return { audio, bus, impulses, input: bus.input as unknown as RecordedNode };
  }

  /**
   * 送りの音量の予約
   * @param node 送りのノード
   * @returns 音量・時刻・種類
   */
  function lastSend(node: RecordedNode): unknown {
    return node.gain.calls.at(-1);
  }

  it('地上では響きのノードを作らず、直接音だけを流す', () => {
    const { audio, bus, input } = setup();
    bus.setStructure(GROUND);
    expect(audio.nodes).toEqual([input]);
    expect(input.targets).toEqual([audio.destination]);
  });

  it('トンネル: 入力 → 送り 0.52 → 残響 → 出力。抜けると送りを 0 へ下げてから切り離す', () => {
    const { audio, bus, input, impulses } = setup();
    bus.setStructure(TUNNEL);
    const [, send, wet] = audio.ofKind('gain');
    const [convolver] = audio.ofKind('convolver');
    expect(audio.nodes).toHaveLength(4);
    expect(input.targets).toEqual([audio.destination, send]);
    expect([send, convolver, wet].map((n) => n.targets)).toEqual([[convolver], [wet], [audio.destination]]);
    expect(convolver.buffer).toBe(impulses.tunnel);
    expect([send.gain.value, wet.gain.value]).toEqual([0, 1]);
    expect(lastSend(send)).toEqual({ method: 'setTargetAtTime', value: 0.52, time: NOW });

    bus.setStructure(GROUND);
    expect(lastSend(send)).toEqual({ method: 'setTargetAtTime', value: 0, time: NOW });
    expect(input.targets).toContain(send);
    Object.assign(audio.ctx, { currentTime: NOW + 1 });
    bus.setStructure(GROUND);
    expect(input.targets).toEqual([audio.destination]);
    bus.setStructure(TUNNEL);
    expect(audio.nodes).toHaveLength(4);
    expect(input.targets).toEqual([audio.destination, send]);
  });

  it('高架橋: 残響に加えて、左右へ 16ms・25ms ずれて往復する壁の反射を足す', () => {
    const { audio, bus, input, impulses } = setup();
    bus.setStructure(VIADUCT);
    const [, send, wet, feedbackL, feedbackR, slap] = audio.ofKind('gain');
    const [convolver] = audio.ofKind('convolver');
    const [wall, damping] = audio.ofKind('filter');
    const [left, right] = audio.ofKind('delay');
    const [merger] = audio.ofKind('merger');
    expect(input.targets).toEqual([audio.destination, send]);
    expect(convolver.buffer).toBe(impulses.viaduct);
    expect([send, wet, feedbackL, feedbackR, slap].map((n) => n.gain.value)).toEqual([0, 0.75, 0.36, 0.36, 0.58]);
    expect([wall.type, wall.frequency.value, wall.Q.value]).toEqual(['bandpass', 720, 0.6]);
    expect([damping.type, damping.frequency.value]).toEqual(['lowpass', 2200]);
    expect([left, right].map((n) => n.delayTime.value)).toEqual([0.016, 0.025]);
    expect(send.targets).toEqual([convolver, wall]);
    expect(wall.targets).toEqual([left, right]);
    expect(left.targets).toEqual([feedbackL, merger]);
    expect(right.targets).toEqual([feedbackR, merger]);
    expect(feedbackL.targets).toEqual([damping]);
    expect(damping.targets).toEqual([right]);
    expect(feedbackR.targets).toEqual([left]);
    expect(merger.targets).toEqual([slap]);
    expect(slap.targets).toEqual([audio.destination]);
    expect(lastSend(send)).toEqual({ method: 'setTargetAtTime', value: 0.82, time: NOW });
  });

  it('両方の構造では両方の響きを足し、片方を抜けるとその送りだけを 0 にする', () => {
    const { audio, bus } = setup();
    bus.setStructure({ viaduct: true, tunnel: true });
    const [tunnel, viaduct] = audio.ofKind('convolver').map((c) => {
      return audio.ofKind('gain').find((g) => g.targets.includes(c))!;
    });
    bus.setStructure(VIADUCT);
    expect([tunnel, viaduct].map((n) => n.gain.calls.map((c) => c.value))).toEqual([
      [0.52, 0],
      [0.82, 0.82],
    ]);
    bus.setStructure(TUNNEL);
    expect([tunnel, viaduct].map((n) => n.gain.calls.at(-1)?.value)).toEqual([0.52, 0]);
  });

  it('インパルス応答は渡された置き場に残し、次のバスで使い回す', () => {
    const first = setup();
    first.bus.setStructure({ viaduct: true, tunnel: true });
    const second = setup(first.impulses);
    second.bus.setStructure({ viaduct: true, tunnel: true });
    expect(second.audio.buffers).toHaveLength(0);
    expect(second.audio.ofKind('convolver').map((n) => n.buffer)).toEqual([
      first.impulses.tunnel,
      first.impulses.viaduct,
    ]);
  });
});
