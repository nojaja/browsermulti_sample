/**
 * 自車以外の車両のドリフト・急ブレーキの音（shadow_sfx_and_casual_controls §2.5）
 */
import { VEHICLES } from '../../game/constants';
import type { VehicleCategory } from '../../game/GameTypes';
import { computeDopplerRatio, type MovingPoint } from './Doppler';
import {
  type BrakeSkidParams,
  computeBrakeSkidParams,
  computeSpatialAttenuationAndPan,
  type EngineUpdateExtras,
} from './SoundModel';
import { TireSkidVoice } from './TireSkidVoice';

/** 他の車両のスキッド音が聞こえる距離 [m] */
export const OTHER_SKID_MAX_DISTANCE = 70;
/** 自車のスキッド音に対する音量の割合 */
const OTHER_SKID_GAIN = 0.8;
/** 同時に鳴らす台数の上限（遠い車両から省く） */
export const MAX_OTHER_SKIDS = 4;
/** 滑りの収まり際に、音量を下げ始めるスリップ強度 */
const FADE_SKID_INTENSITY = 0.15;
/** 無音のまま、次の滑りに備えてノードを残す時間 [s] */
const KEEP_SILENT_SEC = 0.6;
/** ゲスト側で滑りの種類を推定する、最低の速さとドリフトとみなす横滑り [m/s] */
const GUEST_MIN_SPEED = 6;
const GUEST_DRIFT_LATERAL = 3;
/** 横滑りだけで skidding になる、滑りしきい値に対する倍率（VehiclePhysicsSystem と同じ） */
const SKID_LATERAL_RATIO = 2.2;

/** スキッド音を決めるのに使う車両の状態 */
export interface VehicleSkidSource {
  id: string;
  category: VehicleCategory;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  exploded: boolean;
  skidding: boolean;
  /** ドリフト中か（通信で届かないため、ゲスト側では undefined） */
  drifting?: boolean;
  skidIntensity: number;
  towingTractorId: string | null;
}

/** 他の車両 1 台のスキッド音の再生指定 */
export interface VehicleSkidPlayback {
  vehicleId: string;
  /** 音量（距離減衰後）と、ドップラー効果を掛けた周波数 */
  params: BrakeSkidParams;
  /** ステレオパン（-1..1） */
  pan: number;
}

/**
 * タイヤが鳴る滑り方をしているかを調べ、音の計算に使う状態を返す
 * ホスト側はスリップ強度で決める。ゲスト側には skidding しか届かないため、速さと横滑りから急ブレーキかドリフトかを推定する
 * （どちらでもない発進時の空転・通常のカーブでは鳴らさない）。
 * @param v 車両の状態
 * @param speed 速さ [m/s]
 * @returns 滑りの状態（鳴らさないなら null）
 */
function resolveSkidExtras(v: VehicleSkidSource, speed: number): EngineUpdateExtras | null {
  const latSpeed = Math.abs(v.vy * Math.cos(v.angle) - v.vx * Math.sin(v.angle));
  if (v.drifting !== undefined) {
    if (v.skidIntensity <= 0) return null;
    // 運転者 ID の無い車両のブレーキは物理更新の終わりに消えるため、ドリフトでない滑りはブレーキとして扱う
    return { skidIntensity: v.skidIntensity, drifting: v.drifting, braking: true, latSpeed };
  }
  if (!v.skidding || speed <= GUEST_MIN_SPEED) return null;
  const drifting = latSpeed >= GUEST_DRIFT_LATERAL;
  const braking = latSpeed <= VEHICLES[v.category].skidThreshold * SKID_LATERAL_RATIO;
  return drifting || braking ? { drifting, braking, latSpeed } : null;
}

/**
 * 車両 1 台のスキッド音を求める
 * @param v 車両の状態
 * @param listener 聞く位置
 * @returns 再生指定（聞こえないなら null）
 */
function buildSkidPlayback(v: VehicleSkidSource, listener: MovingPoint): VehicleSkidPlayback | null {
  if (v.exploded || v.towingTractorId !== null) return null;
  const { attenuation, pan } = computeSpatialAttenuationAndPan(
    v.x - listener.x,
    v.y - listener.y,
    OTHER_SKID_MAX_DISTANCE,
  );
  if (attenuation <= 0) return null;
  const speed = Math.hypot(v.vx, v.vy);
  const extras = resolveSkidExtras(v, speed);
  if (!extras) return null;
  const p = computeBrakeSkidParams(speed, extras, v.category);
  const fade = Math.min(1, (extras.skidIntensity ?? 1) / FADE_SKID_INTENSITY);
  const gain = OTHER_SKID_GAIN * attenuation * attenuation * fade;
  if (p.targetGain * gain <= 0) return null;
  const doppler = computeDopplerRatio(v, listener);
  return {
    vehicleId: v.id,
    pan,
    params: {
      ...p,
      targetGain: p.targetGain * gain,
      squealGain: p.squealGain * gain,
      filterHz: p.filterHz * doppler,
      squealHz: p.squealHz * doppler,
      formantBHz: p.formantBHz * doppler,
      lfoHz: p.lfoHz * doppler,
    },
  };
}

/**
 * 自車以外の滑っている車両の、聞こえるスキッド音の一覧を作る（大きく聞こえる順に上限の台数まで）
 * @param vehicles 全車両
 * @param listener 聞く位置
 * @param ownVehicleId 自分が運転している車両（自車の音は別に鳴らす。無ければ null）
 * @returns スキッド音の再生指定
 */
export function mixOtherVehicleSkids(
  vehicles: Iterable<VehicleSkidSource>,
  listener: MovingPoint,
  ownVehicleId: string | null,
): VehicleSkidPlayback[] {
  const list: VehicleSkidPlayback[] = [];
  for (const v of vehicles) {
    // 大半の車両は滑っていないため、先に外す
    if (v.id === ownVehicleId || (!v.skidding && v.skidIntensity <= 0)) continue;
    const item = buildSkidPlayback(v, listener);
    if (item) list.push(item);
  }
  return list.sort((a, b) => b.params.targetGain - a.params.targetGain).slice(0, MAX_OTHER_SKIDS);
}

/** 鳴らしている 1 台分のノード */
interface ActiveSkid {
  voice: TireSkidVoice;
  panner: StereoPannerNode | null;
  lastHeardSec: number;
}

/**
 * 自車以外の車両のスキッド音を、車両ごとに鳴らす
 */
export class OtherVehicleSkidPlayer {
  private readonly active = new Map<string, ActiveSkid>();

  /**
   * @param ctx AudioContext
   * @param noise ノイズの波形
   * @param output 出力先
   */
  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly noise: AudioBuffer,
    private readonly output: AudioNode,
  ) {}

  /**
   * 今の一覧に合わせて鳴らす。一覧から外れた車両は消音し、しばらく滑らなければノードを解放する。
   * @param list 車両ごとの再生指定
   */
  update(list: ReadonlyArray<VehicleSkidPlayback>): void {
    const now = this.ctx.currentTime;
    for (const e of list) {
      const skid = this.active.get(e.vehicleId) ?? this.start(e);
      skid.lastHeardSec = now;
      skid.voice.apply(e.params);
      skid.panner?.pan.setTargetAtTime(e.pan, now, 0.08);
    }
    for (const [id, skid] of this.active) {
      if (list.some((e) => e.vehicleId === id)) continue;
      if (now - skid.lastHeardSec > KEEP_SILENT_SEC) this.release(id, skid);
      else skid.voice.silence();
    }
  }

  /** すべて止める */
  stop(): void {
    for (const [id, skid] of this.active) this.release(id, skid);
  }

  /**
   * 1 台分のノードを作る
   * @param e 再生指定
   * @returns ノード
   */
  private start(e: VehicleSkidPlayback): ActiveSkid {
    const panner = typeof this.ctx.createStereoPanner === 'function' ? this.ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = e.pan;
      panner.connect(this.output);
    }
    const voice = new TireSkidVoice(this.ctx, this.noise, panner ?? this.output);
    const skid = { voice, panner, lastHeardSec: 0 };
    this.active.set(e.vehicleId, skid);
    return skid;
  }

  /**
   * 1 台分のノードを解放する
   * @param id 車両 ID
   * @param skid ノード
   */
  private release(id: string, skid: ActiveSkid): void {
    skid.voice.stop();
    skid.panner?.disconnect();
    this.active.delete(id);
  }
}
