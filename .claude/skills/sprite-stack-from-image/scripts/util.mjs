// 確認画像用の小物（最近傍拡大・横並べ）
import { createCanvas, fillRect, getPixel, setPixel } from './sprite_core.mjs';

/**
 * 最近傍拡大
 * @param {{ width: number, height: number, data: Uint8Array }} canvas 入力
 * @param {number} k 倍率
 * @param {number[] | null} [bg] 背景色（null なら透過のまま）
 */
export function upscale(canvas, k, bg = null) {
  const out = createCanvas(canvas.width * k, canvas.height * k);
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const p = getPixel(canvas, Math.floor(x / k), Math.floor(y / k));
      if (p[3] > 0) setPixel(out, x, y, p);
      else if (bg) setPixel(out, x, y, bg);
    }
  }
  return out;
}

/**
 * 画像を横一列に並べる
 * @param {{ width: number, height: number, data: Uint8Array }[]} images 画像
 * @param {number[]} [bg] 背景色
 */
export function hstack(images, bg = [255, 255, 255, 255]) {
  const w = images.reduce((s, im) => s + im.width, 0);
  const h = Math.max(...images.map((im) => im.height));
  const out = createCanvas(w, h);
  fillRect(out, 0, 0, w, h, bg);
  let ox = 0;
  for (const im of images) {
    for (let y = 0; y < im.height; y++) {
      for (let x = 0; x < im.width; x++) {
        const p = getPixel(im, x, y);
        if (p[3] > 0) setPixel(out, ox + x, y, p);
      }
    }
    ox += im.width;
  }
  return out;
}
