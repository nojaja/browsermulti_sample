// スプライトのソース (assets_src/<cat>/<id>/<id>_4view.png + 任意の <id>.json) の読み込みとスライス生成
//   - slicer 'legacy': 既存 blueprint から書き出した 4面図用。従来の viewsToSlices + 減色で、現行スライスとバイト一致させる
//   - slicer 'cook'  : 外部提供の 4面図用 (既定)。背景除去 → 上部基準 fit → 輪郭の内側色置換 → SpriteCook 準拠の carve
//   描画枠 (frame) を指定した場合は立体を XY 中央・Z 下端 (zOffset 層目) に配置する。省略時は立体の外接範囲。
import fs from 'node:fs';
import path from 'node:path';
import { carveSlices, removeBackground, stripDarkOutline } from './sprite_cook_slicer.mjs';
import {
  composeFourViewSheet,
  conformViewsToHull,
  createCanvas,
  deriveFourViewDims,
  fitViewsToTop,
  getPixel,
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
    generateDamaged: Boolean(sprite.generateDamaged),
    bakeUiIcon: Boolean(sprite.bakeUiIcon),
    hasOutline: Boolean(sprite.hasOutline),
    display: resolveDisplay(json?.display),
    credit: json?.credit ?? null,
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
 * @returns {{ sheet: object, sliceW: number, sliceH: number, sliceCount: number }}
 */
export function buildSlicesFromSheet(sheet, config) {
  let slices;
  if (config.slicer === 'legacy') {
    const split = splitFourViewSheet(sheet);
    const { dims, issues } = deriveFourViewDims(split);
    if (issues.length > 0) throw new Error(`4面図の寸法が整合しません: ${issues.join(', ')}`);
    const views = config.hasOutline ? Object.fromEntries(Object.entries(split).map(([k, v]) => [k, stripOuterOutline(v)])) : split;
    const raw = viewsToSlices(views, dims);
    slices = { ...raw, sheet: quantizeCanvas(raw.sheet) };
  } else {
    const views = fitViewsToTop(splitFourViewSheet(removeBackground(sheet)));
    const clean = Object.fromEntries(Object.entries(views).map(([k, v]) => [k, stripDarkOutline(v)]));
    slices = carveSlices(clean, { shade: config.shade });
  }
  return config.frame ? placeSlicesInFrame(slices, config.frame) : slices;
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
 * @param {{ generateDamaged?: boolean, bakeUiIcon?: boolean, hasOutline?: boolean }} options 差分生成・UI アイコン・輪郭の有無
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
  for (const key of ['generateDamaged', 'bakeUiIcon', 'hasOutline']) {
    if (options[key] !== undefined) sprite[key] = Boolean(options[key]);
  }
  return { sheet: composeFourViewSheet(conformViewsToHull(bp.views, bp.dims)), sprite };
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
      sources.push({ category, id, dir, json, config: resolveSpriteConfig(category, json), sheet: readPng(sheetPath) });
    }
  }
  return sources;
}
