/**
 * 森・堀・立入禁止の柵を、土地利用と OSM の特徴から決める（akihabara_plateau_map §6）
 *
 * 御用地のような敷地は、土地利用では官公庁施設になる。広さと緑の割合で、庁舎の敷地と見分ける。
 */
import { type Bounds, boundsOverlap, pointsBounds, signedArea } from '../../src/domain/math/bounds';
import type { MapEdge, MapNode } from '../../src/domain/schema/mapSchema';
import { isInside } from './osmBuildings';
import {
  clipToExtent,
  type Extent,
  lineDistance,
  lineLength,
  simplifyLine,
  skeletonLine,
  type Vec,
} from './roadGeneralize';

/** 森・堀・柵の設定（値はすべて省略可。面積はワールド座標の m²） */
export interface GreeneryConfig {
  /** 森にする樹林の最小の面積 */
  woodMinArea?: number;
  /** 森にする敷地の最小の面積 */
  estateMinArea?: number;
  /** 森にする敷地の、緑の割合の下限 */
  estateMinGreen?: number;
  /** 条件によらず加える・除く敷地の位置（[緯度, 経度]） */
  estates?: { include?: Vec[]; exclude?: Vec[] };
  /** 堀とみなす、幅に対する長さの比 */
  moatMinRatio?: number;
}

/** 省略時の値 */
export const GREENERY_DEFAULTS = {
  woodMinArea: 1000,
  estateMinArea: 100_000,
  estateMinGreen: 0.3,
  moatMinRatio: 8,
} as const;

/** 土地利用の分類: 山林 */
export const LAND_USE_WOOD = '203';
/** 土地利用の分類: 公益施設用地 */
export const LAND_USE_PUBLIC = '214';

/** 緑の割合を調べる点の間隔 [m] */
const GREEN_STEP = 10;
/** 柵の位置を決める格子の大きさ [m] */
const FENCE_CELL = 2;
/** プレイ可能エリアの外へ柵を出す長さ [m]（端に隙間を作らない） */
const FENCE_OUTSIDE = 4;
/** 柵の線をまとめるときの、元の輪郭からのずれの上限 [m] */
const FENCE_TOLERANCE = 2;
/** 歩道の外側から柵まで空ける距離 [m] */
const FENCE_ROAD_GAP = 4;
/** 囲む部分の最小の面積 [m²] */
const FENCE_MIN_AREA = 2000;
/** 囲む部分の最小の幅の半分（格子の数） */
const FENCE_OPENING = 4;
/** 堀の幅の範囲 [m]（河川エッジの川幅の範囲） */
const MOAT_WIDTH = [6, 80] as const;
/** 堀とみなす最小の長さ [m]（庭園や広場の細い水盤を除く） */
const MOAT_MIN_LENGTH = 150;
/** 中心線をならすときに平均する、前後の点の数（点の間隔は約 2m） */
const MOAT_SMOOTHING = 8;

/** 穴や飛び地のある範囲 */
export interface GreenArea {
  rings: Vec[][];
  bounds: Bounds;
}

/** 輪から範囲を作る */
export function createArea(rings: Vec[][]): GreenArea {
  return { rings, bounds: pointsBounds(rings.flat()) };
}

/** 点が範囲の中にあるか（穴の中は外とみなす） */
export function isInArea(p: Vec, { rings, bounds }: GreenArea): boolean {
  if (p[0] < bounds.minX || p[0] > bounds.maxX || p[1] < bounds.minY || p[1] > bounds.maxY) return false;
  return rings.filter((ring) => isInside(p, ring)).length % 2 === 1;
}

/** 範囲の面積 [m²]（穴は、外側の輪の中にあるものとして引く） */
export function areaSize({ rings }: GreenArea): number {
  return rings.reduce((sum, ring) => {
    const isHole = rings.some((other) => other !== ring && isInside(ring[0], other));
    return sum + Math.abs(signedArea(ring)) * (isHole ? -1 : 1);
  }, 0);
}

/** 敷地を選ぶ条件 */
export interface EstateLimits {
  minArea: number;
  minGreen: number;
  /** 条件によらず加える・除く位置（ワールド座標） */
  include: Vec[];
  exclude: Vec[];
}

/** 範囲のうち、マップの中にある部分の緑の割合 */
function greenRatio(area: GreenArea, greens: readonly GreenArea[], world: Extent): number {
  const { bounds } = area;
  const near = greens.filter((g) => boundsOverlap(g.bounds, bounds));
  let total = 0;
  let green = 0;
  for (
    let y = Math.max(world.minY, bounds.minY) + GREEN_STEP / 2;
    y < Math.min(world.maxY, bounds.maxY);
    y += GREEN_STEP
  ) {
    for (
      let x = Math.max(world.minX, bounds.minX) + GREEN_STEP / 2;
      x < Math.min(world.maxX, bounds.maxX);
      x += GREEN_STEP
    ) {
      if (!isInArea([x, y], area)) continue;
      total++;
      if (near.some((g) => isInArea([x, y], g))) green++;
    }
  }
  return total === 0 ? 0 : green / total;
}

/** 土地利用の区画から、立ち入れない緑の敷地を選ぶ */
export function findEstates(
  lots: ReadonlyArray<{ landUse: string; area: GreenArea }>,
  greens: readonly GreenArea[],
  world: Extent,
  limits: EstateLimits,
): GreenArea[] {
  const isEstate = (area: GreenArea): boolean => {
    if (limits.exclude.some((p) => isInArea(p, area))) return false;
    if (limits.include.some((p) => isInArea(p, area))) return true;
    return areaSize(area) >= limits.minArea && greenRatio(area, greens, world) >= limits.minGreen;
  };
  return lots
    .filter(({ landUse, area }) => landUse === LAND_USE_PUBLIC && boundsOverlap(area.bounds, world) && isEstate(area))
    .map(({ area }) => area);
}

/** 柵を離す道路の中心線と、中心線から歩道の外側までの距離 */
export interface FenceRoad {
  line: Vec[];
  reach: number;
}

/** 柵で囲む範囲を表す格子 */
class FenceGrid {
  readonly cols: number;
  readonly rows: number;
  private cells: Uint8Array;

  constructor(
    private readonly origin: Vec,
    size: Vec,
    test: (p: Vec) => boolean,
  ) {
    this.cols = Math.ceil(size[0] / FENCE_CELL);
    this.rows = Math.ceil(size[1] / FENCE_CELL);
    this.cells = Uint8Array.from({ length: this.cols * this.rows }, (_, i) =>
      Number(
        test([
          origin[0] + ((i % this.cols) + 0.5) * FENCE_CELL,
          origin[1] + (Math.floor(i / this.cols) + 0.5) * FENCE_CELL,
        ]),
      ),
    );
  }

  /** セルが範囲の中か */
  private has(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.cols && y < this.rows && this.cells[y * this.cols + x] === 1;
  }

  /** 縮めてから広げ、細い部分を除く */
  open(radius: number): void {
    const around = Array.from({ length: (radius * 2 + 1) ** 2 }, (_, i): Vec => [
      (i % (radius * 2 + 1)) - radius,
      Math.floor(i / (radius * 2 + 1)) - radius,
    ]);
    const change = (keep: (x: number, y: number) => boolean): Uint8Array =>
      Uint8Array.from(this.cells, (_, i) => Number(keep(i % this.cols, Math.floor(i / this.cols))));
    this.cells = change((x, y) => this.has(x, y) && around.every(([dx, dy]) => this.has(x + dx, y + dy)));
    this.cells = change((x, y) => around.some(([dx, dy]) => this.has(x + dx, y + dy)));
  }

  /** 範囲を左に見て 1 周する輪郭（外側の輪郭と穴の輪郭で、向きが逆になる） */
  outlines(): Vec[][] {
    const next = new Map<string, Vec[]>();
    const add = (from: Vec, to: Vec): void => {
      const key = from.join();
      next.set(key, [...(next.get(key) ?? []), to]);
    };
    for (let i = 0; i < this.cells.length; i++) {
      const [x, y] = [i % this.cols, Math.floor(i / this.cols)];
      if (!this.has(x, y)) continue;
      if (!this.has(x, y - 1)) add([x, y], [x + 1, y]);
      if (!this.has(x + 1, y)) add([x + 1, y], [x + 1, y + 1]);
      if (!this.has(x, y + 1)) add([x + 1, y + 1], [x, y + 1]);
      if (!this.has(x - 1, y)) add([x, y + 1], [x, y]);
    }
    const rings: Vec[][] = [];
    for (const [key, targets] of next) {
      while (targets.length > 0) rings.push(this.follow(key.split(',').map(Number) as Vec, next));
    }
    return rings;
  }

  /** 始点へ戻るまで輪郭をたどる（たどった線は除く） */
  private follow(start: Vec, next: Map<string, Vec[]>): Vec[] {
    const ring: Vec[] = [];
    let [prev, at]: [Vec, Vec] = [start, start];
    do {
      ring.push([this.origin[0] + at[0] * FENCE_CELL, this.origin[1] + at[1] * FENCE_CELL]);
      const targets = next.get(at.join()) ?? [];
      // 角だけで接する 2 つの部分は、右へ曲がって別々の輪にする
      const [dx, dy] = [at[0] - prev[0], at[1] - prev[1]];
      const right = targets.findIndex((t) => dx * (t[1] - at[1]) - dy * (t[0] - at[0]) > 0);
      const [to] = targets.splice(Math.max(0, right), 1);
      [prev, at] = [at, to];
    } while (at[0] !== start[0] || at[1] !== start[1]);
    return ring;
  }
}

/** 輪を 4 本に分け、それぞれの点を減らす */
function splitRing(ring: readonly Vec[]): Vec[][] {
  const at = [0, 1, 2, 3].map((k) => Math.floor((ring.length * k) / 4));
  return at.map((start, k) => simplifyLine([...ring.slice(start, at[k + 1]), ring[at[k + 1] ?? 0]], FENCE_TOLERANCE));
}

/** 緑の敷地のうち、プレイ可能エリアに入る部分を囲む輪（道路と歩道は避ける） */
export function buildEstateFences(
  estates: readonly GreenArea[],
  roads: readonly FenceRoad[],
  playable: Extent,
): Vec[][] {
  return estates.flatMap((area) => {
    const [minX, minY] = [area.bounds.minX, area.bounds.minY].map((v, i) =>
      Math.max(v, (i === 0 ? playable.minX : playable.minY) - FENCE_OUTSIDE),
    );
    const maxX = Math.min(area.bounds.maxX, playable.maxX + FENCE_OUTSIDE);
    const maxY = Math.min(area.bounds.maxY, playable.maxY + FENCE_OUTSIDE);
    if (maxX <= minX || maxY <= minY) return [];
    const box = { minX, minY, maxX, maxY };
    const gap = FENCE_ROAD_GAP + FENCE_TOLERANCE + FENCE_CELL / 2;
    const near = roads.filter(({ line, reach }) => {
      const b = pointsBounds(line);
      const r = reach + gap;
      return boundsOverlap({ minX: b.minX - r, minY: b.minY - r, maxX: b.maxX + r, maxY: b.maxY + r }, box);
    });
    const isFree = (p: Vec): boolean =>
      p[0] < maxX && p[1] < maxY && isInArea(p, area) && near.every((r) => lineDistance(p, r.line) > r.reach + gap);
    const grid = new FenceGrid([minX, minY], [maxX - minX, maxY - minY], isFree);
    grid.open(FENCE_OPENING);
    // 穴の輪郭は向きが逆なので、面積の符号で除く
    return grid.outlines().filter((ring) => signedArea(ring) >= FENCE_MIN_AREA);
  });
}

/** 小数第 2 位に丸める */
const round2 = (v: number): number => Math.round(v * 100) / 100;

/** 柵の輪を、立入禁止の柵のエッジにする */
export function barrierGraph(rings: readonly Vec[][]): { nodes: MapNode[]; edges: MapEdge[] } {
  const parts = rings.map(splitRing);
  const idOf = (ring: number, part: number): string => `fence_${ring}_n${part % 4}`;
  return {
    nodes: parts.flatMap((lines, r) =>
      lines.map(([[x, y]], k): MapNode => ({ id: idOf(r, k), x: round2(x), y: round2(y), z: 0, override: 'none' })),
    ),
    edges: parts.flatMap((lines, r) =>
      lines.map((line, k): MapEdge => ({
        id: `fence_${r}_${k}`,
        kind: 'barrier',
        from: idOf(r, k),
        to: idOf(r, k + 1),
        geometryType: 'line',
        controlPoints: line.slice(1, -1).map(([x, y]) => [round2(x), round2(y)]),
        elevationMode: 'ground',
        roadProfile: 'R1_2L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      })),
    ),
  };
}

/** 堀 1 本 */
export interface Moat {
  /** 元の水面 */
  area: GreenArea;
  /** 中心線 */
  line: Vec[];
  width: number;
}

/** 面積と周長が同じ帯の、幅に対する長さの比（入り組んだ形では実際より大きくなる。丸い形は 1） */
function outlineRatio(ring: readonly Vec[]): number {
  const half = lineLength([...ring, ring[0]]) / 2;
  const rest = half * half - 4 * Math.abs(signedArea(ring));
  const width = (half - Math.sqrt(Math.max(0, rest))) / 2;
  return rest < 0 ? 1 : (half - width) / width;
}

/** 格子の段を、前後の点の平均でならす（両端は動かさない） */
function smoothLine(line: readonly Vec[]): Vec[] {
  return line.map((_, i): Vec => {
    const n = Math.min(MOAT_SMOOTHING, i, line.length - 1 - i);
    const near = line.slice(i - n, i + n + 1);
    return [near.reduce((s, p) => s + p[0], 0) / near.length, near.reduce((s, p) => s + p[1], 0) / near.length];
  });
}

/** 線の終わりを整える（端の角へ曲がった部分を捨て、同じ向きのまま範囲の端まで延ばす） */
function straightenEnd(line: readonly Vec[], width: number, area: GreenArea): Vec[] {
  const end = line[line.length - 1];
  const kept = line.filter((p) => Math.hypot(p[0] - end[0], p[1] - end[1]) > width / 2);
  const last = kept[kept.length - 1];
  const back = [...kept].reverse().find((p) => Math.hypot(p[0] - last[0], p[1] - last[1]) >= width / 2) ?? kept[0];
  const size = Math.hypot(last[0] - back[0], last[1] - back[1]) || 1;
  const at = (d: number): Vec => [
    last[0] + ((last[0] - back[0]) / size) * d,
    last[1] + ((last[1] - back[1]) / size) * d,
  ];
  let reach = 0;
  while (reach < width * 2 && isInArea(at(reach + 1), area)) reach++;
  return reach > 0 ? [...kept, at(reach)] : kept;
}

/** 細長い水面を、中心線と幅のある堀にする（川の中心線が通る水面は、川として作るので除く） */
export function findMoats(
  waters: readonly GreenArea[],
  rivers: readonly Vec[][],
  world: Extent,
  minRatio: number,
): Moat[] {
  return waters.flatMap((area): Moat[] => {
    // 骨格を作る前に、明らかに丸い水面を除く
    if (!boundsOverlap(area.bounds, world) || outlineRatio(area.rings[0]) < minRatio) return [];
    if (rivers.some((line) => line.some((p) => isInArea(p, area)))) return [];
    const { minX, minY, maxX, maxY } = area.bounds;
    const extent = { minX: minX - 6, minY: minY - 6, maxX: maxX + 6, maxY: maxY + 6 };
    const middle = smoothLine(skeletonLine(extent, (p) => isInArea(p, area)));
    if (middle.length < 2) return [];
    const guess = areaSize(area) / lineLength(middle);
    const line = straightenEnd(straightenEnd(middle, guess, area).reverse(), guess, area);
    const length = lineLength(line);
    const width = Math.round(areaSize(area) / length);
    if (length < MOAT_MIN_LENGTH || length < width * minRatio || width < MOAT_WIDTH[0] || width > MOAT_WIDTH[1])
      return [];
    return clipToExtent(line, world).map((part) => ({ area, line: simplifyLine(part, 1), width }));
  });
}
