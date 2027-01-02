import { releaseOtherLoadedMaps } from '../../map/V3RuntimeBridge';
import type { MatchConfig } from '../game/rules/GameRules';
import { WorldState } from '../game/WorldState';
import { isTextInputElement } from '../input/InputManager';
import { normalizeTouchControlMode } from '../input/TouchOverlay';
import { type LobbyMatchSettings, nextSpectateTargetId } from '../net/LobbyState';
import { type MatchPlayerInfo } from '../net/PeerSync';
import {
  type ActiveRoomHandle,
  type PeerMessageChannel,
  bindRoomHashListener,
  extractRoomIdFromHash,
} from '../net/RoomSignaling';
import { buildMatchSeedMessage } from '../net/SeedSync';
import { FpsGraphOverlay } from '../ui/FpsMonitor';
import type { LobbyRoomPanel } from '../ui/LobbyRoomPanel';
import { TutorialHud } from '../ui/TutorialHud';
import { buildSeedReproUrl, resolveMatchSeed } from './DebugSeed';
import { exposeDebugConsoleApi } from './GameDebug';
import type { GameReplayControls } from './GameReplayControls';
import type { GameSceneLighting } from './GameSceneLighting';
import type { GameSceneRuntime } from './GameSceneRuntime';
import { QUALITY_MAX_DPR } from './GameSceneRuntime';
import type { GameSession } from './GameSession';
import type { GameViewport } from './GameViewport';
import { MatchNetBridge } from './MatchNetBridge';
import {
  type HostSessionEntry,
  type LobbyScreenContext,
  readHostLobbySettings,
  renderGuestJoinScreen,
  renderLobbyScreen,
} from './screens/LobbyScreens';
import { renderCreditsScreen, renderSettingsScreen } from './screens/SettingsAndResultScreens';

/** イベントチャネルの送信口（文字列メッセージを送れるもの） */
interface EventMessageSender {
  send(data: string): void;
}

/** メニューから依頼する試合の開始・終了の操作 */
export interface MatchFlow {
  /**
   * 受信した参加情報で対戦に参加する。
   * @param config 試合設定
   * @param assignedId 割り当て ID
   * @param guestCount 参加者数
   * @param players 参加者情報
   * @param isSpectator 観戦参加か
   * @returns 開始処理の完了
   */
  startMatchAsGuest(
    config: MatchConfig,
    assignedId: string,
    guestCount: number,
    players?: MatchPlayerInfo[],
    isSpectator?: boolean,
  ): Promise<void>;
  /**
   * ロビーの設定で試合を開始する。
   * @param config 試合設定
   * @param botCount Bot 数
   * @param hostSpectator ホストが観戦するか
   * @param recordReplay リプレイを記録するか
   * @returns 開始処理の完了
   */
  startMatchAsHost(
    config: MatchConfig,
    botCount: number,
    hostSpectator?: boolean,
    recordReplay?: boolean,
  ): Promise<void>;
  /**
   * チュートリアルを開始する。
   * @returns 開始処理の完了
   */
  startTutorialMatch(): Promise<void>;
  /**
   * 選択されたリプレイを開始する。
   * @param file 記録ファイル
   * @returns 開始処理の完了
   */
  startReplayFromFile(file: File): Promise<void>;
  /** 再生を終了する。 */
  endReplay(): void;
  /** 試合結果を表示する。 */
  showResultScreen(): void;
}

/** タイトル、設定、ロビーと一時停止メニューの操作・画面遷移を管理する。 */
export class GameMenus {
  readonly netBridge: MatchNetBridge;

  globalEventCleanups: Array<() => void> = [];

  fpsOverlay: FpsGraphOverlay | null = null;
  tutorialHud: TutorialHud | null = null;

  /** 試合開始の拍手をまだ鳴らしていないか */
  startApplausePending = false;

  fpsKeyHandler: ((e: KeyboardEvent) => void) | null = null;

  // WebRTC ホスト/ゲスト状態 (Trystero ルームシグナリング)
  activeRoom: ActiveRoomHandle | null = null;

  hostSessions: HostSessionEntry[] = [];

  guestStateChannel: PeerMessageChannel<ArrayBuffer> | null = null;

  guestEventChannel: PeerMessageChannel<string> | null = null;

  activeRoomId: string | null = null;

  activeInviteUrl: string | null = null;

  activeQrDataUrl: string | null = null;

  allowMidGameJoin = false;

  activeMatchConfig: MatchConfig | null = null;

  lastMatchConfig: MatchConfig | null = null;

  lastBotCount = 0;

  lastHostSpectator = false;

  matchEndedSent = false;

  /** ホストから配信された試合シード（ゲストのみ。match_start より先に届く） */
  private hostDistributedSeed: number | null = null;

  /** 直前の試合の記録設定（もう一度遊ぶで引き継ぐ） */
  lastRecordReplay = false;

  lobbyPanel: LobbyRoomPanel | null = null;

  onGuestLobbyConnected: (() => void) | null = null;

  onGuestSettingsReceived: ((settings: LobbyMatchSettings) => void) | null = null;

  onGuestKicked: ((reason: string) => void) | null = null;

  /**
   * @param session 試合の状態
   * @param viewport 画面の枠
   * @param lighting シーンの描画資源と照明
   * @param runtime シーンの構築と毎フレームの描画
   * @param replay リプレイと参照モード
   * @param match 試合の開始・終了の操作
   */
  constructor(
    private readonly session: GameSession,
    private readonly viewport: GameViewport,
    private readonly lighting: GameSceneLighting,
    private readonly runtime: GameSceneRuntime,
    private readonly replay: GameReplayControls,
    private readonly match: MatchFlow,
  ) {
    this.netBridge = this.createNetBridge();
    this.viewport.touchOverlay.setControlMode(
      normalizeTouchControlMode(this.session.storage.loadSettings().touchControlMode),
    );
    this.viewport.updateViewportRotation();
    this.bindGlobalInputs();
    exposeDebugConsoleApi(
      () => this.replay.matchSeed,
      () => ({
        world: this.session.world,
        localPlayerId: this.session.localPlayerId,
        isGuest: this.session.isGuest,
        occluded: this.lighting.v3Occluded,
        seeThroughFactor: this.lighting.v3SeeThrough?.uOccludedFactor.value ?? 0,
      }),
    );
  }

  /**
   * 通信の橋渡し役へ、必要な状態の読み書きだけを渡して生成する。
   * @returns 通信の橋渡し役
   */
  private createNetBridge(): MatchNetBridge {
    return new MatchNetBridge({
      storage: this.session.storage,
      audio: this.session.audio,
      /**
       * 現在のワールドを取得する。
       * @returns ワールド状態または null
       */
      getWorld: () => this.session.world,
      /**
       * ローカルプレイヤーIDを取得する。
       * @returns プレイヤーID
       */
      getLocalPlayerId: () => this.session.localPlayerId,
      /**
       * ホストセッション一覧を取得する。
       * @returns ホストセッション配列
       */
      getHostSessions: () => this.hostSessions,
      /**
       * 現在のマッチ設定を取得する。
       * @returns マッチ設定または null
       */
      getActiveMatchConfig: () => this.activeMatchConfig,
      /**
       * 試合進行中かどうかを取得する。
       * @returns 進行中なら true
       */
      getMatchInProgress: () => this.session.matchInProgress,
      /**
       * 試合進行中フラグを更新する。
       * @param v 更新値
       */
      setMatchInProgress: (v) => {
        this.session.matchInProgress = v;
      },
      /**
       * アクティブルームIDを取得する。
       * @returns ルームIDまたは null
       */
      getActiveRoomId: () => this.activeRoomId,
      /**
       * ゲスト状態チャネルを取得する。
       * @returns 状態チャネルまたは null
       */
      getGuestStateChannel: () => this.guestStateChannel,
      /**
       * ゲストイベントチャネルを取得する。
       * @returns イベントチャネルまたは null
       */
      getGuestEventChannel: () => this.guestEventChannel,
      /**
       * ゲスト補間器を取得する。
       * @returns SnapshotInterpolator
       */
      getGuestInterpolator: () => this.replay.guestInterpolator,
      /**
       * 通知スタックを取得する。
       * @returns NotificationStack
       */
      getNoticeStack: () => this.viewport.noticeStack,
      /**
       * スコアポップアッププールを取得する。
       * @returns FloatingScorePool
       */
      getFloatingPool: () => this.viewport.floatingPool,
      /**
       * ロビーパネルを取得する。
       * @returns LobbyRoomPanel または null
       */
      getLobbyPanel: () => this.lobbyPanel,
      /**
       * ホストロビー設定をDOMから読み取る。
       * @param ov ロビーオーバーレイ要素
       * @returns ロビー設定
       */
      getLobbySettings: (ov) => readHostLobbySettings(ov, this.buildLobbyScreenContext()),
      /**
       * 試合シードをイベントチャネルへ送信する。
       * @param ch 送信先チャネル
       */
      sendMatchSeed: (ch) => {
        this.sendMatchSeed(ch);
      },
      /**
       * 試合参加者ペイロードを構築する。
       * @returns 参加者情報配列
       */
      buildMatchPlayersPayload: () => this.buildMatchPlayersPayload(),
      /**
       * ゲスト接続完了コールバックを実行する。
       */
      onGuestLobbyConnected: () => {
        this.onGuestLobbyConnected?.();
      },
      /**
       * ゲスト設定受信コールバックを実行する。
       * @param settings 受信設定
       */
      onGuestSettingsReceived: (settings) => {
        this.onGuestSettingsReceived?.(settings);
      },
      /**
       * ゲストキック受信コールバックを実行する。
       * @param reason キック理由
       */
      onGuestKicked: (reason) => {
        this.onGuestKicked?.(reason);
      },
      /**
       * ホストから配信されたシードを保存する。
       * @param seed 試合シード
       */
      setHostDistributedSeed: (seed) => {
        this.hostDistributedSeed = seed;
      },
      /**
       * ゲストとして試合を開始する。
       * @param config マッチ設定
       * @param assignedId 割り当てプレイヤーID
       * @param guestCount ゲスト数
       * @param players 参加者一覧
       * @param isSpectator 観戦モードか否か
       * @returns 開始完了 Promise
       */
      startMatchAsGuest: (config, assignedId, guestCount, players, isSpectator) =>
        this.match.startMatchAsGuest(config, assignedId, guestCount, players, isSpectator),
      /**
       * ゲームループを停止する。
       */
      stopGameLoop: () => {
        this.stopGameLoop();
      },
      /**
       * タイトル画面へ遷移する。
       */
      showTitleScreen: () => {
        this.showTitleScreen();
      },
      /**
       * ゲスト参加画面を表示する。
       * @param prefillRoomId 初期ルームID
       * @param alreadyConnected 接続済みか否か
       */
      showGuestJoinScreen: (prefillRoomId, alreadyConnected) => {
        this.showGuestJoinScreen(prefillRoomId, alreadyConnected);
      },
      /**
       * リザルト画面を表示する。
       */
      showResultScreen: () => {
        this.match.showResultScreen();
      },
      /**
       * 記録中のリプレイを取得する。
       * @returns 記録中なら記録、そうでなければ null
       */
      getReplayRecorder: () => this.replay.replayRecorder,
    });
  }

  /**
   * 処理名: 試合ワールド生成
   * 処理概要: ホストからの配信シード → URL の ?seed= の順に試合シードを決め、そのシードでワールドを生成してコンソールへ記録する。
   * 実装理由: ゲームロジックの乱数をシード付きにし、不具合発生時に同じシードで再現できるようにするため。
   * @param config 試合設定
   * @returns 生成したワールド
   */
  createMatchWorld(config: MatchConfig): WorldState {
    const seed = resolveMatchSeed(window.location.search, Math.random, this.hostDistributedSeed);
    this.hostDistributedSeed = null;
    this.replay.matchSeed = seed;
    console.info(`[debug] match seed=${seed} 再現: ${buildSeedReproUrl(window.location.href, seed)}`);
    // 前の試合のワールドとマップを先に手放す（残したまま作ると、2 マップ分の路面・道路網などが同時にメモリへ載る）
    this.session.world = null;
    releaseOtherLoadedMaps(config.mapId);
    return new WorldState(config, { seed });
  }

  /**
   * 処理名: アプリケーション開始
   * 処理概要: 保存済み設定の適用、URLハッシュによるゲスト参加判定、およびハッシュ変更監視の登録を行う。
   * 実装理由: 招待URLからの直接参加と通常のタイトル画面起動を透過的に切り替えるため。
   */
  start(): void {
    this.viewport.mountGlobalFullscreenButton();
    const settings = this.session.storage.loadSettings();
    // 廃止したプリセット（type2 / wasd_direct）は読み替え、タッチ端末の案E/案Fはカジュアルを適用する（shadow_sfx_and_casual_controls.md §3.1）
    this.viewport.input.setPreset(
      this.viewport.resolveControlPreset(settings.controlPreset, settings.touchControlMode),
    );
    this.viewport.touchOverlay.setControlMode(normalizeTouchControlMode(settings.touchControlMode));
    if (typeof settings.gamepadJumpButton === 'number') {
      this.viewport.input.setGamepadJumpButton(settings.gamepadJumpButton);
    }
    this.session.audio.setVolume(settings.masterVolume);
    this.session.audio.setBgmVolume(settings.bgmVolume);
    this.session.audio.setSeVolume(settings.seVolume);
    const hashRoomId = extractRoomIdFromHash(window.location.hash);
    if (hashRoomId) {
      this.showGuestJoinScreen(hashRoomId);
    } else {
      this.showTitleScreen();
    }
    bindRoomHashListener((roomId) => {
      this.handleRoomHashChange(roomId);
    });
  }

  /**
   * 処理名: ルームハッシュ変更処理
   * 処理概要: 現在の試合やルーム接続を破棄し、新しいルームIDのゲスト参加画面へ遷移する。
   * 実装理由: プレイ中やロビー中に別の招待URLへハッシュが変更された場合でも安全に再接続するため。
   * @param roomId URLハッシュから抽出されたルームID
   */
  private handleRoomHashChange(roomId: string): void {
    this.stopGameLoop();
    this.session.matchInProgress = false;
    this.lobbyPanel = null;
    this.onGuestLobbyConnected = null;
    this.onGuestSettingsReceived = null;
    this.onGuestKicked = null;
    this.hostSessions = [];
    if (this.activeRoom) {
      void this.activeRoom.leave();
      this.activeRoom = null;
    }
    this.showGuestJoinScreen(roomId);
  }

  /**
   * 処理名: グローバル入力バインド
   * 処理概要: 音声アンロック、キーボード入力、観戦ターゲット切替、フォーカス喪失・リサイズイベントを登録する。
   * 実装理由: ゲームループ外のUI画面や観戦モードを含め、ウィンドウ全体で一貫した操作性を提供するため。
   */
  private bindGlobalInputs(): void {
    /**
     * グローバルイベントを登録し、dispose 時に解除できるようクリーンアップ関数を保持する
     * @param target 登録先（window または document）
     * @param type イベント種別
     * @param listener リスナー関数
     * @param options イベントリスナーオプション
     */
    const registerListener = <E extends Event>(
      target: EventTarget,
      type: string,
      listener: (e: E) => void,
      options?: AddEventListenerOptions,
    ) => {
      const wrapped = listener as EventListener;
      target.addEventListener(type, wrapped, options);
      this.globalEventCleanups.push(() => target.removeEventListener(type, wrapped, options));
    };

    /**
     * 処理名: オーディオコンテキスト解除
     * 処理概要: ユーザー操作を契機に Web Audio API の再生制限を解除し横画面ロックを試行する。
     * 実装理由: ブラウザの自動再生ポリシーにより初回ジェスチャまで音声出力がブロックされるため。
     */
    const unlockAudio = () => {
      this.session.audio.unlock();
      this.viewport.tryLockLandscapeOrientation();
    };
    registerListener(window, 'touchstart', unlockAudio, { capture: true, passive: true });
    // ゲームパッド操作で隠した仮想コントローラは、画面に触れたら戻す
    registerListener(window, 'touchstart', () => this.viewport.input.noteScreenTouch(), {
      capture: true,
      passive: true,
    });
    registerListener(window, 'pointerdown', unlockAudio, { capture: true, passive: true });
    registerListener<KeyboardEvent>(window, 'keydown', (e) => {
      this.session.audio.unlock();
      if (isTextInputElement(e.target)) {
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'AltLeft', 'AltRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (this.handleMatchShortcutKey(e)) {
        return;
      }
      if (this.replay.handleHiddenModeKey(e)) {
        return;
      }
      if (this.session.isSpectator && this.session.world && !this.replay.paused) {
        if (e.code === 'ArrowRight' || e.code === 'ArrowDown') {
          this.session.spectateTargetId = nextSpectateTargetId(
            Array.from(this.session.world.players.keys()),
            this.session.spectateTargetId,
            1,
          );
          return;
        }
        if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') {
          this.session.spectateTargetId = nextSpectateTargetId(
            Array.from(this.session.world.players.keys()),
            this.session.spectateTargetId,
            -1,
          );
          return;
        }
      }
      this.viewport.input.handleKeyDown(e.code);
    });
    registerListener<KeyboardEvent>(window, 'keyup', (e) => {
      this.lighting.freeCamera.handleKey(e.code, false);
      this.viewport.input.handleKeyUp(e.code);
    });
    registerListener(window, 'blur', () => {
      this.viewport.touchOverlay.reset();
      // 離したことが届かなくなるので、押したままの操作をやめる
      this.viewport.input.releaseAll();
    });
    /** 電話・画面の切り替えなどで止められた音を、戻ってきたときに再開する */
    const resumeAudio = () => {
      this.session.audio.resumeIfStopped();
    };
    registerListener(window, 'focus', resumeAudio);
    registerListener(window, 'pageshow', resumeAudio);
    registerListener(document, 'visibilitychange', resumeAudio);
    /** 画面回転とレンダラー・カメラのサイズを更新する */
    const onViewportResize = () => {
      this.viewport.updateViewportRotation();
      this.viewport.resizeRendererAndCamera();
      this.viewport.applyTouchLayout();
    };
    registerListener(window, 'resize', onViewportResize);
    registerListener(window, 'orientationchange', onViewportResize);
    /**
     * フルスクリーン変更イベントをハンドラへ転送する
     */
    const onFullscreenChange = () => {
      this.viewport.handleFullscreenChange();
    };
    registerListener(document, 'fullscreenchange', onFullscreenChange);
    registerListener(document, 'webkitfullscreenchange', onFullscreenChange);
  }

  /**
   * 処理名: 試合中ショートカットキー処理
   * 処理概要: Escape でポーズメニューを開閉し、F8 で試合シードを表示 (デバッグ)、B でラジオのバンドパスフィルタを ON/OFF して状態を中央通知で表示する。
   * 実装理由: プレイヤー入力へ流さないシステム系キーを keydown ハンドラから分離し、認知的複雑度を抑えるため。
   * @param e キーボードイベント
   * @returns キーを消費した場合は true
   */
  private handleMatchShortcutKey(e: KeyboardEvent): boolean {
    if (!this.session.matchInProgress || this.viewport.renderFailed) return false;
    if (e.code === 'Escape') {
      e.preventDefault();
      this.togglePauseMenu();
      return true;
    }
    if (e.code === 'F8' && !e.repeat) {
      e.preventDefault();
      this.replay.showMatchSeed();
      return true;
    }
    if (e.code !== 'KeyB' || e.repeat || this.replay.paused) return false;
    const enabled = this.session.audio.toggleRadioFilter();
    this.viewport.noticeStack.pushCenterNotice(`RADIO FILTER: ${enabled ? 'ON' : 'OFF'}`, 'pickup', 1.5);
    return true;
  }

  /**
   * 処理名: タイトル画面表示
   * 処理概要: ゲームループとマルチ接続を停止し、プロフィール入力と各モード遷移ボタンを持つタイトル画面を描画する。
   * 実装理由: ソロプレイ・ホスト・ゲスト参加・設定・クレジットへの起点を提供するため。
   */
  showTitleScreen(): void {
    this.stopGameLoop();
    this.replay.replayRecorder = null;
    this.match.endReplay();
    this.replay.isMultiplayerHost = false;
    this.session.isGuest = false;
    this.hostSessions = [];
    if (this.activeRoom) {
      void this.activeRoom.leave();
      this.activeRoom = null;
    }
    this.activeRoomId = null;
    this.activeInviteUrl = null;
    this.activeQrDataUrl = null;
    const profile = this.session.storage.loadProfile();
    const stats = this.session.storage.loadStats();

    const ov = this.viewport.createOverlay(`
      <div class="title-logo">Tokyo Car Thief</div>
      <div class="subtitle">完全クライアントサイド / PC・スマホ対応 / 1〜6人マルチプレイ</div>
      <div class="field" style="margin-bottom:14px">
        <label>プレイヤー名（戦績: ${stats.totalMatches}戦 / ${stats.totalKills}キル）</label>
        <input id="inp-name" type="text" maxlength="16" value="${profile.name}" />
      </div>
      <div class="btn-stack">
        <button id="btn-tutorial" class="btn btn-primary">🎓 チュートリアル（基本操作を学ぶ）</button>
        <button id="btn-solo" class="btn">🚗 すぐ遊ぶ（1人 / Bot対戦）</button>
        <button id="btn-host" class="btn">📡 ルームを作る（ホスト）</button>
        <button id="btn-join" class="btn">🔗 ルームに参加（ゲスト）</button>
        <button id="btn-settings" class="btn">⚙️ 画質・音量・操作設定</button>
        <button id="btn-credits" class="btn">📜 ライセンス・クレジット</button>
      </div>
    `);

    /**
     * 処理名: プレイヤー名保存
     * 処理概要: 入力欄からプレイヤー名を取得しローカルストレージへ保存する。
     * 実装理由: モード選択時に入力中の名前を確実に永続化するため。
     */
    const saveName = () => {
      const name = (ov.querySelector('#inp-name') as HTMLInputElement).value.trim() || 'Player1';
      this.session.storage.saveProfile({ ...profile, name });
    };

    ov.querySelector('#btn-tutorial')?.addEventListener('click', () => {
      this.session.audio.unlock();
      this.session.audio.playUiClick();
      saveName();
      void this.match.startTutorialMatch();
    });
    ov.querySelector('#btn-solo')?.addEventListener('click', () => {
      this.session.audio.unlock();
      this.session.audio.playUiClick();
      saveName();
      this.showLobbyScreen(false);
    });
    ov.querySelector('#btn-host')?.addEventListener('click', () => {
      this.session.audio.unlock();
      this.session.audio.playUiClick();
      saveName();
      this.showLobbyScreen(true);
    });
    ov.querySelector('#btn-join')?.addEventListener('click', () => {
      this.session.audio.unlock();
      this.session.audio.playUiClick();
      saveName();
      this.showGuestJoinScreen('');
    });
    ov.querySelector('#btn-settings')?.addEventListener('click', () => {
      this.session.audio.unlock();
      this.session.audio.playUiClick();
      this.showSettingsScreen();
    });
    ov.querySelector('#btn-credits')?.addEventListener('click', () => {
      this.session.audio.unlock();
      this.session.audio.playUiClick();
      this.showCreditsScreen();
    });
    this.session.audio.startMenuBgm();
  }

  /**
   * 処理名: クレジット画面表示
   * 処理概要: アセットマニフェストを解析してライセンス一覧をオーバーレイ表示する。
   * 実装理由: 使用している外部アセットの著作権表示・帰属表記要件を満たすため。
   */
  private async showCreditsScreen(): Promise<void> {
    await renderCreditsScreen(
      (html) => this.viewport.createOverlay(html),
      () => {
        this.lobbyPanel = null;
        this.onGuestLobbyConnected = null;
        this.showTitleScreen();
      },
    );
  }

  /**
   * 試合中のゲスト退出処理（テスト互換および内部委譲用）
   * @param hostSession 退出したゲストのホストセッション情報
   */
  private handleGuestMatchDeparture(hostSession: HostSessionEntry): void {
    this.netBridge.handleGuestMatchDeparture(hostSession);
  }

  /**
   * ロビー・ゲスト参加画面用のコンテキストを構築する。
   * @returns LobbyScreenContext
   */
  private buildLobbyScreenContext(): LobbyScreenContext {
    return {
      storage: this.session.storage,
      hiddenMode: this.session.hiddenMode,
      /**
       * 選んだリプレイファイルの再生を始める。
       * @param file リプレイファイル
       */
      startReplayFromFile: (file) => {
        void this.match.startReplayFromFile(file);
      },
      /**
       * オーバーレイを生成する。
       * @param html 表示HTML
       * @returns オーバーレイ要素
       */
      createOverlay: (html) => this.viewport.createOverlay(html),
      /**
       * キー操作説明HTMLを生成する。
       * @returns HTML文字列
       */
      buildKeyControlsHelpHtml: () => this.viewport.buildKeyControlsHelpHtml(),
      /**
       * タイトル画面へ戻る。
       */
      showTitleScreen: () => {
        this.showTitleScreen();
      },
      /**
       * ホストとして試合を開始する。
       * @param cfg マッチ設定
       * @param botCount Bot数
       * @param hostSpectator 観戦モードか否か
       * @param recordReplay リプレイを記録するか
       */
      startMatchAsHost: (cfg, botCount, hostSpectator, recordReplay) => {
        this.match.startMatchAsHost(cfg, botCount, hostSpectator, recordReplay);
      },
      /**
       * ゲスト受信チャネルを初期化する。
       */
      setupGuestReceivers: () => {
        this.netBridge.setupGuestReceivers();
      },
      /**
       * ホスト側でゲストメッセージを処理する。
       * @param ov ロビーオーバーレイ要素
       * @param hs 対象ゲストセッション
       * @param raw 受信生データ
       * @param syncParticipants 参加者同期コールバック
       * @param broadcastSystemMessage システム通知配信コールバック
       * @param broadcastLobbyChat チャット配信コールバック
       */
      handleHostGuestMessage: (ov, hs, raw, syncParticipants, broadcastSystemMessage, broadcastLobbyChat) => {
        this.netBridge.handleHostGuestMessage(
          ov,
          hs,
          raw,
          syncParticipants,
          broadcastSystemMessage,
          broadcastLobbyChat,
        );
      },
      /**
       * ゲスト退出時のワールド離脱処理を行う。
       * @param removed 離脱したゲストセッション
       */
      handleGuestMatchDeparture: (removed) => {
        this.handleGuestMatchDeparture(removed);
      },
      /**
       * ロビー画面用の現在状態を取得する。
       * @returns 現在状態スナップショット
       */
      getState: () => ({
        hostSessions: this.hostSessions,
        activeRoom: this.activeRoom,
        activeRoomId: this.activeRoomId,
        activeInviteUrl: this.activeInviteUrl,
        activeQrDataUrl: this.activeQrDataUrl,
        matchInProgress: this.session.matchInProgress,
        allowMidGameJoin: this.allowMidGameJoin,
      }),
      /**
       * ロビー画面からアプリ状態を部分更新する。
       * @param patch 更新する状態プロパティ群
       */
      setState: (patch) => {
        const { isGuest, isMultiplayerHost, ...lobby } = patch;
        if (isGuest !== undefined) this.session.isGuest = isGuest;
        if (isMultiplayerHost !== undefined) this.replay.isMultiplayerHost = isMultiplayerHost;
        const given = Object.fromEntries(Object.entries(lobby).filter(([, value]) => value !== undefined));
        Object.assign<typeof lobby, object>(this, given);
      },
    };
  }

  /**
   * 処理名: ロビー画面表示
   * @param isMultiplayerHost マルチプレイホストモードか否か
   */
  showLobbyScreen(isMultiplayerHost: boolean): void {
    renderLobbyScreen(this.buildLobbyScreenContext(), isMultiplayerHost);
  }

  /**
   * 処理名: ゲスト参加画面表示
   * @param prefillRoomId 初期入力するルームID
   * @param alreadyConnected 既にホストへ接続済みかどうか
   */
  showGuestJoinScreen(prefillRoomId: string, alreadyConnected = false): void {
    renderGuestJoinScreen(
      this.buildLobbyScreenContext(),
      prefillRoomId,
      alreadyConnected,
      () => this.guestEventChannel,
    );
  }

  /**
   * 処理名: 設定画面表示
   * @param onBack 保存後に戻る先のコールバック（省略時はタイトル画面へ戻る）
   */
  private showSettingsScreen(onBack?: () => void): void {
    renderSettingsScreen(
      {
        storage: this.session.storage,
        showMobileBaseZoom: this.lighting.mobileBaseZoomEnabled,
        showNightTuning: this.session.hiddenMode,
        /**
         * オーバーレイを生成する。
         * @param html 表示HTML
         * @returns オーバーレイ要素
         */
        createOverlay: (html) => this.viewport.createOverlay(html),
        /**
         * 夜間の明るさ調整を反映する。
         * @param t 調整パラメータ
         */
        applyNightTuning: (t) => {
          this.lighting.applyNightTuning(t);
        },
        /**
         * 画質・操作・カメラ・音量の設定値をランタイムへ反映する。
         * @param root0 設定オブジェクト
         * @param root0.quality 画質プリセット
         * @param root0.controlPreset 操作プリセット
         * @param root0.touchControlMode タッチ操作モード
         * @param root0.cameraMode カメラモード
         * @param root0.mobileBaseZoom スマホ表示の基礎ズーム倍率
         * @param root0.masterVolume マスター音量
         * @param root0.bgmVolume BGM音量
         * @param root0.seVolume SE音量
         */
        applyRuntimeSettings: ({
          quality,
          controlPreset,
          touchControlMode,
          cameraMode,
          mobileBaseZoom,
          masterVolume,
          bgmVolume,
          seVolume,
        }) => {
          if (this.viewport.renderer) {
            const maxDpr = QUALITY_MAX_DPR[quality] ?? 2.0;
            this.viewport.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
            this.viewport.postFx?.setSize();
          }
          this.viewport.cameraCtrl?.setMode(cameraMode);
          if (mobileBaseZoom !== undefined) this.viewport.cameraCtrl?.setBaseZoom(mobileBaseZoom);
          const effectivePreset = this.viewport.resolveControlPreset(controlPreset, touchControlMode);
          this.viewport.input.setPreset(effectivePreset);
          this.viewport.touchOverlay.setControlMode(touchControlMode);
          const lp = this.session.world?.players.get(this.session.localPlayerId);
          this.viewport.hudUpdater.syncHotbarModeClass(this.viewport.hudLayer, touchControlMode, lp);
          this.viewport.applyTouchLayout();
          this.viewport.hudUpdater.resetHotbarSignature();
          if (this.session.world) this.session.world.controlPreset = effectivePreset;
          this.session.audio.setVolume(masterVolume);
          this.session.audio.setBgmVolume(bgmVolume);
          this.session.audio.setSeVolume(seVolume);
        },
        /**
         * デフォルトの戻り先（タイトル画面）へ遷移する。
         */
        onDefaultBack: () => {
          this.showTitleScreen();
        },
      },
      onBack,
    );
  }

  /**
   * 処理名: ポーズメニュー開閉切替
   * 処理概要: 試合中に Esc キーが押された際、ポーズ状態のオン・オフとメニュー表示を切り替える。
   * 実装理由: キーボード操作から即座にポーズ画面・設定画面へアクセスできるようにするため。
   */
  togglePauseMenu(): void {
    if (this.replay.paused) {
      this.replay.paused = false;
      this.viewport.clearOverlay();
    } else {
      this.replay.paused = true;
      this.showPauseMenu();
    }
  }

  /**
   * 処理名: ポーズメニュー表示
   * 処理概要: タッチ入力をリセットし、再開・強制終了・タイトル戻りのメニューオーバーレイを表示する。
   * 実装理由: プレイヤーが試合中に操作確認や中断操作を行えるようにするため。
   */
  showPauseMenu(): void {
    this.viewport.touchOverlay.reset();
    const ov = this.viewport.createOverlay(`
      <h2 style="margin-bottom:12px">⏸ ポーズメニュー</h2>
      ${this.viewport.buildKeyControlsHelpHtml()}
      <div class="btn-stack">
        <button id="btn-resume" class="btn btn-primary">▶ ゲームに戻る</button>
        <button id="btn-pause-settings" class="btn">⚙️ 画質・音量・操作設定</button>
        <button id="btn-finish" class="btn btn-danger">🏁 試合を終了してリザルトへ</button>
        <button id="btn-quit" class="btn">🏠 タイトルへ戻る</button>
      </div>
    `);
    ov.querySelector('#btn-resume')?.addEventListener('click', () => {
      this.replay.paused = false;
      this.viewport.clearOverlay();
    });
    ov.querySelector('#btn-pause-settings')?.addEventListener('click', () => {
      this.showSettingsScreen(() => this.showPauseMenu());
    });
    ov.querySelector('#btn-finish')?.addEventListener('click', () => {
      this.viewport.clearOverlay();
      this.session.world?.rules.forceFinish();
      this.replay.paused = false;
    });
    ov.querySelector('#btn-quit')?.addEventListener('click', () => {
      this.leaveAndReturnToTitle();
    });
  }

  /**
   * ゲスト退出通知送信＋タイトル画面復帰
   * ポーズ画面・リザルト画面からタイトルへ戻る際、ゲスト接続中であればホストへ退出イベントを通知してからタイトル画面へ遷移する。
   */
  leaveAndReturnToTitle(): void {
    if (this.guestEventChannel && this.guestEventChannel.readyState === 'open') {
      this.guestEventChannel.send(JSON.stringify({ type: 'guest_left_game' }));
    }
    this.showTitleScreen();
  }

  /**
   * 処理名: 試合シードの配信
   * 処理概要: 現在の試合シードを match_seed パケットでゲストへ送る（match_start より先に送る）。
   * 実装理由: ゲストのワールドをホストと同じシードで生成させ、乱数で決まる要素を揃えるため。
   * @param channel ゲストのイベントチャネル
   */
  sendMatchSeed(channel: EventMessageSender): void {
    if (this.replay.matchSeed !== null) channel.send(JSON.stringify(buildMatchSeedMessage(this.replay.matchSeed)));
  }

  /**
   * 処理名: ゲームループ停止
   * 処理概要: アニメーションフレームをキャンセルし、音声ループ・HUD・タッチオーバーレイを解放する。
   * 実装理由: 画面遷移や試合終了時にリソースリークや残留UIを防ぐため。
   */
  stopGameLoop(): void {
    // 予約済みフレームの取り消しは cleanupFpsOverlay が行う
    this.cleanupFpsOverlay();
    if (this.viewport.renderer && typeof this.viewport.renderer.dispose === 'function') {
      this.runtime.disposeThreeScene();
    }
    this.lighting.freeCamera.reset();
    this.session.audio.stopAllGameLoops();
    this.viewport.input.setTutorialMultiMoveMode(false);
    this.viewport.input.setTutorialMoveOnlyMode(false);
    this.viewport.input.setTutorialGamepadJumpCapture(false);
    this.tutorialHud?.dispose(this.viewport.hudLayer);
    this.tutorialHud = null;
    this.viewport.hudLayer?.remove();
    this.viewport.hudLayer = null;
    this.viewport.minimap = null;
    this.viewport.touchOverlay.reset();
    this.viewport.touchOverlay.root.remove();
    this.viewport.renderFailed = false;
    this.viewport.updateFullscreenButtons();
  }

  /**
   * フレームの予約・FPS オーバーレイ・F3 キーリスナを解放する
   */
  cleanupFpsOverlay(): void {
    this.replay.backgroundFrames?.dispose();
    this.replay.backgroundFrames = null;
    if (this.replay.rafId !== null) {
      cancelAnimationFrame(this.replay.rafId);
      this.replay.rafId = null;
    }
    if (this.fpsKeyHandler) {
      window.removeEventListener('keydown', this.fpsKeyHandler);
      this.fpsKeyHandler = null;
    }
    if (this.fpsOverlay) {
      this.fpsOverlay.dispose();
      this.fpsOverlay = null;
    }
    this.replay.botGoalOverlay?.dispose();
    this.replay.botGoalOverlay = null;
  }

  /**
   * 処理名: 試合参加者ペイロード構築
   * 処理概要: ワールド内の全プレイヤー情報をゲスト同期用の配列形式へ変換する。
   * 実装理由: ゲスト側でホスト・Bot・他ゲストの名前やカラーを正しく初期化するため。
   * @returns 参加プレイヤー情報の配列
   */
  buildMatchPlayersPayload(): MatchPlayerInfo[] {
    if (!this.session.world) return [];
    return Array.from(this.session.world.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      isBot: p.isBot,
      colorIndex: p.colorIndex,
    }));
  }
}
