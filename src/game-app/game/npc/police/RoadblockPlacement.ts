import {
  type CityMapData,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
} from '../../../../map/MapData';
import { PLAYER_VISIBILITY_RADIUS } from '../../constants';
import type { IWorldState } from '../../WorldTypes';
import { isDrivableRoadTile } from '../RoadNavigation';

type RoadblockWorld = Pick<IWorldState, 'map' | 'isOutsideAllPlayersVisibility'>;
type Point = { x: number; y: number };
type Tile = { tx: number; ty: number };
type Candidate = Tile & { score: number };

/** 検問の探索中に変わらない目標位置とプレイヤーの進行方向。 */
interface Search {
  world: RoadblockWorld;
  player: Point;
  forward: Point;
  target: Point;
}

/**
 * 検問の警官を配置できる車道・歩道か判定する。
 * @param map 配置先のマップ
 * @param tx タイル列
 * @param ty タイル行
 * @returns 中央分離帯・トンネル遮断のない車道または歩道なら true
 */
export function isRoadblockPedTile(map: CityMapData, tx: number, ty: number): boolean {
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
  const idx = ty * map.width + tx;
  const tile = map.tiles[idx];
  if (tile !== TileType.ROAD && tile !== TileType.SIDEWALK) return false;
  return !(map.medianTiles?.[idx] > 0) && !(map.tunnelBlockers?.[idx] > 0);
}

/**
 * プレイヤー前方の道路から、全車線が全員の視界外にある検問位置を求める。
 * @param world マップと視界判定
 * @param player 追跡対象の座標
 * @param dirAngle 進行方向（ラジアン）
 * @returns 車両の角度と配置座標。配置できない場合は null
 */
export function resolveRoadblockPlacement(
  world: RoadblockWorld,
  player: Point,
  dirAngle: number,
): { rbAngle: number; vehiclePositions: Point[] } | null {
  const { map } = world;
  const ts = map.tileSize;
  const distance = PLAYER_VISIBILITY_RADIUS + 4;
  const forward = { x: Math.cos(dirAngle), y: Math.sin(dirAngle) };
  const target = {
    x: Math.max(ts * 2, Math.min(map.width * ts - ts * 2, player.x + forward.x * distance)),
    y: Math.max(ts * 2, Math.min(map.height * ts - ts * 2, player.y + forward.y * distance)),
  };
  const center = findRoadblockCenter({ world, player, forward, target });
  if (!center) return null;

  const eastWest = isEastWestRoad(map, center, forward);
  const lanes = collectLaneTiles(map, center, eastWest);
  const positions: Point[] = [];
  for (const tile of lanes) {
    const x = (tile.tx + 0.5) * ts;
    const y = (tile.ty + 0.5) * ts;
    if (!world.isOutsideAllPlayersVisibility(x, y)) return null;
    positions.push({ x, y });
  }
  return { rbAngle: eastWest ? Math.PI / 2 : 0, vehiclePositions: limitVehiclePositions(positions) };
}

/**
 * 目標のタイルから外周を広げ、候補が見つかった最初の周で探索を終える。
 * @param search 探索条件
 * @returns 配置の中心にするタイル。半径10タイル以内に候補がなければ null
 */
function findRoadblockCenter(search: Search): Tile | null {
  const ts = search.world.map.tileSize;
  const tx = Math.floor(search.target.x / ts);
  const ty = Math.floor(search.target.y / ts);
  for (let radius = 0; radius <= 10; radius++) {
    const best = bestOnRing(search, tx, ty, radius);
    if (best) return best;
  }
  return null;
}

/**
 * 同点では従来どおり北から南、同じ行では西から東の探索順を優先する。
 * @param search 探索条件
 * @param tx 目標の列
 * @param ty 目標の行
 * @param radius 外周までのタイル数
 * @returns 外周上で最小評価値の候補
 */
function bestOnRing(search: Search, tx: number, ty: number, radius: number): Candidate | null {
  let best: Candidate | null = null;
  for (let dy = -radius; dy <= radius; dy++) {
    // 上下の辺では全列を調べ、中間行では左端から右端へ直接進む。半径0は上辺として扱う。
    const stride = Math.abs(dy) === radius ? 1 : radius * 2;
    for (let dx = -radius; dx <= radius; dx += stride) {
      const candidate = evaluateCandidate(search, tx + dx, ty + dy);
      if (candidate && candidate.score < (best?.score ?? Infinity)) best = candidate;
    }
  }
  return best;
}

/**
 * 視界外の車道を目標との距離で評価し、前方にない候補には20mを加算する。
 * @param search 探索条件
 * @param tx 候補の列
 * @param ty 候補の行
 * @returns 評価値付きの候補。配置不可なら null
 */
function evaluateCandidate(search: Search, tx: number, ty: number): Candidate | null {
  const { world, player, target, forward } = search;
  if (!isDrivableRoadTile(world.map, tx, ty)) return null;
  const x = (tx + 0.5) * world.map.tileSize;
  const y = (ty + 0.5) * world.map.tileSize;
  if (!world.isOutsideAllPlayersVisibility(x, y)) return null;
  const dot = (x - player.x) * forward.x + (y - player.y) * forward.y;
  return { tx, ty, score: Math.hypot(x - target.x, y - target.y) + (dot > 0 ? 0 : 20) };
}

/**
 * 道路矢印から道の向きを求め、交差点や矢印のない道では進行方向を使う。
 * @param map マップ
 * @param center 検問の中心
 * @param forward 進行方向の単位ベクトル
 * @returns 東西方向の道路なら true
 */
function isEastWestRoad(map: CityMapData, center: Tile, forward: Point): boolean {
  const mask = map.roadArrows[center.ty * map.width + center.tx] ?? 0;
  const ew = (mask & (ROAD_ARROW_LEFT | ROAD_ARROW_RIGHT)) !== 0;
  const ns = (mask & (ROAD_ARROW_UP | ROAD_ARROW_DOWN)) !== 0;
  return ew !== ns ? ew : Math.abs(forward.x) >= Math.abs(forward.y);
}

/**
 * 中心から道路を横切る方向に左右3タイルずつ連続した車線を集める。
 * @param map マップ
 * @param center 検問の中心
 * @param eastWest 東西方向の道路か
 * @returns 北から南または西から東に並べた車線
 */
function collectLaneTiles(map: CityMapData, center: Tile, eastWest: boolean): Tile[] {
  const lanes = [center];
  const dx = eastWest ? 0 : 1;
  const dy = eastWest ? 1 : 0;
  for (const sign of [-1, 1]) {
    for (let step = 1; step <= 3; step++) {
      const tx = center.tx + dx * step * sign;
      const ty = center.ty + dy * step * sign;
      if (!isDrivableRoadTile(map, tx, ty)) break;
      lanes.push({ tx, ty });
    }
  }
  return lanes.sort((a, b) => (eastWest ? a.ty - b.ty : a.tx - b.tx));
}

/**
 * 4車線以上では両端とその中点の3台に絞る。
 * @param centers 道路の端から順に並んだ車線中心
 * @returns 検問車両の配置座標
 */
function limitVehiclePositions(centers: Point[]): Point[] {
  if (centers.length <= 3) return centers;
  const first = centers[0];
  const last = centers[centers.length - 1];
  return [first, { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 }, last];
}
