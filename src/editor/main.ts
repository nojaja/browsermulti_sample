import { CHUNK_METERS, type MapProject } from '../domain/schema/mapSchema';
import { attachEditor2DInput } from './Editor2DInput';
import { drawEditor2D } from './Editor2DRenderer';
import { EditorLayerController } from './EditorLayerController';
import { bindEditorMapFiles, fetchDistributedMap } from './EditorMapFiles';
import { mountEditorPreview } from './EditorPreviewControls';
import { createInitialSampleProject } from './EditorSampleProject';
import { bindEditorTools } from './EditorToolControls';
import { type EditorUrlState, type EditorViewMode } from './EditorUrlState';
import { clampEditorZoom, createEditorViewState } from './EditorViewState';
import { coalesceToFrame } from './frameQueue';
import { computeMapCenter, type LinterIssue } from './GraphEditOps';
import { LinterPanel } from './LinterPanel';
import { type EditorCommand, MapEditorStore } from './MapEditorStore';
import { renderMetaInfoPanel } from './MetaInfoPanel';
import { renderSelectionDetail } from './SelectionDetailPanel';
import { renderTutorialLeftPanel } from './TutorialDetailPanel';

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

  const leftPanelTutorial = document.getElementById('left-panel-tutorial')!;
  const graphNodeOverrideSelect = document.getElementById('graph-node-override-select') as HTMLSelectElement;
  const rightPanel = document.getElementById('right-panel')!;
  const workspace2d = document.getElementById('workspace-2d')!;
  const metaView = document.getElementById('meta-view')!;
  const navDrawer = document.getElementById('nav-drawer')!;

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
      layerCtrl.selection.selectGraphItemById(issue.target);
    }
    render2D();
  };

  // 未接続ノードと道路生成警告の一覧（クリックで該当位置へ移動・該当要素を選択）
  const linterPanel = new LinterPanel(linterList, focusLinterIssue);

  const {
    initialUrlState,
    preview3d,
    renderer3d,
    cameraRig3d,
    syncUrlState,
    update3DCamera,
    render3DCamera,
    setTime,
    startUrlSync,
  } = mountEditorPreview({ container3d, state, store, statusInfo, showWorldCoords });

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
      layerCtrl.selection.getSelectedItem(),
      layerCtrl,
      refresh,
      store.getProject().spec.biomes,
    );
    const sel = layerCtrl.selection.getSelectedItem();
    graphNodeOverrideSelect.value =
      sel?.kind === 'node' ? (sel.override ?? '') : (layerCtrl.selection.getDefaultNodeOverride() ?? '');
    linterPanel.update(store.getProject());
  };

  /** マウス操作で続けて届く 2D の描き直しを、次の描画フレームにまとめる */
  const queueRender2D = coalesceToFrame(() => {
    if (state.mode === '2d') render2D();
  });

  /** 現在のモードで描き直し、プレビューへ同期する */
  const refresh = () => {
    renderChunkBiomeButtons();
    if (layerCtrl.selection.getActiveLayer() === 'tutorial') {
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

  const { showBrushSize, syncLeftPanelForLayer, switchLayer, setSubTool, renderChunkBiomeButtons, elevationPolarity } =
    bindEditorTools({
      state,
      store,
      layerCtrl,
      refresh,
      render2D,
      statusInfo,
      leftPanelTutorial,
      graphNodeOverrideSelect,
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
    elevationPolarity,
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
    syncLeftPanelForLayer(layerCtrl.selection.getActiveLayer());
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
    setTime,
    /**
     * 初期ビューを開く
     * @param view ビュー種別
     */
    setView: (view) => {
      setMode(view);
    },
  });
  startUrlSync();
}

bootEditor().catch((err) => {
  const info = document.getElementById('status-info');
  if (info) info.textContent = `エラー: ${String(err)}`;
  console.error(err);
});
