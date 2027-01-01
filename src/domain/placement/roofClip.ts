import { signedArea } from '../math/bounds';
import { clipHalfPlane } from '../terrain/terrainDrape';

/** 屋上の平面座標 [x, y]。 */
export type Vec2 = [number, number];

/** 屋上の矩形（中心・半幅・向き。半幅 hx は向き (ux, uy) に沿う側。§10.6） */
export interface RoofClip {
  cx: number;
  cy: number;
  hx: number;
  hy: number;
  ux: number;
  uy: number;
}

/**
 * 反時計回りにそろえる
 * @param poly 多角形
 * @returns 反時計回りの多角形
 */
export function ccw(poly: ReadonlyArray<Vec2>): Vec2[] {
  return signedArea(poly) < 0 ? [...poly].reverse() : [...poly];
}

/**
 * 凸多角形 subject を凸多角形 clip で切り取る（Sutherland–Hodgman）
 * @param subject 切り取られる多角形
 * @param clip 切り取る凸多角形
 * @returns 重なる部分（無ければ空）
 */
export function clipConvex(subject: ReadonlyArray<Vec2>, clip: ReadonlyArray<Vec2>): Vec2[] {
  const c = ccw(clip);
  let out: Vec2[] = [...subject];
  for (let i = 0; i < c.length && out.length > 0; i++) {
    out = clipHalfPlane(out, c[i], c[(i + 1) % c.length], 1);
  }
  return out.length >= 3 ? out : [];
}

/**
 * 屋上の矩形（屋上の多角形の最も長い辺の向きの外接矩形を inset だけ内側へ縮めたもの。§10.6）
 * @param ring 屋上の多角形
 * @param inset 内側へ縮める量 [m]
 * @returns 矩形
 */
export function roofClipRect(ring: ReadonlyArray<Vec2>, inset: number): RoofClip {
  let ux = 1;
  let uy = 0;
  let best = -1;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len <= best + 1e-9) continue;
    best = len;
    ux = (b[0] - a[0]) / len;
    uy = (b[1] - a[1]) / len;
  }
  let u0 = Number.POSITIVE_INFINITY;
  let u1 = Number.NEGATIVE_INFINITY;
  let v0 = Number.POSITIVE_INFINITY;
  let v1 = Number.NEGATIVE_INFINITY;
  for (const [x, y] of ring) {
    const u = x * ux + y * uy;
    const v = -x * uy + y * ux;
    u0 = Math.min(u0, u);
    u1 = Math.max(u1, u);
    v0 = Math.min(v0, v);
    v1 = Math.max(v1, v);
  }
  const cu = (u0 + u1) / 2;
  const cv = (v0 + v1) / 2;
  return {
    cx: cu * ux - cv * uy,
    cy: cu * uy + cv * ux,
    hx: Math.max(0, (u1 - u0) / 2 - inset),
    hy: Math.max(0, (v1 - v0) / 2 - inset),
    ux,
    uy,
  };
}

/**
 * 点を屋上の矩形の中へ収める（頂点シェーダと同じ計算。§10.6）
 * @param x X
 * @param y Y
 * @param clip 屋上の矩形
 * @param out 書き込み先
 * @returns out
 */
export function clampToRoofClip(x: number, y: number, clip: Readonly<RoofClip>, out: Vec2 = [0, 0]): Vec2 {
  const dx = x - clip.cx;
  const dy = y - clip.cy;
  const u = Math.min(clip.hx, Math.max(-clip.hx, dx * clip.ux + dy * clip.uy));
  const v = Math.min(clip.hy, Math.max(-clip.hy, -dx * clip.uy + dy * clip.ux));
  out[0] = clip.cx + u * clip.ux - v * clip.uy;
  out[1] = clip.cy + u * clip.uy + v * clip.ux;
  return out;
}
