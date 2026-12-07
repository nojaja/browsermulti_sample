/**
 * 列車の駅の配置
 *
 * 駅はマップのデータから作る（環状線の有無や固定の位置に頼らない）。
 * - マップの station の区画（駅ビル。`tileRoles` の 'station'）ごとに、最も近い線路上へ駅を置く
 * - station の区画が無い環状線には、従来どおり北端と南端に駅を置く
 * - 駅の区画（入口・停車・ホーム・出口）は、列車の進行方向（線路の点の順）へ入口 → 停車 → 出口の順に並べる
 */

import { PLACEMENT_BLOCK_METERS } from '../schema/mapSchema';

/** ワールド座標の点 [m] */
export interface RailPoint {
  x: number;
  y: number;
}

/** 線路（列車は points の順に進む） */
export interface RailPath {
  points: RailPoint[];
  /** 環状線（最後の点から最初の点へつながる） */
  closed: boolean;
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
}

/** 駅の場所から線路までの最大距離 [m]（これより遠い駅ビルには駅を作らない） */
export const STATION_MAX_RAIL_DISTANCE = 60;
/** これより近い駅は 1 つにまとめる [m] */
export const STATION_MIN_SPACING = 80;
/** 停車区画の中心から入口・出口の中心までの距離 [m] */
const STATION_GATE_OFFSET = 26;
/** 区画の大きさ（進行方向の長さ・横幅）[m] */
const GATE_SIZE = { along: 20, across: 12 };
const STOP_SIZE = { along: 8, across: 12 };
const PLATFORM_SIZE = { along: 24, across: 16 };

/**
 * station の区画（10m の配置区画）を隣り合う塊にまとめ、塊ごとの中心を返す
 * @param tileRoles 配置区画ごとの役割（キーは "gx,gy"）
 * @returns 駅の場所（ワールド座標）
 */
export function collectStationSites(tileRoles: Readonly<Record<string, string>> | undefined): RailPoint[] {
  if (!tileRoles) return [];
  const cells = new Set<string>();
  for (const [key, role] of Object.entries(tileRoles)) {
    if (role === 'station') cells.add(key);
  }
  const sites: RailPoint[] = [];
  const seen = new Set<string>();
  for (const start of cells) {
    if (!seen.has(start)) sites.push(clusterCenter(start, cells, seen));
  }
  return sites;
}

/**
 * start から隣り合う区画をたどり、塊の中心（ワールド座標）を返す
 * @param start 最初の区画（"gx,gy"）
 * @param cells station の区画
 * @param seen たどった区画（書き込む）
 * @returns 塊の中心
 */
function clusterCenter(start: string, cells: ReadonlySet<string>, seen: Set<string>): RailPoint {
  seen.add(start);
  const stack = [start];
  let sx = 0;
  let sy = 0;
  let n = 0;
  while (stack.length > 0) {
    const [gx, gy] = (stack.pop() as string).split(',').map(Number);
    sx += gx + 0.5;
    sy += gy + 0.5;
    n++;
    for (const next of [`${gx + 1},${gy}`, `${gx - 1},${gy}`, `${gx},${gy + 1}`, `${gx},${gy - 1}`]) {
      if (cells.has(next) && !seen.has(next)) {
        seen.add(next);
        stack.push(next);
      }
    }
  }
  return { x: (sx / n) * PLACEMENT_BLOCK_METERS, y: (sy / n) * PLACEMENT_BLOCK_METERS };
}

/** 線路上の最寄りの点 */
interface RailHit {
  x: number;
  y: number;
  /** 進行方向（単位ベクトル） */
  dx: number;
  dy: number;
  dist: number;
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
      if (hit && (!best || hit.dist < best.dist)) best = hit;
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
function projectOnSegment(a: RailPoint, b: RailPoint, p: RailPoint): RailHit | null {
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
 * @param size 進行方向の長さと横幅
 * @param size.along 進行方向の長さ
 * @param size.across 横幅
 * @returns 矩形
 */
function orientedRect(
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  size: { along: number; across: number },
): StationRect {
  const hw = (Math.abs(dx) * size.along + Math.abs(dy) * size.across) / 2;
  const hh = (Math.abs(dy) * size.along + Math.abs(dx) * size.across) / 2;
  return { x: cx - hw, y: cy - hh, w: hw * 2, h: hh * 2 };
}

/**
 * 線路上の点に駅の区画を作る
 * @param hit 線路上の点と進行方向
 * @param index 駅の番号（0 から）
 * @returns 駅
 */
function buildStation(hit: RailHit, index: number): StationZones {
  const { x, y, dx, dy } = hit;
  const o = STATION_GATE_OFFSET;
  return {
    id: `station_${index + 1}`,
    name: `駅${index + 1}`,
    entry: orientedRect(x - dx * o, y - dy * o, dx, dy, GATE_SIZE),
    stop: orientedRect(x, y, dx, dy, STOP_SIZE),
    platform: orientedRect(x, y, dx, dy, PLATFORM_SIZE),
    exit: orientedRect(x + dx * o, y + dy * o, dx, dy, GATE_SIZE),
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
 * @param sites 駅の場所（station の区画の中心）
 * @returns 駅
 */
export function placeTrainStations(paths: readonly RailPath[], sites: readonly RailPoint[]): StationZones[] {
  const usable = paths.filter((p) => p.points.length >= 2);
  if (usable.length === 0) return [];
  const targets: { site: RailPoint; paths: readonly RailPath[]; maxDist: number }[] =
    sites.length > 0
      ? sites.map((site) => ({ site, paths: usable, maxDist: STATION_MAX_RAIL_DISTANCE }))
      : usable
          .filter((p) => p.closed && p.points.length >= 3)
          .flatMap((p) => loopEndSites(p).map((site) => ({ site, paths: [p], maxDist: Infinity })));

  const stations: StationZones[] = [];
  const stops: RailPoint[] = [];
  for (const { site, paths: candidates, maxDist } of targets) {
    const hit = nearestOnRails(candidates, site);
    if (!hit || hit.dist > maxDist) continue;
    if (stops.some((s) => Math.hypot(s.x - hit.x, s.y - hit.y) < STATION_MIN_SPACING)) continue;
    stops.push({ x: hit.x, y: hit.y });
    stations.push(buildStation(hit, stations.length));
  }
  return stations;
}
