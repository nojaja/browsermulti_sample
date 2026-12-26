/**
 * 地上の道路・歩道・道路脇の斜面が覆う範囲と、その上に出た地面の切り下げ
 * （terrain_elevation_and_road_draping §6.5）
 */
import { type Bounds, boundsInteriorOverlap, pointsBounds, signedArea } from '../math/bounds';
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

/** 覆う範囲の三角形 1 枚 */
interface Cover {
  polygon: Array<[number, number]>;
  bounds: Bounds;
  /** 平面 z = c + gx·x + gy·y */
  c: number;
  gx: number;
  gy: number;
  minZ: number;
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
 * 三角形 1 枚を、平面の式つきで取り出す
 * @param v 頂点の並び
 * @param i 三角形の先頭
 * @returns 三角形（面積がほぼ 0 なら null）
 */
function coverAt(v: Float32Array, i: number): Cover | null {
  const [ax, az, ay, bx, bz, by, cx, cz, cy] = v.subarray(i, i + 9);
  const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  if (Math.abs(det) < MIN_AREA) return null;
  const gx = ((bz - az) * (cy - ay) - (cz - az) * (by - ay)) / det;
  const gy = ((cz - az) * (bx - ax) - (bz - az) * (cx - ax)) / det;
  const polygon: Array<[number, number]> = [
    [ax, ay],
    [bx, by],
    [cx, cy],
  ];
  return { polygon, bounds: pointsBounds(polygon), c: az - gx * ax - gy * ay, gx, gy, minZ: Math.min(az, bz, cz) };
}

/**
 * 覆う面の高さ
 * @param cover 覆う三角形
 * @param v 頂点
 * @returns 頂点の真下（真上）の面の高さ
 */
function coverZ(cover: Cover, v: MeshVertex): number {
  return cover.c + cover.gx * v[0] + cover.gy * v[2];
}

/** 地面の三角形を切り下げる処理 */
class GroundCutter {
  private readonly index: DenseCellIndex;
  /** 同じ三角形を 2 度調べないための印 */
  private readonly seen: Int32Array;
  private stamp = 0;

  /**
   * @param covers 覆う三角形
   */
  constructor(private readonly covers: readonly Cover[]) {
    this.index = buildDenseCellIndex(covers.map((c): CellRange => cellRangeOf(c.bounds, CELL_METERS)));
    this.seen = new Int32Array(covers.length);
  }

  /**
   * 範囲に掛かり、地面がその上に出る可能性のある三角形
   * @param bounds 範囲
   * @param maxZ 地面の最も高い高さ（これより低い所のある三角形だけを返す）
   * @returns 三角形
   */
  private near(bounds: Bounds, maxZ: number): Cover[] {
    const out: Cover[] = [];
    const { gx0, gx1, gy0, gy1 } = cellRangeOf(bounds, CELL_METERS);
    this.stamp++;
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) out.push(...this.unseenAt(gx, gy));
    }
    return out.filter((c) => c.minZ < maxZ && boundsInteriorOverlap(c.bounds, bounds));
  }

  /**
   * 格子の 1 マスの三角形のうち、今回まだ調べていないもの
   * @param gx マスの列
   * @param gy マスの行
   * @yields 三角形
   */
  private *unseenAt(gx: number, gy: number): Generator<Cover> {
    const { index, covers, seen, stamp } = this;
    const cell = denseCellAt(index, gx, gy);
    for (let k = index.cellStart[cell]; k < index.cellEnd[cell]; k++) {
      const item = index.cellItems[k];
      if (seen[item] === stamp) continue;
      seen[item] = stamp;
      yield covers[item];
    }
  }

  /**
   * 三角形 1 枚を切り下げて積む
   * @param triangle 地面の三角形
   * @param keepFloor 下げた地面を残すか
   * @param out 出力先
   */
  cutTriangle(triangle: MeshVertex[], keepFloor: boolean, out: number[]): void {
    const bounds = pointsBounds(triangle.map(([x, , y]): [number, number] => [x, y]));
    const limit = keepFloor ? -NEAR_BELOW : MIN_POKE;
    const maxZ = Math.max(triangle[0][1], triangle[1][1], triangle[2][1]) - limit;
    let pieces: MeshVertex[][] = [triangle];
    for (const cover of this.near(bounds, maxZ)) {
      pieces = pieces.flatMap((piece) => {
        const { outside, inside } = cutByConvex(piece, cover.polygon);
        if (!inside.some((v) => v[1] - coverZ(cover, v) > limit)) return [piece];
        if (keepFloor)
          pushPiece(
            inside.map((v): MeshVertex => [v[0], coverZ(cover, v) - FLOOR_DROP, v[2]]),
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
  const area = Math.abs(signedArea(piece.map(([x, , y]): [number, number] => [x, y])));
  if (area >= MIN_PIECE) pushFan(piece, out);
}

/**
 * 三角形の層から、覆う範囲を作る
 * @param layers 車道・歩道・斜面
 * @returns 覆う範囲
 */
export function createGroundFootprint(layers: readonly CoverLayer[]): GroundFootprint {
  const covers: Cover[] = [];
  const builder = new TriangleGridBuilder();
  for (const { vertices, onGround } of layers) {
    for (let i = 0; i + 9 <= vertices.length; i += 9) {
      if (onGround?.[i / 9] === 0) continue;
      const cover = coverAt(vertices, i);
      if (!cover) continue;
      covers.push(cover);
      builder.add(vertices, i);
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
      if (covers.length === 0) return verts;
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
