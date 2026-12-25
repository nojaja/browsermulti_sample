// スプライトのソース (assets_src/<cat>/<id>/<id>_4view.png + 任意の <id>.json) の読み込みとスライス生成
//   - slicer 'legacy': 既存 blueprint から書き出した 4面図用。従来の viewsToSlices + 減色で、現行スライスとバイト一致させる
//   - slicer 'cook'  : 外部提供の 4面図用 (既定)。背景除去 → 上部基準 fit → 輪郭の内側色置換 → SpriteCook 準拠の carve
//   描画枠 (frame) を指定した場合は立体を XY 中央・Z 下端 (zOffset 層目) に配置する。省略時は立体の外接範囲。
import fs from 'node:fs';
import path from 'node:path';
import { readPaletteColumns, recolorCanvas } from './sprite_palette.mjs';
import { carveSlices, removeBackground, stripDarkOutline } from './sprite_cook_slicer.mjs';
import {
  composeFourViewSheet,
  conformViewsToHull,
  createCanvas,
  deriveFourViewDims,
  fitViewsToTop,
  getPixel,
  measureFourViewRects,
  quantizeCanvas,
  readPng,
  setPixel,
  splitFourViewSheet,
  stripOuterOutline,
  viewsToSlices,
} from './sprite_stack_pipeline.mjs';

/** スライサーの種類 */
const SLICERS = ['legacy', 'cook'];

/**
 * 正の数か
 * @param {unknown} v 値
 */
function isPositive(v) {
  return typeof v === 'number' && Number.isFinite(v) && v > 0;
}

/**
 * 描画枠の検証
 * @param {unknown} frame <id>.json の sprite.frame
 * @returns {{ sliceW: number, sliceH: number, sliceCount: number, zOffset: number } | null}
 */
function resolveFrame(frame) {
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
function resolveDisplay(display) {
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
 * @param {string} category カテゴリ（ディレクトリ名）
 * @param {object | undefined} json <id>.json の内容（無ければ undefined）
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
    bakeUiIcon: Boolean(sprite.bakeUiIcon),
    hasOutline: Boolean(sprite.hasOutline),
    display: resolveDisplay(json?.display),
    credit: json?.credit ?? null,
    palette: sprite.palette ?? null,
  };
}

/**
 * スライスシートの描画枠への配置
 * 立体を XY は描画枠の中央、Z は frame.zOffset 層目から積む。
 * @param {{ sheet: object, sliceW: number, sliceH: number, sliceCount: number }} slices 外接範囲のスライス
 * @param {{ sliceW: number, sliceH: number, sliceCount: number, zOffset: number }} frame 描画枠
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
    for (let y = 0; y < slices.sliceH; y++) {
      for (let x = 0; x < slices.sliceW; x++) {
        const px = getPixel(slices.sheet, z * slices.sliceW + x, y);
        if (px[3] > 0) setPixel(out, (z + frame.zOffset) * frame.sliceW + padX + x, padY + y, px);
      }
    }
  }
  return { sheet: out, sliceW: frame.sliceW, sliceH: frame.sliceH, sliceCount: frame.sliceCount };
}

/**
 * 2×2 4面図からのスライス生成
 * @param {{ width: number, height: number, data: Uint8Array }} sheet 4面図シート
 * @param {ReturnType<typeof resolveSpriteConfig>} config スプライト設定
 * @param {Map<string, number[]>} [colors] 色違いの対応表（パレットの 1 列。省略時は 4面図の色のまま）
 * @returns {{ sheet: object, sliceW: number, sliceH: number, sliceCount: number }}
 */
export function buildSlicesFromSheet(sheet, config, colors = new Map()) {
  const { slices } = carveRawSlices(sheet, config, colors);
  return config.frame ? placeSlicesInFrame(slices, config.frame) : slices;
}

/**
 * 4面図から外接範囲のスライスと、各ビューの切り出し矩形 (シート座標) とビュー (縮尺合わせ後) を求める
 * @param {{ width: number, height: number, data: Uint8Array }} sheet 4面図シート
 * @param {ReturnType<typeof resolveSpriteConfig>} config スプライト設定
 * @param {Map<string, number[]>} [colors] 色違いの対応表。legacy では減色の後（基準パレットに無い色も使えるように）、
 *   cook では輪郭の除去の後・陰影の前に塗り替える（どちらも立体の形は元の色のときと変わらない）
 */
function carveRawSlices(sheet, config, colors = new Map()) {
  if (config.slicer === 'legacy') {
    const rects = measureFourViewRects(sheet);
    const split = splitFourViewSheet(sheet);
    const { dims, issues } = deriveFourViewDims(split);
    if (issues.length > 0) throw new Error(`4面図の寸法が整合しません: ${issues.join(', ')}`);
    const views = config.hasOutline ? Object.fromEntries(Object.entries(split).map(([k, v]) => [k, stripOuterOutline(v)])) : split;
    const raw = viewsToSlices(views, dims);
    return { slices: { ...raw, sheet: recolorCanvas(quantizeCanvas(raw.sheet), colors) }, rects, views, backMirrored: false };
  }
  const opaqueSheet = removeBackground(sheet);
  const rects = measureFourViewRects(opaqueSheet);
  const views = fitViewsToTop(splitFourViewSheet(opaqueSheet));
  const clean = Object.fromEntries(Object.entries(views).map(([k, v]) => [k, recolorCanvas(stripDarkOutline(v), colors)]));
  return { slices: carveSlices(clean, { shade: config.shade }), rects, views, backMirrored: true };
}

/** 灯火マスクの色分け（各チャンネルのしきい値） */
const LIGHT_HI = 200;
const LIGHT_LO = 80;
/** 自動で求める前照灯・尾灯の位置（幅に対する左右の割合と、高さに対する割合） */
const DEFAULT_LIGHT_SIDES = [0.2, 0.8];
const DEFAULT_LIGHT_HEIGHT = 0.35;
/** 自動で求める回転灯の大きさ（幅・全長に対する割合と、屋根の上に載せる層数） */
const DEFAULT_SIREN_WIDTH = 0.35;
const DEFAULT_SIREN_LENGTH = 0.1;
const DEFAULT_SIREN_LAYERS = 2;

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

/** 1 台の扉の枚数の範囲 */
const MIN_DOORS = 2;
const MAX_DOORS = 6;

/**
 * 灯火マスクの扉の画素の種類
 * 緑 (G 高、R・B 低) = 乗員用の扉（運転席・助手席・後席など）、シアン (G・B 高、R 低) = 乗客専用の扉（バスなど）。
 * @param {ArrayLike<number>} rgba 画素
 * @returns {'crew' | 'passenger' | null} 種類（対象外・半透明は null）
 */
export function classifyDoorColor(rgba) {
  const [r, g, b, a] = rgba;
  if (a < 128 || g < LIGHT_HI || r > LIGHT_LO) return null;
  if (b <= LIGHT_LO) return 'crew';
  return b >= LIGHT_HI ? 'passenger' : null;
}

/**
 * 連続する値を 1 つの範囲にまとめる
 * @param {Set<number>} cells 塗られた位置
 * @returns {[number, number][]} 範囲（半開区間）
 */
function toRuns(cells) {
  const runs = [];
  for (const c of [...cells].sort((a, b) => a - b)) {
    const last = runs.at(-1);
    if (last && last[1] === c) last[1] = c + 1;
    else runs.push([c, c + 1]);
  }
  return runs;
}

/**
 * 灯火マスクに塗った扉の、側・種類ごとの前後の位置（前端からの画素）と高さを集める
 * 側面図の塗りは左右両側の扉、上面図の塗りは塗った側だけの扉とする（上面図は前方が下、左が車体の右側）。
 * 高さは側面図の塗りの縦の範囲。上面図の扉は、正面図の同じ側に同じ色で塗った縦の範囲を使う（正面図も左が車体の右側）。
 * @param {{ width: number, height: number, data: Uint8Array }} mask 灯火マスク
 * @param {Record<string, { x: number, y: number, width: number, height: number }>} rects 4面図の切り出し矩形
 * @returns {{ side: 1 | -1, use: 'crew' | 'passenger', cells: Set<number>, rows: Map<number, number[]>, frontRows: number[] }[]}
 *   側・種類ごとの塗り（rows は側面図の前後の位置ごとの、frontRows は正面図の、上端からの高さの割合）
 */
function collectDoorPaint(mask, rects) {
  const groups = [1, -1].flatMap((side) => ['crew', 'passenger'].map((use) => ({ side, use, cells: new Set(), rows: new Map(), frontRows: [] })));
  const { top, side: sideRect, front } = rects;
  const L = top.height;
  const groupsOf = (use, sides) => groups.filter((g) => g.use === use && sides.includes(g.side));
  const sideOf = (x, rect) => (x < rect.width / 2 ? 1 : -1);
  for (let y = 0; y < sideRect.height; y++) {
    for (let x = 0; x < sideRect.width; x++) {
      const use = classifyDoorColor(getPixel(mask, sideRect.x + x, sideRect.y + y));
      const at = Math.floor(((x + 0.5) * L) / sideRect.width);
      for (const g of groupsOf(use, [1, -1])) {
        g.cells.add(at);
        g.rows.set(at, [...(g.rows.get(at) ?? []), y / sideRect.height, (y + 1) / sideRect.height]);
      }
    }
  }
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < top.width; x++) {
      const use = classifyDoorColor(getPixel(mask, top.x + x, top.y + y));
      for (const g of groupsOf(use, [sideOf(x, top)])) g.cells.add(L - 1 - y);
    }
  }
  for (let y = 0; y < front.height; y++) {
    for (let x = 0; x < front.width; x++) {
      const use = classifyDoorColor(getPixel(mask, front.x + x, front.y + y));
      for (const g of groupsOf(use, [sideOf(x, front)])) g.frontRows.push(y / front.height, (y + 1) / front.height);
    }
  }
  return groups;
}

/**
 * 扉 1 枚の下端と上端
 * @param {{ rows: Map<number, number[]>, frontRows: number[] }} paint 側・種類ごとの塗り
 * @param {number} from 扉の前端
 * @param {number} to 扉の後端
 * @param {(ratio: number) => number} toUp 上端からの割合を、描画枠の高さに対する割合へ変換する関数
 * @returns {{ bottom: number, top: number } | {}} 下端と上端（高さの塗りが無ければ空）
 */
function doorHeights({ rows, frontRows }, from, to, toUp) {
  const own = [];
  for (let at = from; at < to; at++) own.push(...(rows.get(at) ?? []));
  const used = own.length > 0 ? own : frontRows;
  if (used.length === 0) return {};
  return { bottom: toUp(Math.max(...used)), top: toUp(Math.min(...used)) };
}

/**
 * 車両の扉の配置
 * 灯火マスク (<id>_lights.png) に塗った扉を、前後に連続する塗りごとに 1 枚とする。前後に並ぶ扉は 1px 以上空けて塗る。
 * 返す位置と長さは描画枠（frame。無ければ立体の外接範囲）の全長に対する割合で、先頭は運転席の扉（右側でいちばん前の乗員用の扉）。
 * @param {{ width: number, height: number, data: Uint8Array }} sheet 4面図シート
 * @param {ReturnType<typeof resolveSpriteConfig>} config スプライト設定
 * @param {{ width: number, height: number, data: Uint8Array } | null} mask 灯火マスク
 * @returns {{ side: 1 | -1, hinge: number, length: number, bottom?: number, top?: number, use: 'crew' | 'passenger' }[] | null}
 *   扉（hinge は扉の前端: 前方 +0.5〜後方 -0.5、bottom・top は描画枠の高さに対する割合: 接地 0〜上端 1）。塗りが無ければ null
 * @throws 扉が 2〜6 枚でない、または右側に乗員用の扉が無い場合
 */
export function buildVehicleDoors(sheet, config, mask) {
  if (!mask) return null;
  const rects = measureFourViewRects(config.slicer === 'legacy' ? sheet : removeBackground(sheet));
  const L = rects.top.height;
  const sliceH = config.frame?.sliceH ?? L;
  const padFront = sliceH - L - Math.floor((sliceH - L) / 2);
  const H = Math.round((rects.side.height * L) / rects.side.width);
  const toUp = (ratio) => ((1 - ratio) * H + (config.frame?.zOffset ?? 0)) / (config.frame?.sliceCount ?? H);
  const doors = collectDoorPaint(mask, rects).flatMap((paint) =>
    toRuns(paint.cells).map(([from, to]) => ({
      side: paint.side,
      hinge: 0.5 - (from + padFront) / sliceH,
      length: (to - from) / sliceH,
      ...doorHeights(paint, from, to, toUp),
      use: paint.use,
    })),
  );
  if (doors.length === 0) return null;
  if (doors.length < MIN_DOORS || doors.length > MAX_DOORS) {
    throw new Error(`扉は ${MIN_DOORS}〜${MAX_DOORS} 枚で塗ってください（${doors.length} 枚あります。前後に並ぶ扉は 1px 以上空ける）`);
  }
  doors.sort((a, b) => b.hinge - a.hinge || b.side - a.side);
  const driver = doors.find((d) => d.side === 1 && d.use === 'crew');
  if (!driver) throw new Error('右側に乗員用の扉（緑）がありません（いちばん前の扉が運転席になります）');
  return [driver, ...doors.filter((d) => d !== driver)];
}

/**
 * 車両を描く高さ [m]（表示サイズの上書きが無ければ 1 スライス = 0.1m）
 * @param {{ width: number, height: number, data: Uint8Array }} sheet 4面図シート
 * @param {ReturnType<typeof resolveSpriteConfig>} config スプライト設定
 * @returns {number} 高さ
 */
export function resolveDisplayHeight(sheet, config) {
  if (config.display?.heightMeters) return config.display.heightMeters;
  if (config.frame) return config.frame.sliceCount * 0.1;
  const { top, side } = measureFourViewRects(config.slicer === 'legacy' ? sheet : removeBackground(sheet));
  return Math.round((side.height * top.height) / side.width) * 0.1;
}

/**
 * ボクセル 1 個の範囲（半開区間）
 * @returns {{ x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, top: boolean }}
 */
function voxelBox(x, y, z, top = false) {
  return { x0: x, x1: x + 1, y0: y, y1: y + 1, z0: z, z1: z + 1, top };
}

/**
 * ビュー上の 1 画素が写す立体の表面のボクセル（ボクセル座標。x=0 が右側面、y=L-1 が前方、z=0 が接地）
 * 上面図は真上から、正面図は前から、背面図は後ろから、側面図は左右両側から視線を飛ばし、最初に当たったボクセルを返す。
 * @param {(x: number, y: number, z: number) => boolean} solid 占有判定
 * @param {{ W: number, L: number, H: number }} dims 外接寸法
 * @param {'top' | 'side' | 'front' | 'back'} name ビュー
 * @param {number} u ビュー上の列
 * @param {number} v ビュー上の行
 * @param {boolean} backMirrored 背面図が後ろから見た絵（左右反転）か
 * @returns {ReturnType<typeof voxelBox>[]} 当たったボクセル（当たらなければ空）
 */
function surfaceVoxels(solid, dims, name, u, v, backMirrored) {
  const { W, L, H } = dims;
  if (name === 'top') {
    for (let z = H - 1; z >= 0; z--) if (solid(u, v, z)) return [voxelBox(u, v, z, true)];
    return [];
  }
  const z = H - 1 - v;
  if (name === 'front') {
    for (let y = L - 1; y >= 0; y--) if (solid(u, y, z)) return [voxelBox(u, y, z)];
    return [];
  }
  if (name === 'back') {
    const x = backMirrored ? W - 1 - u : u;
    for (let y = 0; y < L; y++) if (solid(x, y, z)) return [voxelBox(x, y, z)];
    return [];
  }
  // 側面図（左側面から見た絵。前方が左）は左右対称とみなし両側面に置く
  const y = L - 1 - u;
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
 * 接している（重なる・辺や角で触れる）範囲を 1 灯にまとめる
 * @param {ReturnType<typeof voxelBox>[]} boxes ボクセル
 * @returns {ReturnType<typeof voxelBox>[][]} 灯ごとのボクセル
 */
function clusterBoxes(boxes) {
  const parent = boxes.map((_, i) => i);
  const find = (i) => {
    let r = i;
    while (parent[r] !== r) r = parent[r];
    return r;
  };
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
 * @param {(x: number, y: number, z: number) => boolean} solid 占有判定
 * @param {number} H 高さ
 */
function columnTop(solid, x, y, H) {
  for (let z = H - 1; z >= 0; z--) if (solid(x, y, z)) return z;
  return -1;
}

/**
 * 灯 1 つの範囲（外接直方体）
 * 上面図だけで塗った灯は厚みが分からないため、塗った範囲のすぐ外側の屋根の高さ（中央値）を求め、
 * 灯の上面からその屋根の 1 層上までを灯の範囲とする（屋根と同じ高さなら 1 層）。描かれた灯の上に箱を積み上げないため。
 * @param {ReturnType<typeof voxelBox>[]} boxes 灯のボクセル
 * @param {(x: number, y: number, z: number) => boolean} solid 占有判定
 * @param {{ W: number, L: number, H: number }} dims 外接寸法
 */
function lightBounds(boxes, solid, dims) {
  const span = (list, k) => [Math.min(...list.map((b) => b[`${k}0`])), Math.max(...list.map((b) => b[`${k}1`]))];
  const [x0, x1] = span(boxes, 'x');
  const [y0, y1] = span(boxes, 'y');
  let [z0, z1] = span(boxes, 'z');
  const tops = boxes.filter((b) => b.top);
  if (tops.length > 0) {
    const [tx0, tx1] = span(tops, 'x');
    const [ty0, ty1] = span(tops, 'y');
    const zTop = Math.max(...tops.map((b) => b.z0));
    const ring = [];
    for (let y = ty0 - 1; y <= ty1; y++) {
      for (let x = tx0 - 1; x <= tx1; x++) {
        const inside = x >= tx0 && x < tx1 && y >= ty0 && y < ty1;
        if (inside || x < 0 || y < 0 || x >= dims.W || y >= dims.L) continue;
        const z = columnTop(solid, x, y, dims.H);
        if (z >= 0) ring.push(z);
      }
    }
    ring.sort((a, b) => a - b);
    const roof = ring.length > 0 ? ring[Math.floor(ring.length / 2)] : zTop;
    z0 = Math.min(z0, roof < zTop ? roof + 1 : zTop);
  }
  return { x0, x1, y0, y1, z0, z1 };
}

/**
 * 車両の灯火の範囲（前照灯・尾灯・回転灯）
 * 灯火マスク (<id>_lights.png。4面図と同じ 2×2 配置・同じ画像サイズ) の塗りを 4面図と同じ矩形・縮尺でビューへ写し、
 * そのビューの視線で最初に当たる立体のボクセルを灯とする。接しているボクセルは 1 灯にまとめ、外接直方体を灯の範囲とする。
 * 塗りの無い種類は立体の前面・後面・屋根から自動で求める（回転灯は屋根の中央に 2 層載せる）。
 * 返す範囲は描画枠（frame。無ければ立体の外接範囲）に対する割合で、ゲーム側は表示サイズを掛けて使う。
 * @param {{ width: number, height: number, data: Uint8Array }} sheet 4面図シート
 * @param {ReturnType<typeof resolveSpriteConfig>} config スプライト設定
 * @param {{ width: number, height: number, data: Uint8Array } | null} mask 灯火マスク
 * @returns {{ head: object[], tail: object[], siren: object[] }} 灯ごとの中心
 *   { forward: 前方 +0.5〜後方 -0.5, right: 右側 +0.5〜左側 -0.5, up: 接地 0〜上端 1 } と大きさ { length, width, height }、
 *   回転灯は点灯パターン pattern: 'flash' | 'rotate'
 */
export function buildVehicleLights(sheet, config, mask) {
  if (mask && (mask.width !== sheet.width || mask.height !== sheet.height)) {
    throw new Error(`灯火マスク (lights) の画像サイズ ${mask.width}x${mask.height} が 4面図 ${sheet.width}x${sheet.height} と違います`);
  }
  const { slices, rects, views, backMirrored } = carveRawSlices(sheet, config);
  const W = slices.sliceW;
  const L = slices.sliceH;
  const H = slices.sliceCount;
  const solid = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < L && z < H && getPixel(slices.sheet, z * W + x, y)[3] > 0;
  const dims = { W, L, H };

  const voxels = { head: [], tail: [], sirenFlash: [], sirenRotate: [] };
  for (const name of mask ? ['top', 'side', 'front', 'back'] : []) {
    const rect = rects[name];
    const target = views[name];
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
  // 自動: 前照灯・尾灯は前面・後面の左右 3×2px
  const row = H - 1 - Math.round(DEFAULT_LIGHT_HEIGHT * (H - 1));
  const lamp = (view) =>
    DEFAULT_LIGHT_SIDES.flatMap((f) => {
      const c = Math.round(f * (W - 1));
      const out = [];
      for (let u = Math.max(0, c - 1); u <= Math.min(W - 1, c + 1); u++) {
        for (let v = row - 1; v <= row; v++) out.push(...surfaceVoxels(solid, dims, view, u, v, false));
      }
      return out;
    });
  if (voxels.head.length === 0) voxels.head = lamp('front');
  if (voxels.tail.length === 0) voxels.tail = lamp('back');

  const bounds = (kind) => clusterBoxes(voxels[kind]).map((g) => lightBounds(g, solid, dims));
  const sirens = [
    ...bounds('sirenFlash').map((b) => ({ ...b, pattern: 'flash' })),
    ...bounds('sirenRotate').map((b) => ({ ...b, pattern: 'rotate' })),
  ];
  if (sirens.length === 0) {
    // 自動: 回転灯は屋根の中央に載せる（点滅）
    const dw = Math.max(1, Math.round(W * DEFAULT_SIREN_WIDTH));
    const dl = Math.max(1, Math.round(L * DEFAULT_SIREN_LENGTH));
    const x0 = Math.round((W - dw) / 2);
    const y0 = Math.round((L - dl) / 2);
    let roof = -1;
    for (let y = y0; y < y0 + dl; y++) for (let x = x0; x < x0 + dw; x++) roof = Math.max(roof, columnTop(solid, x, y, H));
    sirens.push({ x0, x1: x0 + dw, y0, y1: y0 + dl, z0: roof + 1, z1: roof + 1 + DEFAULT_SIREN_LAYERS, pattern: 'flash' });
  }

  const frame = config.frame ?? { sliceW: W, sliceH: L, sliceCount: H, zOffset: 0 };
  const padX = Math.floor((frame.sliceW - W) / 2);
  const padY = Math.floor((frame.sliceH - L) / 2);
  const round = (n) => Math.round(n * 1e6) / 1e6 + 0;
  const toAnchor = ({ x0, x1, y0, y1, z0, z1, pattern }) => ({
    forward: round(((y0 + y1) / 2 + padY) / frame.sliceH - 0.5),
    right: round(0.5 - ((x0 + x1) / 2 + padX) / frame.sliceW),
    up: round(((z0 + z1) / 2 + frame.zOffset) / frame.sliceCount),
    length: round((y1 - y0) / frame.sliceH),
    width: round((x1 - x0) / frame.sliceW),
    height: round((z1 - z0) / frame.sliceCount),
    ...(pattern ? { pattern } : {}),
  });
  const order = (a, b) => a.x0 - b.x0 || a.y0 - b.y0 || a.z0 - b.z0;
  return {
    head: bounds('head').sort(order).map(toAnchor),
    tail: bounds('tail').sort(order).map(toAnchor),
    siren: sirens.sort(order).map(toAnchor),
  };
}

/**
 * 最下層から連続する空スライス数
 * @param {{ sheet: object, sliceW: number, sliceH: number, sliceCount: number }} slices
 */
function countEmptyBottomLayers(slices) {
  for (let z = 0; z < slices.sliceCount; z++) {
    for (let y = 0; y < slices.sliceH; y++) {
      for (let x = 0; x < slices.sliceW; x++) {
        if (getPixel(slices.sheet, z * slices.sliceW + x, y)[3] > 0) return z;
      }
    }
  }
  return slices.sliceCount;
}

/**
 * blueprint から assets_src 用ソースを作る（4面図 + sprite 設定）
 * 4面図は立体に寄与しない余剰ピクセルを除いた正投影として書き出し、描画枠には現行スライスのキャンバスと
 * 最下層の空き層数 (zOffset) を記録する。legacy スライサーで再生成したとき現行スライスとバイト一致させるため。
 * @param {{ views: object, dims: { width: number, length: number, height: number, sliceW?: number, sliceH?: number } }} bp blueprint
 * @param {{ bakeUiIcon?: boolean, hasOutline?: boolean }} options UI アイコン・輪郭の有無
 * @returns {{ sheet: object, sprite: object }}
 */
export function buildBlueprintSource(bp, options) {
  const current = viewsToSlices(bp.views, bp.dims);
  const sprite = {
    slicer: 'legacy',
    frame: {
      sliceW: current.sliceW,
      sliceH: current.sliceH,
      sliceCount: current.sliceCount,
      zOffset: countEmptyBottomLayers(current),
    },
  };
  for (const key of ['bakeUiIcon', 'hasOutline']) {
    if (options[key] !== undefined) sprite[key] = Boolean(options[key]);
  }
  return { sheet: composeFourViewSheet(conformViewsToHull(bp.views, bp.dims)), sprite };
}

/**
 * blueprint から書き出してよいか
 * 提供された 4面図（sprite.slicer が cook のソース）は、同じ ID の blueprint があっても上書きしない。
 * @param {object | undefined} json 既存の <id>.json（無ければ undefined）
 * @returns {boolean} 書き出してよければ true
 */
export function shouldExportBlueprint(json) {
  return json?.sprite?.slicer !== 'cook';
}

/**
 * スプライトのカラーパレットの読み込み
 * 既定は自分のフォルダの <id>_palette.png。<id>.json の sprite.palette に同じカテゴリの別の ID を書くと、そのパレットを共用する。
 * @param {string} catDir カテゴリのディレクトリ
 * @param {string} id スプライトの ID
 * @param {ReturnType<typeof resolveSpriteConfig>} config スプライト設定
 * @returns {Map<string, number[]>[]} 列ごとの対応表（パレットが無ければ空）
 * @throws sprite.palette で指定したパレットが無い場合
 */
function readSourcePalette(catDir, id, config) {
  const owner = config.palette ?? id;
  const file = path.join(catDir, owner, `${owner}_palette.png`);
  if (fs.existsSync(file)) return readPaletteColumns(readPng(file));
  if (config.palette) throw new Error(`${id} の sprite.palette が指すパレットがありません: ${file}`);
  return [];
}

/**
 * スプライトソースの走査
 * <root>/<category>/<id>/<id>_4view.png を持つディレクトリを、カテゴリ順・ID 順に列挙する（4面図の無いディレクトリは対象外）。
 * @param {string} root assets_src ディレクトリ
 * @param {string[]} categories 対象カテゴリ（ディレクトリ名）
 */
export function readSpriteSources(root, categories) {
  const sources = [];
  for (const category of categories) {
    const catDir = path.join(root, category);
    if (!fs.existsSync(catDir)) continue;
    const ids = fs
      .readdirSync(catDir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
    for (const id of ids) {
      const dir = path.join(catDir, id);
      const sheetPath = path.join(dir, `${id}_4view.png`);
      if (!fs.existsSync(sheetPath)) continue;
      const jsonPath = path.join(dir, `${id}.json`);
      const json = fs.existsSync(jsonPath) ? JSON.parse(fs.readFileSync(jsonPath, 'utf8')) : undefined;
      const lightsPath = path.join(dir, `${id}_lights.png`);
      const lightsMask = fs.existsSync(lightsPath) ? readPng(lightsPath) : null;
      const config = resolveSpriteConfig(category, json);
      const palette = readSourcePalette(catDir, id, config);
      sources.push({ category, id, dir, json, config, sheet: readPng(sheetPath), lightsMask, palette });
    }
  }
  return sources;
}
