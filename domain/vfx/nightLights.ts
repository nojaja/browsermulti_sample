/**
 * 夕方・夜の灯り（visual_update_daytime_tokyo_spec §10.2〜§10.5）
 *
 * - 灯りの強さは時間帯の補間（§10.1）から求める（昼 0・夕方 0.8・夜 1）
 * - ビル窓の発光は 3.4m の階・2.5m の柱間ごとに決定論的なハッシュで点灯・消灯を決める（GLSL と同じ式）
 * - ネオン・街灯は発光面と路面の光だまり（加算合成の板）の配置を決める
 * - 車両の路面照射は前方の扇形と後方の赤い楕円、警察ヘリのサーチライトは自機の周りを追う円
 * 描画側はこの結果を板・uniform へ写すだけにする。毎フレームの計算は割り当てを行わない。
 */

import type { DayBlend } from './dayCycle';
import { dayBlendWeight } from './dayCycle';

/** 時間帯ごとの灯りの強さ */
export const NIGHT_LIGHT_WEIGHTS = { noon: 0, dusk: 0.8, night: 1 } as const;

/**
 * 灯りの強さ（0 = 昼で灯さない）
 * @param blend 時間帯の補間
 * @returns 0〜1
 */
export function nightLightStrength(blend: DayBlend): number {
  return dayBlendWeight(blend, NIGHT_LIGHT_WEIGHTS);
}

// ---- §10.2 ビル窓の発光 ----

/** 窓の点灯を決める階の高さ・柱間 [m] */
export const WINDOW_FLOOR_METERS = 3.4;
export const WINDOW_BAY_METERS = 2.5;
/** 点灯している窓の割合 */
export const WINDOW_LIT_RATIO = 0.55;
/** 窓の灯りの色（暖色の蛍光灯）と強さ */
export const WINDOW_GLOW_RGB: readonly [number, number, number] = [1, 0.82, 0.52];
export const WINDOW_GLOW_INTENSITY = 1.6;

/**
 * 0〜1 の小数部（GLSL の fract と同じ）
 * @param v 値
 * @returns 小数部
 */
function fract(v: number): number {
  return v - Math.floor(v);
}

/**
 * 窓の区画のハッシュ（GLSL の WINDOW_LIT_GLSL と同じ式）
 * @param bx 柱間の番号（X）
 * @param by 柱間の番号（Y）
 * @param floor 階の番号
 * @returns 0〜1
 */
export function windowCellHash(bx: number, by: number, floor: number): number {
  return fract(Math.sin(bx * 12.9898 + by * 78.233 + floor * 37.719) * 43758.5453);
}

/**
 * ワールド座標の点の窓が点灯しているか
 * @param x ワールド X
 * @param y ワールド Y
 * @param z 高さ
 * @returns 点灯なら true
 */
export function isWindowLit(x: number, y: number, z: number): boolean {
  const h = windowCellHash(
    Math.floor(x / WINDOW_BAY_METERS),
    Math.floor(y / WINDOW_BAY_METERS),
    Math.floor(z / WINDOW_FLOOR_METERS),
  );
  return h < WINDOW_LIT_RATIO;
}

/**
 * 小数を GLSL の float リテラルにする
 * @param v 値
 * @returns リテラル
 */
function glslFloat(v: number): string {
  return Number.isInteger(v) ? `${v}.0` : `${v}`;
}

/**
 * 窓の点灯の GLSL（Three.js の座標: wp.x = ワールド X、wp.z = ワールド Y、wp.y = 高さ。結果は float windowLit）
 */
export const WINDOW_LIT_GLSL = `
vec3 winCell = floor(vec3(wp.x / ${glslFloat(WINDOW_BAY_METERS)}, wp.z / ${glslFloat(WINDOW_BAY_METERS)}, wp.y / ${glslFloat(WINDOW_FLOOR_METERS)}));
float winHash = fract(sin(winCell.x * 12.9898 + winCell.y * 78.233 + winCell.z * 37.719) * 43758.5453);
float windowLit = step(winHash, ${glslFloat(WINDOW_LIT_RATIO)});
`;

/**
 * アトラスの画素が窓（ガラス）か。青みの強い画素を窓とみなす（窓マスクの生成に使う。scripts/building_atlas.mjs と同じ判定）
 * @param r 赤（0〜255）
 * @param g 緑
 * @param b 青
 * @param a 不透明度
 * @returns 窓なら true
 */
export function isWindowPixel(r: number, g: number, b: number, a = 255): boolean {
  return a > 0 && b - r >= 35 && b >= g && b >= 120;
}

// ---- §10.3 ネオン看板・街灯 ----

/** 光る板（4 隅。反時計回り）と色 */
export interface GlowQuad {
  corners: [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];
  /** 色（0〜1 の RGB） */
  rgb: readonly [number, number, number];
  /** 板の中心からの減衰（true = 中心が明るく縁へ消える光だまり） */
  pool: boolean;
}

/** 街灯の光だまりの半径・道路側へのずれ・高さ・色 */
export const LAMP_POOL_RADIUS = 5;
export const LAMP_POOL_REACH = 1.5;
export const LAMP_POOL_LIFT = 0.06;
export const LAMP_POOL_RGB: readonly [number, number, number] = [1, 0.78, 0.45];
/** 袖看板の下の色付きの光だまりの半径 */
export const SIGN_POOL_RADIUS = 3;
/** 看板の発光面を面からこれだけ浮かせる [m] */
const GLOW_OFFSET = 0.04;

/**
 * 16 進の色を 0〜1 の RGB にする（ネオンらしく少し明るくする）
 * @param hex 色
 * @returns RGB
 */
export function neonRgb(hex: number): [number, number, number] {
  const c = [(hex >> 16) & 0xff, (hex >> 8) & 0xff, hex & 0xff].map((v) => v / 255);
  const m = Math.max(0.001, ...c);
  return c.map((v) => Math.min(1, 0.25 + (v / m) * 0.75)) as [number, number, number];
}

/**
 * 水平な光だまり（正方形の板。描画で中心から縁へ消える）
 * @param x 中心 X
 * @param y 中心 Y
 * @param z 高さ
 * @param radius 半径
 * @param rgb 色
 * @returns 板
 */
export function poolQuad(x: number, y: number, z: number, radius: number, rgb: readonly [number, number, number]): GlowQuad {
  return {
    corners: [
      [x - radius, y - radius, z],
      [x + radius, y - radius, z],
      [x + radius, y + radius, z],
      [x - radius, y + radius, z],
    ],
    rgb,
    pool: true,
  };
}

/** 街灯（地図の配置物） */
export interface LampObject {
  x: number;
  y: number;
  z: number;
  rotationRad: number;
}

/**
 * 街灯の路面の光だまり（灯具は道路側を向くので、その向きへ少しずらす）
 * @param lamp 街灯
 * @param groundAt 地面の高さ
 * @returns 光だまり
 */
export function lampPool(lamp: LampObject, groundAt: (x: number, y: number) => number): GlowQuad {
  const x = lamp.x + Math.cos(lamp.rotationRad) * LAMP_POOL_REACH;
  const y = lamp.y + Math.sin(lamp.rotationRad) * LAMP_POOL_REACH;
  return poolQuad(x, y, groundAt(x, y) + LAMP_POOL_LIFT, LAMP_POOL_RADIUS, LAMP_POOL_RGB);
}

/** 袖看板（建物から突き出す看板） */
export interface SignBox {
  x: number;
  y: number;
  zBottom: number;
  height: number;
  width: number;
  depth: number;
  colorHex: number;
  angleRad?: number;
}

/**
 * 袖看板の発光面（幅方向の両面）と、真下の路面の色付きの光だまり
 * @param s 袖看板
 * @param groundAt 地面の高さ
 * @returns 光る板
 */
export function signGlowQuads(s: SignBox, groundAt: (x: number, y: number) => number): GlowQuad[] {
  const a = s.angleRad ?? 0;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const hw = s.width / 2;
  const nd = s.depth / 2 + GLOW_OFFSET;
  const rgb = neonRgb(s.colorHex);
  const z0 = s.zBottom;
  const z1 = s.zBottom + s.height;
  const out: GlowQuad[] = [];
  for (const side of [1, -1]) {
    const cx = s.x - uy * nd * side;
    const cy = s.y + ux * nd * side;
    const p0: [number, number, number] = [cx - ux * hw * side, cy - uy * hw * side, z0];
    const p1: [number, number, number] = [cx + ux * hw * side, cy + uy * hw * side, z0];
    out.push({ corners: [p0, p1, [p1[0], p1[1], z1], [p0[0], p0[1], z1]], rgb, pool: false });
  }
  out.push(poolQuad(s.x, s.y, groundAt(s.x, s.y) + LAMP_POOL_LIFT, SIGN_POOL_RADIUS, rgb));
  return out;
}

/** 屋上広告塔（rooftopPlan の billboard） */
export interface BillboardItem {
  x: number;
  y: number;
  w: number;
  d: number;
  z: number;
  h: number;
  facing?: readonly [number, number];
  colorHex?: number;
}

/** 屋上広告塔の脚の高さ（rooftopMesh と同じ） */
const BILLBOARD_LEG = 1;

/**
 * 屋上広告塔の表面の発光面
 * @param it 広告塔
 * @returns 光る板
 */
export function billboardGlowQuad(it: BillboardItem): GlowQuad {
  const f = it.facing ?? [0, 1];
  const width = f[1] !== 0 ? it.w : it.d;
  const depth = f[1] !== 0 ? it.d : it.w;
  const hw = width / 2;
  const front = depth / 2 + GLOW_OFFSET;
  // 幅の向き（表通りの向きを左へ 90° 回す）
  const ux = -f[1];
  const uy = f[0];
  const cx = it.x + f[0] * front;
  const cy = it.y + f[1] * front;
  const z0 = it.z + BILLBOARD_LEG;
  const z1 = it.z + it.h;
  const p0: [number, number, number] = [cx - ux * hw, cy - uy * hw, z0];
  const p1: [number, number, number] = [cx + ux * hw, cy + uy * hw, z0];
  return { corners: [p0, p1, [p1[0], p1[1], z1], [p0[0], p0[1], z1]], rgb: neonRgb(it.colorHex ?? 0xe2e8f0), pool: false };
}

// ---- §10.4 車両の路面照射 ----

/** 前方の扇形の長さ・開き（半幅）・後方の楕円の長さ・幅 [m] */
export const HEADLIGHT_POOL_LENGTH = 12;
export const HEADLIGHT_POOL_HALF_WIDTH = 4;
export const TAIL_POOL_LENGTH = 2.2;
export const TAIL_POOL_WIDTH = 2.4;
/** 路面照射を描く最大の距離（カメラの注視点から）[m] */
export const VEHICLE_LIGHT_RANGE = 90;

/** 照射の板の置き方（中心・向き・大きさ） */
export interface LightPoolPose {
  x: number;
  y: number;
  heading: number;
  length: number;
  width: number;
}

/** 車両（位置・向き・車長） */
export interface LitVehicle {
  x: number;
  y: number;
  angle: number;
  length: number;
}

/**
 * 前方の扇形の置き方（車体の前端から前へ伸びる。割り当てなし）
 * @param v 車両
 * @param out 書き込み先
 * @returns out
 */
export function headlightPoolPose(v: LitVehicle, out: LightPoolPose): LightPoolPose {
  const c = Math.cos(v.angle);
  const s = Math.sin(v.angle);
  const d = v.length / 2 + HEADLIGHT_POOL_LENGTH / 2;
  out.x = v.x + c * d;
  out.y = v.y + s * d;
  out.heading = v.angle;
  out.length = HEADLIGHT_POOL_LENGTH;
  out.width = HEADLIGHT_POOL_HALF_WIDTH * 2;
  return out;
}

/**
 * 後方の赤い楕円の置き方（車体の後端のすぐ後ろ。割り当てなし）
 * @param v 車両
 * @param out 書き込み先
 * @returns out
 */
export function tailPoolPose(v: LitVehicle, out: LightPoolPose): LightPoolPose {
  const c = Math.cos(v.angle);
  const s = Math.sin(v.angle);
  const d = v.length / 2 + TAIL_POOL_LENGTH / 2 - 0.3;
  out.x = v.x - c * d;
  out.y = v.y - s * d;
  out.heading = v.angle;
  out.length = TAIL_POOL_LENGTH;
  out.width = TAIL_POOL_WIDTH;
  return out;
}

// ---- §10.5 警察ヘリのサーチライト ----

/** サーチライトを出す手配度 */
export const SEARCHLIGHT_MIN_WANTED = 4;
/** 地面の円の半径・自機の周りをさまよう半径 [m] */
export const SEARCHLIGHT_RADIUS = 6;
export const SEARCHLIGHT_WANDER = 4.5;
/** 光の柱の高さ [m] */
export const SEARCHLIGHT_BEAM_HEIGHT = 40;

/**
 * サーチライトを出すか
 * @param wantedLevel 手配度
 * @param lightStrength 灯りの強さ（昼 0）
 * @returns 出すなら true
 */
export function isSearchlightActive(wantedLevel: number, lightStrength: number): boolean {
  return wantedLevel >= SEARCHLIGHT_MIN_WANTED && lightStrength > 0.001;
}

/**
 * サーチライトの円の自機からのずれ（2 つの周期を重ねてゆっくりさまよう。割り当てなし）
 * @param timeSec 時刻 [s]
 * @param out 書き込み先
 * @param out.x ずれ X
 * @param out.y ずれ Y
 * @returns out
 */
export function searchlightOffset(timeSec: number, out: { x: number; y: number }): { x: number; y: number } {
  out.x = SEARCHLIGHT_WANDER * Math.sin(timeSec * 0.53) * Math.cos(timeSec * 0.21);
  out.y = SEARCHLIGHT_WANDER * Math.sin(timeSec * 0.37 + 1.3);
  return out;
}
