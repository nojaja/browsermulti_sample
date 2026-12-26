/**
 * 区画レイヤーの 2D 表示（区画の枠・目印の建物の外形・大きさを変える四隅）
 */
import { boundsOverlap, pointsBounds } from '../domain/math/bounds';
import type { MapProject, ZoningArea } from '../domain/schema/mapSchema';
import { TILE_ROLE_COLORS, type TileRole } from './layers/LayerTypes';
import { type LandmarkOutline, zoneCorners } from './layers/ZoneEditing';

/** 区画の表示に使う値 */
export interface ZoneView {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  camX: number;
  camY: number;
  zoom: number;
  project: MapProject;
  /** ワールド座標をキャンバス座標へ変換する */
  toScreen: (wx: number, wy: number) => [number, number];
}

const SELECTED_COLOR = '#facc15';
const LANDMARK_COLOR = '#f8fafc';
const UNBUILT_COLOR = '#ef4444';
/** 四隅のつまみの半径 [px] */
const HANDLE_RADIUS = 5;

/**
 * 多角形のパスを作る
 * @param view 表示に使う値
 * @param polygon 多角形
 */
function tracePolygon(view: ZoneView, polygon: ReadonlyArray<readonly [number, number]>): void {
  view.ctx.beginPath();
  for (const [i, [x, y]] of polygon.entries()) {
    const at = view.toScreen(x, y);
    if (i === 0) view.ctx.moveTo(...at);
    else view.ctx.lineTo(...at);
  }
  view.ctx.closePath();
}

/**
 * 区画 1 つの塗りと枠
 * @param view 表示に使う値
 * @param area 区画
 * @param isSelected 選択中か
 */
function drawZone(view: ZoneView, area: ZoningArea, isSelected: boolean): void {
  const { ctx } = view;
  const color = TILE_ROLE_COLORS[area.archetype as TileRole] ?? TILE_ROLE_COLORS.plaza;
  tracePolygon(view, area.polygon);
  ctx.globalAlpha = isSelected ? 0.45 : 0.2;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = isSelected ? SELECTED_COLOR : color;
  ctx.lineWidth = isSelected ? 3 : 1;
  ctx.stroke();
}

/**
 * 目印の建物の外形（建たない敷地は赤い枠）
 * @param view 表示に使う値
 * @param areas 画面に入る区画
 * @param outlines できあがる外形
 */
function drawLandmarks(view: ZoneView, areas: readonly ZoningArea[], outlines: readonly LandmarkOutline[]): void {
  const { ctx } = view;
  const visible = new Map(areas.map((a) => [a.id, a]));
  for (const { id, outline } of outlines) {
    const area = visible.get(id);
    if (!area) continue;
    tracePolygon(view, outline ?? area.polygon);
    ctx.strokeStyle = outline ? LANDMARK_COLOR : UNBUILT_COLOR;
    ctx.lineWidth = 2;
    ctx.setLineDash(outline ? [] : [6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/**
 * 処理名: 区画レイヤーの描画
 *
 * 処理概要:
 * 優先度の低い順に区画を塗り、目印の建物の外形と、選択中の長方形の区画の四隅を重ねる
 *
 * 実装理由:
 * 重なった区画のうち生成に使われるものを上に見せ、建物の大きさを 3D を開かずに確かめられるようにするため
 * @param view 表示に使う値
 * @param selectedId 選択中の区画
 * @param outlines できあがる目印の建物
 */
export function drawZones(view: ZoneView, selectedId: string | undefined, outlines: readonly LandmarkOutline[]): void {
  const [halfW, halfH] = [view.width / 2 / view.zoom, view.height / 2 / view.zoom];
  const screen = {
    minX: view.camX - halfW,
    maxX: view.camX + halfW,
    minY: view.camY - halfH,
    maxY: view.camY + halfH,
  };
  const areas = view.project.zoningAreas
    .filter((a) => boundsOverlap(screen, pointsBounds(a.polygon)))
    .sort((a, b) => a.priority - b.priority);
  for (const area of areas) if (area.id !== selectedId) drawZone(view, area, false);
  const selected = areas.find((a) => a.id === selectedId);
  if (selected) drawZone(view, selected, true);
  drawLandmarks(view, areas, outlines);
  for (const [x, y] of selected ? zoneCorners(selected) : []) {
    view.ctx.fillStyle = SELECTED_COLOR;
    view.ctx.beginPath();
    view.ctx.arc(...view.toScreen(x, y), HANDLE_RADIUS, 0, Math.PI * 2);
    view.ctx.fill();
  }
}
