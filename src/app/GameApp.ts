/** イベントチャネルの送信口（文字列メッセージを送れるもの） */
interface EventMessageSender {
  send(data: string): void;
}

/** v3 マップの See-Through 遮蔽判定（レイキャスト）の間隔 [秒] */
const V3_OCCLUSION_CHECK_INTERVAL_SEC = 0.1;

import QRCode from 'qrcode';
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
import {
  AudioEngine,
  computeSpatialAttenuationAndPan,
  getHornSoundProfile,
  isPlayerBlownAirborne,
  type VehicleMusicPlayback,
} from '../engine/AudioEngine';
import { CameraController, type CameraMode } from '../engine/CameraController';
import { ChunkRenderer } from '../engine/ChunkRenderer';
import { CrowFlockRenderer } from '../engine/CrowFlockRenderer';
import {
  applyDayLookSunLight,
  applyDayLookToScene,
  applyDayLookToShared,
  computeDayLook,
  createDayLook,
  dayLookNightTone,
} from '../engine/DayLook';
import { configureGameToneMapping, setupDaylightScene } from '../engine/DaylightScene';
import {
  type GraphicsFeatures,
  parseGfxOverrides,
  resolveGraphicsFeatures,
  toPostFxOptions,
  toSceneFeatureOptions,
  toSpriteRendererOptions,
  toWorldLightOptions,
} from '../engine/GraphicsFeatures';
import { KnockablePropRenderer } from '../engine/KnockablePropRenderer';
import {
  applyHeightHaze,
  getTimeOfDayPalette,
  type TimeOfDay,
  type TimeOfDayPalette,
} from '../engine/LightingShadowSystem';
import { PigeonFlockRenderer } from '../engine/PigeonFlockRenderer';
import { computeShockStrength } from '../engine/PostFxGrade';
import { createPostFxPipeline, type PostFxPipeline } from '../engine/PostFxPipeline';
import { SearchlightRenderer } from '../engine/SearchlightRenderer';
import { SpriteStackRenderer } from '../engine/SpriteStackRenderer';
import { VehicleLightPoolRenderer } from '../engine/VehicleLightPoolRenderer';
import { computeVehicleMusicGain, isVehicleMusicPlaying, isVehicleRadioAllowed } from '../engine/VehicleMusic';
import { type ExplosionClass, type MapId, PLAYER_COLORS, VEHICLES } from '../game/constants';
import { KnockablePropSystem } from '../game/KnockablePropSystem';
import type { GameMode, MatchConfig } from '../game/rules/GameRules';
import type { VehicleActor } from '../game/WorldState';
import { type ScorePopupCategory, WorldState } from '../game/WorldState';
import type { PlayerEntity } from '../game/WorldTypes';
import { getControlHelpRows, getPickupHelpItems } from '../input/controlHelp';
import {
  type ControlPreset,
  InputAction,
  InputManager,
  isTextInputElement,
  normalizeControlPreset,
  type PlayerInputState,
} from '../input/InputManager';
import { computeMouseAimAngle, computePointerNdc } from '../input/mouseAim';
import { normalizeTouchControlMode, type TouchControlMode, TouchOverlay } from '../input/TouchOverlay';
import { loadMapCatalog, loadV3MapProject, MAPS, TileType } from '../map/MapData';
import { setV3AviationLightLook } from '../map/RooftopLayer';
import {
  applySeeThroughToGroup,
  computeCutoutRadiusPx,
  computePlayerScreenState,
  createSeeThroughUniforms,
  detectCameraOcclusion,
  type SeeThroughState,
  type SeeThroughUniforms,
  updateSeeThroughUniforms,
} from '../map/SeeThroughShader';
import { setShadowSun } from '../map/SunShadow';
import type { TrafficSignalLights } from '../map/TrafficSignalMesh';
import { getCachedV3MapProject } from '../map/V3RuntimeBridge';
import { loadV3AssetManifest, populateV3SceneGroup, updateV3SceneCulling } from '../map/V3SceneBuilder';
import { applyWorldLightToGroup, getWorldLightUniforms, updateWorldLightUniforms } from '../map/WorldLightShader';
import {
  decodeInputPacket,
  decodeRadarPositionsPacket,
  decodeSnapshotPacket,
  encodeInputPacket,
  encodeRadarPositionsPacket,
  encodeSnapshotPacket,
  filterEntitiesByAOI,
} from '../net/BinaryProtocol';
import {
  applyGuestProfileUpdate,
  canAcceptGuestJoin,
  formatLobbySettingsRows,
  formatSpectateBannerText,
  type LobbyMatchSettings,
  nextSpectateTargetId,
  START_TIME_LABELS,
  START_TIME_OPTIONS,
} from '../net/LobbyState';
import {
  applyInterpolatedSnapshot,
  applyMatchEndPayload,
  applyRadarPositions,
  applyVfxEventsPayload,
  applyWorldSyncPayload,
  buildHostSnapshotEntities,
  buildMatchEndPayload,
  buildVfxEventsPayload,
  buildWorldSyncPayload,
  getPlayerColorHex,
  type MatchEndPayload,
  type MatchPlayerInfo,
  SnapshotInterpolator,
  type VfxEventsPayload,
  type WorldSyncPayload,
} from '../net/PeerSync';
import {
  type ActiveRoomHandle,
  bindRoomHashListener,
  buildInviteUrl,
  createHostRoom,
  extractRoomIdFromHash,
  generateRoomId,
  joinGuestRoom,
  normalizeRoomId,
  type PeerChannelSession,
  type PeerMessageChannel,
} from '../net/RoomSignaling';
import { buildMatchSeedMessage, parseMatchSeedMessage } from '../net/SeedSync';
import { FloatingScorePool } from '../ui/FloatingScorePool';
import { FpsGraphOverlay } from '../ui/FpsMonitor';
import {
  formatFullscreenButtonLabel,
  isFullscreenActive,
  shouldShowFullscreenControl,
  shouldShowGlobalFullscreenButton,
  toggleDocumentFullscreen,
} from '../ui/fullscreen';
import { type LobbyChatMessage, type LobbyParticipant, LobbyRoomPanel } from '../ui/LobbyRoomPanel';
import { MatchTimerHud } from '../ui/MatchTimerHud';
import { NotificationStack, WASTED_OVERLAY_TEXT } from '../ui/NotificationStack';
import { computeLogicalViewportSize, detectTouchDevice, shouldRotatePortraitViewport } from '../ui/orientation';
import {
  computeNameTags,
  computeOrbitArrowPositions,
  computeRadarIndicators,
  type RadarIndicator,
} from '../ui/RadarIndicator';
import { buildResultBoardData } from '../ui/ResultBoard';
import {
  computeHeartCount,
  resolveActiveBuffsHud,
  resolveHotbarHud,
  resolveHudRankList,
  resolveVehicleHealthHud,
  ScoreHudManager,
} from '../ui/ScoreHudController';
import { computeScreenPointer, PlayerPointerOverlay, type ScreenPointer, unprojectToHeight } from '../ui/ScreenPointer';
import { ORBIT_ARROW_HEIGHT, WorldHudRenderer } from '../ui/WorldHudRenderer';
import { parseAssetsManifest } from './AssetManifest';
import { createCrowActorSource } from './CrowActorSource';
import { buildSeedReproUrl, formatSeedNotice, resolveMatchSeed } from './DebugSeed';
import { bindNightTuningSliders, buildNightTuningFieldsHtml, readNightTuning } from './NightTuningSettings';
import type { HostLobbySettings } from './StorageService';
import { StorageService } from './StorageService';

const SEL_MAX_GUESTS = '#sel-max-guests';
const SEL_HOST_MODE = '#sel-host-mode';
const SEL_MID_JOIN = '#sel-mid-join';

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

type SirenKind = 'none' | 'police' | 'ambulance';
type HornKind = 'car' | 'truck';

interface NearbyVehicleAudioState {
  sirenType: SirenKind;
  sirenDistance: number;
  hornActive: boolean;
  hornProfile: HornKind;
  hornDistance: number;
  hornPan: number;
  /** 周囲の車両 BGM（曲ごとに最も大きく聞こえる車両） */
  vehicleMusic: VehicleMusicPlayback[];
}

interface HostSessionEntry {
  peerId: string;
  trysteroPeerId: string;
  session: PeerChannelSession;
  guestName?: string;
  guestColorIndex?: number;
  announcedJoin: boolean;
  isSpectator?: boolean;
}

/**
 * 選択肢の selected 属性文字列生成
 * 条件が真の場合に 'selected' を返す。
 * テンプレートリテラル内のネストした三項演算子を回避するために実装。
 * @param cond 選択状態かどうかの真偽値
 * @returns 'selected' または空文字
 */
function selectedAttr(cond: boolean): string {
  return cond ? 'selected' : '';
}

/**
 * 最大ゲスト数セレクト用オプションHTML生成
 * 1〜7名の選択肢HTMLを構築する。
 * showLobbyScreen内のネストした三項演算子とテンプレート複雑度を削減するために実装。
 * @param initialMaxGuests 初期選択されている最大ゲスト数
 * @returns optionタグ群のHTML文字列
 */
function buildMaxGuestOptionsHtml(initialMaxGuests: number): string {
  return [1, 2, 3, 4, 5, 6, 7]
    .map((n) => `<option value="${n}" ${selectedAttr(initialMaxGuests === n)}>${n}名</option>`)
    .join('');
}

/**
 * 開始時間の選択肢のHTML（なし・朝・昼・夜。visual_update_daytime_tokyo_spec §10.1）
 * @param initial 初期選択の開始時間
 * @returns optionタグ群のHTML文字列
 */
function buildStartTimeOptionsHtml(initial: StartTimeSetting): string {
  return START_TIME_OPTIONS.map(
    (v) => `<option value="${v}" ${selectedAttr(initial === v)}>${START_TIME_LABELS[v]}</option>`,
  ).join('');
}

/**
 * バフアイコンHTML生成
 * 1つのアクティブバフ項目をHTML要素へ整形する。
 * updateHud内のネストしたテンプレートリテラルを解消するために実装。
 * @param b バフ表示項目
 * @param b.color 表示色
 * @param b.label ツールチップラベル
 * @param b.symbol 絵文字シンボル
 * @param b.valueText 残り時間等の値テキスト
 * @returns バフ項目のHTML文字列
 */
function formatBuffItemHtml(b: { color: string; label: string; symbol: string; valueText?: string }): string {
  const valSpan = b.valueText ? `<span style="font-size:0.7rem">${b.valueText}</span>` : '';
  return `<div class="hud-buff-item" style="color:${b.color}" title="${b.label}"><span>${b.symbol}</span>${valSpan}</div>`;
}

const HUD_HOTBAR_SELECTOR = '#hud-hotbar';

/** 画面上の矢印で指す他プレイヤーの頭の高さ（足元から）[m] */
const PLAYER_POINTER_HEAD_HEIGHT = 2.2;

/**
 * アプリケーション全体の画面遷移・ゲームループ・P2P同期を統合管理
 */
export class GameApp {
  private storage = new StorageService();
  private input = new InputManager();
  private audio = new AudioEngine();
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

  private scoreHud = new ScoreHudManager();
  private timerHud = new MatchTimerHud();
  private noticeStack = new NotificationStack();
  private floatingPool = new FloatingScorePool();

  private world: WorldState | null = null;
  private localPlayerId = 'p1';
  private rafId: number | null = null;
  private fpsOverlay: FpsGraphOverlay | null = null;
  private fpsKeyHandler: ((e: KeyboardEvent) => void) | null = null;
  private paused = false;
  private v3SceneReadyPromise: Promise<void> = Promise.resolve();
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
  private lastRadioPressed = false;
  /** 吹き飛び中のプレイヤー ID（悲鳴を吹き飛んだ瞬間に 1 回だけ鳴らすため） */
  private readonly blownPlayerIds = new Set<string>();
  /** カーソル位置（描画キャンバスの正規化デバイス座標。未取得なら null） */
  private mouseNdc: { x: number; y: number } | null = null;
  private lastVehicleId: string | null = null;
  private lastRadioSlotMask = 0;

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
   * 処理名: アプリケーション開始
   * 処理概要: 保存済み設定の適用、URLハッシュによるゲスト参加判定、およびハッシュ変更監視の登録を行う。
   * 実装理由: 招待URLからの直接参加と通常のタイトル画面起動を透過的に切り替えるため。
   */
  start(): void {
    this.mountGlobalFullscreenButton();
    const settings = this.storage.loadSettings();
    // 廃止したプリセット（type2 / wasd_direct）は読み替える（shadow_sfx_and_casual_controls_spec §3.1）
    this.input.setPreset(normalizeControlPreset(settings.controlPreset, detectTouchDevice()));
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
     * 処理名: オーディオコンテキスト解除
     * 処理概要: ユーザー操作を契機に Web Audio API の再生制限を解除し横画面ロックを試行する。
     * 実装理由: ブラウザの自動再生ポリシーにより初回ジェスチャまで音声出力がブロックされるため。
     */
    const unlockAudio = () => {
      this.audio.unlock();
      this.tryLockLandscapeOrientation();
    };
    window.addEventListener('touchstart', unlockAudio, { capture: true, passive: true });
    window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
    window.addEventListener('keydown', (e) => {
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
    window.addEventListener('keyup', (e) => {
      this.input.handleKeyUp(e.code);
    });
    window.addEventListener('blur', () => {
      this.touchOverlay.reset();
    });
    window.addEventListener('resize', () => {
      this.updateViewportRotation();
      this.resizeRendererAndCamera();
    });
    window.addEventListener('orientationchange', () => {
      this.updateViewportRotation();
      this.resizeRendererAndCamera();
    });
    /**
     * フルスクリーン変更イベントをハンドラへ転送する
     */
    const onFullscreenChange = () => {
      this.handleFullscreenChange();
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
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
      this.updatePointerNdc(e.clientX, e.clientY, canvas);
      if (e.pointerId === this.touchAimPointerId && this.input.getPreset() === 'casual') {
        this.updateMouseAim();
      }
    });
    canvas.addEventListener('pointerdown', (e) => {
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
    const isTouch = detectTouchDevice();
    const title = isTouch ? '📱 タッチ操作ガイド' : '⌨ キー操作ガイド';
    const pickupItemsHtml = getPickupHelpItems()
      .map(
        (item) =>
          `<div class="controls-help-pickup"><img src="${item.iconUrl}" alt="${item.label}" class="controls-help-pickup-icon" /><div><div class="controls-help-pickup-name">${item.label}</div><div class="controls-help-pickup-desc">${item.description}</div></div></div>`,
      )
      .join('');
    return `
      <div class="controls-help-box">
        <div class="controls-help-title">${title}</div>
        <div class="controls-help-grid">
          ${getControlHelpRows(this.input.getPreset(), isTouch, this.touchOverlay.getControlMode())
            .map(
              ([label, keys]) =>
                `<div class="controls-help-item"><span>${label}</span><span class="controls-help-key">${keys}</span></div>`,
            )
            .join('')}
        </div>
        <div class="controls-help-title" style="margin-top:8px">🎒 マップ設置アイテム</div>
        <div class="controls-help-pickups">${pickupItemsHtml}</div>
      </div>
    `;
  }

  /**
   * 処理名: オーバーレイ消去
   * 処理概要: 現在表示中の画面オーバーレイDOM要素を削除し参照を解放する。
   * 実装理由: 画面遷移時に古いUI要素やイベントリスナーが残留しないようにするため。
   */
  private clearOverlay(): void {
    this.clearResultAutoTimer();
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
    const res = await fetch('./assets/assets_manifest.csv');
    if (!res.ok) {
      throw new Error(`assets_manifest.csv の読込に失敗しました (HTTP ${res.status})`);
    }
    const entries = parseAssetsManifest(await res.text());
    const listHtml = entries
      .map(
        (e) => `<div style="padding:6px 0;border-bottom:1px solid var(--border);font-size:0.78rem">
          <strong>${e.sourceName}</strong> (${e.licenseType}) — ${e.author}
          <div style="color:#94a3b8">${e.notes}</div>
        </div>`,
      )
      .join('');
    const ov = this.createOverlay(`
      <h2 style="margin-bottom:10px">📜 クレジット・ライセンス台帳</h2>
      <div style="max-height:280px;overflow-y:auto;margin-bottom:14px">${listHtml}</div>
      <button id="btn-back" class="btn btn-primary" style="width:100%">← 戻る</button>
    `);
    ov.querySelector('#btn-back')?.addEventListener('click', () => {
      this.lobbyPanel = null;
      this.onGuestLobbyConnected = null;
      this.showTitleScreen();
    });
  }

  /**
   * ロビー画面HTMLの構築
   * ソロ／ホストロビー設定画面のマークアップ文字列を生成する。
   * showLobbyScreenの認知的複雑度とネストした条件式を解消するために実装。
   * @param isMultiplayerHost マルチプレイホストかどうか
   * @param initial 初期設定値（保存済みまたはデフォルト）
   * @param hostName ホストのプレイヤー名
   * @returns ロビー画面のHTML文字列
   */
  private buildLobbyOverlayHtml(isMultiplayerHost: boolean, initial: HostLobbySettings, hostName: string): string {
    const mapOptions = MAPS.map(
      (m) => `<option value="${m.id}" ${selectedAttr(m.id === initial.mapId)}>${m.name}</option>`,
    ).join('');
    const title = isMultiplayerHost ? '📡 ホストロビー設定' : '🚗 マッチ設定（1人 / Bot戦）';
    const hostNameField = isMultiplayerHost
      ? `<div class="field" style="margin-bottom:10px">
           <label>自分のプレイヤー名（フォーカスアウトで反映）</label>
           <input id="inp-host-name" type="text" maxlength="16" value="${hostName}" style="width:100%" />
         </div>`
      : '';
    const hostFields = isMultiplayerHost
      ? `<div class="field">
           <label>最大ゲスト数</label>
           <select id="sel-max-guests">${buildMaxGuestOptionsHtml(initial.maxGuests)}</select>
         </div>
         <div class="field">
           <label>ホスト参加形態</label>
           <select id="sel-host-mode">
             <option value="0" ${selectedAttr(!initial.hostSpectator)}>プレイヤーとして参加</option>
             <option value="1" ${selectedAttr(Boolean(initial.hostSpectator))}>参照モード（観戦のみ）</option>
           </select>
         </div>
         <div class="field">
           <label>途中参加</label>
           <select id="sel-mid-join">
             <option value="0" ${selectedAttr(!initial.allowMidGameJoin)}>OFF（開始後は参照モード）</option>
             <option value="1" ${selectedAttr(Boolean(initial.allowMidGameJoin))}>ON（途中から即時参加）</option>
           </select>
         </div>`
      : '';
    const inviteSection = isMultiplayerHost
      ? `<div id="host-lobby-panel"></div>
         <div id="invite-area" style="margin-bottom:12px">
           <div id="invite-output"></div>
         </div>`
      : '';

    return `
      <h2 style="margin-bottom:12px">${title}</h2>
      ${hostNameField}
      <div class="form-grid">
        <div class="field">
          <label>マップ</label>
          <select id="sel-map">${mapOptions}</select>
        </div>
        <div class="field">
          <label>ゲームモード</label>
          <select id="sel-mode">
            <option value="points" ${selectedAttr(initial.mode === 'points')}>Points（スコア戦）</option>
            <option value="frag" ${selectedAttr(initial.mode === 'frag')}>Frag（キル数戦）</option>
            <option value="tag" ${selectedAttr(initial.mode === 'tag')}>Tag（鬼ごっこ）</option>
          </select>
        </div>
        <div class="field">
          <label>AI Bot 数</label>
          <select id="sel-bots">
            <option value="0" ${selectedAttr(initial.botCount === 0)}>0体（完全ソロ）</option>
            <option value="2" ${selectedAttr(initial.botCount === 2)}>2体</option>
            <option value="3" ${selectedAttr(initial.botCount === 3)}>3体</option>
            <option value="5" ${selectedAttr(initial.botCount === 5)}>5体（フル6人）</option>
          </select>
        </div>
        <div class="field">
          <label>制限時間</label>
          <select id="sel-time">
            <option value="180" ${selectedAttr(initial.timeLimitSec === 180)}>3分</option>
            <option value="300" ${selectedAttr(initial.timeLimitSec === 300)}>5分</option>
            <option value="600" ${selectedAttr(initial.timeLimitSec === 600)}>10分</option>
            <option value="0" ${selectedAttr(initial.timeLimitSec === 0)}>無制限</option>
          </select>
        </div>
        <div class="field">
          <label>警察（手配度）</label>
          <select id="sel-cops">
            <option value="1" ${selectedAttr(initial.copsEnabled)}>ON</option>
            <option value="0" ${selectedAttr(!initial.copsEnabled)}>OFF</option>
          </select>
        </div>
        <div class="field">
          <label>開始時間</label>
          <select id="sel-start-time">${buildStartTimeOptionsHtml(normalizeStartTime(initial.startTime))}</select>
        </div>
        <div class="field">
          <label>勝利規定値</label>
          <input id="inp-target" type="number" value="${initial.targetValue}" min="0" step="1000" />
        </div>
        ${hostFields}
      </div>
      ${inviteSection}
      ${this.buildKeyControlsHelpHtml()}
      <div class="btn-stack">
        <button id="btn-start-match" class="btn btn-primary">▶ ゲーム開始</button>
        <button id="btn-back" class="btn">${isMultiplayerHost ? '🚪 ルームを解散' : '← 戻る'}</button>
      </div>
    `;
  }

  /**
   * 基本ロビー設定の読み取り
   * オーバーレイ内の共通セレクト・入力要素からマッチ基本設定を取得する。
   * 設定読み取り処理を共通化し複雑度を下げるために実装。
   * @param ov ロビーオーバーレイ要素
   * @returns マップ・モード・Bot数・制限時間・警察有無・目標値・開始時間
   */
  private readBaseSetupValues(ov: HTMLDivElement): {
    mapId: MapId;
    mode: GameMode;
    botCount: number;
    timeLimitSec: number;
    copsEnabled: boolean;
    targetValue: number;
    startTime: StartTimeSetting;
  } {
    const mapId = (ov.querySelector('#sel-map') as HTMLSelectElement).value as MapId;
    const mode = (ov.querySelector('#sel-mode') as HTMLSelectElement).value as GameMode;
    const botCount = Number((ov.querySelector('#sel-bots') as HTMLSelectElement).value);
    const timeLimitSec = Number((ov.querySelector('#sel-time') as HTMLSelectElement).value);
    const copsEnabled = (ov.querySelector('#sel-cops') as HTMLSelectElement).value === '1';
    const targetValue = Number((ov.querySelector('#inp-target') as HTMLInputElement).value);
    const startTime = normalizeStartTime((ov.querySelector('#sel-start-time') as HTMLSelectElement | null)?.value);
    return { mapId, mode, botCount, timeLimitSec, copsEnabled, targetValue, startTime };
  }

  /**
   * ホスト用ロビー設定の読み取り
   * オーバーレイからマルチプレイホスト用の全設定値を読み取る。
   * showLobbyScreenとゲスト通知処理の間で設定取得を共有するために実装。
   * @param ov ロビーオーバーレイ要素
   * @returns ロビー設定オブジェクト
   */
  private readHostLobbySettings(ov: HTMLDivElement): LobbyMatchSettings {
    const { mapId, mode, botCount, timeLimitSec, copsEnabled, targetValue, startTime } = this.readBaseSetupValues(ov);
    const mapName = MAPS.find((m) => m.id === mapId)?.name ?? mapId;
    const maxGuests = Number((ov.querySelector(SEL_MAX_GUESTS) as HTMLSelectElement).value);
    const hostSpectator = (ov.querySelector(SEL_HOST_MODE) as HTMLSelectElement).value === '1';
    const allowMidGameJoin = (ov.querySelector(SEL_MID_JOIN) as HTMLSelectElement).value === '1';
    this.allowMidGameJoin = allowMidGameJoin;
    return {
      mapId,
      mapName,
      mode,
      botCount,
      timeLimitSec,
      copsEnabled,
      targetValue,
      maxGuests,
      allowMidGameJoin,
      hostSpectator,
      startTime,
    };
  }

  /**
   * 招待カードHTMLの描画とコピーイベント紐付け
   * ルームID（デフォルト '***' 固定表示＋表示切替ボタン）・IDコピー・URLコピー・QRコード表示ボタンを描画する。
   * setupHostLobbyControlsのネストを減らすために実装。
   * @param out 出力先コンテナ要素
   * @param roomId ルームID
   * @param url 招待URL
   * @param qrDataUrl QRコードDataURL
   */
  private renderLobbyInviteCard(out: HTMLDivElement, roomId: string, url: string, qrDataUrl: string): void {
    const maskedRoomId = '*'.repeat(roomId.length);
    out.innerHTML = `
      <div class="invite-card" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border)">
        <div class="field" style="margin-bottom:8px">
          <label>ルームID</label>
          <div style="display:flex;gap:6px;align-items:center">
            <input id="inp-room-id-out" style="flex:1;min-width:120px;font-family:monospace;font-size:1.1rem;font-weight:700;letter-spacing:0.15em;text-align:center" readonly value="${maskedRoomId}" />
            <button id="btn-toggle-room-id" class="btn" type="button" style="white-space:nowrap">👁️ 表示</button>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
          <button id="btn-copy-room-id" class="btn" type="button" style="flex:1;white-space:nowrap">📋 IDコピー</button>
          <button id="btn-copy-invite" class="btn btn-copy-invite" type="button" style="flex:1;white-space:nowrap">📋 URLコピー</button>
          <button id="btn-toggle-qr" class="btn" type="button" style="flex:1;white-space:nowrap">📱 QRコード</button>
        </div>
        <div id="invite-qr-box" class="qr-box" hidden>
          <img src="${qrDataUrl}" alt="Invite QR" />
          <div style="font-size:0.75rem">
            このルームIDまたはURLを共有すると、複数人がそのまま参加できます（アンサーコード不要）
          </div>
        </div>
      </div>
    `;

    let roomIdVisible = false;
    const roomIdInput = out.querySelector('#inp-room-id-out') as HTMLInputElement;
    const toggleRoomBtn = out.querySelector('#btn-toggle-room-id') as HTMLButtonElement;
    toggleRoomBtn.addEventListener('click', () => {
      roomIdVisible = !roomIdVisible;
      roomIdInput.value = roomIdVisible ? roomId : maskedRoomId;
      toggleRoomBtn.textContent = roomIdVisible ? '🙈 非表示' : '👁️ 表示';
    });

    const copyRoomBtn = out.querySelector('#btn-copy-room-id') as HTMLButtonElement;
    copyRoomBtn.addEventListener('click', () => {
      void this.copyWithFeedback(roomId, copyRoomBtn, roomIdInput);
    });

    const copyInviteBtn = out.querySelector('#btn-copy-invite') as HTMLButtonElement;
    copyInviteBtn.addEventListener('click', () => {
      void this.copyWithFeedback(url, copyInviteBtn);
    });

    const qrBox = out.querySelector('#invite-qr-box') as HTMLDivElement;
    const toggleQrBtn = out.querySelector('#btn-toggle-qr') as HTMLButtonElement;
    toggleQrBtn.addEventListener('click', () => {
      qrBox.hidden = !qrBox.hidden;
      toggleQrBtn.textContent = qrBox.hidden ? '📱 QRコード' : '🙈 QRを隠す';
    });
  }

  /**
   * 試合中の途中参加ゲスト処理
   * 試合進行中に接続してきたゲストをワールドへ追加または観戦モードとして開始通知する。
   * handleHostGuestMessageのネスト深度と認知的複雑度を下げるために実装。
   * @param hostSession 対象ゲストのホストセッション情報
   */
  private handleMidGameGuestJoin(hostSession: HostSessionEntry): void {
    if (!this.matchInProgress || !this.world || !this.activeMatchConfig) return;
    const { session } = hostSession;

    if (!hostSession.isSpectator && !this.world.players.has(hostSession.peerId)) {
      const joinedPlayer = this.world.addPlayer(
        hostSession.peerId,
        hostSession.guestName ?? `Guest-${hostSession.peerId}`,
        false,
        hostSession.guestColorIndex,
      );
      /**
       * 処理名: ゲスト入力パケット受信処理
       * 処理概要: 途中参加したゲストのバイナリ入力パケットをデコードしワールドへ適用する。
       * 実装理由: 途中参加プレイヤーの操作をホスト側シミュレーションに即座に反映させるため。
       * @param stateEv メッセージイベント
       */
      session.stateChannel.onmessage = (stateEv) => {
        if (stateEv.data instanceof ArrayBuffer) {
          this.world?.applyInput(hostSession.peerId, decodeInputPacket(stateEv.data));
        }
      };
      const joinedInfo: MatchPlayerInfo = {
        id: joinedPlayer.id,
        name: joinedPlayer.name,
        isBot: false,
        colorIndex: joinedPlayer.colorIndex,
      };
      for (const other of this.hostSessions) {
        if (other !== hostSession && other.session.eventChannel.readyState === 'open') {
          other.session.eventChannel.send(JSON.stringify({ type: 'player_joined', player: joinedInfo }));
        }
      }
    }

    const isSpectator = Boolean(hostSession.isSpectator);
    this.sendMatchSeed(session.eventChannel);
    session.eventChannel.send(
      JSON.stringify({
        type: 'match_start',
        config: this.activeMatchConfig,
        peerId: hostSession.peerId,
        isSpectator,
        guestCount: this.hostSessions.filter((hs) => !hs.isSpectator).length,
        players: this.buildMatchPlayersPayload(),
      }),
    );
    if (!isSpectator) {
      session.eventChannel.send(JSON.stringify({ type: 'world_sync', payload: buildWorldSyncPayload(this.world) }));
    }
  }

  /**
   * 試合中のゲスト退出処理
   * ゲストが「ゲームを終わる」や切断により試合から抜けた際、ワールドとプレイヤーリストから削除しキルログへ通知する。
   * 退出時の即時リスト削除と全プレイヤーへの退出通知を統一するため。
   * @param hostSession 退出したゲストのホストセッション情報
   */
  private handleGuestMatchDeparture(hostSession: HostSessionEntry): void {
    if (!this.world) return;
    const removedPlayer = this.world.removePlayer(hostSession.peerId);
    if (!removedPlayer) return;
    const guestName = hostSession.guestName ?? removedPlayer.name ?? hostSession.peerId;
    const noticeText = `${guestName} が退出しました`;
    this.noticeStack.pushCenterNotice(noticeText, 'kill');
    this.sendToOpenGuests({ type: 'HUD_NOTICE', kind: 'kill', text: noticeText }, hostSession.peerId);
    this.sendToOpenGuests({ type: 'PLAYER_LEFT', peerId: hostSession.peerId }, hostSession.peerId);
  }

  /**
   * ホスト側ゲストイベントメッセージ処理
   * ゲストから受信したプロフィール更新やチャットメッセージを処理し、必要に応じ途中参加を案内する。
   * onmessageコールバックの認知的複雑度を10以下に抑えるために実装。
   * @param ov ロビーオーバーレイ要素
   * @param hostSession 送信元ゲストセッション
   * @param rawData 受信したJSON文字列
   * @param syncParticipants 参加者一覧同期コールバック
   * @param broadcastSystemMessage システムメッセージ配信コールバック
   * @param broadcastLobbyChat ロビーチャット配信コールバック
   */
  private handleHostGuestMessage(
    ov: HTMLDivElement,
    hostSession: HostSessionEntry,
    rawData: unknown,
    syncParticipants: () => void,
    broadcastSystemMessage: (text: string) => void,
    broadcastLobbyChat: (chatMsg: LobbyChatMessage) => void,
  ): void {
    try {
      const msg = JSON.parse(rawData as string) as Record<string, unknown>;
      if (msg.type === 'guest_profile') {
        this.applyHostGuestProfileMessage(ov, hostSession, msg, syncParticipants, broadcastSystemMessage);
      } else if (msg.type === 'player_ready') {
        const readyPlayer = this.world?.players.get(hostSession.peerId);
        if (readyPlayer) {
          readyPlayer.loading = false;
        }
      } else if (msg.type === 'guest_left_game') {
        this.handleGuestMatchDeparture(hostSession);
      } else if (msg.type === 'lobby_chat' && typeof msg.text === 'string' && msg.text.trim()) {
        const gColorIdx = hostSession.guestColorIndex ?? 1;
        broadcastLobbyChat({
          senderId: hostSession.peerId,
          senderName: hostSession.guestName ?? `Guest-${hostSession.peerId}`,
          colorHex: PLAYER_COLORS[gColorIdx % PLAYER_COLORS.length],
          text: msg.text.trim(),
        });
      }
    } catch {
      // ignore invalid event payload
    }
  }

  /**
   * ゲストプロフィール更新メッセージ適用
   * 受信した名前・カラーをセッションへ反映し、ロビー設定同期と途中参加案内を行う。
   * handleHostGuestMessageの認知的複雑度を10以下に抑えるために実装。
   * @param ov ロビーオーバーレイ要素
   * @param hostSession 対象ゲストセッション
   * @param msg 受信メッセージ
   * @param syncParticipants 参加者一覧同期コールバック
   * @param broadcastSystemMessage システムメッセージ配信コールバック
   */
  private applyHostGuestProfileMessage(
    ov: HTMLDivElement,
    hostSession: HostSessionEntry,
    msg: Record<string, unknown>,
    syncParticipants: () => void,
    broadcastSystemMessage: (text: string) => void,
  ): void {
    const update = applyGuestProfileUpdate(
      {
        peerId: hostSession.peerId,
        guestName: hostSession.guestName,
        announcedJoin: hostSession.announcedJoin,
      },
      { name: msg.name as string | undefined, colorIndex: msg.colorIndex as number | undefined },
    );
    hostSession.guestName = update.guestName;
    hostSession.announcedJoin = update.announcedJoin;
    if (typeof msg.colorIndex === 'number') {
      hostSession.guestColorIndex = msg.colorIndex;
    }
    syncParticipants();
    if (!hostSession.isSpectator) {
      hostSession.session.eventChannel.send(
        JSON.stringify({ type: 'lobby_settings', settings: this.readHostLobbySettings(ov) }),
      );
    }
    if (update.systemMessage) {
      broadcastSystemMessage(update.systemMessage);
    }
    this.handleMidGameGuestJoin(hostSession);
  }

  /**
   * ホストロビー制御のセットアップ
   * 参加者パネル・チャット・設定同期・ルーム生成とゲスト待受を初期化する。
   * showLobbyScreenの認知的複雑度を大幅に削減するために実装。
   * @param ov ロビーオーバーレイ要素
   * @param initialHostName 初期ホスト名
   * @param profileColorIndex ホストのカラーインデックス
   */
  private setupHostLobbyControls(ov: HTMLDivElement, initialHostName: string, profileColorIndex: number): void {
    let hostName = initialHostName;
    const lobbyPanelEl = ov.querySelector('#host-lobby-panel') as HTMLDivElement;
    const lobbyPanel = new LobbyRoomPanel();
    this.lobbyPanel = lobbyPanel;

    /**
     * 処理名: ロビー設定同期
     * 処理概要: UI上のホスト設定を読み取り、ローカルストレージ保存と全ゲストへの配信を行う。
     * 実装理由: ホストが変更したルール設定を全参加者の画面へリアルタイム反映するため。
     */
    const syncLobbySettings = () => {
      const settings = this.readHostLobbySettings(ov);
      this.storage.saveHostLobbySettings({
        mapId: settings.mapId,
        mode: settings.mode,
        botCount: settings.botCount,
        timeLimitSec: settings.timeLimitSec,
        copsEnabled: settings.copsEnabled,
        targetValue: settings.targetValue,
        maxGuests: settings.maxGuests,
        hostSpectator: Boolean(settings.hostSpectator),
        allowMidGameJoin: Boolean(settings.allowMidGameJoin),
        startTime: normalizeStartTime(settings.startTime),
      });
      for (const hs of this.hostSessions) {
        if (hs.session.eventChannel.readyState === 'open') {
          hs.session.eventChannel.send(JSON.stringify({ type: 'lobby_settings', settings }));
        }
      }
    };

    /**
     * 処理名: 参加者一覧同期
     * 処理概要: ホストと接続中ゲストの参加者リストを構築し、自画面と全ゲストへ同期する。
     * 実装理由: 入退出や名前変更の結果をロビー参加者パネルに最新表示するため。
     */
    const syncParticipants = () => {
      const hostSpectator = (ov.querySelector(SEL_HOST_MODE) as HTMLSelectElement | null)?.value === '1';
      const participants: LobbyParticipant[] = [
        {
          id: 'p1',
          name: hostSpectator ? `${hostName} (参照)` : hostName,
          colorIndex: profileColorIndex,
          role: 'host',
        },
      ];
      for (const hs of this.hostSessions) {
        if (hs.session.eventChannel.readyState === 'open') {
          participants.push({
            id: hs.peerId,
            name: hs.guestName ?? `Guest-${hs.peerId}`,
            colorIndex: hs.guestColorIndex ?? 1,
            role: 'guest',
          });
        }
      }
      lobbyPanel.setParticipants(participants);
      for (const hs of this.hostSessions) {
        if (hs.session.eventChannel.readyState === 'open') {
          hs.session.eventChannel.send(JSON.stringify({ type: 'lobby_players', players: participants }));
        }
      }
    };

    /**
     * 処理名: ロビーチャット配信
     * 処理概要: チャットメッセージをホスト自身のパネルに追加し、全ゲストへ送信する。
     * 実装理由: ホスト経由のスター型通信で全参加者へ同一のチャット履歴を共有するため。
     * @param chatMsg 配信するチャットメッセージ
     */
    const broadcastLobbyChat = (chatMsg: LobbyChatMessage) => {
      lobbyPanel.addChatMessage(chatMsg);
      for (const hs of this.hostSessions) {
        if (hs.session.eventChannel.readyState === 'open') {
          hs.session.eventChannel.send(JSON.stringify({ type: 'lobby_chat', ...chatMsg }));
        }
      }
    };

    /**
     * 処理名: システムメッセージ配信
     * 処理概要: システム通知用のチャットメッセージを生成して全参加者へ配信する。
     * 実装理由: 入退出・名前変更・キックなどのイベントをチャット欄で分かりやすく通知するため。
     * @param text 通知メッセージ本文
     */
    const broadcastSystemMessage = (text: string) => {
      broadcastLobbyChat({
        senderId: 'system',
        senderName: 'システム',
        colorHex: '#22c55e',
        text,
        isSystem: true,
      });
    };

    /**
     * 処理名: ゲストキック処理
     * 処理概要: 指定ピアIDのゲストへキック通知を送り、セッション削除・切断・参加者同期を行う。
     * 実装理由: ホストが不要な参加者や荒らしをルームから排除できるようにするため。
     * @param targetPeerId キック対象のピアID
     */
    const kickGuestById = (targetPeerId: string) => {
      const idx = this.hostSessions.findIndex((hs) => hs.peerId === targetPeerId);
      if (idx < 0) return;
      const target = this.hostSessions[idx];
      const targetName = target.guestName ?? target.peerId;
      if (target.session.eventChannel.readyState === 'open') {
        target.session.eventChannel.send(JSON.stringify({ type: 'kicked', reason: 'ホストによりキックされました。' }));
      }
      this.hostSessions.splice(idx, 1);
      this.activeRoom?.kickPeer?.(target.trysteroPeerId);
      syncParticipants();
      broadcastSystemMessage(`${targetName} がホストによりキックされました。`);
    };

    lobbyPanel.mount(
      lobbyPanelEl,
      (text) => {
        const hostColor = PLAYER_COLORS[profileColorIndex % PLAYER_COLORS.length];
        broadcastLobbyChat({ senderId: 'p1', senderName: hostName, colorHex: hostColor, text });
      },
      { onKick: kickGuestById },
    );
    syncParticipants();

    const hostNameInput = ov.querySelector('#inp-host-name') as HTMLInputElement;
    /**
     * 処理名: ホスト名変更適用
     * 処理概要: 入力欄の新しいホスト名を検証・保存し、参加者一覧とシステム通知を更新する。
     * 実装理由: ロビー内でホストが自身の表示名を即座に変更できるようにするため。
     */
    const applyHostRename = () => {
      const nextName = hostNameInput.value.trim().slice(0, 16);
      if (!nextName || nextName === hostName) {
        hostNameInput.value = hostName;
        return;
      }
      const prevName = hostName;
      hostName = nextName;
      const latestProfile = this.storage.loadProfile();
      this.storage.saveProfile({ ...latestProfile, name: nextName });
      syncParticipants();
      broadcastSystemMessage(`${prevName} が名前を ${nextName} に変更しました。`);
    };
    hostNameInput.addEventListener('blur', applyHostRename);
    hostNameInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        hostNameInput.blur();
      }
    });

    [
      '#sel-map',
      '#sel-mode',
      '#sel-bots',
      '#sel-time',
      '#sel-cops',
      '#inp-target',
      SEL_MAX_GUESTS,
      SEL_HOST_MODE,
      SEL_MID_JOIN,
    ].forEach((selector) => {
      ov.querySelector(selector)?.addEventListener('change', () => {
        syncLobbySettings();
        if (selector === SEL_HOST_MODE) syncParticipants();
      });
    });

    const out = ov.querySelector('#invite-output') as HTMLDivElement;
    let guestSeq = this.hostSessions.length;

    /**
     * 処理名: ホストルーム開設
     * 処理概要: 既存ルームを閉じた上で新規ルームIDと招待QRを生成し、ゲスト待受を開始する。
     * 実装理由: 招待URLの共有による複数人P2Pマッチングを初期化するため。
     */
    const openHostRoom = async () => {
      if (this.activeRoom) {
        await this.activeRoom.leave();
        this.activeRoom = null;
      }
      this.hostSessions = [];
      syncParticipants();

      const roomId = generateRoomId(6);
      const url = buildInviteUrl(window.location.href, roomId);
      const qrDataUrl = await QRCode.toDataURL(url, { width: 140, margin: 1 });
      this.activeRoomId = roomId;
      this.activeInviteUrl = url;
      this.activeQrDataUrl = qrDataUrl;

      this.renderLobbyInviteCard(out, roomId, url, qrDataUrl);

      this.activeRoom = createHostRoom(roomId, {
        /**
         * 処理名: ゲスト参加時ハンドラ
         * 処理概要: 定員や途中参加可否を判定し、許可されたゲストのセッションを登録して設定を送信する。
         * 実装理由: 定員超過や途中参加禁止時の入室制御と初期同期を確実に行うため。
         * @param trysteroPeerId P2P接続元ピアID
         * @param session 確立されたデータチャネルセッション
         */
        onGuestJoin: (trysteroPeerId, session) => {
          const currentSettings = this.readHostLobbySettings(ov);
          const activePlayerGuests = this.hostSessions.filter((hs) => !hs.isSpectator).length;
          const joinCheck = canAcceptGuestJoin(
            activePlayerGuests,
            currentSettings.maxGuests,
            this.matchInProgress,
            this.allowMidGameJoin,
          );
          if (!joinCheck.allowed) {
            if (session.eventChannel.readyState === 'open') {
              session.eventChannel.send(
                JSON.stringify({ type: 'room_full', reason: joinCheck.reason ?? 'ルームが満員です。' }),
              );
            }
            this.activeRoom?.kickPeer?.(trysteroPeerId);
            return;
          }

          const peerId = `guest_${++guestSeq}`;
          const hostSession: HostSessionEntry = {
            peerId,
            trysteroPeerId,
            session,
            announcedJoin: false,
            isSpectator: joinCheck.asSpectator,
          };
          /**
           * 処理名: ゲストイベント受信処理
           * 処理概要: ゲストのデータチャネルから受信したメッセージをホスト側ハンドラへ委譲する。
           * 実装理由: ゲストのプロフィール更新やロビーチャットを処理するため。
           * @param ev メッセージイベント
           */
          session.eventChannel.onmessage = (ev) => {
            this.handleHostGuestMessage(
              ov,
              hostSession,
              ev.data,
              syncParticipants,
              broadcastSystemMessage,
              broadcastLobbyChat,
            );
          };

          this.hostSessions.push(hostSession);
          if (!joinCheck.asSpectator) {
            session.eventChannel.send(JSON.stringify({ type: 'lobby_settings', settings: currentSettings }));
          }
          syncParticipants();
        },
        /**
         * 処理名: ゲスト退出時ハンドラ
         * 処理概要: 退出したゲストをセッション一覧から削除し、参加者一覧更新と退出通知を行う。
         * 実装理由: 切断されたゲストがロビーや送信対象に残り続けるのを防ぐため。
         * @param trysteroPeerId 退出したゲストのP2PピアID
         */
        onGuestLeave: (trysteroPeerId) => {
          const idx = this.hostSessions.findIndex((hs) => hs.trysteroPeerId === trysteroPeerId);
          if (idx >= 0) {
            const removed = this.hostSessions[idx];
            this.hostSessions.splice(idx, 1);
            this.handleGuestMatchDeparture(removed);
            syncParticipants();
            if (removed.announcedJoin) {
              broadcastSystemMessage(`${removed.guestName ?? removed.peerId} が退出しました。`);
            }
          }
        },
      });
    };

    if (this.activeRoom && this.activeRoomId && this.activeInviteUrl && this.activeQrDataUrl) {
      this.renderLobbyInviteCard(out, this.activeRoomId, this.activeInviteUrl, this.activeQrDataUrl);
      syncLobbySettings();
      syncParticipants();
    } else {
      void openHostRoom();
    }
  }

  /**
   * 処理名: ロビー画面表示
   * 処理概要: ソロ対戦またはマルチホスト用のルール設定・招待・参加者管理画面を描画する。
   * 実装理由: 試合開始前にマップ・モード・参加メンバーを準備するため。
   * @param isMultiplayerHost マルチプレイホストモードか否か
   */
  private showLobbyScreen(isMultiplayerHost: boolean): void {
    this.isMultiplayerHost = isMultiplayerHost;
    const profile = this.storage.loadProfile();
    const hostSaved = isMultiplayerHost ? this.storage.loadHostLobbySettings() : null;
    const initial: HostLobbySettings = hostSaved ?? {
      mapId: profile.lastMapId,
      mode: 'points',
      botCount: 2,
      timeLimitSec: 300,
      copsEnabled: true,
      targetValue: 50000,
      maxGuests: 5,
      hostSpectator: false,
      allowMidGameJoin: false,
      startTime: DEFAULT_START_TIME,
    };

    const ov = this.createOverlay(this.buildLobbyOverlayHtml(isMultiplayerHost, initial, profile.name));
    void loadMapCatalog().then((catalog) => {
      const sel = ov.querySelector('#sel-map') as HTMLSelectElement | null;
      if (!sel) return;
      const prev = sel.value || initial.mapId;
      sel.innerHTML = catalog
        .map((m) => `<option value="${m.id}" ${selectedAttr(m.id === prev)}>${m.name}</option>`)
        .join('');
    });

    if (isMultiplayerHost) {
      this.setupHostLobbyControls(ov, profile.name, profile.colorIndex);
    }

    ov.querySelector('#btn-start-match')?.addEventListener('click', () => {
      const { mapId, mode, botCount, timeLimitSec, copsEnabled, targetValue, startTime } = this.readBaseSetupValues(ov);
      const hostSpectator =
        isMultiplayerHost && (ov.querySelector(SEL_HOST_MODE) as HTMLSelectElement | null)?.value === '1';
      this.allowMidGameJoin =
        isMultiplayerHost && (ov.querySelector(SEL_MID_JOIN) as HTMLSelectElement | null)?.value === '1';

      const activeGuestsCount = this.hostSessions.filter((hs) => !hs.isSpectator).length;
      if (hostSpectator && botCount === 0 && activeGuestsCount === 0) {
        alert('参照モードでは、ゲスト1名以上または AI Bot 1体以上が必要です。');
        return;
      }
      if (mode === 'tag' && botCount + activeGuestsCount + (hostSpectator ? 0 : 1) < 2) {
        alert('Tagモードは最低2名のプレイヤーが必要です。');
        return;
      }

      this.storage.saveProfile({ ...profile, lastMapId: mapId });
      if (isMultiplayerHost) {
        const maxGuests = Number((ov.querySelector(SEL_MAX_GUESTS) as HTMLSelectElement).value);
        this.storage.saveHostLobbySettings({
          mapId,
          mode,
          botCount,
          timeLimitSec,
          copsEnabled,
          targetValue,
          maxGuests,
          hostSpectator,
          allowMidGameJoin: this.allowMidGameJoin,
          startTime,
        });
      }
      this.startMatchAsHost(
        { mode, mapId, targetValue, timeLimitSec, copsEnabled, maxWantedLevel: 4, startTime },
        botCount,
        hostSpectator,
      );
    });

    ov.querySelector('#btn-back')?.addEventListener('click', () => {
      this.lobbyPanel = null;
      this.onGuestLobbyConnected = null;
      this.hostSessions = [];
      if (this.activeRoom) {
        void this.activeRoom.leave();
        this.activeRoom = null;
      }
      this.showTitleScreen();
    });
  }

  /**
   * ゲスト参加画面のホスト切断時処理
   * ステータス表示とロビーチャットへ切断メッセージを出力し、「ルームに参加」ボタンとID入力欄を再有効化する。
   * showGuestJoinScreenの複雑度を抑え、テストからも直接検証できるように分離。
   * @param statusEl ステータス表示要素
   * @param joinBtn ルームに参加ボタン
   * @param roomInput ルームID入力欄
   */
  private handleGuestHostDisconnected(
    statusEl: HTMLDivElement,
    joinBtn: HTMLButtonElement,
    roomInput: HTMLInputElement,
  ): void {
    statusEl.innerHTML = '<p style="font-size:0.8rem;color:#f87171">ホストから切断されました。</p>';
    this.lobbyPanel?.addSystemMessage('ホストから切断されました。');
    joinBtn.hidden = false;
    roomInput.readOnly = false;
    this.guestStateChannel = null;
    this.guestEventChannel = null;
    this.isGuest = false;
  }

  /**
   * 処理名: ゲスト参加画面表示
   * 処理概要: ルームID入力・名前変更・接続状態・ロビーチャットを表示するゲスト参加画面を描画する。
   * 実装理由: ゲストがホストのルームへP2P接続し、開始までの待機と交流を行えるようにするため。
   * @param prefillRoomId 初期入力するルームID（URLハッシュ等から取得）
   * @param alreadyConnected 既にホストへ接続済みかどうか
   */
  private showGuestJoinScreen(prefillRoomId: string, alreadyConnected = false): void {
    const profile = this.storage.loadProfile();
    let rawRoomId = prefillRoomId;
    let roomIdVisible = false;
    /**
     * ルームID文字列のマスク変換
     * @param val 元のルームID文字列
     * @returns 文字数分の `*` 文字列
     */
    const maskRoomValue = (val: string) => '*'.repeat(val.length);

    const ov = this.createOverlay(`
      <h2 style="margin-bottom:12px">🔗 ルームに参加（P2P）</h2>
      <div class="field" style="margin-bottom:10px">
        <label>自分のプレイヤー名（フォーカスアウトで反映）</label>
        <input id="inp-guest-name" type="text" maxlength="16" value="${profile.name}" style="width:100%" />
      </div>
      <div class="field" style="margin-bottom:10px">
        <label>ホストからのルームID（または招待URL）</label>
        <div style="display:flex;gap:6px;align-items:center">
          <input id="inp-room-id" type="text" placeholder="例: K7M2P9 または #room=K7M2P9 URL" value="${maskRoomValue(prefillRoomId)}" ${alreadyConnected ? 'readonly' : ''} style="flex:1;min-width:120px;font-family:monospace;font-size:1rem;letter-spacing:0.08em" />
          <button id="btn-toggle-join-room-id" class="btn" type="button" style="white-space:nowrap">👁️ 表示</button>
        </div>
      </div>
      <button id="btn-join-room" class="btn btn-primary" style="width:100%;margin-bottom:10px" ${alreadyConnected ? 'hidden' : ''}>🚪 ルームに参加</button>
      <div id="join-status"></div>
      <div id="guest-room-settings" style="display:none;margin-top:8px"></div>
      <div id="guest-lobby-panel" style="display:none;margin-top:10px"></div>
      ${this.buildKeyControlsHelpHtml()}
      <button id="btn-back" class="btn" style="width:100%;margin-top:8px">🏠 タイトルへ戻る</button>
    `);

    const guestPanelEl = ov.querySelector('#guest-lobby-panel') as HTMLDivElement;
    const settingsPanelEl = ov.querySelector('#guest-room-settings') as HTMLDivElement;
    const statusEl = ov.querySelector('#join-status') as HTMLDivElement;
    const roomInput = ov.querySelector('#inp-room-id') as HTMLInputElement;
    const toggleRoomBtn = ov.querySelector('#btn-toggle-join-room-id') as HTMLButtonElement;
    const joinBtn = ov.querySelector('#btn-join-room') as HTMLButtonElement;
    const guestNameInput = ov.querySelector('#inp-guest-name') as HTMLInputElement;

    roomInput.addEventListener('input', () => {
      if (roomIdVisible) {
        rawRoomId = roomInput.value;
        return;
      }
      const cur = roomInput.value;
      const unmasked = cur.replace(/\*/g, '');
      if (unmasked.length > 0) {
        rawRoomId = unmasked;
      } else if (cur.length < rawRoomId.length) {
        rawRoomId = rawRoomId.slice(0, cur.length);
      }
      roomInput.value = maskRoomValue(rawRoomId);
    });

    toggleRoomBtn.addEventListener('click', () => {
      roomIdVisible = !roomIdVisible;
      roomInput.value = roomIdVisible ? rawRoomId : maskRoomValue(rawRoomId);
      toggleRoomBtn.textContent = roomIdVisible ? '🙈 非表示' : '👁️ 表示';
    });

    /**
     * 処理名: ゲスト名変更適用
     * 処理概要: 入力された名前を検証・保存し、接続中であればホストへプロフィール更新を送信する。
     * 実装理由: ロビー待機中にゲストが自身の表示名を変更できるようにするため。
     */
    const applyGuestRename = () => {
      const nextName = guestNameInput.value.trim().slice(0, 16);
      const latest = this.storage.loadProfile();
      if (!nextName) {
        guestNameInput.value = latest.name;
        return;
      }
      if (nextName !== latest.name) {
        this.storage.saveProfile({ ...latest, name: nextName });
      }
      if (this.guestEventChannel?.readyState === 'open') {
        this.guestEventChannel.send(
          JSON.stringify({
            type: 'guest_profile',
            name: nextName,
            colorIndex: latest.colorIndex,
          }),
        );
      }
    };
    guestNameInput.addEventListener('blur', applyGuestRename);
    guestNameInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        guestNameInput.blur();
      }
    });

    const lobbyPanel = new LobbyRoomPanel();
    this.lobbyPanel = lobbyPanel;
    lobbyPanel.mount(guestPanelEl, (text) => {
      if (this.guestEventChannel?.readyState === 'open') {
        this.guestEventChannel.send(JSON.stringify({ type: 'lobby_chat', text }));
      }
    });
    if (alreadyConnected) {
      statusEl.innerHTML =
        '<p style="font-size:0.82rem;color:#4ade80">✅ ホストに接続中！次のゲーム開始を待機中...</p>';
      guestPanelEl.style.display = 'block';
    }
    /**
     * 処理名: ゲスト接続完了コールバック
     * 処理概要: ホスト接続完了メッセージを表示し、ロビーチャットパネルを有効化する。
     * 実装理由: ゲストにP2P接続成功を視覚的にフィードバックするため。
     */
    this.onGuestLobbyConnected = () => {
      statusEl.innerHTML =
        '<p style="font-size:0.82rem;color:#4ade80">✅ ホストに接続しました！ゲーム開始を待機中...</p>';
      joinBtn.hidden = true;
      roomInput.readOnly = true;
      guestPanelEl.style.display = 'block';
      lobbyPanel.addSystemMessage('ホストとの接続に成功しました！ロビーチャットが利用できます。');
    };
    /**
     * 処理名: ゲスト設定受信コールバック
     * 処理概要: ホストから受信したロビー設定を整形して画面に表示する。
     * 実装理由: ゲストが試合開始前にマップやルール設定を確認できるようにするため。
     * @param settings ホストから受信したマッチ設定
     */
    this.onGuestSettingsReceived = (settings) => {
      const rows = formatLobbySettingsRows(settings);
      settingsPanelEl.style.display = 'block';
      settingsPanelEl.innerHTML = `
        <div class="lobby-section-title">現在のゲーム設定</div>
        <div class="lobby-settings-summary">
          ${rows.map((r) => `<div><span style="color:#94a3b8">${r.label}:</span> <strong>${r.value}</strong></div>`).join('')}
        </div>
      `;
    };
    /**
     * 処理名: ゲストキック受信コールバック
     * 処理概要: キック理由を表示してパネルを隠し、ルームから退出する。
     * 実装理由: ホストにキックされたゲストへ理由を通知し接続をクリーンアップするため。
     * @param reason キック理由の文字列
     */
    this.onGuestKicked = (reason) => {
      statusEl.innerHTML = `<p style="font-size:0.85rem;color:#f87171">⛔ ${reason}</p>`;
      guestPanelEl.style.display = 'none';
      settingsPanelEl.style.display = 'none';
      joinBtn.hidden = false;
      roomInput.readOnly = false;
      if (this.activeRoom) {
        void this.activeRoom.leave();
        this.activeRoom = null;
      }
    };

    /**
     * 処理名: ルーム接続処理
     * 処理概要: 入力されたルームIDを正規化し、既存接続を切断した上でホストルームへ参加する。
     * 実装理由: 招待URLまたは手入力IDからP2Pデータチャネル接続を確立するため。
     */
    const connectToRoom = async () => {
      let raw = rawRoomId.trim();
      if (raw.includes('#room=')) {
        raw = raw.split('#room=')[1];
      }
      const roomId = normalizeRoomId(raw);
      if (!roomId) {
        statusEl.innerHTML = '<p style="font-size:0.8rem;color:#f87171">ルームIDを入力してください。</p>';
        return;
      }
      this.activeRoomId = roomId;
      if (this.activeRoom) {
        await this.activeRoom.leave();
        this.activeRoom = null;
      }
      statusEl.innerHTML = `<p style="font-size:0.8rem">ルーム <b>${roomId}</b> に接続中...（アンサーコード不要）</p>`;
      this.activeRoom = joinGuestRoom(roomId, {
        /**
         * 処理名: ホスト接続完了ハンドラ
         * 処理概要: ホストとの状態・イベントデータチャネルを保持し、ゲスト受信処理を開始する。
         * 実装理由: ホストからの設定同期・試合開始通知を受け取れる状態にするため。
         * @param stateCh 状態同期用データチャネル
         * @param eventCh イベント送受信用データチャネル
         */
        onHostConnected: (stateCh, eventCh) => {
          this.guestStateChannel = stateCh;
          this.guestEventChannel = eventCh;
          this.isGuest = true;
          this.setupGuestReceivers();
        },
        /**
         * 処理名: ホスト切断時ハンドラ
         * 処理概要: ホストから切断された旨を画面のステータス欄とチャットへ表示し、再参加可能にする。
         * 実装理由: 通信断が発生したことをユーザーへ明示し再接続できるようにするため。
         */
        onHostDisconnected: () => {
          this.handleGuestHostDisconnected(statusEl, joinBtn, roomInput);
        },
      });
    };

    ov.querySelector('#btn-join-room')?.addEventListener('click', () => {
      void connectToRoom();
    });

    ov.querySelector('#btn-back')?.addEventListener('click', () => {
      this.lobbyPanel = null;
      this.onGuestLobbyConnected = null;
      this.onGuestSettingsReceived = null;
      this.onGuestKicked = null;
      if (this.activeRoom) {
        void this.activeRoom.leave();
        this.activeRoom = null;
      }
      this.showTitleScreen();
    });
  }

  /**
   * 処理名: フィードバック付きコピー処理
   * 処理概要: 文字列をクリップボードへコピーし、ボタンラベルを一時的に完了表示へ変更する。
   * 実装理由: Clipboard API非対応環境へのフォールバックとコピー成否の視覚的フィードバックを提供するため。
   * @param text コピー対象の文字列
   * @param button 表示を更新するボタン要素
   * @param inputEl フォールバック選択に使用する入力要素
   */
  private async copyWithFeedback(
    text: string,
    button: HTMLButtonElement,
    inputEl?: HTMLInputElement | HTMLTextAreaElement,
  ): Promise<void> {
    const prevLabel = button.textContent ?? 'コピー';
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else if (inputEl) {
        inputEl.focus();
        inputEl.select();
        document.execCommand('copy');
      }
      button.textContent = '✅ コピー済み';
    } catch {
      if (inputEl) {
        inputEl.focus();
        inputEl.select();
        document.execCommand('copy');
        button.textContent = '✅ コピー済み';
      }
    }
    window.setTimeout(() => {
      button.textContent = prevLabel;
    }, 1500);
  }

  /**
   * 設定画面HTMLの構築
   * 画質・操作方式・カメラ・モバイル操作・音量の設定フォームHTMLを生成する（開始時間は試合の設定なので置かない）。
   * showSettingsScreenの認知的複雑度を10以下に抑えるために実装。
   * @param s 現在のユーザー設定オブジェクト
   * @returns 設定画面のHTML文字列
   */
  private buildSettingsHtml(s: ReturnType<StorageService['loadSettings']>): string {
    const curPreset = normalizeControlPreset(s.controlPreset, detectTouchDevice());
    const curTouchMode = normalizeTouchControlMode(s.touchControlMode);
    const curCamMode: CameraMode = s.cameraMode ?? 'classic';
    return `
      <h2 style="margin-bottom:12px">⚙️ 設定</h2>
      <div class="form-grid">
        <div class="field">
          <label>画質プリセット</label>
          <select id="sel-qual">
            <option value="low" ${selectedAttr(s.quality === 'low')}>Low（軽量）</option>
            <option value="medium" ${selectedAttr(s.quality === 'medium')}>Medium（標準）</option>
            <option value="high" ${selectedAttr(s.quality === 'high')}>High（高画質）</option>
          </select>
        </div>
        <div class="field">
          <label>操作方式（PC）</label>
          <select id="sel-ctrl">
            <option value="type1" ${selectedAttr(curPreset === 'type1')}>Type1 (矢印タンク)</option>
            <option value="casual" ${selectedAttr(curPreset === 'casual')}>カジュアル (WASD + マウス)</option>
          </select>
        </div>
        <div class="field">
          <label>操作方式（スマホ）</label>
          <select id="sel-touch">
            <option value="plan_a" ${selectedAttr(curTouchMode === 'plan_a')}>案A: 小型左スティック＋画面タッチ攻撃</option>
            <option value="plan_b" ${selectedAttr(curTouchMode === 'plan_b')}>案B: ツインスティック（右攻撃スティック）</option>
            <option value="plan_d" ${selectedAttr(curTouchMode === 'plan_d')}>案D: ツインスティック＋左サブ跳躍</option>
            <option value="plan_e" ${selectedAttr(curTouchMode === 'plan_e')}>案E: スワイプ連射＋右側インベントリ</option>
          </select>
        </div>
        <div class="field">
          <label>カメラモード</label>
          <select id="sel-cam">
            <option value="aerial" ${selectedAttr(curCamMode === 'aerial')}>航空写真（斜め15°）</option>
            <option value="classic" ${selectedAttr(curCamMode === 'classic')}>標準（元の真上角度）</option>
          </select>
        </div>
        <div class="field">
          <label id="lbl-master-vol">マスター音量 (${Math.round(s.masterVolume * 100)}%)</label>
          <input id="inp-vol" type="range" min="0" max="1" step="0.1" value="${s.masterVolume}" />
        </div>
        <div class="field">
          <label id="lbl-bgm-vol">BGM / ラジオ音量 (${Math.round(s.bgmVolume * 100)}%)</label>
          <input id="inp-bgm-vol" type="range" min="0" max="1" step="0.1" value="${s.bgmVolume}" />
        </div>
        <div class="field">
          <label id="lbl-se-vol">SE（効果音）音量 (${Math.round(s.seVolume * 100)}%)</label>
          <input id="inp-se-vol" type="range" min="0" max="1" step="0.1" value="${s.seVolume}" />
        </div>${buildNightTuningFieldsHtml(s.nightTuning ?? DEFAULT_NIGHT_TUNING)}
      </div>
      <div class="btn-stack">
        <button id="btn-save" class="btn btn-primary">保存して戻る</button>
      </div>
    `;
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
    // ヘッドライトの点灯状態は時刻で決める（§10.4）
    this.spriteRenderer?.setDayHours(this.dayClockHours);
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
   * 処理概要: 現在の設定を読み込んで設定画面を表示し、変更時に各サブシステムへ即時反映・保存する。
   * 実装理由: ユーザーが画質・操作・ライティング・音量をいつでも即座に調整できるようにするため。
   * @param onBack 保存後に戻る先のコールバック（省略時はタイトル画面へ戻る）
   */
  private showSettingsScreen(onBack?: () => void): void {
    const s = this.storage.loadSettings();
    const ov = this.createOverlay(this.buildSettingsHtml(s));
    const nightBase = s.nightTuning ?? DEFAULT_NIGHT_TUNING;

    /**
     * 処理名: 設定フォーム値の即時適用と保存
     * 処理概要: 現在のフォーム値から画質・操作方式・モバイル操作・カメラ・音量を即座に各システムへ反映し保存する。
     */
    const applyCurrentSettings = () => {
      const quality = (ov.querySelector('#sel-qual') as HTMLSelectElement).value as 'low' | 'medium' | 'high';
      const controlPreset = (ov.querySelector('#sel-ctrl') as HTMLSelectElement).value as ControlPreset;
      const touchControlMode = normalizeTouchControlMode(
        (ov.querySelector('#sel-touch') as HTMLSelectElement).value as TouchControlMode,
      );
      const cameraMode = (ov.querySelector('#sel-cam') as HTMLSelectElement).value as CameraMode;
      const masterVolume = Number((ov.querySelector('#inp-vol') as HTMLInputElement).value);
      const bgmVolume = Number((ov.querySelector('#inp-bgm-vol') as HTMLInputElement).value);
      const seVolume = Number((ov.querySelector('#inp-se-vol') as HTMLInputElement).value);
      this.storage.saveSettings({
        ...this.storage.loadSettings(),
        nightTuning: readNightTuning(ov, nightBase),
        quality,
        masterVolume,
        bgmVolume,
        seVolume,
        controlPreset,
        touchControlMode,
        cameraMode,
      });
      if (this.renderer) {
        const maxDpr = QUALITY_MAX_DPR[quality] ?? 2.0;
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
        this.postFx?.setSize();
      }
      this.cameraCtrl?.setMode(cameraMode);
      this.input.setPreset(controlPreset);
      this.touchOverlay.setControlMode(touchControlMode);
      this.syncHotbarModeClass();
      this.lastHotbarSignature = '';
      if (this.world) this.world.controlPreset = controlPreset;
      this.audio.setVolume(masterVolume);
      this.audio.setBgmVolume(bgmVolume);
      this.audio.setSeVolume(seVolume);
    };

    /**
     * 処理名: スライダーラベル即時更新登録
     * 処理概要: 音量レンジ入力の変更に応じてラベル表示を更新し、即時音量反映を行う。
     * @param inputId 入力要素のセレクタ
     * @param labelId ラベル要素のセレクタ
     * @param prefix ラベル先頭テキスト
     */
    const bindRangeLabel = (inputId: string, labelId: string, prefix: string) => {
      const inp = ov.querySelector(inputId) as HTMLInputElement;
      const lbl = ov.querySelector(labelId) as HTMLLabelElement;
      inp.addEventListener('input', () => {
        lbl.textContent = `${prefix} (${Math.round(Number(inp.value) * 100)}%)`;
        applyCurrentSettings();
      });
    };
    bindRangeLabel('#inp-vol', '#lbl-master-vol', 'マスター音量');
    bindRangeLabel('#inp-bgm-vol', '#lbl-bgm-vol', 'BGM / ラジオ音量');
    bindRangeLabel('#inp-se-vol', '#lbl-se-vol', 'SE（効果音）音量');
    // 夜の見え方は動かした瞬間に画面へ反映する（実際の画面を見て選ぶ。visual_update_daytime_tokyo_spec §10.11）
    bindNightTuningSliders(ov, nightBase, (t) => {
      this.applyNightTuning(t);
      applyCurrentSettings();
    });

    ['#sel-qual', '#sel-ctrl', '#sel-touch', '#sel-cam'].forEach((sel) => {
      ov.querySelector(sel)?.addEventListener('change', applyCurrentSettings);
    });

    ov.querySelector('#btn-save')?.addEventListener('click', () => {
      applyCurrentSettings();
      if (onBack) {
        onBack();
      } else {
        this.showTitleScreen();
      }
    });
  }

  /**
   * 処理名: ゲスト受信チャネル設定
   * 処理概要: ホストとのデータチャネル開通時処理およびイベント・状態パケット受信ハンドラを登録する。
   * 実装理由: ゲスト側でロビーイベントとワールドスナップショットを受信処理するため。
   */
  private setupGuestReceivers(): void {
    if (!this.guestEventChannel || !this.guestStateChannel) return;
    let connectedNotified = false;
    /**
     * 処理名: チャネル開通時ハンドラ
     * 処理概要: ゲストのプロフィールをホストへ送信し、初回接続完了コールバックを呼び出す。
     * 実装理由: 接続直後にホスト側へ自身の名前・カラーを通知するため。
     */
    const onChannelOpen = () => {
      if (this.guestEventChannel?.readyState !== 'open') return;
      const profile = this.storage.loadProfile();
      this.guestEventChannel.send(
        JSON.stringify({
          type: 'guest_profile',
          name: profile.name,
          colorIndex: profile.colorIndex,
        }),
      );
      if (!connectedNotified) {
        connectedNotified = true;
        this.onGuestLobbyConnected?.();
      }
    };
    if (this.guestEventChannel.readyState === 'open') {
      onChannelOpen();
    } else {
      this.guestEventChannel.addEventListener('open', onChannelOpen, { once: true });
    }
    /**
     * 処理名: ゲストイベントメッセージ受信
     * 処理概要: ホストからのJSONイベントをパースしてハンドラへ渡す。
     * 実装理由: チャット・設定同期・試合開始通知などの制御イベントを処理するため。
     * @param ev メッセージイベント
     */
    this.guestEventChannel.onmessage = (ev) => {
      const msg = JSON.parse(ev.data as string) as Record<string, unknown>;
      this.handleGuestEventMessage(msg);
    };
    /**
     * 処理名: ゲスト状態パケット受信
     * 処理概要: バイナリパケットをレーダー位置更新またはスナップショットとしてデコードし適用する。
     * 実装理由: ホストから高頻度で送られるワールド状態をゲスト側ワールドへ反映するため。
     * @param ev メッセージイベント
     */
    this.guestStateChannel.onmessage = (ev) => {
      if (ev.data instanceof ArrayBuffer) {
        if (ev.data.byteLength % 12 !== 6 && this.world) {
          applyRadarPositions(this.world, decodeRadarPositionsPacket(ev.data));
        } else {
          const snap = decodeSnapshotPacket(ev.data);
          this.guestInterpolator.pushSnapshot(performance.now(), snap.entities);
        }
      }
    };
  }

  /**
   * ゲスト受信イベントメッセージ振り分け
   * ホストから受信したイベントメッセージの種別に応じてロビー／ワールド／HUD処理へ委譲する。
   * onmessageコールバックの認知的複雑度を10以下に抑えるために実装。
   * @param msg パース済みJSONメッセージオブジェクト
   */
  private handleGuestEventMessage(msg: Record<string, unknown>): void {
    const type = msg.type as string;
    if (this.handleGuestLobbyEvent(type, msg)) return;
    if (this.handleGuestWorldEvent(type, msg)) return;
    this.handleGuestHudEvent(type, msg);
  }

  /**
   * ゲスト側ロビー関連イベント処理
   * 参加者一覧・設定・キック・チャット・試合開始イベントを処理する。
   * handleGuestEventMessageの分岐複雑度を分散させるために実装。
   * @param type メッセージ種別
   * @param msg メッセージ本体
   * @returns 処理対象だった場合は true
   */
  private handleGuestLobbyEvent(type: string, msg: Record<string, unknown>): boolean {
    if (type === 'lobby_players' && Array.isArray(msg.players)) {
      this.lobbyPanel?.setParticipants(msg.players as LobbyParticipant[]);
      return true;
    }
    if (type === 'lobby_settings' && msg.settings) {
      this.onGuestSettingsReceived?.(msg.settings as LobbyMatchSettings);
      return true;
    }
    if (type === 'kicked' || type === 'room_full') {
      this.onGuestKicked?.(String(msg.reason ?? 'ルームから切断されました。'));
      return true;
    }
    if (type === 'lobby_chat') {
      this.lobbyPanel?.addChatMessage({
        senderId: String(msg.senderId ?? ''),
        senderName: String(msg.senderName ?? 'Player'),
        colorHex: String(msg.colorHex ?? '#38bdf8'),
        text: String(msg.text ?? ''),
        isSystem: Boolean(msg.isSystem),
      });
      return true;
    }
    const hostSeed = parseMatchSeedMessage(msg);
    if (hostSeed !== null) {
      this.hostDistributedSeed = hostSeed;
      return true;
    }
    if (type === 'match_start') {
      this.startMatchAsGuest(
        msg.config as MatchConfig,
        msg.peerId as string,
        msg.guestCount as number,
        msg.players as MatchPlayerInfo[] | undefined,
        Boolean(msg.isSpectator),
      );
      return true;
    }
    if (type === 'return_to_lobby') {
      this.returnGuestToLobbyScreen();
      return true;
    }
    if (type === 'host_ended_game') {
      this.stopGameLoop();
      this.matchInProgress = false;
      this.showTitleScreen();
      return true;
    }
    return false;
  }

  /**
   * 処理名: ゲストのロビー復帰処理
   * 処理概要: ホストとのP2P接続を維持したままゲームループを停止し、ルーム参加画面（接続済みロビー状態）へ戻る。
   * 実装理由: リザルト画面の「ロビーに戻る」操作やホストのロビー復帰通知に対応するため。
   */
  private returnGuestToLobbyScreen(): void {
    this.matchInProgress = false;
    this.stopGameLoop();
    this.showGuestJoinScreen(this.activeRoomId ?? '', true);
  }

  /**
   * ゲスト側ワールド同期イベント処理
   * 途中参加プレイヤー追加・試合終了・ワールド同期イベントを処理する。
   * handleGuestEventMessageの分岐複雑度を分散させるために実装。
   * @param type メッセージ種別
   * @param msg メッセージ本体
   * @returns 処理対象だった場合は true
   */
  private handleGuestWorldEvent(type: string, msg: Record<string, unknown>): boolean {
    if (!this.world) return false;
    if (type === 'player_joined' && msg.player) {
      const p = msg.player as MatchPlayerInfo;
      if (!this.world.players.has(p.id)) {
        this.world.addPlayer(p.id, p.name, p.isBot, p.colorIndex);
      }
      return true;
    }
    if (!msg.payload) return false;
    if (type === 'match_end') {
      applyMatchEndPayload(this.world, msg.payload as MatchEndPayload);
      this.showResultScreen();
      return true;
    }
    if (type === 'world_sync') {
      applyWorldSyncPayload(this.world, msg.payload as WorldSyncPayload);
      return true;
    }
    if (type === 'VFX_EVENTS') {
      applyVfxEventsPayload(this.world, msg.payload as VfxEventsPayload);
      return true;
    }
    return false;
  }

  /**
   * ゲスト側HUD・効果音イベント処理
   * スコアポップアップ・通知バナー・キル笑い声・チャット表示イベントを処理する。
   * handleGuestEventMessageの分岐複雑度を分散させるために実装。
   * @param type メッセージ種別
   * @param msg メッセージ本体
   */
  private handleGuestHudEvent(type: string, msg: Record<string, unknown>): void {
    switch (type) {
      case 'SCORE_POPUP':
        this.floatingPool.spawn(
          Number(msg.x ?? 0),
          Number(msg.y ?? 0),
          Number(msg.z ?? 0.5),
          Number(msg.amount ?? 0),
          (msg.category as ScorePopupCategory) ?? 'minor_hit',
        );
        break;
      case 'HUD_NOTICE':
        this.applyGuestHudNotice(msg);
        break;
      case 'PLAYER_KILL_SFX':
        if (msg.victimId !== this.localPlayerId) {
          this.audio.playPlayerDeathLaugh();
        }
        break;
      case 'PLAYER_LEFT':
        if (typeof msg.peerId === 'string') {
          this.world?.removePlayer(msg.peerId);
        }
        break;
      case 'CHAT':
        this.noticeStack.pushChatMessage(
          String(msg.senderId ?? ''),
          String(msg.senderName ?? 'Player'),
          String(msg.colorHex ?? '#38bdf8'),
          String(msg.text ?? ''),
        );
        break;
      default:
        break;
    }
  }

  /**
   * ゲスト側HUD通知バナー適用
   * 車両バナーまたは中央通知（キル・ピックアップ）を通知スタックへ追加する。
   * handleGuestHudEventの認知的複雑度を10以下に抑えるために実装。
   * @param msg 通知メッセージ本体
   */
  private applyGuestHudNotice(msg: Record<string, unknown>): void {
    const text = String(msg.text ?? '');
    if (msg.kind === 'vehicle') {
      this.noticeStack.showVehicleBanner(text);
    } else {
      this.noticeStack.pushCenterNotice(text, msg.kind === 'pickup' ? 'pickup' : 'kill');
    }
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
    await loadV3MapProject(config.mapId);
    this.matchStartTime = config.startTime ?? DEFAULT_START_TIME;
    this.lobbyPanel = null;
    this.onGuestLobbyConnected = null;
    this.onGuestSettingsReceived = null;
    this.onGuestKicked = null;
    this.audio.stopMenuBgm();
    this.clearOverlay();
    this.paused = false;
    this.isSpectator = isSpectator;
    this.matchEndedSent = false;
    this.guestInterpolator = new SnapshotInterpolator(80);
    this.world = this.createMatchWorld(config);
    this.populateGuestWorldPlayers(this.world, players, guestCount);
    this.localPlayerId = assignedId;
    const firstPlayer = Array.from(this.world.players.values())[0];
    this.spectateTargetId = isSpectator ? (firstPlayer?.id ?? 'p1') : null;
    const lp = isSpectator ? firstPlayer : (this.world.players.get(this.localPlayerId) ?? firstPlayer);
    this.initThreeScene(this.world);
    await this.waitForSpriteAssetsReady();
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
   */
  private async startMatchAsHost(config: MatchConfig, botCount: number, hostSpectator = false): Promise<void> {
    await loadV3MapProject(config.mapId);
    this.tryLockLandscapeOrientation();
    this.matchStartTime = config.startTime ?? DEFAULT_START_TIME;
    this.lastMatchConfig = { ...config };
    this.lastBotCount = botCount;
    this.lastHostSpectator = hostSpectator;
    this.lobbyPanel = null;
    this.onGuestLobbyConnected = null;
    this.audio.stopMenuBgm();
    this.clearOverlay();
    this.paused = false;
    this.isGuest = false;
    this.isSpectator = hostSpectator;
    this.matchInProgress = true;
    this.activeMatchConfig = config;
    this.matchEndedSent = false;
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
    this.initThreeScene(this.world);
    await this.waitForSpriteAssetsReady();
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
   * 処理名: スプライトアセット読み込み待機
   * 処理概要: SpriteStackAssets.ready が false の間はロード中オーバーレイで画面を覆い、完了までゲーム開始を待機する。
   * 実装理由: 未ロード状態でゲーム画面やキャラが欠落したまま開始されるのを防ぐため。
   */
  private async waitForSpriteAssetsReady(): Promise<void> {
    if (!this.spriteRenderer) return;
    const ov = this.createOverlay(`
      <div style="text-align:center;padding:24px 16px">
        <h2 style="margin-bottom:10px">⏳ ロード中...</h2>
        <p style="color:#94a3b8;margin:0">アセットを読み込んでいます。しばらくお待ちください。</p>
      </div>
    `);
    ov.style.background = '#090d16';
    await Promise.all([
      this.spriteRenderer.assets.ready ? Promise.resolve() : this.spriteRenderer.assets.loadAll(),
      this.v3SceneReadyPromise,
      this.audio.preloadNonBgmAssets(),
    ]);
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
    world.controlPreset = normalizeControlPreset(settings.controlPreset, detectTouchDevice());
    this.worldHudRenderer = new WorldHudRenderer();
    if (v3Project) {
      this.chunkRenderer = null;
      this.v3WorldGroup = new THREE.Group();
      this.scene.add(this.v3WorldGroup, this.spriteRenderer.group, this.worldHudRenderer.group);
      // 吹き飛ばせる配置物（ワールドが持つ。マップの読み込みを待たずに置く）
      this.knockableRenderer?.dispose();
      this.knockables = KnockablePropSystem.fromProject(v3Project);
      this.knockableRenderer = new KnockablePropRenderer(this.knockables.props, createStreetGroundFn(v3Project));
      this.scene.add(this.knockableRenderer.group);
      const targetGroup = this.v3WorldGroup;
      const seeThrough = createSeeThroughUniforms();
      this.v3SeeThrough = seeThrough;
      this.v3SceneReadyPromise = loadV3AssetManifest()
        .then((manifest) =>
          populateV3SceneGroup(targetGroup, v3Project, manifest, {
            includePickupMarkers: false,
            ...toSceneFeatureOptions(this.graphicsFeatures, settings.quality),
          }),
        )
        // 建物・高架道路・歩道・モデルの手前に自機が隠れたとき、自機周りを Bayer ディザで透かす
        .then(() => {
          // 雲の影・木漏れ日（シェーダの事前コンパイルより前に差し込む。visual_update_daytime_tokyo_spec §7.1・§7.2）
          const worldLight = toWorldLightOptions(this.graphicsFeatures);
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
      this.scene.add(this.chunkRenderer.group, this.spriteRenderer.group, this.worldHudRenderer.group);
    }

    // 夕方・夜の路面照射・サーチライト（§10.4・§10.5。昼は描かない）
    this.vehicleLightPools = this.graphicsFeatures.vehicleLightPools ? new VehicleLightPoolRenderer() : null;
    this.searchlight = this.graphicsFeatures.searchlight ? new SearchlightRenderer() : null;
    if (this.vehicleLightPools) this.scene.add(this.vehicleLightPools.group);
    if (this.searchlight) this.scene.add(this.searchlight.group);
    this.cameraCtrl = new CameraController(viewW / Math.max(1, viewH), settings.cameraMode ?? 'classic');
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
    const fsLabel = isFullscreenActive() ? '✕ 全画面解除' : '⛶ 全画面';
    const fsBtnHtml = shouldShowFullscreenControl(detectTouchDevice())
      ? `<button id="hud-fullscreen" data-fullscreen-toggle class="hud-pause-btn hud-fullscreen-btn">${fsLabel}</button>`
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
    this.lastHotbarSignature = '';
    this.updateFullscreenButtons();

    hud.querySelector('#hud-fullscreen')?.addEventListener('click', () => {
      this.onFullscreenToggleClick();
    });
    hud.querySelector('#hud-pause')?.addEventListener('click', () => {
      this.paused = true;
      this.showPauseMenu();
    });
    const hotbarEl = hud.querySelector(HUD_HOTBAR_SELECTOR) as HTMLDivElement;
    this.syncHotbarModeClass();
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
    this.blownPlayerIds.clear();
    this.audio.playMatchStartApplause();
    this.lastVehicleId = null;
    this.lastRadioSlotMask = 0;
    this.lastRadioPressed = false;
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

      const isMultiplayer = this.isMultiplayerHost || this.isGuest;
      const shouldFreeze = this.paused && !isMultiplayer;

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
    if (!this.isSpectator) {
      this.world.applyInput(this.localPlayerId, inp);
    }
    this.world.step(fixedDt);

    const lp = this.world.players.get(this.localPlayerId);
    this.processHostAudioEvents(lp?.x ?? 0, lp?.y ?? 0);
    this.broadcastHostCombatEvents();
    this.broadcastPeriodicHostSync(tickCounter);
    return inp;
  }

  /**
   * ホスト側ワールドイベントの効果音・カメラシェイク再生
   * 銃声・近接・爆発・衝突・轢き・ピックアップ・手配上昇のローカル演出を処理する。
   * stepSimulationTickの認知的複雑度を10以下に抑えるために実装。
   * @param lx ローカルプレイヤーX座標
   * @param ly ローカルプレイヤーY座標
   */
  private processHostAudioEvents(lx: number, ly: number): void {
    this.processHostCombatAudio(lx, ly);
    this.processHostEnvironmentAudio(lx, ly);
  }

  /**
   * ホスト側戦闘効果音・爆発シェイク処理
   * 銃声・近接攻撃・爆発の効果音とカメラシェイクを再生する。
   * processHostAudioEventsの認知的複雑度を10以下に抑えるために実装。
   * @param lx ローカルプレイヤーX座標
   * @param ly ローカルプレイヤーY座標
   */
  private processHostCombatAudio(lx: number, ly: number): void {
    if (!this.world) return;
    for (const s of this.world.recentShots) {
      if (s.playerId === this.localPlayerId || Math.hypot(s.x - lx, s.y - ly) < 35) {
        this.audio.playShot(s.weaponId);
      }
    }
    for (const mh of this.world.recentMeleeHits) {
      if (mh.attackerId === this.localPlayerId || Math.hypot(mh.x - lx, mh.y - ly) < 35) {
        this.audio.playPunchHit();
      }
    }
    for (const exp of this.world.recentExplosions) {
      this.audio.playExplosion(Math.hypot(exp.x - lx, exp.y - ly));
      this.cameraCtrl?.triggerExplosionShake(exp.x, exp.y, exp.explosionClass);
      this.triggerPostFxShock(exp.x, exp.y, exp.z, exp.explosionClass, lx, ly);
    }
    for (const impact of this.world.recentMolotovImpacts) {
      this.audio.playExplosion(Math.hypot(impact.x - lx, impact.y - ly));
      this.cameraCtrl?.triggerExplosionShake(impact.x, impact.y, 'EXPLODE_SMALL');
      this.triggerPostFxShock(impact.x, impact.y, 0, 'EXPLODE_SMALL', lx, ly);
    }
  }

  /**
   * ホスト側環境・アイテム効果音処理
   * 車両衝突・轢き・ピックアップ取得・警察無線の手配度上昇音を再生する。
   * processHostAudioEventsの認知的複雑度を10以下に抑えるために実装。
   * @param lx ローカルプレイヤーX座標
   * @param ly ローカルプレイヤーY座標
   */
  private processHostEnvironmentAudio(lx: number, ly: number): void {
    if (!this.world) return;
    this.playNearbyCollisionAndRunOverAudio(lx, ly);
    for (const pk of this.world.recentPickups) {
      if (pk.playerId === this.localPlayerId) {
        this.audio.playPickup();
      }
    }
    if (this.world.recentWantedIncreases.includes(this.localPlayerId)) {
      this.audio.playPoliceRadio();
    }
  }

  /**
   * 近接車両衝突・轢き効果音再生
   * ローカルプレイヤー周辺で発生した車両衝突および轢きイベントの効果音を再生する。
   * processHostEnvironmentAudioの認知的複雑度を10以下に抑えるために実装。
   * @param lx ローカルプレイヤーX座標
   * @param ly ローカルプレイヤーY座標
   */
  private playNearbyCollisionAndRunOverAudio(lx: number, ly: number): void {
    if (!this.world) return;
    for (const col of this.world.recentCollisions) {
      if (Math.hypot(col.x - lx, col.y - ly) < 40) {
        this.audio.playCollision(col.speed);
      }
    }
    for (const ro of this.world.recentVehicleRunOvers) {
      const dist = Math.hypot(ro.x - lx, ro.y - ly);
      if (dist < 45) {
        this.audio.playVehicleRunOver(dist, ro.speed);
      }
    }
  }

  /**
   * ホスト側キル・スコア・HUD通知イベントのローカル反映およびゲスト配信
   * 発生したキル音・スコアポップアップ・各種通知バナーを全接続ゲストへ送信する。
   * stepSimulationTickの認知的複雑度を10以下に抑えるために実装。
   */
  private broadcastHostCombatEvents(): void {
    if (!this.world) return;
    for (const k of this.world.recentKills) {
      if (k.victimId !== this.localPlayerId) {
        this.audio.playPlayerDeathLaugh();
      }
      this.sendToOpenGuests({ type: 'PLAYER_KILL_SFX', attackerId: k.attackerId, victimId: k.victimId }, k.victimId);
    }
    for (const sp of this.world.recentScorePopups) {
      this.floatingPool.spawn(sp.x, sp.y, sp.z, sp.amount, sp.category);
      this.sendToOpenGuests({ type: 'SCORE_POPUP', ...sp });
    }
    const vfxPayload = buildVfxEventsPayload(this.world);
    if (vfxPayload) {
      this.sendToOpenGuests({ type: 'VFX_EVENTS', payload: vfxPayload });
    }
    this.broadcastHostHudNotices();
  }

  /**
   * ホスト側HUD通知のローカル表示およびゲスト配信
   * 車両名バナーやキル／ピックアップ通知を該当プレイヤーへ反映・送信する。
   * broadcastHostCombatEventsの認知的複雑度を10以下に抑えるために実装。
   */
  private broadcastHostHudNotices(): void {
    if (!this.world) return;
    for (const hn of this.world.recentHudNotices) {
      if (hn.kind === 'kill' || hn.playerId === this.localPlayerId) {
        this.applyGuestHudNotice({ kind: hn.kind, text: hn.text });
      }
      this.deliverHudNoticeToGuests(hn.kind, hn.text, hn.playerId);
    }
  }

  /**
   * ゲストへのHUD通知配信
   * キル通知は全ゲストへ、それ以外の個人通知は対象ゲストのみへ送信する。
   * broadcastHostHudNoticesの認知的複雑度を10以下に抑えるために実装。
   * @param kind 通知種別
   * @param text 通知テキスト
   * @param playerId 対象プレイヤーID
   */
  private deliverHudNoticeToGuests(kind: string, text: string, playerId: string): void {
    const payload = { type: 'HUD_NOTICE', kind, text };
    if (kind === 'kill') {
      this.sendToOpenGuests(payload);
      return;
    }
    const target = this.hostSessions.find((hs) => hs.peerId === playerId);
    if (target && target.session.eventChannel.readyState === 'open') {
      target.session.eventChannel.send(JSON.stringify(payload));
    }
  }

  /**
   * 開いているゲストイベントチャネルへのJSONブロードキャスト
   * 接続中の全ゲスト（任意で特定ピアを除外）へイベントペイロードを送信する。
   * 複数箇所のゲスト送信ループ重複を排除するために実装。
   * @param payload JSON化する送信オブジェクト
   * @param excludePeerId 送信対象から除外するピアID
   */
  private sendToOpenGuests(payload: Record<string, unknown>, excludePeerId?: string): void {
    const serialized = JSON.stringify(payload);
    for (const hs of this.hostSessions) {
      if (hs.peerId !== excludePeerId && hs.session.eventChannel.readyState === 'open') {
        hs.session.eventChannel.send(serialized);
      }
    }
  }

  /**
   * ホスト側定期ワールド同期配信
   * 20HzのAOIスナップショット、10Hzの詳細状態同期、5Hzのレーダー座標配信を行う。
   * stepSimulationTickの認知的複雑度を10以下に抑えるために実装。
   * @param tickCounter 累計ティックカウンタ
   */
  private broadcastPeriodicHostSync(tickCounter: number): void {
    if (!this.world || this.hostSessions.length === 0) return;
    if (tickCounter % 3 === 0) {
      this.broadcastSnapshots(tickCounter);
    }
    if (tickCounter % 6 === 0 || this.world.recentPickups.length > 0) {
      this.sendToOpenGuests({ type: 'world_sync', payload: buildWorldSyncPayload(this.world) });
    }
    if (tickCounter % 12 === 0) {
      const coords = Array.from(this.world.players.values()).map((pl) => ({ x: pl.x, y: pl.y }));
      const pkt = encodeRadarPositionsPacket(coords);
      for (const hs of this.hostSessions) {
        if (hs.session.stateChannel.readyState === 'open') {
          hs.session.stateChannel.send(pkt);
        }
      }
    }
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
    this.updateVehicleRadioState(veh, lastSampledInput);

    const speed = veh ? Math.hypot(veh.vx, veh.vy) : Math.hypot(local.vx, local.vy);
    const isAirborne = veh ? veh.z > this.world.getGroundElevationAt(veh.x, veh.y, veh.z) + 0.15 : false;
    const engineExtras = veh
      ? {
          airborne: isAirborne,
          throttleActive:
            veh.throttleActive || (isAirborne && Boolean(lastSampledInput && lastSampledInput.moveY < -0.1)),
          braking: veh.braking,
          handbraking: veh.handbraking,
          drifting: Boolean(veh.drifting),
          skidding: veh.skidding,
          latSpeed: Math.abs(veh.vx * -Math.sin(veh.angle) + veh.vy * Math.cos(veh.angle)),
          maxSpeed: VEHICLES[veh.category].maxSpeed,
        }
      : undefined;
    this.audio.updateEngine(Boolean(veh), speed, veh ? veh.gear : 1, rawDt, veh?.category, engineExtras);

    this.updateSpatialAmbienceForPlayer(local, Boolean(veh));
    this.touchOverlay.setInVehicle(Boolean(veh));
    this.noticeStack.setWasted(!local.alive);
    this.updateCameraAndSeeThrough(local, veh, rawDt, lastSampledInput);
  }

  /**
   * 乗車車両 ID に応じた車載ラジオの入退場同期
   * @param currentVehicleId ラジオ再生が許可された乗車車両 ID（無効時は null）
   */
  private syncVehicleRadioPresence(currentVehicleId: string | null): void {
    if (currentVehicleId === this.lastVehicleId) return;
    if (this.lastVehicleId) this.audio.exitVehicleRadio(this.lastVehicleId);
    if (currentVehicleId) this.audio.enterVehicleRadio(currentVehicleId);
    this.lastVehicleId = currentVehicleId;
  }

  /**
   * 乗車車両ラジオ状態の更新
   * 乗降時のラジオ切替および数字キー(1〜3。入力の weaponSlot)／ラジオボタンによる局変更を処理する。
   * updateLocalPlayerPresentationの認知的複雑度を下げるために実装。
   * @param veh 乗車中の車両（徒歩時は null）
   * @param lastSampledInput 直近の入力状態
   */
  private updateVehicleRadioState(veh: VehicleActor | null, lastSampledInput: PlayerInputState | null): void {
    const radioAllowed = Boolean(veh && isVehicleRadioAllowed(VEHICLES[veh.category]));
    this.syncVehicleRadioPresence(radioAllowed && veh ? veh.id : null);

    const actions = lastSampledInput?.actions ?? 0;
    const radioSlot = lastSampledInput?.weaponSlot ?? 0;
    const radioPressed = (actions & InputAction.RADIO) !== 0;
    if (radioAllowed) {
      // 乗車中は数字キー 1〜3 がラジオ局の選択（押した瞬間だけ）
      if (radioSlot >= 1 && radioSlot <= 3 && radioSlot !== this.lastRadioSlotMask) {
        this.audio.selectRadioStation(radioSlot);
      }
      if (radioPressed && !this.lastRadioPressed) this.audio.cycleRadioStation();
    }
    this.lastRadioSlotMask = radioSlot;
    this.lastRadioPressed = radioPressed;
  }

  /**
   * プレイヤー周囲の空間音響更新
   * 近接するサイレン・クラクション・電車の距離とパンを計算し音響エンジンへ反映する。
   * updateLocalPlayerPresentationの認知的複雑度を下げるために実装。
   * @param local フォーカス対象プレイヤー
   * @param inVehicle 車両乗車中フラグ
   */
  private updateSpatialAmbienceForPlayer(local: PlayerEntity, inVehicle: boolean): void {
    if (!this.world) return;
    const vehicleAudio = this.scanNearbyVehicleAudio(local);
    const rail = this.world.getRailVehicle();
    const trainDist = rail?.active ? Math.hypot(rail.x - local.x, rail.y - local.y) : Infinity;
    this.audio.updateSpatialAmbience({
      inGame: true,
      inVehicle,
      ...vehicleAudio,
      ...this.findNearestRocketAudio(local),
      trainActive: Boolean(rail?.active),
      trainSpeed: rail?.speed ?? 0,
      trainDistance: trainDist,
    });
    this.playBlownPlayerScreams(local);
  }

  /**
   * 処理名: 最も近い飛行中のロケット弾の距離・定位
   * 処理概要: 飛行中のロケット弾（weaponId === 'rocket'）のうち自機に最も近いものの距離とステレオパンを返す。
   * 実装理由: ロケット飛行音のループを最も近いロケットで鳴らすため（shadow_sfx_and_casual_controls_spec §2.2）。
   * @param local フォーカス対象プレイヤー
   * @returns 距離とパン（ロケットが無ければ距離は Infinity）
   */
  private findNearestRocketAudio(local: PlayerEntity): { rocketDistance: number; rocketPan: number } {
    let rocketDistance = Number.POSITIVE_INFINITY;
    let rocketPan = 0;
    for (const prj of this.world?.projectiles ?? []) {
      if (prj.weaponId !== 'rocket') continue;
      const spatial = computeSpatialAttenuationAndPan(prj.x - local.x, prj.y - local.y, 80);
      if (spatial.distance < rocketDistance) {
        rocketDistance = spatial.distance;
        rocketPan = spatial.pan;
      }
    }
    return { rocketDistance, rocketPan };
  }

  /**
   * 処理名: 吹き飛んだプレイヤーの悲鳴
   * 処理概要: 爆発で吹き飛んだ瞬間（吹き飛び状態になった最初のフレーム）のプレイヤーごとに悲鳴を 1 回鳴らす。
   * 実装理由: 爆発で吹き飛ぶ演出を音でも強調するため（shadow_sfx_and_casual_controls_spec §2.2）。
   * @param local フォーカス対象プレイヤー（距離減衰の基準）
   */
  private playBlownPlayerScreams(local: PlayerEntity): void {
    if (!this.world) return;
    for (const p of this.world.players.values()) {
      const blown = isPlayerBlownAirborne(p, this.world.getGroundElevationAt(p.x, p.y));
      if (blown && !this.blownPlayerIds.has(p.id)) {
        this.audio.playPlayerBlownScream(Math.hypot(p.x - local.x, p.y - local.y));
      }
      if (blown) this.blownPlayerIds.add(p.id);
      else this.blownPlayerIds.delete(p.id);
    }
  }

  /**
   * 近接車両のサイレン・クラクション音響走査
   * ワールド内の未爆発車両から最も近いサイレンおよびクラクションの音響パラメータを算出する。
   * updateSpatialAmbienceForPlayerの認知的複雑度を10以下に抑えるために実装。
   * @param local フォーカス対象プレイヤー
   * @returns サイレン種別・距離およびクラクション状態・プロファイル・距離・パン
   */
  private scanNearbyVehicleAudio(local: PlayerEntity): NearbyVehicleAudioState {
    const state: NearbyVehicleAudioState = {
      sirenType: 'none',
      sirenDistance: Infinity,
      hornActive: false,
      hornProfile: 'car',
      hornDistance: Infinity,
      hornPan: 0,
      vehicleMusic: [],
    };
    if (!this.world) return state;

    for (const v of this.world.vehicles.values()) {
      if (!v.exploded) {
        this.accumulateVehicleAudio(v, local, state);
      }
    }
    return state;
  }

  /**
   * 単一車両の車両 BGM 状態を評価して集約状態へ反映する
   * @param v 評価対象の車両エンティティ
   * @param dx プレイヤーからの相対 X 座標
   * @param dy プレイヤーからの相対 Y 座標
   * @param d プレイヤーからの距離
   * @param state 集約状態
   */
  private accumulateVehicleMusic(
    v: VehicleActor,
    dx: number,
    dy: number,
    d: number,
    state: NearbyVehicleAudioState,
  ): void {
    const music = VEHICLES[v.category]?.music;
    if (!music || !isVehicleMusicPlaying(music, v)) return;
    // 曲ごとに最も大きく聞こえる車両の音量・定位で流す
    const gain = computeVehicleMusicGain(music, d);
    const current = state.vehicleMusic.find((m) => m.track === music.track);
    const pan = computeSpatialAttenuationAndPan(dx, dy, music.maxDistance).pan;
    if (gain > 0 && !current) {
      state.vehicleMusic.push({
        track: music.track,
        gain,
        pan,
        ...(music.randomStart ? { randomStart: true } : {}),
      });
    } else if (current && gain > current.gain) Object.assign(current, { gain, pan });
  }

  /**
   * 単一車両のサイレン・クラクション距離評価
   * 対象車両が現在の最短サイレン／クラクションより近い場合に音響状態を更新する。
   * scanNearbyVehicleAudioの認知的複雑度を10以下に抑えるために実装。
   * @param v 評価対象の車両エンティティ
   * @param local フォーカス対象プレイヤー
   * @param state 最短音響状態を保持する集約オブジェクト
   */
  private accumulateVehicleAudio(v: VehicleActor, local: PlayerEntity, state: NearbyVehicleAudioState): void {
    const dx = v.x - local.x;
    const dy = v.y - local.y;
    const d = Math.hypot(dx, dy);
    if (v.sirenActive && d < state.sirenDistance) {
      state.sirenDistance = d;
      state.sirenType = v.category === 'ambulance' ? 'police' : 'ambulance';
    }
    this.accumulateVehicleMusic(v, dx, dy, d, state);
    if (v.honking && d < state.hornDistance) {
      state.hornActive = true;
      state.hornDistance = d;
      state.hornProfile = getHornSoundProfile(v.category);
      state.hornPan = computeSpatialAttenuationAndPan(dx, dy, 55).pan;
    }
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
    const groundZ = this.world.getGroundElevationAt(local.x, local.y);
    const cameraTargetZ = veh ? veh.z : groundZ;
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
      cameraTargetZ,
      airHeight,
    );

    this.cameraCtrl.camera.updateMatrixWorld(true);
    this.cameraCtrl.camera.matrixWorldInverse.copy(this.cameraCtrl.camera.matrixWorld).invert();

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
   * 処理名: v3 ワールドの See-Through 更新
   * 処理概要: カメラ→自機のレイキャストで遮蔽を判定し（0.1 秒ごと）、透かし窓のユニフォームを更新する。
   * 実装理由: 南隣の建物タイルだけでは判定できない高架の床版・建物の張り出しの下でも、自機周りを透かすため。
   * @param head 自機の判定点（頭付近のワールド座標）
   * @param screen 自機の画面位置・深度・描画解像度
   * @param rawDt 経過時間（秒）
   */
  private updateV3SeeThrough(head: THREE.Vector3, screen: Omit<SeeThroughState, 'occluded'>, rawDt: number): void {
    if (!this.v3SeeThrough || !this.v3WorldGroup || !this.cameraCtrl || !this.world) return;
    updateV3SceneCulling(this.v3WorldGroup, head.x, head.z, this.world.elapsedSec);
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
      this.fillHudPlayerBuffers();
      const indicators = this.updatePlayerPointers(computeRadarIndicators(local, this.radarPlayersBuf));
      const orbitArrows = computeOrbitArrowPositions(local.x, local.y, Boolean(local.vehicleId), indicators);
      const nameTags = computeNameTags(local.id, this.nameTagInputsBuf);
      this.worldHudRenderer.sync(
        this.floatingPool,
        orbitArrows,
        nameTags,
        this.cameraCtrl.getHudZoomScale(),
        this.buildAimCrosshair(local),
      );
    }

    if (this.isGuest && local) {
      this.processHostCombatAudio(local.x, local.y);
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
    this.updateHud();
  }

  /**
   * 車両の路面照射とサーチライトを置く（夕方・夜だけ。visual_update_daytime_tokyo_spec §10.4・§10.5）
   * @param local 自機（観戦中は無し）
   */
  private updateNightLights(local: PlayerEntity | undefined): void {
    if (!this.world || !this.cameraCtrl) return;
    this.vehicleLightPools?.update(
      this.world.vehicles.values(),
      this.nightStrength,
      this.cameraCtrl.getCenterX(),
      this.cameraCtrl.getCenterY(),
      this.dayClockHours,
      this.world.elapsedSec,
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
    applyHeightHaze(
      this.scene.fog as THREE.Fog | null,
      this.currentPalette,
      this.cameraCtrl.getHeight(),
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
      this.sendToOpenGuests({ type: 'match_end', payload: buildMatchEndPayload(this.world) });
    }
    this.showResultScreen();
  }

  /**
   * 処理名: スナップショット配信
   * 処理概要: ワールド内のエンティティ状態を収集し、各ゲストのAOI（関心領域）に応じてバイナリ送信する。
   * 実装理由: 通信帯域を節約しつつ全ゲストへ最新のスナップショットを同期するため。
   * @param tick 現在のシミュレーションティック番号
   */
  private broadcastSnapshots(tick: number): void {
    if (!this.world) return;
    const all = buildHostSnapshotEntities(this.world);
    for (const hs of this.hostSessions) {
      if (hs.session.stateChannel.readyState !== 'open') continue;
      if (hs.isSpectator) {
        hs.session.stateChannel.send(encodeSnapshotPacket(tick, all));
        continue;
      }
      const gp = this.world.players.get(hs.peerId);
      const aoi = gp ? filterEntitiesByAOI(all, gp.x, gp.y, 90) : all;
      hs.session.stateChannel.send(encodeSnapshotPacket(tick, aoi));
    }
  }

  /**
   * 処理名: HUD更新
   * 処理概要: ランキング・残り時間タイマー・中央通知・WASTED・チャット・自機ステータスDOMを最新化する。
   * 実装理由: ワールド状態の変化を画面上のUI要素へリアルタイム反映するため。
   */
  private updateHud(): void {
    if (!this.world || !this.hudLayer) return;
    const ranksEl = this.hudLayer.querySelector('#hud-ranks') as HTMLDivElement;
    const timerEl = this.hudLayer.querySelector('#hud-timer') as HTMLDivElement | null;
    const centerEl = this.hudLayer.querySelector('#hud-center') as HTMLDivElement;
    const wastedEl = this.hudLayer.querySelector('#hud-wasted') as HTMLDivElement | null;
    const chatEl = this.hudLayer.querySelector('#hud-chat') as HTMLDivElement | null;
    const selfEl = this.hudLayer.querySelector('#hud-self') as HTMLDivElement;

    this.updateHudRanks(ranksEl);
    if (timerEl) {
      const rem = this.world.rules.getRemainingSec();
      const nextTimerHtml = this.timerHud.isVisible()
        ? `<div class="hud-lcd-timer">${this.timerHud.formatTime(rem)}</div>`
        : '';
      if (nextTimerHtml !== this.lastTimerHtml) {
        this.lastTimerHtml = nextTimerHtml;
        timerEl.innerHTML = nextTimerHtml;
      }
    }

    const lp = this.resolveFocusPlayer();
    this.updateHudCenter(centerEl, wastedEl, chatEl, lp);
    const hotbarEl = this.hudLayer.querySelector(HUD_HOTBAR_SELECTOR) as HTMLDivElement | null;
    if (lp) {
      this.updateHudSelf(selfEl, lp);
      if (hotbarEl) {
        this.updateHudHotbar(hotbarEl, lp);
      }
    } else if (hotbarEl) {
      hotbarEl.innerHTML = '';
      this.lastHotbarSignature = '';
    }
  }

  /**
   * ランキングHUDの更新
   * 上位プレイヤーのスコア・キル数・タッグ王冠アイコンをDOMへ反映する。
   * updateHudの認知的複雑度を10以下に抑えるために実装。
   * @param ranksEl ランキング表示要素
   */
  private updateHudRanks(ranksEl: HTMLDivElement): void {
    if (!this.world) return;
    const world = this.world;
    const ranked = resolveHudRankList(world.rules.getRankedCombatants());
    const nextRanksHtml = ranked
      .map((c, idx) => {
        const col = getPlayerColorHex(world, c.id, idx);
        const dispScore = this.scoreHud.getDisplayScore(c.id);
        return `<div class="hud-rank-item" style="border-left-color:${col};color:${col}">
          ${c.isTagTarget ? '👑 ' : ''}${c.name}: $${dispScore.toLocaleString()} (${c.kills}K)
        </div>`;
      })
      .join('');
    if (nextRanksHtml !== this.lastRanksHtml) {
      this.lastRanksHtml = nextRanksHtml;
      ranksEl.innerHTML = nextRanksHtml;
    }
  }

  /**
   * 中央通知・WASTED・チャットHUDの更新
   * 観戦バナー・手配度アイコン・車両/中央通知・WASTED表示・チャット行を更新する。
   * updateHudの認知的複雑度とネストした条件式を解消するために実装。
   * @param centerEl 中央通知コンテナ要素
   * @param wastedEl WASTEDオーバーレイ要素
   * @param chatEl チャット表示要素
   * @param lp フォーカス対象プレイヤー
   */
  private updateHudCenter(
    centerEl: HTMLDivElement,
    wastedEl: HTMLDivElement | null,
    chatEl: HTMLDivElement | null,
    lp: PlayerEntity | undefined,
  ): void {
    if (!this.world) return;
    const stars = lp && lp.wantedLevel > 0 ? '👮'.repeat(lp.wantedLevel) : '';
    const isSpotting = lp ? (this.world.npcManager.policeSpottingPlayer.get(lp.id) ?? false) : false;
    const layout = this.noticeStack.getLayoutState();
    const spectateBanner =
      this.isSpectator && lp
        ? `<div class="hud-vehicle-banner hud-spectate-banner">${formatSpectateBannerText(lp.name)}</div>`
        : '';
    const spottingCls = isSpotting ? ' hud-wanted-spotting' : '';
    const wantedHtml = stars
      ? `<div class="hud-wanted-icons${spottingCls}" style="font-size:1.1rem;text-shadow:0 1px 3px #000">${stars}</div>`
      : '';
    const bannerHtml = layout.vehicleBanner ? `<div class="hud-vehicle-banner">${layout.vehicleBanner.text}</div>` : '';
    const noticesHtml = layout.centerNotices.map((n) => `<div class="hud-center-notice">${n.text}</div>`).join('');
    const nextCenterHtml = `${spectateBanner}${wantedHtml}${bannerHtml}${noticesHtml}`;
    if (nextCenterHtml !== this.lastCenterHtml) {
      this.lastCenterHtml = nextCenterHtml;
      centerEl.innerHTML = nextCenterHtml;
    }
    this.updateHudWastedAndChat(wastedEl, chatEl, layout);
  }

  /**
   * WASTED表示およびチャット欄HUD更新
   * WASTEDオーバーレイの表示切り替えとチャットログ行のDOM描画を行う。
   * updateHudCenterの認知的複雑度を10以下に抑えるために実装。
   * @param wastedEl WASTEDオーバーレイ要素
   * @param chatEl チャット表示要素
   * @param layout 通知スタックの現在レイアウト状態
   */
  private updateHudWastedAndChat(
    wastedEl: HTMLDivElement | null,
    chatEl: HTMLDivElement | null,
    layout: ReturnType<NotificationStack['getLayoutState']>,
  ): void {
    if (wastedEl) {
      const nextWastedHtml = layout.wastedVisible ? `<div class="hud-wasted-overlay">${WASTED_OVERLAY_TEXT}</div>` : '';
      if (nextWastedHtml !== this.lastWastedHtml) {
        this.lastWastedHtml = nextWastedHtml;
        wastedEl.innerHTML = nextWastedHtml;
      }
    }
    if (chatEl) {
      const nextChatHtml = layout.chatMessages
        .map((m) => `<div class="hud-chat-line" style="color:${m.colorHex}">${m.senderName}: ${m.text}</div>`)
        .join('');
      if (nextChatHtml !== this.lastChatHtml) {
        this.lastChatHtml = nextChatHtml;
        chatEl.innerHTML = nextChatHtml;
      }
    }
  }

  private lastHotbarSignature = '';
  private lastTimerHtml = '';
  private lastRanksHtml = '';
  private lastCenterHtml = '';
  private lastWastedHtml = '';
  private lastChatHtml = '';
  private lastSelfHtml = '';
  private readonly seeThroughHeadTmp = new THREE.Vector3();
  private readonly rendererSizeTmp = new THREE.Vector2();
  private readonly radarPlayersBuf: PlayerEntity[] = [];
  private pointerOverlay: PlayerPointerOverlay | null = null;
  private readonly pointerProjectTmp = new THREE.Vector3();
  private readonly pointerTmp: ScreenPointer = { mode: 'far', x: 0, y: 0, angleRad: 0, blend: 0 };
  private readonly pointerEdgeTmp = new THREE.Vector3();
  private readonly orbitIndicatorsBuf: RadarIndicator[] = [];

  /**
   * 他プレイヤーを指す画面上の矢印を出す（同じ画面なら頭上の下向き矢印、画面に入る手前なら画面の端の矢印）。
   * その手前（transition）は、自機の周りの矢印を画面の端の位置（矢印を描く高さの水平面）へ距離に合わせて動かす
   * @param indicators 他プレイヤーの方向
   * @returns 画面の矢印で指さなかったプレイヤーの方向（自機の周りの矢印で指す。使い回しの配列）
   */
  private updatePlayerPointers(indicators: RadarIndicator[]): RadarIndicator[] {
    const overlay = this.pointerOverlay;
    const camera = this.cameraCtrl?.camera;
    if (!overlay || !camera || !this.world) return indicators;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const far = this.orbitIndicatorsBuf;
    far.length = 0;
    overlay.begin();
    for (const ind of indicators) {
      const pl = this.world.players.get(ind.id);
      if (!pl) continue;
      const v = this.pointerProjectTmp.set(pl.x, pl.z + PLAYER_POINTER_HEAD_HEIGHT, pl.y).project(camera);
      const p = computeScreenPointer(v.x, v.y, v.z > 1, w, h, this.pointerTmp);
      if (p.mode === 'transition') this.setOrbitEdgeTarget(ind, p, w, h, camera);
      if (p.mode === 'far' || p.mode === 'transition') far.push(ind);
      else overlay.push(ind.colorHex, p);
    }
    overlay.end();
    return far;
  }

  /**
   * 自機の周りの矢印の移動先（画面の端の位置を、矢印を描く高さの水平面へ戻した点）を方向に書く
   * @param ind 他プレイヤーの方向
   * @param p 画面の端の位置と進み具合
   * @param w 画面の幅 [px]
   * @param h 画面の高さ [px]
   * @param camera カメラ
   */
  private setOrbitEdgeTarget(ind: RadarIndicator, p: ScreenPointer, w: number, h: number, camera: THREE.Camera): void {
    const out = this.pointerEdgeTmp;
    if (!unprojectToHeight(camera, (p.x / w) * 2 - 1, 1 - (p.y / h) * 2, ORBIT_ARROW_HEIGHT, out)) return;
    ind.edgeWorldX = out.x;
    ind.edgeWorldY = out.z;
    ind.edgeBlend = p.blend;
  }
  private readonly nameTagInputsBuf: Parameters<typeof computeNameTags>[1] = [];
  private readonly nameTagPool: Parameters<typeof computeNameTags>[1] = [];

  /**
   * ワールドHUD描画用のプレイヤー配列・ネームタグ入力バッファを毎フレーム再利用更新する。
   */
  private fillHudPlayerBuffers(): void {
    this.radarPlayersBuf.length = 0;
    this.nameTagInputsBuf.length = 0;
    if (!this.world) return;
    let idx = 0;
    for (const pl of this.world.players.values()) {
      if (pl.loading) continue;
      this.radarPlayersBuf.push(pl);
      let entry = this.nameTagPool[idx];
      if (!entry) {
        entry = {
          id: pl.id,
          name: pl.name,
          x: pl.x,
          y: pl.y,
          z: pl.z,
          alive: pl.alive,
          invisTimer: pl.invisTimer,
          colorIndex: pl.colorIndex,
          inVehicle: Boolean(pl.vehicleId),
        };
        this.nameTagPool.push(entry);
      } else {
        entry.id = pl.id;
        entry.name = pl.name;
        entry.x = pl.x;
        entry.y = pl.y;
        entry.z = pl.z;
        entry.alive = pl.alive;
        entry.invisTimer = pl.invisTimer;
        entry.colorIndex = pl.colorIndex;
        entry.inVehicle = Boolean(pl.vehicleId);
      }
      idx++;
      this.nameTagInputsBuf.push(entry);
    }
  }

  /**
   * 処理名: ホットバーモードクラス同期
   * 処理概要: 選択中のスマホ操作方式に応じてホットバー要素へ is-plan-a / is-plan-e クラスを付与・解除する。
   * 実装理由: 案A（右上）および案E（右側上下中央）のスライド式インベントリへ即時切り替えられるようにするため。
   */
  private syncHotbarModeClass(): void {
    const hotbarEl = this.hudLayer?.querySelector(HUD_HOTBAR_SELECTOR);
    const mode = this.touchOverlay.getControlMode();
    const lp = this.world?.players.get(this.localPlayerId);
    hotbarEl?.classList.toggle('is-plan-a', mode === 'plan_a');
    hotbarEl?.classList.toggle('is-plan-e', mode === 'plan_e');
    hotbarEl?.classList.toggle('is-in-vehicle', Boolean(lp?.vehicleId));
  }

  /**
   * 画面中央下インベントリ（ホットバー）HUDの更新
   * 所有武器アイコン・残弾・選択中ハイライトを状態変化時のみDOMへ反映する。
   * @param hotbarEl ホットバー要素
   * @param lp フォーカス対象プレイヤー
   */
  private updateHudHotbar(hotbarEl: HTMLDivElement, lp: PlayerEntity): void {
    if (!this.world) return;
    const veh = lp.vehicleId ? (this.world.vehicles.get(lp.vehicleId) ?? null) : null;
    hotbarEl.classList.toggle('is-in-vehicle', Boolean(veh));
    const vehicleOnly = this.touchOverlay.getControlMode() === 'plan_e';
    const items = resolveHotbarHud(lp.weapons, lp.activeWeaponIndex, veh, vehicleOnly);
    const itemSig = items.map((it) => `${it.weaponKey}:${it.ammoText}:${it.selected ? 1 : 0}`).join('|');
    const modePrefix = vehicleOnly ? 'E' : 'N';
    const sig = `${modePrefix}:${itemSig}`;
    if (sig === this.lastHotbarSignature) return;
    this.lastHotbarSignature = sig;
    hotbarEl.innerHTML = items
      .map(
        (
          it,
        ) => `<button type="button" class="hud-hotbar-slot${it.selected ? ' is-selected' : ''}${it.isVehicleWeapon ? ' is-vehicle' : ''}" data-slot-index="${it.slotIndex}" title="${it.label}">
          <span class="hud-hotbar-icon">${it.icon}</span>
          <span class="hud-hotbar-ammo">${it.ammoText}</span>
        </button>`,
      )
      .join('');
  }

  /**
   * 自機ステータスHUDの更新
   * キル数・所持金・体力ハート・車両HPバー・アクティブバフ・ラジオ局を描画する。
   * updateHudの認知的複雑度とネストしたテンプレートリテラルを解消するために実装。
   * @param selfEl 自機ステータス表示要素
   * @param lp フォーカス対象プレイヤー
   */
  private updateHudSelf(selfEl: HTMLDivElement, lp: PlayerEntity): void {
    if (!this.world) return;
    const lpCol = getPlayerColorHex(this.world, lp.id, 0);
    const heartCount = computeHeartCount(lp.hp, 100);
    const hearts = heartCount > 0 ? '❤️'.repeat(heartCount) : '💀';
    const veh = lp.vehicleId ? (this.world.vehicles.get(lp.vehicleId) ?? null) : null;
    const buffsHtml = this.buildSelfBuffsHtml(lp);
    const radioHtml =
      veh && isVehicleRadioAllowed(VEHICLES[veh.category])
        ? `<div style="font-size:0.72rem;color:#38bdf8">📻 ${this.audio.getCurrentStation().name}</div>`
        : '';
    const vehicleHpHtml = this.buildVehicleHpHtml(veh);
    const selfDisplayScore = this.scoreHud.getDisplayScore(lp.id);

    const nextSelfHtml = `
      <div style="color:${lpCol};font-weight:900">${lp.kills}K | $${selfDisplayScore.toLocaleString()}</div>
      <div style="text-align:left;min-width:110px">${hearts}</div>
      ${vehicleHpHtml}
      ${buffsHtml}
      ${radioHtml}
    `;
    if (nextSelfHtml !== this.lastSelfHtml) {
      this.lastSelfHtml = nextSelfHtml;
      selfEl.innerHTML = nextSelfHtml;
    }
  }

  /**
   * 自機アクティブバフHTML生成
   * プレイヤーに付与されているアーマーや各種パワーアップのアイコン行を生成する。
   * updateHudSelfの認知的複雑度を10以下に抑えるために実装。
   * @param lp フォーカス対象プレイヤー
   * @returns バフ行のHTML文字列
   */
  private buildSelfBuffsHtml(lp: PlayerEntity): string {
    if (!this.world) return '';
    const guardCount = this.world.guards.filter((g) => g.ownerId === lp.id).length;
    const buffs = resolveActiveBuffsHud({
      alive: lp.alive,
      armor: lp.armor,
      doubleDamageTimer: lp.doubleDamageTimer,
      fastReloadTimer: lp.fastReloadTimer,
      electroTimer: lp.electroTimer,
      invulnTimer: lp.invulnTimer,
      invisTimer: lp.invisTimer,
      guardCount,
    });
    return buffs.length ? `<div class="hud-buffs-row">${buffs.map(formatBuffItemHtml).join('')}</div>` : '';
  }

  /**
   * 車両HPゲージHTML生成
   * 乗車中の車両の残り耐久度バーHTMLを生成する。
   * updateHudSelfの認知的複雑度を10以下に抑えるために実装。
   * @param veh 乗車中の車両（徒歩時は null）
   * @returns 車両HPバーHTML文字列
   */
  private buildVehicleHpHtml(veh: VehicleActor | null): string {
    const vehicleHpHud = resolveVehicleHealthHud(veh);
    if (!vehicleHpHud) return '';
    return `<div class="hud-vehicle-hp" title="Vehicle HP: ${Math.ceil(vehicleHpHud.hp)}/${vehicleHpHud.maxHp}">
      <span class="hud-vehicle-hp-icon">🚗</span>
      <div class="hud-vehicle-hp-bar">
        <div class="hud-vehicle-hp-fill" style="width:${vehicleHpHud.percent.toFixed(1)}%;background:${vehicleHpHud.color}"></div>
      </div>
    </div>`;
  }

  /**
   * 処理名: リザルト画面表示
   * 処理概要: 試合を終了して戦績を記録し、順位表（FRAGS）と撃破マトリクス（KILLS）を描画する。
   * 実装理由: 勝敗結果と詳細な対戦成績をプレイヤーへ提示し、再戦またはタイトル戻りを提供するため。
   */
  private showResultScreen(): void {
    const world = this.world;
    this.matchInProgress = false;
    this.stopGameLoop();
    if (!world) return;

    const local = world.players.get(this.localPlayerId);
    if (local) {
      this.storage.recordMatchResult(world.map.id, local.score, local.kills);
    }

    const colorMap: Record<string, string> = {};
    world.rules.combatants.forEach((c, idx) => {
      colorMap[c.id] = getPlayerColorHex(world, c.id, idx);
    });
    const board = buildResultBoardData(world.rules, this.localPlayerId, colorMap);

    const fragsRowsHtml = board.fragsRows
      .map(
        (r) => `<tr>
          <td style="color:${r.colorHex};font-weight:800">#${r.rank} ${r.name}</td>
          <td>${r.kills}</td>
          <td>${r.deaths}</td>
          <td>$${r.score.toLocaleString()}</td>
        </tr>`,
      )
      .join('');

    const killsHeaderCols = board.columns.map((c) => `<th style="color:${c.colorHex}">${c.name}</th>`).join('');
    const killsMatrixHtml = board.killsMatrix
      .map((row) => {
        const cells = board.columns.map((col) => `<td>${row.killsByTarget[col.id] ?? 0}</td>`).join('');
        return `<tr><td style="color:${row.colorHex};font-weight:800">${row.killerName}</td>${cells}</tr>`;
      })
      .join('');

    const isGuestView = this.isGuest;
    const isHostView = this.isMultiplayerHost && !isGuestView;
    let buttonsHtml: string;
    if (isGuestView) {
      buttonsHtml = `<div class="btn-stack">
           <button id="btn-lobby" class="btn btn-primary">📋 ロビーに戻る</button>
           <button id="btn-quit" class="btn">🚪 ゲームを終わる</button>
         </div>`;
    } else if (isHostView) {
      buttonsHtml = `<div id="result-auto-countdown" class="result-auto-countdown">60秒後に自動的に「もう一度遊ぶ」を開始します</div>
         <div class="btn-stack">
           <button id="btn-again" class="btn btn-primary">🔄 もう一度遊ぶ</button>
           <button id="btn-lobby" class="btn">📋 ロビーに戻る</button>
           <button id="btn-quit" class="btn">🚪 ゲームを終わる</button>
         </div>`;
    } else {
      buttonsHtml = `<div class="btn-stack">
           <button id="btn-again" class="btn btn-primary">🔄 もう一度遊ぶ</button>
           <button id="btn-quit" class="btn">🚪 ゲームを終わる</button>
         </div>`;
    }

    const ov = this.createOverlay(`
      <div class="result-ribbon">${board.outcomeLabel}</div>
      <h2 style="margin-bottom:4px">🏆 GAME OVER!</h2>
      <div class="subtitle">勝者: ${board.winnerName}</div>
      <h3 style="font-size:0.85rem;margin-bottom:4px;color:#38bdf8">FRAGS</h3>
      <table class="result-table">
        <thead><tr><th>Player</th><th>Frags</th><th>Deaths</th><th>Score</th></tr></thead>
        <tbody>${fragsRowsHtml}</tbody>
      </table>
      <h3 style="font-size:0.85rem;margin-bottom:4px;color:#facc15">KILLS</h3>
      <table class="result-table">
        <thead><tr><th>Killer \\ Victim</th>${killsHeaderCols}</tr></thead>
        <tbody>${killsMatrixHtml}</tbody>
      </table>
      ${buttonsHtml}
    `);

    if (isGuestView) {
      ov.querySelector('#btn-lobby')?.addEventListener('click', () => {
        this.returnGuestToLobbyScreen();
      });
      ov.querySelector('#btn-quit')?.addEventListener('click', () => {
        this.leaveAndReturnToTitle();
      });
      return;
    }

    /**
     * 処理名: 同設定再戦開始
     * 処理概要: 自動カウントダウンタイマーを解除し、直前のマッチ設定で再度試合を開始する。
     * 実装理由: リザルト画面の「もう一度遊ぶ」操作および1分タイムアウト時の自動再戦を共通化するため。
     */
    const startAgainWithSameSettings = () => {
      this.clearResultAutoTimer();
      const cfg = this.lastMatchConfig ?? this.activeMatchConfig;
      if (!cfg) {
        this.showLobbyScreen(this.isMultiplayerHost);
        return;
      }
      this.startMatchAsHost(cfg, this.lastBotCount, this.lastHostSpectator);
    };

    if (isHostView) {
      let remainingSec = 60;
      const countdownEl = ov.querySelector('#result-auto-countdown') as HTMLDivElement | null;
      this.resultAutoTimerId = window.setInterval(() => {
        remainingSec -= 1;
        if (remainingSec <= 0) {
          startAgainWithSameSettings();
          return;
        }
        if (countdownEl) {
          countdownEl.textContent = `${remainingSec}秒後に自動的に「もう一度遊ぶ」を開始します`;
        }
      }, 1000);
    }

    /**
     * 処理名: ホストイベント一斉配信
     * 処理概要: マルチプレイホスト時に接続中の全ゲストへJSONイベントを送信する。
     * 実装理由: ロビー復帰・試合終了通知の送信ループを共通化してコード重複を防ぐため。
     * @param payload 送信するJSONオブジェクト
     */
    const broadcastHostEvent = (payload: Record<string, unknown>) => {
      if (!this.isMultiplayerHost) return;
      const raw = JSON.stringify(payload);
      for (const hs of this.hostSessions) {
        if (hs.session.eventChannel.readyState === 'open') {
          hs.session.eventChannel.send(raw);
        }
      }
    };

    ov.querySelector('#btn-again')?.addEventListener('click', startAgainWithSameSettings);
    ov.querySelector('#btn-lobby')?.addEventListener('click', () => {
      this.clearResultAutoTimer();
      broadcastHostEvent({ type: 'return_to_lobby' });
      this.showLobbyScreen(this.isMultiplayerHost);
    });
    ov.querySelector('#btn-quit')?.addEventListener('click', () => {
      this.clearResultAutoTimer();
      broadcastHostEvent({ type: 'host_ended_game' });
      this.showTitleScreen();
    });
  }

  /**
   * 処理名: ゲームループ停止
   * 処理概要: アニメーションフレームをキャンセルし、音声ループ・HUD・タッチオーバーレイを解放する。
   * 実装理由: 画面遷移や試合終了時にリソースリークや残留UIを防ぐため。
   */
  private stopGameLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.cleanupFpsOverlay();
    this.disposeThreeScene();
    this.audio.stopAllGameLoops();
    this.hudLayer?.remove();
    this.hudLayer = null;
    this.touchOverlay.reset();
    this.touchOverlay.root.remove();
    this.updateFullscreenButtons();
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
