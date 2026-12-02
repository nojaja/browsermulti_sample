/** RGBA ピクセルキャンバス */
export interface Canvas {
  width: number;
  height: number;
  data: Uint8Array;
}

/** RGBA 色 (0〜255) */
export type Rgba = [number, number, number, number];

/** 矩形領域 */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 正投影 4面図ビュー一式 */
export interface FourViews {
  top: Canvas;
  side: Canvas;
  front: Canvas;
  back: Canvas;
}

/** Visual-Hull ボクセル寸法 */
export interface FourViewDims {
  width: number;
  length: number;
  height: number;
}

export const CITY64_PALETTE: [number, number, number][];

export function hexToRgba(hex: string, alpha?: number): Rgba;

export function createCanvas(width: number, height: number): Canvas;

export function setPixel(canvas: Canvas, x: number, y: number, rgba: Rgba): void;

export function getPixel(canvas: Canvas, x: number, y: number): Rgba;

export function fillRect(canvas: Canvas, x: number, y: number, w: number, h: number, rgba: Rgba): void;

export function quantizeCanvas(canvas: Canvas, palette?: [number, number, number][]): Canvas;

export function composeFourViewSheet(views: FourViews): Canvas;

export function measureOpaqueBounds(canvas: Canvas, region?: Rect): Rect | null;

export function measureFourViewRects(sheet: Canvas): Record<keyof FourViews, Rect>;

export function splitFourViewSheet(sheet: Canvas): FourViews;

export function fitViewsToTop(views: FourViews): FourViews;

export function deriveFourViewDims(
  views: FourViews,
  tolerance?: number
): { dims: FourViewDims; issues: string[] };

export function conformViewsToHull(views: FourViews, dims: FourViewDims): FourViews;

export function viewsToSlices(
  views: FourViews,
  opts: FourViewDims & { sliceW?: number; sliceH?: number }
): { sheet: Canvas; sliceW: number; sliceH: number; sliceCount: number };

export function writePng(filePath: string, canvas: Canvas): void;

export function readPng(filePath: string): Canvas;
