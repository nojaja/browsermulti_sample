/**
 * 道路の外縁と地面の段差の処理（terrain_elevation_and_road_draping §6.5）
 *
 * 段差が 65cm 未満なら地面へなじむ斜面、65cm 以上なら垂直の擁壁にする。
 * 45cm から上は、斜面を低くしながら擁壁を少しずつ立ち上げ、65cm で擁壁だけになる。
 */
import { smoothstep } from '../../math/scalar';
import type { RetainingWallDescriptor } from '../../schema/mapSchema';
import { SUB_CELL_METERS, type TerrainSurface } from '../../terrain/terrainSurface';
import { type Vec2, lerp } from '../centerline';
import { type RoadOutline, SIDEWALK_SURFACE_OFFSET, TriangleSink } from './NetworkTypes';
import type { WallTopSegment } from './WallGuardrails';

/** 斜面にせず、擁壁だけにする段差 [m]（人・車が登れない段差と同じ） */
const WALL_STEP = 0.65;
/** 擁壁が立ち上がり始める段差 [m] */
const WALL_RISE_FROM = 0.45;
/** 斜面の標準の勾配と、最大の幅 [m] */
const SLOPE_GRADE = 0.1;
const SLOPE_MAX_WIDTH = 3;
/** 広場・公園と、斜面の裾の、地形からの高さ [m]（歩道と同じ） */
const PAD_OFFSET = SIDEWALK_SURFACE_OFFSET;
/** これより低い壁は出さない [m] */
const MIN_WALL = 0.03;
/** これより狭い斜面は出さない [m] */
const MIN_WIDTH = 0.02;
/** 線を分けるときに許す、地形とのずれ [m] */
const FOLD_TOLERANCE = 0.01;
/** 外縁のすぐ外を調べる距離 [m] */
const PROBE = 0.1;
/** 隣の点と交差しないように、斜面の幅を抑える割合 */
const CONVERGE_SHARE = 0.475;
/** 勾配や幅の決まり方が変わる段差 [m] */
const STEP_BREAKS = [0, 0.3, WALL_RISE_FROM, 0.5, 0.55, 0.6, WALL_STEP];

/** 地面の種別（水面を避けることと、裾の縁が要るかの判定のため） */
export type GroundKindAt = (x: number, y: number) => 'park' | 'plaza' | 'water' | undefined;

/** 段差を調べる相手 */
export interface RoadsideGround {
  surface: TerrainSurface;
  /** 地上の道路・歩道の面の高さ（無ければ null） */
  roadAt: (x: number, y: number) => number | null;
  /** 川の中か */
  isRiver: (x: number, y: number) => boolean;
  kindAt: GroundKindAt;
}

/** 道路脇の形状 */
export interface RoadsideMesh {
  slopes: TriangleSink;
  walls: RetainingWallDescriptor[];
  /** ガードレールを立てる擁壁の上端 */
  wallTops: WallTopSegment[];
}

/** 外縁の頂点に集まる区間 */
interface Corner {
  normal: Vec2;
  arms: Array<{ dir: Vec2; length: number }>;
}

/** 外縁の点と、そこでの断面 */
interface Station {
  p: Vec2;
  /** 外向きの法線 */
  n: Vec2;
  /** 外縁の上面 */
  z: number;
  /** 外縁の外の地面 */
  ground: number;
  /** 外縁の上面 − 外の地面 */
  step: number;
  /** 斜面の上端の高さ */
  slopeTop: number;
  /** 斜面の裾 */
  foot: Vec2;
  width: number;
  /** ほかの道路や川に接していて、ガードレールを立てない */
  bare: boolean;
  /** 外の地面がほかの道路の面か */
  onRoad: boolean;
}

/**
 * 点の鍵（1cm 単位で同じ位置とみなす）
 * @param p 点
 * @returns 鍵
 */
function pointKey(p: Vec2): string {
  return `${Math.round(p[0] * 100)},${Math.round(p[1] * 100)}`;
}

/**
 * 段差のうち、擁壁として残す高さ
 * @param step 段差の大きさ [m]
 * @returns 擁壁の高さ [m]
 */
export function wallShare(step: number): number {
  return step * smoothstep(WALL_RISE_FROM, WALL_STEP, step);
}

/**
 * 区間の外向きの法線
 * @param o 区間
 * @returns 向き（長さ）と法線（長さ 0 なら null）
 */
function outlineFrame(o: RoadOutline): { dir: Vec2; n: Vec2; length: number } | null {
  const [dx, dy] = [o.p1[0] - o.p0[0], o.p1[1] - o.p0[1]];
  const length = Math.hypot(dx, dy);
  if (length < 1e-3) return null;
  const dir: Vec2 = [dx / length, dy / length];
  return { dir, n: [-dir[1] * o.side, dir[0] * o.side], length };
}

/**
 * 外縁の頂点ごとに、集まる区間の法線をまとめる（帯と交差点の隅が、同じ向きへ斜面を張り出すように）
 * @param outlines 外縁
 * @returns 点の鍵 → 頂点
 */
function collectCorners(outlines: readonly RoadOutline[]): Map<string, Corner> {
  const corners = new Map<string, Corner>();
  for (const o of outlines) {
    const frame = outlineFrame(o);
    if (!frame) continue;
    const { dir, n, length } = frame;
    const ends: Array<[Vec2, Vec2]> = [
      [o.p0, dir],
      [o.p1, [-dir[0], -dir[1]]],
    ];
    for (const [p, away] of ends) {
      const key = pointKey(p);
      const corner = corners.get(key) ?? { normal: [0, 0], arms: [] };
      corner.normal = [corner.normal[0] + n[0], corner.normal[1] + n[1]];
      corner.arms.push({ dir: away, length });
      corners.set(key, corner);
    }
  }
  return corners;
}

/**
 * 長さ 1 の向き
 * @param v 向き
 * @param fallback 長さがほぼ 0 のときの向き
 * @returns 長さ 1 の向き
 */
function unit(v: Vec2, fallback: Vec2): Vec2 {
  const length = Math.hypot(v[0], v[1]);
  return length < 1e-3 ? fallback : [v[0] / length, v[1] / length];
}

/**
 * 内側へ曲がる隅で、隣の点と交差しない斜面の幅
 * @param corner 頂点（無ければ制限しない）
 * @param n 張り出す向き
 * @returns 幅の上限 [m]
 */
function convergeLimit(corner: Corner | undefined, n: Vec2): number {
  let limit = SLOPE_MAX_WIDTH;
  for (const { dir, length } of corner?.arms ?? []) {
    const lean = dir[0] * n[0] + dir[1] * n[1];
    if (lean > 1e-3) limit = Math.min(limit, (length * CONVERGE_SHARE) / lean);
  }
  return limit;
}

/**
 * 線分が地形メッシュの折れ目（6.25m の格子と、その北西-南東の対角線）を横切る割合
 * @param a 始点
 * @param b 終点
 * @returns 割合 (0..1) の昇順
 */
function foldCrossings(a: Vec2, b: Vec2): number[] {
  const out: number[] = [];
  const axes = [
    [a[0], b[0]],
    [a[1], b[1]],
    [a[0] - a[1], b[0] - b[1]],
  ];
  for (const [from, to] of axes) {
    const [low, high] = [Math.min(from, to), Math.max(from, to)];
    for (let k = Math.ceil(low / SUB_CELL_METERS); k * SUB_CELL_METERS < high; k++) {
      const t = (k * SUB_CELL_METERS - from) / (to - from);
      if (t > 1e-3 && t < 1 - 1e-3) out.push(t);
    }
  }
  return out.sort((s, t) => s - t);
}

/**
 * 線分を、地形メッシュに沿う折れ線になるように分ける割合（両端を含む）
 * @param surface 地形表面
 * @param a 始点
 * @param b 終点
 * @returns 割合の昇順
 */
function terrainBreaks(surface: TerrainSurface, a: Vec2, b: Vec2): number[] {
  /**
   * 線分上の地形の高さ
   * @param t 割合
   * @returns 高さ
   */
  const heightAt = (t: number): number => surface.meshHeightAt(...lerp(a, b, t));
  const folds = foldCrossings(a, b).map((t) => ({ t, z: heightAt(t) }));
  const end = { t: 1, z: heightAt(1) };
  const kept = [{ t: 0, z: heightAt(0) }];
  folds.forEach((fold, i) => {
    const from = kept[kept.length - 1];
    const next = folds[i + 1] ?? end;
    const flat = from.z + ((next.z - from.z) * (fold.t - from.t)) / (next.t - from.t);
    if (Math.abs(flat - fold.z) > FOLD_TOLERANCE) kept.push(fold);
  });
  return [...kept.map(({ t }) => t), 1];
}

/**
 * 段差の大きさが、断面の決まり方の変わる値をまたぐ割合
 * @param from 始点の段差
 * @param to 終点の段差
 * @returns 割合（両端は含まない）の昇順
 */
function stepCrossings(from: number, to: number): number[] {
  if (Math.abs(to - from) < 1e-6) return [];
  return STEP_BREAKS.flatMap((s) => (s === 0 ? [0] : [s, -s]))
    .map((s) => (s - from) / (to - from))
    .filter((t) => t > 1e-3 && t < 1 - 1e-3)
    .sort((s, t) => s - t);
}

/** 道路脇の形状を組み立てる処理 */
class RoadsideBuilder {
  readonly mesh: RoadsideMesh = { slopes: new TriangleSink(), walls: [], wallTops: [] };

  /**
   * @param ground 段差を調べる相手
   * @param corners 外縁の頂点
   */
  constructor(
    private readonly ground: RoadsideGround,
    private readonly corners: ReadonlyMap<string, Corner>,
  ) {}

  /**
   * 斜面を張り出せる幅（ほかの道路・川・水面に掛かるなら狭める）
   * @param p 外縁の点
   * @param n 外向きの法線
   * @param wanted 望ましい幅
   * @returns 幅 [m]
   */
  private freeWidth(p: Vec2, n: Vec2, wanted: number): number {
    for (const share of [1, 0.5, 0.25]) {
      const width = wanted * share;
      if ([1, 0.5].every((k) => this.isFree(p[0] + n[0] * width * k, p[1] + n[1] * width * k))) return width;
    }
    return 0;
  }

  /**
   * 斜面を置ける地面か
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 置けるなら true
   */
  private isFree(x: number, y: number): boolean {
    const { roadAt, isRiver, kindAt } = this.ground;
    return roadAt(x, y) === null && !isRiver(x, y) && kindAt(x, y) !== 'water';
  }

  /**
   * 外縁の点の断面を決める
   * @param p 点
   * @param n 外向きの法線
   * @param z 外縁の上面の高さ
   * @param limit 斜面の幅の上限
   * @returns 断面
   */
  private station(p: Vec2, n: Vec2, z: number, limit: number): Station {
    const { surface, roadAt, isRiver } = this.ground;
    const probe: Vec2 = [p[0] + n[0] * PROBE, p[1] + n[1] * PROBE];
    const road = roadAt(...probe);
    const ground = road ?? surface.meshHeightAt(...p) + PAD_OFFSET;
    const step = z - ground;
    const bare = road !== null || isRiver(...probe);
    const rise = Math.abs(step) - wallShare(Math.abs(step));
    const wanted = Math.min(SLOPE_MAX_WIDTH, rise / SLOPE_GRADE, limit);
    const width = bare || wanted < MIN_WIDTH ? 0 : this.freeWidth(p, n, wanted);
    return {
      p,
      n,
      z,
      ground,
      step,
      slopeTop: width === 0 ? ground : ground + Math.sign(step) * rise,
      foot: [p[0] + n[0] * width, p[1] + n[1] * width],
      width,
      bare,
      onRoad: road !== null,
    };
  }

  /**
   * 外縁の 1 区間の、斜面と擁壁を出す
   * @param o 区間
   */
  add(o: RoadOutline): void {
    const frame = outlineFrame(o);
    if (!frame) return;
    const [c0, c1] = [o.p0, o.p1].map((p) => this.corners.get(pointKey(p)));
    const [n0, n1] = [c0, c1].map((c) => unit(c?.normal ?? frame.n, frame.n));
    const [limit0, limit1] = [convergeLimit(c0, n0), convergeLimit(c1, n1)];
    /**
     * 区間の途中の断面
     * @param t 割合
     * @returns 断面
     */
    const at = (t: number): Station =>
      this.station(
        lerp(o.p0, o.p1, t),
        unit(lerp(n0, n1, t), frame.n),
        o.z0 + (o.z1 - o.z0) * t,
        limit0 + (limit1 - limit0) * t,
      );
    const folds = terrainBreaks(this.ground.surface, o.p0, o.p1);
    const stations = folds.flatMap((t, i) => {
      const here = at(t);
      if (i + 1 === folds.length) return [here];
      const span = folds[i + 1] - t;
      return [here, ...stepCrossings(here.step, at(folds[i + 1]).step).map((s) => at(t + span * s))];
    });
    for (let i = 0; i + 1 < stations.length; i++) this.addPiece(stations[i], stations[i + 1]);
  }

  /**
   * 隣り合う断面の間の、擁壁・斜面・斜面の裾の縁を出す
   * @param a 断面 A
   * @param b 断面 B
   */
  private addPiece(a: Station, b: Station): void {
    if (Math.max(a.width, b.width) < MIN_WIDTH) {
      this.addPlainWall(a, b);
      return;
    }
    this.pushWall(a.p, b.p, [a.z, b.z], [a.slopeTop, b.slopeTop]);
    const { surface } = this.ground;
    const breaks = terrainBreaks(surface, a.foot, b.foot);
    const feet = breaks.map((t) => {
      const foot = lerp(a.foot, b.foot, t);
      return {
        foot,
        ground: surface.meshHeightAt(...foot),
        top: lerp(a.p, b.p, t),
        topZ: a.slopeTop + (b.slopeTop - a.slopeTop) * t,
      };
    });
    const middle = lerp(a.foot, b.foot, 0.5);
    // 裾の先が広場・公園なら同じ高さでつながるので、地形までの縁は要らない
    const needsCurb = this.ground.kindAt(middle[0] + a.n[0] * PROBE, middle[1] + a.n[1] * PROBE) === undefined;
    for (let i = 0; i + 1 < feet.length; i++) {
      const [f, g] = [feet[i], feet[i + 1]];
      const [fz, gz] = [f.ground + PAD_OFFSET, g.ground + PAD_OFFSET];
      this.mesh.slopes.tri(f.top, f.foot, g.top, [f.topZ, fz, g.topZ]);
      this.mesh.slopes.tri(f.foot, g.foot, g.top, [fz, gz, g.topZ]);
      if (needsCurb) this.pushWall(f.foot, g.foot, [f.ground, g.ground], [fz, gz]);
    }
  }

  /**
   * 斜面の無い所の壁（道路が高ければ地形まで下ろし、地面が高ければ広場の上面まで上げる）
   * @param a 断面 A
   * @param b 断面 B
   */
  private addPlainWall(a: Station, b: Station): void {
    /**
     * 道路が高い所で、壁を下ろす高さ
     * @param s 断面
     * @returns 高さ
     */
    const bottomOf = (s: Station): number => (s.onRoad || s.step < 0 ? s.ground : s.ground - PAD_OFFSET);
    const filled = a.step + b.step >= 0;
    const grounds: [number, number] = filled ? [bottomOf(a), bottomOf(b)] : [a.ground, b.ground];
    this.pushWall(a.p, b.p, [a.z, b.z], grounds);
    const isHigh = Math.min(Math.abs(a.step), Math.abs(b.step)) >= WALL_STEP - 1e-3;
    if (!isHigh || a.bare || b.bare) return;
    // 高い側（道路が高ければ道路の側、地面が高ければ地面の側）に立てる
    const sign = filled ? -1 : 1;
    this.mesh.wallTops.push({
      p0: a.p,
      p1: b.p,
      z0: filled ? a.z : a.ground,
      z1: filled ? b.z : b.ground,
      n0: [a.n[0] * sign, a.n[1] * sign],
      n1: [b.n[0] * sign, b.n[1] * sign],
    });
  }

  /**
   * 2 本の高さの線の間をふさぐ、垂直の壁を出す
   * @param p0 始点
   * @param p1 終点
   * @param one 始点と終点の、一方の高さ
   * @param other 始点と終点の、もう一方の高さ
   */
  private pushWall(p0: Vec2, p1: Vec2, one: [number, number], other: [number, number]): void {
    if (Math.max(Math.abs(one[0] - other[0]), Math.abs(one[1] - other[1])) < MIN_WALL) return;
    this.mesh.walls.push({
      x0: p0[0],
      y0: p0[1],
      x1: p1[0],
      y1: p1[1],
      zBottom: Math.min(one[0], other[0]),
      zTop: Math.max(one[0], other[0]),
      zBottom1: Math.min(one[1], other[1]),
      zTop1: Math.max(one[1], other[1]),
      batterX: 0,
      batterY: 0,
      noRail: true,
    });
  }
}

/**
 * 道路の外縁に沿って、斜面と擁壁を作る
 * @param outlines 外縁
 * @param ground 段差を調べる相手
 * @returns 斜面・擁壁・ガードレールを立てる所
 */
export function buildRoadside(outlines: readonly RoadOutline[], ground: RoadsideGround): RoadsideMesh {
  const builder = new RoadsideBuilder(ground, collectCorners(outlines));
  for (const o of outlines) builder.add(o);
  return builder.mesh;
}
