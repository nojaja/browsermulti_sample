import type { ProceduralRoadMeshData } from '../../domain/road/roadNetwork';
import type { MapEdge, MapNode, RoadProfileId, SidewalkPatternId } from '../../domain/schema/mapSchema';

/**
 * 道路メッシュ出力の破綻計測
 *
 * 生成実装に依存せず「出力メッシュ（ProceduralRoadMeshData）」と「入力グラフから独立に求めた理想中心線」だけで評価する。
 * 修正前後で同じ物差しを当てて比較できるようにするため。
 */

/** 理想形状の判定に使う車道半幅（スキーマ上の規定値） */
export const IDEAL_ROAD_WIDTH: Record<RoadProfileId, number> = { R1_2L: 6.5, R2_4L: 13, R3_4L_MED: 16, R4_6L_MED: 22.5 };
/** 理想形状の判定に使う歩道幅 */
export const IDEAL_SIDEWALK_WIDTH: Record<SidewalkPatternId, number> = {
  S1_STANDARD: 2.5,
  S2_BOULEVARD: 4.5,
  S3_COMMERCIAL: 4.5,
  S4_ARCADE: 3.5,
  S5_WATERFRONT: 3.0,
};

/** 計測グリッド解像度（m） */
const CELL = 0.25;
/** 境界の許容誤差（m）。ポリゴン近似の弦誤差を破綻として数えないため */
const TOL = 0.3;

type P = [number, number];

export interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface RoadPatternMetrics {
  triangles: { road: number; sidewalk: number; line: number };
  decals: { crosswalk: number; stopLine: number };
  /** 理想車道内なのに車道ポリゴンが無い面積（曲線外側の隙間・継ぎ目の欠け） */
  carriagewayHolesM2: number;
  /** 理想車道上に歩道ポリゴンが載っている面積（交差点で歩道が他道路を横切る等） */
  sidewalkOnCarriagewayM2: number;
  /** 方向の異なる2本以上の理想車道が重なる領域（=交差点内）に描かれた区画線の面積 */
  markingsInJunctionM2: number;
  /** どの理想車道からも外れ、交差点近傍でもない位置の車道ポリゴン面積（マイター突出・ヒゲ） */
  roadOvershootM2: number;
  /** 車道ポリゴンが2重以上に重なっている面積（Zファイティング要因） */
  roadOverdrawM2: number;
  /** 理想歩道帯（車道外側）なのに歩道も車道も無い面積（カーブ外側・交差点隅の欠け） */
  sidewalkHolesM2: number;
  /** 横断歩道・停止線のうち、自分以外の道路の車道上 or どの車道にも乗っていないもの */
  misplacedDecals: number;
  warnings: string[];
}

/** 計測過程で得られるセル単位のマスク（SVG のヒートマップ用） */
export interface RoadPatternMasks {
  bounds: Bounds;
  cols: number;
  rows: number;
  cell: number;
  holes: Uint8Array;
  sidewalkOnRoad: Uint8Array;
  markingsInJunction: Uint8Array;
  overshoot: Uint8Array;
  sidewalkHoles: Uint8Array;
}

/**
 * スキーマの意味論に従ってエッジ中心線を細かくサンプリングする（生成実装とは独立）
 * spline = 2次ベジェ（controlPoints[0]）、それ以外 = 制御点を通る折れ線
 * @param edge エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @returns 0.5m 程度間隔の中心線
 */
export function idealCenterline(edge: MapEdge, a: MapNode, b: MapNode): P[] {
  if (edge.geometryType === 'spline' && edge.controlPoints.length > 0) {
    const [cx, cy] = edge.controlPoints[0];
    const approx = Math.hypot(cx - a.x, cy - a.y) + Math.hypot(b.x - cx, b.y - cy);
    const n = Math.max(8, Math.ceil(approx / 0.5));
    const pts: P[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      pts.push([u * u * a.x + 2 * u * t * cx + t * t * b.x, u * u * a.y + 2 * u * t * cy + t * t * b.y]);
    }
    return pts;
  }
  const way: P[] = [[a.x, a.y], ...edge.controlPoints.map((c) => [c[0], c[1]] as P), [b.x, b.y]];
  const pts: P[] = [way[0]];
  for (let i = 0; i < way.length - 1; i++) {
    const [ax, ay] = way[i];
    const [bx, by] = way[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.5));
    for (let k = 1; k <= n; k++) pts.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  return pts;
}

/**
 *
 */
class Grid {
  readonly cols: number;
  readonly rows: number;
  /**
   *
   * @param b
   */
  constructor(readonly b: Bounds) {
    this.cols = Math.ceil((b.x1 - b.x0) / CELL);
    this.rows = Math.ceil((b.y1 - b.y0) / CELL);
  }
  /**
   *
   */
  get size() {
    return this.cols * this.rows;
  }
  /**
   *
   * @param i
   */
  cx(i: number) {
    return this.b.x0 + (i + 0.5) * CELL;
  }
  /**
   *
   * @param j
   */
  cy(j: number) {
    return this.b.y0 + (j + 0.5) * CELL;
  }
  /**
   * 三角形 [x,h,y] 配列をラスタライズし、各セルの被覆回数を加算する
   * @param verts
   * @param out
   */
  rasterTriangles(verts: Float32Array, out: Uint8Array): number {
    let count = 0;
    for (let t = 0; t + 8 < verts.length; t += 9) {
      const ax = verts[t], ay = verts[t + 2], bx = verts[t + 3], by = verts[t + 5], cx = verts[t + 6], cy = verts[t + 8];
      const minX = Math.min(ax, bx, cx), maxX = Math.max(ax, bx, cx), minY = Math.min(ay, by, cy), maxY = Math.max(ay, by, cy);
      if (maxX < this.b.x0 || minX > this.b.x1 || maxY < this.b.y0 || minY > this.b.y1) continue;
      count++;
      const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(det) < 1e-9) continue;
      const i0 = Math.max(0, Math.floor((minX - this.b.x0) / CELL)), i1 = Math.min(this.cols - 1, Math.floor((maxX - this.b.x0) / CELL));
      const j0 = Math.max(0, Math.floor((minY - this.b.y0) / CELL)), j1 = Math.min(this.rows - 1, Math.floor((maxY - this.b.y0) / CELL));
      for (let j = j0; j <= j1; j++) {
        const py = this.cy(j);
        for (let i = i0; i <= i1; i++) {
          const px = this.cx(i);
          const l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / det;
          const l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / det;
          if (l1 >= -1e-6 && l2 >= -1e-6 && 1 - l1 - l2 >= -1e-6) {
            const k = j * this.cols + i;
            if (out[k] < 255) out[k]++;
          }
        }
      }
    }
    return count;
  }
  /**
   * 折れ線からの距離場（と最寄り線分の向き）を reach 以内で求める
   * @param pts
   * @param reach
   * @param capStart
   * @param capEnd
   */
  distanceField(pts: P[], reach: number, capStart: boolean, capEnd: boolean): { dist: Float32Array; dir: Float32Array } {
    const dist = new Float32Array(this.size).fill(Infinity);
    const dir = new Float32Array(this.size);
    // 行き止まり端の先（丸いキャップ）は理想形状に含めない。交差点・継ぎ目側の端は角の丸みとして含める
    const [sx, sy] = pts[0];
    const [ex, ey] = pts[pts.length - 1];
    const s0x = pts[1][0] - sx, s0y = pts[1][1] - sy;
    const e0x = ex - pts[pts.length - 2][0], e0y = ey - pts[pts.length - 2][1];
    /**
     *
     * @param px
     * @param py
     */
    const beyondEnds = (px: number, py: number) =>
      (!capStart && (px - sx) * s0x + (py - sy) * s0y < 0) || (!capEnd && (px - ex) * e0x + (py - ey) * e0y > 0);
    for (let s = 0; s < pts.length - 1; s++) {
      const [ax, ay] = pts[s];
      const [bx, by] = pts[s + 1];
      const dx = bx - ax, dy = by - ay;
      const l2 = dx * dx + dy * dy || 1;
      const ang = Math.atan2(dy, dx);
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - this.b.x0) / CELL));
      const i1 = Math.min(this.cols - 1, Math.floor((Math.max(ax, bx) + reach - this.b.x0) / CELL));
      const j0 = Math.max(0, Math.floor((Math.min(ay, by) - reach - this.b.y0) / CELL));
      const j1 = Math.min(this.rows - 1, Math.floor((Math.max(ay, by) + reach - this.b.y0) / CELL));
      for (let j = j0; j <= j1; j++) {
        const py = this.cy(j);
        for (let i = i0; i <= i1; i++) {
          const px = this.cx(i);
          if (beyondEnds(px, py)) continue;
          const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
          const d = Math.hypot(ax + dx * t - px, ay + dy * t - py);
          const k = j * this.cols + i;
          if (d < dist[k]) {
            dist[k] = d;
            dir[k] = ang;
          }
        }
      }
    }
    return { dist, dir };
  }
}

/**
 * 2方向（無向）の角度差（0〜90°）
 * @param a
 * @param b
 */
function undirectedDiffDeg(a: number, b: number): number {
  let d = Math.abs(a - b) % Math.PI;
  if (d > Math.PI / 2) d = Math.PI - d;
  return (d * 180) / Math.PI;
}

/**
 * 1 ケース分の道路メッシュ出力を計測する
 * @param mesh buildRoadNetworkGeometry の出力（ケース単体で生成したもの）
 * @param nodes ケースのノード
 * @param edges ケースのエッジ
 * @param bounds 計測範囲
 * @returns 指標とヒートマップ用マスク
 */
export function measureRoadPattern(
  mesh: ProceduralRoadMeshData,
  nodes: MapNode[],
  edges: MapEdge[],
  bounds: Bounds,
): { metrics: RoadPatternMetrics; masks: RoadPatternMasks } {
  const g = new Grid(bounds);
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const degree = new Map<string, number>();
  for (const e of edges) {
    degree.set(e.from, (degree.get(e.from) ?? 0) + 1);
    degree.set(e.to, (degree.get(e.to) ?? 0) + 1);
  }

  const road = new Uint8Array(g.size);
  const side = new Uint8Array(g.size);
  const line = new Uint8Array(g.size);
  const triangles = {
    road: g.rasterTriangles(mesh.layer1RoadVertices, road),
    sidewalk: g.rasterTriangles(mesh.layer1SidewalkVertices, side),
    line: g.rasterTriangles(mesh.layer2LineVertices, line),
  };

  const ideal = edges
    .map((e) => {
      const a = nodeMap.get(e.from);
      const b = nodeMap.get(e.to);
      if (!a || !b) return null;
      const hw = IDEAL_ROAD_WIDTH[e.roadProfile] / 2;
      const sw = Math.max(IDEAL_SIDEWALK_WIDTH[e.sidewalkLeft], IDEAL_SIDEWALK_WIDTH[e.sidewalkRight]);
      const pts = idealCenterline(e, a, b);
      const capStart = (degree.get(e.from) ?? 0) >= 2;
      const capEnd = (degree.get(e.to) ?? 0) >= 2;
      return { e, hw, sw, pts, field: g.distanceField(pts, hw + sw + 1, capStart, capEnd) };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const maxHalf = Math.max(0, ...ideal.map((r) => r.hw + r.sw));
  const junctionNodes = nodes.filter((n) => (degree.get(n.id) ?? 0) >= 2);
  /**
   *
   * @param px
   * @param py
   */
  const nearJunction = (px: number, py: number) => junctionNodes.some((n) => Math.hypot(n.x - px, n.y - py) < maxHalf * 2 + 4);

  const holes = new Uint8Array(g.size);
  const sidewalkOnRoad = new Uint8Array(g.size);
  const markingsInJunction = new Uint8Array(g.size);
  const overshoot = new Uint8Array(g.size);
  const sidewalkHoles = new Uint8Array(g.size);
  let nHoles = 0, nSwOnRoad = 0, nMarks = 0, nOver = 0, nOverdraw = 0, nSwHoles = 0;

  for (let j = 0; j < g.rows; j++) {
    for (let i = 0; i < g.cols; i++) {
      const k = j * g.cols + i;
      const inside: number[] = [];
      let nearAny = false;
      let inBand = false;
      for (const r of ideal) {
        const d = r.field.dist[k];
        if (d <= r.hw - TOL) inside.push(r.field.dir[k]);
        if (d <= r.hw + TOL) nearAny = true;
        if (d >= r.hw + TOL && d <= r.hw + r.sw - TOL) inBand = true;
      }
      if (inside.length > 0 && !road[k]) {
        holes[k] = 1;
        nHoles++;
      }
      if (inside.length > 0 && side[k]) {
        sidewalkOnRoad[k] = 1;
        nSwOnRoad++;
      }
      if (line[k] && inside.length >= 2 && inside.some((a) => inside.some((b) => undirectedDiffDeg(a, b) > 20))) {
        markingsInJunction[k] = 1;
        nMarks++;
      }
      if (road[k] && !nearAny && !nearJunction(g.cx(i), g.cy(j))) {
        overshoot[k] = 1;
        nOver++;
      }
      if (road[k] >= 2) nOverdraw++;
      if (inBand && !nearAny && !side[k] && !road[k]) {
        sidewalkHoles[k] = 1;
        nSwHoles++;
      }
    }
  }

  let misplaced = 0;
  const decals = { crosswalk: 0, stopLine: 0 };
  for (const d of mesh.layer3DecalPlacements) {
    if (d.x < bounds.x0 || d.x > bounds.x1 || d.y < bounds.y0 || d.y > bounds.y1) continue;
    if (d.kind === 'crosswalk') decals.crosswalk++;
    else if (d.kind === 'stop_line') decals.stopLine++;
    else continue;
    const i = Math.floor((d.x - bounds.x0) / CELL);
    const j = Math.floor((d.y - bounds.y0) / CELL);
    const k = j * g.cols + i;
    const dirs = ideal.filter((r) => r.field.dist[k] <= r.hw - TOL).map((r) => r.field.dir[k]);
    // 道路外（0 本）、または向きの異なる 2 本以上の道路の重なり（交差点内・他道路上）は誤配置。
    // 直進関係の 2 本の重なり（単路の歩行者横断のノード中心）は正常
    if (dirs.length === 0 || dirs.some((a) => dirs.some((b) => undirectedDiffDeg(a, b) > 20))) misplaced++;
  }

  const a = CELL * CELL;
  /**
   *
   * @param v
   */
  const round = (v: number) => Math.round(v * a * 10) / 10;
  return {
    metrics: {
      triangles,
      decals,
      carriagewayHolesM2: round(nHoles),
      sidewalkOnCarriagewayM2: round(nSwOnRoad),
      markingsInJunctionM2: round(nMarks),
      roadOvershootM2: round(nOver),
      roadOverdrawM2: round(nOverdraw),
      sidewalkHolesM2: round(nSwHoles),
      misplacedDecals: misplaced,
      warnings: mesh.warnings.map((w) => w.code),
    },
    masks: { bounds, cols: g.cols, rows: g.rows, cell: CELL, holes, sidewalkOnRoad, markingsInJunction, overshoot, sidewalkHoles },
  };
}
