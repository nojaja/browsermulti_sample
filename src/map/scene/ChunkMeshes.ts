/**
 * 三角形・色・標高をチャンクへ分け、チャンクごとのメッシュとして加える
 */
import * as THREE from 'three';
import type { GroundHeightFn } from '../lighting/WorldShadowBuilder';
import { sleeperColors } from '../roads/RailFinish';
import type { SeeThroughKind } from '../shaders/SeeThroughShader';
import { markSidewalkEdges, splitColoredTrianglesByChunk } from '../surfaces/RoadSurfaceLayers';
import type { PopulateV3SceneOptions, V3ChunkRenderEntry } from './SceneTypes';

/**
 * チャンクバケット辞書またはエントリ辞書から (cx, cy) のレンダリングエントリを取得・作成する
 * @param entries エントリ辞書
 * @param worldGroup 親グループ
 * @param cx チャンク X
 * @param cy チャンク Y
 * @returns V3ChunkRenderEntry
 */
export function ensureChunkEntry(
  entries: Map<string, V3ChunkRenderEntry>,
  worldGroup: THREE.Group,
  cx: number,
  cy: number,
): V3ChunkRenderEntry {
  const key = `${cx},${cy}`;
  let entry = entries.get(key);
  if (!entry) {
    const group = new THREE.Group();
    worldGroup.add(group);
    entry = {
      cx,
      cy,
      centerX: (cx + 0.5) * CHUNK_SIZE_METERS,
      centerY: (cy + 0.5) * CHUNK_SIZE_METERS,
      group,
      grassGroup: null,
    };
    entries.set(key, entry);
  }
  return entry;
}

/** 1 三角形あたりの頂点配列の要素数（3 頂点 × xyz） */
const TRIANGLE_STRIDE = 9;

/**
 * 三角形頂点配列 (9要素/三角形) の各三角形の先頭オフセットを列挙する。
 * 比較で終端を判定するループを持たないため、変異で無限ループにならない。
 * @param verts 三角形頂点列
 * @returns 各三角形の先頭要素のオフセット（末尾の端数は含めない）
 */
export function triangleOffsets(verts: ArrayLike<number>): number[] {
  return strideOffsets(verts, TRIANGLE_STRIDE);
}

/**
 * 一定の要素数ごとに区切った各要素組の先頭オフセットを列挙する（末尾の端数は含めない）。
 * 比較で終端を判定するループを持たないため、変異で無限ループにならない。
 * @param values 数値列
 * @param stride 1 組あたりの要素数
 * @returns 各組の先頭要素のオフセット
 */
export function strideOffsets(values: ArrayLike<number>, stride: number): number[] {
  return Array.from({ length: Math.floor(values.length / stride) }, (_, k) => k * stride);
}

/**
 * 三角形頂点配列 (9要素/三角形) をチャンク (cx, cy) ごとに分割する
 * @param verts 三角形頂点列 ([x, y, z, ...])
 * @param heights 頂点ごとの影を落とす高さ（省略時は 0）
 * @returns チャンク座標と Float32Array のリスト
 */
export function splitTrianglesByChunk(
  verts: Float32Array,
  heights?: ArrayLike<number>,
): Array<{ cx: number; cy: number; verts: Float32Array; heights: Float32Array }> {
  const buckets = new Map<string, { cx: number; cy: number; arr: number[]; h: number[] }>();
  for (const i of triangleOffsets(verts)) {
    const cx = toChunkIdx((verts[i] + verts[i + 3] + verts[i + 6]) / 3);
    const cy = toChunkIdx((verts[i + 2] + verts[i + 5] + verts[i + 8]) / 3);
    const key = `${cx},${cy}`;
    let b = buckets.get(key);
    if (!b) {
      b = { cx, cy, arr: [], h: [] };
      buckets.set(key, b);
    }
    const v = i / 3;
    b.h.push(heights?.[v] ?? 0, heights?.[v + 1] ?? 0, heights?.[v + 2] ?? 0);
    b.arr.push(
      verts[i],
      verts[i + 1],
      verts[i + 2],
      verts[i + 3],
      verts[i + 4],
      verts[i + 5],
      verts[i + 6],
      verts[i + 7],
      verts[i + 8],
    );
  }
  const out: Array<{ cx: number; cy: number; verts: Float32Array; heights: Float32Array }> = [];
  for (const b of buckets.values()) {
    out.push({ cx: b.cx, cy: b.cy, verts: new Float32Array(b.arr), heights: new Float32Array(b.h) });
  }
  return out;
}

/**
 * 25m 連続スロープ＆崖地形メッシュ（標高に応じた頂点カラーで起伏を視認しやすくする）
 * @param worldGroup 追加先
 * @param terrainVertices チャンクごとの地形頂点
 * @param chunksX 横チャンク数
 * @param chunkEntries チャンクエントリ辞書
 */
export function addTerrainMeshes(
  worldGroup: THREE.Group,
  terrainVertices: Float32Array[],
  chunksX: number,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
): void {
  const terrainMat = createTerrainMaterial();
  terrainVertices.forEach((verts, idx) => {
    addTerrainChunkMesh(worldGroup, verts, terrainMat, idx % chunksX, Math.floor(idx / chunksX), chunkEntries);
  });
}

/**
 * 地形メッシュのマテリアル（頂点色・両面）
 * 公園パッド等の polygonOffset (+1, +1) より常に奥へ描画し、遠距離で下地地形が前面に出るのを防ぐ
 * @returns マテリアル
 */
export function createTerrainMaterial(): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  });
}

/**
 * 地形頂点の標高に応じた頂点カラー（低い所は暗い青緑、高い所は明るい色。-5m〜20m で線形）
 * @param verts 地形頂点（[x, 高さ, y]）
 * @returns 頂点ごとの線形 RGB
 */
export function terrainHeightColors(verts: Float32Array): Float32Array {
  const colors = new Float32Array(verts.length);
  for (const i of strideOffsets(verts, 3)) {
    const t = Math.max(0, Math.min(1, (verts[i + 1] + 5) / 25));
    colors[i] = 0.14 + t * 0.28;
    colors[i + 1] = 0.22 + t * 0.32;
    colors[i + 2] = 0.25 + t * 0.18;
  }
  return colors;
}

/**
 * 1 チャンク分の地形メッシュをチャンクエントリへ追加する（頂点が空なら何もしない）
 * @param worldGroup 追加先
 * @param verts 地形頂点（[x, 高さ, y]）
 * @param material 地形マテリアル
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param chunkEntries チャンクエントリ辞書
 */
export function addTerrainChunkMesh(
  worldGroup: THREE.Group,
  verts: Float32Array,
  material: THREE.Material,
  cx: number,
  cy: number,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
): void {
  if (verts.length === 0) return;
  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  tGeo.setAttribute('color', new THREE.BufferAttribute(terrainHeightColors(verts), 3));
  tGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(tGeo, material);
  terrainMesh.name = 'terrainMesh';
  terrainMesh.userData.noOcclusion = true;
  markSeeThroughKind(terrainMesh, 'ground');
  terrainMesh.userData.v3TerrainOrEnv = true;
  ensureChunkEntry(chunkEntries, worldGroup, cx, cy).group.add(terrainMesh);
}

/**
 * 三角形頂点列をチャンク分割してメッシュを追加する（空なら何もしない）
 * @param worldGroup 追加先
 * @param verts 三角形頂点（[x, 高さ, y]）
 * @param material マテリアル
 * @param chunkEntries チャンクエントリ辞書
 * @param userDataTag 任意の userData フラグ名
 * @param name メッシュ名（省略時は無名）
 * @param extraUserDataTag 追加の userData フラグ名（省略可）
 */
export function addChunkedTriangleMesh(
  worldGroup: THREE.Group,
  verts: Float32Array,
  material: THREE.Material,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  userDataTag?: string,
  name?: string,
  extraUserDataTag?: string,
): void {
  for (const part of splitTrianglesByChunk(verts)) {
    addSingleChunkMesh(
      ensureChunkEntry(chunkEntries, worldGroup, part.cx, part.cy).group,
      part.verts,
      material,
      undefined,
      userDataTag,
      name,
      extraUserDataTag,
    );
  }
}

/**
 * 道路・歩道の三角形列を「地上・スロープ面」と「高架面」に分離する
 * @param verts 三角形頂点列 ([x, y, z, ...])
 * @param groundAt 地面高さ取得関数
 * @param minElevatedHeight 高架とみなす地面からの最小高さ [m]
 * @param onGround 三角形ごとに、地上の道路の路面なら 1（急斜面で高く離れても高架にしない）
 * @returns 地上・スロープ頂点列と高架頂点列
 */
export function splitRoadTrianglesByElevation(
  verts: Float32Array,
  groundAt: GroundHeightFn,
  minElevatedHeight: number,
  onGround?: Uint8Array,
): { ground: Float32Array; elevated: Float32Array } {
  const ground: number[] = [];
  const elevated: number[] = [];
  for (const i of triangleOffsets(verts)) {
    const cx = (verts[i] + verts[i + 3] + verts[i + 6]) / 3;
    const cy = (verts[i + 1] + verts[i + 4] + verts[i + 7]) / 3;
    const cz = (verts[i + 2] + verts[i + 5] + verts[i + 8]) / 3;
    const isElevated = onGround?.[i / 9] !== 1 && cy - groundAt(cx, cz) >= minElevatedHeight;
    const target = isElevated ? elevated : ground;
    for (let k = 0; k < 9; k++) target.push(verts[i + k]);
  }
  return { ground: new Float32Array(ground), elevated: new Float32Array(elevated) };
}

/**
 * 路面の色付き層（黒ずみ・マンホール・バス専用レーン・植栽帯。visual_update_daytime_tokyo.md §4.4）をチャンクへ追加する
 * @param worldGroup 追加先
 * @param verts 三角形頂点
 * @param colors 頂点ごとの線形 RGB
 * @param material 頂点色のマテリアル
 * @param chunkEntries チャンクエントリ辞書
 */
export function addChunkedTintMesh(
  worldGroup: THREE.Group,
  verts: Float32Array,
  colors: Float32Array,
  material: THREE.Material,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
): void {
  for (const part of splitColoredTrianglesByChunk(verts, colors)) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(part.verts, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(part.colors, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = 'roadTint';
    mesh.userData.noOcclusion = true;
    ensureChunkEntry(chunkEntries, worldGroup, part.cx, part.cy).group.add(mesh);
  }
}

/** 頂点の無い三角形列（任意レイヤーが無いとき） */
export const EMPTY_VERTICES = new Float32Array(0);

const CHUNK_SIZE_METERS = 200;

/**
 * マップ全域から求め、チャンクの読み込みで使い回す物を作る範囲
 *
 * 逐次読込では、後から読み込むチャンクで作り直せないので、最初に全域分を作って待機へ回す。
 * これを通さずに `chunkKeysFilter` で絞ると、ゲーム本体でだけ、後から読み込んだチャンクの物が欠ける。
 * @param options 構築する範囲の指定
 * @returns 作るチャンク（undefined なら全域）
 */
export function reusableChunkFilter(options: PopulateV3SceneOptions): Set<string> | undefined {
  return options.enableStreamCache ? undefined : options.chunkKeysFilter;
}

/**
 * ワールド座標をチャンクインデックスへ変換する
 * @param coord ワールド座標 (m)
 * @returns チャンクインデックス
 */
export function toChunkIdx(coord: number): number {
  return Math.max(0, Math.floor(coord / CHUNK_SIZE_METERS));
}

/**
 * オブジェクトに透かし遮蔽判定除外フラグを付与して返す。
 * @param obj 対象オブジェクト
 * @returns 同じオブジェクト（null の場合は null）
 */
export function markNoOcclusion<T extends THREE.Object3D | null>(obj: T): T {
  if (obj) obj.userData.noOcclusion = true;
  return obj;
}

/**
 * 透かしの面の種類を付けて返す（graphics_shadow_and_occlusion §2.3）
 * @param obj 対象オブジェクト
 * @param kind 面の種類
 * @returns 同じオブジェクト（null の場合は null）
 */
export function markSeeThroughKind<T extends THREE.Object3D | null>(obj: T, kind: SeeThroughKind): T {
  if (obj) obj.userData.seeThroughKind = kind;
  return obj;
}

/**
 * 地面に貼り付く物として、遮蔽の判定から外し、坂道や段差で消えないようにする
 * @param obj 対象オブジェクト
 * @returns 同じオブジェクト（null の場合は null）
 */
export function markGround<T extends THREE.Object3D | null>(obj: T): T {
  return markSeeThroughKind(markNoOcclusion(obj), 'ground');
}

/**
 * 位置を持つ物をチャンクごとの一覧に足す
 * @param byChunk チャンクの鍵 → 一覧
 * @param item 物
 */
export function pushByChunk<T extends { x: number; y: number }>(byChunk: Map<string, T[]>, item: T): void {
  const key = `${toChunkIdx(item.x)},${toChunkIdx(item.y)}`;
  const list = byChunk.get(key);
  if (list) list.push(item);
  else byChunk.set(key, [item]);
}

/**
 * 単一チャンク頂点列からメッシュを構築してチャンクグループへ追加する
 * @param group 親チャンクグループ
 * @param verts 三角形頂点列
 * @param material マテリアル
 * @param colors 頂点カラー列（任意）
 * @param userDataTag 任意の userData フラグ名
 * @param name メッシュ名
 * @param extraUserDataTag 追加の userData フラグ名
 */
export function addSingleChunkMesh(
  group: THREE.Group,
  verts: Float32Array | undefined,
  material: THREE.Material,
  colors?: Float32Array,
  userDataTag?: string,
  name?: string,
  extraUserDataTag?: string,
): void {
  if (!verts || verts.length === 0) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  if (name === 'sidewalkSurface') markSidewalkEdges(geo, material, verts);
  if (material.name === 'railSleepers') geo.setAttribute('color', new THREE.BufferAttribute(sleeperColors(verts), 3));
  if (colors) geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  if (name) mesh.name = name;
  if (userDataTag) mesh.userData[userDataTag] = true;
  if (extraUserDataTag) mesh.userData[extraUserDataTag] = true;
  group.add(mesh);
}
