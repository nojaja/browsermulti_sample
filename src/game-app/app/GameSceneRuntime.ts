import * as THREE from 'three';
import { cloudShadeFactor } from '../../domain/placement/cloudShadow';
import type { ShadowField } from '../../domain/placement/projectedShadow';
import { createStreetGroundFn } from '../../domain/placement/streetFront';
import type { UnderDeckField } from '../../domain/road/viaductShade';
import { isBirdActive } from '../../domain/vfx/birdSchedule';
import type { CrowPerchFn, CrowRoost } from '../../domain/vfx/crows';
import {
  DEFAULT_START_TIME,
  type StartTimeSetting,
  advanceDayClock,
  normalizeStartTime,
  startClockHours,
} from '../../domain/vfx/dayCycle';
import { DEFAULT_NIGHT_TUNING, type NightTuning } from '../../domain/vfx/nightTuning';
import { applySeeThroughToActors } from '../../map/ActorSeeThrough';
import { TileType, getV4MapOpfsScope } from '../../map/MapData';
import { hasOpfsMap } from '../../map/opfsMapStorage';
import { setV3AviationLightLook } from '../../map/RooftopLayer';
import {
  type CeilingSamples,
  type SeeThroughState,
  type SeeThroughUniforms,
  applySeeThroughToGroup,
  computeSeeThroughView,
  createSeeThroughUniforms,
  detectCameraOcclusion,
  updateSeeThroughUniforms,
} from '../../map/SeeThroughShader';
import { setShadowSun } from '../../map/SunShadow';
import type { TrafficSignalLights } from '../../map/TrafficSignalMesh';
import { getCachedV3MapProject } from '../../map/V3RuntimeBridge';
import { populateV3SceneGroup, releaseGpuGeometry, updateV3SceneCulling } from '../../map/V3SceneBuilder';
import { type ExtraLoadArea, V4ChunkSceneStreamer } from '../../map/v4ChunkStreamer';
import { applyWorldLightToGroup, getWorldLightUniforms, updateWorldLightUniforms } from '../../map/WorldLightShader';
import { SPAWN_ZOOM_DURATION_SEC } from '../../shared/BaseCameraController';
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
  type TimeOfDay,
  type TimeOfDayPalette,
  applyHeightHaze,
  getTimeOfDayPalette,
} from '../../shared/LightingShadowSystem';
import { createPostFxPipeline } from '../../shared/PostFxPipeline';
import { AudioEngine } from '../engine/audio/AudioEngine';
import { CameraController, computeShockStrength } from '../engine/camera/CameraController';
import { FreeCameraOverride } from '../engine/camera/FreeCameraOverride';
import { waitForGpu } from '../engine/gpuFence';
import { SearchlightRenderer } from '../engine/lighting/SearchlightRenderer';
import { VehicleLightPoolRenderer } from '../engine/lighting/VehicleLightPoolRenderer';
import { SpriteStackRenderer } from '../engine/sprite/SpriteStackRenderer';
import { DESTINATION_MARKER_COLORS, DestinationMarkerVfx } from '../engine/vfx/DestinationMarkerVfx';
import { ChunkRenderer } from '../engine/world/ChunkRenderer';
import { CrowFlockRenderer } from '../engine/world/CrowFlockRenderer';
import { KnockablePropRenderer } from '../engine/world/KnockablePropRenderer';
import { PigeonFlockRenderer } from '../engine/world/PigeonFlockRenderer';
import { type ExplosionClass, PLAYER_COLORS } from '../game/constants';
import { KnockablePropSystem } from '../game/KnockablePropSystem';
import { type MissionMarkerView, missionMarkersOf } from '../game/systems/MissionMarkerFrame';
import type { VehicleMissionState } from '../game/systems/MissionTypes';
import type { VehicleActor } from '../game/VehicleActor';
import { WorldState } from '../game/WorldState';
import type { PlayerEntity } from '../game/WorldTypes';
import { InputAction, type PlayerInputState } from '../input/InputManager';
import { computeMouseAimAngle } from '../input/mouseAim';
import { FloatingScorePool } from '../ui/FloatingScorePool';
import { MatchTimerHud } from '../ui/MatchTimerHud';
import { NotificationStack } from '../ui/NotificationStack';
import { detectTouchDevice } from '../ui/orientation';
import {
  type RadarIndicator,
  computeNameTags,
  computeOrbitArrowPositions,
  computeRadarIndicators,
} from '../ui/RadarIndicator';
import { ScoreHudManager } from '../ui/ScoreHudController';
import { PlayerPointerOverlay } from '../ui/ScreenPointer';
import { WorldHudRenderer } from '../ui/WorldHudRenderer';
import { sampleCeilings, travelHeading } from './CeilingLookahead';
import { resolveChunkStreamRadii } from './chunkStreamRadii';
import { createCrowActorSource } from './CrowActorSource';
import { GameViewport } from './GameViewport';
import { HIDDEN_MODE_PARAM, isHiddenModeEnabled } from './HiddenMode';
import { MatchAudioDirector } from './MatchAudioDirector';
import { MOBILE_BASE_ZOOM, StorageService } from './StorageService';

/** v3 マップの See-Through 遮蔽判定（レイキャスト）の間隔 [秒] */
const V3_OCCLUSION_CHECK_INTERVAL_SEC = 0.1;

/** 開始前に裏で描く視点の数と間隔 [秒]（寄りが終わる直前まで。終わるとマップの中心を手放してしまうため） */
const PREWARM_VIEW_STEPS = 8;
const PREWARM_VIEW_STEP_SEC = (SPAWN_ZOOM_DURATION_SEC * 0.96) / PREWARM_VIEW_STEPS;

/** スポーンの寄りを始めるマップの中心で読み込む半径 [m]（高さ 180m から見える範囲） */
const SPAWN_VIEW_LOAD_RADIUS = 200;

/**
 * マップの中心
 * @param world ワールド状態
 * @returns 中心のワールド座標 [m]
 */
function mapCenterOf(world: WorldState): { x: number; y: number } {
  // map の width・height はタイル数
  const { width, height, tileSize } = world.map;
  return { x: (width * tileSize) / 2, y: (height * tileSize) / 2 };
}

/**
 * スポーンの寄りを始めるときに画面へ映る範囲
 * @param world ワールド状態
 * @returns 読み込む範囲
 */
function spawnViewAreaOf(world: WorldState): ExtraLoadArea {
  return { ...mapCenterOf(world), radius: SPAWN_VIEW_LOAD_RADIUS };
}

export const QUALITY_MAX_DPR: Record<string, number> = {
  low: 1.0,
  medium: 1.5,
  high: 2.0,
};

const QUALITY_MAX_DECALS: Record<string, number> = {
  low: 256,
  medium: 1024,
  high: 2048,
};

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
  renderer: { dispose(): void; forceContextLoss?(): void } | null;
  envRenderTarget?: { dispose(): void } | null;
  postFx?: { dispose(): void } | null;
  scene: THREE.Scene | null;
  v3WorldGroup: THREE.Group | null;
  chunkRenderer: ChunkRenderer | null;
}

/**
 * 保持中の Three.js リソース（SpriteStackRenderer・シーンの頂点データ・WebGLRenderer）を解放し参照をクリアする
 * 使い回すマテリアルが前の試合の描画コンテキストを参照し続けるため、コンテキストごと明示して手放す
 * （手放さないと、試合を重ねるたびに前の試合の頂点データとテクスチャが GPU に残り、スマホのメモリ上限を超える）。
 * @param target 解放対象のリソース保持オブジェクト
 */
export function disposeThreeResources(target: ThreeResourceHolder): void {
  const { renderer } = target;
  if (target.scene) releaseGpuGeometry(target.scene);
  for (const key of DISPOSABLE_KEYS) {
    target[key]?.dispose();
    target[key] = null;
  }
  renderer?.forceContextLoss?.();
  target.scene = null;
  target.v3WorldGroup = null;
  target.chunkRenderer = null;
}

/**
 * 3D シーンの構築・破棄と、昼夜・カメラ・ワールド HUD の毎フレームの描画。
 */
export abstract class GameSceneRuntime extends GameViewport {
  protected storage = new StorageService();

  protected audio = new AudioEngine();

  protected readonly audioDirector = new MatchAudioDirector(this.audio);

  protected scene: THREE.Scene | null = null;

  private envRenderTarget: THREE.WebGLRenderTarget | null = null;

  /** 雲の流れ・葉の揺れの時刻 [秒]（各端末ローカル。visual_update_daytime_tokyo_spec §7） */
  private worldLightTime = 0;

  /** 現在の時間帯の雲の影・照り返しの強さ（昼 1、夕方・夜 0。時間帯の補間では途中の値） */
  private cloudStrength = 1;

  /** ゲーム内の時計 [時]（null = 開始時間「なし」で昼固定。visual_update_daytime_tokyo_spec §10.1） */
  private dayClockHours: number | null = null;

  /** 試合の開始時間（試合の設定。ゲストはホストから受け取る。§10.1） */
  protected matchStartTime: StartTimeSetting = DEFAULT_START_TIME;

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

  private chunkRenderer: ChunkRenderer | null = null;

  private v3WorldGroup: THREE.Group | null = null;

  /** v3 ワールド（建物・高架・歩道・モデル）の See-Through ユニフォーム */
  protected v3SeeThrough: SeeThroughUniforms | null = null;

  /** v3 遮蔽判定（レイキャスト）の間引き用経過時間と直近の判定結果 */
  private v3OcclusionTimer = 0;

  protected v3Occluded = false;
  /** 進行方向と左右の、道を覆う天井（遮蔽と同じ間隔で調べる） */
  private v3Ceilings: CeilingSamples | undefined;

  protected spriteRenderer: SpriteStackRenderer | null = null;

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

  /** 目的地マーカー（main = 売却・降車、pickup = 乗車。バスは両方を同時に出す） */
  private destinationMarkers: Record<'main' | 'pickup', DestinationMarkerVfx> | null = null;
  /** 自分が倒れていて、復活したら広域表示から寄るか */
  protected spawnZoomArmed = false;
  /** 表示中の目的地マーカーのキー */
  private readonly shownMarkerKeys: Record<'main' | 'pickup', string | null> = { main: null, pickup: null };

  protected scoreHud = new ScoreHudManager();

  protected timerHud = new MatchTimerHud();

  protected noticeStack = new NotificationStack();

  protected floatingPool = new FloatingScorePool();

  protected world: WorldState | null = null;

  protected localPlayerId = 'p1';

  private v3SceneReadyPromise: Promise<void> = Promise.resolve();

  private v4ChunkStreamer: V4ChunkSceneStreamer | null = null;

  private touchAimPointerId: number | null = null;

  protected isGuest = false;

  protected isSpectator = false;

  protected spectateTargetId: string | null = null;

  protected matchInProgress = false;

  /** 隠しモード（?hidden=1。replay_and_free_camera_spec §1） */
  protected readonly hiddenMode = isHiddenModeEnabled(window.location.search);

  protected readonly mobileBaseZoomEnabled =
    detectTouchDevice() && new URLSearchParams(window.location.search).get(HIDDEN_MODE_PARAM) === '1';

  /** リプレイ再生中か */
  protected isReplay = false;

  /** 参照モードのフリーカメラ（§4） */
  protected readonly freeCamera = new FreeCameraOverride();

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
  protected updateMouseAim(): void {
    const allowMouse = this.input.getPreset() === 'casual' || this.input.isTutorialMultiMoveMode();
    if (!allowMouse || !this.mouseNdc || !this.cameraCtrl || !this.world) return;
    const p = this.world.players.get(this.localPlayerId);
    if (!p) return;
    const angle = computeMouseAimAngle(this.cameraCtrl.camera, this.mouseNdc.x, this.mouseNdc.y, p.x, p.y, p.z);
    if (angle !== null) this.input.setMouseAim(angle);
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
  protected applyNightTuning(t: NightTuning): void {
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
   * ポストエフェクト（爆発の衝撃・スポーンの寄りのぼかし）を 1 フレーム進める
   * @param cameraCtrl カメラ
   * @param rawDt フレーム経過時間（秒）
   */
  private updatePostFx(cameraCtrl: CameraController, rawDt: number): void {
    if (!this.postFx) return;
    this.postFx.update(rawDt, cameraCtrl.camera);
    // フリーカメラ中は寄りが進まないため、ぼかしも掛けない
    this.postFx.setZoomBlur(this.freeCamera.isActive() ? 0 : cameraCtrl.getSpawnZoomBlur());
  }

  /**
   * 高架の上の車・人物・タイヤ痕・エフェクト・ヘッドライトの照射・鳥を、床版と同じ窓で透かす（graphics_shadow_and_occlusion §2.3）
   */
  private attachActorSeeThrough(): void {
    if (!this.v3SeeThrough) return;
    for (const layer of [this.spriteRenderer, this.vehicleLightPools, this.crowRenderer, this.pigeonRenderer]) {
      if (layer) applySeeThroughToActors(layer.group, this.v3SeeThrough);
    }
  }

  /**
   * シーンを画面へ描く（ポストエフェクトが有効ならパイプラインを通す。visual_update_daytime_tokyo_spec §6）
   */
  private renderScene(): void {
    if (!this.renderer || !this.scene || !this.cameraCtrl) return;
    this.attachActorSeeThrough();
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
  protected triggerPostFxShock(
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
   * 処理名: ロード画面オーバーレイ表示
   * 処理概要: 読み込み状況テキストとプログレスバーを備えたロード画面を表示し、更新用ハンドルを返す。
   * @param initialMessage 初期メッセージ
   * @param initialPercent 初期進捗率 (0-100)
   * @returns 進捗更新用オブジェクト
   */
  protected showLoadingOverlay(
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
  protected async waitForSpriteAssetsReady(updateStatus?: (text: string, percent?: number) => void): Promise<void> {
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
    await this.prewarmFirstView();
    this.clearOverlay();
  }

  /**
   * 開始時の広域表示から自機へ寄る間に映るものを、ロード画面の裏で一度描いておく
   * 初めて描くときの頂点データの転送とシェーダの準備で、試合が始まってから画面と操作が 2 秒ほど止まるのを防ぐ。
   * カメラはこの後の focusSpawnCamera が初めの位置へ戻す。
   */
  private async prewarmFirstView(): Promise<void> {
    const local = this.resolveFocusPlayer();
    if (!local || !this.world || !this.renderer || !this.cameraCtrl || !this.spriteRenderer) return;
    this.cameraCtrl.snapTo(local.x, local.y);
    if (!this.isSpectator) this.startSpawnZoomFromMapCenter();
    this.spriteRenderer.sync(this.world, 0, local.id);
    for (let i = 0; i < PREWARM_VIEW_STEPS; i++) {
      this.updateCameraAndSeeThrough(local, null, PREWARM_VIEW_STEP_SEC, null);
      this.updateDayCycle(0);
      this.updatePostFx(this.cameraCtrl, 0);
      this.updateNightLights(local);
      this.renderScene();
      await waitForGpu(this.renderer.getContext());
      // 待っている間に画面が破棄されたら、残りは描かない
      if (!this.world || !this.renderer || !this.cameraCtrl) return;
    }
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
          this.attachActorSeeThrough();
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
   * 処理名: Three.jsシーン初期化
   * 処理概要: WebGLRenderer・ライティング・チャンク描画・スプライト描画・ワールドHUD・カメラを初期化する。
   * 実装理由: 試合ごとのマップや時間帯設定に応じた3D/2.5D描画環境を構築するため。
   * @param world 描画対象のワールド状態
   */
  protected initThreeScene(world: WorldState): void {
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
    const markerGroups = this.rebuildDestinationMarkers(world);
    if (v3Project) {
      this.chunkRenderer = null;
      this.v3WorldGroup = new THREE.Group();
      this.scene.add(this.v3WorldGroup, this.spriteRenderer.group, this.worldHudRenderer.group, ...markerGroups);
      // 吹き飛ばせる配置物（ワールドが持つ。マップの読み込みを待たずに置く）
      this.knockableRenderer?.dispose();
      this.knockables = KnockablePropSystem.fromProject(v3Project);
      this.knockableRenderer = new KnockablePropRenderer(this.knockables.props, createStreetGroundFn(v3Project));
      this.scene.add(this.knockableRenderer.group);
      const targetGroup = this.v3WorldGroup;
      const seeThrough = createSeeThroughUniforms();
      this.v3SeeThrough = seeThrough;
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
      this.scene.add(this.chunkRenderer.group, this.spriteRenderer.group, this.worldHudRenderer.group, ...markerGroups);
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
   * 現在のフォーカス対象プレイヤー解決
   * 観戦モード時は観戦ターゲット（または先頭プレイヤー）、通常時は自機プレイヤーを返す。
   * ゲームループとHUD更新で同一のプレイヤー解決ロジックを共有するために実装。
   * @returns フォーカス対象のプレイヤー、存在しない場合は undefined
   */
  protected resolveFocusPlayer(): PlayerEntity | undefined {
    if (!this.world) return undefined;
    if (this.isSpectator) {
      return this.world.players.get(this.spectateTargetId ?? '') ?? Array.from(this.world.players.values())[0];
    }
    return this.world.players.get(this.localPlayerId);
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
  protected updateCameraAndSeeThrough(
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
    const screen = computeSeeThroughView(this.cameraCtrl.camera, head);
    // 開始のズームではマップの中央から寄るので、自機が見えていてもカメラが高い建物の中を通る
    screen.nearCutAlways = this.cameraCtrl.isSpawnZooming();
    // フリーカメラは建物に寄って見るためのものなので、そばの面を抜かない
    if (this.freeCamera.isActive()) screen.nearCutMeters = 0;
    if (this.chunkRenderer) {
      const southTile = this.world.getTileAtWorld(local.x, local.y + this.world.map.tileSize);
      const occluded = southTile === TileType.BUILDING;
      this.chunkRenderer.updateSeeThrough({ ...screen, occluded }, rawDt);
    } else {
      this.updateV3SeeThrough(head, screen, rawDt, travelHeading(veh ?? local));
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
    this.startRespawnZoom(local);
    // 自機のいる段の高さを渡す（省くと、高架の上でも真下の地上の高さになる）
    const groundZ = this.world.getGroundElevationAt(local.x, local.y, local.z);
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
   * 自分が復活した瞬間に、カメラを復活地点へ移して広域表示から寄る
   * @param local フォーカス対象プレイヤー
   */
  private startRespawnZoom(local: PlayerEntity): void {
    if (this.isSpectator || local.id !== this.localPlayerId) return;
    if (local.alive && this.spawnZoomArmed) {
      this.cameraCtrl?.snapTo(local.x, local.y);
      this.startSpawnZoomFromMapCenter();
    }
    this.spawnZoomArmed = !local.alive;
  }

  /**
   * マップの中心の上空から自機へ寄る演出を始める
   */
  protected startSpawnZoomFromMapCenter(): void {
    if (!this.world) return;
    const { x, y } = mapCenterOf(this.world);
    this.cameraCtrl?.startSpawnZoom({ x, y, z: this.world.getGroundElevationAt(x, y) });
  }

  /**
   * 処理名: v3 ワールドの読み込みと表示範囲の更新
   * 処理概要: 自機（フリーカメラ中はその注視点）の周りを読み込む。寄っている間は画面の中央の周りを描き、
   * 寄りを始めるマップの中心も、倒れてから寄り終わるまで読み込んだままにする。
   * @param worldGroup ワールドのグループ
   * @param world ワールド状態
   * @param cameraCtrl カメラ
   * @param head 自機の判定点（ワールド座標）
   */
  private updateV3Chunks(
    worldGroup: THREE.Group,
    world: WorldState,
    cameraCtrl: CameraController,
    head: THREE.Vector3,
  ): void {
    const isFree = this.freeCamera.isActive();
    const focus = isFree ? this.freeCamera.getCenter() : { x: head.x, y: head.z };
    const isZooming = !isFree && cameraCtrl.isSpawnZooming();
    const cullCenter = isZooming ? { x: cameraCtrl.getCenterX(), y: cameraCtrl.getCenterY() } : focus;
    if (!this.v4ChunkStreamer) {
      updateV3SceneCulling(worldGroup, cullCenter.x, cullCenter.y, world.elapsedSec);
      return;
    }
    const extraArea = isZooming || this.spawnZoomArmed ? spawnViewAreaOf(world) : null;
    this.v4ChunkStreamer.update(focus, world.elapsedSec, { cullCenter, extraArea });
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
    const { x: initX, y: initY } = focusPlayer ?? mapCenterOf(world);
    const scope = getV4MapOpfsScope(world.map.id);
    if (await hasOpfsMap(world.map.id, scope)) {
      const streamer = new V4ChunkSceneStreamer(targetGroup, world.map.id, scope, {
        ...resolveChunkStreamRadii(detectTouchDevice()),
        wholeMap: v3Project,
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
      await streamer.initAt(initX, initY, this.isSpectator ? null : spawnViewAreaOf(world));
      return;
    }
    await populateV3SceneGroup(targetGroup, v3Project, sceneOptions);
  }

  /**
   * 処理名: v3 ワールドの See-Through 更新
   * 処理概要: カメラ→自機のレイキャストで遮蔽を、真上からのレイキャストで前と左右の道を覆う天井を調べ（0.1 秒ごと）、透かしのユニフォームを更新する。
   * 実装理由: 南隣の建物タイルだけでは判定できない高架の床版・建物の張り出しの下でも、自機周りを透かすため。
   * @param head 自機の判定点（頭付近のワールド座標）
   * @param screen 自機の位置と見せる範囲
   * @param rawDt 経過時間（秒）
   * @param heading 進行方向 [rad]
   */
  private updateV3SeeThrough(
    head: THREE.Vector3,
    screen: Omit<SeeThroughState, 'occluded'>,
    rawDt: number,
    heading: number,
  ): void {
    if (!this.v3SeeThrough || !this.v3WorldGroup || !this.cameraCtrl || !this.world) return;
    this.updateV3Chunks(this.v3WorldGroup, this.world, this.cameraCtrl, head);
    this.v3OcclusionTimer -= rawDt;
    if (this.v3OcclusionTimer <= 0) {
      this.v3OcclusionTimer = V3_OCCLUSION_CHECK_INTERVAL_SEC;
      const { world, v3WorldGroup: group } = this;
      const camera = this.cameraCtrl.camera.position;
      const ceilingWorld = {
        getGroundElevationAt: world.getGroundElevationAt.bind(world),
        /**
         * 建物の中か
         * @param x ワールド X
         * @param y ワールド Y
         * @returns 建物のタイルなら true
         */
        isInsideBuilding: (x: number, y: number): boolean => world.getTileAtWorld(x, y) === TileType.BUILDING,
      };
      this.v3Occluded = detectCameraOcclusion(camera, head, group);
      this.v3Ceilings = sampleCeilings(head, heading, camera.y, ceilingWorld, group);
    }
    updateSeeThroughUniforms(
      this.v3SeeThrough,
      { ...screen, occluded: this.v3Occluded, ceilings: this.v3Ceilings },
      rawDt,
    );
  }

  /**
   * 処理名: タッチエイム十字座標算出
   * 処理概要: タッチ照準プレビュー有効時にプレイヤー前方の十字表示座標と角度を返す。
   * 実装理由: updateWorldHudAndRenderの認知的複雑度を10以下に保つため。
   * @param local フォーカス対象プレイヤー
   * @returns エイム十字状態。非表示時は null
   */
  private buildAimCrosshair(local: PlayerEntity) {
    if (!local.alive || local.vehicleId) return null;
    const aimPreview = this.input.getAimPreview();
    const activeWeapon = local.weapons?.[local.activeWeaponIndex]?.id ?? 'fist';
    const isArmed = activeWeapon !== 'fist';
    if (!aimPreview.active && !isArmed) return null;
    const aimAngle = aimPreview.active ? (aimPreview.angleRad ?? local.angle) : local.angle;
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
    const isTutorial = Boolean(this.world.tutorial?.isEnabled());
    const ownMission = showMission && !isTutorial ? this.world.vehicleMissions.getMission(local.id) : null;
    const tutorialMarker = showMission ? (this.world.tutorial?.getActiveMarker() ?? null) : null;
    if (tutorialMarker) {
      this.syncDestinationMarkerVfx(ownMission, local.id, rawDt, tutorialMarker);
    } else {
      this.syncDestinationMarkerVfx(ownMission, local.id, rawDt);
    }

    this.hudUpdater.fillHudPlayerBuffers(this.world);
    const otherPlayers = computeRadarIndicators(local, this.hudUpdater.radarPlayersBuf);
    this.updateMinimap(this.world, local, otherPlayers, ownMission, tutorialMarker);
    const indicators = this.hudUpdater.updatePlayerPointers(
      this.world,
      otherPlayers,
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
      tutorialMarker,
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
   * ミニマップへ、自機・他プレイヤー・ミッションの場所を描く
   * @param world ワールド状態
   * @param local フォーカス対象プレイヤー
   * @param otherPlayers 他プレイヤーの方角と距離
   * @param mission 表示対象のアクティブなミッション（無ければ null）
   * @param tutorialMarker チュートリアルの目標マーカー（無ければ null）
   */
  private updateMinimap(
    world: WorldState,
    local: PlayerEntity,
    otherPlayers: readonly RadarIndicator[],
    mission: VehicleMissionState | null,
    tutorialMarker: MissionMarkerView | null = null,
  ): void {
    if (!this.minimap) return;
    const vehicle = local.vehicleId ? world.vehicles.get(local.vehicleId) : undefined;
    const markers = mission ? missionMarkersOf(mission) : tutorialMarker ? [tutorialMarker] : [];
    this.minimap.update(
      {
        x: local.x,
        y: local.y,
        angle: vehicle?.angle ?? local.angle,
        colorHex: PLAYER_COLORS[local.colorIndex % PLAYER_COLORS.length],
      },
      otherPlayers,
      markers.map(({ frame, kind }) => ({
        x: frame.x,
        y: frame.y,
        colorHex: DESTINATION_MARKER_COLORS[kind].primary,
      })),
    );
  }

  /**
   * 目的地マーカーを作り直す
   * @param world ワールド状態
   * @returns シーンへ追加するグループ
   */
  private rebuildDestinationMarkers(world: WorldState): THREE.Group[] {
    this.destinationMarkers?.main.dispose();
    this.destinationMarkers?.pickup.dispose();
    /**
     * 接地面の高さを返す
     * @param x ワールド X
     * @param y ワールド Y
     * @param refZ 基準の高さ
     * @returns 高さ [m]
     */
    const groundAt = (x: number, y: number, refZ?: number) => world.getGroundElevationAt(x, y, refZ);
    const main = new DestinationMarkerVfx(groundAt);
    const pickup = new DestinationMarkerVfx(groundAt);
    this.destinationMarkers = { main, pickup };
    this.shownMarkerKeys.main = null;
    this.shownMarkerKeys.pickup = null;
    return [main.group, pickup.group];
  }

  /**
   * フォーカス対象プレイヤーの目的地マーカーVFXを同期・更新する。
   * 通常時はローカルプレイヤー、参照モード時は表示中プレイヤーのミッションを表示する。
   * 乗客のいるバスは降車マーカーと乗車マーカーを同時に出す（game_rules_and_master_data §4.7）。
   * @param mission 表示対象のアクティブなミッション（無ければ null）
   * @param ownerId ミッション表示対象プレイヤーID
   * @param rawDt フレーム経過時間（秒）
   * @param tutorialMarker チュートリアルの目標マーカー（無ければ null）
   */
  private syncDestinationMarkerVfx(
    mission: VehicleMissionState | null,
    ownerId: string,
    rawDt: number,
    tutorialMarker: MissionMarkerView | null = null,
  ): void {
    const views = mission ? missionMarkersOf(mission) : tutorialMarker ? [tutorialMarker] : [];
    const pickup = views.find((v) => v.kind === 'pickup');
    const main = views.find((v) => v.kind !== 'pickup');
    this.syncDestinationMarkerSlot('main', main, ownerId, rawDt);
    this.syncDestinationMarkerSlot('pickup', pickup, ownerId, rawDt);
  }

  /**
   * 目的地マーカー 1 つを同期・更新する
   * @param slot マーカーの枠（main = 売却・降車、pickup = 乗車）
   * @param view 表示する内容（出さないなら undefined）
   * @param ownerId ミッション表示対象プレイヤーID
   * @param rawDt フレーム経過時間（秒）
   */
  private syncDestinationMarkerSlot(
    slot: 'main' | 'pickup',
    view: MissionMarkerView | undefined,
    ownerId: string,
    rawDt: number,
  ): void {
    const marker = this.destinationMarkers?.[slot];
    if (!marker) return;
    const shownKey = this.shownMarkerKeys[slot];
    this.shownMarkerKeys[slot] = view?.key ?? null;

    if (view) {
      const { x, y, yaw, size } = view.frame;
      marker.setKind(view.kind);
      marker.setLabel(view.label);
      if (shownKey === view.key) marker.setTransform(x, y, view.z, yaw);
      else marker.show(x, y, view.z, yaw, size);
    } else if (shownKey !== null) {
      const completed = this.world?.vehicleMissions.recentEvents.some(
        (ev) => ev.ownerId === ownerId && ev.type === 'completed' && shownKey.startsWith(`${ev.missionId}:`),
      );
      marker.hide(completed ? 'reached' : 'cancelled');
    }

    marker.update(rawDt);
  }

  /**
   * ゲスト側で、ホストから届いた戦闘の効果音を鳴らす（ホスト側はティックごとに鳴らしている）
   * @param world ワールド状態
   * @param local フォーカス対象プレイヤー
   */
  private playGuestCombatAudio(world: WorldState, local: PlayerEntity | undefined): void {
    if (!this.isGuest || !local) return;
    this.audioDirector.processHostCombatAudio(
      world,
      this.localPlayerId,
      local.x,
      local.y,
      this.cameraCtrl,
      (x, y, z, cls, lx, ly) => this.triggerPostFxShock(x, y, z, cls, lx, ly),
    );
  }

  /**
   * 画面が隠れている間の更新（描画を省き、音・通知の期限・時間帯だけを進める）
   * @param local フォーカス対象プレイヤー
   * @param rawDt フレーム経過時間（秒）
   */
  protected updateWithoutRendering(local: PlayerEntity | undefined, rawDt: number): void {
    if (!this.world) return;
    this.noticeStack.update(rawDt);
    this.floatingPool.update(rawDt);
    this.playGuestCombatAudio(this.world, local);
    if (this.isGuest) this.world.clearTickEvents();
    this.worldLightTime += rawDt;
    this.updateDayCycle(rawDt);
  }

  /**
   * ワールドUI・スプライト・3Dシーン描画の更新
   * スコア・タイマー・レーダー矢印・ネームタグ・スプライトを同期し画面を描画する。
   * frame関数の認知的複雑度を10以下に抑えるために実装。
   * @param local フォーカス対象プレイヤー
   * @param rawDt フレーム経過時間（秒）
   */
  protected updateWorldHudAndRender(local: PlayerEntity | undefined, rawDt: number): void {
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

    this.playGuestCombatAudio(this.world, local);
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
    this.updatePostFx(this.cameraCtrl, rawDt);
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
    const poolStrength = Math.max(this.nightStrength, GameSceneRuntime.DAYTIME_LIGHT_POOL_STRENGTH);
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

  private readonly seeThroughHeadTmp = new THREE.Vector3();

  protected pointerOverlay: PlayerPointerOverlay | null = null;

  /**
   * 画面上部の「参照モード」バナーを表示するかを判定する
   * hidden=1 のリプレイ再生中は非表示にする（replay_and_free_camera_spec §3.2）。
   * @returns 表示する場合は true
   */
  private shouldShowSpectateBanner(): boolean {
    return this.isSpectator && !(this.hiddenMode && this.isReplay);
  }

  /**
   * 現在の Three.js シーン・スプライトレンダラー・WebGLRenderer を解放する
   */
  protected disposeThreeScene(): void {
    // 読み込み済みのチャンクとワールドのメッシュを、結果画面やタイトルの間まで抱え続けない
    this.v4ChunkStreamer?.dispose();
    this.v4ChunkStreamer = null;
    disposeThreeResources(this as unknown as ThreeResourceHolder);
  }
}
