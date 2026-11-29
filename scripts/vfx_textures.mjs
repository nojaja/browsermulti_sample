import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const ATLAS_W = 256;
const ATLAS_H = 128;
const CELL = 32;

function setPixel(png, x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= png.width || y >= png.height) return;
  const idx = (y * png.width + x) * 4;
  png.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
  png.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
  png.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
  png.data[idx + 3] = Math.max(0, Math.min(255, Math.round(a)));
}

function hash2d(x, y, seed = 4099) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

/**
 * 立ち昇る炎柱 (fire_plume) の1フレームを描画する。
 * 根元(下)が白〜黄の高輝度コア、中間が橙、先端(上)が細く揺らぐ赤橙とちぎれ火の粉。
 */
function drawFirePlumeFrame(png, cellX, cellY, frameIdx, totalFrames) {
  const phase = (frameIdx / totalFrames) * Math.PI * 2;
  const ox = cellX * CELL;
  const oy = cellY * CELL;

  for (let py = 1; py < CELL - 1; py++) {
    // vNorm: 0 (先端/上) 〜 1 (根元/下)
    const vNorm = (py - 2) / 27;
    if (vNorm < 0 || vNorm > 1) continue;

    // 上に向かって細くなりつつ、根元は丸く太く収束する力強い炎シルエット
    const baseHalfW =
      vNorm > 0.84
        ? Math.sqrt(Math.max(0, 1 - Math.pow((vNorm - 0.84) / 0.16, 2))) * 11.5
        : 3.0 + Math.pow(vNorm, 0.65) * 9.5;
    const sway =
      Math.sin(phase + vNorm * 5.2) * (1 - vNorm) * 3.6 +
      Math.cos(phase * 2.0 - vNorm * 3.1) * 1.0;
    const centerX = 15.5 + sway;

    for (let px = 1; px < CELL - 1; px++) {
      const dx = Math.abs(px - centerX);
      const n = hash2d(px + frameIdx * 17, py, 701 + frameIdx);
      const edgeNoise = (n - 0.5) * 2.6 * (1 - vNorm * 0.5);
      const normDist = dx / Math.max(0.8, baseHalfW + edgeNoise);

      if (normDist <= 1.0) {
        // 内部ほど高温（白〜黄）、外縁・先端ほど低温（橙〜赤）
        const heat = (1 - normDist * 0.85) * (0.35 + vNorm * 0.75);
        let r = 255;
        let g = 80;
        let b = 16;
        let a = 255;

        if (heat > 0.82) {
          // 白〜淡黄コア
          r = 255;
          g = 250;
          b = 205;
        } else if (heat > 0.62) {
          // 鮮やか黄色
          r = 255;
          g = 220;
          b = 72;
        } else if (heat > 0.4) {
          // 鮮やかオレンジ
          r = 251;
          g = 146;
          b = 36;
        } else {
          // 赤橙・先端外縁
          r = 234;
          g = 72;
          b = 20;
          a = Math.round(180 + heat * 180);
        }

        // 先端付近はドット単位でちぎれ感を出す
        if (vNorm < 0.22 && n > 0.45 + vNorm * 2.2) {
          continue;
        }
        setPixel(png, ox + px, oy + py, r, g, b, a);
      } else if (vNorm < 0.45 && normDist < 1.38 && n > 0.93) {
        // 周囲へ飛び散る小さな火の粉ドット
        setPixel(png, ox + px, oy + py, 255, 196, 64, 210);
      }
    }
  }
}

/**
 * 爆炎火球 (fireball) の1フレームを描画する。
 * 参考動画の爆発のように、強烈な白〜黄の中心コアから黄〜橙〜赤へ広がる多塊雲状の火球を生成する。
 */
function drawFireballFrame(png, cellX, cellY, frameIdx, totalFrames) {
  const ox = cellX * CELL;
  const oy = cellY * CELL;
  const progress = frameIdx / Math.max(1, totalFrames - 1);
  const mainRadius = 8.5 + Math.sin(progress * Math.PI * 0.72) * 6.5;

  // 中心コア + 周囲の膨張する炎の塊（雲状シルエット）
  const lobes = [
    { x: 15.5, y: 15.5, r: mainRadius },
    { x: 15.5 - 3.5 * (0.5 + progress), y: 15.5 - 3.0 * (0.5 + progress), r: mainRadius * 0.65 },
    { x: 15.5 + 3.8 * (0.5 + progress), y: 15.5 - 2.5 * (0.5 + progress), r: mainRadius * 0.62 },
    { x: 15.5 - 3.0 * (0.5 + progress), y: 15.5 + 3.5 * (0.5 + progress), r: mainRadius * 0.62 },
    { x: 15.5 + 3.2 * (0.5 + progress), y: 15.5 + 3.2 * (0.5 + progress), r: mainRadius * 0.66 },
  ];

  for (let py = 1; py < CELL - 1; py++) {
    for (let px = 1; px < CELL - 1; px++) {
      let bestNorm = 999;
      for (const lobe of lobes) {
        const d = Math.hypot(px - lobe.x, py - lobe.y) / lobe.r;
        if (d < bestNorm) bestNorm = d;
      }
      const n = hash2d(px + frameIdx * 13, py, 911);
      const rNorm = bestNorm + (n - 0.5) * 0.22;
      if (rNorm > 1.0) continue;
      if (progress > 0.62 && n < (progress - 0.62) * 1.45 && rNorm > 0.35) continue;

      const heat = (1 - rNorm) * (1 - progress * 0.38);
      if (heat > 0.66) {
        // 白熱〜淡黄コア
        setPixel(png, ox + px, oy + py, 255, 253, 215, 255);
      } else if (heat > 0.44) {
        // 鮮やか黄色
        setPixel(png, ox + px, oy + py, 255, 218, 68, 255);
      } else if (heat > 0.22) {
        // 鮮やかオレンジ
        setPixel(png, ox + px, oy + py, 251, 126, 24, 248);
      } else {
        // 赤橙外縁
        setPixel(png, ox + px, oy + py, 224, 52, 20, Math.round(205 * (1 - progress * 0.35)));
      }
    }
  }
}

function drawCoreFlash(png, cellX, cellY) {
  const ox = cellX * CELL;
  const oy = cellY * CELL;
  for (let py = 1; py < CELL - 1; py++) {
    for (let px = 1; px < CELL - 1; px++) {
      const dist = Math.hypot(px - 15.5, py - 15.5);
      if (dist > 14) continue;
      const falloff = Math.pow(1 - dist / 14, 1.6);
      setPixel(png, ox + px, oy + py, 255, 252, 230, Math.round(255 * falloff));
    }
  }
}

function drawBlastRing(png, cellX, cellY) {
  const ox = cellX * CELL;
  const oy = cellY * CELL;
  for (let py = 1; py < CELL - 1; py++) {
    for (let px = 1; px < CELL - 1; px++) {
      const dist = Math.hypot(px - 15.5, py - 15.5);
      const ringDist = Math.abs(dist - 11.5);
      if (ringDist > 2.8) continue;
      const alpha = Math.round(255 * (1 - ringDist / 2.8));
      setPixel(png, ox + px, oy + py, 255, 246, 200, alpha);
    }
  }
}

/**
 * 煙プルーム (smoke_plume) の1フレームを描画する。
 * instanceColor で白煙・黒煙のどちらにも着色できるよう無彩色グレースケールで描く。
 */
function drawSmokeFrame(png, cellX, cellY, frameIdx) {
  const ox = cellX * CELL;
  const oy = cellY * CELL;
  const puffs = [
    { x: 15.5 + (frameIdx % 2 === 0 ? -1.5 : 1.5), y: 16.5, r: 8.5 },
    { x: 11.5, y: 13.5 + frameIdx * 0.4, r: 6.2 },
    { x: 19.5, y: 14.0 - frameIdx * 0.3, r: 6.0 },
    { x: 15.5, y: 10.5, r: 6.5 },
  ];

  for (let py = 1; py < CELL - 1; py++) {
    for (let px = 1; px < CELL - 1; px++) {
      let best = 999;
      for (const p of puffs) {
        const d = Math.hypot(px - p.x, py - p.y) / p.r;
        if (d < best) best = d;
      }
      const n = hash2d(px + frameIdx * 11, py, 331);
      if (best > 1.0 + (n - 0.5) * 0.25) continue;
      // 上部が明るく下部がやや暗い立体感
      const shade = Math.round(215 + (1 - py / CELL) * 35 - best * 40);
      const alpha = Math.round(230 * Math.min(1, (1.1 - best) * 2.2));
      setPixel(png, ox + px, oy + py, shade, shade, shade, alpha);
    }
  }
}

function drawFirePuff(png, cellX, cellY) {
  const ox = cellX * CELL;
  const oy = cellY * CELL;
  for (let py = 1; py < CELL - 1; py++) {
    for (let px = 1; px < CELL - 1; px++) {
      const dx = px - 15.5;
      const dy = (py - 16.5) * 0.9;
      const dist = Math.hypot(dx, dy);
      const n = hash2d(px, py, 509);
      const rNorm = dist / (11.0 + (n - 0.5) * 2.5);
      if (rNorm > 1.0) continue;
      if (rNorm < 0.4) {
        setPixel(png, ox + px, oy + py, 255, 250, 195, 255);
      } else if (rNorm < 0.72) {
        setPixel(png, ox + px, oy + py, 253, 186, 52, 245);
      } else {
        setPixel(png, ox + px, oy + py, 249, 100, 22, Math.round(210 * (1 - (rNorm - 0.72) / 0.28)));
      }
    }
  }
}

function drawMuzzleFlash(png, cellX, cellY) {
  const ox = cellX * CELL;
  const oy = cellY * CELL;
  for (let py = 2; py < CELL - 2; py++) {
    for (let px = 2; px < CELL - 2; px++) {
      const dx = Math.abs(px - 15.5);
      const dy = Math.abs(py - 15.5);
      const cross = Math.min(dx, dy) < 2.2 && Math.max(dx, dy) < 12;
      const core = Math.hypot(dx, dy) < 5.5;
      if (!cross && !core) continue;
      setPixel(png, ox + px, oy + py, 255, 248, 175, core ? 255 : 220);
    }
  }
}

function drawSpark(png, cellX, cellY) {
  const ox = cellX * CELL;
  const oy = cellY * CELL;
  for (let py = 2; py < CELL - 2; py++) {
    for (let px = 2; px < CELL - 2; px++) {
      const dx = Math.abs(px - 15.5);
      const dy = Math.abs(py - 15.5);
      if (dx + dy > 9 && !(Math.min(dx, dy) < 1.5 && Math.max(dx, dy) < 12)) continue;
      setPixel(png, ox + px, oy + py, 255, 245, 210, 255);
    }
  }
}

function drawSplashBlob(png, cellX, cellY, seed) {
  const ox = cellX * CELL;
  const oy = cellY * CELL;
  for (let py = 3; py < CELL - 3; py++) {
    for (let px = 3; px < CELL - 3; px++) {
      const dist = Math.hypot(px - 15.5, py - 15.5);
      const n = hash2d(px, py, seed);
      if (dist > 9.5 + (n - 0.5) * 4.5) continue;
      setPixel(png, ox + px, oy + py, 245, 245, 245, 235);
    }
  }
}

function drawDebrisBlock(png, cellX, cellY) {
  const ox = cellX * CELL;
  const oy = cellY * CELL;
  for (let py = 9; py < 23; py++) {
    for (let px = 9; px < 23; px++) {
      const n = hash2d(px, py, 823);
      if (n < 0.15) continue;
      const shade = Math.round(165 + n * 70);
      setPixel(png, ox + px, oy + py, shade, shade, shade, 255);
    }
  }
}

/**
 * 戦闘 VFX テクスチャアトラス (256x128, 32x32x8x4) を生成して保存する。
 * @param {string} outAssetsDir public/assets ディレクトリパス
 * @returns {Array<object>} アセットマニフェスト行配列
 */
export function generateAllVfxTextures(outAssetsDir) {
  const vfxDir = path.join(outAssetsDir, 'vfx');
  fs.mkdirSync(vfxDir, { recursive: true });

  const png = new PNG({ width: ATLAS_W, height: ATLAS_H });
  png.data.fill(0);

  // Row 0: fire_plume (8 frames)
  for (let f = 0; f < 8; f++) {
    drawFirePlumeFrame(png, f, 0, f, 8);
  }
  // Row 1: fireball (6 frames), core_flash, blast_ring
  for (let f = 0; f < 6; f++) {
    drawFireballFrame(png, f, 1, f, 6);
  }
  drawCoreFlash(png, 6, 1);
  drawBlastRing(png, 7, 1);

  // Row 2: smoke_plume (4 frames), fire_puff, muzzle_flash, spark, blood_spark
  for (let f = 0; f < 4; f++) {
    drawSmokeFrame(png, f, 2, f);
  }
  drawFirePuff(png, 4, 2);
  drawMuzzleFlash(png, 5, 2);
  drawSpark(png, 6, 2);
  drawSplashBlob(png, 7, 2, 613);

  // Row 3: debris, water_splash
  drawDebrisBlock(png, 0, 3);
  drawSplashBlob(png, 1, 3, 733);

  const outPath = path.join(vfxDir, 'combat_vfx_atlas.png');
  fs.writeFileSync(outPath, PNG.sync.write(png));

  return [
    {
      asset_path: 'assets/vfx/combat_vfx_atlas.png',
      category: 'vfx',
      source_name: 'Self-made (Procedural Pixel-art VFX Atlas)',
      source_url: '-',
      author: 'Project Team',
      license_type: 'Original',
      attribution_required: 'false',
      modification_allowed: 'true',
      notes: '256x128px 8x4 grid (32x32px cells): fire_plume 8F, fireball 6F, smoke_plume 4F, fire_puff, core_flash, blast_ring, spark, muzzle_flash, debris, water_splash',
    },
  ];
}
