import type { Canvas } from './sprite_stack_pipeline.mjs';

/** 色違い 1 列の対応表（元の色 `#rrggbb` → 置き換え後の RGBA） */
export type PaletteColors = Map<string, number[]>;

export function readPaletteColumns(image: Canvas): PaletteColors[];

export function recolorCanvas(canvas: Canvas, colors: PaletteColors): Canvas;

export function paletteToHexMap(colors: PaletteColors): Record<string, string>;
