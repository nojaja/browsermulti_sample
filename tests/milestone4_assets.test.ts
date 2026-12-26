import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseAssetsManifest, validateManifest } from '../src/game-app/app/AssetManifest';
import { type FourViewMasks, viewsToSlices } from '../src/game-app/engine/sprite/SpriteSlicer';

describe('Milestone 4: ライセンス台帳 & Sprite Stacking スライス生成', () => {
  it('assets/assets_manifest.csv が仕様通りの列構造を持ちバリデーションを通過する', () => {
    const csvPath = resolve(process.cwd(), 'assets/assets_manifest.csv');
    const raw = readFileSync(csvPath, 'utf-8');
    const entries = parseAssetsManifest(raw);
    const report = validateManifest(entries);

    expect(report.ok).toBe(true);
    expect(entries.length).toBeGreaterThanOrEqual(5);
    expect(report.attributions.some((a) => a.sourceName === 'Three.js')).toBe(true);
  });

  it('PLATEAU を使ったデータは、出典名に自治体と年度を入れ、加工して作成したことを出典・URL とともに記す', () => {
    const raw = readFileSync(resolve(process.cwd(), 'assets/assets_manifest.csv'), 'utf-8');
    const plateau = parseAssetsManifest(raw).filter((e) => /plateau/i.test(Object.values(e).join()));
    expect(plateau.length).toBeGreaterThan(0);
    for (const { sourceName, author, sourceUrl, notes, attributionRequired } of plateau) {
      expect(sourceName).toMatch(/^PLATEAU 3D都市モデル（.+[都道府県市区町村]、\d{4}年度）$/);
      expect(notes).toContain(`「${sourceName}」（${author}）（${sourceUrl}）を加工して作成`);
      expect(attributionRequired).toBe(true);
    }
  });

  it('重複した asset_path がある場合はバリデーションが失敗する', () => {
    const dupCsv = [
      'asset_path,category,source_name,source_url,author,license_type,attribution_required,modification_allowed,notes',
      'a/b.png,vehicle,Test,-,Me,MIT,false,true,1',
      'a/b.png,vehicle,Test2,-,Me,MIT,false,true,2',
    ].join('\n');
    const entries = parseAssetsManifest(dupCsv);
    const report = validateManifest(entries);
    expect(report.ok).toBe(false);
    expect(report.errors.length).toBeGreaterThan(0);
  });

  it('viewsToSlices: 4面図マスクの交差判定から Z層ごとの水平スライスを生成できる', () => {
    // 2x2x2 の単純な立方体マスク
    const masks: FourViewMasks = {
      width: 2,
      depth: 2,
      height: 2,
      top: [
        [true, true],
        [true, true],
      ],
      front: [
        [true, true],
        [true, true],
      ],
      side: [
        [true, true],
        [true, true],
      ],
    };
    const slices = viewsToSlices(masks);
    expect(slices).toHaveLength(2); // height = 2 層
    expect(slices[0][0][0]).toBe(true);
    expect(slices[1][1][1]).toBe(true);

    // 上層 z=1 の中央を削った場合
    masks.front[1][0] = false;
    const carved = viewsToSlices(masks);
    expect(carved[0][0][0]).toBe(true);
    expect(carved[1][0][0]).toBe(false);
  });
});
