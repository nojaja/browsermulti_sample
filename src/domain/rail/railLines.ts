/**
 * 線路の並びと路線の組み立て（road_geometry_and_junction §9.5）
 *
 * - 線路の本数と間隔から、中心線に平行な線路 1 本ずつの位置を決める（描画と列車の走行で共通）
 * - 接続点で線路どうしを組にし、引いた向きに関係なく 1 本の路線につなぐ
 * - 2 本ずつを上り・下りの組にして、列車が走る線路（RailTrack）を作る
 */
import { offsetPolyline, type Vec2 } from '../road/centerline';
import {
  buildRailArcLengths,
  type RailStructure,
  type RailTrack,
  type RailTrackPoint,
  sampleRailTrackAtDistance,
} from './trainTracks';

/** 隣り合う線路の中心の間隔 [m] */
export const RAIL_TRACK_SPACING = 3.2;
/** 線路の本数が変わる所で、列車を隣の位置へ寄せるのに使う長さ [m] */
const TRACK_SHIFT_METERS = 15;

/**
 * 線路 1 本ずつの、中心線からの横の位置を返す（正は進行方向の右）
 * @param trackCount 線路の本数
 * @returns 左から順の位置 [m]
 */
export function railTrackOffsets(trackCount: number): number[] {
  return Array.from({ length: trackCount }, (_, i) => (i - (trackCount - 1) * 0.5) * RAIL_TRACK_SPACING);
}

/** 接続点に集まる線路の端 */
export interface RailArm {
  edgeId: string;
  /** 線路の本数 */
  trackCount: number;
  /** 接続点から離れる向き（単位ベクトル） */
  dir: Vec2;
}

/**
 * 接続点に集まる線路を、まっすぐ続くものどうしの組にする。
 * 2 本だけならそのままつなぐ。3 本以上（分岐）では、鋭く折り返す組は作らず、本数が同じ組・まっすぐな組の順に選ぶ。
 * @param arms 接続点に集まる線路の端
 * @returns 組（余った線路はその接続点で終わる）
 */
export function pairRailArms(arms: readonly RailArm[]): Array<[string, string]> {
  if (arms.length === 2) return [[arms[0].edgeId, arms[1].edgeId]];
  const candidates = arms
    .flatMap((a, i) => arms.slice(i + 1).map((b) => ({ a, b, dot: a.dir[0] * b.dir[0] + a.dir[1] * b.dir[1] })))
    .filter((c) => c.dot < 0)
    .map((c) => ({ ...c, rank: c.a.trackCount === c.b.trackCount ? c.dot - 1 : c.dot }))
    .sort((p, q) => p.rank - q.rank);
  const used = new Set<string>();
  const pairs: Array<[string, string]> = [];
  for (const { a, b } of candidates) {
    if (used.has(a.edgeId) || used.has(b.edgeId)) continue;
    used.add(a.edgeId).add(b.edgeId);
    pairs.push([a.edgeId, b.edgeId]);
  }
  return pairs;
}

/** 路線を作る線路 1 区間（点は路線の向きに並べる） */
export interface RailSection {
  points: RailTrackPoint[];
  trackCount: number;
  /** 線路の構造（省略時は地上） */
  structure?: RailStructure;
}

/** 横の位置つきの点 */
interface OffsetPoint extends RailTrackPoint {
  /** 中心線からの横の位置 [m] */
  offset: number;
}

/**
 * 1 区間の点に横の位置を付ける。
 * 隣の区間と位置が違うときは中心線に近い方へ合わせ、遠い側の区間の端 15m（短い区間は半分）で寄せる。
 * @param points 区間の点
 * @param offset この区間での横の位置
 * @param before 手前の区間での位置（無ければ同じ位置）
 * @param after 次の区間での位置（無ければ同じ位置）
 * @returns 横の位置つきの点
 */
function offsetSection(points: RailTrackPoint[], offset: number, before = offset, after = offset): OffsetPoint[] {
  const { cumulative, totalLength } = buildRailArcLengths(points, false);
  const shift = Math.min(TRACK_SHIFT_METERS, totalLength / 2);
  const out = points.map((p, i) => ({ ...p, offset, at: cumulative[i] }));
  /**
   * 端の横の位置を隣の区間へ合わせ、寄せ始める点を足す
   * @param end 端の点
   * @param end.offset 横の位置
   * @param neighbor 隣の区間での位置
   * @param at 寄せ始める点の、始点からの距離 [m]
   */
  const shiftEnd = (end: { offset: number }, neighbor: number, at: number): void => {
    if (Math.abs(neighbor) >= Math.abs(offset)) return;
    end.offset = neighbor;
    const { x, y, z } = sampleRailTrackAtDistance({ id: '', points, closed: false }, cumulative, totalLength, at, 1);
    out.push({ x, y, z, offset, at });
  };
  const last = out[out.length - 1];
  shiftEnd(out[0], before, shift);
  shiftEnd(last, after, totalLength - shift);
  return out.sort((a, b) => a.at - b.at);
}

/**
 * 点を、それぞれの横の位置だけ路線の右へずらす
 * @param points 横の位置つきの点
 * @param closed 環状線か
 * @returns ずらした点
 */
function shiftSideways(points: readonly OffsetPoint[], closed: boolean): RailTrackPoint[] {
  const line = points.map((p): Vec2 => [p.x, p.y]);
  // 環状線は継ぎ目の両側も見て曲がり角を決める
  const side = closed
    ? offsetPolyline([line[line.length - 1], ...line, line[0]], 1).slice(1, -1)
    : offsetPolyline(line, 1);
  return points.map(({ x, y, z, offset }, i) => ({
    x: x + (side[i][0] - x) * offset,
    y: y + (side[i][1] - y) * offset,
    z,
  }));
}

/**
 * 線分ごとの構造を、点を逆順にした線路の並びに合わせる
 * @param structures 線分ごとの構造（環状線は、最後の点から最初の点への線分が末尾）
 * @param closed 環状線か
 * @returns 逆向きの線分ごとの構造
 */
function reverseStructures(structures: readonly RailStructure[], closed: boolean): RailStructure[] {
  const last = closed ? structures.length - 1 : structures.length;
  return [...structures.slice(0, last).reverse(), ...structures.slice(last)];
}

/**
 * つながった線路の区間から、列車が走る線路を 1 本ずつ作る。
 * 1 本なら往復で使い、2 本以上は左から 2 本ずつを上り（路線の向き）と下り（逆向き。点を逆順にする）の組にする。
 * 本数の違う区間がつながるときは、少ない方の本数を中央寄りの線路に割り当てる。
 * @param id 路線 ID（2 本以上なら `ID#番号` を付ける）
 * @param sections 路線の向きに並べた区間
 * @param closed 環状線か
 * @returns 列車が走る線路
 */
export function buildRailLineTracks(id: string, sections: readonly RailSection[], closed: boolean): RailTrack[] {
  const count = Math.min(...sections.map((s) => s.trackCount));
  const n = sections.length;
  const isGround = sections.every((s) => !s.structure?.viaduct && !s.structure?.tunnel);
  return Array.from({ length: count }, (_, k): RailTrack => {
    const offsets = sections.map((s) => railTrackOffsets(s.trackCount)[Math.floor((s.trackCount - count) / 2) + k]);
    const segmentStructures: RailStructure[] = [];
    const centers = sections.flatMap((s, i) => {
      const before = offsets[closed ? (i + n - 1) % n : i - 1];
      const after = offsets[closed ? (i + 1) % n : i + 1];
      const line = offsetSection(s.points, offsets[i], before, after);
      const structure = s.structure ?? { viaduct: false, tunnel: false };
      segmentStructures.push(...line.slice(1).map(() => structure));
      return line.slice(i === 0 ? 0 : 1);
    });
    if (closed) centers.pop();
    const points = shiftSideways(centers, closed);
    if (count === 1) return { id, points, closed, ...(isGround ? {} : { segmentStructures }) };
    const pairedTrackId = `${id}#${k % 2 === 0 ? k + 2 : k}`;
    const isReversed = k % 2 !== 0;
    return {
      id: `${id}#${k + 1}`,
      points: isReversed ? points.reverse() : points,
      closed,
      pairedTrackId,
      ...(isGround
        ? {}
        : { segmentStructures: isReversed ? reverseStructures(segmentStructures, closed) : segmentStructures }),
    };
  });
}
