/**
 * 工事現場の描画（visual_update_daytime_tokyo_spec §9.2）
 *
 * カラーコーン・バリケード・仮囲いを、チャンクごとに 1 つの静的メッシュ（頂点カラー。日除けと同じマテリアル）にまとめる。
 * 小物の配置はドメイン（domain/road/constructionSites.ts）が決め、ここは形を書くだけ。
 */

import * as THREE from 'three';
import type { ShadowCaster } from '../../domain/placement/projectedShadow';
import type { ConstructionProp } from '../../domain/road/constructionSites';
import { pushQuad, type Sink, sinkToMesh } from './StreetDressingMesh';

type GroundFn = (x: number, y: number) => number;
type P3 = [number, number, number];

/** カラーコーンの高さ・底の半径・先の半径 [m] */
export const CONE_HEIGHT = 0.7;
const CONE_BASE_RADIUS = 0.17;
const CONE_TOP_RADIUS = 0.03;
/** カラーコーンの反射帯の高さの範囲 [m] */
const CONE_BAND = [0.3, 0.46] as const;
/** コーンの面の数 */
const CONE_SIDES = 6;
/** バリケードの板の下端・上端・脚の高さ [m] */
export const BARRICADE_BOARD_BOTTOM = 0.55;
export const BARRICADE_BOARD_TOP = 0.85;
/** バリケードの縞の幅 [m] */
const BARRICADE_STRIPE = 0.35;
/** 仮囲いの高さ・下の帯の高さ [m] */
export const HOARDING_HEIGHT = 1.8;
const HOARDING_BAND = 0.3;

const ORANGE = new THREE.Color(0xff6a13);
const WHITE = new THREE.Color(0xf2f2ee);
const YELLOW = new THREE.Color(0xf6c90e);
const BLACK = new THREE.Color(0x202020);
const LEG_GRAY = new THREE.Color(0x707070);
const HOARD_WHITE = new THREE.Color(0xe8ebee);
const HOARD_BLUE = new THREE.Color(0x2350a8);
const DIRT = new THREE.Color(0x8a7360);

/**
 * 角錐台の側面を書く
 * @param sink 書き込み先
 * @param x 中心 X
 * @param y 中心 Y
 * @param z0 下端の高さ
 * @param z1 上端の高さ
 * @param r0 下端の半径
 * @param r1 上端の半径
 * @param color 色
 */
function pushFrustum(
  sink: Sink,
  x: number,
  y: number,
  z0: number,
  z1: number,
  r0: number,
  r1: number,
  color: THREE.Color,
): void {
  for (let i = 0; i < CONE_SIDES; i++) {
    const a0 = (i / CONE_SIDES) * Math.PI * 2;
    const a1 = ((i + 1) / CONE_SIDES) * Math.PI * 2;
    /**
     * 円周上の点
     * @param a 角度
     * @param r 半径
     * @param z 高さ
     * @returns 点
     */
    const p = (a: number, r: number, z: number): P3 => [x + Math.cos(a) * r, y + Math.sin(a) * r, z];
    pushQuad(sink, p(a0, r0, z0), p(a1, r0, z0), p(a1, r1, z1), p(a0, r1, z1), color);
  }
}

/**
 * カラーコーン（オレンジの円錐に白い反射帯）
 * @param sink 書き込み先
 * @param p 小物
 * @param z 足元の高さ
 */
function pushCone(sink: Sink, p: ConstructionProp, z: number): void {
  /**
   * 高さ h のコーンの半径
   * @param h 高さ
   * @returns 半径
   */
  const r = (h: number) => CONE_BASE_RADIUS + (CONE_TOP_RADIUS - CONE_BASE_RADIUS) * (h / CONE_HEIGHT);
  const [b0, b1] = CONE_BAND;
  pushFrustum(sink, p.x, p.y, z, z + b0, r(0), r(b0), ORANGE);
  pushFrustum(sink, p.x, p.y, z + b0, z + b1, r(b0), r(b1), WHITE);
  pushFrustum(sink, p.x, p.y, z + b1, z + CONE_HEIGHT, r(b1), r(CONE_HEIGHT), ORANGE);
}

/**
 * 小物のローカル座標（along = 進行方向、across = 左法線方向）をワールドへ
 * @param p 小物
 * @param along 進行方向のずれ
 * @param across 横のずれ
 * @param z 高さ
 * @returns 点
 */
function local(p: ConstructionProp, along: number, across: number, z: number): P3 {
  const c = Math.cos(p.heading);
  const s = Math.sin(p.heading);
  return [p.x + c * along - s * across, p.y + s * along + c * across, z];
}

/**
 * バリケード（車線を横切る黄黒の縞の板と 2 本の脚）
 * @param sink 書き込み先
 * @param p 小物
 * @param z 足元の高さ
 */
function pushBarricade(sink: Sink, p: ConstructionProp, z: number): void {
  const half = p.width / 2;
  const stripes = Math.max(2, Math.round(p.width / BARRICADE_STRIPE));
  for (let i = 0; i < stripes; i++) {
    const a = -half + (p.width * i) / stripes;
    const b = -half + (p.width * (i + 1)) / stripes;
    const color = i % 2 === 0 ? YELLOW : BLACK;
    pushQuad(
      sink,
      local(p, 0, a, z + BARRICADE_BOARD_BOTTOM),
      local(p, 0, b, z + BARRICADE_BOARD_BOTTOM),
      local(p, 0, b, z + BARRICADE_BOARD_TOP),
      local(p, 0, a, z + BARRICADE_BOARD_TOP),
      color,
    );
  }
  for (const across of [-half + 0.1, half - 0.1]) {
    pushQuad(
      sink,
      local(p, -p.length / 2, across, z),
      local(p, p.length / 2, across, z),
      local(p, 0.03, across, z + BARRICADE_BOARD_TOP),
      local(p, -0.03, across, z + BARRICADE_BOARD_TOP),
      LEG_GRAY,
    );
  }
}

/**
 * 仮囲い（白い板の 4 面と青い下の帯、中は土の地面）
 * @param sink 書き込み先
 * @param p 小物
 * @param z 足元の高さ
 */
function pushHoarding(sink: Sink, p: ConstructionProp, z: number): void {
  const l = p.length / 2;
  const w = p.width / 2;
  const corners: Array<[number, number]> = [
    [-l, -w],
    [l, -w],
    [l, w],
    [-l, w],
  ];
  for (let i = 0; i < 4; i++) {
    const [a0, c0] = corners[i];
    const [a1, c1] = corners[(i + 1) % 4];
    /**
     * 1 面の壁の帯を書く
     * @param h0 下端の高さ
     * @param h1 上端の高さ
     * @param color 色
     * @returns なし
     */
    const wall = (h0: number, h1: number, color: THREE.Color) =>
      pushQuad(
        sink,
        local(p, a0, c0, z + h0),
        local(p, a1, c1, z + h0),
        local(p, a1, c1, z + h1),
        local(p, a0, c0, z + h1),
        color,
      );
    wall(0, HOARDING_BAND, HOARD_BLUE);
    wall(HOARDING_BAND, HOARDING_HEIGHT, HOARD_WHITE);
  }
  pushQuad(
    sink,
    local(p, -l, -w, z + 0.03),
    local(p, l, -w, z + 0.03),
    local(p, l, w, z + 0.03),
    local(p, -l, w, z + 0.03),
    DIRT,
  );
}

/**
 * 工事現場の小物の静的メッシュ（チャンクに 1 つ）
 * @param props 小物
 * @param groundAt 路面の高さ
 * @returns メッシュ（小物が無ければ null）
 */
export function buildConstructionMesh(props: readonly ConstructionProp[], groundAt: GroundFn): THREE.Mesh | null {
  if (props.length === 0) return null;
  const sink: Sink = { pos: [], col: [] };
  for (const p of props) {
    const z = groundAt(p.x, p.y);
    if (p.kind === 'cone') pushCone(sink, p, z);
    else if (p.kind === 'barricade') pushBarricade(sink, p, z);
    else pushHoarding(sink, p, z);
  }
  return sinkToMesh(sink, 'constructionSite');
}

/**
 * 工事現場の小物の影を落とす物体（仮囲いは箱、バリケードは宙に浮いた板、コーンは小さな四角）
 * @param p 小物
 * @returns 影を落とす物体
 */
export function constructionShadowCaster(p: ConstructionProp): ShadowCaster {
  /**
   * 小物の向きの矩形
   * @param l 進行方向の半分の長さ
   * @param w 横の半分の幅
   * @returns 多角形
   */
  const rect = (l: number, w: number): Array<[number, number]> =>
    [
      [-l, -w],
      [l, -w],
      [l, w],
      [-l, w],
    ].map(([a, c]) => {
      const q = local(p, a, c, 0);
      return [q[0], q[1]] as [number, number];
    });
  if (p.kind === 'hoarding') return { polygon: rect(p.length / 2, p.width / 2), height: HOARDING_HEIGHT };
  if (p.kind === 'barricade') {
    return { polygon: rect(0.03, p.width / 2), height: BARRICADE_BOARD_TOP, baseHeight: BARRICADE_BOARD_BOTTOM };
  }
  return { polygon: rect(CONE_BASE_RADIUS * 0.6, CONE_BASE_RADIUS * 0.6), height: CONE_HEIGHT };
}
