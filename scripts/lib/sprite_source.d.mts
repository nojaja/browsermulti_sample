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
  /** 灯火マスク (<id>_lights.png。無ければ null) */
  lightsMask: Canvas | null;
}

/** 灯火の範囲（中心と大きさ。描画枠に対する割合） */
export interface LightAnchor {
  /** 中心: 前方 +0.5 〜 後方 -0.5 */
  forward: number;
  /** 中心: 右側 +0.5 〜 左側 -0.5 */
  right: number;
  /** 中心: 接地 0 〜 上端 1 */
  up: number;
  /** 大きさ（全長・幅・高さに対する割合） */
  length: number;
  width: number;
  height: number;
  /** 回転灯の点灯パターン（点滅 / 回転） */
  pattern?: 'flash' | 'rotate';
}

/** 車両の灯火位置 */
export interface VehicleLightAnchors {
  head: LightAnchor[];
  tail: LightAnchor[];
  siren: LightAnchor[];
}

export function classifyLightColor(rgba: ArrayLike<number>): 'head' | 'tail' | 'sirenFlash' | 'sirenRotate' | null;

export function buildVehicleLights(sheet: Canvas, config: SpriteConfig, mask: Canvas | null): VehicleLightAnchors;

export function resolveSpriteConfig(category: string, json: unknown): SpriteConfig;

export function placeSlicesInFrame(slices: SliceSheet, frame: SpriteFrame): SliceSheet;

export function buildSlicesFromSheet(sheet: Canvas, config: SpriteConfig): SliceSheet;

export function readSpriteSources(root: string, categories: string[]): SpriteSource[];

export function buildBlueprintSource(
  bp: { views: { top: Canvas; side: Canvas; front: Canvas; back: Canvas }; dims: { width: number; length: number; height: number; sliceW?: number; sliceH?: number } },
  options: { generateDamaged?: boolean; bakeUiIcon?: boolean; hasOutline?: boolean },
): { sheet: Canvas; sprite: { slicer: 'legacy'; frame: SpriteFrame; generateDamaged?: boolean; bakeUiIcon?: boolean; hasOutline?: boolean } };

export function shouldExportBlueprint(json: unknown): boolean;
