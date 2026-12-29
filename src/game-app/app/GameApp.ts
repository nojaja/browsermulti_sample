import { DEFAULT_START_TIME } from '../../domain/vfx/dayCycle';
import { loadV3MapProject } from '../../map/MapData';
import { getCatalogMapHash, loadMapCatalog, type MapId } from '../../map/MapSpecs';
import { getCachedV3MapProject, releaseOtherLoadedMaps } from '../../map/V3RuntimeBridge';
import { resolveGlyphInputDevice } from '../../shared/ControllerGlyphs';
import type { MatchConfig } from '../game/rules/GameRules';
import { WorldState } from '../game/WorldState';
import type { PlayerEntity } from '../game/WorldTypes';
import { type PlayerInputState, isTextInputElement } from '../input/InputManager';
import { normalizeTouchControlMode } from '../input/TouchOverlay';
import { decodeInputPacket, encodeInputPacket } from '../net/BinaryProtocol';
import { type LobbyMatchSettings, nextSpectateTargetId } from '../net/LobbyState';
import {
  type MatchPlayerInfo,
  SnapshotInterpolator,
  applyInterpolatedSnapshot,
  buildMatchEndPayload,
} from '../net/PeerSync';
import { decodeReplayFile } from '../net/ReplayFile';
import { ReplayPlayer } from '../net/ReplayPlayer';
import type { ReplayData } from '../net/ReplayRecorder';
import {
  type ActiveRoomHandle,
  type PeerMessageChannel,
  bindRoomHashListener,
  extractRoomIdFromHash,
} from '../net/RoomSignaling';
import { buildMatchSeedMessage } from '../net/SeedSync';
import { BotGoalDebugOverlay } from '../ui/BotGoalDebugOverlay';
import { FloatingScorePool } from '../ui/FloatingScorePool';
import { FpsGraphOverlay } from '../ui/FpsMonitor';
import { shouldShowFullscreenControl } from '../ui/fullscreen';
import type { LobbyRoomPanel } from '../ui/LobbyRoomPanel';
import { MatchTimerHud } from '../ui/MatchTimerHud';
import { Minimap } from '../ui/Minimap';
import { NotificationStack } from '../ui/NotificationStack';
import { detectTouchDevice } from '../ui/orientation';
import { ScoreHudManager } from '../ui/ScoreHudController';
import { PlayerPointerOverlay } from '../ui/ScreenPointer';
import { TutorialHud } from '../ui/TutorialHud';
import { BackgroundFrames } from './BackgroundFrames';
import { buildSeedReproUrl, resolveMatchSeed } from './DebugSeed';
import { GameReplayControls } from './GameReplayControls';
import { QUALITY_MAX_DPR } from './GameSceneRuntime';
import { MapWaitLobbyError, MatchNetBridge } from './MatchNetBridge';
import {
  type HostSessionEntry,
  type LobbyScreenContext,
  readHostLobbySettings,
  renderGuestJoinScreen,
  renderLobbyScreen,
} from './screens/LobbyScreens';
import { renderCreditsScreen, renderResultScreen, renderSettingsScreen } from './screens/SettingsAndResultScreens';

export { type ThreeResourceHolder } from './GameSceneRuntime';
export { disposeThreeResources } from './GameSceneRuntime';

/** イベントチャネルの送信口（文字列メッセージを送れるもの） */
interface EventMessageSender {
  send(data: string): void;
}

const HUD_HOTBAR_SELECTOR = '#hud-hotbar';

/**
 * アプリケーション全体の画面遷移・ゲームループ・P2P同期を統合管理
 */
export class GameApp extends GameReplayControls {
  private readonly netBridge = new MatchNetBridge({
    storage: this.storage,
    audio: this.audio,
    /**
     * 現在のワールドを取得する。
     * @returns ワールド状態または null
     */
    getWorld: () => this.world,
    /**
     * ローカルプレイヤーIDを取得する。
     * @returns プレイヤーID
     */
    getLocalPlayerId: () => this.localPlayerId,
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
    getMatchInProgress: () => this.matchInProgress,
    /**
     * 試合進行中フラグを更新する。
     * @param v 更新値
     */
    setMatchInProgress: (v) => {
      this.matchInProgress = v;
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
    getGuestInterpolator: () => this.guestInterpolator,
    /**
     * 通知スタックを取得する。
     * @returns NotificationStack
     */
    getNoticeStack: () => this.noticeStack,
    /**
     * スコアポップアッププールを取得する。
     * @returns FloatingScorePool
     */
    getFloatingPool: () => this.floatingPool,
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
      this.startMatchAsGuest(config, assignedId, guestCount, players, isSpectator),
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
      this.showResultScreen();
    },
    /**
     * 記録中のリプレイを取得する。
     * @returns 記録中なら記録、そうでなければ null
     */
    getReplayRecorder: () => this.replayRecorder,
  });

  private globalEventCleanups: Array<() => void> = [];

  private fpsOverlay: FpsGraphOverlay | null = null;
  private tutorialHud: TutorialHud | null = null;

  /** 試合開始の拍手をまだ鳴らしていないか */
  private startApplausePending = false;

  private fpsKeyHandler: ((e: KeyboardEvent) => void) | null = null;

  // WebRTC ホスト/ゲスト状態 (Trystero ルームシグナリング)
  private activeRoom: ActiveRoomHandle | null = null;

  private hostSessions: HostSessionEntry[] = [];

  private guestStateChannel: PeerMessageChannel<ArrayBuffer> | null = null;

  private guestEventChannel: PeerMessageChannel<string> | null = null;

  private activeRoomId: string | null = null;

  private activeInviteUrl: string | null = null;

  private activeQrDataUrl: string | null = null;

  private allowMidGameJoin = false;

  private activeMatchConfig: MatchConfig | null = null;

  private lastMatchConfig: MatchConfig | null = null;

  private lastBotCount = 0;

  private lastHostSpectator = false;

  private matchEndedSent = false;

  /** ホストから配信された試合シード（ゲストのみ。match_start より先に届く） */
  private hostDistributedSeed: number | null = null;

  /** 直前の試合の記録設定（もう一度遊ぶで引き継ぐ） */
  private lastRecordReplay = false;

  private lobbyPanel: LobbyRoomPanel | null = null;

  private onGuestLobbyConnected: (() => void) | null = null;

  private onGuestSettingsReceived: ((settings: LobbyMatchSettings) => void) | null = null;

  private onGuestKicked: ((reason: string) => void) | null = null;

  /**
   * 処理名: コンストラクタ
   * 処理概要: ゲームアプリケーションのコンテナ要素を受け取り、グローバル入力イベントを登録する。
   * 実装理由: アプリ起動直後からキーボード・タッチ・リサイズイベントを捕捉できるようにするため。
   * @param container ゲーム画面を描画するルートHTML要素
   */
  constructor(container: HTMLElement) {
    super(container);
    this.touchOverlay.setControlMode(normalizeTouchControlMode(this.storage.loadSettings().touchControlMode));
    this.updateViewportRotation();
    this.bindGlobalInputs();
    this.exposeDebugConsoleApi();
  }

  /**
   * 処理名: デバッグコンソール API 公開
   * 処理概要: ブラウザのデバッグコンソールから window.gameDebug.seed() / reproUrl() で現在の試合シードと再現用 URL を取得できるようにする。
   * 実装理由: 表示不具合などが起きたときに、その試合を ?seed= で再現するため（読み取り専用でゲーム状態は変更しない）。
   */
  private exposeDebugConsoleApi(): void {
    Object.defineProperty(window, 'gameDebug', {
      configurable: true,
      value: Object.freeze({
        /**
         * 現在の試合シード
         * @returns シード（試合外は null）
         */
        seed: () => this.matchSeed,
        /**
         * 再現用 URL
         * @returns ?seed= を付けた現在の URL（試合外は null）
         */
        reproUrl: () => (this.matchSeed === null ? null : buildSeedReproUrl(window.location.href, this.matchSeed)),
        /**
         * 自機状態のスナップショット
         * @returns 座標・接地高さ・状態（試合外は null）
         */
        localPlayer: () => this.describeLocalPlayerForDebug(),
        /**
         * 自機の瞬間移動（場所に依存する表示不具合の再現用。ソロ・ホストのみ）
         * @param x - ワールド X [m]
         * @param y - ワールド Y [m]
         * @returns 移動後の自機状態（ゲスト・試合外は null）
         */
        teleport: (x: number, y: number) => this.teleportLocalPlayerForDebug(x, y),
      }),
    });
  }

  /**
   * 処理名: 自機の瞬間移動（デバッグ）
   * 処理概要: 自機（乗車中は降車させて）を指定座標の接地面へ移動する。ワールドを持つソロ・ホストだけで有効。
   * 実装理由: 坂道・高台など特定の場所でだけ起きる表示不具合を、その場所へ直接移動して再現・確認するため。
   * @param x ワールド X [m]
   * @param y ワールド Y [m]
   * @returns 移動後の自機状態（ゲスト・試合外は null）
   */
  private teleportLocalPlayerForDebug(x: number, y: number): Record<string, unknown> | null {
    const p = this.world?.players.get(this.localPlayerId);
    if (this.isGuest || !this.world || !p || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (p.vehicleId) this.world.forceExitVehicle(p.id, 0);
    p.boarding = null;
    p.x = x;
    p.y = y;
    p.z = this.world.getGroundElevationAt(x, y);
    p.vx = 0;
    p.vy = 0;
    p.vz = 0;
    return this.describeLocalPlayerForDebug();
  }

  /**
   * 処理名: 自機状態のデバッグ取得
   * 処理概要: 自機の座標・高さ・接地高さ・生存/乗車/ダウン状態・See-Through の遮蔽判定のコピーを返す（ゲーム状態は変更しない）。
   * 実装理由: 表示不具合の発生時に、自機が地面に対してどこにいるかをデバッグコンソールから確認するため。
   * @returns 自機状態のスナップショット（試合外・観戦時は null）
   */
  private describeLocalPlayerForDebug(): Record<string, unknown> | null {
    const p = this.world?.players.get(this.localPlayerId);
    if (!this.world || !p) return null;
    return {
      id: p.id,
      x: p.x,
      y: p.y,
      z: p.z,
      groundZ: this.world.getGroundElevationAt(p.x, p.y),
      alive: p.alive,
      downed: p.downed,
      vehicleId: p.vehicleId,
      hp: p.hp,
      // See-Through の遮蔽判定（v3 マップ: カメラ→自機のレイキャスト結果）と透かしの強さ
      occluded: this.v3Occluded,
      seeThroughFactor: this.v3SeeThrough?.uOccludedFactor.value ?? 0,
    };
  }

  /**
   * 処理名: 試合ワールド生成
   * 処理概要: ホストからの配信シード → URL の ?seed= の順に試合シードを決め、そのシードでワールドを生成してコンソールへ記録する。
   * 実装理由: ゲームロジックの乱数をシード付きにし、不具合発生時に同じシードで再現できるようにするため。
   * @param config 試合設定
   * @returns 生成したワールド
   */
  private createMatchWorld(config: MatchConfig): WorldState {
    const seed = resolveMatchSeed(window.location.search, Math.random, this.hostDistributedSeed);
    this.hostDistributedSeed = null;
    this.matchSeed = seed;
    console.info(`[debug] match seed=${seed} 再現: ${buildSeedReproUrl(window.location.href, seed)}`);
    // 前の試合のワールドとマップを先に手放す（残したまま作ると、2 マップ分の路面・道路網などが同時にメモリへ載る）
    this.world = null;
    releaseOtherLoadedMaps(config.mapId);
    return new WorldState(config, { seed });
  }

  /**
   * 処理名: アプリケーション開始
   * 処理概要: 保存済み設定の適用、URLハッシュによるゲスト参加判定、およびハッシュ変更監視の登録を行う。
   * 実装理由: 招待URLからの直接参加と通常のタイトル画面起動を透過的に切り替えるため。
   */
  start(): void {
    this.mountGlobalFullscreenButton();
    const settings = this.storage.loadSettings();
    // 廃止したプリセット（type2 / wasd_direct）は読み替え、タッチ端末の案E/案Fはカジュアルを適用する（shadow_sfx_and_casual_controls_spec §3.1）
    this.input.setPreset(this.resolveControlPreset(settings.controlPreset, settings.touchControlMode));
    this.touchOverlay.setControlMode(normalizeTouchControlMode(settings.touchControlMode));
    if (typeof settings.gamepadJumpButton === 'number') {
      this.input.setGamepadJumpButton(settings.gamepadJumpButton);
    }
    this.audio.setVolume(settings.masterVolume);
    this.audio.setBgmVolume(settings.bgmVolume);
    this.audio.setSeVolume(settings.seVolume);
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
    this.matchInProgress = false;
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
      this.audio.unlock();
      this.tryLockLandscapeOrientation();
    };
    registerListener(window, 'touchstart', unlockAudio, { capture: true, passive: true });
    // ゲームパッド操作で隠した仮想コントローラは、画面に触れたら戻す
    registerListener(window, 'touchstart', () => this.input.noteScreenTouch(), { capture: true, passive: true });
    registerListener(window, 'pointerdown', unlockAudio, { capture: true, passive: true });
    registerListener<KeyboardEvent>(window, 'keydown', (e) => {
      this.audio.unlock();
      if (isTextInputElement(e.target)) {
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'AltLeft', 'AltRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (this.handleMatchShortcutKey(e)) {
        return;
      }
      if (this.handleHiddenModeKey(e)) {
        return;
      }
      if (this.isSpectator && this.world && !this.paused) {
        if (e.code === 'ArrowRight' || e.code === 'ArrowDown') {
          this.spectateTargetId = nextSpectateTargetId(Array.from(this.world.players.keys()), this.spectateTargetId, 1);
          return;
        }
        if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') {
          this.spectateTargetId = nextSpectateTargetId(
            Array.from(this.world.players.keys()),
            this.spectateTargetId,
            -1,
          );
          return;
        }
      }
      this.input.handleKeyDown(e.code);
    });
    registerListener<KeyboardEvent>(window, 'keyup', (e) => {
      this.freeCamera.handleKey(e.code, false);
      this.input.handleKeyUp(e.code);
    });
    registerListener(window, 'blur', () => {
      this.touchOverlay.reset();
      // 離したことが届かなくなるので、押したままの操作をやめる
      this.input.releaseAll();
    });
    /** 電話・画面の切り替えなどで止められた音を、戻ってきたときに再開する */
    const resumeAudio = () => {
      this.audio.resumeIfStopped();
    };
    registerListener(window, 'focus', resumeAudio);
    registerListener(window, 'pageshow', resumeAudio);
    registerListener(document, 'visibilitychange', resumeAudio);
    /** 画面回転とレンダラー・カメラのサイズを更新する */
    const onViewportResize = () => {
      this.updateViewportRotation();
      this.resizeRendererAndCamera();
      this.applyTouchLayout();
    };
    registerListener(window, 'resize', onViewportResize);
    registerListener(window, 'orientationchange', onViewportResize);
    /**
     * フルスクリーン変更イベントをハンドラへ転送する
     */
    const onFullscreenChange = () => {
      this.handleFullscreenChange();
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
    if (!this.matchInProgress) return false;
    if (e.code === 'Escape') {
      e.preventDefault();
      this.togglePauseMenu();
      return true;
    }
    if (e.code === 'F8' && !e.repeat) {
      e.preventDefault();
      this.showMatchSeed();
      return true;
    }
    if (e.code !== 'KeyB' || e.repeat || this.paused) return false;
    const enabled = this.audio.toggleRadioFilter();
    this.noticeStack.pushCenterNotice(`RADIO FILTER: ${enabled ? 'ON' : 'OFF'}`, 'pickup', 1.5);
    return true;
  }

  /**
   * 処理名: タイトル画面表示
   * 処理概要: ゲームループとマルチ接続を停止し、プロフィール入力と各モード遷移ボタンを持つタイトル画面を描画する。
   * 実装理由: ソロプレイ・ホスト・ゲスト参加・設定・クレジットへの起点を提供するため。
   */
  showTitleScreen(): void {
    this.stopGameLoop();
    this.replayRecorder = null;
    this.endReplay();
    this.isMultiplayerHost = false;
    this.isGuest = false;
    this.hostSessions = [];
    if (this.activeRoom) {
      void this.activeRoom.leave();
      this.activeRoom = null;
    }
    this.activeRoomId = null;
    this.activeInviteUrl = null;
    this.activeQrDataUrl = null;
    const profile = this.storage.loadProfile();
    const stats = this.storage.loadStats();

    const ov = this.createOverlay(`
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
      this.storage.saveProfile({ ...profile, name });
    };

    ov.querySelector('#btn-tutorial')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      saveName();
      void this.startTutorialMatch();
    });
    ov.querySelector('#btn-solo')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      saveName();
      this.showLobbyScreen(false);
    });
    ov.querySelector('#btn-host')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      saveName();
      this.showLobbyScreen(true);
    });
    ov.querySelector('#btn-join')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      saveName();
      this.showGuestJoinScreen('');
    });
    ov.querySelector('#btn-settings')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      this.showSettingsScreen();
    });
    ov.querySelector('#btn-credits')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      this.showCreditsScreen();
    });
    this.audio.startMenuBgm();
  }

  /**
   * 処理名: クレジット画面表示
   * 処理概要: アセットマニフェストを解析してライセンス一覧をオーバーレイ表示する。
   * 実装理由: 使用している外部アセットの著作権表示・帰属表記要件を満たすため。
   */
  private async showCreditsScreen(): Promise<void> {
    await renderCreditsScreen(
      (html) => this.createOverlay(html),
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
      storage: this.storage,
      hiddenMode: this.hiddenMode,
      /**
       * 選んだリプレイファイルの再生を始める。
       * @param file リプレイファイル
       */
      startReplayFromFile: (file) => {
        void this.startReplayFromFile(file);
      },
      /**
       * オーバーレイを生成する。
       * @param html 表示HTML
       * @returns オーバーレイ要素
       */
      createOverlay: (html) => this.createOverlay(html),
      /**
       * キー操作説明HTMLを生成する。
       * @returns HTML文字列
       */
      buildKeyControlsHelpHtml: () => this.buildKeyControlsHelpHtml(),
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
        this.startMatchAsHost(cfg, botCount, hostSpectator, recordReplay);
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
        matchInProgress: this.matchInProgress,
        allowMidGameJoin: this.allowMidGameJoin,
      }),
      /**
       * ロビー画面からアプリ状態を部分更新する。
       * @param patch 更新する状態プロパティ群
       */
      setState: (patch) => {
        for (const [k, v] of Object.entries(patch)) {
          if (v !== undefined) {
            (this as unknown as Record<string, unknown>)[k] = v;
          }
        }
      },
    };
  }

  /**
   * 処理名: ロビー画面表示
   * @param isMultiplayerHost マルチプレイホストモードか否か
   */
  private showLobbyScreen(isMultiplayerHost: boolean): void {
    renderLobbyScreen(this.buildLobbyScreenContext(), isMultiplayerHost);
  }

  /**
   * 処理名: ゲスト参加画面表示
   * @param prefillRoomId 初期入力するルームID
   * @param alreadyConnected 既にホストへ接続済みかどうか
   */
  private showGuestJoinScreen(prefillRoomId: string, alreadyConnected = false): void {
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
        storage: this.storage,
        showMobileBaseZoom: this.mobileBaseZoomEnabled,
        showNightTuning: this.hiddenMode,
        /**
         * オーバーレイを生成する。
         * @param html 表示HTML
         * @returns オーバーレイ要素
         */
        createOverlay: (html) => this.createOverlay(html),
        /**
         * 夜間の明るさ調整を反映する。
         * @param t 調整パラメータ
         */
        applyNightTuning: (t) => {
          this.applyNightTuning(t);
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
          if (this.renderer) {
            const maxDpr = QUALITY_MAX_DPR[quality] ?? 2.0;
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
            this.postFx?.setSize();
          }
          this.cameraCtrl?.setMode(cameraMode);
          if (mobileBaseZoom !== undefined) this.cameraCtrl?.setBaseZoom(mobileBaseZoom);
          const effectivePreset = this.resolveControlPreset(controlPreset, touchControlMode);
          this.input.setPreset(effectivePreset);
          this.touchOverlay.setControlMode(touchControlMode);
          const lp = this.world?.players.get(this.localPlayerId);
          this.hudUpdater.syncHotbarModeClass(this.hudLayer, touchControlMode, lp);
          this.applyTouchLayout();
          this.hudUpdater.resetHotbarSignature();
          if (this.world) this.world.controlPreset = effectivePreset;
          this.audio.setVolume(masterVolume);
          this.audio.setBgmVolume(bgmVolume);
          this.audio.setSeVolume(seVolume);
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
   * 処理名: ゲスト試合開始
   * 処理概要: 受信したマッチ設定とプレイヤー一覧からゲスト用ワールド・シーン・HUDを構築しループを開始する。
   * 実装理由: ホスト主導のマルチプレイ試合にゲストとして参加し描画と入力送信を開始するため。
   * @param config 試合ルール・マップ設定
   * @param assignedId ホストから割り当てられたローカルプレイヤーID
   * @param guestCount 参加ゲスト数
   * @param players 参加プレイヤー情報一覧
   * @param isSpectator 観戦モードとして参加するか否か
   */
  private async startMatchAsGuest(
    config: MatchConfig,
    assignedId: string,
    guestCount: number,
    players?: MatchPlayerInfo[],
    isSpectator = false,
  ): Promise<void> {
    const loadingUi = this.showLoadingOverlay('マップデータを準備しています...', 5);
    await new Promise<void>((r) => setTimeout(r, 0));
    if (!(await this.loadGuestMapOrWaitInLobby(config.mapId, loadingUi.update))) return;
    this.matchStartTime = config.startTime ?? DEFAULT_START_TIME;
    this.lobbyPanel = null;
    this.onGuestLobbyConnected = null;
    this.onGuestSettingsReceived = null;
    this.onGuestKicked = null;
    this.audio.stopMenuBgm();
    this.paused = false;
    this.isSpectator = isSpectator;
    this.matchEndedSent = false;
    // リプレイ再生は相手のいない試合なので、ポーズ（Esc）などの試合中ショートカットを使えるようにする
    if (this.isReplay) this.matchInProgress = true;
    this.guestInterpolator = new SnapshotInterpolator(80);
    loadingUi.update('ワールドと物理空間を構築しています...', 65);
    await new Promise<void>((r) => setTimeout(r, 0));
    this.world = this.createMatchWorld(config);
    this.populateGuestWorldPlayers(this.world, players, guestCount);
    this.localPlayerId = assignedId;
    const firstPlayer = Array.from(this.world.players.values())[0];
    this.spectateTargetId = isSpectator ? (firstPlayer?.id ?? 'p1') : null;
    const lp = isSpectator ? firstPlayer : (this.world.players.get(this.localPlayerId) ?? firstPlayer);
    loadingUi.update('3D シーンとアセットを読み込んでいます...', 80);
    this.initThreeScene(this.world);
    await this.waitForSpriteAssetsReady(loadingUi.update);
    if (lp) {
      lp.loading = false;
      this.focusSpawnCamera(lp);
    }
    if (this.guestEventChannel?.readyState === 'open') {
      this.guestEventChannel.send(JSON.stringify({ type: 'player_ready', peerId: this.localPlayerId }));
    }
    this.mountHud();
    this.startGameLoop();
  }

  /**
   * 処理名: ホスト試合開始
   * 処理概要: ワールドを生成してローカル・Bot・ゲストを追加し、全ゲストへ開始通知を送りゲームループを起動する。
   * 実装理由: ホスト権威型シミュレーションを開始し全参加者と初期状態を同期するため。
   * @param config 試合ルール・マップ設定
   * @param botCount 生成するAI Bot数
   * @param hostSpectator ホストが観戦者として参加するか否か
   * @param recordReplay リプレイを記録するか（隠しモードのマルチプレイホストのみ有効。replay_and_free_camera_spec §2）
   */
  private async startMatchAsHost(
    config: MatchConfig,
    botCount: number,
    hostSpectator = false,
    recordReplay = false,
  ): Promise<void> {
    const loadingUi = this.showLoadingOverlay('マップデータを準備しています...', 5);
    await new Promise<void>((r) => setTimeout(r, 0));
    await loadMapCatalog({ refresh: true });
    await loadV3MapProject(config.mapId, {
      expectedHash: getCatalogMapHash(config.mapId),
      /**
       * マップロード進捗をロード画面へ反映する
       * @param text 状況テキスト
       * @param pct 進捗率 (0-100)
       * @returns 更新結果
       */
      onProgress: (text, pct) => loadingUi.update(text, pct !== undefined ? Math.round(pct * 0.6) : undefined),
    });
    this.tryLockLandscapeOrientation();
    this.matchStartTime = config.startTime ?? DEFAULT_START_TIME;
    this.lastMatchConfig = { ...config };
    this.lastBotCount = botCount;
    this.lastHostSpectator = hostSpectator;
    this.lastRecordReplay = recordReplay;
    this.discardPendingReplay();
    this.replayRecorder = null;
    this.lobbyPanel = null;
    this.onGuestLobbyConnected = null;
    this.audio.stopMenuBgm();
    this.paused = false;
    this.isGuest = false;
    this.isSpectator = hostSpectator;
    this.matchInProgress = true;
    this.activeMatchConfig = config;
    this.matchEndedSent = false;
    loadingUi.update('ワールドと物理空間を構築しています...', 65);
    await new Promise<void>((r) => setTimeout(r, 0));
    this.world = this.createMatchWorld(config);
    const profile = this.storage.loadProfile();
    this.localPlayerId = hostSpectator ? '' : 'p1';
    const localPlayer = hostSpectator
      ? null
      : this.world.addPlayer(this.localPlayerId, profile.name, false, profile.colorIndex);

    for (let i = 0; i < botCount; i++) {
      this.world.addPlayer(`bot_${i + 1}`, `Bot-${i + 1}`, true);
    }

    // 接続済みゲストを WorldState に追加し、全プレイヤー一覧を確定してから開始通知を送る
    const openGuests = this.hostSessions.filter(
      (hs) => hs.session.eventChannel.readyState === 'open' && !hs.isSpectator,
    );
    const isMultiplayer = openGuests.length > 0;
    if (localPlayer && isMultiplayer) {
      localPlayer.loading = true;
    }
    for (const hs of openGuests) {
      const gp = this.world.addPlayer(hs.peerId, hs.guestName ?? `Guest-${hs.peerId}`, false, hs.guestColorIndex);
      gp.loading = true;
      /**
       * 処理名: ゲスト入力パケット受信処理
       * 処理概要: ゲストから受信したバイナリ入力パケットをデコードしてワールドへ適用する。
       * 実装理由: 各ゲストの操作をホスト側シミュレーションへ反映するため。
       * @param ev メッセージイベント
       */
      hs.session.stateChannel.onmessage = (ev) => {
        if (ev.data instanceof ArrayBuffer) {
          const inp = decodeInputPacket(ev.data);
          this.world?.applyInput(hs.peerId, inp);
        }
      };
    }

    const playersPayload = this.buildMatchPlayersPayload();
    this.beginReplayRecording(recordReplay, config, playersPayload, openGuests.length);

    for (const hs of openGuests) {
      this.sendMatchSeed(hs.session.eventChannel);
      hs.session.eventChannel.send(
        JSON.stringify({
          type: 'match_start',
          config,
          peerId: hs.peerId,
          guestCount: openGuests.length,
          players: playersPayload,
        }),
      );
    }

    const focusTarget = localPlayer ?? Array.from(this.world.players.values())[0];
    this.spectateTargetId = hostSpectator ? (focusTarget?.id ?? null) : null;
    loadingUi.update('3D シーンとアセットを読み込んでいます...', 80);
    this.initThreeScene(this.world);
    await this.waitForSpriteAssetsReady(loadingUi.update);
    if (localPlayer) {
      localPlayer.loading = false;
    }
    if (focusTarget) {
      this.focusSpawnCamera(focusTarget);
    }
    this.mountHud();
    this.startGameLoop();
  }

  /**
   * 開始時のカメラを追従対象へ合わせ、自分が参加しているときは広域表示から寄る
   * @param target 追従対象のプレイヤー
   */
  private focusSpawnCamera(target: PlayerEntity): void {
    this.cameraCtrl?.snapTo(target.x, target.y);
    if (!this.isSpectator) this.startSpawnZoomFromMapCenter();
    this.spawnZoomArmed = false;
  }

  /**
   * ゲスト側ワールドへ参加プレイヤーを登録し、アセットロード中の出待ち防止フラグを初期化する
   * @param world ワールド状態
   * @param players 参加プレイヤー情報一覧
   * @param guestCount ゲスト人数
   */
  private populateGuestWorldPlayers(
    world: WorldState,
    players: MatchPlayerInfo[] | undefined,
    guestCount: number,
  ): void {
    if (players && players.length > 0) {
      for (const p of players) {
        const added = world.addPlayer(p.id, p.name, p.isBot, p.colorIndex);
        added.loading = !p.isBot;
      }
      return;
    }
    world.addPlayer('p1', 'Host', false, 0).loading = true;
    for (let i = 1; i <= guestCount; i++) {
      world.addPlayer(`guest_${i}`, `Guest-${i}`, false, i % 6).loading = true;
    }
  }

  /**
   * 処理名: HUDマウント
   * 処理概要: スコア・タイマー・通知・フローティングスコアの各マネージャーとDOM要素を初期化し配置する。
   * 実装理由: 試合中の各種ステータスや操作UIを画面上に表示するため。
   */
  private mountHud(): void {
    this.hudLayer?.remove();
    this.scoreHud = new ScoreHudManager();
    this.timerHud = new MatchTimerHud();
    this.noticeStack = new NotificationStack();
    this.floatingPool = new FloatingScorePool();

    const hud = document.createElement('div');
    hud.className = 'hud-layer';
    // 全画面ボタンの文言は配置後の updateFullscreenButtons() が現在の状態から書き込む
    const fsBtnHtml = shouldShowFullscreenControl(detectTouchDevice())
      ? '<button id="hud-fullscreen" data-fullscreen-toggle class="hud-pause-btn hud-fullscreen-btn"></button>'
      : '';
    hud.innerHTML = `
      <div class="hud-top-left">
        <div id="hud-ranks" style="display:flex;flex-direction:column;gap:4px"></div>
        <div id="hud-timer"></div>
      </div>
      <div id="hud-center" class="hud-top-center"></div>
      <div id="hud-wasted"></div>
      <div id="hud-chat" class="hud-bottom-left"></div>
      <div id="hud-hotbar" class="hud-hotbar"></div>
      <div class="hud-top-right">
        <div class="hud-top-right-actions">
          ${fsBtnHtml}
          <button id="hud-pause" class="hud-pause-btn">⏸ メニュー</button>
        </div>
        <div id="hud-self" class="hud-box"></div>
      </div>
    `;
    this.minimap = new Minimap((this.world && getCachedV3MapProject(this.world.map.id)) ?? null);
    this.minimap.canvas.id = 'hud-minimap';
    hud.prepend(this.minimap.canvas);
    this.container.appendChild(hud);
    this.tutorialHud?.dispose(this.hudLayer);
    this.tutorialHud = null;
    if (this.world?.tutorial?.isEnabled()) {
      this.tutorialHud = new TutorialHud(hud, {
        /**
         * ラップアップ後に次のステージ（マップ）へ遷移する
         * @param nextMapId 遷移先マップ ID
         */
        onNextStage: (nextMapId) => {
          this.audio.playUiClick();
          this.world?.tutorial?.confirmCurrentStep(this.world.players.get(this.localPlayerId));
          void this.startTutorialNextStage(nextMapId);
        },
        /**
         * タイトル画面へ戻る
         */
        onReturnToTitle: () => {
          this.audio.playUiClick();
          this.leaveAndReturnToTitle();
        },
      });
    }
    this.container.appendChild(this.touchOverlay.root);
    this.pointerOverlay?.dispose();
    this.pointerOverlay = new PlayerPointerOverlay(this.container);
    this.hudLayer = hud;
    // 前の試合と同じ内容（全員 $0 など）でも、作り直した空の要素へ必ず書き込む
    this.hudUpdater.resetAllSignatures();
    this.updateFullscreenButtons();

    hud.querySelector('#hud-fullscreen')?.addEventListener('click', () => {
      this.onFullscreenToggleClick();
    });
    hud.querySelector('#hud-pause')?.addEventListener('click', () => {
      this.paused = true;
      this.showPauseMenu();
    });
    const hotbarEl = hud.querySelector(HUD_HOTBAR_SELECTOR) as HTMLDivElement;
    const lpHotbar = this.world?.players.get(this.localPlayerId);
    this.hudUpdater.syncHotbarModeClass(this.hudLayer, this.touchOverlay.getControlMode(), lpHotbar);
    this.applyTouchLayout();
    /**
     * 処理名: ホットバースロット選択処理
     * 処理概要: タップされた武器スロット要素からスロット番号を取得し武器切替を要求する。
     * @param target イベントターゲット要素
     */
    const selectSlotFromTarget = (target: EventTarget | null) => {
      const btn = (target as HTMLElement | null)?.closest('[data-slot-index]') as HTMLElement | null;
      if (!btn || !this.world) return;
      const idx = Number(btn.dataset.slotIndex);
      if (!Number.isInteger(idx)) return;
      const lp = this.world.players.get(this.localPlayerId);
      if (!lp || lp.vehicleId) return;
      if (idx >= 0 && idx < lp.weapons.length) {
        this.input.requestWeaponSlot(idx, lp.activeWeaponIndex, lp.weapons.length);
      }
    };
    /**
     * 処理名: スライド型ホットバーモード判定
     * 処理概要: タッチデバイス時に全方式で横スライド式ホットバーを有効とするかを返す。
     * @returns スライド式ホットバー使用時は true
     */
    const isSlideHotbar = () => detectTouchDevice();
    let hotbarTapPointerId: number | null = null;
    let hotbarTapX = 0;
    let hotbarTapY = 0;
    let hotbarHandledOnPointerUp = false;
    hotbarEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (!isSlideHotbar()) {
        e.preventDefault();
        selectSlotFromTarget(e.target);
        return;
      }
      hotbarTapPointerId = e.pointerId;
      hotbarTapX = e.clientX;
      hotbarTapY = e.clientY;
    });
    hotbarEl.addEventListener('pointerup', (e) => {
      e.stopPropagation();
      if (!isSlideHotbar() || e.pointerId !== hotbarTapPointerId) return;
      hotbarTapPointerId = null;
      if (Math.hypot(e.clientX - hotbarTapX, e.clientY - hotbarTapY) <= 12) {
        hotbarHandledOnPointerUp = true;
        selectSlotFromTarget(e.target);
      }
    });
    hotbarEl.addEventListener('pointercancel', () => {
      hotbarTapPointerId = null;
    });
    hotbarEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!isSlideHotbar()) return;
      if (hotbarHandledOnPointerUp) {
        hotbarHandledOnPointerUp = false;
        return;
      }
      selectSlotFromTarget(e.target);
    });
  }

  /**
   * 処理名: ポーズメニュー開閉切替
   * 処理概要: 試合中に Esc キーが押された際、ポーズ状態のオン・オフとメニュー表示を切り替える。
   * 実装理由: キーボード操作から即座にポーズ画面・設定画面へアクセスできるようにするため。
   */
  private togglePauseMenu(): void {
    if (this.paused) {
      this.paused = false;
      this.clearOverlay();
    } else {
      this.paused = true;
      this.showPauseMenu();
    }
  }

  /**
   * 処理名: ポーズメニュー表示
   * 処理概要: タッチ入力をリセットし、再開・強制終了・タイトル戻りのメニューオーバーレイを表示する。
   * 実装理由: プレイヤーが試合中に操作確認や中断操作を行えるようにするため。
   */
  private showPauseMenu(): void {
    this.touchOverlay.reset();
    const ov = this.createOverlay(`
      <h2 style="margin-bottom:12px">⏸ ポーズメニュー</h2>
      ${this.buildKeyControlsHelpHtml()}
      <div class="btn-stack">
        <button id="btn-resume" class="btn btn-primary">▶ ゲームに戻る</button>
        <button id="btn-pause-settings" class="btn">⚙️ 画質・音量・操作設定</button>
        <button id="btn-finish" class="btn btn-danger">🏁 試合を終了してリザルトへ</button>
        <button id="btn-quit" class="btn">🏠 タイトルへ戻る</button>
      </div>
    `);
    ov.querySelector('#btn-resume')?.addEventListener('click', () => {
      this.paused = false;
      this.clearOverlay();
    });
    ov.querySelector('#btn-pause-settings')?.addEventListener('click', () => {
      this.showSettingsScreen(() => this.showPauseMenu());
    });
    ov.querySelector('#btn-finish')?.addEventListener('click', () => {
      this.clearOverlay();
      this.world?.rules.forceFinish();
      this.paused = false;
    });
    ov.querySelector('#btn-quit')?.addEventListener('click', () => {
      this.leaveAndReturnToTitle();
    });
  }

  /**
   * ゲスト退出通知送信＋タイトル画面復帰
   * ポーズ画面・リザルト画面からタイトルへ戻る際、ゲスト接続中であればホストへ退出イベントを通知してからタイトル画面へ遷移する。
   */
  private leaveAndReturnToTitle(): void {
    if (this.guestEventChannel && this.guestEventChannel.readyState === 'open') {
      this.guestEventChannel.send(JSON.stringify({ type: 'guest_left_game' }));
    }
    this.showTitleScreen();
  }

  /**
   * 処理名: ゲームループ開始
   * 処理概要: 固定タイムステップによるシミュレーション更新と描画を行う requestAnimationFrame ループを起動する。
   * 実装理由: フレームレートに依存しない安定した物理・ゲーム進行と滑らかな描画を実現するため。
   */
  private startGameLoop(): void {
    this.cleanupFpsOverlay();
    this.audioDirector.reset();
    this.startApplausePending = true;
    this.fpsOverlay = new FpsGraphOverlay(document.body, { initiallyVisible: false, topPx: 8, rightPx: 8 });
    /**
     * F3 キーで FPS オーバーレイの表示を切り替える
     * @param e キーボードイベント
     */
    this.fpsKeyHandler = (e: KeyboardEvent) => {
      if (e.key === 'F3') {
        e.preventDefault();
        this.fpsOverlay?.toggle();
      }
    };
    window.addEventListener('keydown', this.fpsKeyHandler);
    this.botGoalOverlay = new BotGoalDebugOverlay(document.body);
    this.botGoalOverlayTimer = 0;
    let lastTime = performance.now();
    let acc = 0;
    const fixedDt = 1 / 60;
    let tickCounter = 0;
    let lastSampledInput: PlayerInputState | null = null;

    /**
     * 処理名: フレーム更新
     * 処理概要: 経過時間を蓄積して固定ティックでワールドを更新し、通信同期・描画・HUD更新を実行する。
     * 実装理由: 毎フレームのアニメーションループで入力・物理・ネットワーク・描画を統合処理するため。
     * @param now 現在時刻（ミリ秒）
     * @param isBackground 画面が隠れていて、描画を省くか
     */
    const runFrame = (now: number, isBackground: boolean) => {
      if (!this.world || !this.renderer || !this.scene || !this.cameraCtrl || !this.spriteRenderer) return;

      const rawDtMs = Math.max(0.5, now - lastTime);
      const rawDt = Math.min(0.05, rawDtMs / 1000);
      lastTime = now;
      this.fpsOverlay?.update(rawDtMs);
      this.handleGamepadMenuButton();

      const shouldFreeze = this.shouldFreezeSimulation();
      // リプレイが match_end を流してリザルトへ移ったら、このフレームの残りは処理しない
      if (!shouldFreeze && this.advanceReplay(rawDt)) return;

      if (!shouldFreeze) {
        acc += rawDt;
        while (acc >= fixedDt) {
          tickCounter++;
          lastSampledInput = this.stepSimulationTick(fixedDt, tickCounter);
          acc -= fixedDt;
        }
      }

      if (this.isGuest) {
        if (!shouldFreeze) {
          this.world.elapsedSec += rawDt;
        }
        const interpolated = this.guestInterpolator.sample(performance.now());
        applyInterpolatedSnapshot(this.world, interpolated);
      }

      this.presentFrame(rawDt, lastSampledInput, isBackground);
      this.handleMatchEndIfFinished();
    };
    /**
     * requestAnimationFrame のコールバック
     * @param now 現在時刻（ミリ秒）
     */
    const frame = (now: number) => {
      this.rafId = requestAnimationFrame(frame);
      this.backgroundFrames?.noteFrame();
      runFrame(now, false);
    };
    this.backgroundFrames = new BackgroundFrames((now) => runFrame(now, true));
    this.rafId = requestAnimationFrame(frame);
  }

  /**
   * ゲームパッドの START で、試合中のポーズメニューを開閉する（Esc キーと同じ動作）
   */
  private handleGamepadMenuButton(): void {
    if (this.input.consumeGamepadMenuPress() && this.matchInProgress) this.togglePauseMenu();
  }

  /**
   * 進めたワールドの状態を、音・カメラ・画面へ反映する
   * @param rawDt フレーム経過時間（秒）
   * @param lastSampledInput 直近の入力状態
   * @param isBackground 画面が隠れていて、描画を省くか
   */
  private presentFrame(rawDt: number, lastSampledInput: PlayerInputState | null, isBackground: boolean): void {
    const local = this.resolveFocusPlayer();
    this.updateBotGoalOverlay(local, rawDt);
    if (local) this.updateLocalPlayerPresentation(local, rawDt, lastSampledInput);
    if (isBackground) this.updateWithoutRendering(local, rawDt);
    else this.updateWorldHudAndRender(local, rawDt);
    this.playStartApplauseWhenReady();
  }

  /**
   * 試合開始の拍手を、開始時の広域表示からの寄りが終わったところで 1 回だけ鳴らす（shadow_sfx_and_casual_controls §2.2）
   */
  private playStartApplauseWhenReady(): void {
    if (!this.startApplausePending || this.cameraCtrl?.isSpawnZooming()) return;
    this.startApplausePending = false;
    this.audio.playMatchStartApplause();
  }

  /**
   * 固定タイムステップ1ティック分のシミュレーション更新
   * 入力サンプリング・ゲスト送信またはホスト物理ステップ・定期同期を実行する。
   * startGameLoop内frame関数の認知的複雑度を大幅に削減するために実装。
   * @param fixedDt 固定タイムステップ（秒）
   * @param tickCounter 累計ティックカウンタ
   * @returns サンプリングされたローカル入力状態
   */
  private stepSimulationTick(fixedDt: number, tickCounter: number): PlayerInputState {
    if (!this.paused) {
      this.updateMouseAim();
    }
    const inp: PlayerInputState = this.paused
      ? { seq: 0, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 }
      : this.input.sampleState();
    if (this.isGuest) {
      if (!this.isSpectator && this.guestStateChannel?.readyState === 'open') {
        this.guestStateChannel.send(encodeInputPacket(inp));
      }
      return inp;
    }

    if (!this.world) return inp;
    this.replayRecorder?.setTimeMs((tickCounter * 1000) / 60);
    if (!this.isSpectator) {
      this.world.applyInput(this.localPlayerId, inp);
    }
    this.world.step(fixedDt);

    const lp = this.world.players.get(this.localPlayerId);
    this.audioDirector.processHostAudioEvents(
      this.world,
      this.localPlayerId,
      lp?.x ?? 0,
      lp?.y ?? 0,
      this.cameraCtrl,
      (x, y, z, cls, lx, ly) => this.triggerPostFxShock(x, y, z, cls, lx, ly),
    );
    this.netBridge.broadcastHostCombatEvents();
    this.netBridge.broadcastPeriodicHostSync(tickCounter);
    return inp;
  }

  /**
   * ローカルプレイヤーの音響・カメラ・UI表示状態の更新
   * ラジオ・エンジン音・空間音響・タッチUI・カメラ追従・透視シェーダを一括更新する。
   * frame関数の認知的複雑度を10以下に抑えるために実装。
   * @param local フォーカス対象プレイヤー
   * @param rawDt フレーム経過時間（秒）
   * @param lastSampledInput 直近の入力状態
   */
  private updateLocalPlayerPresentation(
    local: PlayerEntity,
    rawDt: number,
    lastSampledInput: PlayerInputState | null,
  ): void {
    if (!this.world) return;
    const veh = local.vehicleId ? (this.world.vehicles.get(local.vehicleId) ?? null) : null;
    this.audioDirector.updatePlayerAudio(this.world, local, veh, rawDt, lastSampledInput);
    this.touchOverlay.setInVehicle(Boolean(veh), veh?.spec.specialAction === 'cannon');
    this.touchOverlay.setNearEnterableVehicle(
      !veh && local.alive && this.world.vehiclePhysics.hasEnterableVehicleNear(local),
    );
    this.touchOverlay.setGamepadInUse(this.input.isGamepadInUse());
    this.noticeStack.setWasted(!local.alive);
    this.updateTutorialPresentation();
    this.updateCameraAndSeeThrough(local, veh, rawDt, lastSampledInput);
  }

  /**
   * チュートリアル進行 HUD の同期と、操作方式の自動設定・成功エフェクト・効果音の再生を行う
   */
  private updateTutorialPresentation(): void {
    const tutorial = this.world?.tutorial;
    if (!tutorial?.isEnabled() || !this.tutorialHud) return;
    const step = tutorial.getCurrentStep();
    this.input.setTutorialMultiMoveMode(Boolean(step?.detectControlMode));
    this.input.setTutorialMoveOnlyMode(Boolean(step?.lockActionsExceptMove));
    this.input.setTutorialGamepadJumpCapture(Boolean(step?.bindGamepadJump));

    const capturedJump = this.input.consumeCapturedGamepadJumpButton();
    if (capturedJump !== null) {
      const settings = this.storage.loadSettings();
      this.storage.saveSettings({ ...settings, gamepadJumpButton: capturedJump });
      this.noticeStack.pushCenterNotice(`ジャンプボタンを設定しました (Button ${capturedJump + 1})`, 'pickup', 2.5);
    }

    const device = resolveGlyphInputDevice(this.input.getPreset(), detectTouchDevice(), this.input.isGamepadInUse());
    this.tutorialHud.update(tutorial, device, this.hudLayer);
    while (tutorial.recentStepClears.length > 0) {
      const ev = tutorial.recentStepClears.shift();
      if (!ev) break;
      const clearedStep = tutorial.config.steps[ev.stepIndex];
      if (clearedStep?.detectControlMode) {
        this.applyDetectedTutorialControlMode();
      }
      this.tutorialHud.playSuccessEffect(ev);
      this.audio.playMissionComplete();
    }
  }

  /**
   * チュートリアル 1 ステップ目で検出された移動方式を操作設定へ反映・保存する
   */
  private applyDetectedTutorialControlMode(): void {
    const source = this.input.getLastTutorialMoveSource();
    if (source === 'type1' || source === 'casual') {
      this.input.setPreset(source);
      if (this.world) this.world.controlPreset = source;
      const settings = this.storage.loadSettings();
      this.storage.saveSettings({ ...settings, controlPreset: source });
      const label = source === 'type1' ? '矢印タンク' : 'カジュアル';
      this.noticeStack.pushCenterNotice(`操作設定を「${label}」に設定しました`, 'pickup', 3.0);
    } else if (source === 'gamepad') {
      this.noticeStack.pushCenterNotice('コントローラ操作を検出しました', 'pickup', 3.0);
    }
  }

  /**
   * チュートリアルモード（専用マップ・Bot 0・警察無効）を開始する
   */
  private async startTutorialMatch(): Promise<void> {
    this.clearOverlay();
    await this.startMatchAsHost(
      {
        mode: 'points',
        mapId: 'tutorial',
        targetValue: 0,
        timeLimitSec: 0,
        copsEnabled: false,
        maxWantedLevel: 0,
      },
      0,
      false,
      false,
    );
  }

  /**
   * チュートリアル完了後に次のステージ（指定マップのソロ＋Bot戦）へ移動する
   * @param nextMapId 遷移先マップ ID
   */
  private async startTutorialNextStage(nextMapId: string): Promise<void> {
    this.stopGameLoop();
    await this.startMatchAsHost(
      {
        mode: 'points',
        mapId: (nextMapId || 'shibuya') as MapId,
        targetValue: 5000,
        timeLimitSec: 300,
        copsEnabled: true,
        maxWantedLevel: 3,
      },
      3,
      false,
      false,
    );
  }

  /**
   * ゲスト開始時にマップをロードする（404時はホスト配布を試み、試合中待機指示なら false を返す）
   * @param mapId マップ ID
   * @param onProgress 進捗表示コールバック
   * @returns ロード完了なら true、ロビー待機となった場合は false
   */
  private async loadGuestMapOrWaitInLobby(
    mapId: string,
    onProgress?: (text: string, percent?: number) => void,
  ): Promise<boolean> {
    try {
      await loadMapCatalog({ refresh: true });
      await loadV3MapProject(mapId, {
        expectedHash: getCatalogMapHash(mapId),
        /**
         * 404 時にホストへマップ配布を要求する
         * @param id マップ ID
         * @returns tar.gz バイト列
         */
        onNotFound: (id) => {
          onProgress?.('ホストからマップデータを受信しています...', 25);
          return this.netBridge.requestMapFromHost(id);
        },
        /**
         * マップロード進捗をロード画面へ反映する
         * @param text 状況テキスト
         * @param pct 進捗率 (0-100)
         * @returns 更新結果
         */
        onProgress: (text, pct) => onProgress?.(text, pct !== undefined ? Math.round(pct * 0.6) : undefined),
      });
      return true;
    } catch (err) {
      if (err instanceof MapWaitLobbyError) {
        if (this.guestEventChannel?.readyState === 'open') {
          this.guestEventChannel.send(JSON.stringify({ type: 'guest_left_game' }));
        }
        this.showGuestJoinScreen(this.activeRoomId ?? '', true);
        this.lobbyPanel?.addSystemMessage(
          'ホストは現在試合中です。カスタムマップの配布は試合開始前のみ可能なため、終了までロビーで待機してください。',
        );
        return false;
      }
      throw err;
    }
  }

  /**
   * 処理名: 試合シードの配信
   * 処理概要: 現在の試合シードを match_seed パケットでゲストへ送る（match_start より先に送る）。
   * 実装理由: ゲストのワールドをホストと同じシードで生成させ、乱数で決まる要素を揃えるため。
   * @param channel ゲストのイベントチャネル
   */
  private sendMatchSeed(channel: EventMessageSender): void {
    if (this.matchSeed !== null) channel.send(JSON.stringify(buildMatchSeedMessage(this.matchSeed)));
  }

  /**
   * 試合終了判定とリザルト遷移
   * ルール上の終了条件を満たした場合にホストから終了通知を送信しリザルト画面へ遷移する。
   * frame関数の認知的複雑度を10以下に抑えるために実装。
   */
  private handleMatchEndIfFinished(): void {
    if (!this.world?.rules.isFinished()) return;
    if (!this.isGuest && !this.matchEndedSent) {
      this.matchEndedSent = true;
      this.netBridge.sendToOpenGuests({ type: 'match_end', payload: buildMatchEndPayload(this.world) });
    }
    this.showResultScreen();
  }

  /**
   * 処理名: リザルト画面表示
   */
  private showResultScreen(): void {
    const world = this.world;
    this.matchInProgress = false;
    this.stopGameLoop();
    if (!world) return;
    const replay = this.finishReplayRecording();
    renderResultScreen({
      isReplay: this.isReplay,
      replayDownload: replay ? () => this.downloadPendingReplay() : null,
      world,
      localPlayerId: this.localPlayerId,
      storage: this.storage,
      isGuest: this.isGuest,
      isMultiplayerHost: this.isMultiplayerHost,
      hostSessions: this.hostSessions,
      lastMatchConfig: this.lastMatchConfig,
      activeMatchConfig: this.activeMatchConfig,
      lastBotCount: this.lastBotCount,
      lastHostSpectator: this.lastHostSpectator,
      /**
       * オーバーレイを生成する。
       * @param html 表示HTML
       * @returns オーバーレイ要素
       */
      createOverlay: (html) => this.createOverlay(html),
      /**
       * リザルト画面の自動遷移タイマーを解除する。
       */
      clearResultAutoTimer: () => {
        this.clearResultAutoTimer();
      },
      /**
       * 自動遷移タイマーIDを保存する。
       * @param id タイマーID
       */
      setResultAutoTimerId: (id) => {
        this.resultAutoTimerId = id;
      },
      /**
       * ゲストをロビー画面へ戻す。
       */
      returnGuestToLobbyScreen: () => {
        this.netBridge.returnGuestToLobbyScreen();
      },
      /**
       * 試合を離脱してタイトル画面へ戻る。
       */
      leaveAndReturnToTitle: () => {
        this.leaveAndReturnToTitle();
      },
      /**
       * ロビー画面を表示する。
       * @param isHost ホストかどうか
       */
      showLobbyScreen: (isHost) => {
        this.showLobbyScreen(isHost);
      },
      /**
       * ホストとして試合を開始する。
       * @param cfg マッチ設定
       * @param botCount Bot数
       * @param hostSpectator 観戦モードか否か
       */
      startMatchAsHost: (cfg, botCount, hostSpectator) => {
        this.startMatchAsHost(cfg, botCount, hostSpectator, this.lastRecordReplay);
      },
      /**
       * タイトル画面へ戻る。
       */
      showTitleScreen: () => {
        this.showTitleScreen();
      },
    });
    if (replay) this.holdReplayOnCurrentOverlay(replay.bytes, replay.fileName);
  }

  /**
   * 処理名: リプレイファイルからの再生開始
   * 処理概要: 選んだファイルを読み込んで検証し、再生を始める。読み込めなければ案内して何もしない。
   * @param file リプレイファイル
   */
  private async startReplayFromFile(file: File): Promise<void> {
    let data: ReplayData;
    try {
      data = decodeReplayFile(new Uint8Array(await file.arrayBuffer()));
    } catch {
      alert('リプレイファイルを読み込めませんでした');
      return;
    }
    this.startReplay(data);
  }

  /**
   * 処理名: リプレイ再生開始（replay_and_free_camera_spec §3.2）
   * 処理概要: リプレイの擬似チャネルを観戦ゲストの受信処理へ渡し、冒頭（シード → match_start）を流してゲストと同じ試合開始を行う。
   * 実装理由: WebRTC を使わず、観戦ゲストと同じ処理で記録した試合を再現するため。
   * @param data リプレイデータ
   */
  private startReplay(data: ReplayData): void {
    this.stopGameLoop();
    this.isMultiplayerHost = false;
    this.hostSessions = [];
    this.isGuest = true;
    this.isReplay = true;
    const player = new ReplayPlayer(data);
    this.replayPlayer = player;
    this.guestEventChannel = player.eventChannel;
    this.guestStateChannel = player.stateChannel;
    this.netBridge.setupGuestReceivers();
    player.startHeader();
  }

  /**
   * 処理名: リプレイ再生の終了
   * 処理概要: 再生と擬似チャネルを捨て、通常の状態へ戻す。
   */
  private endReplay(): void {
    if (!this.isReplay) return;
    this.isReplay = false;
    this.replayPlayer = null;
    this.guestEventChannel = null;
    this.guestStateChannel = null;
  }

  /**
   * 処理名: ゲームループ停止
   * 処理概要: アニメーションフレームをキャンセルし、音声ループ・HUD・タッチオーバーレイを解放する。
   * 実装理由: 画面遷移や試合終了時にリソースリークや残留UIを防ぐため。
   */
  private stopGameLoop(): void {
    // 予約済みフレームの取り消しは cleanupFpsOverlay が行う
    this.cleanupFpsOverlay();
    if (this.renderer && typeof this.renderer.dispose === 'function') {
      this.disposeThreeScene();
    }
    this.freeCamera.reset();
    this.audio.stopAllGameLoops();
    this.input.setTutorialMultiMoveMode(false);
    this.input.setTutorialMoveOnlyMode(false);
    this.input.setTutorialGamepadJumpCapture(false);
    this.tutorialHud?.dispose(this.hudLayer);
    this.tutorialHud = null;
    this.hudLayer?.remove();
    this.hudLayer = null;
    this.minimap = null;
    this.touchOverlay.reset();
    this.touchOverlay.root.remove();
    this.updateFullscreenButtons();
  }

  /**
   * ゲームアプリ全体のグローバルイベント・ループ・描画リソースを解放する
   */
  dispose(): void {
    for (const cleanup of this.globalEventCleanups) {
      cleanup();
    }
    this.globalEventCleanups.length = 0;
    this.cleanupFpsOverlay();
    if (this.renderer && typeof this.renderer.dispose === 'function') {
      this.disposeThreeScene();
    }
  }

  /**
   * フレームの予約・FPS オーバーレイ・F3 キーリスナを解放する
   */
  private cleanupFpsOverlay(): void {
    this.backgroundFrames?.dispose();
    this.backgroundFrames = null;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.fpsKeyHandler) {
      window.removeEventListener('keydown', this.fpsKeyHandler);
      this.fpsKeyHandler = null;
    }
    if (this.fpsOverlay) {
      this.fpsOverlay.dispose();
      this.fpsOverlay = null;
    }
    this.botGoalOverlay?.dispose();
    this.botGoalOverlay = null;
  }

  /**
   * 処理名: 試合参加者ペイロード構築
   * 処理概要: ワールド内の全プレイヤー情報をゲスト同期用の配列形式へ変換する。
   * 実装理由: ゲスト側でホスト・Bot・他ゲストの名前やカラーを正しく初期化するため。
   * @returns 参加プレイヤー情報の配列
   */
  private buildMatchPlayersPayload(): MatchPlayerInfo[] {
    if (!this.world) return [];
    return Array.from(this.world.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      isBot: p.isBot,
      colorIndex: p.colorIndex,
    }));
  }
}
