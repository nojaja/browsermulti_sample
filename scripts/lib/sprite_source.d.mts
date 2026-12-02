import type { Canvas } from './sprite_stack_pipeline.mjs';
import type { SliceSheet } from './sprite_cook_slicer.mjs';

/** 描画枠（スライスキャンバス） */
export interface SpriteFrame {
  sliceW: number;
  sliceH: number;
  sliceCount: number;
  zOffset: number;
}

/** 表示サイズの上書き [m] */
export interface SpriteDisplay {
  widthMeters?: number;
  lengthMeters?: number;
  heightMeters?: number;
}

/** 確定したスプライト設定 */
export interface SpriteConfig {
  category: string;
  slicer: 'legacy' | 'cook';
  shade: number;
  frame: SpriteFrame | null;
  generateDamaged: boolean;
  bakeUiIcon: boolean;
  hasOutline: boolean;
  display: SpriteDisplay | null;
  credit: { author?: string; license?: string; attributionRequired?: boolean; sourceUrl?: string } | null;
}

/** スプライトソース */
export interface SpriteSource {
  category: string;
  id: string;
  dir: string;
  json: Record<string, unknown> | undefined;
  config: SpriteConfig;
  sheet: Canvas;
}

export function resolveSpriteConfig(category: string, json: unknown): SpriteConfig;

export function placeSlicesInFrame(slices: SliceSheet, frame: SpriteFrame): SliceSheet;

export function buildSlicesFromSheet(sheet: Canvas, config: SpriteConfig): SliceSheet;

export function readSpriteSources(root: string, categories: string[]): SpriteSource[];

export function buildBlueprintSource(
  bp: { views: { top: Canvas; side: Canvas; front: Canvas; back: Canvas }; dims: { width: number; length: number; height: number; sliceW?: number; sliceH?: number } },
  options: { generateDamaged?: boolean; bakeUiIcon?: boolean; hasOutline?: boolean },
): { sheet: Canvas; sprite: { slicer: 'legacy'; frame: SpriteFrame; generateDamaged?: boolean; bakeUiIcon?: boolean; hasOutline?: boolean } };
