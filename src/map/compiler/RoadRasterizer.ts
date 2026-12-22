import {
  MEDIAN_STYLE_CODE,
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
} from '../MapTypes';
import { type CompileContext, isInsideGrid } from './CompilerTypes';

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
 * @remarks 道路でない対象タイルに歩道属性を設定し、アーケードの場合は高架屋根も付与する。
 */
function paintSidewalkTile(targets: RoadRasterTargets, tx: number, ty: number, swCode: number): void {
  const { width, height, tiles, heights, sidewalkStyles, elevatedTiles, elevatedHeights } = targets;
  if (!isInsideGrid(tx, ty, width, height)) return;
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
 * @remarks 道路タイルへ車線進行方向矢印または中央分離帯コードを設定する。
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
  if (!isInsideGrid(tx, ty, width, height)) return;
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
 * @param isForward 終点の座標が始点以上（水平なら東向き・垂直なら南向き）か
 * @param swLeftWidth 左歩道幅
 * @param swLeftCode 左歩道スタイルコード
 * @param swRightWidth 右歩道幅
 * @param swRightCode 右歩道スタイルコード
 * @returns 負側・正側の歩道幅とスタイルコード
 */
function resolveSidewalkOrder(
  isHorizontal: boolean,
  isForward: boolean,
  swLeftWidth: number,
  swLeftCode: number,
  swRightWidth: number,
  swRightCode: number,
): { negSwW: number; negSwCode: number; posSwW: number; posSwCode: number } {
  // 東向きの水平道路と北向きの垂直道路は、進行方向の左がグリッドの負側になる
  const useLeftAsNeg = isHorizontal === isForward;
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
  const isForward = endCoord >= startCoord;

  const { negSwW, negSwCode, posSwW, posSwCode } = resolveSidewalkOrder(
    isHorizontal,
    isForward,
    swLeftWidth,
    swLeftCode,
    swRightWidth,
    swRightCode,
  );
  const negArrow = isHorizontal ? ROAD_ARROW_RIGHT : ROAD_ARROW_UP;
  const posArrow = isHorizontal ? ROAD_ARROW_LEFT : ROAD_ARROW_DOWN;

  for (let c = minC; c <= maxC; c++) {
    // 分離帯コードが 0 なら車線描画側で分離帯を置かないため、ここではセットバックだけを判定する
    const allowMedian =
      Math.abs(c - startCoord) > coreStartHalf + setback && Math.abs(c - endCoord) > coreEndHalf + setback;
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
export function drawElevatedLine(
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
    if (!isInsideGrid(tx, ty, width, height)) continue;
    const i = ty * width + tx;
    elevatedTiles[i] = elevType;
    elevatedHeights[i] = elevHeight;
    if (alsoSetRailTile) {
      tiles[i] = TileType.RAIL;
    }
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
 * 道路の向き判定
 *
 * 両端アンカーの X 方向の離れが Y 方向以上なら水平道路とみなす（斜めで等しい場合も水平）。
 * 交差点ボックスの拡張とラスタライズ時のコア半幅選択で同じ向きを使うため。
 * @param a 始点アンカー
 * @param b 終点アンカー
 * @returns 水平道路なら true
 */
function isHorizontalRoad(a: TopologyAnchor, b: TopologyAnchor): boolean {
  return Math.abs(a.gridPos.x - b.gridPos.x) >= Math.abs(a.gridPos.y - b.gridPos.y);
}

/**
 * 道路プロファイル解決・交差点ボックス寸法算出
 * @param topology トポロジーデータ
 * @param anchorById アンカーIDマップ
 * @returns 解決済み道路配列と交差点バウンディングボックスマップ
 * @remarks 短区間中央分離帯のフォールバックを適用し、各交差点ノードの占有幅・高さを算出する。
 */
export function resolveRoadsAndNodeBoxes(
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
    const isH = isHorizontalRoad(a, b);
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
  const isH = isHorizontalRoad(a, b);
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
 * @remarks 直交またはL字折れルーティングで全道路エッジをタイル配列へラスタライズする。
 */
export function rasterizeAllRoads(
  ctx: CompileContext,
  resolvedRoads: TopologyData['roads'],
  anchorById: Map<string, TopologyAnchor>,
  nodeBox: Map<string, { wBox: number; hBox: number }>,
): void {
  for (const r of resolvedRoads) {
    rasterizeSingleTopologyRoad(ctx, r, anchorById, nodeBox);
  }
}
