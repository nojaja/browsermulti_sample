import * as THREE from 'three';
import { cloudShadeFactor } from '../../domain/placement/cloudShadow';
import type { ShadowField } from '../../domain/placement/projectedShadow';
import { createStreetGroundFn } from '../../domain/placement/streetFront';
import type { UnderDeckField } from '../../domain/road/viaductShade';
import { isBirdActive } from '../../domain/vfx/birdSchedule';
import { normalizeStartTime, startClockHours } from '../../domain/vfx/dayCycle';
import { DEFAULT_NIGHT_TUNING } from '../../domain/vfx/nightTuning';
import { TileType, getV4MapOpfsScope } from '../../map/MapData';
import type { TrafficSignalLights } from '../../map/roads/TrafficSignalMesh';
import {
  type CeilingSamples,
  type SeeThroughState,
  type SeeThroughUniforms,
  applySeeThroughToGroup,
  computeSeeThroughView,
  createSeeThroughUniforms,
  detectCameraOcclusion,
  updateSeeThroughUniforms,
} from '../../map/shaders/SeeThroughShader';
import {
  applyWorldLightToGroup,
  getWorldLightUniforms,
  updateWorldLightUniforms,
} from '../../map/shaders/WorldLightShader';
import { hasOpfsMap } from '../../map/storage/opfsMapStorage';
import { type ExtraLoadArea, V4ChunkSceneStreamer } from '../../map/storage/v4ChunkStreamer';
import { getCachedV3MapProject } from '../../map/V3RuntimeBridge';
import { populateV3SceneGroup, updateV3SceneCulling } from '../../map/V3SceneBuilder';
import { SPAWN_ZOOM_DURATION_SEC } from '../../shared/BaseCameraController';
import { configureGameToneMapping, setupDaylightScene } from '../../shared/DaylightScene';
import { computeDayLook } from '../../shared/DayLook';
import {
  parseGfxOverrides,
  resolveGraphicsFeatures,
  toPostFxOptions,
  toSceneFeatureOptions,
  toSpriteRendererOptions,
  toWorldLightOptions,
} from '../../shared/GraphicsFeatures';
import { getTimeOfDayPalette } from '../../shared/LightingShadowSystem';
import { createPostFxPipeline } from '../../shared/PostFxPipeline';
import { CameraController } from '../engine/camera/CameraController';
import { waitForGpu } from '../engine/gpuFence';
import { SearchlightRenderer } from '../engine/lighting/SearchlightRenderer';
import { VehicleLightPoolRenderer } from '../engine/lighting/VehicleLightPoolRenderer';
import { SpriteStackRenderer } from '../engine/sprite/SpriteStackRenderer';
import { DESTINATION_MARKER_COLORS, DestinationMarkerVfx } from '../engine/vfx/DestinationMarkerVfx';
import { ChunkRenderer } from '../engine/world/ChunkRenderer';
import { KnockablePropRenderer } from '../engine/world/KnockablePropRenderer';
import { PLAYER_COLORS } from '../game/constants';
import { KnockablePropSystem } from '../game/KnockablePropSystem';
import { type MissionMarkerView, missionMarkersOf } from '../game/systems/mission/MissionMarkerFrame';
import type { VehicleMissionState } from '../game/systems/mission/MissionTypes';
import type { VehicleActor } from '../game/VehicleActor';
import { WorldState } from '../game/WorldState';
import type { PlayerEntity } from '../game/WorldTypes';
import { InputAction, type PlayerInputState } from '../input/InputManager';
import { detectTouchDevice } from '../ui/orientation';
import {
  type RadarIndicator,
  computeNameTags,
  computeOrbitArrowPositions,
  computeRadarIndicators,
} from '../ui/RadarIndicator';
import { PlayerPointerOverlay } from '../ui/ScreenPointer';
import { WorldHudRenderer } from '../ui/WorldHudRenderer';
import { sampleCeilings, travelHeading } from './CeilingLookahead';
import { resolveChunkStreamRadii } from './chunkStreamRadii';
import { createCrowActorSource } from './CrowActorSource';
import type { GameSceneLighting } from './GameSceneLighting';
import type { GameSession } from './GameSession';
import type { GameViewport } from './GameViewport';
import { disposeThreeResources } from './SceneDisposal';
import { MOBILE_BASE_ZOOM } from './StorageService';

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

/**
 * 3D シーンの構築・破棄と、昼夜・カメラ・ワールド HUD の毎フレームの描画。
 */
export class GameSceneRuntime {
  /**
   * 車両・人物の雲の影の明るさ係数（毎フレーム呼ばれるため、生成済みの関数を使い回す）
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 係数
   */
  private readonly actorCloudShade = (x: number, y: number): number =>
    cloudShadeFactor(x, y, this.lighting.worldLightTime, this.lighting.cloudStrength);

  /** v3 遮蔽判定（レイキャスト）の間引き用経過時間と直近の判定結果 */
  private v3OcclusionTimer = 0;

  /** 進行方向と左右の、道を覆う天井（遮蔽と同じ間隔で調べる） */
  private v3Ceilings: CeilingSamples | undefined;

  /** 吹き飛ばせる配置物の当たりと動き（見た目だけなのでワールドに入れず、各クライアントで計算する） */
  private knockables: KnockablePropSystem | null = null;

  /**
   * 誰からも見えていないか（飛んだ配置物を元へ戻す判定。毎フレーム関数を作らないため持っておく）
   * @param x X
   * @param y Y
   * @returns 見えていなければ true
   */
  private readonly knockableHidden = (x: number, y: number): boolean =>
    this.session.world?.isOutsideAllPlayersVisibility(x, y) ?? true;

  private readonly crowActors = createCrowActorSource(() => this.session.world);

  private worldHudRenderer: WorldHudRenderer | null = null;

  /** 目的地マーカー（main = 売却・降車、pickup = 乗車。バスは両方を同時に出す） */
  private destinationMarkers: Record<'main' | 'pickup', DestinationMarkerVfx> | null = null;

  /** 表示中の目的地マーカーのキー */
  private readonly shownMarkerKeys: Record<'main' | 'pickup', string | null> = { main: null, pickup: null };

  private v3SceneReadyPromise: Promise<void> = Promise.resolve();

  private v4ChunkStreamer: V4ChunkSceneStreamer | null = null;

  /**
   * @param session 試合の状態
   * @param viewport 画面の枠
   * @param lighting シーンの描画資源と照明
   */
  constructor(
    private readonly session: GameSession,
    private readonly viewport: GameViewport,
    private readonly lighting: GameSceneLighting,
  ) {}

  /**
   * 処理名: ロード画面オーバーレイ表示
   * 処理概要: 読み込み状況テキストとプログレスバーを備えたロード画面を表示し、更新用ハンドルを返す。
   * @param initialMessage 初期メッセージ
   * @param initialPercent 初期進捗率 (0-100)
   * @returns 進捗更新用オブジェクト
   */
  showLoadingOverlay(initialMessage: string, initialPercent = 0): { update: (text: string, percent?: number) => void } {
    const ov = this.viewport.createOverlay(`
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
  async waitForSpriteAssetsReady(updateStatus?: (text: string, percent?: number) => void): Promise<void> {
    if (!this.lighting.spriteRenderer) return;
    const update =
      updateStatus ?? this.showLoadingOverlay('アセットを読み込んでいます。しばらくお待ちください。', 80).update;
    update('3D シーン・スプライト・音声を読み込んでいます...', 82);
    await Promise.all([
      this.lighting.spriteRenderer.assets.ready ? Promise.resolve() : this.lighting.spriteRenderer.assets.loadAll(),
      this.v3SceneReadyPromise,
      this.session.audio.preloadNonBgmAssets(),
    ]);
    update('描画シェーダを準備しています...', 95);
    await new Promise<void>((r) => setTimeout(r, 0));
    this.warmUpSceneShaders();
    await this.prewarmFirstView();
    this.viewport.clearOverlay();
  }

  /**
   * 開始時の広域表示から自機へ寄る間に映るものを、ロード画面の裏で一度描いておく
   * 初めて描くときの頂点データの転送とシェーダの準備で、試合が始まってから画面と操作が 2 秒ほど止まるのを防ぐ。
   * カメラはこの後の focusSpawnCamera が初めの位置へ戻す。
   */
  private async prewarmFirstView(): Promise<void> {
    const local = this.resolveFocusPlayer();
    if (
      !local ||
      !this.session.world ||
      !this.viewport.renderer ||
      !this.viewport.cameraCtrl ||
      !this.lighting.spriteRenderer
    )
      return;
    this.viewport.cameraCtrl.snapTo(local.x, local.y);
    if (!this.session.isSpectator) this.startSpawnZoomFromMapCenter();
    this.lighting.spriteRenderer.sync(this.session.world, 0, local.id);
    for (let i = 0; i < PREWARM_VIEW_STEPS; i++) {
      this.updateCameraAndSeeThrough(local, null, PREWARM_VIEW_STEP_SEC, null);
      this.lighting.updateDayCycle(0);
      this.lighting.updatePostFx(this.viewport.cameraCtrl, 0);
      this.lighting.updateNightLights(local);
      this.lighting.renderScene();
      await waitForGpu(this.viewport.renderer.getContext());
      // 待っている間に画面が破棄されたら、残りは描かない
      if (!this.session.world || !this.viewport.renderer || !this.viewport.cameraCtrl) return;
    }
  }

  /**
   * シーン内の全メッシュ（初期非表示のロケット弾・爆発VFX含む）のシェーダーを事前コンパイルする
   */
  private warmUpSceneShaders(): void {
    if (!this.viewport.renderer || !this.lighting.scene || !this.viewport.cameraCtrl) return;
    const renderer = this.viewport.renderer;
    const scene = this.lighting.scene;
    const camera = this.viewport.cameraCtrl.camera;
    const hiddenNodes: THREE.Object3D[] = [];
    scene.traverse((obj) => {
      if (!obj.visible) {
        obj.visible = true;
        hiddenNodes.push(obj);
      }
    });
    /** シーンのシェーダをコンパイルする（爆発 VFX の全段階を含む） */
    const compileScene = () => {
      if (this.lighting.spriteRenderer) {
        this.lighting.spriteRenderer.explosionVfx.warmUp(() => {
          this.lighting.attachActorSeeThrough();
          renderer.compile(scene, camera);
        });
      } else {
        renderer.compile(scene, camera);
      }
    };
    try {
      // ポストエフェクト有効時は、シーンを描画先（トーンマッピングなし）の設定でコンパイルする
      if (this.viewport.postFx) {
        this.viewport.postFx.warmUp(compileScene);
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
  initThreeScene(world: WorldState): void {
    this.disposeThreeScene();
    for (const c of this.viewport.container.querySelectorAll('canvas')) {
      c.remove();
    }

    const settings = this.session.storage.loadSettings();
    // 時計を試合の開始時間の時刻へ（なしは昼固定）。生成時は強い方の時間帯で作り、最後に補間を反映する（§10.1）
    this.lighting.dayClockHours = startClockHours(normalizeStartTime(this.session.matchStartTime));
    Object.assign(this.lighting.dayLook.tuning, settings.nightTuning ?? DEFAULT_NIGHT_TUNING);
    computeDayLook(this.lighting.dayClockHours, this.lighting.dayLook);
    const tod = this.lighting.dayLook.dominant;
    this.lighting.dominantTod = tod;
    const palette = getTimeOfDayPalette(tod);
    const maxDpr = QUALITY_MAX_DPR[settings.quality] ?? 2.0;
    const maxDecals = QUALITY_MAX_DECALS[settings.quality] ?? 2048;
    this.lighting.graphicsFeatures = resolveGraphicsFeatures(
      settings.quality,
      parseGfxOverrides(window.location.search),
    );
    // スクランブル交差点の群衆の波はホストのワールドだけが作る（ゲストは歩行者の同期で見る。visual_update_daytime_tokyo.md §9.3）
    world.crowdWaveEnabled = !this.session.isGuest && this.lighting.graphicsFeatures.crowdWave;
    this.lighting.currentPalette = palette;

    this.viewport.updateViewportRotation();
    const { width: viewW, height: viewH } = this.viewport.getLogicalViewportSize();

    this.viewport.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
      stencil: true,
    });
    this.viewport.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.viewport.renderer.setSize(viewW, viewH);
    configureGameToneMapping(this.viewport.renderer);
    this.viewport.postFx = createPostFxPipeline(
      this.viewport.renderer,
      toPostFxOptions(this.lighting.graphicsFeatures),
      tod,
    );
    this.lighting.worldLightTime = 0;
    this.viewport.container.appendChild(this.viewport.renderer.domElement);
    this.lighting.bindMouseInput(this.viewport.renderer.domElement);

    this.lighting.scene = new THREE.Scene();
    // 空の色・霧・環境マップ・光（実ゲームプレビュー・エディタと共通。visual_update_daytime_tokyo.md §3.5）
    const daylight = setupDaylightScene(
      this.viewport.renderer,
      this.lighting.scene,
      tod,
      this.lighting.graphicsFeatures.heightHaze,
    );
    this.lighting.envRenderTarget = daylight.envRenderTarget;
    this.lighting.scene.environment = this.lighting.envRenderTarget?.texture ?? null;
    this.lighting.hemiLight = daylight.hemi;
    this.lighting.sunLight = daylight.sun;

    const v3Project = getCachedV3MapProject(world.map.id);
    this.lighting.spriteRenderer = new SpriteStackRenderer(
      tod,
      maxDecals,
      toSpriteRendererOptions(this.lighting.graphicsFeatures),
    );
    world.controlPreset = this.viewport.resolveControlPreset(settings.controlPreset, settings.touchControlMode);
    this.worldHudRenderer = new WorldHudRenderer();
    const markerGroups = this.rebuildDestinationMarkers(world);
    if (v3Project) {
      this.lighting.chunkRenderer = null;
      this.lighting.v3WorldGroup = new THREE.Group();
      this.lighting.scene.add(
        this.lighting.v3WorldGroup,
        this.lighting.spriteRenderer.group,
        this.worldHudRenderer.group,
        ...markerGroups,
      );
      // 吹き飛ばせる配置物（ワールドが持つ。マップの読み込みを待たずに置く）
      this.lighting.knockableRenderer?.dispose();
      this.knockables = KnockablePropSystem.fromProject(v3Project);
      this.lighting.knockableRenderer = new KnockablePropRenderer(
        this.knockables.props,
        createStreetGroundFn(v3Project),
      );
      this.lighting.scene.add(this.lighting.knockableRenderer.group);
      const targetGroup = this.lighting.v3WorldGroup;
      const seeThrough = createSeeThroughUniforms();
      this.lighting.v3SeeThrough = seeThrough;
      const worldLight = toWorldLightOptions(this.lighting.graphicsFeatures);
      const sceneOptions = {
        includePickupMarkers: false,
        ...toSceneFeatureOptions(this.lighting.graphicsFeatures, settings.quality),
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
          // 雲の影・木漏れ日（シェーダの事前コンパイルより前に差し込む。visual_update_daytime_tokyo.md §7.1・§7.2）
          applyWorldLightToGroup(targetGroup, getWorldLightUniforms(), worldLight);
          applySeeThroughToGroup(targetGroup, seeThrough);
          // 航空障害灯の大きさ・強さを現在の時間帯に合わせる（visual_update_daytime_tokyo.md §5.3）
          this.lighting.applyAviationLightLook(this.lighting.currentPalette);
          // 建物・高架の影の中の車両・人物を暗くする（shadow_sfx_and_casual_controls.md §1.4）
          this.lighting.spriteRenderer?.setShadowField(
            (targetGroup.userData.shadowField as ShadowField | undefined) ?? null,
          );
          // 高架下の暗さと雲の影を車両・人物にも掛ける（§7.4・§7.5）
          this.lighting.spriteRenderer?.setUnderDeckField(
            (targetGroup.userData.underDeckField as UnderDeckField | undefined) ?? null,
          );
          this.lighting.spriteRenderer?.setCloudShade(worldLight.cloudShadows ? this.actorCloudShade : null);
          this.lighting.mountCrows(targetGroup, v3Project.spec.seed);
          this.lighting.signalLights =
            (targetGroup.userData.trafficSignalLights as TrafficSignalLights | undefined) ?? null;
        });
    } else {
      this.v3SceneReadyPromise = Promise.resolve();
      this.lighting.v3WorldGroup = null;
      this.lighting.v3SeeThrough = null;
      this.lighting.chunkRenderer = new ChunkRenderer(world.map, tod);
      this.lighting.scene.add(
        this.lighting.chunkRenderer.group,
        this.lighting.spriteRenderer.group,
        this.worldHudRenderer.group,
        ...markerGroups,
      );
    }

    // 夕方・夜の路面照射・サーチライト（§10.4・§10.5。昼は描かない）
    this.lighting.vehicleLightPools = this.lighting.graphicsFeatures.vehicleLightPools
      ? new VehicleLightPoolRenderer()
      : null;
    this.lighting.searchlight = this.lighting.graphicsFeatures.searchlight ? new SearchlightRenderer() : null;
    if (this.lighting.vehicleLightPools) this.lighting.scene.add(this.lighting.vehicleLightPools.group);
    if (this.lighting.searchlight) this.lighting.scene.add(this.lighting.searchlight.group);
    this.viewport.cameraCtrl = new CameraController(viewW / Math.max(1, viewH), settings.cameraMode ?? 'classic');
    if (this.lighting.mobileBaseZoomEnabled) {
      this.viewport.cameraCtrl.setBaseZoom(settings.mobileBaseZoom ?? MOBILE_BASE_ZOOM.standard);
    }
    this.lighting.applyDayBlend(true);
  }

  /**
   * 現在のフォーカス対象プレイヤー解決
   * 観戦モード時は観戦ターゲット（または先頭プレイヤー）、通常時は自機プレイヤーを返す。
   * ゲームループとHUD更新で同一のプレイヤー解決ロジックを共有するために実装。
   * @returns フォーカス対象のプレイヤー、存在しない場合は undefined
   */
  resolveFocusPlayer(): PlayerEntity | undefined {
    if (!this.session.world) return undefined;
    if (this.session.isSpectator) {
      return (
        this.session.world.players.get(this.session.spectateTargetId ?? '') ??
        Array.from(this.session.world.players.values())[0]
      );
    }
    return this.session.world.players.get(this.session.localPlayerId);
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
  updateCameraAndSeeThrough(
    local: PlayerEntity,
    veh: VehicleActor | null,
    rawDt: number,
    lastSampledInput: PlayerInputState | null,
  ): void {
    if (!this.session.world || !this.viewport.cameraCtrl || !this.viewport.renderer) return;
    const isPan = lastSampledInput ? (lastSampledInput.actions & InputAction.CAMERA_PAN) !== 0 : false;
    const panScale = isPan ? 16 : 0;
    const panX = (lastSampledInput?.moveX ?? 0) * panScale;
    const panY = (lastSampledInput?.moveY ?? 0) * panScale;
    this.updateViewCamera(local, veh, rawDt, panX, panY);

    // Camera.updateMatrixWorld は matrixWorldInverse も更新する（自動更新のため強制フラグは不要）
    this.viewport.cameraCtrl.camera.updateMatrixWorld();

    const head = this.seeThroughHeadTmp.set(local.x, local.z + 0.8, local.y);
    const screen = computeSeeThroughView(this.viewport.cameraCtrl.camera, head);
    // 開始のズームではマップの中央から寄るので、自機が見えていてもカメラが高い建物の中を通る
    screen.nearCutAlways = this.viewport.cameraCtrl.isSpawnZooming();
    // フリーカメラは建物に寄って見るためのものなので、そばの面を抜かない
    if (this.lighting.freeCamera.isActive()) screen.nearCutMeters = 0;
    if (this.lighting.chunkRenderer) {
      const southTile = this.session.world.getTileAtWorld(local.x, local.y + this.session.world.map.tileSize);
      const occluded = southTile === TileType.BUILDING;
      this.lighting.chunkRenderer.updateSeeThrough({ ...screen, occluded }, rawDt);
    } else {
      this.updateV3SeeThrough(head, screen, rawDt, travelHeading(veh ?? local));
    }
  }

  /**
   * 処理名: 視点カメラの更新
   * 処理概要: 通常は自機（観戦対象）へ追従させ、フリーカメラ中は追従せずフリーカメラの姿勢をゲームのカメラへ写す（replay_and_free_camera.md §4.2）。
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
    if (!this.session.world || !this.viewport.cameraCtrl) return;
    if (this.lighting.freeCamera.isActive()) {
      this.lighting.freeCamera.update(rawDt);
      this.lighting.freeCamera.applyTo(this.viewport.cameraCtrl.camera);
      return;
    }
    this.startRespawnZoom(local);
    // 自機のいる段の高さを渡す（省くと、高架の上でも真下の地上の高さになる）
    const groundZ = this.session.world.getGroundElevationAt(local.x, local.y, local.z);
    const airHeight = veh ? 0 : Math.max(0, local.z - groundZ);
    this.viewport.cameraCtrl.update(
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
    if (this.session.isSpectator || local.id !== this.session.localPlayerId) return;
    if (local.alive && this.lighting.spawnZoomArmed) {
      this.viewport.cameraCtrl?.snapTo(local.x, local.y);
      this.startSpawnZoomFromMapCenter();
    }
    this.lighting.spawnZoomArmed = !local.alive;
  }

  /**
   * マップの中心の上空から自機へ寄る演出を始める
   */
  startSpawnZoomFromMapCenter(): void {
    if (!this.session.world) return;
    const { x, y } = mapCenterOf(this.session.world);
    this.viewport.cameraCtrl?.startSpawnZoom({ x, y, z: this.session.world.getGroundElevationAt(x, y) });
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
    const isFree = this.lighting.freeCamera.isActive();
    const focus = isFree ? this.lighting.freeCamera.getCenter() : { x: head.x, y: head.z };
    const isZooming = !isFree && cameraCtrl.isSpawnZooming();
    const cullCenter = isZooming ? { x: cameraCtrl.getCenterX(), y: cameraCtrl.getCenterY() } : focus;
    if (!this.v4ChunkStreamer) {
      updateV3SceneCulling(worldGroup, cullCenter.x, cullCenter.y, world.elapsedSec);
      return;
    }
    const extraArea = isZooming || this.lighting.spawnZoomArmed ? spawnViewAreaOf(world) : null;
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
      this.session.world?.players.get(this.session.localPlayerId) ??
      Array.from(this.session.world?.players.values() ?? [])[0];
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
      await streamer.initAt(initX, initY, this.session.isSpectator ? null : spawnViewAreaOf(world));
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
    if (!this.lighting.v3SeeThrough || !this.lighting.v3WorldGroup || !this.viewport.cameraCtrl || !this.session.world)
      return;
    this.updateV3Chunks(this.lighting.v3WorldGroup, this.session.world, this.viewport.cameraCtrl, head);
    this.v3OcclusionTimer -= rawDt;
    if (this.v3OcclusionTimer <= 0) {
      this.v3OcclusionTimer = V3_OCCLUSION_CHECK_INTERVAL_SEC;
      const { world } = this.session;
      const { v3WorldGroup: group } = this.lighting;
      const camera = this.viewport.cameraCtrl.camera.position;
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
      this.lighting.v3Occluded = detectCameraOcclusion(camera, head, group);
      this.v3Ceilings = sampleCeilings(head, heading, camera.y, ceilingWorld, group);
    }
    updateSeeThroughUniforms(
      this.lighting.v3SeeThrough,
      { ...screen, occluded: this.lighting.v3Occluded, ceilings: this.v3Ceilings },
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
    const aimPreview = this.viewport.input.getAimPreview();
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
    if (!this.session.world || !this.viewport.cameraCtrl || !this.worldHudRenderer) return;
    const showMission = local.id === this.session.localPlayerId || this.session.isSpectator;
    const isTutorial = Boolean(this.session.world.tutorial?.isEnabled());
    const ownMission = showMission && !isTutorial ? this.session.world.vehicleMissions.getMission(local.id) : null;
    const tutorialMarker = showMission ? (this.session.world.tutorial?.getActiveMarker() ?? null) : null;
    if (tutorialMarker) {
      this.syncDestinationMarkerVfx(ownMission, local.id, rawDt, tutorialMarker);
    } else {
      this.syncDestinationMarkerVfx(ownMission, local.id, rawDt);
    }

    this.viewport.hudUpdater.fillHudPlayerBuffers(this.session.world);
    const otherPlayers = computeRadarIndicators(local, this.viewport.hudUpdater.radarPlayersBuf);
    this.updateMinimap(this.session.world, local, otherPlayers, ownMission, tutorialMarker);
    const indicators = this.viewport.hudUpdater.updatePlayerPointers(
      this.session.world,
      otherPlayers,
      this.pointerOverlay,
      this.viewport.cameraCtrl.camera,
      this.viewport.container.clientWidth,
      this.viewport.container.clientHeight,
    );
    const destinationArrow = this.viewport.hudUpdater.updateDestinationPointer(
      local,
      ownMission,
      this.pointerOverlay,
      this.viewport.cameraCtrl.camera,
      this.viewport.container.clientWidth,
      this.viewport.container.clientHeight,
      tutorialMarker,
    );
    const orbitArrows = computeOrbitArrowPositions(local.x, local.y, Boolean(local.vehicleId), indicators);
    const nameTags = computeNameTags(local.id, this.viewport.hudUpdater.nameTagInputsBuf);
    this.worldHudRenderer.sync(
      this.viewport.floatingPool,
      orbitArrows,
      nameTags,
      this.viewport.cameraCtrl.getHudZoomScale(),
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
    if (!this.viewport.minimap) return;
    const vehicle = local.vehicleId ? world.vehicles.get(local.vehicleId) : undefined;
    const markers = mission ? missionMarkersOf(mission) : tutorialMarker ? [tutorialMarker] : [];
    this.viewport.minimap.update(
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
      const completed = this.session.world?.vehicleMissions.recentEvents.some(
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
    if (!this.session.isGuest || !local) return;
    this.session.audioDirector.processHostCombatAudio(
      world,
      this.session.localPlayerId,
      local.x,
      local.y,
      this.viewport.cameraCtrl,
      (x, y, z, cls, lx, ly) => this.lighting.triggerPostFxShock(x, y, z, cls, lx, ly),
    );
  }

  /**
   * 画面が隠れている間の更新（描画を省き、音・通知の期限・時間帯だけを進める）
   * @param local フォーカス対象プレイヤー
   * @param rawDt フレーム経過時間（秒）
   */
  updateWithoutRendering(local: PlayerEntity | undefined, rawDt: number): void {
    if (!this.session.world) return;
    this.viewport.noticeStack.update(rawDt);
    this.viewport.floatingPool.update(rawDt);
    this.playGuestCombatAudio(this.session.world, local);
    if (this.session.isGuest) this.session.world.clearTickEvents();
    this.lighting.worldLightTime += rawDt;
    this.lighting.updateDayCycle(rawDt);
  }

  /**
   * ワールドUI・スプライト・3Dシーン描画の更新
   * スコア・タイマー・レーダー矢印・ネームタグ・スプライトを同期し画面を描画する。
   * frame関数の認知的複雑度を10以下に抑えるために実装。
   * @param local フォーカス対象プレイヤー
   * @param rawDt フレーム経過時間（秒）
   */
  updateWorldHudAndRender(local: PlayerEntity | undefined, rawDt: number): void {
    if (
      !this.session.world ||
      !this.viewport.renderer ||
      !this.lighting.scene ||
      !this.viewport.cameraCtrl ||
      !this.lighting.spriteRenderer
    )
      return;
    for (const c of this.session.world.rules.combatants) {
      this.viewport.scoreHud.setTargetScore(c.id, c.score);
    }
    this.viewport.scoreHud.update(rawDt);
    this.viewport.timerHud.update(this.session.world.rules.getRemainingSec(), rawDt);
    this.viewport.noticeStack.update(rawDt);
    this.viewport.floatingPool.update(rawDt);

    if (this.worldHudRenderer && local) {
      this.syncLocalWorldHud(local, rawDt);
    }

    this.playGuestCombatAudio(this.session.world, local);
    this.lighting.spriteRenderer.sync(
      this.session.world,
      rawDt,
      this.session.isSpectator
        ? (this.session.spectateTargetId ?? this.session.localPlayerId)
        : this.session.localPlayerId,
    );
    if (this.session.isGuest) {
      this.session.world.clearTickEvents();
    }
    this.lighting.updateHeightHaze();
    this.lighting.worldLightTime += rawDt;
    this.lighting.updateDayCycle(rawDt);
    updateWorldLightUniforms(getWorldLightUniforms(), this.lighting.worldLightTime, this.lighting.cloudStrength);
    this.lighting.updatePostFx(this.viewport.cameraCtrl, rawDt);
    // カラスは午前、ハトは昼〜夕方だけ（§9.1・§9.5）
    this.lighting.crowRenderer?.update(rawDt, this.crowActors, isBirdActive('crow', this.lighting.dayClockHours));
    this.lighting.pigeonRenderer?.update(rawDt, this.crowActors, isBirdActive('pigeon', this.lighting.dayClockHours));
    this.lighting.signalLights?.update(this.session.world.elapsedSec);
    this.lighting.updateNightLights(local);
    // 配置物はホスト・ゲストとも手元の車両との当たりで動かす（同期しない）
    if (this.knockables) {
      this.knockables.step(rawDt, this.session.world.vehicles.values(), this.knockableHidden);
      this.lighting.knockableRenderer?.update(this.knockables.props);
    }
    this.lighting.renderScene();
    if (this.viewport.hudLayer) {
      this.viewport.hudUpdater.updateHud(
        this.viewport.hudLayer,
        this.session.world,
        this.resolveFocusPlayer(),
        this.shouldShowSpectateBanner(),
        this.viewport.touchOverlay.getControlMode(),
        this.viewport.scoreHud,
        this.viewport.timerHud,
        this.viewport.noticeStack,
        this.session.audio,
      );
    }
  }

  private readonly seeThroughHeadTmp = new THREE.Vector3();

  pointerOverlay: PlayerPointerOverlay | null = null;

  /**
   * 画面上部の「参照モード」バナーを表示するかを判定する
   * hidden=1 のリプレイ再生中は非表示にする（replay_and_free_camera.md §3.2）。
   * @returns 表示する場合は true
   */
  private shouldShowSpectateBanner(): boolean {
    return this.session.isSpectator && !(this.session.hiddenMode && this.session.isReplay);
  }

  /**
   * 現在の Three.js シーン・スプライトレンダラー・WebGLRenderer を解放する
   */
  disposeThreeScene(): void {
    // 読み込み済みのチャンクとワールドのメッシュを、結果画面やタイトルの間まで抱え続けない
    this.v4ChunkStreamer?.dispose();
    this.v4ChunkStreamer = null;
    disposeThreeResources(this.lighting, this.viewport);
  }
}
