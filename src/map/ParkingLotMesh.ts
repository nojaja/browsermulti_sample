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
} from '../domain/placement/parkingLots';
import { pushQuad, type Sink, sinkToMesh } from './StreetDressingMesh';
import type { GroundHeightFn } from './WorldShadowBuilder';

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

/**
 * ローカル軸平行の直方体（天面と 4 側面）を描画する
 * @param sink 書き込み先
 * @param t 変換情報
 * @param x0 ローカル X 最小
 * @param x1 ローカル X 最大
 * @param y0 ローカル Y 最小
 * @param y1 ローカル Y 最大
 * @param z0 相対 Z 最小
 * @param z1 相対 Z 最大
 * @param color 色
 */
function pushLocalBox(
  sink: Sink,
  t: LotLocalTransform,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  color: THREE.Color,
): void {
  const b00 = toWorld(t, x0, y0, z0);
  const b10 = toWorld(t, x1, y0, z0);
  const b11 = toWorld(t, x1, y1, z0);
  const b01 = toWorld(t, x0, y1, z0);
  const t00 = toWorld(t, x0, y0, z1);
  const t10 = toWorld(t, x1, y0, z1);
  const t11 = toWorld(t, x1, y1, z1);
  const t01 = toWorld(t, x0, y1, z1);

  pushQuad(sink, t00, t10, t11, t01, color); // 天面
  pushQuad(sink, b00, b10, t10, t00, color); // -Y 面
  pushQuad(sink, b10, b11, t11, t10, color); // +X 面
  pushQuad(sink, b11, b01, t01, t11, color); // +Y 面
  pushQuad(sink, b01, b00, t00, t01, color); // -X 面
}

/**
 * ローカル水平矩形（床面・ライン）を描画する
 * @param sink 書き込み先
 * @param t 変換情報
 * @param x0 ローカル X 最小
 * @param x1 ローカル X 最大
 * @param y0 ローカル Y 最小
 * @param y1 ローカル Y 最大
 * @param z 相対高さ
 * @param color 色
 */
function pushLocalRect(
  sink: Sink,
  t: LotLocalTransform,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z: number,
  color: THREE.Color,
): void {
  pushQuad(sink, toWorld(t, x0, y0, z), toWorld(t, x1, y0, z), toWorld(t, x1, y1, z), toWorld(t, x0, y1, z), color);
}

/**
 * アスファルト舗装面と入口の黄色いアクセント帯を描画する
 * @param sink 書き込み先
 * @param t 変換情報
 */
function pushLotGround(sink: Sink, t: LotLocalTransform): void {
  const hw = t.localW * 0.5;
  const hd = t.localD * 0.5;
  pushLocalRect(sink, t, -hw, hw, -hd, hd, ASPHALT_Z_OFFSET, COLOR_ASPHALT);
  // 入口（+Y 側）の警戒イエロー帯
  pushLocalRect(sink, t, -hw + 0.15, hw - 0.15, hd - 0.35, hd - 0.12, LINE_Z_OFFSET, COLOR_TIMES_YELLOW);
  // 手前の乗り入れ案内アスファルト暗帯
  pushLocalRect(sink, t, -hw + 0.15, hw - 0.15, hd - 0.9, hd - 0.35, ASPHALT_Z_OFFSET + 0.01, COLOR_ASPHALT_STRIPE);
}

/**
 * 外周フェンスの支柱群を描画する
 * @param sink 書き込み先
 * @param t 変換情報
 * @param railZ1 レール上端高さ
 */
function pushPerimeterFencePosts(sink: Sink, t: LotLocalTransform, railZ1: number): void {
  const hw = t.localW * 0.5;
  const hd = t.localD * 0.5;
  const backPosts = Math.max(2, Math.round(t.localW / 3.0) + 1);
  for (let i = 0; i < backPosts; i++) {
    const px = -hw + 0.09 + ((t.localW - 0.18) * i) / (backPosts - 1);
    pushLocalBox(
      sink,
      t,
      px - 0.04,
      px + 0.04,
      -hd + 0.05,
      -hd + 0.13,
      ASPHALT_Z_OFFSET,
      railZ1 + 0.06,
      COLOR_FENCE_POST,
    );
  }
  const sidePosts = Math.max(2, Math.round(t.localD / 3.0) + 1);
  for (const side of [-1, 1]) {
    const px = side < 0 ? -hw + 0.09 : hw - 0.09;
    for (let i = 0; i < sidePosts; i++) {
      const py = -hd + 0.09 + ((t.localD - 0.55) * i) / (sidePosts - 1);
      pushLocalBox(
        sink,
        t,
        px - 0.04,
        px + 0.04,
        py - 0.04,
        py + 0.04,
        ASPHALT_Z_OFFSET,
        railZ1 + 0.06,
        COLOR_FENCE_POST,
      );
    }
  }
}

/**
 * 道路側（+Y）を開口した外周縁石・黄色いガードパイプフェンスを描画する
 * @param sink 書き込み先
 * @param t 変換情報
 */
function pushLotPerimeterFence(sink: Sink, t: LotLocalTransform): void {
  const hw = t.localW * 0.5;
  const hd = t.localD * 0.5;
  const railZ0 = 0.62;
  const railZ1 = 0.72;
  const curbH = 0.18;

  // 奥側（-Y）の縁石とガードレール
  pushLocalBox(sink, t, -hw, hw, -hd, -hd + 0.18, ASPHALT_Z_OFFSET, ASPHALT_Z_OFFSET + curbH, COLOR_TIMES_BLACK);
  pushLocalBox(sink, t, -hw + 0.05, hw - 0.05, -hd + 0.05, -hd + 0.13, railZ0, railZ1, COLOR_TIMES_YELLOW);

  // 左右（-X / +X）の縁石とガードレール
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -hw : hw - 0.18;
    const x1 = side < 0 ? -hw + 0.18 : hw;
    pushLocalBox(sink, t, x0, x1, -hd, hd - 0.35, ASPHALT_Z_OFFSET, ASPHALT_Z_OFFSET + curbH, COLOR_TIMES_BLACK);
    const rx0 = side < 0 ? -hw + 0.05 : hw - 0.13;
    const rx1 = side < 0 ? -hw + 0.13 : hw - 0.05;
    pushLocalBox(sink, t, rx0, rx1, -hd + 0.05, hd - 0.4, railZ0, railZ1, COLOR_TIMES_YELLOW);
  }

  pushPerimeterFencePosts(sink, t, railZ1);
}

/**
 * 1 駐車枠（白線・車止めブロック・フラップ板）を描画する
 * @param sink 書き込み先
 * @param t 変換情報
 * @param s 駐車枠記述子
 */
function pushParkingStall(sink: Sink, t: LotLocalTransform, s: ParkingStallDescriptor): void {
  const hw = s.width * 0.5;
  const hd = s.depth * 0.5;
  const x0 = s.localX - hw;
  const x1 = s.localX + hw;
  const y0 = s.localY - hd;
  const y1 = s.localY + hd;
  const lw = 0.09;

  // 白線（左・右・奥）
  pushLocalRect(sink, t, x0 - lw * 0.5, x0 + lw * 0.5, y0, y1, LINE_Z_OFFSET, COLOR_LINE_WHITE);
  pushLocalRect(sink, t, x1 - lw * 0.5, x1 + lw * 0.5, y0, y1, LINE_Z_OFFSET, COLOR_LINE_WHITE);
  pushLocalRect(sink, t, x0, x1, y0, y0 + lw, LINE_Z_OFFSET, COLOR_LINE_WHITE);

  // 奥側の車止めブロック（左右 2 本）
  const stopY0 = y0 + 0.55;
  const stopY1 = stopY0 + 0.18;
  for (const offset of [-0.55, 0.55]) {
    if (Math.abs(offset) + 0.3 > hw) continue;
    pushLocalBox(
      sink,
      t,
      s.localX + offset - 0.28,
      s.localX + offset + 0.28,
      stopY0,
      stopY1,
      ASPHALT_Z_OFFSET,
      ASPHALT_Z_OFFSET + 0.13,
      COLOR_WHEEL_STOP,
    );
    pushLocalBox(
      sink,
      t,
      s.localX + offset - 0.22,
      s.localX + offset + 0.22,
      stopY1 - 0.02,
      stopY1 + 0.01,
      ASPHALT_Z_OFFSET + 0.05,
      ASPHALT_Z_OFFSET + 0.11,
      COLOR_TIMES_YELLOW,
    );
  }

  // フラップ板（ロック板）
  const flapY = s.localY - 0.15;
  const flapW = Math.min(1.4, s.width * 0.62);
  pushLocalBox(
    sink,
    t,
    s.localX - flapW * 0.5,
    s.localX + flapW * 0.5,
    flapY - 0.22,
    flapY + 0.22,
    ASPHALT_Z_OFFSET,
    ASPHALT_Z_OFFSET + 0.05,
    COLOR_FLAP_BASE,
  );
  const flapHeight = s.flapRaised ? 0.24 : 0.09;
  pushLocalBox(
    sink,
    t,
    s.localX - flapW * 0.44,
    s.localX + flapW * 0.44,
    flapY - 0.14,
    flapY + 0.14,
    ASPHALT_Z_OFFSET + 0.04,
    ASPHALT_Z_OFFSET + flapHeight,
    COLOR_TIMES_YELLOW,
  );
}

/**
 * 看板の前後面にピクセル風の「P」マークを描画する
 * @param sink 書き込み先
 * @param t 変換情報
 * @param sx 看板中心ローカル X
 * @param sy 看板中心ローカル Y
 * @param faceOffsetY 前後面の Y オフセット
 * @param z0 マーク下端高さ
 */
function pushLetterP(sink: Sink, t: LotLocalTransform, sx: number, sy: number, faceOffsetY: number, z0: number): void {
  const py = sy + faceOffsetY;
  // 縦棒
  pushLocalBox(sink, t, sx - 0.24, sx - 0.1, py - 0.015, py + 0.015, z0, z0 + 0.72, COLOR_TIMES_BLACK);
  // 上横棒
  pushLocalBox(sink, t, sx - 0.24, sx + 0.2, py - 0.015, py + 0.015, z0 + 0.58, z0 + 0.72, COLOR_TIMES_BLACK);
  // 中横棒
  pushLocalBox(sink, t, sx - 0.24, sx + 0.2, py - 0.015, py + 0.015, z0 + 0.3, z0 + 0.44, COLOR_TIMES_BLACK);
  // 右縦棒（ループ）
  pushLocalBox(sink, t, sx + 0.08, sx + 0.22, py - 0.015, py + 0.015, z0 + 0.32, z0 + 0.7, COLOR_TIMES_BLACK);
}

/**
 * タイムズ風の黄色い「P」ポール看板と満空ランプを描画する
 * @param sink 書き込み先
 * @param t 変換情報
 * @param lot パーキング記述子
 */
function pushTimesSign(sink: Sink, t: LotLocalTransform, lot: ParkingLotDescriptor): void {
  const { localX: sx, localY: sy } = lot.signPos;
  // ポール支柱
  pushLocalBox(sink, t, sx - 0.07, sx + 0.07, sy - 0.07, sy + 0.07, ASPHALT_Z_OFFSET, 4.1, COLOR_TIMES_YELLOW);
  // 黒い外枠ボックス
  pushLocalBox(sink, t, sx - 0.58, sx + 0.58, sy - 0.14, sy + 0.14, 3.05, 4.35, COLOR_TIMES_BLACK);
  // 黄色い看板パネル
  pushLocalBox(sink, t, sx - 0.5, sx + 0.5, sy - 0.155, sy + 0.155, 3.13, 4.27, COLOR_TIMES_YELLOW);
  // 前後面の「P」マーク
  pushLetterP(sink, t, sx, sy, 0.17, 3.38);
  pushLetterP(sink, t, sx, sy, -0.17, 3.38);
  // 下部の満空インジケータ（緑 = 空車, 赤 = 満車）
  const lampColor = lot.isVacant ? COLOR_VACANT_GREEN : COLOR_FULL_RED;
  pushLocalBox(sink, t, sx - 0.48, sx + 0.48, sy - 0.15, sy + 0.15, 2.75, 3.02, COLOR_TIMES_BLACK);
  pushLocalBox(sink, t, sx - 0.32, sx + 0.32, sy - 0.165, sy + 0.165, 2.81, 2.96, lampColor);
}

/**
 * 料金精算機（黄色ボディ＋黒パネル＋小ひさし）を描画する
 * @param sink 書き込み先
 * @param t 変換情報
 * @param lot パーキング記述子
 */
function pushPayMachine(sink: Sink, t: LotLocalTransform, lot: ParkingLotDescriptor): void {
  const { localX: mx, localY: my } = lot.payMachinePos;
  // 台座
  pushLocalBox(sink, t, mx - 0.36, mx + 0.36, my - 0.3, my + 0.3, ASPHALT_Z_OFFSET, 0.18, COLOR_WHEEL_STOP);
  // 本体（タイムズイエロー）
  pushLocalBox(sink, t, mx - 0.28, mx + 0.28, my - 0.22, my + 0.22, 0.18, 1.58, COLOR_TIMES_YELLOW);
  // 操作パネル画面
  pushLocalBox(sink, t, mx - 0.2, mx + 0.2, my + 0.2, my + 0.24, 0.92, 1.38, COLOR_MACHINE_SCREEN);
  pushLocalBox(sink, t, mx - 0.2, mx + 0.2, my - 0.24, my - 0.2, 0.92, 1.38, COLOR_MACHINE_SCREEN);
  // 上部ひさし
  pushLocalBox(sink, t, mx - 0.38, mx + 0.38, my - 0.36, my + 0.36, 1.58, 1.66, COLOR_MACHINE_ROOF);
}

/**
 * 敷地内照明ポールを描画する
 * @param sink 書き込み先
 * @param t 変換情報
 * @param lot パーキング記述子
 */
function pushLotLights(sink: Sink, t: LotLocalTransform, lot: ParkingLotDescriptor): void {
  for (const lp of lot.lightPositions) {
    const { localX: lx, localY: ly } = lp;
    pushLocalBox(sink, t, lx - 0.05, lx + 0.05, ly - 0.05, ly + 0.05, ASPHALT_Z_OFFSET, 3.85, COLOR_LIGHT_POLE);
    pushLocalBox(sink, t, lx - 0.18, lx + 0.18, ly - 0.12, ly + 0.28, 3.82, 3.96, COLOR_LIGHT_POLE);
    pushLocalBox(sink, t, lx - 0.13, lx + 0.13, ly - 0.06, ly + 0.22, 3.79, 3.84, COLOR_LIGHT_HEAD);
  }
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
    pushPayMachine(sink, t, lot);
    pushLotLights(sink, t, lot);
  }

  if (sink.pos.length === 0) return null;
  const mesh = sinkToMesh(sink, 'parkingLots');
  mesh.userData.noOcclusion = true;
  return mesh;
}
