import { summarizeTestFailure } from './lib/qa_failure_summary.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const LOG_DIR = path.resolve('.cache');
const LOG_FILE = path.join(LOG_DIR, 'qa-last.log');

/** 全 QA ステップ。ci: true は CI（qa:ci）でも実行し、ci: false はローカル（qa）だけで実行する */
const STEPS = [
  { name: 'assets:check', command: 'npm run assets:check', ci: true },
  { name: 'maps:v4', command: 'node scripts/build_v4_maps.mjs', ci: true },
  { name: 'type-check', command: 'npm run type-check', ci: true },
  { name: 'format:check', command: 'npm run format:check', ci: true },
  { name: 'lint', command: 'npm run lint', ci: true },
  { name: 'depcruise', command: 'npm run depcruise', ci: true },
  { name: 'cpd', command: 'npm run cpd', ci: true },
  { name: 'test:dedup', command: 'npm run test:dedup', ci: false },
  { name: 'test:ci', command: 'npm run test:ci', ci: false },
  { name: 'audit:deps', command: 'npm run audit:deps', ci: false },
  { name: 'build', command: 'npm run build', ci: true },
  { name: 'docs', command: 'npm run docs', ci: false },
];

/** CI で全テスト（test:ci）の代わりに実行する重要テスト */
const CI_TEST_STEP = { name: 'test:ci:core', command: 'npm run test:ci:core' };

/**
 * 実行する QA ステップ定義を生成する
 * @param {boolean} isCi CI モードかどうか（重要箇所の抜粋だけを実行する）
 * @returns {Array<{ name: string; command: string }>} ステップ一覧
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
 * QA ランナーのエントリポイント
 * @returns {Promise<void>}
 */
async function main() {
  const args = new Set(process.argv.slice(2));
  const isCi = args.has('--ci');
  const verbose = args.has('--verbose') || process.env.QA_VERBOSE === '1';
  const steps = buildSteps(isCi);

  fs.mkdirSync(LOG_DIR, { recursive: true });
  fs.writeFileSync(LOG_FILE, `QA run started at ${new Date().toISOString()}\n`, 'utf8');

  const totalStart = Date.now();

  for (const step of steps) {
    const result = await runCommand(step.command, verbose);
    const sec = (result.elapsedMs / 1000).toFixed(1);

    fs.appendFileSync(
      LOG_FILE,
      `\n===== ${step.name} (${step.command}) [exit=${result.code}, ${sec}s] =====\n${stripAnsi(result.output)}\n`,
      'utf8',
    );

    if (result.code !== 0) {
      console.error(`[FAIL] ${step.name} (exit=${result.code}, ${sec}s)`);
      if (!verbose) {
        process.stderr.write(step.name.startsWith('test:ci') ? summarizeTestFailure(stripAnsi(result.output)) : result.output);
      }
      console.error(`Full log: ${path.relative(process.cwd(), LOG_FILE)}`);
      // process.exit は書き込み途中の出力を捨てる（Linux のパイプでは 64KB で切れる）ため、終了コードだけを設定する
      process.exitCode = result.code;
      return;
    }

    if (!verbose) {
      console.log(`[OK] ${step.name} (${sec}s)`);
      for (const summary of extractSummaryLines(step.name, result.output)) {
        console.log(`  ${summary}`);
      }
    }
  }

  const totalSec = ((Date.now() - totalStart) / 1000).toFixed(1);
  console.log(`[QA PASS] ${steps.length} steps passed in ${totalSec}s (log: ${path.relative(process.cwd(), LOG_FILE)})`);
}

await main();
