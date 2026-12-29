/**
 * 地上の道路・歩道・道路脇の斜面が覆う範囲と、その上に出た地面の切り下げ
 * （terrain_elevation_and_road_draping §6.5）
 */
import type { Bounds } from '../math/bounds';
import {
  type CellRange,
  type DenseCellIndex,
  buildDenseCellIndex,
  cellRangeOf,
  denseCellAt,
} from '../math/denseCellIndex';
import { type MeshVertex, cutByConvex, pushFan } from '../math/meshCut';
import type { ProceduralRoadMeshData } from './network/NetworkTypes';
import { TriangleGridBuilder, triangleGridHeightAt } from './triangleGrid';

/** 切り分けてできた、これより小さいかけらは捨てる [m²]（これより大きいかけらを捨てると、地面に細いすき間が見える） */
const MIN_PIECE = 0.0003;
/** 空間格子の 1 マス [m] */
const CELL_METERS = 8;
/** これ以下のはみ出しは、同じ高さとみなす [m]（歩道と広場は同じ高さなので、平らな所は切らない） */
const MIN_POKE = 0.0005;
/** 地形は、面の下のこの深さまで近づいたら下げる [m]（ほぼ同じ高さの面は遠目にちらつく。平らな所の車道は地形から 5cm 離れている） */
const NEAR_BELOW = 0.03;
/** 切り下げた地面を、路面からどれだけ下げるか [m]（車道の縁と歩道の段差のすき間から空が見えないように残す） */
const FLOOR_DROP = 0.1;
/** これより小さい三角形は格子に入れない [m²] */
const MIN_AREA = 1e-6;

/** 三角形 1 枚あたりの平面の式の数値の数（z = c + gx·x + gy·y の c, gx, gy） */
const PLANE_STRIDE = 3;
/** 三角形 1 枚あたりの形の数値の数（3 頂点の x, y と、最小 X・最大 X・最小 Y・最大 Y・最も低い高さ） */
const SHAPE_STRIDE = 11;

/**
 * 覆う範囲の三角形（広いマップでは数十万枚になるため、1 枚ずつのオブジェクトにせず型付き配列に詰める）
 * 形の数値はすべて元の頂点（Float32Array）の値そのものなので、Float32Array に入れても丸められない。
 */
interface Covers {
  count: number;
  planes: Float64Array;
  shapes: Float32Array;
}

/** 地上の道路・歩道・斜面が覆う範囲 */
export interface GroundFootprint {
  /**
   * 覆う面の高さ
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 高さ（範囲の外なら null）
   */
  heightAt(x: number, y: number): number | null;
  /**
   * 地面の三角形のうち、覆う面より上に出た部分を切り取る
   * @param verts 地面の三角形（x, 高さ, y を 3 頂点ずつ）
   * @param keepFloor 切り取った所に、面のすぐ下まで下げた地面を残すか
   * @returns 切り取った三角形（出た所が無ければ同じ配列）
   */
  cut(verts: number[], keepFloor: boolean): number[];
}

/** 三角形の頂点の並び */
export interface CoverLayer {
  vertices: Float32Array;
  /** 三角形ごとに、地上の路面なら 1（省略時はすべて地上） */
  onGround?: Uint8Array;
}

/**
 * 三角形 1 枚を、平面の式つきで足す
 * @param covers 足す先
 * @param v 頂点の並び
 * @param i 三角形の先頭
 * @returns 足したら true（面積がほぼ 0 なら足さない）
 */
function addCover(covers: Covers, v: Float32Array, i: number): boolean {
  const ax = v[i];
  const az = v[i + 1];
  const ay = v[i + 2];
  const bx = v[i + 3];
  const bz = v[i + 4];
  const by = v[i + 5];
  const cx = v[i + 6];
  const cz = v[i + 7];
  const cy = v[i + 8];
  const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  if (Math.abs(det) < MIN_AREA) return false;
  const gx = ((bz - az) * (cy - ay) - (cz - az) * (by - ay)) / det;
  const gy = ((cz - az) * (bx - ax) - (bz - az) * (cx - ax)) / det;
  const plane = covers.count * PLANE_STRIDE;
  covers.planes[plane] = az - gx * ax - gy * ay;
  covers.planes[plane + 1] = gx;
  covers.planes[plane + 2] = gy;
  const s = covers.shapes;
  const o = covers.count * SHAPE_STRIDE;
  s[o] = ax;
  s[o + 1] = ay;
  s[o + 2] = bx;
  s[o + 3] = by;
  s[o + 4] = cx;
  s[o + 5] = cy;
  s[o + 6] = Math.min(ax, bx, cx);
  s[o + 7] = Math.max(ax, bx, cx);
  s[o + 8] = Math.min(ay, by, cy);
  s[o + 9] = Math.max(ay, by, cy);
  s[o + 10] = Math.min(az, bz, cz);
  covers.count++;
  return true;
}

/**
 * 三角形の外接矩形
 * @param covers 覆う三角形
 * @param item 三角形の番号
 * @returns 外接矩形
 */
function coverBounds(covers: Covers, item: number): Bounds {
  const { shapes } = covers;
  const o = item * SHAPE_STRIDE;
  return { minX: shapes[o + 6], maxX: shapes[o + 7], minY: shapes[o + 8], maxY: shapes[o + 9] };
}

/**
 * 覆う面の高さ
 * @param planes 平面の式の並び
 * @param item 三角形の番号
 * @param v 頂点
 * @returns 頂点の真下（真上）の面の高さ
 */
function coverZ(planes: Float64Array, item: number, v: MeshVertex): number {
  const o = item * PLANE_STRIDE;
  return planes[o] + planes[o + 1] * v[0] + planes[o + 2] * v[2];
}

/** 地面の三角形を切り下げる処理 */
class GroundCutter {
  private readonly index: DenseCellIndex;
  /** 同じ三角形を 2 度調べないための印 */
  private readonly seen: Int32Array;
  private stamp = 0;
  /** 切る三角形の頂点（使い回す） */
  private readonly clip: Array<[number, number]> = [
    [0, 0],
    [0, 0],
    [0, 0],
  ];

  /**
   * @param covers 覆う三角形
   */
  constructor(private readonly covers: Covers) {
    const ranges = Array.from({ length: covers.count }, (_, item): CellRange =>
      cellRangeOf(coverBounds(covers, item), CELL_METERS),
    );
    this.index = buildDenseCellIndex(ranges);
    this.seen = new Int32Array(covers.count);
  }

  /**
   * 範囲に掛かり、地面がその上に出る可能性のある三角形
   * @param bounds 範囲
   * @param maxZ 地面の最も高い高さ（これより低い所のある三角形だけを返す）
   * @returns 三角形の番号
   */
  private near(bounds: Bounds, maxZ: number): number[] {
    const out: number[] = [];
    const { gx0, gx1, gy0, gy1 } = cellRangeOf(bounds, CELL_METERS);
    this.stamp++;
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) this.collectUnseenAt(gx, gy, bounds, maxZ, out);
    }
    return out;
  }

  /**
   * 格子の 1 マスの三角形のうち、今回まだ調べておらず、範囲に掛かるものを集める
   * @param gx マスの列
   * @param gy マスの行
   * @param bounds 範囲
   * @param maxZ 地面の最も高い高さ
   * @param out 出力先
   */
  private collectUnseenAt(gx: number, gy: number, bounds: Bounds, maxZ: number, out: number[]): void {
    const { index, seen, stamp } = this;
    const { shapes } = this.covers;
    const cell = denseCellAt(index, gx, gy);
    for (let k = index.cellStart[cell]; k < index.cellEnd[cell]; k++) {
      const item = index.cellItems[k];
      if (seen[item] === stamp) continue;
      seen[item] = stamp;
      if (shapes[item * SHAPE_STRIDE + 10] < maxZ && this.overlaps(item, bounds)) out.push(item);
    }
  }

  /**
   * 三角形の外接矩形の内側が、範囲の内側と重なるか
   * @param item 三角形の番号
   * @param b 範囲
   * @returns 重なるなら true
   */
  private overlaps(item: number, b: Bounds): boolean {
    const { shapes } = this.covers;
    const o = item * SHAPE_STRIDE;
    return shapes[o + 6] < b.maxX && b.minX < shapes[o + 7] && shapes[o + 8] < b.maxY && b.minY < shapes[o + 9];
  }

  /**
   * 切る三角形の頂点（次に呼ぶまで有効）
   * @param item 三角形の番号
   * @returns 頂点
   */
  private clipOf(item: number): ReadonlyArray<readonly [number, number]> {
    const { shapes } = this.covers;
    const o = item * SHAPE_STRIDE;
    for (let k = 0; k < 3; k++) {
      this.clip[k][0] = shapes[o + k * 2];
      this.clip[k][1] = shapes[o + k * 2 + 1];
    }
    return this.clip;
  }

  /**
   * 三角形 1 枚を切り下げて積む
   * @param triangle 地面の三角形
   * @param keepFloor 下げた地面を残すか
   * @param out 出力先
   */
  cutTriangle(triangle: MeshVertex[], keepFloor: boolean, out: number[]): void {
    const [a, b, c] = triangle;
    const bounds: Bounds = {
      minX: Math.min(a[0], b[0], c[0]),
      maxX: Math.max(a[0], b[0], c[0]),
      minY: Math.min(a[2], b[2], c[2]),
      maxY: Math.max(a[2], b[2], c[2]),
    };
    const limit = keepFloor ? -NEAR_BELOW : MIN_POKE;
    const maxZ = Math.max(a[1], b[1], c[1]) - limit;
    let pieces: Array<readonly MeshVertex[]> = [triangle];
    const { planes } = this.covers;
    for (const item of this.near(bounds, maxZ)) {
      const clip = this.clipOf(item);
      pieces = pieces.flatMap((piece) => {
        const { outside, inside } = cutByConvex(piece, clip);
        if (!inside.some((v) => v[1] - coverZ(planes, item, v) > limit)) return [piece];
        if (keepFloor)
          pushPiece(
            inside.map((v): MeshVertex => [v[0], coverZ(planes, item, v) - FLOOR_DROP, v[2]]),
            out,
          );
        return outside;
      });
    }
    if (pieces[0] === triangle) pushFan(triangle, out);
    else for (const piece of pieces) pushPiece(piece, out);
  }
}

/**
 * 切り分けたかけらを積む（小さすぎるものは捨てる）
 * @param piece かけら
 * @param out 出力先
 */
function pushPiece(piece: readonly MeshVertex[], out: number[]): void {
  let twice = 0;
  for (let i = 0; i < piece.length; i++) {
    const p = piece[i];
    const q = piece[(i + 1) % piece.length];
    twice += p[0] * q[2] - q[0] * p[2];
  }
  if (Math.abs(twice / 2) >= MIN_PIECE) pushFan(piece, out);
}

/**
 * 三角形の層から、覆う範囲を作る
 * @param layers 車道・歩道・斜面
 * @returns 覆う範囲
 */
export function createGroundFootprint(layers: readonly CoverLayer[]): GroundFootprint {
  const capacity = layers.reduce((n, { vertices }) => n + Math.floor(vertices.length / 9), 0);
  const covers: Covers = {
    count: 0,
    planes: new Float64Array(capacity * PLANE_STRIDE),
    shapes: new Float32Array(capacity * SHAPE_STRIDE),
  };
  const builder = new TriangleGridBuilder();
  for (const { vertices, onGround } of layers) {
    for (let i = 0; i + 9 <= vertices.length; i += 9) {
      if (onGround?.[i / 9] === 0) continue;
      if (addCover(covers, vertices, i)) builder.add(vertices, i);
    }
  }
  const grid = builder.build();
  const cutter = new GroundCutter(covers);
  return {
    /**
     * 覆う面の高さ
     * @param x ワールド X
     * @param y ワールド Y
     * @returns 高さ（範囲の外なら null）
     */
    heightAt: (x, y) => triangleGridHeightAt(grid, x, y),
    /**
     * 覆う面より上に出た地面を切り取る
     * @param verts 地面の三角形
     * @param keepFloor 下げた地面を残すか
     * @returns 切り取った三角形
     */
    cut(verts, keepFloor) {
      if (covers.count === 0) return verts;
      const out: number[] = [];
      for (let i = 0; i < verts.length; i += 9) {
        const triangle = [0, 3, 6].map((k): MeshVertex => [verts[i + k], verts[i + k + 1], verts[i + k + 2]]);
        cutter.cutTriangle(triangle, keepFloor, out);
      }
      return out;
    },
  };
}

const footprintCache = new WeakMap<ProceduralRoadMeshData, GroundFootprint>();

/**
 * 道路網の形状から、覆う範囲を作る（同じ形状には同じものを返す）
 * @param road 道路網の形状
 * @returns 覆う範囲
 */
export function getRoadFootprint(road: ProceduralRoadMeshData): GroundFootprint {
  const hit = footprintCache.get(road);
  if (hit) return hit;
  const footprint = createGroundFootprint([
    { vertices: road.layer1RoadVertices, onGround: road.layer1RoadOnGround },
    { vertices: road.layer1SidewalkVertices, onGround: road.layer1SidewalkOnGround },
    { vertices: road.roadsideSlopeVertices },
  ]);
  footprintCache.set(road, footprint);
  return footprint;
}
