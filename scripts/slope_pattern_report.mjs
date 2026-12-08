// 標高上の曲線道路・交差点パターンのデータ計測と上面・断面 SVG を出力する
// 使い方: node scripts/slope_pattern_report.mjs [label=before] [outDir=docs/artifacts/slope_patterns/<label>]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const ROOT = process.cwd();
const TMP = path.join(ROOT, '.tmp_slope_pattern_report.mjs');

await esbuild.build({
  entryPoints: [path.join(ROOT, 'tests', 'slope_patterns', 'slopePatternReport.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  outfile: TMP,
  logLevel: 'silent',
});

try {
  await import(`${pathToFileURL(TMP).href}?t=${Date.now()}`);
} finally {
  if (fs.existsSync(TMP)) fs.unlinkSync(TMP);
}
