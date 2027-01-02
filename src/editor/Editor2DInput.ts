import { CHUNK_METERS, PLACEMENT_BLOCK_METERS } from '../domain/schema/mapSchema';
import type { EditorDragMode } from './Editor2DRenderer';
import type { EditorLayerController, TileBrushMode } from './EditorLayerController';
import { clampEditorZoom, type EditorViewState } from './EditorViewState';

/** 標高ブラシの極性（left: 山型 / right: すり鉢型） */
export type ElevationPolarity = 'left' | 'right';

/** 大きさを変えられるブラシを持つレイヤー */
export type BrushLayer = 'chunk' | 'tile' | 'elevation';

/** 操作の結果を画面へ伝える先 */
export interface Editor2DInputHooks {
  /** 2D 画面だけを描き直す */
  render: () => void;
  /** 編集結果を画面全体とプレビューへ反映する */
  refresh: () => void;
  /** 表示範囲を URL へ反映する（true なら直ちに） */
  syncUrl: (immediate?: boolean) => void;
  /** カーソルのワールド座標を表示する */
  showCoords: (x: number, y: number) => void;
  /** ブラシの大きさの表示を更新する */
  showBrushSize: (layer: BrushLayer) => void;
  /** 操作できなかった理由を知らせる（空文字なら消す） */
  showNotice: (text: string) => void;
  /** 標高ブラシの現在の極性 */
  elevationPolarity: () => ElevationPolarity;
}

/** クリックで選べる・つながる距離 [画面 px] */
const PICK_PX = 18;
/** 範囲選択を単一選択とみなす移動距離 [m] */
const CLICK_METERS = 6;
/** 線として確定する最短の長さ [m] */
const MIN_EDGE_METERS = 8;

/** 離したときに編集を確定するドラッグ */
const COMMIT_ON_RELEASE: ReadonlySet<EditorDragMode> = new Set(['elev_brush', 'move_selected', 'tile_paint']);

/** マス目を塗るレイヤー（チャンク・区画）の操作。位置はマスの番号で渡す */
interface CellPainter {
  /** マスの一辺 [m] */
  size: number;
  brush: TileBrushMode;
  /** 同じ値の続きを塗る */
  fill: (gx: number, gy: number) => void;
  /** ペンで塗る */
  pen: (gx: number, gy: number) => void;
  /** 2 つのマスを角とする矩形を塗る */
  rect: (gx0: number, gy0: number, gx1: number, gy1: number) => void;
  /** 円を塗る（中心と半径はワールド座標） */
  circle: (wx: number, wy: number, radius: number) => void;
}

/**
 * 標高ブラシの極性を反転する
 * @param polarity 現在の極性
 * @returns 反転した極性
 */
export function flipPolarity(polarity: ElevationPolarity): ElevationPolarity {
  return polarity === 'left' ? 'right' : 'left';
}

/**
 * マス目を塗るレイヤーの操作を取り出す
 * @param ctrl レイヤー操作
 * @returns 塗る操作（チャンク以外のレイヤーでは区画）
 */
function cellPainter(ctrl: EditorLayerController): CellPainter {
  if (ctrl.selection.getActiveLayer() === 'chunk') {
    return {
      size: CHUNK_METERS,
      brush: ctrl.getChunkBrushMode(),
      fill: ctrl.floodFillChunk.bind(ctrl),
      pen: ctrl.paintChunkCell.bind(ctrl),
      rect: ctrl.paintChunkRect.bind(ctrl),
      circle: ctrl.paintChunkCircle.bind(ctrl),
    };
  }
  return {
    size: PLACEMENT_BLOCK_METERS,
    brush: ctrl.getTileBrushMode(),
    fill: ctrl.floodFillTile.bind(ctrl),
    pen: ctrl.paintTileCell.bind(ctrl),
    rect: ctrl.paintTileRect.bind(ctrl),
    circle: ctrl.paintTileCircle.bind(ctrl),
  };
}

/** 2D キャンバスのマウス操作を、選択・配置・塗り・視点移動へ振り分ける */
class Editor2DInput {
  /** 視点移動を始めたときのカーソルと視点 */
  private panStart = { x: 0, y: 0, camX: 0, camY: 0 };
  /** ドラッグ中の標高ブラシの極性 */
  private brushPolarity: ElevationPolarity = 'left';

  /**
   * 操作の対象を保持する
   * @param canvas 2D キャンバス
   * @param state 表示範囲と操作中の状態
   * @param layerCtrl レイヤー操作
   * @param hooks 結果の伝え先
   */
  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly state: EditorViewState,
    private readonly layerCtrl: EditorLayerController,
    private readonly hooks: Editor2DInputHooks,
  ) {}

  /**
   * マウスの押下: 右・中ボタンか Shift なら視点移動、それ以外は選択中のツールの操作を始める
   * @param e マウスイベント
   */
  onDown(e: MouseEvent): void {
    const { state } = this;
    const [wx, wy] = this.toWorld(e);
    state.dragStartWorld = { x: wx, y: wy };
    state.dragCurrWorld = { x: wx, y: wy };
    if (e.button === 1 || e.button === 2 || e.shiftKey) {
      e.preventDefault();
      this.startPan(e);
    } else if (state.subTool === 'select') {
      this.startSelect(e, wx, wy);
    } else if (state.subTool === 'cut') {
      if (this.layerCtrl.selection.cutEdgeAt(wx, wy, this.pickMeters())) state.hoverTarget = null;
      this.hooks.refresh();
    } else {
      this.startDraw(e, wx, wy);
    }
  }

  /**
   * マウスの移動: カーソル位置を更新し、ドラッグ中の操作を進める
   * @param e マウスイベント
   */
  onMove(e: MouseEvent): void {
    const { state } = this;
    if (state.mode !== '2d') return;
    const [wx, wy] = this.toWorld(e);
    state.hoverWx = wx;
    state.hoverWy = wy;
    state.dragCurrWorld = { x: wx, y: wy };
    this.hooks.showCoords(wx, wy);
    const isDragging = state.dragMode !== 'none';
    if (isDragging) this.continueDrag(e, wx, wy);
    const hoverChanged = this.updateHoverTarget(wx, wy);
    if (isDragging || hoverChanged || this.showsBrushCursor()) this.hooks.render();
  }

  /** ボタンを離したとき: ドラッグ中の操作を確定する */
  onUp(): void {
    const { state } = this;
    if (state.mode !== '2d') return;
    if (state.dragMode === 'edge_create') this.finishEdge();
    else if (state.dragMode === 'tile_rect' || state.dragMode === 'tile_circle') this.finishShapePaint();
    else if (state.dragMode === 'range_select') this.finishRangeSelect();
    else if (state.dragMode === 'zone_rect') this.finishZoneRect();
    else if (state.dragMode === 'pan') this.hooks.syncUrl(true);
    else if (COMMIT_ON_RELEASE.has(state.dragMode)) {
      this.layerCtrl.selection.commitDrag();
      state.hoverTarget = null;
      this.hooks.refresh();
    }
    state.dragMode = 'none';
  }

  /**
   * ホイール: 拡大・縮小（Ctrl を押していればブラシの大きさの変更）
   * @param e ホイールイベント
   */
  onWheel(e: WheelEvent): void {
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    if (e.ctrlKey) {
      this.resizeBrush(dir);
    } else {
      this.state.zoom = clampEditorZoom(this.state.zoom * (dir > 0 ? 1.15 : 0.87));
      this.hooks.syncUrl();
    }
    this.hooks.render();
  }

  /**
   * カーソル位置のワールド座標
   * @param e マウスイベント
   * @returns ワールド座標
   */
  private toWorld(e: MouseEvent): [number, number] {
    const { canvas, state } = this;
    const rect = canvas.getBoundingClientRect();
    return [
      (e.clientX - rect.left - canvas.width * 0.5) / state.zoom + state.camX,
      (e.clientY - rect.top - canvas.height * 0.5) / state.zoom + state.camY,
    ];
  }

  /**
   * クリックで選べる・つながる距離
   * @returns 距離 [m]
   */
  private pickMeters(): number {
    return PICK_PX / this.state.zoom;
  }

  /**
   * ブラシの範囲をカーソルに重ねて表示するツールか
   * @returns 表示するなら true
   */
  private showsBrushCursor(): boolean {
    return (
      this.state.subTool === 'draw' &&
      ['elevation', 'tile', 'chunk'].includes(this.layerCtrl.selection.getActiveLayer())
    );
  }

  /**
   * 視点移動のドラッグを始める
   * @param e マウスイベント
   */
  private startPan(e: MouseEvent): void {
    this.state.dragMode = 'pan';
    this.panStart = { x: e.clientX, y: e.clientY, camX: this.state.camX, camY: this.state.camY };
  }

  /**
   * 選択ツールの押下: マス目のレイヤーは範囲選択、それ以外は要素の選択と移動（空振りなら視点移動）
   * @param e マウスイベント
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  private startSelect(e: MouseEvent, wx: number, wy: number): void {
    if (['chunk', 'tile', 'elevation'].includes(this.layerCtrl.selection.getActiveLayer())) {
      this.state.dragMode = 'range_select';
    } else if (this.layerCtrl.selection.beginSelectDrag(wx, wy, this.pickMeters())) {
      // graph は操作点・接続点・線全体、object は配置物をドラッグ移動する
      this.state.dragMode = 'move_selected';
    } else {
      this.startPan(e);
    }
    this.hooks.render();
  }

  /**
   * 描画ツールの押下を、レイヤーごとの操作へ振り分ける
   * @param e マウスイベント
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  private startDraw(e: MouseEvent, wx: number, wy: number): void {
    const active = this.layerCtrl.selection.getActiveLayer();
    if (active === 'graph') {
      this.startEdge(wx, wy);
    } else if (active === 'chunk' || active === 'tile') {
      this.startPaint(wx, wy);
    } else if (active === 'zone') {
      this.state.dragMode = 'zone_rect';
    } else if (active === 'elevation') {
      this.startElevation(e, wx, wy);
    } else if (active === 'tutorial') {
      this.layerCtrl.selection.tutorial.addStep(wx, wy);
      this.hooks.refresh();
    } else {
      this.layerCtrl.placeObject(wx, wy);
      this.hooks.refresh();
    }
  }

  /**
   * 線の配置を始める（既存の線に当たっていれば、その接続位置から）
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  private startEdge(wx: number, wy: number): void {
    const { state } = this;
    state.hoverTarget = this.layerCtrl.selection.findGraphHoverTarget(wx, wy, this.pickMeters());
    const start = state.hoverTarget ?? { x: wx, y: wy };
    state.dragStartWorld = { x: start.x, y: start.y };
    state.dragMode = 'edge_create';
  }

  /**
   * マス目の塗りを始める（塗りつぶしは押しただけで確定する）
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  private startPaint(wx: number, wy: number): void {
    const painter = cellPainter(this.layerCtrl);
    const { brush, size } = painter;
    if (brush === 'fill') {
      painter.fill(Math.floor(wx / size), Math.floor(wy / size));
      this.hooks.refresh();
    } else if (brush === 'pen') {
      this.layerCtrl.selection.beginDrag();
      this.state.dragMode = 'tile_paint';
      painter.pen(Math.floor(wx / size), Math.floor(wy / size));
      this.hooks.render();
    } else {
      this.state.dragMode = brush === 'rect' ? 'tile_rect' : 'tile_circle';
    }
  }

  /**
   * 標高ブラシを当て、ドラッグ塗りを始める（Alt を押していれば極性を反転する）
   * @param e マウスイベント
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  private startElevation(e: MouseEvent, wx: number, wy: number): void {
    const polarity = this.hooks.elevationPolarity();
    this.brushPolarity = e.altKey ? flipPolarity(polarity) : polarity;
    this.layerCtrl.selection.beginDrag();
    this.state.dragMode = 'elev_brush';
    this.layerCtrl.applyElevationBrush(wx, wy, this.brushPolarity);
    this.hooks.refresh();
  }

  /**
   * ドラッグ中の移動を、ドラッグの種類ごとに処理する
   * @param e マウスイベント
   * @param wx ワールド X
   * @param wy ワールド Y
   */
  private continueDrag(e: MouseEvent, wx: number, wy: number): void {
    const { state, panStart } = this;
    if (state.dragMode === 'pan') {
      state.camX = panStart.camX - (e.clientX - panStart.x) / state.zoom;
      state.camY = panStart.camY - (e.clientY - panStart.y) / state.zoom;
    } else if (state.dragMode === 'move_selected') {
      this.layerCtrl.selection.updateSelectDrag(wx, wy);
    } else if (state.dragMode === 'tile_paint') {
      const { pen, size } = cellPainter(this.layerCtrl);
      pen(Math.floor(wx / size), Math.floor(wy / size));
    } else if (state.dragMode === 'elev_brush') {
      this.layerCtrl.applyElevationBrush(wx, wy, this.brushPolarity);
    }
  }

  /**
   * 接続候補（カーソルが当たっている既存のノード・線）を更新する
   * @param wx ワールド X
   * @param wy ワールド Y
   * @returns 接続候補が変わったら true
   */
  private updateHoverTarget(wx: number, wy: number): boolean {
    const { state, layerCtrl } = this;
    const prev = state.hoverTarget;
    if (state.subTool === 'cut') {
      // 切る位置の印をカーソルに合わせて動かすため、線の上では毎回描き直す
      state.hoverTarget =
        state.dragMode === 'none' ? layerCtrl.selection.findCutTarget(wx, wy, this.pickMeters()) : null;
      return state.hoverTarget !== null || prev !== null;
    }
    const isPlacing =
      state.subTool === 'draw' && layerCtrl.selection.getActiveLayer() === 'graph' && state.dragMode !== 'pan';
    if (state.dragMode === 'move_selected') {
      // 未接続の末端を他の末端へ接触させると接続先をホバー色で示す
      state.hoverTarget = layerCtrl.selection.getDragConnectTarget();
    } else {
      state.hoverTarget = isPlacing ? layerCtrl.selection.findGraphHoverTarget(wx, wy, this.pickMeters()) : null;
    }
    return prev?.id !== state.hoverTarget?.id || prev?.kind !== state.hoverTarget?.kind;
  }

  /** 範囲選択を確定する（ほとんど動かしていなければ単一選択） */
  private finishRangeSelect(): void {
    const { layerCtrl } = this;
    const { dragStartWorld: a, dragCurrWorld: b } = this.state;
    const active = layerCtrl.selection.getActiveLayer();
    if (Math.hypot(b.x - a.x, b.y - a.y) < CLICK_METERS) layerCtrl.selection.selectAtWorld(b.x, b.y, this.pickMeters());
    else if (active === 'chunk') layerCtrl.selectChunkRange(a.x, a.y, b.x, b.y);
    else if (active === 'tile') layerCtrl.selectTileRange(a.x, a.y, b.x, b.y);
    else layerCtrl.selectElevationRange(a.x, a.y, b.x, b.y);
    this.hooks.render();
  }

  /** 線の配置を確定する（既存の線に当たっていればその接続位置で終え、短い線は無視する） */
  private finishEdge(): void {
    const { state } = this;
    const start = state.dragStartWorld;
    const end = state.hoverTarget ?? state.dragCurrWorld;
    if (Math.hypot(end.x - start.x, end.y - start.y) <= MIN_EDGE_METERS) return;
    this.layerCtrl.selection.dragCreateEdge(start.x, start.y, end.x, end.y, this.pickMeters());
    this.hooks.refresh();
  }

  /** 区画の矩形を確定する（できなければ理由を知らせる） */
  private finishZoneRect(): void {
    const { dragStartWorld: a, dragCurrWorld: b } = this.state;
    const problem = this.layerCtrl.selection.zones.applyRect(a.x, a.y, b.x, b.y);
    this.hooks.showNotice(problem ?? '');
    this.hooks.refresh();
  }

  /** 矩形・円の塗りを確定する */
  private finishShapePaint(): void {
    const { dragStartWorld: a, dragCurrWorld: b, dragMode } = this.state;
    const { rect, circle, size } = cellPainter(this.layerCtrl);
    if (dragMode === 'tile_rect')
      rect(Math.floor(a.x / size), Math.floor(a.y / size), Math.floor(b.x / size), Math.floor(b.y / size));
    else circle(a.x, a.y, Math.hypot(b.x - a.x, b.y - a.y));
    this.hooks.refresh();
  }

  /**
   * 編集中のレイヤーのブラシの大きさを変える
   * @param dir 拡大 (1) / 縮小 (-1)
   */
  private resizeBrush(dir: number): void {
    const { layerCtrl } = this;
    const active = layerCtrl.selection.getActiveLayer();
    if (active !== 'chunk' && active !== 'tile' && active !== 'elevation') return;
    if (active === 'chunk') layerCtrl.adjustChunkBrushRadius(dir);
    else if (active === 'tile') layerCtrl.adjustTileBrushRadius(dir);
    else layerCtrl.selection.elevationBrush.adjustSize(dir);
    this.hooks.showBrushSize(active);
  }
}

/**
 * 処理名: 2D キャンバスのマウス操作の配線
 *
 * 処理概要:
 * 押下とホイールはキャンバス、移動とボタンを離す操作は画面全体で受け取る
 *
 * 実装理由:
 * キャンバスの外へはみ出したドラッグも、離した時点で確定できるようにするため
 * @param canvas 2D キャンバス
 * @param state 表示範囲と操作中の状態
 * @param layerCtrl レイヤー操作
 * @param hooks 結果の伝え先
 */
export function attachEditor2DInput(
  canvas: HTMLCanvasElement,
  state: EditorViewState,
  layerCtrl: EditorLayerController,
  hooks: Editor2DInputHooks,
): void {
  const input = new Editor2DInput(canvas, state, layerCtrl, hooks);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousedown', (e) => input.onDown(e));
  canvas.addEventListener('wheel', (e) => input.onWheel(e), { passive: false });
  window.addEventListener('mousemove', (e) => input.onMove(e));
  window.addEventListener('mouseup', () => input.onUp());
}
