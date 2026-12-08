import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PNG } from 'pngjs';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BUILDING_MODULE_IDS,
  ensureDefaultBuildingSources,
  ensureGrassClumpSource,
  generateAllBuildingAtlas,
  generateGrassShellTexture,
  isWindowPixel,
  WINDOW_GLOW_MODULES,
} from '../scripts/building_atlas.mjs';
import { generateAllTerrainTextures } from '../scripts/terrain_textures.mjs';

const tempDirs: string[] = [];

/**
 * テスト用一時ディレクトリを作成する
 * @returns 一時ディレクトリパス
 */
function createTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bldg-atlas-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('建物モジュール 4面図 → テクスチャアトラスパイプライン', () => {
  it('デフォルトの建物モジュール4面図 PNG 群と草パッチ4面図を生成できる', () => {
    const tmp = createTempDir();
    const bldgSrc = path.join(tmp, 'buildings');
    const propSrc = path.join(tmp, 'props');

    ensureDefaultBuildingSources(bldgSrc);
    ensureGrassClumpSource(propSrc);

    for (const id of BUILDING_MODULE_IDS) {
      const pngPath = path.join(bldgSrc, id, `${id}_4view.png`);
      expect(fs.existsSync(pngPath)).toBe(true);
      const png = PNG.sync.read(fs.readFileSync(pngPath));
      expect(png.width).toBe(128);
      expect(png.height).toBe(32);
    }

    expect(fs.existsSync(path.join(propSrc, 'grass_clump', 'grass_clump_4view.png'))).toBe(true);
    expect(fs.existsSync(path.join(propSrc, 'grass_clump', 'grass_clump.json'))).toBe(true);
  });

  it('4面図 PNG を読み込み、1枚の building_atlas.png と UV メタデータ JSON を出力する', () => {
    const tmp = createTempDir();
    const bldgSrc = path.join(tmp, 'assets_src', 'buildings');
    const outAssets = path.join(tmp, 'public', 'assets');

    ensureDefaultBuildingSources(bldgSrc);
    const rows = generateAllBuildingAtlas(bldgSrc, outAssets);

    const atlasPath = path.join(outAssets, 'buildings', 'building_atlas.png');
    const metaPath = path.join(outAssets, 'buildings', 'building_atlas_meta.json');
    expect(fs.existsSync(atlasPath)).toBe(true);
    expect(fs.existsSync(metaPath)).toBe(true);
    expect(rows).toHaveLength(1);
    expect(rows[0].asset_path).toBe('assets/buildings/building_atlas.png');

    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
    expect(meta.atlasWidth).toBe(128);
    expect(meta.atlasHeight).toBeGreaterThanOrEqual(BUILDING_MODULE_IDS.length * 32);
    for (const id of BUILDING_MODULE_IDS) {
      const mod = meta.modules[id];
      expect(mod).toBeDefined();
      expect(mod.front.u1).toBeGreaterThan(mod.front.u0);
      expect(mod.front.v1).toBeGreaterThan(mod.front.v0);
      expect(mod.right.u0).toBeCloseTo(mod.front.u1, 4);
      expect(mod.back.u0).toBeCloseTo(mod.right.u1, 4);
      expect(mod.left.u0).toBeCloseTo(mod.back.u1, 4);
    }
  });

  it('駅前広場タイルテクスチャ (plaza_pavement.png) と草シェル断面テクスチャ (grass_shells.png) を生成する', () => {
    const tmp = createTempDir();
    const outAssets = path.join(tmp, 'public', 'assets');
    const terrainRows = generateAllTerrainTextures(outAssets);
    expect(terrainRows.some((r) => r.asset_path === 'assets/terrain/plaza_pavement.png')).toBe(true);
    expect(fs.existsSync(path.join(outAssets, 'terrain', 'plaza_pavement.png'))).toBe(true);

    const shellRows = generateGrassShellTexture(outAssets, 16);
    expect(shellRows).toHaveLength(1);
    const shellPath = path.join(outAssets, 'terrain', 'grass_shells.png');
    expect(fs.existsSync(shellPath)).toBe(true);
    const png = PNG.sync.read(fs.readFileSync(shellPath));
    expect(png.width).toBe(16 * 32);
    expect(png.height).toBe(32);
  });

  it('日本都市向けの商業全面ガラス・オフィス庇モジュールが窓マスク対象として生成され、濃紺窓を含む', () => {
    expect(BUILDING_MODULE_IDS).toContain('mid_commercial_glass');
    expect(BUILDING_MODULE_IDS).toContain('mid_office_ribbon');
    expect(WINDOW_GLOW_MODULES.has('mid_commercial_glass')).toBe(true);
    expect(WINDOW_GLOW_MODULES.has('mid_office_ribbon')).toBe(true);

    const tmp = createTempDir();
    const bldgSrc = path.join(tmp, 'buildings');
    ensureDefaultBuildingSources(bldgSrc);

    for (const id of ['mid_office', 'mid_office_ribbon', 'mid_commercial_glass', 'mid_apartment']) {
      const png = PNG.sync.read(fs.readFileSync(path.join(bldgSrc, id, `${id}_4view.png`)));
      const stats = measureWindowPixels(png);
      expect(stats.count).toBeGreaterThanOrEqual(100);
      if (id === 'mid_office' || id === 'mid_office_ribbon' || id === 'mid_apartment') {
        expect(stats.avgRed).toBeLessThanOrEqual(85);
      }
    }
  });
});

/**
 * 4面図 PNG 内の窓ピクセル数と赤チャンネル平均値を計測する
 * @param png PNG 画像
 * @returns 窓ピクセル数と赤チャンネル平均値
 */
function measureWindowPixels(png: PNG): { count: number; avgRed: number } {
  let count = 0;
  let sumRed = 0;
  for (let i = 0; i < png.data.length; i += 4) {
    const r = png.data[i];
    const g = png.data[i + 1];
    const b = png.data[i + 2];
    const a = png.data[i + 3];
    if (isWindowPixel(r, g, b, a)) {
      count++;
      sumRed += r;
    }
  }
  return { count, avgRed: count > 0 ? sumRed / count : 255 };
}
