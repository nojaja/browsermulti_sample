/**
 * AudioEngine 検証用の AudioContext・fetch の差し替え
 * 生成した音源ノード（再生中・停止済み）と fetch した URL を記録し、指定 URL の読み込み完了をテストから制御できる。
 */

/** 記録する音源ノード */
export interface FakeSource {
  buffer: { url?: string; duration: number } | null;
  loop: boolean;
  started: boolean;
  stopped: boolean;
}

/** AudioParam の代用 */
function param(value = 0) {
  return {
    value,
    setTargetAtTime(v: number) {
      this.value = v;
    },
    setValueAtTime(v: number) {
      this.value = v;
    },
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    cancelScheduledValues() {},
  };
}

/**
 * 接続できるノードの代用（記録用オブジェクトへの代入が残るよう、渡したオブジェクト自体に足す）
 * @param extra - ノード固有のプロパティ
 * @returns ノード
 */
function node<T extends object>(extra: T) {
  return Object.assign(extra, {
    connect<N>(n: N): N {
      return n;
    },
    disconnect() {},
  });
}

/** 差し替えの操作 */
export interface FakeAudio {
  sources: FakeSource[];
  fetched: string[];
  /** 保留した URL の読み込みを完了させる */
  release(url: string): void;
  /** 元に戻す */
  restore(): void;
}

/**
 * AudioContext と fetch を差し替える
 * @param deferred - 読み込みを保留する URL の判定（release まで完了しない）
 * @returns 操作
 */
export function installFakeAudio(deferred: (url: string) => boolean = () => false): FakeAudio {
  const g = globalThis as Record<string, unknown>;
  const origCtx = g.AudioContext;
  const origFetch = g.fetch;
  const sources: FakeSource[] = [];
  const fetched: string[] = [];
  const pending = new Map<string, () => void>();

  /** AudioContext の代用 */
  class FakeAudioContext {
    state = 'running';
    currentTime = 0;
    sampleRate = 44100;
    destination = {};
    /** @returns 再開 */
    resume() {
      return Promise.resolve();
    }
    /** @returns ゲイン */
    createGain() {
      return node({ gain: param(1) });
    }
    /** @returns フィルタ */
    createBiquadFilter() {
      return node({ type: 'bandpass', frequency: param(), Q: param() });
    }
    /** @returns パンナー */
    createStereoPanner() {
      return node({ pan: param() });
    }
    /** @returns オシレータ */
    createOscillator() {
      return node({ type: 'sine', frequency: param(), start() {}, stop() {} });
    }
    /** @returns 音源 */
    createBufferSource() {
      const s: FakeSource = { buffer: null, loop: false, started: false, stopped: false };
      sources.push(s);
      return node(
        Object.assign(s, {
          playbackRate: param(1),
          start() {
            s.started = true;
          },
          stop() {
            s.stopped = true;
          },
        }),
      );
    }
    /**
     * @param _ch - チャンネル数
     * @param len - サンプル数
     * @param rate - サンプルレート
     * @returns バッファ
     */
    createBuffer(_ch: number, len: number, rate: number) {
      return {
        duration: len / rate,
        length: len,
        sampleRate: rate,
        numberOfChannels: 1,
        getChannelData: () => new Float32Array(len),
      };
    }
    /**
     * @param arr - fetch した内容（URL を持つ）
     * @returns デコード結果
     */
    decodeAudioData(arr: { url: string }) {
      return Promise.resolve({ url: arr.url, duration: 30 });
    }
  }

  g.AudioContext = FakeAudioContext;
  g.fetch = (url: string) => {
    fetched.push(url);
    const res = { ok: true, arrayBuffer: async () => ({ url }) };
    if (!deferred(url)) return Promise.resolve(res);
    return new Promise((resolve) => pending.set(url, () => resolve(res)));
  };
  return {
    sources,
    fetched,
    release(url: string) {
      pending.get(url)?.();
      pending.delete(url);
    },
    restore() {
      g.AudioContext = origCtx;
      g.fetch = origFetch;
    },
  };
}

/**
 * 保留中の Promise を進める
 */
export async function flushPromises(): Promise<void> {
  for (let i = 0; i < 10; i++) await Promise.resolve();
}
