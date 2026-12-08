import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

export const BUILDING_MODULE_IDS = [
  'base_concrete',
  'base_stone',
  'ground_shop',
  'ground_lobby',
  'ground_house',
  'lower_sign',
  'mid_office',
  'mid_office_ribbon',
  'mid_commercial_glass',
  'mid_apartment',
  'mid_house',
  'mid_warehouse',
  'crown_parapet',
  'roof_tiles',
  'retaining_wall',
];

const FACE_NAMES = ['front', 'right', 'back', 'left'];

/** 窓が光るモジュール（壁の窓。基壇・屋根・擁壁・パラペットは光らせない。visual_update_daytime_tokyo_spec §10.2） */
export const WINDOW_GLOW_MODULES = new Set([
  'ground_shop',
  'ground_lobby',
  'ground_house',
  'lower_sign',
  'mid_office',
  'mid_office_ribbon',
  'mid_commercial_glass',
  'mid_apartment',
  'mid_house',
  'mid_warehouse',
]);

/**
 * アトラスの画素が窓（ガラス）か（domain/vfx/nightLights.ts の isWindowPixel と同じ判定）
 * @param {number} r 赤
 * @param {number} g 緑
 * @param {number} b 青
 * @param {number} a 不透明度
 * @returns {boolean} 窓なら true
 */
export function isWindowPixel(r, g, b, a = 255) {
  return a > 0 && b - r >= 35 && b >= g && b >= 120;
}
const FACE_SIZE = 32;

function createPng(w, h) {
  const png = new PNG({ width: w, height: h });
  png.data.fill(0);
  return png;
}

function setPixel(png, x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= png.width || y >= png.height) return;
  const idx = (y * png.width + x) * 4;
  png.data[idx] = r;
  png.data[idx + 1] = g;
  png.data[idx + 2] = b;
  png.data[idx + 3] = a;
}

function fillRect(png, x0, y0, w, h, r, g, b, a = 255) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      setPixel(png, x, y, r, g, b, a);
    }
  }
}

function hash2d(x, y, seed = 101) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function drawFourFaces(drawFaceFn) {
  const png = createPng(FACE_SIZE * 4, FACE_SIZE);
  for (let i = 0; i < 4; i++) {
    drawFaceFn(png, i * FACE_SIZE, FACE_NAMES[i]);
  }
  return png;
}

function drawBaseConcrete(png, ox) {
  fillRect(png, ox, 0, 32, 32, 130, 136, 144);
  for (let y = 0; y < 32; y += 8) {
    fillRect(png, ox, y, 32, 1, 98, 104, 112);
    for (let x = (y / 8) % 2 === 0 ? 0 : 8; x < 32; x += 16) {
      fillRect(png, ox + x, y, 1, 8, 98, 104, 112);
    }
  }
  fillRect(png, ox, 0, 32, 2, 165, 172, 180);
}

function drawBaseStone(png, ox) {
  fillRect(png, ox, 0, 32, 32, 118, 114, 108);
  for (let y = 0; y < 32; y += 6) {
    fillRect(png, ox, y, 32, 1, 82, 78, 74);
    const offset = (y / 6) % 2 === 0 ? 0 : 5;
    for (let x = offset; x < 32; x += 10) {
      fillRect(png, ox + x, y, 1, 6, 82, 78, 74);
    }
  }
}

function drawGroundShop(png, ox, face) {
  fillRect(png, ox, 0, 32, 32, 210, 214, 220);
  fillRect(png, ox, 0, 32, 4, 150, 156, 166);
  if (face === 'front') {
    // 店舗ガラスとエントランスドア
    fillRect(png, ox + 3, 10, 12, 18, 110, 165, 200);
    fillRect(png, ox + 4, 11, 10, 3, 180, 220, 240);
    fillRect(png, ox + 18, 10, 11, 22, 80, 125, 160);
    fillRect(png, ox + 23, 10, 1, 22, 55, 70, 85);
    // 日よけ・看板帯
    fillRect(png, ox + 2, 6, 28, 3, 195, 70, 70);
  } else {
    // 側面・背面はシャッターと小窓
    fillRect(png, ox + 6, 12, 20, 20, 155, 162, 170);
    for (let y = 14; y < 32; y += 3) {
      fillRect(png, ox + 6, y, 20, 1, 115, 122, 130);
    }
  }
}

function drawGroundLobby(png, ox, face) {
  fillRect(png, ox, 0, 32, 32, 195, 200, 208);
  fillRect(png, ox, 0, 32, 3, 140, 146, 154);
  if (face === 'front') {
    fillRect(png, ox + 6, 8, 20, 24, 90, 135, 175);
    fillRect(png, ox + 15, 8, 2, 24, 60, 70, 82);
    fillRect(png, ox + 4, 6, 24, 2, 235, 240, 245);
  } else {
    fillRect(png, ox + 4, 8, 10, 16, 110, 150, 185);
    fillRect(png, ox + 18, 8, 10, 16, 110, 150, 185);
  }
}

function drawGroundHouse(png, ox, face) {
  fillRect(png, ox, 0, 32, 32, 228, 224, 214);
  if (face === 'front') {
    // 玄関ドア + 窓
    fillRect(png, ox + 6, 12, 8, 20, 120, 82, 54);
    fillRect(png, ox + 12, 21, 1, 2, 230, 200, 100);
    fillRect(png, ox + 18, 12, 9, 10, 130, 175, 205);
    fillRect(png, ox + 22, 12, 1, 10, 235, 235, 235);
  } else {
    fillRect(png, ox + 6, 10, 8, 10, 130, 175, 205);
    fillRect(png, ox + 18, 10, 8, 10, 130, 175, 205);
  }
}

function drawLowerSign(png, ox, face) {
  fillRect(png, ox, 0, 32, 32, 215, 220, 226);
  for (let x = 3; x < 28; x += 8) {
    fillRect(png, ox + x, 6, 6, 14, 120, 160, 195);
    fillRect(png, ox + x, 18, 6, 2, 85, 100, 118);
  }
  if (face === 'front' || face === 'right') {
    fillRect(png, ox + 2, 23, 28, 6, 55, 110, 180);
    fillRect(png, ox + 4, 25, 24, 2, 240, 245, 250);
  }
}

function drawMidOffice(png, ox) {
  fillRect(png, ox, 0, 32, 32, 216, 220, 226);
  // 2フロア分の縦グリッドオフィス（明るいマリオン＋深いブルーグレーガラス）
  for (const fy of [2, 18]) {
    fillRect(png, ox, fy - 1, 32, 1, 180, 186, 194);
    for (let x = 2; x < 30; x += 7) {
      fillRect(png, ox + x, fy, 5, 12, 56, 88, 134);
      fillRect(png, ox + x, fy, 5, 2, 78, 114, 160);
      fillRect(png, ox + x, fy + 10, 5, 2, 42, 66, 122);
    }
  }
}

function drawMidOfficeRibbon(png, ox) {
  fillRect(png, ox, 0, 32, 32, 224, 227, 232);
  // 2フロア分の水平庇＋連続ダークガラス帯
  for (const fy of [0, 16]) {
    fillRect(png, ox, fy, 32, 5, 232, 235, 238);
    fillRect(png, ox, fy + 5, 32, 1, 178, 184, 192);
    fillRect(png, ox, fy + 6, 32, 9, 50, 80, 126);
    fillRect(png, ox, fy + 6, 32, 2, 72, 108, 154);
    for (let x = 0; x < 32; x += 8) {
      fillRect(png, ox + x, fy + 6, 1, 9, 48, 54, 62);
    }
  }
}

function drawMidCommercialGlass(png, ox, face) {
  // 全面ガラスカーテンウォール（青系ガラス）
  fillRect(png, ox, 0, 32, 32, 112, 162, 206);
  // 窓上部の空反射ハイライト
  fillRect(png, ox, 1, 32, 3, 145, 192, 228);
  fillRect(png, ox, 17, 32, 3, 145, 192, 228);

  if (face === 'front' || face === 'right') {
    // ガラス越しに透けるテナント広告・室内フロア帯
    fillRect(png, ox + 2, 6, 28, 7, 180, 214, 240);
    fillRect(png, ox + 4, 8, 16, 3, 62, 120, 188);
    fillRect(png, ox + 2, 22, 28, 7, 214, 164, 112);
    fillRect(png, ox + 5, 24, 14, 3, 66, 118, 176);
  }

  // 細いライトグレーの縦横アルミサッシ
  for (const y of [0, 15, 16, 31]) {
    fillRect(png, ox, y, 32, 1, 210, 218, 226);
  }
  for (let x = 0; x < 32; x += 8) {
    fillRect(png, ox + x, 0, 1, 32, 210, 218, 226);
  }
}

function drawMidApartment(png, ox, face) {
  fillRect(png, ox, 0, 32, 32, 228, 225, 218);
  for (const fy of [2, 18]) {
    if (face === 'front' || face === 'back') {
      // 深い陰影の掃き出し窓 + 明るいベランダ手すり・水平スラブ
      fillRect(png, ox + 3, fy, 11, 9, 54, 82, 126);
      fillRect(png, ox + 18, fy, 11, 9, 54, 82, 126);
      fillRect(png, ox + 2, fy + 8, 28, 5, 214, 218, 222);
      fillRect(png, ox + 2, fy + 8, 28, 1, 236, 238, 240);
      fillRect(png, ox + 2, fy + 12, 28, 1, 162, 166, 172);
    } else {
      fillRect(png, ox + 6, fy + 2, 7, 8, 54, 82, 126);
      fillRect(png, ox + 19, fy + 2, 7, 8, 54, 82, 126);
      fillRect(png, ox, fy + 13, 32, 1, 202, 198, 190);
    }
  }
}

function drawMidHouse(png, ox) {
  fillRect(png, ox, 0, 32, 32, 232, 228, 218);
  for (let y = 0; y < 32; y += 4) {
    fillRect(png, ox, y, 32, 1, 214, 210, 200);
  }
  fillRect(png, ox + 5, 8, 8, 12, 125, 168, 198);
  fillRect(png, ox + 19, 8, 8, 12, 125, 168, 198);
  fillRect(png, ox + 9, 8, 1, 12, 235, 235, 235);
  fillRect(png, ox + 23, 8, 1, 12, 235, 235, 235);
}

function drawMidWarehouse(png, ox) {
  fillRect(png, ox, 0, 32, 32, 188, 194, 202);
  for (let x = 0; x < 32; x += 2) {
    fillRect(png, ox + x, 0, 1, 32, 164, 170, 178);
  }
  fillRect(png, ox + 3, 4, 26, 5, 120, 150, 175);
}

function drawCrownParapet(png, ox) {
  fillRect(png, ox, 0, 32, 32, 186, 192, 200);
  fillRect(png, ox, 0, 32, 4, 220, 224, 230);
  fillRect(png, ox, 26, 32, 6, 145, 152, 160);
}

function drawRoofTiles(png, ox) {
  fillRect(png, ox, 0, 32, 32, 170, 174, 180);
  for (let y = 0; y < 32; y += 4) {
    fillRect(png, ox, y, 32, 1, 135, 140, 148);
    const shift = (y / 4) % 2 === 0 ? 0 : 4;
    for (let x = shift; x < 32; x += 8) {
      fillRect(png, ox + x, y, 1, 4, 135, 140, 148);
    }
  }
}

function drawRetainingWall(png, ox) {
  fillRect(png, ox, 0, 32, 32, 140, 144, 150);
  for (let y = 0; y < 32; y += 8) {
    fillRect(png, ox, y, 32, 1, 102, 108, 116);
    const shift = (y / 8) % 2 === 0 ? 0 : 8;
    for (let x = shift; x < 32; x += 16) {
      fillRect(png, ox + x, y, 1, 8, 102, 108, 116);
    }
  }
  // 水抜き穴
  for (let x = 6; x < 32; x += 12) {
    fillRect(png, ox + x, 20, 2, 2, 64, 68, 76);
  }
}

const MODULE_DRAWERS = {
  base_concrete: drawBaseConcrete,
  base_stone: drawBaseStone,
  ground_shop: drawGroundShop,
  ground_lobby: drawGroundLobby,
  ground_house: drawGroundHouse,
  lower_sign: drawLowerSign,
  mid_office: drawMidOffice,
  mid_office_ribbon: drawMidOfficeRibbon,
  mid_commercial_glass: drawMidCommercialGlass,
  mid_apartment: drawMidApartment,
  mid_house: drawMidHouse,
  mid_warehouse: drawMidWarehouse,
  crown_parapet: drawCrownParapet,
  roof_tiles: drawRoofTiles,
  retaining_wall: drawRetainingWall,
};

/**
 * デフォルトの建物モジュール 4面図 PNG 群を assets_src/buildings/ に生成する（既存は上書きしない）
 * @param {string} srcBuildingsDir 出力先ディレクトリ
 */
export function ensureDefaultBuildingSources(srcBuildingsDir) {
  for (const id of BUILDING_MODULE_IDS) {
    const dir = path.join(srcBuildingsDir, id);
    const pngPath = path.join(dir, `${id}_4view.png`);
    if (fs.existsSync(pngPath)) continue;
    fs.mkdirSync(dir, { recursive: true });
    const png = drawFourFaces(MODULE_DRAWERS[id]);
    fs.writeFileSync(pngPath, PNG.sync.write(png));
  }
}

/**
 * 草パッチの 4面図 PNG と設定 JSON を assets_src/props/grass_clump/ に生成する（既存は上書きしない）
 * @param {string} srcPropsDir assets_src/props ディレクトリ
 */
export function ensureGrassClumpSource(srcPropsDir) {
  const dir = path.join(srcPropsDir, 'grass_clump');
  const pngPath = path.join(dir, 'grass_clump_4view.png');
  const jsonPath = path.join(dir, 'grass_clump.json');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  if (!fs.existsSync(pngPath)) {
    // SpriteCook 4面図 (2x2 グリッド 32x32: 左上=top, 右上=front, 左下=side, 右下=back、背景は白)
    const png = createPng(32, 32);
    fillRect(png, 0, 0, 32, 32, 255, 255, 255, 255);
    // 左上 (0,0): 上面図（広がった草葉）
    for (let y = 3; y <= 12; y++) {
      for (let x = 3; x <= 12; x++) {
        const dist = Math.hypot(x - 7.5, y - 7.5);
        if (dist <= 4.8 && hash2d(x, y, 777) > 0.25) {
          const g = dist < 2.5 ? 168 : 138;
          setPixel(png, x, y, 64, g, 58, 255);
        }
      }
    }
    // 右上(16,0), 左下(0,16), 右下(16,16): 側面・正面・背面の草の束
    const blades = [
      [4, 13, 4],
      [6, 13, 7],
      [8, 13, 6],
      [10, 13, 7],
      [12, 13, 4],
    ];
    for (const [ox, oy] of [
      [16, 0],
      [0, 16],
      [16, 16],
    ]) {
      for (const [bx, by, h] of blades) {
        for (let i = 0; i < h; i++) {
          const lean = i > h / 2 ? (bx < 8 ? -1 : 1) : 0;
          const g = 120 + i * 10;
          setPixel(png, ox + bx + lean, oy + by - i, 56, Math.min(200, g), 52, 255);
        }
      }
    }
    fs.writeFileSync(pngPath, PNG.sync.write(png));
  }

  if (!fs.existsSync(jsonPath)) {
    const config = {
      sprite: {
        slicer: 'cook',
        frame: { sliceW: 16, sliceH: 16, sliceCount: 10, zOffset: 0 },
      },
      display: {
        widthMeters: 1.2,
        lengthMeters: 1.2,
        heightMeters: 0.7,
      },
      credit: {
        author: 'Project Team',
        license: 'Original',
        attributionRequired: false,
      },
    };
    fs.writeFileSync(jsonPath, JSON.stringify(config, null, 2) + '\n', 'utf-8');
  }
}

/**
 * 建物モジュール 4面図 PNG 群を 1 枚の building_atlas.png と building_atlas_meta.json へパッキングする
 * @param {string} srcBuildingsDir assets_src/buildings ディレクトリ
 * @param {string} outAssetsDir public/assets ディレクトリ
 * @returns {Array<Record<string, string>>} マニフェスト行配列
 */
/** 窓マスクのファイル名 */
export const BUILDING_WINDOW_MASK_FILE = 'building_window_mask.png';

export function generateAllBuildingAtlas(srcBuildingsDir, outAssetsDir) {
  if (!fs.existsSync(srcBuildingsDir)) return [];
  const entries = fs
    .readdirSync(srcBuildingsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const modules = [];
  for (const id of entries) {
    const pngPath = path.join(srcBuildingsDir, id, `${id}_4view.png`);
    if (!fs.existsSync(pngPath)) continue;
    const png = PNG.sync.read(fs.readFileSync(pngPath));
    modules.push({ id, png });
  }
  if (modules.length === 0) return [];

  const atlasWidth = Math.max(...modules.map((m) => m.png.width));
  const atlasHeight = modules.reduce((sum, m) => sum + m.png.height, 0);
  const atlas = createPng(atlasWidth, atlasHeight);
  // 夜の窓の発光の位置（白 = 窓）。アトラスと同じ並び（§10.2）
  const windowMask = createPng(atlasWidth, atlasHeight);
  const metaModules = {};

  let yCursor = 0;
  for (const mod of modules) {
    const { id, png } = mod;
    for (let y = 0; y < png.height; y++) {
      for (let x = 0; x < png.width; x++) {
        const srcIdx = (y * png.width + x) * 4;
        const dstIdx = ((yCursor + y) * atlasWidth + x) * 4;
        atlas.data[dstIdx] = png.data[srcIdx];
        atlas.data[dstIdx + 1] = png.data[srcIdx + 1];
        atlas.data[dstIdx + 2] = png.data[srcIdx + 2];
        atlas.data[dstIdx + 3] = png.data[srcIdx + 3];
        const glass =
          WINDOW_GLOW_MODULES.has(id) &&
          isWindowPixel(png.data[srcIdx], png.data[srcIdx + 1], png.data[srcIdx + 2], png.data[srcIdx + 3]);
        const m = glass ? 255 : 0;
        windowMask.data[dstIdx] = m;
        windowMask.data[dstIdx + 1] = m;
        windowMask.data[dstIdx + 2] = m;
        windowMask.data[dstIdx + 3] = 255;
      }
    }

    const faceW = png.width / 4;
    // Three.js の TextureLoader はデフォルト flipY = true のため、画像上端が V=1、下端が V=0
    const v0 = 1 - (yCursor + png.height) / atlasHeight;
    const v1 = 1 - yCursor / atlasHeight;
    const faces = {};
    for (let i = 0; i < 4; i++) {
      faces[FACE_NAMES[i]] = {
        u0: (i * faceW) / atlasWidth,
        v0,
        u1: ((i + 1) * faceW) / atlasWidth,
        v1,
      };
    }
    metaModules[id] = faces;
    yCursor += png.height;
  }

  const outDir = path.join(outAssetsDir, 'buildings');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'building_atlas.png'), PNG.sync.write(atlas));
  fs.writeFileSync(path.join(outDir, BUILDING_WINDOW_MASK_FILE), PNG.sync.write(windowMask));
  fs.writeFileSync(
    path.join(outDir, 'building_atlas_meta.json'),
    JSON.stringify({ atlasWidth, atlasHeight, windowMask: BUILDING_WINDOW_MASK_FILE, modules: metaModules }, null, 2) + '\n',
    'utf-8',
  );

  return [
    {
      asset_path: 'assets/buildings/building_atlas.png',
      category: 'building',
      source_name: 'Self-made (Procedural 4-view Building Module Atlas)',
      source_url: '-',
      author: 'Project Team',
      license_type: 'Original',
      attribution_required: 'false',
      modification_allowed: 'true',
      notes: `${atlasWidth}x${atlasHeight} packed 4-view building modules (${modules.length} modules)`,
    },
  ];
}

/**
 * シェルテクスチャリング用の草断面ストリップ画像 (grass_shells.png) を生成する
 * 各層 l = 0..layers-1 の水平断面を横並び (layers * 32 x 32) に焼き付ける
 * @param {string} outAssetsDir public/assets ディレクトリ
 * @param {number} [layers=16] シェル層数
 * @returns {Array<Record<string, string>>} マニフェスト行配列
 */
export function generateGrassShellTexture(outAssetsDir, layers = 16) {
  const size = 32;
  const png = createPng(layers * size, size);
  const blades = [];
  for (let i = 0; i < 95; i++) {
    const h1 = hash2d(i, 1, 901);
    const h2 = hash2d(i, 2, 902);
    const h3 = hash2d(i, 3, 903);
    const h4 = hash2d(i, 4, 904);
    blades.push({
      x: 2 + h1 * (size - 4),
      y: 2 + h2 * (size - 4),
      leanX: (h3 - 0.5) * 3.8,
      leanY: (h4 - 0.5) * 3.8,
      maxT: 0.35 + hash2d(i, 5, 905) * 0.65,
      tone: hash2d(i, 6, 906),
    });
  }

  for (let l = 0; l < layers; l++) {
    const t = layers <= 1 ? 0 : l / (layers - 1);
    const ox = l * size;
    const radius = 1.6 - t * 1.05;
    for (const b of blades) {
      if (t > b.maxT) continue;
      const cx = b.x + b.leanX * t;
      const cy = b.y + b.leanY * t;
      const rShade = Math.round(52 + b.tone * 24 + t * 28);
      const gShade = Math.round(118 + b.tone * 36 + t * 55);
      const bShade = Math.round(40 + b.tone * 18 + t * 20);
      const rInt = Math.ceil(radius);
      for (let dy = -rInt; dy <= rInt; dy++) {
        for (let dx = -rInt; dx <= rInt; dx++) {
          if (dx * dx + dy * dy <= radius * radius) {
            const px = Math.round(cx + dx);
            const py = Math.round(cy + dy);
            if (px >= 0 && px < size && py >= 0 && py < size) {
              setPixel(png, ox + px, py, rShade, Math.min(240, gShade), bShade, 255);
            }
          }
        }
      }
    }
  }

  const outDir = path.join(outAssetsDir, 'terrain');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'grass_shells.png'), PNG.sync.write(png));

  return [
    {
      asset_path: 'assets/terrain/grass_shells.png',
      category: 'terrain',
      source_name: 'Self-made (Procedural Grass Shell Cross-Section)',
      source_url: '-',
      author: 'Project Team',
      license_type: 'Original',
      attribution_required: 'false',
      modification_allowed: 'true',
      notes: `${layers}x32x32 grass shell cross-section strip`,
    },
  ];
}
