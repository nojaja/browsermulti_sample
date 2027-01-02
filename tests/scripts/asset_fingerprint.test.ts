import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearAssetFingerprint, findStaleAssetInputs, writeAssetFingerprint } from '../../scripts/lib/asset_fingerprint.mjs';

let root = '';

/**
 * 一時プロジェクトへのファイル書き込み
 * @param rel - ルートからの相対パス
 * @param text - 内容
 */
function put(rel: string, text: string): void {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

const CAR_JSON = 'assets_src/vehicles/car/car.json';
const CAR_SHEET = 'assets_src/vehicles/car/car_4view.png';
const HELPER_SCRIPT = 'scripts/lib/x.mjs';
const ATLAS_META = 'public/assets/assets_atlas_meta.json';
const LIBRARY_CSV = 'assets/assets_manifest.csv';

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'asset-fingerprint-'));
  put('scripts/generate_assets.mjs', "import { x } from './lib/x.mjs';\nx();\n");
  put(HELPER_SCRIPT, 'export const x = () => 1;\n');
  put('scripts/unrelated.mjs', 'export {};\n');
  put(LIBRARY_CSV, 'asset_path\n');
  put(CAR_SHEET, 'png');
  put(CAR_JSON, JSON.stringify({ sprite: { slicer: 'cook' }, spec: { mass: 1 } }));
  put(ATLAS_META, '{}');
  writeAssetFingerprint(root);
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

describe('生成アセット (public/assets) が現在のソースから作られたかの照合', () => {
  it('生成直後は食い違いなし', () => {
    expect(findStaleAssetInputs(root)).toEqual([]);
  });

  it.each([
    ['4面図の変更', CAR_SHEET, 'png2'],
    ['ソースの追加', 'assets_src/characters/new/new_4view.png', 'png'],
    ['JSON の sprite 欄の変更', CAR_JSON, JSON.stringify({ sprite: { slicer: 'legacy' }, spec: { mass: 1 } })],
    ['生成スクリプトが import するファイルの変更', HELPER_SCRIPT, 'export const x = () => 2;\n'],
    ['ライブラリ台帳の変更', LIBRARY_CSV, 'asset_path\na\n'],
  ])('%s を検出する', (_name, rel, text) => {
    put(rel, text);
    expect(findStaleAssetInputs(root)).toEqual([rel]);
  });

  it('ソースの削除を検出する', () => {
    fs.rmSync(path.join(root, CAR_JSON));
    expect(findStaleAssetInputs(root)).toEqual([CAR_JSON]);
  });

  it.each([
    ['生成に使わない spec 欄', CAR_JSON, JSON.stringify({ sprite: { slicer: 'cook' }, spec: { mass: 2 } })],
    ['改行コードだけの違い', HELPER_SCRIPT, 'export const x = () => 1;\r\n'],
    ['生成と無関係なスクリプト', 'scripts/unrelated.mjs', 'export const y = 1;\n'],
  ])('%s は食い違いとみなさない', (_name, rel, text) => {
    put(rel, text);
    expect(findStaleAssetInputs(root)).toEqual([]);
  });

  it('記録または生成物が無ければ null (未生成) を返す', () => {
    fs.rmSync(path.join(root, 'public'), { recursive: true });
    expect(findStaleAssetInputs(root)).toBeNull();
    put(ATLAS_META, '{}');
    clearAssetFingerprint(root);
    expect(findStaleAssetInputs(root)).toBeNull();
  });
});
