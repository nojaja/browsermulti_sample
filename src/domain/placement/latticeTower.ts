import type { ShadowCaster } from './projectedShadow';
/**
 * 赤白の鉄塔（roppongi_plateau_map §6.2 の lattice_tower）
 *
 * 細い鋼材と展望台だけでできているため建物とは別に扱い、4 本の脚だけが当たり判定を持つ。脚の間は車で通れる。
 */
import type { Vec3 } from './rooftopMesh';
import type { BuildingCollisionPart, LatticeTowerDescriptor, Vec2 } from './structures/StructureTypes';

/** 鋼材 1 本 */
export interface LatticeMember {
  from: Vec3;
  to: Vec3;
  /** 太さ [m] */
  width: number;
  colorHex: number;
}

/** 展望台などの箱（平面は塔と同じ向きの正方形） */
export interface LatticeDeck {
  half: number;
  z0: number;
  z1: number;
  colorHex: number;
}

/** 航空標識の色（インターナショナルオレンジと白） */
const ORANGE = 0xe2491f;
const WHITE = 0xf3f1ec;
/** 高さの割合と、底面の半幅に対する半幅の割合（裾が広がる曲線） */
const PROFILE: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [0.1, 0.76],
  [0.2, 0.56],
  [0.3, 0.41],
  [0.42, 0.29],
  [0.55, 0.2],
  [0.68, 0.13],
  [0.78, 0.09],
  [0.86, 0.04],
  [1, 0.012],
];
/** 脚の上端（最初の水平材）の段。ここまでが当たり判定を持つ */
const LEG_LEVEL = 1;
/** 筋かいを入れる最後の段（その上はアンテナ） */
const BRACED_LEVELS = 7;
/** 主な柱・筋かいの太さの、底面の幅に対する割合と下限 [m] */
const CHORD_RATIO = 0.032;
const BRACE_RATIO = 0.016;
const MIN_WIDTH = 0.35;
/** 脚の当たり判定の一辺の、底面の幅に対する割合と下限 [m] */
const LEG_RATIO = 0.09;
const LEG_MIN = 2;
/** 展望台の下端・上端の高さの割合と、半幅の割合 */
const DECKS: ReadonlyArray<{ from: number; to: number; half: number }> = [
  { from: 0.42, to: 0.47, half: 0.36 },
  { from: 0.68, to: 0.7, half: 0.17 },
];

/** 塔の四隅の向き（外周の順） */
const CORNERS: ReadonlyArray<readonly [number, number]> = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
];

/**
 * 塔の中心と向きを基準にした点を、ワールドの点にする
 * @param tower 塔
 * @param u 塔の横方向 [m]
 * @param v 塔の縦方向 [m]
 * @returns ワールドの点
 */
function toWorld(tower: LatticeTowerDescriptor, u: number, v: number): Vec2 {
  const [cos, sin] = [Math.cos(tower.rotationRad), Math.sin(tower.rotationRad)];
  return [tower.x + u * cos - v * sin, tower.y + u * sin + v * cos];
}

/**
 * 段ごとの四隅の位置
 * @param tower 塔
 * @returns 段ごとの、四隅の点 [x, 高さ, y]
 */
function levelCorners(tower: LatticeTowerDescriptor): Vec3[][] {
  return PROFILE.map(([ratio, spread]) => {
    const z = ratio === 0 ? tower.minZ : tower.baseZ + ratio * tower.height;
    const half = (tower.size / 2) * spread;
    return CORNERS.map(([sx, sy]): Vec3 => {
      const [x, y] = toWorld(tower, sx * half, sy * half);
      return [x, z, y];
    });
  });
}

/**
 * 塔を作る鋼材（段ごとに柱・水平材・筋かい）
 * @param tower 塔
 * @returns 鋼材
 */
export function latticeTowerMembers(tower: LatticeTowerDescriptor): LatticeMember[] {
  const levels = levelCorners(tower);
  const chord = Math.max(MIN_WIDTH, tower.size * CHORD_RATIO);
  const brace = Math.max(MIN_WIDTH, tower.size * BRACE_RATIO);
  return levels.slice(1).flatMap((upper, i): LatticeMember[] => {
    const lower = levels[i];
    const colorHex = i % 2 === 0 ? ORANGE : WHITE;
    const taper = 1 - 0.6 * PROFILE[i + 1][0];
    return upper.flatMap((top, k): LatticeMember[] => {
      const next = (k + 1) % CORNERS.length;
      const post = { from: lower[k], to: top, width: chord * taper, colorHex };
      if (i >= BRACED_LEVELS) return [post];
      const beam = { from: top, to: upper[next], width: brace * taper, colorHex };
      // いちばん下の段は、車が通れるように筋かいを入れない
      if (i < LEG_LEVEL) return [post, beam];
      return [
        post,
        beam,
        { from: lower[k], to: upper[next], width: brace * taper, colorHex },
        { from: lower[next], to: top, width: brace * taper, colorHex },
      ];
    });
  });
}

/**
 * 塔の展望台
 * @param tower 塔
 * @returns 展望台
 */
export function latticeTowerDecks(tower: LatticeTowerDescriptor): LatticeDeck[] {
  return DECKS.map(({ from, to, half }) => ({
    half: (tower.size / 2) * half,
    z0: tower.baseZ + from * tower.height,
    z1: tower.baseZ + to * tower.height,
    colorHex: WHITE,
  }));
}

/**
 * 展望台の平面の四隅
 * @param tower 塔
 * @param half 半幅 [m]
 * @returns 四隅
 */
export function latticeDeckCorners(tower: LatticeTowerDescriptor, half: number): Vec2[] {
  return CORNERS.map(([sx, sy]) => toWorld(tower, sx * half, sy * half));
}

/** 脚の当たり判定 */
export interface LatticeLegs {
  parts: BuildingCollisionPart[];
  /** 上端の標高 [m] */
  topZ: number;
}

/**
 * 4 本の脚の当たり判定
 * @param tower 塔
 * @returns 長方形と上端の標高
 */
export function latticeTowerLegs(tower: LatticeTowerDescriptor): LatticeLegs {
  const side = Math.max(LEG_MIN, tower.size * LEG_RATIO);
  const reach = tower.size / 2 - side / 2;
  const parts = CORNERS.map(([sx, sy]) => {
    const [x, y] = toWorld(tower, sx * reach, sy * reach);
    return { x, y, w: side, d: side };
  });
  return { parts, topZ: tower.baseZ + PROFILE[LEG_LEVEL][0] * tower.height };
}

/**
 * 塔の影を落とす物体（柱と展望台。細い筋かいは除く）
 * @param tower 塔
 * @returns 影を落とす物体
 */
export function latticeTowerShadowCasters(tower: LatticeTowerDescriptor): ShadowCaster[] {
  const { baseZ, height } = tower;
  const shafts = PROFILE.slice(1, -1).map(([ratio, spread], i): ShadowCaster => {
    // 骨組みは隙間が多いので、幅の半分ほどの柱として落とす
    const half = (tower.size / 2) * spread * 0.45;
    return {
      polygon: latticeDeckCorners(tower, half),
      baseHeight: ratio * height,
      height: PROFILE[i + 2][0] * height,
    };
  });
  const decks = latticeTowerDecks(tower).map(({ half, z0, z1 }): ShadowCaster => ({
    polygon: latticeDeckCorners(tower, half),
    baseHeight: z0 - baseZ,
    height: z1 - baseZ,
  }));
  return [...shafts, ...decks];
}
