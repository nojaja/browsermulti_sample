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

/**
 * 表示面の材質を作る（絵を描けない環境では単色）
 * @param map 絵
 * @param plainColor 絵が無いときの色
 * @param alphaTest 透明部分を抜くしきい値
 * @param side 描く面
 * @returns 材質
 */
export function createSignFaceMaterial(
  map: THREE.Texture | null,
  plainColor: number,
  alphaTest: number,
  side: THREE.Side,
): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ map, color: map ? 0xffffff : plainColor, side, alphaTest });
}

/** 表示面の中心（ワールド X・Y・高さ Z）と、正面の向き [rad] */
export interface SignFacePlace {
  x: number;
  y: number;
  z: number;
  angle: number;
}

/**
 * 同じ表示面を、それぞれの位置と向きに並べる
 * @param name メッシュの名前
 * @param geometry 形（+Z が正面）
 * @param material 材質
 * @param places 位置と向き
 * @returns インスタンスのメッシュ
 */
export function buildSignFaceMesh(
  name: string,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  places: readonly SignFacePlace[],
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, places.length);
  mesh.name = name;
  const dummy = new THREE.Object3D();
  for (const [i, { x, y, z, angle }] of places.entries()) {
    dummy.position.set(x, z, y);
    // ワールド座標の法線 (cos, sin) は Three.js では (cos, 0, sin)
    dummy.rotation.set(0, Math.atan2(Math.cos(angle), Math.sin(angle)), 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.computeBoundingSphere();
  return mesh;
}
