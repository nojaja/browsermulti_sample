/**
 * のぼり旗・日除け（visual_update_daytime_tokyo_spec §9.2）
 *
 * 商業ビル（commercial_building）の 1 階の、通りに面した壁に日除けを付け、その前（敷地または歩道）にのぼり旗を立てる。
 * 建物と歩道の間には敷地（2〜12m）があるため、壁が通りに面するかは、壁から外へ進んで車道より先に歩道に当たるか
 * （描画と同じ歩道の範囲）で見る。配置は建物の位置から決まる（決定論的）。
 */

import { evenPositions } from '../math/cellGrid';
import { centeredRectPolygon, hash2i } from '../math/scalar';
import type { ProceduralBuildingDescriptor } from './proceduralStructures';
import type { ShadowCaster } from './projectedShadow';

export type Vec2 = [number, number];

/** 日除け（壁に付く傾いた布の屋根） */
export interface AwningPlacement {
  /** 壁の線上の中心 */
  x: number;
  y: number;
  /** 壁の外向きの向き [rad] */
  angle: number;
  /** 壁に沿った幅 [m] */
  width: number;
  /** 壁からの張り出し [m] */
  depth: number;
  /** 壁側の上端の高さ（絶対）[m] */
  zTop: number;
  /** 先端の下端の高さ（絶対。垂れ幕の下端）[m] */
  zBottom: number;
  /** 真下の地面（歩道）の高さ [m] */
  groundZ: number;
  /** 色の番号（AWNING_COLORS） */
  color: number;
  /** 白との縞にするか */
  striped: boolean;
}

/** のぼり旗 */
export interface FlagPlacement {
  x: number;
  y: number;
  /** 足元の高さ [m] */
  z: number;
  /** 旗の面の向き（布が竿から伸びる向き）[rad] */
  angle: number;
  /** 色の番号（FLAG_COLORS） */
  color: number;
}

/** 店の入口（日除けの下の壁の扉。NPC が出てくる。Phase 7 フィードバック） */
export interface EntrancePlacement {
  /** 壁の線上の扉の中心 */
  x: number;
  y: number;
  /** 壁の外向きの向き [rad] */
  angle: number;
  /** 扉の幅 [m] */
  width: number;
  /** 1 階の床の高さ（絶対）[m] */
  floorZ: number;
  /** NPC が現れる点（扉の前） */
  spawnX: number;
  spawnY: number;
}

/** 入口の横に停めたキックボード 1 台 */
export interface KickboardPlacement {
  x: number;
  y: number;
  /** 車体の向き（壁の外向き）[rad] */
  angle: number;
}

/** スタンド看板（A 型の置き看板。車両で吹き飛ばせる） */
export interface StandSignPlacement {
  x: number;
  y: number;
  /** 看板の面の向き（外向き）[rad] */
  angle: number;
  /** 色の番号（STAND_SIGN_COLORS） */
  color: number;
}

/** 車道・歩道の範囲 */
export interface StreetDressingSurfaces {
  isRoad(x: number, y: number): boolean;
  isSidewalk(x: number, y: number): boolean;
}

/** 日除けの色 */
export const AWNING_COLORS = [0xc0392b, 0x1e7a46, 0x1f4e8c, 0xd35400, 0x7b2d26, 0x2c3e50] as const;
/** のぼり旗の色 */
export const FLAG_COLORS = [0xe53935, 0xfdd835, 0x1e88e5, 0x43a047, 0xffffff, 0xfb8c00] as const;

/** スタンド看板の色 */
export const STAND_SIGN_COLORS = [0x222222, 0xb71c1c, 0x1b5e20, 0x0d47a1, 0xf9a825] as const;
/** 入口の扉の幅・高さ [m] */
export const ENTRANCE_WIDTH = 1.8;
export const ENTRANCE_HEIGHT = 2.2;
/** NPC が現れる点の、壁からの距離 [m] */
export const ENTRANCE_SPAWN_OFFSET = 0.8;
/** スタンド看板を置く確率（日除けごと） */
export const STAND_SIGN_CHANCE = 0.8;
/** スタンド看板の、壁からの距離・扉の端からの距離 [m] */
export const STAND_SIGN_WALL_OFFSET = 1.0;
export const STAND_SIGN_DOOR_GAP = 0.7;
/** 入口の横にキックボードを並べる確率 */
export const KICKBOARD_CHANCE = 0.35;
/** 入口 1 か所に並べるキックボードの台数の上限 */
export const KICKBOARD_MAX_PER_ENTRANCE = 4;
/** キックボードの中心の壁からの距離・間隔・扉の端からの隙間 [m] */
export const KICKBOARD_WALL_OFFSET = 1.0;
export const KICKBOARD_SPACING = 0.85;
const KICKBOARD_DOOR_GAP = 0.6;
/** キックボードの全長の半分と、のぼり旗の竿・壁の端から空ける距離 [m] */
const KICKBOARD_HALF_LENGTH = 0.6;
const KICKBOARD_CLEARANCE = 0.45;
/** 日除けを付ける壁の最小の長さ [m] */
export const AWNING_MIN_WALL = 4;
/** 日除けの幅の範囲 [m] */
export const AWNING_WIDTH_MIN = 3;
export const AWNING_WIDTH_MAX = 7;
/** 日除けの張り出し [m] */
export const AWNING_DEPTH = 1.3;
/** 1 階の床からの日除けの上端・先端の下端の高さ [m] */
export const AWNING_TOP_ABOVE_FLOOR = 3.1;
export const AWNING_BOTTOM_ABOVE_FLOOR = 2.35;
/** 日除けを付ける確率（歩道に面した壁ごと） */
export const AWNING_CHANCE = 0.7;
/** のぼり旗を立てる確率（歩道に面した壁ごと） */
export const FLAG_CHANCE = 0.6;
/** のぼり旗の本数の上限（壁ごと） */
export const FLAG_MAX_PER_WALL = 3;
/** のぼり旗の間隔 [m] */
export const FLAG_SPACING = 1.3;
/** のぼり旗を壁から離す距離 [m] */
export const FLAG_WALL_OFFSET = 0.7;
/** 壁が通りに面するかを見るとき、壁から外へ歩道を探す距離 [m]（建物と歩道の間の敷地の幅の上限） */
export const FACADE_MAX_SETBACK = 12;
/** 歩道を探す刻み [m] */
export const FACADE_PROBE_STEP = 0.5;
/** 壁から外へ進んで調べる距離の一覧 [m] */
const FACADE_PROBES = evenPositions(FACADE_PROBE_STEP, FACADE_MAX_SETBACK, FACADE_PROBE_STEP);

/**
 * 決定論的な 0..1 の乱数
 * @param a 入力 A
 * @param b 入力 B
 * @param salt 用途ごとの値
 * @returns 0 以上 1 未満
 */
function hash01(a: number, b: number, salt: number): number {
  return hash2i(a, b, salt, 0x2c1b3c6d, 0x297a2d39, 15);
}

/** 壁（建物の外形の 1 辺。外向き法線付き） */
export interface FacadeWall {
  a: Vec2;
  b: Vec2;
  /** 外向きの単位法線 */
  nx: number;
  ny: number;
  length: number;
}

/**
 * 外形の多角形の辺を壁にする（重心から離れる向きを外向きとする）
 * @param ring 多角形
 * @returns 壁
 */
export function ringWalls(ring: readonly Vec2[]): FacadeWall[] {
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const out: FacadeWall[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length < 1e-6) continue;
    let nx = (b[1] - a[1]) / length;
    let ny = -(b[0] - a[0]) / length;
    if (nx * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) < 0) {
      nx = -nx;
      ny = -ny;
    }
    out.push({ a, b, nx, ny, length });
  }
  return out;
}

/**
 * 建物の 1 階の壁（台形などは外形の多角形、それ以外は当たり矩形の 4 辺）
 * @param b 建物
 * @returns 壁
 */
export function buildingGroundWalls(b: ProceduralBuildingDescriptor): FacadeWall[] {
  if (b.footprintPolygon && b.footprintPolygon.length >= 3) return ringWalls(b.footprintPolygon);
  return b.collisionParts.flatMap((p) => ringWalls(centeredRectPolygon(p.x, p.y, p.w, p.d)));
}

/**
 * 壁上の点（t = 0..1）から外へ d [m] の点
 * @param w 壁
 * @param t 壁に沿った位置（0..1）
 * @param d 外への距離 [m]
 * @returns 点
 */
function wallPoint(w: FacadeWall, t: number, d: number): Vec2 {
  return [w.a[0] + (w.b[0] - w.a[0]) * t + w.nx * d, w.a[1] + (w.b[1] - w.a[1]) * t + w.ny * d];
}

/**
 * 壁上の点から外へ進み、車道より先に歩道に当たるまでの距離
 * @param w 壁
 * @param t 壁に沿った位置（0..1）
 * @param surfaces 車道・歩道の範囲
 * @returns 歩道までの距離 [m]（敷地の幅。当たらなければ null）
 */
export function setbackToSidewalk(w: FacadeWall, t: number, surfaces: StreetDressingSurfaces): number | null {
  for (const d of FACADE_PROBES) {
    const [x, y] = wallPoint(w, t, d);
    if (surfaces.isSidewalk(x, y)) return d;
    if (surfaces.isRoad(x, y)) return null;
  }
  return null;
}

/**
 * 壁が通りに面するか（壁の 1/2 と、1/4・3/4 のどちらかから外へ進むと歩道に当たる）
 * @param w 壁
 * @param surfaces 車道・歩道の範囲
 * @returns 面していれば true
 */
export function wallFacesSidewalk(w: FacadeWall, surfaces: StreetDressingSurfaces): boolean {
  if (setbackToSidewalk(w, 0.5, surfaces) === null) return false;
  return setbackToSidewalk(w, 0.25, surfaces) !== null || setbackToSidewalk(w, 0.75, surfaces) !== null;
}

/** のぼり旗・日除けの配置 */
export interface StreetDressingPlan {
  awnings: AwningPlacement[];
  flags: FlagPlacement[];
  /** 日除けの下の入口（日除けと同じ数・同じ順） */
  entrances: EntrancePlacement[];
  /** 日除けの近くのスタンド看板 */
  signs: StandSignPlacement[];
  /** 入口の横に並べたキックボード */
  kickboards: KickboardPlacement[];
}

/**
 * 1 つの壁に日除けを付ける
 * @param w 壁
 * @param floorZ 1 階の床の高さ
 * @param key 乱数の鍵
 * @param groundAt 地面の高さ
 * @param out 出力先
 * @returns 日除けの壁に沿った範囲（0..1。付けなければ null）
 */
function pushAwning(
  w: FacadeWall,
  floorZ: number,
  key: [number, number],
  groundAt: (x: number, y: number) => number,
  out: AwningPlacement[],
): [number, number] | null {
  if (hash01(key[0], key[1], 11) >= AWNING_CHANCE) return null;
  const width = Math.min(
    AWNING_WIDTH_MAX,
    Math.max(AWNING_WIDTH_MIN, w.length * (0.4 + hash01(key[0], key[1], 13) * 0.3)),
  );
  if (width > w.length - 0.4) return null;
  const half = width / 2 / w.length;
  const t = half + (1 - 2 * half) * (0.3 + hash01(key[0], key[1], 17) * 0.4);
  const [x, y] = wallPoint(w, t, 0);
  const [gx, gy] = wallPoint(w, t, AWNING_DEPTH);
  out.push({
    x,
    y,
    angle: Math.atan2(w.ny, w.nx),
    width,
    depth: AWNING_DEPTH,
    zTop: floorZ + AWNING_TOP_ABOVE_FLOOR,
    zBottom: floorZ + AWNING_BOTTOM_ABOVE_FLOOR,
    groundZ: groundAt(gx, gy),
    color: Math.floor(hash01(key[0], key[1], 19) * AWNING_COLORS.length),
    striped: hash01(key[0], key[1], 23) < 0.5,
  });
  return [t - half, t + half];
}

/**
 * 入口のどちら側にスタンド看板を置くか（キックボードは反対側に並べる）
 * @param key 乱数の鍵
 * @returns 壁に沿った向き（1 か -1）
 */
function standSignSide(key: [number, number]): 1 | -1 {
  return hash01(key[0], key[1], 43) < 0.5 ? -1 : 1;
}

/**
 * 日除けの下に入口を付け、その横にスタンド看板を置く（車道に出る看板は置かない）
 * @param w 壁
 * @param span 日除けの範囲（0..1）
 * @param floorZ 1 階の床の高さ
 * @param key 乱数の鍵
 * @param surfaces 車道・歩道の範囲
 * @param plan 出力先
 */
function pushEntranceAndSign(
  w: FacadeWall,
  span: [number, number],
  floorZ: number,
  key: [number, number],
  surfaces: StreetDressingSurfaces,
  plan: StreetDressingPlan,
): void {
  const t = (span[0] + span[1]) / 2;
  const angle = Math.atan2(w.ny, w.nx);
  const [x, y] = wallPoint(w, t, 0);
  const [spawnX, spawnY] = wallPoint(w, t, ENTRANCE_SPAWN_OFFSET);
  plan.entrances.push({ x, y, angle, width: ENTRANCE_WIDTH, floorZ, spawnX, spawnY });
  if (hash01(key[0], key[1], 41) >= STAND_SIGN_CHANCE) return;
  const ts = t + (standSignSide(key) * (ENTRANCE_WIDTH / 2 + STAND_SIGN_DOOR_GAP)) / w.length;
  if (ts <= 0.02 || ts >= 0.98) return;
  const [sx, sy] = wallPoint(w, ts, STAND_SIGN_WALL_OFFSET);
  if (surfaces.isRoad(sx, sy)) return;
  plan.signs.push({ x: sx, y: sy, angle, color: Math.floor(hash01(key[0], key[1], 47) * STAND_SIGN_COLORS.length) });
}

/**
 * 入口の横（スタンド看板の反対側）に、キックボードを壁へ直角に 1〜4 台並べる
 * 壁の端・車道・のぼり旗に掛かる位置まで来たら、そこで打ち切る。
 * @param w 壁
 * @param span 日除けの範囲（0..1。入口はその中央）
 * @param key 乱数の鍵
 * @param surfaces 車道・歩道の範囲
 * @param flags この壁の前ののぼり旗
 * @param out 出力先
 */
function pushKickboards(
  w: FacadeWall,
  span: [number, number],
  key: [number, number],
  surfaces: StreetDressingSurfaces,
  flags: readonly FlagPlacement[],
  out: KickboardPlacement[],
): void {
  if (hash01(key[0], key[1], 53) >= KICKBOARD_CHANCE) return;
  const count = 1 + Math.floor(hash01(key[0], key[1], 59) * KICKBOARD_MAX_PER_ENTRANCE);
  const door = ((span[0] + span[1]) / 2) * w.length;
  const angle = Math.atan2(w.ny, w.nx);
  for (let i = 0; i < count; i++) {
    const along = door - standSignSide(key) * (ENTRANCE_WIDTH / 2 + KICKBOARD_DOOR_GAP + i * KICKBOARD_SPACING);
    if (along < KICKBOARD_CLEARANCE || along > w.length - KICKBOARD_CLEARANCE) return;
    const [x, y] = wallPoint(w, along / w.length, KICKBOARD_WALL_OFFSET);
    const [frontX, frontY] = wallPoint(w, along / w.length, KICKBOARD_WALL_OFFSET + KICKBOARD_HALF_LENGTH);
    if (surfaces.isRoad(x, y) || surfaces.isRoad(frontX, frontY)) return;
    if (flags.some((f) => Math.abs((f.x - x) * w.ny - (f.y - y) * w.nx) < KICKBOARD_CLEARANCE)) return;
    out.push({ x, y, angle });
  }
}

/**
 * 1 つの壁の前にのぼり旗を立てる（日除けの横、無ければ壁の中ほど。車道に出る旗は立てない）
 * @param w 壁
 * @param awningSpan 日除けの範囲（無ければ null）
 * @param key 乱数の鍵
 * @param surfaces 車道・歩道の範囲
 * @param groundAt 地面の高さ
 * @param out 出力先
 */
function pushFlags(
  w: FacadeWall,
  awningSpan: [number, number] | null,
  key: [number, number],
  surfaces: StreetDressingSurfaces,
  groundAt: (x: number, y: number) => number,
  out: FlagPlacement[],
): void {
  if (hash01(key[0], key[1], 29) >= FLAG_CHANCE) return;
  const count = 1 + Math.floor(hash01(key[0], key[1], 31) * FLAG_MAX_PER_WALL);
  const step = FLAG_SPACING / w.length;
  // 日除けの端から外へ並べる（日除けの下の旗は見えないため）
  const start = awningSpan ? awningSpan[1] + step * 0.6 : 0.5 - (step * (count - 1)) / 2;
  const color = Math.floor(hash01(key[0], key[1], 37) * FLAG_COLORS.length);
  // 布は道路に沿って竿から伸びる
  const angle = Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]);
  for (let i = 0; i < count; i++) {
    const t = start + step * i;
    if (t <= 0.05 || t >= 0.95) break;
    const [x, y] = wallPoint(w, t, FLAG_WALL_OFFSET);
    if (surfaces.isRoad(x, y)) continue;
    out.push({ x, y, z: groundAt(x, y), angle, color });
  }
}

/**
 * のぼり旗・日除けを配置する
 * @param buildings 建物
 * @param surfaces 車道・歩道の範囲
 * @param groundAt 地面（歩道面）の高さ
 * @returns 配置
 */
export function planStreetDressing(
  buildings: readonly ProceduralBuildingDescriptor[],
  surfaces: StreetDressingSurfaces,
  groundAt: (x: number, y: number) => number,
): StreetDressingPlan {
  const plan: StreetDressingPlan = { awnings: [], flags: [], entrances: [], signs: [], kickboards: [] };
  for (const b of buildings) {
    if (b.kind !== 'commercial_building') continue;
    const floor = b.layers.find((l) => l.role === 'ground');
    if (!floor) continue;
    buildingGroundWalls(b).forEach((w, i) => {
      if (w.length < AWNING_MIN_WALL || !wallFacesSidewalk(w, surfaces)) return;
      const key: [number, number] = [Math.round(b.x * 4) + i * 7919, Math.round(b.y * 4)];
      const span = pushAwning(w, floor.zBottom, key, groundAt, plan.awnings);
      if (span) pushEntranceAndSign(w, span, floor.zBottom, key, surfaces, plan);
      const flagStart = plan.flags.length;
      pushFlags(w, span, key, surfaces, groundAt, plan.flags);
      if (span) pushKickboards(w, span, key, surfaces, plan.flags.slice(flagStart), plan.kickboards);
    });
  }
  return plan;
}

/**
 * 日除けの影を落とす物体（宙に浮いた傾いた板を、張り出しの足元の矩形と上端・下端の高さで近似）
 * @param a 日除け
 * @returns 影を落とす物体
 */
export function awningShadowCaster(a: AwningPlacement): ShadowCaster {
  const ox = Math.cos(a.angle);
  const oy = Math.sin(a.angle);
  const tx = -oy * (a.width / 2);
  const ty = ox * (a.width / 2);
  const fx = a.x + ox * a.depth;
  const fy = a.y + oy * a.depth;
  return {
    polygon: [
      [a.x - tx, a.y - ty],
      [a.x + tx, a.y + ty],
      [fx + tx, fy + ty],
      [fx - tx, fy - ty],
    ],
    height: a.zTop - a.groundZ,
    baseHeight: a.zBottom - a.groundZ,
  };
}
