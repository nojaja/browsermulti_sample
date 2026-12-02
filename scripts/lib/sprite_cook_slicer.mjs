// SpriteCook 準拠のスライサー・検証レンダラー
// 参考: https://github.com/danielwh2/sprite-stacking (MIT) skills/sprite-stacking/scripts/views_to_slices.py
//   remove_background / strip_outline / carve / thin_runs / render_stack_image を、
//   本プロジェクトのキャンバス表現 ({ width, height, data: Uint8Array RGBA }) へ移植したもの。
// 既存 blueprint のスライス (sprite_stack_pipeline.mjs の viewsToSlices) とは着色規則が異なるため、
// 外部提供 4面図の取り込み（assets_src/<cat>/<id>/ への移行後のスプライト工程）と取り込み結果の確認描画で使う。
import { createCanvas, getPixel, setPixel } from './sprite_stack_pipeline.mjs';

/** 検証レンダリングの落ち影色 (参考実装と同じ) */
const SHADOW_RGBA = [186, 198, 212, 255];
/** 検証レンダリングのアウトライン色 (参考実装と同じ) */
const OUTLINE_RGBA = [24, 28, 36, 255];

/**
 * 偶数丸め (numpy.rint 互換)
 * 0.5 ちょうどを最も近い偶数へ丸める。参考実装と同じ画素を採るため。
 * @param {number} v 値
 */
function rint(v) {
  const f = Math.floor(v);
  const d = v - f;
  if (d > 0.5) return f + 1;
  if (d < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}

/** 不透明判定 */
function opaque(canvas, x, y) {
  return getPixel(canvas, x, y)[3] > 0;
}

/**
 * 背景除去
 * 既に透過している画像 (α<128 が 5% 超) は α を 0/255 に二値化する。
 * 不透明な単色背景は、四隅の中央値色に近い画素を外周から塗りつぶして透過する (内側のハイライトは残す)。
 * @param {{ width: number, height: number, data: Uint8Array }} canvas 入力シート
 * @param {number} [tol=28] 背景色との許容差 (各チャンネルの最大差)
 */
export function removeBackground(canvas, tol = 28) {
  const { width: w, height: h } = canvas;
  const out = createCanvas(w, h);
  out.data.set(canvas.data);
  let transparent = 0;
  for (let i = 3; i < canvas.data.length; i += 4) if (canvas.data[i] < 128) transparent++;
  if (transparent / (w * h) > 0.05) {
    for (let i = 3; i < out.data.length; i += 4) out.data[i] = out.data[i] >= 128 ? 255 : 0;
    return out;
  }

  const corners = [getPixel(canvas, 0, 0), getPixel(canvas, w - 1, 0), getPixel(canvas, 0, h - 1), getPixel(canvas, w - 1, h - 1)];
  const bg = [0, 1, 2].map((c) => {
    const v = corners.map((p) => p[c]).sort((a, b) => a - b);
    return (v[1] + v[2]) / 2;
  });
  const close = (x, y) => {
    const p = getPixel(canvas, x, y);
    return Math.max(Math.abs(p[0] - bg[0]), Math.abs(p[1] - bg[1]), Math.abs(p[2] - bg[2])) <= tol;
  };
  const bgMask = new Uint8Array(w * h);
  const queue = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h || bgMask[y * w + x] || !close(x, y)) return;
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

/**
 * 1px 暗色輪郭の内側色への置換
 * 外周 (8 近傍のいずれかが空白) にある暗い画素 (RGB 平均 < dark) を、輪郭でない内側の隣接画素の色で塗り替える。
 * 画素を削除しないためシルエット寸法は変わらない。輪郭はスライスごとではなく完成後に 1 回だけ描くため。
 * @param {{ width: number, height: number, data: Uint8Array }} view ビュー
 * @param {number} [dark=70] 暗色とみなす RGB 平均の上限 (0 で無効)
 */
export function stripDarkOutline(view, dark = 70) {
  if (dark <= 0) return view;
  const { width: w, height: h } = view;
  const dirs8 = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];
  const line = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!opaque(view, x, y)) continue;
      const edge = dirs8.some(([dx, dy]) => !opaque(view, x + dx, y + dy));
      const p = getPixel(view, x, y);
      if (edge && (p[0] + p[1] + p[2]) / 3 < dark) line[y * w + x] = 1;
    }
  }
  const out = createCanvas(w, h);
  out.data.set(view.data);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!line[y * w + x]) continue;
      for (const [dx, dy] of dirs8) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && opaque(view, nx, ny) && !line[ny * w + nx]) {
          setPixel(out, x, y, getPixel(view, nx, ny));
          break;
        }
      }
    }
  }
  return out;
}

/**
 * ビュー行の色列 (参考実装 _edge_row)
 * 行の不透明範囲外の添字は範囲端の色で補う。
 * @returns {number[][] | null} length 個の RGB、行が空なら null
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

/** 左右反転 */
function mirrorX(view) {
  const out = createCanvas(view.width, view.height);
  for (let y = 0; y < view.height; y++) {
    for (let x = 0; x < view.width; x++) setPixel(out, x, y, getPixel(view, view.width - 1 - x, y));
  }
  return out;
}

/**
 * スライス内の空白までの 4 方向距離と最寄り面
 * face: 0=左(-x) 1=右(+x) 2=後(-y) 3=前(+y)。同距離は参考実装 (argmin) と同じく若い番号を採る。
 */
function faceDistances(occ, L, W) {
  const face = new Uint8Array(L * W);
  const depth = new Int32Array(L * W);
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < W; x++) {
      if (!occ[y * W + x]) continue;
      let left = 1;
      while (x - left >= 0 && occ[y * W + x - left]) left++;
      let right = 1;
      while (x + right < W && occ[y * W + x + right]) right++;
      let back = 1;
      while (y - back >= 0 && occ[(y - back) * W + x]) back++;
      let front = 1;
      while (y + front < L && occ[(y + front) * W + x]) front++;
      const d = [left, right, back, front];
      let f = 0;
      for (let i = 1; i < 4; i++) if (d[i] < d[f]) f = i;
      face[y * W + x] = f;
      depth[y * W + x] = d[f];
    }
  }
  return { face, depth };
}

/**
 * Visual-Hull カービングと着色 (参考実装 carve 準拠)
 *
 * - 立体: top が不透明 かつ side の行が不透明 かつ (front または左右反転した back) の行が不透明
 * - 上が空いているボクセルは上面図の色、ただし上 2px 以内に段差がある外周 2px は側面扱い
 * - 覆われたボクセルは最寄り面 (左右=side、後=back、前=front) の同じ行の色、内部は直上スライスの色
 * - shade>0 では側面・段差の外周 2px を低いスライスほど暗くする
 * @param {{ top: object, side: object, front: object, back: object }} views
 *   top (W×L, 前方が下) / side (L×H, 前方が左) / front (W×H) / back (W×H, 後ろから見た絵)
 * @param {{ shade?: number }} [options]
 * @returns {{ sheet: object, sliceW: number, sliceH: number, sliceCount: number }} 地面スライスが左端の横一列シート
 */
export function carveSlices(views, options = {}) {
  const shade = options.shade ?? 0.2;
  const { top } = views;
  const W = top.width;
  const L = top.height;
  const H = views.side.height;
  const side = views.side;
  const front = views.front;
  const back = mirrorX(views.back);

  const occ = [];
  for (let z = 0; z < H; z++) {
    const r = H - 1 - z;
    const o = new Uint8Array(L * W);
    for (let y = 0; y < L; y++) {
      if (!opaque(side, L - 1 - y, r)) continue;
      for (let x = 0; x < W; x++) {
        if (opaque(top, x, y) && (opaque(front, x, r) || opaque(back, x, r))) o[y * W + x] = 1;
      }
    }
    occ.push(o);
  }

  const sheet = createCanvas(W * H, L);
  const covered = new Uint8Array(L * W);
  for (let z = H - 1; z >= 0; z--) {
    const r = H - 1 - z;
    const o = occ[z];
    const above = covered.slice();
    for (let i = 0; i < o.length; i++) covered[i] |= o[i];
    if (!o.some((v) => v)) continue;

    const { face, depth } = faceDistances(o, L, W);
    const sideRow = edgeRow(side, r, L).reverse(); // side の列 u は y = L-1-u
    const backRow = edgeRow(back, r, W);
    const frontRow = edgeRow(front, r, W);
    const factor = 1 - shade * (1 - z / Math.max(H - 1, 1)) - shade * 0.4;

    for (let y = 0; y < L; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (!o[i]) continue;
        let nearAbove = false;
        for (let dy = -2; dy <= 2 && !nearAbove; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const ny = y + dy;
            const nx = x + dx;
            if (ny >= 0 && nx >= 0 && ny < L && nx < W && above[ny * W + nx]) {
              nearAbove = true;
              break;
            }
          }
        }
        const steep = !above[i] && depth[i] <= 2 && nearAbove;
        let rgb;
        if (!above[i] && !steep) {
          rgb = getPixel(top, x, y).slice(0, 3);
        } else if (above[i] && depth[i] > 2 && z + 1 < H && getPixel(sheet, (z + 1) * W + x, y)[3] > 0) {
          rgb = getPixel(sheet, (z + 1) * W + x, y).slice(0, 3);
        } else {
          const f = face[i];
          if (f < 2 && sideRow) rgb = sideRow[y];
          else if (f === 2 && backRow) rgb = backRow[x];
          else if (f === 3 && frontRow) rgb = frontRow[x];
          else rgb = getPixel(top, x, y).slice(0, 3);
        }
        if (shade && (above[i] || steep) && depth[i] <= 2) {
          rgb = rgb.map((c) => Math.min(255, Math.max(0, Math.trunc(c * factor))));
        }
        setPixel(sheet, z * W + x, y, [rgb[0], rgb[1], rgb[2], 255]);
      }
    }
  }
  return { sheet, sliceW: W, sliceH: L, sliceCount: H };
}

/**
 * 1 スライスの占有マスク
 * @returns {Uint8Array}
 */
function sliceMask(slices, z) {
  const { sheet, sliceW: w, sliceH: h } = slices;
  const m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = getPixel(sheet, z * w + x, y)[3] > 0 ? 1 : 0;
  return m;
}

/**
 * 2×2 ブロックを含まない部品 (1px の柱・ロープ・アンテナ) の判定
 * @returns {boolean} そのスライスに細い部品があるか
 */
function hasThinPart(m, w, h) {
  const block = new Uint8Array(w * h);
  for (let y = 0; y + 1 < h; y++) {
    for (let x = 0; x + 1 < w; x++) {
      if (m[y * w + x] && m[y * w + x + 1] && m[(y + 1) * w + x] && m[(y + 1) * w + x + 1]) {
        block[y * w + x] = block[y * w + x + 1] = block[(y + 1) * w + x] = block[(y + 1) * w + x + 1] = 1;
      }
    }
  }
  const seen = new Uint8Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (!m[start] || seen[start]) continue;
    const stack = [start];
    seen[start] = 1;
    let solid = false;
    while (stack.length > 0) {
      const i = stack.pop();
      if (block[i]) solid = true;
      const x = i % w;
      const y = (i - x) / w;
      for (const [nx, ny] of [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1],
      ]) {
        const j = ny * w + nx;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && m[j] && !seen[j]) {
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
    if (!solid) return true;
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
 * @param {(x: number, y: number) => number[] | null} sample スライス座標の色 (範囲外・空は null)
 */
function blitRotated(target, sample, { cx, baseY, squash, ca, sa, w, h }) {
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
 * スタックの検証用 1 倍画像レンダリング (参考実装 render_stack_image 準拠)
 * 各スライスを中心 ((w-1)/2, (h-1)/2) で回転 → 縦に squash → round(z × spacing) 持ち上げ、最近傍で描く。
 * 落ち影 (全スライスの接地投影を +2,+3 ずらす) を先に描き、アウトラインは完成したスタックの外周に 1 回だけ描く。
 * @param {{ sheet: object, sliceW: number, sliceH: number, sliceCount: number }} slices
 * @param {number} angleDeg 回転角 [度]。0 で前方が下
 * @param {{ squash?: number, spacing?: number, shadow?: boolean, outline?: boolean }} [options]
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
  if (shadow) {
    const foot = new Uint8Array(w * h);
    for (let z = 0; z < n; z++) {
      const m = sliceMask(slices, z);
      for (let i = 0; i < m.length; i++) foot[i] |= m[i];
    }
    blitRotated(canvas, (x, y) => (foot[y * w + x] ? SHADOW_RGBA : null), { ...geom, cx: cx + 2, baseY: baseY + 3 });
  }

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

  if (outline) {
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        if (opaque(body, x, y)) continue;
        if (opaque(body, x - 1, y) || opaque(body, x + 1, y) || opaque(body, x, y - 1) || opaque(body, x, y + 1)) {
          setPixel(canvas, x, y, OUTLINE_RGBA);
        }
      }
    }
  }
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const p = getPixel(body, x, y);
      if (p[3] > 0) setPixel(canvas, x, y, p);
    }
  }
  return canvas;
}
