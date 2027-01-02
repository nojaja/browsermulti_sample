import { resolveCruiseGear } from '../../game/config/vehicleDrivetrainConfig';
import { VEHICLES } from '../../game/constants';
import type { VehicleCategory } from '../../game/GameTypes';
import { computeDopplerRatio, type MovingPoint } from './Doppler';
import {
  computeEnginePlaybackRate,
  computeEngineTargetRpm,
  computeSpatialAttenuationAndPan,
  type EngineGear,
  getEngineSoundProfile,
  isSampledEngineProfile,
  type SampledEngineProfile,
} from './SoundModel';

/** 他の車両のエンジン音が聞こえる距離 [m] */
export const OTHER_ENGINE_MAX_DISTANCE = 70;
/** 他の車両のエンジン音の最大音量（自車は 0.16） */
const OTHER_ENGINE_GAIN = 0.26;
/** 停車中（アイドリング）の音量の割合 */
const IDLE_GAIN_RATIO = 0.5;
/** 音量が最大になる速度 [m/s] */
const FULL_GAIN_SPEED = 12;
/** 同時に鳴らす台数の上限（渋滞でも端末の負荷が増え続けないようにする。遠い車両から省く） */
export const MAX_OTHER_ENGINES = 24;
/** 重なった全車両の音量の上限（二乗和の平方根）。渋滞で音が割れないようにする */
const TOTAL_GAIN_LIMIT = 0.42;

/** 他の車両 1 台のエンジン音の再生指定 */
export interface VehicleEnginePlayback {
  vehicleId: string;
  profile: SampledEngineProfile;
  /** 音量（距離減衰後） */
  gain: number;
  /** ステレオパン（-1..1） */
  pan: number;
  /** 再生速度（回転数とドップラー効果） */
  playbackRate: number;
}

/** エンジン音を決めるのに使う車両の状態 */
export interface VehicleEngineSource {
  id: string;
  category: VehicleCategory;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gear: EngineGear;
  exploded: boolean;
  /** NPC の車両か（変速を計算していない） */
  isNpc?: boolean;
  isPoliceNpc?: boolean;
  driverId: string | null;
  lightsOccupied?: boolean;
  towingTractorId: string | null;
}

/** 変速を計算していない車両の回転が、速さの変化に追いつく時定数 [s]（急な発進・停止・変速で音が跳ねないようにする） */
const CRUISE_REV_SEC = 0.35;

/**
 * 変速を計算していない車両の、エンジンの回転の記録
 */
export class CruiseEngines {
  private readonly records = new WeakMap<VehicleEngineSource, { gear: EngineGear; rate: number }>();
  /** 1 フレームで目標の回転へ近づく割合 */
  private follow = 1;

  /**
   * フレームを始める
   * @param dtSec 経過時間 [s]
   */
  beginFrame(dtSec: number): void {
    this.follow = 1 - Math.exp(-dtSec / CRUISE_REV_SEC);
  }

  /**
   * エンジン音の再生速度を返す
   * プレイヤー・Bot の車両は計算済みのギアで決め、NPC と、ギアが通信で届かないゲスト側の車両は速さから求めたギアで決める。
   * @param v 車両の状態
   * @param speed 速さ [m/s]
   * @returns 再生速度
   */
  playbackRateOf(v: VehicleEngineSource, speed: number): number {
    const usesVehicleGear = !v.isNpc && !v.isPoliceNpc && v.driverId !== null;
    const spec = VEHICLES[v.category];
    const last = usesVehicleGear ? undefined : this.records.get(v);
    const gear = usesVehicleGear ? v.gear : resolveCruiseGear(last?.gear ?? 1, speed, spec.maxSpeed, spec.engineSound);
    const target = computeEnginePlaybackRate(spec.engineSound, computeEngineTargetRpm(speed, gear, v.category));
    if (usesVehicleGear) return target;
    if (!last) {
      this.records.set(v, { gear, rate: target });
      return target;
    }
    last.gear = gear;
    last.rate += (target - last.rate) * this.follow;
    return last.rate;
  }
}

/**
 * サンプリングベースのエンジン音が稼働している車両かを判定する。
 * 無人の駐車車両・牽引されるトレーラー・爆発した車両・engineSound が 'silent' または 'e231_500'（専用電車走行音）の車両は除外する。
 * @param v 車両の状態
 * @returns サンプリングエンジン音を鳴らすべきであれば true
 */
export function isVehicleEngineRunning(v: VehicleEngineSource): boolean {
  if (v.exploded || v.towingTractorId !== null) return false;
  if (!isSampledEngineProfile(getEngineSoundProfile(v.category))) return false;
  // ゲスト側には運転者 ID が届かないため、乗車中フラグでも判定する
  return v.driverId !== null || v.lightsOccupied === true;
}

/**
 * 単一車両のサンプリングエンジン再生指定を算出する。
 * mixOtherVehicleEngines の認知的複雑度を 10 以下に抑えるため切り出している。
 * @param v 対象車両
 * @param listener 聞く位置と速度
 * @param cruise 変速を計算していない車両の回転の記録
 * @returns 聞こえる場合は再生指定、聞こえない場合は null
 */
function buildOtherVehicleEnginePlayback(
  v: VehicleEngineSource,
  listener: MovingPoint,
  cruise: CruiseEngines,
): VehicleEnginePlayback | null {
  const dx = v.x - listener.x;
  const dy = v.y - listener.y;
  // 大半の車両は聞こえない距離にいるため、車種の判定や計算結果の作成より先に外す
  if (dx * dx + dy * dy >= OTHER_ENGINE_MAX_DISTANCE * OTHER_ENGINE_MAX_DISTANCE) return null;
  if (!isVehicleEngineRunning(v)) return null;
  const profile = getEngineSoundProfile(v.category);
  if (!isSampledEngineProfile(profile)) return null;
  const { attenuation, pan } = computeSpatialAttenuationAndPan(dx, dy, OTHER_ENGINE_MAX_DISTANCE);
  const speed = Math.hypot(v.vx, v.vy);
  const load =
    profile === 'ev'
      ? Math.min(1, speed * 0.4)
      : IDLE_GAIN_RATIO + (1 - IDLE_GAIN_RATIO) * Math.min(1, speed / FULL_GAIN_SPEED);
  if (load <= 0) return null;
  return {
    vehicleId: v.id,
    profile,
    gain: OTHER_ENGINE_GAIN * attenuation * attenuation * load,
    pan,
    playbackRate: cruise.playbackRateOf(v, speed) * computeDopplerRatio(v, listener),
  };
}

/**
 * 自車以外のエンジンがかかっている車両の、聞こえる音の一覧を作る（近い＝大きく聞こえる順）
 * @param vehicles 全車両
 * @param listener 聞く位置と速度
 * @param ownVehicleId 自分が運転している車両（自車の音は別に鳴らす。無ければ null）
 * @param cruise 変速を計算していない車両の回転の記録（省略時は、今の速さだけから求める）
 * @returns エンジン音の再生指定
 */
export function mixOtherVehicleEngines(
  vehicles: Iterable<VehicleEngineSource>,
  listener: MovingPoint,
  ownVehicleId: string | null,
  cruise = new CruiseEngines(),
): VehicleEnginePlayback[] {
  const list: VehicleEnginePlayback[] = [];
  for (const v of vehicles) {
    if (v.id === ownVehicleId) continue;
    const item = buildOtherVehicleEnginePlayback(v, listener, cruise);
    if (item) list.push(item);
  }
  return limitVehicleMix(list, MAX_OTHER_ENGINES, TOTAL_GAIN_LIMIT);
}

/**
 * 大きく聞こえる車両を残し、ゲインの二乗和が上限を超えたら全体を同じ倍率で下げる。
 * @param list 今回の再生指定
 * @param count 同時再生台数
 * @param limit 合成音量の上限
 * @returns 調整した一覧
 */
export function limitVehicleMix<T extends { gain: number }>(list: T[], count: number, limit: number): T[] {
  list.sort((a, b) => b.gain - a.gain);
  if (list.length > count) list.length = count;
  return normalizeVehicleGain(list, limit);
}

/**
 * 選択済みの車両の合成音量を二乗和の平方根で制限する。
 * @param list 音量順の再生指定
 * @param limit 合成音量の上限
 * @returns 調整した一覧
 */
export function normalizeVehicleGain<T extends { gain: number }>(list: T[], limit: number): T[] {
  let squared = 0;
  for (const e of list) squared += e.gain * e.gain;
  const total = Math.sqrt(squared);
  if (total > limit) for (const e of list) e.gain *= limit / total;
  return list;
}
