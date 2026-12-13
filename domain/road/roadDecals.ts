import { drapeTriangle } from '../terrain/terrainDrape';
import type { TerrainSurface } from '../terrain/terrainSurface';

/**
 * 路面標示（横断歩道の縞・停止線・スクランブル表示）のメッシュ（terrain_elevation_and_road_draping_spec §7）
 * 寸法は road_geometry_and_junction_spec §5（縞 2.4m × 0.48m・ピッチ 1.05m、停止線 0.45m × 幅）。
 */

export type Vec2 = [number, number];

/** 路面標示の層オフセット（区画線 +0.15m より上） */
export const DECAL_SURFACE_OFFSET = 0.17;
const STRIPE_ALONG = 2.4;
const STRIPE_ACROSS = 0.48;
const STRIPE_PITCH = 1.05;
const STOP_LINE_ALONG = 0.45;
/** スクランブルの斜め横断歩道の縞の長さ（= 帯の幅）[m] */
const SCRAMBLE_STRIPE_ALONG = 2.6;
/** スクランブルの中心の塗らない正方形の、もう一方の帯からの余白 [m] */
const SCRAMBLE_CENTER_MARGIN = 0.25;

export interface DecalPlacement {
  kind: string;
  x: number;
  y: number;
  z: number;
  angle: number;
  width?: number;
}

/**
 * 配置 1 件を平面の四角形列へ展開する（u = angle 方向、v = その法線方向）
 * @param d 配置
 * @returns 四角形（4 頂点）の列
 */
export function decalQuads(d: DecalPlacement): Vec2[][] {
  if (d.kind === 'stop_line') return [placedRect(d, STOP_LINE_ALONG, d.width ?? 4, 0)];
  const scramble = d.kind === 'scramble_crosswalk';
  const along = scramble ? SCRAMBLE_STRIPE_ALONG : STRIPE_ALONG;
  // スクランブルの斜めの帯は直交するもう 1 本と中心で重なるので、その正方形（と余白）には縞を置かない
  const clear = scramble ? SCRAMBLE_STRIPE_ALONG / 2 + SCRAMBLE_CENTER_MARGIN + STRIPE_ACROSS / 2 : -1;
  const count = Math.max(3, Math.floor((d.width ?? 6) / STRIPE_PITCH));
  const out: Vec2[][] = [];
  for (let i = 0; i < count; i++) {
    const off = (i - (count - 1) / 2) * STRIPE_PITCH;
    if (Math.abs(off) >= clear) out.push(placedRect(d, along, STRIPE_ACROSS, off));
  }
  return out;
}

/**
 * 配置の中心・角度に置いた矩形
 * @param d 配置
 * @param along angle 方向の長さ
 * @param across 法線方向の幅
 * @param off 法線方向のずらし
 * @returns 4 頂点
 */
function placedRect(d: DecalPlacement, along: number, across: number, off: number): Vec2[] {
  const c = Math.cos(d.angle);
  const s = Math.sin(d.angle);
  const local: Vec2[] = [
    [-along / 2, off - across / 2],
    [along / 2, off - across / 2],
    [along / 2, off + across / 2],
    [-along / 2, off + across / 2],
  ];
  return local.map(([u, v]): Vec2 => [d.x + u * c - v * s, d.y + u * s + v * c]);
}

/**
 * 配置を三角形メッシュとして out へ積む。drape があれば地形に密着させ、無ければ配置の高さで水平に置く
 * @param decals 配置
 * @param out 出力先（[x, 高さ, y] の三角形列）
 * @param drape 密着させる地形表面
 * @param surfaceAt 頂点ごとの路面標高取得関数（drape 無し時に使用）
 */
/**
 * 路面標高関数に従ってデカール矩形1枚を出力する（中心・辺中点の凸膨らみ分を持ち上げて埋没を防ぐ）
 * @param a 頂点 A
 * @param b 頂点 B
 * @param c 頂点 C
 * @param e 頂点 E
 * @param surfaceAt 路面標高取得関数
 * @param out 出力先
 */
function emitSurfaceDecalQuad(
  a: Vec2,
  b: Vec2,
  c: Vec2,
  e: Vec2,
  surfaceAt: (p: Vec2) => number,
  out: number[],
): void {
  const za0 = surfaceAt(a) + DECAL_SURFACE_OFFSET;
  const zb0 = surfaceAt(b) + DECAL_SURFACE_OFFSET;
  const zc0 = surfaceAt(c) + DECAL_SURFACE_OFFSET;
  const ze0 = surfaceAt(e) + DECAL_SURFACE_OFFSET;
  const zm = surfaceAt([(a[0] + c[0]) * 0.5, (a[1] + c[1]) * 0.5]) + DECAL_SURFACE_OFFSET;
  const diagMin = Math.min((za0 + zc0) * 0.5, (zb0 + ze0) * 0.5);
  let lift = Math.max(0, zm - diagMin);
  const edges: Array<[Vec2, Vec2, number, number]> = [
    [a, b, za0, zb0],
    [b, c, zb0, zc0],
    [c, e, zc0, ze0],
    [e, a, ze0, za0],
  ];
  for (const [p0, p1, z0, z1] of edges) {
    const zMid = surfaceAt([(p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5]) + DECAL_SURFACE_OFFSET;
    lift = Math.max(lift, zMid - (z0 + z1) * 0.5);
  }
  const za = za0 + lift;
  const zb = zb0 + lift;
  const zc = zc0 + lift;
  const ze = ze0 + lift;
  out.push(a[0], za, a[1], b[0], zb, b[1], c[0], zc, c[1], a[0], za, a[1], c[0], zc, c[1], e[0], ze, e[1]);
}

/**
 * 配置を三角形メッシュとして out へ積む。drape があれば地形に密着させ、無ければ配置の高さで水平に置く
 * @param decals 配置
 * @param out 出力先（[x, 高さ, y] の三角形列）
 * @param drape 密着させる地形表面
 * @param surfaceAt 頂点ごとの路面標高取得関数（drape 無し時に使用）
 */
export function emitDecalMesh(
  decals: DecalPlacement[],
  out: number[],
  drape?: TerrainSurface,
  surfaceAt?: (p: Vec2) => number,
): void {
  for (const d of decals) {
    for (const [a, b, c, e] of decalQuads(d)) {
      if (drape) {
        drapeTriangle(drape, a, b, c, DECAL_SURFACE_OFFSET, out);
        drapeTriangle(drape, a, c, e, DECAL_SURFACE_OFFSET, out);
        continue;
      }
      if (surfaceAt) {
        emitSurfaceDecalQuad(a, b, c, e, surfaceAt, out);
        continue;
      }
      const z = d.z + DECAL_SURFACE_OFFSET;
      out.push(a[0], z, a[1], b[0], z, b[1], c[0], z, c[1], a[0], z, a[1], c[0], z, c[1], e[0], z, e[1]);
    }
  }
}
