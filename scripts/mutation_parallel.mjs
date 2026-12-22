#!/usr/bin/env node
// @mizchi/mutator をシャード分割（`--shard i/N`）して並列に実行し、結果を1つのレポートにまとめる。
//
// 使い方: node scripts/mutation_parallel.mjs --name <レポート名> [--shards <N>（既定 2）] -- <mutator の引数...>
//   npm 経由: npm run test:mutation:app -- --shards 3 --full-dry-run
//   例: node scripts/mutation_parallel.mjs --name app -- --include "src/app/**/*.ts" --threshold-break 0
//   --focus-file <path> は同じ include とシャード数を維持し、指定ファイルの変異だけを実行する。
//   変異 ID は --only で渡すため、各シャードにはそのシャードが担当する ID だけを渡す
//   （全 ID を全シャードへ渡すと、変異の多いファイルで Windows のコマンドライン長上限 32767 文字を超える）。
//
// なぜ分割するか: mutator の型チェック（TypeScript 5 の LanguageService）は1実行につき1プロセスで直列に走り、
// テスト未到達（NoCoverage）のミュータントも全件チェックする。src/app では型チェックだけで 1433 秒かかり、
// ミュータント実行（約 10 分）が終わった後も 14 分ほど型チェックだけが続いていた。
// シャードごとに型チェックのプロセスが分かれるため、N 分割すると型チェックも N 並列になる。
// テストワーカーの合計は mutator.config.ts の maxWorkers をシャードで分け合い、直列実行と同じに保つ
// （src/app/MatchNetBridge.ts での実測: 4 シャード×4 ワーカーは CPU の奪い合いで直列より遅く Timeout も増えた。
//  2 シャード×4 ワーカーは判定が直列と一致し、型チェック時間が半分になった）。
//
// 出力: --reporter の指定に従い、全シャードを結合した結果を text（画面）/ json（.mutator/report/<name>/mutation.json）/
//       html（.mutator/report/<name>/index.html）に出す。ほかに常に
//       .mutator/report/<name>/shard-<i>/（各シャードのレポート）と shard-<i>.log（各シャードの全出力）。
// キャッシュ: シャードごとに .mutator/scopes/ に保存される。同じコマンドを再実行すると前回の結果を再利用する。
// 合否: 結合後のスコアで判定する（--threshold-break を指定しなければ mutator.config.ts の thresholds.break）。

import { spawn, spawnSync } from 'node:child_process';
import { createWriteStream, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  formatUndetected,
  mergeMutationReports,
  STATUS_ORDER,
  summarizeMutationReport,
} from './lib/mutation_report_merge.mjs';
import { upperDriveLetter } from './lib/drive_letter.mjs';

// mutator 本体を読み込むと、Node 22 では node:sqlite の ExperimentalWarning が出る。既定の警告表示を外し、それ以外の警告だけ表示する
// （シャードの子プロセスには下の NODE_OPTIONS で同じ抑止をかける）。
process.removeAllListeners('warning');
process.on('warning', (warning) => {
  if (warning.name !== 'ExperimentalWarning' || !/SQLite/.test(warning.message)) console.warn(String(warning.stack ?? warning));
});

// 小文字ドライブの cwd のままだと mutator 内の Vitest が二重ロードされるため、ドライブレターを大文字にそろえる（lib/drive_letter.mjs 参照）
const root = upperDriveLetter(process.cwd());
const require = createRequire(path.join(root, 'package.json'));
// package.json は exports で公開されていないため、本体（dist/index.js）の位置からパッケージのディレクトリを求める。
const mutatorEntry = require.resolve('@mizchi/mutator');
const mutatorDir = path.dirname(path.dirname(mutatorEntry));
const mutatorCli = path.join(mutatorDir, JSON.parse(readFileSync(path.join(mutatorDir, 'package.json'), 'utf8')).bin.mutator);
const { formatHtml, loadConfig } = await import(pathToFileURL(mutatorEntry).href);

const { name, shards, focusFile, passthrough } = parseArgs(process.argv.slice(2));

// 自前で決めるオプション（利用者の指定は取り除く）: レポートの出力先と形式、シャード単位の合否判定。
// --reporter は結合後のレポートに適用する（text: 画面に要約と未検出一覧、json: mutation.json、html: index.html）。
// 指定が無ければ mutator と同じく text だけ。シャードは結合用に常に json を、ログ用に text を出す。
const { value: breakArg, rest: withoutBreak } = takeOption(passthrough, '--threshold-break');
const { values: reporterArgs, rest: withoutReporters } = takeOptions(withoutBreak, '--reporter');
const reporters = new Set(reporterArgs.length > 0 ? reporterArgs : ['text']);
const unsupported = [...reporters].filter((r) => !['text', 'json', 'html'].includes(r));
if (unsupported.length > 0) usage(`--reporter ${unsupported.join(', ')} はシャードの結合に対応していません（text / json / html のみ）`);
const runArgs = dropOptions(withoutReporters, ['--report-dir', '--shard']);
const focused = focusFile === undefined ? undefined : await focusMutants(focusFile, runArgs);
const ownsMutant = focused ? await loadOwnsMutant() : undefined;
const mutatorArgs = focused?.args ?? runArgs;
const config = await loadConfig(root);
// 並列度: 指定がなければ config の maxWorkers（テストワーカーの合計）をシャードで等分する。
if (!hasOption(mutatorArgs, ['--max-workers'])) {
  const total = config?.config.maxWorkers ?? os.availableParallelism() / 3;
  mutatorArgs.push('--max-workers', String(Math.max(2, Math.floor(total / shards))));
}

const reportRoot = path.join(root, '.mutator', 'report', name);
const reportDir = focused ? path.join(reportRoot, 'focused', focused.file) : reportRoot;
mkdirSync(reportDir, { recursive: true });
const thresholds = { high: 80, low: 60, break: null, ...config?.config.thresholds };
const breakAt = breakArg === undefined ? thresholds.break : Number(breakArg);

// Node 22 では mutator の再開用チェックポイント（node:sqlite）が ExperimentalWarning を出すため抑止する。
const env = { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --disable-warning=ExperimentalWarning`.trim() };

console.log(`mutator を ${shards} シャードで並列実行します（各シャード: ${runArgs.join(' ')}）`);
if (focused) console.log(`対象: ${focused.file} の ${focused.ids.size} 件（元のシャードキャッシュを使用）`);
console.log(`レポート: ${path.relative(root, reportDir)}`);
const started = Date.now();
const children = [];
const timer = heartbeat();
const results = await Promise.all(Array.from({ length: shards }, (_, i) => runShard(i + 1)));
clearInterval(timer);

const failed = results.filter((r) => r.code !== 0 && r.code !== 2);
const reported = results.filter((r) => !r.empty);
for (const r of failed) {
  console.error(`\n[${r.index}/${shards}] 終了コード ${r.code}。ログ末尾（全文: ${path.relative(root, r.log)}）:`);
  console.error(tail(readFileSync(r.log, 'utf8'), 30));
}
if (failed.length > 0) process.exit(failed[0].code ?? 1);

const merged = mergeMutationReports(reported.map((r) => JSON.parse(readFileSync(path.join(r.dir, 'mutation.json'), 'utf8'))));
if (focused) {
  const entry = merged.files[focused.file];
  merged.files = entry ? {
    [focused.file]: { ...entry, mutants: entry.mutants.filter((mutant) => focused.ids.has(mutant.id)) },
  } : {};
}
const summary = summarizeMutationReport(merged);
if (reporters.has('text')) {
  printSummary(summary, (Date.now() - started) / 1000);
  for (const line of formatUndetected(merged)) console.log(line);
}
if (reporters.has('json')) writeFileSync(path.join(reportDir, 'mutation.json'), JSON.stringify(merged));
if (reporters.has('html')) writeFileSync(path.join(reportDir, 'index.html'), formatHtml(merged));
if (reporters.has('json') || reporters.has('html')) console.log(`report written to ${reportDir}`);
if (breakAt !== null && summary.score !== undefined && summary.score * 100 < breakAt) {
  console.error(`quality gate failed: mutation score ${(summary.score * 100).toFixed(1)}% is below the break threshold ${breakAt}%`);
  process.exit(2);
}

function runShard(index) {
  const dir = path.join(reportDir, `shard-${index}`);
  const log = path.join(reportDir, `shard-${index}.log`);
  const only = focused ? shardOnlyArgs(index) : [];
  // 担当する変異がないシャードは起動しない（--only なしで起動すると対象全体を実行してしまう）
  if (focused && only.length === 0) {
    console.log(`[${index}/${shards}] 対象の変異なし（起動しません）`);
    return Promise.resolve({ index, code: 0, dir, log, empty: true });
  }
  const args = [mutatorCli, ...mutatorArgs, ...only, '--shard', `${index}/${shards}`, '--threshold-break', '0', '--reporter', 'text', '--reporter', 'json', '--report-dir', dir];
  assertCommandLineFits(args, index);
  const out = createWriteStream(log);
  const child = spawn(process.execPath, args, { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
  children.push(child);
  // 標準エラー（mutator の進行ログ）は画面にも出す。標準出力（シャード単位の要約・未検出一覧）はログだけに残す。
  child.stdout.pipe(out, { end: false });
  forEachLine(child.stderr, (line) => {
    out.write(`${line}\n`);
    if (line.trim()) console.log(`[${index}/${shards}] ${line}`);
  });
  return new Promise((resolve) => {
    child.on('close', (code) => {
      out.end();
      console.log(`[${index}/${shards}] 終了（${Math.round((Date.now() - started) / 1000)}s, exit ${code}）`);
      resolve({ index, code, dir, log });
    });
  });
}

function heartbeat() {
  return setInterval(() => {
    const running = children.flatMap((c, i) => (c.exitCode === null ? [i + 1] : []));
    console.log(`… ${Math.round((Date.now() - started) / 1000)}s 経過、実行中のシャード: ${running.join(', ')}`);
  }, 60_000);
}

function printSummary(s, seconds) {
  const level = s.score === undefined ? 'n/a' : s.score * 100 >= thresholds.high ? 'high' : s.score * 100 >= thresholds.low ? 'low' : 'danger';
  console.log(`\n=== 結合結果（${shards} シャード） ===`);
  console.log(`mutants: ${s.total}`);
  console.log(
    STATUS_ORDER.filter((k) => s.counts[k])
      .map((k) => `${k} ${s.counts[k]}`)
      .join(' · '),
  );
  console.log(`score: ${s.score === undefined ? 'n/a' : `${(s.score * 100).toFixed(1)}% [${level}]`}  (${seconds.toFixed(1)}s)`);
  console.log('\nファイル別:');
  const columns = ['Killed', 'Survived', 'NoCoverage', 'CompileError', 'Timeout'];
  console.log(`  ${'score'.padStart(6)} ${'total'.padStart(6)} ${columns.map((c) => c.slice(0, 8).padStart(8)).join(' ')}  file`);
  for (const f of s.files) {
    const score = f.score === undefined ? 'n/a' : `${(f.score * 100).toFixed(1)}%`;
    console.log(`  ${score.padStart(6)} ${String(f.total).padStart(6)} ${columns.map((c) => String(f.counts[c] ?? 0).padStart(8)).join(' ')}  ${f.file}`);
  }
}

function parseArgs(argv) {
  const split = argv.indexOf('--');
  const own = split === -1 ? argv : argv.slice(0, split);
  // npm run に追加したラッパーの引数は区切りの後ろにも指定できる。
  const { value: lateShards, rest: afterShards } = takeOption(split === -1 ? [] : argv.slice(split + 1), '--shards');
  const { value: lateFocusFile, rest: passthrough } = takeOption(afterShards, '--focus-file');
  const focusFile = lateFocusFile ?? takeOption(own, '--focus-file').value;
  if (!focusFile && hasOption(argv, ['--focus-file'])) usage('--focus-file にはファイルパスを指定してください');
  const nameValue = takeOption(own, '--name').value;
  const shardsValue = lateShards ?? takeOption(own, '--shards').value;
  if (!nameValue || !/^[\w.-]+$/.test(nameValue)) usage('--name <レポート名>（英数字・._-）を指定してください');
  // 既定は 2 シャード。増やすとドライラン（全テスト1周）も N 本同時に走り、1シャードあたりのワーカーも減る。
  const count = shardsValue === undefined ? 2 : Number(shardsValue);
  if (!Number.isInteger(count) || count < 1) usage('--shards には 1 以上の整数を指定してください');
  return { name: nameValue, shards: count, focusFile, passthrough };
}

/**
 * 現在のソースから指定ファイルの変異 ID を取得する。
 * include を変更せず --only を渡すことで、対象全体のキャッシュを引き継ぐ。
 * @param {string} fileArg リポジトリからの対象ファイルパス
 * @param {string[]} args mutator に渡す引数
 */
async function focusMutants(fileArg, args) {
  // mutator 0.5.5 は変異の列挙 API をパッケージの公開エントリから提供していない。
  const dist = path.dirname(mutatorEntry);
  const { parseCli, resolveValues } = await import(pathToFileURL(path.join(dist, 'options.js')).href);
  const { listMutants } = await import(pathToFileURL(path.join(dist, 'run.js')).href);
  const options = await resolveValues(parseCli(args), root);
  const target = path.resolve(root, fileArg);
  const file = path.relative(root, target).split(path.sep).join('/');
  if (file.startsWith('../') || path.isAbsolute(file)) usage('--focus-file はリポジトリ内のファイルを指定してください');
  const mutants = await listMutants({ ...options.run, root: options.root });
  const available = new Set(mutants.filter((mutant) => mutant.file === target).map((mutant) => mutant.key));
  if (available.size === 0) usage(`--focus-file: ${file} のミュータントが実行対象にありません`);
  const { values, rest } = takeOptions(args, '--only');
  const ids = values.length > 0 ? new Set(values) : available;
  if ([...ids].some((id) => !available.has(id))) usage(`--only には ${file} のミュータント ID を指定してください`);
  return { file, ids, args: rest };
}

/**
 * mutator がシャードへ変異を割り当てる関数（ci-shard.js の ownsMutant）を読み込む。
 * mutator 0.5.5 は公開エントリから提供していないため、--shard と同じ割り当てを再現するのに使う。
 */
async function loadOwnsMutant() {
  const dist = path.dirname(mutatorEntry);
  const { ownsMutant: owns } = await import(pathToFileURL(path.join(dist, 'ci-shard.js')).href);
  return owns;
}

/**
 * --focus-file の変異 ID のうち、指定シャードが担当するものを --only 引数にして返す。
 * @param {number} index シャード番号（1 始まり）
 */
function shardOnlyArgs(index) {
  return [...focused.ids].filter((id) => ownsMutant(id, { index, total: shards })).flatMap((id) => ['--only', id]);
}

/**
 * Windows のコマンドライン長上限（32767 文字）を超える起動を、分かりやすいエラーで止める。
 * @param {string[]} args 子プロセスの引数
 * @param {number} index シャード番号
 */
function assertCommandLineFits(args, index) {
  if (process.platform !== 'win32') return;
  const length = [process.execPath, ...args].reduce((sum, a) => sum + a.length + 3, 0);
  if (length <= 32000) return;
  usage(`[${index}/${shards}] コマンドラインが長すぎます（${length} 文字）。--only で変異 ID を絞るか --shards を増やしてください`);
}

function usage(message) {
  console.error(`${message}\nusage: node scripts/mutation_parallel.mjs --name <name> [--shards <n>] [--focus-file <path>] -- <mutator options...>`);
  process.exit(1);
}

/** `--opt value` と `--opt=value` の両方を受け付け、最後の指定値と残りの引数を返す。 */
function takeOption(args, option) {
  let value;
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === option) value = args[++i];
    else if (args[i].startsWith(`${option}=`)) value = args[i].slice(option.length + 1);
    else rest.push(args[i]);
  }
  return { value, rest };
}

/** 繰り返し指定できるオプション（--reporter など）の全指定値（指定順）と残りの引数を返す。 */
function takeOptions(args, option) {
  const values = [];
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === option) values.push(args[++i]);
    else if (args[i].startsWith(`${option}=`)) values.push(args[i].slice(option.length + 1));
    else rest.push(args[i]);
  }
  return { values, rest };
}

function dropOptions(args, options) {
  return options.reduce((rest, option) => takeOption(rest, option).rest, args);
}

function hasOption(args, options) {
  return args.some((a) => options.some((o) => a === o || a.startsWith(`${o}=`)));
}

function forEachLine(stream, onLine) {
  let buffer = '';
  stream.setEncoding('utf8');
  stream.on('data', (chunk) => {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) onLine(line);
  });
  stream.on('end', () => buffer && onLine(buffer));
}

function tail(text, lines) {
  return text.trimEnd().split(/\r?\n/).slice(-lines).join('\n');
}

// Ctrl+C などで中断したときはシャードのプロセスツリーごと止める（Windows では mutator の孤児回収が働かないため）。
function stopChildren() {
  for (const child of children) {
    if (child.exitCode !== null || child.pid === undefined) continue;
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    else child.kill('SIGTERM');
  }
}
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stopChildren();
    process.exit(130);
  });
}
