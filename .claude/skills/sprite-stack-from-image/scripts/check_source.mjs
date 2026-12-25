// assets_src ソース（<id>_4view.png・<id>_lights.png・<id>.json）の検証とプレビュー出力
// ゲームのビルド（npm run assets:generate）と同じ取り込み処理（sprite_core の移植）で、スライス・灯火・表示サイズを確認する。
// Python 版 check_source.py も同じ処理・同じ出力。
//
// 使い方:
//   node check_source.mjs <ソースディレクトリ> [出力ディレクトリ] [--category vehicles]
//   ソースディレクトリ = <...>/<category>/<id>/（<id> はディレクトリ名。category は親ディレクトリ名、--category で上書き）
//   出力ディレクトリの既定は ./_sprite_check/<id>（ソースディレクトリには書かない）
import console from 'node:console';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import * as core from './sprite_core.mjs';
import { hstack, upscale } from './util.mjs';

const CATEGORIES = ['vehicles', 'characters', 'props', 'items'];
const VEHICLE_SPEC_KEYS = [
  'name', 'maxSpeed', 'accel', 'turnRate', 'maxHp', 'massRatio', 'rearEndStability', 'brakeFriction',
  'handbrakeSlide', 'skidThreshold', 'antiStrength', 'colorHex', 'widthMeters', 'lengthMeters', 'heightMeters', 'specialAction',
];
const SPECIAL_ACTIONS = ['none', 'siren', 'siren_heal', 'water_cannon', 'armored', 'rail', 'cannon', 'turret'];
/** 1px あたりの長さ [m]（src/engine/SpriteStackMesh.ts の STACK_METERS_PER_PX） */
const METERS_PER_PX = 0.1;

const args = process.argv.slice(2);
const catIdx = args.indexOf('--category');
const categoryArg = catIdx >= 0 ? args.splice(catIdx, 2)[1] : null;
const [srcArg, outArg] = args;
if (!srcArg) {
  console.error('使い方: check_source.mjs <ソースディレクトリ> [出力ディレクトリ] [--category vehicles|characters|props|items]');
  process.exit(2);
}

const srcDir = path.resolve(srcArg);
const id = path.basename(srcDir);
const category = categoryArg ?? path.basename(path.dirname(srcDir));
const outDir = path.resolve(outArg ?? path.join('_sprite_check', id));
const warnings = [];
const errors = [];
/**
 * 警告メッセージを追加する。
 * @param s メッセージ
 * @returns 配列長
 */
const warn = (s) => warnings.push(s);
/**
 * エラーメッセージを追加する。
 * @param s メッセージ
 * @returns 配列長
 */
const fail = (s) => errors.push(s);

if (!CATEGORIES.includes(category)) fail(`カテゴリ ${category} はスプライトの対象外です（${CATEGORIES.join(' / ')}）。--category で指定できます`);
const sheetPath = path.join(srcDir, `${id}_4view.png`);
if (!fs.existsSync(sheetPath)) {
  console.error(`4面図がありません: ${sheetPath}`);
  process.exit(1);
}
const jsonPath = path.join(srcDir, `${id}.json`);
const json = fs.existsSync(jsonPath) ? JSON.parse(fs.readFileSync(jsonPath, 'utf8')) : undefined;
const lightsPath = path.join(srcDir, `${id}_lights.png`);
const mask = fs.existsSync(lightsPath) ? core.readPng(lightsPath) : null;
const sheet = core.readPng(sheetPath);
fs.mkdirSync(outDir, { recursive: true });
/**
 * 出力ディレクトリへ PNG を書き出す。
 * @param name ファイル名
 * @param canvas キャンバス
 */
const write = (name, canvas) => {
  core.writePng(path.join(outDir, name), canvas);
};

// 1) 設定（ビルドと同じ検証）
let config;
try {
  config = core.resolveSpriteConfig(category, json);
} catch (e) {
  console.error(`設定エラー: ${e.message}`);
  process.exit(1);
}
if (!json) warn(`${id}.json がありません（vehicles では必須。他は既定値で取り込まれ、クレジットは Project Team / Original になる）`);

// 2) 4面図の画素
let semi = 0;
const colors = new Set();
for (let i = 0; i < sheet.data.length; i += 4) {
  const a = sheet.data[i + 3];
  if (a > 0 && a < 255) semi++;
  if (a >= 128) colors.add(`${sheet.data[i]},${sheet.data[i + 1]},${sheet.data[i + 2]}`);
}
if (semi > 0) warn(`半透明の画素が ${semi} 個あります（α は 0 か 255 に。α<128 は背景扱いで捨てられる）`);
if (sheet.width % 2 || sheet.height % 2) fail(`4面図の幅・高さは偶数にしてください: ${sheet.width}x${sheet.height}`);

// 3) スライス生成（ビルドと同じ）
let slices;
let rects;
try {
  rects = core.measureFourViewRects(config.slicer === 'cook' ? core.removeBackground(sheet) : sheet);
  slices = core.buildSlicesFromSheet(sheet, config);
} catch (e) {
  console.error(`取り込みエラー: ${e.message}`);
  process.exit(1);
}
const { sliceW, sliceH, sliceCount } = slices;
const r = rects;
const fitH = Math.max(1, Math.round((r.side.height * r.top.height) / r.side.width));
if (config.slicer === 'cook') {
  if (r.side.width !== r.top.height) warn(`SIDE の幅 ${r.side.width} ≠ TOP の高さ ${r.top.height}（取り込み時に SIDE を最近傍で伸縮する）`);
  for (const v of ['front', 'back']) {
    if (r[v].width !== r.top.width) warn(`${v.toUpperCase()} の幅 ${r[v].width} ≠ TOP の幅 ${r.top.width}（最近傍で伸縮される）`);
    if (r[v].height !== fitH) warn(`${v.toUpperCase()} の高さ ${r[v].height} ≠ 層数 ${fitH}（最近傍で伸縮される）`);
  }
}
write(`${id}_slices.png`, slices.sheet);
write(`${id}_slices_x6.png`, upscale(slices.sheet, 6, [255, 255, 255, 255]));
write(`${id}_4view_x8.png`, upscale(sheet, 8, [255, 255, 255, 255]));

// 4) プレビュー（真上見下ろし squash 1.0 = ゲーム画面中央 / squash 0.75 = UI アイコン相当）
const angles = [0, 45, 90, 135, 180, 225, 270, 315];
/**
 * 指定縮尺で 8 方向のレンダリング結果を横並び画像にする。
 * @param squash 縦圧縮比
 * @param k 拡大倍率
 * @returns 横並びキャンバス
 */
const strip = (squash, k) => hstack(angles.map((a) => upscale(core.renderStackImage(slices, a, { squash, spacing: 1 }), k, [255, 255, 255, 255])));
write(`${id}_render_topdown.png`, strip(1, 4));
write(`${id}_render_squash075.png`, strip(0.75, 4));
write(`${id}_render_40.png`, upscale(core.renderStackImage(slices, 40, { squash: 0.75, spacing: 1 }), 5, [255, 255, 255, 255]));
if (config.bakeUiIcon) write(`${id}_icon_x4.png`, upscale(core.bakeUiIconFromSlices(slices.sheet, sliceW, sliceH, sliceCount, 32), 4, [255, 255, 255, 255]));
const thin = core.findThinRuns(slices);
if (thin.length > 0) {
  const thinLabels = thin.map(([a, b]) => `z${a}-${b}`).join(', ');
  warn(`1px 幅の細い部品が ${thinLabels} にあります（回転でちらつく。2px 以上に太らせる）`);
}

// 5) 灯火（車両のみ）
let lights = null;
if (category === 'vehicles') {
  if (mask) {
    if (mask.width !== sheet.width || mask.height !== sheet.height) {
      fail(`灯火マスクの画像サイズ ${mask.width}x${mask.height} が 4面図 ${sheet.width}x${sheet.height} と違います`);
    } else {
      const counts = { head: 0, tail: 0, sirenFlash: 0, sirenRotate: 0 };
      let ignored = 0;
      let offBody = 0;
      const overlay = core.createCanvas(sheet.width, sheet.height);
      for (let y = 0; y < sheet.height; y++) {
        for (let x = 0; x < sheet.width; x++) {
          const base = core.getPixel(sheet, x, y);
          if (base[3] >= 128) core.setPixel(overlay, x, y, [...base.slice(0, 3).map((c) => Math.round(c * 0.45 + 140)), 255]);
          const p = core.getPixel(mask, x, y);
          if (p[3] < 128) continue;
          const kind = core.classifyLightColor(p);
          const isDoor = p[1] >= core.LIGHT_HI && p[0] <= core.LIGHT_LO && (p[2] <= core.LIGHT_LO || p[2] >= core.LIGHT_HI);
          if (isDoor) core.setPixel(overlay, x, y, p);
          if (isDoor) continue;
          if (!kind) {
            ignored++;
            continue;
          }
          counts[kind]++;
          if (base[3] < 128) offBody++;
          core.setPixel(overlay, x, y, p);
        }
      }
      if (ignored > 0) warn(`灯火マスクに対象外の色の画素が ${ignored} 個あります（黄・赤・青・マゼンタと扉の緑・シアン以外は無視される。下絵を残していないか確認）`);
      if (offBody > 0) warn(`灯火マスクの塗りのうち ${offBody} 個が 4面図の透明部分にあります（立体に当たらず無視される）`);
      for (const k of ['head', 'tail']) if (counts[k] === 0) warn(`灯火マスクに ${k} の塗りがありません（立体から自動で決まる）`);
      console.log(`灯火マスクの塗り: ${JSON.stringify(counts)}`);
      write(`${id}_lights_overlay_x8.png`, upscale(overlay, 8, [255, 255, 255, 255]));
    }
  } else {
    warn(`${id}_lights.png がありません（前照灯・尾灯・回転灯は立体から自動で決まる）`);
  }
  if (errors.length === 0) {
    lights = core.buildVehicleLights(sheet, config, mask);
    fs.writeFileSync(path.join(outDir, `${id}_lights.json`), `${JSON.stringify(lights, null, 2)}\n`, 'utf8');
  }
}

// 6) 表示サイズと JSON
const display = {
  widthMeters: config.display?.widthMeters ?? sliceW * METERS_PER_PX,
  lengthMeters: config.display?.lengthMeters ?? sliceH * METERS_PER_PX,
  heightMeters: config.display?.heightMeters ?? sliceCount * METERS_PER_PX,
};
if (category === 'vehicles') {
  const spec = json?.spec;
  if (!spec) {
    fail('vehicles の ID.json には spec が必須です（無いと assets:data が失敗する）');
  } else {
    const missing = VEHICLE_SPEC_KEYS.filter((k) => spec[k] === undefined);
    if (missing.length > 0) fail(`spec に必須項目がありません: ${missing.join(', ')}`);
    if (typeof spec.colorHex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(spec.colorHex)) fail(`spec.colorHex は "#rrggbb" 形式にしてください: ${spec.colorHex}`);
    if (spec.specialAction && !SPECIAL_ACTIONS.includes(spec.specialAction)) fail(`spec.specialAction が不正です: ${spec.specialAction}`);
    for (const k of ['widthMeters', 'lengthMeters', 'heightMeters']) {
      if (typeof spec[k] === 'number' && Math.abs(spec[k] - display[k]) > 0.15) {
        warn(`spec.${k} ${spec[k]}m と表示サイズ ${display[k].toFixed(2)}m がずれています（当たり判定と見た目が食い違う）`);
      }
    }
  }
} else if (json?.spec) {
  warn(`${category} の spec はゲームに読まれません（spec を使うのは vehicles と weapons/ID.json のみ）`);
}
if (!json?.credit) warn('credit がありません（台帳 assets_manifest.csv / credits.json に Project Team / Original で載る）');

// 7) 結果
const overrideSuffix = config.display ? '（display 上書きあり）' : '（1px = 0.1m）';
const sizeLine =
  category === 'vehicles'
    ? `  表示サイズ: 幅 ${display.widthMeters.toFixed(2)}m × 全長 ${display.lengthMeters.toFixed(2)}m × 高さ ${display.heightMeters.toFixed(2)}m${overrideSuffix}`
    : '  表示サイズ: カテゴリ固有の縮尺（人物は幅 1.35m・アイテムは最大辺 1.05m・プロップは配置側の最大辺）、display で上書き可';
const lines = [
  `${category}/${id}  slicer=${config.slicer}  4view ${sheet.width}x${sheet.height}  色数 ${colors.size}`,
  `  ビュー: TOP ${r.top.width}x${r.top.height} / SIDE ${r.side.width}x${r.side.height} / FRONT ${r.front.width}x${r.front.height} / BACK ${r.back.width}x${r.back.height}`,
  `  スライス: ${sliceW}x${sliceH}x${sliceCount}（シート ${slices.sheet.width}x${slices.sheet.height}${config.frame ? '、frame 指定あり' : ''}）`,
  sizeLine,
  ...(lights ? [`  灯火: head ${lights.head.length} / tail ${lights.tail.length} / siren ${lights.siren.length}（${id}_lights.json）`] : []),
  `  出力: ${outDir}`,
  ...warnings.map((w) => `  [警告] ${w}`),
  ...errors.map((e) => `  [エラー] ${e}`),
];
console.log(lines.join('\n'));
process.exit(errors.length > 0 ? 1 : 0);
