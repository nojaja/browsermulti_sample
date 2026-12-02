import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

/**
 * 都市・東京ロケーション向け 64色基準パレット (city64)
 * 仕様 10.1節に基づき、全生成アセットを統一カラーパレットへ量子化する。
 */
export const CITY64_PALETTE = [
  // 無彩色・コンクリート・アスファルト・タイヤ
  [9, 9, 11],       // #09090b 極暗黒 (タイヤ・影・銃器)
  [24, 24, 27],     // #18181b 濃炭
  [39, 39, 42],     // #27272a ダークグレー
  [63, 63, 70],     // #3f3f46 ミドルダークグレー
  [82, 82, 91],     // #52525b スレートグレー
  [113, 113, 122],  // #71717a グレー
  [161, 161, 170],  // #a1a1aa ライトグレー
  [212, 212, 216],  // #d4d4d8 シルバー
  [244, 244, 245],  // #f4f4f5 オフホワイト
  [255, 255, 255],  // #ffffff ピュアホワイト

  // ネイビー・スレート・ガラス
  [15, 23, 42],     // #0f172a 濃紺 (窓ガラス影・制服)
  [30, 41, 59],     // #1e293b スレート紺 (窓ガラス・パトカー黒)
  [51, 65, 85],     // #334155 SWAT装甲グレー紺
  [71, 85, 105],    // #475569 ブルーグレー
  [100, 116, 139],  // #64748b 淡スレート
  [148, 163, 184],  // #94a3b8 ガラス反射

  // ブルー・シアン (コンパクトカー・警察灯・自販機・アーマー)
  [12, 74, 110],    // #0c4a6e ディープシアン
  [2, 132, 199],    // #0284c7 ブルー
  [56, 189, 248],   // #38bdf8 スカイブルー
  [125, 211, 252],  // #7dd3fc ライトシアン
  [37, 99, 235],    // #2563eb ロイヤルブルー
  [59, 130, 246],   // #3b82f6 パトランプ青

  // レッド・ローズ (消防車・スポーツカー・ブレーキランプ・HP)
  [127, 29, 29],    // #7f1d1d ダークレッド
  [153, 27, 27],    // #991b1b ディープレッド
  [220, 38, 38],    // #dc2626 消防レッド
  [239, 68, 68],    // #ef4444 スポーツレッド
  [244, 63, 94],    // #f43f5e ローズ
  [255, 30, 66],    // #ff1e42 テール・ブレーキ発光

  // イエロー・オレンジ・ゴールド (東京タクシー・ウインカー・マネー)
  [120, 53, 15],    // #78350f ダークブラウン
  [161, 98, 7],     // #a16207 オーカー
  [202, 138, 4],    // #ca8a04 ゴールド
  [234, 179, 8],    // #eab308 マスタード
  [250, 204, 21],   // #facc15 タクシーイエロー
  [254, 240, 138],  // #fef08a ヘッドライト淡黄
  [249, 115, 22],   // #f97316 オレンジ
  [251, 146, 60],   // #fb923c ライトオレンジ

  // グリーン・ライム (山手線E235・街路樹・回復・救急ライン)
  [20, 83, 45],     // #14532d ディープグリーン
  [22, 101, 52],    // #166534 フォレストグリーン
  [21, 128, 61],    // #15803d グリーン
  [34, 197, 94],    // #22c55e ブライトグリーン
  [132, 204, 22],   // #84cc16 山手線ウグイス
  [163, 230, 53],   // #a3e635 ライムハイライト
  [74, 222, 128],   // #4ade80 ミントグリーン

  // パープル・ピンク (パワーアップ・ネオン)
  [88, 28, 135],    // #581c87 ディープパープル
  [147, 51, 234],   // #9333ea パープル
  [192, 132, 252],  // #c084fc ライトパープル
  [236, 72, 153],   // #ec4899 ネオンピンク

  // 肌色・木部・茶系 (人物・街路樹幹・ダンボール)
  [69, 26, 3],      // #451a03 ダークウッド
  [113, 63, 18],    // #713f12 ウッドブラウン
  [146, 64, 14],    // #92400e チェスナット
  [180, 83, 9],     // #b45309 キャラメル
  [217, 119, 6],    // #d97706 アンバー
  [253, 230, 138],  // #fde68a ライトスキン
  [254, 215, 170],  // #fed7aa ピーチスキン
  [253, 186, 116],  // #fdba74 ウォームスキン
  [214, 158, 112],  // #d69e70 タン

  // 追加アクセント (自販機・看板・鉄道メタリック)
  [226, 232, 240],  // #e2e8f0 トラック白銀
  [248, 250, 252],  // #f8fafc 救急車ホワイト
  [186, 230, 253],  // #bae6fd アイスブルー
  [14, 165, 233],   // #0ea5e9 セリアブルー
  [16, 185, 129],   // #10b981 エメラルド
  [245, 158, 11],   // #f59e0b 信号アンバー
  [99, 102, 241],   // #6366f1 インディゴ
  [254, 249, 195],  // #fef9c3 クリームハイライト
];

export function hexToRgba(hex, alpha = 255) {
  if (!hex || hex === 'transparent') return [0, 0, 0, 0];
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, alpha];
}

export function quantizeRgbToPalette(r, g, b, palette = CITY64_PALETTE) {
  let best = palette[0];
  let bestDist = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const p = palette[i];
    const dr = r - p[0];
    const dg = g - p[1];
    const db = b - p[2];
    const dist = dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114;
    if (dist < bestDist) {
      bestDist = dist;
      best = p;
    }
  }
  return best;
}

export function createCanvas(width, height) {
  return {
    width,
    height,
    data: new Uint8Array(width * height * 4),
  };
}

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

export function fillEllipse(canvas, cx, cy, rx, ry, rgba) {
  const x0 = Math.max(0, Math.floor(cx - rx));
  const y0 = Math.max(0, Math.floor(cy - ry));
  const x1 = Math.min(canvas.width - 1, Math.ceil(cx + rx));
  const y1 = Math.min(canvas.height - 1, Math.ceil(cy + ry));
  for (let py = y0; py <= y1; py++) {
    for (let px = x0; px <= x1; px++) {
      const dx = (px + 0.5 - cx) / rx;
      const dy = (py + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1.0) {
        setPixel(canvas, px, py, rgba);
      }
    }
  }
}

export function quantizeCanvas(canvas, palette = CITY64_PALETTE) {
  const out = createCanvas(canvas.width, canvas.height);
  for (let i = 0; i < canvas.data.length; i += 4) {
    const a = canvas.data[i + 3];
    if (a < 128) continue;
    const [qr, qg, qb] = quantizeRgbToPalette(canvas.data[i], canvas.data[i + 1], canvas.data[i + 2], palette);
    out.data[i] = qr;
    out.data[i + 1] = qg;
    out.data[i + 2] = qb;
    out.data[i + 3] = 255;
  }
  return out;
}

/**
 * 外周 1px 輪郭線ストリップ処理
 * AI 生成や外部持ち込みの 4面図に 1px の黒系輪郭線が含まれる場合、
 * 回転時の斑点ノイズを防ぐためスライス化前に除去する。
 */
export function stripOuterOutline(canvas, maxLuminance = 28) {
  const out = createCanvas(canvas.width, canvas.height);
  out.data.set(canvas.data);
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const [r, g, b, a] = getPixel(canvas, x, y);
      if (a < 128) continue;
      const lum = r * 0.299 + g * 0.587 + b * 0.114;
      if (lum > maxLuminance) continue;
      let touchesBg = false;
      for (const [dx, dy] of dirs) {
        const [, , , na] = getPixel(canvas, x + dx, y + dy);
        if (na < 128) {
          touchesBg = true;
          break;
        }
      }
      if (touchesBg) {
        setPixel(out, x, y, [0, 0, 0, 0]);
      }
    }
  }
  return out;
}

/** 2×2 4面図シートの象限配置 [[上部, 横], [正面, 背面]] (col, row) */
const FOUR_VIEW_LAYOUT = [
  { name: 'top', col: 0, row: 0 },
  { name: 'side', col: 1, row: 0 },
  { name: 'front', col: 0, row: 1 },
  { name: 'back', col: 1, row: 1 },
];

/**
 * 2×2 正投影 4面図シート [[TOP, SIDE], [FRONT, BACK]] を結合出力する。
 * セルは全ビューの最大幅 × 最大高さとし、各ビューをセル中央へ配置する。
 * @param {{ top: object, side: object, front: object, back: object }} views
 */
export function composeFourViewSheet(views) {
  const order = FOUR_VIEW_LAYOUT.map((q) => views[q.name]);
  const cellW = Math.max(...order.map((v) => v.width));
  const cellH = Math.max(...order.map((v) => v.height));
  const sheet = createCanvas(cellW * 2, cellH * 2);
  FOUR_VIEW_LAYOUT.forEach((q, idx) => {
    const v = order[idx];
    const ox = q.col * cellW + Math.floor((cellW - v.width) / 2);
    const oy = q.row * cellH + Math.floor((cellH - v.height) / 2);
    for (let y = 0; y < v.height; y++) {
      for (let x = 0; x < v.width; x++) {
        const px = getPixel(v, x, y);
        if (px[3] >= 128) {
          setPixel(sheet, ox + x, oy + y, px);
        }
      }
    }
  });
  return sheet;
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
 * @param {{ width: number, height: number, data: Uint8Array }} canvas 切り出し元
 * @param {{ x: number, y: number, width: number, height: number }} rect 切り出し矩形
 */
function cropCanvas(canvas, rect) {
  const out = createCanvas(rect.width, rect.height);
  for (let y = 0; y < rect.height; y++) {
    for (let x = 0; x < rect.width; x++) {
      setPixel(out, x, y, getPixel(canvas, rect.x + x, rect.y + y));
    }
  }
  return out;
}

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
 * @param {{ width: number, height: number, data: Uint8Array }} canvas 入力
 * @param {number} width 出力幅
 * @param {number} height 出力高さ
 */
function resizeNearest(canvas, width, height) {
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
 * 4面図ビュー寸法からのボクセル寸法導出と整合チェック
 * W = top.width, L = top.height, H = side.height とし、他ビューとの一致を検証する。
 * @param {{ top: object, side: object, front: object, back: object }} views 分割済みビュー
 * @param {number} [tolerance=0] 許容するずれ [px]
 * @returns {{ dims: { width: number, length: number, height: number }, issues: string[] }} 寸法と不整合の一覧
 */
export function deriveFourViewDims(views, tolerance = 0) {
  const dims = { width: views.top.width, length: views.top.height, height: views.side.height };
  const checks = [
    ['front.width', views.front.width, 'top.width', dims.width],
    ['back.width', views.back.width, 'top.width', dims.width],
    ['side.width', views.side.width, 'top.height', dims.length],
    ['front.height', views.front.height, 'side.height', dims.height],
    ['back.height', views.back.height, 'side.height', dims.height],
  ];
  const issues = checks
    .filter(([, actual, , expected]) => Math.abs(actual - expected) > tolerance)
    .map(([name, actual, refName, expected]) => `${name}(${actual}) != ${refName}(${expected})`);
  return { dims, issues };
}

/**
 * Visual-Hull 交差判定
 * 4面図すべてで不透明 (α>=128) となるボクセルを立体とみなす。
 * @param {{ top: object, side: object, front: object, back: object }} views 座標規約は viewsToSlices と同じ
 * @param {{ width: number, length: number, height: number }} dims ボクセル寸法
 * @returns {(x: number, y: number, z: number) => boolean} 範囲外は false を返す立体判定関数
 */
function carveVisualHull(views, dims) {
  const W = dims.width;
  const L = dims.length;
  const H = dims.height;
  const solid = new Uint8Array(W * L * H);
  const idx3 = (x, y, z) => (z * L + y) * W + x;

  for (let z = 0; z < H; z++) {
    const vz = H - 1 - z;
    for (let y = 0; y < L; y++) {
      const us = L - 1 - y; // 左向き side ビュー
      for (let x = 0; x < W; x++) {
        const t = getPixel(views.top, x, y);
        const s = getPixel(views.side, us, vz);
        const f = getPixel(views.front, x, vz);
        const b = getPixel(views.back, x, vz);
        if (t[3] >= 128 && s[3] >= 128 && f[3] >= 128 && b[3] >= 128) {
          solid[idx3(x, y, z)] = 1;
        }
      }
    }
  }

  return (x, y, z) => {
    if (x < 0 || y < 0 || z < 0 || x >= W || y >= L || z >= H) return false;
    return solid[idx3(x, y, z)] === 1;
  };
}

/**
 * 4面図の Visual-Hull 投影への整合化
 * 各ビューから、立体の投影に含まれないピクセル (他ビューで削られ立体に寄与しない部分) を透明化する。
 * 正投影として整合した4面図 (各ビューの外接矩形が W/L/H で一致) を得て、寸法なしで分割・再生成可能にするため。
 * 立体判定・エッジ色サンプリングは投影内のピクセルしか参照しないため、viewsToSlices の結果は変わらない。
 * @param {{ top: object, side: object, front: object, back: object }} views 座標規約は viewsToSlices と同じ
 * @param {{ width: number, length: number, height: number }} dims ボクセル寸法
 * @returns {{ top: object, side: object, front: object, back: object }} 整合化した4面図
 */
export function conformViewsToHull(views, dims) {
  const W = dims.width;
  const L = dims.length;
  const H = dims.height;
  const isSolid = carveVisualHull(views, dims);
  const out = {
    top: createCanvas(views.top.width, views.top.height),
    side: createCanvas(views.side.width, views.side.height),
    front: createCanvas(views.front.width, views.front.height),
    back: createCanvas(views.back.width, views.back.height),
  };
  const copy = (name, x, y) => setPixel(out[name], x, y, getPixel(views[name], x, y));

  for (let z = 0; z < H; z++) {
    const vz = H - 1 - z;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < W; x++) {
        if (!isSolid(x, y, z)) continue;
        copy('top', x, y);
        copy('side', L - 1 - y, vz);
        copy('front', x, vz);
        copy('back', x, vz);
      }
    }
  }
  return out;
}

/**
 * SpriteCook 方式 Visual-Hull カービング (views_to_slices)
 *
 * 座標規約 (仕様 2.1 / 2.2節):
 * - top   (W x L): +Y(下)が前方、+X(右)が右側面
 * - side  (L x H): 左端(u=0)が前方(y=L-1)、下端(v=H-1)が接地(z=0)
 * - front (W x H): 幅W、下端(v=H-1)が接地(z=0)
 * - back  (W x H): 幅W、下端(v=H-1)が接地(z=0)
 *
 * @param {{ top: object, side: object, front: object, back: object }} views
 * @param {{ width: number, length: number, height: number, sliceW?: number, sliceH?: number }} opts
 */
export function viewsToSlices(views, opts) {
  const W = opts.width;
  const L = opts.length;
  const H = opts.height;
  const sliceW = opts.sliceW ?? W;
  const sliceH = opts.sliceH ?? L;
  const padX = Math.floor((sliceW - W) / 2);
  const padY = Math.floor((sliceH - L) / 2);

  // 1. Visual-Hull 交差判定
  const isSolid = carveVisualHull(views, opts);

  // 2. 水平スライスシート (左端 z=0 -> 右端 z=H-1) 生成 + 外周 2px エッジ色サンプリング
  const sheet = createCanvas(sliceW * H, sliceH);

  for (let z = 0; z < H; z++) {
    const vz = H - 1 - z;
    const sliceOffsetX = z * sliceW;

    for (let y = 0; y < L; y++) {
      const us = L - 1 - y;
      for (let x = 0; x < W; x++) {
        if (!isSolid(x, y, z)) continue;

        // 外周 2px 境界までの距離を各方向で測定
        let distFront = 99;
        let distBack = 99;
        let distLeft = 99;
        let distRight = 99;
        for (let d = 1; d <= 2; d++) {
          if (!isSolid(x, y + d, z) && distFront === 99) distFront = d;
          if (!isSolid(x, y - d, z) && distBack === 99) distBack = d;
          if (!isSolid(x - d, y, z) && distLeft === 99) distLeft = d;
          if (!isSolid(x + d, y, z) && distRight === 99) distRight = d;
        }

        const minSideDist = Math.min(distLeft, distRight);
        const minFbDist = Math.min(distFront, distBack);
        const minEdge = Math.min(minSideDist, minFbDist);

        let color;
        if (minEdge <= 2) {
          // 最も近い外側面 (FRONT / BACK / SIDE) から色を取得
          if (distFront <= distBack && distFront <= minSideDist) {
            color = getPixel(views.front, x, vz);
          } else if (distBack < distFront && distBack <= minSideDist) {
            color = getPixel(views.back, x, vz);
          } else {
            color = getPixel(views.side, us, vz);
          }
        } else {
          color = getPixel(views.top, x, y);
        }

        setPixel(sheet, sliceOffsetX + padX + x, padY + y, color);
      }
    }
  }

  return { sheet, sliceW, sliceH, sliceCount: H };
}

/**
 * 破損・炎上差分スライスシートの自動生成 (仕様 3.2節)
 */
export function createDamagedVariant(sheet, sliceW, sliceH, sliceCount, mode = 'damaged', seed = 1) {
  const out = createCanvas(sheet.width, sheet.height);

  let rng = seed >>> 0;
  const nextRand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 4294967296;
  };

  if (mode === 'burned') {
    // 爆発後の黒焦げ残骸: 高さを約55%へ垂直圧縮し、底面の横広がり・前後左右の凹み・屋根の陥没を強調する
    const crushedTop = Math.max(3, Math.floor(sliceCount * 0.56));
    const cx = sliceW * 0.5;
    const cy = sliceH * 0.5;

    for (let z = 0; z < crushedTop; z++) {
      const ox = z * sliceW;
      const zRatio = z / Math.max(1, crushedTop - 1);
      const srcZ = Math.min(sliceCount - 1, Math.floor((z / crushedTop) * sliceCount));
      const srcOx = srcZ * sliceW;

      for (let y = 0; y < sliceH; y++) {
        for (let x = 0; x < sliceW; x++) {
          const dx = x - cx;
          const dy = y - cy;

          // 下層は潰れてわずかに外へ広がり、上層は内側に歪んで縮む
          const spreadScale = z <= 1 ? 0.93 : 1.0 + zRatio * 0.08;
          // 非対称な波による車体のクシャッとした歪み
          const warpX = Math.round(Math.sin(y * 0.42 + seed + z * 0.5) * (0.6 + zRatio * 0.9));
          const warpY = Math.round(Math.cos(x * 0.48 + seed * 1.7 + z * 0.4) * (0.6 + zRatio * 0.9));

          const sx = Math.round(cx + dx * spreadScale) + warpX;
          const sy = Math.round(cy + dy * spreadScale) + warpY;
          if (sx < 0 || sx >= sliceW || sy < 0 || sy >= sliceH) continue;

          const px = getPixel(sheet, srcOx + sx, sy);
          if (px[3] < 128) continue;

          // 前後端・四隅の大きな凹み欠損
          const isEdge = y < 3 || y >= sliceH - 3 || x < 2 || x >= sliceW - 2;
          if (isEdge && nextRand() < 0.28) continue;

          // 屋根・キャビン中央のベコッと陥没した穴・亀裂
          const inRoofCenter =
            Math.abs(dx) < sliceW * 0.26 &&
            dy > -sliceH * 0.24 &&
            dy < sliceH * 0.22;
          if (zRatio >= 0.62 && inRoofCenter && nextRand() < 0.52) continue;

          // 最上層のギザギザ欠損
          if (z >= crushedTop - 1 && nextRand() < 0.35) continue;

          // 濃い黒焦げ＋煤の陰影ムラ
          const shade = 0.16 + nextRand() * 0.16 + (1 - zRatio) * 0.04;
          const lum = Math.floor((px[0] * 0.299 + px[1] * 0.587 + px[2] * 0.114) * shade);
          const [qr, qg, qb] = quantizeRgbToPalette(lum, lum, lum + 3);
          setPixel(out, ox + x, y, [qr, qg, qb, 255]);
        }
      }
    }
    return out;
  }

  out.data.set(sheet.data);

  for (let z = 0; z < sliceCount; z++) {
    const ox = z * sliceW;
    for (let y = 0; y < sliceH; y++) {
      for (let x = 0; x < sliceW; x++) {
        const px = getPixel(out, ox + x, y);
        if (px[3] < 128) continue;

        if (mode === 'damaged') {
          // 前後バンパー付近の凹み削り + スクラッチ
          const isFrontOrBack = y < 4 || y >= sliceH - 4;
          if (isFrontOrBack && nextRand() < 0.22) {
            setPixel(out, ox + x, y, [0, 0, 0, 0]);
            continue;
          }
          if (nextRand() < 0.14) {
            const [qr, qg, qb] = quantizeRgbToPalette(px[0] * 0.65, px[1] * 0.65, px[2] * 0.65);
            setPixel(out, ox + x, y, [qr, qg, qb, 255]);
          }
        }
      }
    }
  }
  return out;
}

/**
 * UI / HUD アイコン用途限定の斜め俯瞰事前ベイク (仕様 2.3 / 6 / 10.1節)
 * squash = 0.75, spacing = 1.0 で積層し、最後に外周 1px アウトラインを 1 回抽出する。
 */
export function bakeUiIconFromSlices(sheet, sliceW, sliceH, sliceCount, outSize = 32, angleRad = -Math.PI / 5) {
  const raw = createCanvas(outSize, outSize);
  const cx = outSize / 2;
  const cy = outSize / 2 + Math.floor(sliceCount * 0.35);
  const squash = 0.75;
  const spacing = 1.0;

  // 整数ピクセルに収まるよう自動スケール調整
  const maxDim = Math.max(sliceW, sliceH);
  const scale = maxDim > outSize - 6 ? (outSize - 8) / maxDim : 1.0;

  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);

  for (let z = 0; z < sliceCount; z++) {
    const ox = z * sliceW;
    const liftY = Math.round(z * spacing * scale);

    for (let dy = 0; dy < outSize; dy++) {
      for (let dx = 0; dx < outSize; dx++) {
        // 逆変換: screen -> local
        const sx = dx - cx;
        const sy = (dy - (cy - liftY)) / squash;
        const lx = (sx * cosA + sy * sinA) / scale + sliceW / 2;
        const ly = (-sx * sinA + sy * cosA) / scale + sliceH / 2;
        const ix = Math.floor(lx);
        const iy = Math.floor(ly);
        if (ix >= 0 && iy >= 0 && ix < sliceW && iy < sliceH) {
          const px = getPixel(sheet, ox + ix, iy);
          if (px[3] >= 128) {
            setPixel(raw, dx, dy, px);
          }
        }
      }
    }
  }

  // スタック完成後に外周 1px アウトラインを 1 回だけ抽出
  const outlined = createCanvas(outSize, outSize);
  outlined.data.set(raw.data);
  const outlineCol = [9, 9, 11, 255];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (let y = 0; y < outSize; y++) {
    for (let x = 0; x < outSize; x++) {
      if (getPixel(raw, x, y)[3] >= 128) continue;
      for (const [dx, dy] of dirs) {
        if (getPixel(raw, x + dx, y + dy)[3] >= 128) {
          setPixel(outlined, x, y, outlineCol);
          break;
        }
      }
    }
  }
  return outlined;
}

export function writePng(filePath, canvas) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const png = new PNG({ width: canvas.width, height: canvas.height });
  png.data.set(canvas.data);
  const buf = PNG.sync.write(png);
  fs.writeFileSync(filePath, buf);
}

export function readPng(filePath) {
  const buf = fs.readFileSync(filePath);
  const png = PNG.sync.read(buf);
  return {
    width: png.width,
    height: png.height,
    data: new Uint8Array(png.data),
  };
}
