// 完成品スライスシート → assets_src ソース（<id>_4view.png・<id>_lights.png）
// 使い方: node slices_to_sources.mjs <スライスシート.png> <sliceW> <出力ディレクトリ> <id> [--scale k] [--flip] [--lights lights.json] [--no-outline]
//   --scale k        : 表示倍率 k のスクリーンショットを 1 倍へ戻す（k×k ブロックの中心色を採る）
//   --flip           : 180° 回転（前方が y=0 側のシートを前方 = 下へ揃える）
//   --no-outline     : 輪郭を付けない（外形を元のスライスと同じにする。ただし外周の暗い画素 (RGB 平均<70) は取り込み時に内側の色へ置き換わる）
//   --lights <json>  : 灯の指定 [{ "kind": "head", "box": [x0, x1, y0, y1, z0, z1] }, ...]（反転・切り詰め後のモデル座標、両端含む）
// 書き出し後は check_source.mjs で確認し、<id>.json は別途作る（vehicles は spec 必須）。
import console from 'node:console';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import * as core from './sprite_core.mjs';
import { createModel, exportSources, modelFromSliceSheet } from './voxel_model.mjs';

const args = process.argv.slice(2);
/**
 * コマンドラインからオプションを読み取って除去する。
 * @param name オプション名
 * @returns オプション値（未指定時は null）
 */
const opt = (name) => {
  const i = args.indexOf(name);
  if (i < 0) return null;
  const flag = name === '--flip' || name === '--no-outline';
  const v = flag ? true : args[i + 1];
  args.splice(i, flag ? 1 : 2);
  return v;
};
const scale = Number(opt('--scale') ?? 1);
const flip = Boolean(opt('--flip'));
const lightsFile = opt('--lights');
const outline = !opt('--no-outline');
const [sheetPath, sliceWArg, outDir, id] = args;
if (!sheetPath || !sliceWArg || !outDir || !id) {
  console.error('使い方: slices_to_sources.mjs <スライスシート.png> <sliceW> <出力ディレクトリ> <id> [--scale k] [--flip] [--lights lights.json]');
  process.exit(2);
}

let sheet = core.readPng(path.resolve(sheetPath));
if (scale > 1) {
  const small = core.createCanvas(Math.floor(sheet.width / scale), Math.floor(sheet.height / scale));
  const c = Math.floor(scale / 2);
  for (let y = 0; y < small.height; y++) for (let x = 0; x < small.width; x++) core.setPixel(small, x, y, core.getPixel(sheet, x * scale + c, y * scale + c));
  sheet = small;
}
let m = modelFromSliceSheet(sheet, Number(sliceWArg));
if (flip) {
  // 上から見て 180° 回転（前後と左右を両方入れ替える。片方だけだと鏡像になる）
  const f = createModel(m.W, m.L, m.H);
  for (let z = 0; z < m.H; z++) for (let y = 0; y < m.L; y++) for (let x = 0; x < m.W; x++) f.put(z, m.W - 1 - x, m.L - 1 - y, m.get(x, y, z));
  m = f;
}
if (lightsFile) {
  for (const { kind, box } of JSON.parse(fs.readFileSync(lightsFile, 'utf8'))) m.lightBox(kind, ...box);
}
await exportSources(m, { outDir: path.resolve(outDir), id, outline });
