// 提供された 4面図の正規化（表示倍率の除去・目標サイズへの縮尺・偶数サイズ化）
// 取り込み処理は TOP の画素数をそのままゲーム内の大きさ（車両は 1px = 0.1m）とするため、
// 拡大表示のスクリーンショットや大きすぎる絵はここで 1 倍・目標サイズへ揃えてから assets_src に置く。
// 使い方: node normalize_4view.mjs <入力.png> <出力 <id>_4view.png> [--scale k] [--top-length L]
//   --scale k       : 表示倍率（省略時は自動推定。k×k ブロックが単色になる最大の k）
//   --top-length L  : TOP の全長（輪郭込みの高さ px）を L にする縮尺で、シート全体を最近傍縮小する
import console from 'node:console';
import path from 'node:path';
import process from 'node:process';
import * as core from './sprite_core.mjs';

const args = process.argv.slice(2);
/**
 * コマンドラインから数値オプションを読み取って除去する。
 * @param name オプション名
 * @returns 数値（未指定時は null）
 */
const opt = (name) => {
  const i = args.indexOf(name);
  if (i < 0) return null;
  const v = Number(args[i + 1]);
  args.splice(i, 2);
  return v;
};
let scale = opt('--scale');
const topLength = opt('--top-length');
const [input, output] = args;
if (!input || !output) {
  console.error('使い方: normalize_4view.mjs <入力.png> <出力 <id>_4view.png> [--scale k] [--top-length L]');
  process.exit(2);
}
let sheet = core.removeBackground(core.readPng(path.resolve(input)));

/**
 * k×k ブロック内の全画素が基準画素とほぼ同色か判定する。
 * @param bx ブロック左端 X
 * @param by ブロック上端 Y
 * @param k ブロックサイズ
 * @param p0 基準画素
 * @returns 均一なら true
 */
const isBlockSame = (bx, by, k, p0) => {
  for (let y = by; y < by + k; y++) {
    for (let x = bx; x < bx + k; x++) {
      const p = core.getPixel(sheet, x, y);
      if (Math.max(...p.map((c, i) => Math.abs(c - p0[i]))) > 8) return false;
    }
  }
  return true;
};

/**
 * k×k ブロック内の 1 行目を走査して均一セル数を数える。
 * @param by ブロック上端 Y
 * @param k ブロック倍率
 * @returns [均一セル数, 非透明セル数]
 */
const countUniformRowBlocks = (by, k) => {
  let ok = 0;
  let all = 0;
  for (let bx = 0; bx + k <= sheet.width; bx += k) {
    const p0 = core.getPixel(sheet, bx, by);
    const p1 = core.getPixel(sheet, bx + k - 1, by + k - 1);
    if (p0[3] === 0 && p1[3] === 0) continue;
    all++;
    if (isBlockSame(bx, by, k, p0)) ok++;
  }
  return [ok, all];
};

/**
 * 指定倍率 k のブロックがシート全体で均一か判定する。
 * @param k ブロック倍率
 * @returns 97% 以上均一なら true
 */
const blockUniform = (k) => {
  let ok = 0;
  let all = 0;
  for (let by = 0; by + k <= sheet.height; by += k) {
    const [rowOk, rowAll] = countUniformRowBlocks(by, k);
    ok += rowOk;
    all += rowAll;
  }
  return all > 0 && ok / all > 0.97;
};
if (!scale) {
  scale = 1;
  for (let k = 16; k > 1; k--) {
    if (blockUniform(k)) {
      scale = k;
      break;
    }
  }
}
/**
 * シートを最近傍リサンプルする。
 * @param src 入力キャンバス
 * @param w 出力幅
 * @param h 出力高さ
 * @param center ブロック中心サンプリングするか
 * @returns リサンプル後キャンバス
 */
const resample = (src, w, h, center) => {
  const out = core.createCanvas(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = center ? x * scale + Math.floor(scale / 2) : Math.floor(((x + 0.5) * src.width) / w);
      const sy = center ? y * scale + Math.floor(scale / 2) : Math.floor(((y + 0.5) * src.height) / h);
      core.setPixel(out, x, y, core.getPixel(src, sx, sy));
    }
  }
  return out;
};
if (scale > 1) sheet = resample(sheet, Math.floor(sheet.width / scale), Math.floor(sheet.height / scale), true);
if (sheet.width % 2 || sheet.height % 2) {
  const even = core.createCanvas(sheet.width + (sheet.width % 2), sheet.height + (sheet.height % 2));
  // 右端・下端に 1px 足すと象限の境界がずれるため、各象限を新しいセルへ移し直す
  const [cw, ch] = [even.width / 2, even.height / 2];
  const [ow, oh] = [sheet.width / 2, sheet.height / 2];
  for (let y = 0; y < sheet.height; y++) {
    for (let x = 0; x < sheet.width; x++) {
      const p = core.getPixel(sheet, x, y);
      if (p[3] === 0) continue;
      const [qx, qy] = [x < ow ? 0 : 1, y < oh ? 0 : 1];
      core.setPixel(even, Math.min(qx * cw + Math.floor(x - qx * ow), (qx + 1) * cw - 1), Math.min(qy * ch + Math.floor(y - qy * oh), (qy + 1) * ch - 1), p);
    }
  }
  sheet = even;
}
if (topLength) {
  const top = core.measureFourViewRects(sheet).top;
  const f = topLength / top.height;
  const w = Math.max(2, Math.round((sheet.width * f) / 2) * 2);
  const h = Math.max(2, Math.round((sheet.height * f) / 2) * 2);
  sheet = resample(sheet, w, h, false);
}
core.writePng(path.resolve(output), sheet);
const r = core.measureFourViewRects(sheet);
console.log(`表示倍率 ${scale} → ${sheet.width}x${sheet.height}  TOP ${r.top.width}x${r.top.height} / SIDE ${r.side.width}x${r.side.height} / FRONT ${r.front.width}x${r.front.height} / BACK ${r.back.width}x${r.back.height}`);
