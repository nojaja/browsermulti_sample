/**
 * 駅の線から作る、ホーム・上屋・人工地盤・駅舎の立体（rail_station §3）
 *
 * どの部材も線路の中心線に沿った帯か、その上の柱として作るため、斜めや曲線の線路でも列車の通り道と重ならない。
 */
import {
  type Vec2,
  densifyPolyline,
  offsetPolyline,
  pointAtDistance,
  polylineLength,
  shiftAlongTangent,
} from '../road/centerline';
import { VIADUCT_DECK_THICKNESS } from '../road/viaductStructure';
import type { RailStationForm } from '../schema/mapSchema';
import { PLATFORM_WIDTH, type RailStationSpan } from './railStations';

/** 部材の素材 */
export type StationMaterial =
  | 'platform'
  | 'edge'
  | 'tactile'
  | 'wall'
  | 'roof'
  | 'rib'
  | 'skylight'
  | 'fascia'
  | 'steel'
  | 'deck'
  | 'house'
  | 'glass'
  | 'stairs';

/** 部材 1 つ（平面は四角形。始端と終端で高さが違ってよい） */
export interface StationSolid {
  material: StationMaterial;
  /** 平面の角（始端の内・外、終端の外・内の順） */
  base: [Vec2, Vec2, Vec2, Vec2];
  /** 下面の標高（始端・終端）[m] */
  bottom: [number, number];
  /** 上面の標高（始端・終端）[m] */
  top: [number, number];
}

/** 駅名の看板 */
export interface StationSign {
  /** `board` = ホームの駅名標、`gate` = 駅舎・駅ビルの入口の看板 */
  style: 'board' | 'gate';
  name: string;
  x: number;
  y: number;
  /** 看板の中心の標高 [m] */
  z: number;
  /** 正面の向き [rad] */
  facing: number;
  width: number;
  height: number;
}

/** 駅の立体 */
export interface StationStructure {
  solids: StationSolid[];
  signs: StationSign[];
}

/** 範囲（始まりと終わり） */
type Range = readonly [number, number];

/** 部材を中心線に沿って分ける間隔 [m] */
const SEGMENT_LENGTH = 5;
/** 線路からホームの上面までの高さ [m] */
export const PLATFORM_HEIGHT = 1.1;
/** 道床の縁から車両側へ張り出すホームの幅 [m] */
const PLATFORM_OVERHANG = 0.35;
/** 点字ブロックの、道床の縁からの範囲 [m] */
const TACTILE_RANGE: Range = [0.45, 0.8];
/** ホームの外側の壁の厚さ・ホームからの高さ [m] */
const WALL_THICKNESS = 0.18;
const WALL_HEIGHT = 1.3;
/** 上屋の、線路からの高さの範囲 [m] */
const CANOPY_HEIGHTS: Range = [4.3, 4.6];
/** 上屋の線路側の縁の、道床の縁からの距離 [m]（上から見て、ホームの縁の点字ブロックが見える） */
const CANOPY_SETBACK = 0.9;
/** 上屋の柱の間隔と、線路をまたぐ梁の、線路からの高さの範囲 [m] */
const COLUMN_INTERVAL = 10;
const BEAM_HEIGHTS: Range = [5.7, 6.05];
/** 上屋がホームの長さに占める範囲（高架駅・人工地盤の駅） */
const CANOPY_SPAN: Readonly<Record<RailStationForm, Range>> = { elevated: [0.14, 0.86], overtrack: [0.36, 0.64] };
/** 人工地盤の、線路からの高さの範囲と、ホームより外へ張り出す幅 [m] */
export const DECK_HEIGHTS: Range = [6.6, 7.4];
const DECK_OVERHANG = 0.6;
/** 駅の両端の人工地盤の範囲と、その上の駅舎の階数 */
const DECK_PLANS: ReadonlyArray<{ range: Range; house: Range; floors: number; stairs: Range }> = [
  { range: [0, 0.3], house: [0.04, 0.24], floors: 2, stairs: [0.3, 0.36] },
  { range: [0.7, 1], house: [0.78, 0.96], floors: 1, stairs: [0.7, 0.64] },
];
/** 駅舎の壁を人工地盤の縁から下げる距離・1 階の高さ・窓の下端と上端 [m] */
const HOUSE_INSET = 1.8;
const HOUSE_FLOOR_HEIGHT = 3.6;
const HOUSE_WINDOW: Range = [0.7, 2.8];

/** 部材を置いていく駅 */
interface Frame {
  name: string;
  pts: Vec2[];
  /** 中心線の各点の、線路の標高 */
  zs: number[];
  halfWidth: number;
  length: number;
  out: StationStructure;
}

/**
 * 駅の長さに対する割合を、いちばん近い中心線の点の番号にする
 * @param frame 駅
 * @param ratio 割合
 * @returns 点の番号
 */
function indexAt(frame: Frame, ratio: number): number {
  return Math.round(ratio * (frame.pts.length - 1));
}

/**
 * 中心線に沿った帯を置く
 * @param frame 駅
 * @param material 素材
 * @param offsets 中心線からの横の範囲 [m]
 * @param heights 線路からの高さの範囲 [m]
 * @param range 駅の長さに対する範囲
 */
function strip(frame: Frame, material: StationMaterial, offsets: Range, heights: Range, range: Range = [0, 1]): void {
  const { pts, zs } = frame;
  const [near, far] = offsets.map((d) => offsetPolyline(pts, d));
  const [from, to] = range.map((r) => indexAt(frame, r));
  for (let i = from; i < to; i++) {
    frame.out.solids.push({
      material,
      base: [near[i], far[i], far[i + 1], near[i + 1]],
      bottom: [zs[i] + heights[0], zs[i + 1] + heights[0]],
      top: [zs[i] + heights[1], zs[i + 1] + heights[1]],
    });
  }
}

/** 中心線上の位置 */
interface Station {
  point: Vec2;
  tangent: Vec2;
  z: number;
}

/**
 * 中心線上の位置と線路の標高
 * @param frame 駅
 * @param ratio 駅の長さに対する割合
 * @returns 位置
 */
function locate(frame: Frame, ratio: number): Station {
  const at = ratio * (frame.pts.length - 1);
  const i = Math.min(Math.floor(at), frame.pts.length - 2);
  const z = frame.zs[i] + (frame.zs[i + 1] - frame.zs[i]) * (at - i);
  return { ...pointAtDistance(frame.pts, ratio * frame.length), z };
}

/**
 * 線路に直角な部材（柱・梁）を置く
 * @param frame 駅
 * @param material 素材
 * @param ratio 駅の長さに対する位置
 * @param offsets 中心線からの横の範囲 [m]
 * @param heights 線路からの高さの範囲 [m]
 * @param thickness 線路に沿った厚さ [m]
 */
function crossbar(
  frame: Frame,
  material: StationMaterial,
  ratio: number,
  offsets: Range,
  heights: Range,
  thickness: number,
): void {
  const at = locate(frame, ratio);
  const { z } = at;
  /**
   * 部材の角
   * @param along 線路に沿った位置
   * @param side 横の位置
   * @returns 座標
   */
  const corner = (along: number, side: number): Vec2 => shiftAlongTangent(at, along, side);
  const half = thickness / 2;
  const [bottom, top] = [z + heights[0], z + heights[1]];
  frame.out.solids.push({
    material,
    base: [corner(-half, offsets[0]), corner(-half, offsets[1]), corner(half, offsets[1]), corner(half, offsets[0])],
    bottom: [bottom, bottom],
    top: [top, top],
  });
}

/**
 * 柱の位置（範囲の両端を少し空けて等間隔）
 * @param frame 駅
 * @param range 駅の長さに対する範囲
 * @returns 駅の長さに対する位置
 */
function columnRatios(frame: Frame, range: Range): number[] {
  const count = Math.max(2, Math.round(((range[1] - range[0]) * frame.length) / COLUMN_INTERVAL));
  return Array.from({ length: count }, (_, i) => range[0] + ((i + 0.5) / count) * (range[1] - range[0]));
}

/**
 * 駅名の看板を置く
 * @param frame 駅
 * @param style 看板の種類
 * @param ratio 駅の長さに対する位置
 * @param offset 中心線からの横の位置 [m]
 * @param height 線路からの高さ [m]
 * @param size 看板の幅と高さ [m]
 * @param isInward 線路の側を向くか
 */
function sign(
  frame: Frame,
  style: StationSign['style'],
  ratio: number,
  offset: number,
  height: number,
  size: Range,
  isInward: boolean,
): void {
  const { point, tangent, z } = locate(frame, ratio);
  const outward = Math.sign(offset) * (isInward ? -1 : 1);
  frame.out.signs.push({
    style,
    name: frame.name,
    x: point[0] - tangent[1] * offset,
    y: point[1] + tangent[0] * offset,
    z: z + height,
    facing: Math.atan2(tangent[0] * outward, -tangent[1] * outward),
    width: size[0],
    height: size[1],
  });
}

/**
 * 片側のホーム（床・縁の白線・点字ブロック・外側の壁・駅名標）
 * @param frame 駅
 * @param side 中心線のどちら側か（1 か -1）
 */
function addPlatform(frame: Frame, side: number): void {
  const inner = frame.halfWidth - PLATFORM_OVERHANG;
  const outer = frame.halfWidth + PLATFORM_WIDTH;
  const top = PLATFORM_HEIGHT;
  strip(frame, 'platform', [side * inner, side * outer], [-VIADUCT_DECK_THICKNESS, top]);
  strip(frame, 'edge', [side * inner, side * (inner + 0.2)], [top, top + 0.02]);
  const [near, far] = TACTILE_RANGE;
  strip(frame, 'tactile', [side * (frame.halfWidth + near), side * (frame.halfWidth + far)], [top, top + 0.03]);
  strip(frame, 'wall', [side * (outer - WALL_THICKNESS), side * outer], [top, top + WALL_HEIGHT]);
  for (const ratio of [0.08, 0.35, 0.65, 0.92]) {
    sign(frame, 'board', ratio, side * (outer - WALL_THICKNESS - 0.05), top + 1.75, [3.2, 1.05], true);
  }
}

/**
 * 片側のホームの上屋（屋根・明かり取り・線路側の化粧板・柱）
 * @param frame 駅
 * @param side 中心線のどちら側か（1 か -1）
 * @param range 上屋の範囲
 */
function addCanopy(frame: Frame, side: number, range: Range): void {
  const inner = frame.halfWidth + CANOPY_SETBACK;
  const outer = frame.halfWidth + PLATFORM_WIDTH + 0.3;
  const [low, high] = CANOPY_HEIGHTS;
  strip(frame, 'roof', [side * inner, side * outer], CANOPY_HEIGHTS, range);
  strip(frame, 'skylight', [side * (inner + 1.5), side * (inner + 2.3)], [high, high + 0.05], range);
  strip(frame, 'fascia', [side * (inner - 0.12), side * inner], [low - 0.25, high + 0.05], range);
  const ribs = indexAt(frame, range[1]) - indexAt(frame, range[0]);
  for (let i = 0; i <= ribs; i++) {
    const ratio = (indexAt(frame, range[0]) + i) / (frame.pts.length - 1);
    crossbar(frame, 'rib', ratio, [side * inner, side * outer], [high, high + 0.12], 0.22);
  }
  const column = frame.halfWidth + PLATFORM_WIDTH * 0.6;
  for (const ratio of columnRatios(frame, range)) {
    crossbar(frame, 'steel', ratio, [side * (column - 0.15), side * (column + 0.15)], [PLATFORM_HEIGHT, low], 0.3);
  }
}

/**
 * 高架駅: 上屋と、線路をまたいで架線を支える梁、上屋の外の階段口
 * @param frame 駅
 */
function addElevatedRoofs(frame: Frame): void {
  const range = CANOPY_SPAN.elevated;
  const reach = frame.halfWidth + CANOPY_SETBACK + 0.4;
  for (const ratio of columnRatios(frame, range).filter((_, i) => i % 2 === 0)) {
    crossbar(frame, 'steel', ratio, [-reach, reach], BEAM_HEIGHTS, 0.3);
    for (const side of [1, -1]) {
      crossbar(frame, 'steel', ratio, [side * (reach - 0.3), side * reach], [CANOPY_HEIGHTS[1], BEAM_HEIGHTS[1]], 0.3);
    }
  }
  const [near, far] = [frame.halfWidth + 1.7, frame.halfWidth + PLATFORM_WIDTH - 0.6];
  for (const side of [1, -1]) {
    for (const stairs of [[0.03, 0.1] as const, [0.9, 0.97] as const]) {
      strip(frame, 'stairs', [side * near, side * far], [PLATFORM_HEIGHT, PLATFORM_HEIGHT + 0.04], stairs);
      strip(frame, 'wall', [side * (near - 0.12), side * near], [PLATFORM_HEIGHT, PLATFORM_HEIGHT + 1], stairs);
    }
  }
}

/**
 * 人工地盤の上の駅舎（階ごとの窓の帯と屋根、線路の両側を向く駅名の看板）
 * @param frame 駅
 * @param range 駅舎の範囲
 * @param floors 階数
 * @param reach 中心線から人工地盤の縁までの距離 [m]
 */
function addStationHouse(frame: Frame, range: Range, floors: number, reach: number): void {
  const half = reach - HOUSE_INSET;
  const base = DECK_HEIGHTS[1];
  const top = base + floors * HOUSE_FLOOR_HEIGHT;
  strip(frame, 'house', [-half, half], [base, top], range);
  for (let floor = 0; floor < floors; floor++) {
    const bottom = base + floor * HOUSE_FLOOR_HEIGHT;
    const window: Range = [bottom + HOUSE_WINDOW[0], bottom + HOUSE_WINDOW[1]];
    strip(frame, 'glass', [-half - 0.06, half + 0.06], window, [range[0] + 0.01, range[1] - 0.01]);
  }
  strip(frame, 'roof', [-half - 0.6, half + 0.6], [top, top + 0.3], range);
  strip(frame, 'skylight', [-half * 0.4, half * 0.4], [top + 0.3, top + 0.9], [range[0] + 0.04, range[1] - 0.04]);
  for (const side of [1, -1]) {
    sign(frame, 'gate', (range[0] + range[1]) / 2, side * (half + 0.75), top - 0.35, [9, 1.5], false);
  }
}

/**
 * ホームと人工地盤をつなぐ階段（人工地盤の縁からホームへ下りる）
 * @param frame 駅
 * @param side 中心線のどちら側か（1 か -1）
 * @param range 人工地盤の側の端と、ホームの側の端
 */
function addStairs(frame: Frame, side: number, range: Range): void {
  const [upper, lower] = [locate(frame, range[0]), locate(frame, range[1])];
  const offsets: Range = [frame.halfWidth + 1.7, frame.halfWidth + PLATFORM_WIDTH - 0.5];
  /**
   * 階段の端の角
   * @param at 中心線上の位置
   * @returns 内側と外側の角
   */
  const ends = (at: Station): Vec2[] =>
    offsets.map((d) => [at.point[0] - at.tangent[1] * d * side, at.point[1] + at.tangent[0] * d * side]);
  const [a, b, c, d] = [...ends(upper), ...ends(lower).reverse()];
  frame.out.solids.push({
    material: 'stairs',
    base: [a, b, c, d],
    bottom: [upper.z + DECK_HEIGHTS[0], lower.z + PLATFORM_HEIGHT],
    top: [upper.z + DECK_HEIGHTS[1], lower.z + PLATFORM_HEIGHT + 0.3],
  });
}

/**
 * 人工地盤の駅: 両端の人工地盤・駅舎・階段と、中央の上屋
 * @param frame 駅
 */
function addOvertrackDecks(frame: Frame): void {
  const reach = frame.halfWidth + PLATFORM_WIDTH + DECK_OVERHANG;
  const leg = frame.halfWidth + PLATFORM_WIDTH - 0.6;
  for (const { range, house, floors, stairs } of DECK_PLANS) {
    strip(frame, 'deck', [-reach, reach], DECK_HEIGHTS, range);
    addStationHouse(frame, house, floors, reach);
    for (const side of [1, -1]) {
      strip(
        frame,
        'wall',
        [side * (reach - WALL_THICKNESS), side * reach],
        [DECK_HEIGHTS[1], DECK_HEIGHTS[1] + 1.1],
        range,
      );
      for (const ratio of columnRatios(frame, range)) {
        crossbar(
          frame,
          'steel',
          ratio,
          [side * (leg - 0.25), side * (leg + 0.25)],
          [PLATFORM_HEIGHT, DECK_HEIGHTS[0]],
          0.5,
        );
      }
      addStairs(frame, side, stairs);
    }
  }
}

/**
 * 駅の線 1 本から、駅の立体を作る
 * @param span ホームのある範囲
 * @param railZAt 線路の標高を返す関数
 * @returns 部材と看板
 */
export function buildStationStructure(span: RailStationSpan, railZAt: (p: Vec2) => number): StationStructure {
  const pts = densifyPolyline(span.pts, SEGMENT_LENGTH);
  const out: StationStructure = { solids: [], signs: [] };
  const { name, form } = span;
  const frame: Frame = {
    name,
    pts,
    zs: pts.map(railZAt),
    halfWidth: span.halfWidth,
    length: polylineLength(pts),
    out,
  };
  for (const side of [1, -1]) {
    addPlatform(frame, side);
    addCanopy(frame, side, CANOPY_SPAN[form]);
  }
  if (form === 'overtrack') addOvertrackDecks(frame);
  else addElevatedRoofs(frame);
  return out;
}
