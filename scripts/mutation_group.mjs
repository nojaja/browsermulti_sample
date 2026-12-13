#!/usr/bin/env node
// package.json の test:mutation グループスクリプト（test:mutation / test:mutation:game / test:mutation:map）を
// 重複呼び出しなしで定義順に実行するランナー。
//
// 使い方:
//   node scripts/mutation_group.mjs <group-script-name> [--dry-run] [-- <passthrough-args...>]

import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const EXCLUDED_FROM_TOP_LEVEL = new Set(['test:mutation:ci', 'test:mutation:diff']);
const GROUP_SCRIPT_MARKER = 'scripts/mutation_group.mjs';

/**
 * 指定されたグループスクリプト配下で順に実行すべき npm script 名一覧を解決する。
 * 子グループ（scripts/mutation_group.mjs を呼ぶスクリプト）が存在する場合は、その配下の個別スクリプトを除外し重複を防ぐ。
 * @param {Record<string, string>} scripts package.json の scripts マップ
 * @param {string} groupName 対象グループのスクリプト名（例: 'test:mutation'）
 * @returns {string[]} 実行順に並んだスクリプト名配列
 */
export function resolveMutationGroupScripts(scripts, groupName) {
  const prefix = `${groupName}:`;
  const candidates = Object.keys(scripts).filter((name) => name.startsWith(prefix));
  const subGroups = candidates.filter((name) => String(scripts[name]).includes(GROUP_SCRIPT_MARKER));

  return candidates.filter((name) => {
    if (groupName === 'test:mutation' && EXCLUDED_FROM_TOP_LEVEL.has(name)) {
      return false;
    }
    // すでに別のグループスクリプトとして実行される配下スクリプトは重複呼び出しになるため除外する
    return !subGroups.some((subGroup) => subGroup !== name && name.startsWith(`${subGroup}:`));
  });
}

/**
 * コマンドライン引数を解析する。
 * @param {string[]} argv process.argv.slice(2)
 * @returns {{ groupName: string; dryRun: boolean; passthrough: string[] }} 解析結果
 */
export function parseGroupArgs(argv) {
  let groupName;
  let dryRun = false;
  const passthrough = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--') {
      passthrough.push(...argv.slice(i + 1));
      break;
    }
    if (!groupName && !arg.startsWith('-')) {
      groupName = arg;
      continue;
    }
    if (arg === '--dry-run') {
      dryRun = true;
      continue;
    }
    passthrough.push(arg);
  }

  if (!groupName) {
    throw new Error('usage: node scripts/mutation_group.mjs <group-script-name> [--dry-run] [-- <args...>]');
  }
  return { groupName, dryRun, passthrough };
}

/**
 * 単一の npm script を同期的に実行し、終了コードを返す。
 * @param {string} scriptName 実行する npm script 名
 * @param {string[]} passthrough `--` 以降に渡す追加引数
 * @returns {Promise<number>} 終了コード
 */
function runNpmScript(scriptName, passthrough) {
  const npmArgs = passthrough.length > 0 ? ['run', scriptName, '--', ...passthrough] : ['run', scriptName];
  const npmExecPath = process.env.npm_execpath;

  return new Promise((resolve) => {
    const child = npmExecPath
      ? spawn(process.execPath, [npmExecPath, ...npmArgs], { stdio: 'inherit' })
      : spawn('npm', npmArgs, { stdio: 'inherit', shell: process.platform === 'win32' });

    child.on('close', (code) => {
      resolve(code ?? 1);
    });
  });
}

/**
 * エントリポイント。
 * @returns {Promise<void>}
 */
async function main() {
  const { groupName, dryRun, passthrough } = parseGroupArgs(process.argv.slice(2));
  const pkgPath = path.resolve(process.cwd(), 'package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  const scripts = pkg.scripts ?? {};
  const targets = resolveMutationGroupScripts(scripts, groupName);

  if (targets.length === 0) {
    console.error(`No sub-scripts found for ${groupName}`);
    process.exit(1);
  }

  console.log(`[${groupName}] 実行対象 (${targets.length} 件): ${targets.join(', ')}`);
  if (dryRun) return;

  for (const target of targets) {
    console.log(`\n>>> npm run ${target}`);
    const code = await runNpmScript(target, passthrough);
    if (code !== 0) {
      console.error(`[${groupName}] 失敗: ${target} (exit ${code})`);
      process.exit(code);
    }
  }

  console.log(`\n[${groupName}] 全 ${targets.length} 件が完了しました。`);
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isDirectRun) {
  await main();
}
