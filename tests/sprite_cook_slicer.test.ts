// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  carveSlices,
  findThinRuns,
  removeBackground,
  renderStackImage,
  type SliceSheet,
  stripDarkOutline,
} from '../scripts/lib/sprite_cook_slicer.mjs';
import {
  type Canvas,
  createCanvas,
  fillRect,
  getPixel,
  measureOpaqueBounds,
} from '../scripts/lib/sprite_stack_pipeline.mjs';

type Rgb = [number, number, number];
const RED: Rgb = [210, 40, 50];
const DRK: Rgb = [40, 50, 70];
const TYR: Rgb = [30, 30, 34];
const BARK: Rgb = [110, 70, 40];
const LEAF: Rgb = [60, 150, 70];
const INK: Rgb = [15, 15, 20];

/**
 * 矩形塗りでビューを作る（参考実装 tests/check.py の view() 相当）
 * @param w - 幅
 * @param h - 高さ
 * @param rects - [x0, y0, x1, y1, 色]（x1/y1 は排他）
 * @returns ビュー
 */
function view(w: number, h: number, rects: Array<[number, number, number, number, Rgb]>): Canvas {
  const c = createCanvas(w, h);
  for (const [x0, y0, x1, y1, rgb] of rects) fillRect(c, x0, y0, x1 - x0, y1 - y0, [...rgb, 255]);
  return c;
}

/**
 * 1px の暗い外周輪郭を付ける（参考実装 outlined() 相当）
 * @param v - 元ビュー
 * @returns 上下左右 1px 拡張し輪郭を描いたビュー
 */
function outlined(v: Canvas): Canvas {
  const o = createCanvas(v.width + 2, v.height + 2);
  for (let y = 0; y < v.height; y++)
    o.data.set(v.data.subarray(y * v.width * 4, (y + 1) * v.width * 4), ((y + 1) * o.width + 1) * 4);
  const ring = allPixels(o).filter(([x, y]) => isRingPixel(o, x, y));
  for (const [x, y] of ring) o.data.set([...INK, 255], (y * o.width + x) * 4);
  return o;
}

/**
 * キャンバス全画素の座標列
 * @param c - 対象キャンバス
 * @returns [x, y] の配列
 */
function allPixels(c: Canvas): Array<[number, number]> {
  return Array.from({ length: c.width * c.height }, (_, i): [number, number] => [i % c.width, Math.floor(i / c.width)]);
}

/**
 * 輪郭を描く画素の判定（自身が空白で上下左右のいずれかが不透明）
 * @param c - 対象キャンバス
 * @param x - x 座標
 * @param y - y 座標
 * @returns 輪郭画素なら true
 */
function isRingPixel(c: Canvas, x: number, y: number): boolean {
  if (getPixel(c, x, y)[3] > 0) return false;
  return [
    [x - 1, y],
    [x + 1, y],
    [x, y - 1],
    [x, y + 1],
  ].some(([nx, ny]) => getPixel(c, nx, ny)[3] > 0);
}

/**
 * スライスシートの (x, y, z) の RGBA
 * @param s - スライスシート
 * @param x - スライス内 x
 * @param y - スライス内 y
 * @param z - スライス番号
 * @returns RGBA
 */
function voxel(s: SliceSheet, x: number, y: number, z: number) {
  return getPixel(s.sheet, z * s.sliceW + x, y);
}

/**
 * 条件を満たす不透明ボクセル数
 * @param s - スライスシート
 * @param zs - 対象スライス番号
 * @param pred - 判定関数
 * @returns 個数
 */
function countVoxels(s: SliceSheet, zs: number[], pred: (rgba: number[]) => boolean) {
  const cells = allPixels(createCanvas(s.sliceW, s.sliceH));
  return zs.reduce((n, z) => n + cells.filter(([x, y]) => isMatchingVoxel(voxel(s, x, y, z), pred)).length, 0);
}

/**
 * 不透明かつ条件を満たすボクセルの判定
 * @param p - RGBA
 * @param pred - 判定関数
 * @returns 該当すれば true
 */
function isMatchingVoxel(p: number[], pred: (rgba: number[]) => boolean): boolean {
  return p[3] > 0 && pred(p);
}

/**
 * 整数範囲 [a, b)
 * @param a - 開始
 * @param b - 終了 (排他)
 * @returns 整数列
 */
function range(a: number, b: number): number[] {
  return Array.from({ length: b - a }, (_, i) => a + i);
}

// 車: 幅24・全長48・高さ18。TOP は前方が下、SIDE は前方が左。キャビンは全ビューで一致
const L = 48;
const W = 24;
const carTop = view(W, L, [
  [0, 0, W, L, RED],
  [4, 10, W - 4, 38, DRK],
]);
const carSide = view(L, 18, [
  [0, 7, L, 15, RED],
  [10, 1, 37, 7, DRK],
  [5, 13, 13, 18, TYR],
  [35, 13, 43, 18, TYR],
]);
const carFront = view(W, 18, [
  [0, 7, W, 15, RED],
  [4, 1, W - 4, 7, DRK],
  [1, 13, 4, 18, TYR],
  [W - 4, 13, W - 1, 18, TYR],
]);

describe('carveSlices (SpriteCook views_to_slices の carve 準拠)', () => {
  it('寸法は top の W×L、高さは side の行数。地面スライスが左端', () => {
    const s = carveSlices({ top: carTop, side: carSide, front: carFront, back: carFront }, { shade: 0 });
    expect([s.sliceW, s.sliceH, s.sliceCount]).toEqual([24, 48, 18]);
    expect([s.sheet.width, s.sheet.height]).toEqual([24 * 18, 48]);
  });

  it('キャビンの壁 (車体より上のスライス) に車体色の縞が出ない', () => {
    const s = carveSlices({ top: carTop, side: carSide, front: carFront, back: carFront }, { shade: 0 });
    // side の行 1〜6 がキャビン → z = 17 - r = 11〜16
    const red = countVoxels(s, range(11, 17), (p) => p[0] > 150 && p[1] < 80);
    expect(red).toBe(0);
  });

  it('上が空いているボクセルは上面図の色になる（屋根の縁も側面色にならない）', () => {
    const s = carveSlices({ top: carTop, side: carSide, front: carFront, back: carFront }, { shade: 0 });
    // キャビン最上段 (z=16) の外周画素 x=4 は上面図 DRK
    expect(voxel(s, 4, 20, 16).slice(0, 3)).toEqual(DRK);
  });

  it('背面図は後ろから見た絵として左右反転して扱う', () => {
    // 背面図の左半分 (後ろから見て左 = 車の右側 = top の x 大) だけ不透明
    const half = view(W, 18, [[0, 0, W / 2, 18, RED]]);
    const s = carveSlices(
      { top: view(W, L, [[0, 0, W, L, RED]]), side: view(L, 18, [[0, 0, L, 18, RED]]), front: half, back: half },
      { shade: 0 },
    );
    // front と back の OR: front は x<12、反転した back は x>=12 → 全幅が残る
    const b = measureOpaqueBounds(s.sheet, { x: 0, y: 0, width: s.sliceW, height: s.sliceH });
    expect(b).toEqual({ x: 0, y: 0, width: W, height: L });
  });

  it('shade>0 では覆われた側面が低いスライスほど暗くなり、上面は変わらない', () => {
    const plain = carveSlices({ top: carTop, side: carSide, front: carFront, back: carFront }, { shade: 0 });
    const shaded = carveSlices({ top: carTop, side: carSide, front: carFront, back: carFront }, { shade: 0.2 });
    // z=8 の車体側面 (x=0) は暗くなる
    expect(voxel(shaded, 0, 24, 8)[0]).toBeLessThan(voxel(plain, 0, 24, 8)[0]);
    expect(voxel(shaded, 4, 20, 16)).toEqual(voxel(plain, 4, 20, 16));
  });
});

describe('stripDarkOutline (1px 輪郭の内側色への置換)', () => {
  it('外周の暗い輪郭を内側の色に置き換え、シルエットの大きさは保つ', () => {
    const src = outlined(view(6, 4, [[0, 0, 6, 4, RED]]));
    const out = stripDarkOutline(src);
    expect(measureOpaqueBounds(out)).toEqual(measureOpaqueBounds(src));
    expect(getPixel(out, 0, 2).slice(0, 3)).toEqual(RED);
  });

  it('凹んだ角 (斜めにしか空白に接しない輪郭) も置き換える', () => {
    // 傘 (幅24) の下に細い柄 (幅6) → 柄の付け根の輪郭画素は斜め方向でのみ空白に接する
    const capSide = view(24, 24, [
      [0, 0, 24, 10, RED],
      [9, 10, 15, 20, BARK],
      [0, 20, 24, 24, LEAF],
    ]);
    const views = [view(24, 24, [[0, 0, 24, 24, RED]]), capSide, capSide, capSide].map((v) =>
      stripDarkOutline(outlined(v)),
    );
    const s = carveSlices({ top: views[0], side: views[1], front: views[2], back: views[3] }, { shade: 0 });
    const dark = countVoxels(s, range(0, s.sliceCount), (p) => p[0] + p[1] + p[2] < 60);
    expect(dark).toBe(0);
  });

  it('dark=0 なら何もしない', () => {
    const src = outlined(view(4, 4, [[0, 0, 4, 4, RED]]));
    expect(stripDarkOutline(src, 0)).toBe(src);
  });
});

describe('removeBackground', () => {
  it('既に透過している画像は α を 0/255 に二値化するだけ', () => {
    const c = createCanvas(10, 10);
    fillRect(c, 2, 2, 4, 4, [200, 0, 0, 200]);
    const out = removeBackground(c);
    expect(getPixel(out, 3, 3)[3]).toBe(255);
    expect(getPixel(out, 0, 0)[3]).toBe(0);
  });

  it('単色背景は外周から塗りつぶして透過し、内側の同色ハイライトは残す', () => {
    const c = createCanvas(12, 12);
    fillRect(c, 0, 0, 12, 12, [250, 250, 250, 255]);
    fillRect(c, 3, 3, 6, 6, [20, 20, 20, 255]);
    fillRect(c, 5, 5, 2, 2, [250, 250, 250, 255]); // 輪郭で囲まれた白ハイライト
    const out = removeBackground(c);
    expect(getPixel(out, 0, 0)[3]).toBe(0);
    expect(getPixel(out, 4, 4)[3]).toBe(255);
    expect(getPixel(out, 5, 5)[3]).toBe(255);
  });
});

describe('findThinRuns (回転でちらつく 1px 部品の検出)', () => {
  /**
   * 台座・柱・屋根からなる 12×12×12 のスライスシート
   * @param width - 柱の太さ [px]
   * @returns スライスシート
   */
  function posts(width: number): SliceSheet {
    const n = 12;
    const sheet = createCanvas(12 * n, 12);
    /**
     * スライス範囲 [z0, z1) の矩形塗り
     * @param z0 - 開始スライス
     * @param z1 - 終了スライス (排他)
     * @param x0 - 左端
     * @param x1 - 右端 (排他)
     * @param y0 - 上端
     * @param y1 - 下端 (排他)
     * @param rgb - 色
     */
    function fill(z0: number, z1: number, x0: number, x1: number, y0: number, y1: number, rgb: Rgb): void {
      for (let z = z0; z < z1; z++) fillRect(sheet, z * 12 + x0, y0, x1 - x0, y1 - y0, [...rgb, 255]);
    }
    fill(0, 2, 2, 10, 2, 10, BARK);
    fill(2, 10, 2, 2 + width, 2, 2 + width, BARK);
    fill(2, 10, 10 - width, 10, 10 - width, 10, BARK);
    fill(10, 12, 2, 10, 2, 10, RED);
    return { sheet, sliceW: 12, sliceH: 12, sliceCount: n };
  }

  it('1px の柱が 3 スライス以上続く範囲を返し、2px の柱は返さない', () => {
    expect(findThinRuns(posts(1))).toEqual([[2, 9]]);
    expect(findThinRuns(posts(2))).toEqual([]);
  });
});

describe('renderStackImage (検証用 2D レンダリング)', () => {
  // 24×48×18 の直方体（参考実装 SKILL.md「Done when」のチェック項目を検証するため）
  const s = carveSlices(
    {
      top: view(W, L, [[0, 0, W, L, RED]]),
      side: view(L, 18, [[0, 0, L, 18, RED]]),
      front: view(W, 18, [[0, 0, W, 18, RED]]),
      back: view(W, 18, [[0, 0, W, 18, RED]]),
    },
    { shade: 0 },
  );

  it('真上 (squash=1, turn=0) では幅 = スライス幅、高さ = sliceH + count - 1', () => {
    const img = renderStackImage(s, 0, { squash: 1, spacing: 1, shadow: false, outline: false });
    const b = measureOpaqueBounds(img);
    expect(b?.width).toBe(24);
    expect(b?.height).toBe(48 + 18 - 1);
  });

  it('90° では幅 = sliceH、squash 0.75 は 1.0 より低く描かれる', () => {
    const img90 = renderStackImage(s, 90, { squash: 1, spacing: 1, shadow: false, outline: false });
    expect(measureOpaqueBounds(img90)?.width).toBe(48);
    const h075 =
      measureOpaqueBounds(renderStackImage(s, 0, { squash: 0.75, shadow: false, outline: false }))?.height ?? 0;
    const h100 = measureOpaqueBounds(renderStackImage(s, 0, { squash: 1, shadow: false, outline: false }))?.height ?? 0;
    expect(h075).toBeLessThan(h100);
  });

  it('spacing 0 ではスライスが重なり平らに描かれる', () => {
    const img = renderStackImage(s, 0, { squash: 1, spacing: 0, shadow: false, outline: false });
    expect(measureOpaqueBounds(img)?.height).toBe(48);
  });

  it('アウトラインは完成したスタックの外周に 1 回だけ描き、落ち影は本体より先に描く', () => {
    const plain = renderStackImage(s, 35, { shadow: false, outline: false });
    const lined = renderStackImage(s, 35, { shadow: false, outline: true });
    const pb = measureOpaqueBounds(plain);
    const lb = measureOpaqueBounds(lined);
    expect(lb?.width).toBe((pb?.width ?? 0) + 2);
    // 本体の画素はアウトラインで上書きされない
    let same = true;
    for (let i = 0; i < plain.data.length; i += 4) {
      if (plain.data[i + 3] > 0 && plain.data.slice(i, i + 4).join() !== lined.data.slice(i, i + 4).join())
        same = false;
    }
    expect(same).toBe(true);
  });
});
