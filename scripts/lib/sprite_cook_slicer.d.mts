import type { Canvas, FourViews } from './sprite_stack_pipeline.mjs';

/** 地面スライスが左端の横一列スライスシート */
export interface SliceSheet {
  sheet: Canvas;
  sliceW: number;
  sliceH: number;
  sliceCount: number;
}

/** 検証レンダリングのオプション */
export interface RenderStackOptions {
  squash?: number;
  spacing?: number;
  shadow?: boolean;
  outline?: boolean;
}

export function removeBackground(canvas: Canvas, tol?: number): Canvas;

export function stripDarkOutline(view: Canvas, dark?: number): Canvas;

export function carveSlices(views: FourViews, options?: { shade?: number }): SliceSheet;

export function findThinRuns(slices: SliceSheet, minRun?: number): Array<[number, number]>;

export function renderStackImage(slices: SliceSheet, angleDeg: number, options?: RenderStackOptions): Canvas;

