// 監査 B（起動確認）: npm run audit:startup [-- <dist のパス>]。事前に npm run build が必要
// スマホの縦・横の画面で渋谷の試合を始め、エラー・転送量・描画解像度・操作ボタンの重なりを確かめる。
// 画面の写しを .cache/audit/ に残す。ブラウザの指定は scripts/lib/audit_browser.mjs を参照
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openGame, serveDist } from './lib/audit_browser.mjs';
import { BYTES_PER_MB, judgeLimit, judgeNone, summarizeAudit } from './lib/audit_report.mjs';
import { findOutside, findOverlaps, HUD_SELECTORS, readVisibleBoxes } from './lib/hud_overlap.mjs';

const OUTPUT_DIR = path.join('.cache', 'audit');
const MAP_ID = 'shibuya';
/** 試合を動かす時間 [ms]（開始時の寄りが終わり、操作ボタンが出そろうまで） */
const PLAY_MS = 5000;
const SCREENS = [
  { label: '横', file: 'startup_landscape.png', width: 844, height: 390 },
  { label: '縦', file: 'startup_portrait.png', width: 390, height: 844 },
];
const TRANSFER_LIMIT = { pass: 12, warn: 15, unit: 'MB' };
/** 描画解像度（CSS の 1px あたりの描画画素）の上限。スマホの既定の Low は 1.0、他の画質で始まっていれば注意か不合格 */
const PIXEL_RATIO_LIMIT = { pass: 1, warn: 1.5 };
const TEXTURE_LIMIT = { pass: 2048, unit: 'px' };
/** 見えているはずの操作と表示の最小数（画面が出ていないのに合格しないようにする） */
const MIN_VISIBLE_HUD = 6;

/**
 * 1 つの画面の向きで試合を始め、判定する
 * @param {import('playwright-core').Browser} browser ブラウザ
 * @param {string} url ゲームの URL
 * @param {{ label: string; file: string; width: number; height: number }} screen 画面
 * @returns {Promise<import('./lib/audit_report.mjs').AuditResult[]>} 判定の一覧
 */
async function auditScreen(browser, url, screen) {
  const game = await openGame(browser, url, screen);
  const named = (name) => `${screen.label}: ${name}`;
  let startError = [];
  try {
    await game.playSoloMatch(MAP_ID, PLAY_MS);
  } catch (error) {
    startError = [String(error).split('\n')[0]];
  }
  await game.page.screenshot({ path: path.join(OUTPUT_DIR, screen.file) });
  const webgl = await game.webglSnapshot();
  const errors = [
    judgeNone(named('試合を開始できない'), startError),
    judgeNone(named('捕捉されないエラー'), game.errors),
    judgeNone(named('取得できないファイル'), game.failedRequests, 'warn'),
    judgeLimit(named('シェーダーのリンク失敗'), webgl.linkErrors, { pass: 0 }),
    judgeLimit(named('想定外のコンテキスト喪失'), webgl.unexpectedLost, { pass: 0 }),
  ];
  if (startError.length > 0) return errors;

  const boxes = await game.page.evaluate(readVisibleBoxes, HUD_SELECTORS);
  const pixelRatio = await game.page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    return canvas ? canvas.width / canvas.clientWidth : Number.NaN;
  });
  return [
    ...errors,
    judgeLimit(named('初回の転送量'), game.transferredBytes / BYTES_PER_MB, TRANSFER_LIMIT),
    judgeLimit(named('描画解像度（既定の画質）'), pixelRatio, PIXEL_RATIO_LIMIT),
    judgeLimit(named('最大のテクスチャ'), webgl.maxTextureSize, TEXTURE_LIMIT),
    judgeNone(named('表示されない操作'), boxes.length >= MIN_VISIBLE_HUD ? [] : [`見えているのは ${boxes.length} 個`]),
    judgeNone(named('操作・表示の重なり'), findOverlaps(boxes)),
    judgeNone(named('画面外へのはみ出し'), findOutside(boxes, screen)),
  ];
}

fs.mkdirSync(OUTPUT_DIR, { recursive: true });
const server = await serveDist(process.argv[2] ?? 'dist');
const browser = await launchBrowser();
try {
  const results = await Promise.all(SCREENS.map((screen) => auditScreen(browser, server.url, screen)));
  const { text, exitCode } = summarizeAudit('起動確認', results.flat());
  console.log(text);
  process.exitCode = exitCode;
} finally {
  await browser.close();
  server.close();
}
