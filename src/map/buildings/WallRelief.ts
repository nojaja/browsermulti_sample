/**
 * 壁を奥へ下げ、空いた範囲に立体を置くための共通の形（building_variety §5.1）。
 * 建物の外周は変えないので、当たり判定と影はそのまま使える
 */
import { signedArea } from '../../domain/math/bounds';
import { FRONT_DIRECTION, frontness } from '../../domain/placement/structures/coveredWalls';
import { clipPolygonHalfPlane, outwardEdgeNormal } from '../../domain/placement/structures/PolygonOps';

export type Vec2 = [number, number];
type Vec3 = [number, number, number];

/** 下げる量の、建物の奥行に対する割合の上限 */
const MAX_DEPTH_RATIO = 0.18;
/** これより短い辺は下げない [m] */
const MIN_FRONTAGE = 2.4;

/** 外周の 1 辺 */
export interface Edge {
  a: Vec2;
  b: Vec2;
  normal: Vec2;
  length: number;
}

/** 元の外周と、下げた壁の間の範囲 */
export interface ReliefStrip {
  ring: Vec2[];
  /** 正面の外向きの法線 */
  normal: Vec2;
  /** 奥行 [m] */
  depth: number;
  /** 元の外周に接する正面の辺 */
  fronts: Edge[];
  /** 元の外周に接する端の辺（下げた壁や、隣の範囲との境目は含まない） */
  ends: Edge[];
}

/** 立体を構成する面（凸多角形） */
export interface ReliefFace {
  points: Vec3[];
  /** 塗り方（plain は壁の色に shade を掛けた単色、ほかは壁の柄） */
  kind: 'plain' | 'rail' | 'blind' | 'concrete' | 'sign';
  shade: number;
  /** 面ごとに柄を変える種 */
  seed?: number;
}

/** 辺に沿った箱の範囲 [m] */
export interface BoxRange {
  /** 辺の始点からの距離 */
  from: number;
  to: number;
  zBottom: number;
  zTop: number;
  /** 元の外周からの奥行 */
  near: number;
  far: number;
}

/**
 * 外周の辺を外向きの法線付きで返す
 * @param ring 外周
 * @returns 辺
 */
function edgesOf(ring: readonly Vec2[]): Edge[] {
  const isCcw = signedArea(ring) > 0;
  return ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length];
    return { a, b, normal: outwardEdgeNormal(a, b, isCcw), length: Math.hypot(b[0] - a[0], b[1] - a[1]) };
  });
}

/**
 * 内積
 * @param p ベクトル
 * @param q ベクトル
 * @returns 内積
 */
function dot(p: Vec2, q: Vec2): number {
  return p[0] * q[0] + p[1] * q[1];
}

/**
 * 法線の向きに測った外周の長さ
 * @param ring 外周
 * @param normal 法線
 * @returns 長さ [m]
 */
function extentAlong(ring: readonly Vec2[], normal: Vec2): number {
  const along = ring.map((p) => dot(p, normal));
  return Math.max(...along) - Math.min(...along);
}

/**
 * 辺が、凸な外周の上にあるか
 * @param edge 辺
 * @param outline 外周の辺
 * @returns 外周の上なら true
 */
function isOnOutline(edge: Edge, outline: readonly Edge[]): boolean {
  const middle: Vec2 = [(edge.a[0] + edge.b[0]) / 2, (edge.a[1] + edge.b[1]) / 2];
  return outline.some(({ a, normal }) => Math.abs(dot([middle[0] - a[0], middle[1] - a[1]], normal)) < 1e-6);
}

/**
 * 正面（と背面）の壁を奥へ下げる
 * @param ring 建物の外周
 * @param facingRad 正面の向き
 * @param maxDepth 下げる量の上限 [m]
 * @param frontOnly 背面は下げないか
 * @returns 下げた後の外周と、空いた範囲
 */
export function recessWalls(
  ring: readonly Vec2[],
  facingRad: number,
  maxDepth: number,
  frontOnly = false,
): { wallRing: Vec2[]; strips: ReliefStrip[] } {
  let wallRing: Vec2[] = ring.map(([x, y]) => [x, y]);
  const strips: ReliefStrip[] = [];
  const outline = edgesOf(ring);
  for (const { a, normal, length } of outline) {
    const front = frontness(facingRad, ...normal);
    if (length < MIN_FRONTAGE || (frontOnly ? front : Math.abs(front)) <= FRONT_DIRECTION) continue;
    const depth = Math.min(maxDepth, extentAlong(ring, normal) * MAX_DEPTH_RATIO);
    const [nx, ny] = normal;
    const area = clipPolygonHalfPlane(wallRing, a[0], a[1], -nx, -ny, depth);
    const open = edgesOf(area).filter((edge) => isOnOutline(edge, outline));
    /**
     * 正面の辺か
     * @param edge 辺
     * @returns 正面なら true
     */
    const isFront = (edge: Edge): boolean => dot(edge.normal, normal) > 0.99;
    strips.push({
      ring: area,
      normal,
      depth,
      fronts: open.filter(isFront),
      ends: open.filter((edge) => !isFront(edge)),
    });
    wallRing = clipPolygonHalfPlane(wallRing, a[0], a[1], nx, ny, -depth);
  }
  return { wallRing, strips };
}

/**
 * 辺に沿った縦の面
 * @param a 始点
 * @param b 終点
 * @param zBottom 下端
 * @param zTop 上端
 * @param kind 塗り方
 * @param shade 明るさ
 * @returns 面
 */
export function upright(
  a: Vec2,
  b: Vec2,
  zBottom: number,
  zTop: number,
  kind: ReliefFace['kind'],
  shade = 1,
): ReliefFace {
  return {
    points: [
      [a[0], zBottom, a[1]],
      [b[0], zBottom, b[1]],
      [b[0], zTop, b[1]],
      [a[0], zTop, a[1]],
    ],
    kind,
    shade,
  };
}

/**
 * 水平な面
 * @param ring 外周
 * @param z 高さ
 * @param shade 明るさ
 * @returns 面
 */
export function flat(ring: readonly Vec2[], z: number, shade: number): ReliefFace {
  return { points: ring.map(([x, y]) => [x, z, y]), kind: 'plain', shade };
}

/**
 * 辺の上の点を、建物の内側へ移した点
 * @param edge 辺
 * @param distance 始点からの距離 [m]
 * @param depth 内側への奥行 [m]
 * @returns 点
 */
export function pointAt(edge: Edge, distance: number, depth: number): Vec2 {
  const { a, b, normal, length } = edge;
  const t = distance / length;
  return [a[0] + (b[0] - a[0]) * t - normal[0] * depth, a[1] + (b[1] - a[1]) * t - normal[1] * depth];
}

/**
 * 辺に沿った箱の、手前と両側の面
 * @param edge 辺
 * @param range 範囲
 * @param front 手前の面の塗り方
 * @param sideShade 両側の明るさ
 * @returns 手前・始点側・終点側の面
 */
export function boxFaces(
  edge: Edge,
  range: BoxRange,
  front: Pick<ReliefFace, 'kind' | 'shade' | 'seed'>,
  sideShade: number,
): ReliefFace[] {
  const { from, to, zBottom, zTop, near, far } = range;
  const [nearFrom, nearTo] = [pointAt(edge, from, near), pointAt(edge, to, near)];
  return [
    { ...upright(nearFrom, nearTo, zBottom, zTop, front.kind), ...front },
    upright(pointAt(edge, from, far), nearFrom, zBottom, zTop, 'plain', sideShade),
    upright(nearTo, pointAt(edge, to, far), zBottom, zTop, 'plain', sideShade),
  ];
}

/**
 * 辺に沿った箱の、水平な面
 * @param edge 辺
 * @param range 範囲
 * @param z 高さ
 * @param shade 明るさ
 * @returns 面
 */
export function boxCap(edge: Edge, range: BoxRange, z: number, shade: number): ReliefFace {
  const { from, to, near, far } = range;
  const ring = [pointAt(edge, from, near), pointAt(edge, to, near), pointAt(edge, to, far), pointAt(edge, from, far)];
  return flat(ring, z, shade);
}
