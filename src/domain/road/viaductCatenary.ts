/**
 * 鉄道高架橋の門型架線柱・架線ビームの決定論的ジオメトリ生成
 *
 * 床版の外形（ViaductDeckOutline）に沿って一定間隔で左右の支柱・上部横梁・架線ワイヤー帯を
 * 三角形頂点配列として出力する。DOM / Three.js / Node.js API に依存しない。
 */

import { pushAxisBox, type ViaductDeckOutline } from './viaductStructure';

/** 門型架線柱の設置間隔 [m] */
export const CATENARY_PORTAL_INTERVAL = 24;
/** 支柱の高さ [m] */
export const CATENARY_POLE_HEIGHT = 6.2;
/** 支柱の幅 [m] */
const CATENARY_POLE_WIDTH = 0.4;
/** 上部横梁の厚み（高さ方向） [m] */
const CATENARY_BEAM_HEIGHT = 0.34;
/** 上部横梁の半奥行 [m] */
const CATENARY_BEAM_HALF_DEPTH = 0.18;
/** 架線（トロリ線表現）の半幅 [m] */
const CATENARY_WIRE_HALF_WIDTH = 0.08;
/** 架線の高さ [m] */
const CATENARY_WIRE_HEIGHT = 5.4;

/**
 * 2 点（p0 -> p1）を結ぶ直方体ビームを追加する（座標系: [x, z, y]）
 * @param out 出力配列
 * @param x0 始点 X
 * @param y0 始点 Y
 * @param z0 始点 Z（底面）
 * @param x1 終点 X
 * @param y1 終点 Y
 * @param z1 終点 Z（底面）
 * @param halfThick 半幅 [m]
 * @param height 高さ [m]
 */
function pushBeam(
  out: number[],
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  halfThick: number,
  height: number,
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) return;
  const nx = (-dy / len) * halfThick;
  const ny = (dx / len) * halfThick;
  const ax = x0 + nx;
  const ay = y0 + ny;
  const bx = x0 - nx;
  const by = y0 - ny;
  const cx = x1 + nx;
  const cy = y1 + ny;
  const ex = x1 - nx;
  const ey = y1 - ny;

  out.push(
    // 左側面
    ax,
    z0,
    ay,
    cx,
    z1,
    cy,
    cx,
    z1 + height,
    cy,
    ax,
    z0,
    ay,
    cx,
    z1 + height,
    cy,
    ax,
    z0 + height,
    ay,
    // 右側面
    ex,
    z1,
    ey,
    bx,
    z0,
    by,
    bx,
    z0 + height,
    by,
    ex,
    z1,
    ey,
    bx,
    z0 + height,
    by,
    ex,
    z1 + height,
    ey,
    // 上面
    ax,
    z0 + height,
    ay,
    cx,
    z1 + height,
    cy,
    ex,
    z1 + height,
    ey,
    ax,
    z0 + height,
    ay,
    ex,
    z1 + height,
    ey,
    bx,
    z0 + height,
    by,
    // 下面
    bx,
    z0,
    by,
    ex,
    z1,
    ey,
    cx,
    z1,
    cy,
    bx,
    z0,
    by,
    cx,
    z1,
    cy,
    ax,
    z0,
    ay,
  );
}

/**
 * 床版 1 本分の門型架線柱・架線ビーム・トロリ線を出力配列へ追加する
 * @param deck 高架床版の外形
 * @param out 頂点出力配列
 */
function emitDeckCatenary(deck: ViaductDeckOutline, out: number[]): void {
  const n = Math.min(deck.left.length, deck.right.length);
  if (n < 2) return;

  let distSincePortal = CATENARY_PORTAL_INTERVAL * 0.5;
  for (let i = 0; i + 1 < n; i++) {
    const l0 = deck.left[i];
    const l1 = deck.left[i + 1];
    const r0 = deck.right[i];
    const r1 = deck.right[i + 1];
    const mx0 = (l0[0] + r0[0]) * 0.5;
    const my0 = (l0[1] + r0[1]) * 0.5;
    const mz0 = (l0[2] + r0[2]) * 0.5;
    const mx1 = (l1[0] + r1[0]) * 0.5;
    const my1 = (l1[1] + r1[1]) * 0.5;
    const mz1 = (l1[2] + r1[2]) * 0.5;
    const segLen = Math.hypot(mx1 - mx0, my1 - my0);
    if (segLen < 1e-4) continue;

    // 複線分の架線（中央から左右に 2 本）
    const dx = (r0[0] - l0[0]) * 0.22;
    const dy = (r0[1] - l0[1]) * 0.22;
    pushBeam(
      out,
      mx0 - dx,
      my0 - dy,
      mz0 + CATENARY_WIRE_HEIGHT,
      mx1 - dx,
      my1 - dy,
      mz1 + CATENARY_WIRE_HEIGHT,
      CATENARY_WIRE_HALF_WIDTH,
      0.08,
    );
    pushBeam(
      out,
      mx0 + dx,
      my0 + dy,
      mz0 + CATENARY_WIRE_HEIGHT,
      mx1 + dx,
      my1 + dy,
      mz1 + CATENARY_WIRE_HEIGHT,
      CATENARY_WIRE_HALF_WIDTH,
      0.08,
    );

    distSincePortal += segLen;
    while (distSincePortal >= CATENARY_PORTAL_INTERVAL) {
      const t = Math.max(0, Math.min(1, 1 - (distSincePortal - CATENARY_PORTAL_INTERVAL) / segLen));
      const lx = l0[0] + (l1[0] - l0[0]) * t;
      const ly = l0[1] + (l1[1] - l0[1]) * t;
      const lz = l0[2] + (l1[2] - l0[2]) * t;
      const rx = r0[0] + (r1[0] - r0[0]) * t;
      const ry = r0[1] + (r1[1] - r0[1]) * t;
      const rz = r0[2] + (r1[2] - r0[2]) * t;

      pushAxisBox(out, lx, ly, CATENARY_POLE_WIDTH, CATENARY_POLE_WIDTH, lz, lz + CATENARY_POLE_HEIGHT);
      pushAxisBox(out, rx, ry, CATENARY_POLE_WIDTH, CATENARY_POLE_WIDTH, rz, rz + CATENARY_POLE_HEIGHT);
      pushBeam(
        out,
        lx,
        ly,
        lz + CATENARY_POLE_HEIGHT - CATENARY_BEAM_HEIGHT,
        rx,
        ry,
        rz + CATENARY_POLE_HEIGHT - CATENARY_BEAM_HEIGHT,
        CATENARY_BEAM_HALF_DEPTH,
        CATENARY_BEAM_HEIGHT,
      );
      distSincePortal -= CATENARY_PORTAL_INTERVAL;
    }
  }
}

/**
 * 高架床版の外形配列から門型架線柱・架線ビーム・トロリ線の三角形頂点配列を生成する
 * 架線は鉄道の床版（`rail: true`）にだけ張り、道路の高架・取付道路には張らない。
 * @param decks 高架床版の外形一覧
 * @returns 三角形頂点列（[x, 高さ, y]）
 */
export function buildViaductCatenaryVertices(decks: ReadonlyArray<ViaductDeckOutline>): Float32Array {
  const out: number[] = [];
  for (const deck of decks) {
    if (deck.rail) emitDeckCatenary(deck, out);
  }
  return new Float32Array(out);
}
