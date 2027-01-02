/**
 * 統合メッシュ向けのレイ交差判定
 *
 * チャンク単位に統合した建物・高架のメッシュは 1 つで数万三角形あり、Three.js の Raycaster は外接球に当たると全三角形を調べる。
 * 連続する三角形をブロックにまとめて外接箱を持ち、レイが箱を通るブロックだけを Three.js に調べさせる。
 */

import * as THREE from 'three';

/** 1 ブロックにまとめる頂点参照の数（128 三角形） */
const BLOCK_VERTICES = 128 * 3;

/** 外接箱 1 つあたりの数値の数（min x, y, z, max x, y, z） */
const BOX_STRIDE = 6;

/** 平らな面の箱でも丸めで外れないように広げる幅 */
const BOX_PADDING = 1e-3;

/** ブロックごとの外接箱と、作ったときのジオメトリの版 */
interface TriangleBlocks {
  boxes: Float64Array;
  position: THREE.BufferGeometry['attributes'][string];
  positionVersion: number | undefined;
  index: THREE.BufferAttribute | null;
  indexVersion: number | undefined;
}

const blocksCache = new WeakMap<THREE.BufferGeometry, TriangleBlocks>();
const inverseTmp = new THREE.Matrix4();
const localRayTmp = new THREE.Ray();
const boxTmp = new THREE.Box3();
const sphereTmp = new THREE.Sphere();

/**
 * 属性の更新版（インターリーブ属性には無い）
 * @param attribute 属性
 * @returns 更新版
 */
function versionOf(attribute: object | null): number | undefined {
  return (attribute as { version?: number } | null)?.version;
}

/**
 * 外接箱の 1 軸を、点を含むように広げる（頂点ごとに呼ぶため、配列を作らない）
 * @param boxes 外接箱
 * @param at その軸の最小値の位置（最大値は 3 つ後ろ）
 * @param value 点の座標
 */
function expandAxis(boxes: Float64Array, at: number, value: number): void {
  boxes[at] = Math.min(boxes[at], value - BOX_PADDING);
  boxes[at + 3] = Math.max(boxes[at + 3], value + BOX_PADDING);
}

/**
 * ジオメトリの三角形ブロックの外接箱を作る
 * @param geometry ジオメトリ
 * @returns 外接箱
 */
function buildBlocks(geometry: THREE.BufferGeometry): TriangleBlocks {
  const { index } = geometry;
  const position = geometry.attributes.position;
  const count = index ? index.count : position.count;
  const boxes = new Float64Array(Math.ceil(count / BLOCK_VERTICES) * BOX_STRIDE);
  for (let o = 0; o < boxes.length; o += BOX_STRIDE) {
    boxes.fill(Infinity, o, o + 3);
    boxes.fill(-Infinity, o + 3, o + BOX_STRIDE);
  }
  for (let i = 0; i < count; i++) {
    const v = index ? index.getX(i) : i;
    const o = Math.floor(i / BLOCK_VERTICES) * BOX_STRIDE;
    expandAxis(boxes, o, position.getX(v));
    expandAxis(boxes, o + 1, position.getY(v));
    expandAxis(boxes, o + 2, position.getZ(v));
  }
  return { boxes, position, positionVersion: versionOf(position), index, indexVersion: versionOf(index) };
}

/**
 * 三角形ブロックの外接箱をキャッシュ付きで返す（頂点・インデックスが更新されていれば作り直す）
 * @param geometry ジオメトリ
 * @returns 外接箱
 */
function getBlocks(geometry: THREE.BufferGeometry): TriangleBlocks {
  const cached = blocksCache.get(geometry);
  if (
    cached &&
    cached.position === geometry.attributes.position &&
    cached.positionVersion === versionOf(geometry.attributes.position) &&
    cached.index === geometry.index &&
    cached.indexVersion === versionOf(geometry.index)
  ) {
    return cached;
  }
  const blocks = buildBlocks(geometry);
  blocksCache.set(geometry, blocks);
  return blocks;
}

/**
 * ブロック分割で調べられる通常のメッシュか
 * （インスタンス描画・スキニング・モーフ・複数マテリアル・部分描画は Three.js の判定にそのまま任せる）
 * @param mesh メッシュ
 * @returns 分割できるなら true
 */
function canSplit(mesh: THREE.Mesh): boolean {
  const special = mesh as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean; isBatchedMesh?: boolean };
  if (special.isInstancedMesh || special.isSkinnedMesh || special.isBatchedMesh) return false;
  const { geometry } = mesh;
  const position = geometry.attributes.position;
  if (!position || Array.isArray(mesh.material) || geometry.morphAttributes.position) return false;
  if (geometry.drawRange.start !== 0 || geometry.drawRange.count !== Infinity) return false;
  return (geometry.index ?? position).count > BLOCK_VERTICES;
}

/**
 * レイがメッシュの外接球に届くか（ブロックの外接箱を作る前の絞り込み）
 * @param mesh メッシュ
 * @param raycaster レイキャスター
 * @returns 届くなら true
 */
function reachesBoundingSphere(mesh: THREE.Mesh, raycaster: THREE.Raycaster): boolean {
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  const sphere = mesh.geometry.boundingSphere;
  return !sphere || raycaster.ray.intersectsSphere(sphereTmp.copy(sphere).applyMatrix4(mesh.matrixWorld));
}

/**
 * 1 ブロックの三角形とレイの交差を調べる（描画範囲を一時的にブロックへ絞って Three.js に判定させる）
 * @param mesh メッシュ
 * @param raycaster レイキャスター
 * @param block ブロック番号
 * @param hits 交差の作業用配列
 * @returns 当たれば true
 */
function hitsBlock(mesh: THREE.Mesh, raycaster: THREE.Raycaster, block: number, hits: THREE.Intersection[]): boolean {
  const { drawRange } = mesh.geometry;
  drawRange.start = block * BLOCK_VERTICES;
  drawRange.count = BLOCK_VERTICES;
  try {
    raycaster.intersectObject(mesh, false, hits);
  } finally {
    drawRange.start = 0;
    drawRange.count = Infinity;
  }
  return hits.length > 0;
}

/**
 * メッシュ 1 つ（子は含まない）にレイが当たるか。結果は raycaster.intersectObject(mesh, false) の有無と一致する。
 * @param mesh メッシュ
 * @param raycaster レイキャスター
 * @param hits 交差の作業用配列（呼び出しのたびに空にする）
 * @returns 当たれば true
 */
export function meshHitsRay(mesh: THREE.Mesh, raycaster: THREE.Raycaster, hits: THREE.Intersection[]): boolean {
  hits.length = 0;
  if (!canSplit(mesh)) {
    raycaster.intersectObject(mesh, false, hits);
    return hits.length > 0;
  }
  if (!mesh.layers.test(raycaster.layers) || !reachesBoundingSphere(mesh, raycaster)) return false;
  const { boxes } = getBlocks(mesh.geometry);
  localRayTmp.copy(raycaster.ray).applyMatrix4(inverseTmp.copy(mesh.matrixWorld).invert());
  for (let block = 0; block * BOX_STRIDE < boxes.length; block++) {
    const o = block * BOX_STRIDE;
    boxTmp.min.fromArray(boxes, o);
    boxTmp.max.fromArray(boxes, o + 3);
    if (localRayTmp.intersectsBox(boxTmp) && hitsBlock(mesh, raycaster, block, hits)) return true;
  }
  return false;
}
