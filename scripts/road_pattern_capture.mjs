// 曲線道路・交差点パターンを実ゲームプレビュー (?preview=1) で撮影する
// 使い方: node scripts/road_pattern_capture.mjs [label=before] [--dir docs/artifacts/<調査名>]（既定 docs/artifacts/road_patterns）
//   道路以外の調査でも、<dir>/<label>/fixture.json（MapProject）と metrics.json（cases[].id/cx/cy）があれば撮影できる。
//   事前に node scripts/road_pattern_report.mjs <label> で fixture.json を生成しておくこと。
//   出力: docs/artifacts/road_patterns/<label>/preview_classic/*.png（カメラ「標準」）
//         docs/artifacts/road_patterns/<label>/preview_overview/*.png（自由俯瞰・標準角度 = 同じ真上視点で全景）
// playwright-core はプロジェクト依存に無いため、グローバル導入済みのもの（@playwright/mcp 同梱等）を解決する。
// オプション: --views classic,aerial,overview,overview-aerial（既定 classic,overview）。aerial は航空写真カメラ（15° 傾斜）→ preview_aerial/、
//            overview-aerial は自由俯瞰・斜め角度 → preview_overview_aerial/
//            --query "gfx=footprintAo:off"（プレビュー URL へ追加するクエリ。描画機能の A/B 比較用）
// 環境変数: PLAYWRIGHT_CORE=<playwright-core の index.js パス>, CAPTURE_BROWSER_CHANNEL=msedge|chrome（既定 msedge）
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'vite';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const dirFlag = args.indexOf('--dir');
const baseDir = dirFlag >= 0 ? args.splice(dirFlag, 2)[1] : path.join('docs', 'artifacts', 'road_patterns');
const viewsFlag = args.indexOf('--views');
const viewNames = (viewsFlag >= 0 ? args.splice(viewsFlag, 2)[1] : 'classic,overview').split(',');
const queryFlag = args.indexOf('--query');
const extraQuery = queryFlag >= 0 ? `&${args.splice(queryFlag, 2)[1]}` : '';
/** 撮影視点名 → [プレビューのカメラモード, 出力フォルダ] */
const VIEW_DEFS = {
  classic: ['classic', 'preview_classic'],
  aerial: ['aerial', 'preview_aerial'],
  overview: ['free-classic', 'preview_overview'],
  'overview-aerial': ['free-aerial', 'preview_overview_aerial'],
};
const views = viewNames.map((v) => {
  const def = VIEW_DEFS[v.trim()];
  if (!def) {
    console.error(`不明な視点: ${v}（${Object.keys(VIEW_DEFS).join(' / ')}）`);
    process.exit(1);
  }
  return def;
});
const label = args[0] ?? 'before';
const outDir = path.resolve(ROOT, baseDir, label);
const fixturePath = path.join(outDir, 'fixture.json');
if (!fs.existsSync(fixturePath)) {
  console.error(`fixture.json がありません: ${fixturePath}\n先に node scripts/road_pattern_report.mjs ${label} を実行してください。`);
  process.exit(1);
}
const project = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
const { cases } = JSON.parse(fs.readFileSync(path.join(outDir, 'metrics.json'), 'utf8'));

/** グローバル npm から playwright-core を探す */
function resolvePlaywrightCore() {
  if (process.env.PLAYWRIGHT_CORE) return process.env.PLAYWRIGHT_CORE;
  const globalRoot = execSync('npm root -g').toString().trim();
  const candidates = [
    path.join(globalRoot, 'playwright-core', 'index.js'),
    path.join(globalRoot, 'playwright', 'node_modules', 'playwright-core', 'index.js'),
    path.join(globalRoot, '@playwright', 'mcp', 'node_modules', 'playwright-core', 'index.js'),
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error(`playwright-core が見つかりません。PLAYWRIGHT_CORE で指定してください。\n${candidates.join('\n')}`);
  return found;
}

const pw = await import(pathToFileURL(resolvePlaywrightCore()).href);
const { chromium } = pw.chromium ? pw : pw.default;
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5199, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, '');

const browser = await chromium.launch({
  channel: process.env.CAPTURE_BROWSER_CHANNEL ?? 'msedge',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('pageerror', (err) => console.error('[pageerror]', err.message));
  // シェーダのコンパイル失敗（THREE.WebGLProgram: Shader Error）などのコンソールエラーも表示する
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error('[console]', msg.text().slice(0, 800));
  });

  // プレビューは IndexedDB のエディタ下書きを読むため、同一オリジンで先に投入する
  await page.goto(`${base}/assets/v3/asset-manifest.json`);
  await page.evaluate(
    (proj) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('map-editor-drafts', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('drafts');
        req.onsuccess = () => {
          const tx = req.result.transaction('drafts', 'readwrite');
          tx.objectStore('drafts').put(proj, 'current_project');
          tx.oncomplete = () => resolve(undefined);
          tx.onerror = () => reject(tx.error);
        };
        req.onerror = () => reject(req.error);
      }),
    project,
  );

  for (const [cam, dir] of views) {
    fs.mkdirSync(path.join(outDir, dir), { recursive: true });
    await page.goto(`${base}/?preview=1&cam=${cam}${extraQuery}`);
    await page.waitForFunction(() => document.body.innerText.includes('カメラ:'), null, { timeout: 60000 });
    // HUD・カメラ選択 UI を隠して道路だけを写す
    await page.addStyleTag({ content: '#app > :not(canvas) { display: none !important; }' });
    for (const c of cases) {
      // エディタの「別タブプレビュー同期」と同じメッセージでチャンク中心（= ケースの注目点）へフォーカスする
      await page.evaluate(
        ({ proj, cx, cy, x, y }) => {
          const ch = new BroadcastChannel('map-preview-channel');
          ch.postMessage({ type: 'MAP_PREVIEW_UPDATE', project: proj, focusCx: cx, focusCy: cy, focusX: x, focusY: y });
          ch.close();
        },
        // ケースに x / y（ワールド座標）があればその点へ、無ければチャンク中心へフォーカスする
        { proj: project, cx: c.cx, cy: c.cy, x: c.x, y: c.y },
      );
      // シーン再構築とゲーム準拠カメラの高度補間（32m→静止時26m）の収束を待つ
      await page.waitForTimeout(2500);
      await page.screenshot({ path: path.join(outDir, dir, `${c.id}.png`) });
      console.log(`captured ${dir}/${c.id}.png`);
    }
  }
} finally {
  await browser.close();
  await server.close();
}
