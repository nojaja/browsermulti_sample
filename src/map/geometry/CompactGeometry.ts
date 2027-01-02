/**
 * 静的なメッシュの頂点データを小さくする（スマホのメモリ不足の対策）
 *
 * 建物などのメッシュは三角形ごとに頂点を並べて作るため、四角形 1 枚が 6 頂点になり、法線と色も小数で持っている。
 * 作り終えたあとにここで、同じ頂点をまとめて添字で引く形にし、法線を 8bit、色を 16bit にする。
 * 形・色・描く順番は変えない。
 */

import * as THREE from 'three';

/** 16bit の添字で指せる頂点の数 */
const UINT16_VERTEX_LIMIT = 65536;

/** 計算の丸めで範囲をわずかに外れた値を、範囲内と見なす幅 */
const ROUNDING_MARGIN = 1e-4;

/** 色を持つ頂点属性（後の 2 つは、境界の地面の芝と舗装。GroundEdgeMesh.ts） */
const COLOR_ATTRIBUTES = ['color', 'aParkColor', 'aPlazaColor'] as const;

/** 通常の配列で持つ頂点属性 */
type PlainAttribute = THREE.BufferAttribute;

/**
 * 頂点属性の一覧（別々の配列で持つものだけのときに返す）
 * @param geometry ジオメトリ
 * @returns 頂点属性（まとめた配列を使うものが混ざるなら null）
 */
function plainAttributes(geometry: THREE.BufferGeometry): PlainAttribute[] | null {
  const attributes = Object.values(geometry.attributes);
  return attributes.every((a) => a instanceof THREE.BufferAttribute) ? (attributes as PlainAttribute[]) : null;
}

/**
 * 2 つの頂点が、すべての属性で同じか
 * @param attributes 頂点属性
 * @param a 頂点の番号
 * @param b 頂点の番号
 * @returns 同じなら true
 */
function isSameVertex(attributes: readonly PlainAttribute[], a: number, b: number): boolean {
  for (const { array, itemSize } of attributes) {
    for (let k = 0; k < itemSize; k++) if (array[a * itemSize + k] !== array[b * itemSize + k]) return false;
  }
  return true;
}

/**
 * 位置から、同じ頂点を探す表の行を決める
 * @param position 頂点の位置
 * @param v 頂点の番号
 * @param mask 表の行数 - 1（行数は 2 のべき乗）
 * @returns 行の番号
 */
function hashPosition(position: PlainAttribute, v: number, mask: number): number {
  let hash = 0;
  for (let k = 0; k < position.itemSize; k++) {
    // 1/1024 m 刻みの整数にして混ぜる（同じ位置なら必ず同じ値になればよい）
    hash = Math.imul(hash ^ Math.round(position.array[v * position.itemSize + k] * 1024), 0x9e3779b1);
    hash ^= hash >>> 15;
  }
  return hash & mask;
}

/**
 * すべての属性が同じ頂点をまとめたときの、残す頂点と添字を求める
 * @param attributes 頂点属性
 * @param position 頂点の位置
 * @returns 残す頂点の元の番号と、元の頂点ごとの新しい番号
 */
function planSharedVertices(
  attributes: readonly PlainAttribute[],
  position: PlainAttribute,
): { kept: Uint32Array; index: Uint32Array } {
  const { count } = position;
  const rows = 2 ** Math.ceil(Math.log2(count + 1));
  // 行ごとの最後の頂点と、同じ行の 1 つ前の頂点（どちらも新しい番号 + 1。0 = 無し）
  const last = new Uint32Array(rows);
  const previous = new Uint32Array(count + 1);
  const kept = new Uint32Array(count);
  const index = new Uint32Array(count);
  let keptCount = 0;
  for (let v = 0; v < count; v++) {
    const row = hashPosition(position, v, rows - 1);
    let found = last[row];
    while (found > 0 && !isSameVertex(attributes, kept[found - 1], v)) found = previous[found];
    if (found === 0) {
      kept[keptCount++] = v;
      found = keptCount;
      previous[found] = last[row];
      last[row] = found;
    }
    index[v] = found - 1;
  }
  return { kept: kept.slice(0, keptCount), index };
}

/**
 * 残す頂点だけの頂点属性を作る
 * @param source 元の頂点属性
 * @param kept 残す頂点の番号
 * @returns 頂点属性
 */
function pickVertices(source: PlainAttribute, kept: Uint32Array): PlainAttribute {
  const { array, itemSize } = source;
  const picked = new (array.constructor as new (length: number) => THREE.TypedArray)(kept.length * itemSize);
  kept.forEach((v, i) => {
    for (let k = 0; k < itemSize; k++) picked[i * itemSize + k] = array[v * itemSize + k];
  });
  return new THREE.BufferAttribute(picked, itemSize, source.normalized);
}

/**
 * 同じ頂点をまとめ、添字で引く形にする（既に添字があるもの・重なりの無いものはそのまま）
 * @param geometry ジオメトリ（書き換える）
 */
function shareVertices(geometry: THREE.BufferGeometry): void {
  const attributes = plainAttributes(geometry);
  if (geometry.index || !attributes) return;
  const { kept, index } = planSharedVertices(attributes, geometry.getAttribute('position') as PlainAttribute);
  if (kept.length === index.length) return;
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    geometry.setAttribute(name, pickVertices(attribute as PlainAttribute, kept));
  }
  const indexArray = kept.length <= UINT16_VERTEX_LIMIT ? new Uint16Array(index) : index;
  geometry.setIndex(new THREE.BufferAttribute(indexArray, 1));
}

/**
 * すべての値が範囲に収まるか
 * @param values 値
 * @param min 最小の値
 * @param max 最大の値
 * @returns 収まるなら true
 */
function isWithin(values: ArrayLike<number>, min: number, max: number): boolean {
  for (let i = 0; i < values.length; i++) if (values[i] < min || values[i] > max) return false;
  return true;
}

/**
 * 3 成分の小数の頂点属性を、4 成分分の間隔に並べた整数へ置き換える
 * （GPU は 4 バイト単位にそろわない配列を内部で作り直すため、使わない成分を挟む）
 * @param geometry ジオメトリ（書き換える）
 * @param name 頂点属性の名前
 * @param min 置き換えられる最小の値（これより小さい値があれば置き換えない）
 * @param allocate 整数の配列の確保
 */
function quantizeAttribute(
  geometry: THREE.BufferGeometry,
  name: string,
  min: number,
  allocate: (length: number) => Int8Array | Uint16Array,
): void {
  const source = geometry.getAttribute(name) as THREE.BufferAttribute | undefined;
  if (!source || source.itemSize !== 3 || !(source.array instanceof Float32Array)) return;
  // 1 を超える色（光らせる面など）と、長さ 1 でない法線は、整数にすると値が変わる
  if (!isWithin(source.array, min - ROUNDING_MARGIN, 1 + ROUNDING_MARGIN)) return;
  const packed = allocate(source.count * 4);
  const scale = THREE.MathUtils.normalize(1, packed);
  for (let v = 0; v < source.count; v++) {
    for (let k = 0; k < 3; k++) {
      packed[v * 4 + k] = Math.round(Math.max(min, Math.min(1, source.array[v * 3 + k])) * scale);
    }
  }
  geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(packed, 4), 3, 0, true));
}

/**
 * オブジェクト配下の静的なメッシュの頂点データを小さくする（インスタンス描画の形は元から小さいため対象外）
 * @param root 対象（書き換える）
 */
export function compactStaticGeometry(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as Partial<THREE.InstancedMesh>;
    if (!mesh.geometry?.getAttribute('position') || mesh.isInstancedMesh) return;
    shareVertices(mesh.geometry);
    quantizeAttribute(mesh.geometry, 'normal', -1, (length) => new Int8Array(length));
    for (const name of COLOR_ATTRIBUTES) quantizeAttribute(mesh.geometry, name, 0, (length) => new Uint16Array(length));
  });
}
