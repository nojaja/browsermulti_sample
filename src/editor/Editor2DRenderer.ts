import { resolveWorldObjects } from '../domain/index';
import { isPavedEdge } from '../domain/rail/railEdge';
import { edgeStationSpans, platformArea } from '../domain/rail/railStations';
import { isBarrierEdge } from '../domain/road/barrierZones';
import { evaluateEdgeCenterline, pointAtDistance, polylineLength } from '../domain/road/centerline';
import { isGuardrailEdge } from '../domain/road/network/WallGuardrails';
import { isOneway } from '../domain/road/roadLanes';
import {
  CHUNK_METERS,
  getPlayableWorldBounds,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  type RoadProfileId,
  TERRAIN_CELL_METERS,
  TERRAIN_CELLS_PER_CHUNK,
} from '../domain/schema/mapSchema';
import { isRiverEdge, riverWidthOf } from '../domain/water/riverNetwork';
import {
  EDGE_KIND_COLORS,
  type EditorLayer,
  type EditorLayerController,
  editorEdgeKind,
  elevationToGrayscaleCss,
  newExpresswayFields,
  type SelectedItemDetail,
  TILE_ROLE_COLORS,
} from './EditorLayerController';
import {
  defaultConnectorControlPoints,
  edgeHandleShape,
  edgeHandles,
  type GraphHoverTarget,
  type HandleShape,
  HOVER_COLOR,
  NEW_EDGE_ROAD_PROFILE,
} from './GraphEditOps';
import { OBJECT_KIND_META } from './objectKindMeta';
import { drawZones } from './ZoneRenderer';

const PROFILE_PX_WIDTH: Record<RoadProfileId, number> = {
  R1_1L: 3.5,
  R1_2L: 6.5,
  R2_4L: 13.0,
  R3_4L_MED: 16.0,
  R4_6L_MED: 22.5,
};

const SELECTED_COLOR = '#facc15';

export type EditorDragMode =
  | 'none'
  | 'pan'
  | 'move_selected'
  | 'range_select'
  | 'edge_create'
  | 'tile_paint'
  | 'tile_rect'
  | 'tile_circle'
  | 'zone_rect'
  | 'elev_brush';

export type EditorSubTool = 'select' | 'draw' | 'cut';

/** 2D 描画 1 フレーム分の入力 */
export interface Editor2DFrame {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  project: MapProject;
  layerCtrl: EditorLayerController;
  camX: number;
  camY: number;
  zoom: number;
  subTool: EditorSubTool;
  dragMode: EditorDragMode;
  dragStartWorld: { x: number; y: number };
  dragCurrWorld: { x: number; y: number };
  hoverWx: number;
  hoverWy: number;
  /** 〇〇配置中にカーソルが当たっている既存のノード・線（接続候補） */
  hoverTarget: GraphHoverTarget | null;
}

/** 描画中に共有する派生値 */
interface DrawContext extends Editor2DFrame {
  activeLayer: EditorLayer;
  sel: SelectedItemDetail | null;
  toScreen: (wx: number, wy: number) => [number, number];
}

/**
 * 処理名: エディタ 2D キャンバス描画
 *
 * 処理概要:
 * 背景・標高セル・タイル区画・チャンクグリッド・グラフ・スタンプ・配置物・ドラッグプレビュー・ブラシカーソルを順に描く
 *
 * 実装理由:
 * 描画処理をエディタの状態管理・イベント配線から分離し、レイヤーごとの描画を個別に読めるようにするため
 * @param frame 描画入力
 */
export function drawEditor2D(frame: Editor2DFrame): void {
  const { ctx } = frame;
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, frame.width, frame.height);
  const dc: DrawContext = {
    ...frame,
    activeLayer: frame.layerCtrl.selection.getActiveLayer(),
    sel: frame.layerCtrl.selection.getSelectedItem(),
    /**
     * ワールド座標をキャンバス座標へ変換する
     * @param wx ワールド X
     * @param wy ワールド Y
     * @returns キャンバス座標
     */
    toScreen: (wx, wy) => [
      (wx - frame.camX) * frame.zoom + frame.width * 0.5,
      (wy - frame.camY) * frame.zoom + frame.height * 0.5,
    ],
  };
  // チャンクレイヤー: チャンク別バイオーム色表示
  if (dc.activeLayer === 'chunk') drawChunkBiomes(dc);
  // 標高レイヤー: 絶対値ベース (0m=黒, MAX_ELEVATION_METERS=白) のグレースケール表示
  if (dc.activeLayer === 'elevation') drawElevationCells(dc);
  // タイルレイヤー・配置物レイヤー: 10m配置ブロックの区画役割を背景表示する
  if (dc.activeLayer === 'tile' || dc.activeLayer === 'object') {
    drawTileRoles(dc);
  }
  // 区画レイヤー: 区画の枠と、目印の建物の外形
  if (dc.activeLayer === 'zone') {
    const id = dc.sel?.kind === 'zone' ? dc.sel.id : undefined;
    drawZones(dc, id, dc.layerCtrl.selection.zones.landmarkOutlines());
  }
  drawChunkGrid(dc);
  drawGraph(dc);
  // 配置オブジェクト (object レイヤー編集時のみ表示し、graph レイヤー等で道路と混同しないようにする)
  if (dc.activeLayer === 'object') drawObjects(dc);
  // チュートリアル要素（tutorial レイヤー編集時に開始地点・目標円・敵 NPC・進行経路を描画）
  if (dc.activeLayer === 'tutorial') drawTutorialOverlay(dc);
  drawDragPreview(dc);
  // ペン / 円錐(楕円)・矩形ブラシのサイズカーソル表示
  if (dc.subTool === 'draw') drawBrushCursor(dc);
  if (dc.subTool === 'cut') drawCutMark(dc);
}

/**
 * 地形セルが選択範囲に含まれるか
 * @param sel 選択アイテム
 * @param rx セル列
 * @param ry セル行
 * @returns 単一選択・範囲選択に含まれる場合は true
 */
function isSelectedElevationCell(sel: SelectedItemDetail | null, rx: number, ry: number): boolean {
  if (sel?.kind === 'elevation_cell') return sel.rx === rx && sel.ry === ry;
  if (sel?.kind === 'elevation_range') return rx >= sel.minRx && rx <= sel.maxRx && ry >= sel.minRy && ry <= sel.maxRy;
  return false;
}

/**
 * タイルブロックが選択範囲に含まれるか
 * @param sel 選択アイテム
 * @param bx ブロック列
 * @param by ブロック行
 * @returns 単一選択・範囲選択に含まれる場合は true
 */
function isSelectedTileBlock(sel: SelectedItemDetail | null, bx: number, by: number): boolean {
  if (sel?.kind === 'tile_cell') return sel.bx === bx && sel.by === by;
  if (sel?.kind === 'tile_range') return bx >= sel.minBx && bx <= sel.maxBx && by >= sel.minBy && by <= sel.maxBy;
  return false;
}

/**
 * チャンクセルが選択範囲に含まれるか
 * @param sel 選択アイテム
 * @param cx チャンク列
 * @param cy チャンク行
 * @returns 単一選択・範囲選択に含まれる場合は true
 */
function isSelectedChunkCell(sel: SelectedItemDetail | null, cx: number, cy: number): boolean {
  if (sel?.kind === 'chunk_cell') return sel.cx === cx && sel.cy === cy;
  if (sel?.kind === 'chunk_range') return cx >= sel.minCx && cx <= sel.maxCx && cy >= sel.minCy && cy <= sel.maxCy;
  return false;
}

/**
 * 処理名: チャンク別バイオーム描画
 * @param dc 描画コンテキスト
 */
function drawChunkBiomes(dc: DrawContext): void {
  const { ctx, project: p, layerCtrl, zoom } = dc;
  const { chunksX, chunksY, biomes } = p.spec;
  const biomeMap = new Map(biomes.map((b) => [b.id, b]));
  const chunkPx = CHUNK_METERS * zoom;
  for (let cy = 0; cy < chunksY; cy++) {
    for (let cx = 0; cx < chunksX; cx++) {
      const bId = layerCtrl.getChunkBiomeAt(cx, cy);
      const bDef = biomeMap.get(bId);
      const [sx, sy] = dc.toScreen(cx * CHUNK_METERS, cy * CHUNK_METERS);
      ctx.fillStyle = bDef?.color ?? '#64748b';
      ctx.globalAlpha = 0.45;
      ctx.fillRect(sx, sy, chunkPx, chunkPx);
      ctx.globalAlpha = 1.0;
      ctx.fillStyle = '#f8fafc';
      ctx.font = '11px sans-serif';
      ctx.fillText(bDef?.name ?? bId, sx + 6, sy + 16);
      if (isSelectedChunkCell(dc.sel, cx, cy)) {
        ctx.strokeStyle = SELECTED_COLOR;
        ctx.lineWidth = 3;
        ctx.strokeRect(sx, sy, chunkPx, chunkPx);
      }
    }
  }
}

/** 描く範囲のマスの番号（両端を含む） */
interface CellWindow {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * 処理名: 画面に入るマスの範囲
 *
 * 処理概要:
 * 画面の四隅を含むマスの範囲を求める。枠線の太さが画面にかかるマスも残すため、外側へ 1 マス広げる
 *
 * 実装理由:
 * 大きなマップを拡大して編集するとき、見えないマスの描画を省くため
 * @param dc 描画コンテキスト
 * @param size マスの一辺 [m]
 * @param cols マスの列数
 * @param rows マスの行数
 * @returns マスの範囲（画面に入るマスが無ければ空の範囲）
 */
function visibleCells(dc: DrawContext, size: number, cols: number, rows: number): CellWindow {
  const halfW = (dc.width * 0.5) / dc.zoom;
  const halfH = (dc.height * 0.5) / dc.zoom;
  return {
    x0: Math.max(0, Math.floor((dc.camX - halfW) / size) - 1),
    x1: Math.min(cols - 1, Math.floor((dc.camX + halfW) / size) + 1),
    y0: Math.max(0, Math.floor((dc.camY - halfH) / size) - 1),
    y1: Math.min(rows - 1, Math.floor((dc.camY + halfH) / size) + 1),
  };
}

/**
 * 処理名: 標高セル描画
 * @param dc 描画コンテキスト
 */
function drawElevationCells(dc: DrawContext): void {
  const { ctx, project: p, zoom } = dc;
  const cols = p.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
  const rows = p.spec.chunksY * TERRAIN_CELLS_PER_CHUNK;
  const cellPx = TERRAIN_CELL_METERS * zoom;
  const view = visibleCells(dc, TERRAIN_CELL_METERS, cols, rows);
  for (let ry = view.y0; ry <= view.y1; ry++) {
    for (let rx = view.x0; rx <= view.x1; rx++) {
      const cell = p.terrainCells[ry * cols + rx];
      const [sx, sy] = dc.toScreen(rx * TERRAIN_CELL_METERS, ry * TERRAIN_CELL_METERS);
      ctx.fillStyle = elevationToGrayscaleCss(cell?.z ?? 0);
      ctx.fillRect(sx, sy, cellPx + 0.5, cellPx + 0.5);
      const isSelectedCell = isSelectedElevationCell(dc.sel, rx, ry);
      ctx.strokeStyle = isSelectedCell ? SELECTED_COLOR : 'rgba(100, 116, 139, 0.25)';
      ctx.lineWidth = isSelectedCell ? 2.5 : 0.5;
      ctx.strokeRect(sx, sy, cellPx, cellPx);
    }
  }
}

/**
 * 処理名: タイル区画ロール描画（道路・線路・川と重なる区画も、設定された役割の色で塗る）
 * @param dc 描画コンテキスト
 */
function drawTileRoles(dc: DrawContext): void {
  const { ctx, layerCtrl, zoom } = dc;
  const blockPx = PLACEMENT_BLOCK_METERS * zoom;
  const cols = layerCtrl.getTileCols();
  const rows = layerCtrl.getTileRows();
  const view = visibleCells(dc, PLACEMENT_BLOCK_METERS, cols, rows);
  for (let by = view.y0; by <= view.y1; by++) {
    for (let bx = view.x0; bx <= view.x1; bx++) {
      const [sx, sy] = dc.toScreen(bx * PLACEMENT_BLOCK_METERS, by * PLACEMENT_BLOCK_METERS);
      ctx.fillStyle = TILE_ROLE_COLORS[layerCtrl.getTileRoleAt(bx, by)];
      ctx.globalAlpha = 0.55;
      ctx.fillRect(sx, sy, blockPx, blockPx);
      if (isSelectedTileBlock(dc.sel, bx, by)) {
        ctx.globalAlpha = 1.0;
        ctx.strokeStyle = SELECTED_COLOR;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(sx, sy, blockPx, blockPx);
      }
    }
  }
  ctx.globalAlpha = 1.0;
}

/**
 * 処理名: チャンクグリッド描画
 * @param dc 描画コンテキスト
 */
function drawChunkGrid(dc: DrawContext): void {
  const { ctx, project: p } = dc;
  const { chunksX, chunksY } = p.spec;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.lineWidth = 1;
  for (let cx = 0; cx <= chunksX; cx++) {
    const [sx, sy0] = dc.toScreen(cx * CHUNK_METERS, 0);
    const [, sy1] = dc.toScreen(cx * CHUNK_METERS, chunksY * CHUNK_METERS);
    ctx.beginPath();
    ctx.moveTo(sx, sy0);
    ctx.lineTo(sx, sy1);
    ctx.stroke();
  }
  for (let cy = 0; cy <= chunksY; cy++) {
    const [sx0, sy] = dc.toScreen(0, cy * CHUNK_METERS);
    const [sx1] = dc.toScreen(chunksX * CHUNK_METERS, cy * CHUNK_METERS);
    ctx.beginPath();
    ctx.moveTo(sx0, sy);
    ctx.lineTo(sx1, sy);
    ctx.stroke();
  }
  drawPlayableBorderOverlay(dc);
}

/**
 * 処理名: 外周1チャンク（進入禁止エリア）のオーバーレイ描画
 * @param dc 描画コンテキスト
 */
function drawPlayableBorderOverlay(dc: DrawContext): void {
  const { ctx, project: p } = dc;
  const bounds = getPlayableWorldBounds(p.spec.chunksX, p.spec.chunksY, Boolean(p.spec.hasBorderPadding));
  if (!bounds.hasBorder) return;
  const [x0, y0] = dc.toScreen(0, 0);
  const [x1, y1] = dc.toScreen(p.spec.chunksX * CHUNK_METERS, p.spec.chunksY * CHUNK_METERS);
  const [px0, py0] = dc.toScreen(bounds.minX, bounds.minY);
  const [px1, py1] = dc.toScreen(bounds.maxX, bounds.maxY);

  ctx.fillStyle = 'rgba(239, 68, 68, 0.08)';
  ctx.fillRect(x0, y0, x1 - x0, py0 - y0);
  ctx.fillRect(x0, py1, x1 - x0, y1 - py1);
  ctx.fillRect(x0, py0, px0 - x0, py1 - py0);
  ctx.fillRect(px1, py0, x1 - px1, py1 - py0);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(px0, py0, px1 - px0, py1 - py0);
}

/**
 * 処理名: グラフ描画
 *
 * 処理概要:
 * エッジを種別色・車線幅で描き、graph レイヤーでは制御点ハンドルとノードも描く（他レイヤーでは半透明）
 *
 * 実装理由:
 * どのレイヤーを編集中でも道路網の位置関係を確認できるようにするため
 * @param dc 描画コンテキスト
 */
function drawGraph(dc: DrawContext): void {
  const { ctx, project: p } = dc;
  const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
  ctx.globalAlpha = dc.activeLayer === 'graph' ? 1.0 : 0.4;
  for (const edge of p.edges) {
    const a = nodeMap.get(edge.from);
    const b = nodeMap.get(edge.to);
    if (a && b) drawEdge(dc, edge, a, b);
  }
  if (dc.activeLayer === 'graph') drawNodes(dc);
  ctx.globalAlpha = 1.0;
}

/**
 * 処理名: ノード表示色決定
 * @param node ノード
 * @param isHovered ホバー中か
 * @param isSelected 選択中か
 * @returns CSS カラー文字列
 */
function resolveNodeColor(node: MapProject['nodes'][number], isHovered: boolean, isSelected: boolean): string {
  if (isSelected) return SELECTED_COLOR;
  if (isHovered) return HOVER_COLOR;
  if (node.override === 'scramble') return '#ec4899';
  if (node.override === 'no_crosswalk') return '#64748b';
  if (node.override === 'none') return '#94a3b8';
  return '#f8fafc';
}

/**
 * 処理名: グラフノード描画
 * @param dc 描画コンテキスト
 */
function drawNodes(dc: DrawContext): void {
  const { ctx } = dc;
  // 選択中の線の末端も選択色で表示する
  const selectedEnds = dc.sel?.kind === 'edge' ? new Set([dc.sel.from, dc.sel.to]) : new Set<string>();
  for (const node of dc.project.nodes) {
    const [sx, sy] = dc.toScreen(node.x, node.y);
    const isHovered = dc.hoverTarget?.kind === 'node' && dc.hoverTarget.id === node.id;
    const isSelected = (dc.sel?.kind === 'node' && dc.sel.id === node.id) || selectedEnds.has(node.id);
    const r = node.override === 'none' ? Math.max(3, 4 * dc.zoom) : Math.max(4, 6 * dc.zoom);
    ctx.fillStyle = resolveNodeColor(node, isHovered, isSelected);
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    if (node.override === 'scramble') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.6, sy - r * 0.6);
      ctx.lineTo(sx + r * 0.6, sy + r * 0.6);
      ctx.moveTo(sx + r * 0.6, sy - r * 0.6);
      ctx.lineTo(sx - r * 0.6, sy + r * 0.6);
      ctx.stroke();
    }
  }
}

/**
 * 処理名: エッジ操作点群の描画
 * @param dc 描画コンテキスト
 * @param edge エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @param isSelectedEdge 選択中フラグ
 */
function drawEdgeHandles(
  dc: DrawContext,
  edge: MapProject['edges'][number],
  a: MapProject['nodes'][number],
  b: MapProject['nodes'][number],
  isSelectedEdge: boolean,
): void {
  const { ctx } = dc;
  const shape = edgeHandleShape(edge);
  for (const handle of edgeHandles(edge, a, b)) {
    const [hsx, hsy] = dc.toScreen(handle.x, handle.y);
    ctx.save();
    ctx.globalAlpha = handle.isVirtual ? 0.45 : 1.0;
    ctx.fillStyle = isSelectedEdge && !handle.isVirtual ? SELECTED_COLOR : '#ffffff';
    fillHandle(ctx, shape, hsx, hsy);
    ctx.restore();
  }
}

/**
 * 処理名: エッジ 1 本の描画
 * @param dc 描画コンテキスト
 * @param edge エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 */
function drawEdge(
  dc: DrawContext,
  edge: MapProject['edges'][number],
  a: MapProject['nodes'][number],
  b: MapProject['nodes'][number],
): void {
  const { ctx } = dc;
  const isSelectedEdge = dc.sel?.kind === 'edge' && dc.sel.id === edge.id;
  const isHovered = dc.hoverTarget?.kind === 'edge' && dc.hoverTarget.id === edge.id;
  const baseColor = isHovered ? HOVER_COLOR : EDGE_KIND_COLORS[editorEdgeKind(edge)];
  ctx.strokeStyle = isSelectedEdge ? SELECTED_COLOR : baseColor;
  ctx.lineWidth = Math.max(2, edgeWidthMeters(edge) * dc.zoom) + (isSelectedEdge || isHovered ? 4 : 0);
  strokeConnector(dc, edge.geometryType, a, b, edge.controlPoints);
  drawStationName(dc, edge, a, b);
  if (isOneway(edge) && isPavedEdge(edge)) drawOnewayArrow(dc, edge, a, b);
  if (dc.activeLayer === 'graph') drawEdgeHandles(dc, edge, a, b, isSelectedEdge);
}

/**
 * 処理名: ハサミで切る位置の印（×）の描画
 * @param dc 描画コンテキスト
 */
function drawCutMark(dc: DrawContext): void {
  if (!dc.hoverTarget) return;
  const { ctx } = dc;
  const [x, y] = dc.toScreen(dc.hoverTarget.x, dc.hoverTarget.y);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const side of [1, -1]) {
    ctx.moveTo(x - 8, y - 8 * side);
    ctx.lineTo(x + 8, y + 8 * side);
  }
  ctx.stroke();
}

/**
 * 処理名: 線の幅
 * @param edge エッジ
 * @returns 幅 [m]（川は川幅、駅はホームまでの幅、立入禁止の柵は細い線）
 */
function edgeWidthMeters(edge: MapProject['edges'][number]): number {
  if (isBarrierEdge(edge) || isGuardrailEdge(edge)) return 1;
  if (isRiverEdge(edge)) return riverWidthOf(edge);
  const [station] = edgeStationSpans(edge, []);
  return station ? platformArea(station).halfWidth * 2 : PROFILE_PX_WIDTH[edge.roadProfile];
}

/**
 * 処理名: 駅名の描画
 * @param dc 描画コンテキスト
 * @param edge エッジ（駅の線でなければ描かない）
 * @param a 始点ノード
 * @param b 終点ノード
 */
function drawStationName(
  dc: DrawContext,
  edge: MapProject['edges'][number],
  a: MapProject['nodes'][number],
  b: MapProject['nodes'][number],
): void {
  const { ctx } = dc;
  for (const { name, pts } of edgeStationSpans(edge, evaluateEdgeCenterline(edge, a, b))) {
    const [x, y] = dc.toScreen(...pointAtDistance(pts, polylineLength(pts) / 2).point);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`${name}駅`, x + 8, y - 8);
  }
}

/**
 * 処理名: 1車線一方通行エッジの進行方向矢印線描画（オートシェイプ矢印線方式）
 * @param dc 描画コンテキスト
 * @param edge エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 */
function drawOnewayArrow(
  dc: DrawContext,
  edge: MapProject['edges'][number],
  a: MapProject['nodes'][number],
  b: MapProject['nodes'][number],
): void {
  const { ctx } = dc;
  const ctrl = edge.geometryType === 'spline' && edge.controlPoints.length > 0 ? edge.controlPoints[0] : null;
  const mx = ctrl ? 0.25 * a.x + 0.5 * ctrl[0] + 0.25 * b.x : (a.x + b.x) * 0.5;
  const my = ctrl ? 0.25 * a.y + 0.5 * ctrl[1] + 0.25 * b.y : (a.y + b.y) * 0.5;
  const [sx, sy] = dc.toScreen(mx, my);
  const [ax, ay] = dc.toScreen(a.x, a.y);
  const [bx, by] = dc.toScreen(b.x, b.y);
  const edgePxLen = Math.hypot(bx - ax, by - ay);
  const sign = edge.onewayDirection === 'backward' ? -1 : 1;
  const ang = Math.atan2((b.y - a.y) * sign, (b.x - a.x) * sign);
  const halfLen = Math.max(9, Math.min(24, edgePxLen * 0.24));
  const headSize = Math.max(5, Math.min(9, halfLen * 0.45));
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ang);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, Math.min(2.5, 1.2 * dc.zoom));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  // シャフト線分
  ctx.moveTo(-halfLen, 0);
  ctx.lineTo(halfLen, 0);
  // 先端矢じり（左右ウイング）
  ctx.moveTo(halfLen - headSize, -headSize * 0.65);
  ctx.lineTo(halfLen, 0);
  ctx.lineTo(halfLen - headSize, headSize * 0.65);
  ctx.stroke();
  ctx.restore();
}

/**
 * 処理名: 操作点の描画（丸: 直線 / ひし形: 曲線）
 * @param ctx 描画先
 * @param shape 操作点の形
 * @param x 画面 X
 * @param y 画面 Y
 */
function fillHandle(ctx: CanvasRenderingContext2D, shape: HandleShape, x: number, y: number): void {
  const r = 5;
  ctx.beginPath();
  if (shape === 'diamond') {
    ctx.moveTo(x, y - r - 1);
    ctx.lineTo(x + r + 1, y);
    ctx.lineTo(x, y + r + 1);
    ctx.lineTo(x - r - 1, y);
    ctx.closePath();
  } else {
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1;
  ctx.stroke();
}

/**
 * 処理名: スプライン曲線のパス描画
 * @param dc 描画コンテキスト
 * @param bx 終点画面 X
 * @param by 終点画面 Y
 * @param controlPoints 制御点列
 */
function strokeSpline(dc: DrawContext, bx: number, by: number, controlPoints: Array<[number, number]>): void {
  const { ctx } = dc;
  for (let i = 0; i < controlPoints.length; i++) {
    const [cx, cy] = dc.toScreen(controlPoints[i][0], controlPoints[i][1]);
    if (i === controlPoints.length - 1) {
      ctx.quadraticCurveTo(cx, cy, bx, by);
    } else {
      const [nx, ny] = dc.toScreen(controlPoints[i + 1][0], controlPoints[i + 1][1]);
      ctx.quadraticCurveTo(cx, cy, (cx + nx) * 0.5, (cy + ny) * 0.5);
    }
  }
}

/**
 * 処理名: コネクタ形状の線描画
 *
 * 処理概要:
 * 曲線は 2 次ベジェ（複数点は区分的 2 次ベジェ）、直線は制御点を順に結び、制御点の無い線は直線で描く
 *
 * 実装理由:
 * 既存エッジと配置中プレビューで同じ形状を描くため
 * @param dc 描画コンテキスト
 * @param type 描画方式
 * @param a 始点
 * @param a.x 始点 X
 * @param a.y 始点 Y
 * @param b 終点
 * @param b.x 終点 X
 * @param b.y 終点 Y
 * @param controlPoints 制御点
 */
function strokeConnector(
  dc: DrawContext,
  type: MapProject['edges'][number]['geometryType'],
  a: { x: number; y: number },
  b: { x: number; y: number },
  controlPoints: Array<[number, number]>,
): void {
  const { ctx } = dc;
  const [ax, ay] = dc.toScreen(a.x, a.y);
  const [bx, by] = dc.toScreen(b.x, b.y);
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  if (type === 'spline' && controlPoints.length > 0) {
    strokeSpline(dc, bx, by, controlPoints);
  } else {
    for (const [px, py] of controlPoints) {
      const [sx, sy] = dc.toScreen(px, py);
      ctx.lineTo(sx, sy);
    }
    ctx.lineTo(bx, by);
  }
  ctx.stroke();
}

/**
 * 処理名: オブジェクトの向き矢印描画
 * @param ctx 描画コンテキスト
 * @param sx 中心 X
 * @param sy 中心 Y
 * @param radius 矢印長
 * @param rad 向き（ラジアン）
 */
function drawFacingArrow(ctx: CanvasRenderingContext2D, sx: number, sy: number, radius: number, rad: number): void {
  const tipX = sx + Math.cos(rad) * radius;
  const tipY = sy + Math.sin(rad) * radius;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  const headLen = Math.max(4, radius * 0.35);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - Math.cos(rad - 0.5) * headLen, tipY - Math.sin(rad - 0.5) * headLen);
  ctx.lineTo(tipX - Math.cos(rad + 0.5) * headLen, tipY - Math.sin(rad + 0.5) * headLen);
  ctx.closePath();
  ctx.fill();
}

/**
 * 処理名: 配置オブジェクト描画
 * @param dc 描画コンテキスト
 */
function drawObjects(dc: DrawContext): void {
  const { ctx, zoom } = dc;
  for (const obj of resolveWorldObjects(dc.project)) {
    const [sx, sy] = dc.toScreen(obj.x, obj.y);
    const isSelected = dc.sel?.kind === 'object' && dc.sel.id === obj.id;
    const r = Math.max(6, 5 * zoom);
    ctx.fillStyle = OBJECT_KIND_META[obj.kind].color;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isSelected ? SELECTED_COLOR : '#0f172a';
    ctx.lineWidth = isSelected ? 2.5 : 1;
    ctx.stroke();
    drawFacingArrow(ctx, sx, sy, r + 6, obj.rotationRad ?? 0);
  }
}

/**
 * 処理名: 描いている区画の範囲（タイルにそろえた枠）
 * @param dc 描画コンテキスト
 */
function drawZoneRect(dc: DrawContext): void {
  const { ctx, dragStartWorld: a, dragCurrWorld: b, zoom } = dc;
  const { zones } = dc.layerCtrl.selection;
  const { x0, y0, x1, y1 } = zones.tileRect(a.x, a.y, b.x, b.y);
  const size = PLACEMENT_BLOCK_METERS;
  ctx.strokeStyle = zones.getTool() === 'remove' ? '#ef4444' : '#f8fafc';
  ctx.lineWidth = 2;
  ctx.strokeRect(...dc.toScreen(x0 * size, y0 * size), (x1 - x0 + 1) * size * zoom, (y1 - y0 + 1) * size * zoom);
}

/**
 * 処理名: ドラッグ中プレビュー描画
 *
 * 処理概要:
 * エッジ作成中は破線の仮エッジ、矩形塗り・範囲選択中は矩形枠を描く
 *
 * 実装理由:
 * ドラッグ操作の結果を確定前に確認できるようにするため
 * @param dc 描画コンテキスト
 */
function drawDragPreview(dc: DrawContext): void {
  const { ctx, dragMode, layerCtrl } = dc;
  const [ax, ay] = dc.toScreen(dc.dragStartWorld.x, dc.dragStartWorld.y);
  const [bx, by] = dc.toScreen(dc.dragCurrWorld.x, dc.dragCurrWorld.y);
  if (dragMode === 'edge_create') {
    // 離した位置が既存線に当たっていれば接続位置まで描く
    const end = dc.hoverTarget ?? dc.dragCurrWorld;
    const type = layerCtrl.selection.getGraphConnectorType();
    const kind = layerCtrl.selection.getGraphEdgeKind();
    const { roadProfile = NEW_EDGE_ROAD_PROFILE } = newExpresswayFields(kind);
    ctx.strokeStyle = EDGE_KIND_COLORS[kind];
    ctx.lineWidth = Math.max(2, PROFILE_PX_WIDTH[roadProfile] * dc.zoom);
    ctx.setLineDash([6, 4]);
    strokeConnector(dc, type, dc.dragStartWorld, end, defaultConnectorControlPoints(type, dc.dragStartWorld, end));
    ctx.setLineDash([]);
  } else if (dragMode === 'tile_circle') {
    ctx.strokeStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(ax, ay, Math.hypot(bx - ax, by - ay), 0, Math.PI * 2);
    ctx.stroke();
  } else if (dragMode === 'zone_rect') {
    drawZoneRect(dc);
  } else if (dragMode === 'tile_rect' || dragMode === 'range_select') {
    const isRange = dragMode === 'range_select';
    ctx.strokeStyle = isRange ? SELECTED_COLOR : '#f8fafc';
    ctx.setLineDash(isRange ? [4, 3] : []);
    ctx.strokeRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
    ctx.setLineDash([]);
  }
}

/**
 * 処理名: 標高ブラシの範囲描画（楕円ブラシは円、それ以外はセル範囲の矩形）
 * @param dc 描画コンテキスト
 */
function drawElevationBrush(dc: DrawContext): void {
  const { ctx, layerCtrl, zoom } = dc;
  ctx.strokeStyle = SELECTED_COLOR;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (layerCtrl.selection.elevationBrush.getShape() === 'ellipse') {
    const [hx, hy] = dc.toScreen(dc.hoverWx, dc.hoverWy);
    ctx.arc(hx, hy, layerCtrl.selection.elevationBrush.getRadiusMeters() * zoom, 0, Math.PI * 2);
  } else {
    const bounds = layerCtrl.selection.elevationBrush.getRectGridBounds(dc.hoverWx, dc.hoverWy);
    const [rx0, ry0] = dc.toScreen(bounds.minRx * TERRAIN_CELL_METERS, bounds.minRy * TERRAIN_CELL_METERS);
    const wPx = (bounds.maxRx - bounds.minRx + 1) * TERRAIN_CELL_METERS * zoom;
    const hPx = (bounds.maxRy - bounds.minRy + 1) * TERRAIN_CELL_METERS * zoom;
    ctx.rect(rx0, ry0, wPx, hPx);
  }
  ctx.stroke();
}

/**
 * 処理名: ペンの範囲描画
 * @param dc 描画コンテキスト
 * @param radiusMeters ペンの半径 [m]
 * @param minPx 画面上の半径の下限 [px]
 */
function drawPenCircle(dc: DrawContext, radiusMeters: number, minPx: number): void {
  const { ctx } = dc;
  const [hx, hy] = dc.toScreen(dc.hoverWx, dc.hoverWy);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(hx, hy, Math.max(minPx, radiusMeters * dc.zoom), 0, Math.PI * 2);
  ctx.stroke();
}

/**
 * 処理名: ブラシカーソル描画
 *
 * 処理概要:
 * 標高層では楕円（半径）または矩形（セル範囲）、チャンク層・タイル層のペンでは円でブラシ範囲を描く
 *
 * 実装理由:
 * 描画ツールの影響範囲をクリック前に確認できるようにするため
 * @param dc 描画コンテキスト
 */
function drawBrushCursor(dc: DrawContext): void {
  const { activeLayer, layerCtrl } = dc;
  if (activeLayer === 'elevation') {
    drawElevationBrush(dc);
  } else if (activeLayer === 'chunk' && layerCtrl.getChunkBrushMode() === 'pen') {
    drawPenCircle(dc, (layerCtrl.getChunkBrushRadius() - 0.5) * CHUNK_METERS, 8);
  } else if (activeLayer === 'tile' && layerCtrl.getTileBrushMode() === 'pen') {
    drawPenCircle(dc, (layerCtrl.getTileBrushRadius() - 0.5) * PLACEMENT_BLOCK_METERS, 4);
  }
}

/**
 * チュートリアル開始地点・ステップ目標円・敵 NPC・進行経路を 2D キャンバスへ描画する
 * @param dc 描画コンテキスト
 */
function drawTutorialOverlay(dc: DrawContext): void {
  const tut = dc.project.tutorial;
  if (!tut) return;
  const { ctx, sel } = dc;

  // 進行経路の破線
  const routePoints: Array<[number, number]> = [[tut.startX, tut.startY]];
  for (const step of tut.steps) {
    if (step.targetZone) routePoints.push([step.targetZone.x, step.targetZone.y]);
  }
  if (routePoints.length >= 2) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    routePoints.forEach(([wx, wy], i) => {
      const [sx, sy] = dc.toScreen(wx, wy);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
    ctx.restore();
  }

  // 開始地点マーカー (S)
  const [stx, sty] = dc.toScreen(tut.startX, tut.startY);
  const startSelected = sel?.kind === 'tutorial_start';
  ctx.beginPath();
  ctx.arc(stx, sty, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#22c55e';
  ctx.fill();
  ctx.lineWidth = startSelected ? 3 : 2;
  ctx.strokeStyle = startSelected ? SELECTED_COLOR : '#0f172a';
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S', stx, sty);

  // 各ステップの目標地点・敵 NPC
  tut.steps.forEach((step, idx) => {
    const isSel = sel?.kind === 'tutorial_step' && sel.index === idx;
    drawTutorialStepMarker(dc, step, idx, isSel);
  });
}

/**
 * チュートリアル 1 ステップ分の目標円と敵 NPC マーカーを描画する
 * @param dc 描画コンテキスト
 * @param step ステップ定義
 * @param idx 0 始まりインデックス
 * @param isSel 選択中か否か
 */
function drawTutorialStepMarker(
  dc: DrawContext,
  step: NonNullable<MapProject['tutorial']>['steps'][number],
  idx: number,
  isSel: boolean,
): void {
  const { ctx } = dc;
  if (step.targetZone) {
    const [tx, ty] = dc.toScreen(step.targetZone.x, step.targetZone.y);
    const rPx = Math.max(10, (step.targetZone.radius ?? 6) * dc.zoom);
    ctx.beginPath();
    ctx.arc(tx, ty, rPx, 0, Math.PI * 2);
    ctx.fillStyle = isSel ? 'rgba(250, 204, 21, 0.25)' : 'rgba(56, 189, 248, 0.2)';
    ctx.fill();
    ctx.lineWidth = isSel ? 3 : 2;
    ctx.strokeStyle = isSel ? SELECTED_COLOR : '#38bdf8';
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(idx + 1), tx, ty);
  }
  if (step.enemyNpc) {
    const [ex, ey] = dc.toScreen(step.enemyNpc.x, step.enemyNpc.y);
    ctx.beginPath();
    ctx.arc(ex, ey, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.strokeStyle = isSel ? SELECTED_COLOR : '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillText('敵', ex, ey);
  }
}
