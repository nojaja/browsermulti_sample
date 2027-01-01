import * as THREE from 'three';
import { cloudShadeFactor } from '../../domain/placement/cloudShadow';
import type { CrowPerchFn, CrowRoost } from '../../domain/vfx/crows';
import { DEFAULT_START_TIME, type StartTimeSetting, advanceDayClock } from '../../domain/vfx/dayCycle';
import { type NightTuning } from '../../domain/vfx/nightTuning';
import { applySeeThroughToActors } from '../../map/ActorSeeThrough';
import { setV3AviationLightLook } from '../../map/RooftopLayer';
import { type CeilingSamples, type SeeThroughUniforms } from '../../map/SeeThroughShader';
import { setShadowSun } from '../../map/SunShadow';
import type { TrafficSignalLights } from '../../map/TrafficSignalMesh';
import { V4ChunkSceneStreamer } from '../../map/v4ChunkStreamer';
import {
  applyDayLookSunLight,
  applyDayLookToScene,
  applyDayLookToShared,
  computeDayLook,
  createDayLook,
  dayLookNightTone,
} from '../../shared/DayLook';
import { type GraphicsFeatures, resolveGraphicsFeatures } from '../../shared/GraphicsFeatures';
import {
  type TimeOfDay,
  type TimeOfDayPalette,
  applyHeightHaze,
  getTimeOfDayPalette,
} from '../../shared/LightingShadowSystem';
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
import { type ExplosionClass } from '../game/constants';
import { KnockablePropSystem } from '../game/KnockablePropSystem';
import { WorldState } from '../game/WorldState';
import type { PlayerEntity } from '../game/WorldTypes';
import { InputAction } from '../input/InputManager';
import { computeMouseAimAngle } from '../input/mouseAim';
import { FloatingScorePool } from '../ui/FloatingScorePool';
import { MatchTimerHud } from '../ui/MatchTimerHud';
import { NotificationStack } from '../ui/NotificationStack';
import { detectTouchDevice } from '../ui/orientation';
import { ScoreHudManager } from '../ui/ScoreHudController';
import { WorldHudRenderer } from '../ui/WorldHudRenderer';
import { createCrowActorSource } from './CrowActorSource';
import { GameViewport } from './GameViewport';
import { HIDDEN_MODE_PARAM, isHiddenModeEnabled } from './HiddenMode';
import { MatchAudioDirector } from './MatchAudioDirector';
import { StorageService } from './StorageService';

/** シーンの描画資源・マウス照準と昼夜の照明・後処理を管理する。 */
export abstract class GameSceneLighting extends GameViewport {
  protected storage = new StorageService();

  protected audio = new AudioEngine();

  protected readonly audioDirector = new MatchAudioDirector(this.audio);

  protected scene: THREE.Scene | null = null;

  protected envRenderTarget: THREE.WebGLRenderTarget | null = null;

  /** 雲の流れ・葉の揺れの時刻 [秒]（各端末ローカル。visual_update_daytime_tokyo_spec §7） */
  protected worldLightTime = 0;

  /** 現在の時間帯の雲の影・照り返しの強さ（昼 1、夕方・夜 0。時間帯の補間では途中の値） */
  protected cloudStrength = 1;

  /** ゲーム内の時計 [時]（null = 開始時間「なし」で昼固定。visual_update_daytime_tokyo_spec §10.1） */
  protected dayClockHours: number | null = null;

  /** 試合の開始時間（試合の設定。ゲストはホストから受け取る。§10.1） */
  protected matchStartTime: StartTimeSetting = DEFAULT_START_TIME;

  /** 今の時刻の見た目（パレット・強さ・太陽。使い回す。§10.1・§10.6） */
  protected readonly dayLook = createDayLook();

  /** 時間帯ごとに切り替えるもの（ヘッドライト・旧タイル描画の窓）の今の時間帯 */
  protected dominantTod: TimeOfDay = 'noon';

  /**
   * 車両・人物の雲の影の明るさ係数（毎フレーム呼ばれるため、生成済みの関数を使い回す）
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 係数
   */
  protected readonly actorCloudShade = (x: number, y: number): number =>
    cloudShadeFactor(x, y, this.worldLightTime, this.cloudStrength);

  protected hemiLight: THREE.HemisphereLight | null = null;

  /** 描画機能の有効・無効（品質プリセットと ?gfx= から解決。visual_update_daytime_tokyo_spec §2.3） */
  protected graphicsFeatures: GraphicsFeatures = resolveGraphicsFeatures('medium');

  /** 現在の時間帯パレット（毎フレームの高さのかすみの計算に使う） */
  protected currentPalette: TimeOfDayPalette = getTimeOfDayPalette('noon');

  protected sunLight: THREE.DirectionalLight | null = null;

  protected chunkRenderer: ChunkRenderer | null = null;

  protected v3WorldGroup: THREE.Group | null = null;

  /** v3 ワールド（建物・高架・歩道・モデル）の See-Through ユニフォーム */
  protected v3SeeThrough: SeeThroughUniforms | null = null;

  /** v3 遮蔽判定（レイキャスト）の間引き用経過時間と直近の判定結果 */
  protected v3OcclusionTimer = 0;

  protected v3Occluded = false;
  /** 進行方向と左右の、道を覆う天井（遮蔽と同じ間隔で調べる） */
  protected v3Ceilings: CeilingSamples | undefined;

  protected spriteRenderer: SpriteStackRenderer | null = null;

  /** カラスの群れ（visual_update_daytime_tokyo_spec §9.1。無効なら null） */
  protected crowRenderer: CrowFlockRenderer | null = null;

  protected pigeonRenderer: PigeonFlockRenderer | null = null;

  /** 日本の信号機の灯（シーンのワールドグループが持つ。Phase 7 フィードバック） */
  protected signalLights: TrafficSignalLights | null = null;

  /** 車両で吹き飛ばせる配置物の描画（Phase 7 フィードバック） */
  knockableRenderer: KnockablePropRenderer | null = null;

  /** ヘッドライト・テールランプの路面照射（visual_update_daytime_tokyo_spec §10.4。無効なら null） */
  vehicleLightPools: VehicleLightPoolRenderer | null = null;

  /** 警察ヘリのサーチライト（§10.5。無効なら null） */
  searchlight: SearchlightRenderer | null = null;

  /** 灯りの強さ（時間帯の補間から。昼 0。§10.2〜§10.5） */
  private nightStrength = 0;

  /** 吹き飛ばせる配置物の当たりと動き（見た目だけなのでワールドに入れず、各クライアントで計算する） */
  protected knockables: KnockablePropSystem | null = null;

  /**
   * 誰からも見えていないか（飛んだ配置物を元へ戻す判定。毎フレーム関数を作らないため持っておく）
   * @param x X
   * @param y Y
   * @returns 見えていなければ true
   */
  protected readonly knockableHidden = (x: number, y: number): boolean =>
    this.world?.isOutsideAllPlayersVisibility(x, y) ?? true;

  protected readonly crowActors = createCrowActorSource(() => this.world);

  protected worldHudRenderer: WorldHudRenderer | null = null;

  /** 目的地マーカー（main = 売却・降車、pickup = 乗車。バスは両方を同時に出す） */
  protected destinationMarkers: Record<'main' | 'pickup', DestinationMarkerVfx> | null = null;
  /** 自分が倒れていて、復活したら広域表示から寄るか */
  protected spawnZoomArmed = false;
  /** 表示中の目的地マーカーのキー */
  protected readonly shownMarkerKeys: Record<'main' | 'pickup', string | null> = { main: null, pickup: null };

  protected scoreHud = new ScoreHudManager();

  protected timerHud = new MatchTimerHud();

  protected noticeStack = new NotificationStack();

  protected floatingPool = new FloatingScorePool();

  protected world: WorldState | null = null;

  protected localPlayerId = 'p1';

  protected v3SceneReadyPromise: Promise<void> = Promise.resolve();

  protected v4ChunkStreamer: V4ChunkSceneStreamer | null = null;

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
  protected bindMouseInput(canvas: HTMLCanvasElement): void {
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
  protected applyAviationLightLook(palette: TimeOfDayPalette): void {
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
  protected updateDayCycle(dt: number): void {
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
  protected applyDayBlend(force: boolean): void {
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
  protected mountCrows(worldGroup: THREE.Group, seed: number): void {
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
  protected updatePostFx(cameraCtrl: CameraController, rawDt: number): void {
    if (!this.postFx) return;
    this.postFx.update(rawDt, cameraCtrl.camera);
    // フリーカメラ中は寄りが進まないため、ぼかしも掛けない
    this.postFx.setZoomBlur(this.freeCamera.isActive() ? 0 : cameraCtrl.getSpawnZoomBlur());
  }

  /**
   * 高架の上の車・人物・タイヤ痕・エフェクト・ヘッドライトの照射・鳥を、床版と同じ窓で透かす（graphics_shadow_and_occlusion §2.3）
   */
  protected attachActorSeeThrough(): void {
    if (!this.v3SeeThrough) return;
    for (const layer of [this.spriteRenderer, this.vehicleLightPools, this.crowRenderer, this.pigeonRenderer]) {
      if (layer) applySeeThroughToActors(layer.group, this.v3SeeThrough);
    }
  }

  /**
   * シーンを画面へ描く（ポストエフェクトが有効ならパイプラインを通す。visual_update_daytime_tokyo_spec §6）
   */
  protected renderScene(): void {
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

  /** 日中（スモール）でもヘッドライトプールを弱く表示するための最小強さ */
  private static readonly DAYTIME_LIGHT_POOL_STRENGTH = 0.4;

  /**
   * 車両の路面照射とサーチライトを置く（日中はスモールを弱く、夕方・夜はロー/ハイビームを強く描く。visual_update_daytime_tokyo_spec §10.4・§10.5）
   * @param local 自機（観戦中は無し）
   */
  protected updateNightLights(local: PlayerEntity | undefined): void {
    if (!this.world || !this.cameraCtrl) return;
    const poolStrength = Math.max(this.nightStrength, GameSceneLighting.DAYTIME_LIGHT_POOL_STRENGTH);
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
  protected updateHeightHaze(): void {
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
}
