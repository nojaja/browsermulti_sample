import { placeTrainStations, type RailPath } from '../../domain/rail/trainStations';
import { MAPS, type MapId, type MapSpec } from './MapSpecs';
import { DEFAULT_BIOME_SPAWNS } from './MapTopology';
import {
  BIOME_INDEX,
  BIOME_LIST,
  type BiomeId,
  type BiomeSpawnConfig,
  type BlockArchetype,
  type BlockOverrides,
  type CityMapData,
  type FacilityZone,
  type HansyaZone,
  type ManualPatches,
  type MapBlockInfo,
  type MapZone,
  MEDIAN_STYLE_CODE,
  type PickupSpawn,
  type Point2D,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  ROAD_PROFILE_WIDTH,
  SIDEWALK_STYLE_CODE,
  SIDEWALK_WIDTH,
  TileType,
  type TopologyAnchor,
  type TopologyData,
  type TrafficLightZone,
  type TrainStationZones,
  type WeaponId,
} from './MapTypes';

/**
 * シード付き擬似乱数生成器作成
 *
 * Mulberry32 アルゴリズムによる決定論的 PRNG 関数を生成する。
 * 同一マップシードから常に同じ街区・プロップ配置を再現するため。
 * @param seed 32ビット整数シード値
 * @returns 0 以上 1 未満の乱数を返す関数
 */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BIOME_PREFERRED_ARCHETYPES: Record<BiomeId, BlockArchetype[]> = {
  imperial_moat: ['park_moat', 'courtyard'],
  marunouchi_cbd: ['courtyard', 'tower_deck', 'station_plaza'],
  shibuya_neon: ['dense_alley', 'station_plaza', 'parking_lot'],
  shinjuku_west: ['tower_deck', 'parking_lot', 'courtyard'],
  akiba_rail: ['dense_alley', 'rooftop_cluster', 'parking_lot'],
  bunkyo_hill: ['courtyard', 'park_moat', 'rooftop_cluster'],
  ueno_shitamachi: ['dense_alley', 'park_moat', 'rooftop_cluster'],
  bay_warehouse: ['pier_warehouse', 'parking_lot', 'courtyard'],
};

const BIOME_HEIGHT_RANGE: Record<BiomeId, [number, number]> = {
  imperial_moat: [0, 2],
  marunouchi_cbd: [6, 8],
  shibuya_neon: [4, 7],
  shinjuku_west: [7, 8],
  akiba_rail: [3, 6],
  bunkyo_hill: [2, 5],
  ueno_shitamachi: [2, 4],
  bay_warehouse: [2, 5],
};

/**
 * 点の多角形内外判定
 *
 * レイキャスティング法により点 (x, y) が多角形 poly の内部にあるかを判定する。
 * ゾーンポリゴンや不規則領域へのタイル属性適用を正確に判定するため。
 * @param x 判定点の X 座標
 * @param y 判定点の Y 座標
 * @param poly 多角形の頂点座標配列
 * @returns 内部にある場合は true
 */
export function pointInPolygon(x: number, y: number, poly: ReadonlyArray<readonly [number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

interface RoadRasterTargets {
  width: number;
  height: number;
  tiles: Uint8Array;
  heights: Uint8Array;
  sidewalkStyles: Uint8Array;
  medianTiles: Uint8Array;
  elevatedTiles: Uint8Array;
  elevatedHeights: Uint8Array;
  roadArrows: Uint8Array;
}

/**
 * 歩道タイル塗りつぶしヘルパー
 * @param targets ラスタライズ対象配列群
 * @param tx タイルX座標
 * @param ty タイルY座標
 * @param swCode 歩道スタイルコード
 * @description 道路でない対象タイルに歩道属性を設定し、アーケードの場合は高架屋根も付与する。
 */
function paintSidewalkTile(targets: RoadRasterTargets, tx: number, ty: number, swCode: number): void {
  const { width, height, tiles, heights, sidewalkStyles, elevatedTiles, elevatedHeights } = targets;
  if (tx < 0 || ty < 0 || tx >= width || ty >= height) return;
  const i = ty * width + tx;
  if (tiles[i] === TileType.ROAD) return;

  tiles[i] = TileType.SIDEWALK;
  heights[i] = 0;
  sidewalkStyles[i] = swCode;
  if (swCode === SIDEWALK_STYLE_CODE.S4_ARCADE) {
    elevatedTiles[i] = 3;
    elevatedHeights[i] = 2;
  }
}

/**
 * 単一車線タイル塗りつぶしヘルパー
 * @param targets ラスタライズ対象配列群
 * @param tx タイルX座標
 * @param ty タイルY座標
 * @param offset 中心からのオフセット
 * @param allowMedian 中央分離帯配置許可フラグ
 * @param medianCode 中央分離帯コード
 * @param negArrow オフセット負側の進行方向矢印ビット
 * @param posArrow オフセット正側の進行方向矢印ビット
 * @description 道路タイルへ車線進行方向矢印または中央分離帯コードを設定する。
 */
function paintRoadLaneTile(
  targets: RoadRasterTargets,
  tx: number,
  ty: number,
  offset: number,
  allowMedian: boolean,
  medianCode: number,
  negArrow: number,
  posArrow: number,
): void {
  const { width, height, tiles, heights, medianTiles, roadArrows } = targets;
  if (tx < 0 || ty < 0 || tx >= width || ty >= height) return;
  const i = ty * width + tx;
  tiles[i] = TileType.ROAD;
  heights[i] = 0;

  if (medianCode > 0 && offset === 0) {
    if (allowMedian) {
      medianTiles[i] = medianCode;
    }
    return;
  }
  roadArrows[i] |= offset < 0 ? negArrow : posArrow;
}

interface RoadSliceParams {
  targets: RoadRasterTargets;
  c: number;
  isHorizontal: boolean;
  fixedCoord: number;
  halfNeg: number;
  halfPos: number;
  negSwW: number;
  negSwCode: number;
  posSwW: number;
  posSwCode: number;
  allowMedian: boolean;
  effMedianCode: number;
  negArrow: number;
  posArrow: number;
}

/**
 * 片側歩道列塗りつぶし
 *
 * 道路断面の片側に対して指定幅分の歩道タイルを連続描画する。
 * 左右歩道の描画ループを共通化して重複コードを排除するため。
 * @param targets ラスタライズ対象配列群
 * @param c 道路進行方向の座標
 * @param isHorizontal 水平道路かどうか
 * @param baseCoord 車線端の基準座標
 * @param stepDir 歩道展開方向（-1 または 1）
 * @param swWidth 歩道幅（タイル数）
 * @param swCode 歩道スタイルコード
 */
function paintSidewalkSide(
  targets: RoadRasterTargets,
  c: number,
  isHorizontal: boolean,
  baseCoord: number,
  stepDir: -1 | 1,
  swWidth: number,
  swCode: number,
): void {
  for (let s = 1; s <= swWidth; s++) {
    const sideCoord = baseCoord + stepDir * s;
    const tx = isHorizontal ? c : sideCoord;
    const ty = isHorizontal ? sideCoord : c;
    paintSidewalkTile(targets, tx, ty, swCode);
  }
}

/**
 * 道路断面スライス描画
 *
 * 道路の1座標位置における左右歩道・車線・中央分離帯をまとめてラスタライズする。
 * 道路セグメント描画ループの見通しを良くし責務を分離するため。
 * @param p 断面スライス描画パラメータ
 */
function rasterizeRoadSlice(p: RoadSliceParams): void {
  const { targets, c, isHorizontal, fixedCoord, halfNeg, halfPos } = p;
  paintSidewalkSide(targets, c, isHorizontal, fixedCoord - halfNeg, -1, p.negSwW, p.negSwCode);
  paintSidewalkSide(targets, c, isHorizontal, fixedCoord + halfPos, 1, p.posSwW, p.posSwCode);
  for (let d = -halfNeg; d <= halfPos; d++) {
    const tx = isHorizontal ? c : fixedCoord + d;
    const ty = isHorizontal ? fixedCoord + d : c;
    paintRoadLaneTile(targets, tx, ty, d, p.allowMedian, p.effMedianCode, p.negArrow, p.posArrow);
  }
}

/**
 * 歩道左右配置順序解決
 *
 * 道路の向きと進行方向から、負側・正側それぞれに割り当てる歩道幅とスタイルを決定する。
 * 進行方向基準の左右指定をグリッド座標の負側・正側へ正しく写像するため。
 * @param isHorizontal 水平道路かどうか
 * @param dir 進行方向符号（1 または -1）
 * @param swLeftWidth 左歩道幅
 * @param swLeftCode 左歩道スタイルコード
 * @param swRightWidth 右歩道幅
 * @param swRightCode 右歩道スタイルコード
 * @returns 負側・正側の歩道幅とスタイルコード
 */
function resolveSidewalkOrder(
  isHorizontal: boolean,
  dir: number,
  swLeftWidth: number,
  swLeftCode: number,
  swRightWidth: number,
  swRightCode: number,
): { negSwW: number; negSwCode: number; posSwW: number; posSwCode: number } {
  const useLeftAsNeg = isHorizontal ? dir > 0 : dir < 0;
  if (useLeftAsNeg) {
    return { negSwW: swLeftWidth, negSwCode: swLeftCode, posSwW: swRightWidth, posSwCode: swRightCode };
  }
  return { negSwW: swRightWidth, negSwCode: swRightCode, posSwW: swLeftWidth, posSwCode: swLeftCode };
}

/**
 * 道路セグメントラスタライズ
 *
 * 道路セグメントのラスタライズと左右歩道・中央分離帯・矢印・アーケード屋根を生成する。
 * トポロジーの道路エッジを 2D タイルグリッドおよび各種属性レイヤーへ展開するため。
 * @param width マップ幅（タイル数）
 * @param height マップ高さ（タイル数）
 * @param x0 始点 X 座標
 * @param y0 始点 Y 座標
 * @param x1 終点 X 座標
 * @param y1 終点 Y 座標
 * @param roadWidth 道路幅（タイル数）
 * @param medianCode 中央分離帯コード
 * @param swLeftWidth 左歩道幅（タイル数）
 * @param swLeftCode 左歩道スタイルコード
 * @param swRightWidth 右歩道幅（タイル数）
 * @param swRightCode 右歩道スタイルコード
 * @param coreStartHalf 始点交差点コア半径
 * @param coreEndHalf 終点交差点コア半径
 * @param tiles 基本タイル種別配列
 * @param heights 建物高さ配列
 * @param sidewalkStyles 歩道スタイル配列
 * @param medianTiles 中央分離帯配列
 * @param elevatedTiles 高架種別配列
 * @param elevatedHeights 高架高さ配列
 * @param roadArrows 道路進行方向矢印配列
 */
function rasterizeRoadSegment(
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  roadWidth: number,
  medianCode: number,
  swLeftWidth: number,
  swLeftCode: number,
  swRightWidth: number,
  swRightCode: number,
  coreStartHalf: number,
  coreEndHalf: number,
  tiles: Uint8Array,
  heights: Uint8Array,
  sidewalkStyles: Uint8Array,
  medianTiles: Uint8Array,
  elevatedTiles: Uint8Array,
  elevatedHeights: Uint8Array,
  roadArrows: Uint8Array,
): void {
  const targets: RoadRasterTargets = {
    width,
    height,
    tiles,
    heights,
    sidewalkStyles,
    medianTiles,
    elevatedTiles,
    elevatedHeights,
    roadArrows,
  };
  const isHorizontal = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
  const halfNeg = Math.floor(roadWidth / 2);
  const halfPos = roadWidth - 1 - halfNeg;
  const effMedianCode = roadWidth === 5 || roadWidth === 7 ? medianCode : 0;
  const setback = 2;

  const startCoord = isHorizontal ? x0 : y0;
  const endCoord = isHorizontal ? x1 : y1;
  const fixedCoord = isHorizontal ? y0 : x0;
  const minC = Math.min(startCoord, endCoord);
  const maxC = Math.max(startCoord, endCoord);
  const dir = endCoord >= startCoord ? 1 : -1;

  const { negSwW, negSwCode, posSwW, posSwCode } = resolveSidewalkOrder(
    isHorizontal,
    dir,
    swLeftWidth,
    swLeftCode,
    swRightWidth,
    swRightCode,
  );
  const negArrow = isHorizontal ? ROAD_ARROW_RIGHT : ROAD_ARROW_UP;
  const posArrow = isHorizontal ? ROAD_ARROW_LEFT : ROAD_ARROW_DOWN;

  for (let c = minC; c <= maxC; c++) {
    const allowMedian =
      effMedianCode > 0 &&
      Math.abs(c - startCoord) > coreStartHalf + setback &&
      Math.abs(c - endCoord) > coreEndHalf + setback;
    rasterizeRoadSlice({
      targets,
      c,
      isHorizontal,
      fixedCoord,
      halfNeg,
      halfPos,
      negSwW,
      negSwCode,
      posSwW,
      posSwCode,
      allowMedian,
      effMedianCode,
      negArrow,
      posArrow,
    });
  }
}

/**
 * 高架線分描画
 *
 * 2点間を線形補間して高架タイルと高架高さを設定し、必要に応じて線路タイルも配置する。
 * 首都高や JR 高架路線をトポロジーのウェイポイントからグリッドへ描画するため。
 * @param width マップ幅（タイル数）
 * @param height マップ高さ（タイル数）
 * @param x0 始点 X 座標
 * @param y0 始点 Y 座標
 * @param x1 終点 X 座標
 * @param y1 終点 Y 座標
 * @param elevType 高架タイル種別コード
 * @param elevHeight 高架高度レベル
 * @param elevatedTiles 高架種別配列
 * @param elevatedHeights 高架高さ配列
 * @param alsoSetRailTile 基本タイルに線路を設定するか
 * @param tiles 基本タイル種別配列
 */
function drawElevatedLine(
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  elevType: number,
  elevHeight: number,
  elevatedTiles: Uint8Array,
  elevatedHeights: Uint8Array,
  alsoSetRailTile: boolean,
  tiles: Uint8Array,
): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let s = 0; s <= steps; s++) {
    const tx = Math.round(x0 + ((x1 - x0) * s) / steps);
    const ty = Math.round(y0 + ((y1 - y0) * s) / steps);
    if (tx < 0 || ty < 0 || tx >= width || ty >= height) continue;
    const i = ty * width + tx;
    elevatedTiles[i] = elevType;
    elevatedHeights[i] = elevHeight;
    if (alsoSetRailTile) {
      tiles[i] = TileType.RAIL;
    }
  }
}

interface ArchetypeTileContext {
  i: number;
  lx: number;
  ly: number;
  w: number;
  h: number;
  biome: BiomeId;
  heightBias: number;
  tiles: Uint8Array;
  heights: Uint8Array;
  elevatedTiles: Uint8Array;
  elevatedHeights: Uint8Array;
  pickH: (bias?: number) => number;
}

type ArchetypeTileFiller = (ctx: ArchetypeTileContext) => void;

/**
 * 街区建物・歩道タイル設定
 *
 * 街区内の指定タイルを建物または歩道として設定し、高さを更新する。
 * 各アーキタイプ充填処理でのタイル書き込み重複を削減するため。
 * @param ctx アーキタイプタイル充填コンテキスト
 * @param isBuilding 建物タイルとするか
 * @param buildingHeight 建物高さレベル
 */
function setBlockBuildingOrSidewalk(ctx: ArchetypeTileContext, isBuilding: boolean, buildingHeight: number): void {
  ctx.tiles[ctx.i] = isBuilding ? TileType.BUILDING : TileType.SIDEWALK;
  ctx.heights[ctx.i] = isBuilding ? buildingHeight : 0;
}

const ARCHETYPE_FILLERS: Record<BlockArchetype, ArchetypeTileFiller> = {
  /**
   * 公園・お堀街区充填
   *
   * 街区外周をお堀（皇居バイオーム時）または公園タイルとして充填する。
   * 緑地や水堀による都市景観の緩急を表現するため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  park_moat: (ctx) => {
    const isBorder = ctx.lx === 0 || ctx.ly === 0 || ctx.lx === ctx.w - 1 || ctx.ly === ctx.h - 1;
    ctx.tiles[ctx.i] = ctx.biome === 'imperial_moat' && isBorder ? TileType.WATER : TileType.PARK;
    ctx.heights[ctx.i] = 0;
  },
  /**
   * 中庭型街区充填
   *
   * 中央部を中庭・公園とし、周囲を建物で囲む街区パターンを充填する。
   * 都市中心部の標準的な囲み型ビル街区を表現するため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  courtyard: (ctx) => {
    const inCenter = ctx.lx >= 2 && ctx.lx <= ctx.w - 3 && ctx.ly >= 2 && ctx.ly <= ctx.h - 3;
    const midX = Math.floor(ctx.w / 2);
    if (inCenter) {
      ctx.tiles[ctx.i] = ctx.lx === midX && ctx.ly === Math.floor(ctx.h / 2) ? TileType.PARK : TileType.SIDEWALK;
      ctx.heights[ctx.i] = 0;
    } else if (ctx.lx === midX && ctx.ly === 0) {
      setBlockBuildingOrSidewalk(ctx, false, 0);
    } else {
      setBlockBuildingOrSidewalk(ctx, true, ctx.pickH());
    }
  },
  /**
   * 駐車場街区充填
   *
   * 隅の精算所建物以外は開放的な歩道・舗装スペースとして充填する。
   * 車両の逃げ場や視界が開けたエリアを都市内に確保するため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  parking_lot: (ctx) => {
    setBlockBuildingOrSidewalk(ctx, ctx.lx === 0 && ctx.ly === 0, 2);
  },
  /**
   * 密集路地街区充填
   *
   * 十字の路地とアーケード屋根を残して低〜中層建物を密に配置する。
   * 繁華街や秋葉原・渋谷の裏路地的な密度感を再現するため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  dense_alley: (ctx) => {
    const midX = Math.floor(ctx.w / 2);
    const isAlley = ctx.lx === midX || ctx.ly === Math.floor(ctx.h / 2);
    if (isAlley) {
      setBlockBuildingOrSidewalk(ctx, false, 0);
      if (ctx.lx === midX) {
        ctx.elevatedTiles[ctx.i] = 3; // アーケード屋根
        ctx.elevatedHeights[ctx.i] = 2;
      }
    } else {
      setBlockBuildingOrSidewalk(ctx, true, ctx.pickH(-1));
    }
  },
  /**
   * 高層タワーデッキ街区充填
   *
   * 中央部に超高層コアを配置し、周囲を歩行者デッキ付き広場として充填する。
   * 西新宿や丸の内のような現代的再開発ビル群を表現するため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  tower_deck: (ctx) => {
    const isTowerCore =
      ctx.lx >= Math.floor(ctx.w * 0.25) &&
      ctx.lx <= Math.floor(ctx.w * 0.75) &&
      ctx.ly >= Math.floor(ctx.h * 0.25) &&
      ctx.ly <= Math.floor(ctx.h * 0.75);
    if (isTowerCore) {
      setBlockBuildingOrSidewalk(ctx, true, Math.max(7, ctx.pickH(2)));
    } else {
      setBlockBuildingOrSidewalk(ctx, false, 0);
      ctx.elevatedTiles[ctx.i] = 3; // 歩行者デッキ
      ctx.elevatedHeights[ctx.i] = 2;
    }
  },
  /**
   * 駅前広場街区充填
   *
   * 北端のみ駅舎建物を配置し、残りを広い駅前ロータリー・広場として充填する。
   * 駅周辺に大きな空間と視認性の高いランドマークを作るため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  station_plaza: (ctx) => {
    setBlockBuildingOrSidewalk(ctx, ctx.lx >= 1 && ctx.lx <= ctx.w - 2 && ctx.ly === 0, 3);
  },
  /**
   * 埠頭倉庫街区充填
   *
   * 湾岸側の水面と規則的に並んだ低層倉庫群を充填する。
   * 東京湾岸エリア特有の倉庫街と水辺の景観を再現するため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  pier_warehouse: (ctx) => {
    if (ctx.ly >= ctx.h - 2 && ctx.biome === 'bay_warehouse') {
      ctx.tiles[ctx.i] = TileType.WATER;
      ctx.heights[ctx.i] = 0;
      return;
    }
    const isWarehouse = ctx.lx >= 1 && ctx.lx <= ctx.w - 2 && ctx.ly >= 1 && ctx.ly <= ctx.h - 3 && ctx.lx % 3 !== 0;
    setBlockBuildingOrSidewalk(ctx, isWarehouse, 2);
  },
  /**
   * 屋上連絡群街区充填
   *
   * 中央通路で分割された建物群を渡り廊下で繋ぐ街区パターンを充填する。
   * 立体的な構造と路地空間のバリエーションを増やすため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  rooftop_cluster: (ctx) => {
    const isGap = ctx.lx === Math.floor(ctx.w / 2);
    if (isGap) {
      setBlockBuildingOrSidewalk(ctx, false, 0);
      if (ctx.ly === Math.floor(ctx.h / 2)) {
        ctx.elevatedTiles[ctx.i] = 3; // 渡り廊下
        ctx.elevatedHeights[ctx.i] = 3;
      }
    } else {
      setBlockBuildingOrSidewalk(ctx, true, 3 + Math.max(0, ctx.heightBias));
    }
  },
};

/**
 * 街区アーキタイプ充填
 *
 * 街区アーキタイプ 8 種のプロシージャル充填を実行し、建物・歩道・高架構造を生成する。
 * 単調な矩形ブロックではなくバイオームと役割に応じた立体的な街並みを作るため。
 * @param block 街区メタ情報
 * @param width マップ幅（タイル数）
 * @param height マップ高さ（タイル数）
 * @param tiles 基本タイル種別配列
 * @param heights 建物高さ配列
 * @param sidewalkStyles 歩道スタイル配列
 * @param elevatedTiles 高架種別配列
 * @param elevatedHeights 高架高さ配列
 */
function fillBlockWithArchetype(
  block: MapBlockInfo,
  width: number,
  height: number,
  tiles: Uint8Array,
  heights: Uint8Array,
  sidewalkStyles: Uint8Array,
  elevatedTiles: Uint8Array,
  elevatedHeights: Uint8Array,
): void {
  const { tileRect, archetype, biome, seed, heightBias } = block;
  const rng = createRng(seed);
  const [minH, maxH] = BIOME_HEIGHT_RANGE[biome];
  const filler = ARCHETYPE_FILLERS[archetype];

  /**
   * 建物高さ決定
   *
   * バイオームの高さ範囲・乱数・バイアスから 1..10 の建物高さを算出する。
   * 各建物に自然な高さのばらつきを持たせるため。
   * @param bias 追加高さバイアス
   * @returns クランプされた建物高さ（1..10）
   */
  const pickH = (bias = 0) => {
    const raw = minH + Math.floor(rng() * (maxH - minH + 1)) + heightBias + bias;
    return Math.max(1, Math.min(10, raw));
  };

  const xStart = Math.max(0, tileRect.x);
  const yStart = Math.max(0, tileRect.y);
  const xEnd = Math.min(width, tileRect.x + tileRect.w);
  const yEnd = Math.min(height, tileRect.y + tileRect.h);

  for (let ty = yStart; ty < yEnd; ty++) {
    for (let tx = xStart; tx < xEnd; tx++) {
      const i = ty * width + tx;
      if (tiles[i] === TileType.ROAD || sidewalkStyles[i] > 0 || tiles[i] === TileType.RAIL) {
        continue;
      }
      filler({
        i,
        lx: tx - tileRect.x,
        ly: ty - tileRect.y,
        w: tileRect.w,
        h: tileRect.h,
        biome,
        heightBias,
        tiles,
        heights,
        elevatedTiles,
        elevatedHeights,
        pickH,
      });
    }
  }
}

type CompileContext = Pick<
  CityMapData,
  | 'width'
  | 'height'
  | 'tileSize'
  | 'tiles'
  | 'heights'
  | 'baseElevations'
  | 'slopeTiles'
  | 'elevatedTiles'
  | 'elevatedHeights'
  | 'medianTiles'
  | 'sidewalkStyles'
  | 'biomes'
  | 'crosswalks'
  | 'roadMask'
  | 'roadArrows'
  | 'stopLines'
  | 'tunnelBlockers'
>;

const BIOME_LIST_ORDER: readonly BiomeId[] = [
  'imperial_moat',
  'marunouchi_cbd',
  'shibuya_neon',
  'shinjuku_west',
  'akiba_rail',
  'bunkyo_hill',
  'ueno_shitamachi',
  'bay_warehouse',
];

const WEAPON_SPAWN_CYCLE: readonly WeaponId[] = [
  'pistol',
  'smg',
  'shotgun',
  'dual_pistol',
  'flamethrower',
  'rocket',
  'grenade',
  'molotov',
];

/**
 * 基底高度・バイオーム初期割り当て
 * @param ctx コンパイルコンテキスト
 * @param anchors トポロジーアンカー配列
 * @description 4x4 粗グリッドの最近傍アンカー探索で全タイルの基底標高とバイオームを初期化する。
 */
function assignBaseElevationsAndBiomes(ctx: CompileContext, anchors: TopologyAnchor[]): void {
  if (anchors.length === 0) return;
  const { width, height, baseElevations, biomes } = ctx;
  const step = 4;

  for (let cy = 0; cy < height; cy += step) {
    for (let cx = 0; cx < width; cx += step) {
      const px = cx + step * 0.5;
      const py = cy + step * 0.5;
      const best = findNearestAnchor(anchors, px, py);
      const bIdx = BIOME_INDEX[best.biome];
      fillSubGridBiome(width, height, cx, cy, step, best.elevation, bIdx, baseElevations, biomes);
    }
  }
}

/**
 * 最近傍アンカー探索
 *
 * 指定された座標に最も近いトポロジーアンカーを線形探索で特定する。
 * 街区やサブグリッドの標高・バイオームをボロノイ的に補間するため。
 * @param anchors トポロジーアンカー配列
 * @param px 探索基準 X 座標
 * @param py 探索基準 Y 座標
 * @returns 最も近いトポロジーアンカー
 */
function findNearestAnchor(anchors: TopologyAnchor[], px: number, py: number): TopologyAnchor {
  let best = anchors[0];
  let bestDist = Infinity;
  for (const a of anchors) {
    const d = (a.gridPos.x - px) ** 2 + (a.gridPos.y - py) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = a;
    }
  }
  return best;
}

/**
 * サブグリッドバイオーム充填
 *
 * 指定された step x step の矩形領域に同じ標高とバイオームインデックスを書き込む。
 * 全ピクセルで最近傍探索を行うコストを削減し高速化するため。
 * @param width マップ幅（タイル数）
 * @param height マップ高さ（タイル数）
 * @param cx サブグリッド左上 X 座標
 * @param cy サブグリッド左上 Y 座標
 * @param step サブグリッドの辺長
 * @param elevation 基準標高レベル
 * @param bIdx バイオームインデックス
 * @param baseElevations 基準標高配列
 * @param biomes バイオーム配列
 */
function fillSubGridBiome(
  width: number,
  height: number,
  cx: number,
  cy: number,
  step: number,
  elevation: number,
  bIdx: number,
  baseElevations: Uint8Array,
  biomes: Uint8Array,
): void {
  for (let dy = 0; dy < step && cy + dy < height; dy++) {
    for (let dx = 0; dx < step && cx + dx < width; dx++) {
      const i = (cy + dy) * width + (cx + dx);
      baseElevations[i] = elevation;
      biomes[i] = bIdx;
    }
  }
}

/**
 * 多角形バウンディングボックス算出
 *
 * ポリゴン頂点群を包含し、マップ境界内にクランプされた最小矩形を算出する。
 * 点の内外判定を行う走査範囲をポリゴン周辺のみに限定して高速化するため。
 * @param polygon 多角形頂点配列
 * @param width マップ幅（タイル数）
 * @param height マップ高さ（タイル数）
 * @returns クランプ済みの最小・最大 XY 座標
 */
function computePolygonBounds(
  polygon: Array<[number, number]>,
  width: number,
  height: number,
): { minX: number; maxX: number; minY: number; maxY: number } {
  let minX = width;
  let maxX = 0;
  let minY = height;
  let maxY = 0;
  for (const [px, py] of polygon) {
    minX = Math.min(minX, px);
    maxX = Math.max(maxX, px);
    minY = Math.min(minY, py);
    maxY = Math.max(maxY, py);
  }
  return {
    minX: Math.max(0, minX),
    maxX: Math.min(width - 1, maxX),
    minY: Math.max(0, minY),
    maxY: Math.min(height - 1, maxY),
  };
}

/**
 * ポリゴンゾーン充填
 *
 * トポロジーゾーンのポリゴン内部に含まれるタイルの基準標高とバイオームを上書きする。
 * 皇居お堀などの不整形な特殊エリアをマップへ反映するため。
 * @param ctx コンパイルコンテキスト
 * @param z トポロジーゾーン定義
 */
function fillPolygonZone(ctx: CompileContext, z: TopologyData['zones'][number]): void {
  const { width, height, baseElevations, biomes } = ctx;
  const { minX, maxX, minY, maxY } = computePolygonBounds(z.polygon, width, height);
  const bIdx = BIOME_INDEX[z.biome];
  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      if (!pointInPolygon(tx + 0.5, ty + 0.5, z.polygon)) continue;
      const i = ty * width + tx;
      baseElevations[i] = z.baseElevation;
      biomes[i] = bIdx;
    }
  }
}

/**
 * ポリゴンゾーン標高・バイオーム上書き
 * @param ctx コンパイルコンテキスト
 * @param zones トポロジーゾーン配列
 * @description 皇居濠などのポリゴン指定ゾーン内のタイルへ標高・バイオームを上書きする。
 */
function applyTopologyZones(ctx: CompileContext, zones: TopologyData['zones']): void {
  for (const z of zones) {
    fillPolygonZone(ctx, z);
  }
}

/**
 * 短区間中央分離帯フォールバック適用
 *
 * 始終点間距離が6タイル未満の短区間 R3/R4 道路を分離帯なしの R2_4L へフォールバックする。
 * 短い区間に中央分離帯が生成されて車両の転回や通行を阻害するのを防ぐため。
 * @param r 道路エッジ定義
 * @param anchorById アンカー ID マップ
 * @returns 調整後の道路エッジ定義
 */
function applyShortMedianFallback(
  r: TopologyData['roads'][number],
  anchorById: Map<string, TopologyAnchor>,
): TopologyData['roads'][number] {
  const a = anchorById.get(r.from);
  const b = anchorById.get(r.to);
  if (!a || !b) return r;
  const dist = Math.abs(a.gridPos.x - b.gridPos.x) + Math.abs(a.gridPos.y - b.gridPos.y);
  const isMed = r.roadProfile === 'R3_4L_MED' || r.roadProfile === 'R4_6L_MED';
  if (dist < 6 && isMed) {
    return { ...r, roadProfile: 'R2_4L', medianStyle: 'none' };
  }
  return r;
}

/**
 * 道路プロファイル解決・交差点ボックス寸法算出
 * @param topology トポロジーデータ
 * @param anchorById アンカーIDマップ
 * @returns 解決済み道路配列と交差点バウンディングボックスマップ
 * @description 短区間中央分離帯のフォールバックを適用し、各交差点ノードの占有幅・高さを算出する。
 */
function resolveRoadsAndNodeBoxes(
  topology: TopologyData,
  anchorById: Map<string, TopologyAnchor>,
): {
  resolvedRoads: TopologyData['roads'];
  nodeBox: Map<string, { wBox: number; hBox: number }>;
} {
  const resolvedRoads = topology.roads.map((r) => applyShortMedianFallback(r, anchorById));
  const nodeBox = new Map<string, { wBox: number; hBox: number }>();
  for (const a of topology.anchors) {
    nodeBox.set(a.id, { wBox: 2, hBox: 2 });
  }

  for (const r of resolvedRoads) {
    const a = anchorById.get(r.from);
    const b = anchorById.get(r.to);
    if (!a || !b) continue;
    const rw = ROAD_PROFILE_WIDTH[r.roadProfile];
    const isH = Math.abs(a.gridPos.x - b.gridPos.x) >= Math.abs(a.gridPos.y - b.gridPos.y);
    const boxA = nodeBox.get(a.id);
    const boxB = nodeBox.get(b.id);
    if (!boxA || !boxB) continue;
    if (isH) {
      boxA.hBox = Math.max(boxA.hBox, rw);
      boxB.hBox = Math.max(boxB.hBox, rw);
    } else {
      boxA.wBox = Math.max(boxA.wBox, rw);
      boxB.wBox = Math.max(boxB.wBox, rw);
    }
  }

  return { resolvedRoads, nodeBox };
}

/**
 * 単一トポロジー道路ラスタライズ
 *
 * 1本のトポロジー道路エッジを直交または L 字折れのセグメントへ分解してラスタライズする。
 * 交差点コアとの接続クリアランスを保ちながら道路タイルと付属物を描画するため。
 * @param ctx コンパイルコンテキスト
 * @param r 道路エッジ定義
 * @param anchorById アンカー ID マップ
 * @param nodeBox 交差点バウンディングボックスマップ
 */
function rasterizeSingleTopologyRoad(
  ctx: CompileContext,
  r: TopologyData['roads'][number],
  anchorById: Map<string, TopologyAnchor>,
  nodeBox: Map<string, { wBox: number; hBox: number }>,
): void {
  const a = anchorById.get(r.from);
  const b = anchorById.get(r.to);
  if (!a || !b) return;

  const { width, height, tiles, heights, sidewalkStyles, medianTiles, elevatedTiles, elevatedHeights, roadArrows } =
    ctx;
  const rw = ROAD_PROFILE_WIDTH[r.roadProfile];
  const medCode = MEDIAN_STYLE_CODE[r.medianStyle];
  const swLW = SIDEWALK_WIDTH[r.sidewalkLeft];
  const swLC = SIDEWALK_STYLE_CODE[r.sidewalkLeft];
  const swRW = SIDEWALK_WIDTH[r.sidewalkRight];
  const swRC = SIDEWALK_STYLE_CODE[r.sidewalkRight];

  const boxA = nodeBox.get(a.id);
  const boxB = nodeBox.get(b.id);
  if (!boxA || !boxB) return;
  const isH = Math.abs(a.gridPos.x - b.gridPos.x) >= Math.abs(a.gridPos.y - b.gridPos.y);
  const coreStartHalf = isH ? Math.ceil(boxA.wBox / 2) : Math.ceil(boxA.hBox / 2);
  const coreEndHalf = isH ? Math.ceil(boxB.wBox / 2) : Math.ceil(boxB.hBox / 2);

  const isStraight = a.gridPos.x === b.gridPos.x || a.gridPos.y === b.gridPos.y;
  const segments: Array<[number, number, number, number, number, number]> = isStraight
    ? [[a.gridPos.x, a.gridPos.y, b.gridPos.x, b.gridPos.y, coreStartHalf, coreEndHalf]]
    : [
        [a.gridPos.x, a.gridPos.y, b.gridPos.x, a.gridPos.y, coreStartHalf, 1],
        [b.gridPos.x, a.gridPos.y, b.gridPos.x, b.gridPos.y, 1, coreEndHalf],
      ];

  for (const [sx, sy, ex, ey, cs, ce] of segments) {
    rasterizeRoadSegment(
      width,
      height,
      sx,
      sy,
      ex,
      ey,
      rw,
      medCode,
      swLW,
      swLC,
      swRW,
      swRC,
      cs,
      ce,
      tiles,
      heights,
      sidewalkStyles,
      medianTiles,
      elevatedTiles,
      elevatedHeights,
      roadArrows,
    );
  }
}

/**
 * 全道路エッジラスタライズ
 * @param ctx コンパイルコンテキスト
 * @param resolvedRoads 解決済み道路配列
 * @param anchorById アンカーIDマップ
 * @param nodeBox 交差点ボックスマップ
 * @description 直交またはL字折れルーティングで全道路エッジをタイル配列へラスタライズする。
 */
function rasterizeAllRoads(
  ctx: CompileContext,
  resolvedRoads: TopologyData['roads'],
  anchorById: Map<string, TopologyAnchor>,
  nodeBox: Map<string, { wBox: number; hBox: number }>,
): void {
  for (const r of resolvedRoads) {
    rasterizeSingleTopologyRoad(ctx, r, anchorById, nodeBox);
  }
}

/**
 * 交差点コア・横断歩道・停止線描画
 *
 * 交差点矩形内を中央分離帯なしの道路で塗りつぶし、外周に横断歩道と停止線を配置する。
 * 交差点内の通行空間を確保し、進行方向に応じた停止線ルールを自動生成するため。
 * @param ctx コンパイルコンテキスト
 * @param minX 交差点最小 X 座標
 * @param maxX 交差点最大 X 座標
 * @param minY 交差点最小 Y 座標
 * @param maxY 交差点最大 Y 座標
 */
function paintIntersectionCoreAndCrosswalks(
  ctx: CompileContext,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): void {
  const { width, height, tiles, heights, medianTiles, crosswalks, stopLines, roadArrows } = ctx;
  /**
   * タイル配列インデックス算出
   *
   * 2D タイル座標から 1D 配列インデックスを計算する。
   * 座標変換の記述を簡潔にするため。
   * @param tx タイル X 座標
   * @param ty タイル Y 座標
   * @returns 1D 配列インデックス
   */
  const idx = (tx: number, ty: number) => ty * width + tx;

  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      const i = idx(tx, ty);
      tiles[i] = TileType.ROAD;
      heights[i] = 0;
      medianTiles[i] = 0;
    }
  }

  /**
   * 横断歩道・停止線マーク設定
   *
   * 指定座標が道路であれば横断歩道を設定し、進入方向が一致する場合に停止線を設定する。
   * 交差点4辺への横断歩道と停止線の設定処理を共通化するため。
   * @param tx タイル X 座標
   * @param ty タイル Y 座標
   * @param arrowBit 進入方向に対応する矢印ビット
   * @param forceStop 単一幅交差点などで強制的に停止線を引くか
   */
  const markCwAndStop = (tx: number, ty: number, arrowBit: number, forceStop: boolean) => {
    if (tx < 0 || ty < 0 || tx >= width || ty >= height) return;
    const i = idx(tx, ty);
    if (tiles[i] !== TileType.ROAD) return;
    crosswalks[i] = 1;
    if ((roadArrows[i] & arrowBit) !== 0 || forceStop) {
      stopLines[i] = 1;
    }
  };

  for (let tx = minX; tx <= maxX; tx++) {
    markCwAndStop(tx, minY - 1, ROAD_ARROW_DOWN, minX === maxX);
    markCwAndStop(tx, maxY + 1, ROAD_ARROW_UP, minX === maxX);
  }
  for (let ty = minY; ty <= maxY; ty++) {
    markCwAndStop(minX - 1, ty, ROAD_ARROW_RIGHT, minY === maxY);
    markCwAndStop(maxX + 1, ty, ROAD_ARROW_LEFT, minY === maxY);
  }
}

/**
 * 交差点コア・横断歩道・停止線・信号機ゾーン構築
 * @param ctx コンパイルコンテキスト
 * @param anchors トポロジーアンカー配列
 * @param nodeBox 交差点ボックスマップ
 * @returns 生成された信号機ゾーン配列
 * @description 各アンカーの交差点コアを塗りつぶし、外周の横断歩道・停止線・信号機ゾーンを生成する。
 */
function buildIntersectionsAndTrafficLights(
  ctx: CompileContext,
  anchors: TopologyAnchor[],
  nodeBox: Map<string, { wBox: number; hBox: number }>,
): TrafficLightZone[] {
  const { width, height, tileSize } = ctx;
  const trafficLightZones: TrafficLightZone[] = [];

  for (const a of anchors) {
    const box = nodeBox.get(a.id);
    if (!box) continue;
    const minX = Math.max(1, a.gridPos.x - Math.floor(box.wBox / 2));
    const maxX = Math.min(width - 2, minX + box.wBox - 1);
    const minY = Math.max(1, a.gridPos.y - Math.floor(box.hBox / 2));
    const maxY = Math.min(height - 2, minY + box.hBox - 1);

    paintIntersectionCoreAndCrosswalks(ctx, minX, maxX, minY, maxY);

    if (a.hasTrafficLight) {
      trafficLightZones.push({
        id: `tl_${a.id}`,
        x: (minX + maxX + 1) * 0.5 * tileSize,
        y: (minY + maxY + 1) * 0.5 * tileSize,
        radius: Math.max(box.wBox, box.hBox) * tileSize * 0.75 + tileSize,
        cycleSec: 12,
        phaseOffsetSec: ((a.gridPos.x + a.gridPos.y) % 3) * 2,
      });
    }
  }
  return trafficLightZones;
}

/**
 * 道路タイルマスク・スロープ評価
 *
 * 1つの道路タイルについて4近傍の道路連結ビットマスク、矢印補完、標高差スロープを評価する。
 * オートタイル描画と高低差遷移の判定に必要なメタデータを構築するため。
 * @param ctx コンパイルコンテキスト
 * @param tx タイル X 座標
 * @param ty タイル Y 座標
 */
function evaluateRoadTileMaskAndSlope(ctx: CompileContext, tx: number, ty: number): void {
  const { width, tiles, baseElevations, slopeTiles, roadMask, roadArrows } = ctx;
  /**
   * タイル配列インデックス算出
   *
   * 2D タイル座標から 1D 配列インデックスを計算する。
   * 隣接タイルの参照記述を簡潔にするため。
   * @param x タイル X 座標
   * @param y タイル Y 座標
   * @returns 1D 配列インデックス
   */
  const idx = (x: number, y: number) => y * width + x;
  const i = idx(tx, ty);
  if (tiles[i] !== TileType.ROAD) return;

  const neighbors: Array<[number, number, number, number]> = [
    [idx(tx, ty - 1), 1, ROAD_ARROW_UP, 1],
    [idx(tx + 1, ty), 2, ROAD_ARROW_RIGHT, 2],
    [idx(tx, ty + 1), 4, ROAD_ARROW_DOWN, 3],
    [idx(tx - 1, ty), 8, ROAD_ARROW_LEFT, 4],
  ];

  let mask = 0;
  let autoArrows = 0;
  const e = baseElevations[i];
  for (const [nIdx, maskBit, arrowBit, slopeDir] of neighbors) {
    if (tiles[nIdx] !== TileType.ROAD) continue;
    mask |= maskBit;
    autoArrows |= arrowBit;
    if (slopeTiles[i] === 0 && baseElevations[nIdx] > e) {
      slopeTiles[i] = slopeDir;
    }
  }
  roadMask[i] = mask;
  if (roadArrows[i] === 0) {
    roadArrows[i] = autoArrows;
  }
}

/**
 * 道路オートタイルビットマスク・接続矢印・スロープ生成
 * @param ctx コンパイルコンテキスト
 * @description 道路タイルの4近傍連結マスク、未設定矢印の補完、標高差境界のスロープ方向を設定する。
 */
function computeRoadMasksAndSlopes(ctx: CompileContext): void {
  const { width, height } = ctx;
  for (let ty = 1; ty < height - 1; ty++) {
    for (let tx = 1; tx < width - 1; tx++) {
      evaluateRoadTileMaskAndSlope(ctx, tx, ty);
    }
  }
}

/**
 * 軸範囲縮小
 *
 * 開始・終了座標から道路や歩道で塞がれている端を内側に縮めて有効範囲を返す。
 * 街区矩形から道路・歩道領域を正確に除外するため。
 * @param start 開始座標
 * @param end 終了座標
 * @param isBlocked 指定座標が道路・歩道で塞がれているかの判定関数
 * @returns 縮小後の開始・終了座標ペア
 */
function shrinkAxisRange(start: number, end: number, isBlocked: (coord: number) => boolean): [number, number] {
  let a = start;
  let b = end;
  while (a < b && isBlocked(a)) a++;
  while (b > a && isBlocked(b)) b--;
  return [a, b];
}

/**
 * 街区矩形縮小
 *
 * アンカー間の矩形から道路・歩道タイルを除いた正味の街区矩形を算出する。
 * 最小サイズ（3x3）未満の狭小セルを除外し、建物配置可能な街区のみを抽出するため。
 * @param x0 初期左端 X 座標
 * @param x1 初期右端 X 座標
 * @param y0 初期上端 Y 座標
 * @param y1 初期下端 Y 座標
 * @param isRoadOrSw 道路または歩道タイルの判定関数
 * @returns 縮小後の街区矩形、または最小サイズ未満の場合 null
 */
function shrinkBlockRect(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  isRoadOrSw: (tx: number, ty: number) => boolean,
): { x: number; y: number; w: number; h: number } | null {
  const midY = Math.floor((y0 + y1) / 2);
  const midX = Math.floor((x0 + x1) / 2);
  const [bx0, bx1] = shrinkAxisRange(x0, x1, (x) => isRoadOrSw(x, midY));
  const [by0, by1] = shrinkAxisRange(y0, y1, (y) => isRoadOrSw(midX, y));

  const w = bx1 - bx0 + 1;
  const h = by1 - by0 + 1;
  if (w < 3 || h < 3) return null;
  return { x: bx0, y: by0, w, h };
}

/**
 * アーキタイプ連続重複判定
 *
 * 候補の街区アーキタイプが直前や過去の街区と連続しすぎていないか判定する。
 * 同じ見た目の街区が連続して景観が単調になるのを防ぐため。
 * @param archetype 判定対象のアーキタイプ
 * @param prevArch 直前セルのアーキタイプ
 * @param sameRun 現在の連続数
 * @param blocks これまでに生成された街区配列
 * @returns 連続制限に抵触する場合は true
 */
function hasArchetypeRepeat(
  archetype: BlockArchetype,
  prevArch: BlockArchetype | null,
  sameRun: number,
  blocks: MapBlockInfo[],
): boolean {
  if (archetype === prevArch && sameRun >= 1) return true;
  const lastBlockArch = blocks.length > 0 ? blocks[blocks.length - 1].archetype : null;
  const last2BlockArch = blocks.length > 1 ? blocks[blocks.length - 2].archetype : null;
  return archetype === lastBlockArch && archetype === last2BlockArch;
}

/**
 * 街区アーキタイプ選択
 *
 * オーバーライド設定や近傍・連続性制約を考慮して街区のアーキタイプを決定する。
 * バイオームらしさを保ちつつ多様な街区バリエーションを配置するため。
 * @param candidates バイオーム推奨アーキタイプ候補
 * @param overrideArch 手動オーバーライド指定
 * @param c セル列インデックス
 * @param r セル行インデックス
 * @param prevArch 直前セルのアーキタイプ
 * @param sameRun 現在の連続数
 * @param prevRow 前行同列セルのアーキタイプ
 * @param blocks 生成済み街区配列
 * @returns 選択されたアーキタイプ
 */
function pickBlockArchetype(
  candidates: BlockArchetype[],
  overrideArch: BlockArchetype | undefined,
  c: number,
  r: number,
  prevArch: BlockArchetype | null,
  sameRun: number,
  prevRow: BlockArchetype | undefined,
  blocks: MapBlockInfo[],
): BlockArchetype {
  if (overrideArch) return overrideArch;
  const archetype = candidates[(c + r) % candidates.length];
  if (!hasArchetypeRepeat(archetype, prevArch, sameRun, blocks)) return archetype;

  const lastBlockArch = blocks.length > 0 ? blocks[blocks.length - 1].archetype : null;
  /**
   * 代替アーキタイプ適格判定
   *
   * 候補が直前・前行・直近ブロックのいずれとも重複しないかを判定する。
   * 単調な連続配置を回避する代替候補を簡潔に検索するため。
   * @param cand 候補アーキタイプ
   * @returns 重複しない場合は true
   */
  const isValidAlt = (cand: BlockArchetype) => cand !== prevArch && cand !== prevRow && cand !== lastBlockArch;
  return candidates.find(isValidAlt) ?? candidates.find((cand) => cand !== lastBlockArch) ?? candidates[0];
}

/**
 * セルから都市街区構築
 *
 * 1つの格子セル矩形に対してバイオーム・アーキタイプを決定し、街区タイルを充填する。
 * 街区メタデータの生成とタイル充填処理を1セル単位にまとめるため。
 * @param ctx コンパイルコンテキスト
 * @param rect 街区タイル矩形
 * @param rect.x 街区左上タイル X 座標
 * @param rect.y 街区左上タイル Y 座標
 * @param rect.w 街区幅（タイル数）
 * @param rect.h 街区高さ（タイル数）
 * @param c セル列インデックス
 * @param r セル行インデックス
 * @param blockOverrides 街区オーバーライド設定
 * @param specSeed マップ基準シード
 * @param resolvedMapId 解決済みマップ ID
 * @param prevArch 直前セルのアーキタイプ
 * @param sameRun 現在の連続数
 * @param prevRow 前行同列セルのアーキタイプ
 * @param blocks 生成済み街区配列
 * @returns 生成された街区メタ情報
 */
function buildCityBlockFromCell(
  ctx: CompileContext,
  rect: { x: number; y: number; w: number; h: number },
  c: number,
  r: number,
  blockOverrides: BlockOverrides,
  specSeed: number,
  resolvedMapId: MapId,
  prevArch: BlockArchetype | null,
  sameRun: number,
  prevRow: BlockArchetype | undefined,
  blocks: MapBlockInfo[],
): MapBlockInfo {
  const { width, height, tiles, heights, sidewalkStyles, biomes, elevatedTiles, elevatedHeights } = ctx;
  const centerI = Math.floor(rect.y + rect.h / 2) * width + Math.floor(rect.x + rect.w / 2);
  const biome = BIOME_LIST_ORDER[biomes[centerI]] ?? 'shibuya_neon';
  const blockId = `blk_${resolvedMapId}_${c}_${r}`;
  const override = blockOverrides.blocks[blockId];
  const candidates = BIOME_PREFERRED_ARCHETYPES[override?.biome ?? biome];
  const archetype = pickBlockArchetype(candidates, override?.archetype, c, r, prevArch, sameRun, prevRow, blocks);
  const blockInfo: MapBlockInfo = {
    id: blockId,
    biome: override?.biome ?? biome,
    archetype,
    seed: override?.seed ?? specSeed + c * 31 + r * 97,
    heightBias: override?.heightBias ?? 0,
    tileRect: rect,
  };
  fillBlockWithArchetype(blockInfo, width, height, tiles, heights, sidewalkStyles, elevatedTiles, elevatedHeights);
  return blockInfo;
}

/**
 * 街区抽出・アーキタイプ充填
 * @param ctx コンパイルコンテキスト
 * @param anchors トポロジーアンカー配列
 * @param blockOverrides 街区オーバーライド設定
 * @param specSeed マップ基準シード
 * @param resolvedMapId 解決済みマップID
 * @returns 生成された街区情報配列
 * @description アンカー格子から街区矩形を抽出し、同一アーキタイプ3連続を避けつつ各街区を充填する。
 */
function compileCityBlocks(
  ctx: CompileContext,
  anchors: TopologyAnchor[],
  blockOverrides: BlockOverrides,
  specSeed: number,
  resolvedMapId: MapId,
): MapBlockInfo[] {
  const { width, tiles, sidewalkStyles } = ctx;
  /**
   * 道路・歩道タイル判定
   *
   * 指定タイルが道路または装飾歩道であるかを判定する。
   * 街区矩形縮小時の境界判定コールバックとして使用するため。
   * @param tx タイル X 座標
   * @param ty タイル Y 座標
   * @returns 道路または歩道の場合は true
   */
  const isRoadOrSw = (tx: number, ty: number) => {
    const i = ty * width + tx;
    return tiles[i] === TileType.ROAD || sidewalkStyles[i] > 0;
  };

  const uniqueXs = Array.from(new Set(anchors.map((a) => a.gridPos.x))).sort((a, b) => a - b);
  const uniqueYs = Array.from(new Set(anchors.map((a) => a.gridPos.y))).sort((a, b) => a - b);
  const blocks: MapBlockInfo[] = [];
  const prevRowArch: BlockArchetype[] = [];

  for (let r = 0; r < uniqueYs.length - 1; r++) {
    let prevArch: BlockArchetype | null = null;
    let sameRun = 0;

    for (let c = 0; c < uniqueXs.length - 1; c++) {
      const rect = shrinkBlockRect(
        uniqueXs[c] + 1,
        uniqueXs[c + 1] - 1,
        uniqueYs[r] + 1,
        uniqueYs[r + 1] - 1,
        isRoadOrSw,
      );
      if (!rect) continue;

      const blockInfo = buildCityBlockFromCell(
        ctx,
        rect,
        c,
        r,
        blockOverrides,
        specSeed,
        resolvedMapId,
        prevArch,
        sameRun,
        prevRowArch[c],
        blocks,
      );
      blocks.push(blockInfo);
      sameRun = blockInfo.archetype === prevArch ? sameRun + 1 : 1;
      prevArch = blockInfo.archetype;
      prevRowArch[c] = blockInfo.archetype;
    }
  }
  return blocks;
}

/**
 * 単一高架ネットワーク適用
 *
 * 1つの高架ネットワーク（首都高または鉄道路線）のウェイポイント間を線分で結び高架タイルへ描画する。
 * 環状鉄道の場合は列車走行用のワールド座標ウェイポイントも同時に収集するため。
 * @param ctx コンパイルコンテキスト
 * @param net 高架ネットワーク定義
 * @param trainLoopWaypoints 環状列車ウェイポイント収集先配列
 */
function applySingleElevatedNetwork(
  ctx: CompileContext,
  net: TopologyData['elevatedNetworks'][number],
  trainLoopWaypoints: Point2D[],
): void {
  const { width, height, tileSize, tiles, elevatedTiles, elevatedHeights } = ctx;
  const elevType = net.type === 'expressway_2l' ? 1 : 2;
  const isLoopRail = net.type === 'railway_loop' && net.isOuterBoundary;
  const pts = net.waypoints;

  for (let k = 0; k < pts.length; k++) {
    const [x0, y0] = pts[k];
    if (isLoopRail) {
      trainLoopWaypoints.push({ x: (x0 + 0.5) * tileSize, y: (y0 + 0.5) * tileSize });
    }
    const nextIdx = k + 1;
    if (nextIdx >= pts.length && !isLoopRail) continue;
    const [x1, y1] = pts[nextIdx % pts.length];
    drawElevatedLine(
      width,
      height,
      x0,
      y0,
      x1,
      y1,
      elevType,
      2 + net.elevationOffset,
      elevatedTiles,
      elevatedHeights,
      Boolean(isLoopRail),
      tiles,
    );
  }
}

/**
 * 立体インフラ（高架鉄道・首都高）適用
 * @param ctx コンパイルコンテキスト
 * @param networks 高架ネットワーク配列
 * @returns 環状列車ウェイポイント配列
 * @description 高架路線および首都高を立体タイルへ描画し、環状鉄道のウェイポイントを収集する。
 */
function applyElevatedNetworks(ctx: CompileContext, networks: TopologyData['elevatedNetworks']): Point2D[] {
  const trainLoopWaypoints: Point2D[] = [];
  for (const net of networks) {
    applySingleElevatedNetwork(ctx, net, trainLoopWaypoints);
  }
  return trainLoopWaypoints;
}

/**
 * 単一手動パッチ適用
 *
 * 1件の Layer 3 手動パッチをマップ配列の指定座標へ適用する。
 * 自動生成結果を個別タイル単位で微調整できるようにするため。
 * @param ctx コンパイルコンテキスト
 * @param p 手動パッチ定義
 */
function applySingleManualPatch(ctx: CompileContext, p: ManualPatches['patches'][number]): void {
  const { width, height, tiles, heights, baseElevations, elevatedTiles, medianTiles } = ctx;
  if (p.x < 0 || p.y < 0 || p.x >= width || p.y >= height) return;
  const i = p.y * width + p.x;
  if (p.tile !== undefined) tiles[i] = p.tile;
  if (p.height !== undefined) heights[i] = p.height;
  if (p.baseElevation !== undefined) baseElevations[i] = p.baseElevation;
  if (p.elevatedTile !== undefined) elevatedTiles[i] = p.elevatedTile;
  if (p.medianTile !== undefined) medianTiles[i] = p.medianTile;
}

/**
 * Layer 3 手動パッチ適用
 * @param ctx コンパイルコンテキスト
 * @param manualPatches 手動パッチデータ
 * @description 範囲内の手動パッチ座標へタイル・標高・高架・分離帯を直接上書きする。
 */
function applyManualPatches(ctx: CompileContext, manualPatches: ManualPatches): void {
  for (const p of manualPatches.patches) {
    applySingleManualPatch(ctx, p);
  }
}

/**
 * 補助ピックアップ種別決定
 *
 * 連番カウンタの剰余からアーマー・ヘルス・パワーアップのいずれかを決定する。
 * 武器以外の補助アイテムが偏りなく出現するようにするため。
 * @param counter ピックアップ配置カウンタ
 * @returns ピックアップ種別
 */
function resolveSupportPickupKind(counter: number): 'armor' | 'health' | 'powerup' {
  const mod = counter % 6;
  if (mod === 1) return 'armor';
  if (mod === 3) return 'health';
  return 'powerup';
}

/**
 * ピックアップスポーン定義生成
 *
 * タイル座標と連番カウンタから武器または補助アイテムのスポーン定義オブジェクトを生成する。
 * ピックアップの種別ローテーションとワールド座標変換を一元化するため。
 * @param counter ピックアップ連番カウンタ
 * @param tx タイル X 座標
 * @param ty タイル Y 座標
 * @param tileSize 1タイルのワールドサイズ（メートル）
 * @returns ピックアップスポーン定義
 */
function createPickupSpawnEntry(counter: number, tx: number, ty: number, tileSize: number): PickupSpawn {
  const x = (tx + 0.5) * tileSize;
  const y = (ty + 0.5) * tileSize;
  if (counter % 2 === 0) {
    return {
      id: `pk_${counter}`,
      x,
      y,
      kind: 'weapon',
      weaponId: WEAPON_SPAWN_CYCLE[(counter / 2) % WEAPON_SPAWN_CYCLE.length],
    };
  }
  const kind = resolveSupportPickupKind(counter);
  return {
    id: `pk_${counter}`,
    x,
    y,
    kind,
    powerupType: kind === 'powerup' ? 'invuln' : undefined,
  };
}

/**
 * ピックアップ配置試行
 *
 * 指定タイルが未使用の歩道または公園であればピックアップを登録する。
 * 建物内や重複タイルへの誤配置を防ぎつつ街区周辺へ安全に配置するため。
 * @param ctx コンパイルコンテキスト
 * @param tx タイル X 座標
 * @param ty タイル Y 座標
 * @param usedPickupTiles 配置済みタイルインデックス集合
 * @param pickupSpawns ピックアップスポーン追加先配列
 * @returns 配置に成功した場合は true
 */
function tryRegisterPickup(
  ctx: CompileContext,
  tx: number,
  ty: number,
  usedPickupTiles: Set<number>,
  pickupSpawns: PickupSpawn[],
): boolean {
  const { width, height, tileSize, tiles } = ctx;
  if (tx < 1 || ty < 1 || tx >= width - 1 || ty >= height - 1) return false;
  const tileIdx = ty * width + tx;
  if (usedPickupTiles.has(tileIdx)) return false;
  const pt = tiles[tileIdx];
  if (pt !== TileType.SIDEWALK && pt !== TileType.PARK) return false;

  usedPickupTiles.add(tileIdx);
  pickupSpawns.push(createPickupSpawnEntry(pickupSpawns.length, tx, ty, tileSize));
  return true;
}

/**
 * 街区ブロック周囲のピックアップスポーン登録
 *
 * ブロック四隅および各辺中点の歩道・公園タイルへ最大4箇所までアイテム出現ポイントを登録する。
 * placeFacilitiesAndSpawns の認知的複雑度を抑えるために切り出している。
 * @param ctx コンパイルコンテキスト
 * @param b 対象街区情報
 * @param sx ブロック左外周タイルX
 * @param sy ブロック上外周タイルY
 * @param usedPickupTiles 使用済みタイル集合
 * @param pickupSpawns ピックアップスポーン追加先配列
 */
function registerBlockPickups(
  ctx: CompileContext,
  b: MapBlockInfo,
  sx: number,
  sy: number,
  usedPickupTiles: Set<number>,
  pickupSpawns: PickupSpawn[],
): void {
  const { width, height } = ctx;
  const rx = Math.min(width - 2, b.tileRect.x + b.tileRect.w);
  const by = Math.min(height - 2, b.tileRect.y + b.tileRect.h);
  const midX = Math.min(width - 2, b.tileRect.x + Math.floor(b.tileRect.w * 0.5));
  const midY = Math.min(height - 2, b.tileRect.y + Math.floor(b.tileRect.h * 0.5));
  const candidates: Array<[number, number]> = [
    [rx, by],
    [rx, sy],
    [sx, by],
    [midX, sy],
    [midX, by],
    [sx, midY],
    [rx, midY],
  ];
  let registered = 0;
  for (const [cx, cy] of candidates) {
    if (tryRegisterPickup(ctx, cx, cy, usedPickupTiles, pickupSpawns)) {
      registered += 1;
      if (registered >= 4) break;
    }
  }
}

/**
 * 施設・スポーン・車両・ピックアップ配置
 * @param ctx コンパイルコンテキスト
 * @param blocks 街区情報配列
 * @param rng 乱数生成器
 * @returns 施設座標と各種スポーン配置配列
 * @description 塗装ショップ・クラッシャー・プレイヤースポーン・車両スポーン・ピックアップを配置する。
 */
function placeFacilitiesAndSpawns(
  ctx: CompileContext,
  blocks: MapBlockInfo[],
  rng: () => number,
): {
  paintShops: Point2D[];
  crushers: Point2D[];
  spawnPoints: Point2D[];
  vehicleSpawns: Array<{ x: number; y: number; angle: number }>;
  pickupSpawns: PickupSpawn[];
} {
  const { width, height, tileSize, tiles, heights } = ctx;
  /**
   * タイル配列インデックス算出
   *
   * 2D タイル座標から 1D 配列インデックスを計算する。
   * 施設やスポーン地点のタイル参照を簡潔にするため。
   * @param tx タイル X 座標
   * @param ty タイル Y 座標
   * @returns 1D 配列インデックス
   */
  const idx = (tx: number, ty: number) => ty * width + tx;

  /**
   * 2x2 施設タイル配置
   *
   * 指定座標付近に 2x2 タイルの特殊施設（塗装ショップ・クラッシャー）を配置し中心座標を返す。
   * 道路タイルを上書きせずに施設領域を確実に確保するため。
   * @param tx 配置基準タイル X 座標
   * @param ty 配置基準タイル Y 座標
   * @param tileType 設定する施設タイル種別
   * @returns 施設中心のワールド座標
   */
  const placeFacility2x2 = (tx: number, ty: number, tileType: TileType): Point2D => {
    const cx = Math.max(2, Math.min(width - 4, tx));
    const cy = Math.max(2, Math.min(height - 4, ty));
    for (let dy = 0; dy < 2; dy++) {
      for (let dx = 0; dx < 2; dx++) {
        const i = idx(cx + dx, cy + dy);
        if (tiles[i] !== TileType.ROAD) {
          tiles[i] = tileType;
          heights[i] = 0;
        }
      }
    }
    return { x: (cx + 1) * tileSize, y: (cy + 1) * tileSize };
  };

  const paintShops = [placeFacility2x2(Math.min(width - 6, 18), Math.min(height - 6, 18), TileType.PAINT_SHOP)];
  const crushers = [placeFacility2x2(Math.min(width - 6, 38), Math.min(height - 6, 18), TileType.CRUSHER)];

  const spawnPoints: Point2D[] = [];
  const pickupSpawns: PickupSpawn[] = [];
  const usedPickupTiles = new Set<number>();

  for (const b of blocks) {
    const sx = Math.max(1, b.tileRect.x - 1);
    const sy = Math.max(1, b.tileRect.y - 1);
    const st = tiles[idx(sx, sy)];
    if (st === TileType.SIDEWALK || st === TileType.PARK) {
      spawnPoints.push({ x: (sx + 0.5) * tileSize, y: (sy + 0.5) * tileSize });
      usedPickupTiles.add(idx(sx, sy));
    }
    registerBlockPickups(ctx, b, sx, sy, usedPickupTiles, pickupSpawns);
  }

  const vehicleSpawns = collectVehicleSpawns(ctx, rng);
  ensureMinimumSpawns(ctx, spawnPoints);
  return { paintShops, crushers, spawnPoints, vehicleSpawns, pickupSpawns };
}

/**
 * 車両スポーン地点収集
 *
 * 一定間隔のグリッド上で中央分離帯のない道路タイルを走査し車両スポーン座標を収集する。
 * 道路ネットワーク全体にバランスよく NPC・初期車両を配置するため。
 * @param ctx コンパイルコンテキスト
 * @param rng 乱数生成器
 * @returns 向き付きの車両スポーン座標配列
 */
function collectVehicleSpawns(ctx: CompileContext, rng: () => number): Array<{ x: number; y: number; angle: number }> {
  const { width, height, tileSize, tiles, medianTiles } = ctx;
  const vehicleSpawns: Array<{ x: number; y: number; angle: number }> = [];
  for (let ty = 4; ty < height - 4; ty += 7) {
    for (let tx = 4; tx < width - 4; tx += 7) {
      const i = ty * width + tx;
      if (tiles[i] !== TileType.ROAD || medianTiles[i] !== 0) continue;
      vehicleSpawns.push({
        x: (tx + 0.5) * tileSize,
        y: (ty + 0.5) * tileSize,
        angle: rng() < 0.5 ? 0 : Math.PI / 2,
      });
    }
  }
  return vehicleSpawns;
}

/**
 * 最低スポーン地点数保証
 *
 * プレイヤースポーン候補が6箇所未満の場合、マップ全体を走査して通行可能タイルを追加する。
 * 小規模マップや特殊構成でもマルチプレイ人数分のスポーン地点を確実に確保するため。
 * @param ctx コンパイルコンテキスト
 * @param spawnPoints プレイヤースポーン座標配列
 */
function ensureMinimumSpawns(ctx: CompileContext, spawnPoints: Point2D[]): void {
  if (spawnPoints.length >= 6) return;
  const { width, height, tileSize, tiles } = ctx;
  for (let ty = 2; ty < height - 2 && spawnPoints.length < 6; ty += 4) {
    for (let tx = 2; tx < width - 2 && spawnPoints.length < 6; tx += 4) {
      const t = tiles[ty * width + tx];
      if (t === TileType.SIDEWALK || t === TileType.PARK || t === TileType.ROAD) {
        spawnPoints.push({ x: (tx + 0.5) * tileSize, y: (ty + 0.5) * tileSize });
      }
    }
  }
}

/**
 * トンネルブロッカーパッチ設定
 *
 * 指定座標を中心とした 3x3 タイル範囲にトンネルブロッカーフラグを設定する。
 * 環状鉄道コーナーでのトンネル演出・進入制限領域をマーキングするため。
 * @param ctx コンパイルコンテキスト
 * @param cx 中心タイル X 座標
 * @param cy 中心タイル Y 座標
 */
function markTunnelBlockerPatch(ctx: CompileContext, cx: number, cy: number): void {
  const { width, height, tunnelBlockers } = ctx;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx >= 0 && ny >= 0 && nx < width && ny < height) {
        tunnelBlockers[ny * width + nx] = 1;
      }
    }
  }
}

/**
 * 駅の配置に使う線路を集める（環状線・高架の鉄道路線・v3 の rail エッジ）
 * 環状線は列車が走る経由点そのものを使い、停車区画が列車の経路上に乗るようにする。
 * @param topology トポロジー
 * @param tileSize タイルの大きさ [m]
 * @param trainLoopWaypoints 環状列車の経由点
 * @returns 線路
 */
function collectRailPaths(topology: TopologyData, tileSize: number, trainLoopWaypoints: Point2D[]): RailPath[] {
  const paths: RailPath[] = [];
  if (trainLoopWaypoints.length >= 4) paths.push({ points: trainLoopWaypoints, closed: true });
  for (const net of topology.elevatedNetworks) {
    const isLine = net.type === 'railway_line' || (net.type === 'railway_loop' && !net.isOuterBoundary);
    if (!isLine) continue;
    paths.push({
      points: net.waypoints.map(([x, y]) => ({ x: (x + 0.5) * tileSize, y: (y + 0.5) * tileSize })),
      closed: net.type === 'railway_loop',
    });
  }
  for (const p of topology.railPaths ?? []) paths.push(p);
  return paths;
}

/**
 * 駅・トンネルブロッカー構築
 * @param ctx コンパイルコンテキスト
 * @param topology トポロジー（線路と駅の場所）
 * @param trainLoopWaypoints 環状列車ウェイポイント配列
 * @returns 駅ゾーン配列
 * @description 駅はマップの線路と駅ビルの区画から作る（どのマップでも作れる）。環状線があればコーナーにトンネルブロッカーを置く。
 */
function buildTrainStations(
  ctx: CompileContext,
  topology: TopologyData,
  trainLoopWaypoints: Point2D[],
): TrainStationZones[] {
  if (trainLoopWaypoints.length >= 4) markLoopTunnelBlockers(ctx);
  return placeTrainStations(collectRailPaths(topology, ctx.tileSize, trainLoopWaypoints), topology.stationSites ?? []);
}

/**
 * 環状線のコーナー（マップの四隅）にトンネルブロッカーを置く
 * @param ctx コンパイルコンテキスト
 */
function markLoopTunnelBlockers(ctx: CompileContext): void {
  const { width, height } = ctx;
  const railMargin = 3;
  const corners: Array<[number, number]> = [
    [railMargin, railMargin],
    [width - 1 - railMargin, railMargin],
    [width - 1 - railMargin, height - 1 - railMargin],
    [railMargin, height - 1 - railMargin],
  ];

  for (const [cx, cy] of corners) {
    markTunnelBlockerPatch(ctx, cx, cy);
  }
}

/**
 * 都市マップコンパイル
 *
 * Layer 1 (Topology) + Layer 2 (BlockOverrides) + Layer 3 (ManualPatches) を
 * コンパイルして実行用の CityMapData を生成する。
 * トポロジー定義からゲームエンジンが直接参照できる高速なタイル配列・ゾーン・スポーン情報を構築するため。
 * @param topology Layer 1 都市トポロジーデータ
 * @param blockOverrides Layer 2 街区オーバーライド設定
 * @param manualPatches Layer 3 手動パッチデータ
 * @param mapId マップ識別子
 * @param specOverride マップファイル側の乱数の種（v3 マップ。省略時は組み込みのマップ一覧から引く）
 * @returns コンパイル済みの都市マップデータ
 */
export function compileCityMap(
  topology: TopologyData,
  blockOverrides: BlockOverrides = { blocks: {} },
  manualPatches: ManualPatches = { patches: [] },
  mapId?: MapId,
  specOverride?: Pick<MapSpec, 'seed'>,
): CityMapData {
  const builtin = MAPS.find((m) => m.id === mapId) ?? MAPS[0];
  const spec = specOverride ? { ...builtin, ...specOverride } : builtin;
  const resolvedMapId = mapId ?? spec.id;
  const width = topology.gridSize.width;
  const height = topology.gridSize.height;
  const chunkSize = topology.chunkSize || 16;
  const tileSize = topology.tileMeters || 4;
  const rng = createRng(spec.seed);

  const totalTiles = width * height;
  const ctx: CompileContext = {
    width,
    height,
    tileSize,
    tiles: new Uint8Array(totalTiles),
    heights: new Uint8Array(totalTiles),
    baseElevations: new Uint8Array(totalTiles),
    slopeTiles: new Uint8Array(totalTiles),
    elevatedTiles: new Uint8Array(totalTiles),
    elevatedHeights: new Uint8Array(totalTiles),
    medianTiles: new Uint8Array(totalTiles),
    sidewalkStyles: new Uint8Array(totalTiles),
    biomes: new Uint8Array(totalTiles),
    crosswalks: new Uint8Array(totalTiles),
    roadMask: new Uint8Array(totalTiles),
    roadArrows: new Uint8Array(totalTiles),
    stopLines: new Uint8Array(totalTiles),
    tunnelBlockers: new Uint8Array(totalTiles),
  };

  assignBaseElevationsAndBiomes(ctx, topology.anchors);
  applyTopologyZones(ctx, topology.zones);

  const anchorById = new Map<string, TopologyAnchor>();
  for (const a of topology.anchors) anchorById.set(a.id, a);

  const { resolvedRoads, nodeBox } = resolveRoadsAndNodeBoxes(topology, anchorById);
  rasterizeAllRoads(ctx, resolvedRoads, anchorById, nodeBox);
  const trafficLightZones = buildIntersectionsAndTrafficLights(ctx, topology.anchors, nodeBox);
  computeRoadMasksAndSlopes(ctx);

  const blocks = compileCityBlocks(ctx, topology.anchors, blockOverrides, spec.seed, resolvedMapId);
  const trainLoopWaypoints = applyElevatedNetworks(ctx, topology.elevatedNetworks);
  applyManualPatches(ctx, manualPatches);

  const { paintShops, crushers, spawnPoints, vehicleSpawns, pickupSpawns } = placeFacilitiesAndSpawns(ctx, blocks, rng);

  const worldW = width * tileSize;
  const worldH = height * tileSize;
  const halfW = worldW / 2;
  const halfH = worldH / 2;

  const mapZones: MapZone[] = [
    {
      id: 'zone_nw',
      name: '商業・繁華街北西',
      rect: { x: 0, y: 0, w: halfW, h: halfH },
      car_density: 650,
      good_car_ratio: 350,
      bad_car_ratio: 400,
      police_car_ratio: 100,
      hansya_car_ratio: 100,
      carthief_ratio: 50,
      ped_density: 600,
      mugger_ratio: 50,
      side_by_side_walker_ratio: 20,
      hansya_char_ratio: 100,
      police_ped_ratio: 80,
      hansyaId: 'hansya_alpha',
    },
    {
      id: 'zone_ne',
      name: 'オフィス・高級街北東',
      rect: { x: halfW, y: 0, w: halfW, h: halfH },
      car_density: 700,
      good_car_ratio: 500,
      bad_car_ratio: 300,
      police_car_ratio: 120,
      hansya_car_ratio: 30,
      carthief_ratio: 50,
      ped_density: 500,
      mugger_ratio: 30,
      side_by_side_walker_ratio: 30,
      hansya_char_ratio: 50,
      police_ped_ratio: 120,
    },
    {
      id: 'zone_sw',
      name: '下町・工業南西',
      rect: { x: 0, y: halfH, w: halfW, h: halfH },
      car_density: 550,
      good_car_ratio: 150,
      bad_car_ratio: 550,
      police_car_ratio: 60,
      hansya_car_ratio: 160,
      carthief_ratio: 80,
      ped_density: 550,
      mugger_ratio: 100,
      side_by_side_walker_ratio: 20,
      hansya_char_ratio: 180,
      police_ped_ratio: 50,
      hansyaId: 'hansya_beta',
    },
    {
      id: 'zone_se',
      name: '歓楽・湾岸南東',
      rect: { x: halfW, y: halfH, w: halfW, h: halfH },
      car_density: 600,
      good_car_ratio: 300,
      bad_car_ratio: 400,
      police_car_ratio: 80,
      hansya_car_ratio: 140,
      carthief_ratio: 80,
      ped_density: 650,
      mugger_ratio: 80,
      side_by_side_walker_ratio: 40,
      hansya_char_ratio: 140,
      police_ped_ratio: 60,
      hansyaId: 'hansya_gamma',
    },
  ];

  const facilityZones: FacilityZone[] = [
    { id: 'fac_police_1', kind: 'police_station', x: worldW * 0.25, y: worldH * 0.25, radius: 40 },
    { id: 'fac_fire_1', kind: 'fire_station', x: worldW * 0.75, y: worldH * 0.25, radius: 40 },
    { id: 'fac_hospital_1', kind: 'hospital', x: worldW * 0.25, y: worldH * 0.75, radius: 40 },
    { id: 'fac_church_1', kind: 'church', x: worldW * 0.5, y: worldH * 0.5, radius: 24 },
  ];
  for (let bIdx = 0; bIdx < Math.min(4, trafficLightZones.length); bIdx++) {
    const tl = trafficLightZones[bIdx];
    facilityZones.push({
      id: `fac_bus_${bIdx}`,
      kind: 'bus_stop',
      x: tl.x + tileSize * 2,
      y: tl.y,
      radius: 24,
    });
  }

  const hansyaZones: HansyaZone[] = [
    {
      id: 'hansya_alpha',
      name: 'ザイバツ・コーポレーション',
      rect: { x: 0, y: 0, w: halfW, h: halfH },
      colorHex: 0x9333ea,
      hostileHansyaIds: ['hansya_beta'],
      weapons: { basic: 'pistol', angry: 'smg', hate: 'rocket' },
    },
    {
      id: 'hansya_beta',
      name: 'ヤクザ・シンジケート',
      rect: { x: 0, y: halfH, w: halfW, h: halfH },
      colorHex: 0x2563eb,
      hostileHansyaIds: ['hansya_alpha', 'hansya_gamma'],
      weapons: { basic: 'pistol', angry: 'shotgun', hate: 'flamethrower' },
    },
    {
      id: 'hansya_gamma',
      name: 'ルーニー・反社勢',
      rect: { x: halfW, y: halfH, w: halfW, h: halfH },
      colorHex: 0x16a34a,
      hostileHansyaIds: ['hansya_beta'],
      weapons: { basic: 'pistol', angry: 'dual_pistol', hate: 'molotov' },
    },
  ];

  const trainStations = buildTrainStations(ctx, topology, trainLoopWaypoints);

  const biomeSpawns = {} as Record<BiomeId, BiomeSpawnConfig>;
  for (const bId of BIOME_LIST) {
    biomeSpawns[bId] = {
      ...DEFAULT_BIOME_SPAWNS[bId],
      ...(topology.biomeSpawns?.[bId] ?? {}),
    };
  }

  const {
    tiles,
    heights,
    baseElevations,
    slopeTiles,
    elevatedTiles,
    elevatedHeights,
    medianTiles,
    sidewalkStyles,
    biomes,
    crosswalks,
    roadMask,
    roadArrows,
    stopLines,
    tunnelBlockers,
  } = ctx;

  return {
    id: resolvedMapId,
    width,
    height,
    chunkSize,
    tileSize,
    tiles,
    heights,
    baseElevations,
    slopeTiles,
    elevatedTiles,
    elevatedHeights,
    medianTiles,
    sidewalkStyles,
    biomes,
    crosswalks,
    roadMask,
    roadArrows,
    stopLines,
    tunnelBlockers,
    blocks,
    topology,
    blockOverrides,
    manualPatches,
    spawnPoints,
    vehicleSpawns,
    pickupSpawns,
    paintShops,
    crushers,
    trainLoopWaypoints,
    mapZones,
    biomeSpawns,
    facilityZones,
    trafficLightZones,
    hansyaZones,
    trainStations,
  };
}
