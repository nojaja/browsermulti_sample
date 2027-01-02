import * as THREE from 'three';
import { getProjectTerrainSurface } from '../domain/road/roadCorridor';
import { CHUNK_METERS } from '../domain/schema/mapSchema';
import { setV3AviationLightLook } from '../map/buildings/RooftopLayer';
import { mountDayTimeSlider } from '../map/preview/DayTimeSlider';
import {
  applyWorldLightToGroup,
  getWorldLightUniforms,
  updateWorldLightUniforms,
} from '../map/shaders/WorldLightShader';
import { updateV3SceneCulling } from '../map/V3SceneBuilder';
import { setupDaylightScene } from '../shared/DaylightScene';
import { applyDayLookToScene, applyDayLookToShared, computeDayLook, createDayLook } from '../shared/DayLook';
import {
  parseGfxOverrides,
  resolveGraphicsFeatures,
  toPostFxOptions,
  toSceneFeatureOptions,
  toWorldLightOptions,
} from '../shared/GraphicsFeatures';
import { createPostFxPipeline } from '../shared/PostFxPipeline';
import { mountPreviewCameraModeSelect } from '../shared/PreviewCameraModeSelect';
import {
  computeEditorOrbitDelta,
  createEditorPreviewCameraRig,
  pickPreviewGroundPoint,
  renderEditorPreviewCamera,
  resolveEditor3dDragMode,
} from './EditorPreviewCamera';
import { EditorPreviewScene } from './EditorPreviewScene';
import {
  buildEditorScreenshotFilename,
  captureCanvasPngDataUrl,
  downloadDataUrl,
  mountEditorScreenshotButton,
} from './EditorScreenshot';
import { buildEditorUrlSearch, parseEditorUrlState } from './EditorUrlState';
import type { EditorViewState } from './EditorViewState';
import { coalesceToFrame } from './frameQueue';
import { MapEditorStore } from './MapEditorStore';

/** 3D 表示のコンテナ・編集状態・ステータス出力。 */
interface PreviewOptions {
  container3d: HTMLDivElement;
  state: EditorViewState;
  store: MapEditorStore;
  statusInfo: HTMLElement;
  showWorldCoords: (x: number, y: number) => void;
}
/**
 * 3D 表示とカメラ操作を準備する。
 * @param options 表示先と共有する編集状態
 * @returns 再描画・時刻復元・URL 同期の操作
 */
export function mountEditorPreview(options: PreviewOptions) {
  const { container3d, state, store, statusInfo } = options;
  // 3D 簡易プレビュー (マウス移動 + ホイールズーム + 実ゲームプレビューと共通のカメラモード切替)
  const renderer3d = new THREE.WebGLRenderer({ antialias: true, stencil: true });
  container3d.appendChild(renderer3d.domElement);
  const scene3d = new THREE.Scene();
  scene3d.background = new THREE.Color(0x0f172a);
  const initialUrlState = parseEditorUrlState(window.location.search);
  const cameraRig3d = createEditorPreviewCameraRig(4 / 3, initialUrlState.cam ?? 'free', initialUrlState.h);
  if (initialUrlState.yaw !== undefined || initialUrlState.tilt !== undefined) {
    const cur = cameraRig3d.getFreeOrbit();
    const yawRad = initialUrlState.yaw !== undefined ? (initialUrlState.yaw * Math.PI) / 180 : cur.yawRad;
    const tiltRad = initialUrlState.tilt !== undefined ? (initialUrlState.tilt * Math.PI) / 180 : cur.tiltRad;
    cameraRig3d.setFreeOrbit(yawRad, tiltRad);
  }
  const { syncUrlState, startUrlSync } = createUrlSync(state, cameraRig3d, () => previewHours);
  // 描画機能は実ゲームプレビューと同じく High 相当を既定とし、?quality=low|medium|high / ?gfx= で切り替える（§2.3）
  const editorQuality = new URLSearchParams(window.location.search).get('quality') ?? 'high';
  const editorFeatures = resolveGraphicsFeatures(editorQuality, parseGfxOverrides(window.location.search));
  // ゲーム本体・実ゲームプレビューと同じ描画環境（トーンマッピング・空の色・高さのかすみ・光。§3.2・§3.5）
  const daylight3d = setupDaylightScene(renderer3d, scene3d, 'noon', editorFeatures.heightHaze);
  // ポストエフェクトも実ゲームプレビューと同じ指定で通す（§6）
  const postFx3d = createPostFxPipeline(renderer3d, toPostFxOptions(editorFeatures), 'noon');
  // 時刻スライダーの時刻（null = 昼固定）と、ゲーム本体と同じ時刻の見た目の反映（§10.7）
  let previewHours: number | null = null;
  const dayLook3d = createDayLook();
  /** 時刻の見た目（空・光・色調補正・雲の影・照り返し・灯り・太陽と影）をプレビューへ反映する */
  const applyPreviewDayTime = () => {
    computeDayLook(previewHours, dayLook3d);
    applyDayLookToScene(dayLook3d, { scene: scene3d, hemi: daylight3d.hemi, sun: daylight3d.sun });
    daylight3d.palette = dayLook3d.palette;
    applyDayLookToShared(dayLook3d, { windowGlow: editorFeatures.windowGlow });
    postFx3d?.setDayBlend(dayLook3d.blend);
    // 雲の影・木漏れ日は静止画なので時刻 0 の模様（§7.1・§7.2）
    updateWorldLightUniforms(getWorldLightUniforms(), 0, dayLook3d.cloudStrength);
    for (const group of preview3d.group.children) {
      setV3AviationLightLook(group, dayLook3d.palette.aviationLightRadius, dayLook3d.palette.aviationLightIntensity);
    }
  };

  let previewWidth = 0;
  let previewHeight = 0;
  /** 3D プレビューを現在のカメラ位置で描画し、ステータスを更新する */
  const render3DCamera = () => {
    const w = container3d.clientWidth || 800;
    const h = container3d.clientHeight || 600;
    if (w !== previewWidth || h !== previewHeight) {
      previewWidth = w;
      previewHeight = h;
      renderer3d.setSize(w, h);
      postFx3d?.setSize();
    }
    const camera3d = renderEditorPreviewCamera(cameraRig3d, state.camX, state.camY, w, h);
    updateV3SceneCulling(preview3d.group, state.camX, state.camY, 0);
    daylight3d.updateHaze(cameraRig3d.getHeight());
    if (postFx3d) {
      postFx3d.render(scene3d, camera3d);
    } else {
      renderer3d.render(scene3d, camera3d);
    }
    const focusCx = Math.max(0, Math.floor(state.camX / CHUNK_METERS));
    const focusCy = Math.max(0, Math.floor(state.camY / CHUNK_METERS));
    statusInfo.textContent = `3Dプレビュー (共通レンダラ): チャンク (${focusCx}, ${focusCy}) | 高度 ${Math.round(cameraRig3d.getHeight())}m | 左ドラッグで回転/角度変更・右ドラッグで移動（自由俯瞰33°）・Hで角度リセット・ホイールでズーム`;
  };

  const preview3d = new EditorPreviewScene(
    {
      includePickupMarkers: false,
      ...toSceneFeatureOptions(editorFeatures, editorQuality),
    },
    /**
     * 構築済みのシーンへ光と時刻を反映して描画する
     * @param previewGroup 新しいプレビューシーン
     */
    (previewGroup) => {
      // 雲の影・木漏れ日も実ゲームプレビューと同じ指定で通す（§7.1・§7.2）
      applyWorldLightToGroup(previewGroup, getWorldLightUniforms(), toWorldLightOptions(editorFeatures));
      applyPreviewDayTime();
      queue3DCamera();
    },
    { loadRadiusMeters: 550, unloadRadiusMeters: 800, progressive: true },
  );
  scene3d.add(preview3d.group);

  /**
   * 3Dシーンの非同期構築エラーをステータスに表示する
   * @param error 構築エラー
   */
  const reportPreviewError = (error: unknown) => {
    statusInfo.textContent = `3Dプレビューの構築に失敗しました: ${String(error)}`;
    console.error(error);
  };

  /** 注視点の周辺を構築し、現時点のシーンを描画する */
  const update3DCamera = () => {
    if (state.mode !== '3d') return;
    void preview3d.update(store.getProject(), state.camX, state.camY)?.catch(reportPreviewError);
    render3DCamera();
  };

  /** 連続した操作を次の描画フレームにまとめる */
  const queue3DCamera = coalesceToFrame(update3DCamera);

  mountPreviewCameraModeSelect(
    container3d,
    cameraRig3d,
    () => {
      queue3DCamera();
      syncUrlState(true);
    },
    {
      id: 'editor-camera-mode',
      position: 'absolute',
    },
  );
  /**
   * 3D 簡易プレビューの現在フレームを PNG データ URL として取得する
   * @returns PNG データ URL
   */
  const capture3DScreenshotDataUrl = (): string =>
    captureCanvasPngDataUrl(renderer3d.domElement, () => {
      render3DCamera();
    });
  mountEditorScreenshotButton(container3d, () => {
    const dataUrl = capture3DScreenshotDataUrl();
    const mapId = state.activeMapId ?? store.getProject().spec.id ?? 'map';
    const filename = buildEditorScreenshotFilename(mapId, state.camX, state.camY, cameraRig3d.getHeight());
    downloadDataUrl(dataUrl, filename);
    statusInfo.textContent = `スクリーンショットを保存しました: ${filename}`;
  });
  (window as unknown as { __editorCapture3D?: () => string }).__editorCapture3D = capture3DScreenshotDataUrl;
  // 時刻スライダー（1 分刻みで 1 日分。§10.7）
  const dayTimeSlider = mountDayTimeSlider(container3d, (hours) => {
    previewHours = hours;
    applyPreviewDayTime();
    void preview3d.setNightLighting(dayLook3d.nightStrength > 0.001)?.catch(reportPreviewError);
    queue3DCamera();
    syncUrlState();
  });

  bindPreviewGestures(options, renderer3d, cameraRig3d, queue3DCamera, syncUrlState);

  /**
   * URL の時刻を照明とスライダーに反映する。
   * @param hours 初期時刻
   */
  function setTime(hours: number) {
    previewHours = hours;
    dayTimeSlider.setHours(hours);
    applyPreviewDayTime();
    void preview3d.setNightLighting(dayLook3d.nightStrength > 0.001)?.catch(reportPreviewError);
  }
  return {
    initialUrlState,
    preview3d,
    renderer3d,
    cameraRig3d,
    syncUrlState,
    update3DCamera,
    render3DCamera,
    setTime,
    startUrlSync,
  };
}

/**
 * 初期状態の復元後にカメラ操作をまとめて URL に反映する。
 * @param state 表示状態
 * @param cameraRig3d プレビューカメラ
 * @param hours 現在のプレビュー時刻
 * @returns 同期開始と更新予約
 */
function createUrlSync(
  state: EditorViewState,
  cameraRig3d: ReturnType<typeof createEditorPreviewCameraRig>,
  hours: () => number | null,
) {
  let urlSyncTimer: number | null = null;
  let urlSyncEnabled = false;
  /** 現在の表示状態（ビュー・マップ・座標・カメラ・ズーム・時刻）を URL クエリへ同期する */
  const applyUrlSyncNow = () => {
    if (!urlSyncEnabled || typeof window.history?.replaceState !== 'function') return;
    const orbit = cameraRig3d.getFreeOrbit();
    const nextSearch = buildEditorUrlSearch(window.location.search, {
      view: state.mode,
      map: state.activeMapId,
      x: state.camX,
      y: state.camY,
      cam: cameraRig3d.getMode(),
      h: cameraRig3d.getHeight(),
      yaw: (orbit.yawRad * 180) / Math.PI,
      tilt: (orbit.tiltRad * 180) / Math.PI,
      zoom: state.zoom,
      time: hours(),
    });
    const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  };
  /**
   * URL クエリ同期を予約または即時実行する
   * @param immediate 即時反映する場合は true
   */
  const syncUrlState = (immediate = false) => {
    if (!urlSyncEnabled) return;
    if (urlSyncTimer !== null) {
      window.clearTimeout(urlSyncTimer);
      urlSyncTimer = null;
    }
    if (immediate) {
      applyUrlSyncNow();
    } else {
      urlSyncTimer = window.setTimeout(() => {
        urlSyncTimer = null;
        applyUrlSyncNow();
      }, 120);
    }
  };
  /** 初期表示の復元後に同期を有効化する。 */
  function startUrlSync() {
    urlSyncEnabled = true;
    syncUrlState(true);
  }
  return { syncUrlState, startUrlSync };
}
/**
 * プレビュー領域の回転・移動・拡縮を登録する。
 * @param options 操作対象
 * @param renderer3d 描画先
 * @param cameraRig3d プレビューカメラ
 * @param queue3DCamera 再描画予約
 * @param syncUrlState URL 更新予約
 */
function bindPreviewGestures(
  options: PreviewOptions,
  renderer3d: THREE.WebGLRenderer,
  cameraRig3d: ReturnType<typeof createEditorPreviewCameraRig>,
  queue3DCamera: () => void,
  syncUrlState: (immediate?: boolean) => void,
) {
  const { state, store, container3d, showWorldCoords } = options;
  let drag3dMode: 'none' | 'pan' | 'orbit' = 'none';
  let drag3dStart = { x: 0, y: 0, camX: 0, camY: 0 };
  container3d.addEventListener('contextmenu', (e) => e.preventDefault());
  container3d.addEventListener('mousedown', (e) => {
    // カメラモード選択 UI 上の操作では視点ドラッグを開始しない
    if (e.target !== renderer3d.domElement) return;
    drag3dMode = resolveEditor3dDragMode(e.button, cameraRig3d.getMode());
    drag3dStart = { x: e.clientX, y: e.clientY, camX: state.camX, camY: state.camY };
  });
  window.addEventListener('mousemove', (e) => {
    if (state.mode !== '3d') return;
    const rect = renderer3d.domElement.getBoundingClientRect();
    if (e.target === renderer3d.domElement || drag3dMode !== 'none') {
      const proj = store.getProject();
      const surface = proj.terrainCells.length > 0 ? getProjectTerrainSurface(proj) : null;
      const pt = pickPreviewGroundPoint(
        cameraRig3d.getCamera(),
        e.clientX,
        e.clientY,
        rect,
        surface ? (wx, wy) => surface.heightAt(wx, wy) : undefined,
      );
      if (pt) {
        showWorldCoords(pt.x, pt.y);
      }
    }
    if (drag3dMode === 'pan') {
      const delta = cameraRig3d.getDragDeltaWorld(e.clientX - drag3dStart.x, e.clientY - drag3dStart.y);
      state.camX = drag3dStart.camX + delta.dx;
      state.camY = drag3dStart.camY + delta.dy;
      queue3DCamera();
      syncUrlState();
    } else if (drag3dMode === 'orbit') {
      const dx = e.clientX - drag3dStart.x;
      const dy = e.clientY - drag3dStart.y;
      drag3dStart.x = e.clientX;
      drag3dStart.y = e.clientY;
      const { deltaYawRad, deltaTiltRad } = computeEditorOrbitDelta(dx, dy, e.clientY, rect.top, rect.height);
      cameraRig3d.orbitFree(deltaYawRad, deltaTiltRad);
      queue3DCamera();
      syncUrlState();
    }
  });
  window.addEventListener('mouseup', () => {
    if (drag3dMode !== 'none') syncUrlState(true);
    drag3dMode = 'none';
  });
  container3d.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      cameraRig3d.zoom(e.deltaY);
      queue3DCamera();
      syncUrlState();
    },
    { passive: false },
  );
}
