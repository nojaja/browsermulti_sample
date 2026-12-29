import { mulberry32 } from '../../../domain/math/prng';
import { type AxleClack, RailJointCounter } from './RailJointModel';
import { type TrainRunPlayback, computeTrainRunGain, TRAIN_RUN_MAX_DISTANCE } from './TrainRunModel';
/** exponentialRampToValueAtTime に渡す最小の音量 */
const MIN_GAIN = 0.0001;
/** 高架橋の響きの強弱: 台車が継ぎ目を通った瞬間と、その合間 */
const VIADUCT_SWELL_PEAK = 1.5;
export const VIADUCT_SWELL_REST = 0.45;
/** 高架橋の響きが高まる時定数と、高まり続ける時間 [s] */
const VIADUCT_SWELL_ATTACK_SEC = 0.012;
const VIADUCT_SWELL_HOLD_SEC = 0.05;
/** 継ぎ目の音を予約してから鳴らすまでの時間 [s] */
const JOINT_LEAD_SEC = 0.008;
/** 減衰する 1 音の形 */
interface HitShape {
  peak: number;
  attackSec: number;
  decaySec: number;
}

/** 路線上での先頭車輪の位置、線路の端と聞き手の位置 [m] */
export interface RailWheelPosition {
  frontMeters?: number;
  minMeters?: number;
  maxMeters?: number;
  listenerOffset?: number;
}

/** 線路の距離・構造を反映する出力先 */
export interface RailOutput {
  input: AudioNode;
  viaduct?: boolean;
  swell?: AudioParam;
}

/** 車輪が道床を走った距離に応じて、継ぎ目の打音と高架の響きを予約する。 */
export class RailJointNoise {
  private readonly joints: RailJointCounter;
  private vehicleId: string | null = null;
  private readonly random = mulberry32(1501);
  private readonly scheduled = new Set<AudioScheduledSourceNode>();
  private swell?: AudioParam;

  /**
   * @param ctx 音声コンテキスト
   * @param noise 打音に使うホワイトノイズ
   * @param strength 鉄輪を基準にした打音の強さ
   * @param wheels 右側の各車輪の位置。省略時は編成全体
   */
  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly noise: AudioBuffer,
    private readonly strength = 1,
    wheels?: readonly number[],
  ) {
    this.joints = new RailJointCounter(wheels);
  }

  /** 線路を外れたり編成が変わったりしたら、距離と後輪の予約をリセットする。 */
  stop(): void {
    this.cancelHits();
    this.vehicleId = null;
    this.joints.reset();
  }

  /** 一時停止や出力先変更では継ぎ目までの距離を保持する。 */
  cancelHits(): void {
    for (const source of this.scheduled) source.stop(this.ctx.currentTime);
    this.scheduled.clear();
    if (this.swell) {
      this.swell.cancelScheduledValues(this.ctx.currentTime);
      this.swell.setTargetAtTime(VIADUCT_SWELL_REST, this.ctx.currentTime, 0.05);
      this.swell = undefined;
    }
  }

  /**
   * @param vehicle 線路を走る車両
   * @param dest 空間音響の入力先
   */
  update(vehicle: Pick<TrainRunPlayback, 'id' | 'speed' | 'dtSec'> & RailWheelPosition, dest: RailOutput): void {
    if (this.vehicleId !== vehicle.id) this.stop();
    this.vehicleId = vehicle.id;
    if (vehicle.speed <= 0) {
      this.cancelHits();
      return;
    }
    const kmh = vehicle.speed * 3.6;
    const hits = this.joints.advance(kmh, vehicle.dtSec, vehicle.frontMeters);
    for (const hit of hits) {
      if (hit.jointMeters < (vehicle.minMeters ?? -Infinity) || hit.jointMeters > (vehicle.maxMeters ?? Infinity))
        continue;
      // 近い車両のリズムが遠い車両の音に埋もれないようにする。
      const along = vehicle.listenerOffset === undefined ? 0 : vehicle.listenerOffset - hit.offset;
      hit.intensity *= 1 / Math.hypot(1, along / 12);
      this.playClack(dest.input, hit, !!dest.viaduct);
      if (dest.swell && hit.bogieStart) this.swellViaduct(dest.swell, hit.delaySec, vehicle.speed);
    }
  }

  /**
   * @param source 予約した音源
   * @param envelope 音源の音量のノード（鳴り終わったら出力から切り離す）
   * @param end 終了時刻
   */
  private track(source: AudioScheduledSourceNode, envelope: GainNode, end: number): void {
    this.scheduled.add(source);
    /** 再生を終えた音源は停止対象から外す。 */
    source.onended = () => {
      this.scheduled.delete(source);
      envelope.disconnect();
    };
    source.stop(end);
  }

  /**
   * 高架橋の響きを、継ぎ目の音（ガタン・ゴトン）と同じ時刻に高める
   * @param param 響きの強弱
   * @param delaySec 車輪が通過する時刻までの秒数
   * @param speed 速度 [m/s]
   */
  private swellViaduct(param: AudioParam, delaySec: number, speed: number): void {
    this.swell = param;
    const at = this.ctx.currentTime + JOINT_LEAD_SEC + delaySec;
    param.setTargetAtTime(VIADUCT_SWELL_PEAK, at, VIADUCT_SWELL_ATTACK_SEC);
    param.setTargetAtTime(VIADUCT_SWELL_REST, at + VIADUCT_SWELL_HOLD_SEC, 3 / Math.max(2.2, speed));
  }

  /**
   * 車軸 1 本が継ぎ目を通る音を予約する
   * @param dest 出力先
   * @param clack 音の強さ・高さ・時刻
   * @param isViaduct 高架橋の上か（床の空洞の響きを足す）
   */
  private playClack(dest: AudioNode, clack: AxleClack, isViaduct: boolean): void {
    const { pitch } = clack;
    const vol = clack.intensity * this.strength;
    const at = this.ctx.currentTime + JOINT_LEAD_SEC + clack.delaySec;
    this.hitTone(dest, at, [165 * pitch, 44 * pitch, 0.075], { peak: vol * 0.85, attackSec: 0.003, decaySec: 0.105 });
    const gapHz = (860 + this.random() * 280) * pitch;
    this.hitNoise(dest, at, gapHz, 1.6, { peak: vol * 0.72, attackSec: 0.002, decaySec: 0.072 });
    const clickHz = (2150 + this.random() * 450) * pitch;
    this.hitNoise(dest, at, clickHz, 2, { peak: vol * 0.42, attackSec: 0.0015, decaySec: 0.032 });
    if (!isViaduct) return;
    this.hitTone(dest, at, [108 * pitch, 56 * pitch, 0.16], { peak: vol * 0.78, attackSec: 0.005, decaySec: 0.21 });
    this.hitTone(dest, at, [235 * pitch, 135 * pitch, 0.11], { peak: vol * 0.42, attackSec: 0.004, decaySec: 0.13 });
  }

  /**
   * 立ち上がって減衰する音量を作る
   * @param dest 出力先
   * @param at 開始時刻 [s]
   * @param shape 音の形
   * @returns 音量のノード
   */
  private hitEnvelope(dest: AudioNode, at: number, shape: HitShape): GainNode {
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(MIN_GAIN, at);
    env.gain.linearRampToValueAtTime(shape.peak, at + shape.attackSec);
    env.gain.exponentialRampToValueAtTime(MIN_GAIN, at + shape.decaySec);
    env.connect(dest);
    return env;
  }

  /**
   * 音程が下がる打音を予約する
   * @param dest 出力先
   * @param at 開始時刻 [s]
   * @param sweep 最初と最後の周波数 [Hz]、下がるまでの時間 [s]
   * @param shape 音の形
   */
  private hitTone(dest: AudioNode, at: number, sweep: readonly [number, number, number], shape: HitShape): void {
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(sweep[0], at);
    osc.frequency.exponentialRampToValueAtTime(sweep[1], at + sweep[2]);
    const envelope = this.hitEnvelope(dest, at, shape);
    osc.connect(envelope);
    osc.start(at);
    this.track(osc, envelope, at + shape.decaySec + 0.01);
  }

  /**
   * 帯域を絞ったノイズの打音を予約する
   * @param dest 出力先
   * @param at 開始時刻 [s]
   * @param hz 中心の周波数 [Hz]
   * @param q 帯域の鋭さ
   * @param shape 音の形
   */
  private hitNoise(dest: AudioNode, at: number, hz: number, q: number, shape: HitShape): void {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    filter.Q.value = q;
    const envelope = this.hitEnvelope(dest, at, shape);
    src.connect(filter).connect(envelope);
    src.start(at, this.random() * 1.5);
    this.track(src, envelope, at + shape.decaySec + 0.01);
  }
}

/** 最寄りの編成が線路を走る音。車両音と同じ編成なら反響・定位を共有する。 */
export class RailNoisePlayer {
  private readonly joints: RailJointNoise;
  private readonly gain: GainNode;
  private readonly pan: StereoPannerNode | null;
  private output: AudioNode | null = null;

  /**
   * @param ctx 音声コンテキスト
   * @param noise 打音の波形
   * @param destination 車両音が別の車両を鳴らしているときの出力先
   */
  constructor(
    private readonly ctx: BaseAudioContext,
    noise: AudioBuffer,
    destination: AudioNode,
  ) {
    this.joints = new RailJointNoise(ctx, noise);
    this.gain = ctx.createGain();
    this.pan = ctx.createStereoPanner?.() ?? null;
    if (this.pan) this.gain.connect(this.pan).connect(destination);
    else this.gain.connect(destination);
  }

  /**
   * @param rail 線路を走る編成
   * @param shared 同じ編成の車両音の出力先
   */
  update(rail: (TrainRunPlayback & RailWheelPosition) | null, shared: RailOutput | null): void {
    if (!rail || rail.distance >= TRAIN_RUN_MAX_DISTANCE) {
      this.stop();
      return;
    }
    const dest = shared ?? { input: this.gain, viaduct: rail.structure.viaduct };
    if (this.output !== dest.input) this.joints.cancelHits();
    this.output = dest.input;
    if (!shared) {
      this.gain.gain.setTargetAtTime(computeTrainRunGain(rail.distance), this.ctx.currentTime, 0.05);
      this.pan?.pan.setTargetAtTime(rail.pan, this.ctx.currentTime, 0.05);
    }
    this.joints.update(rail, dest);
  }

  /** 範囲を外れたら予約も破棄する。 */
  stop(): void {
    this.output = null;
    this.joints.stop();
  }
}
