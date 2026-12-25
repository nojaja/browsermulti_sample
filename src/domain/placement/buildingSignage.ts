/**
 * 渋谷・繁華街向けの壁面巨大ビジョン・縦長袖看板の決定論的配置ロジック
 *
 * 通りに面した商業・オフィスビルの外壁に、昼夜両対応の大型サイネージと縦長袖看板を配置する。
 * DOM / Three.js / Node.js API に依存せず、Math.random() を使わない決定論的生成を行う。
 */

import { hash2i } from '../math/scalar';
import type { ProceduralBuildingDescriptor } from './proceduralStructures';
import { buildingGroundWalls, type FacadeWall, wallFacesSidewalk, type StreetDressingSurfaces } from './streetDressing';
import { buildingSteps } from './structures/buildingSteps';
import { isSignWall } from './structures/coveredWalls';

/** 壁面サイネージの種別 */
export type BuildingSignageKind = 'led_vision' | 'vertical_sign' | 'facade_banner';

/** 壁面サイネージ 1 件の配置記述子 */
export interface BuildingSignagePlacement {
  /** 種別（巨大ビジョン / 縦長袖看板 / 横長ファサード帯看板） */
  kind: BuildingSignageKind;
  /** 看板面の中心 X [m] */
  x: number;
  /** 看板面の中心 Y [m] */
  y: number;
  /** 看板下端の標高 [m] */
  zBottom: number;
  /** 看板上端の標高 [m] */
  zTop: number;
  /** 看板の幅 [m]（projecting 時は厚み方向） */
  width: number;
  /** 壁面に直交して突き出す奥行き [m]（projecting 時に使用） */
  depth?: number;
  /** true のとき壁に直交する両面突き出し袖看板として描画する */
  projecting?: boolean;
  /** 外向きの法線角度 [rad] */
  angleRad: number;
  /** アトラス内のデザインバリエーション（巨大ビジョンでは映像の系統） */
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
export const VERTICAL_SIGN_COLORS = [
  0xe63946, 0x1d4ed8, 0xf59e0b, 0x0d9488, 0x1f2937, 0xf97316, 0xf8fafc, 0xdb2777,
] as const;

/** 壁面からのオフセット距離 [m]（Zファイティング回避） */
export const SIGNAGE_WALL_OFFSET = 0.24;
/** 看板を配置する最小の建物高さ [m] */
const MIN_BUILDING_HEIGHT_FOR_SIGN = 8;
/** LED ビジョンを配置する最小壁幅 [m] */
const LED_MIN_WALL_LENGTH = 8.5;
/** 縦長袖看板を配置する最小壁幅 [m] */
const VERTICAL_MIN_WALL_LENGTH = 4.2;
/** 1 階の日除けを避ける下端クリアランス [m] */
const SIGN_MIN_CLEARANCE = 4.0;
/** 屋上のパラペットを避ける上端クリアランス [m] */
const SIGN_TOP_MARGIN = 1.0;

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
  if (b.underDeck) return false;
  return b.kind === 'commercial_building' || b.kind === 'office_building' || b.kind === 'station_complex';
}

/**
 * 看板を付けられる壁の上端（後退していない段の天端）の標高を返す
 * @param b 建物記述子
 * @returns 壁の上端の標高 [m]
 */
function signWallTopZ(b: ProceduralBuildingDescriptor): number {
  return Math.max(b.baseZ, buildingSteps(b.layers)[0]?.zTop ?? b.baseZ);
}

/**
 * 壁 1 枚に対して巨大ビジョンを 1 件生成する（条件を満たさない場合は null）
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
  return createWallSign('led_vision', b, wall, {
    t: 0.5,
    offset: SIGNAGE_WALL_OFFSET,
    width,
    zBottom,
    height,
    variant: Math.floor(hash01(seedKey, 3, 109) * LED_VISION_COLORS.length),
  });
}

/**
 * 建物種別ごとの縦長袖看板の出現確率を返す
 * @param kind 建物種別
 * @returns 0..1 の出現確率
 */
function verticalSignChance(kind: ProceduralBuildingDescriptor['kind']): number {
  if (kind === 'commercial_building') return 0.9;
  if (kind === 'station_complex') return 0.55;
  return 0.62;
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
 * @param spec.variant デザイン番号（種別ごとの色の一覧の番号）
 * @param spec.projecting 垂直突き出し看板にするか
 * @param spec.depth 突き出し長さ [m]
 * @returns 配置記述子
 */
function createWallSign(
  kind: BuildingSignageKind,
  b: ProceduralBuildingDescriptor,
  wall: FacadeWall,
  spec: {
    t: number;
    offset: number;
    width: number;
    zBottom: number;
    height: number;
    variant: number;
    projecting?: boolean;
    depth?: number;
  },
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
    depth: spec.depth,
    projecting: spec.projecting,
    angleRad: Math.atan2(wall.ny, wall.nx),
    variant: spec.variant,
    colorHex: colors[spec.variant],
    cx: b.cx,
    cy: b.cy,
  };
}

/**
 * 壁のコーナー位置に多段スタックの突き出し袖看板列を生成する
 * @param b 建物記述子
 * @param wall 壁
 * @param availableH 配置可能な高さ [m]
 * @param seedKey 壁固有ハッシュ種
 * @param colIndex 列インデックス
 * @param t 壁上の位置比率 (0..1)
 * @param out 出力配列
 */
function pushVerticalSignStack(
  b: ProceduralBuildingDescriptor,
  wall: FacadeWall,
  availableH: number,
  seedKey: number,
  colIndex: number,
  t: number,
  out: BuildingSignagePlacement[],
): void {
  const maxSegs = b.kind === 'commercial_building' ? 5 : 4;
  const stackHeight = Math.min(availableH, 10 + hash01(seedKey, colIndex + 15, 227) * 14);
  const segCount = Math.max(2, Math.min(maxSegs, Math.floor(stackHeight / 3.2)));
  const gap = 0.28;
  const segH = (stackHeight - gap * (segCount - 1)) / segCount;
  const baseZ = b.baseZ + SIGN_MIN_CLEARANCE;
  const depthBase = b.kind === 'commercial_building' ? 1.15 : 0.95;

  for (const s of Array(segCount).keys()) {
    const depth = depthBase + hash01(seedKey, colIndex * 13 + s, 239) * 0.65;
    out.push(
      createWallSign('vertical_sign', b, wall, {
        t,
        offset: SIGNAGE_WALL_OFFSET + depth * 0.5,
        width: 0.42,
        depth,
        projecting: true,
        zBottom: baseZ + s * (segH + gap),
        height: segH,
        variant: Math.floor(hash01(seedKey, colIndex * 17 + s * 7 + 30, 233) * VERTICAL_SIGN_COLORS.length),
      }),
    );
  }
}

/**
 * 壁幅と建物種別から突き出し袖看板列の水平位置比率配列を返す
 * @param b 建物記述子
 * @param wall 壁
 * @param seedKey 壁固有ハッシュ種
 * @returns 壁上の位置比率 (0..1) 配列
 */
function resolveVerticalStackPositions(b: ProceduralBuildingDescriptor, wall: FacadeWall, seedKey: number): number[] {
  if (wall.length >= 16 && b.kind === 'commercial_building') return [0.06, 0.5, 0.94];
  if (wall.length >= 9.5) return [0.08, 0.92];
  return [hash01(seedKey, 5, 223) < 0.5 ? 0.12 : 0.88];
}

/**
 * 壁 1 枚に対してコーナー突き出しの多段袖看板を 1〜2 列（最大 3 列）生成する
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
  if (availableH < 4.5) return;
  if (hash01(seedKey, 4, 211) >= verticalSignChance(b.kind)) return;

  const positions = resolveVerticalStackPositions(b, wall, seedKey);
  for (const [i, t] of positions.entries()) pushVerticalSignStack(b, wall, availableH, seedKey, i, t, out);
}

/**
 * 指定階に横長ファサード帯看板を 1 件生成する（範囲外・抽選外は null）
 * @param b 建物記述子
 * @param wall 壁
 * @param topZ 建物の天端標高 [m]
 * @param seedKey 壁固有ハッシュ種
 * @param floorIndex 階インデックス（0 = 1F 上部）
 * @param offsetZ 建物底面からの高さオフセット [m]
 * @returns 配置記述子または null
 */
function tryPlaceFloorBanner(
  b: ProceduralBuildingDescriptor,
  wall: FacadeWall,
  topZ: number,
  seedKey: number,
  floorIndex: number,
  offsetZ: number,
): BuildingSignagePlacement | null {
  const zBottom = b.baseZ + offsetZ;
  const height = floorIndex === 0 ? 1.35 : 1.15;
  if (zBottom + height > topZ - 0.8) return null;
  const chance = floorIndex === 0 ? 0.82 : 0.42;
  if (hash01(seedKey, 8 + floorIndex * 3, 307 + floorIndex) >= chance) return null;
  return createWallSign('facade_banner', b, wall, {
    t: 0.5,
    offset: SIGNAGE_WALL_OFFSET,
    width: Math.min(wall.length * 0.82, 5.2 + hash01(seedKey, 9 + floorIndex, 311) * 5.2),
    zBottom,
    height,
    variant: Math.floor(hash01(seedKey, 10 + floorIndex * 5, 313) * VERTICAL_SIGN_COLORS.length),
  });
}

/**
 * 1〜3 階の商業通り壁面に横長の店舗ファサード帯看板を複数段生成する
 * @param b 建物記述子
 * @param wall 壁
 * @param topZ 建物の天端標高 [m]
 * @param seedKey 壁固有ハッシュ種
 * @param out 出力配列
 */
function placeFacadeBanners(
  b: ProceduralBuildingDescriptor,
  wall: FacadeWall,
  topZ: number,
  seedKey: number,
  out: BuildingSignagePlacement[],
): void {
  if (wall.length < 5.5) return;
  const floors = b.kind === 'commercial_building' ? [3.35, 6.2, 9.1] : [3.4];
  for (const [i, offsetZ] of floors.entries()) {
    const banner = tryPlaceFloorBanner(b, wall, topZ, seedKey, i, offsetZ);
    if (banner) out.push(banner);
  }
}

/** 看板が巨大ビジョンに重なっているとみなす、重なりの下限 [m]（端の袖看板が枠に触れる程度は許す） */
const VISION_OVERLAP_TOLERANCE = 0.1;

/**
 * 同じ壁の看板が巨大ビジョンに重なるか判定する
 * @param s 看板
 * @param vision 巨大ビジョン
 * @returns 重なるなら true
 */
function overlapsVision(s: BuildingSignagePlacement, vision: BuildingSignagePlacement): boolean {
  const overlapZ = Math.min(s.zTop, vision.zTop) - Math.max(s.zBottom, vision.zBottom);
  if (overlapZ <= VISION_OVERLAP_TOLERANCE) return false;
  // 壁に沿った（法線と直交する）向きの中心間の距離
  const along = Math.abs((s.y - vision.y) * Math.cos(vision.angleRad) - (s.x - vision.x) * Math.sin(vision.angleRad));
  return (s.width + vision.width) / 2 - along > VISION_OVERLAP_TOLERANCE;
}

/**
 * 中層を看板で覆った壁の看板。突き出し看板と、覆う看板より下の帯看板だけを付ける（building_variety §5.3）
 * @param b 建物記述子
 * @param wall 壁
 * @param topZ 建物の天端標高 [m]
 * @param seedKey 壁固有ハッシュ種
 * @param out 出力配列
 */
function placeSignsBesideCover(
  b: ProceduralBuildingDescriptor,
  wall: FacadeWall,
  topZ: number,
  seedKey: number,
  out: BuildingSignagePlacement[],
): void {
  const coverBottom = b.layers.find((l) => l.wallPattern === 'signs')?.zBottom ?? topZ;
  const banners: BuildingSignagePlacement[] = [];
  placeFacadeBanners(b, wall, topZ, seedKey, banners);
  out.push(...banners.filter((s) => s.zTop <= coverBottom));
  placeVerticalSigns(b, wall, topZ, seedKey, out);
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
  const topZ = signWallTopZ(b);
  if (topZ - b.baseZ < MIN_BUILDING_HEIGHT_FOR_SIGN) return;
  const walls = buildingGroundWalls(b);
  const bSeed = Math.round(b.x * 10) * 31 + Math.round(b.y * 10) * 17;

  for (const [wi, wall] of walls.entries()) {
    if (!wallFacesSidewalk(wall, surfaces)) continue;
    const wallSeed = bSeed + wi * 97;
    if (isSignWall(b, wall.nx, wall.ny)) {
      placeSignsBesideCover(b, wall, topZ, wallSeed, out);
      continue;
    }
    const led = tryPlaceLedVision(b, wall, topZ, wallSeed);
    const signs: BuildingSignagePlacement[] = [];
    placeFacadeBanners(b, wall, topZ, wallSeed, signs);
    placeVerticalSigns(b, wall, topZ, wallSeed, signs);
    if (led) out.push(led, ...signs.filter((s) => !overlapsVision(s, led)));
    else out.push(...signs);
  }
}

/**
 * 建物群から渋谷・繁華街向けの壁面巨大ビジョン・縦長袖看板を計画する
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
