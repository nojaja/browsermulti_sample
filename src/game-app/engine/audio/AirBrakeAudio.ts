/**
 * 空気ブレーキのエア排気音（電車・バス・トラックで共通。shadow_sfx_and_casual_controls §2.3）
 */

/** 排気の種類: release = ブレーキを緩めたとき、stop = 止まったとき */
export type AirExhaustKind = 'release' | 'stop';

/** 排気音の形 */
interface AirExhaustShape {
  durationSec: number;
  attackSec: number;
  peak: number;
  startHz: number;
  endHz: number;
  q: number;
}

const AIR_EXHAUST_SHAPES: Readonly<Record<AirExhaustKind, AirExhaustShape>> = {
  release: { durationSec: 0.85, attackSec: 0.025, peak: 0.42, startHz: 3200, endHz: 1150, q: 1.1 },
  stop: { durationSec: 0.62, attackSec: 0.02, peak: 0.32, startHz: 2600, endHz: 950, q: 1.4 },
};
/** exponentialRampToValueAtTime に渡す最小の音量 */
const MIN_GAIN = 0.0001;

/** バス・トラックの排気音が聞こえる距離 [m] */
const AIR_BRAKE_MAX_DISTANCE = 45;
/** バス・トラックの排気音の最大音量 */
const AIR_BRAKE_GAIN = 0.7;

/**
 * バス・トラックの排気音の音量（距離の 2 乗で減衰）
 * @param distance 距離 [m]
 * @returns 音量
 */
export function computeAirBrakeGain(distance: number): number {
  const near = Math.max(0, 1 - Math.max(0, distance) / AIR_BRAKE_MAX_DISTANCE);
  return AIR_BRAKE_GAIN * near * near;
}

/** エア排気音の出力 */
export interface AirExhaustOutput {
  ctx: BaseAudioContext;
  /** ホワイトノイズ（2 秒以上） */
  noise: AudioBuffer;
  destination: AudioNode;
}

/**
 * エア排気音（プシュー）を 1 回鳴らす
 * @param out 出力
 * @param kind 排気の種類
 * @param volume 音量
 */
export function playAirExhaust(out: AirExhaustOutput, kind: AirExhaustKind, volume: number): void {
  const { ctx, noise, destination } = out;
  const { durationSec, attackSec, peak, startHz, endHz, q } = AIR_EXHAUST_SHAPES[kind];
  const now = ctx.currentTime;
  const end = now + durationSec;

  const src = ctx.createBufferSource();
  src.buffer = noise;
  const highpass = ctx.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = 650;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.setValueAtTime(startHz, now);
  band.frequency.exponentialRampToValueAtTime(endHz, end);
  band.Q.value = q;
  const env = ctx.createGain();
  env.gain.setValueAtTime(MIN_GAIN, now);
  env.gain.linearRampToValueAtTime(volume * peak, now + attackSec);
  env.gain.exponentialRampToValueAtTime(volume * peak * 0.32, now + durationSec * 0.45);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, end);
  src.connect(highpass).connect(band).connect(env).connect(destination);
  src.start(now, Math.random() * 1.1);
  src.stop(end + 0.05);

  // 弁が開くときの小さな金属音
  const valve = ctx.createOscillator();
  valve.type = 'triangle';
  valve.frequency.setValueAtTime(920, now);
  valve.frequency.exponentialRampToValueAtTime(240, now + 0.025);
  const valveGain = ctx.createGain();
  valveGain.gain.setValueAtTime(volume * 0.14, now);
  valveGain.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 0.03);
  valve.connect(valveGain).connect(destination);
  valve.start(now);
  valve.stop(now + 0.035);
}

/** 止まったとみなす速度 [m/s] */
const STOP_SPEED = 0.6;
/** 排気音を鳴らす、ブレーキ前後の速度差の下限 [m/s] */
const MIN_SPEED_DROP = 3;
/** ブレーキを離したとみなすまでの時間 [s]（NPC の細かい踏み直しで連続して鳴らさない） */
const RELEASE_CONFIRM_SEC = 0.2;

/** 1 台分のブレーキの記録 */
interface BrakeRecord {
  /** ブレーキを踏んでからの最高速度 [m/s] */
  startSpeed: number;
  /** ブレーキを踏んでいる間の最低速度 [m/s] */
  lowSpeed: number;
  /** ブレーキを離してからの時間 [s] */
  releasedSec: number;
  /** 停車の排気音を鳴らしたか */
  hasStopped: boolean;
}

/** ブレーキの記録に使う車両の状態 */
export interface AirBrakeVehicle {
  id: string;
  braking: boolean;
  /** 速度 [m/s] */
  speed: number;
}

/**
 * バス・トラックのブレーキの操作から、エア排気音を鳴らす時を決める
 */
export class VehicleAirBrakeTracker {
  private records = new Map<string, BrakeRecord>();

  /** 記録をすべて消す */
  reset(): void {
    this.records.clear();
  }

  /**
   * 全車両を 1 フレーム進める（一覧から外れた車両の記録は消す）
   * @param vehicles 空気ブレーキの車両
   * @param dtSec 経過時間 [s]
   * @returns 排気音を鳴らす車両と種類
   */
  update<T extends AirBrakeVehicle>(
    vehicles: readonly T[],
    dtSec: number,
  ): Array<{ vehicle: T; kind: AirExhaustKind }> {
    const next = new Map<string, BrakeRecord>();
    const events: Array<{ vehicle: T; kind: AirExhaustKind }> = [];
    for (const vehicle of vehicles) {
      const record = this.records.get(vehicle.id) ?? this.startRecord(vehicle);
      if (!record) continue;
      const kind = vehicle.braking ? this.holdBrake(record, vehicle.speed) : this.releaseBrake(record, vehicle, dtSec);
      if (kind) events.push({ vehicle, kind });
      if (vehicle.braking || record.releasedSec < RELEASE_CONFIRM_SEC) next.set(vehicle.id, record);
    }
    this.records = next;
    return events;
  }

  /**
   * ブレーキを踏み始めた車両の記録を作る
   * @param vehicle 車両
   * @returns 記録（踏んでいなければ null）
   */
  private startRecord(vehicle: AirBrakeVehicle): BrakeRecord | null {
    if (!vehicle.braking) return null;
    return { startSpeed: vehicle.speed, lowSpeed: vehicle.speed, releasedSec: 0, hasStopped: false };
  }

  /**
   * ブレーキを踏んでいる間の記録を進める
   * @param record 記録
   * @param speed 速度 [m/s]
   * @returns 止まった瞬間なら 'stop'
   */
  private holdBrake(record: BrakeRecord, speed: number): AirExhaustKind | null {
    record.releasedSec = 0;
    record.startSpeed = Math.max(record.startSpeed, speed);
    record.lowSpeed = Math.min(record.lowSpeed, speed);
    if (record.hasStopped || speed >= STOP_SPEED || record.startSpeed < MIN_SPEED_DROP) return null;
    record.hasStopped = true;
    return 'stop';
  }

  /**
   * ブレーキを離した後の記録を進める
   * @param record 記録
   * @param vehicle 車両
   * @param dtSec 経過時間 [s]
   * @returns 離したことが確かになり、十分に減速していれば排気の種類
   */
  private releaseBrake(record: BrakeRecord, vehicle: AirBrakeVehicle, dtSec: number): AirExhaustKind | null {
    record.releasedSec += dtSec;
    if (record.releasedSec < RELEASE_CONFIRM_SEC) return null;
    if (record.hasStopped) return 'release';
    if (record.startSpeed - record.lowSpeed < MIN_SPEED_DROP) return null;
    return vehicle.speed < STOP_SPEED ? 'stop' : 'release';
  }
}
