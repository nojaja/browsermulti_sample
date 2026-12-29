/**
 * 地形標高・建物・水域をタイルと当たり判定の矩形へ反映する
 */
import { buildProceduralEnvironment, buildRoundedBarrelPolygon, getProjectTerrainSurface } from '../../domain/index';
import { type Bounds, pointsBounds } from '../../domain/math/bounds';
import { evenPositions } from '../../domain/math/cellGrid';
import { buildDenseCellIndex, cellRangeOf, denseCellAt } from '../../domain/math/denseCellIndex';
import { closestPointOnSegment } from '../../domain/math/scalar';
import { latticeTowerLegs } from '../../domain/placement/latticeTower';
import type { LatticeTowerDescriptor } from '../../domain/placement/proceduralStructures';
import { buildingSteps, stepOutline } from '../../domain/placement/structures/buildingSteps';
import {
  entranceFootprint,
  entrancePoint,
  planSubwayEntrances,
  SUBWAY_ENTRANCE_HEIGHT,
  SUBWAY_ENTRANCE_LENGTH,
  SUBWAY_ENTRANCE_WIDTH,
} from '../../domain/placement/subwayEntrances';
import type { DeckArea } from '../../domain/road/barrierOpenings';
import { collectGroundDecks } from '../../domain/road/network/RiverBridges';
import { getCachedRoadLayout } from '../../domain/road/roadLayout';
import type { MapProject } from '../../domain/schema/mapSchema';
import { getRiverNetwork } from '../../domain/water/riverNetwork';
import { pointInPolygon } from '../MapCompiler';
import { type BuildingCollisionBox, type CityMapData, ELEVATION_STEP_METERS, TileType } from '../MapTypes';

/** タイルへ反映する建物の平面形状 */
export interface BuildingFootprint {
  /** 建物種別 */
  kind: string;
  /** 建物中心 X */
  x: number;
  /** 建物中心 Y */
  y: number;
  /** 建物幅 */
  w: number;
  /** 建物奥行 */
  d: number;
  /** 平面形状種別 */
  footprintShape: string;
  /** 明示多角形 */
  footprintPolygon?: ReadonlyArray<readonly [number, number]>;
  /** 構成矩形配列 */
  collisionParts: ReadonlyArray<{ x: number; y: number; w: number; d: number }>;
}

/**
 * 25m 地形標高をタイルの基本標高（段数）へ同期する
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
export function syncTerrainElevations(cityMap: CityMapData, project: MapProject, ts: number): void {
  if (project.terrainCells.length === 0) return;
  const surface = getProjectTerrainSurface(project);
  for (const idx of cityMap.baseElevations.keys()) {
    const tx = idx % cityMap.width;
    const ty = Math.floor(idx / cityMap.width);
    const elev = surface.evaluate((tx + 0.5) * ts, (ty + 0.5) * ts).z;
    cityMap.baseElevations[idx] = Math.max(0, Math.min(255, Math.round(elev / ELEVATION_STEP_METERS)));
  }
}

/**
 * 多角形頂点列の重心座標を算出する
 * @param poly 多角形頂点列
 * @returns 重心座標
 */
export function computePolygonCentroid(poly: ReadonlyArray<readonly [number, number]>): { cx: number; cy: number } {
  let sx = 0;
  let sy = 0;
  for (const [px, py] of poly) {
    sx += px;
    sy += py;
  }
  return { cx: sx / poly.length, cy: sy / poly.length };
}

/**
 * 指定ワールド矩形と重なる全タイル座標に対してコールバックを実行する
 * @param cityMap コンパイル済みマップ
 * @param bounds ワールド境界矩形
 * @param bounds.minX 最小 X
 * @param bounds.maxX 最大 X
 * @param bounds.minY 最小 Y
 * @param bounds.maxY 最大 Y
 * @param ts 1 タイルのメートル数
 * @param onTile 各タイルに対する処理
 */
function forEachTileInBounds(
  cityMap: CityMapData,
  bounds: Bounds,
  ts: number,
  onTile: (tx: number, ty: number) => void,
): void {
  const tx0 = Math.max(0, Math.floor(bounds.minX / ts));
  const ty0 = Math.max(0, Math.floor(bounds.minY / ts));
  const tx1 = Math.min(cityMap.width - 1, Math.floor(bounds.maxX / ts));
  const ty1 = Math.min(cityMap.height - 1, Math.floor(bounds.maxY / ts));
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      onTile(tx, ty);
    }
  }
}

/**
 * 多角形が完全に内包する 4m タイルのみ BUILDING としてマークする
 * @param cityMap コンパイル済みマップ
 * @param poly 多角形頂点列
 * @param ts 1 タイルのメートル数
 */
export function markPolygonTiles(
  cityMap: CityMapData,
  poly: ReadonlyArray<readonly [number, number]>,
  ts: number,
): void {
  const bounds = pointsBounds(poly);
  forEachTileInBounds(cityMap, bounds, ts, (tx, ty) => {
    const x0 = tx * ts;
    const x1 = x0 + ts;
    const y0 = ty * ts;
    const y1 = y0 + ts;
    if (
      pointInPolygon(x0, y0, poly) &&
      pointInPolygon(x1, y0, poly) &&
      pointInPolygon(x1, y1, poly) &&
      pointInPolygon(x0, y1, poly)
    ) {
      markBuildingTile(cityMap, ty * cityMap.width + tx);
    }
  });
}

/**
 * 建物記述子から多角形フットプリント（台形・R面等）を解決する
 * @param b 建物記述子
 * @param b.x 建物中心 X
 * @param b.y 建物中心 Y
 * @param b.w 建物幅
 * @param b.d 建物奥行
 * @param b.footprintShape 平面形状種別
 * @param b.footprintPolygon 明示多角形
 * @returns 多角形頂点列（標準矩形等は undefined）
 */
function resolveBuildingCollisionPolygon(b: {
  x: number;
  y: number;
  w: number;
  d: number;
  footprintShape: string;
  footprintPolygon?: ReadonlyArray<readonly [number, number]>;
}): ReadonlyArray<readonly [number, number]> | undefined {
  if (b.footprintPolygon && b.footprintPolygon.length >= 3) return b.footprintPolygon;
  if (b.footprintShape === 'rounded_barrel') return buildRoundedBarrelPolygon(b.x, b.y, b.w, b.d);
  return undefined;
}

/**
 * 1 棟分の建物から連続当たり判定ボックス配列を生成する（上階が後退する建物は段ごと。building_variety §4）
 * @param b 建物記述子
 * @param b.x 建物中心 X
 * @param b.y 建物中心 Y
 * @param b.w 建物幅
 * @param b.d 建物奥行
 * @param b.baseZ 建物基準底面高さ
 * @param b.roofHeight 屋根高さ
 * @param b.layers 建物階層配列
 * @param b.footprintShape 平面形状種別
 * @param b.collisionParts 構成矩形配列
 * @param b.footprintPolygon 台形・多角形クリップ時の平面多角形
 * @returns 当たり判定ボックス配列
 */
export function buildBuildingCollisionBoxes(b: {
  x: number;
  y: number;
  w: number;
  d: number;
  baseZ: number;
  roofHeight: number;
  layers: ReadonlyArray<{ zBottom: number; height: number; setbackMeters?: number }>;
  footprintShape: string;
  collisionParts: ReadonlyArray<{ x: number; y: number; w: number; d: number }>;
  footprintPolygon?: ReadonlyArray<readonly [number, number]>;
}): BuildingCollisionBox[] {
  const steps = buildingSteps(b.layers);
  return steps.flatMap(({ setback, zTop }, i): BuildingCollisionBox[] => {
    const topZ = Math.max(b.baseZ, zTop) + (i === steps.length - 1 ? b.roofHeight : 0);
    const { polygon, parts } = stepOutline(b, setback);
    if (polygon) return [{ ...pointsBounds(polygon), topZ, polygon }];
    return parts.map((p) => ({
      minX: p.x - p.w * 0.5,
      maxX: p.x + p.w * 0.5,
      minY: p.y - p.d * 0.5,
      maxY: p.y + p.d * 0.5,
      topZ,
    }));
  });
}

/**
 * 指定ワールド座標が含まれるタイルを BUILDING としてマークする
 * @param cityMap コンパイル済みマップ
 * @param wx ワールド X 座標
 * @param wy ワールド Y 座標
 * @param ts 1 タイルのメートル数
 * @param allowRail 駅ビル壁など RAIL タイル上の建物ボックス有効化を許可するか
 */
export function markBuildingTileAtWorld(
  cityMap: CityMapData,
  wx: number,
  wy: number,
  ts: number,
  allowRail = false,
): void {
  const tx = Math.max(0, Math.min(cityMap.width - 1, Math.floor(wx / ts)));
  const ty = Math.max(0, Math.min(cityMap.height - 1, Math.floor(wy / ts)));
  const idx = ty * cityMap.width + tx;
  if (allowRail && cityMap.tiles[idx] === TileType.RAIL) {
    cityMap.tiles[idx] = TileType.BUILDING;
    return;
  }
  markBuildingTile(cityMap, idx);
}

/** 橋の床版の縁から、水タイルにしない余白（タイルの対角線の半分に対する倍率） */
const HALF_DIAGONAL = Math.SQRT1_2;
/** 橋の床版を探す格子の一辺 [m] */
const DECK_CELL_METERS = 16;

/**
 * 橋の床版に掛かるタイルかを調べる関数を作る（全タイルから呼ぶため、床版の線分を格子に分けて近くだけを調べる）
 * @param decks 床版
 * @param margin 床版の縁から、掛かるとみなす距離 [m]
 * @returns タイルの中心が床版に掛かるなら true を返す関数
 */
function deckTester(decks: readonly DeckArea[], margin: number): (x: number, y: number) => boolean {
  const segments = decks.flatMap(({ pts, halfWidth }) =>
    pts.slice(1).map((b, i) => ({ a: pts[i], b, limit: halfWidth + margin })),
  );
  const index = buildDenseCellIndex(
    segments.map(({ a, b, limit }) => {
      const { minX, maxX, minY, maxY } = pointsBounds([a, b]);
      const reach = { minX: minX - limit, maxX: maxX + limit, minY: minY - limit, maxY: maxY + limit };
      return cellRangeOf(reach, DECK_CELL_METERS);
    }),
  );
  return (x, y) => {
    const cell = denseCellAt(index, Math.floor(x / DECK_CELL_METERS), Math.floor(y / DECK_CELL_METERS));
    for (let k = index.cellStart[cell]; k < index.cellEnd[cell]; k++) {
      const { a, b, limit } = segments[index.cellItems[k]];
      if (closestPointOnSegment(x, y, a[0], a[1], b[0], b[1]).dist < limit) return true;
    }
    return false;
  };
}

/**
 * 川の帯に四隅とも入るタイルを水域にする（橋の床版に掛かるタイルは変えない。river_and_bridge §7）
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
function markRiverTiles(cityMap: CityMapData, project: MapProject, ts: number): void {
  const river = getRiverNetwork(project.nodes, project.edges);
  if (!river) return;
  const decks = [...collectGroundDecks(project.edges, getCachedRoadLayout(project.nodes, project.edges)).values()];
  const isOnDeck = deckTester(decks, ts * HALF_DIAGONAL);
  // 全タイルを調べるので、タイルごとに配列を作らない
  for (let idx = 0; idx < cityMap.tiles.length; idx++) {
    const x = (idx % cityMap.width) * ts;
    const y = Math.floor(idx / cityMap.width) * ts;
    const isInRiver =
      river.contains(x, y) && river.contains(x, y + ts) && river.contains(x + ts, y) && river.contains(x + ts, y + ts);
    if (isInRiver && !isOnDeck(x + ts / 2, y + ts / 2)) setWaterTile(cityMap, idx);
  }
}

/**
 * タイルを水域にし、道路の情報を消す
 * @param cityMap コンパイル済みマップ
 * @param idx タイル番号
 */
function setWaterTile(cityMap: CityMapData, idx: number): void {
  clearRoadTile(cityMap, idx);
  cityMap.tiles[idx] = TileType.WATER;
}

/**
 * タイルに付いた車線矢印・停止線・横断歩道・道路マスクを消す
 * @param cityMap コンパイル済みマップ
 * @param idx タイル番号
 */
function clearRoadTile(cityMap: CityMapData, idx: number): void {
  cityMap.roadArrows[idx] = 0;
  cityMap.stopLines[idx] = 0;
  cityMap.crosswalks[idx] = 0;
  cityMap.roadMask[idx] = 0;
}

/**
 * 旧コンパイラの建物タイルを消し、placeChunkBlocks の配置ブロックと 100% 一致する建物タイルを置く
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
export function applyBlockCollisions(cityMap: CityMapData, project: MapProject, ts: number): void {
  for (const [i, tile] of cityMap.tiles.entries()) {
    if (tile === TileType.BUILDING) cityMap.tiles[i] = TileType.PARK;
  }
  const {
    buildings,
    waterPads,
    latticeTowers = [],
  } = buildProceduralEnvironment(project, {
    includeVisualDetails: false,
  });
  for (const w of waterPads) {
    markRectTiles(cityMap, w.x, w.y, w.w, w.d, ts, TileType.WATER);
  }
  markRiverTiles(cityMap, project, ts);
  cityMap.buildingBoxes = buildings.flatMap((b) => buildBuildingCollisionBoxes(b));
  for (const b of buildings) markBuildingFootprint(cityMap, b, ts);
  for (const tower of latticeTowers) applyLatticeLegs(cityMap, tower, ts);
  applySubwayEntrances(cityMap, project, ts);
}

/**
 * 地下鉄の出入口を当たり判定に加える（roppongi_plateau_map §6.4）
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
function applySubwayEntrances(cityMap: CityMapData, project: MapProject, ts: number): void {
  if (!project.objects?.some((o) => o.kind === 'subway_entrance')) return;
  const surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined;
  for (const e of planSubwayEntrances(project, (x, y) => surface?.meshHeightAt(x, y) ?? 0)) {
    const polygon = entranceFootprint(e);
    (cityMap.buildingBoxes ??= []).push({ ...pointsBounds(polygon), topZ: e.z + SUBWAY_ENTRANCE_HEIGHT, polygon });
    // 幅がタイルより狭い所も当たるよう、内側を 1m おきにたどって建物のタイルにする
    for (const along of evenPositions(-SUBWAY_ENTRANCE_LENGTH / 2, SUBWAY_ENTRANCE_LENGTH / 2, 0.8)) {
      for (const across of [-SUBWAY_ENTRANCE_WIDTH / 2, 0, SUBWAY_ENTRANCE_WIDTH / 2]) {
        markBuildingTileAtWorld(cityMap, ...entrancePoint(e, along, across), ts);
      }
    }
  }
}

/**
 * 鉄塔の脚だけを当たり判定に加える（脚の間は通れる。roppongi_plateau_map §6.2）
 * @param cityMap コンパイル済みマップ
 * @param tower 鉄塔
 * @param ts 1 タイルのメートル数
 */
function applyLatticeLegs(cityMap: CityMapData, tower: LatticeTowerDescriptor, ts: number): void {
  const { parts, topZ } = latticeTowerLegs(tower);
  for (const { x, y, polygon } of parts) {
    (cityMap.buildingBoxes ??= []).push({ ...pointsBounds(polygon), topZ, polygon });
    for (const [px, py] of [...polygon, [x, y]]) markBuildingTileAtWorld(cityMap, px, py, ts);
  }
}

/**
 * 建物 1 棟の平面形状をタイルへ反映する（小さい建物も中心のタイルは必ず建物にする）
 * @param cityMap コンパイル済みマップ
 * @param b 建物記述子
 * @param ts 1 タイルのメートル数
 */
export function markBuildingFootprint(cityMap: CityMapData, b: BuildingFootprint, ts: number): void {
  const poly = resolveBuildingCollisionPolygon(b);
  if (poly) {
    markPolygonTiles(cityMap, poly, ts);
    const { cx, cy } = computePolygonCentroid(poly);
    markBuildingTileAtWorld(cityMap, cx, cy, ts);
    const aabb = pointsBounds(poly);
    markBuildingTileAtWorld(cityMap, (aabb.minX + aabb.maxX) * 0.5, (aabb.minY + aabb.maxY) * 0.5, ts);
    return;
  }
  const isStation = b.kind === 'station_complex';
  for (const p of b.collisionParts) {
    markRectTiles(cityMap, p.x, p.y, p.w, p.d, ts, TileType.BUILDING);
    markBuildingTileAtWorld(cityMap, p.x, p.y, ts, isStation);
  }
}

/**
 * 1 タイルを指定タイル種別へ更新する（道路上は上書きしない）
 * @param cityMap コンパイル済みマップ
 * @param idx タイルインデックス
 * @param tileType 設定するタイル種別
 */
function applyTileKind(cityMap: CityMapData, idx: number, tileType: TileType): void {
  if (tileType === TileType.BUILDING) {
    markBuildingTile(cityMap, idx);
    return;
  }
  if (cityMap.tiles[idx] === TileType.SIDEWALK || cityMap.tiles[idx] === TileType.PARK) {
    cityMap.tiles[idx] = tileType;
  }
}

/**
 * タイル座標軸が矩形範囲内に含まれるか判定する
 * @param tileIdx タイル座標 (tx または ty)
 * @param ts タイルサイズ (m)
 * @param minBound 矩形最小端
 * @param maxBound 矩形最大端
 * @param requireFullContain タイル全体の内包を要求するか
 * @returns 含まれる場合 true
 */
function isTileAxisInside(
  tileIdx: number,
  ts: number,
  minBound: number,
  maxBound: number,
  requireFullContain: boolean,
): boolean {
  const tileMin = tileIdx * ts;
  if (requireFullContain) return tileMin >= minBound && tileMin + ts <= maxBound;
  const center = tileMin + ts * 0.5;
  return center >= minBound && center <= maxBound;
}

/**
 * 矩形領域の中心が含まれるタイルを指定タイル種別へ更新する（道路上は上書きしない）
 * @param cityMap コンパイル済みマップ
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @param ts 1 タイルのメートル数
 * @param tileType 設定するタイル種別
 */
export function markRectTiles(
  cityMap: CityMapData,
  cx: number,
  cy: number,
  w: number,
  d: number,
  ts: number,
  tileType: TileType,
): void {
  const minX = cx - w * 0.5;
  const maxX = cx + w * 0.5;
  const minY = cy - d * 0.5;
  const maxY = cy + d * 0.5;
  const fullContain = tileType === TileType.BUILDING;
  forEachTileInBounds(cityMap, { minX, maxX, minY, maxY }, ts, (tx, ty) => {
    if (isTileAxisInside(ty, ts, minY, maxY, fullContain) && isTileAxisInside(tx, ts, minX, maxX, fullContain)) {
      applyTileKind(cityMap, ty * cityMap.width + tx, tileType);
    }
  });
}

/** 建物で上書きしてよいタイル種別（道路は旧コンパイラが斜め道路を L 字にタイル化した偽の道路） */
const BUILDING_OVERWRITABLE_TILES: ReadonlySet<TileType> = new Set([TileType.SIDEWALK, TileType.PARK, TileType.ROAD]);

/**
 * 建物の下のタイルを建物タイルにする（水域・線路・施設は変えない）
 * v3 マップでは建物はグラフ（道路・歩道）を避けて実形状で配置するため、建物の下の ROAD タイルは
 * 旧コンパイラが routingStyle: 'diagonal_allowed' を読まずに斜め道路を L 字経路でタイル化した誤りであり、
 * 上書きしないと当たり矩形の中心タイルが ROAD のまま残って当たり判定が無効になる
 * （collision_dent_shadow_and_vehicle_tuning_spec §1）。
 * @param cityMap コンパイル済みマップ
 * @param idx タイル番号
 */
function markBuildingTile(cityMap: CityMapData, idx: number): void {
  if (!BUILDING_OVERWRITABLE_TILES.has(cityMap.tiles[idx] as TileType)) return;
  if (cityMap.tiles[idx] === TileType.ROAD) {
    // 偽の道路に付いた車線矢印・停止線・横断歩道・道路マスクも消す（建物タイルに道路の情報を残さない）
    clearRoadTile(cityMap, idx);
  }
  cityMap.tiles[idx] = TileType.BUILDING;
  cityMap.heights[idx] = Math.max(2, cityMap.heights[idx]);
}
