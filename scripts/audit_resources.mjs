// 監査 C（リソース監査）: npm run audit:resources [-- <dist のパス>]。事前に npm run build が必要
// 渋谷の試合を 3 回続けて遊び、退出するたびに GPU 資源・DOM・リスナー・メモリ・再転送が増え続けないかを確かめる。
// 描画命令は省く（資源の確保・解放は変わらない）。ブラウザの指定は scripts/lib/audit_browser.mjs を参照
import { launchBrowser, openGame, serveDist } from './lib/audit_browser.mjs';
import { summarizeAudit } from './lib/audit_report.mjs';
import { formatCycles, judgeResources } from './lib/resource_audit.mjs';

const MAP_ID = 'shibuya';
const MATCH_COUNT = 3;
/** 1 試合を動かす時間 [ms] */
const PLAY_MS = 4000;
/** タイトルへ戻ってから計測するまでの時間 [ms]（画面の切り替えと後片付けを待つ） */
const SETTLE_MS = 1000;
const SCREEN = { width: 844, height: 390, skipDraw: true };

/**
 * 資源とメモリの使用量を読む
 * @param {import('./lib/audit_browser.mjs').GamePage} game 監査中のゲーム
 * @returns {Promise<import('./lib/resource_audit.mjs').ResourceSample>} 使用量
 */
async function readSample(game) {
  return { ...(await game.memory()), webgl: await game.webglSnapshot(), transferredBytes: game.transferredBytes };
}

const server = await serveDist(process.argv[2] ?? 'dist');
const browser = await launchBrowser();
try {
  const game = await openGame(browser, server.url, SCREEN);
  const cycles = [];
  for (let i = 0; i < MATCH_COUNT; i++) {
    await game.playSoloMatch(MAP_ID, PLAY_MS);
    const playing = await readSample(game);
    await game.quitMatch();
    await game.page.waitForTimeout(SETTLE_MS);
    cycles.push({ playing, left: await readSample(game) });
  }
  const { text, exitCode } = summarizeAudit('リソース監査', judgeResources(cycles, game.errors));
  console.log(`${formatCycles(cycles)}\n${text}`);
  process.exitCode = exitCode;
} finally {
  await browser.close();
  server.close();
}
