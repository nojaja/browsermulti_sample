import { rightWheelOffsets } from './RailJointModel';
import { RailJointNoise } from './RailRoadNoise';
import type { RoadNoisePlayback } from './RoadNoiseMix';

/** 定点観測と同じ追従時間 [秒] */
const FOLLOW = 0.019;

/** 1 台分の転がり音。路面が変わっても同じノイズ源を使い、帯域と振幅を滑らかに移す。 */
class RoadVoice {
  private readonly source: AudioBufferSourceNode;
  private readonly rumble: BiquadFilterNode;
  private readonly grain: BiquadFilterNode;
  private readonly hiss: BiquadFilterNode;
  private readonly tread: OscillatorNode;
  private readonly depth: GainNode;
  private readonly volume: GainNode;
  private readonly pan: StereoPannerNode | null;
  private joints: RailJointNoise | null = null;

  /**
   * @param ctx 音声コンテキスト
   * @param noise 共通のホワイトノイズ
   * @param output 街中の音の出力先
   * @param offset 他車と波形が重ならない開始位置
   */
  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly noise: AudioBuffer,
    output: AudioNode,
    offset: number,
  ) {
    this.volume = ctx.createGain();
    this.volume.gain.value = 0;
    this.pan = ctx.createStereoPanner?.() ?? null;
    if (this.pan) this.volume.connect(this.pan).connect(output);
    else this.volume.connect(output);

    this.source = ctx.createBufferSource();
    this.source.buffer = noise;
    this.source.loop = true;
    const contact = ctx.createGain();
    contact.connect(this.volume);
    this.rumble = this.band(contact, 'lowpass', 1.45);
    this.grain = this.band(contact, 'bandpass', 1.9);
    this.hiss = this.band(contact, 'bandpass', 0.64);
    this.tread = ctx.createOscillator();
    this.depth = ctx.createGain();
    this.depth.gain.value = 0;
    this.tread.connect(this.depth).connect(contact.gain);
    this.tread.start();
    this.source.start(0, offset);
  }

  /**
   * @param output 接地音の合流先
   * @param type フィルタの種類
   * @param level 帯域の混合比
   * @returns 帯域を決めるフィルタ
   */
  private band(output: GainNode, type: BiquadFilterType, level: number): BiquadFilterNode {
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.automationRate = 'k-rate';
    filter.Q.value = 0.9;
    const gain = this.ctx.createGain();
    gain.gain.value = level;
    this.source.connect(filter).connect(gain).connect(output);
    return filter;
  }

  /**
   * @param p 路面・運動・距離を反映した音
   */
  update(p: RoadNoisePlayback): void {
    const now = this.ctx.currentTime;
    this.rumble.frequency.setTargetAtTime(p.rumbleHz, now, FOLLOW);
    this.grain.frequency.setTargetAtTime(p.grainHz, now, FOLLOW);
    this.hiss.frequency.setTargetAtTime(p.hissHz, now, FOLLOW);
    this.tread.frequency.setTargetAtTime(p.treadHz, now, FOLLOW);
    this.depth.gain.setTargetAtTime(p.depth, now, FOLLOW);
    this.volume.gain.setTargetAtTime(p.gain, now, FOLLOW);
    this.pan?.pan.setTargetAtTime(p.pan, now, FOLLOW);
    if (p.surface === 'rail') {
      // ゴムタイヤの打音は鉄輪より弱くし、複数台の同時通過でも余裕を残す。
      this.joints ??= new RailJointNoise(this.ctx, this.noise, 0.45, rightWheelOffsets(p.category));
      this.joints.update({ id: p.vehicleId, speed: p.speed, dtSec: p.dtSec }, { input: this.volume });
    } else this.joints?.stop();
  }

  /** @param immediate 試合終了時は即座に切断する */
  stop(immediate: boolean): void {
    this.joints?.stop();
    const now = this.ctx.currentTime;
    const end = immediate ? now : now + 0.08;
    this.volume.gain.setTargetAtTime(0, now, 0.012);
    this.source.stop(end);
    this.tread.stop(end);
    if (immediate) this.release();
    else {
      /** 音量が下がりきって音源が止まってから切り離す */
      this.source.onended = () => {
        this.release();
      };
    }
  }

  /** 出力から切り離す（切り離さないと、鳴り終わった車両の分まで音声スレッドの計算が増え続ける） */
  private release(): void {
    this.volume.disconnect();
    this.pan?.disconnect();
  }
}

/** 音源を車両 ID に結び付け、通過後には解放する。 */
export class RoadNoisePlayer {
  private readonly voices = new Map<string, RoadVoice>();
  private offset = 0;
  /**
   * @param ctx 音声コンテキスト
   * @param noise ホワイトノイズ
   * @param output 街中の音の出力先
   */
  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly noise: AudioBuffer,
    private readonly output: AudioNode,
  ) {}

  /** @param list 今聞こえている車両 */
  update(list: readonly RoadNoisePlayback[]): void {
    for (const item of list) {
      let voice = this.voices.get(item.vehicleId);
      if (!voice) {
        voice = new RoadVoice(this.ctx, this.noise, this.output, this.offset);
        this.offset = (this.offset + 0.37) % 1.9;
        this.voices.set(item.vehicleId, voice);
      }
      voice.update(item);
    }
    for (const [id, voice] of this.voices) {
      if (list.some((item) => item.vehicleId === id)) continue;
      voice.stop(false);
      this.voices.delete(id);
    }
  }

  /** 全車両の転動音と打音を止める。 */
  stop(): void {
    for (const voice of this.voices.values()) voice.stop(true);
    this.voices.clear();
  }
}
