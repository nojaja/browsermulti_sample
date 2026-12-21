import { spawnSync } from 'node:child_process';

/**
 * Windows パスのドライブレターを大文字にそろえる。
 *
 * Vite はモジュールのパスを大文字のドライブレター（`D:/...`）で解決する一方、
 * Node.js はモジュールを URL（大文字小文字を区別）でキャッシュする。
 * 小文字のドライブレター（`d:\...`）の cwd から Vitest を起動すると、Vitest 本体が
 * `file:///d:/...` と `file:///D:/...` の 2 インスタンスで読み込まれ、テストファイル側の
 * `describe` がランナー未設定のインスタンスを参照して全スイートが
 * `Cannot read properties of undefined (reading 'config')` で失敗する。
 * 同様に `vite build` は `editor.html?html-proxy&inline-css` を見失い、TypeDoc は typedoc.js の
 * minimatch 互換シムが別インスタンスに当たって `mini.matchOne is not a function` で失敗する。
 * @param {string} p 対象パス
 * @returns {string} ドライブレターを大文字にしたパス（ドライブレターが無ければそのまま）
 */
export function upperDriveLetter(p) {
  return p.replace(/^([a-z]):/, (_, drive) => `${drive.toUpperCase()}:`);
}

/** 大文字ドライブで再起動した子プロセスに付ける環境変数（再起動の繰り返しを防ぐ） */
export const DRIVE_RELAUNCH_ENV = 'BROWSERMULTI01_UPPER_DRIVE_RELAUNCHED';

/** Vitest CLI のエントリスクリプト（node_modules/vitest/vitest.mjs）を表す正規表現 */
const VITEST_CLI_PATTERN = /[\\/]node_modules[\\/]vitest[\\/]vitest\.mjs$/;

/**
 * 小文字ドライブのパスから直接起動された Vitest CLI を、大文字ドライブで起動し直す計画を立てる。
 *
 * `npx vitest` などを小文字ドライブの cwd（VS Code の既定など）から実行すると、CLI 本体が
 * `file:///d:/...` で読み込まれ、テストファイルが解決する `file:///D:/...` と別インスタンスになって
 * 全スイートが `Cannot read properties of undefined (reading 'config')` で失敗する（upperDriveLetter 参照）。
 * npm スクリプトは run_bin.mjs で回避済みのため、ここでは直接起動の場合だけを扱う。
 * @param {{ platform: string, execArgv: readonly string[], argv: readonly string[], cwd: string, env: Record<string, string | undefined> }} proc 現在のプロセス情報
 * @returns {{ args: string[], cwd: string } | null} 再起動する node の引数と cwd（再起動不要なら null）
 */
export function planUpperDriveRelaunch(proc) {
  if (proc.platform !== 'win32' || proc.env[DRIVE_RELAUNCH_ENV]) return null;
  const script = proc.argv[1] ?? '';
  if (!VITEST_CLI_PATTERN.test(script)) return null;
  const upperScript = upperDriveLetter(script);
  if (upperScript === script) return null;
  return { args: [...proc.execArgv, upperScript, ...proc.argv.slice(2)], cwd: upperDriveLetter(proc.cwd) };
}

/**
 * 小文字ドライブから直接起動された Vitest CLI なら、大文字ドライブで同じコマンドを実行し直して終了する。
 * Vitest 設定ファイルの読み込み時（ワーカー起動前）に呼ぶ。再起動不要なら何もしない。
 */
export function relaunchVitestWithUpperDriveIfNeeded() {
  const plan = planUpperDriveRelaunch({
    platform: process.platform,
    execArgv: process.execArgv,
    argv: process.argv,
    cwd: process.cwd(),
    env: process.env,
  });
  if (!plan) return;
  const child = spawnSync(process.execPath, plan.args, {
    cwd: plan.cwd,
    stdio: 'inherit',
    env: { ...process.env, [DRIVE_RELAUNCH_ENV]: '1' },
  });
  process.exit(child.status ?? 1);
}
