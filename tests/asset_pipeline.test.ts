import fs from 'node:fs';
import path from 'node:path';
// @ts-expect-error pngjs has no bundled TypeScript declarations
import { PNG } from 'pngjs';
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

  it('全車種 (VEHICLES) のスライスシート・4面図・UIアイコン・黒焦げ版が揃っていること', () => {
    for (const category of Object.keys(VEHICLES)) {
      expect(fs.existsSync(path.join(ROOT, 'assets_src', '4views', 'vehicles', `${category}_4view.png`))).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'vehicles', `${category}_slices.png`))).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'vehicles', `${category}_burned_slices.png`)), `Missing burned asset for ${category}`).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'ui', `icon_${category}.png`))).toBe(true);
    }
  });

  it('全車種の黒焦げ版 (_burned_slices.png) は黒焦げ色かつ上部が大きく潰れた形状になっていること', () => {
    const meta = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public', 'assets', 'assets_atlas_meta.json'), 'utf-8')
    );
    for (const category of Object.keys(VEHICLES)) {
      const info = meta.assets[`vehicles/${category}`];
      expect(info).toBeDefined();
      const { sliceW, sliceH, sliceCount } = info;
      const normalPng = PNG.sync.read(
        fs.readFileSync(path.join(ROOT, 'public', 'assets', 'vehicles', `${category}_slices.png`))
      );
      const burnedPng = PNG.sync.read(
        fs.readFileSync(path.join(ROOT, 'public', 'assets', 'vehicles', `${category}_burned_slices.png`))
      );
      expect(burnedPng.width).toBe(normalPng.width);
      expect(burnedPng.height).toBe(normalPng.height);

      const topStartZ = Math.ceil(sliceCount * 0.72);
      let normalTopOpaque = 0;
      let burnedTopOpaque = 0;
      let normalLumSum = 0;
      let normalCount = 0;
      let burnedLumSum = 0;
      let burnedCount = 0;

      for (let z = 0; z < sliceCount; z++) {
        const ox = z * sliceW;
        for (let y = 0; y < sliceH; y++) {
          for (let x = 0; x < sliceW; x++) {
            const idx = (y * normalPng.width + (ox + x)) * 4;
            const na = normalPng.data[idx + 3];
            const ba = burnedPng.data[idx + 3];
            if (na >= 128) {
              if (z >= topStartZ) normalTopOpaque++;
              normalLumSum += normalPng.data[idx] + normalPng.data[idx + 1] + normalPng.data[idx + 2];
              normalCount++;
            }
            if (ba >= 128) {
              if (z >= topStartZ) burnedTopOpaque++;
              burnedLumSum += burnedPng.data[idx] + burnedPng.data[idx + 1] + burnedPng.data[idx + 2];
              burnedCount++;
            }
          }
        }
      }

      expect(normalTopOpaque).toBeGreaterThan(0);
      expect(burnedTopOpaque, `${category} upper slices should be crushed`).toBeLessThanOrEqual(normalTopOpaque * 0.15);
      expect(burnedCount).toBeGreaterThan(0);
      expect(burnedLumSum / burnedCount, `${category} should be charred`).toBeLessThan((normalLumSum / normalCount) * 0.45);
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

  it('道路・交差点・地形テクスチャが public/assets/terrain/ 配下に生成され、交差点標示の仕様を満たすこと', () => {
    const requiredTerrainTextures = [
      'ground_base.png',
      'road_asphalt.png',
      'building_window_noon.png',
      'building_window_night.png',
      'road_crosswalk.png',
      'road_stop_line.png',
      'road_lane_center_dashed.png',
      'road_lane_edge.png',
      'road_corner_curb.png',
    ];

    for (const fileName of requiredTerrainTextures) {
      const filePath = path.join(ROOT, 'public', 'assets', 'terrain', fileName);
      expect(fs.existsSync(filePath), `Missing terrain texture: ${filePath}`).toBe(true);
      const buf = fs.readFileSync(filePath);
      const png = readPngHeader(buf);
      expect(png.width).toBe(64);
      expect(png.height).toBe(64);
    }

    // 横断歩道テクスチャは透過背景を持ち、外枠線がなく、平行な白いストライプが複数並んでいること
    type PngData = { width: number; height: number; data: Uint8Array };
    const cwPng = PNG.sync.read(
      fs.readFileSync(path.join(ROOT, 'public', 'assets', 'terrain', 'road_crosswalk.png'))
    ) as PngData;
    const getAlpha = (png: PngData, x: number, y: number) => png.data[(y * png.width + x) * 4 + 3];
    const getLum = (png: PngData, x: number, y: number) => {
      const idx = (y * png.width + x) * 4;
      return (png.data[idx] + png.data[idx + 1] + png.data[idx + 2]) / 3;
    };
    // 四隅および上端(y=0)・下端(y=63)の多くは透過または外枠線なし（端のピクセルが全て白ではない）
    expect(getAlpha(cwPng, 0, 0)).toBe(0);
    expect(getAlpha(cwPng, 63, 63)).toBe(0);
    // 中央行 (y=32) を横方向に走査すると白と透過が交互に現れる（ストライプ数 >= 4）
    let stripeTransitions = 0;
    let prevWhite = false;
    for (let x = 0; x < 64; x++) {
      const isWhite = getAlpha(cwPng, x, 32) > 200 && getLum(cwPng, x, 32) > 200;
      if (isWhite && !prevWhite) stripeTransitions++;
      prevWhite = isWhite;
    }
    expect(stripeTransitions).toBeGreaterThanOrEqual(4);

    // 停止線テクスチャは透過背景を持ち、片側の端に太い白実線があること
    const stopPng = PNG.sync.read(
      fs.readFileSync(path.join(ROOT, 'public', 'assets', 'terrain', 'road_stop_line.png'))
    ) as PngData;
    expect(getAlpha(stopPng, 32, 32)).toBe(0); // 中央は透過
    let edgeWhiteCount = 0;
    for (let x = 0; x < 64; x++) {
      // 上端寄り (y=6) に連続した白線がある
      if (getAlpha(stopPng, x, 6) > 200 && getLum(stopPng, x, 6) > 200) {
        edgeWhiteCount++;
      }
    }
    expect(edgeWhiteCount).toBeGreaterThanOrEqual(56);
  });
});
