import * as THREE from 'three';
import { buildRoadNetworkGeometry, getProjectTerrainSurface, roadWarningSeverity } from '../domain/index';
import { populateV3SceneGroup } from '../src/map/V3SceneBuilder';
import { mountPreviewCameraModeSelect } from '../src/ui/PreviewCameraModeSelect';
import {
  type AssetManifest,
  CHUNK_METERS,
  type EdgeElevationMode,
  type MapObjectKind,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  type RoadProfileId,
  TERRAIN_CELL_METERS,
  TERRAIN_CELLS_PER_CHUNK,
} from '../domain/schema/mapSchema';
import { drawEditor2D, type EditorDragMode, type EditorSubTool } from './Editor2DRenderer';
import {
  describeAssetItem,
  type EdgeKind,
  EditorLayerController,
  type ElevationBrushFillMode,
  type ElevationBrushShape,
  type TileBrushMode,
  type TileRole,
} from './EditorLayerController';
import { createEditorPreviewCameraRig, renderEditorPreviewCamera } from './EditorPreviewCamera';
import { type EditorCommand, MapEditorStore } from './MapEditorStore';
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
    seed: 2026,
    chunksX,
    chunksY,
    nodes: [
      { id: 'shibuya_c', x: 500, y: 500, z: 0, hasTrafficLight: true },
      { id: 'aoyama_e', x: 750, y: 500, z: 0, hasTrafficLight: true },
      { id: 'harajuku_n', x: 500, y: 260, z: 0, hasTrafficLight: true },
      { id: 'ebisu_s', x: 500, y: 740, z: 0, hasTrafficLight: false },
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
    manualStamps: [
      { id: 'st_init_1', x: 560, y: 440, z: 0, rotationRad: 0, assetId: 'building-skyscraper-a' },
      { id: 'st_init_2', x: 610, y: 440, z: 0, rotationRad: 0, assetId: 'building-a' },
      { id: 'st_init_3', x: 560, y: 560, z: 0, rotationRad: Math.PI / 2, assetId: 'building-b' },
    ],
  };
}

/**
 * アセットマニフェストを読み込む
 * @returns アセットマニフェスト（読み込み失敗時は例外）
 */
async function loadAssetManifest(): Promise<AssetManifest> {
  const res = await fetch('./assets/v3/asset-manifest.json');
  if (!res.ok) {
    throw new Error(`asset-manifest.json の読込に失敗しました (HTTP ${res.status})`);
  }
  return (await res.json()) as AssetManifest;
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
      buttons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      onSelect(btn.getAttribute(attr) ?? '');
    });
  });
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
async function bootEditor(): Promise<void> {
  const statusInfo = document.getElementById('status-info')!;
  const statusCoords = document.getElementById('status-coords')!;
  const canvas2d = document.getElementById('canvas-2d') as HTMLCanvasElement;
  const container3d = document.getElementById('canvas-3d') as HTMLDivElement;
  const assetSelect = document.getElementById('asset-select') as HTMLSelectElement;
  const assetInfo = document.getElementById('asset-info')!;
  const linterList = document.getElementById('linter-list')!;
  const selectionDetail = document.getElementById('selection-detail')!;
  const layerBar = document.getElementById('layer-bar')!;
  const leftPanel = document.getElementById('left-panel')!;
  const rightPanel = document.getElementById('right-panel')!;
  const mapSizeXInput = document.getElementById('map-size-x') as HTMLInputElement;
  const mapSizeYInput = document.getElementById('map-size-y') as HTMLInputElement;
  const btnResizeMap = document.getElementById('btn-resize-map') as HTMLButtonElement;
  const btnElevPolarity = document.getElementById('btn-elev-polarity') as HTMLButtonElement;

  const manifest = await loadAssetManifest();
  const store = new MapEditorStore(createInitialSampleProject());
  const layerCtrl = new EditorLayerController(store);

  const assetIds = Object.keys(manifest.items).sort();
  for (const id of assetIds) {
    const item = manifest.items[id];
    const desc = describeAssetItem(item);
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = desc.label;
    assetSelect.appendChild(opt);
  }
  if (manifest.items['building-a']) {
    assetSelect.value = 'building-a';
  }

  /** 選択中アセットのカテゴリ・寸法を表示する */
  const updateAssetInfo = () => {
    const item = manifest.items[assetSelect.value];
    if (!item) return;
    const desc = describeAssetItem(item);
    assetInfo.innerHTML =
      `<span style="display:inline-block;width:10px;height:10px;background:${item.previewColor};margin-right:6px;border:1px solid #94a3b8;"></span>` +
      `<b>${desc.category}</b>: ${desc.description}<br/>` +
      `サイズ: ${item.boundsMeters.join(' x ')}m | 占有: ${item.spanBlocks.join('x')}ブロック`;
  };
  updateAssetInfo();
  assetSelect.addEventListener('change', updateAssetInfo);

  let mode: '2d' | '3d' = '2d';
  let subTool: EditorSubTool = 'draw';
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

  /** 未接続ノードと道路生成警告を静的検証パネルへ列挙する（クリックで該当位置へ移動） */
  const renderLinter = () => {
    const p = store.getProject();
    const issues: Array<{ severity: string; code: string; msg: string; x: number; y: number }> = [];
    const connected = new Set<string>();
    for (const e of p.edges) {
      connected.add(e.from);
      connected.add(e.to);
    }
    for (const n of p.nodes) {
      if (!connected.has(n.id)) {
        issues.push({ severity: 'warning', code: 'DISCONNECTED_NODE', msg: `未接続ノード: ${n.id}`, x: n.x, y: n.y });
      }
    }
    // 地形がある場合は崖のスロープ化（CLIFF_RAMP / STEEP_CLIFF_RAMP）も報告する
    const road =
      p.terrainCells.length > 0
        ? buildRoadNetworkGeometry(p.nodes, p.edges, p.terrainCells, p.chunksX, getProjectTerrainSurface(p))
        : buildRoadNetworkGeometry(p.nodes, p.edges);
    for (const w of road.warnings) {
      issues.push({ severity: roadWarningSeverity(w.code), code: w.code, msg: `道路警告: ${w.code}`, x: w.x, y: w.y });
    }
    linterList.innerHTML = issues.length === 0 ? '<div style="color:#10b981;">問題なし</div>' : '';
    for (const issue of issues) {
      const div = document.createElement('div');
      div.className = `linter-item ${issue.severity}`;
      div.textContent = `[${issue.code}] ${issue.msg} (${Math.round(issue.x)}, ${Math.round(issue.y)})`;
      div.addEventListener('click', () => {
        camX = issue.x;
        camY = issue.y;
        render2D();
      });
      linterList.appendChild(div);
    }
  };

  // 3D 簡易プレビュー (マウス移動 + ホイールズーム + 実ゲームプレビューと共通のカメラモード切替)
  const renderer3d = new THREE.WebGLRenderer({ antialias: true });
  container3d.appendChild(renderer3d.domElement);
  const scene3d = new THREE.Scene();
  scene3d.background = new THREE.Color(0x0f172a);
  const cameraRig3d = createEditorPreviewCameraRig(4 / 3);
  scene3d.add(new THREE.AmbientLight(0xffffff, 0.7));
  const sun3d = new THREE.DirectionalLight(0xffffff, 0.8);
  sun3d.position.set(100, 300, 150);
  scene3d.add(sun3d);
  const previewGroup = new THREE.Group();
  scene3d.add(previewGroup);

  /** 3D プレビューを現在のカメラ位置で描画し、ステータスを更新する */
  const update3DCamera = () => {
    const w = container3d.clientWidth || 800;
    const h = container3d.clientHeight || 600;
    renderer3d.setSize(w, h);
    renderer3d.render(scene3d, renderEditorPreviewCamera(cameraRig3d, camX, camY, w, h));
    const focusCx = Math.max(0, Math.floor(camX / CHUNK_METERS));
    const focusCy = Math.max(0, Math.floor(camY / CHUNK_METERS));
    statusInfo.textContent = `3Dプレビュー (共通レンダラ): チャンク (${focusCx}, ${focusCy}) | 高度 ${Math.round(cameraRig3d.getHeight())}m | 右/左ドラッグで移動・ホイールでズーム（自由俯瞰系のみ）`;
  };

  /** 3D シーンを現在のプロジェクトから再構築して描画する */
  const render3DSimple = () => {
    void populateV3SceneGroup(previewGroup, store.getProject(), manifest, { includePickupMarkers: true }).then(() => {
      update3DCamera();
    });
    update3DCamera();
  };

  mountPreviewCameraModeSelect(container3d, cameraRig3d, () => update3DCamera(), {
    id: 'editor-camera-mode',
    position: 'absolute',
  });

  let drag3d = false;
  let drag3dStart = { x: 0, y: 0, camX: 0, camY: 0 };
  container3d.addEventListener('contextmenu', (e) => e.preventDefault());
  container3d.addEventListener('mousedown', (e) => {
    // カメラモード選択 UI 上の操作では視点ドラッグを開始しない
    if (e.target !== renderer3d.domElement) return;
    drag3d = true;
    drag3dStart = { x: e.clientX, y: e.clientY, camX, camY };
  });
  window.addEventListener('mousemove', (e) => {
    if (!drag3d || mode !== '3d') return;
    const scale = cameraRig3d.getDragScale();
    camX = drag3dStart.camX - (e.clientX - drag3dStart.x) * scale;
    camY = drag3dStart.camY - (e.clientY - drag3dStart.y) * scale;
    update3DCamera();
  });
  window.addEventListener('mouseup', () => {
    drag3d = false;
  });
  container3d.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      cameraRig3d.zoom(e.deltaY);
      update3DCamera();
    },
    { passive: false },
  );

  let dragMode: EditorDragMode = 'none';
  let dragStartWorld = { x: 0, y: 0 };
  let dragCurrWorld = { x: 0, y: 0 };
  let dragStartScreen = { x: 0, y: 0, camX: 0, camY: 0 };
  let activeSplineEdgeId: string | null = null;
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
      manifest,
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
    });
    renderSelectionDetail(selectionDetail, layerCtrl.getSelectedItem(), manifest, layerCtrl, refresh);
    renderLinter();
  };

  /** マップサイズ表示を更新して現在のモードで描き直し、プレビューへ同期する */
  const refresh = () => {
    const p = store.getProject();
    mapSizeXInput.value = String(p.chunksX);
    mapSizeYInput.value = String(p.chunksY);
    if (mode === '2d') render2D();
    else render3DSimple();
    syncPreview();
  };

  btnResizeMap.addEventListener('click', () => {
    layerCtrl.resizeMap(Number(mapSizeXInput.value), Number(mapSizeYInput.value));
    refresh();
  });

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
    tile: document.getElementById('layer-tile')!,
    elevation: document.getElementById('layer-elevation')!,
    object: document.getElementById('layer-object')!,
  };
  const toolbars = {
    tile: document.getElementById('toolbar-tile')!,
    elevation: document.getElementById('toolbar-elevation')!,
  };
  const leftGraphTools = document.getElementById('left-graph-tools')!;
  const leftTileRoles = document.getElementById('left-tile-roles')!;
  const leftObjectTools = document.getElementById('left-object-tools')!;

  /**
   * 編集レイヤーを切り替え、レイヤー専用のツールバー・パネルだけを表示する
   * @param layer 切替先レイヤー
   */
  const switchLayer = (layer: 'graph' | 'tile' | 'elevation' | 'object') => {
    layerCtrl.setActiveLayer(layer);
    for (const k of ['graph', 'tile', 'elevation', 'object'] as const) {
      layerButtons[k].classList.toggle('active', k === layer);
    }
    toolbars.tile.style.display = layer === 'tile' ? 'flex' : 'none';
    toolbars.elevation.style.display = layer === 'elevation' ? 'flex' : 'none';
    leftGraphTools.style.display = layer === 'graph' ? 'block' : 'none';
    leftTileRoles.style.display = layer === 'tile' ? 'block' : 'none';
    leftObjectTools.style.display = layer === 'object' ? 'block' : 'none';
    render2D();
  };
  for (const k of ['graph', 'tile', 'elevation', 'object'] as const) {
    layerButtons[k].addEventListener('click', () => switchLayer(k));
  }

  bindExclusiveButtons('data-obj-kind', (v) => layerCtrl.setObjectKind(v as MapObjectKind));

  const btnSelectMove = document.getElementById('tool-select-move')!;
  const btnDraw = document.getElementById('tool-draw')!;
  const btnStampMode = document.getElementById('btn-stamp-mode')!;
  /**
   * サブツール（選択・描画・スタンプ）を切り替える
   * @param t 切替先サブツール
   */
  const setSubTool = (t: EditorSubTool) => {
    subTool = t;
    btnSelectMove.classList.toggle('active', t === 'select');
    btnDraw.classList.toggle('active', t === 'draw');
    btnStampMode.classList.toggle('active', t === 'stamp');
  };
  btnSelectMove.addEventListener('click', () => setSubTool('select'));
  btnDraw.addEventListener('click', () => setSubTool('draw'));
  btnStampMode.addEventListener('click', () => setSubTool('stamp'));

  bindExclusiveButtons('data-edge-kind', (v) => layerCtrl.setGraphEdgeKind(v as EdgeKind));
  document.getElementById('edge-profile-select')!.addEventListener('change', (e) => {
    layerCtrl.setGraphRoadProfile((e.target as HTMLSelectElement).value as RoadProfileId);
  });
  document.getElementById('edge-elevation-select')!.addEventListener('change', (e) => {
    const modeVal = (e.target as HTMLSelectElement).value as EdgeElevationMode;
    layerCtrl.setGraphElevationMode(modeVal);
    document.getElementById('edge-custom-height-wrap')!.style.display = modeVal === 'custom' ? 'block' : 'none';
  });
  document.getElementById('edge-custom-height')!.addEventListener('change', (e) => {
    layerCtrl.setGraphCustomHeightMeters(Number((e.target as HTMLInputElement).value));
  });

  bindExclusiveButtons('data-tile-mode', (v) => layerCtrl.setTileBrushMode(v as TileBrushMode));
  bindExclusiveButtons('data-tile-role', (v) => layerCtrl.setTileRole(v as TileRole));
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
   * 選択ツールのマウス押下: タイル・標高は範囲選択、それ以外はアイテム選択（空振りなら視点移動）
   * @param e マウスイベント
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  const onSelectToolDown = (e: MouseEvent, wx: number, wy: number) => {
    const active = layerCtrl.getActiveLayer();
    if (active === 'tile' || active === 'elevation') {
      dragMode = 'range_select';
    } else if (layerCtrl.selectAtWorld(wx, wy, 18 / zoom)) {
      layerCtrl.beginDrag();
      dragMode = 'move_selected';
    } else {
      startPan(e);
    }
    render2D();
  };

  /**
   * スタンプツールのマウス押下: 選択中アセットを建物スタンプとして配置する
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  const placeStamp = (wx: number, wy: number) => {
    const assetId = assetSelect.value;
    const stId = `st_${Date.now().toString(36)}`;
    store.applyCommand({
      /**
       * スタンプを追加する
       * @param p 適用前プロジェクト
       * @returns 適用後プロジェクト
       */
      execute: (p) => ({
        ...p,
        manualStamps: [...p.manualStamps, { id: stId, x: Math.round(wx), y: Math.round(wy), z: 0, rotationRad: 0, assetId }],
      }),
      /**
       * 追加したスタンプを取り除く
       * @param p 取り消し前プロジェクト
       * @returns 取り消し後プロジェクト
       */
      undo: (p) => ({ ...p, manualStamps: p.manualStamps.filter((s) => s.id !== stId) }),
    });
    refresh();
  };

  /**
   * グラフ層の描画ツール押下: 制御点ハンドル上ならスプライン編集、それ以外はエッジ作成を開始する
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  const onGraphDrawDown = (wx: number, wy: number) => {
    const p = store.getProject();
    const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
    const handleEdge = p.edges.find((edge) => {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) return false;
      const ctrl = edge.geometryType === 'spline' ? edge.controlPoints[0] : undefined;
      const hx = ctrl ? ctrl[0] : (a.x + b.x) * 0.5;
      const hy = ctrl ? ctrl[1] : (a.y + b.y) * 0.5;
      return Math.hypot(wx - hx, wy - hy) < 14 / zoom;
    });
    if (handleEdge) {
      layerCtrl.beginDrag();
      dragMode = 'spline_ctrl';
      activeSplineEdgeId = handleEdge.id;
      return;
    }
    dragMode = 'edge_create';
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
    } else if (subTool === 'stamp') {
      placeStamp(wx, wy);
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
      layerCtrl.moveSelectedTo(wx, wy);
    } else if (dragMode === 'spline_ctrl' && activeSplineEdgeId) {
      layerCtrl.dragSplineControlPoint(activeSplineEdgeId, wx, wy);
    } else if (dragMode === 'tile_paint') {
      layerCtrl.paintTileCell(Math.floor(wx / PLACEMENT_BLOCK_METERS), Math.floor(wy / PLACEMENT_BLOCK_METERS));
    } else if (dragMode === 'elev_brush') {
      layerCtrl.applyElevationBrush(wx, wy, elevMouseBtn);
    }
  };

  window.addEventListener('mousemove', (e) => {
    if (mode !== '2d') return;
    const [wx, wy] = screenToWorld(e.clientX, e.clientY);
    hoverWx = wx;
    hoverWy = wy;
    dragCurrWorld = { x: wx, y: wy };
    statusCoords.textContent = `x: ${Math.round(wx)}m, y: ${Math.round(wy)}m | chunk: (${Math.floor(wx / CHUNK_METERS)}, ${Math.floor(wy / CHUNK_METERS)})`;
    const isDragging = dragMode !== 'none' && !(dragMode === 'spline_ctrl' && !activeSplineEdgeId);
    const showsBrushCursor =
      subTool === 'draw' && (layerCtrl.getActiveLayer() === 'elevation' || layerCtrl.getActiveLayer() === 'tile');
    if (isDragging) onDragMove(e, wx, wy);
    if (isDragging || showsBrushCursor) render2D();
  });

  /** 範囲選択ドラッグを確定する（短いドラッグは単一選択） */
  const finishRangeSelect = () => {
    const active = layerCtrl.getActiveLayer();
    const dist = Math.hypot(dragCurrWorld.x - dragStartWorld.x, dragCurrWorld.y - dragStartWorld.y);
    if (dist < 6) {
      layerCtrl.selectAtWorld(dragCurrWorld.x, dragCurrWorld.y, 18 / zoom);
    } else if (active === 'tile') {
      layerCtrl.selectTileRange(dragStartWorld.x, dragStartWorld.y, dragCurrWorld.x, dragCurrWorld.y);
    } else if (active === 'elevation') {
      layerCtrl.selectElevationRange(dragStartWorld.x, dragStartWorld.y, dragCurrWorld.x, dragCurrWorld.y);
    }
    render2D();
  };

  /** エッジ作成ドラッグを確定する（8m 以下のドラッグは無視） */
  const finishEdgeCreate = () => {
    if (Math.hypot(dragCurrWorld.x - dragStartWorld.x, dragCurrWorld.y - dragStartWorld.y) <= 8) return;
    layerCtrl.dragCreateEdge(dragStartWorld.x, dragStartWorld.y, dragCurrWorld.x, dragCurrWorld.y);
    refresh();
  };

  /** 矩形塗りドラッグを確定する */
  const finishTileRect = () => {
    layerCtrl.paintTileRect(
      Math.floor(dragStartWorld.x / PLACEMENT_BLOCK_METERS),
      Math.floor(dragStartWorld.y / PLACEMENT_BLOCK_METERS),
      Math.floor(dragCurrWorld.x / PLACEMENT_BLOCK_METERS),
      Math.floor(dragCurrWorld.y / PLACEMENT_BLOCK_METERS),
    );
    refresh();
  };

  const COMMIT_ON_RELEASE: ReadonlySet<EditorDragMode> = new Set(['spline_ctrl', 'elev_brush', 'move_selected', 'tile_paint']);
  window.addEventListener('mouseup', () => {
    if (mode !== '2d') return;
    if (dragMode === 'edge_create') {
      finishEdgeCreate();
    } else if (dragMode === 'tile_rect') {
      finishTileRect();
    } else if (dragMode === 'range_select') {
      finishRangeSelect();
    } else if (COMMIT_ON_RELEASE.has(dragMode)) {
      layerCtrl.commitDrag();
      refresh();
    }
    dragMode = 'none';
    activeSplineEdgeId = null;
  });

  /**
   * Ctrl+ホイールでレイヤーに応じたブラシの大きさを変更する
   * @param dir 拡大 (1) / 縮小 (-1)
   */
  const adjustBrushByWheel = (dir: number) => {
    const active = layerCtrl.getActiveLayer();
    if (active === 'tile') {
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
      }
      render2D();
    },
    { passive: false },
  );

  // 2D / 3D モード切替 (編集レイヤーバーと左右パネルは 2D 編集のみ表示)
  const btn2d = document.getElementById('btn-mode-2d')!;
  const btn3d = document.getElementById('btn-mode-3d')!;
  /**
   * 2D 編集と 3D 簡易プレビューを切り替える
   * @param next 切替先モード
   */
  const setMode = (next: '2d' | '3d') => {
    mode = next;
    const is2d = next === '2d';
    btn2d.classList.toggle('active', is2d);
    btn3d.classList.toggle('active', !is2d);
    layerBar.style.display = is2d ? 'flex' : 'none';
    leftPanel.style.display = is2d ? 'block' : 'none';
    rightPanel.style.display = is2d ? 'block' : 'none';
    canvas2d.style.display = is2d ? 'block' : 'none';
    container3d.style.display = is2d ? 'none' : 'block';
    if (is2d) render2D();
    else render3DSimple();
  };
  btn2d.addEventListener('click', () => setMode('2d'));
  btn3d.addEventListener('click', () => setMode('3d'));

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
    store.applyCommand(loadProjectCommand(loaded, store));
    refresh();
  });
  document.getElementById('btn-export-json')!.addEventListener('click', () => {
    const blob = new Blob([store.exportJson()], { type: 'application/json' });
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
    store.applyCommand(loadProjectCommand(MapEditorStore.importJson(await file.text()), store));
    refresh();
  });
  const presetSelect = document.getElementById('preset-v3-select') as HTMLSelectElement;
  if (typeof fetch === 'function') {
    void fetch('./maps/v3/index.json')
      .then(async (res) => {
        if (!res.ok) return;
        const catalog = (await res.json()) as Array<{ id: string; name: string }>;
        presetSelect.innerHTML =
          '<option value="">v3変換済マップを開く...</option>' +
          catalog.map((m) => `<option value="${m.id}">${m.id} (${m.name})</option>`).join('');
      })
      .catch(() => {});
  }
  presetSelect.addEventListener('change', async () => {
    const mapId = presetSelect.value;
    if (!mapId) return;
    const res = await fetch(`./maps/v3/${mapId}.json`);
    if (!res.ok) {
      statusInfo.textContent = `マップ ${mapId} の読込に失敗しました (HTTP ${res.status})`;
      return;
    }
    const loaded = MapEditorStore.importJson(await res.text());
    store.applyCommand(loadProjectCommand(loaded, store));
    if (loaded.nodes.length > 0) {
      camX = loaded.nodes[0].x;
      camY = loaded.nodes[0].y;
    }
    refresh();
    statusInfo.textContent = `v3変換済マップ (${mapId}) を読み込みました`;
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
    else render3DSimple();
  });
  render2D();
}

bootEditor().catch((err) => {
  const info = document.getElementById('status-info');
  if (info) info.textContent = `エラー: ${String(err)}`;
  console.error(err);
});
