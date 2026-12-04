import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { carveSlices } from '../scripts/lib/sprite_cook_slicer.mjs';
import {
  buildBlueprintSource,
  buildSlicesFromSheet,
  placeSlicesInFrame,
  readSpriteSources,
  resolveSpriteConfig,
  shouldExportBlueprint,
} from '../scripts/lib/sprite_source.mjs';
import {
  type Canvas,
  composeFourViewSheet,
  createCanvas,
  fillRect,
  getPixel,
  quantizeCanvas,
  readPng,
  viewsToSlices,
  writePng,
} from '../scripts/lib/sprite_stack_pipeline.mjs';

type Rgba = [number, number, number, number];
const RED: Rgba = [210, 40, 50, 255];

/**
 * 単色ビュー
 * @param w - 幅
 * @param h - 高さ
 * @returns ビュー
 */
function solid(w: number, h: number): Canvas {
  const c = createCanvas(w, h);
  fillRect(c, 0, 0, w, h, RED);
  return c;
}

/** 6×10×4 の直方体の 2×2 4面図 */
const BOX_SHEET = composeFourViewSheet({
  top: solid(6, 10),
  side: solid(10, 4),
  front: solid(6, 4),
  back: solid(6, 4),
});

describe('resolveSpriteConfig (<id>.json の既定値と検証)', () => {
  it('json が無い (外部提供の 4面図だけ) なら SpriteCook 準拠スライサー・描画枠は外接範囲・差分生成なし', () => {
    expect(resolveSpriteConfig('vehicles', undefined)).toEqual({
      category: 'vehicles',
      slicer: 'cook',
      shade: 0.2,
      frame: null,
      generateDamaged: false,
      bakeUiIcon: false,
      hasOutline: false,
      display: null,
      credit: null,
    });
  });

  it('sprite 欄の指定を反映する', () => {
    const cfg = resolveSpriteConfig('vehicles', {
      sprite: {
        slicer: 'legacy',
        frame: { sliceW: 22, sliceH: 40, sliceCount: 14 },
        generateDamaged: true,
        bakeUiIcon: true,
      },
      display: { widthMeters: 1.9, lengthMeters: 4.3 },
      credit: { author: 'Team', license: 'Internal', attributionRequired: false },
    });
    expect(cfg.slicer).toBe('legacy');
    expect(cfg.frame).toEqual({ sliceW: 22, sliceH: 40, sliceCount: 14, zOffset: 0 });
    expect(cfg.generateDamaged).toBe(true);
    expect(cfg.bakeUiIcon).toBe(true);
    expect(cfg.display).toEqual({ widthMeters: 1.9, lengthMeters: 4.3 });
    expect(cfg.credit).toEqual({ author: 'Team', license: 'Internal', attributionRequired: false });
  });

  it.each([
    [{ sprite: { slicer: 'magic' } }, /slicer/],
    [{ sprite: { frame: { sliceW: 0, sliceH: 4, sliceCount: 2 } } }, /frame/],
    [{ display: { widthMeters: -1 } }, /display/],
  ])('不正な指定 %j はエラー', (json, message) => {
    expect(() => resolveSpriteConfig('vehicles', json)).toThrow(message);
  });
});

describe('placeSlicesInFrame (描画枠への配置)', () => {
  it('XY は描画枠の中央、Z は zOffset 層目から積む', () => {
    const slices = { sheet: createCanvas(2 * 3, 2), sliceW: 2, sliceH: 2, sliceCount: 3 };
    fillRect(slices.sheet, 0, 0, 6, 2, RED);
    const framed = placeSlicesInFrame(slices, { sliceW: 4, sliceH: 4, sliceCount: 5, zOffset: 1 });
    expect([framed.sliceW, framed.sliceH, framed.sliceCount]).toEqual([4, 4, 5]);
    expect(getPixel(framed.sheet, 0 * 4 + 1, 1)[3]).toBe(0); // 最下層は空
    expect(getPixel(framed.sheet, 1 * 4 + 1, 1)).toEqual(RED); // 1 層目の中央
    expect(getPixel(framed.sheet, 1 * 4 + 0, 1)[3]).toBe(0); // 中央寄せの余白
    expect(getPixel(framed.sheet, 4 * 4 + 1, 1)[3]).toBe(0); // 上端の空き層
  });

  it('描画枠より大きい立体はエラー', () => {
    const slices = { sheet: createCanvas(8, 4), sliceW: 4, sliceH: 4, sliceCount: 2 };
    expect(() => placeSlicesInFrame(slices, { sliceW: 2, sliceH: 4, sliceCount: 2, zOffset: 0 })).toThrow(/frame/);
  });
});

describe('buildSlicesFromSheet', () => {
  it('cook: 背景除去 → 分割 → 上部基準 fit → 輪郭置換 → carveSlices（描画枠省略時は外接範囲）', () => {
    const result = buildSlicesFromSheet(BOX_SHEET, resolveSpriteConfig('props', undefined));
    const expected = carveSlices(
      { top: solid(6, 10), side: solid(10, 4), front: solid(6, 4), back: solid(6, 4) },
      { shade: 0.2 },
    );
    expect([result.sliceW, result.sliceH, result.sliceCount]).toEqual([6, 10, 4]);
    expect(Array.from(result.sheet.data)).toEqual(Array.from(expected.sheet.data));
  });

  it('legacy: 既存 blueprint と同じ viewsToSlices + 減色で、描画枠へ配置する', () => {
    const cfg = resolveSpriteConfig('props', {
      sprite: { slicer: 'legacy', frame: { sliceW: 8, sliceH: 12, sliceCount: 5 } },
    });
    const result = buildSlicesFromSheet(BOX_SHEET, cfg);
    expect([result.sliceW, result.sliceH, result.sliceCount]).toEqual([8, 12, 5]);
  });
});

describe('readSpriteSources (assets_src/<cat>/<id>/ の走査)', () => {
  it('カテゴリ配下の <id>/<id>_4view.png と任意の <id>.json を読み込む', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sprite-src-'));
    fs.mkdirSync(path.join(root, 'vehicles', 'sedan'), { recursive: true });
    writePng(path.join(root, 'vehicles', 'sedan', 'sedan_4view.png'), BOX_SHEET);
    fs.writeFileSync(
      path.join(root, 'vehicles', 'sedan', 'sedan.json'),
      JSON.stringify({ sprite: { generateDamaged: true } }),
    );
    fs.mkdirSync(path.join(root, 'props', 'bench'), { recursive: true });
    writePng(path.join(root, 'props', 'bench', 'bench_4view.png'), BOX_SHEET);
    fs.mkdirSync(path.join(root, 'props', 'no_sheet'), { recursive: true });

    const sources = readSpriteSources(root, ['vehicles', 'props']);
    expect(sources.map((s) => `${s.category}/${s.id}`)).toEqual(['vehicles/sedan', 'props/bench']);
    expect(sources[0].config.generateDamaged).toBe(true);
    expect(sources[1].config.slicer).toBe('cook');
    expect(sources[0].sheet.width).toBe(BOX_SHEET.width);
  });
});

describe('buildBlueprintSource (blueprint → assets_src 書き出し)', () => {
  /**
   * 描画枠に余白と下側の空き層を持つ blueprint（立体 4×6×3 を枠 8×10×5 に置き、最下層は空）
   * @returns blueprint 相当のオブジェクト
   */
  function paddedBlueprint() {
    const top = createCanvas(8, 10);
    fillRect(top, 2, 2, 4, 6, RED);
    const side = createCanvas(10, 5);
    fillRect(side, 2, 1, 6, 3, RED); // 最下段 (v=4) は空 → z=0 層が空
    const front = createCanvas(8, 5);
    fillRect(front, 2, 1, 4, 3, RED);
    return { id: 'boxy', views: { top, side, front, back: front }, dims: { width: 8, length: 10, height: 5 } };
  }

  it('4面図と、現行の描画枠 (zOffset 含む) を記録した sprite 設定を返す', () => {
    const src = buildBlueprintSource(paddedBlueprint(), { generateDamaged: true, bakeUiIcon: false });
    expect(src.sprite).toEqual({
      slicer: 'legacy',
      frame: { sliceW: 8, sliceH: 10, sliceCount: 5, zOffset: 1 },
      generateDamaged: true,
      bakeUiIcon: false,
    });
  });

  it('書き出した 4面図と設定から再生成したスライスは、blueprint から直接生成した現行スライスとバイト一致する', () => {
    const bp = paddedBlueprint();
    const src = buildBlueprintSource(bp, {});
    const rebuilt = buildSlicesFromSheet(src.sheet, resolveSpriteConfig('props', { sprite: src.sprite }));
    const direct = quantizeCanvas(viewsToSlices(bp.views, bp.dims).sheet);
    expect(Array.from(rebuilt.sheet.data)).toEqual(Array.from(direct.data));
  });
});

describe('assets_src/<cat>/<id>/ から生成したスライスは public/assets の現行スライスとバイト一致する', () => {
  const ROOT = process.cwd();
  const sources = readSpriteSources(path.join(ROOT, 'assets_src'), ['vehicles', 'characters', 'props', 'items']).filter(
    (s) => s.config.slicer === 'legacy',
  );
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'assets', 'assets_atlas_meta.json'), 'utf8')) as {
    assets: Record<string, { path: string; sliceW: number; sliceH: number; sliceCount: number }>;
  };

  it('blueprint 由来のスプライト (提供 4面図で置き換えた ambulance / land_roamer / police を除く 43 体) がソース化されている', () => {
    expect(sources).toHaveLength(43);
  });

  it.each(sources.map((s) => [`${s.category}/${s.id}`, s] as const))('%s', (key, source) => {
    const m = meta.assets[key];
    const expected = readPng(path.join(ROOT, 'public', m.path));
    const built = buildSlicesFromSheet(source.sheet, source.config);
    expect([built.sliceW, built.sliceH, built.sliceCount]).toEqual([m.sliceW, m.sliceH, m.sliceCount]);
    expect(Buffer.from(built.sheet.data).equals(Buffer.from(expected.data))).toBe(true);
  });
});

describe('blueprint の書き出しは提供された 4面図 (cook) を上書きしない', () => {
  it.each([
    [undefined, true],
    [{ sprite: { slicer: 'legacy' } }, true],
    [{ spec: { name: 'x' } }, true],
    [{ sprite: { slicer: 'cook' } }, false],
  ])('%j → %s', (json, expected) => {
    expect(shouldExportBlueprint(json)).toBe(expected);
  });
});
