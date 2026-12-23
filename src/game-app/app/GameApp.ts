/** イベントチャネルの送信口（文字列メッセージを送れるもの） */
interface EventMessageSender {
  send(data: string): void;
}

/** v3 マップの See-Through 遮蔽判定（レイキャスト）の間隔 [秒] */
const V3_OCCLUSION_CHECK_INTERVAL_SEC = 0.1;

import * as THREE from 'three';
import { cloudShadeFactor } from '../../domain/placement/cloudShadow';
import type { ShadowField } from '../../domain/placement/projectedShadow';
import { createStreetGroundFn } from '../../domain/placement/streetFront';
import type { UnderDeckField } from '../../domain/road/viaductShade';
import { isBirdActive } from '../../domain/vfx/birdSchedule';
import type { CrowPerchFn, CrowRoost } from '../../domain/vfx/crows';
import {
  advanceDayClock,
  DEFAULT_START_TIME,
  normalizeStartTime,
  type StartTimeSetting,
  startClockHours,
} from '../../domain/vfx/dayCycle';
import { DEFAULT_NIGHT_TUNING, type NightTuning } from '../../domain/vfx/nightTuning';
import { getV4MapOpfsScope, loadV3MapProject, TileType } from '../../map/MapData';
import { getCatalogMapHash, loadMapCatalog } from '../../map/MapSpecs';
import { hasOpfsMap } from '../../map/opfsMapStorage';
import { setV3AviationLightLook } from '../../map/RooftopLayer';
import {
  applySeeThroughToGroup,
  computeCutoutRadiusPx,
  computePlayerScreenState,
  createSeeThroughUniforms,
  detectCameraOcclusion,
  type SeeThroughState,
  type SeeThroughUniforms,
  updateSeeThroughUniforms,
} from '../../map/SeeThroughShader';
import { setShadowSun } from '../../map/SunShadow';
import type { TrafficSignalLights } from '../../map/TrafficSignalMesh';
import { getCachedV3MapProject } from '../../map/V3RuntimeBridge';
import { populateV3SceneGroup, updateV3SceneCulling } from '../../map/V3SceneBuilder';
import { V4ChunkSceneStreamer } from '../../map/v4ChunkStreamer';
import { applyWorldLightToGroup, getWorldLightUniforms, updateWorldLightUniforms } from '../../map/WorldLightShader';
import { configureGameToneMapping, setupDaylightScene } from '../../shared/DaylightScene';
import {
  applyDayLookSunLight,
  applyDayLookToScene,
  applyDayLookToShared,
  computeDayLook,
  createDayLook,
  dayLookNightTone,
} from '../../shared/DayLook';
import {
  type GraphicsFeatures,
  parseGfxOverrides,
  resolveGraphicsFeatures,
  toPostFxOptions,
  toSceneFeatureOptions,
  toSpriteRendererOptions,
  toWorldLightOptions,
} from '../../shared/GraphicsFeatures';
import {
  applyHeightHaze,
  getTimeOfDayPalette,
  type TimeOfDay,
  type TimeOfDayPalette,
} from '../../shared/LightingShadowSystem';
import { createPostFxPipeline, type PostFxPipeline } from '../../shared/PostFxPipeline';
import { AudioEngine } from '../engine/audio/AudioEngine';
import { CameraController, computeShockStrength } from '../engine/camera/CameraController';
import { FreeCameraOverride } from '../engine/camera/FreeCameraOverride';
import { SearchlightRenderer } from '../engine/lighting/SearchlightRenderer';
import { VehicleLightPoolRenderer } from '../engine/lighting/VehicleLightPoolRenderer';
import { SpriteStackRenderer } from '../engine/sprite/SpriteStackRenderer';
import { DestinationMarkerVfx } from '../engine/vfx/DestinationMarkerVfx';
import { ChunkRenderer } from '../engine/world/ChunkRenderer';
import { CrowFlockRenderer } from '../engine/world/CrowFlockRenderer';
import { KnockablePropRenderer } from '../engine/world/KnockablePropRenderer';
import { PigeonFlockRenderer } from '../engine/world/PigeonFlockRenderer';
import type { ExplosionClass } from '../game/constants';
import { KnockablePropSystem } from '../game/KnockablePropSystem';
import type { MatchConfig } from '../game/rules/GameRules';
import { MISSION_MARKER_SIZE_METERS, type VehicleMissionState } from '../game/systems/VehicleMissionSystem';
import type { VehicleActor } from '../game/WorldState';
import { WorldState } from '../game/WorldState';
import type { PlayerEntity } from '../game/WorldTypes';
import {
  type ControlPreset,
  InputAction,
  InputManager,
  isTextInputElement,
  normalizeControlPreset,
  type PlayerInputState,
} from '../input/InputManager';
import { computeMouseAimAngle, computePointerNdc } from '../input/mouseAim';
import { normalizeTouchControlMode, resolveEffectiveControlPreset, TouchOverlay } from '../input/TouchOverlay';
import {
  decodeInputPacket,
  decodeRadarPositionsPacket,
  decodeSnapshotPacket,
  encodeInputPacket,
} from '../net/BinaryProtocol';
import { type LobbyMatchSettings, nextSpectateTargetId } from '../net/LobbyState';
import {
  applyInterpolatedSnapshot,
  applyRadarPositions,
  buildMatchEndPayload,
  type MatchPlayerInfo,
  SnapshotInterpolator,
} from '../net/PeerSync';
import { buildReplayFileName, decodeReplayFile, encodeReplayFile } from '../net/ReplayFile';
import { REPLAY_SEEK_STEP_MS, ReplayPlayer, type ReplaySeekState } from '../net/ReplayPlayer';
import { buildReplayHeaderEvents, type ReplayData, ReplayRecorder } from '../net/ReplayRecorder';
import {
  type ActiveRoomHandle,
  bindRoomHashListener,
  extractRoomIdFromHash,
  type PeerMessageChannel,
} from '../net/RoomSignaling';
import { buildMatchSeedMessage } from '../net/SeedSync';
import { BotGoalDebugOverlay, formatBotGoalDebugLines } from '../ui/BotGoalDebugOverlay';
import { FloatingScorePool } from '../ui/FloatingScorePool';
import { FpsGraphOverlay } from '../ui/FpsMonitor';
import {
  formatFullscreenButtonLabel,
  isFullscreenActive,
  shouldShowFullscreenControl,
  shouldShowGlobalFullscreenButton,
  toggleDocumentFullscreen,
} from '../ui/fullscreen';
import type { LobbyRoomPanel } from '../ui/LobbyRoomPanel';
import { MatchTimerHud } from '../ui/MatchTimerHud';
import { NotificationStack } from '../ui/NotificationStack';
import { computeLogicalViewportSize, detectTouchDevice, shouldRotatePortraitViewport } from '../ui/orientation';
import { computeNameTags, computeOrbitArrowPositions, computeRadarIndicators } from '../ui/RadarIndicator';
import { ScoreHudManager } from '../ui/ScoreHudController';
import { PlayerPointerOverlay } from '../ui/ScreenPointer';
import { WorldHudRenderer } from '../ui/WorldHudRenderer';
import { resolveChunkStreamRadii } from './chunkStreamRadii';
import { createCrowActorSource } from './CrowActorSource';
import { buildSeedReproUrl, formatSeedNotice, resolveMatchSeed } from './DebugSeed';
import { canShowBotGoalDebug, canUseFreeCamera, HIDDEN_MODE_PARAM, isHiddenModeEnabled } from './HiddenMode';
import { MatchAudioDirector } from './MatchAudioDirector';
import { MatchHudUpdater } from './MatchHudUpdater';
import { MapWaitLobbyError, MatchNetBridge } from './MatchNetBridge';
import {
  type HostSessionEntry,
  type LobbyScreenContext,
  readHostLobbySettings,
  renderGuestJoinScreen,
  renderLobbyScreen,
} from './screens/LobbyScreens';
import {
  buildKeyControlsHelpHtml,
  renderCreditsScreen,
  renderResultScreen,
  renderSettingsScreen,
} from './screens/SettingsAndResultScreens';
import { MOBILE_BASE_ZOOM, StorageService } from './StorageService';

const QUALITY_MAX_DPR: Record<string, number> = {
  low: 1.0,
  medium: 1.5,
  high: 2.0,
};

const QUALITY_MAX_DECALS: Record<string, number> = {
  low: 256,
  medium: 1024,
  high: 2048,
};

const HUD_HOTBAR_SELECTOR = '#hud-hotbar';
/** 参照モードの Bot 目標表示（F4）の更新間隔 [秒]（replay_and_free_camera_spec §5.1） */
const BOT_GOAL_OVERLAY_INTERVAL_SEC = 0.2;

/**
 * アプリケーション全体の画面遷移・ゲームループ・P2P同期を統合管理
 */
export class GameApp {
  private storage = new StorageService();
  private input = new InputManager();
  private audio = new AudioEngine();
  private readonly audioDirector = new MatchAudioDirector(this.audio);
  private readonly hudUpdater = new MatchHudUpdater();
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
  private touchOverlay = new TouchOverlay(this.input);

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  /** ポストエフェクト（無効・非対応なら null で、シーンを直接画面へ描く。visual_update_daytime_tokyo_spec §6） */
  private postFx: PostFxPipeline | null = null;
  /** 雲の流れ・葉の揺れの時刻 [秒]（各端末ローカル。visual_update_daytime_tokyo_spec §7） */
  private worldLightTime = 0;
  /** 現在の時間帯の雲の影・照り返しの強さ（昼 1、夕方・夜 0。時間帯の補間では途中の値） */
  private cloudStrength = 1;
  /** ゲーム内の時計 [時]（null = 開始時間「なし」で昼固定。visual_update_daytime_tokyo_spec §10.1） */
  private dayClockHours: number | null = null;
  /** 試合の開始時間（試合の設定。ゲストはホストから受け取る。§10.1） */
  private matchStartTime: StartTimeSetting = DEFAULT_START_TIME;
  /** 今の時刻の見た目（パレット・強さ・太陽。使い回す。§10.1・§10.6） */
  private readonly dayLook = createDayLook();
  /** 時間帯ごとに切り替えるもの（ヘッドライト・旧タイル描画の窓）の今の時間帯 */
  private dominantTod: TimeOfDay = 'noon';
  /**
   * 車両・人物の雲の影の明るさ係数（毎フレーム呼ばれるため、生成済みの関数を使い回す）
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 係数
   */
  private readonly actorCloudShade = (x: number, y: number): number =>
    cloudShadeFactor(x, y, this.worldLightTime, this.cloudStrength);
  private hemiLight: THREE.HemisphereLight | null = null;
  /** 描画機能の有効・無効（品質プリセットと ?gfx= から解決。visual_update_daytime_tokyo_spec §2.3） */
  private graphicsFeatures: GraphicsFeatures = resolveGraphicsFeatures('medium');
  /** 現在の時間帯パレット（毎フレームの高さのかすみの計算に使う） */
  private currentPalette: TimeOfDayPalette = getTimeOfDayPalette('noon');
  private sunLight: THREE.DirectionalLight | null = null;
  private cameraCtrl: CameraController | null = null;
  private chunkRenderer: ChunkRenderer | null = null;
  private v3WorldGroup: THREE.Group | null = null;
  /** v3 ワールド（建物・高架・歩道・モデル）の See-Through ユニフォーム */
  private v3SeeThrough: SeeThroughUniforms | null = null;
  /** v3 遮蔽判定（レイキャスト）の間引き用経過時間と直近の判定結果 */
  private v3OcclusionTimer = 0;
  private v3Occluded = false;
  private spriteRenderer: SpriteStackRenderer | null = null;
  /** カラスの群れ（visual_update_daytime_tokyo_spec §9.1。無効なら null） */
  private crowRenderer: CrowFlockRenderer | null = null;
  private pigeonRenderer: PigeonFlockRenderer | null = null;
  /** 日本の信号機の灯（シーンのワールドグループが持つ。Phase 7 フィードバック） */
  private signalLights: TrafficSignalLights | null = null;
  /** 車両で吹き飛ばせる配置物の描画（Phase 7 フィードバック） */
  knockableRenderer: KnockablePropRenderer | null = null;
  /** ヘッドライト・テールランプの路面照射（visual_update_daytime_tokyo_spec §10.4。無効なら null） */
  vehicleLightPools: VehicleLightPoolRenderer | null = null;
  /** 警察ヘリのサーチライト（§10.5。無効なら null） */
  searchlight: SearchlightRenderer | null = null;
  /** 灯りの強さ（時間帯の補間から。昼 0。§10.2〜§10.5） */
  private nightStrength = 0;
  /** 吹き飛ばせる配置物の当たりと動き（見た目だけなのでワールドに入れず、各クライアントで計算する） */
  private knockables: KnockablePropSystem | null = null;
  /**
   * 誰からも見えていないか（飛んだ配置物を元へ戻す判定。毎フレーム関数を作らないため持っておく）
   * @param x X
   * @param y Y
   * @returns 見えていなければ true
   */
  private readonly knockableHidden = (x: number, y: number): boolean =>
    this.world?.isOutsideAllPlayersVisibility(x, y) ?? true;
  private readonly crowActors = createCrowActorSource(() => this.world);
  private worldHudRenderer: WorldHudRenderer | null = null;
  private destinationMarkerVfx: DestinationMarkerVfx | null = null;
  private lastShownMissionId: string | null = null;

  private scoreHud = new ScoreHudManager();
  private timerHud = new MatchTimerHud();
  private noticeStack = new NotificationStack();
  private floatingPool = new FloatingScorePool();

  private world: WorldState | null = null;
  private localPlayerId = 'p1';
  private rafId: number | null = null;
  private globalEventCleanups: Array<() => void> = [];
  private fpsOverlay: FpsGraphOverlay | null = null;
  private fpsKeyHandler: ((e: KeyboardEvent) => void) | null = null;
  /** 参照モードの Bot 目標表示（隠しモード F4。replay_and_free_camera_spec §5） */
  private botGoalOverlay: BotGoalDebugOverlay | null = null;
  /** Bot 目標表示の次回更新までの秒数 */
  private botGoalOverlayTimer = 0;
  private paused = false;
  private v3SceneReadyPromise: Promise<void> = Promise.resolve();
  private v4ChunkStreamer: V4ChunkSceneStreamer | null = null;
  private touchAimPointerId: number | null = null;

  // WebRTC ホスト/ゲスト状態 (Trystero ルームシグナリング)
  private activeRoom: ActiveRoomHandle | null = null;
  private hostSessions: HostSessionEntry[] = [];
  private guestStateChannel: PeerMessageChannel<ArrayBuffer> | null = null;
  private guestEventChannel: PeerMessageChannel<string> | null = null;
  private guestInterpolator = new SnapshotInterpolator(80);
  private isGuest = false;
  private isMultiplayerHost = false;
  private activeRoomId: string | null = null;
  private activeInviteUrl: string | null = null;
  private activeQrDataUrl: string | null = null;
  private isSpectator = false;
  private spectateTargetId: string | null = null;
  private matchInProgress = false;
  private allowMidGameJoin = false;
  private activeMatchConfig: MatchConfig | null = null;
  private lastMatchConfig: MatchConfig | null = null;
  private lastBotCount = 0;
  private lastHostSpectator = false;
  private resultAutoTimerId: number | null = null;
  private matchEndedSent = false;
  /** 現在の試合のシード（デバッグ: F8 / gameDebug.seed() で取得、?seed= で再現） */
  private matchSeed: number | null = null;
  /** ホストから配信された試合シード（ゲストのみ。match_start より先に届く） */
  private hostDistributedSeed: number | null = null;
  /** 隠しモード（?hidden=1。replay_and_free_camera_spec §1） */
  private readonly hiddenMode = isHiddenModeEnabled(window.location.search);
  private readonly mobileBaseZoomEnabled =
    detectTouchDevice() && new URLSearchParams(window.location.search).get(HIDDEN_MODE_PARAM) === '1';
  /** 記録中のリプレイ（隠しモードで記録 ON のホストの試合中のみ。§2.2） */
  private replayRecorder: ReplayRecorder | null = null;
  /** 直前の試合の記録設定（もう一度遊ぶで引き継ぐ） */
  private lastRecordReplay = false;
  /** リザルト画面で保存できるリプレイ（その画面を離れると破棄。§2.3） */
  private pendingReplay: { bytes: Uint8Array; fileName: string } | null = null;
  /** pendingReplay を表示しているオーバーレイ */
  private pendingReplayOverlay: HTMLDivElement | null = null;
  /** リプレイ再生（再生中のみ。§3.2） */
  private replayPlayer: ReplayPlayer | null = null;
  /** リプレイ再生中か */
  private isReplay = false;
  /** 参照モードのフリーカメラ（§4） */
  private readonly freeCamera = new FreeCameraOverride();
  /** カーソル位置（描画キャンバスの正規化デバイス座標。未取得なら null） */
  private mouseNdc: { x: number; y: number } | null = null;

  private hudLayer: HTMLDivElement | null = null;
  private overlayLayer: HTMLDivElement | null = null;
  private globalFullscreenBtn: HTMLButtonElement | null = null;
  private isPortraitRotated = false;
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
  constructor(private container: HTMLElement) {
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
    return new WorldState(config, { seed });
  }

  /**
   * 処理名: タッチ操作レイアウト適用
   * 処理概要: タッチオーバーレイの設計書配置を再解決し、解決済みのインベントリ配置をホットバーへ適用する。
   * 実装理由: 画面サイズ・回転・操作方式の変更時に、設計書のアンカー起点規約どおりの位置へ追従させるため。
   */
  private applyTouchLayout(): void {
    this.touchOverlay.relayout();
    this.hudUpdater.applyHotbarPlacement(this.hudLayer, this.touchOverlay.getInventoryPlacement());
  }

  /**
   * 処理名: 縦画面90度回転状態更新
   * 処理概要: スマホ縦画面時にルートコンテナへ90度回転クラスを付与し、タッチ入力座標系を同期する。
   * 実装理由: 横表示強制メッセージを表示せず、描画全体を90度回転させた状態でプレイ可能にするため。
   */
  private updateViewportRotation(): void {
    this.isPortraitRotated = shouldRotatePortraitViewport(detectTouchDevice(), window.innerWidth, window.innerHeight);
    this.container.classList.toggle('is-portrait-rotated', this.isPortraitRotated);
    this.touchOverlay.setRotated(this.isPortraitRotated);
  }

  /**
   * 処理名: 論理ビューポートサイズ取得
   * 処理概要: 90度回転表示の有無に応じた描画領域の幅と高さを返す。
   * 実装理由: レンダラーとカメラの初期化・リサイズ処理を共通化するため。
   * @returns 論理ビューポートの幅と高さ
   */
  private getLogicalViewportSize(): { width: number; height: number } {
    return computeLogicalViewportSize(window.innerWidth, window.innerHeight, this.isPortraitRotated);
  }

  /**
   * 処理名: レンダラー・カメラリサイズ
   * 処理概要: 論理ビューポートサイズに合わせて Three.js レンダラーとカメラのアスペクト比を更新する。
   * 実装理由: 画面リサイズや端末回転時に描画崩れを防ぐため。
   */
  private resizeRendererAndCamera(): void {
    if (this.renderer && this.cameraCtrl) {
      const { width, height } = this.getLogicalViewportSize();
      this.renderer.setSize(width, height);
      this.postFx?.setSize();
      this.cameraCtrl.resize(width, height);
    }
  }

  /**
   * 処理名: 横向きロック要求
   * 処理概要: ブラウザが Screen Orientation API をサポートしている場合に横画面ロックを試行する。
   * 実装理由: Android Chrome 等の対応モバイルブラウザで自動的に横表示へ固定するため。
   */
  private tryLockLandscapeOrientation(): void {
    try {
      const ori = screen.orientation as { lock?: (orientation: string) => Promise<void> } | undefined;
      if (ori && typeof ori.lock === 'function') {
        void ori.lock('landscape').catch(() => {
          // 非対応ブラウザ・非フルスクリーン時はサイレントに無視し、オーバーレイ表示でフォールバック
        });
      }
    } catch {
      // ignore
    }
  }

  /**
   * 処理名: 実効操作プリセット解決
   * 処理概要: 保存値の操作方式（PC）を正規化し、タッチ端末で案E/案Fを選択中ならカジュアルへ置き換える。
   * 実装理由: 案E/案Fの基礎動作をカジュアルと同じにしつつ、保存済みの操作方式（PC）は書き換えないため。
   * @param controlPreset 保存値の操作方式（PC、不明値を含む）
   * @param touchControlMode 保存値のスマホ操作方式（不明値を含む）
   * @returns 入力・ワールドへ適用する操作プリセット
   */
  private resolveControlPreset(controlPreset: unknown, touchControlMode: unknown): ControlPreset {
    const isTouch = detectTouchDevice();
    return resolveEffectiveControlPreset(
      normalizeControlPreset(controlPreset, isTouch),
      normalizeTouchControlMode(touchControlMode),
      isTouch,
    );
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
    });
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
   * 処理名: 常設フルスクリーンボタン生成
   * 処理概要: タイトル・ロビー・ポーズ・リザルト画面でも操作可能な全画面切替ボタンをコンテナ直下に配置する。
   * 実装理由: ゲーム画面以外の画面でもスマホ表示時に全画面化および解除を常時行えるようにするため。
   */
  private mountGlobalFullscreenButton(): void {
    if (!shouldShowFullscreenControl(detectTouchDevice())) return;
    const btn = document.createElement('button');
    btn.id = 'app-fullscreen-btn';
    btn.type = 'button';
    btn.className = 'hud-pause-btn app-fullscreen-btn';
    btn.dataset.fullscreenToggle = '1';
    btn.textContent = formatFullscreenButtonLabel(isFullscreenActive());
    btn.addEventListener('click', () => {
      this.onFullscreenToggleClick();
    });
    this.container.appendChild(btn);
    this.globalFullscreenBtn = btn;
    this.updateFullscreenButtons();
  }

  /**
   * 処理名: フルスクリーン切替クリックハンドラ
   * 処理概要: 全画面状態のトグルを実行し、完了後にボタン表記・回転状態・レンダラーサイズを同期する。
   * 実装理由: ネイティブ fullscreenchange イベントが発火しない疑似フルスクリーン時にも即座にUIと描画領域を追従させるため。
   */
  private onFullscreenToggleClick(): void {
    void toggleDocumentFullscreen().then(() => {
      this.handleFullscreenChange();
    });
  }

  /**
   * 処理名: フルスクリーン状態変化ハンドラ
   * 処理概要: 全画面切替ボタンの表示更新・画面リサイズ・横画面ロック試行を行う。
   * 実装理由: スマホで全画面表示へ移行/解除した際にキャンバス解像度と表示文言を即時追従させるため。
   */
  private handleFullscreenChange(): void {
    this.updateFullscreenButtons();
    this.updateViewportRotation();
    this.resizeRendererAndCamera();
    if (isFullscreenActive()) {
      this.tryLockLandscapeOrientation();
    }
  }

  /**
   * 処理名: フルスクリーン切替ボタン文言・可視性更新
   * 処理概要: 現在のフルスクリーン状態と画面構成に応じて全画面トグルボタンのラベルと表示状態を更新する。
   * 実装理由: ゲーム画面内外を問わずユーザーが常に全画面切替・解除を実行できるようにするため。
   */
  private updateFullscreenButtons(): void {
    const active = isFullscreenActive();
    const label = formatFullscreenButtonLabel(active);
    this.container.querySelectorAll<HTMLButtonElement>('[data-fullscreen-toggle]').forEach((btn) => {
      btn.textContent = label;
    });
    if (this.globalFullscreenBtn) {
      const showGlobal = shouldShowGlobalFullscreenButton(
        shouldShowFullscreenControl(detectTouchDevice()),
        Boolean(this.hudLayer),
        Boolean(this.overlayLayer),
      );
      this.globalFullscreenBtn.style.display = showGlobal ? 'inline-flex' : 'none';
    }
  }

  /**
   * 処理名: マウス入力の登録（カジュアル操作）
   * 処理概要: 描画キャンバス上のカーソル位置・左右クリック・ホイールを InputManager へ渡し、右クリックのメニューを抑止する。
   * 実装理由: カジュアル操作の左クリック攻撃・右クリック特殊・ホイール武器切替・マウス照準のため（shadow_sfx_and_casual_controls_spec §3.2）。
   * @param canvas 描画キャンバス
   */
  /**
   * 処理名: ポインタNDC座標更新
   * 処理概要: クライアント座標を描画キャンバスの矩形基準の正規化デバイス座標 (-1〜1) へ変換して保持する。
   * 実装理由: マウス照準とスマホタッチ照準で共通の座標変換ロジックを使用するため。
   * @param clientX ポインタのクライアント X 座標
   * @param clientY ポインタのクライアント Y 座標
   * @param canvas 描画キャンバス要素
   */
  private updatePointerNdc(clientX: number, clientY: number, canvas: HTMLCanvasElement): void {
    const ndc = computePointerNdc(clientX, clientY, canvas.getBoundingClientRect(), this.isPortraitRotated);
    if (ndc) {
      this.mouseNdc = ndc;
    }
  }

  /**
   * 処理名: マウス・タッチ入力の登録（カジュアル操作）
   * 処理概要: 描画キャンバス上のカーソル・タッチ位置・左右クリック・ホイールを InputManager へ渡し、右クリックのメニューを抑止する。
   * 実装理由: カジュアル操作の左クリック/タッチ方向攻撃・右クリック特殊・ホイール武器切替・照準のため（shadow_sfx_and_casual_controls_spec §3.2）。
   * @param canvas 描画キャンバス
   */
  private bindMouseInput(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('pointermove', (e) => {
      this.freeCamera.pointerMove(e.clientX, e.clientY);
      this.updatePointerNdc(e.clientX, e.clientY, canvas);
      if (e.pointerId === this.touchAimPointerId && this.input.getPreset() === 'casual') {
        this.updateMouseAim();
      }
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (this.freeCamera.isActive()) {
        this.freeCamera.pointerDown(e.button, e.clientX, e.clientY);
        return;
      }
      if (e.pointerType === 'mouse') {
        this.input.handleMouseButton(e.button, true);
        return;
      }
      if (this.input.getPreset() === 'casual' && this.touchOverlay.allowsCanvasDirectAim()) {
        this.touchAimPointerId = e.pointerId;
        this.updatePointerNdc(e.clientX, e.clientY, canvas);
        this.updateMouseAim();
        this.input.setTouchAction(InputAction.FIRE, true);
      }
    });
    /**
     * 処理名: ポインタ解放処理
     * 処理概要: マウスボタン解放またはタッチ追従終了時に攻撃入力を解除する。
     * 実装理由: 指やマウスボタンを離した後に射撃状態が残留するのを防ぐため。
     * @param e ポインタイベント
     */
    const releaseTouchAim = (e: PointerEvent) => {
      this.freeCamera.pointerUp();
      if (e.pointerType === 'mouse') {
        this.input.handleMouseButton(e.button, false);
        return;
      }
      if (e.pointerId === this.touchAimPointerId) {
        this.touchAimPointerId = null;
        this.input.setTouchAction(InputAction.FIRE, false);
      }
    };
    window.addEventListener('pointerup', releaseTouchAim);
    window.addEventListener('pointercancel', releaseTouchAim);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.freeCamera.isActive()) {
          e.preventDefault();
          this.freeCamera.handleWheel(e.deltaY);
          return;
        }
        if (!this.matchInProgress && !this.isGuest) return;
        e.preventDefault();
        this.input.handleWheel(e.deltaY);
      },
      { passive: false },
    );
  }

  /**
   * 処理名: マウス照準の更新（カジュアル操作）
   * 処理概要: カーソル位置から自機の足元の高さの水平面への交点を求め、照準角として InputManager へ渡す。
   * 実装理由: 徒歩のキャラクターの向きをマウスの方向へ即座に合わせるため。
   */
  private updateMouseAim(): void {
    if (this.input.getPreset() !== 'casual' || !this.mouseNdc || !this.cameraCtrl || !this.world) return;
    const p = this.world.players.get(this.localPlayerId);
    if (!p) return;
    const angle = computeMouseAimAngle(this.cameraCtrl.camera, this.mouseNdc.x, this.mouseNdc.y, p.x, p.y, p.z);
    if (angle !== null) this.input.setMouseAim(angle);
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
   * 処理名: 試合シード表示 (デバッグ)
   * 処理概要: F8 押下で現在の試合シードを中央通知とコンソールに表示し、再現用 URL をクリップボードへコピーする。
   * 実装理由: 不具合が起きた瞬間にシードを控え、?seed= で同じ試合を再現するため。
   */
  private showMatchSeed(): void {
    if (this.matchSeed === null) return;
    const url = buildSeedReproUrl(window.location.href, this.matchSeed);
    this.noticeStack.pushCenterNotice(formatSeedNotice(this.matchSeed), 'pickup', 3);
    console.info(`[debug] match seed=${this.matchSeed} 再現: ${url}`);
    navigator.clipboard?.writeText(url).catch(() => undefined);
  }

  /**
   * 処理名: フリーカメラのキー処理（隠しモード。replay_and_free_camera_spec §4.1）
   * 処理概要: P で参照モード・リプレイ再生中のフリーカメラを切り替え、フリーカメラ中は移動キーを観戦対象の切替より先に消費する。
   * 実装理由: 観戦・リプレイで試合全体を自由な視点から見るため。
   * @param e キーボードイベント
   * @returns キーを消費した場合は true
   */
  private handleFreeCameraKey(e: KeyboardEvent): boolean {
    if (this.handleReplaySeekKey(e)) return true;
    if (!this.world || this.rafId === null || this.paused) return false;
    if (e.code === 'KeyP') {
      if (e.repeat) return false;
      if (!canUseFreeCamera({ hiddenMode: this.hiddenMode, isSpectator: this.isSpectator, isReplay: this.isReplay })) {
        return false;
      }
      this.toggleFreeCamera();
      return true;
    }
    return this.freeCamera.handleKey(e.code, true);
  }

  /**
   * 処理名: フリーカメラの切替
   * 処理概要: 現在のゲームカメラの注視点からフリーカメラを始め、OFF ではゲームの投影へ戻して中央通知で状態を表示する。
   */
  private toggleFreeCamera(): void {
    if (!this.cameraCtrl) return;
    const on = this.freeCamera.toggle(this.cameraCtrl.getCenterX(), this.cameraCtrl.getCenterY());
    if (!on) this.cameraCtrl.restoreProjection();
    this.noticeStack.pushCenterNotice(`FREE CAMERA: ${on ? 'ON' : 'OFF'}`, 'pickup', 1.5);
  }

  /**
   * 処理名: リザルト自動遷移タイマー解除
   * 処理概要: リザルト画面の1分自動再戦カウントダウン用インターバルタイマーを停止する。
   * 実装理由: 画面遷移や手動操作時に不要なタイマー発火やメモリリークを防ぐため。
   */
  private clearResultAutoTimer(): void {
    if (this.resultAutoTimerId !== null) {
      window.clearInterval(this.resultAutoTimerId);
      this.resultAutoTimerId = null;
    }
  }

  /**
   * 処理名: キー操作説明HTML生成
   * 処理概要: マッチ設定画面およびルーム参加画面に表示するPCキー操作ガイドのHTMLを構築する。
   * 実装理由: プレイヤーが試合開始前に基本操作・通常歩行・パンチ・乗降キーを確認できるようにするため。
   * @returns キー操作説明ボックスのHTML文字列
   */
  private buildKeyControlsHelpHtml(): string {
    return buildKeyControlsHelpHtml(this.input.getPreset(), this.touchOverlay.getControlMode());
  }

  /**
   * 処理名: オーバーレイ消去
   * 処理概要: 現在表示中の画面オーバーレイDOM要素を削除し参照を解放する。
   * 実装理由: 画面遷移時に古いUI要素やイベントリスナーが残留しないようにするため。
   */
  private clearOverlay(): void {
    this.clearResultAutoTimer();
    // リプレイを表示していたリザルト画面から離れたら、メモリ上のリプレイを破棄する（§2.3）
    if (this.pendingReplayOverlay && this.overlayLayer === this.pendingReplayOverlay) {
      this.discardPendingReplay();
    }
    if (this.overlayLayer) {
      this.overlayLayer.remove();
      this.overlayLayer = null;
    }
    this.updateFullscreenButtons();
  }

  /**
   * 処理名: オーバーレイ生成
   * 処理概要: 既存のオーバーレイを消去し、指定HTMLを内包した新規オーバーレイ要素を生成・表示する。
   * 実装理由: タイトル・ロビー・設定などの各メニュー画面を共通のカードレイアウトで切り替えるため。
   * @param html カード内に挿入するHTML文字列
   * @returns 生成されたオーバーレイのルート要素
   */
  private createOverlay(html: string): HTMLDivElement {
    this.clearOverlay();
    const div = document.createElement('div');
    div.className = 'screen-overlay';
    div.innerHTML = `<div class="card">${html}</div>`;
    this.container.appendChild(div);
    this.overlayLayer = div;
    this.updateFullscreenButtons();
    return div;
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
        <button id="btn-solo" class="btn btn-primary">🚗 すぐ遊ぶ（1人 / Bot対戦）</button>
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
   * 処理名: 航空障害灯の見た目の反映
   * 処理概要: 時間帯パレットの大きさ・強さを v3 ワールドの航空障害灯へ渡す（visual_update_daytime_tokyo_spec §5.3）。
   * @param palette 時間帯パレット
   */
  private applyAviationLightLook(palette: TimeOfDayPalette): void {
    if (!this.v3WorldGroup) return;
    setV3AviationLightLook(this.v3WorldGroup, palette.aviationLightRadius, palette.aviationLightIntensity);
  }

  /**
   * 夜の見え方の調整を反映する（スライダーを動かした瞬間。時刻の見た目を強制的に反映し直す。visual_update_daytime_tokyo_spec §10.11）
   * @param t 調整の倍率
   */
  private applyNightTuning(t: NightTuning): void {
    Object.assign(this.dayLook.tuning, t);
    if (this.scene) this.applyDayBlend(true);
  }

  /**
   * 毎フレーム時計を進めて時間帯を反映する（開始時間「なし」なら何もしない）
   * @param dt 経過した実時間 [s]
   */
  private updateDayCycle(dt: number): void {
    if (this.dayClockHours === null) return;
    this.dayClockHours = advanceDayClock(this.dayClockHours, dt);
    this.applyDayBlend(false);
  }

  /**
   * 処理名: 時間帯の反映
   * 処理概要: 時計の時刻の見た目（DayLook）から、空・霧・環境光・太陽光・色調補正・航空障害灯・雲の影・照り返し・灯り・影の太陽を反映し、
   * ヘッドライト・旧タイル描画の窓は強い方の時間帯へ切り替える。補間の割合が前回と同じなら太陽（影の向き・長さと光の位置）だけを動かす
   * （visual_update_daytime_tokyo_spec §10.1・§10.6）。
   * @param force 前回と同じでも反映するか
   */
  private applyDayBlend(force: boolean): void {
    const look = this.dayLook;
    const changed = computeDayLook(this.dayClockHours, look);
    if (!changed && !force) {
      setShadowSun(look.sun);
      applyDayLookSunLight(look, this.sunLight);
      return;
    }
    this.currentPalette = look.palette;
    applyDayLookToScene(look, { scene: this.scene, hemi: this.hemiLight, sun: this.sunLight });
    if (this.scene) this.updateHeightHaze();
    this.applyAviationLightLook(look.palette);
    this.postFx?.setDayBlend(look.blend);
    const tone = dayLookNightTone(look);
    this.postFx?.setNightTone(tone.exposure, tone.gamma);
    this.cloudStrength = look.cloudStrength;
    // 夕方・夜の灯り（窓・ネオン・街灯。路面照射とサーチライトは毎フレームこの強さを使う。§10.2〜§10.5）
    this.nightStrength = look.nightStrength;
    applyDayLookToShared(look, { windowGlow: this.graphicsFeatures.windowGlow });
    if (force || look.dominant !== this.dominantTod) {
      this.dominantTod = look.dominant;
      this.spriteRenderer?.setTimeOfDay(look.dominant);
      this.chunkRenderer?.setTimeOfDay(look.dominant);
    }
  }

  /**
   * カラス・ハトの群れを置く（visual_update_daytime_tokyo_spec §9.1・§9.5。機能が無効・候補が無ければ置かない）
   * @param worldGroup 止まり場の候補を持つワールドのグループ
   * @param seed マップの種
   */
  private mountCrows(worldGroup: THREE.Group, seed: number): void {
    const candidates = worldGroup.userData.crowRoostCandidates as CrowRoost[] | undefined;
    if (!this.scene || !candidates || candidates.length === 0) return;
    const perchAt = worldGroup.userData.crowPerchAt as CrowPerchFn | undefined;
    if (this.graphicsFeatures.crows) {
      if (this.crowRenderer) this.scene.remove(this.crowRenderer.group);
      this.crowRenderer?.dispose();
      this.crowRenderer = new CrowFlockRenderer(candidates, seed, perchAt);
      this.scene.add(this.crowRenderer.group);
    }
    if (this.graphicsFeatures.pigeons) {
      if (this.pigeonRenderer) this.scene.remove(this.pigeonRenderer.group);
      this.pigeonRenderer?.dispose();
      this.pigeonRenderer = new PigeonFlockRenderer(candidates, seed, perchAt);
      this.scene.add(this.pigeonRenderer.group);
    }
  }

  /**
   * シーンを画面へ描く（ポストエフェクトが有効ならパイプラインを通す。visual_update_daytime_tokyo_spec §6）
   */
  private renderScene(): void {
    if (!this.renderer || !this.scene || !this.cameraCtrl) return;
    if (this.postFx) {
      this.postFx.render(this.scene, this.cameraCtrl.camera);
    } else {
      this.renderer.render(this.scene, this.cameraCtrl.camera);
    }
  }

  /**
   * 爆発の衝撃（陽炎・色収差）を起こす（visual_update_daytime_tokyo_spec §6.2）
   * @param x 爆発のワールド X
   * @param y 爆発のワールド Y
   * @param z 爆発の高さ
   * @param explosionClass 爆発の種類
   * @param lx 自機 X
   * @param ly 自機 Y
   */
  private triggerPostFxShock(
    x: number,
    y: number,
    z: number,
    explosionClass: ExplosionClass,
    lx: number,
    ly: number,
  ): void {
    this.postFx?.triggerShock(x, y, z, computeShockStrength(explosionClass, Math.hypot(x - lx, y - ly)));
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
      this.cameraCtrl?.snapTo(lp.x, lp.y);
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
      this.cameraCtrl?.snapTo(focusTarget.x, focusTarget.y);
    }
    this.mountHud();
    this.startGameLoop();
  }

  /**
   * 処理名: ロード画面オーバーレイ表示
   * 処理概要: 読み込み状況テキストとプログレスバーを備えたロード画面を表示し、更新用ハンドルを返す。
   * @param initialMessage 初期メッセージ
   * @param initialPercent 初期進捗率 (0-100)
   * @returns 進捗更新用オブジェクト
   */
  private showLoadingOverlay(
    initialMessage: string,
    initialPercent = 0,
  ): { update: (text: string, percent?: number) => void } {
    const ov = this.createOverlay(`
      <div style="text-align:center;padding:24px 16px;min-width:280px;max-width:420px;">
        <h2 style="margin-bottom:10px">⏳ ロード中...</h2>
        <p id="loading-status-text" style="color:#94a3b8;margin:0 0 14px 0;font-size:0.95rem;">${initialMessage}</p>
        <div style="width:100%;height:8px;background:#1e293b;border-radius:999px;overflow:hidden;">
          <div id="loading-progress-bar" style="width:${initialPercent}%;height:100%;background:#38bdf8;transition:width 0.15s ease;"></div>
        </div>
      </div>
    `);
    ov.style.background = '#090d16';
    const statusEl = ov.querySelector('#loading-status-text');
    const barEl = ov.querySelector('#loading-progress-bar') as HTMLElement | null;
    return {
      /**
       * ロード状況テキストとバーを更新する
       * @param text 状況テキスト
       * @param percent 進捗率 (0-100)
       */
      update: (text: string, percent?: number) => {
        if (statusEl) statusEl.textContent = text;
        if (barEl && percent !== undefined) {
          barEl.style.width = `${Math.max(0, Math.min(100, percent))}%`;
        }
      },
    };
  }

  /**
   * 処理名: スプライトアセット読み込み待機
   * 処理概要: SpriteStackAssets.ready が false の間はロード中オーバーレイで画面を覆い、完了までゲーム開始を待機する。
   * 実装理由: 未ロード状態でゲーム画面やキャラが欠落したまま開始されるのを防ぐため。
   * @param updateStatus ロード画面の進捗更新コールバック
   */
  private async waitForSpriteAssetsReady(updateStatus?: (text: string, percent?: number) => void): Promise<void> {
    if (!this.spriteRenderer) return;
    const update =
      updateStatus ?? this.showLoadingOverlay('アセットを読み込んでいます。しばらくお待ちください。', 80).update;
    update('3D シーン・スプライト・音声を読み込んでいます...', 82);
    await Promise.all([
      this.spriteRenderer.assets.ready ? Promise.resolve() : this.spriteRenderer.assets.loadAll(),
      this.v3SceneReadyPromise,
      this.audio.preloadNonBgmAssets(),
    ]);
    update('描画シェーダを準備しています...', 95);
    await new Promise<void>((r) => setTimeout(r, 0));
    this.warmUpSceneShaders();
    this.clearOverlay();
  }

  /**
   * シーン内の全メッシュ（初期非表示のロケット弾・爆発VFX含む）のシェーダーを事前コンパイルする
   */
  private warmUpSceneShaders(): void {
    if (!this.renderer || !this.scene || !this.cameraCtrl) return;
    const renderer = this.renderer;
    const scene = this.scene;
    const camera = this.cameraCtrl.camera;
    const hiddenNodes: THREE.Object3D[] = [];
    scene.traverse((obj) => {
      if (!obj.visible) {
        obj.visible = true;
        hiddenNodes.push(obj);
      }
    });
    /** シーンのシェーダをコンパイルする（爆発 VFX の全段階を含む） */
    const compileScene = () => {
      if (this.spriteRenderer) {
        this.spriteRenderer.explosionVfx.warmUp(() => {
          renderer.compile(scene, camera);
        });
      } else {
        renderer.compile(scene, camera);
      }
    };
    try {
      // ポストエフェクト有効時は、シーンを描画先（トーンマッピングなし）の設定でコンパイルする
      if (this.postFx) {
        this.postFx.warmUp(compileScene);
      } else {
        compileScene();
      }
    } finally {
      for (const obj of hiddenNodes) {
        obj.visible = false;
      }
    }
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
   * 処理名: Three.jsシーン初期化
   * 処理概要: WebGLRenderer・ライティング・チャンク描画・スプライト描画・ワールドHUD・カメラを初期化する。
   * 実装理由: 試合ごとのマップや時間帯設定に応じた3D/2.5D描画環境を構築するため。
   * @param world 描画対象のワールド状態
   */
  private initThreeScene(world: WorldState): void {
    this.disposeThreeScene();
    for (const c of this.container.querySelectorAll('canvas')) {
      c.remove();
    }

    const settings = this.storage.loadSettings();
    // 時計を試合の開始時間の時刻へ（なしは昼固定）。生成時は強い方の時間帯で作り、最後に補間を反映する（§10.1）
    this.dayClockHours = startClockHours(normalizeStartTime(this.matchStartTime));
    Object.assign(this.dayLook.tuning, settings.nightTuning ?? DEFAULT_NIGHT_TUNING);
    computeDayLook(this.dayClockHours, this.dayLook);
    const tod = this.dayLook.dominant;
    this.dominantTod = tod;
    const palette = getTimeOfDayPalette(tod);
    const maxDpr = QUALITY_MAX_DPR[settings.quality] ?? 2.0;
    const maxDecals = QUALITY_MAX_DECALS[settings.quality] ?? 2048;
    this.graphicsFeatures = resolveGraphicsFeatures(settings.quality, parseGfxOverrides(window.location.search));
    // スクランブル交差点の群衆の波はホストのワールドだけが作る（ゲストは歩行者の同期で見る。visual_update_daytime_tokyo_spec §9.3）
    world.crowdWaveEnabled = !this.isGuest && this.graphicsFeatures.crowdWave;
    this.currentPalette = palette;

    this.updateViewportRotation();
    const { width: viewW, height: viewH } = this.getLogicalViewportSize();

    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(viewW, viewH);
    configureGameToneMapping(this.renderer);
    this.postFx = createPostFxPipeline(this.renderer, toPostFxOptions(this.graphicsFeatures), tod);
    this.worldLightTime = 0;
    this.container.appendChild(this.renderer.domElement);
    this.bindMouseInput(this.renderer.domElement);

    this.scene = new THREE.Scene();
    // 空の色・霧・環境マップ・光（実ゲームプレビュー・エディタと共通。visual_update_daytime_tokyo_spec §3.5）
    const daylight = setupDaylightScene(this.renderer, this.scene, tod, this.graphicsFeatures.heightHaze);
    this.envRenderTarget = daylight.envRenderTarget;
    this.scene.environment = this.envRenderTarget?.texture ?? null;
    this.hemiLight = daylight.hemi;
    this.sunLight = daylight.sun;

    const v3Project = getCachedV3MapProject(world.map.id);
    this.spriteRenderer = new SpriteStackRenderer(tod, maxDecals, toSpriteRendererOptions(this.graphicsFeatures));
    world.controlPreset = this.resolveControlPreset(settings.controlPreset, settings.touchControlMode);
    this.worldHudRenderer = new WorldHudRenderer();
    this.destinationMarkerVfx?.dispose();
    this.destinationMarkerVfx = new DestinationMarkerVfx();
    this.lastShownMissionId = null;
    if (v3Project) {
      this.chunkRenderer = null;
      this.v3WorldGroup = new THREE.Group();
      this.scene.add(
        this.v3WorldGroup,
        this.spriteRenderer.group,
        this.worldHudRenderer.group,
        this.destinationMarkerVfx.group,
      );
      // 吹き飛ばせる配置物（ワールドが持つ。マップの読み込みを待たずに置く）
      this.knockableRenderer?.dispose();
      this.knockables = KnockablePropSystem.fromProject(v3Project);
      this.knockableRenderer = new KnockablePropRenderer(this.knockables.props, createStreetGroundFn(v3Project));
      this.scene.add(this.knockableRenderer.group);
      const targetGroup = this.v3WorldGroup;
      const seeThrough = createSeeThroughUniforms();
      this.v3SeeThrough = seeThrough;
      this.v4ChunkStreamer?.dispose();
      this.v4ChunkStreamer = null;
      const worldLight = toWorldLightOptions(this.graphicsFeatures);
      const sceneOptions = {
        includePickupMarkers: false,
        ...toSceneFeatureOptions(this.graphicsFeatures, settings.quality),
      };
      this.v3SceneReadyPromise = this.buildV3InitialScene(
        targetGroup,
        world,
        v3Project,
        seeThrough,
        worldLight,
        sceneOptions,
      )
        // 建物・高架道路・歩道・モデルの手前に自機が隠れたとき、自機周りを Bayer ディザで透かす
        .then(() => {
          // 雲の影・木漏れ日（シェーダの事前コンパイルより前に差し込む。visual_update_daytime_tokyo_spec §7.1・§7.2）
          applyWorldLightToGroup(targetGroup, getWorldLightUniforms(), worldLight);
          applySeeThroughToGroup(targetGroup, seeThrough);
          // 航空障害灯の大きさ・強さを現在の時間帯に合わせる（visual_update_daytime_tokyo_spec §5.3）
          this.applyAviationLightLook(this.currentPalette);
          // 建物・高架の影の中の車両・人物を暗くする（shadow_sfx_and_casual_controls_spec §1.4）
          this.spriteRenderer?.setShadowField((targetGroup.userData.shadowField as ShadowField | undefined) ?? null);
          // 高架下の暗さと雲の影を車両・人物にも掛ける（§7.4・§7.5）
          this.spriteRenderer?.setUnderDeckField(
            (targetGroup.userData.underDeckField as UnderDeckField | undefined) ?? null,
          );
          this.spriteRenderer?.setCloudShade(worldLight.cloudShadows ? this.actorCloudShade : null);
          this.mountCrows(targetGroup, v3Project.spec.seed);
          this.signalLights = (targetGroup.userData.trafficSignalLights as TrafficSignalLights | undefined) ?? null;
        });
    } else {
      this.v3SceneReadyPromise = Promise.resolve();
      this.v3WorldGroup = null;
      this.v3SeeThrough = null;
      this.chunkRenderer = new ChunkRenderer(world.map, tod);
      this.scene.add(
        this.chunkRenderer.group,
        this.spriteRenderer.group,
        this.worldHudRenderer.group,
        this.destinationMarkerVfx.group,
      );
    }

    // 夕方・夜の路面照射・サーチライト（§10.4・§10.5。昼は描かない）
    this.vehicleLightPools = this.graphicsFeatures.vehicleLightPools ? new VehicleLightPoolRenderer() : null;
    this.searchlight = this.graphicsFeatures.searchlight ? new SearchlightRenderer() : null;
    if (this.vehicleLightPools) this.scene.add(this.vehicleLightPools.group);
    if (this.searchlight) this.scene.add(this.searchlight.group);
    this.cameraCtrl = new CameraController(viewW / Math.max(1, viewH), settings.cameraMode ?? 'classic');
    if (this.mobileBaseZoomEnabled) {
      this.cameraCtrl.setBaseZoom(settings.mobileBaseZoom ?? MOBILE_BASE_ZOOM.standard);
    }
    this.applyDayBlend(true);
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
    this.container.appendChild(hud);
    this.container.appendChild(this.touchOverlay.root);
    this.pointerOverlay?.dispose();
    this.pointerOverlay = new PlayerPointerOverlay(this.container);
    this.hudLayer = hud;
    this.hudUpdater.resetHotbarSignature();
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
    // 試合開始の拍手（shadow_sfx_and_casual_controls_spec §2.2）
    this.audioDirector.reset();
    this.audio.playMatchStartApplause();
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
     * 処理名: フレーム更新コールバック
     * 処理概要: 経過時間を蓄積して固定ティックでワールドを更新し、通信同期・描画・HUD更新を実行する。
     * 実装理由: 毎フレームのアニメーションループで入力・物理・ネットワーク・描画を統合処理するため。
     * @param now requestAnimationFrameから渡される現在時刻（ミリ秒）
     */
    const frame = (now: number) => {
      this.rafId = requestAnimationFrame(frame);
      if (!this.world || !this.renderer || !this.scene || !this.cameraCtrl || !this.spriteRenderer) return;

      const rawDtMs = Math.max(0.5, now - lastTime);
      const rawDt = Math.min(0.05, rawDtMs / 1000);
      lastTime = now;
      this.fpsOverlay?.update(rawDtMs);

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

      const local = this.resolveFocusPlayer();
      this.updateBotGoalOverlay(local, rawDt);
      if (local) {
        this.updateLocalPlayerPresentation(local, rawDt, lastSampledInput);
      }

      this.updateWorldHudAndRender(local, rawDt);
      this.handleMatchEndIfFinished();
    };
    this.rafId = requestAnimationFrame(frame);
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
   * 現在のフォーカス対象プレイヤー解決
   * 観戦モード時は観戦ターゲット（または先頭プレイヤー）、通常時は自機プレイヤーを返す。
   * ゲームループとHUD更新で同一のプレイヤー解決ロジックを共有するために実装。
   * @returns フォーカス対象のプレイヤー、存在しない場合は undefined
   */
  private resolveFocusPlayer(): PlayerEntity | undefined {
    if (!this.world) return undefined;
    if (this.isSpectator) {
      return this.world.players.get(this.spectateTargetId ?? '') ?? Array.from(this.world.players.values())[0];
    }
    return this.world.players.get(this.localPlayerId);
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
    this.noticeStack.setWasted(!local.alive);
    this.updateCameraAndSeeThrough(local, veh, rawDt, lastSampledInput);
  }

  /**
   * カメラ追従および建物透視シェーダ更新
   * プレイヤー位置・速度・パン入力に基づくカメラ更新とBayerディザ透視パラメータを更新する。
   * updateLocalPlayerPresentationの認知的複雑度を下げるために実装。
   * @param local フォーカス対象プレイヤー
   * @param veh 乗車中の車両（徒歩時は null）
   * @param rawDt フレーム経過時間（秒）
   * @param lastSampledInput 直近の入力状態
   */
  private updateCameraAndSeeThrough(
    local: PlayerEntity,
    veh: VehicleActor | null,
    rawDt: number,
    lastSampledInput: PlayerInputState | null,
  ): void {
    if (!this.world || !this.cameraCtrl || !this.renderer) return;
    const isPan = lastSampledInput ? (lastSampledInput.actions & InputAction.CAMERA_PAN) !== 0 : false;
    const panScale = isPan ? 16 : 0;
    const panX = (lastSampledInput?.moveX ?? 0) * panScale;
    const panY = (lastSampledInput?.moveY ?? 0) * panScale;
    this.updateViewCamera(local, veh, rawDt, panX, panY);

    // Camera.updateMatrixWorld は matrixWorldInverse も更新する（自動更新のため強制フラグは不要）
    this.cameraCtrl.camera.updateMatrixWorld();

    const head = this.seeThroughHeadTmp.set(local.x, local.z + 0.8, local.y);
    const { screenU, screenV, fragZ } = computePlayerScreenState(this.cameraCtrl.camera, head);
    const bufSize = this.renderer.getDrawingBufferSize(this.rendererSizeTmp);
    const radiusPx = computeCutoutRadiusPx(this.cameraCtrl.camera, head, bufSize.x, bufSize.y);
    if (this.chunkRenderer) {
      const southTile = this.world.getTileAtWorld(local.x, local.y + this.world.map.tileSize);
      const occluded = southTile === TileType.BUILDING;
      this.chunkRenderer.updateSeeThrough(
        { screenU, screenV, fragZ, resW: bufSize.x, resH: bufSize.y, radiusPx, occluded, headWorldY: head.y },
        rawDt,
      );
    } else {
      this.updateV3SeeThrough(
        head,
        { screenU, screenV, fragZ, resW: bufSize.x, resH: bufSize.y, radiusPx, headWorldY: head.y },
        rawDt,
      );
    }
  }

  /**
   * 処理名: 視点カメラの更新
   * 処理概要: 通常は自機（観戦対象）へ追従させ、フリーカメラ中は追従せずフリーカメラの姿勢をゲームのカメラへ写す（replay_and_free_camera_spec §4.2）。
   * @param local フォーカス対象プレイヤー
   * @param veh 乗車中の車両（徒歩時は null）
   * @param rawDt フレーム経過時間（秒）
   * @param panX カメラパン X
   * @param panY カメラパン Y
   */
  private updateViewCamera(
    local: PlayerEntity,
    veh: VehicleActor | null,
    rawDt: number,
    panX: number,
    panY: number,
  ): void {
    if (!this.world || !this.cameraCtrl) return;
    if (this.freeCamera.isActive()) {
      this.freeCamera.update(rawDt);
      this.freeCamera.applyTo(this.cameraCtrl.camera);
      return;
    }
    const groundZ = this.world.getGroundElevationAt(local.x, local.y);
    const airHeight = veh ? 0 : Math.max(0, local.z - groundZ);
    this.cameraCtrl.update(
      local.x,
      local.y,
      veh?.vx ?? local.vx,
      veh?.vy ?? local.vy,
      Boolean(veh),
      rawDt,
      panX,
      panY,
      !local.alive,
      veh ? veh.z : groundZ,
      airHeight,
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
   * OPFS 規定チャンクストリーミングまたは一括構築で初期 v3 シーンを生成する
   * @param targetGroup 構築先グループ
   * @param world ワールド状態
   * @param v3Project v3/v4 マッププロジェクト
   * @param seeThrough See-Through ユニフォーム
   * @param worldLight ワールドライト設定
   * @param sceneOptions シーン構築オプション
   */
  private async buildV3InitialScene(
    targetGroup: THREE.Group,
    world: WorldState,
    v3Project: NonNullable<ReturnType<typeof getCachedV3MapProject>>,
    seeThrough: SeeThroughUniforms,
    worldLight: ReturnType<typeof toWorldLightOptions>,
    sceneOptions: Parameters<typeof populateV3SceneGroup>[2],
  ): Promise<void> {
    const focusPlayer =
      this.world?.players.get(this.localPlayerId) ?? Array.from(this.world?.players.values() ?? [])[0];
    const initX = focusPlayer?.x ?? world.map.width * 0.5;
    const initY = focusPlayer?.y ?? world.map.height * 0.5;
    const scope = getV4MapOpfsScope(world.map.id);
    if (await hasOpfsMap(world.map.id, scope)) {
      const streamer = new V4ChunkSceneStreamer(targetGroup, world.map.id, scope, {
        ...resolveChunkStreamRadii(detectTouchDevice()),
        sceneOptions,
        /**
         * 動的ロードされたチャンクへワールドライトと See-Through シェーダを適用する
         * @param added 新規追加されたチャンクエントリ配列
         */
        onChunksAdded: (added) => {
          for (const entry of added) {
            applyWorldLightToGroup(entry.group, getWorldLightUniforms(), worldLight);
            applySeeThroughToGroup(entry.group, seeThrough);
          }
        },
      });
      this.v4ChunkStreamer = streamer;
      await streamer.initAt(initX, initY);
      return;
    }
    await populateV3SceneGroup(targetGroup, v3Project, sceneOptions);
  }

  /**
   * 処理名: v3 ワールドの See-Through 更新
   * 処理概要: カメラ→自機のレイキャストで遮蔽を判定し（0.1 秒ごと）、透かし窓のユニフォームを更新する。
   * 実装理由: 南隣の建物タイルだけでは判定できない高架の床版・建物の張り出しの下でも、自機周りを透かすため。
   * @param head 自機の判定点（頭付近のワールド座標）
   * @param screen 自機の画面位置・深度・描画解像度
   * @param rawDt 経過時間（秒）
   */
  private updateV3SeeThrough(head: THREE.Vector3, screen: Omit<SeeThroughState, 'occluded'>, rawDt: number): void {
    if (!this.v3SeeThrough || !this.v3WorldGroup || !this.cameraCtrl || !this.world) return;
    const cull = this.freeCamera.isActive() ? this.freeCamera.getCenter() : { x: head.x, y: head.z };
    if (this.v4ChunkStreamer) {
      this.v4ChunkStreamer.update(cull.x, cull.y, this.world.elapsedSec);
    } else {
      updateV3SceneCulling(this.v3WorldGroup, cull.x, cull.y, this.world.elapsedSec);
    }
    this.v3OcclusionTimer -= rawDt;
    if (this.v3OcclusionTimer <= 0) {
      this.v3OcclusionTimer = V3_OCCLUSION_CHECK_INTERVAL_SEC;
      this.v3Occluded = detectCameraOcclusion(this.cameraCtrl.camera.position, head, this.v3WorldGroup);
    }
    updateSeeThroughUniforms(this.v3SeeThrough, { ...screen, occluded: this.v3Occluded }, rawDt);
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
   * 処理名: タッチエイム十字座標算出
   * 処理概要: タッチ照準プレビュー有効時にプレイヤー前方の十字表示座標と角度を返す。
   * 実装理由: updateWorldHudAndRenderの認知的複雑度を10以下に保つため。
   * @param local フォーカス対象プレイヤー
   * @returns エイム十字状態。非表示時は null
   */
  private buildAimCrosshair(local: PlayerEntity) {
    const aimPreview = this.input.getTouchAimPreview();
    if (!aimPreview.active || !local.alive || local.vehicleId) return null;
    const aimAngle = aimPreview.angleRad ?? local.angle;
    return {
      worldX: local.x + Math.cos(aimAngle) * 4.0,
      worldY: local.y + Math.sin(aimAngle) * 4.0,
      worldZ: local.z,
      angleRad: aimAngle,
    };
  }

  /**
   * ローカルプレイヤーのワールドHUD（方向矢印・ネームタグ・目的地マーカー）を同期する。
   * updateWorldHudAndRender の認知的複雑度を10以下に保つために分離。
   * @param local フォーカス対象プレイヤー
   * @param rawDt フレーム経過時間（秒）
   */
  private syncLocalWorldHud(local: PlayerEntity, rawDt: number): void {
    if (!this.world || !this.cameraCtrl || !this.worldHudRenderer) return;
    const showMission = local.id === this.localPlayerId || this.isSpectator;
    const ownMission = showMission ? this.world.vehicleMissions.getMission(local.id) : null;
    this.syncDestinationMarkerVfx(ownMission, local.id, rawDt);

    this.hudUpdater.fillHudPlayerBuffers(this.world);
    const indicators = this.hudUpdater.updatePlayerPointers(
      this.world,
      computeRadarIndicators(local, this.hudUpdater.radarPlayersBuf),
      this.pointerOverlay,
      this.cameraCtrl.camera,
      this.container.clientWidth,
      this.container.clientHeight,
    );
    const destinationArrow = this.hudUpdater.updateDestinationPointer(
      local,
      ownMission,
      this.pointerOverlay,
      this.cameraCtrl.camera,
      this.container.clientWidth,
      this.container.clientHeight,
    );
    const orbitArrows = computeOrbitArrowPositions(local.x, local.y, Boolean(local.vehicleId), indicators);
    const nameTags = computeNameTags(local.id, this.hudUpdater.nameTagInputsBuf);
    this.worldHudRenderer.sync(
      this.floatingPool,
      orbitArrows,
      nameTags,
      this.cameraCtrl.getHudZoomScale(),
      this.buildAimCrosshair(local),
      destinationArrow,
    );
  }

  /**
   * フォーカス対象プレイヤーの目的地マーカーVFXを同期・更新する。
   * 通常時はローカルプレイヤー、参照モード時は表示中プレイヤーのミッションを表示する。
   * @param mission 表示対象のアクティブなミッション（無ければ null）
   * @param ownerId ミッション表示対象プレイヤーID
   * @param rawDt フレーム経過時間（秒）
   */
  private syncDestinationMarkerVfx(mission: VehicleMissionState | null, ownerId: string, rawDt: number): void {
    const marker = this.destinationMarkerVfx;
    if (!marker) return;

    if (mission) {
      if (this.lastShownMissionId !== mission.id) {
        this.lastShownMissionId = mission.id;
        marker.show(mission.destX, mission.destY, mission.destZ, mission.destYaw, MISSION_MARKER_SIZE_METERS);
      } else {
        marker.setTransform(mission.destX, mission.destY, mission.destZ, mission.destYaw);
      }
    } else if (this.lastShownMissionId !== null) {
      const completed = this.world?.vehicleMissions.recentEvents.some(
        (ev) => ev.ownerId === ownerId && ev.missionId === this.lastShownMissionId && ev.type === 'completed',
      );
      this.lastShownMissionId = null;
      marker.hide(completed ? 'reached' : 'cancelled');
    }

    marker.update(rawDt);
  }

  /**
   * ワールドUI・スプライト・3Dシーン描画の更新
   * スコア・タイマー・レーダー矢印・ネームタグ・スプライトを同期し画面を描画する。
   * frame関数の認知的複雑度を10以下に抑えるために実装。
   * @param local フォーカス対象プレイヤー
   * @param rawDt フレーム経過時間（秒）
   */
  private updateWorldHudAndRender(local: PlayerEntity | undefined, rawDt: number): void {
    if (!this.world || !this.renderer || !this.scene || !this.cameraCtrl || !this.spriteRenderer) return;
    for (const c of this.world.rules.combatants) {
      this.scoreHud.setTargetScore(c.id, c.score);
    }
    this.scoreHud.update(rawDt);
    this.timerHud.update(this.world.rules.getRemainingSec(), rawDt);
    this.noticeStack.update(rawDt);
    this.floatingPool.update(rawDt);

    if (this.worldHudRenderer && local) {
      this.syncLocalWorldHud(local, rawDt);
    }

    if (this.isGuest && local) {
      this.audioDirector.processHostCombatAudio(
        this.world,
        this.localPlayerId,
        local.x,
        local.y,
        this.cameraCtrl,
        (x, y, z, cls, lx, ly) => this.triggerPostFxShock(x, y, z, cls, lx, ly),
      );
    }
    this.spriteRenderer.sync(
      this.world,
      rawDt,
      this.isSpectator ? (this.spectateTargetId ?? this.localPlayerId) : this.localPlayerId,
    );
    if (this.isGuest) {
      this.world.clearTickEvents();
    }
    this.updateHeightHaze();
    this.worldLightTime += rawDt;
    this.updateDayCycle(rawDt);
    updateWorldLightUniforms(getWorldLightUniforms(), this.worldLightTime, this.cloudStrength);
    this.postFx?.update(rawDt, this.cameraCtrl.camera);
    // カラスは午前、ハトは昼〜夕方だけ（§9.1・§9.5）
    this.crowRenderer?.update(rawDt, this.crowActors, isBirdActive('crow', this.dayClockHours));
    this.pigeonRenderer?.update(rawDt, this.crowActors, isBirdActive('pigeon', this.dayClockHours));
    this.signalLights?.update(this.world.elapsedSec);
    this.updateNightLights(local);
    // 配置物はホスト・ゲストとも手元の車両との当たりで動かす（同期しない）
    if (this.knockables) {
      this.knockables.step(rawDt, this.world.vehicles.values(), this.knockableHidden);
      this.knockableRenderer?.update(this.knockables.props);
    }
    this.renderScene();
    if (this.hudLayer) {
      this.hudUpdater.updateHud(
        this.hudLayer,
        this.world,
        this.resolveFocusPlayer(),
        this.shouldShowSpectateBanner(),
        this.touchOverlay.getControlMode(),
        this.scoreHud,
        this.timerHud,
        this.noticeStack,
        this.audio,
      );
    }
  }

  /** 日中（スモール）でもヘッドライトプールを弱く表示するための最小強さ */
  private static readonly DAYTIME_LIGHT_POOL_STRENGTH = 0.4;

  /**
   * 車両の路面照射とサーチライトを置く（日中はスモールを弱く、夕方・夜はロー/ハイビームを強く描く。visual_update_daytime_tokyo_spec §10.4・§10.5）
   * @param local 自機（観戦中は無し）
   */
  private updateNightLights(local: PlayerEntity | undefined): void {
    if (!this.world || !this.cameraCtrl) return;
    const poolStrength = Math.max(this.nightStrength, GameApp.DAYTIME_LIGHT_POOL_STRENGTH);
    this.vehicleLightPools?.update(
      this.world.vehicles.values(),
      poolStrength,
      this.freeCamera.isActive() ? this.freeCamera.getCenter().x : this.cameraCtrl.getCenterX(),
      this.freeCamera.isActive() ? this.freeCamera.getCenter().y : this.cameraCtrl.getCenterY(),
      this.dayClockHours,
      this.world.elapsedSec,
      (x, y, refZ) => this.world?.getGroundElevationAt(x, y, refZ) ?? refZ,
    );
    // 信号機の灯りが照らす路面の光（§10.12）
    this.signalLights?.setGlowStrength(this.nightStrength);
    if (this.searchlight) {
      if (local) {
        this.searchlight.update(this.worldLightTime, local.x, local.y, local.z, local.wantedLevel, this.nightStrength);
      } else {
        this.searchlight.group.visible = false;
      }
    }
  }

  /**
   * 高さのかすみの反映
   * 霧の範囲をカメラ距離に比例させ、地面は薄くかすませ、カメラに近い超高層の屋上はくっきり残す（visual_update_daytime_tokyo_spec §3.3）。
   */
  private updateHeightHaze(): void {
    if (!this.scene || !this.cameraCtrl) return;
    // フリーカメラ中はフリーカメラの高度でかすませる（replay_and_free_camera_spec §4.2）
    const view = this.freeCamera.isActive() ? this.freeCamera : this.cameraCtrl;
    applyHeightHaze(
      this.scene.fog as THREE.Fog | null,
      this.currentPalette,
      view.getHeight(),
      this.graphicsFeatures.heightHaze,
    );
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

  private readonly seeThroughHeadTmp = new THREE.Vector3();
  private readonly rendererSizeTmp = new THREE.Vector2();
  private pointerOverlay: PlayerPointerOverlay | null = null;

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
   * 処理名: リプレイ記録の終了
   * 処理概要: ホストの記録をリプレイファイルの中身にまとめ、記録をやめる。
   * @returns ファイルの中身とファイル名（記録していなければ null）
   */
  private finishReplayRecording(): { bytes: Uint8Array; fileName: string } | null {
    const recorder = this.replayRecorder;
    this.replayRecorder = null;
    if (!recorder || this.isGuest) return null;
    const now = new Date();
    return { bytes: encodeReplayFile(recorder.finish(now)), fileName: buildReplayFileName(now) };
  }

  /**
   * 処理名: リプレイの保持
   * 処理概要: 保存できるリプレイを、いま表示しているオーバーレイ（リザルト画面）に結び付けて持つ。
   * 実装理由: その画面から離れたとき（オーバーレイが消えたとき）に破棄するため（replay_and_free_camera_spec §2.3）。
   * @param bytes ファイルの中身
   * @param fileName ファイル名
   */
  private holdReplayOnCurrentOverlay(bytes: Uint8Array, fileName: string): void {
    this.pendingReplay = { bytes, fileName };
    this.pendingReplayOverlay = this.overlayLayer;
  }

  /**
   * 処理名: 保持中のリプレイの破棄
   */
  private discardPendingReplay(): void {
    this.pendingReplay = null;
    this.pendingReplayOverlay = null;
  }

  /**
   * 処理名: リプレイのダウンロード
   * 処理概要: 保持中のリプレイをファイルとしてダウンロードさせる（何度でも可）。
   */
  private downloadPendingReplay(): void {
    if (!this.pendingReplay) return;
    const { bytes, fileName } = this.pendingReplay;
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/gzip' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
   * 画面上部の「参照モード」バナーを表示するかを判定する
   * hidden=1 のリプレイ再生中は非表示にする（replay_and_free_camera_spec §3.2）。
   * @returns 表示する場合は true
   */
  private shouldShowSpectateBanner(): boolean {
    return this.isSpectator && !(this.hiddenMode && this.isReplay);
  }

  /**
   * 処理名: リプレイシークのキー処理（隠しモード。replay_and_free_camera_spec §3.3）
   * 処理概要: hidden=1 のリプレイ再生中に Ctrl+← で 5 秒戻り、Ctrl+→ で 5 秒進む。
   * @param e キーボードイベント
   * @returns キーを消費した場合は true
   */
  private handleReplaySeekKey(e: KeyboardEvent): boolean {
    if (!this.hiddenMode || !this.isReplay || !this.replayPlayer) return false;
    if (!this.world || this.rafId === null || this.paused) return false;
    if (!e.ctrlKey || e.altKey || e.shiftKey) return false;
    if (e.code === 'ArrowLeft') {
      e.preventDefault();
      this.applyReplaySeek(-REPLAY_SEEK_STEP_MS);
      return true;
    }
    if (e.code === 'ArrowRight') {
      e.preventDefault();
      this.applyReplaySeek(REPLAY_SEEK_STEP_MS);
      return true;
    }
    return false;
  }

  /**
   * 処理名: リプレイシークと状態パッチの適用
   * 処理概要: 再生時刻を相対移動し、参加者順序・world_sync・補間バッファ・スナップショット・レーダー・HUD を整合させる。
   * @param deltaMs シーク移動量 [ms]（負値で巻き戻し、正値で早送り）
   */
  private applyReplaySeek(deltaMs: number): void {
    if (!this.replayPlayer || !this.world) return;
    const state = this.replayPlayer.seekBy(deltaMs);
    this.world.elapsedSec = state.timeMs / 1000;
    this.world.rules.elapsedSec = state.timeMs / 1000;
    this.world.clearTickEvents();
    this.world.fireZones.length = 0;
    this.world.hazards.length = 0;
    this.world.playerCorpses.length = 0;
    this.world.vehicleMissions.activeMissions.clear();

    if (state.worldSyncJson) {
      this.syncReplaySeekPlayers(state.players);
      this.replayPlayer.eventChannel.onmessage?.({ data: state.worldSyncJson });
      // world_sync 適用後に発生した player_joined が applySyncedCombatants で削除されないよう最終集合と順序を再同期する
      this.syncReplaySeekPlayers(state.players);
    } else {
      this.syncReplaySeekPlayers(state.players);
      this.resetPlayersForInitialReplaySeek();
    }

    this.guestInterpolator.clear();
    this.applyReplaySeekBinary(state);

    for (const p of this.world.players.values()) {
      this.scoreHud.snapScore(p.id, p.score);
    }
    this.hudUpdater.resetAllSignatures();
    this.noticeStack.pushCenterNotice(this.formatReplaySeekNotice(deltaMs, state.timeMs), 'pickup', 1.2);

    if (state.matchEndJson) {
      this.replayPlayer.eventChannel.onmessage?.({ data: state.matchEndJson });
    }
  }

  /**
   * シーク先時刻の参加者一覧に合わせて world.players の存在と挿入順序を揃える
   * applyInterpolatedSnapshot は players の配列インデックスで numericId を引くため順序維持が必要。
   * @param targetPlayers シーク先時刻の参加者一覧
   */
  private syncReplaySeekPlayers(targetPlayers: MatchPlayerInfo[]): void {
    if (!this.world || targetPlayers.length === 0) return;
    const targetIds = new Set(targetPlayers.map((p) => p.id));
    for (const existingId of Array.from(this.world.players.keys())) {
      if (!targetIds.has(existingId)) {
        this.world.removePlayer(existingId);
      }
    }
    const ordered = new Map<string, PlayerEntity>();
    for (const info of targetPlayers) {
      let player = this.world.players.get(info.id);
      if (!player) {
        player = this.world.addPlayer(info.id, info.name, info.isBot, info.colorIndex);
      }
      ordered.set(info.id, player);
    }
    this.world.players.clear();
    for (const [id, player] of ordered) {
      this.world.players.set(id, player);
    }
    if (!this.spectateTargetId || !this.world.players.has(this.spectateTargetId)) {
      this.spectateTargetId = targetPlayers[0]?.id ?? null;
    }
  }

  /**
   * world_sync がまだ存在しない冒頭付近へ戻した際、各プレイヤーの累積値を初期状態へリセットする
   */
  private resetPlayersForInitialReplaySeek(): void {
    if (!this.world) return;
    for (const p of this.world.players.values()) {
      p.alive = true;
      p.hp = 100;
      p.armor = 0;
      p.score = 0;
      p.kills = 0;
      p.deaths = 0;
      p.wantedLevel = 0;
      p.respawnTimer = 0;
      p.stunTimer = 0;
      p.invulnTimer = 0;
      p.invisTimer = 0;
      p.electroTimer = 0;
      p.doubleDamageTimer = 0;
      p.fastReloadTimer = 0;
    }
    for (const pk of this.world.pickups) {
      pk.respawnTimer = 0;
    }
  }

  /**
   * シーク先時刻の最新スナップショット・レーダーバイナリを即時反映する
   * @param state シーク先のリプレイ状態
   */
  private applyReplaySeekBinary(state: ReplaySeekState): void {
    if (!this.world) return;
    if (state.snapshotData) {
      const snap = decodeSnapshotPacket(state.snapshotData);
      applyInterpolatedSnapshot(this.world, snap.entities);
      this.guestInterpolator.pushSnapshot(performance.now(), snap.entities);
    }
    if (state.radarData) {
      applyRadarPositions(this.world, decodeRadarPositionsPacket(state.radarData));
    }
  }

  /**
   * シーク操作の短い通知文言を整形する
   * @param deltaMs シーク移動量 [ms]
   * @param timeMs シーク後の再生時刻 [ms]
   * @returns 通知文字列
   */
  private formatReplaySeekNotice(deltaMs: number, timeMs: number): string {
    const totalSec = Math.floor(Math.max(0, timeMs) / 1000);
    const min = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const sec = String(totalSec % 60).padStart(2, '0');
    const stepSec = Math.round(Math.abs(deltaMs) / 1000);
    return deltaMs < 0 ? `⏪ -${stepSec}s (${min}:${sec})` : `⏩ +${stepSec}s (${min}:${sec})`;
  }

  /**
   * 処理名: リプレイ再生の進行
   * 処理概要: 経過時間だけ再生時刻を進めて記録フレームを流し、match_end の無い（打ち切りの）リプレイは流し終えた時点で試合を終える。
   * @param dt 経過時間 [秒]
   * @returns リザルトへ移ってゲームループが止まったら true
   */
  private advanceReplay(dt: number): boolean {
    if (!this.replayPlayer) return false;
    this.replayPlayer.advance(dt * 1000);
    if (this.replayPlayer.isFinished() && this.world && !this.world.rules.isFinished()) {
      this.world.rules.forceFinish();
    }
    return this.rafId === null;
  }

  /**
   * 処理名: シミュレーション停止判定
   * 処理概要: ソロ（とリプレイ再生）のポーズ中だけ止める。マルチプレイは相手がいるので止めない。
   * @returns 止めるなら true
   */
  private shouldFreezeSimulation(): boolean {
    if (!this.paused) return false;
    return this.isReplay || !(this.isMultiplayerHost || this.isGuest);
  }

  /**
   * 処理名: リプレイ記録の開始（replay_and_free_camera_spec §2.2）
   * 処理概要: 隠しモードで記録 ON のマルチプレイホストの試合だけ記録を作り、冒頭（シード → 観戦者向け match_start）を記録する。
   * @param recordReplay ロビーの「記録」が ON か
   * @param config 試合設定
   * @param players 全参加者
   * @param guestCount 参加ゲスト数（観戦を除く）
   */
  private beginReplayRecording(
    recordReplay: boolean,
    config: MatchConfig,
    players: MatchPlayerInfo[],
    guestCount: number,
  ): void {
    if (!this.hiddenMode || !recordReplay || !this.isMultiplayerHost || this.matchSeed === null) return;
    const recorder = new ReplayRecorder(config.mapId);
    for (const ev of buildReplayHeaderEvents(this.matchSeed, config, players, guestCount)) recorder.recordEvent(ev);
    this.replayRecorder = recorder;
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
    this.hudLayer?.remove();
    this.hudLayer = null;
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
   * 現在の Three.js シーン・スプライトレンダラー・WebGLRenderer を解放する
   */
  private disposeThreeScene(): void {
    disposeThreeResources(this as unknown as ThreeResourceHolder);
  }

  /**
   * FPS オーバーレイと F3 キーリスナを解放する
   */
  private cleanupFpsOverlay(): void {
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
   * 処理名: 隠しモードのキー処理
   * 処理概要: フリーカメラ（P・移動キー）と Bot 目標表示（F4）のキーを順に処理する。
   * @param e キーボードイベント
   * @returns キーを消費した場合は true
   */
  private handleHiddenModeKey(e: KeyboardEvent): boolean {
    return this.handleFreeCameraKey(e) || this.handleBotGoalDebugKey(e);
  }

  /**
   * 処理名: Bot 目標表示のキー処理（隠しモード。replay_and_free_camera_spec §5.1）
   * 処理概要: 参照モードの試合中に F4 で Bot 目標表示を切り替え、中央通知で状態を出す。
   * @param e キーボードイベント
   * @returns キーを消費した場合は true
   */
  private handleBotGoalDebugKey(e: KeyboardEvent): boolean {
    if (e.code !== 'F4' || e.repeat || !this.matchInProgress || this.paused || !this.botGoalOverlay) return false;
    if (!canShowBotGoalDebug({ hiddenMode: this.hiddenMode, isSpectator: this.isSpectator })) return false;
    e.preventDefault();
    const enabled = this.botGoalOverlay.toggle();
    this.botGoalOverlayTimer = 0;
    this.noticeStack.pushCenterNotice(`BOT GOALS: ${enabled ? 'ON' : 'OFF'}`, 'pickup', 1.5);
    return true;
  }

  /**
   * 処理名: Bot 目標表示の更新（replay_and_free_camera_spec §5）
   * 処理概要: ON の間、表示中のプレイヤーが Bot ならその目標と目的スタックを 0.2 秒ごとに描き直し、Bot でなければ隠す。
   * @param focus 表示中のプレイヤー
   * @param dt 経過時間 [秒]
   */
  private updateBotGoalOverlay(focus: PlayerEntity | undefined, dt: number): void {
    const overlay = this.botGoalOverlay;
    const world = this.world;
    if (!overlay?.isEnabled() || !world) return;
    this.botGoalOverlayTimer -= dt;
    if (this.botGoalOverlayTimer > 0) return;
    this.botGoalOverlayTimer = BOT_GOAL_OVERLAY_INTERVAL_SEC;
    if (!this.isSpectator || !focus?.isBot) {
      overlay.render(null);
      return;
    }
    overlay.render(
      formatBotGoalDebugLines(
        focus,
        world.botAi.describeGoals(focus.id),
        world.elapsedSec,
        (id) => world.players.get(id)?.name ?? id,
      ),
    );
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

/** 破棄して null に戻す項目（WebGLRenderer は最後） */
const DISPOSABLE_KEYS = [
  'spriteRenderer',
  'crowRenderer',
  'pigeonRenderer',
  'knockableRenderer',
  'vehicleLightPools',
  'searchlight',
  'envRenderTarget',
  'postFx',
  'renderer',
] as const;

export interface ThreeResourceHolder {
  spriteRenderer: { dispose(): void } | null;
  crowRenderer?: { dispose(): void } | null;
  pigeonRenderer?: { dispose(): void } | null;
  knockableRenderer?: { dispose(): void } | null;
  vehicleLightPools?: { dispose(): void } | null;
  searchlight?: { dispose(): void } | null;
  renderer: { dispose(): void } | null;
  envRenderTarget?: { dispose(): void } | null;
  postFx?: { dispose(): void } | null;
  scene: THREE.Scene | null;
  v3WorldGroup: THREE.Group | null;
  chunkRenderer: ChunkRenderer | null;
}

/**
 * 保持中の Three.js リソース（SpriteStackRenderer・WebGLRenderer）を解放し参照をクリアする
 * @param target 解放対象のリソース保持オブジェクト
 */
export function disposeThreeResources(target: ThreeResourceHolder): void {
  for (const key of DISPOSABLE_KEYS) {
    target[key]?.dispose();
    target[key] = null;
  }
  target.scene = null;
  target.v3WorldGroup = null;
  target.chunkRenderer = null;
}
