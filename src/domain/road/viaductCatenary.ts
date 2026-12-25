/**
 * 鉄道高架橋の門型架線柱・架線ビームの決定論的ジオメトリ生成
 *
 * 床版の外形（ViaductDeckOutline）に沿って一定間隔で左右の支柱・上部横梁・架線ワイヤー帯を
 * 三角形頂点配列として出力する。DOM / Three.js / Node.js API に依存しない。
 */

import { isInsideDeck } from './barrierOpenings';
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

/** 架線の厚み（高さ方向） [m] */
const CATENARY_WIRE_THICKNESS = 0.08;
/** 複線の架線 2 本の、中央からの距離の床版の幅に対する割合 */
const CATENARY_WIRE_OFFSET_RATIO = 0.22;

/** 位置 [x, y, 標高] */
type Point3 = readonly [number, number, number];

/**
 * 2 点の間を線形補間する
 * @param a 始点
 * @param b 終点
 * @param t 比率
 * @returns 補間点
 */
function mix(a: Point3, b: Point3, t: number): Point3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/**
 * 2 点を結ぶ直方体ビームを追加する（出力の座標系: [x, 標高, y]。両端の面は張らない）
 * @param out 出力配列
 * @param from 始点（底面）
 * @param to 終点（底面）
 * @param lift 両端を持ち上げる高さ [m]
 * @param halfThick 半幅 [m]
 * @param height 高さ [m]
 */
function pushBeam(out: number[], from: Point3, to: Point3, lift: number, halfThick: number, height: number): void {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) return;
  const nx = (-dy / len) * halfThick;
  const ny = (dx / len) * halfThick;
  const [left, right]: Array<[number, number]> = [
    [nx, ny],
    [-nx, -ny],
  ];
  /**
   * ビームの角
   * @param p 端の点
   * @param side 進行方向の左・右へのずれ
   * @param h 底面からの高さ
   * @returns [x, 標高, y]
   */
  const corner = (p: Point3, side: [number, number], h: number) => [p[0] + side[0], p[2] + lift + h, p[1] + side[1]];
  const [a, aTop, b, bTop] = [
    corner(from, left, 0),
    corner(from, left, height),
    corner(from, right, 0),
    corner(from, right, height),
  ];
  const [c, cTop, e, eTop] = [
    corner(to, left, 0),
    corner(to, left, height),
    corner(to, right, 0),
    corner(to, right, height),
  ];
  // 左側面・右側面・上面・下面
  for (const [p, q, r, s] of [
    [a, c, cTop, aTop],
    [e, b, bTop, eTop],
    [aTop, cTop, eTop, bTop],
    [b, e, c, a],
  ]) {
    out.push(...p, ...q, ...r, ...p, ...r, ...s);
  }
}

/**
 * 門型架線柱（左右の支柱と上部横梁）を 1 基追加する
 * @param out 出力配列
 * @param left 左の支柱の足元
 * @param right 右の支柱の足元
 */
function pushPortal(out: number[], left: Point3, right: Point3): void {
  for (const [x, y, z] of [left, right]) {
    pushAxisBox(out, x, y, CATENARY_POLE_WIDTH, CATENARY_POLE_WIDTH, z, z + CATENARY_POLE_HEIGHT);
  }
  const lift = CATENARY_POLE_HEIGHT - CATENARY_BEAM_HEIGHT;
  pushBeam(out, left, right, lift, CATENARY_BEAM_HALF_DEPTH, CATENARY_BEAM_HEIGHT);
}

/**
 * 床版 1 本分の門型架線柱・架線ビーム・トロリ線を出力配列へ追加する
 * @param deck 高架床版の外形
 * @param out 頂点出力配列
 */
function emitDeckCatenary(deck: ViaductDeckOutline, out: number[]): void {
  const n = Math.min(deck.left.length, deck.right.length);
  let distSincePortal = CATENARY_PORTAL_INTERVAL * 0.5;
  for (let i = 0; i + 1 < n; i++) {
    const [l0, l1, r0, r1] = [deck.left[i], deck.left[i + 1], deck.right[i], deck.right[i + 1]];
    const from = mix(l0, r0, 0.5);
    const to = mix(l1, r1, 0.5);
    const segLen = Math.hypot(to[0] - from[0], to[1] - from[1]);

    // 複線分の架線（中央から左右に 2 本）
    for (const ratio of [-CATENARY_WIRE_OFFSET_RATIO, CATENARY_WIRE_OFFSET_RATIO]) {
      const dx = (r0[0] - l0[0]) * ratio;
      const dy = (r0[1] - l0[1]) * ratio;
      pushBeam(
        out,
        [from[0] + dx, from[1] + dy, from[2]],
        [to[0] + dx, to[1] + dy, to[2]],
        CATENARY_WIRE_HEIGHT,
        CATENARY_WIRE_HALF_WIDTH,
        CATENARY_WIRE_THICKNESS,
      );
    }

    distSincePortal += segLen;
    const portals = Math.floor(distSincePortal / CATENARY_PORTAL_INTERVAL);
    for (const k of Array.from({ length: portals }, (_, i) => i + 1)) {
      const t = 1 - (distSincePortal - k * CATENARY_PORTAL_INTERVAL) / segLen;
      const [x, y] = mix(from, to, t);
      if (deck.portalGaps?.some((gap) => isInsideDeck([x, y], gap))) continue;
      pushPortal(out, mix(l0, l1, t), mix(r0, r1, t));
    }
    distSincePortal %= CATENARY_PORTAL_INTERVAL;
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
