import { pointsBounds } from '../math/bounds';
import { cellRangeOf } from '../math/denseCellIndex';
import { closestPointOnSegment, pointInPolygon } from '../math/scalar';
import { TERRAIN_CELL_METERS, TERRAIN_CELLS_PER_CHUNK, type TerrainCell } from '../schema/mapSchema';

/**
 * 地形表面（terrain_elevation_and_road_draping.md §3・§5）
 *
 * セル内は四隅標高の双線形補間を正とする。地上道路の道路帯と重なるサブ区画では、
 * セルの境界フラグを東・南とも「補間」として扱い、崖を道路帯の範囲だけ坂にする。
 */

/** 地形メッシュのサブ格子分割数（1 セル = N×N サブ区画） */
export const TERRAIN_SUBDIVISIONS = 4;
/** サブ区画の 1 辺（m） */
export const SUB_CELL_METERS = TERRAIN_CELL_METERS / TERRAIN_SUBDIVISIONS;
/** サブ区画の半対角線（m）。道路帯との重なり判定の余裕 */
const SUB_HALF_DIAGONAL = (SUB_CELL_METERS * Math.SQRT2) / 2;
/** 崖とみなす標高差（m） */
const CLIFF_EPS = 0.05;

export type Vec2 = [number, number];

/** 道路帯（帯 = 中心線 ± halfWidth、多角形 = 多角形 + margin） */
export type RoadCorridor =
  | { kind: 'band'; sourceId: string; pts: Vec2[]; halfWidth: number }
  | { kind: 'polygon'; sourceId: string; polygon: Vec2[]; margin: number };

/** 道路帯が崖を横切ってスロープ化した箇所（§5.4） */
export interface CliffRamp {
  /** 崖だった境界（上流セルの東 / 南） */
  side: 'east' | 'south';
  /** 上流セル（崖のフラグを持つセル）の列 / 行。境界に沿う方向は中点の属するセル */
  cellX: number;
  cellY: number;
  /** スロープ化した境界区間の中点 */
  x: number;
  y: number;
  /** 崖の段差（m） */
  dropMeters: number;
  /** スロープの勾配（段差 ÷ 25m） */
  grade: number;
  /** スロープ化の原因になった道路帯（エッジ / ノード ID） */
  sourceIds: string[];
}

export interface TerrainEvaluation {
  z: number;
  slopeRadians: number;
  isCliffEdge: boolean;
}

/** 地形表面 */
export interface TerrainSurface {
  /** セルの列数・行数 */
  readonly cols: number;
  readonly rows: number;
  /** 地形表面の標高（双線形。崖のスロープ化を反映） */
  heightAt(x: number, y: number): number;
  /** 標高・勾配・崖判定 */
  evaluate(x: number, y: number): TerrainEvaluation;
  /** 地形メッシュ（サブ区画の 2 三角形）の上面の高さ */
  meshHeightAt(x: number, y: number): number;
  /** サブ区画の四隅の高さ [北西, 北東, 南西, 南東]（範囲外は端の値で延長） */
  subQuadCorners(sx: number, sy: number): [number, number, number, number];
  /** サブ区画がスロープ化区画か */
  isRamp(sx: number, sy: number): boolean;
  /** セルが平面（ねじれ 0 かつスロープ化区画を含まない）か。平面のセルは地形メッシュで 2 三角形にまとめる */
  isPlanarCell(rx: number, ry: number): boolean;
  /**
   * 矩形範囲（サブ区画単位）の地形メッシュが 1 枚の平面なら、その平面 z = c + gx·x + gy·y を返す（平面でなければ null）
   */
  planeOver(sx0: number, sy0: number, sx1: number, sy1: number): TerrainPlane | null;
  /** 崖のスロープ化の一覧 */
  readonly cliffRamps: CliffRamp[];
}

/** 平面 z = c + gx·x + gy·y */
export interface TerrainPlane {
  c: number;
  gx: number;
  gy: number;
}

/** 平面が一致するとみなす誤差 */
const PLANE_EPS = 1e-6;

export interface TerrainSurfaceInput {
  cells: TerrainCell[];
  chunksX: number;
  corridors?: RoadCorridor[];
}

/**
 * 道路帯の芯（中心線 / 多角形）からの距離
 * @param c 道路帯
 * @param px 点 X
 * @param py 点 Y
 * @returns 距離
 */
function corridorDistance(c: RoadCorridor, px: number, py: number): number {
  if (c.kind === 'polygon' && pointInPolygon(px, py, c.polygon)) return 0;
  const pts = c.kind === 'band' ? c.pts : c.polygon;
  // 1 点だけの帯は、長さ 0 の線分とみなす
  const n = c.kind === 'band' ? Math.max(1, pts.length - 1) : pts.length;
  let d = Infinity;
  for (let i = 0; i < n; i++) {
    const [q0, q1] = [pts[i], pts[(i + 1) % pts.length]];
    d = Math.min(d, closestPointOnSegment(px, py, q0[0], q0[1], q1[0], q1[1]).dist);
  }
  return d;
}

/** スロープ化区画（サブ区画番号 → 原因の道路帯 ID） */
class RampMask {
  readonly sources = new Map<number, string[]>();
  /** スロープ化区画のビットマップ（1: スロープ化）。接地高さの問い合わせで Map を引かずに済ませる */
  private readonly bits: Uint8Array;
  /**
   * @param subCols サブ格子の列数
   * @param subRows サブ格子の行数
   */
  constructor(
    private readonly subCols: number,
    private readonly subRows: number,
  ) {
    this.bits = new Uint8Array(subCols * subRows);
  }
  /**
   * 道路帯の外接矩形（余裕込み）に入るサブ区画の範囲
   * @param pts 道路帯の芯の点列
   * @param reach 余裕（m）
   * @returns サブ区画の列・行の範囲
   */
  private range(pts: Vec2[], reach: number): { sx0: number; sx1: number; sy0: number; sy1: number } {
    const b = pointsBounds(pts);
    const r = cellRangeOf(
      { minX: b.minX - reach, maxX: b.maxX + reach, minY: b.minY - reach, maxY: b.maxY + reach },
      SUB_CELL_METERS,
    );
    return {
      sx0: Math.max(0, r.gx0),
      sx1: Math.min(this.subCols - 1, r.gx1),
      sy0: Math.max(0, r.gy0),
      sy1: Math.min(this.subRows - 1, r.gy1),
    };
  }
  /**
   * 道路帯と重なるサブ区画を記録する（サブ区画の中心から道路帯までの距離が半対角線以下, §5.2）
   * @param c 道路帯
   */
  add(c: RoadCorridor): void {
    const pts = c.kind === 'band' ? c.pts : c.polygon;
    const reach = (c.kind === 'band' ? c.halfWidth : c.margin) + SUB_HALF_DIAGONAL;
    const r = this.range(pts, reach);
    for (let sy = r.sy0; sy <= r.sy1; sy++) {
      for (let sx = r.sx0; sx <= r.sx1; sx++) {
        if (corridorDistance(c, (sx + 0.5) * SUB_CELL_METERS, (sy + 0.5) * SUB_CELL_METERS) <= reach) {
          this.mark(sy * this.subCols + sx, c.sourceId);
        }
      }
    }
  }
  /**
   * @param k サブ区画番号
   * @param sourceId 道路帯 ID
   */
  private mark(k: number, sourceId: string): void {
    this.bits[k] = 1;
    const list = this.sources.get(k);
    if (!list) this.sources.set(k, [sourceId]);
    else if (!list.includes(sourceId)) list.push(sourceId);
  }
  /**
   * @param sx サブ区画の列
   * @param sy サブ区画の行
   * @returns スロープ化区画なら true
   */
  has(sx: number, sy: number): boolean {
    // 行が範囲外なら番号もビットマップの外になるので、列だけを確かめる
    return sx >= 0 && sx < this.subCols && this.bits[sy * this.subCols + sx] === 1;
  }
}

/** 崖スロープ化の境界区間（集約前） */
interface RampPiece {
  side: 'east' | 'south';
  line: number;
  t0: number;
  t1: number;
  cell: number;
  drop: number;
  sources: string[];
}

/**
 * 境界区間の並び順（向き → 崖線の座標 → 区間の始まり）
 * @param a 区間 A
 * @param b 区間 B
 * @returns 比較値
 */
function comparePieces(a: RampPiece, b: RampPiece): number {
  if (a.side !== b.side) return a.side < b.side ? -1 : 1;
  if (a.line !== b.line) return a.line - b.line;
  return a.t0 - b.t0;
}

/**
 * まとめた境界区間を崖スロープ化の記録へ
 * @param p 境界区間
 * @returns 崖スロープ化
 */
function toCliffRamp(p: RampPiece): CliffRamp {
  const mid = (p.t0 + p.t1) / 2;
  const along = Math.floor(mid / TERRAIN_CELL_METERS);
  const east = p.side === 'east';
  return {
    side: p.side,
    cellX: east ? p.cell : along,
    cellY: east ? along : p.cell,
    x: east ? p.line : mid,
    y: east ? mid : p.line,
    dropMeters: p.drop,
    grade: p.drop / TERRAIN_CELL_METERS,
    sourceIds: [...p.sources].sort(),
  };
}

/**
 * 境界区間を「同じ崖線・連続する区間」ごとにまとめる
 * @param pieces 境界区間
 * @returns 崖スロープ化の一覧
 */
function mergeRampPieces(pieces: RampPiece[]): CliffRamp[] {
  const merged: RampPiece[] = [];
  for (const p of [...pieces].sort(comparePieces)) {
    const cur = merged[merged.length - 1];
    if (cur && continues(cur, p)) absorb(cur, p);
    else merged.push({ ...p, sources: [...p.sources] });
  }
  return merged.map(toCliffRamp);
}

/**
 * p が cur と同じ崖線上で途切れずに続くか
 * @param cur まとめ中の区間
 * @param p 次の区間
 * @returns 続くなら true
 */
function continues(cur: RampPiece, p: RampPiece): boolean {
  return cur.side === p.side && cur.line === p.line && Math.abs(cur.t1 - p.t0) < 1e-6;
}

/**
 * p を cur へ取り込む
 * @param cur まとめ中の区間
 * @param p 次の区間
 */
function absorb(cur: RampPiece, p: RampPiece): void {
  cur.t1 = p.t1;
  cur.drop = Math.max(cur.drop, p.drop);
  for (const id of p.sources) if (!cur.sources.includes(id)) cur.sources.push(id);
}

/** セルの四隅の標高と実効境界フラグ */
interface CellCorners {
  z00: number;
  z10: number;
  z01: number;
  z11: number;
  east: boolean;
  south: boolean;
}

/**
 * 双線形補間
 * @param k 四隅の標高
 * @param u セル内の x（0〜1）
 * @param v セル内の y（0〜1）
 * @returns 標高
 */
function bilinear(k: CellCorners, u: number, v: number): number {
  return (k.z00 * (1 - u) + k.z10 * u) * (1 - v) + (k.z01 * (1 - u) + k.z11 * u) * v;
}

/** セル東境界が補間スロープ有効であることを示すフラグ */
const EDGE_FLAG_EAST = 1;
/** セル南境界が補間スロープ有効であることを示すフラグ */
const EDGE_FLAG_SOUTH = 2;

/** 四隅の高さを覚えておくサブ区画の数（2 のべき乗。番号の下位ビットが同じ区画は同じ場所を使い回す） */
const QUAD_CACHE_SIZE = 4096;

/** 25m 地形グリッド + 崖のスロープ化による地形表面 */
class GridTerrainSurface implements TerrainSurface {
  readonly cols: number;
  readonly rows: number;
  readonly cliffRamps: CliffRamp[];
  private readonly subCols: number;
  private readonly subRows: number;
  private readonly mask: RampMask;
  /** セルごとの実効境界フラグ（EDGE_FLAG_EAST / EDGE_FLAG_SOUTH）。meshHeightAt で隣接セルを毎回引かないため */
  private readonly edgeFlags: Uint8Array;
  /** 四隅の高さを覚えているサブ区画の番号（覚えていなければ -1。番号の下位ビットで置き場所を決める） */
  private readonly quadTags = new Int32Array(QUAD_CACHE_SIZE).fill(-1);
  /** 覚えているサブ区画の四隅の高さ [北西, 北東, 南西, 南東]（セルは生成後に書き換えない前提） */
  private readonly quadHeights = new Float64Array(QUAD_CACHE_SIZE * 4);
  /** locate・corners の結果の入れ物（1 点ごとに作り直さない） */
  private readonly located: { k: CellCorners; u: number; v: number } = {
    k: { z00: 0, z10: 0, z01: 0, z11: 0, east: false, south: false },
    u: 0,
    v: 0,
  };

  /**
   * @param cells 地形セル
   * @param chunksX 横チャンク数
   * @param corridors 道路帯
   */
  constructor(
    private readonly cells: TerrainCell[],
    chunksX: number,
    corridors: RoadCorridor[],
  ) {
    this.cols = chunksX * TERRAIN_CELLS_PER_CHUNK;
    if (this.cols <= 0 || cells.length === 0) throw new Error('buildTerrainSurface: invalid terrain grid');
    this.rows = Math.floor(cells.length / this.cols);
    this.subCols = this.cols * TERRAIN_SUBDIVISIONS;
    this.subRows = this.rows * TERRAIN_SUBDIVISIONS;
    this.mask = new RampMask(this.subCols, this.subRows);
    for (const c of corridors) this.mask.add(c);
    this.edgeFlags = this.buildEdgeFlags();
    this.cliffRamps = mergeRampPieces(this.collectRampPieces());
  }

  /**
   * 全セルの東・南境界が補間スロープ有効かを事前計算する（セルは生成後に書き換えない前提。崖スロープ化と同じ）
   * @returns セルごとの境界フラグ
   */
  private buildEdgeFlags(): Uint8Array {
    const flags = new Uint8Array(this.cols * this.rows);
    for (const k of flags.keys()) {
      const rx = k % this.cols;
      const ry = Math.floor(k / this.cols);
      const east = this.isEastEdgeSlope(rx, ry) ? EDGE_FLAG_EAST : 0;
      const south = this.isSouthEdgeSlope(rx, ry) ? EDGE_FLAG_SOUTH : 0;
      flags[k] = east | south;
    }
    return flags;
  }

  /**
   * 範囲外は端のセルで代用するセル参照
   * @param rx セル列
   * @param ry セル行
   * @returns 地形セル
   */
  private cellAt(rx: number, ry: number): TerrainCell {
    return this.cells[Math.max(0, Math.min(this.rows - 1, ry)) * this.cols + Math.max(0, Math.min(this.cols - 1, rx))];
  }

  /**
   * セル東境界が補間スロープ有効か判定する
   * @param rx セル列
   * @param ry セル行
   * @returns 有効な場合 true
   */
  private isEastEdgeSlope(rx: number, ry: number): boolean {
    return this.cellAt(rx, ry).slopeEast && (this.cellAt(rx + 1, ry).slopeWest ?? true);
  }

  /**
   * セル南境界が補間スロープ有効か判定する
   * @param rx セル列
   * @param ry セル行
   * @returns 有効な場合 true
   */
  private isSouthEdgeSlope(rx: number, ry: number): boolean {
    return this.cellAt(rx, ry).slopeSouth && (this.cellAt(rx, ry + 1).slopeNorth ?? true);
  }

  /**
   * セルの四隅の標高（§3.1）。ramp なら東・南の境界を補間として扱う
   * マップの生成中に数百万回呼ばれるため、結果の入れ物は使い回す（次の呼び出しまでに読み取る）。
   * @param rx セル列
   * @param ry セル行
   * @param ramp スロープ化区画か
   * @returns 四隅の標高と実効フラグ
   */
  private corners(rx: number, ry: number, ramp: boolean): CellCorners {
    const c = this.cellAt(rx, ry);
    const east = ramp || this.isEastEdgeSlope(rx, ry);
    const south = ramp || this.isSouthEdgeSlope(rx, ry);
    const z00 = c.z;
    const k = this.located.k;
    k.z00 = z00;
    k.z10 = east ? this.cellAt(rx + 1, ry).z : z00;
    k.z01 = south ? this.cellAt(rx, ry + 1).z : z00;
    k.z11 = east && south ? this.cellAt(rx + 1, ry + 1).z : z00;
    k.east = east;
    k.south = south;
    return k;
  }

  /**
   * 位置のセル・局所座標・スロープ化区画か（範囲外は端へ寄せる。evaluateTerrainElevation と同じ）
   * @param x ワールド X
   * @param y ワールド Y
   * @returns セルの四隅と局所座標（使い回しのため、次の呼び出しまでに読み取る）
   */
  private locate(x: number, y: number): Readonly<{ k: CellCorners; u: number; v: number }> {
    const gx = Math.max(0, Math.min(this.cols - 1e-6, x / TERRAIN_CELL_METERS));
    const gy = Math.max(0, Math.min(this.rows - 1e-6, y / TERRAIN_CELL_METERS));
    const rx = Math.floor(gx);
    const ry = Math.floor(gy);
    const sx = Math.min(this.subCols - 1, Math.floor(gx * TERRAIN_SUBDIVISIONS));
    const sy = Math.min(this.subRows - 1, Math.floor(gy * TERRAIN_SUBDIVISIONS));
    this.corners(rx, ry, this.mask.has(sx, sy));
    this.located.u = gx - rx;
    this.located.v = gy - ry;
    return this.located;
  }

  /**
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 標高
   */
  heightAt(x: number, y: number): number {
    const l = this.locate(x, y);
    return bilinear(l.k, l.u, l.v);
  }

  /**
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 標高・勾配・崖判定
   */
  evaluate(x: number, y: number): TerrainEvaluation {
    const { k, u, v } = this.locate(x, y);
    const dzDx = (k.z10 - k.z00) / TERRAIN_CELL_METERS;
    const dzDy = (k.z01 - k.z00) / TERRAIN_CELL_METERS;
    return { z: bilinear(k, u, v), slopeRadians: Math.atan(Math.hypot(dzDx, dzDy)), isCliffEdge: !k.east || !k.south };
  }

  /**
   * 範囲外サブ区画 (sx, sy) の四隅の標高 [北西, 北東, 南西, 南東] を返す
   * @param sx サブ区画列
   * @param sy サブ区画行
   * @returns [nw, ne, sw, se]
   */
  private outOfBoundsSubCorners(sx: number, sy: number): [number, number, number, number] {
    const x0 = sx * SUB_CELL_METERS;
    const y0 = sy * SUB_CELL_METERS;
    const x1 = x0 + SUB_CELL_METERS;
    const y1 = y0 + SUB_CELL_METERS;
    return [this.heightAt(x0, y0), this.heightAt(x1, y0), this.heightAt(x0, y1), this.heightAt(x1, y1)];
  }

  /**
   * @param sx サブ区画の列
   * @param sy サブ区画の行
   * @returns [北西, 北東, 南西, 南東]
   */
  subQuadCorners(sx: number, sy: number): [number, number, number, number] {
    if (sx < 0 || sy < 0 || sx >= this.subCols || sy >= this.subRows) {
      return this.outOfBoundsSubCorners(sx, sy);
    }
    const rx = Math.floor(sx / TERRAIN_SUBDIVISIONS);
    const ry = Math.floor(sy / TERRAIN_SUBDIVISIONS);
    const k = this.corners(rx, ry, this.mask.has(sx, sy));
    const u0 = (sx - rx * TERRAIN_SUBDIVISIONS) / TERRAIN_SUBDIVISIONS;
    const v0 = (sy - ry * TERRAIN_SUBDIVISIONS) / TERRAIN_SUBDIVISIONS;
    const u1 = u0 + 1 / TERRAIN_SUBDIVISIONS;
    const v1 = v0 + 1 / TERRAIN_SUBDIVISIONS;
    return [bilinear(k, u0, v0), bilinear(k, u1, v0), bilinear(k, u0, v1), bilinear(k, u1, v1)];
  }

  /**
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 地形メッシュ上面の高さ
   */
  meshHeightAt(x: number, y: number): number {
    const fx0 = x / SUB_CELL_METERS;
    const fy0 = y / SUB_CELL_METERS;
    const sx = Math.floor(fx0);
    const sy = Math.floor(fy0);
    const fx = fx0 - sx;
    const fy = fy0 - sy;
    if (sx < 0 || sy < 0 || sx >= this.subCols || sy >= this.subRows) {
      // 端の高さを外へ延ばすので、外側の向きには傾かず、2 三角形は必ず同じ平面になる
      const [nw, ne, sw] = this.outOfBoundsSubCorners(sx, sy);
      return nw + (ne - nw) * fx + (sw - nw) * fy;
    }
    const quad = sy * this.subCols + sx;
    const slot = quad & (QUAD_CACHE_SIZE - 1);
    const o = slot * 4;
    const h = this.quadHeights;
    if (this.quadTags[slot] !== quad) {
      this.computeQuadHeights(sx, sy, o);
      this.quadTags[slot] = quad;
    }
    const nw = h[o];
    const se = h[o + 3];
    // 北西-南東の対角線で分けた 2 三角形（地形メッシュと同じ）
    if (fy <= fx) {
      const ne = h[o + 1];
      return nw + (ne - nw) * fx + (se - ne) * fy;
    }
    const sw = h[o + 2];
    return nw + (sw - nw) * fy + (se - sw) * fx;
  }

  /**
   * 範囲内のサブ区画の四隅の高さを求めて quadHeights へ書く
   * @param sx サブ区画の列
   * @param sy サブ区画の行
   * @param o 書き込み先の先頭
   */
  private computeQuadHeights(sx: number, sy: number, o: number): void {
    const rx = Math.floor(sx / TERRAIN_SUBDIVISIONS);
    const ry = Math.floor(sy / TERRAIN_SUBDIVISIONS);
    const c = this.cellAt(rx, ry);
    const ramp = this.mask.has(sx, sy);
    const edge = this.edgeFlags[ry * this.cols + rx];
    const east = ramp || (edge & EDGE_FLAG_EAST) !== 0;
    const south = ramp || (edge & EDGE_FLAG_SOUTH) !== 0;
    const z00 = c.z;
    const z10 = east ? this.cellAt(rx + 1, ry).z : z00;
    const z01 = south ? this.cellAt(rx, ry + 1).z : z00;
    const z11 = east && south ? this.cellAt(rx + 1, ry + 1).z : z00;
    const invSub = 1 / TERRAIN_SUBDIVISIONS;
    const u0 = (sx - rx * TERRAIN_SUBDIVISIONS) * invSub;
    const v0 = (sy - ry * TERRAIN_SUBDIVISIONS) * invSub;
    const u1 = u0 + invSub;
    const v1 = v0 + invSub;
    const h = this.quadHeights;
    h[o] = z00 * (1 - u0) * (1 - v0) + z10 * u0 * (1 - v0) + z01 * (1 - u0) * v0 + z11 * u0 * v0;
    h[o + 1] = z00 * (1 - u1) * (1 - v0) + z10 * u1 * (1 - v0) + z01 * (1 - u1) * v0 + z11 * u1 * v0;
    h[o + 2] = z00 * (1 - u0) * (1 - v1) + z10 * u0 * (1 - v1) + z01 * (1 - u0) * v1 + z11 * u0 * v1;
    h[o + 3] = z00 * (1 - u1) * (1 - v1) + z10 * u1 * (1 - v1) + z01 * (1 - u1) * v1 + z11 * u1 * v1;
  }

  /**
   * @param sx サブ区画の列
   * @param sy サブ区画の行
   * @returns スロープ化区画なら true
   */
  isRamp(sx: number, sy: number): boolean {
    return this.mask.has(sx, sy);
  }

  /**
   * @param rx セル列
   * @param ry セル行
   * @returns 平面のセルなら true
   */
  isPlanarCell(rx: number, ry: number): boolean {
    for (let k = 0; k < TERRAIN_SUBDIVISIONS * TERRAIN_SUBDIVISIONS; k++) {
      if (
        this.mask.has(
          rx * TERRAIN_SUBDIVISIONS + (k % TERRAIN_SUBDIVISIONS),
          ry * TERRAIN_SUBDIVISIONS + Math.floor(k / TERRAIN_SUBDIVISIONS),
        )
      )
        return false;
    }
    const c = this.corners(rx, ry, false);
    return Math.abs(c.z00 + c.z11 - c.z10 - c.z01) < PLANE_EPS;
  }

  /**
   * サブ区画の 2 三角形が同じ平面ならその平面
   * @param sx サブ区画の列
   * @param sy サブ区画の行
   * @returns 平面（2 三角形が折れていれば null）
   */
  private subQuadPlane(sx: number, sy: number): TerrainPlane | null {
    const [nw, ne, sw, se] = this.subQuadCorners(sx, sy);
    if (Math.abs(nw + se - ne - sw) >= PLANE_EPS) return null;
    const gx = (ne - nw) / SUB_CELL_METERS;
    const gy = (sw - nw) / SUB_CELL_METERS;
    return { c: nw - gx * sx * SUB_CELL_METERS - gy * sy * SUB_CELL_METERS, gx, gy };
  }

  /**
   * @param sx0 サブ区画の列（始）
   * @param sy0 サブ区画の行（始）
   * @param sx1 サブ区画の列（終）
   * @param sy1 サブ区画の行（終）
   * @returns 平面（範囲内で折れていれば null）
   */
  planeOver(sx0: number, sy0: number, sx1: number, sy1: number): TerrainPlane | null {
    const first = this.subQuadPlane(sx0, sy0);
    if (!first) return null;
    for (let sy = sy0; sy <= sy1; sy++) {
      for (let sx = sx0; sx <= sx1; sx++) {
        const p = this.subQuadPlane(sx, sy);
        if (
          !p ||
          Math.abs(p.c - first.c) >= PLANE_EPS ||
          Math.abs(p.gx - first.gx) >= PLANE_EPS ||
          Math.abs(p.gy - first.gy) >= PLANE_EPS
        )
          return null;
      }
    }
    return first;
  }

  /**
   * 崖の境界に接するスロープ化区画を、境界区間として集める
   * @returns 境界区間
   */
  private collectRampPieces(): RampPiece[] {
    const pieces: RampPiece[] = [];
    for (const [k, sources] of this.mask.sources) {
      const sx = k % this.subCols;
      const sy = Math.floor(k / this.subCols);
      const east = this.rampPiece('east', sx, sy, sources);
      const south = this.rampPiece('south', sx, sy, sources);
      if (east) pieces.push(east);
      if (south) pieces.push(south);
    }
    return pieces;
  }

  /**
   * サブ区画がセルの東端（南端）列にあり、その境界が段差のある崖なら境界区間を返す
   * @param side 境界の向き
   * @param sx サブ区画の列
   * @param sy サブ区画の行
   * @param sources 原因の道路帯
   * @returns 境界区間（該当しなければ null）
   */
  private rampPiece(side: 'east' | 'south', sx: number, sy: number, sources: string[]): RampPiece | null {
    const rx = Math.floor(sx / TERRAIN_SUBDIVISIONS);
    const ry = Math.floor(sy / TERRAIN_SUBDIVISIONS);
    const c = this.cellAt(rx, ry);
    const east = side === 'east';
    const edgeIndex = east ? sx : sy;
    if (edgeIndex % TERRAIN_SUBDIVISIONS !== TERRAIN_SUBDIVISIONS - 1) return null;
    if (east ? this.isEastEdgeSlope(rx, ry) : this.isSouthEdgeSlope(rx, ry)) return null;
    // マップの端の外は端のセルで代用されるので、段差は 0 になる
    const drop = Math.abs((east ? this.cellAt(rx + 1, ry) : this.cellAt(rx, ry + 1)).z - c.z);
    if (drop <= CLIFF_EPS) return null;
    const t = east ? sy : sx;
    return {
      side,
      line: ((east ? rx : ry) + 1) * TERRAIN_CELL_METERS,
      t0: t * SUB_CELL_METERS,
      t1: (t + 1) * SUB_CELL_METERS,
      cell: east ? rx : ry,
      drop,
      sources,
    };
  }
}

/**
 * 地形表面を構築する
 * @param input 地形セル・横チャンク数・道路帯（省略時は崖のスロープ化なし）
 * @returns 地形表面
 */
export function buildTerrainSurface(input: TerrainSurfaceInput): TerrainSurface {
  return new GridTerrainSurface(input.cells, input.chunksX, input.corridors ?? []);
}
