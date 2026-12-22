import {
  BIOME_INDEX,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
  type TopologyAnchor,
  type TopologyData,
  type TrafficLightZone,
} from '../MapTypes';
import { type CompileContext, isInsideGrid, pointInPolygon } from './CompilerTypes';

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
 * 基底高度・バイオーム初期割り当て
 * @param ctx コンパイルコンテキスト
 * @param anchors トポロジーアンカー配列
 * @remarks 4x4 粗グリッドの最近傍アンカー探索で全タイルの基底標高とバイオームを初期化する。
 */
export function assignBaseElevationsAndBiomes(ctx: CompileContext, anchors: TopologyAnchor[]): void {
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
 * 多角形バウンディングボックス算出
 *
 * ポリゴン頂点群を包含し、マップ境界内にクランプされた最小矩形をタイル座標（整数）で算出する。
 * 点の内外判定を行う走査範囲をポリゴン周辺のみに限定して高速化するため。
 * 頂点が小数でも走査座標が整数のタイル位置になるよう、切り捨てる。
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
    minX: Math.max(0, Math.floor(minX)),
    maxX: Math.min(width - 1, Math.floor(maxX)),
    minY: Math.max(0, Math.floor(minY)),
    maxY: Math.min(height - 1, Math.floor(maxY)),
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
 * @remarks 皇居濠などのポリゴン指定ゾーン内のタイルへ標高・バイオームを上書きする。
 */
export function applyTopologyZones(ctx: CompileContext, zones: TopologyData['zones']): void {
  for (const z of zones) {
    fillPolygonZone(ctx, z);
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
    if (!isInsideGrid(tx, ty, width, height)) return;
    const i = idx(tx, ty);
    if (tiles[i] !== TileType.ROAD) return;
    crosswalks[i] = 1;
    const hasArrow = (roadArrows[i] & arrowBit) !== 0;
    if (hasArrow || forceStop) {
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
 * @remarks 各アンカーの交差点コアを塗りつぶし、外周の横断歩道・停止線・信号機ゾーンを生成する。
 */
export function buildIntersectionsAndTrafficLights(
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
 * @remarks 道路タイルの4近傍連結マスク、未設定矢印の補完、標高差境界のスロープ方向を設定する。
 */
export function computeRoadMasksAndSlopes(ctx: CompileContext): void {
  const { width, height } = ctx;
  for (let ty = 1; ty < height - 1; ty++) {
    for (let tx = 1; tx < width - 1; tx++) {
      evaluateRoadTileMaskAndSlope(ctx, tx, ty);
    }
  }
}
