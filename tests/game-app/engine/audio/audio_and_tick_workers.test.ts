import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VVVF_GATE_OFF, VvvfPwmCore, type VvvfPwmParams } from '../../../../src/game-app/engine/audio/VvvfPwmCore';

/** 音声スレッドに登録されるプロセッサの、テストで使う部分 */
interface FakeProcessor {
  port: { onmessage: ((event: { data: VvvfPwmParams | null }) => void) | null };
  process(inputs: Float32Array[][], outputs: Float32Array[][]): boolean;
}

const SAMPLE_RATE = 48000;
const BLOCK = 128;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('インバーター音の AudioWorklet', () => {
  const registered = new Map<string, new () => FakeProcessor>();

  beforeEach(async () => {
    registered.clear();
    vi.resetModules();
    vi.stubGlobal('sampleRate', SAMPLE_RATE);
    vi.stubGlobal(
      'AudioWorkletProcessor',
      class {
        port = { onmessage: null };
      },
    );
    vi.stubGlobal('registerProcessor', (name: string, processor: new () => FakeProcessor) => {
      registered.set(name, processor);
    });
    await import('../../../../src/game-app/engine/audio/trainVvvf.worklet');
  });

  it('受け取った動作状態の波形を最初の出力へ書き、null を受け取ると終了を返す', () => {
    const Processor = registered.get('train-vvvf');
    expect(Processor).toBeDefined();
    const processor = new Processor!();
    const params: VvvfPwmParams = { ...VVVF_GATE_OFF, active: true, gain: 0.5, feHz: 35, modIndex: 0.8 };
    processor.port.onmessage!({ data: params });

    const output = new Float32Array(BLOCK);
    expect(processor.process([], [[output]])).toBe(true);

    const core = new VvvfPwmCore(SAMPLE_RATE);
    core.params = params;
    const expected = new Float32Array(BLOCK);
    core.process(expected);
    expect(expected.some((value) => value !== 0)).toBe(true);
    expect(output).toEqual(expected);

    processor.port.onmessage!({ data: null });
    expect(processor.process([], [[output]])).toBe(false);
  });
});

describe('一定間隔の合図の Worker', () => {
  it('1 秒に 60 回、null を送る', async () => {
    vi.useFakeTimers();
    vi.resetModules();
    const post = vi.fn();
    vi.stubGlobal('postMessage', post);
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval');
    await import('../../../../src/game-app/app/frameTicker.worker');

    expect(setIntervalSpy).toHaveBeenCalledWith(expect.any(Function), 1000 / 60);
    expect(post).not.toHaveBeenCalled();
    vi.advanceTimersByTime(17);
    expect(post).toHaveBeenCalledExactlyOnceWith(null);
  });
});
