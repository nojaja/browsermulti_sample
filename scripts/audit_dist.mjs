// 監査 A（成果物スキャン）: npm run audit:dist [-- <dist のパス>]。事前に npm run build が必要
import fs from 'node:fs';
import { summarizeAudit } from './lib/audit_report.mjs';
import { auditDist, readFiles } from './lib/dist_audit.mjs';

const distDir = process.argv[2] ?? 'dist';
if (fs.existsSync(distDir)) {
  const { text, exitCode } = summarizeAudit('成果物スキャン', auditDist(readFiles(distDir), readFiles('src')));
  console.log(text);
  process.exitCode = exitCode;
} else {
  console.error(`${distDir} がありません。先に npm run build を実行してください。`);
  process.exitCode = 1;
}
