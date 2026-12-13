import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { upperDriveLetter } from './lib/drive_letter.mjs';

// cwd のドライブレターを大文字にそろえてから node_modules のパッケージの CLI を起動する
// （小文字ドライブの cwd では Vitest が二重ロードされ、Vite build が HTML プロキシを、TypeDoc が設定ファイルの minimatch シムを見失う。lib/drive_letter.mjs 参照）。
// 使い方: node scripts/run_bin.mjs <パッケージ名> [引数...]   例: node scripts/run_bin.mjs vitest run --coverage
const [pkgName, ...args] = process.argv.slice(2);
if (!pkgName) {
  console.error('usage: node scripts/run_bin.mjs <package> [args...]');
  process.exit(2);
}

const cwd = upperDriveLetter(process.cwd());
const pkgDir = path.join(cwd, 'node_modules', pkgName);
const { bin } = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8'));
const binPath = typeof bin === 'string' ? bin : bin[pkgName];

const child = spawn(process.execPath, [path.join(pkgDir, binPath), ...args], { cwd, stdio: 'inherit' });

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal));
}

child.on('exit', (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
