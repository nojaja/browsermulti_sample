// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioEngine, RADIO_STATIONS } from '../src/game-app/engine/audio/AudioEngine';

/**
 * AudioParam 互換の何もしないモック
 * @returns AudioParam モック
 */
function makeParam(): Record<string, unknown> {
  return {
    value: 0,
    setTargetAtTime: vi.fn(),
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  };
}

/**
 * 任意の AudioNode 互換モック（connect は自身を返し、AudioParam を持つ）
 * @param started 再生開始したバッファの記録先（バッファソースのみ）
 * @returns ノード
 */
function makeNode(started?: unknown[]): Record<string, unknown> {
  const node: Record<string, unknown> = {
    buffer: null,
    loop: false,
    type: '',
    gain: makeParam(),
    frequency: makeParam(),
    Q: makeParam(),
    pan: makeParam(),
    playbackRate: makeParam(),
    detune: makeParam(),
    disconnect: vi.fn(),
    stop: vi.fn(),
  };
  node.connect = vi.fn().mockReturnValue(node);
  node.start = vi.fn().mockImplementation(() => started?.push(node.buffer));
  return node;
}

const origAudioContext = (globalThis as Record<string, unknown>).AudioContext;
afterEach(() => {
  (globalThis as Record<string, unknown>).AudioContext = origAudioContext;
});

describe('専用 BGM 車両の車載ラジオ無効化 (env_water_grass_and_emergency_vfx_spec §6)', () => {
  it('ラジオ車から降りて専用 BGM 車 (enterVehicleRadio を呼ばない) に乗ってもラジオは再生されない', () => {
    const fakeBuffer = { duration: 100, getChannelData: vi.fn().mockReturnValue(new Float32Array(16)) };
    const started: unknown[] = [];
    const ctx = {
      currentTime: 0,
      sampleRate: 44100,
      state: 'running',
      destination: makeNode(),
      resume: vi.fn().mockResolvedValue(undefined),
      createGain: vi.fn().mockImplementation(makeNode),
      createBiquadFilter: vi.fn().mockImplementation(makeNode),
      createStereoPanner: vi.fn().mockImplementation(makeNode),
      createOscillator: vi.fn().mockImplementation(makeNode),
      createDynamicsCompressor: vi.fn().mockImplementation(makeNode),
      createBuffer: vi.fn().mockReturnValue(fakeBuffer),
      createBufferSource: vi.fn().mockImplementation(() => makeNode(started)),
    };
    (globalThis as Record<string, unknown>).AudioContext = class {
      /**
       * AudioEngine が生成する AudioContext をモックへ差し替える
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
    const radioBuffers = new Set<unknown>();
    for (const st of RADIO_STATIONS) {
      if (!st.assetKey) continue;
      const b = { duration: 100, tag: st.assetKey };
      buffers.set(st.assetKey, b);
      radioBuffers.add(b);
    }
    /**
     * ラジオ局のバッファを再生開始した回数
     * @returns 回数
     */
    const countRadioStarts = (): number => started.filter((b) => radioBuffers.has(b)).length;

    // ラジオ車に乗る → ラジオが流れる
    audio.enterVehicleRadio('sedan_1', vi.fn().mockReturnValue(0.3));
    audio.updateEngine(true, 5, 1, 0.016, 'sedan');
    expect(countRadioStarts()).toBe(1);

    // 降りて、専用 BGM 車 (adtruck) に乗る: GameApp は enterVehicleRadio を呼ばない
    audio.exitVehicleRadio('sedan_1');
    audio.updateEngine(true, 5, 1, 0.016, 'truck');
    audio.updateEngine(true, 5, 1, 0.5, 'truck');
    expect(countRadioStarts()).toBe(1);
  });
});
