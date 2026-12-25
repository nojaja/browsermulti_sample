/**
 * 看板・標識の絵を Canvas 2D で描いたテクスチャ
 */
import * as THREE from 'three';

/**
 * Canvas 2D で描いた絵をテクスチャにする
 * @param width 幅 [px]
 * @param height 高さ [px]
 * @param draw 描く処理
 * @returns テクスチャ（ブラウザ外など、描けない環境では null）
 */
export function createSignTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
