import * as THREE from 'three';
import { computeDeckShadeColors, createUnderDeckField } from '../../domain/road/viaductShade';
import {
  type ViaductDeckOutline,
  VIADUCT_BARRIER_HEIGHT,
  VIADUCT_DECK_THICKNESS,
} from '../../domain/road/viaductStructure';

type Point = [number, number, number];
/** 高架の両側に付ける鋼板の位置と線形色。 */
interface Steel {
  verts: number[];
  colors: number[];
}

/** 桁外側の縁。水平座標・路面標高に加えて外向きの単位ベクトルを持つ。 */
interface RailEdge {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
}

/**
 * 左右の床版の断面から法線を求め、曲がり角の前後で同じ端点を使う。
 * @param p 描画側の縁
 * @param q 反対の縁
 * @returns 桁の断面
 */
function section(p: Point, q: Point): RailEdge {
  const dx = p[0] - q[0],
    dy = p[1] - q[1];
  const len = Math.hypot(dx, dy) || 1;
  return { x: p[0], y: p[1], z: p[2], nx: dx / len, ny: dy / len };
}

/**
 * 張り出し量を指定し、鋼板を 2 三角形で組み立てる。
 * @param out 結合先
 * @param a 始断面
 * @param b 終断面
 * @param range 始点・終点の割合、下端・上端の高さ、外向き距離。側面は終点の距離も指定する
 * @param rgb 鋼材の色
 */
function plate(
  out: Steel,
  a: RailEdge,
  b: RailEdge,
  range: [number, number, number, number, number, number?],
  rgb: Point,
): void {
  const [from, to, bottom, top, depth, endDepth = depth] = range;
  for (const [i, end] of [false, true, true, false, true, false].entries()) {
    const t = end ? to : from;
    const offset = end ? endDepth : depth;
    const x = (a.x + a.nx * offset) * (1 - t) + (b.x + b.nx * offset) * t;
    const y = (a.y + a.ny * offset) * (1 - t) + (b.y + b.ny * offset) * t;
    const height = i === 0 || i === 1 || i === 3 ? bottom : top;
    out.verts.push(x, a.z + (b.z - a.z) * t + height, y);
    out.colors.push(...rgb);
  }
}

const WEB_DEPTH = 0.035;
const RIB_DEPTH = 0.105;
const RIB_PITCH = 2.4;
const RIB_WIDTH = 0.18;

/**
 * リブの正面と陰になる側面を組み立てる。分割点で途中までのリブを閉じず、次の区間に引き継ぐ。
 * @param out 合成先
 * @param a 始断面
 * @param b 終断面
 * @param start 区間内でのリブ始点の距離
 * @param length 区間長
 */
function rib(out: Steel, a: RailEdge, b: RailEdge, start: number, length: number): void {
  const low = 0.2 - VIADUCT_DECK_THICKNESS,
    high = VIADUCT_BARRIER_HEIGHT - 0.13;
  const from = Math.max(0, start / length),
    to = Math.min(1, (start + RIB_WIDTH) / length);
  if (to - from < 1e-9) return;
  plate(out, a, b, [from, to, low, high, RIB_DEPTH], [0.89, 0.99, 0.73]);
  if (start >= -1e-8) plate(out, a, b, [from, from, low, high, WEB_DEPTH, RIB_DEPTH], [0.35, 0.28, 0.18]);
  if (start + RIB_WIDTH <= length + 1e-8)
    plate(out, a, b, [to, to, low, high, RIB_DEPTH, WEB_DEPTH], [0.08, 0.16, 0.15]);
}

/**
 * 床版の外側だけに緑灰色の腹板、上下のフランジと縦補強板を付ける。
 * @param out 結合先
 * @param a 始点
 * @param b 終点
 * @param distance 起点からの弧長
 * @returns 終点までの弧長
 */
function span(out: Steel, a: RailEdge, b: RailEdge, distance: number): number {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (len < 0.001) return distance;
  const low = -VIADUCT_DECK_THICKNESS,
    high = VIADUCT_BARRIER_HEIGHT;
  plate(out, a, b, [0, 1, low, high, WEB_DEPTH], [0.29, 0.64, 0.51]);
  plate(out, a, b, [0, 1, low, low + 0.2, 0.11], [0.17, 0.21, 0.17]);
  plate(out, a, b, [0, 1, high - 0.36, high - 0.13, 0.055], [0.095, 0.24, 0.22]);
  plate(out, a, b, [0, 1, high - 0.13, high, 0.11], [0.79, 1.04, 0.9]);
  // 等間隔のリブを区間端で切り、次の区間で続きを描く。
  for (let n = Math.floor(distance / RIB_PITCH); n * RIB_PITCH < distance + len; n++) {
    rib(out, a, b, n * RIB_PITCH - distance, len);
  }
  return distance + len;
}

/**
 * 鉄道の両側の鋼材を既存の高架と同じ頂点列形式で作る。
 * @param decks 床版一覧
 * @returns 桁の頂点と色
 */
export function buildRailTrim(decks: readonly ViaductDeckOutline[]): Steel {
  const out: Steel = { verts: [], colors: [] };
  for (const { left, right, rail } of decks) {
    if (!rail) continue;
    for (const [edge, opposite] of [
      [left, right],
      [right, left],
    ]) {
      let distance = 0;
      for (let i = 1; i < Math.min(edge.length, opposite.length); i++) {
        distance = span(out, section(edge[i - 1], opposite[i - 1]), section(edge[i], opposite[i]), distance);
      }
    }
  }
  return out;
}

/**
 * 高架の陰影と鉄道桁を結合しチャンク分割時のドローコールを維持する。
 * @param vertices 元の構造物
 * @param decks 床版一覧
 * @returns 高架と桁の描画列
 */
export function viaductFinish(vertices: Float32Array, decks: readonly ViaductDeckOutline[]) {
  const trim = buildRailTrim(decks);
  const base = computeDeckShadeColors(vertices, createUnderDeckField(decks));
  if (!trim.verts.length) return { verts: vertices, colors: base };
  const verts = new Float32Array(vertices.length + trim.verts.length),
    colors = new Float32Array(verts.length);
  verts.set(vertices);
  verts.set(trim.verts, vertices.length);
  colors.set(base);
  colors.set(trim.colors, base.length);
  return { verts, colors };
}

/**
 * 各枕木の対角線の中点から材色を決め、チャンク境界の両側の三角形を同色にする。
 * @param vertices 枕木の三角形列
 * @returns 頂点色
 */
export function sleeperColors(vertices: Float32Array): Float32Array {
  const colors = new Float32Array(vertices.length);
  // 元の材質色を維持し、木材の明るさと色味は頂点側で調整する。
  const base = new THREE.Color(SLEEPER_BASE);
  const wood = new THREE.Color(0x644733);
  const gain = [wood.r / base.r, wood.g / base.g, wood.b / base.b];
  for (let i = 0; i < vertices.length; i += 9) {
    const [x, z] = diagonalSum(vertices, i);
    const seed = Math.imul(Math.round(x * 50), 73) ^ Math.imul(Math.round(z * 50), 151);
    const shade = 0.67 + (seed & 255) / 340;
    for (let j = 0; j < 9; j++) colors[i + j] = gain[j % 3] * shade;
  }
  return colors;
}

/**
 * 矩形の二つの三角形に共通する最長辺の両端の座標を合算する。
 * @param vertices 三角形列
 * @param i 三角形の先頭
 * @returns 対角線の座標和
 */
function diagonalSum(vertices: Float32Array, i: number): [number, number] {
  let longest = -1,
    x = 0,
    z = 0;
  for (let j = 0; j < 9; j += 3) {
    const a = i + j,
      b = i + ((j + 3) % 9);
    const dist = (vertices[a] - vertices[b]) ** 2 + (vertices[a + 2] - vertices[b + 2]) ** 2;
    if (dist <= longest) continue;
    longest = dist;
    x = vertices[a] + vertices[b];
    z = vertices[a + 2] + vertices[b + 2];
  }
  return [x, z];
}

const SLEEPER_BASE = 0x4a3328;

/** 枕木用の材質を作る。頂点の経年差を共通の木材色へ掛ける。
 * @returns 枕木の材質
 */
export function sleeperMaterial(): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({
    name: 'railSleepers',
    color: SLEEPER_BASE,
    vertexColors: true,
    side: THREE.DoubleSide,
  });
}
