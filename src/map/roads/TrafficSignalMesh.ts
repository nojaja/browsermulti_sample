/**
 * 日本の信号機の描画（Phase 7 フィードバック）
 *
 * 柱・腕・灯器の箱はチャンクごとの静的メッシュ（頂点カラー。日除けと同じマテリアル）にまとめる。
 * 灯（レンズ）はマップ全体で 1 つの InstancedMesh にし、信号の周期（domain/road/signalTiming.ts）に合わせて
 * 灯火が変わったときだけインスタンスの色を書き換える（毎フレームの割り当て無し）。
 * 灯りが周りを照らす路面の光（visual_update_daytime_tokyo.md §10.12）も全信号機で 1 つの InstancedMesh にし、
 * 点いている灯の色で照らす（夕方・夜だけ）。
 */

import * as THREE from 'three';
import type { ShadowCaster } from '../../domain/placement/projectedShadow';
import {
  PED_HEAD_HIGH,
  PED_HEAD_LOW,
  SIGNAL_ARM_HEIGHT,
  SIGNAL_HEAD_HEIGHT,
  SIGNAL_POLE_HEIGHT,
  type SignalPole,
} from '../../domain/road/signalPoles';
import { pedestrianLampAt, vehicleLampAt } from '../../domain/road/signalTiming';
import {
  SIGNAL_GLOW_GAIN,
  SIGNAL_PED_GLOW_RADIUS,
  SIGNAL_PED_GLOW_REACH,
  SIGNAL_VEHICLE_GLOW_RADIUS,
  SIGNAL_VEHICLE_GLOW_REACH,
  signalGlowFalloff,
} from '../../domain/vfx/nightLights';
import { createFalloffTexture } from '../environment/FalloffTexture';
import {
  boxCorners,
  type OrientedBox,
  pushBox,
  pushQuad,
  pushTri,
  type Sink,
  sinkToMesh,
} from '../environment/StreetDressingMesh';

/** 柱の太さ・腕の太さ [m] */
const POLE_WIDTH = 0.2;
const ARM_WIDTH = 0.12;
/** 車両用灯器の寸法 [m]（薄型フラットLED・ひさし無し） */
const VEHICLE_HOUSING = {
  length: 1.3,
  height: 0.42,
  /** 前面フラット〜背面テーパー先端の薄型奥行き */
  depth: 0.13,
  /** 背面側の絞り量（横・高さ） */
  backInsetL: 0.04,
  backInsetH: 0.045,
} as const;
/** 車両用アーム（平行2本パイプ）の寸法 [m] */
const VEHICLE_ARM = {
  /** 前後方向の2本パイプの半間隔（中心から各パイプまでの距離） */
  pipeHalfGap: 0.06,
  /** パイプの太さの半分 */
  pipeHalfT: 0.024,
  /** 灯器中心から腕先端（クランプ外側）までの張り出し長さ */
  tipOverhang: 0.56,
  /** 柱に巻く2連バンドの高さ位置（アーム中心からの相対値） */
  bandOffsets: [-0.075, 0.075] as const,
  bandHeight: 0.045,
  /** 灯器を吊るす2箇所のクランプ位置（灯器中心からの相対 u） */
  clampOffsets: [-0.46, 0.46] as const,
  clampHalfU: 0.045,
  /** 柱側の端子箱の寸法・高さ [m] */
  jboxZ0: SIGNAL_ARM_HEIGHT + 0.18,
  jboxZ1: SIGNAL_ARM_HEIGHT + 0.42,
  jboxDepth: 0.1,
  jboxWidth: 0.12,
} as const;
/** 車両用灯器の前面からのレンズ突出量 [m]（フラット薄型LED感を出すため控えめにする） */
const VEHICLE_LENS_PROTRUSION = 0.015;
/** 車両用灯器の灯の間隔 [m] */
export const VEHICLE_LAMP_SPACING = 0.42;
/** 歩行者用灯器の寸法・柱からのオフセット [m]（実物の薄型LED丸み筐体・上下L字アーム・専用プレートをローポリ再現） */
const PED_HOUSING = {
  /** 灯器本体の幅・奥行き */
  width: 0.42,
  depth: 0.26,
  /** 前面フラット位置・中間シェル境界・背面ドーム先端（ローカル前後軸） */
  front: 0.08,
  mid: -0.04,
  back: -0.18,
  /** 外周の角の面取り量 */
  chamfer: 0.09,
  /** 背面ドームの絞り率（幅・高さ） */
  backScaleW: 0.78,
  backScaleH: 0.82,
  /** 灯器中心の上端・下端 [m] */
  z0: PED_HEAD_LOW - 0.22,
  z1: PED_HEAD_HIGH + 0.22,
  /** 柱からの前方オフセット（armAngle 方向）・横方向オフセット（右方向） */
  forwardOffset: 0.22,
  sideOffset: 0.63,
} as const;
/** 歩行者用アーム・柱バンド・プレートの寸法 [m] */
const PED_ARM_Z_LOW = PED_HEAD_LOW - 0.34;
const PED_ARM_Z_HIGH = PED_HEAD_HIGH + 0.34;
const PED_ARM_THICKNESS = 0.045;
const PED_BAND_HEIGHT = 0.05;
const PED_SIGN = {
  centerU: 0.26,
  width: 0.24,
  z0: PED_HEAD_LOW - 0.15,
  z1: PED_HEAD_HIGH + 0.15,
  halfDepth: 0.008,
  frameWidth: 0.016,
} as const;
/** 灯の大きさ（幅・厚み）[m] */
const LENS_SIZE = 0.3;
const LENS_DEPTH = 0.08;
/** 歩行者用の前面窓からのレンズ突出量 [m]（薄型LED感を出すため控えめにする） */
const PED_LENS_PROTRUSION = 0.015;
/** 1 本の柱の灯の数（車両用表 青・黄・赤 + 歩行者用 赤・青 + 車両用裏 青・黄・赤） */
export const LAMPS_PER_POLE = 8;
/** 歩行者用の青の点滅の速さ [Hz] */
const PED_BLINK_HZ = 2;

const POLE_GRAY = new THREE.Color(0x8c8f93);
/** 車両用灯器の筐体色（実物の薄型フラットLED：前面ミディアムグレー・背面スレートグレー） */
const VEHICLE_FACE_GRAY = new THREE.Color(0x696e74);
const VEHICLE_BACK_GRAY = new THREE.Color(0x52575e);
/** 車両用アーム（亜鉛メッキ鋼管・バンド・クランプ）のシルバーグレー */
const VEHICLE_PIPE_GRAY = new THREE.Color(0xa6acb3);
const VEHICLE_CLAMP_GRAY = new THREE.Color(0x82888f);
const VEHICLE_CABLE_BLACK = new THREE.Color(0x1f2226);
/** 歩行者用灯器の筐体色（実物のやや明るいスレートグレー） */
const PED_BODY_GRAY = new THREE.Color(0x787d82);
const PED_BODY_DARK = new THREE.Color(0x5c6166);
const PED_WINDOW_DARK = new THREE.Color(0x232629);
const PED_METAL_GRAY = new THREE.Color(0x8f949a);
const PED_SIGN_WHITE = new THREE.Color(0xe8eaec);
const PED_SIGN_BLUE = new THREE.Color(0x1d4f8a);
const PED_SIGN_BACK = new THREE.Color(0x3e4042);

/** 信号機ローカル座標フレーム（u: 水平横軸, d: 正面軸, h: 地面からの高さ） */
interface LocalFrame {
  x: number;
  y: number;
  z: number;
  /** 正面軸 (d) */
  fx: number;
  fy: number;
  /** 横軸 (u) */
  rx: number;
  ry: number;
}

/**
 * 柱から歩行者用信号のローカル座標フレームを求める
 * @param p 柱
 * @returns ローカル座標フレーム
 */
function pedFrame(p: SignalPole): LocalFrame {
  const fx = Math.cos(p.armAngle);
  const fy = Math.sin(p.armAngle);
  return { x: p.x, y: p.y, z: p.z, fx, fy, rx: -fy, ry: fx };
}

/**
 * 柱から車道用信号のローカル座標フレームを求める（u: 腕の向き, d: 灯器の正面向き）
 * @param p 柱
 * @returns ローカル座標フレーム
 */
function vehicleFrame(p: SignalPole): LocalFrame {
  return {
    x: p.x,
    y: p.y,
    z: p.z,
    fx: Math.cos(p.facing),
    fy: Math.sin(p.facing),
    rx: Math.cos(p.armAngle),
    ry: Math.sin(p.armAngle),
  };
}

/**
 * 信号機ローカル座標をワールド座標へ変換する
 * @param f ローカル座標フレーム
 * @param u 横軸オフセット [m]
 * @param d 正面軸オフセット [m]
 * @param h 地面からの相対高さ [m]
 * @returns ワールド座標 [x, y, z]
 */
function pedPoint(f: LocalFrame, u: number, d: number, h: number): [number, number, number] {
  return [f.x + f.rx * u + f.fx * d, f.y + f.ry * u + f.fy * d, f.z + h];
}

/**
 * 面取りした角丸8角形の頂点リングを生成する（ローポリで丸みを表現）
 * @param f ローカル座標フレーム
 * @param uCenter 横中心 [m]
 * @param hCenter 高さ中心 [m]
 * @param halfW 半幅 [m]
 * @param halfH 半高 [m]
 * @param c 角の面取り量 [m]
 * @param d 前後位置 [m]
 * @returns 8頂点の配列（反時計回り）
 */
function chamferedRing(
  f: LocalFrame,
  uCenter: number,
  hCenter: number,
  halfW: number,
  halfH: number,
  c: number,
  d: number,
): Array<[number, number, number]> {
  const cw = Math.min(c, halfW * 0.8);
  const ch = Math.min(c, halfH * 0.8);
  return [
    pedPoint(f, uCenter - halfW + cw, d, hCenter - halfH),
    pedPoint(f, uCenter + halfW - cw, d, hCenter - halfH),
    pedPoint(f, uCenter + halfW, d, hCenter - halfH + ch),
    pedPoint(f, uCenter + halfW, d, hCenter + halfH - ch),
    pedPoint(f, uCenter + halfW - cw, d, hCenter + halfH),
    pedPoint(f, uCenter - halfW + cw, d, hCenter + halfH),
    pedPoint(f, uCenter - halfW, d, hCenter + halfH - ch),
    pedPoint(f, uCenter - halfW, d, hCenter - halfH + ch),
  ];
}

/**
 * 閉じた多角形リングを fan 分割で塗りつぶす
 * @param sink 書き込み先
 * @param ring 頂点リング
 * @param color 色
 * @param reverse 巻き順を反転するか
 */
function pushRingCap(
  sink: Sink,
  ring: ReadonlyArray<[number, number, number]>,
  color: THREE.Color,
  reverse = false,
): void {
  const a = ring[0];
  for (let i = 1; i < ring.length - 1; i++) {
    const b = ring[reverse ? i + 1 : i];
    const c = ring[reverse ? i : i + 1];
    pushTri(sink, [a, b, c], color);
  }
}

/**
 * 2つの同数頂点リングの側面を四角形ストリップで結ぶ
 * @param sink 書き込み先
 * @param a リング A
 * @param b リング B
 * @param color 色
 */
function pushRingBridge(
  sink: Sink,
  a: ReadonlyArray<[number, number, number]>,
  b: ReadonlyArray<[number, number, number]>,
  color: THREE.Color,
): void {
  const n = a.length;
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    pushQuad(sink, a[i], a[next], b[next], b[i], color);
  }
}

/**
 * 歩行者用灯器の本体（薄型フラット前面・丸みのある8角外周・かまぼこ状背面・上下2窓・側面ラッチ）を描く
 * @param sink 書き込み先
 * @param f ローカル座標フレーム
 */
function pushPedHousing(sink: Sink, f: LocalFrame): void {
  const uC = PED_HOUSING.sideOffset;
  const hC = (PED_HOUSING.z0 + PED_HOUSING.z1) / 2;
  const halfW = PED_HOUSING.width / 2;
  const halfH = (PED_HOUSING.z1 - PED_HOUSING.z0) / 2;
  const dF = PED_HOUSING.forwardOffset + PED_HOUSING.front;
  const dM = PED_HOUSING.forwardOffset + PED_HOUSING.mid;
  const dB = PED_HOUSING.forwardOffset + PED_HOUSING.back;

  const frontRing = chamferedRing(f, uC, hC, halfW, halfH, PED_HOUSING.chamfer, dF);
  const midRing = chamferedRing(f, uC, hC, halfW, halfH, PED_HOUSING.chamfer, dM);
  const backRing = chamferedRing(
    f,
    uC,
    hC,
    halfW * PED_HOUSING.backScaleW,
    halfH * PED_HOUSING.backScaleH,
    PED_HOUSING.chamfer * 0.85,
    dB,
  );
  pushRingCap(sink, frontRing, PED_BODY_GRAY, false);
  pushRingBridge(sink, frontRing, midRing, PED_BODY_GRAY);
  pushRingBridge(sink, midRing, backRing, PED_BODY_DARK);
  pushRingCap(sink, backRing, PED_BODY_DARK, true);

  // 前面の上下2つの角丸暗色窓
  for (const wz of [PED_HEAD_HIGH, PED_HEAD_LOW]) {
    const winRing = chamferedRing(f, uC, wz, 0.15, 0.17, 0.055, dF + 0.006);
    pushRingCap(sink, winRing, PED_WINDOW_DARK, false);
  }

  // 右側面の上下2箇所の開閉ラッチ突起
  const latchU0 = uC + halfW;
  const latchU1 = latchU0 + 0.03;
  for (const lz of [PED_HEAD_HIGH, PED_HEAD_LOW]) {
    const lz0 = lz - 0.035;
    const lz1 = lz + 0.035;
    const ld0 = PED_HOUSING.forwardOffset - 0.03;
    const ld1 = PED_HOUSING.forwardOffset + 0.03;
    pushQuad(
      sink,
      pedPoint(f, latchU1, ld0, lz0),
      pedPoint(f, latchU1, ld1, lz0),
      pedPoint(f, latchU1, ld1, lz1),
      pedPoint(f, latchU1, ld0, lz1),
      PED_METAL_GRAY,
    );
    pushQuad(
      sink,
      pedPoint(f, latchU0, ld1, lz0),
      pedPoint(f, latchU1, ld1, lz0),
      pedPoint(f, latchU1, ld1, lz1),
      pedPoint(f, latchU0, ld1, lz1),
      PED_METAL_GRAY,
    );
    pushQuad(
      sink,
      pedPoint(f, latchU0, ld0, lz1),
      pedPoint(f, latchU1, ld0, lz1),
      pedPoint(f, latchU1, ld1, lz1),
      pedPoint(f, latchU0, ld1, lz1),
      PED_METAL_GRAY,
    );
    pushQuad(
      sink,
      pedPoint(f, latchU0, ld0, lz0),
      pedPoint(f, latchU1, ld0, lz0),
      pedPoint(f, latchU1, ld0, lz1),
      pedPoint(f, latchU0, ld0, lz1),
      PED_METAL_GRAY,
    );
  }
}

/**
 * 歩行者用信号のローカル軸に沿った直方体側面を描く（4側面）
 * @param sink 書き込み先
 * @param f ローカル座標フレーム
 * @param u0 横最小
 * @param u1 横最大
 * @param d0 前後最小
 * @param d1 前後最大
 * @param z0 高さ最小
 * @param z1 高さ最大
 * @param color 色
 */
function pushPedLocalTube(
  sink: Sink,
  f: LocalFrame,
  u0: number,
  u1: number,
  d0: number,
  d1: number,
  z0: number,
  z1: number,
  color: THREE.Color,
): void {
  const c: Array<[number, number]> = [
    [u0, d0],
    [u1, d0],
    [u1, d1],
    [u0, d1],
  ];
  for (let i = 0; i < 4; i++) {
    const [au, ad] = c[i];
    const [bu, bd] = c[(i + 1) % 4];
    pushQuad(
      sink,
      pedPoint(f, au, ad, z0),
      pedPoint(f, bu, bd, z0),
      pedPoint(f, bu, bd, z1),
      pedPoint(f, au, ad, z1),
      color,
    );
  }
}

/**
 * 水平パイプアームの上下前後4面を描く
 * @param sink 書き込み先
 * @param f ローカル座標フレーム
 * @param u0 横最小
 * @param u1 横最大
 * @param dCenter 前後中心
 * @param zCenter 高さ中心
 * @param halfT 太さの半分
 * @param color 色
 */
function pushHorizontalPipe(
  sink: Sink,
  f: LocalFrame,
  u0: number,
  u1: number,
  dCenter: number,
  zCenter: number,
  halfT: number,
  color: THREE.Color,
): void {
  const d0 = dCenter - halfT;
  const d1 = dCenter + halfT;
  const z0 = zCenter - halfT;
  const z1 = zCenter + halfT;
  pushQuad(
    sink,
    pedPoint(f, u0, d1, z0),
    pedPoint(f, u1, d1, z0),
    pedPoint(f, u1, d1, z1),
    pedPoint(f, u0, d1, z1),
    color,
  );
  pushQuad(
    sink,
    pedPoint(f, u1, d0, z0),
    pedPoint(f, u0, d0, z0),
    pedPoint(f, u0, d0, z1),
    pedPoint(f, u1, d0, z1),
    color,
  );
  pushQuad(
    sink,
    pedPoint(f, u0, d0, z1),
    pedPoint(f, u1, d0, z1),
    pedPoint(f, u1, d1, z1),
    pedPoint(f, u0, d1, z1),
    color,
  );
  pushQuad(
    sink,
    pedPoint(f, u0, d1, z0),
    pedPoint(f, u1, d1, z0),
    pedPoint(f, u1, d0, z0),
    pedPoint(f, u0, d0, z0),
    color,
  );
}

/**
 * 歩行者用信号の取り付け金具（柱バンド・上下L字アーム）と「歩行者・自転車専用」プレートを描く
 * @param sink 書き込み先
 * @param f ローカル座標フレーム
 */
function pushPedMountAndSign(sink: Sink, f: LocalFrame): void {
  const halfT = PED_ARM_THICKNESS / 2;
  const armD = PED_HOUSING.forwardOffset;
  const bandHalf = POLE_WIDTH / 2 + 0.015;
  for (const armZ of [PED_ARM_Z_LOW, PED_ARM_Z_HIGH]) {
    // 柱に巻く金属バンド
    pushPedLocalTube(
      sink,
      f,
      -bandHalf,
      bandHalf,
      -bandHalf,
      bandHalf,
      armZ - PED_BAND_HEIGHT / 2,
      armZ + PED_BAND_HEIGHT / 2,
      PED_METAL_GRAY,
    );
    // 柱から灯器までの水平パイプ
    pushHorizontalPipe(sink, f, 0, PED_HOUSING.sideOffset + halfT, armD, armZ, halfT, PED_METAL_GRAY);
  }
  // 灯器上端・下端と水平アームを結ぶL字エルボ縦パイプ
  const u0 = PED_HOUSING.sideOffset - halfT;
  const u1 = PED_HOUSING.sideOffset + halfT;
  pushPedLocalTube(sink, f, u0, u1, armD - halfT, armD + halfT, PED_ARM_Z_LOW, PED_HOUSING.z0 + 0.02, PED_METAL_GRAY);
  pushPedLocalTube(sink, f, u0, u1, armD - halfT, armD + halfT, PED_HOUSING.z1 - 0.02, PED_ARM_Z_HIGH, PED_METAL_GRAY);

  // 「歩行者・自転車専用」標識プレート（表：白地＋青枠＋縦2列の青文字風ライン、裏：暗い無地金属板）
  const sU0 = PED_SIGN.centerU - PED_SIGN.width / 2;
  const sU1 = PED_SIGN.centerU + PED_SIGN.width / 2;
  const sDf = armD + PED_SIGN.halfDepth;
  const sDb = armD - PED_SIGN.halfDepth;
  pushQuad(
    sink,
    pedPoint(f, sU0, sDf, PED_SIGN.z0),
    pedPoint(f, sU1, sDf, PED_SIGN.z0),
    pedPoint(f, sU1, sDf, PED_SIGN.z1),
    pedPoint(f, sU0, sDf, PED_SIGN.z1),
    PED_SIGN_WHITE,
  );
  pushQuad(
    sink,
    pedPoint(f, sU1, sDb, PED_SIGN.z0),
    pedPoint(f, sU0, sDb, PED_SIGN.z0),
    pedPoint(f, sU0, sDb, PED_SIGN.z1),
    pedPoint(f, sU1, sDb, PED_SIGN.z1),
    PED_SIGN_BACK,
  );
  // 表面の青枠4辺と縦2列の文字帯
  const fw = PED_SIGN.frameWidth;
  const fD = sDf + 0.002;
  pushQuad(
    sink,
    pedPoint(f, sU0, fD, PED_SIGN.z0),
    pedPoint(f, sU1, fD, PED_SIGN.z0),
    pedPoint(f, sU1, fD, PED_SIGN.z0 + fw),
    pedPoint(f, sU0, fD, PED_SIGN.z0 + fw),
    PED_SIGN_BLUE,
  );
  pushQuad(
    sink,
    pedPoint(f, sU0, fD, PED_SIGN.z1 - fw),
    pedPoint(f, sU1, fD, PED_SIGN.z1 - fw),
    pedPoint(f, sU1, fD, PED_SIGN.z1),
    pedPoint(f, sU0, fD, PED_SIGN.z1),
    PED_SIGN_BLUE,
  );
  pushQuad(
    sink,
    pedPoint(f, sU0, fD, PED_SIGN.z0 + fw),
    pedPoint(f, sU0 + fw, fD, PED_SIGN.z0 + fw),
    pedPoint(f, sU0 + fw, fD, PED_SIGN.z1 - fw),
    pedPoint(f, sU0, fD, PED_SIGN.z1 - fw),
    PED_SIGN_BLUE,
  );
  pushQuad(
    sink,
    pedPoint(f, sU1 - fw, fD, PED_SIGN.z0 + fw),
    pedPoint(f, sU1, fD, PED_SIGN.z0 + fw),
    pedPoint(f, sU1, fD, PED_SIGN.z1 - fw),
    pedPoint(f, sU1 - fw, fD, PED_SIGN.z1 - fw),
    PED_SIGN_BLUE,
  );
  const colRight = PED_SIGN.centerU + 0.036;
  const colLeft = PED_SIGN.centerU - 0.036;
  pushQuad(
    sink,
    pedPoint(f, colRight - 0.018, fD, PED_SIGN.z0 + 0.25),
    pedPoint(f, colRight + 0.018, fD, PED_SIGN.z0 + 0.25),
    pedPoint(f, colRight + 0.018, fD, PED_SIGN.z1 - 0.07),
    pedPoint(f, colRight - 0.018, fD, PED_SIGN.z1 - 0.07),
    PED_SIGN_BLUE,
  );
  pushQuad(
    sink,
    pedPoint(f, colLeft - 0.018, fD, PED_SIGN.z0 + 0.07),
    pedPoint(f, colLeft + 0.018, fD, PED_SIGN.z0 + 0.07),
    pedPoint(f, colLeft + 0.018, fD, PED_SIGN.z1 - 0.07),
    pedPoint(f, colLeft - 0.018, fD, PED_SIGN.z1 - 0.07),
    PED_SIGN_BLUE,
  );
}

/**
 * 1柱分の歩行者用信号（灯器本体＋上下L字アーム＋柱バンド＋専用プレート）を描く
 * @param sink 書き込み先
 * @param p 柱
 */
function pushPedestrianSignal(sink: Sink, p: SignalPole): void {
  const f = pedFrame(p);
  pushPedHousing(sink, f);
  pushPedMountAndSign(sink, f);
}

/**
 * 車道用信号の薄型フラットLED灯器本体（前面フラット・背面上下テーパー）を描く
 * @param sink 書き込み先
 * @param f 車道用ローカル座標フレーム
 * @param uCenter 腕方向の灯器中心 [m]
 */
function pushVehicleHousing(sink: Sink, f: LocalFrame, uCenter: number): void {
  const hCenter = SIGNAL_HEAD_HEIGHT;
  const halfL = VEHICLE_HOUSING.length / 2;
  const halfH = VEHICLE_HOUSING.height / 2;
  const dF = VEHICLE_HOUSING.depth / 2;
  const dB = -VEHICLE_HOUSING.depth / 2;
  const bL = halfL - VEHICLE_HOUSING.backInsetL;
  const bH = halfH - VEHICLE_HOUSING.backInsetH;
  const frontRing: Array<[number, number, number]> = [
    pedPoint(f, uCenter - halfL, dF, hCenter - halfH),
    pedPoint(f, uCenter + halfL, dF, hCenter - halfH),
    pedPoint(f, uCenter + halfL, dF, hCenter + halfH),
    pedPoint(f, uCenter - halfL, dF, hCenter + halfH),
  ];
  const backRing: Array<[number, number, number]> = [
    pedPoint(f, uCenter - bL, dB, hCenter - bH),
    pedPoint(f, uCenter + bL, dB, hCenter - bH),
    pedPoint(f, uCenter + bL, dB, hCenter + bH),
    pedPoint(f, uCenter - bL, dB, hCenter + bH),
  ];
  pushRingCap(sink, frontRing, VEHICLE_FACE_GRAY, false);
  pushRingBridge(sink, frontRing, backRing, VEHICLE_BACK_GRAY);
  pushRingCap(sink, backRing, VEHICLE_BACK_GRAY, true);
}

/**
 * 車道用信号の平行2本パイプ横アーム・柱2連バンド・端子箱・灯器クランプ/吊りブラケット・配線を描く
 * @param sink 書き込み先
 * @param f 車道用ローカル座標フレーム
 * @param armLength 腕の長さ [m]
 */
function pushVehicleMount(sink: Sink, f: LocalFrame, armLength: number): void {
  const armEnd = armLength + VEHICLE_ARM.tipOverhang;
  const armZ = SIGNAL_ARM_HEIGHT;
  // 平行2本の亜鉛メッキ鋼管パイプ
  for (const dOff of [-VEHICLE_ARM.pipeHalfGap, VEHICLE_ARM.pipeHalfGap]) {
    pushHorizontalPipe(sink, f, 0, armEnd, dOff, armZ, VEHICLE_ARM.pipeHalfT, VEHICLE_PIPE_GRAY);
  }
  // 柱に巻く2連バンド
  const bandHalf = POLE_WIDTH / 2 + 0.018;
  for (const zOff of VEHICLE_ARM.bandOffsets) {
    pushPedLocalTube(
      sink,
      f,
      -bandHalf,
      bandHalf,
      -bandHalf,
      bandHalf,
      armZ + zOff - VEHICLE_ARM.bandHeight / 2,
      armZ + zOff + VEHICLE_ARM.bandHeight / 2,
      VEHICLE_CLAMP_GRAY,
    );
  }
  // 柱上部の端子箱（ジャンクションボックス）
  const jbU0 = -POLE_WIDTH / 2 - VEHICLE_ARM.jboxDepth;
  const jbU1 = -POLE_WIDTH / 2;
  const jbD = VEHICLE_ARM.jboxWidth / 2;
  pushPedLocalTube(sink, f, jbU0, jbU1, -jbD, jbD, VEHICLE_ARM.jboxZ0, VEHICLE_ARM.jboxZ1, VEHICLE_CLAMP_GRAY);
  pushQuad(
    sink,
    pedPoint(f, jbU0, -jbD, VEHICLE_ARM.jboxZ1),
    pedPoint(f, jbU1, -jbD, VEHICLE_ARM.jboxZ1),
    pedPoint(f, jbU1, jbD, VEHICLE_ARM.jboxZ1),
    pedPoint(f, jbU0, jbD, VEHICLE_ARM.jboxZ1),
    VEHICLE_CLAMP_GRAY,
  );
  // 灯器を2本パイプに吊り下げるクランプ金具×2 と吊りブラケット板×2
  const clampD = VEHICLE_ARM.pipeHalfGap + VEHICLE_ARM.pipeHalfT + 0.015;
  const headTop = SIGNAL_HEAD_HEIGHT + VEHICLE_HOUSING.height / 2 - 0.04;
  for (const uOff of VEHICLE_ARM.clampOffsets) {
    const cu = armLength + uOff;
    pushPedLocalTube(
      sink,
      f,
      cu - VEHICLE_ARM.clampHalfU,
      cu + VEHICLE_ARM.clampHalfU,
      -clampD,
      clampD,
      armZ - VEHICLE_ARM.pipeHalfT - 0.015,
      armZ + VEHICLE_ARM.pipeHalfT + 0.015,
      VEHICLE_CLAMP_GRAY,
    );
    pushQuad(
      sink,
      pedPoint(f, cu - 0.025, -0.02, headTop),
      pedPoint(f, cu + 0.025, -0.02, headTop),
      pedPoint(f, cu + 0.025, -0.04, armZ - VEHICLE_ARM.pipeHalfT),
      pedPoint(f, cu - 0.025, -0.04, armZ - VEHICLE_ARM.pipeHalfT),
      VEHICLE_CLAMP_GRAY,
    );
  }
  // 灯器背面からパイプへ垂れる短い黒配線ケーブル（U字表現）
  const cabU = armLength - 0.14;
  pushQuad(
    sink,
    pedPoint(f, cabU - 0.015, -VEHICLE_HOUSING.depth / 2, SIGNAL_HEAD_HEIGHT + 0.08),
    pedPoint(f, cabU + 0.015, -VEHICLE_HOUSING.depth / 2, SIGNAL_HEAD_HEIGHT + 0.08),
    pedPoint(f, cabU + 0.015, -0.14, SIGNAL_HEAD_HEIGHT + 0.17),
    pedPoint(f, cabU - 0.015, -0.14, SIGNAL_HEAD_HEIGHT + 0.17),
    VEHICLE_CABLE_BLACK,
  );
  pushQuad(
    sink,
    pedPoint(f, cabU - 0.015, -0.14, SIGNAL_HEAD_HEIGHT + 0.17),
    pedPoint(f, cabU + 0.015, -0.14, SIGNAL_HEAD_HEIGHT + 0.17),
    pedPoint(f, cabU + 0.015, -VEHICLE_ARM.pipeHalfGap, armZ - VEHICLE_ARM.pipeHalfT),
    pedPoint(f, cabU - 0.015, -VEHICLE_ARM.pipeHalfGap, armZ - VEHICLE_ARM.pipeHalfT),
    VEHICLE_CABLE_BLACK,
  );
}

/**
 * 1柱分の車道用信号（薄型フラット灯器＋平行2本パイプアーム＋締結金具＋端子箱＋配線）を描く
 * @param sink 書き込み先
 * @param p 柱
 */
function pushVehicleSignal(sink: Sink, p: SignalPole): void {
  const f = vehicleFrame(p);
  pushVehicleMount(sink, f, p.armLength);
  pushVehicleHousing(sink, f, p.armLength);
}

/** 灯の色（点灯・消灯） */
export const LAMP_GREEN = new THREE.Color(0.05, 0.95, 0.75);
export const LAMP_YELLOW = new THREE.Color(1, 0.72, 0.05);
export const LAMP_RED = new THREE.Color(1, 0.12, 0.08);
export const LAMP_OFF = new THREE.Color(0.1, 0.11, 0.12);

/**
 * 柱の各部の直方体（柱・腕・車両用灯器・歩行者用灯器）
 * @param p 柱
 * @returns 直方体
 */
function poleBoxes(p: SignalPole): OrientedBox[] {
  const ax = Math.cos(p.armAngle);
  const ay = Math.sin(p.armAngle);
  const rx = -ay;
  const ry = ax;
  const half = VEHICLE_HOUSING.height / 2;
  return [
    { x: p.x, y: p.y, z0: p.z, z1: p.z + SIGNAL_POLE_HEIGHT, angle: 0, length: POLE_WIDTH, width: POLE_WIDTH },
    {
      x: p.x + (ax * p.armLength) / 2,
      y: p.y + (ay * p.armLength) / 2,
      z0: p.z + SIGNAL_ARM_HEIGHT - ARM_WIDTH / 2,
      z1: p.z + SIGNAL_ARM_HEIGHT + ARM_WIDTH / 2,
      angle: p.armAngle,
      length: p.armLength,
      width: ARM_WIDTH,
    },
    {
      x: p.headX,
      y: p.headY,
      z0: p.z + SIGNAL_HEAD_HEIGHT - half,
      z1: p.z + SIGNAL_HEAD_HEIGHT + half,
      angle: p.armAngle,
      length: VEHICLE_HOUSING.length,
      width: VEHICLE_HOUSING.depth,
    },
    {
      x: p.x + ax * PED_HOUSING.forwardOffset + rx * PED_HOUSING.sideOffset,
      y: p.y + ay * PED_HOUSING.forwardOffset + ry * PED_HOUSING.sideOffset,
      z0: p.z + PED_HOUSING.z0,
      z1: p.z + PED_HOUSING.z1,
      angle: p.armAngle + Math.PI / 2,
      length: PED_HOUSING.width,
      width: PED_HOUSING.depth,
    },
  ];
}

/**
 * 柱・腕・灯器の静的メッシュ
 * @param poles 柱
 * @returns メッシュ（柱が無ければ null）
 */
export function buildSignalPoleMesh(poles: readonly SignalPole[]): THREE.Mesh | null {
  if (poles.length === 0) return null;
  const sink: Sink = { pos: [], col: [] };
  for (const p of poles) {
    const [pole] = poleBoxes(p);
    pushBox(sink, pole, POLE_GRAY);
    pushVehicleSignal(sink, p);
    pushPedestrianSignal(sink, p);
  }
  return sinkToMesh(sink, 'trafficSignalPoles');
}

/**
 * 柱の影を落とす物体（柱と、宙に浮いた腕・灯器）
 * @param p 柱
 * @returns 影を落とす物体
 */
export function signalShadowCasters(p: SignalPole): ShadowCaster[] {
  return poleBoxes(p).map((b) => ({
    polygon: boxCorners(b),
    height: b.z1 - p.z,
    ...(b.z0 > p.z + 0.01 ? { baseHeight: b.z0 - p.z } : {}),
  }));
}

/**
 * 灯の位置（ワールド X・Y・高さ）と向き
 * @param p 柱
 * @param lamp 灯の番号（0 青・1 黄・2 赤・3 歩行者の赤・4 歩行者の青）
 * @returns 位置と向き
 */
export function lampPlacement(p: SignalPole, lamp: number): { x: number; y: number; z: number; facing: number } {
  if (lamp < 3 || lamp >= 5) {
    const isBack = lamp >= 5;
    const idx = isBack ? lamp - 5 : lamp;
    // 運転者から見て左から青・黄・赤（裏側は同じ箱の背面に同じ灯火色・反転配置で設置）
    const rx = -Math.sin(p.vehicleHeading);
    const ry = Math.cos(p.vehicleHeading);
    const k = (idx - 1) * VEHICLE_LAMP_SPACING * (isBack ? -1 : 1);
    const facing = isBack ? p.facing + Math.PI : p.facing;
    const offset = VEHICLE_HOUSING.depth / 2 + VEHICLE_LENS_PROTRUSION - LENS_DEPTH / 2;
    const fx = Math.cos(facing) * offset;
    const fy = Math.sin(facing) * offset;
    return { x: p.headX + rx * k + fx, y: p.headY + ry * k + fy, z: p.z + SIGNAL_HEAD_HEIGHT, facing };
  }
  const f = pedFrame(p);
  const d = PED_HOUSING.forwardOffset + PED_HOUSING.front + PED_LENS_PROTRUSION - LENS_DEPTH / 2;
  const [x, y, z] = pedPoint(f, PED_HOUSING.sideOffset, d, lamp === 3 ? PED_HEAD_HIGH : PED_HEAD_LOW);
  return { x, y, z, facing: p.armAngle };
}

/** 車両用の灯火 → 灯の番号 */
const VEHICLE_LAMP_INDEX = { green: 0, yellow: 1, red: 2 } as const;

/**
 * 灯火の組み合わせの番号（変わったときだけ色を書き換えるため）
 * @param p 柱
 * @param elapsedSec 経過時間 [s]
 * @returns 車両 0〜2 × 歩行者 0〜2（点滅の消えている間は 3）
 */
function lampCode(p: SignalPole, elapsedSec: number): number {
  const v = vehicleLampAt(p.timing, elapsedSec, p.vehicleHeading);
  const ped = pedestrianLampAt(p.timing, elapsedSec, p.roadHeading);
  const vi = VEHICLE_LAMP_INDEX[v];
  let pi = ped === 'stop' ? 2 : 0;
  if (ped === 'blink' && Math.floor(elapsedSec * PED_BLINK_HZ) % 2 === 1) pi = 3;
  return vi * 4 + pi;
}

/** 車両用の灯（0 = 青・1 = 黄・2 = 赤）が点いたときの色 */
const VEHICLE_LAMP_ON: readonly THREE.Color[] = [LAMP_GREEN, LAMP_YELLOW, LAMP_RED];

/**
 * 灯の色（灯火の組み合わせの番号から）
 * @param code 組み合わせ
 * @param lamp 灯の番号
 * @returns 色
 */
export function lampColor(code: number, lamp: number): THREE.Color {
  const vi = Math.floor(code / 4);
  const pi = code % 4;
  if (lamp < VEHICLE_LAMP_ON.length) return vi === lamp ? VEHICLE_LAMP_ON[lamp] : LAMP_OFF;
  if (lamp >= 5) {
    const backIdx = lamp - 5;
    return vi === backIdx ? VEHICLE_LAMP_ON[backIdx] : LAMP_OFF;
  }
  if (lamp === 3) return pi === 2 ? LAMP_RED : LAMP_OFF;
  return pi === 0 ? LAMP_GREEN : LAMP_OFF;
}

/** 灯りの光の板を路面から浮かせる高さ [m] */
const SIGNAL_GLOW_LIFT = 0.07;
/** 1 本の柱の灯りの光の板の数（車両用・歩行者用） */
const GLOWS_PER_POLE = 2;
const GLOW_BLACK = new THREE.Color(0, 0, 0);
let glowTexture: THREE.DataTexture | null = null;

/**
 * 灯りの光の板（全信号機で 1 つのインスタンス描画。加算合成・深度を書かない・霧を掛けない）
 * @param poles 柱
 * @returns インスタンス描画
 */
function createGlowMesh(poles: readonly SignalPole[]): THREE.InstancedMesh {
  glowTexture ??= createFalloffTexture(signalGlowFalloff);
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: glowTexture,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    visible: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, poles.length * GLOWS_PER_POLE));
  mesh.name = 'trafficSignalGlow';
  mesh.count = poles.length * GLOWS_PER_POLE;
  mesh.renderOrder = 6;
  mesh.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3();
  poles.forEach((p, i) => {
    const y = p.z + SIGNAL_GLOW_LIFT;
    const v = SIGNAL_VEHICLE_GLOW_RADIUS * 2;
    pos.set(
      p.headX + Math.cos(p.facing) * SIGNAL_VEHICLE_GLOW_REACH,
      y,
      p.headY + Math.sin(p.facing) * SIGNAL_VEHICLE_GLOW_REACH,
    );
    mesh.setMatrixAt(i * GLOWS_PER_POLE, m.compose(pos, q, scale.set(v, 1, v)));
    const w = SIGNAL_PED_GLOW_RADIUS * 2;
    pos.set(p.x + Math.cos(p.armAngle) * SIGNAL_PED_GLOW_REACH, y, p.y + Math.sin(p.armAngle) * SIGNAL_PED_GLOW_REACH);
    mesh.setMatrixAt(i * GLOWS_PER_POLE + 1, m.compose(pos, q, scale.set(w, 1, w)));
    mesh.setColorAt(i * GLOWS_PER_POLE, GLOW_BLACK);
    mesh.setColorAt(i * GLOWS_PER_POLE + 1, GLOW_BLACK);
  });
  return mesh;
}

/**
 * 信号機の灯（マップ全体で 1 つの InstancedMesh）と、灯りが照らす路面の光（1 つの InstancedMesh）
 */
export class TrafficSignalLights {
  readonly mesh: THREE.InstancedMesh;
  /** 灯りが照らす路面の光（柱ごとに車両用・歩行者用。§10.12） */
  readonly glowMesh: THREE.InstancedMesh;
  private readonly codes: Int8Array;
  private readonly glowColor = new THREE.Color();

  /**
   * @param poles 柱
   */
  constructor(private readonly poles: readonly SignalPole[]) {
    // レンズは小さく遠景・俯瞰では6角柱で見た目を変えずに三角形数を削減（64→24 tris）
    const geo = new THREE.CylinderGeometry(LENS_SIZE / 2, LENS_SIZE / 2, LENS_DEPTH, 6);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, poles.length * LAMPS_PER_POLE));
    this.mesh.name = 'trafficSignalLamps';
    this.mesh.count = poles.length * LAMPS_PER_POLE;
    this.codes = new Int8Array(poles.length).fill(-1);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);
    const up = new THREE.Vector3(0, 1, 0);
    poles.forEach((p, i) => {
      for (let lamp = 0; lamp < LAMPS_PER_POLE; lamp++) {
        const l = lampPlacement(p, lamp);
        // ローカル +Z（灯の正面）をワールドの向きへ（ワールド (cos, sin) → Three.js (x, z)）
        q.setFromAxisAngle(up, Math.PI / 2 - l.facing);
        m.compose(pos.set(l.x, l.z, l.y), q, one);
        this.mesh.setMatrixAt(i * LAMPS_PER_POLE + lamp, m);
        this.mesh.setColorAt(i * LAMPS_PER_POLE + lamp, LAMP_OFF);
      }
    });
    this.mesh.frustumCulled = false;
    this.glowMesh = createGlowMesh(poles);
  }

  /**
   * 灯りの光の強さ（灯りの強さ。昼 0 は描かない）
   * @param strength 0〜1
   */
  setGlowStrength(strength: number): void {
    const mat = this.glowMesh.material as THREE.MeshBasicMaterial;
    mat.opacity = strength;
    mat.visible = strength > 0.001;
    this.glowMesh.visible = mat.visible;
  }

  /**
   * 柱の灯りの光の色を、点いている灯の色にする
   * @param i 柱の番号
   * @param code 灯火の組み合わせ
   */
  private writeGlow(i: number, code: number): void {
    const vehicle = lampColor(code, Math.floor(code / 4));
    this.glowMesh.setColorAt(i * GLOWS_PER_POLE, this.glowColor.copy(vehicle).multiplyScalar(SIGNAL_GLOW_GAIN));
    const pi = code % 4;
    let ped = GLOW_BLACK;
    if (pi === 2) ped = LAMP_RED;
    else if (pi === 0) ped = LAMP_GREEN;
    this.glowMesh.setColorAt(i * GLOWS_PER_POLE + 1, this.glowColor.copy(ped).multiplyScalar(SIGNAL_GLOW_GAIN));
  }

  /**
   * 灯火を進める（変わった柱の灯だけ色を書き換える）
   * @param elapsedSec ワールドの経過時間 [s]
   */
  update(elapsedSec: number): void {
    let dirty = false;
    for (let i = 0; i < this.poles.length; i++) {
      const code = lampCode(this.poles[i], elapsedSec);
      if (code === this.codes[i]) continue;
      this.codes[i] = code;
      for (let lamp = 0; lamp < LAMPS_PER_POLE; lamp++) {
        this.mesh.setColorAt(i * LAMPS_PER_POLE + lamp, lampColor(code, lamp));
      }
      this.writeGlow(i, code);
      dirty = true;
    }
    if (!dirty) return;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    if (this.glowMesh.instanceColor) this.glowMesh.instanceColor.needsUpdate = true;
  }

  /** 破棄 */
  dispose(): void {
    for (const m of [this.mesh, this.glowMesh]) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
      m.dispose();
    }
  }
}
