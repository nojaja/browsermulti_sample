/**
 * 駅の区画を、線路とホームの帯で切り分ける計算（rail_station §4）
 */
import { distanceToPolyline } from '../../math/scalar';
import type { Vec2 } from '../../road/centerline';

/** 駅ビルの部分（軸に沿った長方形） */
export interface StationPiece {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** 上を通る線路の下面の標高 [m]（何も通らなければ無限大） */
  ceiling: number;
}

/** 線路とホームの帯 */
export interface RailBand {
  /** 中心線 */
  line: Vec2[];
  /** 半幅 [m] */
  half: number;
  /** 帯の下に建てられる高さの上限（標高）[m] */
  ceiling: number;
}

/** 外に面した壁 */
export interface ExposedWall {
  from: Vec2;
  to: Vec2;
  /** 外向きの法線 */
  normal: Vec2;
}

/** これより狭い駅ビルは建てず、線路の下の部分に含める [m] */
const MIN_TOWER_WIDTH = 2.4;
/** 長方形の辺が接しているとみなす差 [m] */
const TOUCH_TOLERANCE = 1e-6;

/**
 * 点が帯の中にあるか
 * @param p 点
 * @param band 帯
 * @returns 中にあるなら true
 */
export function isInsideBand(p: Vec2, band: RailBand): boolean {
  return distanceToPolyline(p, band.line) < band.half;
}

/**
 * 長方形の x と y を入れ替える
 * @param p 長方形
 * @returns 入れ替えた長方形
 */
function transpose(p: StationPiece): StationPiece {
  return { x0: p.y0, y0: p.x0, x1: p.y1, y1: p.x1, ceiling: p.ceiling };
}

/**
 * 南北に近い線路の帯が、y の範囲の中で占める x の範囲
 * @param line 中心線
 * @param half 半幅
 * @param y0 y の範囲の始まり
 * @param y1 y の範囲の終わり
 * @returns x の範囲（y の範囲を通らなければ null）
 */
function bandExtent(line: readonly Vec2[], half: number, y0: number, y1: number): [number, number] | null {
  const xs: number[] = [];
  let reach = half;
  for (let i = 1; i < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i - 1], line[i]];
    const [low, high] = [Math.max(y0, Math.min(ay, by)), Math.min(y1, Math.max(ay, by))];
    if (low >= high) continue;
    for (const y of [low, high]) xs.push(ax + ((bx - ax) * (y - ay)) / (by - ay));
    reach = Math.max(reach, (half * Math.hypot(bx - ax, by - ay)) / Math.abs(by - ay));
  }
  return xs.length > 0 ? [Math.min(...xs) - reach, Math.max(...xs) + reach] : null;
}

/**
 * 南北に近い線路の帯で、長方形を左・帯の下・右に分ける
 * @param p 長方形
 * @param band 帯
 * @returns 分けた長方形
 */
function splitAcross(p: StationPiece, band: RailBand): StationPiece[] {
  const extent = bandExtent(band.line, band.half, p.y0, p.y1);
  if (!extent || extent[0] >= p.x1 || extent[1] <= p.x0) return [p];
  const from = extent[0] - p.x0 < MIN_TOWER_WIDTH ? p.x0 : extent[0];
  const to = p.x1 - extent[1] < MIN_TOWER_WIDTH ? p.x1 : extent[1];
  return [
    { ...p, x1: from },
    { ...p, x0: from, x1: to, ceiling: Math.min(p.ceiling, band.ceiling) },
    { ...p, x0: to },
  ].filter((q) => q.x1 > q.x0);
}

/**
 * 線路の向き（東西に近いか）
 * @param line 中心線
 * @param p 近くの長方形
 * @returns 長方形にいちばん近い点の前後の区間が、東西に近いなら true
 */
function runsAlongX(line: readonly Vec2[], p: StationPiece): boolean {
  const [cx, cy] = [(p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2];
  let best = { dist: Infinity, alongX: false };
  for (let i = 1; i < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i - 1], line[i]];
    const [dx, dy] = [bx - ax, by - ay];
    const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / (dx * dx + dy * dy || 1)));
    const dist = Math.hypot(cx - ax - dx * t, cy - ay - dy * t);
    if (dist < best.dist) best = { dist, alongX: Math.abs(dx) > Math.abs(dy) };
  }
  return best.alongX;
}

/**
 * 長方形を、帯の外と帯の下に分ける
 * @param p 長方形
 * @param band 帯
 * @returns 分けた長方形（帯に掛からなければ元のまま）
 */
export function splitByBand(p: StationPiece, band: RailBand): StationPiece[] {
  if (!runsAlongX(band.line, p)) return splitAcross(p, band);
  const line = band.line.map(([x, y]): Vec2 => [y, x]);
  return splitAcross(transpose(p), { ...band, line }).map(transpose);
}

/**
 * 横に接する、y の範囲が同じ長方形をつなぐ
 * @param pieces 長方形
 * @returns つないだ長方形
 */
function mergeRows(pieces: readonly StationPiece[]): StationPiece[] {
  const out: StationPiece[] = [];
  for (const p of [...pieces].sort((a, b) => a.y0 - b.y0 || a.y1 - b.y1 || a.x0 - b.x0)) {
    const last = out.at(-1);
    const isSameRow = last !== undefined && last.y0 === p.y0 && last.y1 === p.y1;
    if (isSameRow && Math.abs(last.x1 - p.x0) < TOUCH_TOLERANCE) last.x1 = p.x1;
    else out.push({ ...p });
  }
  return out;
}

/**
 * 接している同じ幅の長方形をつなぎ、数を減らす
 * @param pieces 長方形（重なりなし）
 * @returns つないだ長方形
 */
export function mergePieces(pieces: readonly StationPiece[]): StationPiece[] {
  return mergeRows(mergeRows(pieces).map(transpose)).map(transpose);
}

/**
 * 長方形の東の辺のうち、ほかの長方形に接していない部分
 * @param p 長方形
 * @param others すべての長方形
 * @returns 接していない y の範囲
 */
function openEastSpans(p: StationPiece, others: readonly StationPiece[]): Array<[number, number]> {
  const touching = others
    .filter((o) => Math.abs(o.x0 - p.x1) < TOUCH_TOLERANCE && o.y1 > p.y0 && o.y0 < p.y1)
    .sort((a, b) => a.y0 - b.y0);
  const spans: Array<[number, number]> = [];
  let from = p.y0;
  for (const o of touching) {
    spans.push([from, o.y0]);
    from = Math.max(from, o.y1);
  }
  spans.push([from, p.y1]);
  return spans.filter(([a, b]) => b - a > TOUCH_TOLERANCE);
}

/** 4 つの辺を、東の辺に直して調べるための座標の変換（元に戻すときも同じ変換を使う） */
const WALL_TRANSFORMS: ReadonlyArray<(v: Vec2) => Vec2> = [
  ([x, y]) => [x, y],
  ([x, y]) => [-x, y],
  ([x, y]) => [y, x],
  ([x, y]) => [-y, -x],
];

/**
 * 長方形の辺のうち、同じ棟のほかの長方形に接していない部分
 * @param p 長方形
 * @param all 棟のすべての長方形
 * @returns 外に面した壁
 */
export function exposedWalls(p: StationPiece, all: readonly StationPiece[]): ExposedWall[] {
  return WALL_TRANSFORMS.flatMap((turn) => {
    /**
     * 長方形の角を変換する
     * @param q 長方形
     * @returns 変換した長方形
     */
    const turned = (q: StationPiece): StationPiece => {
      const [[ax, ay], [bx, by]] = [turn([q.x0, q.y0]), turn([q.x1, q.y1])];
      return {
        x0: Math.min(ax, bx),
        y0: Math.min(ay, by),
        x1: Math.max(ax, bx),
        y1: Math.max(ay, by),
        ceiling: q.ceiling,
      };
    };
    const self = turned(p);
    return openEastSpans(self, all.map(turned)).map(([a, b]): ExposedWall => {
      return { from: turn([self.x1, a]), to: turn([self.x1, b]), normal: turn([1, 0]) };
    });
  });
}
