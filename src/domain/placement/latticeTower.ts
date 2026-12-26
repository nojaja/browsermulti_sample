/**
 * 赤白の鉄塔（roppongi_plateau_map §6.2 の lattice_tower）
 *
 * 細い鋼材と展望台だけでできているため建物とは別に扱い、4 本の脚だけが当たり判定を持つ。脚の間は車で通れる。
 * 高さと幅の比率は、PLATEAU 3D都市モデル（港区）の東京タワーを、高さ・底面の半幅とも 1 として測った値に合わせる。
 */
import { type ShadowCaster, limitShadowCasterHeight } from './projectedShadow';
import type { Vec3 } from './rooftopMesh';
import type { LatticeTowerDescriptor, Vec2 } from './structures/StructureTypes';

/** 鋼材 1 本 */
export interface LatticeMember {
  from: Vec3;
  to: Vec3;
  /** 太さ [m] */
  width: number;
  colorHex: number;
}

/** 上下の面が多角形の立体 */
export interface LatticeSolid {
  /** 下の面・上の面（頂点の数と順は同じ） */
  low: Vec2[];
  high: Vec2[];
  z0: number;
  z1: number;
}

/** 展望台・台座 */
export interface LatticeDeck extends LatticeSolid {
  /** 側面の色 */
  colorHex: number;
  /** 上の面の色 */
  roofHex: number;
}

/** 塔の中心と向きを基準にした点（横・縦は底面の半幅、高さは塔の高さに対する割合） */
type Local = readonly [u: number, v: number, t: number];
/** 4 つの角・面のうちの 1 つ（0〜3。90 度ずつ回す） */
type Quarter = number;

/** 航空標識の色（インターナショナルオレンジと白）。細い鋼材は少し暗くして奥行きを出す */
const ORANGE = 0xd9532b;
const ORANGE_DARK = 0xb5452a;
const WHITE = 0xf1efe9;
const WHITE_DARK = 0xcfcfca;
/** 展望台の窓・屋根・設備、脚の台座の色 */
const GLASS = 0x3d4a55;
const ROOF_GRAY = 0xa3aeb1;
const UNIT_GRAY = 0x7f898c;
const RIM_WHITE = 0xe9ecea;
const TOP_ROOF = 0xa8604a;
const CONCRETE = 0xb4b1a8;

/** 高さの割合と、底面の半幅に対する半幅の割合（裾が広がる曲線） */
const PROFILE: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [0.042, 0.84],
  [0.084, 0.7],
  [0.126, 0.58],
  [0.165, 0.485],
  [0.2, 0.41],
  [0.236, 0.35],
  [0.28, 0.295],
  [0.32, 0.26],
  [0.36, 0.235],
  [0.39, 0.21],
  [0.435, 0.186],
  [0.48, 0.164],
  [0.525, 0.143],
  [0.57, 0.122],
  [0.62, 0.099],
  [0.67, 0.078],
];
/** 4 本の脚が 1 つにまとまる段。ここまでが当たり判定を持つ */
const LEG_LEVEL = 3;
/** 脚の幅の、底面の半幅に対する割合（段ごと。上ほど広がって胴につながる） */
const LEG_WIDTHS = [0.15, 0.18, 0.23, 0.3] as const;
/** 大展望台の段（この上は胴が細い） */
const MAIN_DECK_LEVEL = 9;
/** 大展望台より上の色の境目（高さの割合）と、境目から上の色 */
const BANDS: ReadonlyArray<{ from: number; white: boolean }> = [
  { from: 0, white: false },
  { from: 0.48, white: true },
  { from: 0.57, white: false },
  { from: 0.757, white: false },
  { from: 0.84, white: true },
  { from: 0.943, white: false },
];
/** 鋼材の太さの、底面の幅に対する割合と下限 [m] */
const CHORD_RATIO = 0.016;
const BEAM_RATIO = 0.0085;
const BRACE_RATIO = 0.006;
const MIN_WIDTH = 0.28;
/** 脚の当たり判定の一辺の、底面の幅に対する割合と下限 [m]（車の高さで内へ傾いた分も含める） */
const LEG_RATIO = 0.11;
const LEG_MIN = 2;
/** 脚の台座の高さ [m] */
const FOOTING_HEIGHT = 1.2;
/** アンテナの段（高さの割合と、半幅の割合） */
const ANTENNA: ReadonlyArray<readonly [number, number]> = [
  [0.757, 0.044],
  [0.8, 0.04],
  [0.84, 0.036],
  [0.89, 0.032],
  [0.943, 0.028],
  [1, 0.007],
];

/** 平面の形（底面の半幅に対する割合） */
type Plan = ReadonlyArray<readonly [number, number]>;

/**
 * 角を落とした正方形
 * @param half 半幅
 * @param edge 辺の半分の長さ（half より短い分だけ角が落ちる）
 * @returns 8 つの頂点
 */
function chamferedSquare(half: number, edge: number): Plan {
  return [0, 1, 2, 3].flatMap((q) => [turn([half, -edge], q), turn([half, edge], q)]);
}

/**
 * 正 16 角形
 * @param radius 半径
 * @returns 頂点
 */
function roundPlan(radius: number): Plan {
  return Array.from({ length: 16 }, (_, i): readonly [number, number] => {
    const angle = (i * Math.PI) / 8;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
}

/**
 * 長方形
 * @param u0 横の始まり
 * @param u1 横の終わり
 * @param v0 縦の始まり
 * @param v1 縦の終わり
 * @returns 4 つの頂点
 */
function rectPlan(u0: number, u1: number, v0: number, v1: number): Plan {
  return [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ];
}

/** 展望台などの立体（高さは割合） */
interface DeckSpec {
  from: number;
  to: number;
  low: Plan;
  /** 上の面（省略時は下の面と同じ） */
  high?: Plan;
  colorHex: number;
  roofHex?: number;
}

/** 大展望台の屋上の縁より内側 */
const MAIN_ROOF = chamferedSquare(0.32, 0.234);
const DECKS: readonly DeckSpec[] = [
  // 大展望台: 下のすぼまり・窓のある 2 階分・白い縁・屋上
  { from: 0.345, to: 0.36, low: chamferedSquare(0.26, 0.2), high: chamferedSquare(0.329, 0.243), colorHex: WHITE },
  { from: 0.36, to: 0.367, low: chamferedSquare(0.329, 0.243), colorHex: GLASS },
  { from: 0.367, to: 0.374, low: chamferedSquare(0.336, 0.247), colorHex: WHITE },
  { from: 0.374, to: 0.383, low: chamferedSquare(0.332, 0.245), colorHex: GLASS },
  { from: 0.383, to: 0.392, low: chamferedSquare(0.342, 0.25), colorHex: WHITE, roofHex: RIM_WHITE },
  { from: 0.392, to: 0.394, low: MAIN_ROOF, colorHex: ROOF_GRAY },
  // 屋上の塔屋（胴を囲む）と、2 辺に並ぶ設備
  { from: 0.394, to: 0.401, low: chamferedSquare(0.225, 0.21), colorHex: ORANGE, roofHex: ORANGE_DARK },
  ...[-1, 1].flatMap((side) =>
    [-0.15, -0.09, -0.03, 0.03, 0.09, 0.15].map((v, i): DeckSpec => ({
      from: 0.394,
      to: 0.399,
      low: rectPlan(v - 0.021, v + 0.021, side * 0.272 - 0.018, side * 0.272 + 0.018),
      colorHex: i % 3 === 1 ? RIM_WHITE : UNIT_GRAY,
    })),
  ),
  // トップデッキ: 広い下の階・細い上の階・白い縁と赤茶の屋上
  { from: 0.655, to: 0.67, low: roundPlan(0.09), high: roundPlan(0.165), colorHex: WHITE },
  { from: 0.67, to: 0.678, low: roundPlan(0.172), colorHex: GLASS, roofHex: RIM_WHITE },
  { from: 0.678, to: 0.688, low: roundPlan(0.172), high: roundPlan(0.152), colorHex: WHITE },
  { from: 0.688, to: 0.72, low: roundPlan(0.14), colorHex: WHITE_DARK },
  { from: 0.72, to: 0.75, low: roundPlan(0.15), colorHex: WHITE, roofHex: RIM_WHITE },
  { from: 0.75, to: 0.752, low: roundPlan(0.13), colorHex: TOP_ROOF },
  { from: 0.752, to: 0.76, low: rectPlan(-0.058, 0.058, -0.058, 0.058), colorHex: WHITE, roofHex: WHITE_DARK },
];

/**
 * 点を中心のまわりに 90 度ずつ回す
 * @param point 点
 * @param quarter 回す回数
 * @returns 回した点
 */
function turn(point: readonly [number, number], quarter: Quarter): readonly [number, number] {
  const [u, v] = point;
  if (quarter === 0) return [u, v];
  return turn([-v, u], quarter - 1);
}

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
 * 割合で表した平面の形を、ワールドの多角形にする
 * @param tower 塔
 * @param plan 平面の形
 * @returns 多角形
 */
function planToWorld(tower: LatticeTowerDescriptor, plan: Plan): Vec2[] {
  const half = tower.size / 2;
  return plan.map(([u, v]) => toWorld(tower, u * half, v * half));
}

/** 鋼材の種類（柱・水平材・筋かい） */
type MemberKind = 'chord' | 'beam' | 'brace';
/** 割合で表した鋼材 */
interface LocalMember {
  from: Local;
  to: Local;
  kind: MemberKind;
}

const MEMBER_RATIOS: Readonly<Record<MemberKind, number>> = {
  chord: CHORD_RATIO,
  beam: BEAM_RATIO,
  brace: BRACE_RATIO,
};

/**
 * 四辺形の枠に筋かいを 2 本入れる
 * @param low 下の辺の両端
 * @param high 上の辺の両端
 * @returns 筋かい
 */
function crossBraces(low: readonly [Local, Local], high: readonly [Local, Local]): LocalMember[] {
  return [
    { from: low[0], to: high[1], kind: 'brace' },
    { from: low[1], to: high[0], kind: 'brace' },
  ];
}

/**
 * 脚 1 本の断面の四隅（外の角から時計と逆回り）
 * @param level 段
 * @returns 四隅
 */
function legSection(level: number): Local[] {
  const [t, outer] = PROFILE[level];
  const inner = outer - LEG_WIDTHS[level];
  return [
    [outer, outer, t],
    [inner, outer, t],
    [inner, inner, t],
    [outer, inner, t],
  ];
}

/**
 * 脚 1 本の鋼材（4 本の柱を、段ごとに水平材と筋かいでつなぐ）
 * @returns 鋼材（中心から見て 1 つの角の分）
 */
function legMembers(): LocalMember[] {
  return Array.from({ length: LEG_LEVEL }, (_, i) => [legSection(i), legSection(i + 1)] as const).flatMap(
    ([low, high]) =>
      low.flatMap((from, k): LocalMember[] => {
        const next = (k + 1) % low.length;
        return [
          { from, to: high[k], kind: k === 0 ? 'chord' : 'beam' },
          { from: high[k], to: high[next], kind: 'beam' },
          ...crossBraces([from, low[next]], [high[k], high[next]]),
        ];
      }),
  );
}

/**
 * 1 つの面の、段の高さで横に並ぶ節点
 * @param level 段
 * @param bays 区切りの数
 * @returns 節点
 */
function faceNodes(level: number, bays: number): Local[] {
  const [t, half] = PROFILE[level];
  return Array.from({ length: bays + 1 }, (_, i): Local => [half, half * ((2 * i) / bays - 1), t]);
}

/**
 * 胴の 1 段の区切りの数（上ほど細いので減らす）
 * @param level 下の段
 * @returns 区切りの数
 */
function baysOf(level: number): number {
  if (level < MAIN_DECK_LEVEL - 3) return 4;
  return level < MAIN_DECK_LEVEL ? 3 : 2;
}

/**
 * 胴の 1 つの面の鋼材
 * @returns 鋼材（中心から見て 1 つの面の分。角の柱は片側だけ）
 */
function bodyMembers(): LocalMember[] {
  const belt = faceNodes(LEG_LEVEL, 1);
  const levels = Array.from({ length: PROFILE.length - 1 - LEG_LEVEL }, (_, i) => i + LEG_LEVEL);
  const panels = levels.flatMap((level) => {
    const bays = baysOf(level);
    const [low, high] = [faceNodes(level, bays), faceNodes(level + 1, bays)];
    const edges: LocalMember[] = [
      { from: low[0], to: high[0], kind: 'chord' },
      { from: high[0], to: high[bays], kind: 'beam' },
    ];
    const cells = Array.from({ length: bays }, (_, i) =>
      crossBraces([low[i], low[i + 1]], [high[i], high[i + 1]]),
    ).flat();
    return [...edges, ...cells];
  });
  return [{ from: belt[0], to: belt[1], kind: 'beam' }, ...panels];
}

/**
 * アンテナの 1 つの面の鋼材
 * @returns 鋼材（先の 1 段は柱だけ）
 */
function antennaMembers(): LocalMember[] {
  return ANTENNA.slice(1).flatMap(([t1, h1], i): LocalMember[] => {
    const [t0, h0] = ANTENNA[i];
    const [low, high]: [[Local, Local], [Local, Local]] = [
      [
        [h0, -h0, t0],
        [h0, h0, t0],
      ],
      [
        [h1, -h1, t1],
        [h1, h1, t1],
      ],
    ];
    const post: LocalMember = { from: low[0], to: high[0], kind: 'beam' };
    if (i === ANTENNA.length - 2) return [post];
    return [post, { from: high[0], to: high[1], kind: 'beam' }, ...crossBraces(low, high)];
  });
}

/** 4 つに分けたうちの 1 つ分の鋼材（塔によらず同じなので 1 回だけ作る） */
const QUARTER_MEMBERS: readonly LocalMember[] = [...legMembers(), ...bodyMembers(), ...antennaMembers()];

/**
 * 鋼材の色
 * @param t 下端の高さの割合
 * @param kind 種類
 * @returns 色
 */
function memberColor(t: number, kind: MemberKind): number {
  const white = BANDS.filter((b) => t >= b.from - 1e-6).at(-1)?.white === true;
  if (kind === 'brace') return white ? WHITE_DARK : ORANGE_DARK;
  return white ? WHITE : ORANGE;
}

/**
 * 塔を作る鋼材（4 本の脚・胴・アンテナ）
 * @param tower 塔
 * @returns 鋼材
 */
export function latticeTowerMembers(tower: LatticeTowerDescriptor): LatticeMember[] {
  const half = tower.size / 2;
  /**
   * 割合で表した点を、回してワールドの点にする（根元は地面の最も低い所まで埋める）
   * @param point 点
   * @param quarter 回す回数
   * @returns 点 [x, 高さ, y]
   */
  const place = (point: Local, quarter: Quarter): Vec3 => {
    const [u, v, t] = point;
    const [a, b] = turn([u, v], quarter);
    const [x, y] = toWorld(tower, a * half, b * half);
    return [x, t === 0 ? tower.minZ : tower.baseZ + t * tower.height, y];
  };
  return [0, 1, 2, 3].flatMap((quarter) =>
    QUARTER_MEMBERS.map(({ from, to, kind }): LatticeMember => ({
      from: place(from, quarter),
      to: place(to, quarter),
      width: Math.max(MIN_WIDTH, tower.size * MEMBER_RATIOS[kind] * (1 - 0.5 * from[2])),
      colorHex: memberColor(Math.min(from[2], to[2]), kind),
    })),
  );
}

/**
 * 塔の展望台と、脚の台座
 * @param tower 塔
 * @returns 立体
 */
export function latticeTowerDecks(tower: LatticeTowerDescriptor): LatticeDeck[] {
  const { baseZ, minZ, height } = tower;
  const inner = 1 - LEG_WIDTHS[0] - 0.03;
  const footings = [0, 1, 2, 3].map((q): LatticeDeck => {
    const plan = planToWorld(
      tower,
      rectPlan(inner, 1.02, inner, 1.02).map((p) => turn(p, q)),
    );
    return { low: plan, high: plan, z0: minZ, z1: baseZ + FOOTING_HEIGHT, colorHex: CONCRETE, roofHex: CONCRETE };
  });
  const decks = DECKS.map(({ from, to, low, high = low, colorHex, roofHex = colorHex }): LatticeDeck => ({
    low: planToWorld(tower, low),
    high: planToWorld(tower, high),
    z0: baseZ + from * height,
    z1: baseZ + to * height,
    colorHex,
    roofHex,
  }));
  return [...footings, ...decks];
}

/** 脚の当たり判定 */
export interface LatticeLegs {
  /** 脚ごとの中心と、塔と同じ向きの外形 */
  parts: Array<{ x: number; y: number; polygon: Vec2[] }>;
  /** 上端の標高 [m] */
  topZ: number;
}

/**
 * 4 本の脚の当たり判定
 * @param tower 塔
 * @returns 外形と上端の標高
 */
export function latticeTowerLegs(tower: LatticeTowerDescriptor): LatticeLegs {
  const side = Math.max(LEG_MIN, tower.size * LEG_RATIO);
  const reach = tower.size / 2 - side / 2;
  const parts = [0, 1, 2, 3].map((q) => {
    const [u, v] = turn([reach, reach], q);
    const [x, y] = toWorld(tower, u, v);
    const s = side / 2;
    const polygon = rectPlan(u - s, u + s, v - s, v + s).map(([a, b]) => toWorld(tower, a, b));
    return { x, y, polygon };
  });
  return { parts, topZ: tower.baseZ + PROFILE[LEG_LEVEL][0] * tower.height };
}

/**
 * 塔の外形を包む立体（脚・胴・大展望台・アンテナ）。鋼材の隙間を視線がすり抜けないよう、透かし窓の遮蔽判定に使う
 * @param tower 塔
 * @returns 立体
 */
export function latticeTowerHull(tower: LatticeTowerDescriptor): LatticeSolid[] {
  const { baseZ, height } = tower;
  /**
   * 高さの割合で上下の面を決めた立体
   * @param from 下端の高さの割合
   * @param to 上端の高さの割合
   * @param low 下の面
   * @param high 上の面
   * @returns 立体
   */
  const solid = (from: number, to: number, low: Plan, high: Plan): LatticeSolid => ({
    low: planToWorld(tower, low),
    high: planToWorld(tower, high),
    z0: baseZ + from * height,
    z1: baseZ + to * height,
  });
  const legs = Array.from({ length: LEG_LEVEL }, (_, i) => [legSection(i), legSection(i + 1)] as const).flatMap(
    ([low, high]) =>
      [0, 1, 2, 3].map((q) =>
        solid(
          low[0][2],
          high[0][2],
          low.map(([u, v]) => turn([u, v], q)),
          high.map(([u, v]) => turn([u, v], q)),
        ),
      ),
  );
  const shaft = [...PROFILE.slice(LEG_LEVEL), ...ANTENNA];
  const body = shaft
    .slice(1)
    .map(([to, half], i) =>
      solid(
        shaft[i][0],
        to,
        rectPlan(-shaft[i][1], shaft[i][1], -shaft[i][1], shaft[i][1]),
        rectPlan(-half, half, -half, half),
      ),
    );
  const deck = chamferedSquare(0.342, 0.25);
  return [...legs, ...body, solid(0.345, 0.392, deck, deck)];
}

/**
 * 塔の影を落とす物体（脚・胴・展望台・アンテナ。細い筋かいは除く）
 * @param tower 塔
 * @returns 影を落とす物体
 */
export function latticeTowerShadowCasters(tower: LatticeTowerDescriptor): ShadowCaster[] {
  const { height } = tower;
  const legs = Array.from({ length: LEG_LEVEL }, (_, i) => i).flatMap((i) => {
    // 傾いた脚は、段ごとに真ん中の位置へ立てた柱にする
    const outer = (PROFILE[i][1] + PROFILE[i + 1][1]) / 2;
    const inner = outer - LEG_WIDTHS[i];
    return [0, 1, 2, 3].map((q): ShadowCaster => ({
      polygon: planToWorld(
        tower,
        rectPlan(inner, outer, inner, outer).map((p) => turn(p, q)),
      ),
      baseHeight: PROFILE[i][0] * height,
      height: PROFILE[i + 1][0] * height,
    }));
  });
  const shafts = [...PROFILE.slice(LEG_LEVEL), ...ANTENNA].map(([from, spread], i, all): ShadowCaster => {
    // 骨組みは隙間が多いので、幅の半分ほどの柱として落とす
    const half = spread * 0.5;
    return {
      polygon: planToWorld(tower, rectPlan(-half, half, -half, half)),
      baseHeight: from * height,
      height: (all[i + 1]?.[0] ?? 1) * height,
    };
  });
  const decks = [
    { from: 0.345, to: 0.392, plan: chamferedSquare(0.342, 0.25) },
    { from: 0.67, to: 0.757, plan: roundPlan(0.15) },
  ].map(({ from, to, plan }): ShadowCaster => ({
    polygon: planToWorld(tower, plan),
    baseHeight: from * height,
    height: to * height,
  }));
  return limitShadowCasterHeight([...legs, ...shafts.slice(0, -1), ...decks]);
}
