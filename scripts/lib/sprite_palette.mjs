// スプライトのカラーパレット (assets_src/<cat>/<id>/<id>_palette.png) の読み取りと色の置き換え
//   - 1 画素 = 1 色。縦方向に色（行）が並び、左端の列が 4面図で使っている元の色
//   - 2 列目以降が色違い。列を足すと、その分だけ色違いが増える
//   - 色違いの列の透明画素は「元の色のまま」を表す
import { createCanvas, getPixel, setPixel } from './sprite_stack_pipeline.mjs';

/**
 * 色の 16 進表記
 * @param {ArrayLike<number>} rgba 画素
 * @returns {string} `#rrggbb`
 */
function toHex(rgba) {
  return `#${[rgba[0], rgba[1], rgba[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * パレット画像から、色違いごとの色の対応表を読み取る
 * @param {{ width: number, height: number, data: Uint8Array }} image パレット画像
 * @returns {Map<string, number[]>[]} 列ごとの対応表（元の色 `#rrggbb` → RGBA）。先頭は元の色の列なので空
 * @throws 元の色の列に透明な画素や同じ色がある場合
 */
export function readPaletteColumns(image) {
  const sources = Array.from({ length: image.height }, (_, y) => {
    const px = getPixel(image, 0, y);
    if (px[3] < 128) throw new Error(`パレットの左端の列（元の色）の ${y + 1} 行目が透明です`);
    return toHex(px);
  });
  const duplicated = sources.find((hex, y) => sources.indexOf(hex) !== y);
  if (duplicated) throw new Error(`パレットの左端の列（元の色）に同じ色があります: ${duplicated}`);
  return Array.from({ length: image.width }, (_, x) => {
    const colors = new Map();
    if (x === 0) return colors;
    sources.forEach((hex, y) => {
      const px = getPixel(image, x, y);
      if (px[3] >= 128) colors.set(hex, [px[0], px[1], px[2], 255]);
    });
    return colors;
  });
}

/**
 * 対応表に従った色の置き換え（対応表に無い色と透明画素はそのまま）
 * @param {{ width: number, height: number, data: Uint8Array }} canvas 元の画像
 * @param {Map<string, number[]>} colors 元の色 → 置き換え後の RGBA
 * @returns {{ width: number, height: number, data: Uint8Array }} 置き換え後の画像
 */
export function recolorCanvas(canvas, colors) {
  const out = createCanvas(canvas.width, canvas.height);
  out.data.set(canvas.data);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const px = getPixel(canvas, x, y);
      const next = px[3] > 0 ? colors.get(toHex(px)) : undefined;
      if (next) setPixel(out, x, y, [next[0], next[1], next[2], px[3]]);
    }
  }
  return out;
}

/**
 * atlas メタへ書き出す対応表（人物の歩行の脚など、共通パーツを実行時に塗り替えるために使う）
 * @param {Map<string, number[]>} colors 元の色 → 置き換え後の RGBA
 * @returns {Record<string, string>} `#rrggbb` → `#rrggbb`
 */
export function paletteToHexMap(colors) {
  return Object.fromEntries([...colors].map(([from, to]) => [from, toHex(to)]));
}
