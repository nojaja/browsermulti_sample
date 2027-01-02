// 起動確認・リソース監査で使う、静的サーバーとブラウザの操作。
// 環境変数: AUDIT_BROWSER=<実行ファイル>、AUDIT_BROWSER_CHANNEL=chrome|msedge（既定 chrome）、AUDIT_BROWSER_ARGS=<追加の起動引数。空白区切り>
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { chromium } from 'playwright-core';
import { installAuditProbe } from './audit_probe.mjs';

const CONTENT_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
};
/** 配信先（GitHub Pages・Cloudflare Pages）が圧縮して送る形式 */
const COMPRESSED_TYPES = new Set(['.html', '.js', '.css', '.json']);
/** 要素が現れるまで待つ上限 [ms]（CI のソフトウェア描画は遅いため、長めにする） */
const WAIT_LIMIT_MS = 90_000;
/** GPU の無い環境でも WebGL2 を使うための起動引数 */
const DEFAULT_ARGS = ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'];
/** スマホとして開くときの画素比（実機の多くに合わせる。描画解像度の上限が効くことも確かめる） */
const DEVICE_SCALE_FACTOR = 3;

/**
 * 成果物を、配信先と同じ圧縮で返すサーバーを起動する
 * @param {string} root 成果物のフォルダ
 * @returns {Promise<{ url: string; close: () => void }>} URL と停止処理
 */
export async function serveDist(root) {
  const base = path.resolve(root);
  const server = http.createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    const file = path.join(base, decodeURIComponent(pathname.endsWith('/') ? `${pathname}index.html` : pathname));
    if (!file.startsWith(base + path.sep) || !fs.existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    const extension = path.extname(file);
    const compressed = COMPRESSED_TYPES.has(extension);
    const data = fs.readFileSync(file);
    const body = compressed ? zlib.gzipSync(data) : data;
    response.writeHead(200, {
      'content-type': CONTENT_TYPES[extension] ?? 'application/octet-stream',
      'content-length': body.length,
      ...(compressed ? { 'content-encoding': 'gzip' } : {}),
    });
    response.end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(undefined)));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

/**
 * 監査用のブラウザを起動する
 * @returns {Promise<import('playwright-core').Browser>} ブラウザ
 */
export function launchBrowser() {
  const { AUDIT_BROWSER, AUDIT_BROWSER_CHANNEL, AUDIT_BROWSER_ARGS } = process.env;
  const target = AUDIT_BROWSER ? { executablePath: AUDIT_BROWSER } : { channel: AUDIT_BROWSER_CHANNEL ?? 'chrome' };
  const extraArgs = (AUDIT_BROWSER_ARGS ?? '').split(' ').filter(Boolean);
  return chromium.launch({ ...target, headless: true, args: [...DEFAULT_ARGS, ...extraArgs] });
}

/**
 * スマホの画面でゲームを開き、エラーと転送量の記録を始める
 * 設定は保存されていない状態で開くため、画質はスマホの既定（Low）になる。
 * @param {import('playwright-core').Browser} browser ブラウザ
 * @param {string} url ゲームの URL
 * @param {{ width: number; height: number; skipDraw?: boolean }} options 画面の大きさと、描画命令を省くか
 * @returns {Promise<GamePage>} 開いたゲーム
 */
export async function openGame(browser, url, { width, height, skipDraw = false }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: DEVICE_SCALE_FACTOR,
    isMobile: true,
    hasTouch: true,
  });
  if (skipDraw) await context.addInitScript(skipDrawCalls);
  await context.addInitScript(installAuditProbe);
  const page = await context.newPage();
  const game = new GamePage(page, await context.newCDPSession(page), url);
  await game.start();
  return game;
}

/** 描画命令だけを何もしない処理に置き換える（ソフトウェア描画の待ち時間を省く。資源の確保・解放は変わらない） */
function skipDrawCalls() {
  const proto = globalThis.WebGL2RenderingContext.prototype;
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    proto[name] = () => {};
  }
}

/** 監査中のゲームのページ。要素の参照をページ内に残すと DOM 数を水増しするため、待つときは要素を受け取らない。 */
export class GamePage {
  /** 捕捉されなかった例外とコンソールのエラー @type {string[]} */
  errors = [];
  /** 取得に失敗したファイル @type {string[]} */
  failedRequests = [];
  /** 受信したバイト数（圧縮後） */
  transferredBytes = 0;

  /**
   * @param {import('playwright-core').Page} page ページ
   * @param {import('playwright-core').CDPSession} cdp DevTools との接続
   * @param {string} url ゲームの URL
   */
  constructor(page, cdp, url) {
    this.page = page;
    this.cdp = cdp;
    this.url = url;
  }

  /** エラーと転送量の記録を始めてから、ゲームを開く */
  async start() {
    this.page.on('pageerror', (error) => this.errors.push(error.message));
    this.page.on('console', (message) => {
      // ファイルの取得失敗は failedRequests で数える
      if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
        this.errors.push(message.text().slice(0, 300));
      }
    });
    this.page.on('response', (response) => {
      if (response.status() >= 400) {
        this.failedRequests.push(`${response.status()} ${response.url().replace(this.url, '')}`);
      }
    });
    this.cdp.on('Network.loadingFinished', (event) => {
      this.transferredBytes += event.encodedDataLength;
    });
    await this.cdp.send('Network.enable');
    await this.cdp.send('Performance.enable');
    await this.page.goto(this.url);
  }

  /**
   * 要素が現れるまで待つ
   * @param {string} selector セレクター
   */
  async waitFor(selector) {
    await this.page.waitForFunction((target) => document.querySelector(target) !== null, selector, {
      timeout: WAIT_LIMIT_MS,
    });
  }

  /**
   * 要素が現れるのを待って押す
   * @param {string} selector セレクター
   */
  async click(selector) {
    await this.waitFor(selector);
    await this.page.click(selector);
  }

  /**
   * タイトルからソロの試合を始め、指定した時間だけ動かす
   * @param {string} mapId マップ ID
   * @param {number} playMs 試合を動かす時間 [ms]
   */
  async playSoloMatch(mapId, playMs) {
    await this.click('#btn-solo');
    await this.waitFor('#sel-map');
    await this.page.selectOption('#sel-map', mapId);
    await this.click('#btn-start-match');
    await this.waitFor('#hud-minimap');
    await this.page.waitForTimeout(playMs);
  }

  /** 試合をやめてタイトルへ戻る */
  async quitMatch() {
    await this.page.keyboard.press('Escape');
    await this.click('#btn-quit');
    await this.waitFor('#btn-solo');
  }

  /**
   * WebGL の資源とエラーの数を読む
   * @returns {Promise<import('./audit_probe.mjs').AuditSnapshot>} 資源とエラーの数
   */
  async webglSnapshot() {
    return this.page.evaluate(() => globalThis.__audit.snapshot());
  }

  /**
   * 不要なメモリを回収してから、使用量と DOM・リスナーの数を読む
   * @returns {Promise<{ heapBytes: number; arrayBytes: number; nodes: number; listeners: number }>} 使用量
   */
  async memory() {
    await this.cdp.send('HeapProfiler.collectGarbage');
    const { metrics } = await this.cdp.send('Performance.getMetrics');
    const metric = (name) => metrics.find((m) => m.name === name)?.value ?? Number.NaN;
    const usage = await this.cdp.send('Runtime.getHeapUsage');
    return {
      heapBytes: metric('JSHeapUsedSize'),
      arrayBytes: usage.backingStorageSize ?? Number.NaN,
      nodes: metric('Nodes'),
      listeners: metric('JSEventListeners'),
    };
  }
}
