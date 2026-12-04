// スプライト取り込みコア（Tokyo Car Thief のアセットパイプラインからの移植。依存パッケージなし）
// 移植元: scripts/lib/sprite_stack_pipeline.mjs・sprite_cook_slicer.mjs・sprite_source.mjs の該当関数を無改変でコピーしたもの
// （legacy スライサーのみ除外）。移植元が変わったらリポジトリで verify_parity.mjs を実行して食い違いを確認する。
// 同じ処理の Python 版は sprite_core.py。
export { readPng, writePng } from './png.mjs';

// ---- scripts/lib/sprite_stack_pipeline.mjs（抜粋） ----

/**
 * 空の RGBA キャンバスを作成する。
 * @param width 幅
 * @param height 高さ
 * @returns キャンバスオブジェクト
 */
export function createCanvas(width, height) {
  return {
    width,
    height,
    data: new Uint8Array(width * height * 4),
  };
}

/**
 * キャンバスの指定座標へ RGBA 画素を書き込む。
 * @param canvas 対象キャンバス
 * @param x X座標
 * @param y Y座標
 * @param rgba RGBA 4要素
 */
export function setPixel(canvas, x, y, rgba) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= canvas.width || iy >= canvas.height) return;
  const idx = (iy * canvas.width + ix) * 4;
  canvas.data[idx] = rgba[0];
  canvas.data[idx + 1] = rgba[1];
  canvas.data[idx + 2] = rgba[2];
  canvas.data[idx + 3] = rgba[3];
}

/**
 * キャンバスの指定座標の RGBA 画素を取得する（範囲外は透明黒）。
 * @param canvas 対象キャンバス
 * @param x X座標
 * @param y Y座標
 * @returns RGBA 4要素配列
 */
export function getPixel(canvas, x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= canvas.width || iy >= canvas.height) return [0, 0, 0, 0];
  const idx = (iy * canvas.width + ix) * 4;
  return [
    canvas.data[idx],
    canvas.data[idx + 1],
    canvas.data[idx + 2],
    canvas.data[idx + 3],
  ];
}

/**
 * 矩形領域を指定色で塗りつぶす。
 * @param canvas 対象キャンバス
 * @param x 左端 X
 * @param y 上端 Y
 * @param w 幅
 * @param h 高さ
 * @param rgba RGBA 4要素
 */
export function fillRect(canvas, x, y, w, h, rgba) {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(canvas.width, Math.floor(x + w));
  const y1 = Math.min(canvas.height, Math.floor(y + h));
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      setPixel(canvas, px, py, rgba);
    }
  }
}

/**
 * 不透明ピクセル (α>=128) の外接矩形計測
 * @param {{ width: number, height: number, data: Uint8Array }} canvas 計測対象
 * @param {{ x: number, y: number, width: number, height: number }} [region] 計測範囲 (省略時は全体)
 * @returns {{ x: number, y: number, width: number, height: number } | null} 範囲内座標系ではなくキャンバス座標系の矩形。不透明ピクセルが無ければ null
 */
export function measureOpaqueBounds(canvas, region = { x: 0, y: 0, width: canvas.width, height: canvas.height }) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -1;
  let maxY = -1;
  for (let y = region.y; y < region.y + region.height; y++) {
    for (let x = region.x; x < region.x + region.width; x++) {
      if (getPixel(canvas, x, y)[3] < 128) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  if (maxX < 0) return null;
  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/**
 * 矩形領域の切り出し
 * @param canvas 切り出し元
 * @param rect 切り出し矩形
 * @returns 切り出したキャンバス
 */
export function cropCanvas(canvas, rect) {
  const out = createCanvas(rect.width, rect.height);
  for (let y = 0; y < rect.height; y++) {
    for (let x = 0; x < rect.width; x++) {
      setPixel(out, x, y, getPixel(canvas, rect.x + x, rect.y + y));
    }
  }
  return out;
}

/** 2×2 4面図シートの象限配置 [[上部, 横], [正面, 背面]] (col, row) */
export const FOUR_VIEW_LAYOUT = [
  { name: 'top', col: 0, row: 0 },
  { name: 'side', col: 1, row: 0 },
  { name: 'front', col: 0, row: 1 },
  { name: 'back', col: 1, row: 1 },
];

/**
 * 2×2 4面図シートの各ビューの外接矩形
 * 画像を縦横2等分した各象限で、不透明部分の外接矩形を測る（シート座標）。
 * 灯火マスクなど、4面図と同じ配置の画像を同じ矩形で切り出すためにも使う。
 * @param {{ width: number, height: number, data: Uint8Array }} sheet [[TOP, SIDE], [FRONT, BACK]] シート
 * @returns {{ top: object, side: object, front: object, back: object }} ビューごとの矩形 { x, y, width, height }
 * @throws 画像の幅・高さが奇数、または不透明ピクセルの無い象限がある場合
 */
export function measureFourViewRects(sheet) {
  if (sheet.width % 2 !== 0 || sheet.height % 2 !== 0) {
    throw new Error(`4面図シートの幅・高さは偶数である必要があります: ${sheet.width}x${sheet.height}`);
  }
  const cellW = sheet.width / 2;
  const cellH = sheet.height / 2;
  const rects = {};
  for (const q of FOUR_VIEW_LAYOUT) {
    const bounds = measureOpaqueBounds(sheet, { x: q.col * cellW, y: q.row * cellH, width: cellW, height: cellH });
    if (!bounds) {
      throw new Error(`4面図シートの ${q.name} 象限に不透明ピクセルがありません`);
    }
    rects[q.name] = bounds;
  }
  return rects;
}

/**
 * 2×2 4面図シートの分割
 * 画像を縦横2等分した各象限から、不透明部分の外接矩形でビューを切り出す。
 * 外部提供画像のサイズ・セル内配置が可変でも、寸法を画像から一意に決めるため。
 * @param {{ width: number, height: number, data: Uint8Array }} sheet [[TOP, SIDE], [FRONT, BACK]] シート
 * @returns {{ top: object, side: object, front: object, back: object }} 外接矩形で切り出した各ビュー
 * @throws 画像の幅・高さが奇数、または不透明ピクセルの無い象限がある場合
 */
export function splitFourViewSheet(sheet) {
  const rects = measureFourViewRects(sheet);
  return Object.fromEntries(FOUR_VIEW_LAYOUT.map((q) => [q.name, cropCanvas(sheet, rects[q.name])]));
}

/**
 * 最近傍リサイズ
 * @param canvas 入力
 * @param width 出力幅
 * @param height 出力高さ
 * @returns リサイズ後キャンバス
 */
export function resizeNearest(canvas, width, height) {
  const out = createCanvas(width, height);
  for (let y = 0; y < height; y++) {
    const sy = Math.floor(((y + 0.5) * canvas.height) / height);
    for (let x = 0; x < width; x++) {
      setPixel(out, x, y, getPixel(canvas, Math.floor(((x + 0.5) * canvas.width) / width), sy));
    }
  }
  return out;
}

/**
 * 上部ビュー基準の寸法合わせ (SpriteCook views_to_slices の fit 準拠)
 * 上部ビューの W×L を正とし、高さを H = round(side.height × L / side.width) で求めて、
 * 横を L×H、正面・背面を W×H へ最近傍リサイズする。
 * 各ビューが異なる縮尺で描かれた4面図 (生成AI出力など) も、寸法整合した4面図として取り込むため。
 * @param {{ top: object, side: object, front: object, back: object }} views 外接矩形で切り出し済みのビュー
 * @returns {{ top: object, side: object, front: object, back: object }} top はそのまま、他はリサイズ済み
 */
export function fitViewsToTop(views) {
  const W = views.top.width;
  const L = views.top.height;
  const H = Math.max(1, Math.round((views.side.height * L) / views.side.width));
  return {
    top: views.top,
    side: resizeNearest(views.side, L, H),
    front: resizeNearest(views.front, W, H),
    back: resizeNearest(views.back, W, H),
  };
}

/**
 * UI アイコン用の単一スライス層を逆写像で描画する。
 * @param raw 出力キャンバス
 * @param sheet スライスシート
 * @param params 描画パラメータ
 */
function renderIconSliceLayer(raw, sheet, params) {
  const { z, sliceW, sliceH, outSize, cx, cy, squash, spacing, scale, cosA, sinA } = params;
  const ox = z * sliceW;
  const liftY = Math.round(z * spacing * scale);
  for (let dy = 0; dy < outSize; dy++) {
    for (let dx = 0; dx < outSize; dx++) {
      const sx = dx - cx;
      const sy = (dy - (cy - liftY)) / squash;
      const ix = Math.floor((sx * cosA + sy * sinA) / scale + sliceW / 2);
      const iy = Math.floor((-sx * sinA + sy * cosA) / scale + sliceH / 2);
      if (ix < 0 || iy < 0 || ix >= sliceW || iy >= sliceH) continue;
      const px = getPixel(sheet, ox + ix, iy);
      if (px[3] >= 128) setPixel(raw, dx, dy, px);
    }
  }
}

/**
 * UI アイコンの外周 1px アウトラインを抽出する。
 * @param raw 元のアイコンキャンバス
 * @param outSize キャンバスサイズ
 * @returns アウトライン付きキャンバス
 */
function applyIconOutline(raw, outSize) {
  const outlined = createCanvas(outSize, outSize);
  outlined.data.set(raw.data);
  const outlineCol = [9, 9, 11, 255];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let y = 0; y < outSize; y++) {
    for (let x = 0; x < outSize; x++) {
      if (getPixel(raw, x, y)[3] >= 128) continue;
      if (dirs.some(([dx, dy]) => getPixel(raw, x + dx, y + dy)[3] >= 128)) {
        setPixel(outlined, x, y, outlineCol);
      }
    }
  }
  return outlined;
}

/**
 * UI / HUD アイコン用途限定の斜め俯瞰事前ベイク (仕様 2.3 / 6 / 10.1節)
 * squash = 0.75, spacing = 1.0 で積層し、最後に外周 1px アウトラインを 1 回抽出する。
 * @param sheet スライスシート
 * @param sliceW スライス幅
 * @param sliceH スライス高さ
 * @param sliceCount スライス層数
 * @param outSize 出力サイズ
 * @param angleRad 描画回転角 (rad)
 * @returns ベイク済みアイコンキャンバス
 */
export function bakeUiIconFromSlices(sheet, sliceW, sliceH, sliceCount, outSize = 32, angleRad = -Math.PI / 5) {
  const raw = createCanvas(outSize, outSize);
  const cx = outSize / 2;
  const cy = outSize / 2 + Math.floor(sliceCount * 0.35);
  const maxDim = Math.max(sliceW, sliceH);
  const scale = maxDim > outSize - 6 ? (outSize - 8) / maxDim : 1.0;
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);

  for (let z = 0; z < sliceCount; z++) {
    renderIconSliceLayer(raw, sheet, { z, sliceW, sliceH, outSize, cx, cy, squash: 0.75, spacing: 1.0, scale, cosA, sinA });
  }
  return applyIconOutline(raw, outSize);
}

// ---- scripts/lib/sprite_cook_slicer.mjs（全体） ----

/** 検証レンダリングの落ち影色 (参考実装と同じ) */
const SHADOW_RGBA = [186, 198, 212, 255];
/** 検証レンダリングのアウトライン色 (参考実装と同じ) */
const OUTLINE_RGBA = [24, 28, 36, 255];

/**
 * 偶数丸め (numpy.rint 互換)
 * 0.5 ちょうどを最も近い偶数へ丸める。参考実装と同じ画素を採るため。
 * @param v 値
 * @returns 丸め後の整数
 */
function rint(v) {
  const f = Math.floor(v);
  const d = v - f;
  if (d > 0.5) return f + 1;
  if (d < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}

/**
 * 不透明判定
 * @param canvas キャンバス
 * @param x X座標
 * @param y Y座標
 * @returns 不透明なら true
 */
function opaque(canvas, x, y) {
  return getPixel(canvas, x, y)[3] > 0;
}

/**
 * 透過率 5% 超のキャンバスに対してアルファ値を 0/255 に二値化する。
 * @param canvas 入力キャンバス
 * @param out 出力キャンバス
 * @returns 二値化した場合は true
 */
function tryBinarizeAlpha(canvas, out) {
  let transparent = 0;
  for (let i = 3; i < canvas.data.length; i += 4) if (canvas.data[i] < 128) transparent++;
  if (transparent / (canvas.width * canvas.height) <= 0.05) return false;
  for (let i = 3; i < out.data.length; i += 4) out.data[i] = out.data[i] >= 128 ? 255 : 0;
  return true;
}

/**
 * 四隅の中央値背景色を取得する。
 * @param canvas キャンバス
 * @returns 背景 RGB 3要素
 */
function estimateCornerBg(canvas) {
  const { width: w, height: h } = canvas;
  const corners = [getPixel(canvas, 0, 0), getPixel(canvas, w - 1, 0), getPixel(canvas, 0, h - 1), getPixel(canvas, w - 1, h - 1)];
  return [0, 1, 2].map((c) => {
    const v = corners.map((p) => p[c]).sort((a, b) => a - b);
    return (v[1] + v[2]) / 2;
  });
}

/**
 * 背景除去
 * 既に透過している画像 (α<128 が 5% 超) は α を 0/255 に二値化する。
 * 不透明な単色背景は、四隅の中央値色に近い画素を外周から塗りつぶして透過する (内側のハイライトは残す)。
 * @param canvas 入力シート
 * @param tol 背景色との許容差 (各チャンネルの最大差)
 * @returns 背景除去後キャンバス
 */
export function removeBackground(canvas, tol = 28) {
  const { width: w, height: h } = canvas;
  const out = createCanvas(w, h);
  out.data.set(canvas.data);
  if (tryBinarizeAlpha(canvas, out)) return out;

  const bg = estimateCornerBg(canvas);
  const bgMask = new Uint8Array(w * h);
  const queue = [];
  /**
   * 背景色に近い外周接続画素をキューへ追加する。
   * @param x X座標
   * @param y Y座標
   */
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h || bgMask[y * w + x]) return;
    const p = getPixel(canvas, x, y);
    if (Math.max(Math.abs(p[0] - bg[0]), Math.abs(p[1] - bg[1]), Math.abs(p[2] - bg[2])) > tol) return;
    bgMask[y * w + x] = 1;
    queue.push(x, y);
  };
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  for (let i = 0; i < queue.length; i += 2) {
    const x = queue[i];
    const y = queue[i + 1];
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
  for (let i = 0; i < w * h; i++) out.data[i * 4 + 3] = bgMask[i] ? 0 : 255;
  return out;
}

const DIRS_8 = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]];

/**
 * 外周にある暗色輪郭画素を検出しマスクを返す。
 * @param view ビュー
 * @param dark 暗色上限
 * @returns 輪郭マスク配列
 */
function findDarkOutlineMask(view, dark) {
  const { width: w, height: h } = view;
  const line = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!opaque(view, x, y)) continue;
      const edge = DIRS_8.some(([dx, dy]) => !opaque(view, x + dx, y + dy));
      const p = getPixel(view, x, y);
      if (edge && (p[0] + p[1] + p[2]) / 3 < dark) line[y * w + x] = 1;
    }
  }
  return line;
}

/**
 * 輪郭マスク位置を隣接する非輪郭内側色で置き換える。
 * @param view 元ビュー
 * @param out 出力ビュー
 * @param line 輪郭マスク
 * @param x X座標
 * @param y Y座標
 */
function replaceWithInnerColor(view, out, line, x, y) {
  const { width: w, height: h } = view;
  for (const [dx, dy] of DIRS_8) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx >= 0 && ny >= 0 && nx < w && ny < h && opaque(view, nx, ny) && !line[ny * w + nx]) {
      setPixel(out, x, y, getPixel(view, nx, ny));
      return;
    }
  }
}

/**
 * 1px 暗色輪郭の内側色への置換
 * 外周 (8 近傍のいずれかが空白) にある暗い画素 (RGB 平均 < dark) を、輪郭でない内側の隣接画素の色で塗り替える。
 * 画素を削除しないためシルエット寸法は変わらない。輪郭はスライスごとではなく完成後に 1 回だけ描くため。
 * @param view ビュー
 * @param dark 暗色とみなす RGB 平均の上限 (0 で無効)
 * @returns 置換後のビュー
 */
export function stripDarkOutline(view, dark = 70) {
  if (dark <= 0) return view;
  const { width: w, height: h } = view;
  const line = findDarkOutlineMask(view, dark);
  const out = createCanvas(w, h);
  out.data.set(view.data);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (line[y * w + x]) replaceWithInnerColor(view, out, line, x, y);
    }
  }
  return out;
}

/**
 * ビュー行の色列 (参考実装 _edge_row)
 * 行の不透明範囲外の添字は範囲端の色で補う。
 * @param view ビュー
 * @param row 行番号
 * @param length 出力配列長
 * @returns length 個の RGB、行が空なら null
 */
function edgeRow(view, row, length) {
  let first = -1;
  let last = -1;
  for (let x = 0; x < view.width; x++) {
    if (opaque(view, x, row)) {
      if (first < 0) first = x;
      last = x;
    }
  }
  if (first < 0) return null;
  return Array.from({ length }, (_, i) => getPixel(view, Math.min(Math.max(i, first), last), row).slice(0, 3));
}

/**
 * 左右反転
 * @param view ビュー
 * @returns 左右反転後のビュー
 */
function mirrorX(view) {
  const out = createCanvas(view.width, view.height);
  for (let y = 0; y < view.height; y++) {
    for (let x = 0; x < view.width; x++) setPixel(out, x, y, getPixel(view, view.width - 1 - x, y));
  }
  return out;
}

/**
 * 指定方向へ占有セルが続く距離を数える。
 * @param occ 占有配列
 * @param L 奥行
 * @param W 幅
 * @param x 開始 X
 * @param y 開始 Y
 * @param dx X方向ステップ
 * @param dy Y方向ステップ
 * @returns 空白までの距離
 */
function countOccRun(occ, L, W, x, y, dx, dy) {
  let dist = 1;
  while (x + dx * dist >= 0 && x + dx * dist < W && y + dy * dist >= 0 && y + dy * dist < L && occ[(y + dy * dist) * W + (x + dx * dist)]) {
    dist++;
  }
  return dist;
}

/**
 * 4 方向の距離配列から最小距離の面インデックスを返す。
 * @param d 4方向距離配列
 * @returns 最小面インデックス
 */
function pickMinFaceIndex(d) {
  let f = 0;
  for (let i = 1; i < 4; i++) if (d[i] < d[f]) f = i;
  return f;
}

/**
 * スライス内の空白までの 4 方向距離と最寄り面
 * face: 0=左(-x) 1=右(+x) 2=後(-y) 3=前(+y)。同距離は参考実装 (argmin) と同じく若い番号を採る。
 * @param occ 占有配列
 * @param L 奥行
 * @param W 幅
 * @returns 最寄り面と深さ配列
 */
function faceDistances(occ, L, W) {
  const face = new Uint8Array(L * W);
  const depth = new Int32Array(L * W);
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < W; x++) {
      if (!occ[y * W + x]) continue;
      const d = [countOccRun(occ, L, W, x, y, -1, 0), countOccRun(occ, L, W, x, y, 1, 0), countOccRun(occ, L, W, x, y, 0, -1), countOccRun(occ, L, W, x, y, 0, 1)];
      const f = pickMinFaceIndex(d);
      face[y * W + x] = f;
      depth[y * W + x] = d[f];
    }
  }
  return { face, depth };
}

/**
 * 1 層分の占有マスク行を埋める。
 * @param o 出力占有マスク
 * @param top 上面ビュー
 * @param front 正面ビュー
 * @param back 反転済み背面ビュー
 * @param dims 寸法 [W, y, r]
 */
function fillOccupancyRow(o, top, front, back, dims) {
  const [W, y, r] = dims;
  for (let x = 0; x < W; x++) {
    if (opaque(top, x, y) && (opaque(front, x, r) || opaque(back, x, r))) o[y * W + x] = 1;
  }
}

/**
 * 各高さ z の 2D 占有マスクを構築する。
 * @param top 上面ビュー
 * @param side 側面ビュー
 * @param front 正面ビュー
 * @param back 反転済み背面ビュー
 * @param dims 寸法配列 [W, L, H]
 * @returns z ごとの占有マスク配列
 */
function buildOccupancyLayers(top, side, front, back, dims) {
  const [W, L, H] = dims;
  const occ = [];
  for (let z = 0; z < H; z++) {
    const r = H - 1 - z;
    const o = new Uint8Array(L * W);
    for (let y = 0; y < L; y++) {
      if (opaque(side, L - 1 - y, r)) fillOccupancyRow(o, top, front, back, [W, y, r]);
    }
    occ.push(o);
  }
  return occ;
}

/**
 * 指定座標の上層が占有されているか安全に判定する。
 * @param above 上層占有マスク
 * @param W 幅
 * @param L 奥行
 * @param nx X座標
 * @param ny Y座標
 * @returns 範囲内かつ占有なら true
 */
function isAboveOccupied(above, W, L, nx, ny) {
  return ny >= 0 && nx >= 0 && ny < L && nx < W && above[ny * W + nx] !== 0;
}

/**
 * 2px 以内の近傍に上層占有セルが存在するか判定する。
 * @param above 上層占有マスク
 * @param W 幅
 * @param L 奥行
 * @param x X座標
 * @param y Y座標
 * @returns 近傍にあれば true
 */
function hasNearAboveVoxel(above, W, L, x, y) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (isAboveOccupied(above, W, L, x + dx, y + dy)) return true;
    }
  }
  return false;
}

/**
 * カービング対象ボクセルの RGB 色を解決する。
 * @param ctx 層コンテキスト
 * @param x X座標
 * @param y Y座標
 * @param z Z座標
 * @returns RGB 3要素配列
 */
function resolveCarvedVoxelRgb(ctx, x, y, z) {
  const { W, L, H, top, sheet, above, face, depth, sideRow, backRow, frontRow, shade, factor } = ctx;
  const i = y * W + x;
  const steep = !above[i] && depth[i] <= 2 && hasNearAboveVoxel(above, W, L, x, y);
  let rgb;
  if (!above[i] && !steep) {
    rgb = getPixel(top, x, y).slice(0, 3);
  } else if (above[i] && depth[i] > 2 && z + 1 < H && getPixel(sheet, (z + 1) * W + x, y)[3] > 0) {
    rgb = getPixel(sheet, (z + 1) * W + x, y).slice(0, 3);
  } else {
    rgb = pickFaceRowColor(face[i], x, y, top, sideRow, backRow, frontRow);
  }
  if (shade && (above[i] || steep) && depth[i] <= 2) {
    return rgb.map((c) => Math.min(255, Math.max(0, Math.trunc(c * factor))));
  }
  return rgb;
}

/**
 * 最寄り面に対応するエッジ行の色を返す。
 * @param f 面番号
 * @param x X座標
 * @param y Y座標
 * @param top 上面ビュー
 * @param sideRow 側面行
 * @param backRow 背面行
 * @param frontRow 正面行
 * @returns RGB 3要素配列
 */
function pickFaceRowColor(f, x, y, top, sideRow, backRow, frontRow) {
  if (f < 2 && sideRow) return sideRow[y];
  if (f === 2 && backRow) return backRow[x];
  if (f === 3 && frontRow) return frontRow[x];
  return getPixel(top, x, y).slice(0, 3);
}

/**
 * 1 層分のボクセルを着色してシートへ書き込む。
 * @param o 占有マスク
 * @param ctx 層コンテキスト
 * @param z Z座標
 */
function paintCarvedLayer(o, ctx, z) {
  const { W, L, sheet } = ctx;
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < W; x++) {
      if (!o[y * W + x]) continue;
      const rgb = resolveCarvedVoxelRgb(ctx, x, y, z);
      setPixel(sheet, z * W + x, y, [rgb[0], rgb[1], rgb[2], 255]);
    }
  }
}

/**
 * Visual-Hull カービングと着色 (参考実装 carve 準拠)
 *
 * - 立体: top が不透明 かつ side の行が不透明 かつ (front または左右反転した back) の行が不透明
 * - 上が空いているボクセルは上面図の色、ただし上 2px 以内に段差がある外周 2px は側面扱い
 * - 覆われたボクセルは最寄り面 (左右=side、後=back、前=front) の同じ行の色、内部は直上スライスの色
 * - shade>0 では側面・段差の外周 2px を低いスライスほど暗くする
 * @param views top / side / front / back ビュー
 * @param options オプション
 * @returns 地面スライスが左端の横一列シート
 */
export function carveSlices(views, options = {}) {
  const shade = options.shade ?? 0.2;
  const { top, side, front } = views;
  const W = top.width;
  const L = top.height;
  const H = side.height;
  const back = mirrorX(views.back);
  const occ = buildOccupancyLayers(top, side, front, back, [W, L, H]);

  const sheet = createCanvas(W * H, L);
  const covered = new Uint8Array(L * W);
  for (let z = H - 1; z >= 0; z--) {
    const r = H - 1 - z;
    const o = occ[z];
    const above = covered.slice();
    for (let i = 0; i < o.length; i++) covered[i] |= o[i];
    if (!o.some((v) => v)) continue;

    const { face, depth } = faceDistances(o, L, W);
    const sideRow = edgeRow(side, r, L).reverse();
    const backRow = edgeRow(back, r, W);
    const frontRow = edgeRow(front, r, W);
    const factor = 1 - shade * (1 - z / Math.max(H - 1, 1)) - shade * 0.4;
    paintCarvedLayer(o, { W, L, H, top, sheet, above, face, depth, sideRow, backRow, frontRow, shade, factor }, z);
  }
  return { sheet, sliceW: W, sliceH: L, sliceCount: H };
}

/**
 * 1 スライスの占有マスク
 * @param slices スライス情報
 * @param z 層インデックス
 * @returns 占有マスク配列
 */
function sliceMask(slices, z) {
  const { sheet, sliceW: w, sliceH: h } = slices;
  const m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = getPixel(sheet, z * w + x, y)[3] > 0 ? 1 : 0;
  return m;
}

/**
 * 2×2 ブロックに含まれるセルをマークする。
 * @param m 占有マスク
 * @param w 幅
 * @param h 高さ
 * @returns 2×2 ブロックマスク
 */
function markSolid2x2Blocks(m, w, h) {
  const block = new Uint8Array(w * h);
  for (let y = 0; y + 1 < h; y++) {
    for (let x = 0; x + 1 < w; x++) {
      if (m[y * w + x] && m[y * w + x + 1] && m[(y + 1) * w + x] && m[(y + 1) * w + x + 1]) {
        block[y * w + x] = block[y * w + x + 1] = block[(y + 1) * w + x] = block[(y + 1) * w + x + 1] = 1;
      }
    }
  }
  return block;
}

/**
 * 開始位置から連結成分を探索し、2×2 ブロックを含むか判定する。
 * @param m 占有マスク
 * @param block 2×2 ブロックマスク
 * @param seen 訪問済み配列
 * @param start 開始インデックス
 * @param w 幅
 * @param h 高さ
 * @returns 2×2 ブロックを含めば true
 */
function exploreComponentHasBlock(m, block, seen, start, w, h) {
  const stack = [start];
  seen[start] = 1;
  let solid = false;
  while (stack.length > 0) {
    const i = stack.pop();
    if (block[i]) solid = true;
    const x = i % w;
    const y = (i - x) / w;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const j = ny * w + nx;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h && m[j] && !seen[j]) {
        seen[j] = 1;
        stack.push(j);
      }
    }
  }
  return solid;
}

/**
 * 2×2 ブロックを含まない部品 (1px の柱・ロープ・アンテナ) の判定
 * @param m 占有マスク
 * @param w 幅
 * @param h 高さ
 * @returns そのスライスに細い部品があるか
 */
function hasThinPart(m, w, h) {
  const block = markSolid2x2Blocks(m, w, h);
  const seen = new Uint8Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (!m[start] || seen[start]) continue;
    if (!exploreComponentHasBlock(m, block, seen, start, w, h)) return true;
  }
  return false;
}

/**
 * 回転でちらつく細い部品のスライス範囲検出 (参考実装 thin_runs)
 * 2×2 ブロックを含まない連結部品が minRun スライス以上続く範囲を返す。
 * 描画時は回転したスライスを画素ごとにサンプリングするため、1px の部品は角度によって消えたり現れたりする。
 * @param {{ sheet: object, sliceW: number, sliceH: number, sliceCount: number }} slices
 * @param {number} [minRun=3]
 * @returns {Array<[number, number]>} [開始 z, 終了 z] の一覧
 */
export function findThinRuns(slices, minRun = 3) {
  const thin = [];
  for (let z = 0; z < slices.sliceCount; z++) thin.push(hasThinPart(sliceMask(slices, z), slices.sliceW, slices.sliceH));
  const runs = [];
  let start = -1;
  thin.push(false);
  thin.forEach((t, z) => {
    if (t && start < 0) start = z;
    else if (!t && start >= 0) {
      if (z - start >= minRun) runs.push([start, z - 1]);
      start = -1;
    }
  });
  return runs;
}

/**
 * 回転・squash・持ち上げしたスライスを逆写像でサンプリングする
 * @param target 描画先キャンバス
 * @param sample スライス座標の色 (範囲外・空は null)
 * @param geom 変換パラメータ
 */
function blitRotated(target, sample, geom) {
  const { cx, baseY, squash, ca, sa, w, h } = geom;
  for (let yy = 0; yy < target.height; yy++) {
    const dy = (yy - baseY) / squash;
    for (let xx = 0; xx < target.width; xx++) {
      const dx = xx - cx;
      const sx = rint(dx * ca + dy * sa + (w - 1) * 0.5);
      const sy = rint(-dx * sa + dy * ca + (h - 1) * 0.5);
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
      const px = sample(sx, sy);
      if (px) setPixel(target, xx, yy, px);
    }
  }
}

/**
 * レンダリング済みスタック本体の外周 1px にアウトラインを描く。
 * @param canvas 出力キャンバス
 * @param body 本体キャンバス
 */
function drawStackOutline(canvas, body) {
  const cw = body.width;
  const ch = body.height;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (opaque(body, x, y)) continue;
      if (opaque(body, x - 1, y) || opaque(body, x + 1, y) || opaque(body, x, y - 1) || opaque(body, x, y + 1)) {
        setPixel(canvas, x, y, OUTLINE_RGBA);
      }
    }
  }
}

/**
 * 全スライスの接地投影をずらして落ち影を描く。
 * @param canvas 出力キャンバス
 * @param slices スライス情報
 * @param geom 変換パラメータ
 * @param cx 中心 X
 * @param baseY 基準 Y
 */
function drawStackShadow(canvas, slices, geom, cx, baseY) {
  const { sliceW: w, sliceH: h, sliceCount: n } = slices;
  const foot = new Uint8Array(w * h);
  for (let z = 0; z < n; z++) {
    const m = sliceMask(slices, z);
    for (let i = 0; i < m.length; i++) foot[i] |= m[i];
  }
  blitRotated(canvas, (x, y) => (foot[y * w + x] ? SHADOW_RGBA : null), { ...geom, cx: cx + 2, baseY: baseY + 3 });
}

/**
 * レンダリング済み本体を出力キャンバスへ合成する。
 * @param canvas 出力キャンバス
 * @param body 本体キャンバス
 */
function compositeBodyCanvas(canvas, body) {
  for (let y = 0; y < body.height; y++) {
    for (let x = 0; x < body.width; x++) {
      const p = getPixel(body, x, y);
      if (p[3] > 0) setPixel(canvas, x, y, p);
    }
  }
}

/**
 * スタックの検証用 1 倍画像レンダリング (参考実装 render_stack_image 準拠)
 * 各スライスを中心 ((w-1)/2, (h-1)/2) で回転 → 縦に squash → round(z × spacing) 持ち上げ、最近傍で描く。
 * 落ち影 (全スライスの接地投影を +2,+3 ずらす) を先に描き、アウトラインは完成したスタックの外周に 1 回だけ描く。
 * @param slices スライス情報
 * @param angleDeg 回転角 [度]。0 で前方が下
 * @param options 描画オプション
 * @returns レンダリング結果キャンバス
 */
export function renderStackImage(slices, angleDeg, options = {}) {
  const { squash = 0.75, spacing = 1, shadow = true, outline = true } = options;
  const { sliceW: w, sliceH: h, sliceCount: n, sheet } = slices;
  const diag = Math.ceil(Math.hypot(w, h)) + 8;
  const liftMax = Math.ceil((n - 1) * spacing);
  const cw = diag + 12;
  const ch = Math.ceil(diag * squash) + liftMax + 16;
  const cx = Math.floor(cw / 2);
  const baseY = ch - Math.ceil((diag * squash) / 2) - 6;
  const rad = (angleDeg * Math.PI) / 180;
  const geom = { squash, ca: Math.cos(rad), sa: Math.sin(rad), w, h };

  const canvas = createCanvas(cw, ch);
  if (shadow) drawStackShadow(canvas, slices, geom, cx, baseY);

  const body = createCanvas(cw, ch);
  for (let z = 0; z < n; z++) {
    const lift = Math.round(z * spacing);
    blitRotated(
      body,
      (x, y) => {
        const p = getPixel(sheet, z * w + x, y);
        return p[3] > 0 ? p : null;
      },
      { ...geom, cx, baseY: baseY - lift },
    );
  }

  if (outline) drawStackOutline(canvas, body);
  compositeBodyCanvas(canvas, body);
  return canvas;
}


// ---- scripts/lib/sprite_source.mjs（抜粋。legacy スライサーは blueprint 専用のため対象外） ----

/** スライサーの種類 */
export const SLICERS = ['legacy', 'cook'];

/**
 * 正の数か
 * @param v 値
 * @returns 正の有限数なら true
 */
export function isPositive(v) {
  return typeof v === 'number' && Number.isFinite(v) && v > 0;
}

/**
 * 描画枠の検証
 * @param {unknown} frame <id>.json の sprite.frame
 * @returns {{ sliceW: number, sliceH: number, sliceCount: number, zOffset: number } | null}
 */
export function resolveFrame(frame) {
  if (frame === undefined || frame === null) return null;
  const { sliceW, sliceH, sliceCount, zOffset = 0 } = frame;
  if (![sliceW, sliceH, sliceCount].every((v) => Number.isInteger(v) && v > 0) || !Number.isInteger(zOffset) || zOffset < 0) {
    throw new Error(`sprite.frame が不正です: ${JSON.stringify(frame)}`);
  }
  return { sliceW, sliceH, sliceCount, zOffset };
}

/**
 * 表示サイズ上書きの検証
 * @param {unknown} display <id>.json の display（widthMeters / lengthMeters / heightMeters の任意の組）
 * @returns {Record<string, number> | null}
 */
export function resolveDisplay(display) {
  if (display === undefined || display === null) return null;
  const entries = Object.entries(display);
  const allowed = ['widthMeters', 'lengthMeters', 'heightMeters'];
  if (entries.length === 0 || entries.some(([k, v]) => !allowed.includes(k) || !isPositive(v))) {
    throw new Error(`display が不正です（widthMeters / lengthMeters / heightMeters に正の数を指定）: ${JSON.stringify(display)}`);
  }
  return Object.fromEntries(entries);
}

/**
 * <id>.json からスプライト設定を確定する
 * @param category カテゴリ（ディレクトリ名）
 * @param json <id>.json の内容（無ければ undefined）
 * @returns 確定したスプライト設定
 */
export function resolveSpriteConfig(category, json) {
  const sprite = json?.sprite ?? {};
  const slicer = sprite.slicer ?? 'cook';
  if (!SLICERS.includes(slicer)) {
    throw new Error(`sprite.slicer は ${SLICERS.join(' / ')} のいずれかです: ${slicer}`);
  }
  return {
    category,
    slicer,
    shade: sprite.shade ?? 0.2,
    frame: resolveFrame(sprite.frame),
    generateDamaged: Boolean(sprite.generateDamaged),
    bakeUiIcon: Boolean(sprite.bakeUiIcon),
    hasOutline: Boolean(sprite.hasOutline),
    display: resolveDisplay(json?.display),
    credit: json?.credit ?? null,
  };
}

/**
 * 1 層分のスライスを描画枠キャンバスへコピーする。
 * @param slices 外接範囲のスライス
 * @param out 出力キャンバス
 * @param frame 描画枠
 * @param padX X余白
 * @param padY Y余白
 * @param z 層インデックス
 */
function copySliceLayerToFrame(slices, out, frame, padX, padY, z) {
  for (let y = 0; y < slices.sliceH; y++) {
    for (let x = 0; x < slices.sliceW; x++) {
      const px = getPixel(slices.sheet, z * slices.sliceW + x, y);
      if (px[3] > 0) setPixel(out, (z + frame.zOffset) * frame.sliceW + padX + x, padY + y, px);
    }
  }
}

/**
 * スライスシートの描画枠への配置
 * 立体を XY は描画枠の中央、Z は frame.zOffset 層目から積む。
 * @param slices 外接範囲のスライス
 * @param frame 描画枠
 * @returns 描画枠へ配置済みのスライス情報
 */
export function placeSlicesInFrame(slices, frame) {
  if (slices.sliceW > frame.sliceW || slices.sliceH > frame.sliceH || slices.sliceCount + frame.zOffset > frame.sliceCount) {
    throw new Error(
      `立体 ${slices.sliceW}x${slices.sliceH}x${slices.sliceCount} が描画枠 frame ${frame.sliceW}x${frame.sliceH}x${frame.sliceCount} (zOffset ${frame.zOffset}) に収まりません`,
    );
  }
  const padX = Math.floor((frame.sliceW - slices.sliceW) / 2);
  const padY = Math.floor((frame.sliceH - slices.sliceH) / 2);
  const out = createCanvas(frame.sliceW * frame.sliceCount, frame.sliceH);
  for (let z = 0; z < slices.sliceCount; z++) {
    copySliceLayerToFrame(slices, out, frame, padX, padY, z);
  }
  return { sheet: out, sliceW: frame.sliceW, sliceH: frame.sliceH, sliceCount: frame.sliceCount };
}

/**
 * 2×2 4面図からのスライス生成
 * @param {{ width: number, height: number, data: Uint8Array }} sheet 4面図シート
 * @param {ReturnType<typeof resolveSpriteConfig>} config スプライト設定
 * @returns {{ sheet: object, sliceW: number, sliceH: number, sliceCount: number }}
 */
export function buildSlicesFromSheet(sheet, config) {
  const { slices } = carveRawSlices(sheet, config);
  return config.frame ? placeSlicesInFrame(slices, config.frame) : slices;
}

/**
 * 4面図から外接範囲のスライスと、各ビューの切り出し矩形 (シート座標) とビュー (縮尺合わせ後) を求める
 * @param sheet 4面図シート
 * @param config スプライト設定
 * @returns スライスとビュー矩形情報
 */
export function carveRawSlices(sheet, config) {
  if (config.slicer === 'legacy') {
    // legacy は blueprint から書き出したソース専用（スキルでは扱わない。リポジトリの npm run assets:generate で取り込む）
    throw new Error('sprite.slicer "legacy" はスキルでは扱いません（新規ソースは cook）');
  }
  const opaqueSheet = removeBackground(sheet);
  const rects = measureFourViewRects(opaqueSheet);
  const views = fitViewsToTop(splitFourViewSheet(opaqueSheet));
  const clean = Object.fromEntries(Object.entries(views).map(([k, v]) => [k, stripDarkOutline(v)]));
  return { slices: carveSlices(clean, { shade: config.shade }), rects, views, backMirrored: true };
}

/** 灯火マスクの色分け（各チャンネルのしきい値） */
export const LIGHT_HI = 200;

export const LIGHT_LO = 80;

/** 自動で求める前照灯・尾灯の位置（幅に対する左右の割合と、高さに対する割合） */
export const DEFAULT_LIGHT_SIDES = [0.2, 0.8];

export const DEFAULT_LIGHT_HEIGHT = 0.35;

/** 自動で求める回転灯の大きさ（幅・全長に対する割合と、屋根の上に載せる層数） */
export const DEFAULT_SIREN_WIDTH = 0.35;

export const DEFAULT_SIREN_LENGTH = 0.1;

export const DEFAULT_SIREN_LAYERS = 2;

/**
 * 灯火マスクの画素の種類
 * 黄 (R・G 高、B 低) = ヘッドライト、赤 (R 高、G・B 低) = テールライト（ブレーキランプ）、
 * 青 (B 高、R・G 低) = 回転灯（点滅）、マゼンタ (R・B 高、G 低) = 回転灯（回転）。
 * @param {ArrayLike<number>} rgba 画素
 * @returns {'head' | 'tail' | 'sirenFlash' | 'sirenRotate' | null} 種類（対象外・半透明は null）
 */
export function classifyLightColor(rgba) {
  const [r, g, b, a] = rgba;
  if (a < 128) return null;
  if (r >= LIGHT_HI && g >= LIGHT_HI && b <= LIGHT_LO) return 'head';
  if (r >= LIGHT_HI && g <= LIGHT_LO && b <= LIGHT_LO) return 'tail';
  if (b >= LIGHT_HI && r <= LIGHT_LO && g <= LIGHT_LO) return 'sirenFlash';
  if (r >= LIGHT_HI && b >= LIGHT_HI && g <= LIGHT_LO) return 'sirenRotate';
  return null;
}

/**
 * ボクセル 1 個の範囲（半開区間）
 * @param x X座標
 * @param y Y座標
 * @param z Z座標
 * @param top 上面ビュー由来か
 * @returns ボクセル境界ボックス
 */
export function voxelBox(x, y, z, top = false) {
  return { x0: x, x1: x + 1, y0: y, y1: y + 1, z0: z, z1: z + 1, top };
}

/**
 * 側面ビューの 1 画素から左右両側面で最初に当たるボクセルを収集する。
 * @param solid 占有判定
 * @param W 幅
 * @param y Y座標
 * @param z Z座標
 * @returns 当たったボクセル配列
 */
function collectSideSurfaceVoxels(solid, W, y, z) {
  const out = [];
  for (let x = W - 1; x >= 0; x--) {
    if (solid(x, y, z)) {
      out.push(voxelBox(x, y, z));
      break;
    }
  }
  for (let x = 0; x < W; x++) {
    if (solid(x, y, z)) {
      out.push(voxelBox(x, y, z));
      break;
    }
  }
  return out;
}

/**
 * ビュー上の 1 画素が写す立体の表面のボクセル（ボクセル座標。x=0 が右側面、y=L-1 が前方、z=0 が接地）
 * 上面図は真上から、正面図は前から、背面図は後ろから、側面図は左右両側から視線を飛ばし、最初に当たったボクセルを返す。
 * @param solid 占有判定
 * @param dims 外接寸法
 * @param name ビュー
 * @param u ビュー上の列
 * @param v ビュー上の行
 * @param backMirrored 背面図が後ろから見た絵（左右反転）か
 * @returns 当たったボクセル（当たらなければ空）
 */
export function surfaceVoxels(solid, dims, name, u, v, backMirrored) {
  const { W, L, H } = dims;
  if (name === 'top') {
    for (let z = H - 1; z >= 0; z--) if (solid(u, v, z)) return [voxelBox(u, v, z, true)];
    return [];
  }
  const z = H - 1 - v;
  if (name === 'front') return scanSurfaceY(solid, u, z, L - 1, -1, L);
  if (name === 'back') return scanSurfaceY(solid, backMirrored ? W - 1 - u : u, z, 0, 1, L);
  return collectSideSurfaceVoxels(solid, W, L - 1 - u, z);
}

/**
 * Y 軸方向に走査して最初に当たる表面ボクセルを返す。
 * @param solid 占有判定
 * @param x X座標
 * @param z Z座標
 * @param startY 開始 Y
 * @param step 進行方向
 * @param L 奥行
 * @returns 当たったボクセル配列
 */
function scanSurfaceY(solid, x, z, startY, step, L) {
  for (let y = startY; y >= 0 && y < L; y += step) {
    if (solid(x, y, z)) return [voxelBox(x, y, z)];
  }
  return [];
}

/**
 * 接している（重なる・辺や角で触れる）範囲を 1 灯にまとめる
 * @param boxes ボクセル配列
 * @returns 灯ごとのボクセル配列
 */
export function clusterBoxes(boxes) {
  const parent = boxes.map((_, i) => i);
  /**
   * Union-Find の根インデックスを返す。
   * @param i 要素インデックス
   * @returns 根インデックス
   */
  const find = (i) => {
    let r = i;
    while (parent[r] !== r) r = parent[r];
    return r;
  };
  /**
   * 2 つのボクセル箱が接しているか判定する。
   * @param a 箱 A
   * @param b 箱 B
   * @returns 接していれば true
   */
  const touching = (a, b) => ['x', 'y', 'z'].every((k) => a[`${k}0`] <= b[`${k}1`] && b[`${k}0`] <= a[`${k}1`]);
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (touching(boxes[i], boxes[j])) parent[find(j)] = find(i);
    }
  }
  const groups = new Map();
  boxes.forEach((b, i) => {
    const r = find(i);
    groups.set(r, [...(groups.get(r) ?? []), b]);
  });
  return [...groups.values()];
}

/**
 * 列 (x, y) の最上段のボクセルの z（空の列は -1）
 * @param solid 占有判定
 * @param x X座標
 * @param y Y座標
 * @param H 高さ
 * @returns 最上段の z（空なら -1）
 */
export function columnTop(solid, x, y, H) {
  for (let z = H - 1; z >= 0; z--) if (solid(x, y, z)) return z;
  return -1;
}

/**
 * ボクセル配列の指定軸における最小・最大範囲を返す。
 * @param list ボクセル配列
 * @param k 軸名 ('x' | 'y' | 'z')
 * @returns [最小, 最大]
 */
function boxAxisSpan(list, k) {
  return [Math.min(...list.map((b) => b[`${k}0`])), Math.max(...list.map((b) => b[`${k}1`]))];
}

/**
 * 周囲リング上の有効セルであれば屋根高さを収集配列へ追加する。
 * @param ring 収集配列
 * @param solid 占有判定
 * @param dims 外接寸法
 * @param x X座標
 * @param y Y座標
 */
function pushRoofRingHeight(ring, solid, dims, x, y) {
  if (x < 0 || y < 0 || x >= dims.W || y >= dims.L) return;
  const z = columnTop(solid, x, y, dims.H);
  if (z >= 0) ring.push(z);
}

/**
 * 上面図で塗られた灯の周囲 1px の屋根高さ（中央値）から灯の下端 z0 を求める。
 * @param tops 上面由来ボクセル配列
 * @param solid 占有判定
 * @param dims 外接寸法
 * @param z0 現在の下端 z
 * @returns 補正後の下端 z0
 */
function resolveTopLightZ0(tops, solid, dims, z0) {
  const [tx0, tx1] = boxAxisSpan(tops, 'x');
  const [ty0, ty1] = boxAxisSpan(tops, 'y');
  const zTop = Math.max(...tops.map((b) => b.z0));
  const ring = [];
  for (let y = ty0 - 1; y <= ty1; y++) {
    for (let x = tx0 - 1; x <= tx1; x++) {
      if (x < tx0 || x >= tx1 || y < ty0 || y >= ty1) {
        pushRoofRingHeight(ring, solid, dims, x, y);
      }
    }
  }
  ring.sort((a, b) => a - b);
  const roof = ring.length > 0 ? ring[Math.floor(ring.length / 2)] : zTop;
  return Math.min(z0, roof < zTop ? roof + 1 : zTop);
}

/**
 * 灯 1 つの範囲（外接直方体）
 * 上面図だけで塗った灯は厚みが分からないため、塗った範囲のすぐ外側の屋根の高さ（中央値）を求め、
 * 灯の上面からその屋根の 1 層上までを灯の範囲とする（屋根と同じ高さなら 1 層）。描かれた灯の上に箱を積み上げないため。
 * @param boxes 灯のボクセル
 * @param solid 占有判定
 * @param dims 外接寸法
 * @returns 外接直方体 { x0, x1, y0, y1, z0, z1 }
 */
export function lightBounds(boxes, solid, dims) {
  const [x0, x1] = boxAxisSpan(boxes, 'x');
  const [y0, y1] = boxAxisSpan(boxes, 'y');
  let [z0, z1] = boxAxisSpan(boxes, 'z');
  const tops = boxes.filter((b) => b.top);
  if (tops.length > 0) z0 = resolveTopLightZ0(tops, solid, dims, z0);
  return { x0, x1, y0, y1, z0, z1 };
}

/**
 * 灯火マスクの 1 ビュー分から灯種別ごとの表面ボクセルを収集する。
 * @param mask 灯火マスク
 * @param rect ビュー切り出し矩形
 * @param target リサイズ後ビュー
 * @param name ビュー名
 * @param ctx 収集コンテキスト
 */
function collectMaskViewVoxels(mask, rect, target, name, ctx) {
  const { solid, dims, backMirrored, voxels } = ctx;
  for (let y = 0; y < rect.height; y++) {
    for (let x = 0; x < rect.width; x++) {
      const kind = classifyLightColor(getPixel(mask, rect.x + x, rect.y + y));
      if (!kind) continue;
      const u = Math.floor(((x + 0.5) * target.width) / rect.width);
      const v = Math.floor(((y + 0.5) * target.height) / rect.height);
      voxels[kind].push(...surfaceVoxels(solid, dims, name, u, v, backMirrored));
    }
  }
}

/**
 * 前照灯・尾灯の自動配置ボクセルを前面/後面から収集する。
 * @param solid 占有判定
 * @param dims 外接寸法
 * @param view ビュー名
 * @returns 表面ボクセル配列
 */
function collectDefaultLampVoxels(solid, dims, view) {
  const { W, H } = dims;
  const row = H - 1 - Math.round(DEFAULT_LIGHT_HEIGHT * (H - 1));
  return DEFAULT_LIGHT_SIDES.flatMap((f) => {
    const c = Math.round(f * (W - 1));
    const out = [];
    for (let u = Math.max(0, c - 1); u <= Math.min(W - 1, c + 1); u++) {
      for (let v = row - 1; v <= row; v++) out.push(...surfaceVoxels(solid, dims, view, u, v, false));
    }
    return out;
  });
}

/**
 * 屋根中央に自動配置する回転灯ボックスを生成する。
 * @param solid 占有判定
 * @param dims 外接寸法
 * @returns 回転灯ボックス
 */
function buildDefaultSirenBox(solid, dims) {
  const { W, L, H } = dims;
  const dw = Math.max(1, Math.round(W * DEFAULT_SIREN_WIDTH));
  const dl = Math.max(1, Math.round(L * DEFAULT_SIREN_LENGTH));
  const x0 = Math.round((W - dw) / 2);
  const y0 = Math.round((L - dl) / 2);
  let roof = -1;
  for (let y = y0; y < y0 + dl; y++) for (let x = x0; x < x0 + dw; x++) roof = Math.max(roof, columnTop(solid, x, y, H));
  return { x0, x1: x0 + dw, y0, y1: y0 + dl, z0: roof + 1, z1: roof + 1 + DEFAULT_SIREN_LAYERS, pattern: 'flash' };
}

/**
 * 灯の境界ボックスを描画枠比率のアンカーへ変換する。
 * @param box 境界ボックス
 * @param frame 描画枠
 * @param padX X余白
 * @param padY Y余白
 * @returns アンカーオブジェクト
 */
function convertBoxToAnchor(box, frame, padX, padY) {
  const { x0, x1, y0, y1, z0, z1, pattern } = box;
  /**
   * 浮動小数点値を小数第 6 位へ丸める。
   * @param n 数値
   * @returns 丸めた数値
   */
  const round = (n) => Math.round(n * 1e6) / 1e6 + 0;
  return {
    forward: round(((y0 + y1) / 2 + padY) / frame.sliceH - 0.5),
    right: round(0.5 - ((x0 + x1) / 2 + padX) / frame.sliceW),
    up: round(((z0 + z1) / 2 + frame.zOffset) / frame.sliceCount),
    length: round((y1 - y0) / frame.sliceH),
    width: round((x1 - x0) / frame.sliceW),
    height: round((z1 - z0) / frame.sliceCount),
    ...(pattern ? { pattern } : {}),
  };
}

/**
 * 車両の灯火の範囲（前照灯・尾灯・回転灯）
 * 灯火マスク (<id>_lights.png。4面図と同じ 2×2 配置・同じ画像サイズ) の塗りを 4面図と同じ矩形・縮尺でビューへ写し、
 * そのビューの視線で最初に当たる立体のボクセルを灯とする。接しているボクセルは 1 灯にまとめ、外接直方体を灯の範囲とする。
 * 塗りの無い種類は立体の前面・後面・屋根から自動で求める（回転灯は屋根の中央に 2 層載せる）。
 * 返す範囲は描画枠（frame。無ければ立体の外接範囲）に対する割合で、ゲーム側は表示サイズを掛けて使う。
 * @param sheet 4面図シート
 * @param config スプライト設定
 * @param mask 灯火マスク
 * @returns 灯ごとの中心・大きさ・回転灯パターン
 */
export function buildVehicleLights(sheet, config, mask) {
  if (mask && (mask.width !== sheet.width || mask.height !== sheet.height)) {
    throw new Error(`灯火マスク (lights) の画像サイズ ${mask.width}x${mask.height} が 4面図 ${sheet.width}x${sheet.height} と違います`);
  }
  const { slices, rects, views, backMirrored } = carveRawSlices(sheet, config);
  const { sliceW: W, sliceH: L, sliceCount: H } = slices;
  /**
   * ボクセル座標が不透明か判定する。
   * @param x X座標
   * @param y Y座標
   * @param z Z座標
   * @returns 不透明なら true
   */
  const solid = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < L && z < H && getPixel(slices.sheet, z * W + x, y)[3] > 0;
  const dims = { W, L, H };

  const voxels = { head: [], tail: [], sirenFlash: [], sirenRotate: [] };
  if (mask) {
    for (const name of ['top', 'side', 'front', 'back']) {
      collectMaskViewVoxels(mask, rects[name], views[name], name, { solid, dims, backMirrored, voxels });
    }
  }
  if (voxels.head.length === 0) voxels.head = collectDefaultLampVoxels(solid, dims, 'front');
  if (voxels.tail.length === 0) voxels.tail = collectDefaultLampVoxels(solid, dims, 'back');

  /**
   * 指定灯種別のクラスタリング済み境界ボックス列を返す。
   * @param kind 灯種別
   * @returns 境界ボックス配列
   */
  const bounds = (kind) => clusterBoxes(voxels[kind]).map((g) => lightBounds(g, solid, dims));
  const sirens = [
    ...bounds('sirenFlash').map((b) => ({ ...b, pattern: 'flash' })),
    ...bounds('sirenRotate').map((b) => ({ ...b, pattern: 'rotate' })),
  ];
  if (sirens.length === 0) sirens.push(buildDefaultSirenBox(solid, dims));

  const frame = config.frame ?? { sliceW: W, sliceH: L, sliceCount: H, zOffset: 0 };
  const padX = Math.floor((frame.sliceW - W) / 2);
  const padY = Math.floor((frame.sliceH - L) / 2);
  /**
   * アンカーソート用の座標比較関数。
   * @param a ボックス A
   * @param b ボックス B
   * @returns 比較結果
   */
  const order = (a, b) => a.x0 - b.x0 || a.y0 - b.y0 || a.z0 - b.z0;
  /**
   * ボックス配列をソートしてアンカー配列へ変換する。
   * @param list ボックス配列
   * @returns アンカー配列
   */
  const finalize = (list) => list.sort(order).map((b) => convertBoxToAnchor(b, frame, padX, padY));
  return {
    head: finalize(bounds('head')),
    tail: finalize(bounds('tail')),
    siren: finalize(sirens),
  };
}
