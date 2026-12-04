// ボクセルモデル → assets_src ソース一式（<id>_4view.png・<id>_lights.png・<id>.json）の同時書き出し
//
// 座標規約（ゲームの取り込み処理 scripts/lib/sprite_source.mjs と同じ）:
//   x: 0 = 物体の右側面 … W-1 = 左側面（上から見て前方を下にしたとき x=0 が画像の左）
//   y: 0 = 後端 … L-1 = 前端（上面図で前方が下）
//   z: 0 = 接地 … H-1 = 最上面
// 4面図は [[TOP, SIDE], [FRONT, BACK]]。SIDE は左側面を見た絵（前方が左）、BACK は後ろから見た絵。
// 各ビューの外側に 1px の暗色輪郭 (30,28,40) を付ける。取り込み時に輪郭は内側の色へ置き換えられ、
// 立体は各軸 +2px（輪郭ぶん）太る。ゲーム内の外形（輪郭込み）が W+2 × L+2 × H+2 になる点に注意。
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
 * @param {number} W 幅（x）
 * @param {number} L 全長（y、前方 = L-1）
 * @param {number} H 層数（z、接地 = 0）
 */
export function createModel(W, L, H) {
  const color = new Array(W * L * H).fill(null);
  const light = new Array(W * L * H).fill(null);
  const idx = (x, y, z) => (z * L + y) * W + x;
  const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < L && z < H;
  const m = {
    W,
    L,
    H,
    /** 色の取得（空は null） */
    get: (x, y, z) => (inside(x, y, z) ? color[idx(x, y, z)] : null),
    /** 灯の種類の取得 */
    lightAt: (x, y, z) => (inside(x, y, z) ? light[idx(x, y, z)] : null),
    /** 1 ボクセル（c = null で削除） */
    put(z, x, y, c) {
      if (!inside(x, y, z)) return;
      color[idx(x, y, z)] = c ? [c[0], c[1], c[2]] : null;
      if (!c) light[idx(x, y, z)] = null;
    },
    /** 層 z の矩形（両端含む） */
    rect(z, x0, x1, y0, y1, c) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.put(z, x, y, c);
    },
    /** 直方体（両端含む） */
    box(x0, x1, y0, y1, z0, z1, c) {
      for (let z = z0; z <= z1; z++) m.rect(z, x0, x1, y0, y1, c);
    },
    /** 層 z の車体断面（四隅を 1px 削って丸める） */
    body(z, y0, y1, c, { x0 = 1, x1 = W - 2, round = true } = {}) {
      m.rect(z, x0, x1, y0, y1, c);
      if (round) for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) m.put(z, x, y, null);
    },
    /**
     * 灯の指定（色も塗る場合は c を渡す。既存ボクセルにだけ付く）
     * @param {'head'|'tail'|'sirenFlash'|'sirenRotate'} kind 種類
     */
    light(kind, z, x, y, c = null) {
      if (!LIGHT_COLORS[kind]) throw new Error(`灯の種類が不正です: ${kind}`);
      if (c) m.put(z, x, y, c);
      if (inside(x, y, z) && color[idx(x, y, z)]) light[idx(x, y, z)] = kind;
    },
    /** 灯の直方体指定（両端含む） */
    lightBox(kind, x0, x1, y0, y1, z0, z1, c = null) {
      for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.light(kind, z, x, y, c);
    },
    /** 灯が 1 つでもあるか */
    hasLights: () => light.some((k) => k),
  };
  return m;
}

/**
 * ビューの 1 画素が写すボクセル（視線で最初に当たるもの）
 * @returns {[number, number, number] | null}
 */
function firstHit(m, view, u, v) {
  const { W, L, H } = m;
  if (view === 'top') {
    for (let z = H - 1; z >= 0; z--) if (m.get(u, v, z)) return [u, v, z];
    return null;
  }
  const z = H - 1 - v;
  if (view === 'side') {
    const y = L - 1 - u;
    for (let x = W - 1; x >= 0; x--) if (m.get(x, y, z)) return [x, y, z];
    return null;
  }
  if (view === 'front') {
    for (let y = L - 1; y >= 0; y--) if (m.get(u, y, z)) return [u, y, z];
    return null;
  }
  const x = W - 1 - u; // back: 後ろから見た絵（左右反転）
  for (let y = 0; y < L; y++) if (m.get(x, y, z)) return [x, y, z];
  return null;
}

/**
 * 塗ったボクセルの外接寸法（4面図は空の行・列を切り詰めて取り込まれるため、外形はこれで決まる）
 * @returns {[number, number, number]} 幅・全長・層数
 */
export function solidExtent(m) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-1, -1, -1];
  for (let z = 0; z < m.H; z++) {
    for (let y = 0; y < m.L; y++) {
      for (let x = 0; x < m.W; x++) {
        if (!m.get(x, y, z)) continue;
        [x, y, z].forEach((v, i) => {
          lo[i] = Math.min(lo[i], v);
          hi[i] = Math.max(hi[i], v);
        });
      }
    }
  }
  return hi[0] < 0 ? [0, 0, 0] : hi.map((v, i) => v - lo[i] + 1);
}

/** ビューの大きさ（輪郭なし） */
function viewSize(m, view) {
  if (view === 'top') return [m.W, m.L];
  if (view === 'side') return [m.L, m.H];
  return [m.W, m.H];
}

/**
 * 4面図と灯火マスクの作成
 * @param {ReturnType<typeof createModel>} m モデル
 * @param {{ margin?: number, outline?: boolean }} [opts] セル内の余白・輪郭の有無
 */
export function renderSources(m, { margin = 2, outline = true } = {}) {
  const pad = outline ? 1 : 0;
  const cell = Math.max(m.W, m.L, m.H) + pad * 2 + margin * 2;
  const size = cell * 2; // 偶数
  const sheet = core.createCanvas(size, size);
  const mask = core.createCanvas(size, size);
  const layout = { top: [0, 0], side: [1, 0], front: [0, 1], back: [1, 1] };
  for (const [view, [col, row]] of Object.entries(layout)) {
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
        const kind = m.lightAt(...hit);
        if (kind && LIGHT_VIEWS[kind].includes(view)) core.setPixel(mask, ox + u, oy + v, LIGHT_COLORS[kind]);
      }
    }
    if (!outline) continue;
    for (let v = -1; v <= vh; v++) {
      for (let u = -1; u <= vw; u++) {
        const on = (a, b) => a >= 0 && b >= 0 && a < vw && b < vh && solid[b * vw + a];
        if (on(u, v)) continue;
        if (on(u - 1, v) || on(u + 1, v) || on(u, v - 1) || on(u, v + 1)) core.setPixel(sheet, ox + u, oy + v, OUTLINE);
      }
    }
  }
  return { sheet, mask };
}

/**
 * assets_src ソース一式の書き出し
 * <outDir>/<id>_4view.png（必須）、<id>_lights.png（灯の指定があるとき）、<id>.json（json を渡したとき）を書く。
 * 出力先へはソースだけを書く（確認用の拡大画像は check_source が別の出力ディレクトリへ書く）。
 * @param {ReturnType<typeof createModel>} m モデル
 * @param {{ outDir: string, id: string, json?: object, outline?: boolean, margin?: number }} opts
 * @returns {Promise<string[]>} 書き出したファイル
 */
export async function exportSources(m, { outDir, id, json, outline = true, margin = 2 }) {
  const { sheet, mask } = renderSources(m, { margin, outline });
  const files = [];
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
 * スライスシート（横一列、左端 = z=0）からモデルを作る
 * 完成品スライス画像を 4面図ソースへ戻すとき用。半透明（α<128）は空とみなす。
 * @param {{ width: number, height: number, data: Uint8Array }} sheet スライスシート（1 倍）
 * @param {number} sliceW スライス幅
 * @param {{ trim?: boolean }} [opts] trim: 全層共通の外接範囲へ切り詰める
 */
export function modelFromSliceSheet(sheet, sliceW, { trim = true } = {}) {
  if (sheet.width % sliceW !== 0) throw new Error(`シート幅 ${sheet.width} がスライス幅 ${sliceW} で割り切れません`);
  const H = sheet.width / sliceW;
  const L = sheet.height;
  let [x0, x1, y0, y1, z0, z1] = [0, sliceW - 1, 0, L - 1, 0, H - 1];
  const opaque = (x, y, z) => core.getPixel(sheet, z * sliceW + x, y)[3] >= 128;
  if (trim) {
    [x0, x1, y0, y1, z0, z1] = [Infinity, -1, Infinity, -1, Infinity, -1];
    for (let z = 0; z < H; z++) {
      for (let y = 0; y < L; y++) {
        for (let x = 0; x < sliceW; x++) {
          if (!opaque(x, y, z)) continue;
          [x0, x1, y0, y1, z0, z1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y), Math.min(z0, z), Math.max(z1, z)];
        }
      }
    }
    if (x1 < 0) throw new Error('スライスシートに不透明画素がありません');
  }
  const m = createModel(x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1);
  for (let z = z0; z <= z1; z++) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) if (opaque(x, y, z)) m.put(z - z0, x - x0, y - y0, core.getPixel(sheet, z * sliceW + x, y));
    }
  }
  return m;
}
