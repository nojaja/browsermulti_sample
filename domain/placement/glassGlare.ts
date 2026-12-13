import { buildingShadowCasters, type ShadowSunLike } from './projectedShadow';
import type { ProceduralBuildingDescriptor } from './proceduralStructures';
import { buildingFloors } from './roofRings';

/**
 * 窓ガラスの照り返し（visual_update_daytime_tokyo_spec §7.3）
 *
 * オフィス・高層（10 階以上）の建物の、太陽側の壁面のガラスが日光を鏡のように反射して、壁の前の路面に落とす明るいパッチ。
 * 太陽光の水平成分（影の向き）を壁面で鏡映した向きへ、高さ × 影の長さの距離に落ちる
 * （投影影と同じ太陽の仰角）。階ごとの窓の帯を 1 枚の平行四辺形にし、階の境目（腰壁・梁）は暗いままにして縞を作る。
 * 時刻で太陽が動くため、全ての壁の帯を作り、落ちる位置と光るかどうかは描画時に今の太陽で決める（§10.6）。
 */

/** 照り返しを落とす高層の最低階数 */
export const GLARE_MIN_FLOORS = 10;
/** 照り返しを作る階数の上限（低層階から。上の階ほど遠くへ落ちて他の建物と重なるため） */
export const GLARE_MAX_FLOORS = 6;
/** 階の高さに対する窓の帯の下端・上端の割合（腰壁と梁の部分は照り返さない） */
export const GLARE_WINDOW_FROM = 0.25;
export const GLARE_WINDOW_TO = 0.85;
/** 太陽側の壁とみなす、壁の外向き法線と太陽の水平方向の内積（この間で 0 → 1 に滑らかに光る） */
export const GLARE_MIN_FACING = 0.25;
export const GLARE_FULL_FACING = 0.45;
/** 照り返しの不透明度の範囲（建物ごとに決定論的に選ぶ） */
export const GLARE_OPACITY_MIN = 0.06;
export const GLARE_OPACITY_MAX = 0.1;
/** 帯の遠い側（壁から離れた縁）の不透明度の割合（壁際から遠くへ薄くして、白い路面標示と見分ける） */
export const GLARE_FAR_FADE = 0.35;
/** 最も上の階の帯の不透明度の割合（低層階 1 から上の階ほど薄くする） */
export const GLARE_TOP_FLOOR_FADE = 0.5;
/** 壁の両端の柱の幅 [m]（照り返さない） */
const GLARE_CORNER_INSET = 0.3;
/** 照り返しを作る壁の最短の長さ [m] */
const GLARE_MIN_WALL = 2;

export type Vec2 = [number, number];

/** 照り返しの帯 1 枚（壁 1 面の 1 階分。落ちる位置は太陽で決まる） */
export interface GlassGlareQuad {
  /** 壁の上の 2 点（柱を除いた壁の両端。ワールド XY） */
  wall: [Vec2, Vec2];
  /** 窓の帯の下端・上端の高さ（地面から）[m] */
  z0: number;
  z1: number;
  /** 壁の外向きの単位法線 */
  normal: Vec2;
  /** 壁側の縁の不透明度 */
  opacity: number;
  /** 遠い側の縁の不透明度 */
  farOpacity: number;
}

/**
 * 0〜1 のなめらかな段差（GLSL と同じ）
 * @param e0 0 になる値
 * @param e1 1 になる値
 * @param x 値
 * @returns 0〜1
 */
function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/**
 * 太陽側の壁だけ光らせる係数（影の向き d と外向き法線 n の内積 -d·n が 0.25 → 0.45 で 0 → 1。シェーダと同じ式）
 * @param normal 外向き法線
 * @param sun 今の太陽（影の向き）
 * @returns 0〜1
 */
export function glassGlareFacing(normal: Readonly<Vec2>, sun: ShadowSunLike): number {
  return smoothstep(GLARE_MIN_FACING, GLARE_FULL_FACING, -(sun.dirX * normal[0] + sun.dirY * normal[1]));
}

/**
 * 帯の 4 隅（壁側 2 点 → 遠い側 2 点）。影の向きを壁で鏡映した向きへ、高さ × 影の長さだけずらす（シェーダと同じ式）
 * @param q 帯
 * @param sun 今の太陽
 * @returns 4 隅
 */
export function glassGlareCorners(q: GlassGlareQuad, sun: ShadowSunLike): Array<[number, number]> {
  const n = q.normal;
  const dn = sun.dirX * n[0] + sun.dirY * n[1];
  const rx = sun.dirX - 2 * dn * n[0];
  const ry = sun.dirY - 2 * dn * n[1];
  const l0 = q.z0 * sun.lengthPerMeter;
  const l1 = q.z1 * sun.lengthPerMeter;
  const [a, b] = q.wall;
  return [
    [a[0] + rx * l0, a[1] + ry * l0],
    [b[0] + rx * l0, b[1] + ry * l0],
    [b[0] + rx * l1, b[1] + ry * l1],
    [a[0] + rx * l1, a[1] + ry * l1],
  ];
}

/**
 * 照り返しを落とす建物か（オフィス、または 10 階以上）
 * @param b 建物記述子
 * @returns 対象なら true
 */
export function isGlassGlareBuilding(b: ProceduralBuildingDescriptor): boolean {
  return b.kind === 'office_building' || buildingFloors(b) >= GLARE_MIN_FLOORS;
}

/**
 * 建物ごとの照り返しの不透明度（位置から決定論的に 0.06〜0.1）
 * @param b 建物記述子
 * @returns 不透明度
 */
export function glassGlareOpacity(b: ProceduralBuildingDescriptor): number {
  let h = (Math.imul(Math.round(b.x * 10), 73856093) ^ Math.imul(Math.round(b.y * 10), 19349663)) | 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h ^= h >>> 13;
  const r = (h >>> 0) / 4294967296;
  return GLARE_OPACITY_MIN + (GLARE_OPACITY_MAX - GLARE_OPACITY_MIN) * r;
}

/**
 * 低層階から GLARE_MAX_FLOORS 階分の窓の帯の高さ（地面からの下端・上端 [m]）
 * @param b 建物記述子
 * @returns 階ごとの [下端, 上端]
 */
export function glassGlareWindowBands(b: ProceduralBuildingDescriptor): Array<[number, number]> {
  const bands: Array<[number, number]> = [];
  for (const l of b.layers) {
    if (l.role !== 'ground' && l.role !== 'lower' && l.role !== 'mid') continue;
    const n = Math.max(1, l.repeatY);
    const fh = l.height / n;
    for (let k = 0; k < n && bands.length < GLARE_MAX_FLOORS; k++) {
      const z = l.zBottom - b.baseZ + k * fh;
      bands.push([z + fh * GLARE_WINDOW_FROM, z + fh * GLARE_WINDOW_TO]);
    }
  }
  return bands.sort((p, q) => p[0] - q[0]).slice(0, GLARE_MAX_FLOORS);
}

/**
 * 多角形の重心（頂点の平均）
 * @param poly 多角形
 * @returns 重心
 */
function centroid(poly: ReadonlyArray<Vec2>): Vec2 {
  let x = 0;
  let y = 0;
  for (const p of poly) {
    x += p[0];
    y += p[1];
  }
  return [x / poly.length, y / poly.length];
}

/**
 * 壁 a→b の外向きの単位法線
 * @param a 壁の始点
 * @param b 壁の終点
 * @param c 多角形の重心
 * @returns 外向き法線（長さ 0 の壁は null）
 */
function outwardNormal(a: Vec2, b: Vec2, c: Vec2): Vec2 | null {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return null;
  let nx = dy / len;
  let ny = -dx / len;
  if (nx * ((a[0] + b[0]) / 2 - c[0]) + ny * ((a[1] + b[1]) / 2 - c[1]) < 0) {
    nx = -nx;
    ny = -ny;
  }
  return [nx, ny];
}

/**
 * 階ごとの不透明度の割合（低層階 1 → 最も上の階 GLARE_TOP_FLOOR_FADE）
 * @param k 低い方からの階の番号（0 始まり）
 * @param count 帯の数
 * @returns 割合
 */
export function floorFade(k: number, count: number): number {
  return count <= 1 ? 1 : 1 - ((1 - GLARE_TOP_FLOOR_FADE) * k) / (count - 1);
}

/**
 * 壁 1 面の照り返しの平行四辺形（階ごと）を out に積む
 * @param a 壁の始点
 * @param b 壁の終点
 * @param n 外向き法線
 * @param bands 窓の帯の高さ
 * @param opacity 建物の不透明度（低層階の壁際の値）
 * @param out 出力先
 */
function pushWallGlare(
  a: Vec2,
  b: Vec2,
  n: Vec2,
  bands: ReadonlyArray<[number, number]>,
  opacity: number,
  out: GlassGlareQuad[],
): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < GLARE_MIN_WALL) return;
  const ux = (b[0] - a[0]) / len;
  const uy = (b[1] - a[1]) / len;
  const a2: Vec2 = [a[0] + ux * GLARE_CORNER_INSET, a[1] + uy * GLARE_CORNER_INSET];
  const b2: Vec2 = [b[0] - ux * GLARE_CORNER_INSET, b[1] - uy * GLARE_CORNER_INSET];
  for (let k = 0; k < bands.length; k++) {
    const [z0, z1] = bands[k];
    const near = opacity * floorFade(k, bands.length);
    out.push({ wall: [a2, b2], z0, z1, normal: [n[0], n[1]], opacity: near, farOpacity: near * GLARE_FAR_FADE });
  }
}

/**
 * 建物の照り返しの帯（全ての壁・階ごと。光る壁と落ちる位置は描画時に今の太陽で決める）
 * @param b 建物記述子
 * @returns 帯の列（対象外の建物は空）
 */
export function planGlassGlare(b: ProceduralBuildingDescriptor): GlassGlareQuad[] {
  if (!isGlassGlareBuilding(b)) return [];
  const bands = glassGlareWindowBands(b);
  if (bands.length === 0) return [];
  const opacity = glassGlareOpacity(b);
  const out: GlassGlareQuad[] = [];
  for (const caster of buildingShadowCasters(b)) {
    const poly = caster.polygon;
    const c = centroid(poly);
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const e = poly[(i + 1) % poly.length];
      const n = outwardNormal(a, e, c);
      if (!n) continue;
      pushWallGlare(a, e, n, bands, opacity, out);
    }
  }
  return out;
}
