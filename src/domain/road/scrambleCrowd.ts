/**
 * スクランブル交差点の群衆の波（visual_update_daytime_tokyo_spec §9.3）
 *
 * 交差点の 4 つの角（斜め横断の向きに進んで最初に当たる歩道）に横断待ちの人だまりの位置を作り、
 * 歩行者用の青（全車両赤）になった瞬間に、待っている歩行者を少しずつずらして一斉に渡らせる。
 * 人だまりの位置・渡る向き・歩き出しの遅れは決定論的に決まる。
 */

import { evenPositions } from '../math/cellGrid';
import { hash2i } from '../math/scalar';
import type { CrosswalkArea } from './laneNetwork';

/** 交差点の角（横断待ちの人だまりの中心） */
export interface ScrambleCorner {
  x: number;
  y: number;
  /** 交差点の中心から角への向き [rad] */
  angle: number;
}

/** 人だまりの 1 人分の位置 */
export interface CrowdSlot {
  x: number;
  y: number;
  /** 渡る向き [rad]（斜め向かいの角、または隣の角へ） */
  heading: number;
  /** 歩き出しの遅れ [s] */
  delay: number;
}

/** 車道・歩道の範囲 */
export interface CrowdSurfaces {
  isRoad(x: number, y: number): boolean;
  isSidewalk(x: number, y: number): boolean;
}

/** 角を探す最大の距離 [m] */
export const CORNER_SEARCH_MAX = 45;
/** 角を探す刻み [m] */
const CORNER_SEARCH_STEP = 0.5;
/** 中心から外へ進んで調べる距離の一覧 [m] */
const CORNER_SEARCH_DISTANCES = evenPositions(CORNER_SEARCH_STEP, CORNER_SEARCH_MAX, CORNER_SEARCH_STEP);
/** 歩道に当たってから人だまりの中心をさらに奥へ置く距離 [m] */
export const CORNER_INSET = 1.6;
/** 1 つの角の人だまりの上限 */
export const CROWD_MAX_PER_CORNER = 6;
/** 1 つの交差点の人だまりの上限 */
export const CROWD_MAX_PER_JUNCTION = 20;
/** 人だまりの広がり（中心からの半径の上限）[m] */
export const CROWD_SPREAD = 2.4;
/** 歩き出しの遅れの上限 [s]（全員が同時に動き出さないように） */
export const CROWD_RELEASE_STAGGER = 0.6;
/** 人だまりの位置の候補を 1 人あたり試す数 */
const SLOT_TRIES_PER_PERSON = 6;
/** 横断を打ち切る時間 [s]（車道に出られないまま歩き続けないように） */
export const CROWD_CROSS_TIMEOUT = 25;

/**
 * 決定論的な 0..1 の乱数
 * @param a 入力 A
 * @param b 入力 B
 * @returns 0 以上 1 未満
 */
function hash01(a: number, b: number): number {
  return hash2i(a, b, 0, 0x3c6ef372, 0x1b873593, 16);
}

/**
 * スクランブル交差点の斜め横断の 4 つの向き（斜めの横断歩道の渡る向きとその逆）
 * @param crosswalks 横断歩道
 * @param cx 交差点の中心 X
 * @param cy 交差点の中心 Y
 * @returns 向き（斜めの横断歩道が無ければ空）
 */
export function scrambleDiagonals(crosswalks: readonly CrosswalkArea[], cx: number, cy: number): number[] {
  const out: number[] = [];
  for (const c of crosswalks) {
    if (!c.isScramble || Math.hypot(c.x - cx, c.y - cy) > 1) continue;
    const a = c.angle + Math.PI / 2;
    out.push(a, a + Math.PI);
  }
  return out;
}

/**
 * 交差点の角を探す（中心から斜めに進み、最初に当たる歩道の少し奥）
 * @param cx 交差点の中心 X
 * @param cy 交差点の中心 Y
 * @param diagonals 斜めの向き
 * @param surfaces 車道・歩道の範囲
 * @returns 角（見つからない向きは除く）
 */
export function findScrambleCorners(
  cx: number,
  cy: number,
  diagonals: readonly number[],
  surfaces: CrowdSurfaces,
): ScrambleCorner[] {
  const out: ScrambleCorner[] = [];
  for (const angle of diagonals) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const d = CORNER_SEARCH_DISTANCES.find((r) => surfaces.isSidewalk(cx + c * r, cy + s * r));
    if (d === undefined) continue;
    const deep = d + CORNER_INSET;
    const inside = surfaces.isSidewalk(cx + c * deep, cy + s * deep);
    const r = inside ? deep : d + CORNER_SEARCH_STEP;
    out.push({ x: cx + c * r, y: cy + s * r, angle });
  }
  return out;
}

/**
 * 角の人だまりの位置（歩道の上だけ。歩道から外れる候補は捨てて次の候補を試す。渡る向きは 4 割が斜め向かいの角、残りが左右の隣の角）
 * @param corners 交差点の角（向きの順に並ぶ 4 つ）
 * @param index 人だまりを作る角の番号
 * @param count 人数
 * @param surfaces 車道・歩道の範囲
 * @returns 位置（歩道に乗らない位置は除く）
 */
export function crowdSlotsAt(
  corners: readonly ScrambleCorner[],
  index: number,
  count: number,
  surfaces: CrowdSurfaces,
): CrowdSlot[] {
  const corner = corners[index];
  if (!corner) return [];
  const targets = cornerTargets(corners, index);
  const out: CrowdSlot[] = [];
  for (let i = 0; out.length < count && i < count * SLOT_TRIES_PER_PERSON; i++) {
    const r = CROWD_SPREAD * Math.sqrt(hash01(index * 131 + 7, i));
    const a = corner.angle + (hash01(index * 131 + 11, i) - 0.5) * Math.PI;
    const x = corner.x + Math.cos(a) * r;
    const y = corner.y + Math.sin(a) * r;
    if (!surfaces.isSidewalk(x, y)) continue;
    const target = pickTarget(targets, hash01(index * 131 + 13, i));
    out.push({
      x,
      y,
      heading: Math.atan2((target?.y ?? corner.y) - y, (target?.x ?? corner.x) - x),
      delay: hash01(index * 131 + 17, i) * CROWD_RELEASE_STAGGER,
    });
  }
  return out;
}

/**
 * 渡る先を選ぶ（4 割が斜め向かい、3 割ずつ左右の隣）
 * @param targets 渡る先の候補
 * @param pick 0..1 の値
 * @returns 渡る先（無ければ undefined）
 */
function pickTarget(targets: CornerTargets, pick: number): ScrambleCorner | undefined {
  if (pick < 0.4) return targets.opposite;
  return pick < 0.7 ? targets.left : targets.right;
}

/** 角から渡る先の候補 */
interface CornerTargets {
  opposite?: ScrambleCorner;
  left?: ScrambleCorner;
  right?: ScrambleCorner;
}

/**
 * 2 つの角の向きの差（-π..π）
 * @param from 起点の角
 * @param to 先の角
 * @returns 向きの差 [rad]
 */
function angleBetween(from: ScrambleCorner, to: ScrambleCorner): number {
  return Math.atan2(Math.sin(to.angle - from.angle), Math.cos(to.angle - from.angle));
}

/**
 * 角から渡る先の角（斜め向かい・左右の隣。角が向きの順に並んでいない場合も、向きの差で選ぶ）
 * @param corners 角
 * @param index 起点の角の番号
 * @returns 渡る先
 */
function cornerTargets(corners: readonly ScrambleCorner[], index: number): CornerTargets {
  const from = corners[index];
  const out: CornerTargets = {};
  corners.forEach((c, i) => {
    if (i === index) return;
    const d = angleBetween(from, c);
    if (Math.abs(d) > (Math.PI * 3) / 4) out.opposite ??= c;
    else if (d > Math.PI / 4) out.left ??= c;
    else if (d < -Math.PI / 4) out.right ??= c;
  });
  return out;
}

/**
 * 交差点に新しく待たせる人数（交差点の上限・歩行者全体の上限の残りの内側）
 * @param waiting 今待っている人数
 * @param aliveTotal 生きている歩行者の数
 * @param maxTotal 歩行者全体の上限
 * @returns 増やす人数
 */
export function crowdSpawnQuota(waiting: number, aliveTotal: number, maxTotal: number): number {
  return Math.max(0, Math.min(CROWD_MAX_PER_JUNCTION - waiting, maxTotal - aliveTotal));
}

/** 群衆の横断の進み具合 */
export type CrowdCrossingState = 'pending' | 'entered' | 'done';

/**
 * 群衆の横断を 1 歩進める（車道に出る前は歩道でも向きを保ち、車道に出た後は歩道へ上がったら終える）
 * @param state 今の進み具合
 * @param onRoad 車道の上か
 * @param onCrosswalk 横断歩道の上か
 * @param elapsed 歩き出してからの時間 [s]
 * @returns 次の進み具合
 */
export function stepCrowdCrossing(
  state: CrowdCrossingState,
  onRoad: boolean,
  onCrosswalk: boolean,
  elapsed: number,
): CrowdCrossingState {
  if (elapsed > CROWD_CROSS_TIMEOUT) return 'done';
  if (state === 'pending') return onRoad || onCrosswalk ? 'entered' : 'pending';
  if (state === 'entered') return onRoad || onCrosswalk ? 'entered' : 'done';
  return 'done';
}
