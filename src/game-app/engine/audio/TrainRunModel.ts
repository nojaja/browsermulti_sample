/**
 * 電車の走行音の計算（shadow_sfx_and_casual_controls §2.3）
 *
 * 速度・運転状態・線路の構造から、各音の周波数と音量を決める。Web Audio には触れない。
 */
import type { RailStructure } from '../../../domain/rail/trainTracks';
import { VVVF_GATE_OFF, type VvvfPwmParams } from './VvvfPwmCore';

/** 電車の走行音が聞こえる距離 [m] */
export const TRAIN_RUN_MAX_DISTANCE = 90;
/** 電車の走行音の最大音量 */
const TRAIN_RUN_GAIN = 0.5;
/** レールの継ぎ目の間隔 [m] */
export const RAIL_JOINT_SPACING = 25;
/** 継ぎ目の音を鳴らす速度の下限 [km/h] */
const JOINT_MIN_KMH = 3;
/** 車軸の時間差の計算に使う速度の下限 [m/s] */
const JOINT_MIN_SPEED = 2.2;
/** 台車の中の車軸の間隔・前後の台車の間隔 [m] */
const AXLE_SPACING = 2.1;
const BOGIE_SPACING = 13.8;
/** 高架橋の響きが、台車の通過後に収まるまでの距離 [m] */
const VIADUCT_DECAY_METERS = 3;
/** 高架橋の響きの音量 */
const VIADUCT_LEVEL = 0.45;
/** 車輪の回転に対する、モーターの交流の周波数 [Hz / (km/h)]（4 極・歯車比 7.07・車輪径 0.86m） */
const ROTOR_HZ_PER_KMH = 1.454;
/** ブレーキの強さ（最大の常用ブレーキを 1 とする） */
const BRAKE_EFFORT = 5 / 6;
/** 回生ブレーキのモーターの力（最大の加速を 1 とする） */
const REGEN_TORQUE = 0.82;
/** 音の元の電車の、発車時の加速と減速 [km/h/s] */
const REAL_ACCELERATION = 3.4;
const REAL_BRAKING = 4.2;
/** 減速の音を始める速度 [km/h]（ゲームの電車が減速を始めてから停まるまでの約 3 秒で 0 になる） */
const BRAKE_SOUND_START_KMH = 12.5;

/** 電車の運転状態: 加速・惰行・減速・停車 */
export type TrainDrive = 'power' | 'coast' | 'brake' | 'stopped';

/** 音を鳴らす電車の状態 */
export interface TrainRunPlayback {
  id: string;
  /** 速度 [m/s] */
  speed: number;
  drive: TrainDrive;
  /** 電車までの距離 [m] */
  distance: number;
  /** ステレオパン（-1..1） */
  pan: number;
  structure: RailStructure;
  /** 前回からの経過時間 [s] */
  dtSec: number;
}

/** 運転状態を決めるのに使う列車の状態 */
interface TrainDriveSource {
  speed: number;
  stationPhase: string;
}

/** 道路車両（engineSound === 'e231_500'）から電車の運転状態を決めるのに使う状態 */
export interface RoadVehicleTrainDriveSource {
  /** 現在速度 [m/s] */
  speed: number;
  /** アクセル入力中か */
  throttleActive: boolean;
  /** ブレーキ中か */
  braking: boolean;
  /** ハンドブレーキ中か */
  handbraking: boolean;
  /** ゲスト同期などスロットル状態が未同期の車両で、走行中を力行扱いとするか */
  assumePowerWhenMoving?: boolean;
}

/**
 * 列車の動きから運転状態を決める
 * @param train 列車の状態
 * @param maxSpeed 最高速度 [m/s]
 * @returns 運転状態
 */
export function resolveTrainDrive(train: TrainDriveSource, maxSpeed: number): TrainDrive {
  if (train.speed <= 0) return 'stopped';
  if (train.stationPhase === 'entry') return 'brake';
  return train.speed < maxSpeed ? 'power' : 'coast';
}

/**
 * 道路車両（engineSound === 'e231_500'）の加減速状態から電車の運転状態を決める。
 * 線路車両だけでなく任意の車両へ e231_500 を設定した場合も同じ TrainRunSynth で鳴らせるよう共通化するため。
 * @param source 車両の速度・スロットル・ブレーキ状態
 * @returns 運転状態（power / coast / brake / stopped）
 */
export function resolveRoadVehicleTrainDrive(source: RoadVehicleTrainDriveSource): TrainDrive {
  const moving = source.speed > 0.15;
  if (!moving && !source.throttleActive) return 'stopped';
  if (source.braking || source.handbraking) return moving ? 'brake' : 'stopped';
  if (source.throttleActive || source.assumePowerWhenMoving) return 'power';
  return 'coast';
}

/**
 * 走行音の音量（距離の 2 乗で減衰）
 * @param distance 距離 [m]
 * @returns 音量
 */
export function computeTrainRunGain(distance: number): number {
  const near = Math.max(0, 1 - Math.max(0, distance) / TRAIN_RUN_MAX_DISTANCE);
  return TRAIN_RUN_GAIN * near * near;
}

/** 搬送波の周波数・パルス数・音量 */
type VvvfPattern = Pick<VvvfPwmParams, 'fcHz' | 'syncPulse' | 'randomRangeHz' | 'gain'>;

/**
 * 非同期モードの搬送波の周波数（発車・停車の直前に音程が大きく動く）
 * @param fe 交流の周波数 [Hz]
 * @param isPowering 加速中か（false は回生ブレーキ中）
 * @returns 搬送波の周波数 [Hz]
 */
function asyncCarrierHz(fe: number, isPowering: boolean): number {
  if (isPowering && fe < 16) return 185 + Math.pow((fe - 0.8) / 15.2, 0.92) * 815;
  if (!isPowering && fe < 19) return 169 + Math.pow((fe - 0.8) / 18.2, 1.35) * 831;
  return 1000 + (fe - 18) * 1.8;
}

/**
 * E231系500番台の、交流の周波数ごとのスイッチングの切り替え（非同期 → 同期 3 パルス → 1 パルス）
 * @param fe 交流の周波数 [Hz]
 * @param isPowering 加速中か
 * @returns 搬送波の周波数・パルス数・音量
 */
function e231Pattern(fe: number, isPowering: boolean): VvvfPattern {
  if (fe < 38) return { fcHz: asyncCarrierHz(fe, isPowering), syncPulse: 0, randomRangeHz: 14, gain: 0.28 };
  if (fe < 58) return { fcHz: fe * 5, syncPulse: 3, randomRangeHz: 0, gain: 0.31 };
  return { fcHz: fe, syncPulse: 1, randomRangeHz: 0, gain: 0.22 };
}

/**
 * E231系500番台のインバーターの動作状態
 * @param kmh 速度 [km/h]
 * @param drive 運転状態
 * @returns 動作状態（惰行・停車中は止まる）
 */
export function computeE231Vvvf(kmh: number, drive: TrainDrive): VvvfPwmParams {
  const isPowering = drive === 'power';
  if (!isPowering && (drive !== 'brake' || kmh <= 0.4)) return VVVF_GATE_OFF;
  const torque = isPowering ? 1 : REGEN_TORQUE;
  const slipHz = isPowering ? 1.1 + torque * 1.9 : -(0.9 + torque * 1.6);
  const feHz = Math.max(0.8, kmh * ROTOR_HZ_PER_KMH + slipHz);
  const modIndex = Math.min(1.12, 0.06 + (feHz / 62) * 0.98);
  const pattern = e231Pattern(feHz, isPowering);
  const highSpeedFade = Math.min(1, Math.max(0.45, 1 - (kmh - 85) / 80));
  return {
    ...pattern,
    active: true,
    dipolar: modIndex < 0.28,
    feHz,
    modIndex,
    gain: 0.75 * pattern.gain * (0.45 + 0.55 * torque) * highSpeedFade,
  };
}

/** モーターと歯車の音に使う速度と運転状態 */
export interface TractionState {
  kmh: number;
  drive: TrainDrive;
}

/**
 * 実際の電車の加速（40km/h までは一定で、その上は弱まる）
 * @param kmh 速度 [km/h]
 * @returns 加速 [km/h/s]
 */
function realAcceleration(kmh: number): number {
  const taper = kmh < 40 ? 1 : Math.max(0.28, 1 - (kmh - 40) / 115);
  const drag = 0.045 + 0.00055 * kmh + 0.000018 * kmh * kmh;
  return REAL_ACCELERATION * taper - drag;
}

/**
 * モーターと歯車の音に使う速度を進める
 *
 * ゲームの電車は実際の約 12 倍の速さで加速・減速する。そのままの速度で鳴らすと、発車・停車の
 * 特徴的な音程の変化が一瞬で終わるため、音だけは実際の電車の加速・減速で進める。
 */
export class TractionSoundTracker {
  private trainId: string | null = null;
  private state: TractionState = { kmh: 0, drive: 'stopped' };

  /** 次の電車を、その時点の速度から始める */
  reset(): void {
    this.trainId = null;
  }

  /**
   * 1 フレーム進める
   * @param train 電車の状態
   * @returns 音に使う速度と運転状態
   */
  advance(train: Pick<TrainRunPlayback, 'id' | 'speed' | 'drive' | 'dtSec'>): TractionState {
    const kmh = train.speed * 3.6;
    if (this.trainId !== train.id) {
      this.trainId = train.id;
      this.state = { kmh, drive: train.drive };
    }
    this.state = this.next(kmh, train.drive, train.dtSec);
    return this.state;
  }

  /**
   * 次の状態を求める
   * @param kmh 電車の速度 [km/h]
   * @param drive 電車の運転状態
   * @param dtSec 経過時間 [s]
   * @returns 音に使う速度と運転状態
   */
  private next(kmh: number, drive: TrainDrive, dtSec: number): TractionState {
    if (drive === 'stopped') return { kmh: 0, drive };
    if (drive === 'brake') {
      const from = Math.min(this.state.kmh, kmh, BRAKE_SOUND_START_KMH);
      return { kmh: Math.max(0, from - REAL_BRAKING * dtSec), drive };
    }
    const raised = this.state.kmh + realAcceleration(this.state.kmh) * dtSec;
    // 電車が最高速度に達しても、音が追いつくまでは加速中として鳴らす
    return raised < kmh ? { kmh: raised, drive: 'power' } : { kmh, drive };
  }
}

/** 帯域と音量 */
interface BandLevel {
  hz: number;
  gain: number;
}

/** 走行中に鳴り続ける音の周波数と音量 */
export interface TrainRunLevels {
  /** 台車・床下の低い響き */
  rumble: BandLevel;
  /** 車輪とレールの転がる音 */
  roar: BandLevel & { q: number };
  /** 風切り音 */
  wind: BandLevel;
  /** 高架橋の床・桁の響き（強弱は継ぎ目の音に合わせる。computeViaductSwells） */
  viaduct: { gain: number; lowHz: number; midHz: number; deckHz: number };
  /** ブレーキの摩擦音 */
  brakeNoise: BandLevel;
  /** 停車直前のブレーキの鳴き */
  squeal: BandLevel;
}

/** 歯車とモーターの音の周波数と音量 */
export interface TractionLevels {
  /** 歯車のうなり */
  gear: BandLevel & { filterHz: number };
  /** モーターの音の上限の周波数 [Hz] */
  motorCutoffHz: number;
}

/**
 * 歯車とモーターの音の周波数と音量を決める
 * @param state 音に使う速度と運転状態（TractionSoundTracker）
 * @param state.kmh 速度 [km/h]
 * @param state.drive 運転状態
 * @returns 周波数と音量
 */
export function computeTractionLevels({ kmh, drive }: TractionState): TractionLevels {
  const torque = { power: 1, brake: REGEN_TORQUE, coast: 0, stopped: 0 }[drive];
  const coastGear = kmh > 1.5 ? Math.min(1, kmh / 100) * 0.095 : 0;
  return {
    gear: {
      hz: 42 + kmh * 6.4,
      filterHz: 160 + kmh * 13.5,
      gain: 0.75 * (coastGear * 0.55 + torque * 0.032 * Math.min(1, kmh / 15)),
    },
    motorCutoffHz: 1750 + kmh * 18,
  };
}

/**
 * ブレーキの摩擦音と鳴き
 * @param kmh 速度 [km/h]
 * @param isBraking 減速中か
 * @param timeSec 時刻 [s]（鳴きの揺れに使う）
 * @returns 摩擦音と鳴きの周波数・音量
 */
function brakeLevels(kmh: number, isBraking: boolean, timeSec: number): Pick<TrainRunLevels, 'brakeNoise' | 'squeal'> {
  const effort = isBraking ? 0.75 * BRAKE_EFFORT : 0;
  // 高速では回生ブレーキが主で、28km/h 未満で摩擦ブレーキに入れ替わる
  const friction = kmh < 28 ? Math.min(1, (28 - kmh) / 18 + 0.25) : 0.22;
  const squealShape = Math.sin(Math.min(1, kmh / 22) * Math.PI) * (0.8 + 0.2 * Math.sin(timeSec * 17.3));
  return {
    brakeNoise: { hz: 900 + kmh * 16, gain: effort * friction * Math.min(1, kmh / 5) * 0.28 },
    squeal: { hz: 2620 + (kmh / 22) * 420 + Math.sin(timeSec * 6.1) * 18, gain: effort * squealShape * 0.055 },
  };
}

/**
 * 走行中に鳴り続ける音の周波数と音量を決める
 * @param kmh 速度 [km/h]
 * @param drive 運転状態
 * @param isViaduct 高架橋の上か
 * @param timeSec 時刻 [s]
 * @returns 各音の周波数と音量
 */
export function computeTrainRunLevels(
  kmh: number,
  drive: TrainDrive,
  isViaduct: boolean,
  timeSec: number,
): TrainRunLevels {
  const norm = Math.min(1, kmh / 100);
  const roarGain = 0.8 * Math.pow(norm, 1.15) * 0.46;
  return {
    rumble: { hz: 65 + kmh * 1.9, gain: 0.8 * (0.08 + 0.42 * norm) * Math.min(1, kmh / 10) },
    roar: isViaduct
      ? { hz: 240 + kmh * 7.6, q: 1.35, gain: roarGain * 1.32 }
      : { hz: 190 + kmh * 6.5, q: 0.85, gain: roarGain },
    wind: { hz: 520 + kmh * 13.5, gain: 0.8 * Math.pow(Math.max(0, (kmh - 25) / 85), 1.8) * 0.24 },
    viaduct: {
      gain: isViaduct ? 0.8 * Math.pow(norm, 0.85) * Math.min(1, kmh / 8) * VIADUCT_LEVEL : 0,
      lowHz: 78 + kmh * 0.34,
      midHz: 165 + kmh * 0.75,
      deckHz: 520 + kmh * 5.8,
    },
    ...brakeLevels(kmh, drive === 'brake', timeSec),
  };
}

/** 車軸 1 本が継ぎ目を通る音 */
export interface AxleClack {
  /** 先頭の車軸からの遅れ [s] */
  delaySec: number;
  /** 強さ */
  intensity: number;
  /** 音の高さの倍率 */
  pitch: number;
}

/**
 * 1 両の 4 本の車軸が継ぎ目を通る音（タタン…タタン）
 * @param kmh 速度 [km/h]
 * @returns 車軸ごとの音
 */
export function computeAxleClacks(kmh: number): AxleClack[] {
  const speed = Math.max(JOINT_MIN_SPEED, kmh / 3.6);
  const intensity = Math.min(1.15, 0.48 + (kmh / 80) * 0.67);
  return [
    { at: 0, level: 1, pitch: 1.03 },
    { at: AXLE_SPACING, level: 0.95, pitch: 0.95 },
    { at: BOGIE_SPACING, level: 0.9, pitch: 0.99 },
    { at: BOGIE_SPACING + AXLE_SPACING, level: 0.84, pitch: 0.91 },
  ].map(({ at, level, pitch }) => ({ delaySec: at / speed, intensity: intensity * level, pitch }));
}

/** 台車が継ぎ目を通ったときの、高架橋の響きの高まり */
export interface ViaductSwell {
  /** 先頭の車軸からの遅れ [s] */
  delaySec: number;
  /** 高まりが収まる時定数 [s] */
  decaySec: number;
}

/**
 * 高架橋の響きを、継ぎ目を通る前後の台車（ガタン・ゴトン）に合わせて高める時刻
 * @param kmh 速度 [km/h]
 * @returns 台車ごとの高まり
 */
export function computeViaductSwells(kmh: number): ViaductSwell[] {
  const speed = Math.max(JOINT_MIN_SPEED, kmh / 3.6);
  return [0, BOGIE_SPACING].map((at) => ({ delaySec: at / speed, decaySec: VIADUCT_DECAY_METERS / speed }));
}

/** 25m ごとの継ぎ目を数える */
export class RailJointCounter {
  private sinceJoint = 0;

  /** 数え直す */
  reset(): void {
    this.sinceJoint = 0;
  }

  /**
   * 進んだ分だけ数え、継ぎ目を通ったかを返す
   * @param kmh 速度 [km/h]
   * @param dtSec 経過時間 [s]
   * @returns 音を鳴らす継ぎ目を通ったら true
   */
  advance(kmh: number, dtSec: number): boolean {
    this.sinceJoint += (kmh / 3.6) * dtSec;
    if (this.sinceJoint < RAIL_JOINT_SPACING) return false;
    this.sinceJoint %= RAIL_JOINT_SPACING;
    return kmh > JOINT_MIN_KMH;
  }
}
