import type { ProceduralRoadMeshData } from '../../src/domain/road/roadNetwork';
import type { MapEdge, MapNode, RoadProfileId, SidewalkPatternId } from '../../src/domain/schema/mapSchema';

/**
 * 道路メッシュ出力の破綻計測
 *
 * 生成実装に依存せず「出力メッシュ（ProceduralRoadMeshData）」と「入力グラフから独立に求めた理想中心線」だけで評価する。
 * 修正前後で同じ物差しを当てて比較できるようにするため。
 */

/** 理想形状の判定に使う車道半幅（スキーマ上の規定値） */
export const IDEAL_ROAD_WIDTH: Record<RoadProfileId, number> = {
  R1_1L: 3.5,
  R1_2L: 6.5,
  R2_4L: 13,
  R3_4L_MED: 16,
  R4_6L_MED: 22.5,
};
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
/** 中心線 1 区間のサンプル数の上限（座標が壊れたときに計測が終わらなくなるのを防ぐ） */
const MAX_SAMPLES = 4000;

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
    const n = Math.min(MAX_SAMPLES, Math.max(8, Math.ceil(approx / 0.5)));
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
    const n = Math.min(MAX_SAMPLES, Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.5)));
    for (let k = 1; k <= n; k++) pts.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  return pts;
}

/** 道路端の扱い（行き止まり端の先＝丸いキャップは理想形状に含めない） */
interface EndClip {
  capStart: boolean;
  capEnd: boolean;
  start: P;
  end: P;
  /** 始点・終点での接線（始点は外向きの逆、終点は進行方向） */
  startDir: P;
  endDir: P;
}

/**
 * 点が行き止まり端の先（キャップ側）にあるか
 * @param c 端の扱い
 * @param px 点 X
 * @param py 点 Y
 * @returns 端の先なら true
 */
function beyondEnds(c: EndClip, px: number, py: number): boolean {
  if (!c.capStart && (px - c.start[0]) * c.startDir[0] + (py - c.start[1]) * c.startDir[1] < 0) return true;
  return !c.capEnd && (px - c.end[0]) * c.endDir[0] + (py - c.end[1]) * c.endDir[1] > 0;
}

/** 計測グリッド（0.25m） */
class Grid {
  readonly cols: number;
  readonly rows: number;
  /**
   * @param b 計測範囲
   */
  constructor(readonly b: Bounds) {
    this.cols = Math.ceil((b.x1 - b.x0) / CELL);
    this.rows = Math.ceil((b.y1 - b.y0) / CELL);
  }
  /**
   * @returns セル数
   */
  get size() {
    return this.cols * this.rows;
  }
  /**
   * @param i 列
   * @returns セル中心の X
   */
  cx(i: number) {
    return this.b.x0 + (i + 0.5) * CELL;
  }
  /**
   * @param j 行
   * @returns セル中心の Y
   */
  cy(j: number) {
    return this.b.y0 + (j + 0.5) * CELL;
  }
  /**
   * 範囲の列・行（範囲外は切り詰める）
   * @param x0 最小 X
   * @param x1 最大 X
   * @param y0 最小 Y
   * @param y1 最大 Y
   * @returns 列・行の範囲
   */
  private span(x0: number, x1: number, y0: number, y1: number): { i0: number; i1: number; j0: number; j1: number } {
    return {
      i0: Math.max(0, Math.floor((x0 - this.b.x0) / CELL)),
      i1: Math.min(this.cols - 1, Math.floor((x1 - this.b.x0) / CELL)),
      j0: Math.max(0, Math.floor((y0 - this.b.y0) / CELL)),
      j1: Math.min(this.rows - 1, Math.floor((y1 - this.b.y0) / CELL)),
    };
  }
  /**
   * 三角形 [x,h,y] 配列をラスタライズし、各セルの被覆回数を加算する
   * @param verts 三角形頂点配列
   * @param out セルごとの被覆回数
   * @returns 計測範囲にかかる三角形の数
   */
  rasterTriangles(verts: Float32Array, out: Uint8Array): number {
    let count = 0;
    for (let t = 0; t + 8 < verts.length; t += 9) {
      if (
        this.rasterTriangle([verts[t], verts[t + 2]], [verts[t + 3], verts[t + 5]], [verts[t + 6], verts[t + 8]], out)
      )
        count++;
    }
    return count;
  }
  /**
   * 三角形 1 枚の被覆を加算する
   * @param a 頂点 A
   * @param b 頂点 B
   * @param c 頂点 C
   * @param out セルごとの被覆回数
   * @returns 計測範囲にかかっていれば true
   */
  private rasterTriangle(a: P, b: P, c: P, out: Uint8Array): boolean {
    const minX = Math.min(a[0], b[0], c[0]),
      maxX = Math.max(a[0], b[0], c[0]);
    const minY = Math.min(a[1], b[1], c[1]),
      maxY = Math.max(a[1], b[1], c[1]);
    if (maxX < this.b.x0 || minX > this.b.x1 || maxY < this.b.y0 || minY > this.b.y1) return false;
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < 1e-9) return true;
    const r = this.span(minX, maxX, minY, maxY);
    for (let j = r.j0; j <= r.j1; j++) {
      for (let i = r.i0; i <= r.i1; i++) {
        const px = this.cx(i),
          py = this.cy(j);
        const l1 = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / det;
        const l2 = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / det;
        const k = j * this.cols + i;
        if (l1 >= -1e-6 && l2 >= -1e-6 && 1 - l1 - l2 >= -1e-6 && out[k] < 255) out[k]++;
      }
    }
    return true;
  }
  /**
   * 折れ線からの距離場（と最寄り線分の向き）を reach 以内で求める
   * @param pts 折れ線
   * @param reach 求める距離の上限
   * @param capStart 始点側を角の丸みとして含めるか（交差点・継ぎ目側の端）
   * @param capEnd 終点側を角の丸みとして含めるか
   * @returns 距離場と向き
   */
  distanceField(
    pts: P[],
    reach: number,
    capStart: boolean,
    capEnd: boolean,
  ): { dist: Float32Array; dir: Float32Array } {
    const dist = new Float32Array(this.size).fill(Infinity);
    const dir = new Float32Array(this.size);
    // 行き止まり端の先（丸いキャップ）は理想形状に含めない。交差点・継ぎ目側の端は角の丸みとして含める
    const start = pts[0];
    const end = pts[pts.length - 1];
    const clip: EndClip = {
      capStart,
      capEnd,
      start,
      end,
      startDir: [pts[1][0] - start[0], pts[1][1] - start[1]],
      endDir: [end[0] - pts[pts.length - 2][0], end[1] - pts[pts.length - 2][1]],
    };
    for (let s = 0; s < pts.length - 1; s++) this.fieldSegment(pts[s], pts[s + 1], reach, clip, dist, dir);
    return { dist, dir };
  }
  /**
   * 線分 1 本分の距離場を更新する
   * @param a 始点
   * @param b 終点
   * @param reach 求める距離の上限
   * @param clip 端の扱い
   * @param dist 距離場
   * @param dir 向き
   */
  private fieldSegment(a: P, b: P, reach: number, clip: EndClip, dist: Float32Array, dir: Float32Array): void {
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy || 1;
    const ang = Math.atan2(dy, dx);
    const r = this.span(
      Math.min(a[0], b[0]) - reach,
      Math.max(a[0], b[0]) + reach,
      Math.min(a[1], b[1]) - reach,
      Math.max(a[1], b[1]) + reach,
    );
    for (let j = r.j0; j <= r.j1; j++) {
      for (let i = r.i0; i <= r.i1; i++) {
        const px = this.cx(i),
          py = this.cy(j);
        if (beyondEnds(clip, px, py)) continue;
        const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2));
        const d = Math.hypot(a[0] + dx * t - px, a[1] + dy * t - py);
        const k = j * this.cols + i;
        if (d < dist[k]) {
          dist[k] = d;
          dir[k] = ang;
        }
      }
    }
  }
}

/**
 * 2方向（無向）の角度差（0〜90°）
 * @param a 向き A（rad）
 * @param b 向き B（rad）
 * @returns 角度差（度）
 */
function undirectedDiffDeg(a: number, b: number): number {
  let d = Math.abs(a - b) % Math.PI;
  if (d > Math.PI / 2) d = Math.PI - d;
  return (d * 180) / Math.PI;
}

/**
 * 向きの異なる（20° 超）組を含むか（交差点内・他道路上の判定）
 * @param dirs 向きの列
 * @returns 含むなら true
 */
function hasCrossingDirs(dirs: number[]): boolean {
  return dirs.some((a) => dirs.some((b) => undirectedDiffDeg(a, b) > 20));
}

/** 理想車道 1 本（エッジ・半幅・歩道幅・距離場） */
interface IdealRoad {
  hw: number;
  sw: number;
  field: { dist: Float32Array; dir: Float32Array };
}

/** セルと理想車道の関係 */
interface CellClass {
  /** 理想車道の内側にある車道の向き */
  inside: number[];
  /** どれかの理想車道の縁（± 許容誤差）以内 */
  nearAny: boolean;
  /** どれかの理想歩道帯の内側 */
  inBand: boolean;
}

/**
 * セル数（0.25m 四方）を面積 m²（0.1 単位）へ
 * @param v セル数
 * @returns 面積
 */
function cellsToM2(v: number): number {
  return Math.round(v * CELL * CELL * 10) / 10;
}

/** 1 ケース分の道路メッシュ計測 */
class RoadPatternMeasurement {
  private readonly g: Grid;
  private readonly road: Uint8Array;
  private readonly side: Uint8Array;
  private readonly line: Uint8Array;
  private readonly triangles: RoadPatternMetrics['triangles'];
  private readonly ideal: IdealRoad[];
  private readonly junctionNodes: MapNode[];
  private readonly maxHalf: number;
  readonly masks: RoadPatternMasks;
  private readonly n = { holes: 0, swOnRoad: 0, marks: 0, over: 0, overdraw: 0, swHoles: 0 };

  /**
   * @param mesh 道路メッシュ
   * @param nodes ケースのノード
   * @param edges ケースのエッジ
   * @param bounds 計測範囲
   */
  constructor(
    private readonly mesh: ProceduralRoadMeshData,
    nodes: MapNode[],
    edges: MapEdge[],
    private readonly bounds: Bounds,
  ) {
    const g = new Grid(bounds);
    this.g = g;
    const degree = new Map<string, number>();
    for (const e of edges) {
      degree.set(e.from, (degree.get(e.from) ?? 0) + 1);
      degree.set(e.to, (degree.get(e.to) ?? 0) + 1);
    }
    this.road = new Uint8Array(g.size);
    this.side = new Uint8Array(g.size);
    this.line = new Uint8Array(g.size);
    this.triangles = {
      road: g.rasterTriangles(mesh.layer1RoadVertices, this.road),
      sidewalk: g.rasterTriangles(mesh.layer1SidewalkVertices, this.side),
      line: g.rasterTriangles(mesh.layer2LineVertices, this.line),
    };
    this.ideal = RoadPatternMeasurement.idealRoads(g, nodes, edges, degree);
    this.maxHalf = Math.max(0, ...this.ideal.map((r) => r.hw + r.sw));
    this.junctionNodes = nodes.filter((n) => (degree.get(n.id) ?? 0) >= 2);
    this.masks = {
      bounds,
      cols: g.cols,
      rows: g.rows,
      cell: CELL,
      holes: new Uint8Array(g.size),
      sidewalkOnRoad: new Uint8Array(g.size),
      markingsInJunction: new Uint8Array(g.size),
      overshoot: new Uint8Array(g.size),
      sidewalkHoles: new Uint8Array(g.size),
    };
  }

  /**
   * 入力グラフから独立に求めた理想車道（中心線 ± 規定半幅）と距離場
   * @param g 計測グリッド
   * @param nodes ノード
   * @param edges エッジ
   * @param degree ノードの度数
   * @returns 理想車道
   */
  private static idealRoads(g: Grid, nodes: MapNode[], edges: MapEdge[], degree: Map<string, number>): IdealRoad[] {
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const out: IdealRoad[] = [];
    for (const e of edges) {
      const a = nodeMap.get(e.from);
      const b = nodeMap.get(e.to);
      if (!a || !b) continue;
      const hw = IDEAL_ROAD_WIDTH[e.roadProfile] / 2;
      const sw = Math.max(IDEAL_SIDEWALK_WIDTH[e.sidewalkLeft], IDEAL_SIDEWALK_WIDTH[e.sidewalkRight]);
      const capStart = (degree.get(e.from) ?? 0) >= 2;
      const capEnd = (degree.get(e.to) ?? 0) >= 2;
      out.push({ hw, sw, field: g.distanceField(idealCenterline(e, a, b), hw + sw + 1, capStart, capEnd) });
    }
    return out;
  }

  /**
   * @param px X
   * @param py Y
   * @returns 交差点ノードの近傍なら true
   */
  private nearJunction(px: number, py: number): boolean {
    return this.junctionNodes.some((n) => Math.hypot(n.x - px, n.y - py) < this.maxHalf * 2 + 4);
  }

  /**
   * セルと理想車道の関係
   * @param k セル番号
   * @returns 関係
   */
  private classify(k: number): CellClass {
    const out: CellClass = { inside: [], nearAny: false, inBand: false };
    for (const r of this.ideal) {
      const d = r.field.dist[k];
      if (d <= r.hw - TOL) out.inside.push(r.field.dir[k]);
      if (d <= r.hw + TOL) out.nearAny = true;
      if (d >= r.hw + TOL && d <= r.hw + r.sw - TOL) out.inBand = true;
    }
    return out;
  }

  /**
   * 全セル・全デカールを計測する
   * @returns 指標
   */
  run(): RoadPatternMetrics {
    for (let j = 0; j < this.g.rows; j++) {
      for (let i = 0; i < this.g.cols; i++) this.measureCell(i, j);
    }
    const { misplaced, decals } = this.measureDecals();
    const n = this.n;
    return {
      triangles: this.triangles,
      decals,
      carriagewayHolesM2: cellsToM2(n.holes),
      sidewalkOnCarriagewayM2: cellsToM2(n.swOnRoad),
      markingsInJunctionM2: cellsToM2(n.marks),
      roadOvershootM2: cellsToM2(n.over),
      roadOverdrawM2: cellsToM2(n.overdraw),
      sidewalkHolesM2: cellsToM2(n.swHoles),
      misplacedDecals: misplaced,
      warnings: this.mesh.warnings.map((w) => w.code),
    };
  }

  /**
   * 1 セル分の欠け・歩道の載り・交差点内の区画線・はみ出し・多重描画・歩道欠けを判定する
   * @param i 列
   * @param j 行
   */
  private measureCell(i: number, j: number): void {
    const k = j * this.g.cols + i;
    const c = this.classify(k);
    const m = this.masks;
    if (c.inside.length > 0 && !this.road[k]) this.mark(m.holes, k, 'holes');
    if (c.inside.length > 0 && this.side[k]) this.mark(m.sidewalkOnRoad, k, 'swOnRoad');
    if (this.line[k] && c.inside.length >= 2 && hasCrossingDirs(c.inside)) this.mark(m.markingsInJunction, k, 'marks');
    if (this.road[k]) this.measureRoadCover(i, j, k, c);
    if (c.inBand && !c.nearAny && !this.side[k] && !this.road[k]) this.mark(m.sidewalkHoles, k, 'swHoles');
  }

  /**
   * 車道のあるセル: はみ出し（理想車道・交差点近傍のどちらからも外れる）と多重描画
   * @param i 列
   * @param j 行
   * @param k セル番号
   * @param c セルと理想車道の関係
   */
  private measureRoadCover(i: number, j: number, k: number, c: CellClass): void {
    if (!c.nearAny && !this.nearJunction(this.g.cx(i), this.g.cy(j))) this.mark(this.masks.overshoot, k, 'over');
    if (this.road[k] >= 2) this.n.overdraw++;
  }

  /**
   * マスクを立てて件数を数える
   * @param mask マスク
   * @param k セル番号
   * @param key 件数のキー
   */
  private mark(mask: Uint8Array, k: number, key: 'holes' | 'swOnRoad' | 'marks' | 'over' | 'swHoles'): void {
    mask[k] = 1;
    this.n[key]++;
  }

  /**
   * 横断歩道・停止線の誤配置（道路外、または向きの異なる 2 本以上の道路の重なり）を数える。
   * 直進関係の 2 本の重なり（単路の歩行者横断のノード中心）は正常
   * @returns 誤配置数とデカール数
   */
  private measureDecals(): { misplaced: number; decals: RoadPatternMetrics['decals'] } {
    const b = this.bounds;
    let misplaced = 0;
    const decals = { crosswalk: 0, stopLine: 0 };
    for (const d of this.mesh.layer3DecalPlacements) {
      if (d.x < b.x0 || d.x > b.x1 || d.y < b.y0 || d.y > b.y1) continue;
      if (d.kind === 'crosswalk') decals.crosswalk++;
      else if (d.kind === 'stop_line') decals.stopLine++;
      else continue;
      const k = Math.floor((d.y - b.y0) / CELL) * this.g.cols + Math.floor((d.x - b.x0) / CELL);
      const dirs = this.ideal.filter((r) => r.field.dist[k] <= r.hw - TOL).map((r) => r.field.dir[k]);
      if (dirs.length === 0 || hasCrossingDirs(dirs)) misplaced++;
    }
    return { misplaced, decals };
  }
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
  const m = new RoadPatternMeasurement(mesh, nodes, edges, bounds);
  const metrics = m.run();
  return { metrics, masks: m.masks };
}
