import * as THREE from 'three';
import { buildCanopySurface, type ForestCrown } from '../domain/placement/forestCanopy';
import { PARK_TREE_CANOPY_BASE } from '../domain/placement/parkTrees';
import { IN_SHADOW_BRIGHTNESS, type ShadowField } from '../domain/placement/projectedShadow';
import { leafColor, TINT_DEEP, TINT_WARM, valueNoise } from './ParkTreeMesh';

/**
 * 森の描画（visual_update_daytime_tokyo_spec §7.2.2）
 *
 * 樹冠のつながった面 1 枚と幹をチャンクごとに 1 メッシュ（1 ドローコール）にする。面は重ねないので、
 * 木を 1 本ずつ断面で描くより塗りが少ない。縁は葉の形に抜く。
 */

/** 葉のテクスチャの一辺 [px] と、地面での大きさ [m] */
export const FOREST_TEXTURE_SIZE = 128;
const TEXTURE_METERS = 12;
/** 葉のテクスチャの不透明度の下限（頂点の不透明度が 1 の所は抜けず、縁の 0 へ向かって葉の形に抜ける） */
const LEAF_ALPHA_MIN = 0.55;
/** 幹の半幅 [m] と頂点カラー（緑の葉のテクスチャに掛けて茶色にする） */
const TRUNK_HALF_WIDTH = 0.28;
const TRUNK_COLOR = [0.5, 0.28, 0.5, 1] as const;

/**
 * 端がつながる葉のテクスチャの画素
 * @returns RGBA 画素列
 */
export function createForestTextureData(): Uint8Array<ArrayBuffer> {
  const size = FOREST_TEXTURE_SIZE;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const [u, v] = [(i % size) / size, Math.floor(i / size) / size];
    /**
     * 端がつながるノイズ
     * @param cells 一辺の格子の数
     * @param salt ノイズの番号
     * @returns 0..1
     */
    const noise = (cells: number, salt: number): number => valueNoise(u * cells, v * cells, salt, cells);
    const fine = 0.55 * noise(32, 301) + 0.45 * noise(56, 302);
    const k = Math.min(1, Math.max(0, (fine - 0.5) * 1.9 + (noise(12, 303) - 0.5) * 0.7 + 0.5));
    data.set([...leafColor(k), Math.round(255 * (LEAF_ALPHA_MIN + (1 - LEAF_ALPHA_MIN) * fine))], i * 4);
  }
  return data;
}

let material: THREE.MeshLambertMaterial | null = null;

/**
 * 森のマテリアル（全チャンク共有）
 * @returns マテリアル
 */
export function getForestMaterial(): THREE.MeshLambertMaterial {
  if (material) return material;
  const map = new THREE.DataTexture(createForestTextureData(), FOREST_TEXTURE_SIZE, FOREST_TEXTURE_SIZE);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  material = new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide });
  return material;
}

/** 頂点の書き込み先 */
interface ForestSink {
  position: number[];
  uv: number[];
  color: number[];
  index: number[];
}

/**
 * 幹を十字の板 2 枚で足す（透かし窓で樹冠を抜いたときに見える）
 * @param sink 書き込み先
 * @param crown 樹冠
 * @param light 明るさ
 */
function pushTrunk(sink: ForestSink, crown: ForestCrown, light: number): void {
  const top = crown.z + crown.height * (PARK_TREE_CANOPY_BASE + 0.1);
  const [cos, sin] = [Math.cos(crown.rotationRad), Math.sin(crown.rotationRad)];
  for (const [dx, dy] of [
    [cos * TRUNK_HALF_WIDTH, sin * TRUNK_HALF_WIDTH],
    [-sin * TRUNK_HALF_WIDTH, cos * TRUNK_HALF_WIDTH],
  ]) {
    const base = sink.position.length / 3;
    for (const [side, z] of [
      [-1, crown.z],
      [1, crown.z],
      [1, top],
      [-1, top],
    ]) {
      sink.position.push(crown.x + dx * side, z, crown.y + dy * side);
      sink.uv.push(side * 0.02, z / TEXTURE_METERS);
      sink.color.push(TRUNK_COLOR[0] * light, TRUNK_COLOR[1] * light, TRUNK_COLOR[2] * light, TRUNK_COLOR[3]);
    }
    sink.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

/**
 * 森（1 チャンク分）のメッシュ。自機を隠すため、透かし窓の遮蔽判定の対象のままにする
 * @param crowns 樹冠
 * @param shadowField 建物・高架の影の場（影の中の樹冠を暗くする）
 * @returns メッシュ（樹冠が無ければ null）
 */
export function buildForestCanopyMesh(crowns: readonly ForestCrown[], shadowField?: ShadowField): THREE.Mesh | null {
  if (crowns.length === 0) return null;
  /**
   * 影の中の明るさ
   * @param x X
   * @param y Y
   * @returns 明るさ
   */
  const lightAt = (x: number, y: number): number => (shadowField?.isShadowedAt(x, y) ? IN_SHADOW_BRIGHTNESS : 1);
  const { points, quads } = buildCanopySurface(crowns);
  const sink: ForestSink = { position: [], uv: [], color: [], index: [] };
  const tint = new THREE.Color();
  for (const p of points) {
    sink.position.push(p.x, p.z, p.y);
    sink.uv.push(p.x / TEXTURE_METERS, p.y / TEXTURE_METERS);
    tint
      .copy(TINT_DEEP)
      .lerp(TINT_WARM, p.tint)
      .multiplyScalar(p.shade * lightAt(p.x, p.y));
    sink.color.push(Math.min(1, tint.r), Math.min(1, tint.g), Math.min(1, tint.b), p.covered ? 1 : 0);
  }
  for (const [nw, ne, se, sw] of quads) sink.index.push(nw, sw, se, nw, se, ne);
  for (const crown of crowns) pushTrunk(sink, crown, lightAt(crown.x, crown.y));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(sink.position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(sink.uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(sink.color, 4));
  geometry.setIndex(sink.index);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, getForestMaterial());
  mesh.name = 'forestCanopy';
  return mesh;
}
