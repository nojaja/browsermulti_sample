import * as THREE from 'three';
import { ROAD_BASE_COLOR_HEX, SIDEWALK_BASE_COLOR_HEX } from '../../domain/road/roadMarkings';
import { applyRoadDetail, type RoadDetailOptions } from '../shaders/RoadDetailShader';

const roadEdges = new WeakMap<THREE.Material, Set<string>>();

/**
 * 車道と歩道の同じ頂点を探す。チャンク分割の前後で一致するよう水平座標を mm に丸める。
 * @param v 座標列
 * @param i 頂点の先頭
 * @returns 水平位置のキー
 */
function edgeKey(v: Float32Array, i: number): string {
  return Math.round(v[i] * 1000) + ',' + Math.round(v[i + 2] * 1000);
}

/**
 * 車道に接する歩道の辺だけに縁石色を付けるための補間値を設定する。
 * @param geo 歩道の形状
 * @param material 歩道材質
 * @param verts チャンクの頂点
 */
export function markSidewalkEdges(geo: THREE.BufferGeometry, material: THREE.Material, verts: Float32Array): void {
  const edges = roadEdges.get(material);
  if (!edges) return;
  const mask = new Uint8Array(verts.length / 3);
  for (let i = 0; i < verts.length; i += 3) mask[i / 3] = edges.has(edgeKey(verts, i)) ? 1 : 0;
  geo.setAttribute('curbEdge', new THREE.BufferAttribute(mask, 1));
}

/**
 * 路面の層の組み立て（visual_update_daytime_tokyo.md §4.1〜§4.4）
 *
 * ドメインが出した白い標示・色付き層・植栽帯を、機能フラグに応じて既存の路面標示メッシュと 1 つの色付き層へ結合する。
 * チャンクあたりのメッシュは色付き層の 1 つだけ増える（§2.2 ドローコールを増やさない）。
 */

/** 路面の描画オプション（省略時はすべて無効 = 従来の描画） */
export interface RoadSurfaceOptions {
  /** 路面ディテール（粒・ムラ・きらめき） */
  detail?: RoadDetailOptions;
  /** 東京らしい路面標示・マンホール・黒ずみ・バス専用レーン */
  markings?: boolean;
  /** 中央分離帯の植栽 */
  medianPlanting?: boolean;
}

/** 結合の材料（シーン記述子の該当部分） */
export interface RoadLayerSource {
  decalVertices: Float32Array;
  markingVertices: Float32Array;
  tintVertices: Float32Array;
  tintColors: Float32Array;
  planterVertices: Float32Array;
  planterColors: Float32Array;
}

/** 結合結果 */
export interface RoadLayerArrays {
  /** 白い路面標示（従来の横断歩道・停止線 + 有効なら新しい標示） */
  decalVertices: Float32Array;
  /** 色付き層の三角形（[x, 高さ, y]） */
  tintVertices: Float32Array;
  /** 色付き層の頂点ごとの線形 RGB */
  tintColors: Float32Array;
}

/**
 * 配列を順につなぐ
 * @param parts 配列列
 * @returns つないだ配列
 */
function concatFloat32(parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/**
 * 機能フラグに応じて白い標示・色付き層・植栽帯を結合する
 * @param src シーン記述子の該当部分
 * @param options 路面の描画オプション
 * @returns 結合結果
 */
export function composeRoadLayerArrays(src: RoadLayerSource, options: RoadSurfaceOptions): RoadLayerArrays {
  const decals = [src.decalVertices];
  const tintV: Float32Array[] = [];
  const tintC: Float32Array[] = [];
  if (options.markings) {
    decals.push(src.markingVertices);
    tintV.push(src.tintVertices);
    tintC.push(src.tintColors);
  }
  if (options.medianPlanting) {
    tintV.push(src.planterVertices);
    tintC.push(src.planterColors);
  }
  return { decalVertices: concatFloat32(decals), tintVertices: concatFloat32(tintV), tintColors: concatFloat32(tintC) };
}

/** チャンクの一辺 [m] */
const CHUNK_SIZE_METERS = 200;

/**
 * ワールド座標からチャンク番号
 * @param coord 座標
 * @returns 番号
 */
function chunkIndex(coord: number): number {
  return Math.max(0, Math.floor(coord / CHUNK_SIZE_METERS));
}

/**
 * 頂点色付きの三角形列を、重心の属するチャンクごとに分ける（位置と色を同じ三角形単位で振り分ける）
 * @param verts 三角形頂点列（[x, 高さ, y]）
 * @param colors 頂点ごとの RGB（verts と同じ長さ）
 * @param filter 構築対象のチャンクキー集合（省略時は全チャンク）
 * @returns チャンクごとの頂点・色
 */
export function splitColoredTrianglesByChunk(
  verts: Float32Array,
  colors: Float32Array,
  filter?: Set<string>,
): Array<{ cx: number; cy: number; verts: Float32Array; colors: Float32Array }> {
  const buckets = new Map<string, { cx: number; cy: number; v: number[]; c: number[] }>();
  for (let i = 0; i + 8 < verts.length; i += 9) {
    const cx = chunkIndex((verts[i] + verts[i + 3] + verts[i + 6]) / 3);
    const cy = chunkIndex((verts[i + 2] + verts[i + 5] + verts[i + 8]) / 3);
    const key = `${cx},${cy}`;
    if (filter && !filter.has(key)) continue;
    const b = buckets.get(key) ?? { cx, cy, v: [], c: [] };
    if (!buckets.has(key)) buckets.set(key, b);
    for (let k = 0; k < 9; k++) {
      b.v.push(verts[i + k]);
      b.c.push(colors[i + k]);
    }
  }
  return [...buckets.values()].map((b) => ({
    cx: b.cx,
    cy: b.cy,
    verts: new Float32Array(b.v),
    colors: new Float32Array(b.c),
  }));
}

/**
 * 車道の頂点を、歩道のマテリアルごとに境界の判定用として覚える
 * @param materials 歩道のマテリアル
 * @param roadVertices 分割前の車道頂点
 */
function registerRoadEdges(materials: readonly THREE.Material[], roadVertices: Float32Array): void {
  const keys = new Set<string>();
  for (let i = 0; i < roadVertices.length; i += 3) keys.add(edgeKey(roadVertices, i));
  for (const material of materials) roadEdges.set(material, keys);
}

/**
 * 車道・歩道・色付き層のマテリアルを作り、路面ディテールを差し込む
 * @param detail 路面ディテール（省略時は差し込まない）
 * @param roadVertices 分割前の車道頂点。歩道との境界判定に用いる
 * @returns マテリアル
 */
export function createRoadLayerMaterials(
  detail: RoadDetailOptions | undefined,
  roadVertices?: Float32Array,
): {
  road: THREE.MeshLambertMaterial;
  sidewalk: THREE.MeshLambertMaterial;
  /** 高架の車道（透かしの種類が地上と違うので、マテリアルを分ける） */
  roadElevated: THREE.MeshLambertMaterial;
  /** 高架の歩道 */
  sidewalkElevated: THREE.MeshLambertMaterial;
  tint: THREE.MeshLambertMaterial;
} {
  const [road, roadElevated] = [0, 1].map(
    () => new THREE.MeshLambertMaterial({ color: ROAD_BASE_COLOR_HEX, side: THREE.DoubleSide }),
  );
  const [sidewalk, sidewalkElevated] = [0, 1].map(
    () =>
      new THREE.MeshLambertMaterial({
        color: SIDEWALK_BASE_COLOR_HEX,
        side: THREE.DoubleSide,
        polygonOffset: true,
        // 傾きに比例する補正は俯瞰時に 12mm 上の点字ブロックを覆う。
        polygonOffsetFactor: 0,
        polygonOffsetUnits: -1,
      }),
  );
  const tint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  if (detail) {
    if (roadVertices) registerRoadEdges([sidewalk, sidewalkElevated], roadVertices);
    for (const material of [road, roadElevated]) applyRoadDetail(material, { ...detail, asphalt: true });
    for (const material of [sidewalk, sidewalkElevated]) applyRoadDetail(material, { ...detail, tileGrid: true });
    applyRoadDetail(tint, detail);
  }
  return { road, sidewalk, roadElevated, sidewalkElevated, tint };
}
