import { VEHICLES, type VehicleCategory } from '../../game/constants';
import {
  computeEnginePitchAndCutoff,
  computeSpatialAttenuationAndPan,
  type EngineGear,
  type EngineProfile,
  getEngineSoundProfile,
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
  profile: EngineProfile;
  /** 音量（距離減衰後） */
  gain: number;
  /** ステレオパン（-1..1） */
  pan: number;
  /** 再生速度（回転数） */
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
  driverId: string | null;
  lightsOccupied?: boolean;
  towingTractorId: string | null;
}

/**
 * エンジンがかかっている車両か（無人の駐車車両・牽引されるトレーラー・線路の列車・爆発した車両は鳴らさない）
 * @param v 車両の状態
 * @returns かかっていれば true
 */
export function isVehicleEngineRunning(v: VehicleEngineSource): boolean {
  if (v.exploded || v.category === 'train' || v.towingTractorId !== null) return false;
  if (VEHICLES[v.category]?.silentEngine) return false;
  // ゲスト側には運転者 ID が届かないため、乗車中フラグでも判定する
  return v.driverId !== null || v.lightsOccupied === true;
}

/**
 * 自車以外のエンジンがかかっている車両の、聞こえる音の一覧を作る（近い＝大きく聞こえる順）
 * @param vehicles 全車両
 * @param listener 聞く位置
 * @param listener.x ワールド X
 * @param listener.y ワールド Y
 * @param ownVehicleId 自分が運転している車両（自車の音は別に鳴らす。無ければ null）
 * @returns エンジン音の再生指定
 */
export function mixOtherVehicleEngines(
  vehicles: Iterable<VehicleEngineSource>,
  listener: { x: number; y: number },
  ownVehicleId: string | null,
): VehicleEnginePlayback[] {
  const list: VehicleEnginePlayback[] = [];
  for (const v of vehicles) {
    if (v.id === ownVehicleId || !isVehicleEngineRunning(v)) continue;
    const { attenuation, pan } = computeSpatialAttenuationAndPan(
      v.x - listener.x,
      v.y - listener.y,
      OTHER_ENGINE_MAX_DISTANCE,
    );
    if (attenuation <= 0) continue;
    const speed = Math.hypot(v.vx, v.vy);
    const load = IDLE_GAIN_RATIO + (1 - IDLE_GAIN_RATIO) * Math.min(1, speed / FULL_GAIN_SPEED);
    list.push({
      vehicleId: v.id,
      profile: getEngineSoundProfile(v.category),
      gain: OTHER_ENGINE_GAIN * attenuation * attenuation * load,
      pan,
      playbackRate: computeEnginePitchAndCutoff(speed, v.gear, v.category).playbackRate,
    });
  }
  const audible = list.sort((a, b) => b.gain - a.gain).slice(0, MAX_OTHER_ENGINES);
  const total = Math.hypot(...audible.map((e) => e.gain));
  if (total > TOTAL_GAIN_LIMIT) for (const e of audible) e.gain *= TOTAL_GAIN_LIMIT / total;
  return audible;
}
