// ボクセルモデル → assets_src ソース一式（<id>_4view.png・<id>_lights.png・<id>.json）の同時書き出し
//
// 座標規約（ゲームの取り込み処理 scripts/lib/sprite_source.mjs と同じ）:
//   x: 0 = 物体の右側面 … W-1 = 左側面（上から見て前方を下にしたとき x=0 が画像の左）
//   y: 0 = 後端 … L-1 = 前端（上面図で前方が下）
//   z: 0 = 接地 … H-1 = 最上面
// 4面図は [[TOP, SIDE], [FRONT, BACK]]。SIDE は左側面を見た絵（前方が左）、BACK は後ろから見た絵。
// 各ビューの外側に 1px の暗色輪郭 (30,28,40) を付ける。取り込み時に輪郭は内側の色へ置き換えられ、
// 立体は各軸 +2px（輪郭ぶん）太る。ゲーム内の外形（輪郭込み）が W+2 × L+2 × H+2 になる点に注意。
import console from 'node:console';
import fs from 'node:fs';
import path from 'node:path';
import * as core from './sprite_core.mjs';

/** 4面図の輪郭色（RGB 平均 70 未満 → 取り込み時に内側の色へ置換される） */
export const OUTLINE = [30, 28, 40, 255];
/** 灯火マスクの色（scripts/lib/sprite_source.mjs の classifyLightColor と対応） */
export const LIGHT_COLORS = {
  head: [255, 255, 0, 255],
  tail: [255, 0, 0, 255],
  sirenFlash: [0, 0, 255, 255],
  sirenRotate: [255, 0, 255, 255],
};
/** 灯の種類ごとにマスクを塗るビュー（前照灯・尾灯を上面に塗ると屋根の厚み推定が働くため塗らない） */
const LIGHT_VIEWS = {
  head: ['front', 'side'],
  tail: ['back', 'side'],
  sirenFlash: ['top', 'front', 'back', 'side'],
  sirenRotate: ['top', 'front', 'back', 'side'],
};

/**
 * ボクセルモデルの作成
 * @param W 幅（x）
 * @param L 全長（y、前方 = L-1）
 * @param H 層数（z、接地 = 0）
 * @returns ボクセルモデルオブジェクト
 */
export function createModel(W, L, H) {
  const color = new Array(W * L * H).fill(null);
  const light = new Array(W * L * H).fill(null);
  /**
   * 3D 座標を 1D 配列インデックスへ変換する。
   * @param x X座標
   * @param y Y座標
   * @param z Z座標
   * @returns 1D インデックス
   */
  const idx = (x, y, z) => (z * L + y) * W + x;
  /**
   * 座標がモデル範囲内か判定する。
   * @param x X座標
   * @param y Y座標
   * @param z Z座標
   * @returns 範囲内なら true
   */
  const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < L && z < H;
  const m = {
    W,
    L,
    H,
    /**
     * 色の取得（空は null）
     * @param x X座標
     * @param y Y座標
     * @param z Z座標
     * @returns RGB配列または null
     */
    get: (x, y, z) => (inside(x, y, z) ? color[idx(x, y, z)] : null),
    /**
     * 灯の種類の取得
     * @param x X座標
     * @param y Y座標
     * @param z Z座標
     * @returns 灯の種類または null
     */
    lightAt: (x, y, z) => (inside(x, y, z) ? light[idx(x, y, z)] : null),
    /**
     * 1 ボクセル（c = null で削除）
     * @param z Z座標
     * @param x X座標
     * @param y Y座標
     * @param c RGB配列または null
     */
    put(z, x, y, c) {
      if (!inside(x, y, z)) return;
      color[idx(x, y, z)] = c ? [c[0], c[1], c[2]] : null;
      if (!c) light[idx(x, y, z)] = null;
    },
    /**
     * 層 z の矩形（両端含む）
     * @param z Z座標
     * @param x0 X最小
     * @param x1 X最大
     * @param y0 Y最小
     * @param y1 Y最大
     * @param c RGB配列または null
     */
    rect(z, x0, x1, y0, y1, c) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.put(z, x, y, c);
    },
    /**
     * 直方体（両端含む）
     * @param x0 X最小
     * @param x1 X最大
     * @param y0 Y最小
     * @param y1 Y最大
     * @param z0 Z最小
     * @param z1 Z最大
     * @param c RGB配列または null
     */
    box(x0, x1, y0, y1, z0, z1, c) {
      for (let z = z0; z <= z1; z++) m.rect(z, x0, x1, y0, y1, c);
    },
    /**
     * 層 z の車体断面（四隅を 1px 削って丸める）
     * @param z Z座標
     * @param y0 Y最小
     * @param y1 Y最大
     * @param c RGB配列または null
     * @param opts オプション（x0, x1, round）
     */
    body(z, y0, y1, c, opts = {}) {
      const { x0 = 1, x1 = W - 2, round = true } = opts;
      m.rect(z, x0, x1, y0, y1, c);
      if (round) for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) m.put(z, x, y, null);
    },
    /**
     * 灯の指定（色も塗る場合は c を渡す。既存ボクセルにだけ付く）
     * @param kind 種類
     * @param z Z座標
     * @param x X座標
     * @param y Y座標
     * @param c RGB配列または null
     */
    light(kind, z, x, y, c = null) {
      if (!LIGHT_COLORS[kind]) throw new Error(`灯の種類が不正です: ${kind}`);
      if (c) m.put(z, x, y, c);
      if (inside(x, y, z) && color[idx(x, y, z)]) light[idx(x, y, z)] = kind;
    },
    /**
     * 灯の直方体指定（両端含む）
     * @param kind 種類
     * @param x0 X最小
     * @param x1 X最大
     * @param y0 Y最小
     * @param y1 Y最大
     * @param z0 Z最小
     * @param z1 Z最大
     * @param c RGB配列または null
     */
    lightBox(kind, x0, x1, y0, y1, z0, z1, c = null) {
      for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.light(kind, z, x, y, c);
    },
    /**
     * 灯が 1 つでもあるか
     * @returns 1つでもあれば true
     */
    hasLights: () => light.some((k) => k),
  };
  return m;
}

/**
 * 1 軸方向の視線走査で最初に不透明なボクセルを返す。
 * @param m モデル
 * @param fixedX 固定 X（負値なら走査軸）
 * @param fixedY 固定 Y（負値なら走査軸）
 * @param fixedZ 固定 Z（負値なら走査軸）
 * @param from 開始値
 * @param to 終了値（到達しない）
 * @param step 進行方向
 * @returns 最初にヒットした座標または null
 */
function scanAxisHit(m, fixedX, fixedY, fixedZ, from, to, step) {
  for (let i = from; step > 0 ? i < to : i >= to; i += step) {
    const x = fixedX >= 0 ? fixedX : i;
    const y = fixedY >= 0 ? fixedY : i;
    const z = fixedZ >= 0 ? fixedZ : i;
    if (m.get(x, y, z)) return [x, y, z];
  }
  return null;
}

/**
 * ビューの 1 画素が写すボクセル（視線で最初に当たるもの）
 * @param m モデル
 * @param view ビュー名
 * @param u 横座標
 * @param v 縦座標
 * @returns 最初に当たるボクセル座標または null
 */
function firstHit(m, view, u, v) {
  const { W, L, H } = m;
  if (view === 'top') return scanAxisHit(m, u, v, -1, H - 1, 0, -1);
  const z = H - 1 - v;
  if (view === 'side') return scanAxisHit(m, -1, L - 1 - u, z, W - 1, 0, -1);
  if (view === 'front') return scanAxisHit(m, u, -1, z, L - 1, 0, -1);
  return scanAxisHit(m, W - 1 - u, -1, z, 0, L, 1);
}

/**
 * 層 z 内の塗られたボクセルで外接範囲 lo/hi を更新する。
 * @param m モデル
 * @param z Z座標
 * @param lo 最小座標配列
 * @param hi 最大座標配列
 */
function expandLayerBounds(m, z, lo, hi) {
  for (let y = 0; y < m.L; y++) {
    for (let x = 0; x < m.W; x++) {
      if (!m.get(x, y, z)) continue;
      lo[0] = Math.min(lo[0], x);
      lo[1] = Math.min(lo[1], y);
      lo[2] = Math.min(lo[2], z);
      hi[0] = Math.max(hi[0], x);
      hi[1] = Math.max(hi[1], y);
      hi[2] = Math.max(hi[2], z);
    }
  }
}

/**
 * 塗ったボクセルの外接寸法（4面図は空の行・列を切り詰めて取り込まれるため、外形はこれで決まる）
 * @param m モデル
 * @returns 幅・全長・層数
 */
export function solidExtent(m) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-1, -1, -1];
  for (let z = 0; z < m.H; z++) expandLayerBounds(m, z, lo, hi);
  return hi[0] < 0 ? [0, 0, 0] : hi.map((v, i) => v - lo[i] + 1);
}

/**
 * ビューの大きさ（輪郭なし）
 * @param m モデル
 * @param view ビュー名
 * @returns 幅・高さ配列
 */
function viewSize(m, view) {
  if (view === 'top') return [m.W, m.L];
  if (view === 'side') return [m.L, m.H];
  return [m.W, m.H];
}

/**
 * 1 ビュー分の 1px 暗色輪郭をシートへ描き込む。
 * @param sheet 出力シート
 * @param solid 不透明マスク配列
 * @param vw ビュー幅
 * @param vh ビュー高さ
 * @param ox シート上オフセット X
 * @param oy シート上オフセット Y
 */
function drawViewOutline(sheet, solid, vw, vh, ox, oy) {
  /**
   * ビュー範囲内で不透明か判定する。
   * @param a 横座標
   * @param b 縦座標
   * @returns 不透明なら true
   */
  const on = (a, b) => a >= 0 && b >= 0 && a < vw && b < vh && solid[b * vw + a];
  for (let v = -1; v <= vh; v++) {
    for (let u = -1; u <= vw; u++) {
      if (on(u, v)) continue;
      if (on(u - 1, v) || on(u + 1, v) || on(u, v - 1) || on(u, v + 1)) core.setPixel(sheet, ox + u, oy + v, OUTLINE);
    }
  }
}

/**
 * 1 ビュー分のボクセル投影をシートと灯火マスクへ描き込む。
 * @param m モデル
 * @param view ビュー名
 * @param layoutInfo 配置情報 [col, row, cell]
 * @param sheet 4面図シート
 * @param mask 灯火マスク
 * @param outline 輪郭を付けるか
 */
function renderSingleView(m, view, layoutInfo, sheet, mask, outline) {
  const [col, row, cell] = layoutInfo;
  const [vw, vh] = viewSize(m, view);
  const ox = col * cell + Math.floor((cell - vw) / 2);
  const oy = row * cell + Math.floor((cell - vh) / 2);
  const solid = new Uint8Array(vw * vh);
  for (let v = 0; v < vh; v++) {
    for (let u = 0; u < vw; u++) {
      const hit = firstHit(m, view, u, v);
      if (!hit) continue;
      solid[v * vw + u] = 1;
      core.setPixel(sheet, ox + u, oy + v, [...m.get(...hit), 255]);
      paintViewLightPixel(m, view, hit, mask, ox + u, oy + v);
    }
  }
  if (outline) drawViewOutline(sheet, solid, vw, vh, ox, oy);
}

/**
 * ボクセルの灯種別が対象ビューに該当すれば灯火マスクへ書き込む。
 * @param m モデル
 * @param view ビュー名
 * @param hit ボクセル座標
 * @param mask 灯火マスク
 * @param px 書き込み先 X
 * @param py 書き込み先 Y
 */
function paintViewLightPixel(m, view, hit, mask, px, py) {
  const kind = m.lightAt(...hit);
  if (kind && LIGHT_VIEWS[kind].includes(view)) core.setPixel(mask, px, py, LIGHT_COLORS[kind]);
}

/**
 * 4面図と灯火マスクの作成
 * @param m モデル
 * @param opts セル内の余白・輪郭の有無
 * @returns 4面図と灯火マスク
 */
export function renderSources(m, opts = {}) {
  const { margin = 2, outline = true } = opts;
  const pad = outline ? 1 : 0;
  const cell = Math.max(m.W, m.L, m.H) + pad * 2 + margin * 2;
  const size = cell * 2; // 偶数
  const sheet = core.createCanvas(size, size);
  const mask = core.createCanvas(size, size);
  const layout = { top: [0, 0], side: [1, 0], front: [0, 1], back: [1, 1] };
  for (const [view, [col, row]] of Object.entries(layout)) {
    renderSingleView(m, view, [col, row, cell], sheet, mask, outline);
  }
  return { sheet, mask };
}

/**
 * assets_src ソース一式の書き出し
 * <outDir>/<id>_4view.png（必須）、<id>_lights.png（灯の指定があるとき）、<id>.json（json を渡したとき）を書く。
 * 出力先へはソースだけを書く（確認用の拡大画像は check_source が別の出力ディレクトリへ書く）。
 * @param m モデル
 * @param opts 出力オプション
 * @returns 書き出したファイル一覧
 */
export async function exportSources(m, opts) {
  const { outDir, id, json, outline = true, margin = 2 } = opts;
  const { sheet, mask } = renderSources(m, { margin, outline });
  const files = [];
  /**
   * キャンバスを PNG として書き出しファイル一覧へ追加する。
   * @param name ファイル名
   * @param canvas キャンバス
   */
  const write = (name, canvas) => {
    const p = path.join(outDir, name);
    core.writePng(p, canvas);
    files.push(p);
  };
  write(`${id}_4view.png`, sheet);
  if (m.hasLights()) {
    write(`${id}_lights.png`, mask);
  }
  if (json) {
    const p = path.join(outDir, `${id}.json`);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(p, `${JSON.stringify(json, null, 2)}\n`, 'utf8');
    files.push(p);
  }
  const pad = outline ? 2 : 0;
  const [w, l, h] = solidExtent(m).map((n) => n + pad);
  console.log(`model ${m.W}x${m.L}x${m.H}（塗った範囲 ${w - pad}x${l - pad}x${h - pad}）→ ゲーム内外形 ${w}x${l}x${h}px（車両は 1px = 0.1m で ${w / 10}×${l / 10}×${h / 10}m）`);
  for (const f of files) console.log(`  wrote ${f}`);
  return files;
}

/**
 * スライスシート 1 層分の不透明ボクセルで外接範囲を更新する。
 * @param sheet スライスシート
 * @param sliceW スライス幅
 * @param L 奥行
 * @param z 層インデックス
 * @param bounds 外接範囲 [x0, x1, y0, y1, z0, z1]
 */
function expandSliceLayerBounds(sheet, sliceW, L, z, bounds) {
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < sliceW; x++) {
      if (core.getPixel(sheet, z * sliceW + x, y)[3] < 128) continue;
      bounds[0] = Math.min(bounds[0], x);
      bounds[1] = Math.max(bounds[1], x);
      bounds[2] = Math.min(bounds[2], y);
      bounds[3] = Math.max(bounds[3], y);
      bounds[4] = Math.min(bounds[4], z);
      bounds[5] = Math.max(bounds[5], z);
    }
  }
}

/**
 * スライスシートの不透明ボクセル外接範囲を求める。
 * @param sheet スライスシート
 * @param sliceW スライス幅
 * @param L 奥行
 * @param H 層数
 * @returns 外接範囲 [x0, x1, y0, y1, z0, z1]
 */
function measureSliceSheetBounds(sheet, sliceW, L, H) {
  const bounds = [Infinity, -1, Infinity, -1, Infinity, -1];
  for (let z = 0; z < H; z++) expandSliceLayerBounds(sheet, sliceW, L, z, bounds);
  if (bounds[1] < 0) throw new Error('スライスシートに不透明画素がありません');
  return bounds;
}

/**
 * スライスシート（横一列、左端 = z=0）からモデルを作る
 * 完成品スライス画像を 4面図ソースへ戻すとき用。半透明（α<128）は空とみなす。
 * @param sheet スライスシート（1 倍）
 * @param sliceW スライス幅
 * @param opts オプション（trim: 全層共通の外接範囲へ切り詰める）
 * @returns ボクセルモデル
 */
export function modelFromSliceSheet(sheet, sliceW, opts = {}) {
  const { trim = true } = opts;
  if (sheet.width % sliceW !== 0) throw new Error(`シート幅 ${sheet.width} がスライス幅 ${sliceW} で割り切れません`);
  const H = sheet.width / sliceW;
  const L = sheet.height;
  const [x0, x1, y0, y1, z0, z1] = trim ? measureSliceSheetBounds(sheet, sliceW, L, H) : [0, sliceW - 1, 0, L - 1, 0, H - 1];
  const m = createModel(x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1);
  for (let z = z0; z <= z1; z++) {
    copySliceLayerToModel(sheet, sliceW, m, z, [x0, x1, y0, y1, z0]);
  }
  return m;
}

/**
 * スライスシートの 1 層分をモデルへコピーする。
 * @param sheet スライスシート
 * @param sliceW スライス幅
 * @param m 出力モデル
 * @param z 層インデックス
 * @param origin 開始範囲 [x0, x1, y0, y1, z0]
 */
function copySliceLayerToModel(sheet, sliceW, m, z, origin) {
  const [x0, x1, y0, y1, z0] = origin;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const px = core.getPixel(sheet, z * sliceW + x, y);
      if (px[3] >= 128) m.put(z - z0, x - x0, y - y0, px);
    }
  }
}
