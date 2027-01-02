/**
 * タイムズ風コインパーキングのチャンク一括メッシュ生成
 *
 * ドメイン層（domain/placement/parkingLots.ts）が生成した記述子を受け取り、
 * チャンク単位で 1 つの頂点カラー BufferGeometry（1 ドローコール）へ結合する。
 */

import * as THREE from 'three';
import {
  computeParkingLocalSize,
  type ParkingLotDescriptor,
  type ParkingStallDescriptor,
  parkingLocalToWorld,
} from '../../domain/placement/parkingLots';
import { pushQuad, type Sink, sinkToMesh } from '../environment/StreetDressingMesh';
import type { GroundHeightFn } from '../lighting/WorldShadowBuilder';

type P3 = [number, number, number];

/** 広場・歩道から Z-fighting を防ぐための舗装オフセット [m] */
const ASPHALT_Z_OFFSET = 0.05;
const LINE_Z_OFFSET = 0.075;

const COLOR_ASPHALT = new THREE.Color(0x36393e);
const COLOR_ASPHALT_STRIPE = new THREE.Color(0x2c2f34);
const COLOR_TIMES_YELLOW = new THREE.Color(0xf6c90e);
const COLOR_TIMES_BLACK = new THREE.Color(0x1f2329);
const COLOR_LINE_WHITE = new THREE.Color(0xf1f3f5);
const COLOR_WHEEL_STOP = new THREE.Color(0xb8bec6);
const COLOR_FLAP_BASE = new THREE.Color(0x525860);
const COLOR_FENCE_POST = new THREE.Color(0x2f343c);
const COLOR_MACHINE_SCREEN = new THREE.Color(0x18222e);
const COLOR_MACHINE_ROOF = new THREE.Color(0x2b313a);
const COLOR_VACANT_GREEN = new THREE.Color(0x22c55e);
const COLOR_FULL_RED = new THREE.Color(0xef4444);
const COLOR_LIGHT_POLE = new THREE.Color(0x4b5563);
const COLOR_LIGHT_HEAD = new THREE.Color(0xfff5cc);

/** ローカル座標からワールド座標 [x, y, z] へ変換するコンテキスト */
interface LotLocalTransform {
  cx: number;
  cy: number;
  facingRad: number;
  baseZ: number;
  localW: number;
  localD: number;
}

/**
 * ローカル点 (lx, ly, lz) をワールド [x, y, z] に変換する
 * @param t ローカル変換情報
 * @param lx ローカル X
 * @param ly ローカル Y
 * @param lz 基準高さからの相対 Z
 * @returns ワールド点
 */
function toWorld(t: LotLocalTransform, lx: number, ly: number, lz: number): P3 {
  const [wx, wy] = parkingLocalToWorld(t.cx, t.cy, t.facingRad, lx, ly);
  return [wx, wy, t.baseZ + lz];
}

/** 座標の範囲 [最小, 最大] */
type Range = readonly [number, number];

/** 部品の直方体（敷地、または看板・精算機などの設備の中心からの範囲） */
interface PartBox {
  x: Range;
  y: Range;
  z: Range;
  color: THREE.Color;
}

/**
 * 中心を挟んで左右・前後が対称な直方体
 * @param halfX 横幅の半分
 * @param halfY 奥行の半分
 * @param z 高さの範囲
 * @param color 色
 * @returns 直方体
 */
function centeredBox(halfX: number, halfY: number, z: Range, color: THREE.Color): PartBox {
  return { x: [-halfX, halfX], y: [-halfY, halfY], z, color };
}

/** 縁石の幅と上端の高さ [m] */
const CURB_WIDTH = 0.18;
const CURB_TOP = 0.23;
/** 柵の横棒の位置（敷地の縁からの距離）と高さ [m] */
const RAIL_INSET: Range = [0.05, 0.13];
const RAIL_Z: Range = [0.62, 0.72];
/** 柵の柱の縁からの位置・太さの半分・上端・間隔 [m] */
const POST_INSET = 0.09;
const POST_HALF = 0.04;
const POST_Z: Range = [ASPHALT_Z_OFFSET, 0.78];
const POST_SPACING = 3;
/** 駐車枠の白線の太さ [m] */
const STALL_LINE_WIDTH = 0.09;
/** 車止めの左右の位置・枠の端までに要る余裕 [m] */
const WHEEL_STOP_OFFSETS = [-0.55, 0.55] as const;
const WHEEL_STOP_CLEARANCE = 0.3;

/** 車止め 1 本（枠の奥の線の中央から）: 本体と、手前の黄色い反射板 */
const WHEEL_STOP_PARTS: readonly PartBox[] = [
  { x: [-0.28, 0.28], y: [0.55, 0.73], z: [ASPHALT_Z_OFFSET, 0.18], color: COLOR_WHEEL_STOP },
  { x: [-0.22, 0.22], y: [0.71, 0.74], z: [0.1, 0.16], color: COLOR_TIMES_YELLOW },
];

/** 看板の「P」の字（字の中心から）: 縦棒・上の横棒・中の横棒・右の縦棒 */
const LETTER_P_PARTS: readonly PartBox[] = (
  [
    [-0.24, -0.1, 3.38, 4.1],
    [-0.24, 0.2, 3.96, 4.1],
    [-0.24, 0.2, 3.68, 3.82],
    [0.08, 0.22, 3.7, 4.08],
  ] as const
).map(([x0, x1, z0, z1]) => ({ x: [x0, x1], y: [-0.015, 0.015], z: [z0, z1], color: COLOR_TIMES_BLACK }));

/** 看板: 支柱・黒い外枠・黄色い板 */
const SIGN_PARTS: readonly PartBox[] = [
  centeredBox(0.07, 0.07, [ASPHALT_Z_OFFSET, 4.1], COLOR_TIMES_YELLOW),
  centeredBox(0.58, 0.14, [3.05, 4.35], COLOR_TIMES_BLACK),
  centeredBox(0.5, 0.155, [3.13, 4.27], COLOR_TIMES_YELLOW),
];

/** 精算機: 台座・本体・前後の画面・ひさし */
const PAY_MACHINE_PARTS: readonly PartBox[] = [
  centeredBox(0.36, 0.3, [ASPHALT_Z_OFFSET, 0.18], COLOR_WHEEL_STOP),
  centeredBox(0.28, 0.22, [0.18, 1.58], COLOR_TIMES_YELLOW),
  { x: [-0.2, 0.2], y: [0.2, 0.24], z: [0.92, 1.38], color: COLOR_MACHINE_SCREEN },
  { x: [-0.2, 0.2], y: [-0.24, -0.2], z: [0.92, 1.38], color: COLOR_MACHINE_SCREEN },
  centeredBox(0.38, 0.36, [1.58, 1.66], COLOR_MACHINE_ROOF),
];

/** 照明: 柱・灯具・発光面 */
const LIGHT_PARTS: readonly PartBox[] = [
  centeredBox(0.05, 0.05, [ASPHALT_Z_OFFSET, 3.85], COLOR_LIGHT_POLE),
  { x: [-0.18, 0.18], y: [-0.12, 0.28], z: [3.82, 3.96], color: COLOR_LIGHT_POLE },
  { x: [-0.13, 0.13], y: [-0.06, 0.22], z: [3.79, 3.84], color: COLOR_LIGHT_HEAD },
];

/**
 * ローカル直方体を 5 面（底面以外）で追加する
 * @param sink 書き込み先
 * @param t 変換コンテキスト
 * @param box 直方体（敷地の中心からの範囲）
 */
function pushLocalBox(sink: Sink, t: LotLocalTransform, box: PartBox): void {
  const [x0, x1] = box.x;
  const [y0, y1] = box.y;
  const corners = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ] as const;
  const [bottom, top] = box.z.map((z) => corners.map(([x, y]) => toWorld(t, x, y, z)));
  pushQuad(sink, top[0], top[1], top[2], top[3], box.color);
  for (const [i, corner] of bottom.entries()) {
    const next = (i + 1) % 4;
    pushQuad(sink, corner, bottom[next], top[next], top[i], box.color);
  }
}

/**
 * 設備の部品を、設備の位置へ置く
 * @param sink 書き込み先
 * @param t 変換コンテキスト
 * @param parts 部品（設備の中心からの範囲）
 * @param x 設備のローカル X
 * @param y 設備のローカル Y
 */
function pushParts(sink: Sink, t: LotLocalTransform, parts: readonly PartBox[], x: number, y: number): void {
  for (const part of parts) {
    pushLocalBox(sink, t, {
      ...part,
      x: [x + part.x[0], x + part.x[1]],
      y: [y + part.y[0], y + part.y[1]],
    });
  }
}

/**
 * 水平な矩形を追加する
 * @param sink 書き込み先
 * @param t 変換コンテキスト
 * @param x X の範囲
 * @param y Y の範囲
 * @param z 高さ
 * @param color 色
 */
function pushLocalRect(sink: Sink, t: LotLocalTransform, x: Range, y: Range, z: number, color: THREE.Color): void {
  const [x0, x1] = x;
  const [y0, y1] = y;
  pushQuad(sink, toWorld(t, x0, y0, z), toWorld(t, x1, y0, z), toWorld(t, x1, y1, z), toWorld(t, x0, y1, z), color);
}

/**
 * 舗装・入口の警戒帯・乗り入れ帯を追加する
 * @param sink 書き込み先
 * @param t 変換コンテキスト
 */
function pushLotGround(sink: Sink, t: LotLocalTransform): void {
  const hw = t.localW * 0.5;
  const hd = t.localD * 0.5;
  const inner: Range = [-hw + 0.15, hw - 0.15];
  pushLocalRect(sink, t, [-hw, hw], [-hd, hd], ASPHALT_Z_OFFSET, COLOR_ASPHALT);
  // 入口（+Y 側）の警戒イエロー帯
  pushLocalRect(sink, t, inner, [hd - 0.35, hd - 0.12], LINE_Z_OFFSET, COLOR_TIMES_YELLOW);
  // 手前の乗り入れ案内アスファルト暗帯
  pushLocalRect(sink, t, inner, [hd - 0.9, hd - 0.35], 0.06, COLOR_ASPHALT_STRIPE);
}

/**
 * 両端を含めて約 3m おきに並ぶ柵の柱の位置
 * @param size 敷地の一辺 [m]
 * @param first 最初の柱の位置
 * @param span 最初から最後の柱までの長さ
 * @returns 柱の位置
 */
function postPositions(size: number, first: number, span: number): number[] {
  const gaps = Math.round(size / POST_SPACING);
  return Array.from({ length: gaps + 1 }, (_, i) => first + (span * i) / gaps);
}

/**
 * 敷地の縁の柵の柱を追加する（奥の辺と左右の辺）
 * @param sink 書き込み先
 * @param t 変換コンテキスト
 */
function pushPerimeterFencePosts(sink: Sink, t: LotLocalTransform): void {
  const left = -t.localW * 0.5 + POST_INSET;
  const back = -t.localD * 0.5 + POST_INSET;
  const post = centeredBox(POST_HALF, POST_HALF, POST_Z, COLOR_FENCE_POST);
  for (const x of postPositions(t.localW, left, t.localW - POST_INSET * 2)) pushParts(sink, t, [post], x, back);
  for (const x of [left, -left]) {
    for (const y of postPositions(t.localD, back, t.localD - 0.55)) pushParts(sink, t, [post], x, y);
  }
}

/**
 * 道路側を除く 3 辺に、縁石と柵を追加する
 * @param sink 書き込み先
 * @param t 変換コンテキスト
 */
function pushLotPerimeterFence(sink: Sink, t: LotLocalTransform): void {
  const hw = t.localW * 0.5;
  const hd = t.localD * 0.5;
  const curbZ: Range = [ASPHALT_Z_OFFSET, CURB_TOP];
  const [near, far] = RAIL_INSET;

  // 奥側（-Y）の縁石とガードレール
  pushLocalBox(sink, t, { x: [-hw, hw], y: [-hd, -hd + CURB_WIDTH], z: curbZ, color: COLOR_TIMES_BLACK });
  pushLocalBox(sink, t, {
    x: [-hw + near, hw - near],
    y: [-hd + near, -hd + far],
    z: RAIL_Z,
    color: COLOR_TIMES_YELLOW,
  });

  // 左右（-X / +X）の縁石とガードレール
  const curbs: Range[] = [
    [-hw, -hw + CURB_WIDTH],
    [hw - CURB_WIDTH, hw],
  ];
  const rails: Range[] = [
    [-hw + near, -hw + far],
    [hw - far, hw - near],
  ];
  for (const x of curbs) pushLocalBox(sink, t, { x, y: [-hd, hd - 0.35], z: curbZ, color: COLOR_TIMES_BLACK });
  for (const x of rails) pushLocalBox(sink, t, { x, y: [-hd + near, hd - 0.4], z: RAIL_Z, color: COLOR_TIMES_YELLOW });

  pushPerimeterFencePosts(sink, t);
}

/**
 * 1 つの駐車枠（白線・車止め・フラップ板）を追加する
 * @param sink 書き込み先
 * @param t 変換コンテキスト
 * @param s 駐車枠記述子
 */
function pushParkingStall(sink: Sink, t: LotLocalTransform, s: ParkingStallDescriptor): void {
  const hw = s.width * 0.5;
  const x0 = s.localX - hw;
  const x1 = s.localX + hw;
  const y0 = s.localY - s.depth * 0.5;
  const y1 = s.localY + s.depth * 0.5;
  const halfLine = STALL_LINE_WIDTH * 0.5;

  // 白線（左・右・奥）
  for (const x of [x0, x1]) {
    pushLocalRect(sink, t, [x - halfLine, x + halfLine], [y0, y1], LINE_Z_OFFSET, COLOR_LINE_WHITE);
  }
  pushLocalRect(sink, t, [x0, x1], [y0, y0 + STALL_LINE_WIDTH], LINE_Z_OFFSET, COLOR_LINE_WHITE);

  // 奥側の車止めブロック（左右 2 本。枠に収まるときだけ）
  for (const offset of WHEEL_STOP_OFFSETS) {
    if (Math.abs(offset) + WHEEL_STOP_CLEARANCE <= hw) pushParts(sink, t, WHEEL_STOP_PARTS, s.localX + offset, y0);
  }

  // フラップ板（ロック板）の台座と板
  const flapW = Math.min(1.4, s.width * 0.62);
  const flap = [
    centeredBox(flapW * 0.5, 0.22, [ASPHALT_Z_OFFSET, 0.1], COLOR_FLAP_BASE),
    centeredBox(flapW * 0.44, 0.14, [0.09, s.flapRaised ? 0.29 : 0.14], COLOR_TIMES_YELLOW),
  ];
  pushParts(sink, t, flap, s.localX, s.localY - 0.15);
}

/**
 * タイムズ風の「P」ポール看板と満空の表示を追加する
 * @param sink 書き込み先
 * @param t 変換コンテキスト
 * @param lot 駐車場記述子
 */
function pushTimesSign(sink: Sink, t: LotLocalTransform, lot: ParkingLotDescriptor): void {
  const { localX, localY } = lot.signPos;
  pushParts(sink, t, SIGN_PARTS, localX, localY);
  // 前後の面の「P」
  for (const face of [0.17, -0.17]) pushParts(sink, t, LETTER_P_PARTS, localX, localY + face);
  // 下部の満空表示（緑 = 空車、赤 = 満車）
  const lamp = [
    centeredBox(0.48, 0.15, [2.75, 3.02], COLOR_TIMES_BLACK),
    centeredBox(0.32, 0.165, [2.81, 2.96], lot.isVacant ? COLOR_VACANT_GREEN : COLOR_FULL_RED),
  ];
  pushParts(sink, t, lamp, localX, localY);
}

/**
 * チャンク内の全パーキング記述子を 1 つの静的メッシュに結合して生成する
 * @param lots パーキング記述子配列
 * @param groundAt 地面の高さ参照（任意）
 * @returns パーキングメッシュ（対象なしなら null）
 */
export function buildParkingLotsMesh(
  lots: readonly ParkingLotDescriptor[],
  groundAt?: GroundHeightFn,
): THREE.Mesh | null {
  if (lots.length === 0) return null;
  const sink: Sink = { pos: [], col: [] };

  for (const lot of lots) {
    // lot.x / lot.y は建物記述子と同じくフットプリントの中心座標
    const cx = lot.x;
    const cy = lot.y;
    const baseZ = groundAt ? groundAt(cx, cy) : lot.baseZ;
    const { localW, localD } = computeParkingLocalSize(lot.w, lot.d, lot.facingRad);
    const t: LotLocalTransform = { cx, cy, facingRad: lot.facingRad, baseZ, localW, localD };

    pushLotGround(sink, t);
    pushLotPerimeterFence(sink, t);
    for (const stall of lot.stalls) {
      pushParkingStall(sink, t, stall);
    }
    pushTimesSign(sink, t, lot);
    pushParts(sink, t, PAY_MACHINE_PARTS, lot.payMachinePos.localX, lot.payMachinePos.localY);
    for (const light of lot.lightPositions) pushParts(sink, t, LIGHT_PARTS, light.localX, light.localY);
  }

  const mesh = sinkToMesh(sink, 'parkingLots');
  mesh.userData.noOcclusion = true;
  return mesh;
}
