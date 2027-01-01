import type { PedestrianSignalAudioMode } from '../../../domain/road/signalTiming';
import type { VehicleCategory } from '../../game/constants';
import { type AirExhaustKind, computeAirBrakeGain, playAirExhaust } from './AirBrakeAudio';
import { AUDIO_ASSET_PATHS, RADIO_STATIONS, type RadioStation } from './audioConfig';
import { AudioPlayback } from './AudioPlayback';
import { EngineSoundDynamics } from './EngineSoundDynamics';
import { type LoopHandle, stopLoopHandle } from './LoopHandle';
import { OtherVehicleSkidPlayer, type VehicleSkidPlayback } from './OtherVehicleSkids';
import {
  computePedestrianSignalGain,
  Koito1015SynthEngine,
  type PedestrianSignalAudioInput,
  PedestrianSignalScheduler,
} from './PedestrianSignalAudio';
import { createProceduralHornBuffer } from './ProceduralBuffers';
import { RailNoisePlayer, type RailWheelPosition } from './RailRoadNoise';
import type { RoadNoisePlayback } from './RoadNoiseMix';
import { RoadNoisePlayer } from './RoadNoisePlayer';
import {
  computeBrakeSkidParams,
  computeEnginePitchAndCutoff,
  computeRocketLoopGain,
  computeScreamGain,
  type EngineGear,
  type EngineUpdateExtras,
  getEngineSoundProfile,
  isSampledEngineProfile,
  isSilentEngineProfile,
  type SampledEngineProfile,
} from './SoundModel';
import { TireSkidVoice } from './TireSkidVoice';
import {
  computeTrainChimeGain,
  TRAIN_CHIME_START_DISTANCE,
  type TrainChimePlayback,
  TrainChimeSynth,
} from './TrainChimeAudio';
import { TrainRunSynth } from './TrainRunAudio';
import type { TrainRunPlayback } from './TrainRunModel';
import type { VehicleEnginePlayback } from './VehicleEngineMix';

export { AUDIO_ASSET_PATHS, RADIO_STATIONS, type RadioStation };
export {
  type BlownStateSource,
  computeBrakeSkidParams,
  computeEnginePitchAndCutoff,
  computeEngineTargetRpm,
  computeRocketLoopGain,
  computeScreamGain,
  computeSpatialAttenuationAndPan,
  computeVehicleTireAudioScale,
  type EngineGear,
  type EngineProfile,
  type EngineUpdateExtras,
  getEngineSoundProfile,
  getHornSoundProfile,
  isPlayerBlownAirborne,
  isSampledEngineProfile,
  isSilentEngineProfile,
  isTrainEngineProfile,
  type SampledEngineProfile,
} from './SoundModel';
/** 試合開始の拍手の音量 */
const APPLAUSE_GAIN = 0.4;
/** 目的地ミッション成功音の音量 */
const MISSION_COMPLETE_GAIN = 0.6;

/** 車両 BGM 1 曲の再生指定 */
export interface VehicleMusicPlayback {
  /** 音声アセットキー */
  track: string;
  /** 音量（距離減衰後） */
  gain: number;
  /** ステレオパン（-1..1） */
  pan: number;
  /** true のとき再生開始時に曲中のランダムな位置から再生する */
  randomStart?: boolean;
  /** ドップラー効果による高さの倍率（省略時は 1） */
  doppler?: number;
}

/**
 * Web Audio API による SE・エンジン音変調・カーラジオ・環境音・無線サウンドエンジン
 * SE は事前生成 WAV、BGM・ラジオは OGG 優先（MP3 フォールバック）を再生し、未ロード時はプロシージャル合成へフォールバックする
 */
export class AudioEngine extends AudioPlayback {
  // エンジン音ノード
  private engineBufSource: AudioBufferSourceNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private engineProfile: SampledEngineProfile | null = null;
  private readonly engineDynamics = new EngineSoundDynamics();

  // ブレーキ・スキッド音ノード
  private skidVoice: TireSkidVoice | null = null;
  /** 自車以外のブレーキ・スキッド音 */
  private otherSkids: OtherVehicleSkidPlayer | null = null;
  private roadNoise: RoadNoisePlayer | null = null;
  private railNoise: RailNoisePlayer | null = null;
  /** 自車以外のエンジン音（車両 ID ごと） */
  private otherEngineLoops = new Map<string, LoopHandle>();
  /** 今のフレームで鳴らし続けるループのキー（毎フレーム使い回す） */
  private readonly wantedLoopKeys = new Set<string>();
  private ambienceLoop: LoopHandle | null = null;
  private sirenLoop: LoopHandle | null = null;
  private hornLoop: LoopHandle | null = null;
  private trainRunSynth: TrainRunSynth | null = null;
  private pedSignalSynth: Koito1015SynthEngine | null = null;
  private pedSignalScheduler: PedestrianSignalScheduler | null = null;
  private trainChimeSynth: TrainChimeSynth | null = null;
  /** 電車の音のうち、先に作っておく処理の残り（電車のいるマップで始める） */
  private trainPrepareSteps: Array<() => void> | null = null;
  private rocketLoop: LoopHandle | null = null;

  /**
   * エンジン音・カーラジオフレーム更新
   *
   * 車両搭乗状態・速度・ギア・AT 変速状態に応じてエンジン音のピッチとフィルタを更新し、カーラジオを進める。
   * 降車時はエンジン音とラジオループを即座に停止し、無音（silent）や電車（e231_500）は通常エンジンバッファを鳴らさない。
   * @param active エンジン稼働中か（車両搭乗中）
   * @param speedMetersPerSec 車両速度（m/s）
   * @param gear ギア段数（1..6）
   * @param dt 経過時間（秒）
   * @param category 車両カテゴリ
   * @param extras 追加車両状態
   */
  updateEngine(
    active: boolean,
    speedMetersPerSec: number,
    gear: EngineGear = 1,
    dt = 0.016,
    category?: VehicleCategory,
    extras?: EngineUpdateExtras,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    this.releaseIdleBgmBuffers(dt);
    if (!active) {
      this.stopEngineNodes();
      this.radio.stop();
      return;
    }

    const profile = getEngineSoundProfile(category);
    if (!isSampledEngineProfile(profile)) {
      this.stopEngineSourceNodes();
      if (isSilentEngineProfile(profile)) {
        this.updateBrakeSkidAudio(speedMetersPerSec, extras, category);
      } else {
        this.stopBrakeSkidNodes();
      }
      this.radio.update(dt);
      return;
    }

    if (this.engineProfile !== profile) {
      this.stopEngineNodes();
      this.engineProfile = profile;
    }

    this.ensureEngineNodes(profile);

    const { rpm, gainScale, airborneBoost, throttle } = this.engineDynamics.step(
      speedMetersPerSec,
      gear,
      dt,
      profile,
      category,
      extras,
    );
    const { pitchHz, cutoffHz, playbackRate } = computeEnginePitchAndCutoff(
      speedMetersPerSec,
      gear,
      category,
      extras?.maxSpeed,
      airborneBoost,
      rpm,
      throttle,
    );
    this.applyEngineAudioParams(pitchHz, cutoffHz, playbackRate, gainScale);
    this.updateBrakeSkidAudio(speedMetersPerSec, extras, category);
    this.radio.update(dt);
  }

  /**
   * エンジン音源ノードの周波数・フィルタ・音量を反映する
   * @param pitchHz 発振周波数
   * @param cutoffHz ローパスカットオフ周波数
   * @param playbackRate 再生倍率
   * @param gainScale 音量倍率
   */
  private applyEngineAudioParams(pitchHz: number, cutoffHz: number, playbackRate: number, gainScale: number): void {
    if (!this.ctx) return;
    if (this.engineBufSource) {
      this.engineBufSource.playbackRate.setTargetAtTime(playbackRate, this.ctx.currentTime, 0.05);
    } else if (this.engineOsc) {
      this.engineOsc.frequency.setTargetAtTime(pitchHz, this.ctx.currentTime, 0.05);
    }
    this.engineFilter?.frequency.setTargetAtTime(cutoffHz, this.ctx.currentTime, 0.05);
    if (this.engineGain) {
      const baseGain = this.engineBufSource ? 0.16 : 0.06;
      this.engineGain.gain.setTargetAtTime(baseGain * gainScale, this.ctx.currentTime, 0.05);
    }
  }

  /**
   * リアルなブレーキ・タイヤスキッド音を速度・横滑り量・車種タイヤ特性に応じて更新する
   * @param speedMetersPerSec 車速（m/s）
   * @param extras 追加車両状態
   * @param category 車両カテゴリ
   */
  private updateBrakeSkidAudio(
    speedMetersPerSec: number,
    extras?: EngineUpdateExtras,
    category?: VehicleCategory,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const lat = extras?.latSpeed ?? 0;
    const isDrifting = Boolean(extras?.drifting || extras?.handbraking);
    const isHardBraking = Boolean(extras?.braking && speedMetersPerSec > 4.0);
    const isExtremeSlip = lat >= 5.5 && speedMetersPerSec > 6.0;
    const activeSkid = !extras?.airborne && (isDrifting || isHardBraking || isExtremeSlip);
    if (!activeSkid) {
      this.skidVoice?.silence();
      return;
    }
    this.skidVoice ??= new TireSkidVoice(this.ctx, this.noiseBuffer, this.outdoorBus?.input ?? this.masterGain);
    this.skidVoice.apply(computeBrakeSkidParams(speedMetersPerSec, extras, category));
  }

  /**
   * エンジン音ノード初期化
   * @param profile 車両エンジンプロファイル
   * @remarks エンジン用のローパスフィルタ・ゲイン・音源ノードが未構築の場合に生成して再生開始する。
   */
  private ensureEngineNodes(profile: SampledEngineProfile): void {
    if (!this.ctx || !this.masterGain) return;
    // フィルタとゲインは常に同時に作成・解放する
    if (this.engineGain) return;

    const engineBuf = this.buffers.get(`sfx/engine_${profile}`) ?? this.buffers.get('sfx/engine_sedan');
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = engineBuf ? 0.16 : 0.06;
    this.engineFilter.connect(this.engineGain).connect(this.outdoorBus?.input ?? this.masterGain);

    if (engineBuf) {
      this.engineBufSource = this.ctx.createBufferSource();
      this.engineBufSource.buffer = engineBuf;
      this.engineBufSource.loop = true;
      this.engineBufSource.connect(this.engineFilter);
      this.engineBufSource.start();
    } else {
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.connect(this.engineFilter);
      this.engineOsc.start();
    }
  }

  /**
   * 空間環境音・サイレン・列車音更新
   *
   * 都市環境音・近接サイレン・車両クラクション・電車の走行音の空間音響を更新する。
   * リスナー周囲の交通状況と緊急車両の接近を立体音響でリアルタイムに表現するため。
   * @param params 空間音響更新パラメータ
   * @param params.inGame ゲームプレイ中フラグ
   * @param params.inVehicle 車両搭乗中フラグ
   * @param params.sirenType 最寄りサイレン種別
   * @param params.sirenDistance 最寄りサイレン距離（メートル）
   * @param params.hornActive 周囲車両クラクション鳴動フラグ
   * @param params.hornProfile クラクション音プロファイル
   * @param params.hornDistance クラクション音源距離（メートル）
   * @param params.hornPan クラクションステレオパン（-1..1）
   * @param params.train 最も近い電車（無ければ null）
   * @param params.railNoise 線路上の最寄りの編成
   * @param params.roadNoise 周囲の車両の接地音
   * @param params.vehicleMusic 周囲の車両 BGM（曲ごとに最も大きく聞こえる車両の音量・ステレオパン）
   * @param params.otherEngines 自車以外の車両のエンジン音
   * @param params.sirenDoppler サイレンのドップラー効果（高さの倍率）
   * @param params.hornDoppler クラクションのドップラー効果（高さの倍率）
   * @param params.otherSkids 自車以外の車両のドリフト・急ブレーキの音
   * @param params.buildingEcho 周りのビルによる反響の強さ（0〜1）
   * @param params.rocketDistance 最寄り飛行中ロケット弾距離（メートル）
   * @param params.rocketPan 最寄り飛行中ロケット弾ステレオパン（-1..1）
   * @param params.pedSignal 最寄り歩行者用音響信号の状態
   */
  updateSpatialAmbience(params: {
    inGame: boolean;
    inVehicle: boolean;
    sirenType: 'none' | 'police' | 'ambulance';
    sirenDistance: number;
    hornActive?: boolean;
    hornProfile?: 'car' | 'truck';
    hornDistance?: number;
    hornPan?: number;
    train?: TrainRunPlayback | null;
    railNoise?: (TrainRunPlayback & RailWheelPosition) | null;
    roadNoise?: readonly RoadNoisePlayback[];
    vehicleMusic?: ReadonlyArray<VehicleMusicPlayback>;
    otherEngines?: ReadonlyArray<VehicleEnginePlayback>;
    otherSkids?: ReadonlyArray<VehicleSkidPlayback>;
    sirenDoppler?: number;
    hornDoppler?: number;
    buildingEcho?: number;
    rocketDistance?: number;
    rocketPan?: number;
    pedSignal?: PedestrianSignalAudioInput;
  }): void {
    if (!this.ctx || !this.masterGain) return;
    if (!params.inGame) {
      this.stopAmbienceAndSpatial();
      return;
    }

    this.outdoorBus?.setAmount(params.buildingEcho ?? 0);
    this.updateCityAmbienceLoop(params.inVehicle);
    this.updateSirenLoop(params.sirenType, params.sirenDistance, params.sirenDoppler);
    this.updateTrainRun(params.train ?? null, params.railNoise ?? null);
    this.updateRoadNoise(params.roadNoise ?? []);
    this.updateHornLoop(
      params.hornActive ?? false,
      params.hornProfile ?? 'car',
      params.hornDistance ?? Infinity,
      params.hornPan ?? 0,
      params.hornDoppler,
    );
    this.updateVehicleMusicLoops(params.vehicleMusic ?? []);
    this.updateOtherEngineLoops(params.otherEngines ?? []);
    this.updateOtherSkids(params.otherSkids ?? []);
    this.updateRocketLoop(params.rocketDistance ?? Number.POSITIVE_INFINITY, params.rocketPan ?? 0);
    if (params.pedSignal) {
      this.updatePedestrianSignalAudio(
        params.pedSignal.signalId,
        params.pedSignal.mode,
        params.pedSignal.distance,
        params.pedSignal.dtSec,
      );
    }
  }

  /**
   * 歩行者用音響信号（コイト1015号）の鳴き交わし・即時遮断を更新する
   * @param signalId 最も近い信号交差点 ID（範囲外なら null）
   * @param mode 鳴動モード
   * @param distance 距離 [m]
   * @param dtSec 経過時間 [s]
   */
  private updatePedestrianSignalAudio(
    signalId: string | null,
    mode: PedestrianSignalAudioMode,
    distance: number,
    dtSec: number,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    if (!this.pedSignalSynth || !this.pedSignalScheduler) {
      this.pedSignalSynth = new Koito1015SynthEngine(this.ctx, this.seGain ?? this.masterGain);
      this.pedSignalScheduler = new PedestrianSignalScheduler(this.pedSignalSynth);
    }
    this.pedSignalScheduler.update(signalId, mode, computePedestrianSignalGain(distance), dtSec);
  }

  /**
   * 電車チャイム／発車メロディを距離減衰付きで再生する共通ヘルパー（再生中の距離の変化は戻り値で伝える）
   * @param kind 種別（approach: ATOS / departure: JRE-IKST-010-01）
   * @param distance 電車または駅までの距離 [m]
   * @returns 再生中の音（鳴らさない場合は null）
   */
  private playTrainChime(kind: 'approach' | 'departure', distance: number): TrainChimePlayback | null {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return null;
    if (distance > TRAIN_CHIME_START_DISTANCE) return null;
    this.trainChimeSynth ??= new TrainChimeSynth(this.ctx, this.seGain ?? this.masterGain);
    const gain = computeTrainChimeGain(distance);
    return kind === 'approach'
      ? this.trainChimeSynth.playApproachChime(gain)
      : this.trainChimeSynth.playDepartureMelody(gain);
  }

  /**
   * 電車到着前の ATOS 型接近チャイムを距離減衰付きで再生する
   * @param distance 電車または到着駅までの距離 [m]
   * @returns 再生中の音（鳴らさない場合は null）
   */
  playTrainApproachChime(distance: number): TrainChimePlayback | null {
    return this.playTrainChime('approach', distance);
  }

  /**
   * 電車発車時の JRE-IKST-010-01 発車メロディを距離減衰付きで再生する
   * @param distance 電車または発車駅までの距離 [m]
   * @returns 再生中の音（鳴らさない場合は null）
   */
  playTrainDepartureMelody(distance: number): TrainChimePlayback | null {
    return this.playTrainChime('departure', distance);
  }

  /**
   * ロケット飛行音ループ更新（最も近い飛行中のロケットの距離・定位。無ければ止める）
   * @param distance 最も近いロケットまでの距離 [m]
   * @param pan ステレオパン（-1..1）
   */
  private updateRocketLoop(distance: number, pan: number): void {
    const gainVal = computeRocketLoopGain(distance);
    if (gainVal <= 0) {
      this.rocketLoop = this.clearLoopHandle(this.rocketLoop);
      return;
    }
    const key = 'sfx/rocket_loop';
    const buf = this.buffers.get(key);
    if (!buf) return;
    this.rocketLoop = this.syncLoopHandle(
      this.rocketLoop,
      key,
      buf,
      gainVal,
      0.05,
      Math.max(-0.85, Math.min(0.85, pan)),
    );
  }

  /**
   * 試合開始の拍手を 1 回鳴らす
   */
  playMatchStartApplause(): void {
    this.playBufferOrFallback('sfx/match_start_applause', APPLAUSE_GAIN, () => {});
  }

  /**
   * 目的地ミッション成功のレジスター音を 1 回鳴らす
   */
  playMissionComplete(): void {
    this.playBufferOrFallback('sfx/mission_complete', MISSION_COMPLETE_GAIN, () => {});
  }

  /**
   * 爆発で吹き飛んだプレイヤーの悲鳴を距離減衰付きで 1 回鳴らす（60m 以上は鳴らさない）
   * @param distanceMeters リスナーからの距離 [m]
   */
  playPlayerBlownScream(distanceMeters: number): void {
    const gainVal = computeScreamGain(distanceMeters);
    if (gainVal <= 0) return;
    this.playBufferOrFallback('sfx/player_blown_scream', gainVal, () => {});
  }

  /**
   * 再生対象から外れたループを停止する
   * @param loops キーごとのループ
   * @param wanted 再生を続けるキーの集合
   */
  private stopUnusedLoops(loops: Map<string, LoopHandle>, wanted: Set<string>): void {
    for (const [key, handle] of loops) {
      if (wanted.has(key)) continue;
      stopLoopHandle(handle);
      loops.delete(key);
    }
  }

  /**
   * 自車以外の車両のエンジン音を、車両ごとのループで鳴らす（一覧から外れた車両の音は止める）
   * @param list 車両ごとの音量・ステレオパン・再生速度
   */
  private updateOtherEngineLoops(list: ReadonlyArray<VehicleEnginePlayback>): void {
    this.wantedLoopKeys.clear();
    for (const e of list) this.wantedLoopKeys.add(e.vehicleId);
    this.stopUnusedLoops(this.otherEngineLoops, this.wantedLoopKeys);
    for (let i = 0; i < list.length; i++) this.syncOtherEngineLoop(list[i], i);
  }

  /**
   * 自車以外の車両 1 台のエンジン音を同期・開始する
   * @param e 音量・ステレオパン・再生速度
   * @param index 一覧での順番（同じ音源の車両が同時に鳴り始めても波形が重ならないよう、開始位置をずらす）
   */
  private syncOtherEngineLoop(e: VehicleEnginePlayback, index: number): void {
    const key = `sfx/engine_${e.profile}`;
    const buf = this.buffers.get(key) ?? this.buffers.get('sfx/engine_sedan');
    if (!this.ctx || !buf) return;
    let handle = this.otherEngineLoops.get(e.vehicleId);
    if (handle) {
      this.syncLoopHandle(handle, key, buf, e.gain, 0.08, e.pan);
    } else {
      const offsetSec = ((index * 0.37) % 1) * buf.duration;
      handle = this.startSimpleLoop(key, buf, e.gain, e.pan, this.outdoorBus?.input, offsetSec);
      this.otherEngineLoops.set(e.vehicleId, handle);
    }
    this.followPlaybackRate(handle, e.playbackRate);
  }

  /**
   * 自車以外の車両のドリフト・急ブレーキの音を更新する
   * @param list 車両ごとの再生指定
   */
  private updateOtherSkids(list: ReadonlyArray<VehicleSkidPlayback>): void {
    if (list.length > 0 && this.ctx && this.noiseBuffer && this.outdoorBus) {
      this.otherSkids ??= new OtherVehicleSkidPlayer(this.ctx, this.noiseBuffer, this.outdoorBus.input);
    }
    this.otherSkids?.update(list);
  }

  /**
   * 単一の車両 BGM ループを同期・開始する
   * @param m 車両 BGM の音量・パン・再生設定
   */
  private syncVehicleMusicLoop(m: VehicleMusicPlayback): void {
    if (this.requestBuffer(m.track) !== 'loaded') return;
    const buf = this.buffers.get(m.track);
    if (!buf || !this.ctx) return;
    const pan = Math.max(-0.85, Math.min(0.85, m.pan));
    const handle = this.vehicleMusicLoops.get(m.track);
    if (handle) {
      this.followPlaybackRate(handle, m.doppler);
      handle.gain.gain.setTargetAtTime(m.gain, this.ctx.currentTime, 0.1);
      handle.panner?.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.1);
      return;
    }
    const offsetSec = m.randomStart ? Math.random() * buf.duration : undefined;
    this.vehicleMusicLoops.set(m.track, this.startSimpleLoop(m.track, buf, m.gain, pan, this.bgmGain, offsetSec));
  }

  /**
   * 車両 BGM ループ更新
   * 指定された曲を取得し（遅延読み込み。読み込むまでは無音）、読み込み後は距離に応じた音量・ステレオパンでループ再生する。
   * 指定から外れた曲（聞こえる範囲の外・流すタイミング外）は止める。
   * @param list 曲ごとの音量・ステレオパン
   */
  private updateVehicleMusicLoops(list: ReadonlyArray<VehicleMusicPlayback>): void {
    this.wantedLoopKeys.clear();
    for (const m of list) this.wantedLoopKeys.add(m.track);
    this.stopUnusedLoops(this.vehicleMusicLoops, this.wantedLoopKeys);
    for (const m of list) {
      this.syncVehicleMusicLoop(m);
    }
  }

  /**
   * 都市環境音ループ更新
   * @param inVehicle 乗車中フラグ
   * @remarks 乗車状態に応じて都市環境音の目標ゲインを補間・再生する。
   */
  private updateCityAmbienceLoop(inVehicle: boolean): void {
    if (!this.ctx) return;
    const ambBuf = this.buffers.get('sfx/city_ambience');
    if (!ambBuf) return;

    const targetGain = inVehicle ? 0.02 : 0.055;
    if (!this.ambienceLoop) {
      this.ambienceLoop = this.startSimpleLoop('sfx/city_ambience', ambBuf, targetGain);
    } else {
      this.ambienceLoop.gain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.15);
    }
  }

  /**
   * 近接サイレン音ループ更新
   * @param sirenType サイレン種別
   * @param sirenDistance 音源までの距離（m）
   * @param doppler ドップラー効果による高さの倍率
   * @remarks 距離減衰を適用してパトカー・救急車のサイレン音を更新または停止する。
   */
  private updateSirenLoop(sirenType: 'none' | 'police' | 'ambulance', sirenDistance: number, doppler?: number): void {
    if (sirenType === 'none' || sirenDistance >= 65) {
      this.sirenLoop = this.clearLoopHandle(this.sirenLoop);
      return;
    }
    const key = sirenType === 'ambulance' ? 'sfx/siren_ambulance_jp' : 'sfx/siren_police_jp';
    const buf = this.buffers.get(key);
    if (!buf) return;
    const gainVal = Math.max(0, 1 - sirenDistance / 65) * 0.22;
    this.sirenLoop = this.syncLoopHandle(this.sirenLoop, key, buf, gainVal, 0.08);
    this.followPlaybackRate(this.sirenLoop, doppler);
  }

  /**
   * 電車の走行音・加速音・ブレーキ音の更新
   * @param train 最も近い電車（無ければ null）
   * @param rail 最も近い線路上の編成
   */
  private updateTrainRun(train: TrainRunPlayback | null, rail: (TrainRunPlayback & RailWheelPosition) | null): void {
    if (train && !this.trainRunSynth && this.ctx && this.masterGain && this.noiseBuffer) {
      this.trainRunSynth = new TrainRunSynth(this.ctx, this.seGain ?? this.masterGain, this.noiseBuffer);
    }
    if (train) this.prepareTrainSounds();
    const output = this.trainRunSynth?.update(train);
    if (rail && !this.railNoise && this.ctx && this.noiseBuffer && this.masterGain) {
      this.railNoise = new RailNoisePlayer(this.ctx, this.noiseBuffer, this.seGain ?? this.masterGain);
    }
    this.railNoise?.update(rail, rail?.id === train?.id ? (output ?? null) : null);
  }

  /** @param list 周囲の車両のロードノイズ */
  private updateRoadNoise(list: readonly RoadNoisePlayback[]): void {
    if (list.length && !this.roadNoise && this.ctx && this.noiseBuffer && this.outdoorBus) {
      this.roadNoise = new RoadNoisePlayer(this.ctx, this.noiseBuffer, this.outdoorBus.input);
    }
    this.roadNoise?.update(list);
  }

  /**
   * 電車が近づいた瞬間・駅の音が鳴る瞬間に画面が止まらないよう、重い波形を 1 フレームに 1 つずつ先に作る
   */
  private prepareTrainSounds(): void {
    if (!this.trainRunSynth || !this.ctx || !this.masterGain) return;
    if (!this.trainPrepareSteps) {
      this.trainChimeSynth ??= new TrainChimeSynth(this.ctx, this.seGain ?? this.masterGain);
      this.trainPrepareSteps = [...this.trainRunSynth.prepareSteps(), ...this.trainChimeSynth.prepareSteps()];
    }
    this.trainPrepareSteps.shift()?.();
  }

  /**
   * バス・トラックの空気ブレーキのエア排気音を、距離で減衰させて 1 回鳴らす
   * @param kind 排気の種類
   * @param distance 車両までの距離 [m]
   * @param pan ステレオパン（-1..1）
   */
  playVehicleAirBrake(kind: AirExhaustKind, distance: number, pan: number): void {
    const volume = computeAirBrakeGain(distance);
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || volume <= 0) return;
    const output = this.outdoorBus?.input ?? this.masterGain;
    let destination: AudioNode = output;
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = pan;
      panner.connect(output);
      destination = panner;
    }
    playAirExhaust({ ctx: this.ctx, noise: this.noiseBuffer, destination }, kind, volume);
  }

  /**
   * 車両クラクション音ループ更新
   * @param active クラクション再生フラグ
   * @param profile クラクション種別
   * @param distance 音源までの距離（m）
   * @param pan ステレオパン値
   * @param doppler ドップラー効果による高さの倍率
   * @remarks 距離減衰とステレオパンニングを適用してクラクション音を更新または停止する。
   */
  private updateHornLoop(
    active: boolean,
    profile: 'car' | 'truck',
    distance: number,
    pan: number,
    doppler?: number,
  ): void {
    if (!this.ctx || !active || distance >= 55) {
      this.hornLoop = this.clearLoopHandle(this.hornLoop);
      return;
    }
    const key = profile === 'truck' ? 'sfx/horn_truck' : 'sfx/horn_car';
    const buf = this.buffers.get(key) ?? createProceduralHornBuffer(this.ctx, profile);
    const gainVal = Math.max(0, 1 - distance / 55) * 0.28;
    const panVal = Math.max(-0.85, Math.min(0.85, pan));
    this.hornLoop = this.syncLoopHandle(this.hornLoop, key, buf, gainVal, 0.04, panVal);
    this.followPlaybackRate(this.hornLoop, doppler);
  }

  /**
   * ループの再生速度を、なめらかに追従させる
   * @param handle ループ
   * @param rate 再生速度の倍率
   */
  private followPlaybackRate(handle: LoopHandle, rate = 1): void {
    if (this.ctx) handle.source.playbackRate.setTargetAtTime(rate, this.ctx.currentTime, 0.08);
  }

  /**
   * ループハンドル停止・解放
   * @param handle 停止対象のループハンドル
   * @returns 常に null
   * @remarks ハンドルが存在する場合に再生を停止して null を返す。
   */
  private clearLoopHandle(handle: LoopHandle | null): null {
    stopLoopHandle(handle);
    return null;
  }

  /**
   * ループハンドル同期更新
   * @param handle 現在のループハンドル
   * @param key アセットキー
   * @param buf オーディオバッファ
   * @param gainVal 目標ゲイン
   * @param timeConstant ゲイン補間時定数
   * @param panVal オプションのステレオパン値
   * @returns 更新後のループハンドル
   * @remarks キーが一致する場合はゲインとパンを更新し、未開始またはキー変更時は新規ループを開始する。
   */
  private syncLoopHandle(
    handle: LoopHandle | null,
    key: string,
    buf: AudioBuffer,
    gainVal: number,
    timeConstant: number,
    panVal?: number,
  ): LoopHandle {
    if (!this.ctx) {
      return this.startSimpleLoop(key, buf, gainVal, panVal, this.outdoorBus?.input);
    }
    if (!handle || handle.key !== key) {
      stopLoopHandle(handle);
      return this.startSimpleLoop(key, buf, gainVal, panVal, this.outdoorBus?.input);
    }
    handle.gain.gain.setTargetAtTime(gainVal, this.ctx.currentTime, timeConstant);
    if (panVal !== undefined && handle.panner) {
      handle.panner.pan.setTargetAtTime(panVal, this.ctx.currentTime, timeConstant);
    }
    return handle;
  }

  /**
   * ゲーム内全ループ音停止
   *
   * エンジン音・カーラジオ・都市環境音・空間ループ音をすべて一括停止する。
   * ゲーム終了時やリザルト画面遷移時のオーディオ残留を防ぐため。
   */
  stopAllGameLoops(): void {
    this.stopEngineNodes();
    this.radio.stop();
    this.stopAmbienceAndSpatial();
  }

  /**
   * エンジン音源ノードのみ停止・解放する（スキッド音ノードは維持する）
   */
  private stopEngineSourceNodes(): void {
    try {
      this.engineBufSource?.stop();
      this.engineBufSource?.disconnect();
      this.engineOsc?.stop();
      this.engineOsc?.disconnect();
      this.engineFilter?.disconnect();
      this.engineGain?.disconnect();
    } catch {
      // ignore
    }
    this.engineBufSource = null;
    this.engineOsc = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.engineProfile = null;
    this.engineDynamics.reset();
  }

  /**
   * エンジン音ノード停止・解放
   *
   * 再生中のエンジン音ソース・オシレータ・フィルタ・ゲインとスキッド音をすべて停止・切断し参照をクリアする。
   * 降車時や車両プロファイル切替時にオーディオリークを防ぐため。
   */
  private stopEngineNodes(): void {
    this.stopEngineSourceNodes();
    this.stopBrakeSkidNodes();
  }

  /**
   * ブレーキ・スキッド音ノードを停止・解放する
   */
  private stopBrakeSkidNodes(): void {
    this.skidVoice?.stop();
    this.skidVoice = null;
  }

  /**
   * 環境音・空間ループ一括停止
   *
   * 都市環境音・サイレン・クラクション・列車走行音の全空間ループを停止・解放する。
   * 非ゲーム中やポーズ時に環境音が鳴り続けないようにするため。
   */
  private stopAmbienceAndSpatial(): void {
    stopLoopHandle(this.ambienceLoop);
    this.ambienceLoop = null;
    stopLoopHandle(this.sirenLoop);
    this.sirenLoop = null;
    stopLoopHandle(this.hornLoop);
    this.hornLoop = null;
    this.trainRunSynth?.stop();
    stopLoopHandle(this.rocketLoop);
    this.rocketLoop = null;
    for (const handle of this.vehicleMusicLoops.values()) stopLoopHandle(handle);
    this.vehicleMusicLoops.clear();
    this.stopUnusedLoops(this.otherEngineLoops, new Set());
    this.otherSkids?.stop();
    this.roadNoise?.stop();
    this.railNoise?.stop();
    this.outdoorBus?.setAmount(0);
    this.pedSignalScheduler?.reset();
  }
}
