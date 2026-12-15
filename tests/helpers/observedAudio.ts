import { type FakeSource, installFakeAudio } from './fakeAudio';

/** 音源の再生レート、停止時刻、合成バッファを調べるための記録 */
interface ObservedSource extends FakeSource {
  buffer: (NonNullable<FakeSource['buffer']> & { getChannelData?: (channel: number) => Float32Array }) | null;
  playbackRate: { value: number };
  stopTime?: number;
}

/** 発振器に設定された音色・周波数・再生時刻 */
interface ObservedOscillator extends OscillatorNode {
  startTime?: number;
  stopTime?: number;
}

/**
 * 再生グラフと合成音を検証するテスト用の記録を通常の音声モックに追加する。
 * @param deferred - 読み込みを保留する URL の判定（release まで完了しない）
 * @returns 音源・発振器・ゲインの記録と差し替え操作
 */
export function installObservedAudio(deferred?: (url: string) => boolean) {
  const fake = installFakeAudio(deferred);
  const gains: AudioParam[] = [];
  const oscillators: ObservedOscillator[] = [];

  /** 音源のパラメータと波形を記録する AudioContext */
  class ObservedAudioContext extends AudioContext {
    /** @returns 作成したゲインノード */
    override createGain() {
      const node = super.createGain();
      gains.push(node.gain);
      return node;
    }

    /** @returns 再生時刻を保持する発振器 */
    override createOscillator() {
      const node: ObservedOscillator = super.createOscillator();
      const start = node.start.bind(node);
      const stop = node.stop.bind(node);
      /** @param time 発振開始時刻 */
      node.start = (time = 0) => {
        node.startTime = time;
        start(time);
      };
      /** @param time 発振停止時刻 */
      node.stop = (time = 0) => {
        node.stopTime = time;
        stop(time);
      };
      oscillators.push(node);
      return node;
    }

    /** @returns 停止時刻を保持する音源ノード */
    override createBufferSource() {
      const node: AudioBufferSourceNode & { stopTime?: number } = super.createBufferSource();
      const stop = node.stop.bind(node);
      /** @param time 音源停止時刻 */
      node.stop = (time = 0) => {
        node.stopTime = time;
        stop(time);
      };
      return node;
    }

    /**
     * @param channels チャンネル数
     * @param length チャンネルごとのサンプル数
     * @param rate サンプルレート
     * @returns チャンネルデータへの書き込みを保持するバッファ
     */
    override createBuffer(channels: number, length: number, rate: number) {
      const buffer = super.createBuffer(channels, length, rate);
      const samples = Array.from({ length: channels }, (_, channel) => buffer.getChannelData(channel));
      /**
       * @param channel 取得するチャンネル
       * @returns 保存した波形データ
       */
      buffer.getChannelData = (channel) => samples[channel];
      return buffer;
    }
  }

  globalThis.AudioContext = ObservedAudioContext;
  return { ...fake, sources: fake.sources as ObservedSource[], gains, oscillators };
}
