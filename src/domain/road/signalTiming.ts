/**
 * 信号の周期と灯火（日本の信号機。車両用の青・黄・赤と、歩行者用の青・点滅・赤）
 *
 * 走行の判定（RoadNavigation.getTrafficLightState）は黄を青として扱い、従来どおり青・赤の 2 値で判定する。
 * 灯火の表示（信号機のメッシュ）と、歩行者が渡り始めてよいか（点滅中は渡り始めない）はここで決める。
 */

/** 信号の周期（位相・スクランブルか）。TrafficLightZone をそのまま渡せる */
export interface SignalTiming {
  cycleSec: number;
  phaseOffsetSec: number;
  isScramble?: boolean;
}

/** 車両用の灯火 */
export type VehicleLamp = 'green' | 'yellow' | 'red';
/** 歩行者用の灯火 */
export type PedestrianLamp = 'walk' | 'blink' | 'stop';

/** 通常の交差点の周期 [s]（コイト1015号サイクル準拠の 2 現示 + 全赤クリアランス） */
export const SIGNAL_CYCLE_SEC = 62;
/** スクランブル交差点の周期 [s]（東西の青 → 南北の青 → 歩行者専用の 3 現示 + 全赤クリアランス） */
export const SCRAMBLE_SIGNAL_CYCLE_SEC = 80;
/** スクランブル交差点で東西フェーズが終わる位置（周期に対する割合） */
const SCRAMBLE_EW_END = 0.35;
/** スクランブル交差点で歩行者専用が始まる位置（周期に対する割合） */
export const SCRAMBLE_PED_PHASE_START = 0.7;
/** 車両用の青の終わりの黄の長さ [s] */
export const VEHICLE_YELLOW_SEC = 3;
/** 歩行者用の青の終わりの点滅の長さ [s] */
export const PED_BLINK_SEC = 5;

/** 通常交差点の基準フェーズ境界 [s]（62秒サイクル） */
const NORMAL_ALL_RED_INIT_END = 2;
const NORMAL_EW_END = 30;
const NORMAL_ALL_RED_GAP_END = 34;
/** スクランブル交差点の基準全赤クリアランス時間 [s]（60秒サイクル） */
const SCRAMBLE_CLEARANCE_SEC = 2;

/** 歩行者用音響信号の鳴動モード */
export type PedestrianSignalAudioMode = 'none' | 'piyo' | 'kakko' | 'scramble';

/**
 * 周期の中の位置 [s]
 * @param t 信号
 * @param elapsedSec 経過時間 [s]
 * @returns 0 以上 周期未満
 */
export function signalPhaseSec(t: SignalTiming, elapsedSec: number): number {
  const cycle = Math.max(2, t.cycleSec);
  return (((elapsedSec - t.phaseOffsetSec) % cycle) + cycle) % cycle;
}

/**
 * 向きが東西寄りか
 * @param heading 向き [rad]
 * @returns 東西寄りなら true
 */
function isEastWest(heading: number): boolean {
  return Math.abs(Math.cos(heading)) >= Math.abs(Math.sin(heading));
}

/**
 * 指定の向きの車両が青〜黄になる区間 [開始, 終了) [s]
 * @param t 信号
 * @param heading 車両の向き [rad]
 * @returns 区間
 */
function greenWindow(t: SignalTiming, heading: number): [number, number] {
  const cycle = Math.max(2, t.cycleSec);
  if (t.isScramble) {
    const clearance = SCRAMBLE_CLEARANCE_SEC * (cycle / SCRAMBLE_SIGNAL_CYCLE_SEC);
    return isEastWest(heading)
      ? [0, cycle * SCRAMBLE_EW_END - clearance]
      : [cycle * SCRAMBLE_EW_END, cycle * SCRAMBLE_PED_PHASE_START - clearance];
  }
  const scale = cycle / SIGNAL_CYCLE_SEC;
  return isEastWest(heading)
    ? [NORMAL_ALL_RED_INIT_END * scale, NORMAL_EW_END * scale]
    : [NORMAL_ALL_RED_GAP_END * scale, cycle];
}

/**
 * 車両用の灯火（青の終わりの黄を含む）
 * @param t 信号
 * @param elapsedSec 経過時間 [s]
 * @param heading 車両の向き [rad]
 * @returns 灯火
 */
export function vehicleLampAt(t: SignalTiming, elapsedSec: number, heading: number): VehicleLamp {
  const phase = signalPhaseSec(t, elapsedSec);
  const [start, end] = greenWindow(t, heading);
  if (phase < start || phase >= end) return 'red';
  return phase >= end - Math.min(VEHICLE_YELLOW_SEC, (end - start) / 3) ? 'yellow' : 'green';
}

/**
 * 歩行者用の青〜点滅の区間 [開始, 終了) [s]
 * @param t 信号
 * @param roadHeading 横切る車道の向き [rad]
 * @returns 区間
 */
function walkWindow(t: SignalTiming, roadHeading: number): [number, number] {
  const cycle = Math.max(2, t.cycleSec);
  if (t.isScramble) {
    const clearance = SCRAMBLE_CLEARANCE_SEC * (cycle / SCRAMBLE_SIGNAL_CYCLE_SEC);
    return [cycle * SCRAMBLE_PED_PHASE_START, cycle - clearance];
  }
  // 横切る車道と直交する向きの車両が青の間（その車両側が黄になる前に赤へ戻す）
  const [start, end] = greenWindow(t, roadHeading + Math.PI / 2);
  return [start, end - Math.min(VEHICLE_YELLOW_SEC, (end - start) / 3)];
}

/**
 * 歩行者用の灯火（青の終わりは点滅）
 * @param t 信号
 * @param elapsedSec 経過時間 [s]
 * @param roadHeading 横断歩道が横切る車道の向き [rad]（スクランブルでは使わない）
 * @returns 灯火
 */
export function pedestrianLampAt(t: SignalTiming, elapsedSec: number, roadHeading: number): PedestrianLamp {
  const phase = signalPhaseSec(t, elapsedSec);
  const [start, end] = walkWindow(t, roadHeading);
  if (phase < start || phase >= end) return 'stop';
  return phase >= end - Math.min(PED_BLINK_SEC, (end - start) / 2) ? 'blink' : 'walk';
}

/**
 * コイト1015号音響式信号機の鳴動モードを判定する。
 * 点滅中・全赤中は 'none' を返し、誘導音を即時遮断する。
 * @param t 信号
 * @param elapsedSec 経過時間 [s]
 * @returns 鳴動モード（'piyo' | 'kakko' | 'scramble' | 'none'）
 */
export function pedestrianSignalAudioModeAt(t: SignalTiming, elapsedSec: number): PedestrianSignalAudioMode {
  if (t.isScramble) {
    return pedestrianLampAt(t, elapsedSec, 0) === 'walk' ? 'scramble' : 'none';
  }
  if (pedestrianLampAt(t, elapsedSec, Math.PI / 2) === 'walk') return 'piyo';
  if (pedestrianLampAt(t, elapsedSec, 0) === 'walk') return 'kakko';
  return 'none';
}
