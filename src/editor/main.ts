import * as THREE from 'three';
import { getProjectTerrainSurface } from '../domain/road/roadCorridor';
import { CHUNK_METERS, type MapObjectKind, type MapProject, TERRAIN_CELL_METERS } from '../domain/schema/mapSchema';
import { mountDayTimeSlider } from '../map/DayTimeSlider';
import { setV3AviationLightLook } from '../map/RooftopLayer';
import { updateV3SceneCulling } from '../map/V3SceneBuilder';
import { applyWorldLightToGroup, getWorldLightUniforms, updateWorldLightUniforms } from '../map/WorldLightShader';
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
import { attachEditor2DInput, type BrushLayer, type ElevationPolarity, flipPolarity } from './Editor2DInput';
import { drawEditor2D, type EditorSubTool } from './Editor2DRenderer';
import { bindExclusiveButtons, bindPlaceMenu } from './EditorButtonGroups';
import {
  type EdgeKind,
  EditorLayerController,
  type EditorLayer,
  type ElevationBrushFillMode,
  type ElevationBrushShape,
  TILE_BRUSH_LABELS,
  type TileBrushMode,
  type TileRole,
} from './EditorLayerController';
import { bindEditorMapFiles, fetchDistributedMap } from './EditorMapFiles';
import {
  computeEditorOrbitDelta,
  createEditorPreviewCameraRig,
  pickPreviewGroundPoint,
  renderEditorPreviewCamera,
  resolveEditor3dDragMode,
} from './EditorPreviewCamera';
import { EditorPreviewScene } from './EditorPreviewScene';
import { createInitialSampleProject } from './EditorSampleProject';
import {
  buildEditorScreenshotFilename,
  captureCanvasPngDataUrl,
  downloadDataUrl,
  mountEditorScreenshotButton,
} from './EditorScreenshot';
import { buildEditorUrlSearch, type EditorUrlState, type EditorViewMode, parseEditorUrlState } from './EditorUrlState';
import { clampEditorZoom, createEditorViewState } from './EditorViewState';
import { coalesceToFrame } from './frameQueue';
import { CONNECTOR_LABELS, type ConnectorType, computeMapCenter, type LinterIssue } from './GraphEditOps';
import { EDITOR_LAYERS, edgePlaceKind } from './layers/LayerTypes';
import type { ZoneTool } from './layers/ZoneEditing';
import { LinterPanel } from './LinterPanel';
import { type EditorCommand, MapEditorStore } from './MapEditorStore';
import { renderMetaInfoPanel } from './MetaInfoPanel';
import { renderSelectionDetail } from './SelectionDetailPanel';
import { renderTutorialLeftPanel } from './TutorialDetailPanel';

/** 配置中の表示で、描画方式の前に付ける線の種類（配置ボタンの名前と同じなら付けない） */
const PLACE_TARGET_LABELS: Partial<Record<EdgeKind, string>> = {
  expressway: '高速道路・上段・',
  expressway_lower: '高速道路・下段・',
  expressway_ramp: '高速道路の出入口・連絡路・',
  station: '駅・',
};

const CHANNEL_NAME = 'map-preview-channel';

/**
 * 処理名: プロジェクト差し替えコマンド
 *
 * 処理概要:
 * 実行で読み込んだプロジェクトへ差し替える。取り消しは取り消し時点のストアの内容を返す
 *
 * 実装理由:
 * ドラフト読込・JSON 読込・プリセット読込で同じ差し替えコマンドを使うため
 * @param loaded 読み込んだプロジェクト
 * @param store 編集ストア
 * @returns 編集コマンド
 */
function loadProjectCommand(loaded: MapProject, store: MapEditorStore): EditorCommand {
  return {
    /**
     * 読み込んだプロジェクトへ差し替える
     * @returns 読み込んだプロジェクト
     */
    execute: () => loaded,
    /**
     * 取り消し時点のプロジェクトを返す
     * @returns ストアの現在のプロジェクト
     */
    undo: () => store.getProject(),
  };
}

/** 初期プレビュークエリ反映用コールバック群 */
interface InitialPreviewQueryHooks {
  loadMap: (project: MapProject, mapId: string) => void;
  setCamera: (x: number | undefined, y: number | undefined, zoom: number | undefined) => void;
  setTime: (hours: number) => void;
  setView: (view: EditorViewMode) => void;
}

/**
 * URL クエリ指定（?map=&view=&x=&y=&cam=&h=&yaw=&tilt=&zoom=&time=）の初期状態を反映する
 * @param state 解析済み URL 状態
 * @param hooks 反映先コールバック群
 */
async function applyInitialPreviewQuery(state: EditorUrlState, hooks: InitialPreviewQueryHooks): Promise<void> {
  if (state.map && typeof fetch === 'function') {
    const loaded = await fetchDistributedMap(state.map);
    if (typeof loaded !== 'number') hooks.loadMap(loaded, state.map);
  }
  hooks.setCamera(state.x, state.y, state.zoom);
  if (state.time !== undefined && state.time !== null) hooks.setTime(state.time);
  if (state.view) hooks.setView(state.view);
}

/**
 * 処理名: エディタ起動
 *
 * 処理概要:
 * サンプルプロジェクトを読み込み、2D 編集・3D 簡易プレビュー・各種ツールの UI を配線する
 *
 * 実装理由:
 * editor.html のエントリポイントとして、編集状態とイベントを 1 か所で束ねるため
 */
async function bootEditor(): Promise<void> {
  const statusInfo = document.getElementById('status-info')!;
  const statusCoords = document.getElementById('status-coords')!;
  const canvas2d = document.getElementById('canvas-2d') as HTMLCanvasElement;
  const container3d = document.getElementById('canvas-3d') as HTMLDivElement;
  const linterList = document.getElementById('linter-list')!;
  const selectionDetail = document.getElementById('selection-detail')!;
  const layerBar = document.getElementById('layer-bar')!;
  const leftPanel = document.getElementById('left-panel')!;
  const leftPanelGraph = document.getElementById('left-panel-graph')!;
  const leftPanelObject = document.getElementById('left-panel-object')!;
  const leftPanelTutorial = document.getElementById('left-panel-tutorial')!;
  const graphNodeOverrideSelect = document.getElementById('graph-node-override-select') as HTMLSelectElement;
  const rightPanel = document.getElementById('right-panel')!;
  const workspace2d = document.getElementById('workspace-2d')!;
  const metaView = document.getElementById('meta-view')!;
  const navDrawer = document.getElementById('nav-drawer')!;
  const btnElevPolarity = document.getElementById('btn-elev-polarity') as HTMLButtonElement;

  const store = new MapEditorStore(createInitialSampleProject());
  const layerCtrl = new EditorLayerController(store);

  const state = createEditorViewState();

  /**
   * カーソル位置の座標とチャンクをステータス欄へ表示する
   * @param x ワールド X
   * @param y ワールド Y
   */
  const showWorldCoords = (x: number, y: number) => {
    statusCoords.textContent = `x: ${Math.round(x)}m, y: ${Math.round(y)}m | chunk: (${Math.floor(x / CHUNK_METERS)}, ${Math.floor(y / CHUNK_METERS)})`;
  };

  /** 編集内容をドラフト保存し、別タブの実ゲームプレビューへ送信する */
  const syncPreview = () => {
    const focusCx = Math.max(0, Math.floor(state.camX / CHUNK_METERS));
    const focusCy = Math.max(0, Math.floor(state.camY / CHUNK_METERS));
    if (typeof indexedDB !== 'undefined') {
      void store.saveDraftToIndexedDb();
    }
    store.broadcastPreview(CHANNEL_NAME, focusCx, focusCy);
  };

  /**
   * 静的検証の指摘をクリックしたとき、該当座標へ移動し、対象のノード・線を選択状態にする
   * @param issue 指摘
   */
  const focusLinterIssue = (issue: LinterIssue) => {
    state.camX = issue.x;
    state.camY = issue.y;
    if (issue.target) {
      switchLayer('graph');
      setSubTool('select');
      layerCtrl.selectGraphItemById(issue.target);
    }
    render2D();
  };

  // 未接続ノードと道路生成警告の一覧（クリックで該当位置へ移動・該当要素を選択）
  const linterPanel = new LinterPanel(linterList, focusLinterIssue);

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
      time: previewHours,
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

  /** 2D キャンバス・選択詳細・静的検証を現在の状態で描き直す */
  const render2D = () => {
    const rect = canvas2d.getBoundingClientRect();
    if (canvas2d.width !== rect.width || canvas2d.height !== rect.height) {
      canvas2d.width = rect.width;
      canvas2d.height = rect.height;
    }
    drawEditor2D({
      ctx: canvas2d.getContext('2d')!,
      width: canvas2d.width,
      height: canvas2d.height,
      project: store.getProject(),
      layerCtrl,
      ...state,
    });
    renderSelectionDetail(
      selectionDetail,
      layerCtrl.getSelectedItem(),
      layerCtrl,
      refresh,
      store.getProject().spec.biomes,
    );
    const sel = layerCtrl.getSelectedItem();
    graphNodeOverrideSelect.value =
      sel?.kind === 'node' ? (sel.override ?? '') : (layerCtrl.getDefaultNodeOverride() ?? '');
    linterPanel.update(store.getProject());
  };

  /** マウス操作で続けて届く 2D の描き直しを、次の描画フレームにまとめる */
  const queueRender2D = coalesceToFrame(() => {
    if (state.mode === '2d') render2D();
  });

  /** 現在のモードで描き直し、プレビューへ同期する */
  const refresh = () => {
    renderChunkBiomeButtons();
    if (layerCtrl.getActiveLayer() === 'tutorial') {
      renderTutorialLeftPanel(leftPanelTutorial, store.getProject(), layerCtrl, refresh);
    }
    if (state.mode === 'meta') {
      renderMetaInfoPanel(metaView, store.getProject(), layerCtrl, refresh);
    } else if (state.mode === '2d') {
      render2D();
    } else {
      preview3d.clear();
      update3DCamera();
    }
    syncPreview();
  };

  const btnElevFillMode = document.getElementById('btn-elev-fill-mode') as HTMLButtonElement;
  btnElevFillMode.addEventListener('click', () => {
    const next: ElevationBrushFillMode = layerCtrl.elevationBrush.getFillMode() === 'gradient' ? 'flat' : 'gradient';
    layerCtrl.elevationBrush.setFillMode(next);
    btnElevFillMode.dataset.fillMode = next;
    btnElevFillMode.textContent = next === 'gradient' ? 'グラデーション' : '一括';
  });
  /** 標高ブラシの大きさ表示（矩形はセル数、楕円は半径）を更新する */
  const updateElevSizeLabel = () => {
    const el = document.getElementById('elev-radius-label')!;
    if (layerCtrl.elevationBrush.getShape() === 'rect') {
      const cells = layerCtrl.elevationBrush.getGridCells();
      el.textContent = `範囲: ${cells}×${cells}セル (${cells * TERRAIN_CELL_METERS}m)`;
    } else {
      el.textContent = `半径: ${layerCtrl.elevationBrush.getRadiusMeters()}m`;
    }
  };
  let elevPolarity: ElevationPolarity = 'left';
  btnElevPolarity.addEventListener('click', () => {
    elevPolarity = flipPolarity(elevPolarity);
    btnElevPolarity.dataset.polarity = elevPolarity;
    btnElevPolarity.textContent = elevPolarity === 'left' ? '山型 (+)' : 'すり鉢型 (-)';
  });

  /**
   * ペン・標高ブラシの大きさ表示を更新する
   * @param layer 大きさを変えたレイヤー
   */
  const showBrushSize = (layer: BrushLayer) => {
    if (layer === 'elevation') updateElevSizeLabel();
    else if (layer === 'chunk')
      document.getElementById('chunk-radius-label')!.textContent =
        `ペン半径: ${layerCtrl.getChunkBrushRadius()}チャンク`;
    else
      document.getElementById('tile-radius-label')!.textContent = `ペン半径: ${layerCtrl.getTileBrushRadius()}ブロック`;
  };

  // レイヤー・ツール切替
  const layerButtons = {
    graph: document.getElementById('layer-graph')!,
    chunk: document.getElementById('layer-chunk')!,
    tile: document.getElementById('layer-tile')!,
    zone: document.getElementById('layer-zone')!,
    elevation: document.getElementById('layer-elevation')!,
    object: document.getElementById('layer-object')!,
    tutorial: document.getElementById('layer-tutorial')!,
  };
  const toolbars = {
    graph: document.getElementById('toolbar-graph')!,
    chunk: document.getElementById('toolbar-chunk')!,
    tile: document.getElementById('toolbar-tile')!,
    zone: document.getElementById('toolbar-zone')!,
    elevation: document.getElementById('toolbar-elevation')!,
  };

  const DRAW_BUTTON_LAYERS = new Set<EditorLayer>(['elevation', 'object', 'tutorial']);
  const LEFT_PANEL_LAYERS = new Set<EditorLayer>(['graph', 'object', 'tutorial']);

  /**
   * 選択レイヤーに応じて左パネルの表示を切り替える
   * @param layer アクティブなレイヤー
   */
  const syncLeftPanelForLayer = (layer: EditorLayer) => {
    leftPanel.style.display = state.mode === '2d' && LEFT_PANEL_LAYERS.has(layer) ? 'block' : 'none';
    leftPanelGraph.style.display = layer === 'graph' ? 'block' : 'none';
    leftPanelObject.style.display = layer === 'object' ? 'block' : 'none';
    leftPanelTutorial.style.display = layer === 'tutorial' ? 'block' : 'none';
    if (layer === 'tutorial') {
      renderTutorialLeftPanel(leftPanelTutorial, store.getProject(), layerCtrl, refresh);
    }
  };

  /**
   * 編集レイヤーを切り替え、レイヤー専用のツールバー・パネルだけを表示する
   * @param layer 切替先レイヤー
   */
  const switchLayer = (layer: EditorLayer) => {
    layerCtrl.setActiveLayer(layer);
    for (const k of EDITOR_LAYERS) {
      layerButtons[k].classList.toggle('active', k === layer);
    }
    for (const [name, bar] of Object.entries(toolbars)) bar.style.display = name === layer ? 'flex' : 'none';
    btnDraw.style.display = DRAW_BUTTON_LAYERS.has(layer) ? '' : 'none';
    closeConnectorMenu();
    closeChunkModeMenu();
    closeTileModeMenu();
    syncLeftPanelForLayer(layer);
    setSubTool('select');
    render2D();
  };
  for (const k of EDITOR_LAYERS) {
    layerButtons[k].addEventListener('click', () => switchLayer(k));
  }

  graphNodeOverrideSelect.addEventListener('change', () => {
    const val = graphNodeOverrideSelect.value;
    const override = val === 'no_crosswalk' || val === 'scramble' ? val : undefined;
    const sel = layerCtrl.getSelectedItem();
    if (sel?.kind === 'node') {
      layerCtrl.updateSelectedNode({ override });
      refresh();
    } else {
      layerCtrl.setDefaultNodeOverride(override);
      statusInfo.textContent = `新規交差点ノード種別: ${override ?? '通常交差点'}`;
    }
  });

  bindExclusiveButtons('data-obj-kind', (v) => {
    layerCtrl.setObjectKind(v as MapObjectKind);
    setSubTool('draw');
  });
  document.getElementById('btn-bulk-place-objects')?.addEventListener('click', () => {
    const count = layerCtrl.bulkPlaceDefaultObjects();
    statusInfo.textContent = `${count} 件のオブジェクトを一括配置しました`;
    refresh();
  });

  const btnSelectMove = document.getElementById('tool-select-move')!;
  const btnCut = document.getElementById('tool-cut')!;
  const btnDraw = document.getElementById('tool-draw')!;
  const placeButtons = document.querySelectorAll<HTMLButtonElement>('[data-place-kind]');
  const zoneToolButtons = document.querySelectorAll<HTMLButtonElement>('[data-zone-tool]');
  const tilePlaceButtons = document.querySelectorAll<HTMLButtonElement>('[data-place-role]');
  const graphPlaceLabel = document.getElementById('graph-place-label')!;
  const chunkPlaceLabel = document.getElementById('chunk-place-label')!;
  const tilePlaceLabel = document.getElementById('tile-place-label')!;
  const chunkBiomeButtonsEl = document.getElementById('chunk-biome-buttons')!;

  /** サブツール・配置モードに合わせてボタンの選択表示を更新する */
  const updateSubToolButtons = () => {
    const active = layerCtrl.getActiveLayer();
    const isGraphDraw = active === 'graph' && state.subTool === 'draw';
    const isChunkDraw = active === 'chunk' && state.subTool === 'draw';
    const isTileDraw = active === 'tile' && state.subTool === 'draw';
    btnSelectMove.classList.toggle('active', state.subTool === 'select');
    btnCut.classList.toggle('active', state.subTool === 'cut');
    btnDraw.classList.toggle('active', state.subTool === 'draw');
    placeButtons.forEach((b) => {
      b.classList.toggle('active', isGraphDraw && b.dataset.placeKind === edgePlaceKind(layerCtrl.getGraphEdgeKind()));
    });
    chunkBiomeButtonsEl.querySelectorAll<HTMLButtonElement>('[data-place-biome]').forEach((b) => {
      b.classList.toggle('active', isChunkDraw && b.dataset.placeBiome === layerCtrl.getActiveBiomeId());
    });
    tilePlaceButtons.forEach((b) => {
      b.classList.toggle('active', isTileDraw && b.dataset.placeRole === layerCtrl.getTileRole());
    });
    const isZoneDraw = active === 'zone' && state.subTool === 'draw';
    zoneToolButtons.forEach((b) => {
      b.classList.toggle('active', isZoneDraw && b.dataset.zoneTool === layerCtrl.zones.getTool());
    });
    const target = PLACE_TARGET_LABELS[layerCtrl.getGraphEdgeKind()] ?? '';
    graphPlaceLabel.textContent = isGraphDraw
      ? `${target}描画方式: ${CONNECTOR_LABELS[layerCtrl.getGraphConnectorType()]}`
      : '';
    chunkPlaceLabel.textContent = isChunkDraw ? `描画方式: ${TILE_BRUSH_LABELS[layerCtrl.getChunkBrushMode()]}` : '';
    tilePlaceLabel.textContent = isTileDraw ? `描画方式: ${TILE_BRUSH_LABELS[layerCtrl.getTileBrushMode()]}` : '';
  };

  /**
   * サブツール（選択・描画）を切り替える
   * @param t 切替先サブツール
   */
  const setSubTool = (t: EditorSubTool) => {
    state.subTool = t;
    state.hoverTarget = null;
    updateSubToolButtons();
  };
  btnSelectMove.addEventListener('click', () => setSubTool('select'));
  btnCut.addEventListener('click', () => setSubTool('cut'));
  btnDraw.addEventListener('click', () => setSubTool('draw'));

  // 〇〇配置: クリックで描画方式のサブメニューを開き、選んだ方式で配置モードに入る
  const closeConnectorMenu = bindPlaceMenu(
    'data-place-kind',
    document.getElementById('connector-menu')!,
    'data-connector',
    (kind, connector) => {
      layerCtrl.setGraphEdgeKind(kind as EdgeKind);
      layerCtrl.setGraphConnectorType(connector as ConnectorType);
      setSubTool('draw');
    },
  );
  const closeChunkModeMenu = bindPlaceMenu(
    'data-place-biome',
    document.getElementById('chunk-mode-menu')!,
    'data-chunk-mode',
    (biomeId, brush) => {
      layerCtrl.setActiveBiomeId(biomeId);
      layerCtrl.setChunkBrushMode(brush as TileBrushMode);
      setSubTool('draw');
      render2D();
    },
  );
  const closeTileModeMenu = bindPlaceMenu(
    'data-place-role',
    document.getElementById('tile-mode-menu')!,
    'data-tile-mode',
    (role, brush) => {
      layerCtrl.setTileRole(role as TileRole);
      layerCtrl.setTileBrushMode(brush as TileBrushMode);
      setSubTool('draw');
      render2D();
    },
  );

  /** メタ情報のバイオーム一覧から Chunk レイヤー用のバイオームボタン群を生成する */
  function renderChunkBiomeButtons(): void {
    chunkBiomeButtonsEl.innerHTML = '';
    for (const b of store.getProject().spec.biomes) {
      const span = document.createElement('span');
      span.className = 'graph-place';
      const btn = document.createElement('button');
      btn.dataset.placeBiome = b.id;
      btn.style.borderLeft = `6px solid ${b.color ?? '#64748b'}`;
      btn.textContent = b.name;
      span.appendChild(btn);
      chunkBiomeButtonsEl.appendChild(span);
    }
    updateSubToolButtons();
  }
  renderChunkBiomeButtons();

  bindExclusiveButtons('data-zone-tool', (tool) => {
    layerCtrl.zones.setTool(tool as ZoneTool);
    setSubTool('draw');
  });

  bindExclusiveButtons('data-elev-shape', (v) => {
    layerCtrl.elevationBrush.setShape(v as ElevationBrushShape);
    updateElevSizeLabel();
    render2D();
  });

  // 2D キャンバスのマウス操作
  attachEditor2DInput(canvas2d, state, layerCtrl, {
    render: queueRender2D,
    refresh,
    syncUrl: syncUrlState,
    showCoords: showWorldCoords,
    showBrushSize,
    /**
     * 操作できなかった理由をステータス欄へ表示する
     * @param text 理由
     */
    showNotice: (text) => {
      statusInfo.textContent = text;
    },
    /**
     * 標高ブラシの現在の極性
     * @returns 極性
     */
    elevationPolarity: () => elevPolarity,
  });

  // ナビゲーションドロワーによる メタ情報編集 / 2D 編集 / 3D 簡易プレビュー 切替
  document.getElementById('btn-toggle-drawer')!.addEventListener('click', () => {
    navDrawer.classList.toggle('mini');
  });
  const navButtons = document.querySelectorAll<HTMLButtonElement>('[data-nav-mode]');

  /**
   * モードに応じた表示領域の可視状態を更新する
   * @param next 切替先モード
   */
  const updateModeVisibility = (next: EditorViewMode) => {
    const is2d = next === '2d';
    const is3d = next === '3d';
    metaView.style.display = next === 'meta' ? 'block' : 'none';
    layerBar.style.display = is2d ? 'flex' : 'none';
    workspace2d.style.display = is2d || is3d ? 'flex' : 'none';
    const activeLayer = layerCtrl.getActiveLayer();
    leftPanel.style.display = is2d && (activeLayer === 'object' || activeLayer === 'graph') ? 'block' : 'none';
    leftPanelGraph.style.display = activeLayer === 'graph' ? 'block' : 'none';
    leftPanelObject.style.display = activeLayer === 'object' ? 'block' : 'none';
    rightPanel.style.display = is2d ? 'block' : 'none';
    canvas2d.style.display = is2d ? 'block' : 'none';
    container3d.style.display = is3d ? 'block' : 'none';
  };

  /**
   * メタ情報編集・2D 編集・3D 簡易プレビューを切り替える
   * @param next 切替先モード
   */
  const setMode = (next: EditorViewMode) => {
    if (state.mode === '3d' && next !== '3d') {
      preview3d.pause();
      renderer3d.renderLists.dispose();
    }
    state.mode = next;
    navButtons.forEach((b) => {
      b.classList.toggle('active', b.dataset.navMode === next);
    });
    updateModeVisibility(next);
    if (next === 'meta') renderMetaInfoPanel(metaView, store.getProject(), layerCtrl, refresh);
    else if (next === '2d') render2D();
    else update3DCamera();
    syncUrlState(true);
  };
  navButtons.forEach((b) => {
    b.addEventListener('click', () => setMode(b.dataset.navMode as EditorViewMode));
  });

  // Delete キーで選択中の要素を削除する / 3D プレビューで H キーでカメラ角度をホームポジションに戻す
  window.addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (state.mode === '3d' && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'h') {
      cameraRig3d.resetFreeOrbit();
      update3DCamera();
      syncUrlState(true);
      return;
    }
    if (e.key === 'Delete' && state.mode === '2d' && layerCtrl.deleteSelected()) refresh();
  });

  /**
   * 読み込んだプロジェクトへ差し替え、カメラをマップ中央へ移動する
   * @param loaded 読み込んだプロジェクト
   */
  const loadIntoEditor = (loaded: MapProject) => {
    store.applyCommand(loadProjectCommand(loaded, store));
    const center = computeMapCenter(loaded);
    state.camX = center.x;
    state.camY = center.y;
    state.hoverTarget = null;
    refresh();
  };

  document.getElementById('btn-undo')!.addEventListener('click', () => {
    store.undo();
    refresh();
  });
  document.getElementById('btn-redo')!.addEventListener('click', () => {
    store.redo();
    refresh();
  });
  bindEditorMapFiles({
    store,
    loadIntoEditor,
    /**
     * ステータス欄へ結果を表示する
     * @param text 表示する文
     */
    showStatus: (text) => {
      statusInfo.textContent = text;
    },
    /**
     * 配布マップを開いたことを URL へ残す
     * @param mapId マップ ID
     */
    onDistributedMapOpened: (mapId) => {
      state.activeMapId = mapId;
      syncUrlState(true);
    },
  });
  document.getElementById('btn-open-preview')!.addEventListener('click', async () => {
    await store.saveDraftToIndexedDb();
    window.open('./?preview=1', 'tokyo25d-preview');
    setTimeout(() => syncPreview(), 600);
  });

  window.addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (store.undo()) refresh();
    } else if (
      (e.ctrlKey || e.metaKey) &&
      (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
    ) {
      e.preventDefault();
      if (store.redo()) refresh();
    }
  });

  window.addEventListener('resize', () => {
    if (state.mode === '2d') render2D();
    else if (state.mode === '3d') render3DCamera();
  });
  render2D();

  await applyInitialPreviewQuery(initialUrlState, {
    /**
     * 初期マップをエディタへ読み込む
     * @param project マッププロジェクト
     * @param mapId マップ ID
     */
    loadMap: (project, mapId) => {
      state.activeMapId = mapId;
      loadIntoEditor(project);
      (document.getElementById('preset-v3-select') as HTMLSelectElement).value = mapId;
    },
    /**
     * 初期カメラ座標・2D ズームを設定する
     * @param x X 座標
     * @param y Y 座標
     * @param initZoom 2D ズーム倍率
     */
    setCamera: (x, y, initZoom) => {
      if (x !== undefined) state.camX = x;
      if (y !== undefined) state.camY = y;
      if (initZoom !== undefined) state.zoom = clampEditorZoom(initZoom);
    },
    /**
     * 初期時刻を反映する
     * @param hours 時刻 [時]
     */
    setTime: (hours) => {
      previewHours = hours;
      dayTimeSlider.setHours(hours);
      applyPreviewDayTime();
      void preview3d.setNightLighting(dayLook3d.nightStrength > 0.001)?.catch(reportPreviewError);
    },
    /**
     * 初期ビューを開く
     * @param view ビュー種別
     */
    setView: (view) => {
      setMode(view);
    },
  });
  urlSyncEnabled = true;
  syncUrlState(true);
}

bootEditor().catch((err) => {
  const info = document.getElementById('status-info');
  if (info) info.textContent = `エラー: ${String(err)}`;
  console.error(err);
});
