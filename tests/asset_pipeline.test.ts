import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../src/game/constants';

const ROOT = process.cwd();

function readPngHeader(buf: Buffer): { width: number; height: number } {
  const sig = buf.subarray(0, 8).toString('hex');
  if (sig !== '89504e470d0a1a0a') {
    throw new Error('Invalid PNG signature');
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe('Sprite Stacking Asset Pipeline', () => {
  it('assets_manifest.csv が生成され、全ファイルが public/ 配下に実在すること', () => {
    const csvPath = path.join(ROOT, 'assets_manifest.csv');
    expect(fs.existsSync(csvPath)).toBe(true);

    const lines = fs
      .readFileSync(csvPath, 'utf-8')
      .trim()
      .split(/\r?\n/);
    expect(lines.length).toBeGreaterThan(20);
    expect(lines[0]).toContain('asset_path,category,source_name');

    for (let i = 1; i < lines.length; i++) {
      const [assetPath] = lines[i].split(',');
      const fullPath = path.join(ROOT, 'public', assetPath);
      expect(fs.existsSync(fullPath), `Missing asset: ${fullPath}`).toBe(true);
    }
  });

  it('assets_atlas_meta.json の全スライスシート寸法が PNG 実寸と一致すること', () => {
    const metaPath = path.join(ROOT, 'public', 'assets', 'assets_atlas_meta.json');
    expect(fs.existsSync(metaPath)).toBe(true);

    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
    expect(meta.palette).toBe('city64');
    expect(meta.squashWorld).toBe(1.0);
    expect(meta.squashUiBake).toBe(0.75);

    const entries = Object.entries(meta.assets) as Array<
      [string, { path: string; sliceW: number; sliceH: number; sliceCount: number }]
    >;
    expect(entries.length).toBeGreaterThanOrEqual(25);

    for (const [key, info] of entries) {
      const pngBuf = fs.readFileSync(path.join(ROOT, 'public', info.path));
      const png = readPngHeader(pngBuf);
      expect(png.width, `${key} width`).toBe(info.sliceW * info.sliceCount);
      expect(png.height, `${key} height`).toBe(info.sliceH);
      expect(pngBuf.length, `${key} byte length`).toBeGreaterThan(64);
    }
  });

  it('全車種 (VEHICLES) のスライスシート・4面図・UIアイコンが揃っていること', () => {
    for (const category of Object.keys(VEHICLES)) {
      expect(fs.existsSync(path.join(ROOT, 'assets_src', '4views', 'vehicles', `${category}_4view.png`))).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'vehicles', `${category}_slices.png`))).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'ui', `icon_${category}.png`))).toBe(true);
    }
  });

  it('全キャラクターの通常状態と倒れ状態 (_downed) のスライスシート・4面図が揃っていること', () => {
    const meta = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public', 'assets', 'assets_atlas_meta.json'), 'utf-8')
    );
    const charIds = [
      'player_sky',
      'player_rose',
      'player_green',
      'player_yellow',
      'player_purple',
      'player_orange',
      'ped_suit',
      'ped_casual',
      'police_officer',
    ];
    for (const id of charIds) {
      expect(fs.existsSync(path.join(ROOT, 'assets_src', '4views', 'characters', `${id}_4view.png`))).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'characters', `${id}_slices.png`))).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'assets_src', '4views', 'characters', `${id}_downed_4view.png`))).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'characters', `${id}_downed_slices.png`))).toBe(true);
      expect(meta.assets[`characters/${id}`]).toBeDefined();
      expect(meta.assets[`characters/${id}_downed`]).toBeDefined();
    }
  });
});
