import { type CityMapData, ELEVATION_STEP_METERS } from '../../../map/MapData';
/** 隣接セルと共有する辺の向き、頂点とスロープの接続方向。 */
interface TileEdge {
  cond: boolean;
  nIdx: number;
  skipSlope: number;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  nx: number;
  nz: number;
}
type PushWall = (
  ax: number,
  az: number,
  bx: number,
  bz: number,
  lowY: number,
  highY: number,
  nx: number,
  nz: number,
) => void;

/**
 * 単一タイルの4方向擁壁頂点追加
 * @param map 都市マップデータ
 * @param ts タイルサイズ（m）
 * @param tx タイルX座標
 * @param ty タイルY座標
 * @param pushWall 擁壁クワッド追加コールバック
 * @remarks 東西南北の隣接タイルより高い辺（スロープ接続辺を除く）に擁壁を追加する。
 */
export function appendTileElevationWalls(
  map: Pick<CityMapData, 'width' | 'height' | 'baseElevations' | 'slopeTiles'>,
  ts: number,
  tx: number,
  ty: number,
  pushWall: PushWall,
): void {
  const i = ty * map.width + tx;
  const elevs = map.baseElevations;
  if (!elevs) return;
  const e = elevs[i];
  if (e === 0) return;

  const highY = e * ELEVATION_STEP_METERS;
  const slopes = map.slopeTiles;
  const edges: TileEdge[] = [
    {
      cond: tx > 0,
      nIdx: i - 1,
      skipSlope: 2,
      ax: tx * ts,
      az: ty * ts,
      bx: tx * ts,
      bz: (ty + 1) * ts,
      nx: -1,
      nz: 0,
    },
    {
      cond: tx < map.width - 1,
      nIdx: i + 1,
      skipSlope: 4,
      ax: (tx + 1) * ts,
      az: (ty + 1) * ts,
      bx: (tx + 1) * ts,
      bz: ty * ts,
      nx: 1,
      nz: 0,
    },
    {
      cond: ty > 0,
      nIdx: i - map.width,
      skipSlope: 3,
      ax: (tx + 1) * ts,
      az: ty * ts,
      bx: tx * ts,
      bz: ty * ts,
      nx: 0,
      nz: -1,
    },
    {
      cond: ty < map.height - 1,
      nIdx: i + map.width,
      skipSlope: 1,
      ax: tx * ts,
      az: (ty + 1) * ts,
      bx: (tx + 1) * ts,
      bz: (ty + 1) * ts,
      nx: 0,
      nz: 1,
    },
  ];

  for (const edge of edges) {
    emitWallIfHigher(elevs, slopes, e, highY, edge, pushWall);
  }
}

/**
 * 隣接タイルとの高低差判定による単一擁壁出力
 * @param elevs 基準標高配列
 * @param slopes スロープ配列
 * @param e 現在タイルの標高レベル
 * @param highY 現在タイルのワールド高さ
 * @param edge 判定対象辺情報
 * @param pushWall 擁壁クワッド追加コールバック
 * @remarks 隣接タイルが現在タイルより低く、かつスロープで接続されていない場合に擁壁頂点を出力する。
 */
function emitWallIfHigher(
  elevs: Uint8Array,
  slopes: Uint8Array | undefined,
  e: number,
  highY: number,
  edge: TileEdge,
  pushWall: PushWall,
): void {
  if (!edge.cond || elevs[edge.nIdx] >= e) return;
  if (slopes && slopes[edge.nIdx] === edge.skipSlope) return;
  pushWall(edge.ax, edge.az, edge.bx, edge.bz, elevs[edge.nIdx] * ELEVATION_STEP_METERS, highY, edge.nx, edge.nz);
}
