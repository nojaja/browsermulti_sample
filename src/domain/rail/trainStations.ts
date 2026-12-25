/**
 * 列車の駅の配置
 *
 * 駅はマップのデータから作る（環状線の有無や固定の位置に頼らない）。
 * - マップの station の区画（駅ビル。`tileRoles` の 'station'）ごとに、最も近い線路上へ駅を置く
 * - station の区画が無い環状線には、従来どおり北端と南端に駅を置く
 * - 駅の区画（入口・停車・ホーム・出口）は、線路の点の順に入口 → 停車 → 出口と並べる（逆向きの列車には入口と出口が入れ替わる）
 */

import { type GridCell, groupAdjacentCells } from '../math/gridClusters';
import { PLACEMENT_BLOCK_METERS } from '../schema/mapSchema';
import { RAIL_TRACK_SPACING } from './railLines';

/** ワールド座標の点 [m] */
export interface RailPoint {
  x: number;
  y: number;
}

/** 駅の場所 */
export interface StationSite extends RailPoint {
  /** 駅の線の ID（指定すると、この線の上に必ず置く。rail_station §5） */
  edgeId?: string;
  name?: string;
  /** 線路の向き [rad]（駅の線がある駅だけ） */
  heading?: number;
}

/** 線路（列車は points の順に進む） */
export interface RailPath {
  /** 線路のエッジ ID（1 本のエッジから作った線路だけ） */
  edgeId?: string;
  points: RailPoint[];
  /** 環状線（最後の点から最初の点へつながる） */
  closed: boolean;
  /** 線路の本数（省略時は 1 本） */
  trackCount?: number;
}

/** 軸に沿った矩形 [m] */
export interface StationRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 駅の 4 つの区画（列車はこの順に通る: 入口 → 停車 → 出口。ホームは停車の周り） */
export interface StationZones {
  id: string;
  name: string;
  entry: StationRect;
  stop: StationRect;
  platform: StationRect;
  exit: StationRect;
  /** 停まる列車が走る向き [rad]（省略時は、区画を通るすべての列車が停まる） */
  heading?: number;
}

/** 駅の場所から線路までの最大距離 [m]（これより遠い駅ビルには駅を作らない） */
export const STATION_MAX_RAIL_DISTANCE = 60;
/** これより近い駅は 1 つにまとめる [m] */
export const STATION_MIN_SPACING = 80;
/** 停車区画の中心から入口・出口の中心までの距離 [m] */
const STATION_GATE_OFFSET = 26;
/** 区画の、進行方向の長さ [m] */
const GATE_LENGTH = 20;
const STOP_LENGTH = 8;
const PLATFORM_LENGTH = 24;
/** 列車が通る区画の横幅の下限 [m] */
const MIN_ZONE_WIDTH = 12;
/** ホームが列車の通る区画より広い分 [m] */
const PLATFORM_EXTRA_WIDTH = 4;

/**
 * station の区画（10m の配置区画）を隣り合う塊にまとめ、塊ごとの中心を返す
 * @param tileRoles 配置区画ごとの役割（キーは "gx,gy"）
 * @returns 駅の場所（ワールド座標。塊の最初の区画の順）
 */
export function collectStationSites(tileRoles: Readonly<Record<string, string>> | undefined): RailPoint[] {
  const cells = Object.entries(tileRoles ?? {})
    .filter(([, role]) => role === 'station')
    .map(([key]) => key.split(',').map(Number) as GridCell);
  return groupAdjacentCells(cells).map(clusterCenter);
}

/**
 * 区画の塊の中心（ワールド座標）
 * @param cluster 区画
 * @returns 中心
 */
function clusterCenter(cluster: readonly GridCell[]): RailPoint {
  const [x, y] = [0, 1].map((axis) => cluster.reduce((sum, cell) => sum + cell[axis] + 0.5, 0) / cluster.length);
  return { x: x * PLACEMENT_BLOCK_METERS, y: y * PLACEMENT_BLOCK_METERS };
}

/** 線路上の最寄りの点 */
interface RailHit {
  x: number;
  y: number;
  /** 進行方向（単位ベクトル） */
  dx: number;
  dy: number;
  dist: number;
  /** 線路の本数 */
  trackCount: number;
}

/**
 * 点から最も近い線路上の点と、その区間の進行方向を求める
 * @param paths 線路
 * @param p 点
 * @returns 最寄りの点（線路が無ければ null）
 */
function nearestOnRails(paths: readonly RailPath[], p: RailPoint): RailHit | null {
  let best: RailHit | null = null;
  for (const path of paths) {
    const pts = path.points;
    const segCount = path.closed ? pts.length : pts.length - 1;
    for (let i = 0; i < segCount; i++) {
      const hit = projectOnSegment(pts[i], pts[(i + 1) % pts.length], p);
      if (hit && (!best || hit.dist < best.dist)) best = { ...hit, trackCount: path.trackCount ?? 1 };
    }
  }
  return best;
}

/**
 * 点を線分 a → b へ射影する
 * @param a 始点
 * @param b 終点（進行方向の先）
 * @param p 点
 * @returns 線分上の最寄りの点（長さ 0 の線分なら null）
 */
function projectOnSegment(a: RailPoint, b: RailPoint, p: RailPoint): Omit<RailHit, 'trackCount'> | null {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const len = Math.hypot(vx, vy);
  if (len < 1e-6) return null;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / (len * len)));
  const x = a.x + vx * t;
  const y = a.y + vy * t;
  return { x, y, dx: vx / len, dy: vy / len, dist: Math.hypot(p.x - x, p.y - y) };
}

/**
 * 進行方向に沿った長方形を、それを含む軸に沿った矩形にする（斜めの線路でも列車が必ず通る）
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param dx 進行方向 X（単位ベクトル）
 * @param dy 進行方向 Y
 * @param along 進行方向の長さ
 * @param across 横幅
 * @returns 矩形
 */
function orientedRect(cx: number, cy: number, dx: number, dy: number, along: number, across: number): StationRect {
  const hw = (Math.abs(dx) * along + Math.abs(dy) * across) / 2;
  const hh = (Math.abs(dy) * along + Math.abs(dx) * across) / 2;
  return { x: cx - hw, y: cy - hh, w: hw * 2, h: hh * 2 };
}

/**
 * 線路上の点に駅の区画を作る（線路が何本でも、すべての列車が通る横幅にする）
 * @param hit 線路上の点と進行方向
 * @param index 駅の番号（0 から）
 * @param site 駅の場所
 * @returns 駅
 */
function buildStation(hit: RailHit, index: number, site: StationSite): StationZones {
  const { x, y, dx, dy } = hit;
  const o = STATION_GATE_OFFSET;
  const width = Math.max(MIN_ZONE_WIDTH, hit.trackCount * RAIL_TRACK_SPACING);
  return {
    id: `station_${index + 1}`,
    name: site.name ?? `駅${index + 1}`,
    entry: orientedRect(x - dx * o, y - dy * o, dx, dy, GATE_LENGTH, width),
    stop: orientedRect(x, y, dx, dy, STOP_LENGTH, width),
    platform: orientedRect(x, y, dx, dy, PLATFORM_LENGTH, width + PLATFORM_EXTRA_WIDTH),
    exit: orientedRect(x + dx * o, y + dy * o, dx, dy, GATE_LENGTH, width),
    ...(site.heading === undefined ? {} : { heading: site.heading }),
  };
}

/**
 * station の区画が無い環状線の、北端と南端（外接矩形の上下の辺の中央に最も近い線路上の点）
 * @param path 環状線
 * @returns 駅の場所
 */
function loopEndSites(path: RailPath): RailPoint[] {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of path.points) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  const cx = (minX + maxX) / 2;
  return [
    { x: cx, y: minY },
    { x: cx, y: maxY },
  ];
}

/**
 * 駅を配置する
 * @param paths 線路（環状線・直線）
 * @param sites 駅の場所（駅の線の中央と、station の区画の中心）
 * @returns 駅
 */
export function placeTrainStations(paths: readonly RailPath[], sites: readonly StationSite[]): StationZones[] {
  const targets: { site: StationSite; paths: readonly RailPath[]; maxDist: number }[] =
    sites.length > 0
      ? sites.map((site) => ({
          site,
          paths: site.edgeId === undefined ? paths : paths.filter((p) => p.edgeId === site.edgeId),
          maxDist: STATION_MAX_RAIL_DISTANCE,
        }))
      : paths
          .filter((p) => p.closed && p.points.length >= 3)
          .flatMap((p) => loopEndSites(p).map((site) => ({ site, paths: [p], maxDist: Infinity })));

  const stations: StationZones[] = [];
  const stops: RailPoint[] = [];
  for (const { site, paths: candidates, maxDist } of targets) {
    const hit = nearestOnRails(candidates, site);
    if (!hit || hit.dist > maxDist) continue;
    // 駅の線がある駅は、交差する別の路線の駅と近くても 1 つにまとめない
    const isNearOther = stops.some((s) => Math.hypot(s.x - hit.x, s.y - hit.y) < STATION_MIN_SPACING);
    if (site.edgeId === undefined && isNearOther) continue;
    stops.push({ x: hit.x, y: hit.y });
    stations.push(buildStation(hit, stations.length, site));
  }
  return stations;
}
