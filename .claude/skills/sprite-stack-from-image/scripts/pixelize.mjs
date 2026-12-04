// 参考画像（PNG）のピクセルアート化とパレット抽出（モデリング時の色・比率の下見用）
// 使い方: node pixelize.mjs <入力.png> <出力プレフィックス> [--width 96] [--colors 16]
//   背景除去はゲームの取り込みと同じ removeBackground（透過済みなら二値化、単色背景なら外周から塗りつぶし）。
//   JPEG 等は PNG に変換してから渡す。出力: <prefix>_pixelart.png / <prefix>_pixelart_x8.png、色一覧（出現数順）を表示。
import console from 'node:console';
import path from 'node:path';
import process from 'node:process';
import * as core from './sprite_core.mjs';
import { upscale } from './util.mjs';

const args = process.argv.slice(2);
/**
 * コマンドラインから数値オプションを読み取って除去する。
 * @param name オプション名
 * @param def 既定値
 * @returns 読み取った数値または既定値
 */
const opt = (name, def) => {
  const i = args.indexOf(name);
  if (i < 0) return def;
  const v = Number(args[i + 1]);
  args.splice(i, 2);
  return v;
};
const width = opt('--width', 96);
const nColors = opt('--colors', 16);
const [input, prefix] = args;
if (!input || !prefix) {
  console.error('使い方: pixelize.mjs <入力.png> <出力プレフィックス> [--width 96] [--colors 16]');
  process.exit(2);
}

const src = core.removeBackground(core.readPng(path.resolve(input)));
const height = Math.max(1, Math.round((src.height * width) / src.width));

// BOX 縮小（不透明画素の平均色、不透明率 50% 超を不透明とする）
const small = core.createCanvas(width, height);
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const [sx0, sx1] = [Math.floor((x * src.width) / width), Math.max(Math.floor(((x + 1) * src.width) / width), Math.floor((x * src.width) / width) + 1)];
    const [sy0, sy1] = [Math.floor((y * src.height) / height), Math.max(Math.floor(((y + 1) * src.height) / height), Math.floor((y * src.height) / height) + 1)];
    const sum = [0, 0, 0];
    let n = 0;
    let total = 0;
    for (let yy = sy0; yy < sy1; yy++) {
      for (let xx = sx0; xx < sx1; xx++) {
        total++;
        const p = core.getPixel(src, xx, yy);
        if (p[3] < 128) continue;
        n++;
        for (let c = 0; c < 3; c++) sum[c] += p[c];
      }
    }
    if (n * 2 > total) core.setPixel(small, x, y, [...sum.map((v) => Math.round(v / n)), 255]);
  }
}

// メディアンカット減色（ディザなし）
const pixels = [];
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
  const p = core.getPixel(small, x, y);
  if (p[3] > 0) pixels.push(p.slice(0, 3));
}
let boxes = [pixels];
while (boxes.length < nColors) {
  let best = -1;
  let bestRange = 0;
  let bestCh = 0;
  boxes.forEach((b, i) => {
    if (b.length < 2) return;
    for (let c = 0; c < 3; c++) {
      const vs = b.map((p) => p[c]);
      const range = Math.max(...vs) - Math.min(...vs);
      if (range > bestRange) [best, bestRange, bestCh] = [i, range, c];
    }
  });
  if (best < 0) break;
  const b = boxes[best].sort((p, q) => p[bestCh] - q[bestCh]);
  const mid = b.length >> 1;
  boxes.splice(best, 1, b.slice(0, mid), b.slice(mid));
}
const palette = boxes.filter((b) => b.length > 0).map((b) => [0, 1, 2].map((c) => Math.round(b.reduce((s, p) => s + p[c], 0) / b.length)));
/**
 * 指定色に最も近いパレット色インデックスを返す。
 * @param p 入力 RGB 配列
 * @returns 最も近いパレットインデックス
 */
const nearest = (p) => palette.reduce((bi, q, i) => {
  const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2;
  const e = (palette[bi][0] - p[0]) ** 2 + (palette[bi][1] - p[1]) ** 2 + (palette[bi][2] - p[2]) ** 2;
  return d < e ? i : bi;
}, 0);
const count = new Map();
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
  const p = core.getPixel(small, x, y);
  if (p[3] === 0) continue;
  const i = nearest(p);
  core.setPixel(small, x, y, [...palette[i], 255]);
  count.set(i, (count.get(i) ?? 0) + 1);
}
core.writePng(`${prefix}_pixelart.png`, small);
core.writePng(`${prefix}_pixelart_x8.png`, upscale(small, 8, [255, 255, 255, 255]));
console.log(`${width}x${height}px, ${palette.length} 色`);
for (const [i, n] of [...count].sort((a, b) => b[1] - a[1])) console.log(`  [${palette[i].join(', ')}] ${n}`);
