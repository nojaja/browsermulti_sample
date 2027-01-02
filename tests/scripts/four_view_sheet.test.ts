import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  type Canvas,
  composeFourViewSheet,
  conformViewsToHull,
  createCanvas,
  deriveFourViewDims,
  fillRect,
  fitViewsToTop,
  getPixel,
  measureOpaqueBounds,
  readPng,
  splitFourViewSheet,
  viewsToSlices,
} from '../../scripts/lib/sprite_stack_pipeline.mjs';

const ROOT = process.cwd();

type Rgba = [number, number, number, number];

const RED: Rgba = [255, 0, 0, 255];
const GREEN: Rgba = [0, 255, 0, 255];
const BLUE: Rgba = [0, 0, 255, 255];
const YELLOW: Rgba = [255, 255, 0, 255];

/**
 * 単色ビュー生成
 * 指定サイズ全面を不透明色で塗ったビューを返す。ビュー識別を色で行うテスト用。
 * @param w - 幅 [px]
 * @param h - 高さ [px]
 * @param rgba - 塗り色
 * @returns 単色キャンバス
 */
function solidView(w: number, h: number, rgba: Rgba): Canvas {
  const c = createCanvas(w, h);
  fillRect(c, 0, 0, w, h, rgba);
  return c;
}

/**
 * 寸法 (W, L, H) に整合する単色4面図ビュー一式生成
 * @param w - 車幅 W
 * @param l - 全長 L
 * @param h - 全高 H
 * @returns top(W×L) / side(L×H) / front(W×H) / back(W×H)
 */
function consistentViews(w: number, l: number, h: number) {
  return {
    top: solidView(w, l, RED),
    side: solidView(l, h, GREEN),
    front: solidView(w, h, BLUE),
    back: solidView(w, h, YELLOW),
  };
}

/**
 * キャンバス同値判定用のピクセル列化
 * @param c - 対象キャンバス
 * @returns 幅・高さ・RGBA 配列
 */
function dump(c: Canvas) {
  return { width: c.width, height: c.height, data: Array.from(c.data) };
}

describe('4面図 2×2 フォーマット [[上部, 横], [正面, 背面]]', () => {
  it('composeFourViewSheet は 2段2列で出力し、セルは全ビューの最大幅・最大高さになる', () => {
    const views = consistentViews(6, 10, 4);
    const sheet = composeFourViewSheet(views);

    // cellW = max(W, L) = 10, cellH = max(L, H) = 10
    expect(sheet.width).toBe(20);
    expect(sheet.height).toBe(20);
    // 各象限の中心に対応ビューの色が来る
    expect(getPixel(sheet, 5, 5)).toEqual(RED);
    expect(getPixel(sheet, 15, 5)).toEqual(GREEN);
    expect(getPixel(sheet, 5, 15)).toEqual(BLUE);
    expect(getPixel(sheet, 15, 15)).toEqual(YELLOW);
  });

  it('compose → split の往復で元のビューと寸法へ戻る', () => {
    const views = consistentViews(7, 13, 5);
    const split = splitFourViewSheet(composeFourViewSheet(views));

    expect(dump(split.top)).toEqual(dump(views.top));
    expect(dump(split.side)).toEqual(dump(views.side));
    expect(dump(split.front)).toEqual(dump(views.front));
    expect(dump(split.back)).toEqual(dump(views.back));
    expect(deriveFourViewDims(split)).toEqual({ dims: { width: 7, length: 13, height: 5 }, issues: [] });
  });

  it('画像サイズは可変で、セル内の配置位置に依らず不透明部分の外接矩形で切り出す', () => {
    // 画像 30×16 → セル 15×8。各ビューをセル内の任意位置へ置く
    const sheet = createCanvas(30, 16);
    fillRect(sheet, 2, 1, 4, 7, RED); // top    4×7 (左上セル)
    fillRect(sheet, 15, 5, 7, 3, GREEN); // side   7×3 (右上セル・下寄せ)
    fillRect(sheet, 10, 9, 4, 3, BLUE); // front  4×3 (左下セル・右上寄せ)
    fillRect(sheet, 20, 13, 4, 3, YELLOW); // back   4×3 (右下セル・下寄せ)

    const split = splitFourViewSheet(sheet);
    expect(measureOpaqueBounds(split.top)).toEqual({ x: 0, y: 0, width: 4, height: 7 });
    expect(getPixel(split.side, 0, 0)).toEqual(GREEN);
    expect(deriveFourViewDims(split)).toEqual({ dims: { width: 4, length: 7, height: 3 }, issues: [] });
  });

  it('外接矩形の内側にある透明ピクセル (タイヤ間の隙間など) は保持する', () => {
    const side = createCanvas(9, 4);
    fillRect(side, 0, 0, 9, 3, GREEN);
    fillRect(side, 1, 3, 2, 1, GREEN); // 後輪
    fillRect(side, 6, 3, 2, 1, GREEN); // 前輪
    const views = { ...consistentViews(5, 9, 4), side };

    const split = splitFourViewSheet(composeFourViewSheet(views));
    expect(dump(split.side)).toEqual(dump(side));
    expect(getPixel(split.side, 4, 3)[3]).toBe(0);
  });

  it('幅・高さが奇数の画像はセルを等分できないためエラーにする', () => {
    expect(() => splitFourViewSheet(createCanvas(21, 20))).toThrow(/偶数/);
    expect(() => splitFourViewSheet(createCanvas(20, 21))).toThrow(/偶数/);
  });

  it('不透明ピクセルが無い象限はビュー名を含めてエラーにする', () => {
    const sheet = createCanvas(20, 20);
    fillRect(sheet, 0, 0, 10, 10, RED);
    fillRect(sheet, 10, 0, 10, 10, GREEN);
    fillRect(sheet, 0, 10, 10, 10, BLUE);
    expect(() => splitFourViewSheet(sheet)).toThrow(/back/);
  });

  it('measureOpaqueBounds は α<128 を透明とみなし、全透明なら null を返す', () => {
    const c = createCanvas(8, 8);
    expect(measureOpaqueBounds(c)).toBeNull();
    fillRect(c, 1, 1, 6, 6, [255, 0, 0, 127]);
    expect(measureOpaqueBounds(c)).toBeNull();
    fillRect(c, 3, 2, 2, 4, [255, 0, 0, 128]);
    expect(measureOpaqueBounds(c)).toEqual({ x: 3, y: 2, width: 2, height: 4 });
  });

  describe('deriveFourViewDims の寸法整合チェック', () => {
    it.each([
      ['front の幅が top と不一致', { front: solidView(5, 4, BLUE) }, 'front.width(5) != top.width(6)'],
      ['back の幅が top と不一致', { back: solidView(7, 4, YELLOW) }, 'back.width(7) != top.width(6)'],
      ['side の幅が top の高さと不一致', { side: solidView(9, 4, GREEN) }, 'side.width(9) != top.height(10)'],
      ['front の高さが side と不一致', { front: solidView(6, 3, BLUE) }, 'front.height(3) != side.height(4)'],
      ['back の高さが side と不一致', { back: solidView(6, 5, YELLOW) }, 'back.height(5) != side.height(4)'],
    ])('%s', (_label, override, expected) => {
      const views = { ...consistentViews(6, 10, 4), ...override };
      const { dims, issues } = deriveFourViewDims(views);
      expect(dims).toEqual({ width: 6, length: 10, height: 4 });
      expect(issues).toEqual([expected]);
    });

    it('tolerance 以内のずれは許容する', () => {
      const views = { ...consistentViews(6, 10, 4), front: solidView(7, 4, BLUE) };
      expect(deriveFourViewDims(views, 1).issues).toEqual([]);
      expect(deriveFourViewDims(views, 0).issues).toHaveLength(1);
    });
  });
});

/**
 * スライスシートを描画枠へ配置
 * XY は枠中央 (viewsToSlices の sliceW/sliceH 指定で配置済み)、Z は zOffset 層目から積む。
 * 4面図から寸法なしで生成したスライスを、atlas meta の描画枠と比較するため。
 * @param sheet - 生成スライスシート
 * @param sliceW - 1スライス幅 [px]
 * @param sliceH - 1スライス高さ [px]
 * @param count - 生成スライス数
 * @param layers - 描画枠のスライス総数
 * @param zOffset - 最下層の空きスライス数
 * @returns 描画枠サイズのスライスシート
 */
function placeInFrame(sheet: Canvas, sliceW: number, sliceH: number, count: number, layers: number, zOffset: number) {
  const out = createCanvas(sliceW * layers, sliceH);
  for (let z = 0; z < count; z++) {
    for (let y = 0; y < sliceH; y++) {
      for (let x = 0; x < sliceW; x++) {
        const px = getPixel(sheet, z * sliceW + x, y);
        if (px[3] > 0) out.data.set(px, (y * out.width + (z + zOffset) * sliceW + x) * 4);
      }
    }
  }
  return out;
}

/**
 * 最下層から連続する空スライス数
 * @param sheet - スライスシート
 * @param sliceW - 1スライス幅 [px]
 * @param layers - スライス総数
 * @returns 空スライス数
 */
function countEmptyBottomLayers(sheet: Canvas, sliceW: number, layers: number) {
  for (let z = 0; z < layers; z++) {
    if (measureOpaqueBounds(sheet, { x: z * sliceW, y: 0, width: sliceW, height: sheet.height })) return z;
  }
  return layers;
}

describe('conformViewsToHull: 4面図を Visual-Hull 立体の投影へ揃える', () => {
  it('どのビューにも映らない余剰ピクセルを除去し、寸法整合を満たしつつスライス結果は変えない', () => {
    // top は 6×10 全面だが、front/back は幅 4 (x=1..4) しかない → top の x=0,5 は立体に寄与しない
    const views = consistentViews(6, 10, 4);
    views.front = createCanvas(6, 4);
    views.back = createCanvas(6, 4);
    fillRect(views.front, 1, 0, 4, 4, BLUE);
    fillRect(views.back, 1, 0, 4, 4, YELLOW);
    const dims = { width: 6, length: 10, height: 4 };

    const conformed = conformViewsToHull(views, dims);
    expect(measureOpaqueBounds(conformed.top)).toEqual({ x: 1, y: 0, width: 4, height: 10 });
    expect(dump(viewsToSlices(conformed, dims).sheet)).toEqual(dump(viewsToSlices(views, dims).sheet));
    expect(deriveFourViewDims(splitFourViewSheet(composeFourViewSheet(conformed))).issues).toEqual([]);
  });
});

/**
 * スプライトソースの 4面図パス (assets_src/<cat>/<id>/<id>_4view.png)
 * @param key - atlas メタのキー (<cat>/<id>)
 * @returns ファイルパス
 */
function fourViewPath(key: string): string {
  const [cat, id] = key.split('/');
  return path.join(process.cwd(), 'assets_src', cat, id, `${id}_4view.png`);
}

/**
 * 提供された 4面図（<id>.json の sprite.slicer が cook）か
 * @param key - atlas メタのキー (<cat>/<id>)
 * @returns 提供 4面図なら true
 */
function isDeliveredSheet(key: string): boolean {
  const jsonPath = fourViewPath(key).replace(/_4view.png$/, '.json');
  return fs.existsSync(jsonPath) && JSON.parse(fs.readFileSync(jsonPath, 'utf8')).sprite?.slicer === 'cook';
}

describe('assets_src/<cat>/<id>/ の 4面図から寸法なしで現行スライスを再現できる', () => {
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'assets', 'assets_atlas_meta.json'), 'utf8')) as {
    assets: Record<string, { path: string; sliceW: number; sliceH: number; sliceCount: number }>;
  };
  // blueprint 由来 (legacy スライサー) のソースだけが対象。提供された 4面図 (cook) は着色規則が異なる
  const targets = Object.entries(meta.assets).filter(
    ([key]) => fs.existsSync(fourViewPath(key)) && !isDeliveredSheet(key),
  );

  it('対象の 4面図が存在する', () => {
    expect(targets.length).toBeGreaterThanOrEqual(14);
  });

  it.each(targets)('%s', (key, m) => {
    const split = splitFourViewSheet(readPng(fourViewPath(key)));
    const { dims, issues } = deriveFourViewDims(split);
    expect(issues).toEqual([]);

    const expected = readPng(path.join(ROOT, 'public', m.path));
    const generated = viewsToSlices(split, { ...dims, sliceW: m.sliceW, sliceH: m.sliceH });
    const zOffset = countEmptyBottomLayers(expected, m.sliceW, m.sliceCount);
    const framed = placeInFrame(generated.sheet, m.sliceW, m.sliceH, generated.sliceCount, m.sliceCount, zOffset);
    expect(dump(framed)).toEqual(dump(expected));
  });
});

describe('fitViewsToTop: 上部ビュー基準の寸法合わせ (SpriteCook views_to_slices 準拠)', () => {
  it('H = round(side.h × L / side.w) とし、side を L×H、front/back を W×H へ最近傍でリサイズする', () => {
    // 記事の参考車: top 24×43, side 45×16, front/back 27×20 → H = round(16×43/45) = 15
    const views = {
      top: solidView(24, 43, RED),
      side: solidView(45, 16, GREEN),
      front: solidView(27, 20, BLUE),
      back: solidView(27, 20, YELLOW),
    };
    const fitted = fitViewsToTop(views);
    expect([fitted.side.width, fitted.side.height]).toEqual([43, 15]);
    expect([fitted.front.width, fitted.front.height]).toEqual([24, 15]);
    expect([fitted.back.width, fitted.back.height]).toEqual([24, 15]);
    expect(fitted.top).toBe(views.top);
    expect(deriveFourViewDims(fitted)).toEqual({ dims: { width: 24, length: 43, height: 15 }, issues: [] });
  });

  it('最近傍リサイズは各出力画素の中心に対応する入力画素を採る', () => {
    const side = createCanvas(4, 2);
    fillRect(side, 0, 0, 2, 2, GREEN);
    fillRect(side, 2, 0, 2, 2, BLUE);
    const views = { ...consistentViews(2, 8, 4), side };
    // H = round(2×8/4) = 4 → side 8×4。左半分 GREEN・右半分 BLUE が保たれる
    const fitted = fitViewsToTop(views);
    expect(getPixel(fitted.side, 3, 3)).toEqual(GREEN);
    expect(getPixel(fitted.side, 4, 0)).toEqual(BLUE);
  });
});
