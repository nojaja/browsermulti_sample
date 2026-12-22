import { placeTrainStations, type RailPath } from '../../domain/rail/trainStations';
import {
  type ManualPatches,
  type MapBlockInfo,
  type PickupSpawn,
  type Point2D,
  TileType,
  type TopologyData,
  type TrainStationZones,
} from '../MapTypes';
import { type CompileContext, isInsideGrid, WEAPON_SPAWN_CYCLE } from './CompilerTypes';
import { drawElevatedLine } from './RoadRasterizer';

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
 * @remarks 高架路線および首都高を立体タイルへ描画し、環状鉄道のウェイポイントを収集する。
 */
export function applyElevatedNetworks(ctx: CompileContext, networks: TopologyData['elevatedNetworks']): Point2D[] {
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
  if (!isInsideGrid(p.x, p.y, width, height)) return;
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
 * @remarks 範囲内の手動パッチ座標へタイル・標高・高架・分離帯を直接上書きする。
 */
export function applyManualPatches(ctx: CompileContext, manualPatches: ManualPatches): void {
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
  // 中点がマップ外周に掛かるときは rx / by も同じ外周内側へ寄るため、中点はクランプせず tryRegisterPickup の範囲判定に任せる
  const midX = b.tileRect.x + Math.floor(b.tileRect.w * 0.5);
  const midY = b.tileRect.y + Math.floor(b.tileRect.h * 0.5);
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
 * 等間隔の走査座標列生成
 *
 * start から end 未満まで step 刻みの座標を配列で返す。
 * 走査ループの終了条件を配列長に閉じ込め、条件式の誤りで走査が止まらなくなる事態を防ぐため。
 * @param start 最初の座標
 * @param end 走査範囲の上限（この値は含まない）
 * @param step 刻み幅（1 以上）
 * @returns 走査する座標の配列（範囲が空なら空配列）
 */
function strideRange(start: number, end: number, step: number): number[] {
  const count = Math.max(0, Math.ceil((end - start) / step));
  return Array.from({ length: count }, (_, k) => start + k * step);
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
  const columns = strideRange(4, width - 4, 7);
  for (const ty of strideRange(4, height - 4, 7)) {
    for (const tx of columns) {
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
  const { width, height, tileSize, tiles } = ctx;
  const columns = strideRange(2, width - 2, 4);
  for (const ty of strideRange(2, height - 2, 4)) {
    for (const tx of columns) {
      if (spawnPoints.length >= 6) return;
      const t = tiles[ty * width + tx];
      if (t === TileType.SIDEWALK || t === TileType.PARK || t === TileType.ROAD) {
        spawnPoints.push({ x: (tx + 0.5) * tileSize, y: (ty + 0.5) * tileSize });
      }
    }
  }
}

/**
 * 施設・スポーン・車両・ピックアップ配置
 * @param ctx コンパイルコンテキスト
 * @param blocks 街区情報配列
 * @param rng 乱数生成器
 * @returns 施設座標と各種スポーン配置配列
 * @remarks 塗装ショップ・クラッシャー・プレイヤースポーン・車両スポーン・ピックアップを配置する。
 */
export function placeFacilitiesAndSpawns(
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
   * 呼び出し元が右下を幅・高さの 6 タイル手前までに抑えるため、ここでは左上の 2 タイル内側だけを保証する。
   * @param tx 配置基準タイル X 座標（width - 6 以下）
   * @param ty 配置基準タイル Y 座標（height - 6 以下）
   * @param tileType 設定する施設タイル種別
   * @returns 施設中心のワールド座標
   */
  const placeFacility2x2 = (tx: number, ty: number, tileType: TileType): Point2D => {
    const cx = Math.max(2, tx);
    const cy = Math.max(2, ty);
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
      if (isInsideGrid(nx, ny, width, height)) {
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
 * 駅・トンネルブロッカー構築
 * @param ctx コンパイルコンテキスト
 * @param topology トポロジー（線路と駅の場所）
 * @param trainLoopWaypoints 環状列車ウェイポイント配列
 * @returns 駅ゾーン配列
 * @remarks 駅はマップの線路と駅ビルの区画から作る（どのマップでも作れる）。環状線があればコーナーにトンネルブロッカーを置く。
 */
export function buildTrainStations(
  ctx: CompileContext,
  topology: TopologyData,
  trainLoopWaypoints: Point2D[],
): TrainStationZones[] {
  if (trainLoopWaypoints.length >= 4) markLoopTunnelBlockers(ctx);
  return placeTrainStations(collectRailPaths(topology, ctx.tileSize, trainLoopWaypoints), topology.stationSites ?? []);
}
