import type { Fog, FogExp2 } from 'three';
import { SHADOW_DIR, SHADOW_LENGTH_PER_METER } from '../../domain/placement/projectedShadow';
import { type CityMapData, TileType } from '../map/MapData';

/**
 * 仕様 3章: Zファイティング完全防止のための描画パス・深度オフセット規約
 * (1タイル = 4.0m だが高度オフセットはブロック換算 0.01〜0.04 相当を厳密維持)
 */
export const RENDER_LAYERS = {
  TERRAIN: { yOffset: 0.0, renderOrder: 1 },
  DECAL: { yOffset: 0.04, renderOrder: 2 },
  SHADOW: { yOffset: 0.08, renderOrder: 3 },
  VEHICLE: { yOffset: 0.12, renderOrder: 4 },
  PED: { yOffset: 0.16, renderOrder: 5 },
  VFX: { yOffset: 0.25, renderOrder: 8 },
} as const;

export type TimeOfDay = 'noon' | 'dusk' | 'night';

export interface TimeOfDayPalette {
  mode: TimeOfDay;
  skyHex: number;
  fogHex: number;
  fogNear: number;
  fogFar: number;
  ambientHex: number;
  groundHex: number;
  ambientIntensity: number;
  sunHex: number;
  sunIntensity: number;
  environmentIntensity: number;
  shadowTintRgb: [number, number, number]; // 青〜青紫シフト LUT
  enableHeadlights: boolean;
  /** 高さのかすみ: 霧の開始距離 = カメラ距離 × この比率（visual_update_daytime_tokyo_spec §3.3） */
  hazeNearRatio: number;
  /** 高さのかすみ: 霧の終了距離 = カメラ距離 × この比率 */
  hazeFarRatio: number;
  /** 航空障害灯の半径 [m]・強さ（visual_update_daytime_tokyo_spec §5.3。昼は小さく弱く） */
  aviationLightRadius: number;
  aviationLightIntensity: number;
}

const TIME_PALETTES: Record<TimeOfDay, TimeOfDayPalette> = {
  noon: {
    mode: 'noon',
    skyHex: 0x87ceeb,
    fogHex: 0xdce8f2,
    fogNear: 110,
    fogFar: 460,
    ambientHex: 0xe9eef4,
    groundHex: 0x78716c,
    ambientIntensity: 1.45,
    sunHex: 0xfffdf5,
    sunIntensity: 2.6,
    environmentIntensity: 1.0,
    shadowTintRgb: [0.76, 0.82, 0.94],
    enableHeadlights: false,
    hazeNearRatio: 0.3,
    hazeFarRatio: 4.0,
    aviationLightRadius: 0.35,
    aviationLightIntensity: 0.55,
  },
  dusk: {
    mode: 'dusk',
    skyHex: 0x1e1b2e,
    fogHex: 0x3b2d4a,
    fogNear: 120,
    fogFar: 480,
    ambientHex: 0xc4b5fd,
    groundHex: 0x332b3a,
    ambientIntensity: 0.45,
    sunHex: 0xfb923c,
    sunIntensity: 0.65,
    environmentIntensity: 0.45,
    shadowTintRgb: [0.46, 0.48, 0.68],
    enableHeadlights: true,
    hazeNearRatio: 0.4,
    hazeFarRatio: 6.0,
    aviationLightRadius: 0.8,
    aviationLightIntensity: 0.9,
  },
  night: {
    mode: 'night',
    skyHex: 0x050811,
    fogHex: 0x090e1c,
    fogNear: 130,
    fogFar: 520,
    ambientHex: 0x64748b,
    groundHex: 0x111827,
    ambientIntensity: 0.25,
    sunHex: 0x38bdf8,
    sunIntensity: 0.3,
    environmentIntensity: 0.2,
    shadowTintRgb: [0.35, 0.4, 0.6],
    enableHeadlights: true,
    hazeNearRatio: 0.5,
    hazeFarRatio: 8.0,
    aviationLightRadius: 1,
    aviationLightIntensity: 1,
  },
};

/**
 * 時間帯パレット取得
 *
 * 指定された時間帯（昼・夕方・夜）に対応する環境光・太陽光・影色パレットを返す。
 * 時間帯ごとのライティング設定を一元管理しレンダラーへ供給するため。
 * @param mode 時間帯モード
 * @returns 時間帯パレット設定
 */
export function getTimeOfDayPalette(mode: TimeOfDay): TimeOfDayPalette {
  return TIME_PALETTES[mode];
}

/**
 * 16 進の色を成分ごとに補間する
 * @param a 色 a
 * @param b 色 b
 * @param t 割合
 * @returns 色
 */
function lerpHex(a: number, b: number, t: number): number {
  let out = 0;
  for (const shift of [16, 8, 0]) {
    const ca = (a >> shift) & 0xff;
    const cb = (b >> shift) & 0xff;
    out |= Math.round(ca + (cb - ca) * t) << shift;
  }
  return out;
}

/** 線形に補間する数値の項目 */
const LERP_KEYS = [
  'fogNear',
  'fogFar',
  'ambientIntensity',
  'sunIntensity',
  'environmentIntensity',
  'hazeNearRatio',
  'hazeFarRatio',
  'aviationLightRadius',
  'aviationLightIntensity',
] as const;
/** 成分ごとに補間する色の項目 */
const HEX_KEYS = ['skyHex', 'fogHex', 'ambientHex', 'groundHex', 'sunHex'] as const;

/**
 * 2 つの時間帯パレットを補間する（visual_update_daytime_tokyo_spec §10.1。書き込み先を使い回し、割り当てなし）。
 * 時間帯ごとに切り替えるもの（mode・ヘッドライト）は割合の大きい方を取る
 * @param a パレット a
 * @param b パレット b
 * @param t 割合（0 = a、1 = b）
 * @param out 書き込み先（shadowTintRgb の配列も使い回す）
 * @returns out
 */
export function lerpTimeOfDayPalette(
  a: TimeOfDayPalette,
  b: TimeOfDayPalette,
  t: number,
  out: TimeOfDayPalette,
): TimeOfDayPalette {
  for (const k of LERP_KEYS) out[k] = a[k] + (b[k] - a[k]) * t;
  for (const k of HEX_KEYS) out[k] = lerpHex(a[k], b[k], t);
  for (let i = 0; i < 3; i++) out.shadowTintRgb[i] = a.shadowTintRgb[i] + (b.shadowTintRgb[i] - a.shadowTintRgb[i]) * t;
  const near = t < 0.5 ? a : b;
  out.mode = near.mode;
  out.enableHeadlights = near.enableHeadlights;
  return out;
}

/**
 * 高さのかすみの霧の範囲（visual_update_daytime_tokyo_spec §3.3）
 *
 * 真上視点ではカメラからの距離がほぼ高さの差になるため、霧の範囲をカメラ距離に比例させると、
 * 地面は薄くかすみ、カメラに近い超高層の屋上はくっきり残る（地面のかすみの割合はズームに依らず一定）。
 * @param palette 時間帯パレット
 * @param cameraDistance カメラ〜注視点の距離 [m]
 * @param enabled 高さのかすみを使うか（false ならパレット既定の霧に戻す）
 * @returns 霧の開始・終了距離 [m]
 */
export function computeHeightHazeRange(
  palette: TimeOfDayPalette,
  cameraDistance: number,
  enabled: boolean,
): { near: number; far: number } {
  if (!enabled) return { near: palette.fogNear, far: palette.fogFar };
  const h = Math.max(1, cameraDistance);
  return { near: h * palette.hazeNearRatio, far: h * palette.hazeFarRatio };
}

/**
 * シーンの霧へ高さのかすみを反映する（毎フレーム、カメラ距離が変わるたびに呼ぶ。新規確保なし）
 * @param fog シーンの霧（線形の THREE.Fog 以外は変更しない）
 * @param palette 時間帯パレット
 * @param cameraDistance カメラ〜注視点の距離 [m]
 * @param enabled 高さのかすみを使うか
 */
export function applyHeightHaze(
  fog: Fog | FogExp2 | null,
  palette: TimeOfDayPalette,
  cameraDistance: number,
  enabled: boolean,
): void {
  if (!fog || !(fog as Fog).isFog) return;
  const linear = fog as Fog;
  if (!enabled) {
    linear.near = palette.fogNear;
    linear.far = palette.fogFar;
    return;
  }
  const h = Math.max(1, cameraDistance);
  linear.near = h * palette.hazeNearRatio;
  linear.far = h * palette.hazeFarRatio;
}

/** 車両の接地 AO の大きさ（車体の全長・全幅に対する倍率。visual_update_daytime_tokyo_spec §3.4） */
export const CONTACT_AO_SCALE = 1.1;
/** 車両の接地 AO の中心の不透明度 */
export const CONTACT_AO_OPACITY = 0.35;

/**
 * 車両の接地 AO（車体の真下の楕円の暗がり）の配置を求める
 * 投影影は太陽と反対へずれ、車体の太陽側の縁の下に影の無い隙間ができて浮いて見えるため、車体中心の真下に置く。
 * @param x 車両のワールド X
 * @param y 車両のワールド Y
 * @param angle 車両の向き [rad]（進行方向 = (cos, sin)）
 * @param lengthMeters 車体の全長 [m]
 * @param widthMeters 車体の全幅 [m]
 * @param groundZ 足元の地面の高さ [m]
 * @returns Three.js 座標の位置・Y 軸回転・XZ の大きさ（板はローカル X が全長方向）
 */
export function computeVehicleContactAoTransform(
  x: number,
  y: number,
  angle: number,
  lengthMeters: number,
  widthMeters: number,
  groundZ: number,
): { x: number; y: number; z: number; rotationY: number; scaleX: number; scaleZ: number } {
  return {
    x,
    y: groundZ + RENDER_LAYERS.SHADOW.yOffset,
    z: y,
    rotationY: -angle,
    scaleX: lengthMeters * CONTACT_AO_SCALE,
    scaleZ: widthMeters * CONTACT_AO_SCALE,
  };
}

/**
 * 単一タイルの建物LID陰影レベル算出
 * @param map 都市マップデータ
 * @param tx タイルX座標
 * @param ty タイルY座標
 * @param dx 太陽逆方向単位ベクトルX
 * @param dy 太陽逆方向単位ベクトルY
 * @returns 陰影レベル（0〜3）
 * @description 対象タイルから太陽逆方向へ最大4タイル走査し、周囲建物の高さによる遮蔽レベルを算出する。
 */
function computeTileLidShadow(map: CityMapData, tx: number, ty: number, dx: number, dy: number): number {
  let maxShadow = 0;
  for (let step = 1; step <= 4; step++) {
    const sx = Math.round(tx + dx * step);
    const sy = Math.round(ty + dy * step);
    if (sx < 0 || sy < 0 || sx >= map.width || sy >= map.height) break;
    const sIdx = sy * map.width + sx;
    if (map.tiles[sIdx] !== TileType.BUILDING) continue;

    const baseZ = map.baseElevations ? map.baseElevations[sIdx] : 0;
    const h = map.heights[sIdx] + baseZ * 0.5;
    if (h >= step * 1.5) {
      const shadowLevel = Math.max(1, 4 - step);
      maxShadow = Math.max(maxShadow, shadowLevel);
    }
  }
  return maxShadow;
}

/**
 * 建物静的 LID 陰影計算
 *
 * 仕様 1.2 / 2.2節 Layer 1 に基づき、太陽方向からのビル高さによる遮蔽を 0〜3 の4段階陰影レベルで事前ベイクする。
 * 動的なシャドウマップ負荷を抑えつつ都市の立体感と路地の日陰を表現するため。
 * @param map 都市マップデータ
 * @param sunDir 太陽光方向ベクトル
 * @param sunDir.x 太陽光方向 X 成分
 * @param sunDir.y 太陽光方向 Y 成分
 * @returns タイルごとの静的陰影レベル配列（0〜3）
 */
export function computeBuildingLidShading(
  map: CityMapData,
  sunDir: { x: number; y: number } = { x: 1, y: 1 },
): Uint8Array {
  const levels = new Uint8Array(map.width * map.height);
  const len = Math.hypot(sunDir.x, sunDir.y) || 1;
  const dx = -sunDir.x / len; // 太陽と逆方向にあるビルをチェック
  const dy = -sunDir.y / len;

  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      const idx = ty * map.width + tx;
      levels[idx] = map.tiles[idx] === TileType.BUILDING ? 0 : computeTileLidShadow(map, tx, ty, dx, dy);
    }
  }
  return levels;
}

/**
 * 動的ドロップシャドウ位置算出
 *
 * 仕様 2.2節 Layer 2 に基づき、式 p_shadow = p_xy + L_xy * (k0 + k1 * deltaH) でドロップシャドウの地面投影位置を算出する。
 * エンティティの高度差に応じた影のずれを高速に計算して接地感・浮遊感を表現するため。
 * @param entityX エンティティ X 座標
 * @param entityY エンティティ Y 座標
 * @param entityZ エンティティ高度
 * @param groundZ 地面高度
 * @param sunDirXY 太陽光 XY 方向単位ベクトル
 * @param sunDirXY.x 太陽光 X 方向成分
 * @param sunDirXY.y 太陽光 Y 方向成分
 * @param lengthPerMeter 高さ 1m あたりの影の長さ（今の太陽。visual_update_daytime_tokyo_spec §10.6）
 * @returns 投影された影の XY 座標と地面 Y オフセット
 */
export function computeDropShadowOffset(
  entityX: number,
  entityY: number,
  entityZ: number,
  groundZ = 0,
  sunDirXY: { x: number; y: number } = SHADOW_DIR,
  lengthPerMeter = SHADOW_LENGTH_PER_METER,
): { x: number; y: number; groundY: number } {
  const deltaH = Math.max(0, entityZ - groundZ);
  const k0 = 0.28;
  const offset = k0 + lengthPerMeter * deltaH;
  return {
    x: entityX + sunDirXY.x * offset,
    y: entityY + sunDirXY.y * offset,
    groundY: groundZ + RENDER_LAYERS.SHADOW.yOffset,
  };
}

/**
 * 6段階バンド調光量子化
 *
 * 仕様 2.2節 Layer 3 に基づき、連続的な光強度を6段階の離散バンドへ量子化する。
 * ピクセルアート調のセルルックな減衰表現をライティングに与えるため。
 * @param intensity 正規化光強度（0..1）
 * @returns 量子化された光強度（0..1）
 */
export function quantizeLightBand(intensity: number): number {
  const clamped = Math.max(0, Math.min(1, intensity));
  if (clamped <= 0) return 0;
  return Math.ceil(clamped ** 0.8 * 6.0) / 6.0;
}

/**
 * 建物壁遮蔽判定
 *
 * 仕様 2.2節 Layer 3 に基づき、光源と目標点の線分上に BUILDING タイルが存在するかをレイマーチングで判定する。
 * 壁の裏側へ爆発光やヘッドライトが貫通するのを防ぐため。
 * @param map 都市マップデータ
 * @param originX 光源 X 座標
 * @param originY 光源 Y 座標
 * @param targetX 目標点 X 座標
 * @param targetY 目標点 Y 座標
 * @returns 建物またはマップ外で遮蔽される場合は true
 */
export function isLightOccludedByBuilding(
  map: CityMapData,
  originX: number,
  originY: number,
  targetX: number,
  targetY: number,
): boolean {
  const dist = Math.hypot(targetX - originX, targetY - originY);
  if (dist < 0.1) return false;
  const stepSize = map.tileSize * 0.4;
  const steps = Math.ceil(dist / stepSize);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const wx = originX + (targetX - originX) * t;
    const wy = originY + (targetY - originY) * t;
    const tx = Math.floor(wx / map.tileSize);
    const ty = Math.floor(wy / map.tileSize);
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
    if (map.tiles[ty * map.width + tx] === TileType.BUILDING) {
      return true;
    }
  }
  return false;
}
