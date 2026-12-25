import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../src/game-app/game/constants';

const ROOT = process.cwd();
const ATLAS_META_FILENAME = 'assets_atlas_meta.json';

/**
 * 単一 PNG 画像の指定スライス統計加算
 *
 * 指定スライス内の不透明ピクセル数と輝度合計を集計する。
 * 通常版と黒焦げ版で共通の走査処理を使い、認知的複雑度と重複を抑えるために定義。
 * @param png - 走査対象の PNG データ
 * @param sliceW - 1スライスあたりの幅 (px)
 * @param sliceH - 1スライスあたりの高さ (px)
 * @param z - 対象スライス番号
 * @returns 不透明ピクセル数と輝度合計
 */
function measureSingleImageSlice(
  png: PNG,
  sliceW: number,
  sliceH: number,
  z: number,
): { opaqueCount: number; lumSum: number } {
  const ox = z * sliceW;
  let opaqueCount = 0;
  let lumSum = 0;
  for (let y = 0; y < sliceH; y++) {
    for (let x = 0; x < sliceW; x++) {
      const idx = (y * png.width + (ox + x)) * 4;
      if (png.data[idx + 3] >= 128) {
        opaqueCount++;
        lumSum += png.data[idx] + png.data[idx + 1] + png.data[idx + 2];
      }
    }
  }
  return { opaqueCount, lumSum };
}

/**
 * 通常版と黒焦げ版車両スプライトのピクセル統計計測
 *
 * 1車両分の通常スライスシートと黒焦げスライスシートを走査し、
 * 上部スライスの不透明ピクセル数と全ピクセルの輝度合計を算出する。
 * テストケース内のネストループによる認知的複雑度を低減するために分離。
 * @param normalPng - 通常版車両の PNG データ
 * @param burnedPng - 黒焦げ版車両の PNG データ
 * @param sliceW - 1スライスあたりの幅 (px)
 * @param sliceH - 1スライスあたりの高さ (px)
 * @param sliceCount - スライス総数
 * @returns 上部不透明ピクセル数および輝度・ピクセル数の集計結果
 */
function measureVehicleCharredStats(
  normalPng: PNG,
  burnedPng: PNG,
  sliceW: number,
  sliceH: number,
  sliceCount: number,
): {
  normalTopOpaque: number;
  burnedTopOpaque: number;
  normalLumSum: number;
  normalCount: number;
  burnedLumSum: number;
  burnedCount: number;
} {
  const topStartZ = Math.ceil(sliceCount * 0.72);
  let normalTopOpaque = 0;
  let burnedTopOpaque = 0;
  let normalLumSum = 0;
  let normalCount = 0;
  let burnedLumSum = 0;
  let burnedCount = 0;

  for (let z = 0; z < sliceCount; z++) {
    const nSlice = measureSingleImageSlice(normalPng, sliceW, sliceH, z);
    const bSlice = measureSingleImageSlice(burnedPng, sliceW, sliceH, z);
    normalCount += nSlice.opaqueCount;
    normalLumSum += nSlice.lumSum;
    burnedCount += bSlice.opaqueCount;
    burnedLumSum += bSlice.lumSum;
    if (z >= topStartZ) {
      normalTopOpaque += nSlice.opaqueCount;
      burnedTopOpaque += bSlice.opaqueCount;
    }
  }
  return { normalTopOpaque, burnedTopOpaque, normalLumSum, normalCount, burnedLumSum, burnedCount };
}

/**
 * PNG ヘッダ読み取り
 *
 * バッファ先頭の PNG シグネチャを検証し、画像幅と高さを抽出して返す。
 * アセットファイルの解像度仕様をテストで一括検証するために定義。
 * @param buf - PNG ファイルの先頭バイト列を含む Buffer
 * @returns 画像の幅と高さ (px)
 */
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

    const lines = fs.readFileSync(csvPath, 'utf-8').trim().split(/\r?\n/);
    expect(lines.length).toBeGreaterThan(20);
    expect(lines[0]).toContain('asset_path,category,source_name');

    for (let i = 1; i < lines.length; i++) {
      const [assetPath] = lines[i].split(',');
      const fullPath = path.join(ROOT, 'public', assetPath);
      expect(fs.existsSync(fullPath), `Missing asset: ${fullPath}`).toBe(true);
    }
  });

  it('assets_atlas_meta.json の全スライスシート寸法が PNG 実寸と一致すること', () => {
    const metaPath = path.join(ROOT, 'public', 'assets', ATLAS_META_FILENAME);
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
      expect(fs.existsSync(path.join(ROOT, 'assets_src', 'vehicles', category, `${category}_4view.png`))).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'vehicles', `${category}_slices.png`))).toBe(true);
      expect(
        fs.existsSync(path.join(ROOT, 'public', 'assets', 'vehicles', `${category}_burned_slices.png`)),
        `Missing burned asset for ${category}`,
      ).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'ui', `icon_${category}.png`))).toBe(true);
    }
  });

  it('全車種の黒焦げ版 (_burned_slices.png) は黒焦げ色かつ上部が大きく潰れた形状になっていること', () => {
    const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'assets', ATLAS_META_FILENAME), 'utf-8'));
    for (const category of Object.keys(VEHICLES)) {
      const info = meta.assets[`vehicles/${category}`];
      expect(info).toBeDefined();
      const { sliceW, sliceH, sliceCount } = info;
      const normalPng = PNG.sync.read(
        fs.readFileSync(path.join(ROOT, 'public', 'assets', 'vehicles', `${category}_slices.png`)),
      );
      const burnedPng = PNG.sync.read(
        fs.readFileSync(path.join(ROOT, 'public', 'assets', 'vehicles', `${category}_burned_slices.png`)),
      );
      expect(burnedPng.width).toBe(normalPng.width);
      expect(burnedPng.height).toBe(normalPng.height);

      const stats = measureVehicleCharredStats(normalPng, burnedPng, sliceW, sliceH, sliceCount);

      expect(stats.normalTopOpaque).toBeGreaterThan(0);
      expect(stats.burnedTopOpaque, `${category} upper slices should be crushed`).toBeLessThanOrEqual(
        stats.normalTopOpaque * 0.15,
      );
      expect(stats.burnedCount).toBeGreaterThan(0);
      expect(stats.burnedLumSum / stats.burnedCount, `${category} should be charred`).toBeLessThan(
        (stats.normalLumSum / stats.normalCount) * 0.45,
      );
    }
  });

  it('全キャラクターの通常状態と倒れ状態 (_downed) のスライスシート・4面図が揃っていること', () => {
    const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'assets', ATLAS_META_FILENAME), 'utf-8'));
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
      expect(fs.existsSync(path.join(ROOT, 'assets_src', 'characters', id, `${id}_4view.png`))).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'characters', `${id}_slices.png`))).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'assets_src', 'characters', `${id}_downed`, `${id}_downed_4view.png`))).toBe(
        true,
      );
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
      fs.readFileSync(path.join(ROOT, 'public', 'assets', 'terrain', 'road_crosswalk.png')),
    ) as PngData;
    /**
     * PNG ピクセルのアルファ値取得
     *
     * 指定座標のアルファチャンネル値 (0〜255) を返す。
     * 横断歩道テクスチャの透過背景チェックを簡潔に記述するために定義。
     * @param png - 対象の PNG 画像データ
     * @param x - ピクセル X 座標
     * @param y - ピクセル Y 座標
     * @returns アルファ値 (0〜255)
     */
    const getAlpha = (png: PngData, x: number, y: number) => png.data[(y * png.width + x) * 4 + 3];
    /**
     * PNG ピクセルの平均輝度取得
     *
     * 指定座標の RGB 平均輝度 (0〜255) を算出して返す。
     * 横断歩道テクスチャの白ストライプ検出を簡潔に記述するために定義。
     * @param png - 対象の PNG 画像データ
     * @param x - ピクセル X 座標
     * @param y - ピクセル Y 座標
     * @returns RGB 平均輝度 (0〜255)
     */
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
      fs.readFileSync(path.join(ROOT, 'public', 'assets', 'terrain', 'road_stop_line.png')),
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

  it('VFXテクスチャアトラス (public/assets/vfx/combat_vfx_atlas.png) が256x128で生成され、8フレーム炎柱と煙を含むこと', () => {
    const atlasPath = path.join(ROOT, 'public', 'assets', 'vfx', 'combat_vfx_atlas.png');
    expect(fs.existsSync(atlasPath), 'Missing combat_vfx_atlas.png').toBe(true);

    const png = PNG.sync.read(fs.readFileSync(atlasPath));
    expect(png.width).toBe(256);
    expect(png.height).toBe(128);

    const frameSums: number[] = [];
    let warmPixelCount = 0;
    for (let f = 0; f < 8; f++) {
      const stats = measureFirePlumeFrame(png, f);
      expect(stats.weightedSum).toBeGreaterThan(0);
      frameSums.push(stats.weightedSum);
      warmPixelCount += stats.warmCount;
    }
    expect(new Set(frameSums).size).toBeGreaterThanOrEqual(4);
    expect(warmPixelCount).toBeGreaterThan(100);
  });

  it('人物歩行サイクル4フレーム(walk_0..3)がすべて異なり、ロケットランチャーとダウン素体が十分なディテール色数を持つこと', () => {
    const walkBuffers = [0, 1, 2, 3].map((idx) =>
      fs.readFileSync(path.join(ROOT, 'public', 'assets', 'characters', `walk_${idx}_slices.png`)),
    );
    const uniqueWalks = new Set(walkBuffers.map((b) => b.toString('base64')));
    expect(uniqueWalks.size).toBe(4);

    // 素手歩行の腕振り差分 (weapon_fist_w1..3) が生成され、すべて異なること
    const fistWalkBuffers = [1, 2, 3].map((idx) =>
      fs.readFileSync(path.join(ROOT, 'public', 'assets', 'characters', `weapon_fist_w${idx}_slices.png`)),
    );
    expect(new Set(fistWalkBuffers.map((b) => b.toString('base64'))).size).toBe(3);

    // weapon_rocket は砲身・排気フレア・両手等の複数色 (>= 3色) を持つこと
    const rocketPng = PNG.sync.read(
      fs.readFileSync(path.join(ROOT, 'public', 'assets', 'characters', 'weapon_rocket_slices.png')),
    );
    const rocketColors = new Set<string>();
    for (let i = 0; i < rocketPng.data.length; i += 4) {
      if (rocketPng.data[i + 3] >= 128) {
        rocketColors.add(`${rocketPng.data[i]},${rocketPng.data[i + 1]},${rocketPng.data[i + 2]}`);
      }
    }
    expect(rocketColors.size).toBeGreaterThanOrEqual(3);

    // player_green は陰影・肩・顔等のディテールで 4色以上・自然な身長(20層)を持つこと
    const playerPng = PNG.sync.read(
      fs.readFileSync(path.join(ROOT, 'public', 'assets', 'characters', 'player_green_slices.png')),
    );
    expect(playerPng.width / playerPng.height).toBe(20);
    const playerColors = new Set<string>();
    for (let i = 0; i < playerPng.data.length; i += 4) {
      if (playerPng.data[i + 3] >= 128) {
        playerColors.add(`${playerPng.data[i]},${playerPng.data[i + 1]},${playerPng.data[i + 2]}`);
      }
    }
    expect(playerColors.size).toBeGreaterThanOrEqual(4);
  });

  it('爆発火球(fireball 6フレーム)が十分なボリュームと白熱コア・オレンジ外縁色を持つこと', () => {
    const png = PNG.sync.read(fs.readFileSync(path.join(ROOT, 'public', 'assets', 'vfx', 'combat_vfx_atlas.png')));
    const { totalOpaque, brightCorePixels } = measureFireballAtlasStats(png);
    expect(totalOpaque).toBeGreaterThanOrEqual(1400);
    expect(brightCorePixels).toBeGreaterThanOrEqual(120);
  });
});

/**
 * VFX アトラス内の単一 fireball フレーム (32x32) の不透明ピクセル数と白熱コアピクセル数を集計する。
 * @param png VFX アトラス PNG データ
 * @param frameIdx フレーム番号 (0..5)
 * @returns 不透明ピクセル数と白熱コアピクセル数
 */
function measureSingleFireballFrame(png: PNG, frameIdx: number): { opaque: number; brightCore: number } {
  let opaque = 0;
  let brightCore = 0;
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const idx = ((32 + y) * png.width + (frameIdx * 32 + x)) * 4;
      if (png.data[idx + 3] <= 64) continue;
      opaque++;
      if (png.data[idx] >= 250 && png.data[idx + 1] >= 240 && png.data[idx + 2] >= 180) {
        brightCore++;
      }
    }
  }
  return { opaque, brightCore };
}

/**
 * VFX アトラス内の fireball 6フレームの不透明ピクセル数と白熱コアピクセル数を集計する。
 * @param png VFX アトラス PNG データ
 * @returns 不透明ピクセル数と白熱コアピクセル数
 */
function measureFireballAtlasStats(png: PNG): { totalOpaque: number; brightCorePixels: number } {
  let totalOpaque = 0;
  let brightCorePixels = 0;
  for (let f = 0; f < 6; f++) {
    const res = measureSingleFireballFrame(png, f);
    totalOpaque += res.opaque;
    brightCorePixels += res.brightCore;
  }
  return { totalOpaque, brightCorePixels };
}

/**
 * VFX アトラス内の指定 fire_plume フレーム (32x32) の不透明分布と暖色ピクセル数を計測する。
 * @param png VFX アトラス PNG データ
 * @param frameIdx フレーム番号 (0..7)
 * @returns 座標重み付き合計と暖色ピクセル数
 */
function measureFirePlumeFrame(png: PNG, frameIdx: number): { weightedSum: number; warmCount: number } {
  let weightedSum = 0;
  let warmCount = 0;
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const idx = (y * png.width + (frameIdx * 32 + x)) * 4;
      if (png.data[idx + 3] <= 64) continue;
      weightedSum += (x + 1) * (y + 1);
      if (png.data[idx] >= 200 && png.data[idx] >= png.data[idx + 2]) {
        warmCount++;
      }
    }
  }
  return { weightedSum, warmCount };
}
