/** テスト失敗時に端末へ出す原因・場所・集計を抽出し、詳細は QA ログに残す。 */
export function summarizeTestFailure(output) {
  const lines = output.split(/\r?\n/);
  const details = lines.filter((line) => /^\s*(?:FAIL\b|(?:\w*Error|Error):|ERROR:|❯\s+\S+:\d+|Test Files\s|Tests\s)/.test(line));
  const selected = details.length ? details : lines.filter((line) => line.trim()).slice(-12);
  return selected.slice(0, 40).map((line) => line.slice(0, 350)).join('\n') + '\n';
}
