/**
 * 森（visual_update_daytime_tokyo_spec §7.2.2）
 *
 * 公園・緑地のタイルが並ぶ所では、街路樹と同じ形の木を、樹冠が重なる間隔で並べる。
 * 位置・大きさ・明るさは決定論的なハッシュで決める。
 */
import { hash2i, smoothstep } from '../math/scalar';
import { type MapProject, PLACEMENT_BLOCK_METERS } from '../schema/mapSchema';
import type { ParkTreeBlockInput, ParkTreePlacement } from './parkTrees';

/** 森の樹冠 */
export interface ForestCrown extends ParkTreePlacement {
  /** 明るさ（木ごとの差と、場所ごとのむら） */
  shade: number;
}

/** タイルの一辺に並べる樹冠の数 */
const CROWNS_PER_SIDE = 2;
/** 樹冠の位置のずれの最大 [m]（小さいと、真上から見て木が格子に並んで見える） */
const CROWN_JITTER = 1.8;
/** 樹冠の半径・高さの範囲 [m]（隣の樹冠と重なる大きさ） */
const CROWN_RADIUS = [3.2, 4.4] as const;
const CROWN_HEIGHT = [7.5, 12.5] as const;
/** 木ごとの明るさの範囲（隣の木と見分けられるようにする） */
const CROWN_SHADE = [0.78, 1] as const;

/** 明るさのむらの大きさ [m] と、最も暗い所の明るさ */
const GROVE_METERS = 28;
const GROVE_SHADE = 0.74;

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
 * 森の木を、外から見える縁と、樹冠に囲まれた内側に分ける。
 * 縁は、周りの 8 タイルに木のない所がある木（道路際などで木を置けなかったタイルに面する木を含む）
 * @param crowns 森の木
 * @returns 縁の木と内側の木
 */
export function splitForestRim(crowns: readonly ForestCrown[]): { rim: ForestCrown[]; inner: ForestCrown[] } {
  /**
   * 木の近くのタイルの番号
   * @param crown 木
   * @param dx タイルのずれ X
   * @param dy タイルのずれ Y
   * @returns 番号
   */
  const tileOf = (crown: ForestCrown, dx = 0, dy = 0): string =>
    `${Math.floor(crown.x / PLACEMENT_BLOCK_METERS) + dx},${Math.floor(crown.y / PLACEMENT_BLOCK_METERS) + dy}`;
  const tiles = new Set(crowns.map((c) => tileOf(c)));
  const rim: ForestCrown[] = [];
  const inner: ForestCrown[] = [];
  for (const crown of crowns) {
    const enclosed = [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => tiles.has(tileOf(crown, dx, dy))));
    (enclosed ? inner : rim).push(crown);
  }
  return { rim, inner };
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
 * 場所ごとの明るさのむら（木の種類と茂り方の違い。格子の乱数をなめらかにつなぐ）
 * @param x X
 * @param y Y
 * @returns 明るさ
 */
function groveShade(x: number, y: number): number {
  const [gx, gy] = [x / GROVE_METERS, y / GROVE_METERS];
  const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
  const [sx, sy] = [smoothstep(0, 1, gx - ix), smoothstep(0, 1, gy - iy)];
  const [north, south] = [iy, iy + 1].map((row) => within([hash2i(ix, row, 251), hash2i(ix + 1, row, 251)], sx));
  return within([GROVE_SHADE, 1], within([north, south], sy));
}

/**
 * 森の 1 タイルに樹冠を並べる（道路に近い位置には置かない）
 * @param input タイルと判定関数
 * @param out 出力先
 */
export function pushForestCrownsInBlock(input: ParkTreeBlockInput, out: ForestCrown[]): void {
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
    const tint = random(239);
    out.push({
      x,
      y,
      z: input.groundAt(x, y),
      canopyRadius: within(CROWN_RADIUS, size),
      height: within(CROWN_HEIGHT, 0.4 * size + 0.6 * random(229)),
      rotationRad: random(233) * Math.PI,
      tint,
      shade: within(CROWN_SHADE, random(241)) * groveShade(x, y),
    });
  }
}
