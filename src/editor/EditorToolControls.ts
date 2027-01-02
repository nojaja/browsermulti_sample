import { type MapObjectKind, TERRAIN_CELL_METERS } from '../domain/schema/mapSchema';
import { type BrushLayer, type ElevationPolarity, flipPolarity } from './Editor2DInput';
import { type EditorSubTool } from './Editor2DRenderer';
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
import type { EditorViewState } from './EditorViewState';
import { CONNECTOR_LABELS, type ConnectorType } from './GraphEditOps';
import { EDITOR_LAYERS, edgePlaceKind } from './layers/LayerTypes';
import type { ZoneTool } from './layers/ZoneEditing';
import { MapEditorStore } from './MapEditorStore';
import { renderTutorialLeftPanel } from './TutorialDetailPanel';
/** 配置中の表示で、描画方式の前に付ける線の種類（配置ボタンの名前と同じなら付けない） */
const PLACE_TARGET_LABELS: Partial<Record<EdgeKind, string>> = {
  expressway: '高速道路・上段・',
  expressway_lower: '高速道路・下段・',
  expressway_ramp: '高速道路の出入口・連絡路・',
  station: '駅・',
};

/** レイヤーと描画ツールの操作対象。 */
interface ToolOptions {
  state: EditorViewState;
  store: MapEditorStore;
  layerCtrl: EditorLayerController;
  leftPanelTutorial: HTMLElement;
  graphNodeOverrideSelect: HTMLSelectElement;
  statusInfo: HTMLElement;
  refresh: () => void;
  render2D: () => void;
}
/**
 * レイヤー・描画方式・ブラシの操作を結び付ける。
 * @param options 編集対象と再描画操作
 * @returns 入力処理と表示切り替えで使う操作
 */
export function bindEditorTools(options: ToolOptions) {
  const { state, store, layerCtrl, refresh, render2D, statusInfo, leftPanelTutorial, graphNodeOverrideSelect } =
    options;
  const leftPanel = document.getElementById('left-panel')!;
  const leftPanelGraph = document.getElementById('left-panel-graph')!;
  const leftPanelObject = document.getElementById('left-panel-object')!;
  const { showBrushSize, updateElevSizeLabel, elevationPolarity } = bindBrushControls(layerCtrl);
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
    layerCtrl.selection.setActiveLayer(layer);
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
    const sel = layerCtrl.selection.getSelectedItem();
    if (sel?.kind === 'node') {
      layerCtrl.selection.updateSelectedNode({ override });
      refresh();
    } else {
      layerCtrl.selection.setDefaultNodeOverride(override);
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
    const active = layerCtrl.selection.getActiveLayer();
    const isGraphDraw = active === 'graph' && state.subTool === 'draw';
    const isChunkDraw = active === 'chunk' && state.subTool === 'draw';
    const isTileDraw = active === 'tile' && state.subTool === 'draw';
    btnSelectMove.classList.toggle('active', state.subTool === 'select');
    btnCut.classList.toggle('active', state.subTool === 'cut');
    btnDraw.classList.toggle('active', state.subTool === 'draw');
    placeButtons.forEach((b) => {
      b.classList.toggle(
        'active',
        isGraphDraw && b.dataset.placeKind === edgePlaceKind(layerCtrl.selection.getGraphEdgeKind()),
      );
    });
    chunkBiomeButtonsEl.querySelectorAll<HTMLButtonElement>('[data-place-biome]').forEach((b) => {
      b.classList.toggle('active', isChunkDraw && b.dataset.placeBiome === layerCtrl.getActiveBiomeId());
    });
    tilePlaceButtons.forEach((b) => {
      b.classList.toggle('active', isTileDraw && b.dataset.placeRole === layerCtrl.getTileRole());
    });
    const isZoneDraw = active === 'zone' && state.subTool === 'draw';
    zoneToolButtons.forEach((b) => {
      b.classList.toggle('active', isZoneDraw && b.dataset.zoneTool === layerCtrl.selection.zones.getTool());
    });
    const target = PLACE_TARGET_LABELS[layerCtrl.selection.getGraphEdgeKind()] ?? '';
    graphPlaceLabel.textContent = isGraphDraw
      ? `${target}描画方式: ${CONNECTOR_LABELS[layerCtrl.selection.getGraphConnectorType()]}`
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
      layerCtrl.selection.setGraphEdgeKind(kind as EdgeKind);
      layerCtrl.selection.setGraphConnectorType(connector as ConnectorType);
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
    layerCtrl.selection.zones.setTool(tool as ZoneTool);
    setSubTool('draw');
  });

  bindExclusiveButtons('data-elev-shape', (v) => {
    layerCtrl.selection.elevationBrush.setShape(v as ElevationBrushShape);
    updateElevSizeLabel();
    render2D();
  });

  return {
    showBrushSize,
    syncLeftPanelForLayer,
    switchLayer,
    setSubTool,
    renderChunkBiomeButtons,
    /** @returns 現在の標高ブラシの極性 */
    elevationPolarity,
  };
}

/**
 * 標高ブラシの設定と各ブラシの表示を管理する。
 * @param layerCtrl 編集レイヤー
 * @returns サイズ表示と極性の取得
 */
function bindBrushControls(layerCtrl: EditorLayerController) {
  const btnElevPolarity = document.getElementById('btn-elev-polarity') as HTMLButtonElement;
  const btnElevFillMode = document.getElementById('btn-elev-fill-mode') as HTMLButtonElement;
  btnElevFillMode.addEventListener('click', () => {
    const next: ElevationBrushFillMode =
      layerCtrl.selection.elevationBrush.getFillMode() === 'gradient' ? 'flat' : 'gradient';
    layerCtrl.selection.elevationBrush.setFillMode(next);
    btnElevFillMode.dataset.fillMode = next;
    btnElevFillMode.textContent = next === 'gradient' ? 'グラデーション' : '一括';
  });
  /** 標高ブラシの大きさ表示（矩形はセル数、楕円は半径）を更新する */
  const updateElevSizeLabel = () => {
    const el = document.getElementById('elev-radius-label')!;
    if (layerCtrl.selection.elevationBrush.getShape() === 'rect') {
      const cells = layerCtrl.selection.elevationBrush.getGridCells();
      el.textContent = `範囲: ${cells}×${cells}セル (${cells * TERRAIN_CELL_METERS}m)`;
    } else {
      el.textContent = `半径: ${layerCtrl.selection.elevationBrush.getRadiusMeters()}m`;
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

  return {
    showBrushSize,
    updateElevSizeLabel,
    /** @returns 現在の標高ブラシの極性 */
    elevationPolarity: () => elevPolarity,
  };
}
