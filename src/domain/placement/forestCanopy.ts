/**
 * 森（visual_update_daytime_tokyo_spec §7.2.2）
 *
 * 公園・緑地のタイルが並ぶ所では、木を 1 本ずつ描く代わりに、樹冠のつながった 1 枚の面を作る。
 * 樹冠の位置と大きさはタイルごとの決定論的なハッシュで決め、面は 2m 間隔の点の高さで表す。
 */
import { hash2i, smoothstep } from '../math/scalar';
import type { MapProject } from '../schema/mapSchema';
import { PARK_TREE_CANOPY_BASE, type ParkTreeBlockInput, type ParkTreePlacement } from './parkTrees';

/** 森の樹冠 */
export interface ForestCrown extends ParkTreePlacement {
  /** 森の縁のタイルにあるか（影は縁の木だけが落とす。中の地面は樹冠に隠れて見えない） */
  isRim: boolean;
}

/** 樹冠の面の点 */
export interface CanopyPoint {
  x: number;
  y: number;
  /** 面の標高 [m] */
  z: number;
  /** 明るさ（樹冠の谷ほど暗い） */
  shade: number;
  /** 葉の色のばらつき（0..1） */
  tint: number;
  /** 樹冠に覆われているか（false の点は、縁を下へ垂らすための点） */
  covered: boolean;
}

/** 樹冠の面 */
export interface CanopySurface {
  points: CanopyPoint[];
  /** 四角形ごとの点の番号（北西・北東・南東・南西） */
  quads: Array<[number, number, number, number]>;
}

/** タイルの一辺に並べる樹冠の数 */
const CROWNS_PER_SIDE = 2;
/** 樹冠の位置のずれの最大 [m] */
const CROWN_JITTER = 1.2;
/** 樹冠の半径・高さの範囲 [m]（隣の樹冠と重なる大きさ） */
const CROWN_RADIUS = [3.2, 4.4] as const;
const CROWN_HEIGHT = [7.5, 12.5] as const;
/** 樹冠の面の点の間隔 [m] */
export const CANOPY_STEP = 2;
/** 縁の点を、隣の覆われた点から下げる高さ [m] */
const RIM_DROP = 1.5;
/** 樹冠の谷の明るさ */
const VALLEY_SHADE = 0.45;

const NEIGHBORS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/**
 * 公園・緑地のタイルが、森にするほど並んでいるか（隣の 4 タイルのうち 2 つ以上も公園・緑地）
 * @param project マップ
 * @param gx タイル X
 * @param gy タイル Y
 * @returns 森にするなら true（`spec.forestParks` のないマップでは常に false）
 */
export function isForestTile(project: MapProject, gx: number, gy: number): boolean {
  if (!project.spec.forestParks) return false;
  /**
   * 公園・緑地のタイルか
   * @param x タイル X
   * @param y タイル Y
   * @returns 公園・緑地なら true
   */
  const isPark = (x: number, y: number): boolean => project.tileRoles?.[`${x},${y}`] === 'park';
  return isPark(gx, gy) && NEIGHBORS.filter(([dx, dy]) => isPark(gx + dx, gy + dy)).length >= 2;
}

/**
 * 森の縁のタイルか（周りの 8 タイルに森でないタイルがある）
 * @param project マップ
 * @param gx タイル X
 * @param gy タイル Y
 * @returns 縁なら true
 */
export function isForestRimTile(project: MapProject, gx: number, gy: number): boolean {
  return [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => !isForestTile(project, gx + dx, gy + dy)));
}

/**
 * 範囲の中の値
 * @param range 下限と上限
 * @param t 割合（0..1）
 * @returns 値
 */
function within(range: readonly [number, number], t: number): number {
  return range[0] + (range[1] - range[0]) * t;
}

/**
 * 森の 1 タイルに樹冠を並べる（道路に近い位置には置かない）
 * @param input タイルと判定関数
 * @param isRim 森の縁のタイルか
 * @param out 出力先
 */
export function pushForestCrownsInBlock(input: ParkTreeBlockInput, isRim: boolean, out: ForestCrown[]): void {
  const pitch = input.size / CROWNS_PER_SIDE;
  for (let i = 0; i < CROWNS_PER_SIDE ** 2; i++) {
    const cx = input.cx + ((i % CROWNS_PER_SIDE) + 0.5) * pitch - input.size / 2;
    const cy = input.cy + (Math.floor(i / CROWNS_PER_SIDE) + 0.5) * pitch - input.size / 2;
    /**
     * 樹冠ごとの乱数
     * @param salt 用途ごとの値
     * @returns 0..1
     */
    const random = (salt: number): number => hash2i(Math.round(cx * 2), Math.round(cy * 2), input.seed + salt);
    const x = cx + (random(211) * 2 - 1) * CROWN_JITTER;
    const y = cy + (random(223) * 2 - 1) * CROWN_JITTER;
    if (!input.isClear(x, y)) continue;
    const size = random(227);
    out.push({
      x,
      y,
      z: input.groundAt(x, y),
      canopyRadius: within(CROWN_RADIUS, size),
      height: within(CROWN_HEIGHT, 0.4 * size + 0.6 * random(229)),
      rotationRad: random(233) * Math.PI,
      tint: random(239),
      isRim,
    });
  }
}

/**
 * 樹冠 1 つの、中心から離れた点での面の高さの割合（0 = 樹冠の下端、1 = 上端）
 * @param distance 中心からの距離 ÷ 半径
 * @returns 割合（樹冠の外なら負）
 */
function domeHeight(distance: number): number {
  return distance >= 1 ? -1 : Math.sqrt(1 - distance * distance);
}

/**
 * 樹冠 1 つが覆う点
 * @param crown 樹冠
 * @returns 格子の番号と点
 */
function pointsUnder(crown: ForestCrown): Array<[string, CanopyPoint]> {
  const { x: cx, y: cy, z, canopyRadius: r, height, tint } = crown;
  const points: Array<[string, CanopyPoint]> = [];
  for (let iy = Math.ceil((cy - r) / CANOPY_STEP); iy * CANOPY_STEP < cy + r; iy++) {
    for (let ix = Math.ceil((cx - r) / CANOPY_STEP); ix * CANOPY_STEP < cx + r; ix++) {
      const [x, y] = [ix * CANOPY_STEP, iy * CANOPY_STEP];
      const dome = domeHeight(Math.hypot(x - cx, y - cy) / r);
      if (dome < 0) continue;
      const top = z + height * (PARK_TREE_CANOPY_BASE + (1 - PARK_TREE_CANOPY_BASE) * dome);
      const shade = VALLEY_SHADE + (1 - VALLEY_SHADE) * smoothstep(0.2, 0.95, dome);
      points.push([`${ix},${iy}`, { x, y, z: top, shade, tint, covered: true }]);
    }
  }
  return points;
}

/**
 * 樹冠が覆う点を集める（重なる所は高い方の樹冠を取る）
 * @param crowns 樹冠
 * @returns 格子の番号 → 点
 */
function coveredPoints(crowns: readonly ForestCrown[]): Map<string, CanopyPoint> {
  const points = new Map<string, CanopyPoint>();
  for (const [key, point] of crowns.flatMap(pointsUnder)) {
    const known = points.get(key);
    if (!known || point.z > known.z) points.set(key, point);
  }
  return points;
}

/**
 * 樹冠のつながった面を作る（チャンクごとに呼ぶ。隣のチャンクの樹冠とは縁どうしが重なる）
 * @param crowns 樹冠
 * @returns 面
 */
export function buildCanopySurface(crowns: readonly ForestCrown[]): CanopySurface {
  const covered = coveredPoints(crowns);
  const points: CanopyPoint[] = [];
  const indexOf = new Map<string, number>();
  const cells = new Set<string>();
  for (const { x, y } of covered.values()) {
    const [ix, iy] = [x / CANOPY_STEP, y / CANOPY_STEP];
    for (const [dx, dy] of [
      [0, 0],
      [-1, 0],
      [0, -1],
      [-1, -1],
    ]) {
      cells.add(`${ix + dx},${iy + dy}`);
    }
  }
  const quads = [...cells].map((cell): [number, number, number, number] => {
    const [ix, iy] = cell.split(',').map(Number);
    const keys = [`${ix},${iy}`, `${ix + 1},${iy}`, `${ix + 1},${iy + 1}`, `${ix},${iy + 1}`];
    const around = keys.flatMap((key) => covered.get(key) ?? []);
    const lowest = around.reduce((a, b) => (b.z < a.z ? b : a));
    /**
     * 角の点の番号（覆われていなければ、隣の点から垂らした点を足す）
     * @param corner 角の番号
     * @returns 番号
     */
    const corner = (corner: number): number => {
      const key = keys[corner];
      const known = indexOf.get(key);
      if (known !== undefined) return known;
      const x = (ix + (corner === 1 || corner === 2 ? 1 : 0)) * CANOPY_STEP;
      const y = (iy + (corner >= 2 ? 1 : 0)) * CANOPY_STEP;
      points.push(covered.get(key) ?? { ...lowest, x, y, z: lowest.z - RIM_DROP, shade: VALLEY_SHADE, covered: false });
      indexOf.set(key, points.length - 1);
      return points.length - 1;
    };
    return [corner(0), corner(1), corner(2), corner(3)];
  });
  return { points, quads };
}
