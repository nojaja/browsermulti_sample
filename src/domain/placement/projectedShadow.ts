import { type Bounds, pointsBounds } from '../math/bounds';
import { insertIntoCells, packCellKey } from '../math/cellGrid';
import { centeredRectPolygon, pointInPolygon } from '../math/scalar';
import type { ProceduralBuildingDescriptor } from './proceduralStructures';
import { buildingSteps, stepOutline } from './structures/buildingSteps';

/**
 * ワールドの投影シャドウ（collision_dent_shadow_and_vehicle_tuning_spec §3）
 *
 * 車両・人物のドロップシャドウ（computeDropShadowOffset）と同じ太陽方向・長さで、
 * 建物・高架・配置物の影を地面へ投影した平面多角形として求める。座標は [ワールド X, ワールド Y]。
 */

/**
 * 影の伸びる方向（ワールド XY の単位ベクトル。+X = 東、+Y = 南）
 * 日本（東京）の午前の太陽は南東にあるため、影は北西 (−X, −Y) へ落とす（visual_update_daytime_tokyo_spec §3.2）。
 */
export const SHADOW_DIR = { x: -Math.SQRT1_2, y: -Math.SQRT1_2 } as const;
/** 高さ 1m あたりの影の長さ [m] */
export const SHADOW_LENGTH_PER_METER = 0.55;
/** 建物・鉄塔が影を落とす高さの上限 [m]（超高層の影が街区をいくつも覆って暗くならないように） */
export const MAX_SHADOW_CASTER_HEIGHT = 120;

/** 影の向きと長さ（太陽の状態。domain/vfx/sunPath の SunState と同じ形） */
export interface ShadowSunLike {
  /** 影の伸びる向き（単位ベクトル） */
  dirX: number;
  dirY: number;
  /** 高さ 1m あたりの影の長さ [m] */
  lengthPerMeter: number;
}

/** 固定の太陽の影の向きと長さ */
export const FIXED_SHADOW_SUN: ShadowSunLike = {
  dirX: SHADOW_DIR.x,
  dirY: SHADOW_DIR.y,
  lengthPerMeter: SHADOW_LENGTH_PER_METER,
};

/** 影を落とす物体（足元の凸多角形と高さ） */
export interface ShadowCaster {
  polygon: Array<[number, number]>;
  /** 上端の高さ（地面から）[m] */
  height: number;
  /** 下端の高さ（地面から。宙に浮いた物体＝ラーメン橋脚の梁など。省略時は 0 = 地面に立つ）[m] */
  baseHeight?: number;
}

/**
 * 外積の z 成分（o→a と o→b）
 * @param o 基点
 * @param a 点 A
 * @param b 点 B
 * @returns 外積
 */
function cross(o: [number, number], a: [number, number], b: [number, number]): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

/**
 * 2D 凸包（Andrew の単調連鎖法。反時計回り・同一直線上の点は除く）
 * @param points 点群
 * @returns 凸包の頂点列
 */
export function convexHull2D(points: ReadonlyArray<[number, number]>): Array<[number, number]> {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length <= 2) return pts;
  const lower: Array<[number, number]> = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Array<[number, number]> = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/**
 * 足元の多角形と、それを高さ分だけ太陽と反対へずらした多角形の凸包（= 凸な物体の影）
 * @param footprint 足元の多角形
 * @param heightMeters 高さ [m]
 * @param baseHeightMeters 下端の高さ [m]（宙に浮いた物体。省略時は地面に立つ）
 * @returns 影の多角形
 */
export function computeProjectedShadowPolygon(
  footprint: ReadonlyArray<[number, number]>,
  heightMeters: number,
  baseHeightMeters = 0,
): Array<[number, number]> {
  /**
   * 高さ h の断面を地面へ投影する
   * @param h 高さ [m]
   * @returns 投影した外形
   */
  const project = (h: number): Array<[number, number]> => {
    const len = Math.max(0, h) * SHADOW_LENGTH_PER_METER;
    return footprint.map(([x, y]): [number, number] => [x + SHADOW_DIR.x * len, y + SHADOW_DIR.y * len]);
  };
  return convexHull2D([...project(baseHeightMeters), ...project(heightMeters)]);
}

/**
 * 影を落とす物体の高さを上限までに詰める（上限より上だけの物は除く）
 * @param casters 影を落とす物体
 * @returns 詰めた物体
 */
export function limitShadowCasterHeight(casters: readonly ShadowCaster[]): ShadowCaster[] {
  return casters
    .filter((c) => (c.baseHeight ?? 0) < MAX_SHADOW_CASTER_HEIGHT)
    .map((c) => (c.height > MAX_SHADOW_CASTER_HEIGHT ? { ...c, height: MAX_SHADOW_CASTER_HEIGHT } : c));
}

/**
 * 建物の影を落とす物体（段と当たり矩形ごと。台形等は footprintPolygon、角を斜めに切った rounded_barrel は描画・当たり判定と同じ 8 角形）と高さ
 * 高さ = 段の上端（最上段は屋根の高さを足す）。後退した段は baseHeight から上だけが影を落とす（building_variety §4）。
 * @param b 建物記述子
 * @returns 影を落とす物体
 */
export function buildingShadowCasters(b: ProceduralBuildingDescriptor): ShadowCaster[] {
  const steps = buildingSteps(b.layers);
  const casters = steps.flatMap(({ setback, zBottom, zTop }, i): ShadowCaster[] => {
    const roof = i === steps.length - 1 ? (b.roofHeight ?? 0) : 0;
    const range = { height: Math.max(0, zTop) + roof, ...(i > 0 ? { baseHeight: zBottom } : {}) };
    const { polygon, parts } = stepOutline(b, setback);
    if (parts) return parts.map((p) => ({ polygon: centeredRectPolygon(p.x, p.y, p.w, p.d), ...range }));
    return [{ polygon: b.footprintPolygon ? convexHull2D(polygon) : polygon, ...range }];
  });
  return limitShadowCasterHeight(casters);
}

/**
 * 太陽光（DirectionalLight）の位置を投影影の向きから求める（visual_update_daytime_tokyo_spec §3.2）
 *
 * 光と影の向きを一致させるため、影の向き SHADOW_DIR と長さ SHADOW_LENGTH_PER_METER を正とし、
 * 水平成分 = -SHADOW_DIR × SHADOW_LENGTH_PER_METER、鉛直成分 = 1 の向きに distance 離して置く（仰角 ≈ 61.2°）。
 * @param distance 光源までの距離 [m]（光源の注視点は原点）
 * @returns Three.js 座標（x = ワールド X、y = 高さ、z = ワールド Y）の位置
 */
export function computeSunLightPosition(distance: number): { x: number; y: number; z: number } {
  const hx = -SHADOW_DIR.x * SHADOW_LENGTH_PER_METER;
  const hz = -SHADOW_DIR.y * SHADOW_LENGTH_PER_METER;
  const k = distance / Math.hypot(hx, 1, hz);
  return { x: hx * k, y: k, z: hz * k };
}

/** 影を貼る地面からの高さ [m]（歩道と車道の段差 0.07m をまたぐ三角形の潜りを防ぐ） */
export const SHADOW_GROUND_OFFSET = 0.085;

/**
 * 頂点配列 verts のオフセット t にある三角形の各頂点の地面からの高さを返す（minHeight 未満があれば null）
 * @param verts 三角形頂点列
 * @param t 先頭インデックス
 * @param groundAt 地面の高さ関数
 * @param minHeight 最低高さ [m]
 * @returns 3 頂点の高さ配列、または条件未満なら null
 */
export function elevatedTriangleHeights(
  verts: Float32Array,
  t: number,
  groundAt: (x: number, y: number) => number,
  minHeight: number,
): [number, number, number] | null {
  let elevated = true;
  const hs: [number, number, number] = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    const x = verts[t + k * 3];
    const y = verts[t + k * 3 + 2];
    const h = verts[t + k * 3 + 1] - groundAt(x, y);
    if (h < minHeight) elevated = false;
    hs[k] = h;
  }
  return elevated ? hs : null;
}

/**
 * 地面から minHeight 以上高い三角形（高架の床版など）を、頂点ごとの高さに応じて太陽と反対へずらして地面へ投影する
 * @param verts 三角形頂点列（[x, 高さ, y] の並び）
 * @param groundAt 地面の高さ
 * @param minHeight 影を落とす最低の高さ [m]（地上の道路などは除く）
 * @param heightsOut 渡せば、出力の頂点ごとの地面からの高さを足す（影を今の太陽へずらすため。visual_update_daytime_tokyo_spec §10.6）
 * @returns 投影した三角形頂点列（[x, 高さ, y]。高さは地面 + SHADOW_GROUND_OFFSET）
 */
export function projectElevatedTrianglesToGround(
  verts: Float32Array,
  groundAt: (x: number, y: number) => number,
  minHeight: number,
  heightsOut?: number[],
): Float32Array {
  const out: number[] = [];
  for (let t = 0; t + 8 < verts.length; t += 9) {
    const hs = elevatedTriangleHeights(verts, t, groundAt, minHeight);
    if (!hs) continue;
    for (let k = 0; k < 3; k++) {
      const len = hs[k] * SHADOW_LENGTH_PER_METER;
      const x = verts[t + k * 3] + SHADOW_DIR.x * len;
      const y = verts[t + k * 3 + 2] + SHADOW_DIR.y * len;
      out.push(x, groundAt(x, y) + SHADOW_GROUND_OFFSET, y);
      heightsOut?.push(hs[k]);
    }
  }
  return new Float32Array(out);
}

/** 建物・高架の影の中にある草・車両・人物の明るさ係数（shadow_sfx_and_casual_controls_spec §1.4） */
export const IN_SHADOW_BRIGHTNESS = 0.55;

/** 矩形の角 1 つ */
interface BoxCorner {
  /** 前後・左右のどちら側か（+1 = 前・右、−1 = 後・左） */
  along: 1 | -1;
  across: 1 | -1;
  /** 外周を回るとき、この角の手前の辺が前後の面か（false なら左右の面） */
  alongFirst: boolean;
}

/** 矩形の角を、外周に沿って +X → +Y の向きに回る順に並べたもの */
const BOX_CORNERS: readonly BoxCorner[] = [
  { along: 1, across: 1, alongFirst: true },
  { along: -1, across: 1, alongFirst: false },
  { along: -1, across: -1, alongFirst: true },
  { along: 1, across: -1, alongFirst: false },
];

/**
 * 箱の面が影の伸びる側を向いていれば上端の、そうでなければ下端の影の長さを選ぶ
 * @param facing 面の向きと影の向きの内積
 * @param bottom 下端の影の長さ [m]
 * @param top 上端の影の長さ [m]
 * @returns 影の長さ [m]
 */
function pickShadowLength(facing: number, bottom: number, top: number): number {
  return facing > 0 ? top : bottom;
}

/**
 * 向き付きの箱（車両など）の投影シャドウの頂点を、配列アロケーションなしで出力配列へ書き込む（最大 6 頂点）。
 * 足元の矩形を下端の高さ分ずらした矩形と、上端の高さ分ずらした矩形を囲む形（ジャンプ中は足元から離れる）。
 * 影の伸びる側を向いた辺は上端の矩形、反対側を向いた辺は下端の矩形のもので、向きが切り替わる角では両方の角を通る。
 * 頂点数が 8 未満の場合は最後の頂点を複製して埋める。
 * @param outX 出力 X 座標バッファ（長さ 8 以上）
 * @param outY 出力 Y 座標バッファ（長さ 8 以上）
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param angle 向き [rad]（+X 前方）
 * @param length 全長 [m]
 * @param width 幅 [m]
 * @param bottomHeight 下端の地面からの高さ [m]
 * @param topHeight 上端の地面からの高さ [m]
 * @param sun 影の向きと長さ（省略時は固定の太陽。visual_update_daytime_tokyo_spec §10.6）
 * @returns 書き込んだ実頂点数（最大 6）
 */
export function fillOrientedBoxShadowPositions(
  outX: Float64Array,
  outY: Float64Array,
  cx: number,
  cy: number,
  angle: number,
  length: number,
  width: number,
  bottomHeight: number,
  topHeight: number,
  sun: ShadowSunLike = FIXED_SHADOW_SUN,
): number {
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  const hl = length * 0.5;
  const hw = width * 0.5;
  const lenB = Math.max(0, bottomHeight) * sun.lengthPerMeter;
  const lenT = Math.max(0, topHeight) * sun.lengthPerMeter;
  // 下端の矩形から上端の矩形へのずれを、箱の前後・左右の成分にしたもの
  const slideAlong = (sun.dirX * fx + sun.dirY * fy) * (lenT - lenB);
  const slideAcross = (sun.dirY * fx - sun.dirX * fy) * (lenT - lenB);

  let count = 0;
  for (const { along, across, alongFirst } of BOX_CORNERS) {
    const x = cx + fx * hl * along - fy * hw * across;
    const y = cy + fy * hl * along + fx * hw * across;
    const prev = alongFirst ? slideAlong * along : slideAcross * across;
    const next = alongFirst ? slideAcross * across : slideAlong * along;
    // 両方の辺が同じ側（片方が 0 なら他方の側）なら、その側の角だけを通る
    const turns = prev * next < 0;
    const first = pickShadowLength(turns ? prev : prev + next, lenB, lenT);
    outX[count] = x + sun.dirX * first;
    outY[count] = y + sun.dirY * first;
    count++;
    if (!turns) continue;
    const second = pickShadowLength(next, lenB, lenT);
    outX[count] = x + sun.dirX * second;
    outY[count] = y + sun.dirY * second;
    count++;
  }
  const lastX = outX[count - 1];
  const lastY = outY[count - 1];
  outX.fill(lastX, count, 8);
  outY.fill(lastY, count, 8);
  return count;
}

/** 影の場（点が建物・高架の影の中か） */
export interface ShadowField {
  /** 登録した影の多角形の数 */
  readonly polygonCount: number;
  /**
   * 点が影の中か
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 影の中なら true
   */
  isShadowedAt(x: number, y: number): boolean;
}

/** 影の場の空間格子の大きさ [m] */
const SHADOW_FIELD_CELL_METERS = 20;

interface ShadowPolygonEntry extends Bounds {
  poly: ReadonlyArray<[number, number]>;
}

/**
 * AABB チェック付きで点が影多角形エントリ内に含まれるか判定する。
 * @param e 影多角形エントリ
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 含まれる場合は true
 */
function isPointInShadowEntry(e: ShadowPolygonEntry, x: number, y: number): boolean {
  if (x < e.minX || x > e.maxX || y < e.minY || y > e.maxY) return false;
  return pointInPolygon(x, y, e.poly);
}

/**
 * 影の多角形群から影の場を作る（20m の空間格子へ外接矩形で登録）
 * @param polygons 影の多角形（建物の影の凸包・高架の影の三角形など）
 * @returns 影の場
 */
export function createShadowField(polygons: ReadonlyArray<ReadonlyArray<[number, number]>>): ShadowField {
  const C = SHADOW_FIELD_CELL_METERS;
  const cells = new Map<number, ShadowPolygonEntry[]>();
  let count = 0;
  for (let i = 0; i < polygons.length; i++) {
    const poly = polygons[i];
    if (poly.length < 3) continue;
    count++;
    const entry = { poly, ...pointsBounds(poly) };
    insertIntoCells(cells, entry, C, entry);
  }
  return {
    polygonCount: count,
    /**
     * 点が影の中か
     * @param x ワールド X
     * @param y ワールド Y
     * @returns 影の中なら true
     */
    isShadowedAt(x: number, y: number): boolean {
      const list = cells.get(packCellKey(Math.floor(x / C), Math.floor(y / C)));
      if (!list) return false;
      for (let i = 0; i < list.length; i++) {
        if (isPointInShadowEntry(list[i], x, y)) return true;
      }
      return false;
    },
  };
}
