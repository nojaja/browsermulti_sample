// 曲線道路・交差点パターンのデータ計測と上面 SVG を出力する
// 使い方: node scripts/road_pattern_report.mjs [label=before] [outDir=docs/artifacts/road_patterns/<label>]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const ROOT = process.cwd();
const TMP = path.join(ROOT, '.tmp_road_pattern_report.mjs');

await esbuild.build({
  entryPoints: [path.join(ROOT, 'tests', 'road_patterns', 'roadPatternReport.ts')],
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
