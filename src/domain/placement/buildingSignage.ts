/**
 * 渋谷・繁華街向けの壁面大型 LED ビジョン・縦長袖看板の決定論的配置ロジック
 *
 * 通りに面した商業・オフィスビルの外壁に、昼夜両対応の大型サイネージと縦長袖看板を配置する。
 * DOM / Three.js / Node.js API に依存せず、Math.random() を使わない決定論的生成を行う。
 */

import { hash2i } from '../math/scalar';
import type { ProceduralBuildingDescriptor } from './proceduralStructures';
import { buildingGroundWalls, type FacadeWall, wallFacesSidewalk, type StreetDressingSurfaces } from './streetDressing';

/** 壁面サイネージの種別 */
export type BuildingSignageKind = 'led_vision' | 'vertical_sign' | 'facade_banner';

/** 壁面サイネージ 1 件の配置記述子 */
export interface BuildingSignagePlacement {
  /** 種別（大型 LED ビジョン / 縦長袖看板） */
  kind: BuildingSignageKind;
  /** 看板面の中心 X [m] */
  x: number;
  /** 看板面の中心 Y [m] */
  y: number;
  /** 看板下端の標高 [m] */
  zBottom: number;
  /** 看板上端の標高 [m] */
  zTop: number;
  /** 看板の幅 [m] */
  width: number;
  /** 外向きの法線角度 [rad] */
  angleRad: number;
  /** アトラス内のデザインバリエーション（0..3） */
  variant: number;
  /** ベースカラー（sRGB 16進） */
  colorHex: number;
  /** チャンク X */
  cx: number;
  /** チャンク Y */
  cy: number;
}

/** 看板デザインごとの代表色（sRGB 16進） */
export const LED_VISION_COLORS = [0x00d2ff, 0xff2d95, 0xffb703, 0x22c55e] as const;
export const VERTICAL_SIGN_COLORS = [0xe63946, 0x1d4ed8, 0xf59e0b, 0x0d9488] as const;

/** 壁面からのオフセット距離 [m]（Zファイティング回避） */
export const SIGNAGE_WALL_OFFSET = 0.24;
/** 看板を配置する最小の建物高さ [m] */
const MIN_BUILDING_HEIGHT_FOR_SIGN = 8;
/** LED ビジョンを配置する最小壁幅 [m] */
const LED_MIN_WALL_LENGTH = 8.5;
/** 縦長袖看板を配置する最小壁幅 [m] */
const VERTICAL_MIN_WALL_LENGTH = 5;
/** 1 階の日除けを避ける下端クリアランス [m] */
const SIGN_MIN_CLEARANCE = 4.5;
/** 屋上のパラペットを避ける上端クリアランス [m] */
const SIGN_TOP_MARGIN = 1.2;

/**
 * 決定論的な 0..1 乱数を返す
 * @param a 入力 A
 * @param b 入力 B
 * @param salt 用途ソルト
 * @returns 0 以上 1 未満
 */
function hash01(a: number, b: number, salt: number): number {
  return hash2i(a, b, salt, 0x45d9f3b, 0x119de1f3, 16);
}

/**
 * サイネージ配置対象の建物種別か判定する
 * @param b 建物記述子
 * @returns 対象なら true
 */
function isSignageTargetBuilding(b: ProceduralBuildingDescriptor): boolean {
  return b.kind === 'commercial_building' || b.kind === 'office_building' || b.kind === 'station_complex';
}

/**
 * 建物の最上層天端の標高を返す
 * @param b 建物記述子
 * @returns 最上層天端の標高 [m]
 */
function buildingTopZ(b: ProceduralBuildingDescriptor): number {
  let top = b.baseZ;
  for (const l of b.layers) {
    top = Math.max(top, l.zBottom + l.height);
  }
  return top;
}

/**
 * 壁 1 枚に対して大型 LED ビジョンを 1 件生成する（条件を満たさない場合は null）
 * @param b 建物記述子
 * @param wall 壁
 * @param topZ 建物の天端標高 [m]
 * @param seedKey 壁固有ハッシュ種
 * @returns 配置記述子または null
 */
function tryPlaceLedVision(
  b: ProceduralBuildingDescriptor,
  wall: FacadeWall,
  topZ: number,
  seedKey: number,
): BuildingSignagePlacement | null {
  if (wall.length < LED_MIN_WALL_LENGTH) return null;
  const availableH = topZ - b.baseZ - SIGN_MIN_CLEARANCE - SIGN_TOP_MARGIN;
  if (availableH < 4.0) return null;
  const chance = b.kind === 'commercial_building' ? 0.65 : b.kind === 'station_complex' ? 0.72 : 0.3;
  if (hash01(seedKey, Math.round(wall.length * 10), 101) >= chance) return null;

  const width = Math.min(wall.length * 0.72, 6.8 + hash01(seedKey, 1, 103) * 5.2);
  const height = Math.min(availableH, 4.8 + hash01(seedKey, 2, 107) * 3.4);
  const zBottom = b.baseZ + SIGN_MIN_CLEARANCE + Math.min(availableH - height, availableH * 0.25);
  const mx = (wall.a[0] + wall.b[0]) * 0.5 + wall.nx * SIGNAGE_WALL_OFFSET;
  const my = (wall.a[1] + wall.b[1]) * 0.5 + wall.ny * SIGNAGE_WALL_OFFSET;
  const variant = Math.floor(hash01(seedKey, 3, 109) * LED_VISION_COLORS.length);

  return {
    kind: 'led_vision',
    x: mx,
    y: my,
    zBottom,
    zTop: zBottom + height,
    width,
    angleRad: Math.atan2(wall.ny, wall.nx),
    variant,
    colorHex: LED_VISION_COLORS[variant],
    cx: b.cx,
    cy: b.cy,
  };
}

/**
 * 建物種別ごとの縦長袖看板の出現確率を返す
 * @param kind 建物種別
 * @returns 0..1 の出現確率
 */
function verticalSignChance(kind: ProceduralBuildingDescriptor['kind']): number {
  if (kind === 'commercial_building') return 0.68;
  if (kind === 'station_complex') return 0.4;
  return 0.28;
}

/**
 * 壁上の指定位置にサイネージ配置記述子を組み立てる
 * @param kind 種別
 * @param b 建物記述子
 * @param wall 壁
 * @param spec 配置寸法・位置・デザイン仕様
 * @param spec.t 壁上の位置比率 (0..1)
 * @param spec.offset 壁面からのオフセット距離 [m]
 * @param spec.width 幅 [m]
 * @param spec.zBottom 下端標高 [m]
 * @param spec.height 高さ [m]
 * @param spec.variant デザイン番号
 * @returns 配置記述子
 */
function createWallSign(
  kind: BuildingSignageKind,
  b: ProceduralBuildingDescriptor,
  wall: FacadeWall,
  spec: { t: number; offset: number; width: number; zBottom: number; height: number; variant: number },
): BuildingSignagePlacement {
  const x = wall.a[0] + (wall.b[0] - wall.a[0]) * spec.t + wall.nx * spec.offset;
  const y = wall.a[1] + (wall.b[1] - wall.a[1]) * spec.t + wall.ny * spec.offset;
  const colors = kind === 'led_vision' ? LED_VISION_COLORS : VERTICAL_SIGN_COLORS;
  return {
    kind,
    x,
    y,
    zBottom: spec.zBottom,
    zTop: spec.zBottom + spec.height,
    width: spec.width,
    angleRad: Math.atan2(wall.ny, wall.nx),
    variant: spec.variant,
    colorHex: colors[spec.variant],
    cx: b.cx,
    cy: b.cy,
  };
}

/**
 * 縦長袖看板 1 本を生成する
 * @param b 建物記述子
 * @param wall 壁
 * @param availableH 配置可能な高さ [m]
 * @param seedKey 壁固有ハッシュ種
 * @param index 看板番号
 * @param t 壁上の位置比率 (0..1)
 * @returns 配置記述子
 */
function buildVerticalSign(
  b: ProceduralBuildingDescriptor,
  wall: FacadeWall,
  availableH: number,
  seedKey: number,
  index: number,
  t: number,
): BuildingSignagePlacement {
  return createWallSign('vertical_sign', b, wall, {
    t,
    offset: SIGNAGE_WALL_OFFSET + 0.08,
    width: 1.2 + hash01(seedKey, index + 20, 229) * 0.6,
    zBottom: b.baseZ + SIGN_MIN_CLEARANCE,
    height: Math.min(availableH, 6.0 + hash01(seedKey, index + 10, 227) * 7.5),
    variant: Math.floor(hash01(seedKey, index + 30, 233) * VERTICAL_SIGN_COLORS.length),
  });
}

/**
 * 壁 1 枚に対して縦長袖看板を 0〜2 本生成する
 * @param b 建物記述子
 * @param wall 壁
 * @param topZ 建物の天端標高 [m]
 * @param seedKey 壁固有ハッシュ種
 * @param out 出力配列
 */
function placeVerticalSigns(
  b: ProceduralBuildingDescriptor,
  wall: FacadeWall,
  topZ: number,
  seedKey: number,
  out: BuildingSignagePlacement[],
): void {
  if (wall.length < VERTICAL_MIN_WALL_LENGTH) return;
  const availableH = topZ - b.baseZ - SIGN_MIN_CLEARANCE - SIGN_TOP_MARGIN;
  if (availableH < 5.0) return;
  if (hash01(seedKey, 4, 211) >= verticalSignChance(b.kind)) return;

  const count = wall.length >= 13 && hash01(seedKey, 5, 223) < 0.55 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    out.push(buildVerticalSign(b, wall, availableH, seedKey, i, i === 0 ? 0.14 : 0.86));
  }
}

/**
 * 1〜2 階の商業通り壁面に横長の店舗ファサード看板を生成する
 * @param b 建物記述子
 * @param wall 壁
 * @param topZ 建物の天端標高 [m]
 * @param seedKey 壁固有ハッシュ種
 * @returns 配置記述子または null
 */
function tryPlaceFacadeBanner(
  b: ProceduralBuildingDescriptor,
  wall: FacadeWall,
  topZ: number,
  seedKey: number,
): BuildingSignagePlacement | null {
  if (wall.length < 6.0 || topZ - b.baseZ < 6.0) return null;
  if (hash01(seedKey, 8, 307) >= 0.72) return null;
  const zBottom = b.baseZ + 3.4;
  const height = 1.35;
  if (zBottom + height > topZ - 0.6) return null;
  return createWallSign('facade_banner', b, wall, {
    t: 0.5,
    offset: SIGNAGE_WALL_OFFSET,
    width: Math.min(wall.length * 0.78, 5.5 + hash01(seedKey, 9, 311) * 5.0),
    zBottom,
    height,
    variant: Math.floor(hash01(seedKey, 10, 313) * VERTICAL_SIGN_COLORS.length),
  });
}

/**
 * 建物 1 棟の壁面サイネージを計画して出力配列へ追加する
 * @param b 建物記述子
 * @param surfaces 車道・歩道の範囲判定
 * @param out 出力配列
 */
function planBuildingSignageForOne(
  b: ProceduralBuildingDescriptor,
  surfaces: StreetDressingSurfaces,
  out: BuildingSignagePlacement[],
): void {
  if (!isSignageTargetBuilding(b)) return;
  const topZ = buildingTopZ(b);
  if (topZ - b.baseZ < MIN_BUILDING_HEIGHT_FOR_SIGN) return;
  const walls = buildingGroundWalls(b);
  const bSeed = Math.round(b.x * 10) * 31 + Math.round(b.y * 10) * 17;

  for (let wi = 0; wi < walls.length; wi++) {
    const wall = walls[wi];
    if (!wallFacesSidewalk(wall, surfaces)) continue;
    const wallSeed = bSeed + wi * 97;
    const led = tryPlaceLedVision(b, wall, topZ, wallSeed);
    if (led) out.push(led);
    const banner = tryPlaceFacadeBanner(b, wall, topZ, wallSeed);
    if (banner) out.push(banner);
    placeVerticalSigns(b, wall, topZ, wallSeed, out);
  }
}

/**
 * 建物群から渋谷・繁華街向けの壁面大型 LED ビジョン・縦長袖看板を計画する
 * @param buildings 対象建物配列
 * @param surfaces 車道・歩道の範囲判定
 * @returns 壁面サイネージ配置配列
 */
export function planBuildingSignage(
  buildings: ReadonlyArray<ProceduralBuildingDescriptor>,
  surfaces: StreetDressingSurfaces,
): BuildingSignagePlacement[] {
  const out: BuildingSignagePlacement[] = [];
  for (const b of buildings) planBuildingSignageForOne(b, surfaces, out);
  return out;
}
