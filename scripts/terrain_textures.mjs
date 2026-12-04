import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

function createPng(size = 64) {
  const png = new PNG({ width: size, height: size });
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

function hash2d(x, y, seed = 1337) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function buildGroundBase() {
  const png = createPng(64);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const isSeam = x % 16 === 0 || y % 16 === 0;
      const checker = ((x >> 4) + (y >> 4)) % 2 === 0;
      const noise = hash2d(x, y, 101);
      if (isSeam) {
        setPixel(png, x, y, 47, 54, 68, 255);
      } else if (checker) {
        const d = noise > 0.8 ? 4 : noise < 0.2 ? -4 : 0;
        setPixel(png, x, y, 67 + d, 76 + d, 94 + d, 255);
      } else {
        const d = noise > 0.8 ? 4 : noise < 0.2 ? -4 : 0;
        setPixel(png, x, y, 59 + d, 66 + d, 82 + d, 255);
      }
    }
  }
  return png;
}

function buildRoadAsphalt() {
  const png = createPng(64);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const n = hash2d(x, y, 202);
      if (n < 0.14) {
        setPixel(png, x, y, 30, 35, 45, 255);
      } else if (n > 0.86) {
        setPixel(png, x, y, 47, 53, 66, 255);
      } else {
        setPixel(png, x, y, 38, 43, 54, 255);
      }
    }
  }
  return png;
}

function buildBuildingWindow(isNight) {
  const png = createPng(64);
  const wallR = isNight ? 30 : 51;
  const wallG = isNight ? 41 : 65;
  const wallB = isNight ? 59 : 85;
  fillRect(png, 0, 0, 64, 64, wallR, wallG, wallB, 255);

  for (let wy = 4; wy < 64; wy += 16) {
    for (let wx = 4; wx < 64; wx += 16) {
      const lit = !isNight || hash2d(wx, wy, 404) > 0.28;
      if (isNight) {
        if (lit) {
          fillRect(png, wx, wy, 10, 10, 254, 240, 138, 255);
          fillRect(png, wx, wy + 8, 10, 2, 234, 179, 8, 255);
        } else {
          fillRect(png, wx, wy, 10, 10, 15, 23, 42, 255);
        }
      } else {
        fillRect(png, wx, wy, 10, 10, 148, 163, 184, 255);
        fillRect(png, wx, wy + 8, 10, 2, 100, 116, 139, 255);
      }
    }
  }
  return png;
}

/**
 * 日本の横断歩道（外枠線なし、平行な白いゼブラストライプ）
 * デフォルト向き: 南北道路を横切る（縞が縦 Y 方向）
 */
function buildRoadCrosswalk() {
  const png = createPng(64);
  const stripeXs = [4, 16, 28, 40, 52];
  for (const sx of stripeXs) {
    fillRect(png, sx, 5, 8, 54, 244, 244, 245, 255);
    // わずかな舗装馴染みハイライト
    fillRect(png, sx + 1, 6, 6, 52, 255, 255, 255, 255);
  }
  return png;
}

/**
 * 停止線（横断歩道の手前に引かれた太い白い実線）
 * デフォルト向き: 上端(y=3..9)に横方向の実線
 */
function buildRoadStopLine() {
  const png = createPng(64);
  fillRect(png, 0, 3, 64, 7, 248, 250, 252, 255);
  return png;
}

/**
 * 車線境界線（道路中央の白い破線）
 * デフォルト向き: 南北道路（縦 Y 方向）
 */
function buildRoadLaneCenterDashed() {
  const png = createPng(64);
  fillRect(png, 30, 5, 4, 20, 244, 244, 245, 255);
  fillRect(png, 30, 39, 4, 20, 244, 244, 245, 255);
  return png;
}

/**
 * 路側帯・外側実線（歩道との境界に沿う白い実線）
 * デフォルト向き: 左端(x=3..6)に沿う縦線
 */
function buildRoadLaneEdge() {
  const png = createPng(64);
  fillRect(png, 3, 0, 4, 64, 244, 244, 245, 255);
  return png;
}

/**
 * 交差点コーナーの隅切り白線（左上コーナー用）
 */
function buildRoadCornerCurb() {
  const png = createPng(64);
  // 半径 18px 程度の四半円弧を左上角(0,0)の近くに描く
  const cx = 18;
  const cy = 18;
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      const dx = cx - x;
      const dy = cy - y;
      if (dx >= 0 && dy >= 0) {
        const dist = Math.hypot(dx, dy);
        if (dist >= 13 && dist <= 16.5) {
          setPixel(png, x, y, 244, 244, 245, 255);
        }
      }
    }
  }
  return png;
}

/**
 * 駅前広場風のタイル状舗装テクスチャ（64x64 インターロッキング・御影石タイル）
 */
function buildPlazaPavement() {
  const png = createPng(64);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const tx = Math.floor(x / 16);
      const ty = Math.floor(y / 16);
      const isSeam = x % 16 === 0 || y % 16 === 0;
      const isSubSeam = (tx + ty) % 2 === 0 ? x % 8 === 0 : y % 8 === 0;
      const tileTone = ((tx * 7 + ty * 13) % 3) * 6;
      const noise = hash2d(x, y, 303);
      const grain = noise > 0.8 ? 5 : noise < 0.2 ? -5 : 0;
      if (isSeam) {
        setPixel(png, x, y, 118, 126, 138, 255);
      } else if (isSubSeam) {
        setPixel(png, x, y, 136, 145, 158, 255);
      } else {
        const base = 172 + tileTone + grain;
        setPixel(png, x, y, base, base + 4, base + 9, 255);
      }
    }
  }
  return png;
}

/**
 * 道路・交差点・地形テクスチャを public/assets/terrain/ に生成し、マニフェスト行配列を返す
 */
export function generateAllTerrainTextures(outAssetsDir) {
  const terrainDir = path.join(outAssetsDir, 'terrain');
  fs.mkdirSync(terrainDir, { recursive: true });

  const specs = [
    { file: 'ground_base.png', png: buildGroundBase(), notes: '64x64 sidewalk & base ground tile' },
    { file: 'plaza_pavement.png', png: buildPlazaPavement(), notes: '64x64 station plaza tiled stone pavement' },
    { file: 'road_asphalt.png', png: buildRoadAsphalt(), notes: '64x64 asphalt road surface tile' },
    { file: 'building_window_noon.png', png: buildBuildingWindow(false), notes: '64x64 daytime building facade' },
    { file: 'building_window_night.png', png: buildBuildingWindow(true), notes: '64x64 nighttime building facade' },
    { file: 'road_crosswalk.png', png: buildRoadCrosswalk(), notes: '64x64 Japanese zebra crosswalk overlay' },
    { file: 'road_stop_line.png', png: buildRoadStopLine(), notes: '64x64 intersection stop line overlay' },
    { file: 'road_lane_center_dashed.png', png: buildRoadLaneCenterDashed(), notes: '64x64 dashed lane divider overlay' },
    { file: 'road_lane_edge.png', png: buildRoadLaneEdge(), notes: '64x64 road shoulder solid line overlay' },
    { file: 'road_corner_curb.png', png: buildRoadCornerCurb(), notes: '64x64 intersection corner curb line overlay' },
  ];

  const rows = [];
  for (const spec of specs) {
    const outPath = path.join(terrainDir, spec.file);
    fs.writeFileSync(outPath, PNG.sync.write(spec.png));
    rows.push({
      asset_path: `assets/terrain/${spec.file}`,
      category: 'terrain',
      source_name: 'Self-made (Procedural Terrain/Road Texture)',
      source_url: '-',
      author: 'Project Team',
      license_type: 'Original',
      attribution_required: 'false',
      modification_allowed: 'true',
      notes: spec.notes,
    });
  }

  return rows;
}
