import { drapeTriangle } from '../terrain/terrainDrape';
import type { TerrainSurface } from '../terrain/terrainSurface';

/**
 * 路面標示（横断歩道の縞・停止線・スクランブル表示）のメッシュ（terrain_elevation_and_road_draping_spec §7）
 * 寸法は road_geometry_and_junction_spec §5（縞 2.4m × 0.48m・ピッチ 1.05m、停止線 0.45m × 幅）。
 */

type Vec2 = [number, number];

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
 */
export function emitDecalMesh(decals: DecalPlacement[], out: number[], drape?: TerrainSurface): void {
  for (const d of decals) {
    for (const [a, b, c, e] of decalQuads(d)) {
      if (drape) {
        drapeTriangle(drape, a, b, c, DECAL_SURFACE_OFFSET, out);
        drapeTriangle(drape, a, c, e, DECAL_SURFACE_OFFSET, out);
        continue;
      }
      const z = d.z + DECAL_SURFACE_OFFSET;
      out.push(a[0], z, a[1], b[0], z, b[1], c[0], z, c[1], a[0], z, a[1], c[0], z, c[1], e[0], z, e[1]);
    }
  }
}
