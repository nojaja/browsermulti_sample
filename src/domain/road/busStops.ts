import type { MapEdge, MapProject, RoadProfileId } from '../schema/mapSchema';
import { pointAtDistance, polylineLength } from './centerline';
import { ROAD_LANE_COUNT, roadHalfWidth, SIDEWALK_WIDTH_METERS } from './profiles';
import { getCachedRoadLayout } from './roadLayout';
import type { LinearRgb, PlacedMarkingShape, TintStrip, Vec2 } from './roadMarkings';
import { srgbHexToLinear } from './roadMarkings';

/**
 * 4車線道路のプロシージャル・バス停配置と路面標示仕様（パーツ1: 車道路面標示『バス停』／パーツ2: 停留所標識柱）。
 *
 * 規格寸法はすべて mm → m 換算の単一ソースとしてここで管理し、
 * roadMarkings.ts（路面標示）と BusStopMesh.ts（標識柱）が同じ配置計画を参照することで位置ずれを防ぐ。
 */

// ─── パーツ1: 車道路面標示『バス停』規格寸法 [m] ───────────────────────────
/** バス停区画の全幅（2,200 mm） */
export const BUS_STOP_BAY_WIDTH = 2.2;
/** バス停区画本体の長さ（12,000 mm） */
export const BUS_STOP_BAY_LENGTH = 12.0;
/** 導流帯テーパー部の長さ（3,500 mm） */
export const BUS_STOP_TAPER_LENGTH = 3.5;
/** バス停路面標示の総延長（15,500 mm） */
export const BUS_STOP_TOTAL_LENGTH = BUS_STOP_BAY_LENGTH + BUS_STOP_TAPER_LENGTH;
/** 区画線の白線幅（150 mm） */
export const BUS_STOP_LINE_WIDTH = 0.15;
/** 「バス停」1文字の長さ（進行方向 2,000 mm） */
export const BUS_STOP_CHAR_LENGTH = 2.0;
/** 「バス停」1文字の幅（横断方向 1,200 mm） */
export const BUS_STOP_CHAR_WIDTH = 1.2;
/** 「バス停」の各文字中心のローカル Y 座標 [m]（進行方向前方→後方で「バ」「ス」「停」） */
const BUS_STOP_CHAR_CENTERS_Y = [3.2, 0.0, -3.2] as const;
/** 縁石側の黄色マーキングの色（sRGB） */
export const BUS_STOP_CURB_YELLOW_HEX = 0xf2c94c;
/** 縁石側のグレー（交互帯）の色（sRGB） */
const BUS_STOP_CURB_GRAY_HEX = 0xb8bcc0;
/** 縁石黄色帯の車道側内側オフセット幅 [m] */
const BUS_STOP_CURB_BAND_WIDTH = 0.18;
/** 縁石黄色帯のセグメント数（区画 12m を交互に分割） */
const BUS_STOP_CURB_SEGMENTS = 6;
/** 導流帯テーパー部の斜線本数（45°ゼブラ） */
const BUS_STOP_TAPER_STRIPE_WIDTH = 0.18;
const BUS_STOP_TAPER_STRIPE_SPACING = 0.95;

// ─── パーツ2: 停留所標識柱（都営バス標準型ポール）規格寸法 [m] ──────────────
/** 標識柱の全高（2,300 mm） */
export const BUS_STOP_POLE_TOTAL_HEIGHT = 2.3;
/** コンクリート基礎の一辺（400 × 400 mm） */
export const BUS_STOP_BASE_SIZE = 0.4;
/** コンクリート基礎の高さ（300 mm） */
export const BUS_STOP_BASE_HEIGHT = 0.3;
/** ポール径（100 mm） */
export const BUS_STOP_POLE_DIAMETER = 0.1;
/** 標識幅・円盤直径（400 mm / Φ400 mm） */
export const BUS_STOP_SIGN_WIDTH = 0.4;
/** 標識柱を縁石から歩道側へ離す距離 [m] */
export const BUS_STOP_POLE_CURB_INSET = 0.45;
/** 標識柱を区画前方から少し内側へ置くオフセット [m] */
export const BUS_STOP_POLE_FRONT_INSET = 0.8;

// ─── 配置ルール定数 [m] ────────────────────────────────────────────────────
/** 4車線道路上のバス停の設置間隔 [m] */
export const BUS_STOP_SPACING = 120;
/** 交差点（口元）からの最小余白 [m] */
export const BUS_STOP_END_MARGIN = 22;
/** 反対車線側とのずらし量 [m] */
export const BUS_STOP_STAGGER = 60;
/** 標識柱を設置する最小歩道幅 [m] */
export const BUS_STOP_MIN_SIDEWALK = 1.5;
/** バス停区画＋テーパー区間で許容する最大の接線角変化 [rad]（約 8°） */
export const BUS_STOP_MAX_CURVE_RAD = (8 * Math.PI) / 180;

/** バス停の配置 1 件（エッジ中心線の弧長座標） */
export interface BusStopEdgeSlot {
  edgeId: string;
  /** 進行方向（1 = 中心線順方向、-1 = 中心線逆方向） */
  dir: 1 | -1;
  /** 区画本体（12m）の中心の弧長 [m] */
  zoneCenterS: number;
  /** 標識柱を立てる弧長 [m] */
  poleS: number;
  /** バス停区画中心の横オフセット [m]（roadMarkings と同じ向き: 正 = 右、負 = 左） */
  bayCenterOffset: number;
  /** 縁石線の横オフセット [m] */
  curbOffset: number;
  /** 標識柱を設置する側の歩道幅 [m] */
  sidewalkWidth: number;
}

/** バス停の配置 1 件（ワールド座標の標識柱情報・停車エリア情報を含む） */
export interface BusStopPlacement extends BusStopEdgeSlot {
  /** 標識柱の足元ワールド X [m] */
  poleX: number;
  /** 標識柱の足元ワールド Y [m] */
  poleY: number;
  /** 標識柱の足元高さ [m] */
  poleZ: number;
  /** 標識柱の正面の向き [rad]（車道側を向く法線角） */
  poleAngle: number;
  /** バス停区画中心（停車目標）ワールド X [m] */
  bayCenterX: number;
  /** バス停区画中心（停車目標）ワールド Y [m] */
  bayCenterY: number;
  /** バス停の進行方向角 [rad] */
  headingRad: number;
}

/**
 * バス停を設置可能な 4 車線以上の道路かどうか判定する
 * @param profile 道路断面プロファイル
 * @returns 4車線以上の道路なら true
 */
export function isFourLaneRoadProfile(profile: RoadProfileId): boolean {
  return ROAD_LANE_COUNT[profile] >= 4;
}

/**
 * 一方通行指定からバス停配置対象の進行方向配列を返す
 * @param onewayDirection 一方通行の向き
 * @returns 進行方向配列（1 = 順方向、-1 = 逆方向）
 */
function slotDirs(onewayDirection: 'forward' | 'backward' | undefined): Array<1 | -1> {
  if (onewayDirection === 'forward') return [1];
  if (onewayDirection === 'backward') return [-1];
  return [1, -1];
}

/**
 * バス停区画＋テーパー区間が直線（許容曲率以内）かどうか判定する
 * @param centerline 中心線ポリライン
 * @param dir 進行方向（1 / -1）
 * @param zoneCenterS 区画本体中心の弧長 [m]
 * @param length 中心線長 [m]
 * @returns カーブが閾値以内なら true
 */
function isBusStopSpanStraight(
  centerline: Vec2[] | undefined,
  dir: 1 | -1,
  zoneCenterS: number,
  length: number,
): boolean {
  if (!centerline || centerline.length < 3) return true;
  const bayHalfLen = BUS_STOP_BAY_LENGTH * 0.5;
  const backLen = dir === 1 ? bayHalfLen + BUS_STOP_TAPER_LENGTH : bayHalfLen;
  const frontLen = dir === 1 ? bayHalfLen : bayHalfLen + BUS_STOP_TAPER_LENGTH;
  const sStart = Math.max(0, zoneCenterS - backLen);
  const sEnd = Math.min(length, zoneCenterS + frontLen);
  const ref = pointAtDistance(centerline, sStart).tangent;
  const steps = 6;
  let totalTurn = 0;
  let prev = ref;
  for (let i = 1; i <= steps; i++) {
    const s = sStart + ((sEnd - sStart) * i) / steps;
    const cur = pointAtDistance(centerline, s).tangent;
    const dotFromRef = Math.max(-1, Math.min(1, ref[0] * cur[0] + ref[1] * cur[1]));
    if (Math.acos(dotFromRef) > BUS_STOP_MAX_CURVE_RAD) return false;
    const dotStep = Math.max(-1, Math.min(1, prev[0] * cur[0] + prev[1] * cur[1]));
    totalTurn += Math.acos(dotStep);
    if (totalTurn > BUS_STOP_MAX_CURVE_RAD) return false;
    prev = cur;
  }
  return true;
}

/**
 * 1 つの進行方向側のバス停スロットを配列へ追加する
 * @param edgeId エッジID
 * @param dir 進行方向（1 / -1）
 * @param halfW 車道半幅 [m]
 * @param length 中心線長 [m]
 * @param sidewalkWidth 対象側の歩道幅 [m]
 * @param centerline 中心線ポリライン（カーブ判定用、省略可）
 * @param out 出力先配列
 */
function pushDirBusStopSlots(
  edgeId: string,
  dir: 1 | -1,
  halfW: number,
  length: number,
  sidewalkWidth: number,
  centerline: Vec2[] | undefined,
  out: BusStopEdgeSlot[],
): void {
  if (sidewalkWidth < BUS_STOP_MIN_SIDEWALK) return;
  const bayHalfLen = BUS_STOP_BAY_LENGTH * 0.5;
  const minS = BUS_STOP_END_MARGIN + (dir === 1 ? bayHalfLen + BUS_STOP_TAPER_LENGTH : bayHalfLen);
  const maxS = length - BUS_STOP_END_MARGIN - (dir === 1 ? bayHalfLen : bayHalfLen + BUS_STOP_TAPER_LENGTH);
  if (maxS < minS) return;

  const offset = dir === -1 && maxS - minS >= BUS_STOP_STAGGER ? BUS_STOP_STAGGER : 0;
  const curbOffset = -dir * halfW;
  const bayCenterOffset = -dir * (halfW - BUS_STOP_BAY_WIDTH * 0.5);

  for (let s = minS + offset; s <= maxS + 1e-6; s += BUS_STOP_SPACING) {
    if (!isBusStopSpanStraight(centerline, dir, s, length)) continue;
    out.push({
      edgeId,
      dir,
      zoneCenterS: s,
      poleS: s + dir * (bayHalfLen - BUS_STOP_POLE_FRONT_INSET),
      bayCenterOffset,
      curbOffset,
      sidewalkWidth,
    });
  }
}

/**
 * 1 つのエッジ（4車線・地上道路）のバス停配置スロットを決定論的に算出する
 * @param edgeId エッジID
 * @param profile 道路断面プロファイル
 * @param length 口元から口元までの中心線長 [m]
 * @param ground 地上の道路か
 * @param onewayDirection 一方通行の向き（省略時は双方向）
 * @param sidewalkWidths [左（正のオフセット側）, 右（負のオフセット側）] の歩道幅 [m]
 * @param centerline 中心線ポリライン（指定時はカーブ上のバス停を除外）
 * @returns 配置スロットの配列
 */
export function planEdgeBusStopSlots(
  edgeId: string,
  profile: RoadProfileId,
  length: number,
  ground: boolean,
  onewayDirection: 'forward' | 'backward' | undefined,
  sidewalkWidths: readonly [number, number],
  centerline?: Vec2[],
): BusStopEdgeSlot[] {
  if (!ground || !isFourLaneRoadProfile(profile)) return [];
  const halfW = roadHalfWidth(profile);
  const out: BusStopEdgeSlot[] = [];

  for (const dir of slotDirs(onewayDirection)) {
    // 進行方向 dir=1 の左側通行車線は offset < 0（sidewalkWidths[1]側）、dir=-1 は offset > 0（sidewalkWidths[0]側）
    const sidewalkWidth = dir === 1 ? sidewalkWidths[1] : sidewalkWidths[0];
    pushDirBusStopSlots(edgeId, dir, halfW, length, sidewalkWidth, centerline, out);
  }
  return out;
}

/**
 * マップ全体の地上4車線道路に配置するバス停（標識柱ワールド座標付き）を決定論的に計算する
 * @param project マッププロジェクト
 * @param groundAt 地面の高さ取得関数
 * @returns バス停配置配列
 */
export function planBusStops(project: MapProject, groundAt: (x: number, y: number) => number): BusStopPlacement[] {
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  const out: BusStopPlacement[] = [];

  for (const edge of project.edges) {
    if (!isGroundRoadEdge(edge)) continue;
    const base = layout.edges.get(edge.id)?.base;
    if (!base || base.length < 2) continue;
    const len = polylineLength(base);
    const slots = planEdgeBusStopSlots(
      edge.id,
      edge.roadProfile,
      len,
      true,
      edge.onewayDirection,
      [SIDEWALK_WIDTH_METERS[edge.sidewalkLeft], SIDEWALK_WIDTH_METERS[edge.sidewalkRight]],
      base,
    );
    for (const slot of slots) {
      const { point, tangent } = pointAtDistance(base, slot.poleS);
      // roadMarkings と同じ法線 n = (-ty, tx)
      const nx = -tangent[1];
      const ny = tangent[0];
      const poleOff = -slot.dir * (roadHalfWidth(edge.roadProfile) + BUS_STOP_POLE_CURB_INSET);
      const poleX = point[0] + nx * poleOff;
      const poleY = point[1] + ny * poleOff;
      // 標識正面は車道側（+slot.dir * n）を向く
      const poleAngle = Math.atan2(ny * slot.dir, nx * slot.dir);
      const bayAt = pointAtDistance(base, slot.zoneCenterS);
      const bayNx = -bayAt.tangent[1];
      const bayNy = bayAt.tangent[0];
      const bayCenterX = bayAt.point[0] + bayNx * slot.bayCenterOffset;
      const bayCenterY = bayAt.point[1] + bayNy * slot.bayCenterOffset;
      const headingRad = Math.atan2(bayAt.tangent[1] * slot.dir, bayAt.tangent[0] * slot.dir);
      out.push({
        ...slot,
        poleX,
        poleY,
        poleZ: groundAt(poleX, poleY),
        poleAngle,
        bayCenterX,
        bayCenterY,
        headingRad,
      });
    }
  }
  return out;
}

/**
 * 地上の道路エッジかどうか判定する
 * @param edge エッジ
 * @returns 地上の道路エッジなら true
 */
function isGroundRoadEdge(edge: MapEdge): boolean {
  return edge.kind === 'road' && edge.elevationMode === 'ground';
}

// ─── 路面標示ポリゴン生成（パーツ1） ──────────────────────────────────────

/**
 * 軸並行の矩形ポリゴン（ローカル座標）を生成する
 * @param x0 左端 X
 * @param y0 下端 Y
 * @param x1 右端 X
 * @param y1 上端 Y
 * @returns 4頂点
 */
function localRect(x0: number, y0: number, x1: number, y1: number): Vec2[] {
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
}

/**
 * グリフ座標（幅 0..120 × 高さ 0..200）の矩形を文字サイズ（1.2m × 2.0m）へ変換する
 * @param cx 文字中心 X [m]
 * @param cy 文字中心 Y [m]
 * @param gx0 左端 [0..120]
 * @param gy0 下端 [0..200]
 * @param gx1 右端 [0..120]
 * @param gy1 上端 [0..200]
 * @returns 4頂点
 */
function glyphRect(cx: number, cy: number, gx0: number, gy0: number, gx1: number, gy1: number): Vec2[] {
  const sx = BUS_STOP_CHAR_WIDTH / 120;
  const sy = BUS_STOP_CHAR_LENGTH / 200;
  return localRect(cx + (gx0 - 60) * sx, cy + (gy0 - 100) * sy, cx + (gx1 - 60) * sx, cy + (gy1 - 100) * sy);
}

/**
 * グリフ座標の四角形を文字サイズへ変換する
 * @param cx 文字中心 X [m]
 * @param cy 文字中心 Y [m]
 * @param pts 4頂点 [gx, gy]
 * @returns 4頂点
 */
function glyphQuad(cx: number, cy: number, pts: readonly [Vec2, Vec2, Vec2, Vec2]): Vec2[] {
  const sx = BUS_STOP_CHAR_WIDTH / 120;
  const sy = BUS_STOP_CHAR_LENGTH / 200;
  return pts.map(([gx, gy]): Vec2 => [cx + (gx - 60) * sx, cy + (gy - 100) * sy]);
}

/**
 * 「バ」のポリゴン列
 * @param cx 文字中心 X
 * @param cy 文字中心 Y
 * @returns ポリゴン列
 */
function glyphBa(cx: number, cy: number): Vec2[][] {
  return [
    // 左払い
    glyphQuad(cx, cy, [
      [10, 20],
      [28, 20],
      [50, 155],
      [34, 155],
    ]),
    // 右払い
    glyphQuad(cx, cy, [
      [92, 20],
      [110, 20],
      [84, 155],
      [68, 155],
    ]),
    // 濁点（左）
    glyphQuad(cx, cy, [
      [88, 165],
      [98, 165],
      [92, 195],
      [82, 195],
    ]),
    // 濁点（右）
    glyphQuad(cx, cy, [
      [104, 165],
      [114, 165],
      [108, 195],
      [98, 195],
    ]),
  ];
}

/**
 * 「ス」のポリゴン列
 * @param cx 文字中心 X
 * @param cy 文字中心 Y
 * @returns ポリゴン列
 */
function glyphSu(cx: number, cy: number): Vec2[][] {
  return [
    // 上の横画
    glyphRect(cx, cy, 16, 155, 102, 185),
    // 右上の縦斜め払い（左下へ）
    glyphQuad(cx, cy, [
      [14, 25],
      [36, 25],
      [102, 160],
      [82, 160],
    ]),
    // 右下の斜め画
    glyphQuad(cx, cy, [
      [92, 20],
      [110, 20],
      [74, 98],
      [56, 98],
    ]),
  ];
}

/**
 * 「停」のポリゴン列（道路標示向けに太く簡潔化した角ゴシック体）
 * @param cx 文字中心 X
 * @param cy 文字中心 Y
 * @returns ポリゴン列
 */
function glyphTei(cx: number, cy: number): Vec2[][] {
  return [
    // 人偏（左上の払い）
    glyphQuad(cx, cy, [
      [6, 115],
      [20, 115],
      [36, 192],
      [22, 192],
    ]),
    // 人偏（縦棒）
    glyphRect(cx, cy, 16, 14, 30, 130),
    // 亭: なべぶた点
    glyphRect(cx, cy, 66, 174, 80, 196),
    // 亭: なべぶた横線
    glyphRect(cx, cy, 38, 158, 110, 178),
    // 亭: 口（上・下・左・右）
    glyphRect(cx, cy, 46, 136, 102, 150),
    glyphRect(cx, cy, 46, 108, 102, 122),
    glyphRect(cx, cy, 46, 118, 60, 140),
    glyphRect(cx, cy, 88, 118, 102, 140),
    // 亭: わかんむり
    glyphRect(cx, cy, 38, 86, 110, 102),
    glyphRect(cx, cy, 38, 70, 52, 92),
    glyphRect(cx, cy, 96, 70, 110, 92),
    // 亭: 丁（横線・縦線・はね）
    glyphRect(cx, cy, 42, 54, 106, 72),
    glyphRect(cx, cy, 68, 14, 82, 62),
    glyphRect(cx, cy, 52, 14, 82, 30),
  ];
}

/**
 * 半平面 `a*x + b*y >= c` で凸多角形をクリップする
 * @param poly 入力ポリゴン
 * @param a X係数
 * @param b Y係数
 * @param c 定数項
 * @returns クリップ後の凸多角形
 */
function clipPolyHalfPlane(poly: Vec2[], a: number, b: number, c: number): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const nxt = poly[(i + 1) % poly.length];
    const dc = a * cur[0] + b * cur[1] - c;
    const dn = a * nxt[0] + b * nxt[1] - c;
    if (dc >= -1e-9) out.push(cur);
    if (dc >= -1e-9 !== dn >= -1e-9) {
      const t = dc / (dc - dn);
      out.push([cur[0] + (nxt[0] - cur[0]) * t, cur[1] + (nxt[1] - cur[1]) * t]);
    }
  }
  return out;
}

/**
 * 導流帯テーパー部（幅 2.2m × 長さ 3.5m の三角形領域＋外縁白線＋45°斜線ゼブラ）を生成する
 * @returns ポリゴン列
 */
function buildTaperPolygons(): Vec2[][] {
  const halfW = BUS_STOP_BAY_WIDTH * 0.5;
  const y0 = -BUS_STOP_BAY_LENGTH * 0.5 - BUS_STOP_TAPER_LENGTH;
  const y1 = -BUS_STOP_BAY_LENGTH * 0.5;
  const polys: Vec2[][] = [];

  // 斜めの外縁白線: (-halfW, y0) -> (+halfW, y1)（内側へ向けて幅 BUS_STOP_LINE_WIDTH、枠内にクリップ）
  const dx = BUS_STOP_BAY_WIDTH;
  const dy = BUS_STOP_TAPER_LENGTH;
  const segLen = Math.hypot(dx, dy);
  const nx = (-dy / segLen) * BUS_STOP_LINE_WIDTH;
  const ny = (dx / segLen) * BUS_STOP_LINE_WIDTH;
  let border: Vec2[] = [
    [-halfW, y0],
    [halfW, y1],
    [halfW + nx, y1 + ny],
    [-halfW + nx, y0 + ny],
  ];
  border = clipPolyHalfPlane(border, 1, 0, -halfW);
  border = clipPolyHalfPlane(border, -1, 0, -halfW);
  border = clipPolyHalfPlane(border, 0, 1, y0);
  border = clipPolyHalfPlane(border, 0, -1, -y1);
  if (border.length >= 3) polys.push(border);

  // テーパー部の 3 辺で定義される三角形（内部は x >= -halfW, y <= y1, dy*x - dx*y <= cDiag）
  const diagC = dy * -halfW - dx * y0;
  const invSqrt2 = Math.SQRT1_2;
  // 45° 斜線: x - y = k を一定間隔で並べる（区間: -halfW - y1 .. halfW - y0）
  const kMin = -halfW - y1;
  const kMax = halfW - y0;
  const hw = (BUS_STOP_TAPER_STRIPE_WIDTH * 0.5) / invSqrt2;
  for (let k = kMin + BUS_STOP_TAPER_STRIPE_SPACING * 0.6; k < kMax - 0.1; k += BUS_STOP_TAPER_STRIPE_SPACING) {
    let poly = localRect(-halfW, y0, halfW, y1);
    poly = clipPolyHalfPlane(poly, -dy, dx, -diagC);
    // x - y >= k - hw
    poly = clipPolyHalfPlane(poly, 1, -1, k - hw);
    // -(x - y) >= -(k + hw)
    poly = clipPolyHalfPlane(poly, -1, 1, -(k + hw));
    if (poly.length >= 3) polys.push(poly);
  }
  return polys;
}

/**
 * バス停 1 基分の白い路面標示ポリゴン列（局所座標: x = 車道側が正, y = 進行方向が正）を返す
 * @returns 凸多角形の配列
 */
export function busStopMarkingPolygons(): Vec2[][] {
  const halfW = BUS_STOP_BAY_WIDTH * 0.5;
  const halfL = BUS_STOP_BAY_LENGTH * 0.5;
  const w = BUS_STOP_LINE_WIDTH;
  const polys: Vec2[][] = [
    // 車道側の縦白線
    localRect(halfW - w, -halfL, halfW, halfL),
    // 進行方向前端の横白線
    localRect(-halfW, halfL - w, halfW, halfL),
    // 縁石側の細い白線
    localRect(-halfW, -halfL - BUS_STOP_TAPER_LENGTH, -halfW + w, halfL),
    // 区画とテーパー部の境界線
    localRect(-halfW, -halfL, halfW, -halfL + w),
    // 導流帯テーパー部（斜め外縁＋45°ゼブラ）
    ...buildTaperPolygons(),
    // 「バ」「ス」「停」
    ...glyphBa(0, BUS_STOP_CHAR_CENTERS_Y[0]),
    ...glyphSu(0, BUS_STOP_CHAR_CENTERS_Y[1]),
    ...glyphTei(0, BUS_STOP_CHAR_CENTERS_Y[2]),
  ];
  return polys;
}

/**
 * バス停スロットを PlacedMarkingShape へ変換する
 * @param slot バス停スロット
 * @returns 白い路面標示の配置
 */
export function busStopMarkingShape(slot: BusStopEdgeSlot): PlacedMarkingShape {
  return {
    kind: 'bus_stop',
    s: slot.zoneCenterS,
    offset: slot.bayCenterOffset,
    dir: slot.dir,
    polys: busStopMarkingPolygons(),
  };
}

/** ひし形標示の半長 [m]（roadMarkings.ts の DIAMOND_HALF_LENGTH に合わせた値） */
const DIAMOND_CLEAR_HALF_LENGTH = 2.5;
/** ひし形標示をバス停と重複判定する際の弧長余白 [m] */
const DIAMOND_CLEAR_MARGIN_S = 1.0;

/**
 * 1 つのバス停スロットとひし形標示の重複を判定する
 * @param shape ひし形標示
 * @param dMinS ひし形の最小弧長 [m]
 * @param dMaxS ひし形の最大弧長 [m]
 * @param slot バス停スロット
 * @returns 重複していれば true
 */
function diamondOverlapsSlot(shape: PlacedMarkingShape, dMinS: number, dMaxS: number, slot: BusStopEdgeSlot): boolean {
  if (shape.dir !== slot.dir) return false;
  if (Math.abs(shape.offset - slot.bayCenterOffset) > BUS_STOP_BAY_WIDTH + 1.5) return false;
  const bayHalfLen = BUS_STOP_BAY_LENGTH * 0.5;
  const bMinS = slot.zoneCenterS - (slot.dir === 1 ? bayHalfLen + BUS_STOP_TAPER_LENGTH : bayHalfLen);
  const bMaxS = slot.zoneCenterS + (slot.dir === 1 ? bayHalfLen : bayHalfLen + BUS_STOP_TAPER_LENGTH);
  return dMaxS >= bMinS && dMinS <= bMaxS;
}

/**
 * 信号アリのひし形標示がバス停の路面標示と重複するかを判定する（重複時はバス停を優先する）
 * @param shape 路面標示
 * @param slots 同一エッジ上のバス停スロット配列
 * @returns バス停と重複し除外すべきひし形標示なら true
 */
export function overlapsBusStopDiamond(shape: PlacedMarkingShape, slots: readonly BusStopEdgeSlot[]): boolean {
  if (shape.kind !== 'diamond' || slots.length === 0) return false;
  const dMinS = shape.s - DIAMOND_CLEAR_HALF_LENGTH - DIAMOND_CLEAR_MARGIN_S;
  const dMaxS = shape.s + DIAMOND_CLEAR_HALF_LENGTH + DIAMOND_CLEAR_MARGIN_S;
  return slots.some((slot) => diamondOverlapsSlot(shape, dMinS, dMaxS, slot));
}

/**
 * バス停スロットの縁石側黄色／灰色マーキング帯を TintStrip 配列として返す
 * @param slot バス停スロット
 * @returns 色付き帯の配列
 */
export function busStopCurbStrips(slot: BusStopEdgeSlot): TintStrip[] {
  const yellow: LinearRgb = srgbHexToLinear(BUS_STOP_CURB_YELLOW_HEX);
  const gray: LinearRgb = srgbHexToLinear(BUS_STOP_CURB_GRAY_HEX);
  const halfL = BUS_STOP_BAY_LENGTH * 0.5;
  const sStart = slot.zoneCenterS - halfL;
  const segLen = BUS_STOP_BAY_LENGTH / BUS_STOP_CURB_SEGMENTS;
  const o0 = slot.dir === 1 ? slot.curbOffset : slot.curbOffset - BUS_STOP_CURB_BAND_WIDTH;
  const o1 = slot.dir === 1 ? slot.curbOffset + BUS_STOP_CURB_BAND_WIDTH : slot.curbOffset;
  const strips: TintStrip[] = [];
  for (let i = 0; i < BUS_STOP_CURB_SEGMENTS; i++) {
    const color = i % 2 === 0 ? yellow : gray;
    strips.push({
      kind: 'bus_stop_curb',
      s0: sStart + i * segLen,
      s1: sStart + (i + 1) * segLen,
      o0,
      o1,
      color0: color,
      color1: color,
    });
  }
  return strips;
}
