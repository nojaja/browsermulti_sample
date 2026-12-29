import type { PedestrianSignalAudioMode } from '../../../domain/road/signalTiming';
import { ENGINE_SOUND_PROFILES } from '../../game/config/vehicleDrivetrainConfig';
import { VEHICLES, type VehicleCategory, type WeaponId } from '../../game/constants';
import { type AirExhaustKind, computeAirBrakeGain, playAirExhaust } from './AirBrakeAudio';
import {
  AUDIO_ASSET_PATHS,
  BGM_IDLE_RELEASE_SEC,
  isBgmKey,
  isLazyAudioKey,
  MENU_BGM_KEY,
  RADIO_STATIONS,
  type RadioStation,
} from './audioConfig';
import {
  computePedestrianSignalGain,
  Koito1015SynthEngine,
  type PedestrianSignalAudioInput,
  PedestrianSignalScheduler,
} from './PedestrianSignalAudio';
import {
  createProceduralHornBuffer,
  createSeamlessRadioStaticBuffer,
  createWhiteNoiseBuffer,
} from './ProceduralBuffers';
import {
  computeBrakeSkidParams,
  computeEnginePitchAndCutoff,
  computeEngineTargetRpm,
  computeRocketLoopGain,
  computeScreamGain,
  type EngineGear,
  type EngineUpdateExtras,
  getEngineSoundProfile,
  isSampledEngineProfile,
  isSilentEngineProfile,
  type SampledEngineProfile,
} from './SoundModel';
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

/** 選局ノイズの効果音アセットキー */
const SFX_RADIO_STATIC = 'sfx/radio_static';
/** 拳銃の発砲音のアセットキー */
const SHOT_PISTOL_KEY = 'sfx/shot_pistol';
/** 試合開始の拍手の音量 */
const APPLAUSE_GAIN = 0.4;

/** カーラジオ背景ホワイトノイズのゲイン */
const RADIO_NOISE_GAIN = 0.012;
/** 曲の読み込み中に流すラジオノイズのゲイン */
const RADIO_STATIC_LOOP_GAIN = 0.08;

interface LoopHandle {
  key: string;
  source: AudioBufferSourceNode;
  gain: GainNode;
  filter?: BiquadFilterNode;
  panner?: StereoPannerNode;
}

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
}

interface VehicleRadioState {
  stationIndex: number;
  positionSec: number;
  step: number;
}

/**
 * Web Audio API による SE・エンジン音変調・カーラジオ・環境音・無線サウンドエンジン
 * SE は事前生成 WAV、BGM・ラジオは OGG 優先（MP3 フォールバック）を再生し、未ロード時はプロシージャル合成へフォールバックする
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private seGain: GainNode | null = null;
  private bgmVolume = 0.5;
  private seVolume = 0.8;
  private buffers = new Map<string, AudioBuffer>();
  private rawAudioCache = new Map<string, ArrayBuffer>();
  /** 読み込み中の音源（同じ音源を二重にデコードしないため） */
  private readonly inflightLoads = new Map<string, Promise<boolean>>();
  /** 鳴らしていない曲の、鳴らさなくなってからの時間 [秒] */
  private readonly idleBgmSec = new Map<string, number>();
  /** 遅延読み込み中・取得に失敗した音声アセットキー */
  private loadingKeys = new Set<string>();
  private failedKeys = new Set<string>();
  private preloadStarted = false;
  private menuBgmDesired = false;
  private silentUnlocked = false;
  private noiseBuffer: AudioBuffer | null = null;

  // エンジン音ノード
  private engineBufSource: AudioBufferSourceNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private engineProfile: SampledEngineProfile | null = null;
  private engineRpm = 0;
  private engineThrottle = 0;
  private engineRpmInitialized = false;
  private engineRevOffset = 0;
  private launchRevTimer = 0;
  private prevThrottleActive = false;

  // ブレーキ・スキッド音ノード
  private skidNoiseSource: AudioBufferSourceNode | null = null;
  private skidBandFilter: BiquadFilterNode | null = null;
  private skidFormantA: BiquadFilterNode | null = null;
  private skidFormantB: BiquadFilterNode | null = null;
  private skidDampingFilter: BiquadFilterNode | null = null;
  private skidLfo: OscillatorNode | null = null;
  private skidLfoGain: GainNode | null = null;
  private skidSquealGain: GainNode | null = null;
  private skidGain: GainNode | null = null;

  // ループチャンネル群
  private radioLoop: LoopHandle | null = null;
  private radioStaticLoop: LoopHandle | null = null;
  private radioStaticBuffer: AudioBuffer | null = null;
  /** 車両 BGM のループ（曲ごと） */
  private vehicleMusicLoops = new Map<string, LoopHandle>();
  /** 自車以外のエンジン音（車両 ID ごと） */
  private otherEngineLoops = new Map<string, LoopHandle>();
  /** 今のフレームで鳴らし続けるループのキー（毎フレーム使い回す） */
  private readonly wantedLoopKeys = new Set<string>();
  private radioNoiseSource: AudioBufferSourceNode | null = null;
  private radioNoiseGain: GainNode | null = null;
  private menuBgmLoop: LoopHandle | null = null;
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

  private volume = 0.6;
  private stationIndex = 0;
  private radioStep = 0;
  private radioTimer = 0;
  private radioPositionSec = 0;
  private radioFilterEnabled = true;
  private activeVehicleId: string | null = null;
  private vehicleRadios = new Map<string, VehicleRadioState>();
  private lastCollisionMs = 0;
  private lastVehicleRunOverMs = 0;
  private lastPoliceRadioMs = 0;

  /**
   * AudioContext アンロック・初期化
   * @remarks ユーザー操作を契機に AudioContext を生成・再開し、サイレント再生アンロックとプリロードを実行する。
   */
  unlock(): void {
    this.configureAudioSession();
    this.ensureAudioContext();
    if (!this.ctx) return;

    if (this.ctx.state !== 'running' && typeof this.ctx.resume === 'function') {
      void this.ctx.resume();
    }
    this.triggerSilentUnlock();
    if (!this.preloadStarted) {
      this.preloadStarted = true;
      void this.preloadAssets();
    }
  }

  /**
   * 止められた音の再開
   * @remarks 電話・画面の切り替えなどでブラウザや OS が止めた AudioContext を再開する。まだ一度も鳴らしていなければ何もしない。
   */
  resumeIfStopped(): void {
    if (!this.ctx || this.ctx.state === 'running' || document.hidden) return;
    // 操作が必要な環境では失敗するが、次の操作の unlock で再開する
    this.ctx.resume().catch(() => undefined);
  }

  /**
   * AudioSession 種別設定
   * @remarks iOS 等の navigator.audioSession が利用可能な場合に ambient モードへ設定し、マナーモード時は消音されるようにする。
   */
  private configureAudioSession(): void {
    try {
      const { audioSession } = navigator as { audioSession?: { type?: string } };
      if (audioSession && audioSession.type !== 'ambient') audioSession.type = 'ambient';
    } catch {
      // ignore unsupported audioSession
    }
  }

  /**
   * AudioContext およびマスターゲイン初期化
   * @remarks 未生成の場合に AudioContext・masterGain・ホワイトノイズバッファを構築する。
   */
  private ensureAudioContext(): void {
    if (this.ctx) return;
    const AudioCtx =
      typeof AudioContext !== 'undefined'
        ? AudioContext
        : (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(this.ctx.destination);
    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = this.bgmVolume;
    this.bgmGain.connect(this.masterGain);
    this.seGain = this.ctx.createGain();
    this.seGain.gain.value = this.seVolume;
    this.seGain.connect(this.masterGain);
    this.noiseBuffer = createWhiteNoiseBuffer(this.ctx, 2.0);
  }

  /**
   * 無音バッファ再生によるオーディオ解除
   * @remarks モバイルブラウザ等の自動再生制限解除のため、初回のみ無音1サンプルを再生する。
   */
  private triggerSilentUnlock(): void {
    if (!this.ctx || this.silentUnlocked) return;
    this.silentUnlocked = true;
    try {
      const silent = this.ctx.createBuffer(1, 1, this.ctx.sampleRate || 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = silent;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch {
      // ignore
    }
  }

  /**
   * オーディオアセット事前読み込み
   *
   * 効果音とタイトル BGM を並列フェッチ・デコードしてバッファへキャッシュする。
   * 再生時の遅延をなくし、未ロード時はプロシージャル合成へフォールバックできるようにするため。
   * @returns 読み込み試行完了時に解決する Promise
   */
  async preloadAssets(): Promise<void> {
    if (!this.ctx) return;
    await this.preloadNonBgmAssets();
    if (this.menuBgmDesired && !this.menuBgmLoop) {
      this.startMenuBgm();
    }
  }

  /**
   * 効果音とタイトル BGM の事前読み込み
   * AudioContext があるときはデコードし、作成前は取得した生バイト列をキャッシュする。
   * @returns 読み込み試行完了時に解決する Promise
   */
  async preloadNonBgmAssets(): Promise<void> {
    // タイトル曲はデコードすると約 100MB になるため、メニューで流すとき以外はデコードしない
    const skipTitle = this.ctx !== null && !this.menuBgmDesired;
    const keys = Object.keys(AUDIO_ASSET_PATHS).filter(
      (key) => !isLazyAudioKey(key) && !(skipTitle && key === MENU_BGM_KEY),
    );
    await Promise.allSettled(
      keys.map(async (key) => {
        if (this.ctx) {
          await this.loadBuffer(key);
        } else {
          await this.prefetchRawBuffer(key);
        }
      }),
    );
  }

  /**
   * 音源の生バイト列を事前フェッチしてメモリキャッシュする
   * @param key 音声アセットキー
   * @returns 取得した ArrayBuffer（失敗時は null）
   */
  private async prefetchRawBuffer(key: string): Promise<ArrayBuffer | null> {
    const cached = this.rawAudioCache.get(key);
    if (cached) return cached;
    const urlOrUrls = AUDIO_ASSET_PATHS[key];
    if (!urlOrUrls) return null;
    const candidates = Array.isArray(urlOrUrls) ? urlOrUrls : [urlOrUrls];
    for (const url of candidates) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const arr = await res.arrayBuffer();
        this.rawAudioCache.set(key, arr);
        return arr;
      } catch {
        // 次の候補フォーマットを試行（fetch の無い環境もここで失敗扱いになる）
      }
    }
    return null;
  }

  /**
   * 音源 1 件の取得・デコード
   * 候補 URL を順に試し、最初に成功したものをバッファへキャッシュする。
   * @param key 音声アセットキー
   * @returns 読み込めたら true
   */
  private loadBuffer(key: string): Promise<boolean> {
    if (this.buffers.has(key)) return Promise.resolve(true);
    if (!this.ctx || !AUDIO_ASSET_PATHS[key]) return Promise.resolve(false);
    const load = this.inflightLoads.get(key) ?? this.fetchAndDecode(key, this.ctx);
    this.inflightLoads.set(key, load);
    return load;
  }

  /**
   * 音源 1 件を取得してデコードし、バッファへ入れる（loadBuffer から、読み込み中でないときだけ呼ぶ）
   * 圧縮された元データは、手放して読み直すことのある曲（bgm/*）の分だけ残す。
   * @param key 音声アセットキー
   * @param ctx デコードに使う AudioContext
   * @returns 読み込めたら true
   */
  private async fetchAndDecode(key: string, ctx: AudioContext): Promise<boolean> {
    try {
      const raw = await this.prefetchRawBuffer(key);
      if (!raw) return false;
      const rawForDecode = typeof raw.slice === 'function' ? raw.slice(0) : raw;
      this.buffers.set(key, await ctx.decodeAudioData(rawForDecode));
      if (!isBgmKey(key)) this.rawAudioCache.delete(key);
      return true;
    } catch {
      return false;
    } finally {
      this.inflightLoads.delete(key);
    }
  }

  /**
   * 曲が鳴っている（またはメニュー・乗っている車のラジオで、これから鳴らす）か
   * @param key 音声アセットキー
   * @returns 使っていれば true
   */
  private isBgmInUse(key: string): boolean {
    if (key === MENU_BGM_KEY) return this.menuBgmDesired;
    if (this.activeVehicleId && this.getCurrentStation().assetKey === key) return true;
    return this.radioLoop?.key === key || this.vehicleMusicLoops.has(key);
  }

  /**
   * 鳴らしていない曲のデコード済みデータを手放す
   * 1 曲で 60〜100MB あり、残すと局を替えるたびに増えてスマホのメモリを使い切るため。
   * 降りてすぐ乗り直したときのために最後の 1 曲だけ少し残し、手放した曲は次に鳴らすときにデコードし直す。
   * @param dt 経過時間（秒）
   */
  private releaseIdleBgmBuffers(dt: number): void {
    let newestIdle: string | null = null;
    // 毎フレーム呼ばれるため、曲の一覧の配列は作らない（反復中に手放しても Map の反復は続けられる）
    for (const key of this.buffers.keys()) {
      if (!isBgmKey(key)) continue;
      const idle = this.advanceIdleBgmSec(key, dt);
      if (idle === null) continue;
      if (idle >= BGM_IDLE_RELEASE_SEC) this.releaseBgmBuffer(key);
      else if (newestIdle === null) newestIdle = key;
      else newestIdle = this.releaseOlderIdleBgm(newestIdle, key);
    }
  }

  /**
   * 曲を鳴らしていない時間を進める
   * @param key 音声アセットキー
   * @param dt 経過時間（秒）
   * @returns 鳴らしていない秒数（使っている曲と、数え始めたばかりの曲は null）
   */
  private advanceIdleBgmSec(key: string, dt: number): number | null {
    if (this.isBgmInUse(key)) {
      this.idleBgmSec.delete(key);
      return null;
    }
    const elapsed = this.idleBgmSec.get(key);
    // 読み込み終わった直後の曲は、これから鳴らすところなので、次の更新まで手放さない
    const idle = elapsed === undefined ? 0 : elapsed + dt;
    this.idleBgmSec.set(key, idle);
    return elapsed === undefined ? null : idle;
  }

  /**
   * 鳴らしていない 2 曲のうち、鳴らさなくなってから長い方を手放す
   * @param a 曲
   * @param b 曲
   * @returns 残した曲
   */
  private releaseOlderIdleBgm(a: string, b: string): string {
    const older = (this.idleBgmSec.get(a) ?? 0) >= (this.idleBgmSec.get(b) ?? 0) ? a : b;
    this.releaseBgmBuffer(older);
    return older === a ? b : a;
  }

  /**
   * 曲のデコード済みデータを手放す
   * @param key 音声アセットキー
   */
  private releaseBgmBuffer(key: string): void {
    this.buffers.delete(key);
    this.idleBgmSec.delete(key);
  }

  /**
   * 遅延読み込み音源の取得要求
   * 未取得なら 1 度だけ取得を始める（読み込み中・失敗済みは何もしない）。完了後の再生は次フレームの更新で行う。
   * @param key 音声アセットキー
   * @returns 読み込み状態（loaded: 再生可能、loading: 読み込み中、failed: 取得できなかった）
   */
  private requestBuffer(key: string): 'loaded' | 'loading' | 'failed' {
    if (this.buffers.has(key)) return 'loaded';
    if (this.failedKeys.has(key)) return 'failed';
    if (!this.loadingKeys.has(key)) {
      this.loadingKeys.add(key);
      void this.loadBuffer(key).then((ok) => {
        this.loadingKeys.delete(key);
        if (!ok) this.failedKeys.add(key);
      });
    }
    return 'loading';
  }

  /**
   * マスター音量設定
   *
   * 0..1 の範囲にクランプしてマスターゲインノードの音量を更新する。
   * ユーザー設定やミュート操作を全チャンネルへ一括反映するため。
   * @param vol 設定音量（0..1）
   */
  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain) {
      this.masterGain.gain.value = this.volume;
    }
  }

  /**
   * BGM・ラジオ音量設定
   * @param vol 設定音量（0..1）
   */
  setBgmVolume(vol: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    if (this.bgmGain) {
      this.bgmGain.gain.value = this.bgmVolume;
    }
  }

  /**
   * BGM・ラジオ音量取得
   * @returns 現在の BGM 音量（0..1）
   */
  getBgmVolume(): number {
    return this.bgmVolume;
  }

  /**
   * SE（効果音・車両音）音量設定
   * @param vol 設定音量（0..1）
   */
  setSeVolume(vol: number): void {
    this.seVolume = Math.max(0, Math.min(1, vol));
    if (this.seGain) {
      this.seGain.gain.value = this.seVolume;
    }
  }

  /**
   * SE（効果音・車両音）音量取得
   * @returns 現在の SE 音量（0..1）
   */
  getSeVolume(): number {
    return this.seVolume;
  }

  /**
   * ラジオ帯域フィルタ ON/OFF 切替
   *
   * カーラジオのバンドパスフィルタと背景ノイズの有効状態を反転し、再生中のループへ即時反映する。
   * ラジオ質感エフェクトの有無を聴き比べられるようにするため。
   * @returns 切替後にフィルタが有効なら true
   */
  toggleRadioFilter(): boolean {
    this.radioFilterEnabled = !this.radioFilterEnabled;
    if (this.radioLoop?.filter) {
      this.applyRadioFilterType(this.radioLoop.filter);
    }
    if (this.radioNoiseGain) {
      this.radioNoiseGain.gain.value = this.radioFilterEnabled ? RADIO_NOISE_GAIN : 0;
    }
    return this.radioFilterEnabled;
  }

  /**
   * ラジオ帯域フィルタ有効状態取得
   * @returns フィルタが有効なら true
   */
  isRadioFilterEnabled(): boolean {
    return this.radioFilterEnabled;
  }

  /**
   * ラジオ帯域フィルタ種別適用
   * @param filter 対象のフィルタノード
   * @remarks 有効時は bandpass、無効時は振幅特性がフラットな allpass にしてノード接続を変えずにバイパスする。
   */
  private applyRadioFilterType(filter: BiquadFilterNode): void {
    filter.type = this.radioFilterEnabled ? 'bandpass' : 'allpass';
  }

  /**
   * 現在のラジオ局取得
   *
   * 選択中のラジオ局定義オブジェクトを返す。
   * HUD 表示や再生ループの局判定で安全に現在の局情報を参照するため。
   * @returns 現在のラジオ局定義
   */
  getCurrentStation(): RadioStation {
    const idx = Math.max(0, Math.min(this.stationIndex, RADIO_STATIONS.length - 1));
    return RADIO_STATIONS[idx];
  }

  /**
   * ラジオ局変更適用
   *
   * 指定局インデックスへ切り替え、乗車中車両の保存状態を更新し、必要ならチューニングノイズを鳴らす。
   * 局変更時の状態リセット・保存・ノイズ演出を共通化するため。
   * @param index 切り替え先の局インデックス
   * @param withStatic 切り替え時のザザッという選局ノイズを再生するか
   * @returns 切り替え後のラジオ局定義
   */
  private applyRadioStationChange(index: number, withStatic: boolean): RadioStation {
    this.stationIndex = index;
    this.radioStep = 0;
    this.radioTimer = 0;
    this.radioPositionSec = 0;
    if (this.activeVehicleId) {
      this.vehicleRadios.set(this.activeVehicleId, {
        stationIndex: this.stationIndex,
        positionSec: this.radioPositionSec,
        step: this.radioStep,
      });
    }
    this.stopRadioLoop();
    if (withStatic) {
      this.playBufferOrFallback(SFX_RADIO_STATIC, 0.25, () => this.playProceduralNoiseBurst(0.18, 1200, 0.14));
    }
    return this.getCurrentStation();
  }

  /**
   * ラジオ局順次切り替え
   *
   * 現在の局から次のラジオ局へ循環切り替えする。
   * ゲーム中のラジオボタン押下で手軽に選局できるようにするため。
   * @returns 切り替え後のラジオ局定義
   */
  cycleRadioStation(): RadioStation {
    return this.applyRadioStationChange((this.stationIndex + 1) % RADIO_STATIONS.length, true);
  }

  /**
   * 指定インデックスラジオ局選択
   *
   * 指定された局インデックスが有効範囲内かつ現在と異なる場合に局を切り替える。
   * メニューや同期処理から特定の局を直接指定できるようにするため。
   * @param index 選択する局インデックス
   * @returns 現在のラジオ局定義
   */
  selectRadioStation(index: number): RadioStation {
    if (index < 0 || index >= RADIO_STATIONS.length) {
      return this.getCurrentStation();
    }
    if (this.stationIndex !== index) {
      return this.applyRadioStationChange(index, true);
    }
    return this.getCurrentStation();
  }

  /**
   * RADIO OFF（先頭の局）を除く局から、ランダムに 1 局の番号を選ぶ
   * @param rng 乱数生成関数
   * @returns 局インデックス
   */
  private pickPlayableStationIndex(rng: () => number): number {
    const playableCount = RADIO_STATIONS.length - 1;
    return 1 + (Math.floor(rng() * playableCount) % playableCount);
  }

  /**
   * ランダムラジオ局選択
   *
   * RADIO OFF を除く再生可能な局からランダムに1局を選んで切り替える。
   * テストやランダム選局機能でノイズなしに局を割り当てるため。
   * @param rng 乱数生成関数
   * @returns 選択されたラジオ局定義
   */
  selectRandomRadioStation(rng: () => number = Math.random): RadioStation {
    return this.applyRadioStationChange(this.pickPlayableStationIndex(rng), false);
  }

  /**
   * 車両乗車時ラジオ選定・再開
   *
   * 初回乗車時はランダムな局と開始位置を決定し、再乗車時は前回の局と続きの位置から再開する。
   * 車両ごとに異なるラジオ番組が流れているような実在感を演出するため。
   * @param vehicleId 乗車した車両の識別子
   * @param rng 乱数生成関数
   * @returns 選択または再開されたラジオ局定義
   */
  enterVehicleRadio(vehicleId: string, rng: () => number = Math.random): RadioStation {
    if (this.activeVehicleId && this.activeVehicleId !== vehicleId) {
      this.exitVehicleRadio(this.activeVehicleId);
    }
    this.activeVehicleId = vehicleId;
    const saved = this.vehicleRadios.get(vehicleId);
    if (saved) {
      this.stationIndex = saved.stationIndex;
      this.radioPositionSec = saved.positionSec;
      this.radioStep = saved.step;
      this.radioTimer = 0;
      this.stopRadioLoop();
      return this.getCurrentStation();
    }

    const index = this.pickPlayableStationIndex(rng);
    const st = RADIO_STATIONS[index];
    const buf = st.assetKey ? this.buffers.get(st.assetKey) : undefined;
    const duration = buf && buf.duration > 0 ? buf.duration : 120;
    const startSec = rng() * duration;
    const startStep = Math.floor(rng() * st.notesHz.length);

    this.stationIndex = index;
    this.radioPositionSec = startSec;
    this.radioStep = startStep;
    this.radioTimer = 0;
    this.stopRadioLoop();
    this.vehicleRadios.set(vehicleId, {
      stationIndex: index,
      positionSec: startSec,
      step: startStep,
    });
    return this.getCurrentStation();
  }

  /**
   * 車両降車時ラジオ保存・停止
   *
   * 車両降車時に現在のラジオ局と再生位置を保存し、再生を停止する。
   * 同じ車に再度乗った際に前回の続きからラジオを聴けるようにするため。
   * @param vehicleId 降車した車両の識別子（省略時は現在乗車中車両）
   */
  exitVehicleRadio(vehicleId?: string): void {
    const targetId = vehicleId ?? this.activeVehicleId;
    if (targetId) {
      this.vehicleRadios.set(targetId, {
        stationIndex: this.stationIndex,
        positionSec: this.radioPositionSec,
        step: this.radioStep,
      });
    }
    if (!vehicleId || this.activeVehicleId === vehicleId) {
      this.activeVehicleId = null;
    }
    this.stopRadioLoop();
  }

  /**
   * 武器発砲音再生
   *
   * 武器種別に対応する発砲 SE を再生し、バッファ未ロード時はプロシージャル合成音へフォールバックする。
   * 武器ごとの射撃感を聴覚的に区別するため。
   * @param weaponId 発砲した武器 ID
   */
  playShot(weaponId: WeaponId = 'pistol'): void {
    // AudioContext 作成前の判定は再生処理（playProceduralNoiseBurst / playBufferOrFallback）側で行う
    if (weaponId === 'fist') {
      this.playProceduralNoiseBurst(0.08, 700, 0.14);
      return;
    }
    const keyMap: Record<string, string> = {
      pistol: SHOT_PISTOL_KEY,
      dual_pistol: SHOT_PISTOL_KEY,
      smg: 'sfx/shot_smg',
      shotgun: 'sfx/shot_shotgun',
      rocket: 'sfx/shot_rocket',
      flamethrower: 'sfx/shot_flame',
      grenade: SHOT_PISTOL_KEY,
      molotov: 'sfx/shot_flame',
    };
    const key = keyMap[weaponId] ?? SHOT_PISTOL_KEY;
    this.playBufferOrFallback(key, 0.34, () => {
      this.playOscFallback('sawtooth', weaponId === 'shotgun' ? 140 : 220, 45, 0.09, 0.25);
    });
  }

  /**
   * オシレータフォールバック音再生
   *
   * 指定波形のオシレータを短時間鳴らして簡易効果音を合成再生する。
   * 外部 WAV ファイル読み込み前やオフライン環境でも効果音が無音にならないようにするため。
   * @param type オシレータ波形種別
   * @param startFreq 開始周波数（Hz）
   * @param endFreq 終了周波数（Hz）
   * @param durationSec 再生時間（秒）
   * @param peakGain 最大ゲイン
   * @param stepTimeSec ステップ周波数切替時刻（省略時は指数スイープ）
   */
  private playOscFallback(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    durationSec: number,
    peakGain: number,
    stepTimeSec?: number,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (stepTimeSec !== undefined) {
      osc.frequency.setValueAtTime(endFreq, now + stepTimeSec);
    } else {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + durationSec);
    }
    gain.gain.setValueAtTime(peakGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain).connect(this.seGain ?? this.masterGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  }

  /**
   * 素手パンチ（近接攻撃）がヒットしたときの打撃音を再生する。
   */
  playPunchHit(): void {
    this.playBufferOrFallback('sfx/punch_hit', 0.36, () => {
      this.playOscFallback('sine', 160, 48, 0.08, 0.32);
      this.playProceduralNoiseBurst(0.055, 520, 0.22);
    });
  }

  /**
   * 爆発音再生
   *
   * 距離減衰を適用した爆発効果音を再生する（未ロード時は低周波フォールバック）。
   * 遠方の爆発と至近距離の爆発で迫力と音量バランスを適切に変えるため。
   * @param distanceMeters リスナーからの距離（メートル）
   */
  playExplosion(distanceMeters = 0): void {
    const atten = Math.max(0.12, 1 - Math.min(80, distanceMeters) / 85);
    this.playBufferOrFallback('sfx/explosion', 0.55 * atten, () => {
      this.playOscFallback('triangle', 110, 28, 0.35, 0.5 * atten);
    });
  }

  /**
   * 車両衝突音再生
   *
   * 衝突速度に応じた音量・再生レートで衝突音を再生する（85ms クールダウン付き）。
   * 連続接触による耳障りな多重発音を防止しつつ衝撃の強さを伝えるため。
   * @param impactSpeed 衝突相対速度（m/s）
   */
  playCollision(impactSpeed = 8): void {
    if (!this.ctx || !this.masterGain) return;
    const nowMs = Date.now();
    if (nowMs - this.lastCollisionMs < 85) return;
    this.lastCollisionMs = nowMs;

    const intensity = Math.max(0.15, Math.min(1, impactSpeed / 22));
    this.playBufferOrFallback(
      'sfx/collision',
      0.38 * intensity,
      () => this.playProceduralNoiseBurst(0.15, 420, 0.28 * intensity),
      0.85 + intensity * 0.25,
    );
  }

  /**
   * 車両轢き衝撃音再生
   *
   * NPC やプレイヤーが車両に轢かれたときの衝撃音を距離・速度減衰付きで再生する。
   * 接触の重みと距離感を音で表現しつつ 80ms クールダウンで連打を防ぐため。
   * @param distanceMeters リスナーからの距離（メートル）
   * @param impactSpeed 衝突速度（m/s）
   */
  playVehicleRunOver(distanceMeters = 0, impactSpeed = 10): void {
    if (!this.ctx || !this.masterGain) return;
    const nowMs = Date.now();
    if (nowMs - this.lastVehicleRunOverMs < 80) return;
    this.lastVehicleRunOverMs = nowMs;

    const atten = Math.max(0.15, 1 - Math.min(45, distanceMeters) / 50);
    const speedFactor = Math.max(0.55, Math.min(1.15, 0.55 + impactSpeed / 26));
    const rate = 0.92 + Math.min(1, Math.max(0, impactSpeed / 30)) * 0.16;
    this.playBufferOrFallback(
      'sfx/vehicle_run_over',
      0.55 * atten * speedFactor,
      () => this.playProceduralNoiseBurst(0.14, 340, 0.25 * atten),
      rate,
    );
  }

  /**
   * アイテム取得音再生
   *
   * ピックアップ取得時の効果音を再生する（未ロード時は高音サイン波フォールバック）。
   * アイテム回収の達成感を即時フィードバックするため。
   */
  playPickup(): void {
    this.playBufferOrFallback('sfx/pickup', 0.32, () => {
      this.playOscFallback('sine', 587.33, 880, 0.2, 0.22, 0.08);
    });
  }

  /**
   * UI クリック音再生
   *
   * メニューやボタン操作時のクリック効果音を再生する。
   * ユーザー操作に対する軽快な応答性を提供するため。
   */
  playUiClick(): void {
    this.playBufferOrFallback('sfx/ui_click', 0.26, () => {
      this.playOscFallback('triangle', 900, 500, 0.05, 0.18);
    });
  }

  /**
   * 撃破時笑い声効果音再生
   *
   * 他プレイヤーを倒したときの死亡時笑い声効果音を4つの分割バリエーションからランダムに1つ再生する。
   * 撃破演出にコミカルなアクセントを加え、単調さを防ぐため。
   * @param rng 乱数生成関数
   */
  playPlayerDeathLaugh(rng: () => number = Math.random): void {
    const keys = [
      'sfx/player_death_laugh_1',
      'sfx/player_death_laugh_2',
      'sfx/player_death_laugh_3',
      'sfx/player_death_laugh_4',
    ] as const;
    const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * keys.length);
    const chosenKey = keys[idx];
    if (this.buffers.has(chosenKey)) {
      this.playBufferOrFallback(chosenKey, 0.45, () => {});
      return;
    }
    const fallbackKey = keys.find((k) => this.buffers.has(k));
    if (fallbackKey) {
      this.playBufferOrFallback(fallbackKey, 0.45, () => {});
    }
  }

  /**
   * 警察無線演出: スクエルチ + バンドパス (300Hz〜3,400Hz) + 軽微ホワイトノイズ
   */
  playPoliceRadio(): void {
    if (!this.ctx || !this.masterGain) return;
    const nowMs = Date.now();
    if (nowMs - this.lastPoliceRadioMs < 2500) return;
    this.lastPoliceRadioMs = nowMs;

    this.playBufferOrFallback('sfx/police_radio_squelch', 0.3, () => this.playProceduralNoiseBurst(0.25, 1350, 0.16));
  }

  /**
   * メニュー BGM 開始
   *
   * タイトル・メニュー用 BGM の再生要求フラグを立て、音源ロード済みであればループ再生を開始する。
   * プリロード完了前でも再生要求を保持してロード完了直後に自動再生するため。
   */
  startMenuBgm(): void {
    this.menuBgmDesired = true;
    if (!this.ctx || !this.masterGain) return;
    if (this.menuBgmLoop) return;
    const buf = this.buffers.get(MENU_BGM_KEY);
    if (!buf) {
      // 試合中に手放しているので、メニューへ戻ったら読み直す
      void this.loadBuffer(MENU_BGM_KEY).then((ok) => {
        if (ok && this.menuBgmDesired && this.buffers.has(MENU_BGM_KEY)) this.startMenuBgm();
      });
      return;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.22;
    src.connect(gain).connect(this.bgmGain ?? this.masterGain);
    src.start();
    this.menuBgmLoop = { key: MENU_BGM_KEY, source: src, gain };
  }

  /**
   * メニュー BGM 停止
   *
   * メニュー BGM の再生要求フラグを解除し、再生中のループノードを停止・切断する。
   * ゲーム本編への遷移時にタイトル曲が鳴り続けないようにするため。
   */
  stopMenuBgm(): void {
    this.menuBgmDesired = false;
    this.releaseBgmBuffer(MENU_BGM_KEY);
    if (!this.menuBgmLoop) return;
    try {
      this.menuBgmLoop.source.stop();
      this.menuBgmLoop.source.disconnect();
      this.menuBgmLoop.gain.disconnect();
    } catch {
      // ignore
    }
    this.menuBgmLoop = null;
  }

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
      this.stopRadioLoop();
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
      this.syncCarRadio(dt);
      return;
    }

    if (this.engineProfile !== profile) {
      this.stopEngineNodes();
      this.engineProfile = profile;
    }

    this.ensureEngineNodes(profile);

    const { rpm, gainScale, airborneBoost, throttle } = this.resolveEngineDynamicState(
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
    this.syncCarRadio(dt);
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
   * 乗車中車両のカーラジオ再生状態を同期する
   * @param dt 経過秒
   */
  private syncCarRadio(dt: number): void {
    if (this.activeVehicleId) {
      this.updateCarRadio(dt);
    } else {
      this.stopRadioLoop();
    }
  }

  /**
   * 発進吹かし（ブリッピング）対象の高性能車両か判定する。
   * resolveEngineDynamicState の認知的複雑度を 10 以下に抑えるため切り出している。
   * @param profile エンジン音プロファイル
   * @param maxSpeed 最高速度 [m/s]
   * @returns 高性能車両なら true
   */
  private isHighPerfEngine(profile: SampledEngineProfile, maxSpeed?: number): boolean {
    return profile === 'sports' || profile === 'supercar' || profile === 'bike' || (maxSpeed ?? 0) >= 40;
  }

  /**
   * 滞空・変速・スロットル入力に応じた目標スロットル開度を算出する（drift-33.html 準拠）。
   * 滞空時は路面負荷抜けによる空吹かしを維持し、AT 変速時は一瞬スロットルを抜いて変速感を出すため。
   * @param airborne 滞空状態か
   * @param throttleOn アクセル入力有無
   * @param shifting AT 変速中か
   * @param shiftDown シフトダウンか
   * @returns 目標スロットル開度 (0..1)
   */
  private resolveTargetThrottle(airborne: boolean, throttleOn: boolean, shifting: boolean, shiftDown: boolean): number {
    if (airborne) return throttleOn ? 1.0 : 0.92;
    if (shifting) return shiftDown ? 0.45 : 0.035;
    return throttleOn ? 1 : 0;
  }

  /**
   * 滞空時の負荷抜け高回転化・AT シフトチェンジの回転数追従・スポーツ車の発進吹かしを算出する（drift-33.html 準拠）
   * @param speedMetersPerSec 実車速（m/s）
   * @param gear 現在ギア
   * @param dt 経過秒
   * @param profile エンジン音プロファイル
   * @param category 車両カテゴリ
   * @param extras 追加車両状態
   * @returns 平滑化後回転数・音量倍率・滞空ブースト・スロットル開度
   */
  private resolveEngineDynamicState(
    speedMetersPerSec: number,
    gear: EngineGear,
    dt: number,
    profile: SampledEngineProfile,
    category?: VehicleCategory,
    extras?: EngineUpdateExtras,
  ): { rpm: number; gainScale: number; airborneBoost: number; throttle: number } {
    const safeDt = Math.max(0.001, Math.min(0.1, dt));
    const airborne = Boolean(extras?.airborne);
    const throttleOn = Boolean(extras?.throttleActive);
    const shifting = (extras?.shiftTimer ?? 0) > 0;
    const launchBoost = this.stepLaunchRevTimer(
      this.isHighPerfEngine(profile, extras?.maxSpeed) && !airborne,
      throttleOn,
      speedMetersPerSec,
      safeDt,
    );

    const targetAirRev = airborne ? (throttleOn ? 1.0 : 0.85) : 0;
    this.engineRevOffset += (targetAirRev - this.engineRevOffset) * Math.min(1, (airborne ? 14.0 : 4.5) * safeDt);
    const airborneBoost = airborne ? this.engineRevOffset : 0;

    const targetThrottle = this.resolveTargetThrottle(airborne, throttleOn, shifting, Boolean(extras?.shiftDown));
    this.engineThrottle += (targetThrottle - this.engineThrottle) * (1 - Math.exp(-safeDt * 19));

    const targetRpm = computeEngineTargetRpm(
      speedMetersPerSec,
      gear,
      category,
      extras?.maxSpeed,
      airborneBoost,
      Math.min(1, this.engineThrottle + launchBoost),
      extras?.skidIntensity ?? 0,
    );
    this.stepEngineRpm(targetRpm, profile, category, shifting || airborne, safeDt);

    const revBoost = Math.min(1.0, this.engineRevOffset + launchBoost);
    const loadGain =
      profile === 'ev'
        ? Math.min(1, Math.max(0, speedMetersPerSec) * 0.4) * (0.35 + 0.65 * this.engineThrottle)
        : 0.48 + 0.52 * this.engineThrottle;
    const gainScale = loadGain * (1.0 + revBoost * (airborne ? 0.45 : 0.18));
    return { rpm: this.engineRpm, gainScale, airborneBoost, throttle: this.engineThrottle };
  }

  /**
   * エンジン回転数を目標値へ指数補間で追従させる（drift-33.html 準拠）。
   * 変速時は素早く次段の回転数へ落とし、通常時は質量比に応じたレスポンスで吹け上がる。
   * @param targetRpm 目標回転数 [rpm]
   * @param profile エンジン音プロファイル
   * @param category 車両カテゴリ
   * @param shifting 変速中か
   * @param safeDt 経過秒
   */
  private stepEngineRpm(
    targetRpm: number,
    profile: SampledEngineProfile,
    category: VehicleCategory | undefined,
    shifting: boolean,
    safeDt: number,
  ): void {
    const profileSpec = ENGINE_SOUND_PROFILES[profile];
    if (!this.engineRpmInitialized || profileSpec.cylinders === 0) {
      this.engineRpm = targetRpm;
      this.engineRpmInitialized = true;
      return;
    }
    const rawMass = category ? VEHICLES[category]?.massRatio : 1;
    const mass = Number.isFinite(rawMass) && rawMass > 0 ? rawMass : 1;
    const rate = shifting ? 20 : 11 / Math.pow(mass, 0.27);
    this.engineRpm += (targetRpm - this.engineRpm) * (1 - Math.exp(-safeDt * rate));
  }

  /**
   * 発進時ブリッピングタイマーを更新しブースト係数を返す
   * @param eligible 発進ブリッピング対象か
   * @param throttleOn アクセル入力有無
   * @param speedMetersPerSec 車速 (m/s)
   * @param safeDt 経過秒
   * @returns ブースト係数 (0..0.16)
   */
  private stepLaunchRevTimer(
    eligible: boolean,
    throttleOn: boolean,
    speedMetersPerSec: number,
    safeDt: number,
  ): number {
    if (eligible && !this.prevThrottleActive && throttleOn && speedMetersPerSec < 12) {
      this.launchRevTimer = 0.26;
    }
    this.prevThrottleActive = throttleOn;
    // タイマーは 0 未満にならず、0 のときは sin(0) = 0 でブーストも 0 になる
    this.launchRevTimer = Math.max(0, this.launchRevTimer - safeDt);
    return Math.sin((this.launchRevTimer / 0.26) * Math.PI) * 0.16;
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
      this.skidGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.skidSquealGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      return;
    }
    this.ensureBrakeSkidNodes();
    const { targetGain, squealGain, filterHz, squealHz, formantBHz, formantAQ, formantBQ, lfoHz } =
      computeBrakeSkidParams(speedMetersPerSec, extras, category);
    const t = this.ctx.currentTime;
    this.skidBandFilter?.frequency.setTargetAtTime(filterHz, t, 0.04);
    this.skidFormantA?.frequency.setTargetAtTime(squealHz, t, 0.04);
    this.skidFormantB?.frequency.setTargetAtTime(formantBHz, t, 0.04);
    this.skidFormantA?.Q.setTargetAtTime(formantAQ, t, 0.04);
    this.skidFormantB?.Q.setTargetAtTime(formantBQ, t, 0.04);
    this.skidLfo?.frequency.setTargetAtTime(lfoHz, t, 0.04);
    this.skidGain?.gain.setTargetAtTime(targetGain, t, 0.04);
    this.skidSquealGain?.gain.setTargetAtTime(squealGain, t, 0.04);
  }

  /**
   * ブレーキ・タイヤスキッド音用の Web Audio ノードを構築する
   * 純粋オシレータ直接出力を排し、路面擦過バンドパス + 動的Qデュアルフォルマント + スティックスリップ LFO + ゴム質感ローパスダンピングで構成する
   */
  private ensureBrakeSkidNodes(): void {
    if (!this.ctx || !this.masterGain || this.skidGain) return;
    const dest = this.seGain ?? this.masterGain;
    this.skidDampingFilter = this.ctx.createBiquadFilter();
    this.skidDampingFilter.type = 'lowpass';
    this.skidDampingFilter.frequency.value = 3400;
    this.skidDampingFilter.connect(dest);

    this.skidGain = this.ctx.createGain();
    this.skidGain.gain.value = 0;
    this.skidGain.connect(this.skidDampingFilter);

    this.skidSquealGain = this.ctx.createGain();
    this.skidSquealGain.gain.value = 0;
    this.skidSquealGain.connect(this.skidDampingFilter);

    if (this.noiseBuffer) {
      this.skidBandFilter = this.ctx.createBiquadFilter();
      this.skidBandFilter.type = 'bandpass';
      this.skidBandFilter.frequency.value = 480;
      this.skidBandFilter.Q.value = 2.0;
      this.skidBandFilter.connect(this.skidGain);

      this.skidFormantA = this.ctx.createBiquadFilter();
      this.skidFormantA.type = 'bandpass';
      this.skidFormantA.frequency.value = 880;
      this.skidFormantA.Q.value = 6.5;
      this.skidFormantA.connect(this.skidSquealGain);

      this.skidFormantB = this.ctx.createBiquadFilter();
      this.skidFormantB.type = 'bandpass';
      this.skidFormantB.frequency.value = 1690;
      this.skidFormantB.Q.value = 8.5;
      this.skidFormantB.connect(this.skidSquealGain);

      this.skidNoiseSource = this.ctx.createBufferSource();
      this.skidNoiseSource.buffer = this.noiseBuffer;
      this.skidNoiseSource.loop = true;
      this.skidNoiseSource.connect(this.skidBandFilter);
      this.skidNoiseSource.connect(this.skidFormantA);
      this.skidNoiseSource.connect(this.skidFormantB);
      this.skidNoiseSource.start();
    }

    this.skidLfo = this.ctx.createOscillator();
    this.skidLfo.type = 'sine';
    this.skidLfo.frequency.value = 16;
    this.skidLfoGain = this.ctx.createGain();
    this.skidLfoGain.gain.value = 42;
    this.skidLfo.connect(this.skidLfoGain);
    if (this.skidFormantA) this.skidLfoGain.connect(this.skidFormantA.frequency);
    if (this.skidFormantB) this.skidLfoGain.connect(this.skidFormantB.frequency);
    this.skidLfo.start();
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
    this.engineFilter.connect(this.engineGain).connect(this.seGain ?? this.masterGain);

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
   * @param params.vehicleMusic 周囲の車両 BGM（曲ごとに最も大きく聞こえる車両の音量・ステレオパン）
   * @param params.otherEngines 自車以外の車両のエンジン音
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
    vehicleMusic?: ReadonlyArray<VehicleMusicPlayback>;
    otherEngines?: ReadonlyArray<VehicleEnginePlayback>;
    rocketDistance?: number;
    rocketPan?: number;
    pedSignal?: PedestrianSignalAudioInput;
  }): void {
    if (!this.ctx || !this.masterGain) return;
    if (!params.inGame) {
      this.stopAmbienceAndSpatial();
      return;
    }

    this.updateCityAmbienceLoop(params.inVehicle);
    this.updateSirenLoop(params.sirenType, params.sirenDistance);
    this.updateTrainRun(params.train ?? null);
    this.updateHornLoop(
      params.hornActive ?? false,
      params.hornProfile ?? 'car',
      params.hornDistance ?? Infinity,
      params.hornPan ?? 0,
    );
    this.updateVehicleMusicLoops(params.vehicleMusic ?? []);
    this.updateOtherEngineLoops(params.otherEngines ?? []);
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
      this.stopLoopHandle(handle);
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
      handle = this.startSimpleLoop(key, buf, e.gain, e.pan, undefined, offsetSec);
      this.otherEngineLoops.set(e.vehicleId, handle);
    }
    handle.source.playbackRate.setTargetAtTime(e.playbackRate, this.ctx.currentTime, 0.08);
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
   * @remarks 距離減衰を適用してパトカー・救急車のサイレン音を更新または停止する。
   */
  private updateSirenLoop(sirenType: 'none' | 'police' | 'ambulance', sirenDistance: number): void {
    if (sirenType === 'none' || sirenDistance >= 65) {
      this.sirenLoop = this.clearLoopHandle(this.sirenLoop);
      return;
    }
    const key = sirenType === 'ambulance' ? 'sfx/siren_ambulance_jp' : 'sfx/siren_police_jp';
    const buf = this.buffers.get(key);
    if (!buf) return;
    const gainVal = Math.max(0, 1 - sirenDistance / 65) * 0.22;
    this.sirenLoop = this.syncLoopHandle(this.sirenLoop, key, buf, gainVal, 0.08);
  }

  /**
   * 電車の走行音・加速音・ブレーキ音の更新
   * @param train 最も近い電車（無ければ null）
   */
  private updateTrainRun(train: TrainRunPlayback | null): void {
    if (train && !this.trainRunSynth && this.ctx && this.masterGain && this.noiseBuffer) {
      this.trainRunSynth = new TrainRunSynth(this.ctx, this.seGain ?? this.masterGain, this.noiseBuffer);
    }
    if (train) this.prepareTrainSounds();
    this.trainRunSynth?.update(train);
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
    const output = this.seGain ?? this.masterGain;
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
   * @remarks 距離減衰とステレオパンニングを適用してクラクション音を更新または停止する。
   */
  private updateHornLoop(active: boolean, profile: 'car' | 'truck', distance: number, pan: number): void {
    if (!this.ctx || !active || distance >= 55) {
      this.hornLoop = this.clearLoopHandle(this.hornLoop);
      return;
    }
    const key = profile === 'truck' ? 'sfx/horn_truck' : 'sfx/horn_car';
    const buf = this.buffers.get(key) ?? createProceduralHornBuffer(this.ctx, profile);
    const gainVal = Math.max(0, 1 - distance / 55) * 0.28;
    const panVal = Math.max(-0.85, Math.min(0.85, pan));
    this.hornLoop = this.syncLoopHandle(this.hornLoop, key, buf, gainVal, 0.04, panVal);
  }

  /**
   * ループハンドル停止・解放
   * @param handle 停止対象のループハンドル
   * @returns 常に null
   * @remarks ハンドルが存在する場合に再生を停止して null を返す。
   */
  private clearLoopHandle(handle: LoopHandle | null): null {
    this.stopLoopHandle(handle);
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
      return this.startSimpleLoop(key, buf, gainVal, panVal);
    }
    if (!handle || handle.key !== key) {
      this.stopLoopHandle(handle);
      return this.startSimpleLoop(key, buf, gainVal, panVal);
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
    this.stopRadioLoop();
    this.stopAmbienceAndSpatial();
  }

  /**
   * カーラジオ再生更新
   *
   * 現在のラジオ局の音源バッファ再生または未ロード時のプロシージャルステップ再生を進める。
   * 局の切り替えや OFF 状態に追従して途切れなくラジオを鳴らすため。
   * @param dt 経過時間（秒）
   */
  private updateCarRadio(dt: number): void {
    // 呼び出し元の updateEngine で AudioContext 作成済みを確認している
    const st = this.getCurrentStation();
    if (st.id === 'off') {
      this.stopRadioLoop();
      return;
    }

    // 局の曲は選局したときに取得し（遅延読み込み）、読み込むまではラジオノイズを流す
    const status = st.assetKey ? this.requestBuffer(st.assetKey) : 'failed';
    const buf = st.assetKey ? this.buffers.get(st.assetKey) : undefined;
    if (buf) {
      if (!this.radioLoop || this.radioLoop.key !== st.assetKey) {
        this.startRadioBufferLoop(st.assetKey ?? st.id, buf);
      }
      this.advanceRadioPosition(dt, buf.duration);
      return;
    }
    if (status === 'loading') {
      this.startRadioStaticLoop();
      return;
    }

    // フォールバック（曲を取得できなかった局）: プロシージャルステップ再生
    this.stopRadioStaticLoop();
    this.stepProceduralRadio(st, dt);
  }

  /**
   * 曲の読み込み中に流すラジオノイズのループ開始（再生中なら何もしない）
   * @remarks 選局用ワンショット効果音ではなく、先頭・末尾をクロスフェードして継ぎ目のないピンクノイズをループ再生する。
   */
  private startRadioStaticLoop(): void {
    if (this.radioStaticLoop || !this.ctx || !this.masterGain) return;
    if (!this.radioStaticBuffer) {
      this.radioStaticBuffer = createSeamlessRadioStaticBuffer(this.ctx, 3.0);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = this.radioStaticBuffer;
    src.loop = true;
    const bp = this.ctx.createBiquadFilter();
    this.applyRadioFilterType(bp);
    bp.frequency.value = 1000;
    bp.Q.value = 0.6;
    const g = this.ctx.createGain();
    g.gain.value = RADIO_STATIC_LOOP_GAIN;
    src
      .connect(bp)
      .connect(g)
      .connect(this.bgmGain ?? this.masterGain);
    src.start();
    this.radioStaticLoop = { key: 'procedural/radio_static_loop', source: src, gain: g, filter: bp };
  }

  /**
   * ラジオノイズのループ停止
   */
  private stopRadioStaticLoop(): void {
    this.stopLoopHandle(this.radioStaticLoop);
    this.radioStaticLoop = null;
  }

  /**
   * ラジオ音源バッファ再生開始
   * @param key 局のアセットキーまたはID
   * @param buf 再生するオーディオバッファ
   * @remarks 既存のラジオループを停止し、AM/FM帯域フィルタと微小ノイズを付与して再生を開始する。
   */
  private startRadioBufferLoop(key: string, buf: AudioBuffer): void {
    if (!this.ctx || !this.masterGain) return;
    this.stopRadioLoop();

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    // 仕様§8: バンドパスフィルタ (300Hz〜3,400Hz 中心) + 軽微なホワイトノイズ
    const bp = this.ctx.createBiquadFilter();
    this.applyRadioFilterType(bp);
    bp.frequency.value = 1150;
    bp.Q.value = 0.38;

    const g = this.ctx.createGain();
    g.gain.value = 0.2;
    src
      .connect(bp)
      .connect(g)
      .connect(this.bgmGain ?? this.masterGain);
    const offset = buf.duration > 0 ? ((this.radioPositionSec % buf.duration) + buf.duration) % buf.duration : 0;
    src.start(0, offset);
    this.radioLoop = { key, source: src, gain: g, filter: bp };

    if (this.noiseBuffer) {
      const ns = this.ctx.createBufferSource();
      ns.buffer = this.noiseBuffer;
      ns.loop = true;
      const ng = this.ctx.createGain();
      ng.gain.value = this.radioFilterEnabled ? RADIO_NOISE_GAIN : 0;
      ns.connect(ng).connect(bp);
      ns.start();
      this.radioNoiseSource = ns;
      this.radioNoiseGain = ng;
    }
  }

  /**
   * ラジオ再生位置進行・車両別状態保存
   * @param dt 経過時間（秒）
   * @param duration バッファ長（秒）
   * @remarks 再生位置を進め、乗車中車両IDに紐づくラジオ状態を更新する。
   */
  private advanceRadioPosition(dt: number, duration: number): void {
    this.radioPositionSec += dt;
    if (duration > 0) {
      this.radioPositionSec %= duration;
    }
    if (this.activeVehicleId) {
      this.vehicleRadios.set(this.activeVehicleId, {
        stationIndex: this.stationIndex,
        positionSec: this.radioPositionSec,
        step: this.radioStep,
      });
    }
  }

  /**
   * ラジオ未ロード時プロシージャルステップ再生
   * @param st 現在のラジオ局情報
   * @param st.notesHz プロシージャル再生用の音階周波数配列
   * @param st.tempoBpm テンポ（BPM）
   * @param dt 経過時間（秒）
   * @remarks オーディオファイル未ロード時に三角波とバンドパスフィルタで簡易ループメロディを鳴らす。
   */
  private stepProceduralRadio(st: { notesHz: number[]; tempoBpm: number }, dt: number): void {
    if (!this.ctx || !this.masterGain || st.notesHz.length === 0) return;

    this.radioPositionSec += dt;
    const beatSec = 60 / st.tempoBpm / 2;
    this.radioTimer += dt;
    if (this.radioTimer < beatSec) return;

    this.radioTimer -= beatSec;
    const freq = st.notesHz[this.radioStep % st.notesHz.length];
    this.radioStep++;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    this.applyRadioFilterType(filt);
    filt.frequency.value = 1200;
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + beatSec * 0.9);
    osc
      .connect(filt)
      .connect(g)
      .connect(this.bgmGain ?? this.masterGain);
    osc.start(now);
    osc.stop(now + beatSec * 0.95);
  }

  /**
   * バッファ再生またはフォールバック実行
   *
   * 指定キーのデコード済みオーディオバッファが存在すれば再生し、未ロード時はフォールバック関数を呼ぶ。
   * 全効果音でアセット再生とプロシージャル合成の切り替えを共通化するため。
   * @param key オーディオアセットキー
   * @param gainValue 再生ゲイン
   * @param fallback バッファ未ロード時に実行する代替再生処理
   * @param playbackRate 再生速度倍率
   */
  private playBufferOrFallback(key: string, gainValue: number, fallback: () => void, playbackRate = 1.0): void {
    if (!this.ctx || !this.masterGain) return;
    const buf = this.buffers.get(key);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = playbackRate;
      const g = this.ctx.createGain();
      g.gain.value = gainValue;
      src.connect(g).connect(this.seGain ?? this.masterGain);
      src.start();
    } else {
      fallback();
    }
  }

  /**
   * プロシージャルノイズバースト再生
   *
   * ホワイトノイズバッファにバンドパスフィルタと減衰エンベロープを掛けて短時間再生する。
   * 銃声・衝突・無線ノイズなどのフォールバック効果音を手軽に合成するため。
   * @param durationSec 再生時間（秒）
   * @param centerHz バンドパス中心周波数（Hz）
   * @param gainValue 初期ゲイン
   */
  private playProceduralNoiseBurst(durationSec: number, centerHz: number, gainValue: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = centerHz;
    filt.Q.value = 1.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainValue, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    src
      .connect(filt)
      .connect(g)
      .connect(this.seGain ?? this.masterGain);
    src.start(now);
    src.stop(now + durationSec + 0.01);
  }

  /**
   * 単純ループチャンネル開始
   *
   * 指定バッファをゲインおよび任意のステレオパンナー経由でループ再生しハンドルを返す。
   * 環境音・サイレン・列車・クラクションのループ再生開始処理を共通化するため。
   * @param key チャンネル識別キー
   * @param buffer 再生する AudioBuffer
   * @param gainValue 初期ゲイン
   * @param panValue ステレオパン値（-1..1、省略時はパンナーなし）
   * @param output 出力先（省略時は効果音バス。BGM は BGM バス）
   * @param offsetSec 再生開始位置 [秒]（省略時は先頭から再生）
   * @returns 管理用 LoopHandle
   */
  private startSimpleLoop(
    key: string,
    buffer: AudioBuffer,
    gainValue: number,
    panValue?: number,
    output?: GainNode | null,
    offsetSec?: number,
  ): LoopHandle {
    const ctx = this.ctx;
    const dest = output ?? this.seGain ?? this.masterGain;
    if (!ctx || !dest) {
      throw new Error('AudioEngine is not initialized');
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = gainValue;
    let panner: StereoPannerNode | undefined;
    if (panValue !== undefined && typeof ctx.createStereoPanner === 'function') {
      panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, panValue));
      src.connect(gain).connect(panner).connect(dest);
    } else {
      src.connect(gain).connect(dest);
    }
    if (offsetSec !== undefined && offsetSec > 0) {
      src.start(0, offsetSec);
    } else {
      src.start();
    }
    return { key, source: src, gain, panner };
  }

  /**
   * ループハンドル停止・解放
   *
   * LoopHandle に紐づく音源・フィルタ・パンナー・ゲインノードを安全に停止および切断する。
   * チャンネル停止時の例外処理とノード解放を一元化するため。
   * @param handle 停止対象のループハンドル
   */
  private stopLoopHandle(handle: LoopHandle | null): void {
    if (!handle) return;
    try {
      handle.source.stop();
      handle.source.disconnect();
      handle.filter?.disconnect();
      handle.panner?.disconnect();
      handle.gain.disconnect();
    } catch {
      // ignore
    }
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
    this.engineRpm = 0;
    this.engineThrottle = 0;
    this.engineRpmInitialized = false;
    this.engineRevOffset = 0;
    this.launchRevTimer = 0;
    this.prevThrottleActive = false;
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
    try {
      this.skidNoiseSource?.stop();
      this.skidNoiseSource?.disconnect();
      this.skidBandFilter?.disconnect();
      this.skidFormantA?.disconnect();
      this.skidFormantB?.disconnect();
      this.skidDampingFilter?.disconnect();
      this.skidLfo?.stop();
      this.skidLfo?.disconnect();
      this.skidLfoGain?.disconnect();
      this.skidSquealGain?.disconnect();
      this.skidGain?.disconnect();
    } catch {
      // ignore
    }
    this.skidNoiseSource = null;
    this.skidBandFilter = null;
    this.skidFormantA = null;
    this.skidFormantB = null;
    this.skidDampingFilter = null;
    this.skidLfo = null;
    this.skidLfoGain = null;
    this.skidSquealGain = null;
    this.skidGain = null;
  }

  /**
   * ラジオループ停止・解放
   *
   * カーラジオ本体および背景ホワイトノイズのループノードを停止・切断する。
   * 局変更・OFF 選択・降車時のクリーンアップを確実に行うため。
   */
  private stopRadioLoop(): void {
    this.stopLoopHandle(this.radioLoop);
    this.radioLoop = null;
    this.stopRadioStaticLoop();
    if (this.radioNoiseSource) {
      try {
        this.radioNoiseSource.stop();
        this.radioNoiseSource.disconnect();
        this.radioNoiseGain?.disconnect();
      } catch {
        // ignore
      }
      this.radioNoiseSource = null;
      this.radioNoiseGain = null;
    }
  }

  /**
   * 環境音・空間ループ一括停止
   *
   * 都市環境音・サイレン・クラクション・列車走行音の全空間ループを停止・解放する。
   * 非ゲーム中やポーズ時に環境音が鳴り続けないようにするため。
   */
  private stopAmbienceAndSpatial(): void {
    this.stopLoopHandle(this.ambienceLoop);
    this.ambienceLoop = null;
    this.stopLoopHandle(this.sirenLoop);
    this.sirenLoop = null;
    this.stopLoopHandle(this.hornLoop);
    this.hornLoop = null;
    this.trainRunSynth?.stop();
    this.stopLoopHandle(this.rocketLoop);
    this.rocketLoop = null;
    for (const handle of this.vehicleMusicLoops.values()) this.stopLoopHandle(handle);
    this.vehicleMusicLoops.clear();
    this.stopUnusedLoops(this.otherEngineLoops, new Set());
    this.pedSignalScheduler?.reset();
  }
}
