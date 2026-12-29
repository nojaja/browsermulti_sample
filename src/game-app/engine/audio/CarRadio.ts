import { RADIO_STATIONS, type RadioStation } from './audioConfig';
import { type LoopHandle, stopLoopHandle } from './LoopHandle';
import { createSeamlessRadioStaticBuffer } from './ProceduralBuffers';

/** カーラジオ背景ホワイトノイズのゲイン */
const RADIO_NOISE_GAIN = 0.012;
/** 曲の読み込み中に流すラジオノイズのゲイン */
const RADIO_STATIC_LOOP_GAIN = 0.08;

/** ラジオの音を出す先 */
export interface CarRadioOutput {
  ctx: AudioContext;
  /** 接続先のバス */
  destination: GainNode;
  /** 曲に重ねるホワイトノイズ */
  noiseBuffer: AudioBuffer | null;
}

/** カーラジオが使う、音源と出力の取得口 */
export interface CarRadioHost {
  /** 出力先（AudioContext を作る前は null） */
  getOutput(): CarRadioOutput | null;
  /** デコード済みの曲（未読み込みは undefined） */
  getBuffer(key: string): AudioBuffer | undefined;
  /** 曲の読み込みを要求し、現在の状態を返す */
  requestBuffer(key: string): 'loaded' | 'loading' | 'failed';
  /** 選局時のノイズを 1 回鳴らす */
  playTuningNoise(): void;
}

/** 車両ごとに記憶するラジオの状態 */
interface VehicleRadioState {
  stationIndex: number;
  positionSec: number;
  step: number;
}

/**
 * 処理名: カーラジオ
 *
 * 処理概要:
 * 選局・再生位置・車両ごとの記憶と、曲・読み込み中のノイズ・代替メロディの再生を受け持つ
 *
 * 実装理由:
 * ラジオの状態と再生ノードを、効果音やエンジン音の制御から切り離すため
 */
export class CarRadio {
  private loop: LoopHandle | null = null;
  private staticLoop: LoopHandle | null = null;
  private staticBuffer: AudioBuffer | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseGain: GainNode | null = null;
  private stationIndex = 0;
  private step = 0;
  private timer = 0;
  private positionSec = 0;
  private filterEnabled = true;
  private activeVehicleId: string | null = null;
  private readonly savedStates = new Map<string, VehicleRadioState>();

  /**
   * カーラジオを作る
   * @param host 音源と出力の取得口
   */
  constructor(private readonly host: CarRadioHost) {}

  /**
   * 曲を鳴らしている、または乗っている車でこれから鳴らすか
   * @param key 音声アセットキー
   * @returns 使っていれば true
   */
  isUsing(key: string): boolean {
    if (this.activeVehicleId && this.getCurrentStation().assetKey === key) return true;
    return this.loop?.key === key;
  }

  /**
   * 現在の局と再生位置を車両に記憶する（毎フレーム呼ぶため、記憶済みなら同じ入れ物を書き換える）
   * @param vehicleId 車両の識別子
   */
  private saveState(vehicleId: string): void {
    const saved = this.savedStates.get(vehicleId);
    if (saved) {
      saved.stationIndex = this.stationIndex;
      saved.positionSec = this.positionSec;
      saved.step = this.step;
      return;
    }
    this.savedStates.set(vehicleId, {
      stationIndex: this.stationIndex,
      positionSec: this.positionSec,
      step: this.step,
    });
  }

  /**
   * ラジオ帯域フィルタ ON/OFF 切替
   *
   * カーラジオのバンドパスフィルタと背景ノイズの有効状態を反転し、再生中のループへ即時反映する。
   * ラジオ質感エフェクトの有無を聴き比べられるようにするため。
   * @returns 切替後にフィルタが有効なら true
   */
  toggleFilter(): boolean {
    this.filterEnabled = !this.filterEnabled;
    if (this.loop?.filter) {
      this.applyFilterType(this.loop.filter);
    }
    if (this.noiseGain) {
      this.noiseGain.gain.value = this.filterEnabled ? RADIO_NOISE_GAIN : 0;
    }
    return this.filterEnabled;
  }

  /**
   * ラジオ帯域フィルタ有効状態取得
   * @returns フィルタが有効なら true
   */
  isFilterEnabled(): boolean {
    return this.filterEnabled;
  }

  /**
   * ラジオ帯域フィルタ種別適用
   * @param filter 対象のフィルタノード
   * @remarks 有効時は bandpass、無効時は振幅特性がフラットな allpass にしてノード接続を変えずにバイパスする。
   */
  private applyFilterType(filter: BiquadFilterNode): void {
    filter.type = this.filterEnabled ? 'bandpass' : 'allpass';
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
  private changeStation(index: number, withStatic: boolean): RadioStation {
    this.stationIndex = index;
    this.step = 0;
    this.timer = 0;
    this.positionSec = 0;
    if (this.activeVehicleId) this.saveState(this.activeVehicleId);
    this.stop();
    if (withStatic) {
      this.host.playTuningNoise();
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
  cycleStation(): RadioStation {
    return this.changeStation((this.stationIndex + 1) % RADIO_STATIONS.length, true);
  }

  /**
   * 指定インデックスラジオ局選択
   *
   * 指定された局インデックスが有効範囲内かつ現在と異なる場合に局を切り替える。
   * メニューや同期処理から特定の局を直接指定できるようにするため。
   * @param index 選択する局インデックス
   * @returns 現在のラジオ局定義
   */
  selectStation(index: number): RadioStation {
    if (index < 0 || index >= RADIO_STATIONS.length) {
      return this.getCurrentStation();
    }
    if (this.stationIndex !== index) {
      return this.changeStation(index, true);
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
  selectRandomStation(rng: () => number = Math.random): RadioStation {
    return this.changeStation(this.pickPlayableStationIndex(rng), false);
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
  enterVehicle(vehicleId: string, rng: () => number = Math.random): RadioStation {
    if (this.activeVehicleId && this.activeVehicleId !== vehicleId) {
      this.exitVehicle(this.activeVehicleId);
    }
    this.activeVehicleId = vehicleId;
    const saved = this.savedStates.get(vehicleId);
    if (saved) {
      this.stationIndex = saved.stationIndex;
      this.positionSec = saved.positionSec;
      this.step = saved.step;
      this.timer = 0;
      this.stop();
      return this.getCurrentStation();
    }

    const index = this.pickPlayableStationIndex(rng);
    const st = RADIO_STATIONS[index];
    const buf = st.assetKey ? this.host.getBuffer(st.assetKey) : undefined;
    const duration = buf && buf.duration > 0 ? buf.duration : 120;
    const startSec = rng() * duration;
    const startStep = Math.floor(rng() * st.notesHz.length);

    this.stationIndex = index;
    this.positionSec = startSec;
    this.step = startStep;
    this.timer = 0;
    this.stop();
    this.saveState(vehicleId);
    return this.getCurrentStation();
  }

  /**
   * 車両降車時ラジオ保存・停止
   *
   * 車両降車時に現在のラジオ局と再生位置を保存し、再生を停止する。
   * 同じ車に再度乗った際に前回の続きからラジオを聴けるようにするため。
   * @param vehicleId 降車した車両の識別子（省略時は現在乗車中車両）
   */
  exitVehicle(vehicleId?: string): void {
    const targetId = vehicleId ?? this.activeVehicleId;
    if (targetId) {
      this.saveState(targetId);
    }
    if (!vehicleId || this.activeVehicleId === vehicleId) {
      this.activeVehicleId = null;
    }
    this.stop();
  }

  /**
   * カーラジオ再生更新
   *
   * 現在のラジオ局の音源バッファ再生または未ロード時のプロシージャルステップ再生を進める。
   * 局の切り替えや OFF 状態に追従して途切れなくラジオを鳴らすため。
   * @param dt 経過時間（秒）
   */
  update(dt: number): void {
    if (!this.activeVehicleId) {
      this.stop();
      return;
    }
    const st = this.getCurrentStation();
    if (st.id === 'off') {
      this.stop();
      return;
    }

    // 局の曲は選局したときに取得し（遅延読み込み）、読み込むまではラジオノイズを流す
    const status = st.assetKey ? this.host.requestBuffer(st.assetKey) : 'failed';
    const buf = st.assetKey ? this.host.getBuffer(st.assetKey) : undefined;
    if (buf) {
      if (!this.loop || this.loop.key !== st.assetKey) {
        this.startBufferLoop(st.assetKey ?? st.id, buf);
      }
      this.advancePosition(dt, buf.duration);
      return;
    }
    if (status === 'loading') {
      this.startStaticLoop();
      return;
    }

    // フォールバック（曲を取得できなかった局）: プロシージャルステップ再生
    this.stopStaticLoop();
    this.stepProcedural(st, dt);
  }

  /**
   * 曲の読み込み中に流すラジオノイズのループ開始（再生中なら何もしない）
   * @remarks 選局用ワンショット効果音ではなく、先頭・末尾をクロスフェードして継ぎ目のないピンクノイズをループ再生する。
   */
  private startStaticLoop(): void {
    if (this.staticLoop) return;
    const output = this.host.getOutput();
    if (!output) return;
    const { ctx } = output;
    if (!this.staticBuffer) {
      this.staticBuffer = createSeamlessRadioStaticBuffer(ctx, 3.0);
    }
    const src = ctx.createBufferSource();
    src.buffer = this.staticBuffer;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    this.applyFilterType(bp);
    bp.frequency.value = 1000;
    bp.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.value = RADIO_STATIC_LOOP_GAIN;
    src.connect(bp).connect(g).connect(output.destination);
    src.start();
    this.staticLoop = { key: 'procedural/radio_static_loop', source: src, gain: g, filter: bp };
  }

  /**
   * ラジオノイズのループ停止
   */
  private stopStaticLoop(): void {
    stopLoopHandle(this.staticLoop);
    this.staticLoop = null;
  }

  /**
   * ラジオ音源バッファ再生開始
   * @param key 局のアセットキーまたはID
   * @param buf 再生するオーディオバッファ
   * @remarks 既存のラジオループを停止し、AM/FM帯域フィルタと微小ノイズを付与して再生を開始する。
   */
  private startBufferLoop(key: string, buf: AudioBuffer): void {
    const output = this.host.getOutput();
    if (!output) return;
    const { ctx } = output;
    this.stop();

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    // 仕様§8: バンドパスフィルタ (300Hz〜3,400Hz 中心) + 軽微なホワイトノイズ
    const bp = ctx.createBiquadFilter();
    this.applyFilterType(bp);
    bp.frequency.value = 1150;
    bp.Q.value = 0.38;

    const g = ctx.createGain();
    g.gain.value = 0.2;
    src.connect(bp).connect(g).connect(output.destination);
    const offset = buf.duration > 0 ? ((this.positionSec % buf.duration) + buf.duration) % buf.duration : 0;
    src.start(0, offset);
    this.loop = { key, source: src, gain: g, filter: bp };

    if (output.noiseBuffer) {
      const ns = ctx.createBufferSource();
      ns.buffer = output.noiseBuffer;
      ns.loop = true;
      const ng = ctx.createGain();
      ng.gain.value = this.filterEnabled ? RADIO_NOISE_GAIN : 0;
      ns.connect(ng).connect(bp);
      ns.start();
      this.noiseSource = ns;
      this.noiseGain = ng;
    }
  }

  /**
   * ラジオ再生位置進行・車両別状態保存
   * @param dt 経過時間（秒）
   * @param duration バッファ長（秒）
   * @remarks 再生位置を進め、乗車中車両IDに紐づくラジオ状態を更新する。
   */
  private advancePosition(dt: number, duration: number): void {
    this.positionSec += dt;
    if (duration > 0) {
      this.positionSec %= duration;
    }
    if (this.activeVehicleId) this.saveState(this.activeVehicleId);
  }

  /**
   * ラジオ未ロード時プロシージャルステップ再生
   * @param st 現在のラジオ局情報
   * @param st.notesHz プロシージャル再生用の音階周波数配列
   * @param st.tempoBpm テンポ（BPM）
   * @param dt 経過時間（秒）
   * @remarks オーディオファイル未ロード時に三角波とバンドパスフィルタで簡易ループメロディを鳴らす。
   */
  private stepProcedural(st: { notesHz: number[]; tempoBpm: number }, dt: number): void {
    const output = this.host.getOutput();
    if (!output || st.notesHz.length === 0) return;
    const { ctx } = output;

    this.positionSec += dt;
    const beatSec = 60 / st.tempoBpm / 2;
    this.timer += dt;
    if (this.timer < beatSec) return;

    this.timer -= beatSec;
    const freq = st.notesHz[this.step % st.notesHz.length];
    this.step++;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    this.applyFilterType(filt);
    filt.frequency.value = 1200;
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + beatSec * 0.9);
    osc.connect(filt).connect(g).connect(output.destination);
    osc.start(now);
    osc.stop(now + beatSec * 0.95);
  }

  /**
   * ラジオループ停止・解放
   *
   * カーラジオ本体および背景ホワイトノイズのループノードを停止・切断する。
   * 局変更・OFF 選択・降車時のクリーンアップを確実に行うため。
   */
  stop(): void {
    stopLoopHandle(this.loop);
    this.loop = null;
    this.stopStaticLoop();
    if (this.noiseSource) {
      try {
        this.noiseSource.stop();
        this.noiseSource.disconnect();
        this.noiseGain?.disconnect();
      } catch {
        // ignore
      }
      this.noiseSource = null;
      this.noiseGain = null;
    }
  }
}
