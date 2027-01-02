import * as THREE from 'three';

/**
 * 中心からの距離でアルファを決める白い放射テクスチャを生成する（グレア・影の円など）
 * @param size 一辺のピクセル数
 * @param alphaAt 正規化距離 r（中心 0・内接円の縁 1）から 0..1 のアルファを返す関数
 * @returns DataTexture
 */
export function createRadialAlphaTexture(size: number, alphaAt: (r: number) => number): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot((x + 0.5) / size - 0.5, (y + 0.5) / size - 0.5) * 2;
      data.set([255, 255, 255, Math.round(Math.max(0, Math.min(1, alphaAt(r))) * 255)], (y * size + x) * 4);
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.needsUpdate = true;
  return tex;
}
