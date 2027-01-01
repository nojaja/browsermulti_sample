import type { WeaponId } from '../../game/constants';
import { AudioBufferLoader } from './AudioBufferLoader';
import {
  AUDIO_ASSET_PATHS,
  BGM_IDLE_RELEASE_SEC,
  isBgmKey,
  isLazyAudioKey,
  MENU_BGM_KEY,
  type RadioStation,
} from './audioConfig';
import { BuildingEchoBus, isOutdoorOneShot } from './BuildingEcho';
import { CarRadio, type CarRadioOutput } from './CarRadio';
import { type LoopHandle } from './LoopHandle';
import { createWhiteNoiseBuffer } from './ProceduralBuffers';

/** 選局ノイズの効果音アセットキー */
const SFX_RADIO_STATIC = 'sfx/radio_static';

/** 拳銃の発砲音のアセットキー */
const SHOT_PISTOL_KEY = 'sfx/shot_pistol';

/** Web Audio の初期化、音量、音源の再生とラジオ・メニュー曲の管理を担当する。 */
export class AudioPlayback {
  protected ctx: AudioContext | null = null;
  protected masterGain: GainNode | null = null;
  protected bgmGain: GainNode | null = null;
  protected seGain: GainNode | null = null;
  /** 街中で鳴る音のバス（ビルの多い場所では反響を足して seGain へ流す） */
  protected outdoorBus: BuildingEchoBus | null = null;
  private bgmVolume = 0.5;
  private seVolume = 0.8;
  private readonly loader = new AudioBufferLoader();
  protected readonly buffers = this.loader.buffers;
  /** 鳴らしていない曲の、鳴らさなくなってからの時間 [秒] */
  private readonly idleBgmSec = new Map<string, number>();
  /** 遅延読み込み中・取得に失敗した音声アセットキー */
  private loadingKeys = new Set<string>();
  private failedKeys = new Set<string>();
  private preloadStarted = false;
  private menuBgmDesired = false;
  private silentUnlocked = false;
  protected noiseBuffer: AudioBuffer | null = null;

  /** 乗っている車のラジオ */
  protected readonly radio = new CarRadio({
    /**
     * ラジオの出力先
     * @returns 出力先（AudioContext を作る前は null）
     */
    getOutput: () => this.getRadioOutput(),
    /**
     * デコード済みの曲
     * @param key 音声アセットキー
     * @returns 曲（未読み込みは undefined）
     */
    getBuffer: (key) => this.buffers.get(key),
    /**
     * 曲の読み込みを要求する
     * @param key 音声アセットキー
     * @returns 読み込み状態
     */
    requestBuffer: (key) => this.requestBuffer(key),
    /**
     * 選局時のノイズを鳴らす
     */
    playTuningNoise: () => {
      this.playBufferOrFallback(SFX_RADIO_STATIC, 0.25, () => this.playProceduralNoiseBurst(0.18, 1200, 0.14));
    },
  });

  // ループチャンネル群
  /** 車両 BGM のループ（曲ごと） */
  protected vehicleMusicLoops = new Map<string, LoopHandle>();
  private menuBgmLoop: LoopHandle | null = null;

  private volume = 0.6;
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
    this.outdoorBus = new BuildingEchoBus(this.ctx, this.seGain);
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
          await this.loader.prefetchRawBuffer(key);
        }
      }),
    );
  }

  /**
   * 現在の再生環境で音源を読み込む。
   * @param key 音声アセットキー
   * @returns 読み込めたら true
   */
  private loadBuffer(key: string): Promise<boolean> {
    return this.loader.loadBuffer(key, this.ctx);
  }

  /**
   * 曲が鳴っている（またはメニュー・乗っている車のラジオで、これから鳴らす）か
   * @param key 音声アセットキー
   * @returns 使っていれば true
   */
  private isBgmInUse(key: string): boolean {
    if (key === MENU_BGM_KEY) return this.menuBgmDesired;
    return this.radio.isUsing(key) || this.vehicleMusicLoops.has(key);
  }

  /**
   * 鳴らしていない曲のデコード済みデータを手放す
   * 1 曲で 60〜100MB あり、残すと局を替えるたびに増えてスマホのメモリを使い切るため。
   * 降りてすぐ乗り直したときのために最後の 1 曲だけ少し残し、手放した曲は次に鳴らすときにデコードし直す。
   * @param dt 経過時間（秒）
   */
  protected releaseIdleBgmBuffers(dt: number): void {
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
  protected requestBuffer(key: string): 'loaded' | 'loading' | 'failed' {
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
   * カーラジオの出力先
   * @returns BGM バスとホワイトノイズ（AudioContext を作る前は null）
   */
  private getRadioOutput(): CarRadioOutput | null {
    const destination = this.bgmGain ?? this.masterGain;
    return this.ctx && destination ? { ctx: this.ctx, destination, noiseBuffer: this.noiseBuffer } : null;
  }

  /**
   * ラジオ帯域フィルタの有効・無効を切り替える
   * @returns 切替後にフィルタが有効なら true
   */
  toggleRadioFilter(): boolean {
    return this.radio.toggleFilter();
  }

  /**
   * ラジオ帯域フィルタ有効状態取得
   * @returns フィルタが有効なら true
   */
  isRadioFilterEnabled(): boolean {
    return this.radio.isFilterEnabled();
  }

  /**
   * 現在のラジオ局取得
   * @returns 現在のラジオ局定義
   */
  getCurrentStation(): RadioStation {
    return this.radio.getCurrentStation();
  }

  /**
   * 次のラジオ局へ切り替える（最後の局の次は先頭）
   * @returns 切り替え後のラジオ局定義
   */
  cycleRadioStation(): RadioStation {
    return this.radio.cycleStation();
  }

  /**
   * 番号でラジオ局を選ぶ（範囲外の番号は無視する）
   * @param index 選択する局インデックス
   * @returns 現在のラジオ局定義
   */
  selectRadioStation(index: number): RadioStation {
    return this.radio.selectStation(index);
  }

  /**
   * RADIO OFF を除く局からランダムに選ぶ
   * @param rng 乱数生成関数
   * @returns 選択されたラジオ局定義
   */
  selectRandomRadioStation(rng?: () => number): RadioStation {
    return this.radio.selectRandomStation(rng);
  }

  /**
   * 乗車した車両のラジオを鳴らし始める（再乗車時は前回の続き）
   * @param vehicleId 乗車した車両の識別子
   * @param rng 乱数生成関数
   * @returns 選択または再開されたラジオ局定義
   */
  enterVehicleRadio(vehicleId: string, rng?: () => number): RadioStation {
    return this.radio.enterVehicle(vehicleId, rng);
  }

  /**
   * 降車した車両のラジオを記憶して止める
   * @param vehicleId 降車した車両の識別子（省略時は現在乗車中車両）
   */
  exitVehicleRadio(vehicleId?: string): void {
    this.radio.exitVehicle(vehicleId);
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
   * バッファ再生またはフォールバック実行
   *
   * 指定キーのデコード済みオーディオバッファが存在すれば再生し、未ロード時はフォールバック関数を呼ぶ。
   * 全効果音でアセット再生とプロシージャル合成の切り替えを共通化するため。
   * @param key オーディオアセットキー
   * @param gainValue 再生ゲイン
   * @param fallback バッファ未ロード時に実行する代替再生処理
   * @param playbackRate 再生速度倍率
   */
  protected playBufferOrFallback(key: string, gainValue: number, fallback: () => void, playbackRate = 1.0): void {
    if (!this.ctx || !this.masterGain) return;
    const buf = this.buffers.get(key);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = playbackRate;
      const g = this.ctx.createGain();
      g.gain.value = gainValue;
      const bus = isOutdoorOneShot(key) ? this.outdoorBus?.input : this.seGain;
      src.connect(g).connect(bus ?? this.masterGain);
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
  protected startSimpleLoop(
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
}
