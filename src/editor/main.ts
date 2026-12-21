import * as THREE from 'three';
import { assembleMapProjectFromV4 } from '../domain/map/v4ChunkArchive';
import { getProjectTerrainSurface } from '../domain/road/roadCorridor';
import {
  CHUNK_METERS,
  type MapObjectKind,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  TERRAIN_CELL_METERS,
  TERRAIN_CELLS_PER_CHUNK,
} from '../domain/schema/mapSchema';
import { mountDayTimeSlider } from '../map/DayTimeSlider';
import { setV3AviationLightLook } from '../map/RooftopLayer';
import { updateV3SceneCulling } from '../map/V3SceneBuilder';
import { unpackV4MapTarGz } from '../map/v4TarGz';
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
import { drawEditor2D, type EditorDragMode, type EditorSubTool } from './Editor2DRenderer';
import {
  type EdgeKind,
  EditorLayerController,
  type ElevationBrushFillMode,
  type ElevationBrushShape,
  TILE_BRUSH_LABELS,
  type TileBrushMode,
  type TileRole,
} from './EditorLayerController';
import { deleteEditorOpfsMap, listEditorOpfsMaps, loadEditorOpfsMap, saveEditorOpfsMap } from './EditorOpfsController';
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
import { buildEditorUrlSearch, type EditorUrlState, type EditorViewMode, parseEditorUrlState } from './EditorUrlState';
import {
  CONNECTOR_LABELS,
  type ConnectorType,
  collectLinterIssues,
  computeMapCenter,
  type GraphHoverTarget,
  type LinterIssue,
} from './GraphEditOps';
import { type EditorCommand, MapEditorStore } from './MapEditorStore';
import { renderMetaInfoPanel } from './MetaInfoPanel';
import { renderSelectionDetail } from './SelectionDetailPanel';

const CHANNEL_NAME = 'map-preview-channel';

/**
 * エディタ起動時のサンプルプロジェクト（渋谷周辺の十字路と建物 3 棟）を生成する
 * @returns サンプル MapProject
 */
function createInitialSampleProject(): MapProject {
  const chunksX = 6;
  const chunksY = 6;
  const cols = chunksX * TERRAIN_CELLS_PER_CHUNK;
  const rows = chunksY * TERRAIN_CELLS_PER_CHUNK;
  return {
    version: '3.0',
    id: 'shibuya_sample',
    spec: {
      id: 'shibuya_sample',
      name: '渋谷サンプル',
      description: 'エディタ初期サンプルプロジェクト',
      chunksX,
      chunksY,
      seed: 2026,
      hasCircularTrain: false,
      hasBorderPadding: true,
      biomes: [
        {
          id: 'shibuya_neon',
          name: '渋谷・原宿繁華街',
          color: '#ec4899',
          carDensity: 850,
          civilianCount: 22,
          policePedCount: 2,
          carthiefCount: 2,
          muggerCount: 2,
          sideBySideWalkerCount: 1,
          hansyaCharCount: 3,
        },
        {
          id: 'marunouchi_cbd',
          name: '丸の内ビジネス街',
          color: '#38bdf8',
          carDensity: 850,
          civilianCount: 20,
          policePedCount: 3,
          carthiefCount: 1,
          muggerCount: 1,
          sideBySideWalkerCount: 0,
          hansyaCharCount: 0,
        },
        {
          id: 'bunkyo_hill',
          name: '本郷・文京台地',
          color: '#22c55e',
          carDensity: 450,
          civilianCount: 14,
          policePedCount: 1,
          carthiefCount: 0,
          muggerCount: 1,
          sideBySideWalkerCount: 0,
          hansyaCharCount: 0,
        },
      ],
    },
    chunkBiomes: {},
    nodes: [
      { id: 'shibuya_c', x: 500, y: 500, z: 0 },
      { id: 'aoyama_e', x: 750, y: 500, z: 0 },
      { id: 'harajuku_n', x: 500, y: 260, z: 0 },
      { id: 'ebisu_s', x: 500, y: 740, z: 0 },
    ],
    edges: [
      {
        id: 'r246_1',
        kind: 'road',
        from: 'shibuya_c',
        to: 'aoyama_e',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R4_6L_MED',
        medianStyle: 'planted_trees',
        sidewalkLeft: 'S3_COMMERCIAL',
        sidewalkRight: 'S3_COMMERCIAL',
      },
      {
        id: 'meiji_n',
        kind: 'road',
        from: 'shibuya_c',
        to: 'harajuku_n',
        geometryType: 'spline',
        controlPoints: [[530, 380]],
        elevationMode: 'ground',
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S2_BOULEVARD',
        sidewalkRight: 'S2_BOULEVARD',
      },
      {
        id: 'meiji_s',
        kind: 'road',
        from: 'shibuya_c',
        to: 'ebisu_s',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ],
    zoningAreas: [
      {
        id: 'zone_shibuya',
        priority: 10,
        biome: 'shibuya_neon',
        archetype: 'dense_alley',
        heightMultiplier: 1.5,
        density: 0.9,
        seed: 101,
        polygon: [
          [320, 320],
          [820, 320],
          [820, 820],
          [320, 820],
        ],
      },
    ],
    terrainCells: Array.from({ length: cols * rows }, () => ({
      z: 0,
      slopeEast: true,
      slopeSouth: true,
    })),
    objects: [],
  };
}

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

/**
 * 標高ブラシの極性を反転する
 * @param polarity 現在の極性
 * @returns 反転した極性
 */
function flipPolarity(polarity: 'left' | 'right'): 'left' | 'right' {
  return polarity === 'left' ? 'right' : 'left';
}

/**
 * 処理名: 単一選択ボタン群の配線
 *
 * 処理概要:
 * data 属性を持つボタン群で、押したボタンだけを active にして値を通知する
 *
 * 実装理由:
 * エッジ種別・タイルモード・ロール・ブラシ形状・オブジェクト種別のボタン群で同じ配線を繰り返さないため
 * @param attr 対象の data 属性名（例: data-tile-mode）
 * @param onSelect 押されたボタンの data 属性値を受け取る処理
 */
function bindExclusiveButtons(attr: string, onSelect: (value: string) => void): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>(`[${attr}]`);
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      buttons.forEach((b) => {
        b.classList.remove('active');
      });
      btn.classList.add('active');
      onSelect(btn.getAttribute(attr) ?? '');
    });
  });
}

/**
 * 処理名: 〇〇配置ボタンとサブメニューの配線
 *
 * 処理概要:
 * 配置ボタンを押すとそのボタンの下にサブメニューを開き（同じボタンをもう一度押すと閉じる）、項目を選ぶと配置対象と項目を通知して閉じる
 *
 * 実装理由:
 * グラフ層（線種 × 描画方式）とタイル層（区画役割 × 描画方式）で同じ操作体系を共有するため
 * @param placeAttr 配置ボタンの data 属性名（値が配置対象）
 * @param menu サブメニュー要素
 * @param itemAttr サブメニュー項目の data 属性名（値が描画方式）
 * @param onChoose 選んだ配置対象と描画方式を受け取る処理
 * @returns サブメニューを閉じる関数
 */
function bindPlaceMenu(
  placeAttr: string,
  menu: HTMLElement,
  itemAttr: string,
  onChoose: (place: string, item: string) => void,
): () => void {
  let current = '';
  /** サブメニューを閉じる */
  const close = () => {
    menu.classList.remove('open');
  };
  document.querySelectorAll<HTMLButtonElement>(`[${placeAttr}]`).forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const place = btn.getAttribute(placeAttr) ?? '';
      const open = !(menu.classList.contains('open') && current === place);
      current = place;
      btn.parentElement?.appendChild(menu);
      menu.classList.toggle('open', open);
    });
  });
  menu.querySelectorAll<HTMLButtonElement>(`[${itemAttr}]`).forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      close();
      onChoose(current, btn.getAttribute(itemAttr) ?? '');
    });
  });
  document.addEventListener('click', close);
  return close;
}

/**
 * 処理名: エディタ起動
 *
 * 処理概要:
 * マニフェストとサンプルプロジェクトを読み込み、2D 編集・3D 簡易プレビュー・各種ツールの UI を配線する
 *
 * 実装理由:
 * editor.html のエントリポイントとして、編集状態とイベントを 1 か所で束ねるため
 */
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
    const res = await fetch(`./maps/v4/${state.map}.tar.gz`);
    if (res.ok) {
      const { meta, chunks } = unpackV4MapTarGz(new Uint8Array(await res.arrayBuffer()));
      hooks.loadMap(assembleMapProjectFromV4(meta, chunks), state.map);
    }
  }
  hooks.setCamera(state.x, state.y, state.zoom);
  if (state.time !== undefined && state.time !== null) hooks.setTime(state.time);
  if (state.view) hooks.setView(state.view);
}

/**
 * エディタ本体を起動する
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
  const graphNodeOverrideSelect = document.getElementById('graph-node-override-select') as HTMLSelectElement;
  const rightPanel = document.getElementById('right-panel')!;
  const workspace2d = document.getElementById('workspace-2d')!;
  const metaView = document.getElementById('meta-view')!;
  const navDrawer = document.getElementById('nav-drawer')!;
  const btnElevPolarity = document.getElementById('btn-elev-polarity') as HTMLButtonElement;

  const store = new MapEditorStore(createInitialSampleProject());
  const layerCtrl = new EditorLayerController(store);

  type EditorMode = EditorViewMode;
  let mode: EditorMode = '2d';
  let activeMapId: string | undefined;
  let subTool: EditorSubTool = 'select';
  let camX = 550;
  let camY = 500;
  let zoom = 0.8;
  let hoverWx = 550;
  let hoverWy = 500;

  /** 編集内容をドラフト保存し、別タブの実ゲームプレビューへ送信する */
  const syncPreview = () => {
    const focusCx = Math.max(0, Math.floor(camX / CHUNK_METERS));
    const focusCy = Math.max(0, Math.floor(camY / CHUNK_METERS));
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
    camX = issue.x;
    camY = issue.y;
    if (issue.target) {
      switchLayer('graph');
      setSubTool('select');
      layerCtrl.selectGraphItemById(issue.target);
    }
    render2D();
  };

  /** 未接続ノードと道路生成警告を静的検証パネルへ列挙する（クリックで該当位置へ移動・該当要素を選択） */
  const renderLinter = () => {
    const issues = collectLinterIssues(store.getProject());
    linterList.innerHTML = issues.length === 0 ? '<div style="color:#10b981;">問題なし</div>' : '';
    for (const issue of issues) {
      const div = document.createElement('div');
      div.className = `linter-item ${issue.severity}`;
      div.textContent = `[${issue.code}] ${issue.msg} (${Math.round(issue.x)}, ${Math.round(issue.y)})`;
      div.addEventListener('click', () => focusLinterIssue(issue));
      linterList.appendChild(div);
    }
  };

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
      view: mode,
      map: activeMapId,
      x: camX,
      y: camY,
      cam: cameraRig3d.getMode(),
      h: cameraRig3d.getHeight(),
      yaw: (orbit.yawRad * 180) / Math.PI,
      tilt: (orbit.tiltRad * 180) / Math.PI,
      zoom,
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
    const camera3d = renderEditorPreviewCamera(cameraRig3d, camX, camY, w, h);
    updateV3SceneCulling(preview3d.group, camX, camY, 0);
    daylight3d.updateHaze(cameraRig3d.getHeight());
    if (postFx3d) {
      postFx3d.render(scene3d, camera3d);
    } else {
      renderer3d.render(scene3d, camera3d);
    }
    const focusCx = Math.max(0, Math.floor(camX / CHUNK_METERS));
    const focusCy = Math.max(0, Math.floor(camY / CHUNK_METERS));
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
    if (mode !== '3d') return;
    void preview3d.update(store.getProject(), camX, camY)?.catch(reportPreviewError);
    render3DCamera();
  };

  let previewFrame: number | null = null;
  /** 連続した操作を次の描画フレームにまとめる */
  const queue3DCamera = () => {
    previewFrame ??= requestAnimationFrame(() => {
      previewFrame = null;
      update3DCamera();
    });
  };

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
    const mapId = activeMapId ?? store.getProject().spec.id ?? 'map';
    const filename = buildEditorScreenshotFilename(mapId, camX, camY, cameraRig3d.getHeight());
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
    drag3dStart = { x: e.clientX, y: e.clientY, camX, camY };
  });
  window.addEventListener('mousemove', (e) => {
    if (mode !== '3d') return;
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
        statusCoords.textContent = `x: ${Math.round(pt.x)}m, y: ${Math.round(pt.y)}m | chunk: (${Math.floor(pt.x / CHUNK_METERS)}, ${Math.floor(pt.y / CHUNK_METERS)})`;
      }
    }
    if (drag3dMode === 'pan') {
      const delta = cameraRig3d.getDragDeltaWorld(e.clientX - drag3dStart.x, e.clientY - drag3dStart.y);
      camX = drag3dStart.camX + delta.dx;
      camY = drag3dStart.camY + delta.dy;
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

  let dragMode: EditorDragMode = 'none';
  let dragStartWorld = { x: 0, y: 0 };
  let dragCurrWorld = { x: 0, y: 0 };
  let dragStartScreen = { x: 0, y: 0, camX: 0, camY: 0 };
  let hoverTarget: GraphHoverTarget | null = null;
  let elevMouseBtn: 'left' | 'right' = 'left';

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
      camX,
      camY,
      zoom,
      subTool,
      dragMode,
      dragStartWorld,
      dragCurrWorld,
      hoverWx,
      hoverWy,
      hoverTarget,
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
    renderLinter();
  };

  /** 現在のモードで描き直し、プレビューへ同期する */
  const refresh = () => {
    renderChunkBiomeButtons();
    if (mode === 'meta') {
      renderMetaInfoPanel(metaView, store.getProject(), layerCtrl, refresh);
    } else if (mode === '2d') {
      render2D();
    } else {
      preview3d.clear();
      update3DCamera();
    }
    syncPreview();
  };

  const btnElevFillMode = document.getElementById('btn-elev-fill-mode') as HTMLButtonElement;
  btnElevFillMode.addEventListener('click', () => {
    const next: ElevationBrushFillMode = layerCtrl.getElevationBrushFillMode() === 'gradient' ? 'flat' : 'gradient';
    layerCtrl.setElevationBrushFillMode(next);
    btnElevFillMode.dataset.fillMode = next;
    btnElevFillMode.textContent = next === 'gradient' ? 'グラデーション' : '一括';
  });
  /** 標高ブラシの大きさ表示（矩形はセル数、楕円は半径）を更新する */
  const updateElevSizeLabel = () => {
    const el = document.getElementById('elev-radius-label')!;
    if (layerCtrl.getElevationBrushShape() === 'rect') {
      const cells = layerCtrl.getElevationBrushGridCells();
      el.textContent = `範囲: ${cells}×${cells}セル (${cells * TERRAIN_CELL_METERS}m)`;
    } else {
      el.textContent = `半径: ${layerCtrl.getElevationBrushRadiusMeters()}m`;
    }
  };
  let elevPolarity: 'left' | 'right' = 'left';
  btnElevPolarity.addEventListener('click', () => {
    elevPolarity = flipPolarity(elevPolarity);
    btnElevPolarity.dataset.polarity = elevPolarity;
    btnElevPolarity.textContent = elevPolarity === 'left' ? '山型 (+)' : 'すり鉢型 (-)';
  });

  // レイヤー・ツール切替
  const layerButtons = {
    graph: document.getElementById('layer-graph')!,
    chunk: document.getElementById('layer-chunk')!,
    tile: document.getElementById('layer-tile')!,
    elevation: document.getElementById('layer-elevation')!,
    object: document.getElementById('layer-object')!,
  };
  const toolbars = {
    graph: document.getElementById('toolbar-graph')!,
    chunk: document.getElementById('toolbar-chunk')!,
    tile: document.getElementById('toolbar-tile')!,
    elevation: document.getElementById('toolbar-elevation')!,
  };

  /**
   * 編集レイヤーを切り替え、レイヤー専用のツールバー・パネルだけを表示する
   * @param layer 切替先レイヤー
   */
  const switchLayer = (layer: 'graph' | 'chunk' | 'tile' | 'elevation' | 'object') => {
    layerCtrl.setActiveLayer(layer);
    for (const k of ['graph', 'chunk', 'tile', 'elevation', 'object'] as const) {
      layerButtons[k].classList.toggle('active', k === layer);
    }
    toolbars.graph.style.display = layer === 'graph' ? 'flex' : 'none';
    toolbars.chunk.style.display = layer === 'chunk' ? 'flex' : 'none';
    toolbars.tile.style.display = layer === 'tile' ? 'flex' : 'none';
    toolbars.elevation.style.display = layer === 'elevation' ? 'flex' : 'none';
    // graph・chunk・tile は〇〇配置ボタンで描画するため汎用の「描画 / 配置」は表示しない
    btnDraw.style.display = layer === 'graph' || layer === 'chunk' || layer === 'tile' ? 'none' : '';
    closeConnectorMenu();
    closeChunkModeMenu();
    closeTileModeMenu();
    // 2D 編集の左ペインは Graph (交差点ノード設定) / Object (配置物) レイヤーで表示
    leftPanel.style.display = mode === '2d' && (layer === 'object' || layer === 'graph') ? 'block' : 'none';
    leftPanelGraph.style.display = layer === 'graph' ? 'block' : 'none';
    leftPanelObject.style.display = layer === 'object' ? 'block' : 'none';
    // レイヤー表示時の初期モードは「選択・移動」
    setSubTool('select');
    render2D();
  };
  for (const k of ['graph', 'chunk', 'tile', 'elevation', 'object'] as const) {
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
  const btnDraw = document.getElementById('tool-draw')!;
  const placeButtons = document.querySelectorAll<HTMLButtonElement>('[data-place-kind]');
  const tilePlaceButtons = document.querySelectorAll<HTMLButtonElement>('[data-place-role]');
  const graphPlaceLabel = document.getElementById('graph-place-label')!;
  const chunkPlaceLabel = document.getElementById('chunk-place-label')!;
  const tilePlaceLabel = document.getElementById('tile-place-label')!;
  const chunkBiomeButtonsEl = document.getElementById('chunk-biome-buttons')!;

  /** サブツール・配置モードに合わせてボタンの選択表示を更新する */
  const updateSubToolButtons = () => {
    const active = layerCtrl.getActiveLayer();
    const isGraphDraw = active === 'graph' && subTool === 'draw';
    const isChunkDraw = active === 'chunk' && subTool === 'draw';
    const isTileDraw = active === 'tile' && subTool === 'draw';
    btnSelectMove.classList.toggle('active', subTool === 'select');
    btnDraw.classList.toggle('active', subTool === 'draw');
    placeButtons.forEach((b) => {
      b.classList.toggle('active', isGraphDraw && b.dataset.placeKind === layerCtrl.getGraphEdgeKind());
    });
    chunkBiomeButtonsEl.querySelectorAll<HTMLButtonElement>('[data-place-biome]').forEach((b) => {
      b.classList.toggle('active', isChunkDraw && b.dataset.placeBiome === layerCtrl.getActiveBiomeId());
    });
    tilePlaceButtons.forEach((b) => {
      b.classList.toggle('active', isTileDraw && b.dataset.placeRole === layerCtrl.getTileRole());
    });
    graphPlaceLabel.textContent = isGraphDraw ? `描画方式: ${CONNECTOR_LABELS[layerCtrl.getGraphConnectorType()]}` : '';
    chunkPlaceLabel.textContent = isChunkDraw ? `描画方式: ${TILE_BRUSH_LABELS[layerCtrl.getChunkBrushMode()]}` : '';
    tilePlaceLabel.textContent = isTileDraw ? `描画方式: ${TILE_BRUSH_LABELS[layerCtrl.getTileBrushMode()]}` : '';
  };

  /**
   * サブツール（選択・描画）を切り替える
   * @param t 切替先サブツール
   */
  const setSubTool = (t: EditorSubTool) => {
    subTool = t;
    hoverTarget = null;
    updateSubToolButtons();
  };
  btnSelectMove.addEventListener('click', () => setSubTool('select'));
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

  bindExclusiveButtons('data-elev-shape', (v) => {
    layerCtrl.setElevationBrushShape(v as ElevationBrushShape);
    updateElevSizeLabel();
    render2D();
  });

  // 2D キャンバスマウス操作
  /**
   * 画面座標をワールド座標へ変換する
   * @param clientX 画面 X
   * @param clientY 画面 Y
   * @returns ワールド座標
   */
  const screenToWorld = (clientX: number, clientY: number): [number, number] => {
    const rect = canvas2d.getBoundingClientRect();
    return [
      (clientX - rect.left - canvas2d.width * 0.5) / zoom + camX,
      (clientY - rect.top - canvas2d.height * 0.5) / zoom + camY,
    ];
  };

  /**
   * 視点移動ドラッグを開始する
   * @param e マウスイベント
   */
  const startPan = (e: MouseEvent) => {
    dragMode = 'pan';
    dragStartScreen = { x: e.clientX, y: e.clientY, camX, camY };
  };

  /**
   * 選択ツールのマウス押下: タイル・標高は範囲選択、それ以外はアイテム選択とドラッグ開始（空振りなら視点移動）
   * @param e マウスイベント
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  const onSelectToolDown = (e: MouseEvent, wx: number, wy: number) => {
    const active = layerCtrl.getActiveLayer();
    if (active === 'chunk' || active === 'tile' || active === 'elevation') {
      dragMode = 'range_select';
    } else if (layerCtrl.beginSelectDrag(wx, wy, 18 / zoom)) {
      // graph は操作点・接続点・線全体、object は配置物をドラッグ移動する
      dragMode = 'move_selected';
    } else {
      startPan(e);
    }
    render2D();
  };

  /**
   * グラフ層の〇〇配置の押下: 既存線にホバー中ならその接続位置から、それ以外は押した位置から線の描画を開始する
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  const onGraphDrawDown = (wx: number, wy: number) => {
    hoverTarget = layerCtrl.findGraphHoverTarget(wx, wy, 18 / zoom);
    dragStartWorld = hoverTarget ? { x: hoverTarget.x, y: hoverTarget.y } : { x: wx, y: wy };
    dragMode = 'edge_create';
  };

  /**
   * チャンク層の描画ツール押下: ブラシモードに応じて塗りつぶし・矩形塗り開始・ペン塗りを行う
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  const onChunkDrawDown = (wx: number, wy: number) => {
    const cx = Math.floor(wx / CHUNK_METERS);
    const cy = Math.floor(wy / CHUNK_METERS);
    const brushMode = layerCtrl.getChunkBrushMode();
    if (brushMode === 'fill') {
      layerCtrl.floodFillChunk(cx, cy);
      refresh();
    } else if (brushMode === 'rect') {
      dragMode = 'tile_rect';
    } else if (brushMode === 'circle') {
      dragMode = 'tile_circle';
    } else {
      layerCtrl.beginDrag();
      dragMode = 'tile_paint';
      layerCtrl.paintChunkCell(cx, cy);
      render2D();
    }
  };

  /**
   * タイル層の描画ツール押下: ブラシモードに応じて塗りつぶし・矩形塗り開始・ペン塗りを行う
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  const onTileDrawDown = (wx: number, wy: number) => {
    const bx = Math.floor(wx / PLACEMENT_BLOCK_METERS);
    const by = Math.floor(wy / PLACEMENT_BLOCK_METERS);
    const brushMode = layerCtrl.getTileBrushMode();
    if (brushMode === 'fill') {
      layerCtrl.floodFillTile(bx, by);
      refresh();
    } else if (brushMode === 'rect') {
      dragMode = 'tile_rect';
    } else if (brushMode === 'circle') {
      dragMode = 'tile_circle';
    } else {
      layerCtrl.beginDrag();
      dragMode = 'tile_paint';
      layerCtrl.paintTileCell(bx, by);
      render2D();
    }
  };

  /**
   * 標高層の描画ツール押下: 極性（Alt で反転）に応じて標高ブラシを適用し、ドラッグ塗りを開始する
   * @param e マウスイベント
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  const onElevationDrawDown = (e: MouseEvent, wx: number, wy: number) => {
    elevMouseBtn = e.altKey ? flipPolarity(elevPolarity) : elevPolarity;
    layerCtrl.beginDrag();
    dragMode = 'elev_brush';
    layerCtrl.applyElevationBrush(wx, wy, elevMouseBtn);
    refresh();
  };

  /**
   * 描画ツールのマウス押下をレイヤーごとの処理へ振り分ける
   * @param e マウスイベント
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  const onDrawToolDown = (e: MouseEvent, wx: number, wy: number) => {
    const active = layerCtrl.getActiveLayer();
    if (active === 'graph') {
      onGraphDrawDown(wx, wy);
    } else if (active === 'chunk') {
      onChunkDrawDown(wx, wy);
    } else if (active === 'tile') {
      onTileDrawDown(wx, wy);
    } else if (active === 'elevation') {
      onElevationDrawDown(e, wx, wy);
    } else {
      layerCtrl.placeObject(wx, wy);
      refresh();
    }
  };

  canvas2d.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas2d.addEventListener('mousedown', (e) => {
    const [wx, wy] = screenToWorld(e.clientX, e.clientY);
    dragStartWorld = { x: wx, y: wy };
    dragCurrWorld = { x: wx, y: wy };
    if (e.button === 1 || e.button === 2 || e.shiftKey) {
      e.preventDefault();
      startPan(e);
    } else if (subTool === 'select') {
      onSelectToolDown(e, wx, wy);
    } else {
      onDrawToolDown(e, wx, wy);
    }
  });

  /**
   * ドラッグ中のマウス移動をドラッグ種別ごとに処理する
   * @param e マウスイベント
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  const onDragMove = (e: MouseEvent, wx: number, wy: number) => {
    if (dragMode === 'pan') {
      camX = dragStartScreen.camX - (e.clientX - dragStartScreen.x) / zoom;
      camY = dragStartScreen.camY - (e.clientY - dragStartScreen.y) / zoom;
    } else if (dragMode === 'move_selected') {
      layerCtrl.updateSelectDrag(wx, wy);
      // 未接続の末端を他の末端へ接触させると接続先をホバー色で示す
      hoverTarget = layerCtrl.getDragConnectTarget();
    } else if (dragMode === 'tile_paint') {
      if (layerCtrl.getActiveLayer() === 'chunk') {
        layerCtrl.paintChunkCell(Math.floor(wx / CHUNK_METERS), Math.floor(wy / CHUNK_METERS));
      } else {
        layerCtrl.paintTileCell(Math.floor(wx / PLACEMENT_BLOCK_METERS), Math.floor(wy / PLACEMENT_BLOCK_METERS));
      }
    } else if (dragMode === 'elev_brush') {
      layerCtrl.applyElevationBrush(wx, wy, elevMouseBtn);
    }
  };

  /**
   * 〇〇配置中にカーソルが当たっている既存線（接続候補）を更新する
   * @param wx ワールド X
   * @param wy ワールド Y
   * @returns 接続候補が変わった場合は true
   */
  const updateHoverTarget = (wx: number, wy: number): boolean => {
    const prev = hoverTarget;
    if (dragMode === 'move_selected') return prev?.id !== hoverTarget?.id;
    const placing = subTool === 'draw' && layerCtrl.getActiveLayer() === 'graph' && dragMode !== 'pan';
    hoverTarget = placing ? layerCtrl.findGraphHoverTarget(wx, wy, 18 / zoom) : null;
    return prev?.id !== hoverTarget?.id || prev?.kind !== hoverTarget?.kind;
  };

  window.addEventListener('mousemove', (e) => {
    if (mode !== '2d') return;
    const [wx, wy] = screenToWorld(e.clientX, e.clientY);
    hoverWx = wx;
    hoverWy = wy;
    dragCurrWorld = { x: wx, y: wy };
    statusCoords.textContent = `x: ${Math.round(wx)}m, y: ${Math.round(wy)}m | chunk: (${Math.floor(wx / CHUNK_METERS)}, ${Math.floor(wy / CHUNK_METERS)})`;
    const isDragging = dragMode !== 'none';
    const active = layerCtrl.getActiveLayer();
    const showsBrushCursor = subTool === 'draw' && (active === 'elevation' || active === 'tile' || active === 'chunk');
    if (isDragging) onDragMove(e, wx, wy);
    const hoverChanged = updateHoverTarget(wx, wy);
    if (isDragging || showsBrushCursor || hoverChanged) render2D();
  });

  /** 範囲選択ドラッグを確定する（短いドラッグは単一選択） */
  const finishRangeSelect = () => {
    const active = layerCtrl.getActiveLayer();
    const dist = Math.hypot(dragCurrWorld.x - dragStartWorld.x, dragCurrWorld.y - dragStartWorld.y);
    if (dist < 6) {
      layerCtrl.selectAtWorld(dragCurrWorld.x, dragCurrWorld.y, 18 / zoom);
    } else if (active === 'chunk') {
      layerCtrl.selectChunkRange(dragStartWorld.x, dragStartWorld.y, dragCurrWorld.x, dragCurrWorld.y);
    } else if (active === 'tile') {
      layerCtrl.selectTileRange(dragStartWorld.x, dragStartWorld.y, dragCurrWorld.x, dragCurrWorld.y);
    } else if (active === 'elevation') {
      layerCtrl.selectElevationRange(dragStartWorld.x, dragStartWorld.y, dragCurrWorld.x, dragCurrWorld.y);
    }
    render2D();
  };

  /** エッジ作成ドラッグを確定する（既存線にホバー中ならその接続位置で終える。8m 以下のドラッグは無視） */
  const finishEdgeCreate = () => {
    const end = hoverTarget ?? dragCurrWorld;
    if (Math.hypot(end.x - dragStartWorld.x, end.y - dragStartWorld.y) <= 8) return;
    layerCtrl.dragCreateEdge(dragStartWorld.x, dragStartWorld.y, end.x, end.y, 18 / zoom);
    refresh();
  };

  /** 矩形塗りドラッグを確定する */
  const finishTileRect = () => {
    if (layerCtrl.getActiveLayer() === 'chunk') {
      layerCtrl.paintChunkRect(
        Math.floor(dragStartWorld.x / CHUNK_METERS),
        Math.floor(dragStartWorld.y / CHUNK_METERS),
        Math.floor(dragCurrWorld.x / CHUNK_METERS),
        Math.floor(dragCurrWorld.y / CHUNK_METERS),
      );
    } else {
      layerCtrl.paintTileRect(
        Math.floor(dragStartWorld.x / PLACEMENT_BLOCK_METERS),
        Math.floor(dragStartWorld.y / PLACEMENT_BLOCK_METERS),
        Math.floor(dragCurrWorld.x / PLACEMENT_BLOCK_METERS),
        Math.floor(dragCurrWorld.y / PLACEMENT_BLOCK_METERS),
      );
    }
    refresh();
  };

  const COMMIT_ON_RELEASE: ReadonlySet<EditorDragMode> = new Set(['elev_brush', 'move_selected', 'tile_paint']);
  window.addEventListener('mouseup', () => {
    if (mode !== '2d') return;
    if (dragMode === 'edge_create') {
      finishEdgeCreate();
    } else if (dragMode === 'tile_rect') {
      finishTileRect();
    } else if (dragMode === 'tile_circle') {
      const r = Math.hypot(dragCurrWorld.x - dragStartWorld.x, dragCurrWorld.y - dragStartWorld.y);
      if (layerCtrl.getActiveLayer() === 'chunk') {
        layerCtrl.paintChunkCircle(dragStartWorld.x, dragStartWorld.y, r);
      } else {
        layerCtrl.paintTileCircle(dragStartWorld.x, dragStartWorld.y, r);
      }
      refresh();
    } else if (dragMode === 'range_select') {
      finishRangeSelect();
    } else if (COMMIT_ON_RELEASE.has(dragMode)) {
      layerCtrl.commitDrag();
      hoverTarget = null;
      refresh();
    } else if (dragMode === 'pan') {
      syncUrlState(true);
    }
    dragMode = 'none';
  });

  /**
   * Ctrl+ホイールでレイヤーに応じたブラシの大きさを変更する
   * @param dir 拡大 (1) / 縮小 (-1)
   */
  const adjustBrushByWheel = (dir: number) => {
    const active = layerCtrl.getActiveLayer();
    if (active === 'chunk') {
      layerCtrl.adjustChunkBrushRadius(dir);
      document.getElementById('chunk-radius-label')!.textContent =
        `ペン半径: ${layerCtrl.getChunkBrushRadius()}チャンク`;
    } else if (active === 'tile') {
      layerCtrl.adjustTileBrushRadius(dir);
      document.getElementById('tile-radius-label')!.textContent = `ペン半径: ${layerCtrl.getTileBrushRadius()}ブロック`;
    } else if (active === 'elevation') {
      layerCtrl.adjustElevationBrushSize(dir);
      updateElevSizeLabel();
    }
  };

  // 2D ホイール: 通常=ズーム / Ctrl+ホイール=ペン・円錐ブラシサイズ変更
  canvas2d.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const dir = e.deltaY < 0 ? 1 : -1;
      if (e.ctrlKey) {
        adjustBrushByWheel(dir);
      } else {
        zoom = Math.max(0.15, Math.min(4.0, zoom * (dir > 0 ? 1.15 : 0.87)));
        syncUrlState();
      }
      render2D();
    },
    { passive: false },
  );

  // ナビゲーションドロワーによる メタ情報編集 / 2D 編集 / 3D 簡易プレビュー 切替
  document.getElementById('btn-toggle-drawer')!.addEventListener('click', () => {
    navDrawer.classList.toggle('mini');
  });
  const navButtons = document.querySelectorAll<HTMLButtonElement>('[data-nav-mode]');

  /**
   * モードに応じた表示領域の可視状態を更新する
   * @param next 切替先モード
   */
  const updateModeVisibility = (next: EditorMode) => {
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
  const setMode = (next: EditorMode) => {
    if (mode === '3d' && next !== '3d') {
      preview3d.pause();
      renderer3d.renderLists.dispose();
    }
    mode = next;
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
    b.addEventListener('click', () => setMode(b.dataset.navMode as EditorMode));
  });

  // Delete キーで選択中の要素を削除する / 3D プレビューで H キーでカメラ角度をホームポジションに戻す
  window.addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (mode === '3d' && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'h') {
      cameraRig3d.resetFreeOrbit();
      update3DCamera();
      syncUrlState(true);
      return;
    }
    if (e.key === 'Delete' && mode === '2d' && layerCtrl.deleteSelected()) refresh();
  });

  /**
   * 読み込んだプロジェクトへ差し替え、カメラをマップ中央へ移動する
   * @param loaded 読み込んだプロジェクト
   */
  const loadIntoEditor = (loaded: MapProject) => {
    store.applyCommand(loadProjectCommand(loaded, store));
    const center = computeMapCenter(loaded);
    camX = center.x;
    camY = center.y;
    hoverTarget = null;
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
  document.getElementById('btn-save-draft')!.addEventListener('click', async () => {
    await store.saveDraftToIndexedDb();
    statusInfo.textContent = 'IndexedDB へドラフトを保存しました';
  });
  document.getElementById('btn-load-draft')!.addEventListener('click', async () => {
    const loaded = await MapEditorStore.loadDraftFromIndexedDb();
    if (!loaded) {
      statusInfo.textContent = '保存されたドラフトがありません';
      return;
    }
    loadIntoEditor(loaded);
  });
  document.getElementById('btn-export-json')!.addEventListener('click', () => {
    const blob = new Blob([store.exportPrecompiledJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'map_project_v3.json';
    a.click();
  });
  const fileInput = document.getElementById('file-import') as HTMLInputElement;
  document.getElementById('btn-import-json')!.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    loadIntoEditor(MapEditorStore.importJson(await file.text()));
  });
  const opfsSelect = document.getElementById('opfs-map-select') as HTMLSelectElement;
  const opfsModal = document.getElementById('opfs-modal') as HTMLElement;
  const opfsListEl = document.getElementById('opfs-map-list') as HTMLElement;
  const opfsSaveIdInput = document.getElementById('opfs-save-id') as HTMLInputElement;

  /** OPFS 保存マップ一覧（セレクト・モーダル）を再描画する */
  const refreshOpfsUi = async (): Promise<void> => {
    const maps = await listEditorOpfsMaps();
    opfsSelect.innerHTML =
      `<option value="">OPFSマップ一覧 (${maps.length}件)...</option>` +
      maps.map((m) => `<option value="${m.id}">${m.id} (${m.name} / ${m.chunksX}x${m.chunksY})</option>`).join('');

    opfsListEl.innerHTML = '';
    if (maps.length === 0) {
      const empty = document.createElement('div');
      empty.style.color = '#94a3b8';
      empty.textContent = 'OPFS に保存されたマップはまだありません。';
      opfsListEl.appendChild(empty);
      return;
    }
    for (const m of maps) {
      const row = document.createElement('div');
      row.style.cssText =
        'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px;background:#1e293b;border-radius:6px;border:1px solid #334155;';
      const info = document.createElement('div');
      const dateStr = m.updatedAt ? new Date(m.updatedAt).toLocaleString() : '-';
      info.innerHTML = `<strong>${m.id}</strong> (${m.name})<div style="color:#94a3b8;font-size:11px;">${m.chunksX}x${m.chunksY} チャンク / 更新: ${dateStr}</div>`;
      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex;gap:6px;';
      const loadBtn = document.createElement('button');
      loadBtn.textContent = '読込';
      loadBtn.className = 'primary';
      loadBtn.addEventListener('click', async () => {
        const proj = await loadEditorOpfsMap(m.id);
        if (!proj) {
          statusInfo.textContent = `OPFS マップ (${m.id}) が見つかりません`;
          return;
        }
        loadIntoEditor(proj);
        opfsModal.style.display = 'none';
        statusInfo.textContent = `OPFS マップ (${m.id}) を読み込みました`;
      });
      const delBtn = document.createElement('button');
      delBtn.textContent = '削除';
      delBtn.addEventListener('click', async () => {
        await deleteEditorOpfsMap(m.id);
        await refreshOpfsUi();
        statusInfo.textContent = `OPFS マップ (${m.id}) を削除しました`;
      });
      actions.append(loadBtn, delBtn);
      row.append(info, actions);
      opfsListEl.appendChild(row);
    }
  };

  void refreshOpfsUi().catch(() => {});

  document.getElementById('btn-save-opfs')!.addEventListener('click', async () => {
    const savedId = await saveEditorOpfsMap(store.getProject());
    await refreshOpfsUi();
    opfsSelect.value = savedId;
    statusInfo.textContent = `OPFS にマップ (${savedId}) を保存しました`;
  });
  opfsSelect.addEventListener('change', async () => {
    const mapId = opfsSelect.value;
    if (!mapId) return;
    const proj = await loadEditorOpfsMap(mapId);
    if (!proj) {
      statusInfo.textContent = `OPFS マップ (${mapId}) の読込に失敗しました`;
      return;
    }
    loadIntoEditor(proj);
    statusInfo.textContent = `OPFS マップ (${mapId}) を読み込みました`;
  });
  document.getElementById('btn-opfs-manager')!.addEventListener('click', async () => {
    opfsSaveIdInput.value = store.getProject().spec.id ?? '';
    await refreshOpfsUi();
    opfsModal.style.display = 'flex';
  });
  document.getElementById('btn-opfs-close')!.addEventListener('click', () => {
    opfsModal.style.display = 'none';
  });
  document.getElementById('btn-opfs-save-as')!.addEventListener('click', async () => {
    const proj = store.getProject();
    const savedId = await saveEditorOpfsMap(proj, opfsSaveIdInput.value);
    proj.id = savedId;
    proj.spec.id = savedId;
    await refreshOpfsUi();
    opfsSelect.value = savedId;
    statusInfo.textContent = `OPFS にマップ (${savedId}) を保存しました`;
  });

  const presetSelect = document.getElementById('preset-v3-select') as HTMLSelectElement;
  if (typeof fetch === 'function') {
    void fetch('./maps/v4/index.json')
      .then(async (res) => {
        if (!res.ok) return;
        const catalog = (await res.json()) as Array<{ id: string; name: string }>;
        presetSelect.innerHTML =
          '<option value="">配布マップ(v4)を開く...</option>' +
          catalog.map((m) => `<option value="${m.id}">${m.id} (${m.name})</option>`).join('');
      })
      .catch(() => {});
  }
  presetSelect.addEventListener('change', async () => {
    const mapId = presetSelect.value;
    if (!mapId) return;
    const res = await fetch(`./maps/v4/${mapId}.tar.gz`);
    if (!res.ok) {
      statusInfo.textContent = `マップ ${mapId} の読込に失敗しました (HTTP ${res.status})`;
      return;
    }
    const tarGz = new Uint8Array(await res.arrayBuffer());
    const { meta, chunks } = unpackV4MapTarGz(tarGz);
    activeMapId = mapId;
    loadIntoEditor(assembleMapProjectFromV4(meta, chunks));
    syncUrlState(true);
    statusInfo.textContent = `配布マップ(v4) (${mapId}) を読み込みました`;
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
    if (mode === '2d') render2D();
    else if (mode === '3d') render3DCamera();
  });
  render2D();

  await applyInitialPreviewQuery(initialUrlState, {
    /**
     * 初期マップをエディタへ読み込む
     * @param project マッププロジェクト
     * @param mapId マップ ID
     */
    loadMap: (project, mapId) => {
      activeMapId = mapId;
      loadIntoEditor(project);
      presetSelect.value = mapId;
    },
    /**
     * 初期カメラ座標・2D ズームを設定する
     * @param x X 座標
     * @param y Y 座標
     * @param initZoom 2D ズーム倍率
     */
    setCamera: (x, y, initZoom) => {
      if (x !== undefined) camX = x;
      if (y !== undefined) camY = y;
      if (initZoom !== undefined) zoom = Math.max(0.15, Math.min(4.0, initZoom));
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
