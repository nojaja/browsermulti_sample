/**
 * 夕方・夜の灯り（visual_update_daytime_tokyo_spec §10.2〜§10.5）
 *
 * - 灯りの強さは時間帯の補間（§10.1）から求める（昼 0・夕方 0.8・夜 1）
 * - ビル窓の発光は 3.4m の階・2.5m の柱間ごとに決定論的なハッシュで点灯・消灯を決める（GLSL と同じ式）
 * - ネオン・街灯は発光面と路面の光だまり（加算合成の板）の配置を決める
 * - 車両の路面照射は前方の扇形と後方の赤い楕円、警察ヘリのサーチライトは自機の周りを追う円
 * 描画側はこの結果を板・uniform へ写すだけにする。毎フレームの計算は割り当てを行わない。
 */

import { signedArea } from '../math/bounds';
import { evenPositions } from '../math/cellGrid';
import { smoothstep } from '../math/scalar';
import { billboardSpan } from '../placement/rooftopMesh';
import type { DayBlend } from './dayCycle';
import { dayBlendWeight } from './dayCycle';
import { glslFloat } from './glsl';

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

/** 時間帯ごとの路面標示の明るさ（§10.9。光を受けない白を夜は暗くする） */
export const MARKING_BRIGHTNESS_WEIGHTS = { noon: 1, dusk: 0.55, night: 0.22 } as const;

/**
 * 路面標示の明るさの係数（§10.9）
 * @param blend 時間帯の補間
 * @returns 係数（昼 1）
 */
export function markingBrightness(blend: DayBlend): number {
  return dayBlendWeight(blend, MARKING_BRIGHTNESS_WEIGHTS);
}

// ---- §10.2 ビル窓の発光 ----

/** 窓の点灯を決める階の高さ・柱間 [m] */
export const WINDOW_FLOOR_METERS = 3.4;
export const WINDOW_BAY_METERS = 2.5;
/** 点灯している窓の割合 */
export const WINDOW_LIT_RATIO = 0.42;
/** 窓の灯りの色（暖色の蛍光灯）と強さ */
export const WINDOW_GLOW_RGB: readonly [number, number, number] = [1, 0.82, 0.52];
export const WINDOW_GLOW_INTENSITY = 1.05;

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

// ---- §10.10 窓明かりのこぼれ光・§10.11 店舗の 1 階の明かり ----

/** こぼれ光の光だまりの半径・壁からのずれ・間隔 [m] と、窓の灯りの色に掛ける強さ（街灯より暗い） */
export const WINDOW_SPILL_RADIUS = 3;
export const WINDOW_SPILL_OFFSET = 1;
export const WINDOW_SPILL_SPACING = 4;
export const WINDOW_SPILL_GAIN = 0.26;
/** 1 階の明かりの色（こぼれ光より強い暖色） */
export const SHOP_FRONT_RGB: readonly [number, number, number] = [0.62, 0.5, 0.32];
/** 日除けの張り出し・扉の幅から外へ広げる量・入口の前の奥行き・両端で 0 へ落とす幅・壁からの隙間 [m] */
export const SHOP_FRONT_SPILL = 1.2;
export const SHOP_ENTRANCE_DEPTH = 2.2;
export const SHOP_FRONT_END_FADE = 0.8;
export const SHOP_FRONT_WALL_GAP = 0.05;
/** 光だまりを地面から浮かせる高さ */
const WALL_POOL_LIFT = 0.05;

/** 足元の辺（始点・外向きの法線・長さ） */
interface FootprintEdge {
  ax: number;
  ay: number;
  dx: number;
  dy: number;
  nx: number;
  ny: number;
  len: number;
}

/**
 * 足元の多角形の辺（向きを問わず外向きの法線を付ける）
 * @param footprint 足元の多角形
 * @returns 辺
 */
function footprintEdges(footprint: ReadonlyArray<readonly [number, number]>): FootprintEdge[] {
  const n = footprint.length;
  if (n < 3) return [];
  // 反時計回り（面積が正）なら右手側が外
  const out = signedArea(footprint) > 0 ? 1 : -1;
  return footprint.map((a, i) => {
    const b = footprint[(i + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dx = len > 0 ? (b[0] - a[0]) / len : 0;
    const dy = len > 0 ? (b[1] - a[1]) / len : 0;
    return { ax: a[0], ay: a[1], dx, dy, nx: dy * out, ny: -dx * out, len };
  });
}

/** 辺に沿って光だまりを並べる指定 */
interface WallPoolSpec {
  radius: number;
  offset: number;
  spacing: number;
  rgb: readonly [number, number, number];
  group: GlowGroup;
}

/**
 * 辺に沿って光だまりを並べる（max(1, round(長さ / 間隔)) 個を、辺を個数で割った区間の中央へ。壁から外へずらす）
 * @param e 辺
 * @param spec 並べ方
 * @param groundAt 地面の高さ
 * @param out 出力先
 */
function pushWallPools(
  e: FootprintEdge,
  spec: WallPoolSpec,
  groundAt: (x: number, y: number) => number,
  out: GlowQuad[],
): void {
  if (e.len <= 0) return;
  const count = Math.max(1, Math.round(e.len / spec.spacing));
  const step = e.len / count;
  for (const t of evenPositions(step / 2, e.len, step)) {
    const x = e.ax + e.dx * t + e.nx * spec.offset;
    const y = e.ay + e.dy * t + e.ny * spec.offset;
    out.push({ ...poolQuad(x, y, groundAt(x, y) + WALL_POOL_LIFT, spec.radius, spec.rgb), group: spec.group });
  }
}

/** こぼれ光の色（窓の灯りの色 × 0.2） */
const WINDOW_SPILL_RGB: readonly [number, number, number] = [
  WINDOW_GLOW_RGB[0] * WINDOW_SPILL_GAIN,
  WINDOW_GLOW_RGB[1] * WINDOW_SPILL_GAIN,
  WINDOW_GLOW_RGB[2] * WINDOW_SPILL_GAIN,
];

/**
 * 夜の窓明かりのこぼれ光（足元の各辺に沿って 4m ごと、壁から外へ 1m に半径 3m の光だまり。§10.10）
 * @param footprint 建物の足元の多角形（向きは問わない）
 * @param groundAt 地面の高さ
 * @returns 光だまり
 */
export function windowSpillPools(
  footprint: ReadonlyArray<readonly [number, number]>,
  groundAt: (x: number, y: number) => number,
): GlowQuad[] {
  const spec: WallPoolSpec = {
    radius: WINDOW_SPILL_RADIUS,
    offset: WINDOW_SPILL_OFFSET,
    spacing: WINDOW_SPILL_SPACING,
    rgb: WINDOW_SPILL_RGB,
    group: 'spill',
  };
  const out: GlowQuad[] = [];
  for (const e of footprintEdges(footprint)) pushWallPools(e, spec, groundAt, out);
  return out;
}

/**
 * 店舗の 1 階の明かり（壁に沿った四角形。壁際 1 から外側の縁で 0、両端は 0.8m（幅の 1/4 まで）で 0。§10.11）
 * 壁に沿って 3 枚の四角形に分け、頂点の色で減らす。
 * @param x 壁の線上の中心 X
 * @param y 壁の線上の中心 Y
 * @param angle 壁の外向きの向き [rad]
 * @param width 壁に沿った幅 [m]
 * @param depth 壁から外への奥行き [m]
 * @param groundZ 真下の地面の高さ
 * @returns 光る板（3 枚）
 */
export function shopFrontQuads(
  x: number,
  y: number,
  angle: number,
  width: number,
  depth: number,
  groundZ: number,
): GlowQuad[] {
  const ox = Math.cos(angle);
  const oy = Math.sin(angle);
  // 壁に沿う向き
  const tx = -oy;
  const ty = ox;
  const z = groundZ + WALL_POOL_LIFT;
  const n0 = SHOP_FRONT_WALL_GAP;
  const n1 = SHOP_FRONT_WALL_GAP + depth;
  const half = width / 2;
  const fade = Math.min(SHOP_FRONT_END_FADE, width / 4);
  const ts = [-half, -half + fade, half - fade, half];
  /**
   * 壁の座標の点
   * @param t 壁に沿った位置
   * @param n 壁からの距離
   * @returns 点
   */
  const at = (t: number, n: number): [number, number, number] => [x + tx * t + ox * n, y + ty * t + oy * n, z];
  const scales: ReadonlyArray<readonly [number, number, number, number]> = [
    [0, 1, 0, 0],
    [1, 1, 0, 0],
    [1, 0, 0, 0],
  ];
  return scales.map((cornerScale, i) => ({
    corners: [at(ts[i], n0), at(ts[i + 1], n0), at(ts[i + 1], n1), at(ts[i], n1)],
    rgb: SHOP_FRONT_RGB,
    pool: false,
    cornerScale,
    group: 'shop',
  }));
}

/** 日除け（店先の明かりに使う分） */
export interface ShopAwning {
  x: number;
  y: number;
  angle: number;
  width: number;
  depth: number;
  groundZ: number;
}

/** 店の入口（店先の明かりに使う分） */
export interface ShopEntrance {
  x: number;
  y: number;
  angle: number;
  width: number;
}

/**
 * 日除けの下の明かり（幅 = 日除け、奥行き = 張り出し + 1.2m）
 * @param a 日除け
 * @returns 光る板
 */
export function awningShopLight(a: ShopAwning): GlowQuad[] {
  return shopFrontQuads(a.x, a.y, a.angle, a.width, a.depth + SHOP_FRONT_SPILL, a.groundZ);
}

/**
 * 入口の前の明かり（幅 = 扉 + 1.2m、奥行き 2.2m）
 * @param e 入口
 * @param groundZ 扉の前の地面の高さ
 * @returns 光る板
 */
export function entranceShopLight(e: ShopEntrance, groundZ: number): GlowQuad[] {
  return shopFrontQuads(e.x, e.y, e.angle, e.width + SHOP_FRONT_SPILL, SHOP_ENTRANCE_DEPTH, groundZ);
}

// ---- §10.3 ネオン看板・街灯 ----

/** 光る板（4 隅。反時計回り）と色 */
export interface GlowQuad {
  corners: [
    readonly [number, number, number],
    readonly [number, number, number],
    readonly [number, number, number],
    readonly [number, number, number],
  ];
  /** 色（0〜1 の RGB） */
  rgb: readonly [number, number, number];
  /** 板の中心からの減衰（true = 中心が明るく縁へ消える光だまり） */
  pool: boolean;
  /** 4 隅の高さのまま描くか（高架の路面など、地面に沿わせない光だまり） */
  fixed?: true;
  /** 4 隅ごとの強さの割合（省略時はすべて 1。頂点の色に掛けて線形に減衰させる） */
  cornerScale?: readonly [number, number, number, number];
  /** 設定の倍率を掛ける区分（省略時はネオン・街灯。§10.11） */
  group?: GlowGroup;
}

/** 設定の倍率を掛ける光の区分（こぼれ光・1 階の明かり。§10.11） */
export type GlowGroup = 'spill' | 'shop';

/** 街灯の光だまりの半径・道路側へのずれ・高さ・色 */
export const LAMP_POOL_RADIUS = 5;
export const LAMP_POOL_REACH = 1.5;
export const LAMP_POOL_LIFT = 0.06;
export const LAMP_POOL_RGB: readonly [number, number, number] = [1, 0.78, 0.45];
/** 袖看板の下の色付きの光だまりの半径（外周・内周補助） */
export const SIGN_POOL_RADIUS = 5.5;
const SIGN_INNER_POOL_RADIUS = 2.6;
/** 看板の発光面を面からこれだけ浮かせる [m] */
const GLOW_OFFSET = 0.04;

/**
 * 16 進の色をそのまま 0〜1 の純粋な RGB にする（袖看板と同色発光用）
 * @param hex 色
 * @returns RGB
 */
export function signRgb(hex: number): [number, number, number] {
  return [((hex >> 16) & 0xff) / 255, ((hex >> 8) & 0xff) / 255, (hex & 0xff) / 255];
}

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
export function poolQuad(
  x: number,
  y: number,
  z: number,
  radius: number,
  rgb: readonly [number, number, number],
): GlowQuad {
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
 * @param isNeon ネオンのように明るくするか
 * @returns 光る板
 */
export function signGlowQuads(s: SignBox, groundAt: (x: number, y: number) => number, isNeon = false): GlowQuad[] {
  const a = s.angleRad ?? 0;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const hw = s.width / 2;
  const nd = s.depth / 2 + GLOW_OFFSET;
  const rgb = isNeon ? neonRgb(s.colorHex) : signRgb(s.colorHex);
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
  const poolZ = groundAt(s.x, s.y) + LAMP_POOL_LIFT;
  out.push(poolQuad(s.x, s.y, poolZ, SIGN_POOL_RADIUS, rgb));
  out.push(poolQuad(s.x, s.y, poolZ, SIGN_INNER_POOL_RADIUS, rgb));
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
  const { facing: f, width, depth } = billboardSpan(it);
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
  return {
    corners: [p0, p1, [p1[0], p1[1], z1], [p0[0], p0[1], z1]],
    rgb: neonRgb(it.colorHex ?? 0xe2e8f0),
    pool: false,
  };
}

// ---- §10.4 車両の路面照射 ----

/**
 * 光の形は、オーナー提供の参考デモ（シェーダー＆VFX ビジュアルアップデート仕様デモ）の路面シェーダの式に合わせる。
 * 光の原点は車体の前端（後端）から 1.4m 内側（参考デモの車長 2.8m の車の中心に当たる位置）。
 */
export const HEAD_LIGHT_ORIGIN_INSET = 1.4;
/** 前方の板の長さ・半幅、後方の板の長さ・半幅 [m]（光の原点から） */
export const HEADLIGHT_POOL_LENGTH = 16;
export const HEADLIGHT_POOL_HALF_WIDTH = 12;
export const TAIL_POOL_LENGTH = 5;
export const TAIL_POOL_HALF_WIDTH = 3.5;
/** 色（線形 RGB）と強さ（参考デモの夜の値。ヘッドライトの強さだけは、左右 2 灯の重なりで明るすぎるため 1.35 から下げた） */
export const HEAD_LIGHT_RGB: readonly [number, number, number] = [1, 0.96, 0.85];
export const TAIL_LIGHT_RGB: readonly [number, number, number] = [1, 0.12, 0.1];
export const HEAD_LIGHT_GAIN = 0.95;
export const TAIL_LIGHT_GAIN = 1.25;
/** 板の縁で 0 にするため、縁からこの割合の幅で滑らかに落とす */
const POOL_EDGE_FADE = 0.25;
/** 路面照射を描く最大の距離（カメラの注視点から）[m] */
export const VEHICLE_LIGHT_RANGE = 90;

/**
 * ヘッドライトの路面の明るさ（参考デモ: smoothstep(0.68, 0.94, c) / (1 + 0.035 d²) × smoothstep(1.2, 2.2, d)）
 * @param d 光の原点からの距離 [m]
 * @param c 原点から点への向きと車両の前方の内積
 * @returns 明るさ（0〜1 未満）
 */
export function headlightIntensity(d: number, c: number): number {
  return (smoothstep(0.68, 0.94, c) / (1 + 0.035 * d * d)) * smoothstep(1.2, 2.2, d);
}

/**
 * テールランプの路面の照り返し（参考デモ: smoothstep(0.55, 0.90, -c) / (1 + 0.25 d²) × smoothstep(1.0, 1.6, d)）
 * @param d 光の原点からの距離 [m]
 * @param c 原点から点への向きと車両の前方の内積
 * @returns 明るさ（0〜1 未満）
 */
export function tailGlowIntensity(d: number, c: number): number {
  return (smoothstep(0.55, 0.9, -c) / (1 + 0.25 * d * d)) * smoothstep(1, 1.6, d);
}

/**
 * 板の縁で 0 にする窓（長さ方向の先と左右の縁）
 * @param u 長さ方向（0 = 光の原点、1 = 先の縁）
 * @param v 幅方向（0〜1）
 * @returns 0〜1
 */
function poolEdgeWindow(u: number, v: number): number {
  return smoothstep(1, 1 - POOL_EDGE_FADE, u) * smoothstep(1, 1 - POOL_EDGE_FADE, Math.abs(v * 2 - 1));
}

/**
 * 前方の板の減衰（テクスチャに焼く。u = 原点から前へ、v = 左右）
 * @param u 長さ方向（0〜1）
 * @param v 幅方向（0〜1）
 * @returns 明るさ
 */
export function headlightPoolFalloff(u: number, v: number): number {
  const along = u * HEADLIGHT_POOL_LENGTH;
  const across = (v * 2 - 1) * HEADLIGHT_POOL_HALF_WIDTH;
  const d = Math.hypot(along, across);
  return d < 1e-6 ? 0 : headlightIntensity(d, along / d) * poolEdgeWindow(u, v);
}

/**
 * 後方の板の減衰（テクスチャに焼く。u = 原点から後ろへ、v = 左右）
 * @param u 長さ方向（0〜1）
 * @param v 幅方向（0〜1）
 * @returns 明るさ
 */
export function tailPoolFalloff(u: number, v: number): number {
  const back = u * TAIL_POOL_LENGTH;
  const across = (v * 2 - 1) * TAIL_POOL_HALF_WIDTH;
  const d = Math.hypot(back, across);
  return d < 1e-6 ? 0 : tailGlowIntensity(d, -back / d) * poolEdgeWindow(u, v);
}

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
 * 前方の板の置き方（光の原点から前へ伸びる。ハイビームは長さを伸ばす。割り当てなし）
 * @param v 車両
 * @param out 書き込み先
 * @param lengthScale 長さの倍率（ハイビーム 1.6。§10.4）
 * @param widthScale 横幅の倍率（スモール時は狭める）
 * @param lateralOffset 車両中心からの左右オフセット [m]（負=左、正=右）
 * @returns out
 */
export function headlightPoolPose(
  v: LitVehicle,
  out: LightPoolPose,
  lengthScale = 1,
  widthScale = 1,
  lateralOffset = 0,
): LightPoolPose {
  const c = Math.cos(v.angle);
  const s = Math.sin(v.angle);
  const length = HEADLIGHT_POOL_LENGTH * lengthScale;
  const d = v.length / 2 - HEAD_LIGHT_ORIGIN_INSET + length / 2;
  out.x = v.x + c * d - s * lateralOffset;
  out.y = v.y + s * d + c * lateralOffset;
  out.heading = v.angle;
  out.length = length;
  out.width = HEADLIGHT_POOL_HALF_WIDTH * 2 * widthScale;
  return out;
}

/**
 * 後方の板の置き方（光の原点から後ろへ伸びる。板の +X が後ろを向く。割り当てなし）
 * @param v 車両
 * @param out 書き込み先
 * @returns out
 */
export function tailPoolPose(v: LitVehicle, out: LightPoolPose): LightPoolPose {
  const c = Math.cos(v.angle);
  const s = Math.sin(v.angle);
  const d = v.length / 2 - HEAD_LIGHT_ORIGIN_INSET + TAIL_POOL_LENGTH / 2;
  out.x = v.x - c * d;
  out.y = v.y - s * d;
  out.heading = v.angle + Math.PI;
  out.length = TAIL_POOL_LENGTH;
  out.width = TAIL_POOL_HALF_WIDTH * 2;
  return out;
}

// ---- 回転灯の路面の光（env_water_grass_and_emergency_vfx_spec §5.3。ヘッドライトと同じ作り方） ----

/** 回転式の光束・点滅式・路面照射の板の半径 [m] */
export const SIREN_SWEEP_RADIUS = 10;
export const SIREN_FLASH_RADIUS = 6;
export const SIREN_WASH_RADIUS = 8;

/**
 * 正方形の板の (u, v) を中心からの距離 [m] と向きの余弦（u 方向との内積）にして明るさを求める（縁から 25% で 0 へ落とす）
 * @param u 0〜1
 * @param v 0〜1
 * @param radius 板の半径 [m]
 * @param intensity (d, c) → 明るさ
 * @returns 明るさ
 */
function radialPoolFalloff(u: number, v: number, radius: number, intensity: (d: number, c: number) => number): number {
  const x = (u * 2 - 1) * radius;
  const y = (v * 2 - 1) * radius;
  const d = Math.hypot(x, y);
  const r = d / radius;
  const edge = smoothstep(1, 1 - POOL_EDGE_FADE, r);
  return d < 1e-6 ? intensity(0, 1) * edge : intensity(d, x / d) * edge;
}

/**
 * 回転式の光束（対向する 2 本。smoothstep(0.80, 0.97, |c|) / (1 + 0.03 d²) × smoothstep(0.6, 1.4, d)）
 * @param u 0〜1（光束の向き）
 * @param v 0〜1
 * @returns 明るさ
 */
export function sirenSweepFalloff(u: number, v: number): number {
  return radialPoolFalloff(
    u,
    v,
    SIREN_SWEEP_RADIUS,
    (d, c) => (smoothstep(0.8, 0.97, Math.abs(c)) / (1 + 0.03 * d * d)) * smoothstep(0.6, 1.4, d),
  );
}

/**
 * 点滅式の円（1 / (1 + 0.08 d²) × smoothstep(0.3, 0.9, d)）
 * @param u 0〜1
 * @param v 0〜1
 * @returns 明るさ
 */
export function sirenFlashFalloff(u: number, v: number): number {
  return radialPoolFalloff(u, v, SIREN_FLASH_RADIUS, (d) => smoothstep(0.3, 0.9, d) / (1 + 0.08 * d * d));
}

/**
 * 路面照射の円（1 / (1 + 0.05 d²)）
 * @param u 0〜1
 * @param v 0〜1
 * @returns 明るさ
 */
export function sirenWashFalloff(u: number, v: number): number {
  return radialPoolFalloff(u, v, SIREN_WASH_RADIUS, (d) => 1 / (1 + 0.05 * d * d));
}

// ---- §10.12 信号機の灯りの光 ----

/** 車両用・歩行者用の板の半径と、灯の正面の向きへのずれ [m]・灯の色に掛ける強さ */
export const SIGNAL_VEHICLE_GLOW_RADIUS = 5;
export const SIGNAL_VEHICLE_GLOW_REACH = 1;
export const SIGNAL_PED_GLOW_RADIUS = 2.5;
export const SIGNAL_PED_GLOW_REACH = 0.5;
export const SIGNAL_GLOW_GAIN = 0.55;

/**
 * 信号機の灯りの路面の光（1 / (1 + 0.15 d²) の円。d は板の半径を 1 として 5m 換算）
 * @param u 0〜1
 * @param v 0〜1
 * @returns 明るさ
 */
export function signalGlowFalloff(u: number, v: number): number {
  return radialPoolFalloff(u, v, SIGNAL_VEHICLE_GLOW_RADIUS, (d) => 1 / (1 + 0.15 * d * d));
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
