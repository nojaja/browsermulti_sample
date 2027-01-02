import { summarizeTestFailure } from './lib/qa_failure_summary.mjs';
import { groupSteps, runStepGroups } from './lib/qa_step_groups.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const LOG_DIR = path.resolve('.cache');
const LOG_FILE = path.join(LOG_DIR, 'qa-last.log');

/**
 * 全 QA ステップ。ci: true は CI（qa:ci）でも実行し、ci: false はローカル（qa）だけで実行する。
 * group が同じ続きのステップは同時に実行する。すぐ終わる static を先に通し、時間のかかる test の前に失敗を知らせる。
 * ファイルを生成するステップ（maps:v4・type-check・build・docs）は、他のステップが読む途中で書き換えないよう単独で実行する。
 */
const STEPS = [
  { name: 'assets:check', command: 'npm run assets:check', ci: true },
  { name: 'maps:v4', command: 'node scripts/build_v4_maps.mjs', ci: true },
  { name: 'type-check', command: 'npm run type-check', ci: true },
  { name: 'format:check', command: 'npm run format:check', group: 'static', ci: true },
  { name: 'lint', command: 'npm run lint', group: 'static', ci: true },
  { name: 'depcruise', command: 'npm run depcruise', group: 'static', ci: true },
  { name: 'cpd', command: 'npm run cpd', group: 'static', ci: true },
  { name: 'audit:deps', command: 'npm run audit:deps', group: 'static', ci: false },
  { name: 'test:dedup', command: 'npm run test:dedup', group: 'test', ci: false },
  { name: 'test:ci', command: 'npm run test:ci', group: 'test', ci: false },
  { name: 'build', command: 'npm run build', ci: true },
  { name: 'audit:dist', command: 'npm run audit:dist', ci: true },
  { name: 'docs', command: 'npm run docs', ci: false },
];

/** CI で全テスト（test:ci）の代わりに実行する重要テスト */
const CI_TEST_STEP = { name: 'test:ci:core', command: 'npm run test:ci:core' };

/**
 * 実行する QA ステップ定義を生成する
 * @param {boolean} isCi CI モードかどうか（重要箇所の抜粋だけを実行する）
 * @returns {Array<{ name: string; command: string; group?: string }>} ステップ一覧
 */
function buildSteps(isCi) {
  if (!isCi) return STEPS;
  return STEPS.flatMap((step) => {
    if (step.name === 'test:ci') return [CI_TEST_STEP];
    return step.ci ? [step] : [];
  });
}

const ANSI_PATTERN = new RegExp(`${String.fromCharCode(0x1b)}\\[[0-9;]*[A-Za-z]`, 'g');

/**
 * ANSI エスケープシーケンスを除去する
 * @param {string} text 入力文字列
 * @returns {string} 制御文字除去後の文字列
 */
function stripAnsi(text) {
  return text.replace(ANSI_PATTERN, '');
}

/**
 * 成功ステップの標準出力から要点サマリー行のみを抽出する
 * @param {string} stepName ステップ名
 * @param {string} output 生出力
 * @returns {string[]} 抽出されたサマリー行
 */
function extractSummaryLines(stepName, output) {
  const cleanLines = stripAnsi(output)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (stepName.startsWith('test:ci')) {
    return cleanLines.filter(
      (line) =>
        line.startsWith('Test Files ') ||
        line.startsWith('Tests ') ||
        line.startsWith('All files'),
    );
  }
  if (stepName === 'audit:dist') {
    return cleanLines.filter((line) => /^(?:成果物スキャン|\[WARN\])/.test(line));
  }
  if (stepName === 'test:dedup') {
    return cleanLines.filter((line) => line.startsWith('Analyzed '));
  }
  return [];
}

/**
 * 単一の QA ステップをサブプロセスとして実行する
 * @param {string} command 実行コマンド文字列
 * @param {boolean} verbose リアルタイムに標準出力へ流すかどうか
 * @returns {Promise<{ code: number; output: string; elapsedMs: number }>} 実行結果
 */
function runCommand(command, verbose) {
  return new Promise((resolve) => {
    const start = Date.now();
    const child = spawn(command, {
      shell: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, FORCE_COLOR: '0' },
    });

    const chunks = [];
    const onData = (chunk, stream) => {
      const text = chunk.toString('utf8');
      chunks.push(text);
      if (verbose) {
        stream.write(text);
      }
    };

    child.stdout.on('data', (chunk) => onData(chunk, process.stdout));
    child.stderr.on('data', (chunk) => onData(chunk, process.stderr));

    child.on('close', (code) => {
      resolve({
        code: code ?? 1,
        output: chunks.join(''),
        elapsedMs: Date.now() - start,
      });
    });
  });
}

/**
 * 1 ステップの結果をログファイルと端末へ出す
 * @param {{ name: string; command: string }} step ステップ
 * @param {{ code: number; output: string; elapsedMs: number }} result 実行結果
 * @param {boolean} verbose 出力を端末へ流し済みか
 */
function reportStep(step, result, verbose) {
  const sec = (result.elapsedMs / 1000).toFixed(1);
  const output = stripAnsi(result.output);
  fs.appendFileSync(
    LOG_FILE,
    `\n===== ${step.name} (${step.command}) [exit=${result.code}, ${sec}s] =====\n${output}\n`,
    'utf8',
  );

  if (result.code !== 0) {
    console.error(`[FAIL] ${step.name} (exit=${result.code}, ${sec}s)`);
    if (!verbose) process.stderr.write(step.name.startsWith('test:ci') ? summarizeTestFailure(output) : result.output);
    return;
  }
  if (verbose) return;
  console.log(`[OK] ${step.name} (${sec}s)`);
  for (const summary of extractSummaryLines(step.name, output)) console.log(`  ${summary}`);
}

/**
 * QA ランナーのエントリポイント
 * @returns {Promise<void>}
 */
async function main() {
  const args = new Set(process.argv.slice(2));
  const verbose = args.has('--verbose') || process.env.QA_VERBOSE === '1';
  const steps = buildSteps(args.has('--ci'));
  // 出力をそのまま流すときは、混ざらないよう 1 つずつ実行する
  const groups = verbose ? steps.map((step) => [step]) : groupSteps(steps);

  fs.mkdirSync(LOG_DIR, { recursive: true });
  fs.writeFileSync(LOG_FILE, `QA run started at ${new Date().toISOString()}\n`, 'utf8');

  const totalStart = Date.now();
  const passed = await runStepGroups(
    groups,
    (step) => runCommand(step.command, verbose),
    (step, result) => reportStep(step, result, verbose),
  );
  const logPath = path.relative(process.cwd(), LOG_FILE);
  if (!passed) {
    console.error(`Full log: ${logPath}`);
    // process.exit は書き込み途中の出力を捨てる（Linux のパイプでは 64KB で切れる）ため、終了コードだけを設定する
    process.exitCode = 1;
    return;
  }

  const totalSec = ((Date.now() - totalStart) / 1000).toFixed(1);
  console.log(`[QA PASS] ${steps.length} steps passed in ${totalSec}s (log: ${logPath})`);
}

await main();
