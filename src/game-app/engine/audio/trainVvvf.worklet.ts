/**
 * E231系500番台のインバーター音を、音声スレッドで合成する AudioWorklet
 *
 * 描画・ゲームの処理と別のスレッドで動かし、フレームレートを落とさず、処理落ちでも音が途切れないようにする。
 */
import { VvvfPwmCore, type VvvfPwmParams } from './VvvfPwmCore';

/** AudioWorklet の実行環境にだけある API（DOM の型定義に無い） */
declare const sampleRate: number;
declare const registerProcessor: (name: string, processor: new () => AudioWorkletProcessorBase) => void;
declare const AudioWorkletProcessor: new () => AudioWorkletProcessorBase;

/** AudioWorkletProcessor の土台 */
interface AudioWorkletProcessorBase {
  readonly port: MessagePort;
}

/** インバーター音のプロセッサ */
class TrainVvvfProcessor extends AudioWorkletProcessor {
  private readonly core = new VvvfPwmCore(sampleRate);
  private isRunning = true;

  /** 動作状態の受け取りを始める（null を受け取ると終了する） */
  constructor() {
    super();
    /** @param event 動作状態 */
    this.port.onmessage = (event: MessageEvent<VvvfPwmParams | null>) => {
      if (event.data) this.core.params = event.data;
      else this.isRunning = false;
    };
  }

  /**
   * 1 ブロック分の波形を書き込む
   * @param _inputs 入力（使わない）
   * @param outputs 出力
   * @returns 動き続けるなら true
   */
  process(_inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
    this.core.process(outputs[0][0]);
    return this.isRunning;
  }
}

registerProcessor('train-vvvf', TrainVvvfProcessor);
