/**
 * 工事現場の描画（visual_update_daytime_tokyo.md §9.2・Phase 7 フィードバック）
 *
 * カラーコーン・バリケード・スタンド看板は車両で吹き飛ばせるので、配置物 1 つ分の形（原点・向き 0）を作り、
 * 描画側（KnockablePropRenderer）が種類ごとに 1 つの InstancedMesh で描く。
 * 小物の配置はドメイン（domain/road/constructionSites.ts）が決め、ここは形を書くだけ。
 */

import * as THREE from 'three';
import { KNOCKABLE_SHAPES, type KnockableKind, type KnockableShape } from '../../domain/props/knockableProps';
import { getAwningMaterial, pushQuad, type Sink } from '../environment/StreetDressingMesh';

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

const ORANGE = new THREE.Color(0xff6a13);
const WHITE = new THREE.Color(0xf2f2ee);
const YELLOW = new THREE.Color(0xf6c90e);
const BLACK = new THREE.Color(0x202020);
const LEG_GRAY = new THREE.Color(0x707070);
const SIGN_FRAME = new THREE.Color(0xb0b0b0);
const SIGN_BOARD = new THREE.Color(0xffffff);
/** スタンド看板の脚の開き（足元の前後の半分）・高さ [m] */
const SIGN_HALF_DEPTH = 0.2;
export const SIGN_HEIGHT = 0.9;

/** 形を書く小物の大きさ（原点が足元の中心、向きは +X） */
type PropSize = Pick<KnockableShape, 'length' | 'width'>;

/**
 * 角錐台の側面を書く
 * @param sink 書き込み先
 * @param z0 下端の高さ
 * @param z1 上端の高さ
 * @param r0 下端の半径
 * @param r1 上端の半径
 * @param color 色
 */
function pushFrustum(sink: Sink, z0: number, z1: number, r0: number, r1: number, color: THREE.Color): void {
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
    const p = (a: number, r: number, z: number): P3 => [Math.cos(a) * r, Math.sin(a) * r, z];
    pushQuad(sink, p(a0, r0, z0), p(a1, r0, z0), p(a1, r1, z1), p(a0, r1, z1), color);
  }
}

/**
 * カラーコーン（オレンジの円錐に白い反射帯）
 * @param sink 書き込み先
 */
function pushCone(sink: Sink): void {
  /**
   * 高さ h のコーンの半径
   * @param h 高さ
   * @returns 半径
   */
  const r = (h: number) => CONE_BASE_RADIUS + (CONE_TOP_RADIUS - CONE_BASE_RADIUS) * (h / CONE_HEIGHT);
  const [b0, b1] = CONE_BAND;
  pushFrustum(sink, 0, b0, r(0), r(b0), ORANGE);
  pushFrustum(sink, b0, b1, r(b0), r(b1), WHITE);
  pushFrustum(sink, b1, CONE_HEIGHT, r(b1), r(CONE_HEIGHT), ORANGE);
}

/**
 * バリケード（車線を横切る黄黒の縞の板と 2 本の脚）
 * @param sink 書き込み先
 * @param p 小物の大きさ
 */
function pushBarricade(sink: Sink, p: PropSize): void {
  const half = p.width / 2;
  const stripes = Math.round(p.width / BARRICADE_STRIPE);
  for (let i = 0; i < stripes; i++) {
    const a = -half + (p.width * i) / stripes;
    const b = -half + (p.width * (i + 1)) / stripes;
    const color = i % 2 === 0 ? YELLOW : BLACK;
    pushQuad(
      sink,
      [0, a, BARRICADE_BOARD_BOTTOM],
      [0, b, BARRICADE_BOARD_BOTTOM],
      [0, b, BARRICADE_BOARD_TOP],
      [0, a, BARRICADE_BOARD_TOP],
      color,
    );
  }
  for (const across of [-half + 0.1, half - 0.1]) {
    pushQuad(
      sink,
      [-p.length / 2, across, 0],
      [p.length / 2, across, 0],
      [0.03, across, BARRICADE_BOARD_TOP],
      [-0.03, across, BARRICADE_BOARD_TOP],
      LEG_GRAY,
    );
  }
}

/**
 * スタンド看板（A 型。前後 2 枚の板が上で合わさる。板の色はインスタンスカラーで付ける）
 * @param sink 書き込み先
 * @param p 看板の大きさ（+X = 板の面の外向き）
 */
function pushStandSign(sink: Sink, p: PropSize): void {
  const w = p.width / 2;
  for (const side of [1, -1]) {
    const foot = side * SIGN_HALF_DEPTH;
    const head = side * 0.02;
    pushQuad(sink, [foot, -w, 0], [foot, w, 0], [head, w, SIGN_HEIGHT], [head, -w, SIGN_HEIGHT], SIGN_FRAME);
    // 枠の内側の板（少し外へ浮かせる）
    const inset = 0.06;
    const t0 = 0.12;
    const t1 = 0.92;
    /**
     * 前後の板の上の点
     * @param t 足元(0)〜上端(1)
     * @param across 横の位置
     * @returns 点
     */
    const at = (t: number, across: number): P3 => [foot + (head - foot) * t + side * 0.01, across, SIGN_HEIGHT * t];
    pushQuad(sink, at(t0, -w + inset), at(t0, w - inset), at(t1, w - inset), at(t1, -w + inset), SIGN_BOARD);
  }
}

/** 配置物 1 つ分の形を書く関数 */
const KNOCKABLE_WRITERS: Record<KnockableKind, (sink: Sink, p: PropSize) => void> = {
  cone: pushCone,
  barricade: pushBarricade,
  standSign: pushStandSign,
};

/**
 * 吹き飛ばせる配置物 1 つ分の形（原点が足元の中心、向き 0 = ローカル +X。大きさは種類の既定。Three.js の座標）
 * @param kind 種類
 * @returns ジオメトリ
 */
export function createKnockableGeometry(kind: KnockableKind): THREE.BufferGeometry {
  const sink: Sink = { pos: [], col: [] };
  KNOCKABLE_WRITERS[kind](sink, KNOCKABLE_SHAPES[kind]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(sink.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(sink.col, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * 吹き飛ばせる配置物のマテリアル（日除けと共有の頂点カラー・両面）
 * @returns マテリアル
 */
export function getKnockableMaterial(): THREE.MeshLambertMaterial {
  return getAwningMaterial();
}
