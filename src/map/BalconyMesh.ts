/**
 * 奥行のあるバルコニーの形（building_variety §5.2）
 */
import {
  boxCap,
  boxFaces,
  type Edge,
  flat,
  pointAt,
  recessWalls,
  type ReliefFace,
  type ReliefStrip,
  upright,
  type Vec2,
} from './WallRelief';

/** 窓の壁を下げる量の上限 [m] */
export const BALCONY_DEPTH = 1.2;
/** 手すりの高さ・厚さ、床の厚さ、仕切り板の厚さ [m] */
const RAIL_HEIGHT = 1.15;
const RAIL_THICKNESS = 0.14;
const SLAB_THICKNESS = 0.16;
const DIVIDER_THICKNESS = 0.1;
/** 1 戸分の間口と、仕切り板を立てる間隔 [m, 戸] */
const UNIT_WIDTH = 3;
const UNITS_PER_DIVIDER = 2;

/** 壁の色に掛ける明るさ（奥まった面ほど暗くして、落ち込む影を表す） */
const SHADE = { floor: 0.34, ceiling: 0.2, railTop: 0.86, railInside: 0.3, divider: 0.46 } as const;

/**
 * 正面と背面の壁を奥へ下げ、空いた範囲をバルコニーにする
 * @param ring 建物の外周
 * @param facingRad 正面の向き
 * @returns 下げた後の外周と、バルコニーの範囲
 */
export function recessBalconies(ring: readonly Vec2[], facingRad: number): { wallRing: Vec2[]; strips: ReliefStrip[] } {
  return recessWalls(ring, facingRad, BALCONY_DEPTH);
}

/**
 * 手すり 1 辺分（外面・上面・内面）
 * @param edge 辺
 * @param z 階の下端
 * @returns 面
 */
function railFaces(edge: Edge, z: number): ReliefFace[] {
  const top = z + RAIL_HEIGHT;
  const range = { from: 0, to: edge.length, zBottom: z, zTop: top, near: 0, far: RAIL_THICKNESS };
  const inside: [Vec2, Vec2] = [pointAt(edge, edge.length, RAIL_THICKNESS), pointAt(edge, 0, RAIL_THICKNESS)];
  return [
    upright(edge.a, edge.b, z, top, 'rail'),
    boxCap(edge, range, top, SHADE.railTop),
    upright(...inside, z + SLAB_THICKNESS, top, 'plain', SHADE.railInside),
  ];
}

/**
 * 隣の戸との仕切り板
 * @param edge 正面の辺
 * @param depth バルコニーの奥行 [m]
 * @param z 階の下端
 * @param height 階の高さ [m]
 * @returns 面（1 か所につき手前と両側の 3 枚）
 */
function dividerFaces(edge: Edge, depth: number, z: number, height: number): ReliefFace[] {
  const units = Math.max(1, Math.round(edge.length / UNIT_WIDTH));
  const faces: ReliefFace[] = [];
  for (let unit = UNITS_PER_DIVIDER; unit < units; unit += UNITS_PER_DIVIDER) {
    const from = (edge.length * unit) / units - DIVIDER_THICKNESS / 2;
    const range = {
      from,
      to: from + DIVIDER_THICKNESS,
      zBottom: z + SLAB_THICKNESS,
      zTop: z + height,
      near: RAIL_THICKNESS,
      far: Math.max(RAIL_THICKNESS, depth),
    };
    faces.push(...boxFaces(edge, range, { kind: 'plain', shade: SHADE.railTop }, SHADE.divider));
  }
  return faces;
}

/**
 * バルコニー 1 階分の面
 * @param strip バルコニーの範囲
 * @param z 階の下端
 * @param height 階の高さ [m]
 * @param isBlind 隣の棟に面した、窓のない側面か（外向きの法線で判定する）
 * @returns 面
 */
export function balconyFaces(
  strip: ReliefStrip,
  z: number,
  height: number,
  isBlind: (normal: Vec2) => boolean,
): ReliefFace[] {
  const faces = [flat(strip.ring, z + SLAB_THICKNESS, SHADE.floor), flat(strip.ring, z + height, SHADE.ceiling)];
  for (const edge of [...strip.fronts, ...strip.ends]) {
    if (isBlind(edge.normal)) faces.push(upright(edge.a, edge.b, z, z + height, 'blind'));
    else faces.push(...railFaces(edge, z));
  }
  for (const edge of strip.fronts) faces.push(...dividerFaces(edge, strip.depth, z, height));
  return faces;
}
