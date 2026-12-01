import { isWorldPointBlockedByGraph, placeChunkBlocks, resolveWorldObjects } from '../domain/index';
import {
  type AssetManifest,
  type BlueprintSlot,
  CHUNK_METERS,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  type RoadProfileId,
  TERRAIN_CELL_METERS,
  TERRAIN_CELLS_PER_CHUNK,
} from '../domain/schema/mapSchema';
import {
  EDGE_KIND_COLORS,
  type EditorLayer,
  type EditorLayerController,
  elevationToGrayscaleCss,
  fromSchemaEdgeKind,
  type SelectedItemDetail,
  TILE_ROLE_COLORS,
} from './EditorLayerController';
import {
  defaultConnectorControlPoints,
  edgeHandlePosition,
  edgeHandleShape,
  type GraphHoverTarget,
  type HandleShape,
  HOVER_COLOR,
  NEW_EDGE_ROAD_PROFILE,
} from './GraphEditOps';
import { OBJECT_KIND_META } from './objectKindMeta';

const PROFILE_PX_WIDTH: Record<RoadProfileId, number> = {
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
  | 'elev_brush';

export type EditorSubTool = 'select' | 'draw' | 'stamp';

/** 2D 描画 1 フレーム分の入力 */
export interface Editor2DFrame {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  project: MapProject;
  manifest: AssetManifest;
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
    activeLayer: frame.layerCtrl.getActiveLayer(),
    sel: frame.layerCtrl.getSelectedItem(),
    /**
     * ワールド座標をキャンバス座標へ変換する
     * @param wx ワールド X
     * @param wy ワールド Y
     * @returns キャンバス座標
     */
    toScreen: (wx, wy) => [(wx - frame.camX) * frame.zoom + frame.width * 0.5, (wy - frame.camY) * frame.zoom + frame.height * 0.5],
  };
  // 標高レイヤー: 絶対値ベース (0m=黒, MAX_ELEVATION_METERS=白) のグレースケール表示
  if (dc.activeLayer === 'elevation') drawElevationCells(dc);
  // タイルレイヤー: 10m配置ブロックの区画役割表示 + 共通ドメイン自動配置ビルのシルエット表示
  if (dc.activeLayer === 'tile') {
    drawTileRoles(dc);
    drawAutoBuildingSilhouettes(dc);
  }
  drawChunkGrid(dc);
  drawGraph(dc);
  drawStamps(dc);
  // 配置オブジェクト (object レイヤー編集時のみ表示し、graph レイヤー等で道路と混同しないようにする)
  if (dc.activeLayer === 'object') drawObjects(dc);
  drawDragPreview(dc);
  // ペン / 円錐(楕円)・矩形ブラシのサイズカーソル表示
  if (dc.subTool === 'draw') drawBrushCursor(dc);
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
 * 処理名: 標高セル描画
 * @param dc 描画コンテキスト
 */
function drawElevationCells(dc: DrawContext): void {
  const { ctx, project: p, zoom } = dc;
  const cols = p.chunksX * TERRAIN_CELLS_PER_CHUNK;
  const rows = p.chunksY * TERRAIN_CELLS_PER_CHUNK;
  const cellPx = TERRAIN_CELL_METERS * zoom;
  for (let ry = 0; ry < rows; ry++) {
    for (let rx = 0; rx < cols; rx++) {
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
 * 処理名: タイル区画ロール描画
 * @param dc 描画コンテキスト
 */
function drawTileRoles(dc: DrawContext): void {
  const { ctx, project: p, layerCtrl, zoom } = dc;
  const blockPx = PLACEMENT_BLOCK_METERS * zoom;
  const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
  for (let by = 0; by < layerCtrl.getTileRows(); by++) {
    for (let bx = 0; bx < layerCtrl.getTileCols(); bx++) {
      const wx = (bx + 0.5) * PLACEMENT_BLOCK_METERS;
      const wy = (by + 0.5) * PLACEMENT_BLOCK_METERS;
      const [sx, sy] = dc.toScreen(bx * PLACEMENT_BLOCK_METERS, by * PLACEMENT_BLOCK_METERS);
      if (!isWorldPointBlockedByGraph(p, nodeMap, wx, wy).blocked) {
        ctx.fillStyle = TILE_ROLE_COLORS[layerCtrl.getTileRoleAt(bx, by)];
        ctx.globalAlpha = 0.55;
        ctx.fillRect(sx, sy, blockPx, blockPx);
      }
      if (isSelectedTileBlock(dc.sel, bx, by)) {
        ctx.globalAlpha = 1.0;
        ctx.strokeStyle = SELECTED_COLOR;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(sx, sy, blockPx, blockPx);
      }
    }
  }
}

/**
 * 処理名: 自動配置ビルのシルエット描画
 * @param dc 描画コンテキスト
 */
function drawAutoBuildingSilhouettes(dc: DrawContext): void {
  const { ctx, project: p, manifest } = dc;
  ctx.globalAlpha = 0.28;
  const bldgPool: BlueprintSlot[] = Object.values(manifest.items)
    .filter((item) => item.assetId.startsWith('building'))
    .slice(0, 12)
    .map((item) => ({
      assetId: item.assetId,
      weight: 1,
      span: item.spanBlocks,
      alignToRoad: Boolean(item.alignToRoad),
    }));
  if (bldgPool.length > 0) {
    for (let cy = 0; cy < p.chunksY; cy++) {
      for (let cx = 0; cx < p.chunksX; cx++) {
        drawChunkSilhouettes(dc, cx, cy, bldgPool);
      }
    }
  }
  ctx.globalAlpha = 1.0;
}

/**
 * 処理名: チャンク内の自動配置ビル描画
 * @param dc 描画コンテキスト
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bldgPool 建物ブループリント候補
 */
function drawChunkSilhouettes(dc: DrawContext, cx: number, cy: number, bldgPool: BlueprintSlot[]): void {
  const { ctx, manifest, zoom } = dc;
  for (const b of placeChunkBlocks(dc.project, cx, cy, bldgPool)) {
    const item = manifest.items[b.assetId];
    const bw = (item?.boundsMeters[0] ?? PLACEMENT_BLOCK_METERS) * zoom;
    const bd = (item?.boundsMeters[2] ?? PLACEMENT_BLOCK_METERS) * zoom;
    const [sx, sy] = dc.toScreen(
      cx * CHUNK_METERS + (b.bx + 0.5) * PLACEMENT_BLOCK_METERS,
      cy * CHUNK_METERS + (b.by + 0.5) * PLACEMENT_BLOCK_METERS,
    );
    ctx.fillStyle = item?.previewColor ?? '#94a3b8';
    ctx.fillRect(sx - bw * 0.5, sy - bd * 0.5, bw, bd);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx - bw * 0.5, sy - bd * 0.5, bw, bd);
  }
}

/**
 * 処理名: チャンクグリッド描画
 * @param dc 描画コンテキスト
 */
function drawChunkGrid(dc: DrawContext): void {
  const { ctx, project: p } = dc;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.lineWidth = 1;
  for (let cx = 0; cx <= p.chunksX; cx++) {
    const [sx, sy0] = dc.toScreen(cx * CHUNK_METERS, 0);
    const [, sy1] = dc.toScreen(cx * CHUNK_METERS, p.chunksY * CHUNK_METERS);
    ctx.beginPath();
    ctx.moveTo(sx, sy0);
    ctx.lineTo(sx, sy1);
    ctx.stroke();
  }
  for (let cy = 0; cy <= p.chunksY; cy++) {
    const [sx0, sy] = dc.toScreen(0, cy * CHUNK_METERS);
    const [sx1] = dc.toScreen(p.chunksX * CHUNK_METERS, cy * CHUNK_METERS);
    ctx.beginPath();
    ctx.moveTo(sx0, sy);
    ctx.lineTo(sx1, sy);
    ctx.stroke();
  }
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
 * 処理名: ノード描画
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
    const baseColor = isHovered ? HOVER_COLOR : '#f8fafc';
    ctx.fillStyle = isSelected ? SELECTED_COLOR : baseColor;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(4, 6 * dc.zoom), 0, Math.PI * 2);
    ctx.fill();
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
  const baseColor = isHovered ? HOVER_COLOR : EDGE_KIND_COLORS[fromSchemaEdgeKind(edge.kind)];
  ctx.strokeStyle = isSelectedEdge ? SELECTED_COLOR : baseColor;
  ctx.lineWidth = Math.max(2, PROFILE_PX_WIDTH[edge.roadProfile] * dc.zoom) + (isSelectedEdge || isHovered ? 4 : 0);
  strokeConnector(dc, edge.geometryType, a, b, edge.controlPoints);

  if (dc.activeLayer === 'graph') {
    const handle = edgeHandlePosition(edge, a, b);
    const [hsx, hsy] = dc.toScreen(handle.x, handle.y);
    ctx.fillStyle = isSelectedEdge ? SELECTED_COLOR : '#ffffff';
    fillHandle(ctx, edgeHandleShape(edge), hsx, hsy);
  }
}

/**
 * 処理名: 操作点の描画（丸: 直線 / 四角: カギ線 / ひし形: 曲線）
 * @param ctx 描画先
 * @param shape 操作点の形
 * @param x 画面 X
 * @param y 画面 Y
 */
function fillHandle(ctx: CanvasRenderingContext2D, shape: HandleShape, x: number, y: number): void {
  const r = 5;
  ctx.beginPath();
  if (shape === 'square') {
    ctx.rect(x - r, y - r, r * 2, r * 2);
  } else if (shape === 'diamond') {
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
 * 処理名: コネクタ形状の線描画
 *
 * 処理概要:
 * 曲線は 2 次ベジェ、カギ線などの折れ線は制御点を順に結び、制御点の無い線は直線で描く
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
    const [cx, cy] = dc.toScreen(controlPoints[0][0], controlPoints[0][1]);
    ctx.quadraticCurveTo(cx, cy, bx, by);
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
 * 処理名: 建物スタンプ描画
 * @param dc 描画コンテキスト
 */
function drawStamps(dc: DrawContext): void {
  const { ctx, project: p, manifest, zoom } = dc;
  for (const st of p.manualStamps) {
    const item = manifest.items[st.assetId];
    const w = (item?.boundsMeters[0] ?? 10) * zoom;
    const d = (item?.boundsMeters[2] ?? 10) * zoom;
    const [sx, sy] = dc.toScreen(st.x, st.y);
    ctx.fillStyle = item?.previewColor ?? '#94a3b8';
    ctx.fillRect(sx - w * 0.5, sy - d * 0.5, w, d);
    if (dc.sel?.kind === 'stamp' && dc.sel.id === st.id) {
      ctx.strokeStyle = SELECTED_COLOR;
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - w * 0.5 - 2, sy - d * 0.5 - 2, w + 4, d + 4);
    }
  }
}

/**
 * 処理名: 配置オブジェクト描画
 * @param dc 描画コンテキスト
 */
function drawObjects(dc: DrawContext): void {
  const { ctx } = dc;
  for (const obj of resolveWorldObjects(dc.project)) {
    const [sx, sy] = dc.toScreen(obj.x, obj.y);
    const isSelected = dc.sel?.kind === 'object' && dc.sel.id === obj.id;
    ctx.fillStyle = OBJECT_KIND_META[obj.kind].color;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(5, 4 * dc.zoom), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isSelected ? SELECTED_COLOR : '#0f172a';
    ctx.lineWidth = isSelected ? 2.5 : 1;
    ctx.stroke();
  }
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
    const type = layerCtrl.getGraphConnectorType();
    ctx.strokeStyle = EDGE_KIND_COLORS[layerCtrl.getGraphEdgeKind()];
    ctx.lineWidth = Math.max(2, PROFILE_PX_WIDTH[NEW_EDGE_ROAD_PROFILE] * dc.zoom);
    ctx.setLineDash([6, 4]);
    strokeConnector(dc, type, dc.dragStartWorld, end, defaultConnectorControlPoints(type, dc.dragStartWorld, end));
    ctx.setLineDash([]);
  } else if (dragMode === 'tile_circle') {
    ctx.strokeStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(ax, ay, Math.hypot(bx - ax, by - ay), 0, Math.PI * 2);
    ctx.stroke();
  } else if (dragMode === 'tile_rect' || dragMode === 'range_select') {
    const isRange = dragMode === 'range_select';
    ctx.strokeStyle = isRange ? SELECTED_COLOR : '#f8fafc';
    ctx.setLineDash(isRange ? [4, 3] : []);
    ctx.strokeRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
    ctx.setLineDash([]);
  }
}

/**
 * 処理名: ブラシカーソル描画
 *
 * 処理概要:
 * 標高層では楕円（半径）または矩形（セル範囲）、タイル層のペンでは円でブラシ範囲を描く
 *
 * 実装理由:
 * 描画ツールの影響範囲をクリック前に確認できるようにするため
 * @param dc 描画コンテキスト
 */
function drawBrushCursor(dc: DrawContext): void {
  const { ctx, layerCtrl, zoom } = dc;
  const [hx, hy] = dc.toScreen(dc.hoverWx, dc.hoverWy);
  if (dc.activeLayer === 'elevation') {
    ctx.strokeStyle = SELECTED_COLOR;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (layerCtrl.getElevationBrushShape() === 'ellipse') {
      ctx.arc(hx, hy, layerCtrl.getElevationBrushRadiusMeters() * zoom, 0, Math.PI * 2);
    } else {
      const bounds = layerCtrl.getElevationRectGridBounds(dc.hoverWx, dc.hoverWy);
      const [rx0, ry0] = dc.toScreen(bounds.minRx * TERRAIN_CELL_METERS, bounds.minRy * TERRAIN_CELL_METERS);
      const wPx = (bounds.maxRx - bounds.minRx + 1) * TERRAIN_CELL_METERS * zoom;
      const hPx = (bounds.maxRy - bounds.minRy + 1) * TERRAIN_CELL_METERS * zoom;
      ctx.rect(rx0, ry0, wPx, hPx);
    }
    ctx.stroke();
  } else if (dc.activeLayer === 'tile' && layerCtrl.getTileBrushMode() === 'pen') {
    const rPx = (layerCtrl.getTileBrushRadius() - 0.5) * PLACEMENT_BLOCK_METERS * zoom;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(hx, hy, Math.max(4, rPx), 0, Math.PI * 2);
    ctx.stroke();
  }
}
