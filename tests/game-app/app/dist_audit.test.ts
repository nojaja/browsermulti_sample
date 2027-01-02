import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  type AuditFile,
  auditDist,
  findUncappedPixelRatio,
  findUnreferenced,
  readFiles,
  readPngSize,
} from '../../../scripts/lib/dist_audit.mjs';
import { QUALITY_MAX_DPR } from '../../../src/game-app/app/GameSceneRuntime';

/** 入口のファイル名 */
const ENTRY = 'index.html';

/**
 * 検査用のファイルを作る
 * @param name 相対パス
 * @param text 内容
 * @returns ファイル
 */
function file(name: string, text = ''): AuditFile {
  return { name, data: Buffer.from(text) };
}

/**
 * 指定した寸法のヘッダーだけを持つ PNG を作る
 * @param name 相対パス
 * @param width 幅
 * @param height 高さ
 * @returns ファイル
 */
function png(name: string, width: number, height: number): AuditFile {
  const data = Buffer.alloc(24);
  Buffer.from('89504e470d0a1a0a', 'hex').copy(data);
  data.writeUInt32BE(width, 16);
  data.writeUInt32BE(height, 20);
  return { name, data };
}

/** ビルドされたコードのファイル名 */
const MAIN = 'assets/main.js';
/** 入口とコードだけの、問題の無い成果物 */
const CLEAN = [file(ENTRY, '<script src="assets/main.js">'), file(MAIN, 'run()')];

/**
 * 合格でない項目の名前と判定を集める
 * @param files 成果物
 * @param sources ソース
 * @returns `判定 項目名` の一覧
 */
function problems(files: AuditFile[], sources: AuditFile[] = []): string[] {
  return auditDist(files, sources)
    .filter((result) => result.level !== 'pass')
    .map((result) => `${result.level} ${result.name}`);
}

let tempDir = '';
afterEach(() => {
  if (tempDir) fs.rmSync(tempDir, { recursive: true });
  tempDir = '';
});

describe('成果物スキャン（監査 A）', () => {
  it('フォルダ内の全ファイルを、/ 区切りの相対パスで読む', () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dist-audit-'));
    fs.mkdirSync(path.join(tempDir, 'a', 'b'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'a', 'b', 'x.txt'), 'X');
    fs.writeFileSync(path.join(tempDir, ENTRY), 'I');
    expect(readFiles(tempDir).map((f) => [f.name, f.data.toString()])).toEqual([
      ['a/b/x.txt', 'X'],
      [ENTRY, 'I'],
    ]);
  });

  it('PNG の寸法を読み、PNG でない・途中で切れた内容は null にする', () => {
    expect(readPngSize(png('a.png', 640, 32).data)).toEqual({ width: 640, height: 32 });
    expect(readPngSize(Buffer.from('not a png but long enough'))).toBeNull();
    expect(readPngSize(png('a.png', 1, 1).data.subarray(0, 20))).toBeNull();
  });

  it('ファイル名・引用符付きの ID のどちらの参照も無いファイルだけを未参照とする', () => {
    const files = [
      file(ENTRY, '<script src="./main.js">'),
      file('main.js', 'load("icons/a.png"); const ids = ["car"]; url = `cars/${id}.png`; note = "unused_car"'),
      file('icons/a.png'),
      file('cars/car.png'),
      file('cars/unused.png'),
      file('self.json', '"self"'),
    ];
    expect(findUnreferenced(files)).toEqual(['cars/unused.png', 'self.json']);
  });

  it('同じ ID の別の版が残っているフォルダは、フォルダごと未参照とする', () => {
    const files = [
      file(ENTRY, '<script src="main.js">'),
      file('main.js', 'fetch(`./maps/v4/${id}.tar.gz`); fetch("./maps/v4/index.json")'),
      file('maps/v4/index.json', '[{"id":"tokyo"}]'),
      file('maps/v3/index.json', '"maps/v3/tokyo.json"'),
      file('maps/v4/tokyo.tar.gz'),
      file('maps/v3/tokyo.json'),
    ];
    expect(findUnreferenced(files)).toEqual(['maps/v3/']);
  });

  it('上限（Math.min）を掛けずに描画解像度を決める行を示す', () => {
    const sources = [
      file('ok.ts', 'r.setPixelRatio(Math.min(window.devicePixelRatio, 2));'),
      file('ng.ts', 'a;\nr.setPixelRatio(window.devicePixelRatio);'),
    ];
    expect(findUncappedPixelRatio(sources)).toEqual(['ng.ts:2']);
  });

  it('問題の無い成果物は全項目が合格する', () => {
    expect(problems(CLEAN)).toEqual([]);
  });

  it.each<[string, AuditFile[], string[]]>([
    ['入口が無い', [], ['fail 不足している入口']],
    [
      '総量が 60MB を超える',
      [...CLEAN, { name: 'main.js', data: Buffer.alloc(61 * 1024 * 1024) }],
      ['warn 配布物の総量'],
    ],
    ['画像が 2048px ちょうど', [...CLEAN, png('run().png', 2048, 2048)], ['warn 未参照のファイル']],
    [
      '画像の高さが 2048px を超える',
      [...CLEAN, png('main.js.png', 1, 2049)],
      ['fail 2048px を超える画像', 'warn 未参照のファイル'],
    ],
    ['WebGPU を使う', [CLEAN[0], file(MAIN, 'navigator.gpu.requestAdapter()')], ['fail WebGPU の直接利用']],
  ])('%s', (_name, files, expected) => {
    expect(problems(files)).toEqual(expected);
  });

  it('PNG でない画像は、寸法を確かめられないと知らせる', () => {
    const files = [file(ENTRY, `${MAIN} photo.jpg`), CLEAN[1], file('photo.jpg', 'jpeg')];
    expect(problems(files)).toEqual(['warn 寸法を確かめられない画像（PNG 以外）']);
  });

  it('描画解像度の上限は、全画質で 2.0 以下・Low で 1.5 以下', () => {
    expect(Math.max(...Object.values(QUALITY_MAX_DPR))).toBeLessThanOrEqual(2);
    expect(QUALITY_MAX_DPR.low).toBeLessThanOrEqual(1.5);
  });
});
