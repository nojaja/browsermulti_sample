// 移植の一致確認（リポジトリ内で実行する保守用ツール）
//   1) sprite_core.mjs とリポジトリの scripts/lib/*.mjs の結果（スライス・灯火・描画・UI アイコン）を、assets_src の全 cook ソースで比べる
//   2) --python <コマンド> を付けると、Node 版と Python 版の各ツールの出力（PNG・JSON・標準出力）も比べる
// 使い方: node verify_parity.mjs [--repo <リポジトリ>] [--python python3] [--only <id>]
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import console from 'node:console';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as core from './sprite_core.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
/**
 * コマンドラインからオプション値を読み取る。
 * @param name オプション名
 * @returns オプション値（未指定時は null）
 */
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};
const repo = path.resolve(opt('--repo') ?? process.cwd());
const python = opt('--python');
const only = opt('--only');
/**
 * リポジトリ内のライブラリモジュールを動的インポートする。
 * @param name ファイル名
 * @returns モジュール Promise
 */
const lib = (name) => import(pathToFileURL(path.join(repo, 'scripts', 'lib', name)).href);
const [P, C, S] = await Promise.all([lib('sprite_stack_pipeline.mjs'), lib('sprite_cook_slicer.mjs'), lib('sprite_source.mjs')]);

let failures = 0;
/**
 * 不一致エラーを記録して出力する。
 * @param msg エラーメッセージ
 */
const ng = (msg) => {
  failures++;
  console.log(`  NG ${msg}`);
};
/**
 * 2 つのキャンバスが完全一致するか判定する。
 * @param a キャンバス A
 * @param b キャンバス B
 * @returns 一致すれば true
 */
const sameCanvas = (a, b) => a.width === b.width && a.height === b.height && Buffer.compare(Buffer.from(a.data), Buffer.from(b.data)) === 0;
const sources = S.readSpriteSources(path.join(repo, 'assets_src'), ['vehicles', 'characters', 'props', 'items']).filter(
  (s) => s.config.slicer === 'cook' && (!only || s.id === only),
);

console.log(`[1] sprite_core.mjs ↔ リポジトリ scripts/lib（cook ソース ${sources.length} 件）`);
for (const s of sources) {
  const cfg = core.resolveSpriteConfig(s.category, s.json);
  const a = S.buildSlicesFromSheet(s.sheet, s.config);
  const b = core.buildSlicesFromSheet(s.sheet, cfg);
  if (!sameCanvas(a.sheet, b.sheet)) ng(`${s.category}/${s.id} スライス`);
  if (!sameCanvas(C.renderStackImage(a, 40), core.renderStackImage(b, 40))) ng(`${s.category}/${s.id} 描画`);
  if (!sameCanvas(P.bakeUiIconFromSlices(a.sheet, a.sliceW, a.sliceH, a.sliceCount, 32), core.bakeUiIconFromSlices(b.sheet, b.sliceW, b.sliceH, b.sliceCount, 32))) {
    ng(`${s.category}/${s.id} UI アイコン`);
  }
  if (s.category === 'vehicles' && JSON.stringify(S.buildVehicleLights(s.sheet, s.config, s.lightsMask)) !== JSON.stringify(core.buildVehicleLights(s.sheet, cfg, s.lightsMask))) {
    ng(`${s.category}/${s.id} 灯火`);
  }
}

if (python) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sprite-parity-'));
  /**
   * サブプロセスを UTF-8 環境で同期実行する。
   * @param cmd 実行コマンド
   * @param argv 引数配列
   * @returns 標準出力文字列
   */
  const run = (cmd, argv) => execFileSync(cmd, argv, { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  /**
   * 1 ファイル分の PNG/JSON 内容を比較する。
   * @param label 比較ラベル
   * @param f ファイル名
   * @param pa パス A
   * @param pb パス B
   */
  const compareDirFile = (label, f, pa, pb) => {
    let mismatch = false;
    if (f.endsWith('.png')) {
      mismatch = !sameCanvas(core.readPng(pa), core.readPng(pb));
    } else if (f.endsWith('.json')) {
      mismatch = JSON.stringify(JSON.parse(fs.readFileSync(pa, 'utf8'))) !== JSON.stringify(JSON.parse(fs.readFileSync(pb, 'utf8')));
    }
    if (mismatch) ng(`${label} ${f}`);
  };
  /**
   * 2 つの出力ディレクトリ内の PNG/JSON を比較する。
   * @param label 比較ラベル
   * @param da ディレクトリ A
   * @param db ディレクトリ B
   */
  const compareDirs = (label, da, db) => {
    const fa = fs.readdirSync(da).sort();
    const fb = fs.readdirSync(db).sort();
    if (fa.join() !== fb.join()) {
      ng(`${label} 出力ファイルが違う: [${fa}] / [${fb}]`);
      return;
    }
    for (const f of fa) compareDirFile(label, f, path.join(da, f), path.join(db, f));
  };
  /**
   * 出力文字列から一時ディレクトリパスを正規化する。
   * @param s 出力文字列
   * @param dirs 置換対象ディレクトリ一覧
   * @returns 正規化済み文字列
   */
  const normOut = (s, dirs) => dirs.reduce((t, d) => t.split(d).join('<OUT>'), s).replace(/\r\n/g, '\n');

  console.log(`[2] Node 版 ↔ Python 版（${python}）`);
  for (const s of sources) {
    const [dj, dp] = [path.join(tmp, 'js', s.id), path.join(tmp, 'py', s.id)];
    const oj = run('node', [path.join(HERE, 'check_source.mjs'), s.dir, dj, '--category', s.category]);
    const op = run(python, [path.join(HERE, 'check_source.py'), s.dir, dp, '--category', s.category]);
    if (normOut(oj, [dj]) !== normOut(op, [dp])) ng(`${s.category}/${s.id} check_source の表示\n--- node\n${oj}--- python\n${op}`);
    compareDirs(`${s.category}/${s.id} check_source`, dj, dp);
  }
  const [mj, mp] = [path.join(tmp, 'mj'), path.join(tmp, 'mp')];
  const tj = run('node', [path.join(HERE, 'model_template_vehicle.mjs'), mj]);
  const tp = run(python, [path.join(HERE, 'model_template_vehicle.py'), mp]);
  if (normOut(tj, [mj]) !== normOut(tp, [mp])) ng(`テンプレートの表示\n--- node\n${tj}--- python\n${tp}`);
  compareDirs('model_template_vehicle', mj, mp);
  if (sources.length > 0) {
    const s = sources[0];
    const [nj, np] = [path.join(tmp, 'nj'), path.join(tmp, 'np')];
    for (const [cmd, ext, d] of [['node', 'mjs', nj], [python, 'py', np]]) {
      run(cmd, [path.join(HERE, `normalize_4view.${ext}`), path.join(tmp, 'js', s.id, `${s.id}_4view_x8.png`), path.join(d, `${s.id}_4view.png`)]);
      run(cmd, [path.join(HERE, `slices_to_sources.${ext}`), path.join(tmp, 'js', s.id, `${s.id}_slices.png`), String(core.buildSlicesFromSheet(s.sheet, core.resolveSpriteConfig(s.category, s.json)).sliceW), d, 'rt']);
      run(cmd, [path.join(HERE, `pixelize.${ext}`), path.join(tmp, 'js', s.id, `${s.id}_render_40.png`), path.join(d, 'px'), '--width', '48']);
    }
    compareDirs('normalize_4view / slices_to_sources / pixelize', nj, np);
  }
  console.log(`  作業ディレクトリ: ${tmp}`);
}

console.log(failures === 0 ? 'OK: すべて一致' : `NG: ${failures} 件の不一致`);
process.exit(failures === 0 ? 0 : 1);
