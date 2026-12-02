import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const ROOT = process.cwd();
const TMP = path.join(ROOT, '.tmp_v3_cli.mjs');

await esbuild.build({
  entryPoints: [path.join(ROOT, 'scripts', 'run_cli.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  outfile: TMP,
  logLevel: 'silent',
});

try {
  await import(pathToFileURL(TMP).href + `?t=${Date.now()}`);
} finally {
  if (fs.existsSync(TMP)) {
    fs.unlinkSync(TMP);
  }
}
